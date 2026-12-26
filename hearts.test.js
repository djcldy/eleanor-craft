import test from 'node:test';
import assert from 'node:assert/strict';
import {residents,activeHearts,prices,materials,createWorld,validateWorld,treasures,fares,WIDTH,stageAt,family,routeBlock,COTTAGE,SURFACE} from './world.js';

test('each landing has enough distinct targets without covering toys, plants or gold',()=>{
  const w=createWorld();
  for(const [x,y] of treasures){
    assert.ok([null,'dirt','stone'].includes(w.tiles[y][x]),'blocked heart at '+[x,y]);
    for(const [a,b] of treasures){
      if(a===x && y===b)continue;
      const dx=Math.min(Math.abs(x-a),WIDTH-Math.abs(x-a));
      assert.ok(Math.hypot(dx,b-y)>=1.5,'crowded heart at '+[x,y]);
    }
  }
  // Just enough to go on: the fare and one or two spare.
  fares.forEach((fare,i)=>{
    const extra=[...activeHearts].filter(id=>stageAt(treasures[id][1])===i).length-fare;
    assert.equal(extra,i?1:0,'level '+(i+1)+' has '+extra+' spare');
  });
});

// Run the actual canvas handlers in an isolated Node test process. A touch
// uses screen coordinates, not an ID or a direct call to the reward code.
// Building on the top level is free. Tests about prices use the same scene
// copied down to Level 7, so row y of the hill is row y+deep.
const deep=100;
function sink(w){
  for(let y=0;y<19;y++)for(let x=0;x<WIDTH;x++){
    if(x===41)continue; // The elevator shaft stays as it is.
    w.tiles[y+deep][x]=w.tiles[y][x];
    if(w.built[y*WIDTH+x])w.built[(y+deep)*WIDTH+x]=true;
  }
  w.hearts=8;w.bank=0;w.hasScuba=true;w.player.y+=deep;
  return w;
}
function mockGame(){
  const nodes=new Map(),events=new Map(),width=1024,height=768;
  const noop=()=>{};
  const context=new Proxy({},{get:()=>()=>({addColorStop:noop})});
  const element=()=>({
    hidden:true,children:[],dataset:{},style:{},classList:{toggle:noop},
    focus:noop,showModal(){this.open=true;},close(){this.open=false;},setPointerCapture:noop,setAttribute:noop,
    replaceChildren(){this.children=[];},firstElementChild:{style:{}},append(child){this.children.push(child);},
    getBoundingClientRect:()=>({left:0,top:0,width,height}),getContext:()=>context
  });
  function node(id){
    if(!nodes.has(id))nodes.set(id,element());
    return nodes.get(id);
  }
  let saved,frame,setting,story='seen';
  Object.assign(globalThis,{
    Image:class{},ResizeObserver:class{observe(){}},devicePixelRatio:1,
    document:{getElementById:node,createElement:element,querySelectorAll:()=>[],addEventListener:noop},
    localStorage:{getItem:key=>key==='ding-ding-story'?story:key==='ding-ding-music'?null:key==="ding-ding-sound"?setting:key.endsWith('-previous')?null:saved,setItem:(key,data)=>{if(key==='ding-ding-story')story=data;else if(key==='ding-ding-music'){}else if(key==="ding-ding-sound")setting=data;else saved=data;}},
    addEventListener:(key,fn)=>events.set(key,fn),setInterval:noop,
    matchMedia:()=>({matches:true}),requestAnimationFrame:fn=>{frame=fn;}
  });
  const canvas=node('game');
  const event=(x,y,type,button=0)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,type,button});
  let now=performance.now();
  return {node,events,canvas,event,width,height,
    frameAt(timestamp){frame(timestamp);},
    forgetStory(){story=null;},
    saveWorld(w){saved=JSON.stringify(w);},
    readWorld(){events.get('pagehide')();return JSON.parse(saved);},
    tick(count=1,ms=35){now=Math.max(now,performance.now());for(let i=0;i<count;i++)frame(now+=ms);}
  };
}

test('tap every heart at startup, wide and close zoom on a wrapped copy of the map',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  for(const [mode,size] of [['start',width/16],['wide',16],['close',90]]){
    const w=createWorld();
    w.hearts={start:0,wide:2,close:7}[mode];
    const wanted=treasures.map((_,i)=>i).filter(i=>activeHearts.has(i)&&stageAt(treasures[i][1])===w.hearts).slice(0,fares[w.hearts]);
    saveWorld(w);
    await import('./game.js?touch='+mode);
    tick();
    if(mode!=='start')node('view').onclick();
    if(mode==='close')node('view').onclick();
    const initial=readWorld();
    let cx=initial.player.x+.32;
    let cy=initial.player.y+.85;
    let count=0;
    for(const [i,[x,y]] of treasures.entries()){
      if(!wanted.includes(i))continue;
      const targetX=x+.5+WIDTH,targetY=y+.5;
      const dx=(cx-targetX)*size,dy=(cy-targetY)*size;
      canvas.onpointerdown(event(0,0,'pointerdown',1));
      canvas.onpointermove(event(dx,dy,'pointermove',1));
      canvas.onpointerup(event(dx,dy,'pointerup',1));
      cx=targetX;cy=targetY;
      canvas.onpointerdown(event(width/2+size*.35,height/2,'pointerdown'));
      canvas.onpointerup(event(width/2+size*.35+2,height/2,'pointerup'));
      assert.equal(Number(node('points').textContent),w.points+10*(++count),mode+' heart '+i);
    }
    const loaded=validateWorld(readWorld());
    assert.deepEqual([...loaded.collected].sort((a,b)=>a-b),wanted);
    assert.equal(loaded.points,w.points+10*wanted.length);
  }
});

test('closing the backpack over a heart only dismisses the drawer',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  saveWorld(w);
  await import('./game.js?dismiss');
  tick();
  node('view').onclick();
  const [x,y]=treasures[0];
  const px=width/2+(x+.5-w.player.x-.32)*16;
  const py=height/2+(y+.5-w.player.y-.85)*16;
  function tap(){
    canvas.onpointerdown(event(px,py,'pointerdown'));
    canvas.onpointerup(event(px,py,'pointerup'));
  }
  node('toybox-toggle').onclick();
  tap();
  assert.equal(node('toybox').hidden,true);
  assert.deepEqual(readWorld().collected,[]);
  tap();
  assert.deepEqual(readWorld().collected,[0]);
});

test('rescue pauses play, permits retries and pays once per family member',async()=>{
  for(const p of family){
    const {node,saveWorld,readWorld,tick}=mockGame();
    const w=createWorld();
    w.hearts=fares.length;
    w.player={x:p.x,y:p.floor-1.7};
    for(let n=0;n<WIDTH;n++){
      const b=routeBlock(w.tiles,p.x,p.floor);
      if(!b)break;
      w.tiles[b.y][b.x]=null;
    }
    saveWorld(w);
    await import('./game.js?rescue='+p.key);
    tick(165);
    assert.ok(node('lift-math').open,p.name);
    const before=readWorld();
    const press=n=>node('digits').onclick({target:{tagName:'BUTTON',textContent:String(n)}});
    press(1);
    tick(3);
    assert.equal(readWorld()[p.key],false);
    assert.equal(readWorld().points,before.points);
    const [a,b]=Array.from(node('sum').innerHTML.matchAll(/<span>([0-9]+)/g),m=>Number(m[1]));
    assert.ok(a+b>=3 && a+b<=9);
    assert.match(node('passenger-face').innerHTML,/<svg/);
    assert.match(node('math-note').textContent,/count/);
    for(let i=1;i<=a+b;i++){
      node('math-note').onclick();
      assert.equal(node('math-note').textContent,i===a+b?'Press '+i+'!':String(i));
    }
    assert.equal(node('lift-math').open,true);
    assert.equal(readWorld()[p.key],false);
    press(a+b);
    press(a+b);
    assert.equal(node('lift-math').open,false);
    assert.equal(readWorld().points,before.points+100);
    assert.equal(validateWorld(readWorld())[p.key],true);
    assert.equal(node('dig').disabled,false);
    const kit=id=>node('inventory').children.find(b=>b.dataset.id===id);
    assert.equal(kit('ladder').hidden,false);
    assert.equal(kit('wood').hidden,false);
    assert.equal(kit('lamp').hidden,false);
    if(p.key==='mommyFound'){
      assert.match(node('family-toast').innerHTML,/ladder/);
      assert.deepEqual(readWorld().freeGifts,['ladder']);
      const gift=node('family-toast');
      assert.match(gift.innerHTML,/data-gift="ladder"/);
      gift.onclick({target:{closest:()=>({dataset:{gift:'ladder'}})}});
      assert.equal(gift.hidden,true);
      assert.match(node('current-tool').innerHTML,/<svg/);
      assert.deepEqual(readWorld().freeGifts,['ladder']);
    }
    assert.equal(kit('plant').hidden,p.key!=='mommyFound');
    assert.equal(node('bike').hidden,p.key!=='daddyFound');
    assert.equal(kit('gift'+p.key).hidden,false);
    node('home').onclick();
    assert.equal(readWorld().player.y,COTTAGE-1.7);
    assert.equal(node('level').textContent,'Level 1');
    assert.equal(node('lift-up').hidden,true);
  }
});

test('a fast touch stroke fills skipped tiles, turns corners and undoes as one edit',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.graceFound=true;
  w.player.x=40;
  w.points=12*prices.brick;
  saveWorld(w);
  await import('./game.js?stroke');
  node('inventory').children.find(b=>b.dataset.id==='brick').onclick();
  tick();
  node('view').onclick();
  const before=readWorld();
  const touch=(x,y,type,timeStamp)=>({...event(width/2+(x+.5-w.player.x-.32)*16,
    height/2+(y+.5-w.player.y-.85)*16,type),timeStamp});
  canvas.onpointerdown(touch(32,7,'pointerdown',100));
  canvas.onpointermove(touch(38,7,'pointermove',135));
  canvas.onpointermove(touch(38,9,'pointermove',190));
  canvas.onpointerup(touch(35,9,'pointerup',210));
  const result=readWorld();
  for(let x=32;x<=38;x++)assert.equal(result.tiles[7][x],'brick');
  assert.equal(result.tiles[8][38],'brick');
  for(let x=35;x<=38;x++)assert.equal(result.tiles[9][x],'brick');
  assert.equal(result.player.x,before.player.x);
  node('undo').onclick();
  assert.deepEqual(readWorld().tiles,before.tiles);
});

test('pinch and cancellation leave the canvas clear',async()=>{
  const {canvas,event,saveWorld,readWorld,tick}=mockGame();
  saveWorld(createWorld());
  await import('./game.js?pinch');
  tick();
  const before=readWorld();
  const touch=(x,pointerId,timeStamp,type)=>({...event(x,180,type),pointerId,timeStamp});
  canvas.onpointerdown(touch(220,1,100,'pointerdown'));
  canvas.onpointermove(touch(260,1,130,'pointermove'));
  canvas.onpointerdown(touch(590,2,135,'pointerdown'));
  canvas.onpointermove(touch(800,2,200,'pointermove'));
  canvas.onpointerup(touch(800,2,210,'pointerup'));
  canvas.onpointerup(touch(260,1,220,'pointerup'));
  canvas.onpointerdown(touch(200,3,300,'pointerdown'));
  canvas.onpointercancel(touch(200,3,325,'pointercancel'));
  assert.deepEqual(readWorld().tiles,before.tiles);
});

test('holding the world leads Eleanor, sliding reverses her and release stops movement',async()=>{
  const {canvas,event,saveWorld,readWorld,tick}=mockGame();
  saveWorld(createWorld());
  await import('./game.js?followTouch');
  tick(10);
  const x=readWorld().player.x;
  canvas.onpointerdown(event(850,380,'pointerdown'));
  tick(12);
  const right=readWorld().player.x;
  assert.ok(right>x);
  canvas.onpointermove(event(160,380,'pointermove'));
  tick(8);
  const left=readWorld().player.x;
  assert.ok(left<right);
  canvas.onpointerup(event(160,380,'pointerup'));
  tick(5);
  assert.equal(readWorld().player.x,left);
});

test('glass and star bricks cost more than gold',()=>{
  assert.ok(prices.glass>prices.wood);
  assert.ok(prices.starry>prices.wood);
  assert.ok(!materials.some(m=>m.id==='crystal'));
});

test('every object has a price and a swipe stops at the balance, with a single refund',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.graceFound=true;
  w.mommyFound=true;
  w.points=2*prices.wood+1;
  saveWorld(sink(w));
  await import('./game.js?prices');
  tick();
  node('view').onclick();
  const items=node('inventory').children;
  assert.equal(items.length,materials.length-3); // Bridge, spring and waterfall come out of the ladder and water toys.
  for(const item of items){
    const amount=prices[item.dataset.id];
    assert.ok(Number.isInteger(amount)&&amount>0);
    assert.equal(item.dataset.price,'\u2605 '+amount);
  }
  assert.equal(node('room').dataset.price,'\u2605 '+prices.room);
  assert.equal(node('hang').dataset.price,undefined);
  const gold=items.find(item=>item.dataset.id==='wood');
  gold.onclick();
  const point=(x,type)=>event(width/2+(x+.5-w.player.x-.32)*16,height/2+(deep+7.5-w.player.y-.85)*16,type);
  canvas.onpointerdown(point(32,'pointerdown'));
  canvas.onpointermove(point(33,'pointermove'));
  canvas.onpointerup(point(38,'pointerup'));
  const result=readWorld();
  assert.equal(result.points,1);
  assert.equal(gold.disabled,true);
  assert.deepEqual(result.tiles[deep+7].slice(32,39),['wood','wood',null,null,null,null,null]);
  node('undo').onclick();
  assert.equal(readWorld().points,w.points);
  assert.equal(gold.disabled,false);
  assert.deepEqual(readWorld().tiles,w.tiles);
});

test('holding the joystick breaks starter rock in one strike and never breaks a built wall',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.player={x:37.35,y:9.3};
  for(const y of [9,10]){
    w.tiles[y][38]='stone';
    w.tiles[y][39]='stone';
    w.built[y*WIDTH+39]=true;
  }
  saveWorld(w);
  await import('./game.js?durability');
  tick(2);
  const stick=node('joystick');
  stick.getBoundingClientRect=()=>({left:0,top:0,width:120,height:120});
  stick.onpointerdown({clientX:96,clientY:60,pointerId:1,preventDefault(){}});
  tick(1);
  assert.equal(readWorld().tiles[9][38],null);
  assert.equal(readWorld().tiles[10][38],null);
  assert.equal(readWorld().points,w.points+4);
  tick(25);
  const end=readWorld();
  assert.ok(end.player.x>37.35 && end.player.x<39);
  assert.equal(end.tiles[10][39],'stone');
  assert.equal(end.tiles[9][39],'stone');
});

test('one tap toggles digging and drawing without opening the stamp picker',async()=>{
  const {node,saveWorld,tick}=mockGame();
  const w=createWorld();
  w.graceFound=true;
  saveWorld(w);
  await import('./game.js?toggle');
  tick();
  node('inventory').children.find(b=>b.dataset.id==='glass').onclick();
  assert.ok(node('current-tool').innerHTML);
  node('dig').onclick();
  assert.equal(node('current-tool').textContent,'');
  node('dig').onclick();
  assert.ok(!node('studio').open);
  assert.equal(node('colour').hidden,false);
  node('colour').onclick();
  assert.equal(node('studio').open,true);
  node('paints').children[2].onclick();
  const chosen=node('colour').innerHTML;
  node('dig').onclick();
  assert.equal(node('colour').hidden,true);
  assert.match(node('dig').dataset.hands,/true/);
  node('dig').onclick();
  assert.equal(node('dig').dataset.hands,'false');
  node('dig').onclick();
  assert.equal(node('colour').innerHTML,chosen);
  assert.equal(node('studio').open,false);
  assert.equal(node('current-tool').textContent,'');
  assert.ok(node('toybox').hidden);
});

test('grass, dirt, stone and bark break without partial swings',async()=>{
  const noop=()=>{};
  const param={setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop};
  const sounds=[];
  let audio;
  globalThis.AudioContext=class{
    constructor(){audio=this;this.state='running';this.currentTime=1;this.sampleRate=8000;}
    resume(){return Promise.resolve();}
    createBuffer(_,size){return {getChannelData:()=>new Float32Array(size)};}
    createBufferSource(){return {connect:noop,start:noop,playbackRate:{}};}
    createGain(){return {connect:noop,gain:param};}
    createOscillator(){return {frequency:param,connect:noop,start(){sounds.push(this.type);},stop:noop};}
  };
  try{
    for(const [id,hits] of [['grass',1],['dirt',1],['stone',1],['bark',1]]){
      const {node,events,saveWorld,readWorld,tick}=mockGame();
      const w=equippedWorld();
      w.player={x:37.35,y:9.3};
      w.tiles[10][38]=w.tiles[9][38]=id;
      saveWorld(w);
      await import('./game.js?hits='+id);
      node('music').onclick(); // Listen to the digging without the tune.
      tick(2);
      events.get('pointerdown')();
      const stick=node('joystick');
      stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
      stick.onpointerdown({clientX:110,clientY:75,pointerId:1,preventDefault:noop});
      for(let i=1;i<=hits;i++){
        audio.currentTime+=.32;
        tick(i===1?1:id==='stone'?15:9);
        assert.equal(readWorld().tiles[10][38],i===hits?null:id);
      }
    }
    assert.deepEqual(sounds,[]);
  }finally{delete globalThis.AudioContext;}
});

test('the elevator needs its doorway and visits each stop in both directions',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.hearts=fares.length;
  saveWorld(w);
  await import('./game.js?doorOnly');
  tick(10);
  node('badges').onclick();
  tick(10);
  assert.equal(readWorld().player.x,w.player.x);
  assert.equal(node('level').textContent,'Level 1');
  node('home').onclick();
  tick(3);
  for(let i=1;i<=fares.length;i++){
    node('badges').onclick();
    tick(140);
    assert.equal(node('level').textContent,'Level '+(i+1));
    assert.equal(node('lift-up').hidden,false);
  }
  for(let i=fares.length;i>=1;i--){
    node('lift-up').onclick();
    tick(140);
    assert.equal(node('level').textContent,'Level '+i);
  }
  assert.equal(node('lift-up').hidden,true);
});

test('natural stone breaks in one hit at every depth',async()=>{
  for(const [floor,level] of [[24,1],[35,2],[50,3],[65,4],[88,5],[120,6],[144,7],[168,8]]){
    const {node,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.hearts=level;
    w.player={x:36.35,y:floor-1.7};
    for(const y of [floor-2,floor-1]){
      w.tiles[y][36]=null;
      w.tiles[y][37]='stone';
    }
    w.tiles[floor-3][37]='wood';
    saveWorld(w);
    await import('./game.js?hp='+level);
    tick(3);
    const stick=node('joystick');
    stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
    stick.onpointerdown({clientX:110,clientY:75,pointerId:1,preventDefault(){}});
    tick(1);

    assert.equal(readWorld().tiles[floor-1][37],null,'level '+level);
  }
});

test('sound preference persists separately from the world',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  saveWorld(createWorld());
  let state;
  node('sound').setAttribute=(key,value)=>{if(key==='aria-pressed')state=value;};
  await import('./game.js?soundTest');
  tick();
  const before=readWorld();
  node('sound').onclick();
  assert.deepEqual(readWorld(),before);
  await import('./game.js?soundReload');
  assert.equal(state,'false');
  node('sound').onclick();
  assert.equal(state,'true');
});

test('three cottage hearts unlock the first elevator ride and award the pickaxe on arrival',async()=>{
  const {node,events,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  saveWorld(w);
  document.activeElement={tagName:'CANVAS'};
  await import('./game.js?pickupTest');
  tick(3);
  for(const x of [33,40,44]){
    const touch=type=>event(width/2+(x+.5-w.player.x-.32)*width/16,height/2+.35*width/16,type);
    canvas.onpointerdown(touch('pointerdown'));
    canvas.onpointerup(touch('pointerup'));
  }
  tick(2);
  assert.equal(readWorld().hearts,1);
  assert.equal(readWorld().hasPick,false);
  events.get('keydown')({key:'ArrowRight',preventDefault(){}});
  tick(9);
  events.get('keyup')({key:'ArrowRight'});
  node('ride-down').onclick();
  tick(18);
  assert.equal(readWorld().hasPick,false);
  tick(60);
  assert.equal(node('level').textContent,'Level 2');
  assert.equal(readWorld().hasPick,true);
  await import('./game.js?pickupReload');
  tick();
  assert.equal(readWorld().hasPick,true);
});

test('a drifting ladder swipe stays straight, preserves earlier builds and recycles a tapped replacement',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.graceFound=true;
  w.mommyFound=true;
  w.tiles[10][34]=null;
  w.points=60;
  saveWorld(sink(w));
  await import('./game.js?ladderStroke');
  tick();
  node('view').onclick();
  const choose=id=>node('inventory').children.find(item=>item.dataset.id===id).onclick();
  const point=(x,y,type)=>event(width/2+(x+.5-w.player.x-.32)*16,height/2+(deep+y+.5-w.player.y-.85)*16,type);
  choose('ladder');
  canvas.onpointerdown(point(34,7,'pointerdown'));
  canvas.onpointermove(point(35,8,'pointermove'));
  canvas.onpointerup(point(33,10,'pointerup'));
  for(let y=7;y<=10;y++)assert.equal(readWorld().tiles[deep+y][34],'ladder');
  choose('glass');
  canvas.onpointerdown(point(33,8,'pointerdown'));
  canvas.onpointerup(point(35,8,'pointerup'));
  assert.deepEqual(readWorld().tiles[deep+8].slice(33,36),['glass','ladder','glass']);
  const balance=60-prices.ladder*4-prices.glass*2;
  assert.equal(readWorld().points,balance);
  canvas.onpointerdown(point(34,8,'pointerdown'));
  canvas.onpointerup(point(34,8,'pointerup'));
  assert.equal(readWorld().points,balance-prices.glass);
  assert.deepEqual(readWorld().bag,{ladder:1});
  node('undo').onclick();
  assert.equal(readWorld().points,balance);
  assert.equal(readWorld().tiles[deep+8][34],'ladder');
});

test('holding down mines underfoot at display refresh rates, including at a ladder foot',async()=>{
  for(const [hz,input] of [[60,'touch'],[120,'keyboard'],[120,'ladder']]){
    const {node,events,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.player={x:34.16,y:10.3};
    w.tiles[10][34]=null;
    w.tiles[11][34]=input==='ladder'?'ladder':null;
    w.tiles[12][34]='dirt';
    w.tiles[13][34]='stone';
    w.tiles[14][34]='wood';
    saveWorld(w);
    await import('./game.js?down='+input);
    tick(4,1000/hz);
    if(input==='keyboard'){
      document.activeElement={tagName:'BODY'};
      events.get('keydown')({key:'ArrowDown',preventDefault(){}});
    }else{
      const stick=node('joystick');
      stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
      stick.onpointerdown({clientX:75,clientY:120,pointerId:1,preventDefault(){}});
    }
    tick(2*hz,1000/hz);
    const result=readWorld();
    assert.equal(result.tiles[12][34],null,input);
    assert.equal(result.tiles[13][34],null,input);
    assert.equal(result.tiles[14][34],'wood');
    assert.ok(result.player.y>12.2,input);
  }
});

test('starter pick breaks consecutive early dirt rows in one strike each',async()=>{
  const {events,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.player={x:34.16,y:SURFACE+1-1.7};
  w.tiles[COTTAGE][34]=null;
  w.tiles[SURFACE][34]=null;
  saveWorld(w);
  await import('./game.js?topsoil');
  tick(2);
  document.activeElement={tagName:'BODY'};
  events.get('keydown')({key:'ArrowDown',preventDefault(){}});
  tick(1);
  assert.equal(readWorld().tiles[SURFACE+1][34],null);
  tick(11);
  assert.equal(readWorld().tiles[SURFACE+2][34],null);
  tick(9);
  assert.equal(readWorld().tiles[SURFACE+2][34],null);
});

test('glass cracks before dropping soil, while gold-supported soil and an empty window stay safe',async()=>{
  const {saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  for(const x of [24,27,30]){
    w.tiles[13][x]=x===30?null:'dirt';
    w.tiles[14][x]='glass';
    w.built[14*WIDTH+x]=true;
    w.tiles[15][x]=null;
    w.tiles[16][x]='stone';
  }
  w.tiles[13][26]='wood';
  saveWorld(w);
  await import('./game.js?soilGlass');
  tick(20);
  assert.equal(readWorld().tiles[14][24],'glass');
  tick(30);
  const result=readWorld();
  assert.equal(result.built[14*WIDTH+24],undefined);
  assert.equal(result.tiles[15][24],'dirt');
  assert.equal(result.tiles[14][27],'glass');
  assert.equal(result.tiles[14][30],'glass');
  assert.equal(result.points,w.points);
});

test('the starter cottage can be dug straight down from spawn on touch',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  saveWorld(equippedWorld());
  await import('./game.js?cottageDig');
  tick(20,16);
  const stick=node('joystick');
  stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
  stick.onpointerdown({clientX:75,clientY:120,pointerId:1,preventDefault(){}});
  tick(90,16);
  assert.ok(readWorld().player.y>12);
  // Hold all the way through dirt and both stone rows without paying a fare.
  tick(300,16);
  const dug=readWorld();
  assert.equal(dug.hearts,0);
  assert.equal(dug.tiles[17][38],null);
  assert.equal(dug.tiles[18][38],null);
  assert.equal(dug.player.y,19-1.7);
});

test('lanterns cost stars only in empty space, and damp banks sprout flowers',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.graceFound=true;
  w.mommyFound=true;
  w.points=25;
  w.tiles[12][9]='dirt';
  w.tiles[12][10]='spring';
  w.built[12*WIDTH+10]=true;
  w.tiles[12][11]='stone';
  w.points=300;saveWorld(sink(w));
  await import('./game.js?lampPlacement');
  tick();
  node('view').onclick();
  node('inventory').children.find(item=>item.dataset.id==='lamp').onclick();
  const tap=y=>{
    const p=type=>event(width/2+(34.5-w.player.x-.32)*16,height/2+(deep+y+.5-w.player.y-.85)*16,type);
    canvas.onpointerdown(p('pointerdown'));
    canvas.onpointerup(p('pointerup'));
  };
  tap(13);
  assert.equal(readWorld().tiles[deep+13][34],'dirt');
  assert.equal(readWorld().points,w.points);
  tap(9);
  assert.equal(readWorld().tiles[deep+9][34],'lamp');
  assert.equal(readWorld().points,w.points-prices.lamp);
  tick(100);
  assert.equal(readWorld().tiles[deep+11][9],'plant');
});

test('refresh draws a saved world even if the first browser timestamp predates startup',async()=>{
  const {saveWorld,readWorld,frameAt}=mockGame();
  const w=createWorld();
  w.points=123;
  saveWorld(w);
  await import('./game.js?earlyFrame');
  for(const t of [0,16,15,32,48])frameAt(t);
  assert.equal(readWorld().points,123);
});

test('a new world starts with the pickaxe, gold and lantern and rescues persist across reloads',async()=>{
  const {node,saveWorld,readWorld,tick,events}=mockGame();
  const w=createWorld();
  saveWorld(w);
  await import('./game.js?starterKit');
  tick();
  const items=node('inventory').children;
  assert.deepEqual(items.filter(item=>!item.hidden).map(item=>item.dataset.id),['wood','stone','door','ladder']);
  assert.equal(prices.lamp,100);
  for(const id of ['room','bike','more-blocks'])assert.ok(node(id).hidden);
  document.activeElement={tagName:'BODY'};
  events.get('keydown')({key:'1'});
  assert.equal(node('dig').disabled,false);
  assert.equal(readWorld().points,w.points);
  w.daddyFound=true;
  const restored=mockGame();
  restored.saveWorld(w);
  await import('./game.js?dadKit');
  restored.tick();
  assert.equal(restored.node('bike').hidden,false);
  assert.equal(restored.node('palette').hidden,false);
  assert.equal(restored.node('dig').disabled,false);
});

test('Dad gives the bike and wheel without unlocking Penelope?s lantern',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld(),dad=family[1];
  w.mommyFound=true;
  w.hearts=fares.length;
  w.player={x:dad.x,y:dad.floor-1.7};
  for(let i=0;i<WIDTH;i++){
    const b=routeBlock(w.tiles,dad.x,dad.floor);
    if(!b)break;
    w.tiles[b.y][b.x]=null;
  }
  saveWorld(w);
  await import('./game.js?secondGift');
  tick(165);
  const [a,b]=Array.from(node('sum').innerHTML.matchAll(/<span>([0-9]+)/g),m=>Number(m[1]));
  node('digits').onclick({target:{tagName:'BUTTON',textContent:String(a+b)}});
  const lamp=node('inventory').children.find(item=>item.dataset.id==='lamp');
  assert.equal(lamp.hidden,false);
  const saved=validateWorld(readWorld());
  assert.deepEqual(saved.freeGifts,['wheel']);
  assert.match(node('family-toast').innerHTML,/bike/);
});

test('one Down strike opens cottage stone beside either side of the elevator and at spawn',async()=>{
  for(const x of [42,40,38]){
    const {node,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.player={x:x+.16,y:COTTAGE-1.7};
    saveWorld(w);
    await import('./game.js?floor='+x);
    tick(4,16);
    const stick=node('joystick');
    stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
    stick.onpointerdown({clientX:75,clientY:120,pointerId:1,preventDefault(){}});
    tick(1,16);

    assert.equal(readWorld().tiles[COTTAGE][x],null,'floor at '+x);
    assert.equal(readWorld().tiles[SURFACE][x],null,'foundation at '+x);
    tick(24,16);
    assert.ok(readWorld().player.y>10);
  }
});
test('one quick pickaxe tap opens a legacy cottage floor without replacing player gold',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  delete w.raisedCottage;
  w.player.y=SURFACE-1.7;
  w.tiles[COTTAGE][38]=w.tiles[COTTAGE][39]=null;
  w.tiles[SURFACE][38]=w.tiles[SURFACE][39]='wood';
  w.built[SURFACE*WIDTH+39]=true;
  saveWorld(w);
  await import('./game.js?legacyFloor');
  tick();
  assert.equal(readWorld().tiles[COTTAGE][38],'stone');
  assert.equal(readWorld().tiles[SURFACE][39],'wood');
  assert.equal(readWorld().player.y,COTTAGE-1.7);
  node('view').onclick();
  const point=type=>event(width/2+.18*16,height/2+(COTTAGE+.5-readWorld().player.y-.85)*16,type);
  canvas.onpointerdown(point('pointerdown'));
  canvas.onpointerup(point('pointerup'));

  assert.equal(readWorld().tiles[COTTAGE][38],null);
});

test('a deep water column carries Eleanor up and lets her dive back down',async()=>{
  const {events,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.hearts=4;
  w.player={x:32.16,y:60};
  saveWorld(w);
  await import('./game.js?waterTravel');
  tick(22);
  const floated=readWorld().player.y;
  assert.ok(floated<59);
  document.activeElement={tagName:'BODY'};
  events.get('keydown')({key:'ArrowDown',preventDefault(){}});
  tick(15);
  assert.ok(readWorld().player.y>floated+1);
});
test('a flower earns five stars when it opens and cannot be tapped for repeated rewards',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.mommyFound=true;
  w.tiles[10][34]='bud';
  saveWorld(w);
  await import('./game.js?bloom');
  tick();
  node('view').onclick();
  const point=type=>event(width/2+(34.5-w.player.x-.32)*16,height/2+(10.5-w.player.y-.85)*16,type);
  for(let i=0;i<2;i++){
    canvas.onpointerdown(point('pointerdown'));
    canvas.onpointerup(point('pointerup'));
    assert.equal(readWorld().tiles[10][34],'bloom');
    assert.equal(readWorld().points,w.points+5);
  }
});

test('Mom speaks through a blocked tunnel, Eleanor answers and tapping Mom replays it',async()=>{
  const {node,saveWorld,readWorld,tick,canvas,event,width,height}=mockGame();
  const w=createWorld();
  w.hearts=1;
  w.player={x:41.16,y:22.3};
  saveWorld(w);
  await import('./game.js?blockedTalk');
  tick(8);
  assert.equal(node('dialogue').hidden,false);
  assert.equal(node('speaker').textContent,'Mom');
  assert.match(node('words').textContent,/ladder/);
  tick(85);
  assert.equal(node('speaker').textContent,'Eleanor');
  assert.match(node('words').textContent,/dig/);
  tick(85);
  assert.ok(!node('lift-math').open);
  assert.equal(node('dialogue').hidden,true);
  const before=readWorld();
  const tap=type=>event(width/2+4*width/16,height/2-1.5*width/16,type);
  canvas.onpointerdown(tap('pointerdown'));
  canvas.onpointerup(tap('pointerup'));
  tick();
  assert.equal(node('speaker').textContent,'Mom');
  node('dialogue').onclick();
  tick();
  assert.equal(node('speaker').textContent,'Eleanor');
  node('dialogue').onclick();
  tick();
  assert.equal(node('dialogue').hidden,true);
  assert.deepEqual(readWorld().tiles,before.tiles);
  assert.equal(readWorld().mommyFound,false);
});

test('heart guide keeps the pickaxe selected and leaves pickups in place',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  saveWorld(createWorld());
  await import('./game.js?heartGuide');
  tick(3);
  const before=readWorld();
  node('badges').onclick();
  tick(10);
  assert.deepEqual(readWorld().collected,before.collected);
  assert.equal(readWorld().points,before.points);
  assert.equal(node('dig').disabled,false);
  assert.equal(node('toybox').hidden,true);
});

test('a stationary hold previews one block and dragging after a pause builds continuously',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.graceFound=true;
  w.points=100;
  w.taskDone=true; // Isolate placement cost from the first build bonus.
  saveWorld(sink(w));
  await import('./game.js?precisionBuild');
  node('inventory').children.find(b=>b.dataset.id==='brick').onclick();
  tick();
  node('view').onclick();
  tick();
  const at=(x,y,type)=>event(width/2+(x-w.player.x-.32)*16,height/2+(deep+y-w.player.y-.85)*16,type);
  canvas.onpointerdown(at(32.5,7.5,'pointerdown'));
  tick(12);
  assert.equal(readWorld().points,100);
  canvas.onpointermove(at(36.5,7.5,'pointermove'));
  tick();
  assert.deepEqual(readWorld().tiles[deep+7].slice(32,37),Array(5).fill('brick'));
  tick(12);
  canvas.onpointermove(at(36.5,9.5,'pointermove'));
  assert.equal(readWorld().points,100-7*prices.brick);
  canvas.onpointerup(at(36.5,9.5,'pointerup'));
  node('undo').onclick();
  assert.equal(readWorld().points,100);
  canvas.onpointerdown(at(36.5,8.5,'pointerdown'));
  tick(12);
  canvas.onpointerup(at(36.5,8.5,'pointerup'));
  assert.equal(readWorld().points,100-prices.brick);
  assert.equal(readWorld().tiles[deep+8][36],'brick');
  canvas.onpointerdown(at(33.9,7.5,'pointerdown'));
  canvas.onpointerup(at(34.1,7.5,'pointerup'));
  assert.equal(readWorld().tiles[deep+7][33],'brick');
  assert.equal(readWorld().points,100-2*prices.brick);
  canvas.onpointerdown(at(35.5,7.5,'pointerdown'));
  tick(12);
  canvas.onpointercancel(at(36.5,7.5,'pointercancel'));
  assert.equal(readWorld().points,100-2*prices.brick);

  canvas.onpointerdown(at(32.5,8.5,'pointerdown'));
  canvas.onpointermove(at(34.5,9.08,'pointermove'));
  canvas.onpointerup(at(35.5,9.1,'pointerup'));
  assert.deepEqual(readWorld().tiles[deep+8].slice(32,36),Array(4).fill('brick'));
  assert.equal(readWorld().points,100-6*prices.brick);
  node('undo').onclick();
  assert.equal(readWorld().points,100-2*prices.brick);
});

test('gold snaps above exposed dirt and grass with tap, hold and swipe',async()=>{
  const {node,canvas,event,width,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.mommyFound=w.graceFound=true;
  w.points=100;
  for(let x=12;x<=17;x++){
    w.tiles[11][x]=null;
    w.tiles[12][x]=x===13?'grass':'dirt';
  }
  saveWorld(sink(w));
  await import('./game.js?goldBank');
  tick();
  node('view').onclick();
  tick();
  node('inventory').children.find(item=>item.dataset.id==='wood').onclick();
  const at=(x,type)=>event(width/2+(x+.5-w.player.x-.32)*16,384+(deep+12.5-w.player.y-.85)*16,type);
  for(const x of [12,12,13,14]){
    canvas.onpointerdown(at(x,'pointerdown'));
    if(x===13)tick(12);
    canvas.onpointerup(at(x===14?17:x,'pointerup'));
  }
  const result=readWorld();
  assert.deepEqual(result.tiles[deep+11].slice(12,18),Array(6).fill('wood'));
  assert.deepEqual(result.tiles[deep+12].slice(12,18),w.tiles[deep+12].slice(12,18));
  assert.equal(result.points,100-6*prices.wood);
  node('undo').onclick();
  assert.equal(readWorld().points,100-2*prices.wood);
});

test('a single pick tap opens the cottage foundation and undo restores both layers',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.tiles[SURFACE][39]='wood';
  w.built[SURFACE*WIDTH+39]=true;
  saveWorld(w);
  await import('./game.js?crackedFloor');
  tick();
  const tap=(x,y)=>{
    const at=type=>event(width/2+(x+.5-w.player.x-.32)*width/16,height/2+(y+.5-w.player.y-.85)*width/16,type);
    canvas.onpointerdown(at('pointerdown'));
    canvas.onpointerup(at('pointerup'));
  };
  tap(38,SURFACE);
  for(const y of [COTTAGE,SURFACE])assert.equal(readWorld().tiles[y][38],null);
  node('undo').onclick();
  for(const y of [COTTAGE,SURFACE])assert.equal(readWorld().tiles[y][38],'stone');
  tap(39,COTTAGE);
  assert.equal(readWorld().tiles[COTTAGE][39],null);
  assert.equal(readWorld().tiles[SURFACE][39],'wood');
});

test('first launch and confirmed restart pause at the title, ordinary reload resumes play',async()=>{
  const {node,tick,readWorld,saveWorld}=mockGame();
  await import('./game.js?intro');
  assert.equal(node('welcome').open,true);
  node('play-now').onclick();
  tick();
  const saved=readWorld();
  saveWorld(saved);
  await import('./game.js?resumeIntro');
  tick();
  assert.ok(!node('welcome').open);
  globalThis.confirm=()=>true;
  try{node('reset').onclick();}finally{delete globalThis.confirm;}
  assert.equal(node('welcome').open,true);
  node('play-now').onclick();
  assert.equal(node('welcome').open,false);
});

test('kicking a ball smashes a brick but leaves gold supports intact',async()=>{
  for(const tile of ['brick','wood']){
    const {node,frameAt,readWorld,saveWorld}=mockGame();
    let frame=0;
    const tick=(n,ms)=>{for(let i=0;i<n;i++)frameAt(frame+=ms);};
    const w=createWorld();
    w.player={x:38,y:COTTAGE-1.7};
    w.ball={x:39,y:COTTAGE-.36};
    w.tiles[10][40]=tile;
    w.built[10*WIDTH+40]=true;
    saveWorld(w);
    await import('./game.js?ballKick='+tile);
    tick(2,16);
    const stick=node('joystick');
    stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
    stick.onpointerdown({clientX:125,clientY:75,pointerId:1,preventDefault(){}});
    tick(1,16);
    stick.onpointerup({pointerId:1});
    tick(9,16);
    assert.equal(readWorld().tiles[10][40],tile==='brick'?null:'wood');
    if(tile==='brick'){
      node('undo').onclick();
      assert.equal(readWorld().tiles[10][40],'brick');
    }
  }
});
test('bounce and bicycle require rescues while the ladder is always there and lanterns come with Level 3',async()=>{
  for(const [friend,item] of [['mommyFound','ladder'],['graceFound','brick'],['daddyFound','bike'],['penelopeFound','lamp']]){
    const {node,saveWorld,tick}=mockGame();
    const w=createWorld();
    w[friend]=true;
    saveWorld(w);
    await import('./game.js?reward='+item);
    tick();
    for(const id of ['ladder','brick','bike','lamp']){
      const tool=id==='bike'?node(id):node('inventory').children.find(b=>b.dataset.id===id);
      assert.equal(tool.hidden,id!=='ladder' && id!==item,friend+' unlocks '+item);
    }
  }
});

test('stamp drag places only at release, preserves terrain and supports erase and undo',async()=>{
  const {node,saveWorld,canvas,tick,event,width,height,readWorld}=mockGame();
  const w=createWorld();
  w.points=0;
  saveWorld(w);
  await import('./game.js?stickers');
  tick();
  node('dig').onclick();
  node('colour').onclick();
  assert.ok(node('studio').open);
  assert.ok(node('paints').children.every(b=>!b.disabled));

  node('paints').children[0].onclick();
  assert.equal(node('studio').open,false);
  const point=(x,type)=>event(width/2+(x+.5-w.player.x-.32)*width/26,height/2+(11.5-w.player.y-.85)*width/26,type);
  canvas.onpointerdown(point(35,'pointerdown'));
  canvas.onpointerup(point(37,'pointerup'));
  const saved=validateWorld(readWorld());
  assert.equal(saved.points,0);
  assert.deepEqual(saved.tiles,w.tiles);
  const key=11*WIDTH+37;
  assert.deepEqual(Object.keys(saved.stickers),[String(key)]);
  assert.equal(validateWorld(saved).stickers[key].length,64);
  tick();
  node('colour').onclick();
  node('paints').children.at(-1).onclick();
  canvas.onpointerdown(point(37,'pointerdown'));
  canvas.onpointerup(point(37,'pointerup'));
  assert.deepEqual(readWorld().stickers,{});
  tick();
  node('undo').onclick();
  assert.deepEqual(readWorld().stickers,saved.stickers);
  node('undo').onclick();
  assert.deepEqual(readWorld().stickers,{});
});
test('a running kick reaches a single low brick three squares away',async()=>{
  for(const ms of [8,16,33]){
    const {node,frameAt,readWorld,saveWorld}=mockGame();
    const w=createWorld();
    w.player={x:35,y:COTTAGE-1.7};
    w.ball={x:36,y:COTTAGE-.36};
    w.tiles[10][39]='brick';
    w.built[10*WIDTH+39]=true;
    saveWorld(w);
    await import('./game.js?lowKick='+ms);
    frameAt(0);
    const stick=node('joystick');
    stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
    stick.onpointerdown({clientX:125,clientY:75,pointerId:1,preventDefault(){}});
    frameAt(ms);
    stick.onpointerup({pointerId:1});
    for(let t=2*ms;t<600;t+=ms)frameAt(t);
    assert.equal(readWorld().tiles[10][39],null,'kick at '+ms+'ms');
  }
});

test('a kicked ball breaks a brick when landing off a ledge',async()=>{
  const {node,frameAt,readWorld,saveWorld}=mockGame();
  const w=createWorld();
  w.player={x:32,y:COTTAGE-1.7};
  w.ball={x:33,y:COTTAGE-.36};
  for(let x=34;x<=40;x++)w.tiles[COTTAGE][x]=null;
  w.tiles[SURFACE][37]='brick';
  w.built[SURFACE*WIDTH+37]=true;
  saveWorld(w);
  await import('./game.js?ballLedge');
  frameAt(0);
  const stick=node('joystick');
  stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
  stick.onpointerdown({clientX:125,clientY:75,pointerId:1,preventDefault(){}});
  frameAt(16);
  stick.onpointerup({pointerId:1});
  for(let t=32;t<750;t+=16)frameAt(t);
  assert.equal(readWorld().tiles[SURFACE][37],null);
  assert.equal(readWorld().tiles[SURFACE][38],'stone');
});

test('Grace follows a stop-and-start dig beyond six blocks and reaches the elevator puzzle',async()=>{
  const {node,frameAt,saveWorld,readWorld}=mockGame();
  const w=equippedWorld();
  w.hearts=1;
  w.player={x:13.16,y:22.3};
  saveWorld(w);
  await import('./game.js?graceFollows');
  let now=0;
  function frames(n){for(let i=0;i<n;i++)frameAt(now+=16);}
  frames(5);
  assert.equal(node('speaker').textContent,'Grace');
  const stick=node('joystick');
  stick.getBoundingClientRect=()=>({left:0,top:0,width:150,height:150});
  for(let i=0;i<4;i++){
    stick.onpointerdown({clientX:125,clientY:75,pointerId:1,preventDefault(){}});
    frames(45);
    stick.onpointerup({pointerId:1});
    frames(30);
    if(i<2)assert.ok(!node('lift-math').open);
  }
  frames(55);
  assert.ok(readWorld().player.x>26);
  assert.equal(node('lift-math').open,true);
  assert.match(node('passenger').textContent,/Grace/);
  const nums=Array.from(node('sum').innerHTML.matchAll(/<span>([0-9]+)/g),m=>Number(m[1]));
  node('digits').onclick({target:{tagName:'BUTTON',textContent:String(nums[0]+nums[1])}});
  assert.equal(readWorld().graceFound,true);
});

test('legacy glow crystals become glass without losing player builds or points',()=>{
  const w=createWorld();
  assert.ok(!w.tiles.flat().includes('crystal'));
  w.tiles[7][35]='crystal';
  w.built[7*WIDTH+35]=true;
  w.crystals=3;
  const saved=validateWorld(w);
  assert.equal(saved.tiles[7][35],'glass');
  assert.ok(saved.built[7*WIDTH+35]);
  assert.equal(saved.points,w.points);
  assert.equal(saved.crystals,undefined);
});

test('gold placements persist and quick undo refunds the full stroke',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.points=4*prices.wood;
  saveWorld(sink(w));
  await import('./game.js?starterCrystals');
  tick();
  const gold=node('inventory').children.find(b=>b.dataset.id==='wood');
  gold.onclick();
  const point=(x,type)=>event(width/2+(x+.5-w.player.x-.32)*width/26,height/2+(deep+7.5-w.player.y-.85)*width/26,type);
  canvas.onpointerdown(point(34,'pointerdown'));
  canvas.onpointerup(point(37,'pointerup'));
  const saved=validateWorld(readWorld());
  assert.deepEqual(saved.tiles[deep+7].slice(34,38),Array(4).fill('wood'));
  assert.equal(saved.points,0);
  assert.equal(gold.disabled,true);
  tick();
  assert.equal(node('quick-undo').hidden,false);
  node('quick-undo').onclick();
  assert.equal(readWorld().points,4*prices.wood);
  assert.equal(gold.disabled,false);
  node('toybox-toggle').onclick();
  assert.equal(node('toybox').dataset.page,'build');
  for(const page of ['friends','tools','build']){
    node('bag-'+page).onclick();
    assert.equal(node('toybox').dataset.page,page);
  }
});

test('touch pad ignores resting thumbs, steadies direction and allows slow steps',async()=>{
  const {node,saveWorld,frameAt,readWorld}=mockGame();
  saveWorld(createWorld());
  await import('./game.js?thumb');
  const stick=node('joystick');
  stick.getBoundingClientRect=()=>({left:0,top:0,width:180,height:180});
  const move=(clientX,clientY)=>({clientX,clientY,pointerId:1,preventDefault(){}});
  frameAt(0);
  stick.onpointerdown(move(105,97));
  frameAt(30);
  const start=readWorld().player.x;
  assert.equal(stick.dataset.direction,'');
  stick.onpointermove(move(120,90));
  frameAt(60);
  const slow=readWorld().player.x;
  stick.onpointermove(move(157,90));
  frameAt(90);
  assert.ok(slow>start && readWorld().player.x-slow>1.8*(slow-start));
  stick.onpointermove(move(130,135));
  assert.equal(stick.dataset.direction,'d');
  stick.onpointermove(move(107,159));
  assert.equal(stick.dataset.direction,'s');
  stick.onpointercancel({pointerId:1,type:'pointercancel'});
  frameAt(120);
  assert.equal(readWorld().tiles[COTTAGE][38],'stone');
});
test('quick up and down taps between frames still jump and dig',async()=>{
  for(const dir of [-1,1]){
    const {node,saveWorld,frameAt,readWorld}=mockGame();
    saveWorld(equippedWorld());
    await import('./game.js?shortTap='+dir);
    frameAt(0);frameAt(16);
    const stick=node('joystick');
    stick.getBoundingClientRect=()=>({left:0,top:0,width:180,height:180});
    stick.onpointerdown({clientX:90,clientY:90+dir*64,pointerId:1,preventDefault(){}});
    stick.onpointerup({pointerId:1,type:'pointerup'});
    frameAt(32);
    if(dir<0)assert.ok(readWorld().player.y<COTTAGE-1.7);
    else {
      assert.equal(readWorld().tiles[COTTAGE][38],null);
    }
  }
});

test('jump button accepts a quick second thumb without losing steering or double jumping',async()=>{
  const {node,frameAt,saveWorld,readWorld}=mockGame();
  const w=createWorld();
  saveWorld(w);
  await import('./game.js?jumpThumb');
  frameAt(0);frameAt(16);
  const jump=node('jump'),stick=node('joystick');
  const press={pointerId:2,preventDefault(){}};
  jump.onpointerdown(press);
  jump.onpointercancel({...press,type:'pointercancel'});
  frameAt(32);
  assert.equal(readWorld().player.y,w.player.y);
  stick.getBoundingClientRect=()=>({left:0,top:0,width:180,height:180});
  stick.onpointerdown({pointerId:1,clientX:165,clientY:90,preventDefault(){}});
  jump.onpointerdown(press);
  jump.onpointerup({...press,type:'pointerup'});
  frameAt(48);
  const first=readWorld().player;
  assert.ok(first.x>w.player.x && first.y<w.player.y);
  assert.equal(stick.dataset.direction,'d');
  assert.equal(jump.dataset.held,'false');
  jump.onpointerdown(press);
  for(let t=64;t<=448;t+=16)frameAt(t);
  assert.ok(readWorld().player.y>w.player.y-1.8);
  assert.equal(node('level').textContent,'Level 1');
});

test('tapping near the edge of the last wood snaps to a free side and undo refunds it',async()=>{
  const {node,frameAt,saveWorld,readWorld,canvas,width,height,event}=mockGame();
  const w=createWorld();
  w.points=2*prices.wood;
  saveWorld(sink(w));
  await import('./game.js?extendBrick');
  frameAt(0);
  node('toybox-toggle').onclick();
  node('inventory').children.find(b=>b.dataset.id==='wood').onclick();
  const tap=(x,y)=>{
    const p=type=>event(width/2+(x-w.player.x-.32)*width/26,height/2+(deep+y-w.player.y-.85)*width/26,type);
    canvas.onpointerdown(p('pointerdown'));
    canvas.onpointerup(p('pointerup'));
  };
  tap(36.5,7.5);
  frameAt(16);
  tap(36.94,7.5);
  assert.deepEqual(readWorld().tiles[deep+7].slice(36,38),['wood','wood']);
  assert.equal(readWorld().points,0);
  tap(37.5,7.05);
  assert.equal(readWorld().points,0);
  node('undo').onclick();
  assert.equal(readWorld().tiles[deep+7][37],null);
  assert.equal(readWorld().points,prices.wood);
});

test('joystick accepts a near miss and thumb drift within its invisible rim',async()=>{
  const {node,saveWorld,frameAt}=mockGame();
  saveWorld(createWorld());
  await import('./game.js?stickBuffer');
  frameAt(0);
  const stick=node('joystick');
  stick.getBoundingClientRect=()=>({left:40,top:40,width:200,height:200});
  const at=x=>({clientX:x,clientY:140,pointerId:3,preventDefault(){}});
  stick.onpointerdown(at(256));
  assert.equal(stick.dataset.direction,'d');
  stick.onpointermove(at(605));
  assert.equal(stick.dataset.direction,'d');
  stick.onpointermove(at(140));
  assert.equal(stick.dataset.direction,'d');
  stick.onpointerup({pointerId:9,type:'pointerup'});
  assert.equal(stick.dataset.direction,'d');
  stick.onpointermove(at(-100));
  assert.equal(stick.dataset.direction,'a');
  stick.onpointermove(at(259));
  assert.equal(stick.dataset.direction,'d');
  stick.onpointerup({...at(259),type:'pointerup'});
  assert.equal(stick.dataset.direction,'');
  stick.onpointerdown(at(262));
  assert.equal(stick.dataset.direction,'');
});

test('outer rim accepts quick horizontal taps between frames',async()=>{
  const {node,saveWorld,readWorld,frameAt}=mockGame();
  saveWorld(createWorld());
  await import('./game.js?outerRim');
  const stick=node('joystick');
  stick.getBoundingClientRect=()=>({left:40,top:40,width:200,height:200});
  frameAt(0);
  const start=readWorld().player.x;
  for(const x of [240,40]){
    stick.onpointerdown({clientX:x,clientY:140,pointerId:1,preventDefault(){}});
    assert.equal(stick.dataset.direction,x===240?'d':'a');
    stick.onpointerup({pointerId:1,type:'pointerup'});
    frameAt(x===240?16:32);
    if(x===240)assert.ok(readWorld().player.x>start);
  }
  assert.ok(Math.abs(readWorld().player.x-start)<.001);
});

test('old fine, large and smooth paintings survive alongside stamps',()=>{
  const w=createWorld();
  w.drawings=[[1,20,30],[10,21,31],[19,20,28]];
  w.stickers={12:'1'.repeat(64)};
  const saved=validateWorld(w);
  assert.deepEqual(saved.drawings,w.drawings);
  assert.deepEqual(saved.stickers,w.stickers);
});

test('stamp preview resists a small finger wobble and cancels over controls or offscreen',async()=>{
  const {node,saveWorld,canvas,tick,event,width,height,readWorld}=mockGame();
  const w=createWorld();
  saveWorld(w);
  await import('./game.js?steadyStamp');
  tick();
  node('dig').onclick();
  const at=(x,type)=>event(width/2+(x-w.player.x-.32)*width/26,height/2+(11.5-w.player.y-.85)*width/26,type);
  canvas.onpointerdown(at(35.9,'pointerdown'));
  canvas.onpointermove(at(36.03,'pointermove'));
  tick();
  canvas.onpointerup(at(36.04,'pointerup'));
  const saved=readWorld().stickers;
  assert.deepEqual(Object.keys(saved),[String(11*WIDTH+35)]);
  canvas.onpointerdown(at(37,'pointerdown'));
  canvas.onpointerup(event(-12,250,'pointerup'));
  document.elementFromPoint=()=>({closest:()=>node('colour')});
  canvas.onpointerdown(at(37,'pointerdown'));
  canvas.onpointermove(at(38,'pointermove'));
  canvas.onpointerup(at(38,'pointerup'));
  assert.deepEqual(readWorld().stickers,saved);
});

test('last rescue can be Mom, wins once and keeps the world playable with a crown',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.hearts=fares.length;
  const mom=family[0];
  for(const p of residents(w))w[p.key]=p.key!==mom.key;
  w.player={x:mom.x,y:mom.floor-1.7};
  for(let n=0;n<WIDTH;n++){
    const b=routeBlock(w.tiles,mom.x,mom.floor);
    if(!b)break;
    w.tiles[b.y][b.x]=null;
  }
  w.stickers={42:'2'.repeat(64)};
  saveWorld(w);
  await import('./game.js?lastFriend');
  tick(165);
  assert.match(node('rescue-count').innerHTML,/9\/10/);
  assert.ok(!node('victory').open);
  assert.ok(node('lift-math').open);
  const total=Array.from(node('sum').innerHTML.matchAll(/<span>([0-9]+)/g),m=>Number(m[1])).reduce((a,b)=>a+b);
  node('digits').onclick({target:{tagName:'BUTTON',textContent:String(total)}});
  tick(120);
  assert.ok(!node('victory').open);
  tick(200);
  assert.equal(readWorld().player.y,COTTAGE-1.7);
  assert.match(node('rescue-count').innerHTML,/10\/10/);
  assert.equal(node('victory').open,true);
  const points=readWorld().points;
  node('free-play').onclick();
  const won=validateWorld(readWorld());
  assert.equal(won.victorySeen,true);
  assert.equal(won.points,points);
  assert.deepEqual(won.stickers,w.stickers);
  assert.equal(node('toybox').hidden,false);
  assert.equal(node('jump').hidden,false);
  const again=mockGame();
  again.saveWorld(won);
  await import('./game.js?afterVictory');
  again.tick(20);
  assert.ok(!again.node('victory').open);
  again.node('rescue-count').onclick();
  assert.equal(again.node('toybox').dataset.page,'friends');
  again.node('mission').onclick();
  assert.equal(again.node('victory').open,true);
  again.node('free-play').onclick();
  again.node('dig').onclick();
  again.node('colour').onclick();
  assert.equal(again.node('paints').children.length,10);
});

test('a relaxed touch on a cottage heart collects once without moving Eleanor',async()=>{
  const {canvas,saveWorld,event,tick,width,height,readWorld}=mockGame();
  const w=createWorld();
  saveWorld(w);
  await import('./game.js?heartPatience');
  tick(3);
  const id=treasures.findIndex(([x,y])=>x===44&&y===COTTAGE-1);
  const [x,y]=treasures[id];
  const tap=type=>event(width/2+(x+.5-w.player.x-.32)*width/16,height/2+(y+.5-w.player.y-.85)*width/16,type);
  canvas.onpointerdown(tap('pointerdown'));
  tick(7);
  canvas.onpointerup(tap('pointerup'));
  const after=readWorld();
  assert.equal(after.player.x,w.player.x);
  assert.deepEqual(after.collected,[id]);
  assert.equal(after.points,w.points+10);
});

test('a group cheers once on arrival and a lone friend still says hello',async()=>{
  for(const group of [false,true]){
    const {node,saveWorld,tick}=mockGame();
    const w=createWorld();
    w.mommyFound=true;
    w.daddyFound=group;
    saveWorld(w);
    await import('./game.js?cheer='+group);
    tick(3);
    assert.equal(node('cheer').hidden,!group);
    tick(75);
    assert.equal(node('cheer').hidden,true);
  }
});

test('leaving paint zooms in on Eleanor even after starting from a wide view',async()=>{
  const {node,canvas,event,width,height,saveWorld,tick,readWorld}=mockGame();
  const w=createWorld();
  saveWorld(w);
  await import('./game.js?paintView');
  tick();
  node('view').onclick();
  node('dig').onclick();
  node('colour').onclick();
  node('paints').children[1].onclick();
  node('dig').onclick();
  const at=type=>event(width/2+(33.5-w.player.x-.32)*90,height/2+(COTTAGE-.5-w.player.y-.85)*90,type);
  canvas.onpointerdown(at('pointerdown'));
  canvas.onpointerup(at('pointerup'));
  assert.ok(readWorld().collected.includes(treasures.findIndex(([x,y])=>x===33&&y===COTTAGE-1)));
});

test('nearby lift arrows board from the side, respect walls and only show available rides',async()=>{
  for(const blocked of [false,true]){
    const {node,saveWorld,tick,readWorld}=mockGame();
    const w=createWorld();
    w.hearts=2;
    w.player={x:39.16,y:COTTAGE-1.7};
    if(blocked)w.tiles[COTTAGE-1][40]='wood';
    saveWorld(w);
    await import('./game.js?nearDoors='+blocked);
    tick(4);
    assert.equal(node('lift-up').hidden,true);
    assert.equal(node('ride-down').hidden,blocked);
    node('ride-down').onclick();
    tick(80);
    if(blocked){assert.equal(readWorld().player.x,w.player.x);continue;}
    assert.equal(node('level').textContent,'Level 2');
    assert.equal(node('lift-up').hidden,false);
    assert.equal(node('ride-down').hidden,false);
    node('ride-down').onclick();
    tick(80);
    assert.equal(node('level').textContent,'Level 3');
    assert.equal(node('ride-down').hidden,true);
    node('lift-up').onclick();
    tick(80);
    assert.equal(node('level').textContent,'Level 2');
  }
});

test('one deliberate tablet tap breaks stone even with an upgraded pickaxe',async()=>{
  for(const pickTier of [0,3]){
    const {canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.pickTier=pickTier;
    saveWorld(w);
    await import('./game.js?rockTouch='+pickTier);
    tick(3);
    const touch=type=>event(width/2+(36.5-w.player.x-.32)*width/16,height/2+(COTTAGE+.5-w.player.y-.85)*width/16,type);
    {
      canvas.onpointerdown(touch('pointerdown'));
      tick(7);
      canvas.onpointerup(touch('pointerup'));
      assert.equal(readWorld().tiles[COTTAGE][36],null);
    }
  }
});

test('paint freezes mid-jump, ignores movement and pinch, and still stamps and undoes',async()=>{
  const {node,events,event,canvas,saveWorld,readWorld,tick,width,height}=mockGame();
  saveWorld(createWorld());
  await import('./game.js?frozenPaint');
  tick(3);
  node('jump').onclick({detail:0});
  tick(3);
  const start=readWorld();
  assert.ok(start.player.y<COTTAGE-1.7);
  node('dig').onclick();
  assert.equal(node('jump').hidden,true);
  document.activeElement=canvas;
  events.get('keydown')({key:'ArrowRight',preventDefault(){}});
  const x=width/2,y=height/2;
  canvas.onpointerdown(event(x,y,'pointerdown'));
  canvas.onpointerdown({...event(x+100,y,'pointerdown'),pointerId:2});
  canvas.onpointermove({...event(x+220,y,'pointermove'),pointerId:2});
  canvas.onpointerup({...event(x+220,y,'pointerup'),pointerId:2});
  tick(60);
  canvas.onpointerup(event(x,y,'pointerup'));
  const after=readWorld();
  assert.deepEqual(after.player,start.player);
  assert.deepEqual(after.tiles,start.tiles);
  assert.equal(Object.keys(after.stickers).length,1);
  node('quick-undo').onclick();
  assert.deepEqual(readWorld().stickers,{});
  node('dig').onclick();
  assert.equal(node('jump').hidden,false);
  tick(35);
  assert.equal(readWorld().player.x,start.player.x);
  assert.ok(readWorld().player.y>start.player.y);
});

function equippedWorld(){return {...createWorld(),hasPick:true,hasScuba:true};}

test('horizontal mining braces the ceiling without blocking the tunnel',async()=>{
  const {events,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.player={x:25.35,y:17.3};
  for(let x=25;x<30;x++){
    w.tiles[16][x]='dirt';
    w.tiles[17][x]=w.tiles[18][x]=x===25?null:'stone';
    w.tiles[19][x]='stone';
  }
  saveWorld(w);
  document.activeElement={tagName:'CANVAS'};
  await import('./game.js?tunnelBeam');
  tick(2);
  events.get('keydown')({key:'ArrowRight',preventDefault(){}});
  tick(18);
  events.get('keyup')({key:'ArrowRight'});
  const result=validateWorld(readWorld());
  assert.equal(result.tiles[16][26],'timber');
  assert.equal(result.tiles[16][27],'dirt');
  assert.equal(result.tiles[17][26],null);
  assert.equal(result.tiles[18][26],null);
  assert.ok(result.player.x>27);
});

test('a timber takes two taps, releases adjacent dirt and undoes as one edit',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.player={x:25.18,y:17.3};
  for(let x=23;x<=30;x++){
    w.tiles[16][x]=x===28?'timber':'dirt';
    w.tiles[17][x]=w.tiles[18][x]=null;
    w.tiles[19][x]='stone';
  }
  saveWorld(w);
  await import('./game.js?tapTimber');
  tick(2);
  const tap=()=>{
    const at=type=>event(width/2+3*width/16,height/2-1.65*width/16,type);
    canvas.onpointerdown(at('pointerdown'));
    canvas.onpointerup(at('pointerup'));
  };
  tap();
  assert.equal(readWorld().tiles[16][28],'timber');
  assert.equal(readWorld().tiles[16][29],'dirt');
  tap();
  assert.notEqual(readWorld().tiles[16][28],'timber');
  assert.equal(readWorld().tiles[18][29],'dirt');
  node('undo').onclick();
  assert.equal(readWorld().tiles[16][28],'timber');
  assert.equal(readWorld().tiles[16][29],'dirt');
});

test('completed worlds build with zero stars and keep gifts and undo',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  for(const p of residents(w))w[p.key]=true;
  w.victorySeen=true;
  w.points=0;
  w.freeGifts=['glass'];
  saveWorld(w);
  await import('./game.js?unlimited');
  tick();
  const glass=node('inventory').children.find(item=>item.dataset.id==='glass');
  assert.equal(glass.dataset.price,'\u221e');
  assert.equal(glass.disabled,false);
  assert.equal(node('room').dataset.price,'\u221e');
  node('view').onclick();
  glass.onclick();
  const point=(x,type)=>event(width/2+(x+.5-w.player.x-.32)*16,height/2+(8.5-w.player.y-.85)*16,type);
  canvas.onpointerdown(point(33,'pointerdown'));
  canvas.onpointerup(point(35,'pointerup'));
  const built=readWorld();
  assert.deepEqual(built.tiles[8].slice(33,36),['glass','glass','glass']);
  assert.deepEqual(built.freeGifts,['glass']);
  assert.equal(built.points,0);
  node('undo').onclick();
  assert.equal(readWorld().points,0);
  assert.deepEqual(readWorld().tiles[8].slice(33,36),w.tiles[8].slice(33,36));
});

test('holding a finger walks up staggered builds both ways, including across the seam',async()=>{
  for(const dir of [1,-1]){
    const {canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    const start=dir===1?18:1;
    w.player={x:start+.16,y:SURFACE-1.7};
    for(let i=0;i<6;i++){
      const x=(start+dir*i+WIDTH)%WIDTH;
      for(let y=4;y<SURFACE;y++)w.tiles[y][x]=null;
      w.tiles[SURFACE][x]='grass';
      if(i){
        const y=SURFACE-Math.min(3,i);
        w.tiles[y][x]=i===2?'glass':'wood';
        w.built[y*WIDTH+x]=true;
      }
    }
    saveWorld(w);
    await import('./game.js?stairs='+dir);
    tick(3);
    const touch=type=>event(width/2+dir*width*.32,height/2,type);
    canvas.onpointerdown(touch('pointerdown'));
    tick(22);
    canvas.onpointerup(touch('pointerup'));
    const after=readWorld();
    assert.ok(Math.abs(after.player.y-(SURFACE-4.7))<.01,JSON.stringify(after.player));
    assert.equal(after.tiles[SURFACE-2][(start+dir*2+WIDTH)%WIDTH],'glass');
  }
});

test('auto steps cannot climb a wall or squeeze under a low ceiling',async()=>{
  for(const ceiling of [false,true]){
    const {events,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.player={x:18.16,y:SURFACE-1.7};
    for(const x of [18,19]){
      for(let y=7;y<SURFACE;y++)w.tiles[y][x]=null;
      w.tiles[SURFACE][x]='grass';
    }
    w.tiles[SURFACE-1][19]='wood';
    if(ceiling)w.tiles[SURFACE-3][18]='stone';
    else w.tiles[SURFACE-2][19]='wood';
    saveWorld(w);
    document.activeElement={tagName:'CANVAS'};
    await import('./game.js?stairClearance='+ceiling);
    tick(3);
    events.get('keydown')({key:'ArrowRight',preventDefault(){}});
    tick(10);
    const after=readWorld();
    assert.ok(after.player.x<18.38);
    assert.equal(after.player.y,SURFACE-1.7);
    assert.equal(after.tiles[SURFACE-1][19],'wood');
  }
});

test('swimmers can board above or below the underwater door, but never through glass',async()=>{
  for(const dir of [-1,1,0]){
    const {node,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.hearts=5;
    w.player={x:43.16,y:dir===1?64.4:61.6};
    if(!dir){
      w.tiles[63][42]='glass';
      w.built[63*WIDTH+42]=true;
    }
    saveWorld(w);
    await import('./game.js?wetBoard='+dir);
    tick(4);
    const button=node(dir===1?'ride-down':'lift-up');
    assert.equal(button.hidden,dir===0);
    button.onclick();
    tick(138);
    if(!dir){
      assert.equal(readWorld().tiles[63][42],'glass');
      assert.equal(readWorld().player.x,w.player.x);
      continue;
    }
    assert.equal(readWorld().player.y,(dir===1?88:50)-1.7);
    node(dir===1?'lift-up':'ride-down').onclick();
    tick(140);
    assert.equal(readWorld().player.y,65-1.7);
    assert.equal(node('lift-up').hidden,false);
    assert.equal(node('ride-down').hidden,false);
  }
});

test('Dada unlocks opal and Banjo unlocks the brightest block before victory',async()=>{
  const {node,saveWorld,tick}=mockGame();
  const w=equippedWorld();
  w.dadaFound=w.banjoFound=true;
  w.points=100;
  saveWorld(sink(w));
  await import('./game.js?deepRewards');
  tick();
  node('more-blocks').onclick();
  for(const id of ['opal','starry']){
    const tool=node('inventory').children.find(item=>item.dataset.id===id);
    assert.equal(tool.hidden,false);
    assert.equal(tool.dataset.price,'\u2605 '+prices[id]);
  }
  assert.ok(prices.wood<prices.glass && prices.glass<prices.opal);
  assert.equal(prices.starry,50);
  assert.equal(Math.max(...Object.values(prices)),prices.lamp); // Lanterns are the treasure.
});

test('holding down in the lift stops at the next door until released',async()=>{
  const {node,events,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.hearts=5;
  w.player={x:41.16,y:48.3};
  saveWorld(w);
  document.activeElement={tagName:'CANVAS'};
  await import('./game.js?oneFloor');
  tick(2);
  events.get('keydown')({key:'ArrowDown',preventDefault(){}});
  tick(140);
  assert.equal(readWorld().player.y,63.3);
  assert.equal(node('level').textContent,'Level 5');
  events.get('keyup')({key:'ArrowDown'});
  tick(2);
  events.get('keydown')({key:'ArrowDown',preventDefault(){}});
  tick(115);
  assert.equal(readWorld().player.y,86.3);
});

test('free hands and the bicycle never break blocks, and getting off returns the pickaxe',async()=>{
  const {node,events,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.daddyFound=true;
  w.player={x:38,y:COTTAGE-1.7};
  for(const y of [COTTAGE-1,COTTAGE-2])w.tiles[y][36]='glass'; // The fox never digs glass.
  saveWorld(w);
  document.activeElement={tagName:'CANVAS'};
  await import('./game.js?freeHands');
  tick(2);
  const wall=()=>[readWorld().tiles[COTTAGE-1][36],readWorld().tiles[COTTAGE-2][36]];
  const push=key=>{events.get('keydown')({key,preventDefault(){}});tick(30);events.get('keyup')({key});tick(2);};
  node('dig').onclick();node('dig').onclick();
  assert.equal(node('dig').dataset.hands,'true');
  push('ArrowLeft');push('ArrowDown');
  assert.deepEqual(wall(),['glass','glass']);
  assert.equal(readWorld().tiles[COTTAGE][37],'stone');
  node('dig').onclick();
  assert.equal(node('dig').dataset.hands,'false');
  node('bike').onclick();
  assert.equal(node('dig').dataset.hands,'true');
  push('ArrowLeft');
  assert.deepEqual(wall(),['glass','glass']);
  node('bike').onclick();
  assert.equal(node('dig').dataset.hands,'false');
  push('ArrowLeft');
  assert.deepEqual(wall(),[null,null]);
});

test('tapping a placed block again removes it, but a double tap or a natural block does not',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.graceFound=true;
  w.points=100;
  w.tiles[8][35]='brick';
  saveWorld(w);
  await import('./game.js?tapAgain');
  tick();
  node('view').onclick();
  node('inventory').children.find(item=>item.dataset.id==='brick').onclick();
  let centre=w.player.y+.85;
  const tap=(x,y)=>{for(const type of ['pointerdown','pointerup'])
    canvas['on'+type](event(width/2+(x+.5-w.player.x-.32)*16,height/2+(y+.5-centre)*16,type));};
  tap(33,8);
  assert.equal(readWorld().tiles[8][33],'brick');
  tap(33,8);
  assert.equal(readWorld().tiles[8][33],'brick');
  tick(15);
  centre=height/32; // The wide view stops at the top of the sky.
  tap(33,8);
  assert.equal(readWorld().tiles[8][33],null);
  tick();
  assert.equal(node('quick-undo').hidden,false);
  node('quick-undo').onclick();
  assert.equal(readWorld().tiles[8][33],'brick');
  tap(35,8);
  assert.equal(readWorld().tiles[8][35],'brick');
});

test('a bouncy brick pays ten stars once until Eleanor lands somewhere else',async()=>{
  const {saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.points=0;
  w.player={x:36.16,y:7.05};
  w.tiles[COTTAGE-1][36]='brick';
  saveWorld(w);
  await import('./game.js?bounceStars');
  tick(20);
  assert.equal(readWorld().points,10);
  tick(120);
  assert.equal(readWorld().points,10);
});

test('every underground level has a friend, and Ivey can swim home from anywhere she starts',()=>{
  for(let offset=-4;offset<=4;offset++){
    const w=createWorld();
    w.villageOffsets=[offset];
    const levels=new Set(residents(w).map(p=>stageAt(p.floor-1)));
    assert.deepEqual([...levels].sort(),[1,2,3,4,5,6,7,8]);
    const ivey=residents(w).find(p=>p.key==='miloFound');
    for(let y=ivey.floor-2;y<ivey.floor;y++)assert.ok(![ 'stone','dirt'].includes(w.tiles[y][ivey.x]),'buried at '+offset);
  }
});

test('every colored lantern costs 100 stars, lights the dark and survives a save',async()=>{
  const {lights}=await import('./world.js'),{lighting}=await import('./simulation.js');
  assert.equal(Object.keys(lights).length,5);
  for(const id of Object.keys(lights)){
    assert.equal(prices[id],100);
    const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.points=105;
    saveWorld(sink(w));
    await import('./game.js?light='+id);
    tick();
    node('view').onclick();
    const item=node('inventory').children.find(b=>b.dataset.id===id);
    assert.ok(item);
    item.onclick();
    for(const type of ['pointerdown','pointerup'])
      canvas['on'+type](event(width/2+(33.5-w.player.x-.32)*16,height/2+(deep+8.5-w.player.y-.85)*16,type));
    const saved=validateWorld(readWorld());
    assert.equal(saved.tiles[deep+8][33],id);
    assert.equal(saved.points,5);
    assert.equal(lighting(saved.tiles,true)[deep+8][33],1);
  }
});

test('a returning player sees the story once, then only from the ? button',async()=>{
  const {node,saveWorld,forgetStory,tick}=mockGame();
  saveWorld(createWorld());
  forgetStory();
  await import('./game.js?storyOnce');
  assert.equal(node('welcome').open,true);
  node('play-now').onclick();
  await import('./game.js?storyAgain');
  tick();
  assert.ok(!node('welcome').open);
  node('story').onclick();
  assert.equal(node('welcome').open,true);
});

test('glass carries light far into the dark, and only running wheels shine',async()=>{
  const {lighting}=await import('./simulation.js');
  const tiles=createWorld().tiles;
  for(let y=98;y<=102;y++)for(let x=10;x<=40;x++)tiles[y][x]='stone';
  tiles[100][11]='lamp';
  for(let x=12;x<=38;x++)tiles[100][x]=null;
  const through=lighting(tiles,true)[100][38];
  for(let x=12;x<=38;x++)tiles[100][x]='glass';
  assert.equal(through,0);
  assert.ok(lighting(tiles,true)[100][38]>.7);
  tiles[100][11]='wheel';
  assert.equal(lighting(tiles,true)[100][38],0);
  assert.ok(lighting(tiles,true,null,new Set([100*WIDTH+11]))[100][38]>.7);
});

test('Eleanor floats and the elevator waits until she finds the scuba gear',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  w.hearts=4;
  assert.equal(w.hasScuba,false);
  saveWorld({...w,hasScuba:false});
  await import('./game.js?noScuba');
  node('home').onclick();
  tick(3);
  for(let i=0;i<4;i++){node('badges').onclick();tick(140);}
  assert.equal(node('level').textContent,'Level 4');
  assert.match(node('clue').textContent,/scuba/);

  const other=mockGame();
  const deep={...createWorld(),hearts:4,hasScuba:false,player:{x:32.16,y:60}};
  other.saveWorld(deep);
  await import('./game.js?floatOnly');
  other.tick(22);
  const floated=other.readWorld().player.y;
  document.activeElement={tagName:'BODY'};
  other.events.get('keydown')({key:'ArrowDown',preventDefault(){}});
  other.tick(15);
  assert.ok(other.readWorld().player.y<=floated+.3);
});

test('touching the scuba gear lets Eleanor keep it',async()=>{
  const {scubaSpot}=await import('./world.js');
  const {saveWorld,readWorld,tick}=mockGame();
  const w={...createWorld(),hearts:3,hasScuba:false,hasPick:true};
  w.player={x:scubaSpot[0]+.2,y:scubaSpot[1]-.4};
  saveWorld(w);
  await import('./game.js?findScuba');
  tick(3);
  assert.equal(readWorld().hasScuba,true);
});

test('old worlds past the ocean can already dive, and honey belongs to real hives',()=>{
  const w=createWorld();
  delete w.hasScuba;
  assert.equal(validateWorld({...w,hearts:3}).hasScuba,false);
  assert.equal(validateWorld({...w,hearts:4}).hasScuba,true);
  w.tiles[9][30]='hive';
  const saved=validateWorld({...w,honey:{[9*WIDTH+30]:.5,[9*WIDTH+31]:.5},waterGoals:['spin','nope'],waterBlooms:9});
  assert.deepEqual(saved.honey,{[9*WIDTH+30]:.5});
  assert.deepEqual(saved.waterGoals,['spin']);
  assert.equal(saved.waterBlooms,3);
});

test('three blooms fill a hive, and tapping it pays 25 stars once plus the honey goal',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld(),key=8*WIDTH+33;
  w.points=0;
  w.tiles[8][33]='hive';
  for(const x of [31,32,34])w.tiles[10][x]='bloom';
  w.honey={[key]:.99};
  saveWorld(w);
  await import('./game.js?honey');
  tick(20);
  assert.equal(readWorld().honey[key],1);
  node('view').onclick();
  const tap=()=>{const p=readWorld().player;for(const type of ['pointerdown','pointerup'])
    canvas['on'+type](event(width/2+(33.5-p.x-.32)*16,height/2+(8.5-p.y-.85)*16,type));};
  tap();
  const after=readWorld();
  assert.equal(after.tiles[8][33],'hive');
  assert.equal(after.points,75);
  assert.deepEqual(after.waterGoals,['honey']);
  assert.ok(after.honey[key]<.1);
});

test('all four water goals make pipes and springs free',async()=>{
  const {waterGoals}=await import('./world.js');
  for(const master of [false,true]){
    const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.points=30;
    w.waterGoals=master?[...waterGoals]:[];
    saveWorld(sink(w));
    await import('./game.js?waterMaster='+master);
    tick();
    node('view').onclick();
    node('inventory').children.find(b=>b.dataset.id==='pipe').onclick();
    for(const type of ['pointerdown','pointerup'])
      canvas['on'+type](event(width/2+(33.5-w.player.x-.32)*16,height/2+(deep+8.5-w.player.y-.85)*16,type));
    const saved=readWorld();
    assert.equal(saved.tiles[deep+8][33],'waterfall'); // A tap in open air, so the water toy falls.
    assert.equal(saved.points,master?30:25);
  }
});

test('a bouncy brick costs 10 stars, and a free sample is labelled as a gift',async()=>{
  assert.equal(prices.brick,10);
  for(const free of [false,true]){
    const {node,saveWorld,tick}=mockGame();
    const w=equippedWorld();
    w.graceFound=true;
    w.freeGifts=free?['brick']:[];
    saveWorld(sink(w));
    await import('./game.js?brickPrice='+free);
    tick();
    assert.equal(node('inventory').children.find(b=>b.dataset.id==='brick').dataset.price,free?'Gift':'\u2605 10');
  }
});

test('swimming against a low rim climbs onto it',async()=>{
  const {events,saveWorld,readWorld,tick}=mockGame();
  const w={...createWorld(),hearts:3,hasScuba:false,hasPick:true};
  w.player={x:49.2,y:46.6};
  saveWorld(w);
  await import('./game.js?climbOut');
  tick(120);
  document.activeElement={tagName:'BODY'};
  events.get('keydown')({key:'ArrowRight',preventDefault(){}});
  tick(200,16);
  assert.equal(readWorld().hasScuba,true);
});

test('bigger pools bring bigger sea life, and the ocean brings everyone',async()=>{
  const {seaLife,visitorAt,visitors}=await import('./sealife.js');
  const {seaFriends,seaFloor}=await import('./world.js');
  const tiles=createWorld().tiles;
  const pool=(w,h)=>new Set(Array.from({length:w*h},(_,i)=>(100+Math.floor(i/w))*WIDTH+(84+i%w)%WIDTH));
  for(let y=94;y<110;y++)for(let x=0;x<WIDTH;x++)tiles[y][x]=y<100?null:'stone';
  const kinds=cells=>[...new Set(seaLife(tiles,cells).map(v=>v.kind))];
  assert.deepEqual(kinds(pool(3,1)),[]);
  assert.deepEqual(kinds(pool(6,1)),['duck','penguin']);
  assert.deepEqual(kinds(pool(8,2)),['duck','turtle','penguin']);
  const big=pool(15,4);
  assert.deepEqual(kinds(big),['duck','turtle','penguin','seahorse','jelly','octopus','dolphin']);
  // Everyone stays inside the pool as they swim.
  for(const v of seaLife(tiles,big))for(let t=0;t<120;t+=1.7){
    const {x}=visitorAt(v,t),half=visitors[v.kind].w/2-.01;
    for(const edge of [x-half,x+half])assert.ok(big.has(v.y*WIDTH+((Math.floor(edge)%WIDTH)+WIDTH)%WIDTH),v.kind);
  }
  // Penguins stay in the cold pools below the ocean.
  const shallow=new Set([...big].map(k=>k-20*WIDTH));
  for(let y=74;y<90;y++)for(let x=0;x<WIDTH;x++)tiles[y][x]=y<80?null:'stone';
  assert.ok(!kinds(shallow).includes('penguin'));
  const ocean=new Set(),w=createWorld();
  for(let x=0;x<WIDTH;x++)for(let y=56;y<seaFloor(x);y++)ocean.add(y*WIDTH+x);
  const all=seaLife(w.tiles,ocean);
  assert.deepEqual([...new Set(all.map(v=>v.kind))],seaFriends.filter(kind=>kind!=='penguin'));
  for(const kind of ['whale','narwhal','dolphin'])assert.equal(all.filter(v=>v.kind===kind).length,1);
  assert.ok(all.length<24);
});

test('streams tug slower than Eleanor swims, falls press down and a burst pool sweeps',async()=>{
  const {waterPush}=await import('./sealife.js');
  const k=100*WIDTH+20,at=(over={})=>waterPush(k,{current:new Map(),basins:new Set(),water:new Set([k,k+WIDTH]),sideFlow:new Map(),dripping:new Set(),...over});
  assert.deepEqual(at(),{x:0,y:0,surge:0});
  assert.equal(at({current:new Map([[k,-1]])}).x,-2);
  assert.ok(at({current:new Map([[k,0]])}).y>0);
  assert.equal(at({current:new Map([[k,1]]),basins:new Set([k])}).x,0);
  const wave=new Map(Array.from({length:8},(_,i)=>[k-4+i,1]));
  assert.ok(at({sideFlow:wave}).x>3.7);
  assert.equal(at({sideFlow:new Map([[k,1]])}).surge,0);
});

test('meeting a sea friend pays ten stars once and is remembered',async()=>{
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.hearts=4;w.points=0;w.player={x:20,y:57};
  w.seaFriends=['duck','shark'];
  saveWorld(w);
  assert.deepEqual(validateWorld(w).seaFriends,['duck']);
  await import('./game.js?seaFriend');
  tick(60);
  const saved=readWorld();
  assert.equal(new Set(saved.seaFriends).size,saved.seaFriends.length);
  assert.ok(saved.seaFriends.length>1);
  assert.match(node('clue').textContent,/Sea friend/);
});

test('Eleanor rides a pipe to its other end, but only when she fits there',async()=>{
  for(const room of [true,false]){
    const {node,events,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    for(let y=6;y<11;y++)for(let x=32;x<=40;x++)w.tiles[y][x]=null;
    for(let x=35;x<=38;x++)w.tiles[10][x]='pipe';
    for(let y=6;y<10;y++)w.tiles[y][36]='wood';
    if(!room)w.tiles[10][39]='wood';
    w.player={x:34.2,y:9.3};
    saveWorld(w);
    await import('./game.js?pipeRide='+room);
    document.activeElement={tagName:'BODY'};
    events.get('keydown')({key:'ArrowRight',preventDefault(){}});
    tick(6);
    // A save in the middle of the ride is already safe at the exit.
    assert.equal(readWorld().player.x>38,room);
    if(!room)assert.match(node('clue').textContent,/more room/);
    tick(20);
    if(room)assert.ok(readWorld().player.x>38.9);
  }
});

test('a pipe route turns corners, wraps around the world and leaves by the nearest open mouth',async()=>{
  const {pipeRoute}=await import('./simulation.js');
  const tiles=Array.from({length:40},()=>Array(WIDTH).fill(null));
  for(const [x,y] of [[WIDTH-2,5],[WIDTH-1,5],[0,5],[0,6],[0,7]])tiles[y][x]='pipe';
  const path=pipeRoute(tiles,WIDTH-2,5,[-1,0],()=>true);
  assert.deepEqual(path[0],{x:WIDTH-3,y:5});
  assert.deepEqual(path.at(-1),{x:WIDTH,y:8});
  assert.equal(path.length,7);
  assert.equal(pipeRoute(tiles,WIDTH-2,5,[-1,0],()=>false),null);
});

test('meeting the last sea friend makes Eleanor Keeper of the Water with a bonus',async()=>{
  const {seaFriends}=await import('./world.js');
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  const {seaLife,visitorAt}=await import('./sealife.js'),{seaFloor}=await import('./world.js'),sea=new Set();
  for(let x=0;x<WIDTH;x++)for(let y=56;y<seaFloor(x);y++)sea.add(y*WIDTH+x);
  w.hearts=4;w.player={x:visitorAt(seaLife(w.tiles,sea).find(v=>v.kind==='duck'),0).x-.32,y:55};
  w.seaFriends=seaFriends.filter(id=>id!=='duck');
  saveWorld(w);
  await import('./game.js?keeper');
  let before=readWorld().points;
  for(let i=0;i<40&&readWorld().seaFriends.length<10;i++){before=readWorld().points;tick(4);}
  assert.equal(readWorld().seaFriends.length,10);
  assert.ok(readWorld().points-before>=110);
  assert.match(node('clue').textContent,/Keeper of the Water/);
});

test('rescued friends build the shared terraces by themselves and never build over Eleanor\'s work',async()=>{
  const {villagePlan}=await import('./wild.js');
  const {node,saveWorld,readWorld,tick}=mockGame(),w=createWorld();
  w.hearts=fares.length;w.victorySeen=true;
  for(const p of residents(w))w[p.key]=true;
  w.player={x:38,y:COTTAGE-1.7};
  const [mx,my]=villagePlan[5];
  w.tiles[my][mx]='glass';w.built[my*WIDTH+mx]=true;
  saveWorld(w);
  await import('./game.js?terrace');
  const pace=[];
  for(let i=0;i<4;i++){tick(1000);pace.push(readWorld().villageBuilt);}
  const saved=readWorld();
  assert.ok(saved.villageBuilt>=10,'progress '+pace);
  assert.equal(saved.tiles[my][mx],'glass');
  const done=villagePlan.slice(0,saved.villageBuilt).filter(([x,y])=>saved.tiles[y][x]!==null);
  assert.ok(done.length>=saved.villageBuilt-2);
  assert.ok(done.some(([x,y])=>saved.tiles[y][x].startsWith('gift')));
  assert.ok(node('level'));
});

test('Ding Ding follows Eleanor out of the cottage without digging up its floor',async()=>{
  const {saveWorld,readWorld,tick}=mockGame(),w=createWorld();
  w.player={x:28,y:SURFACE-1.7};
  saveWorld(w);
  await import('./game.js?tidyFox');
  tick(900);
  const {tiles}=readWorld();
  for(let x=31;x<=45;x++)if(x!==41)for(const y of [COTTAGE,SURFACE])assert.equal(tiles[y][x],'stone',[x,y]+'');
});

test('pressing down in a locked elevator says how many hearts it needs',async()=>{
  const {node,events,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  Object.assign(w,{hasPick:true,bank:1});
  w.player={x:41.16,y:COTTAGE-1.7};
  saveWorld(w);
  document.activeElement={tagName:'BODY'};
  await import('./game.js?lockedlift');
  tick(3);
  events.get('keydown')({key:'ArrowDown',preventDefault(){}});
  tick(4);
  assert.match(node('clue').textContent,/locked\. Find 1 more gem!/);
  assert.ok(Math.abs(readWorld().player.y-w.player.y)<.2);
});

test('Eleanor rests at one float line on every pool, even part-way up a tile',async()=>{
  const {saveWorld,readWorld,tick,events}=mockGame();
  document.activeElement={tagName:'BODY'};
  const w=createWorld();
  Object.assign(w,{hearts:3,hasPick:true,hasScuba:true});
  for(let x=14;x<=30;x++)for(let y=26;y<=35;y++)w.tiles[y][x]=y===35||x===14||x===30?'glass':null;
  // Three full rows and part of a fourth, which settle flat between two tiles.
  w.rainWater=[];
  for(let y=32;y<35;y++)for(let x=15;x<30;x++)w.rainWater.push(y*WIDTH+x);
  for(let x=15;x<22;x++)w.rainWater.push(31*WIDTH+x);
  w.player={x:18,y:30};
  saveWorld(w);
  await import('./game.js?floatline');
  tick(90);
  const level=35-(45+7)/15,rest=readWorld().player.y;
  assert.ok(Math.abs(rest+.95-level)<.1,'rests at '+rest);
  events.get('keydown')({key:'ArrowRight',preventDefault(){}});
  tick(45);
  events.get('keyup')({key:'ArrowRight',preventDefault(){}});
  assert.ok(readWorld().player.x>21);
  assert.ok(Math.abs(readWorld().player.y-rest)<.1,'keeps its height across the pool');
});

test('rescues pay stars, and only real hearts pay for the elevator',async()=>{
  const {rescueSamples}=await import('./world.js');
  const {node,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.hearts=1;w.bank=1;w.player={x:43.2,y:22.3};
  for(let x=43;x<=46;x++)for(let y=20;y<24;y++)w.tiles[y][x]=null;
  saveWorld(w);
  await import('./game.js?rescueStars');
  tick(700,16);
  for(let n=1;n<=9&&node('lift-math').open;n++)node('digits').onclick({target:{tagName:'BUTTON',textContent:String(n)}});
  tick(2);
  const after=readWorld();
  assert.equal(after.mommyFound,true);
  assert.ok(rescueSamples.mommyFound);
  assert.equal(after.bank,1);
  assert.equal(after.hearts,1);
});

test('walking climbs a single step instead of digging under it',async()=>{
  const {events,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.hearts=8;w.bank=0;
  for(let x=60;x<76;x++)for(let y=100;y<108;y++)w.tiles[y][x]=y===107||(x>=66&&y===106)?'stone':null;
  w.player={x:63,y:107-1.7};
  saveWorld(w);
  await import('./game.js?stairs');
  document.activeElement={tagName:'BODY'};
  events.get('keydown')({key:'ArrowRight',preventDefault(){}});
  tick(70,16);
  const after=readWorld();
  assert.ok(after.player.x>66,'x '+after.player.x);
  assert.equal(after.tiles[106][66],'stone');
  assert.ok(Math.abs(after.player.y-(106-1.7))<.05);
});

test('a stable grants Aunt Sumi her wish once',async()=>{
  const {saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.sumiFound=true;w.points=0;w.player={x:51,y:SURFACE-1.7};
  for(const x of [47,48,49]){w.tiles[7][x]='wood';w.built[7*WIDTH+x]=true;for(let y=8;y<12;y++)w.tiles[y][x]=null;}
  w.tiles[8][47]='lamp';
  saveWorld(w);
  await import('./game.js?wish');
  tick(30);
  assert.deepEqual(readWorld().wishes,[]);
  w.tiles[11][49]='plant';w.points=0;
  saveWorld(w);
  await import('./game.js?wishDone');
  tick(200);
  const after=readWorld();
  assert.deepEqual(after.wishes,['sumiFound']);
  assert.ok(after.points>=100&&after.points<200,'points '+after.points);
});

test('a sleepy Eleanor rests on a cosy bed, wakes in daylight and earns stars for each cosy part',async()=>{
  const {saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  Object.assign(w,{hasPick:true,hearts:1,tired:1,night:true,points:0,player:{x:28.2,y:22.3}});
  for(const [x,y,id] of [[27,20,'lamp'],[27,23,'plant']])w.tiles[y][x]=id;
  saveWorld(w);
  await import('./game.js?nap');
  tick(500);
  const after=readWorld();
  assert.equal(after.night,false);
  assert.ok(after.tired<.1,'tired '+after.tired);
  // A new animal nearby may add a few more.
  assert.ok(after.points>=45&&after.points<100,'points '+after.points);
});

test('without a bed Eleanor stays sleepy but can still play',async()=>{
  const {node,events,saveWorld,readWorld,tick}=mockGame();
  const w=createWorld();
  Object.assign(w,{hasPick:true,tired:1,player:{x:37,y:COTTAGE-1.7}});
  saveWorld(w);
  await import('./game.js?noBed');
  tick(3);
  assert.match(node('clue').textContent,/sleepy/i);
  document.activeElement={tagName:'BODY'};
  events.get('keydown')({key:'ArrowLeft',preventDefault(){}});
  tick(40,16);
  assert.ok(readWorld().player.x<36);
  assert.equal(readWorld().tired,1);
});

test('new toys arrive level by level',async()=>{
  const count=[];
  for(const hearts of [0,1,2,3]){
    const {node,saveWorld,tick}=mockGame(),w=createWorld();
    w.hearts=hearts;
    saveWorld(w);
    await import('./game.js?kit='+hearts);
    tick();
    count.push(node('inventory').children.filter(item=>!item.hidden).length);
  }
  // Every lantern color shares one tile.
  assert.deepEqual(count,[4,7,9,9]);
});
test('blocks come out of the bag first, then cost stars, and go back when taken away',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.points=20;w.bag={wood:3};
  saveWorld(w);
  await import('./game.js?bag');
  tick();
  node('view').onclick();
  const gold=node('inventory').children.find(b=>b.dataset.id==='wood');
  assert.equal(gold.dataset.price,'\u00d73');
  gold.onclick();
  tick(3); // The wide view stops at the top of the sky.
  const point=(x,type)=>event(width/2+(x+.5-w.player.x-.32)*16,8.5*16,type);
  canvas.onpointerdown(point(32,'pointerdown'));
  canvas.onpointerup(point(37,'pointerup'));
  // Three from the bag, two for ten stars each, and none left for the last.
  assert.deepEqual(readWorld().tiles[8].slice(32,38),[...Array(5).fill('wood'),null]);
  assert.equal(readWorld().points,0);
  assert.deepEqual(readWorld().bag,{});
  tick(40);
  canvas.onpointerdown(point(34,'pointerdown'));
  canvas.onpointerup(point(34,'pointerup'));
  assert.equal(readWorld().tiles[8][34],null);
  assert.deepEqual(readWorld().bag,{wood:1});
  assert.equal(readWorld().points,0);
  node('undo').onclick();
  assert.equal(readWorld().tiles[8][34],'wood');
  assert.deepEqual(readWorld().bag,{});
  node('undo').onclick();
  assert.deepEqual(readWorld().bag,{wood:3});
  assert.equal(readWorld().points,20);
});

test('a friend beside Eleanor pushes a stuck block away, but never one she built',async()=>{
  for(const built of [false,true]){
    const {saveWorld,readWorld,tick}=mockGame();
    const w=createWorld();
    w.hearts=1;
    // A closed little room on Level 2 with Mom and Eleanor inside.
    for(let y=20;y<=24;y++)for(let x=42;x<=48;x++)w.tiles[y][x]=x>42&&x<48&&y>21&&y<24?null:'stone';
    if(built)for(let y=20;y<=24;y++)w.built[y*WIDTH+42]=true;
    w.player={x:45.16,y:22.3};
    saveWorld(w);
    await import('./game.js?pushes='+built);
    tick(700);
    const wall=[20,21,22,23,24].map(y=>readWorld().tiles[y][42]);
    assert.equal(wall.includes(null),!built);
  }
});

test('a tired Eleanor goes to bed from anywhere, a tap wakes her, and the night was busy',async()=>{
  const {node,canvas,event,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  Object.assign(w,{hearts:1,tired:1,night:true,player:{x:37.16,y:COTTAGE-1.7}});
  w.tiles[SURFACE-1][60]='bed';w.built[(SURFACE-1)*WIDTH+60]=true;
  w.tiles[SURFACE-1][62]='plant';w.built[(SURFACE-1)*WIDTH+62]=true;
  saveWorld(w);
  await import('./game.js?bedtime');
  tick(3);
  assert.equal(node('sleep').hidden,false);
  node('sleep').onclick();
  tick(70,16);
  assert.ok(Math.abs(readWorld().player.x-60.16)<.1);
  assert.equal(readWorld().night,true);
  canvas.onpointerdown(event(500,300,'pointerdown'));
  tick(30,16);
  assert.equal(readWorld().night,false);
  assert.ok(readWorld().tired<.1);
  assert.match(node('clue').textContent,/While you slept/);
});
test('evening comes when Eleanor gets tired',async()=>{
  const {saveWorld,readWorld,tick}=mockGame(),w=equippedWorld();
  w.tired=.799;
  saveWorld(w);
  await import('./game.js?evening');
  tick(60,16);
  assert.equal(readWorld().night,true);
});

test('a watered plant never multiplies, and one spot pays for one bloom',async()=>{
  const {node,canvas,event,width,height,saveWorld,readWorld,tick}=mockGame();
  const w=equippedWorld();
  w.mommyFound=true;w.points=0;w.freeGifts=[];w.bag={plant:1};
  // Wild cave flowers bloom by themselves and would add stars of their own.
  for(const row of w.tiles)row.forEach((id,x)=>{if(id==='plant')row[x]=null;});
  // Out of reach of Ding Ding, who would take the taps.
  w.tiles[11][50]=null;
  saveWorld(w);
  await import('./game.js?onePlant');
  tick();
  node('view').onclick();
  node('inventory').children.find(b=>b.dataset.id==='plant').onclick();
  tick(3);
  const point=type=>event(width/2+(50.5-w.player.x-.32)*16,11.5*16,type);
  const tap=()=>{canvas.onpointerdown(point('pointerdown'));canvas.onpointerup(point('pointerup'));tick(14);};
  for(let round=0;round<3;round++){
    for(const id of ['plant','bud','bloom']){
      tap();
      assert.equal(readWorld().tiles[11][50],id);
      assert.equal(readWorld().bag.plant||0,0,id+' in round '+round);
    }
    tap();
    assert.equal(readWorld().tiles[11][50],null);
    assert.deepEqual(readWorld().bag,{plant:1});
    assert.equal(readWorld().points,5);
  }
});

test('holding up in a narrow shaft builds a ladder out, even with no stars',async()=>{
  for(const [points,left] of [[60,true],[0,false]]){
    const {events,saveWorld,readWorld,tick}=mockGame();
    const w=equippedWorld();
    w.hearts=8;w.bank=0;w.points=points;w.bag={};w.freeGifts=[];
    for(let y=98;y<112;y++)for(let x=58;x<68;x++)w.tiles[y][x]=y<102?null:'stone';
    for(let y=102;y<110;y++)w.tiles[y][62]=null;
    w.player={x:62.16,y:110-1.7};
    saveWorld(w);
    await import('./game.js?climbOut='+points);
    document.activeElement={tagName:'BODY'};
    tick(5,16);
    events.get('keydown')({key:'w',preventDefault(){}});
    tick(10,16);
    assert.equal(readWorld().tiles[109][62],null,'a short press only jumps');
    tick(290,16);
    const after=readWorld();
    assert.ok(after.player.y<101,'climbed to '+after.player.y);
    for(let y=102;y<110;y++)assert.equal(after.tiles[y][62],'ladder','row '+y);
    assert.equal(after.tiles[101][62],null,'stops at the top');
    if(left)assert.equal(after.points,points-8*prices.ladder);
    else assert.equal(after.points,0);
  }
});

// A quiet room deep down, with Eleanor at the foot of whatever is built in it.
async function climbRoom(name,build,x=62.16,y=104.3){
  const game=mockGame(),w=equippedWorld();
  w.hearts=8;w.bank=0;w.bag={};
  for(let r=94;r<112;r++)for(let c=54;c<76;c++)w.tiles[r][c]=r<106?null:'stone';
  build(w.tiles);
  w.player={x,y};
  game.saveWorld(w);
  await import('./game.js?climb='+name);
  document.activeElement={tagName:'BODY'};
  game.tick(5,16);
  const key=(type,k)=>game.events.get(type)({key:k,preventDefault(){}});
  return {...game,hold:(k,n)=>{key('keydown',k);game.tick(n,16);key('keyup',k);game.tick(20,16);return game.readWorld().player;}};
}
const near=(p,x,y)=>assert.ok(Math.abs(p.x-x)<.1&&Math.abs(p.y-y)<.06,JSON.stringify(p)+' is not '+[x,y]);

test('at the top of a ladder Eleanor climbs onto the next brick, level or one higher, on either side',async()=>{
  const wall=(tiles,top,from,to)=>{for(let y=100;y<106;y++)tiles[y][62]='ladder';for(let y=top;y<106;y++)for(let x=from;x<to;x++)tiles[y][x]='stone';};
  near((await climbRoom('right',t=>wall(t,100,63,68))).hold('w',170),63.18,98.3);
  near((await climbRoom('higher',t=>wall(t,99,63,68))).hold('w',170),63.18,97.3);
  near((await climbRoom('left',t=>wall(t,100,57,62))).hold('w',170),61.18,98.3);
});

test('on a free ladder she stands on the top rung, and a staircase leads onto the next brick',async()=>{
  near((await climbRoom('perch',t=>{for(let y=100;y<106;y++)t[y][62]='ladder';})).hold('w',170),62.16,98.3);
  near((await climbRoom('stairs',t=>{for(let y=100;y<106;y++){t[y][62]=t[y][63]='ladder';for(let x=64;x<70;x++)t[y][x]='stone';}})).hold('w',330),64.18,98.3);
});

test('the home button asks first, then brings Eleanor to Level 1 with everything she has',async()=>{
  const {node,readWorld,tick}=await climbRoom('home',()=>{});
  const before=readWorld();
  assert.equal(node('go-home').hidden,false);
  node('go-home').onclick();
  assert.equal(node('home-ask').open,true);
  node('home-no').onclick();tick(3,16);
  assert.ok(readWorld().player.y>90);
  node('go-home').onclick();node('home-yes').onclick();tick(5,16);
  const after=readWorld();
  assert.ok(after.player.y<12);
  assert.equal(after.points,before.points);
  assert.equal(after.hearts,before.hearts);
  assert.equal(node('go-home').hidden,true);
});

test('holding jump on a long drop floats down, a short hop stays quick, and no wall is dug on the way',async()=>{
  const fall=async(name,held,x=62.16)=>{
    const game=await climbRoom(name,()=>{},x,94.3);
    if(held)game.events.get('keydown')({key:' ',preventDefault(){}});
    let frames=0;
    while(game.readWorld().player.y<104.2&&frames<600){game.tick(1,16);frames++;}
    return frames;
  };
  const drop=await fall('drop',false),glide=await fall('glide',true);
  assert.ok(glide>drop*2.5,glide+' frames against '+drop);
  const hop=async(name,frames)=>{
    const game=await climbRoom(name,()=>{});
    game.events.get('keydown')({key:' ',preventDefault(){}});
    game.tick(frames,16);
    if(frames<9)game.events.get('keyup')({key:' '});
    let n=frames;
    while(game.readWorld().player.y<104.29&&n<300){game.tick(1,16);n++;}
    return n;
  };
  assert.ok(Math.abs(await hop('tapHop',5)-await hop('heldHop',10))<4);
  const game=await climbRoom('glideWall',t=>{for(let y=94;y<106;y++)t[y][64]='stone';},62.16,94.3);
  for(const k of [' ','d'])game.events.get('keydown')({key:k,preventDefault(){}});
  game.tick(120,16);
  assert.ok(game.readWorld().tiles.slice(94,102).every(r=>r[64]==='stone'));
});

test('wind lifts Eleanor to a ledge only while jump is held, and carries her across a gap',async()=>{
  const lift=async(name,held)=>{
    const game=await climbRoom(name,t=>{t[105][62]='fan';for(let y=97;y<106;y++)for(let x=64;x<68;x++)t[y][x]='stone';});
    if(held)game.events.get('keydown')({key:' ',preventDefault(){}});
    game.tick(260,16);
    return game;
  };
  assert.ok((await lift('noWind',false)).readWorld().player.y>104);
  const game=await lift('windUp',true),up=game.readWorld().player.y;
  assert.ok(up<95.4&&up>93.5,String(up));
  game.events.get('keydown')({key:'d',preventDefault(){}});game.tick(26,16);
  game.events.get('keyup')({key:'d'});game.events.get('keyup')({key:' '});game.tick(80,16);
  near(game.readWorld().player,game.readWorld().player.x,95.3);
  const side=await climbRoom('windSide',t=>{t[97][60]='stone';t[97][61]='fan';},61.2,95.6);
  side.events.get('keydown')({key:' ',preventDefault(){}});side.tick(110,16);
  const p=side.readWorld().player;
  assert.ok(p.x>66&&p.y<101,JSON.stringify(p));
});

test('a fan spreads each flower seed to a spot once and no block is dug on the way up',async()=>{
  const game=await climbRoom('windSeed',t=>{t[105][62]='fan';t[105][61]='bloom';for(let x=54;x<76;x++)if(x!==61&&x!==62)t[106][x]='dirt';t[100][62]='stone';},66.16);
  game.tick(3600,16);
  const row=game.readWorld().tiles[105];
  assert.ok(row.filter(id=>id==='plant'||id==='bud').length>=1,String(row.slice(54,76)));
  const cap=await climbRoom('windRoof',t=>{t[105][62]='fan';t[100][62]='stone';});
  cap.events.get('keydown')({key:' ',preventDefault(){}});cap.tick(200,16);
  assert.equal(cap.readWorld().tiles[100][62],'stone');
});

test('one rope toy makes a ladder or a bridge from the swipe or the place, at one price',async()=>{
  const start=async(name,build)=>{
    const game=await climbRoom(name,build,56.16);
    const {node,canvas,event,width,height}=game;
    node('view').onclick();
    node('inventory').children.find(i=>i.dataset.id==='ladder').onclick();
    assert.ok(!node('inventory').children.some(i=>i.dataset.id==='bridge'));
    game.tick(3);
    const p=game.readWorld().player,at=(x,y,type)=>event(width/2+(x+.5-p.x-.32)*16,height/2+(y+.5-p.y-.85)*16,type);
    return {...game,swipe:(a,b)=>{canvas.onpointerdown(at(...a,'pointerdown'));if(b)canvas.onpointermove(at(...b,'pointermove'));canvas.onpointerup(at(...(b||a),'pointerup'));return game.readWorld();}};
  };
  // A shelf on both sides of a hole four wide.
  const hole=t=>{for(let y=100;y<106;y++)for(const x of [60,61,66,67])t[y][x]='stone';};
  const across=await start('ropeSwipe',()=>{});
  let w=across.swipe([63,102],[67,102]);
  assert.deepEqual(w.tiles[102].slice(63,68),Array(5).fill('bridge'));
  w=(await start('ropeUp',()=>{})).swipe([70,102],[70,98]);
  for(let y=98;y<=102;y++)assert.equal(w.tiles[y][70],'ladder');
  const tap=await start('ropeTap',hole);
  assert.deepEqual(tap.swipe([62,100]).tiles[100].slice(62,66),Array(4).fill('bridge'));
  // Taking either one back fills the same pile.
  tap.tick(30,16);
  w=tap.swipe([63,100]);
  assert.equal(w.tiles[100][63],null);assert.equal(w.bag.ladder,1);assert.equal(w.bag.bridge,undefined);
  const lower=await start('ropeLow',hole);
  w=lower.swipe([62,102]);
  assert.equal(w.tiles[102][62],'ladder');assert.equal(w.tiles[102][63],null);
  // A ladder begun under a bridge ties on to it above and reaches the floor below.
  const joined=await start('ropeJoin',t=>{for(let x=60;x<67;x++)t[101][x]='bridge';});
  w=joined.swipe([63,103]);
  for(let y=101;y<106;y++)assert.equal(w.tiles[y][63],'ladder','row '+y);
  // A bridge reaches out to a ladder and stops there.
  const reach=await start('ropeReach',t=>{for(let y=99;y<106;y++)t[y][66]='ladder';for(let y=101;y<106;y++)for(const x of [60,61])t[y][x]='stone';});
  w=reach.swipe([62,101]);
  assert.deepEqual(w.tiles[101].slice(61,67),['stone','bridge','bridge','bridge','bridge','ladder']);
});

test('Eleanor walks a bridge straight past a ladder that crosses it, and climbs down when asked',async()=>{
  const build=t=>{for(let x=58;x<72;x++)t[100][x]='bridge';for(let y=100;y<106;y++)t[y][64]='ladder';};
  const game=await climbRoom('ropeCross',build,60.16,98.3);
  const p=game.hold('d',90);
  assert.ok(p.x>66,JSON.stringify(p));assert.ok(Math.abs(p.y-98.3)<.03,JSON.stringify(p));
  const down=await climbRoom('ropeDown',build,64.16,98.3);
  assert.ok(Math.abs(down.readWorld().player.y-98.3)<.03);
  assert.ok(down.hold('s',90).y>101);
});

test('one water toy makes a pipe, a waterfall or a spring from the swipe or the place',async()=>{
  const place=async(name,from,to)=>{
    const game=await climbRoom(name,t=>{for(let x=60;x<72;x++)t[97][x]='stone';},56.16);
    const {node,canvas,event,width,height}=game;
    node('view').onclick();
    assert.ok(!node('inventory').children.some(i=>['spring','waterfall'].includes(i.dataset.id)));
    node('inventory').children.find(i=>i.dataset.id==='pipe').onclick();
    game.tick(3);
    const p=game.readWorld().player,at=(x,y,type)=>event(width/2+(x+.5-p.x-.32)*16,height/2+(y+.5-p.y-.85)*16,type);
    canvas.onpointerdown(at(...from,'pointerdown'));if(to)canvas.onpointermove(at(...to,'pointermove'));canvas.onpointerup(at(...(to||from),'pointerup'));
    return game.readWorld().tiles;
  };
  assert.equal((await place('waterTop',[64,98]))[98][64],'waterfall');
  assert.equal((await place('waterFloor',[64,105]))[105][64],'spring');
  assert.deepEqual((await place('waterSwipe',[64,102],[65,102]))[102].slice(64,66),['pipe','pipe']);
});

test('a game closed while Eleanor flies high opens again, and an unreadable save is set aside',async()=>{
  const {validateWorld}=await import('./world.js');
  const w=createWorld();w.points=77;w.player={x:60,y:-16.6};
  const again=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.equal(again.points,77);assert.equal(again.player.y,-16.6);
  const {saveWorld,readWorld,tick}=mockGame();
  saveWorld(w);
  await import('./game.js?highSave');
  tick(3,16);
  assert.equal(readWorld().points,77);
  mockGame();
  const key='eleanor-craft-world-v1',broken='{"version":4,"tiles":[]}';
  localStorage.setItem(key,broken);
  await import('./game.js?brokenSave');
  assert.equal(localStorage.getItem(key+'-unreadable'),broken);
});

test('a missing gem can be bought for 500 stars, opens the elevator, and never goes below zero',async()=>{
  const {gemPrice}=await import('./world.js');
  for(const [points,left,hearts] of [[gemPrice+20,20,1],[gemPrice-1,gemPrice-1,0]]){
    const {node,saveWorld,readWorld,tick}=mockGame();
    const w=createWorld();
    Object.assign(w,{bank:1,points,player:{x:38,y:COTTAGE-1.7}});
    saveWorld(w);
    await import('./game.js?gemShop='+points);
    tick(3);
    node('badges').onclick();
    assert.equal(!!node('gem-shop').open,points>=gemPrice);
    node('gem-buy').onclick();
    node('gem-buy').onclick(); // A double tap buys only what is needed.
    tick(3);
    assert.equal(readWorld().points,left);
    assert.equal(readWorld().hearts,hearts);
    assert.equal(readWorld().bank,hearts?0:1);
  }
});

test('a sleepy Eleanor needs two hits for each block, and one after a rest',async()=>{
  const dig=async tired=>{
    const game=await climbRoom('drowsy'+tired,()=>{});
    const w=game.readWorld();w.tired=tired;game.saveWorld(w);
    await import('./game.js?drowsyDig='+tired);
    game.tick(5,16);
    game.events.get('keydown')({key:'s',preventDefault(){}});
    let n=0;
    while(game.readWorld().tiles[107][62]!==null&&n<300){game.tick(1,16);n++;}
    return n;
  };
  const fresh=await dig(0),sleepy=await dig(1);
  assert.ok(sleepy>fresh+20&&sleepy<120,sleepy+' frames against '+fresh);
});

test('three sky gems build the elevator up, and a game saved in the sky reopens there',async()=>{
  const game=await climbRoom('skyRide',()=>{},32.18,-5.2);
  game.tick(30,16);
  assert.deepEqual(game.readWorld().sky.gems.length,1);
  assert.equal(game.readWorld().sky.open,false);
  const w=game.readWorld();
  w.sky={gems:[0,1,2],open:true,stars:[]};w.player={x:41.16,y:9.3};
  game.saveWorld(w);
  await import('./game.js?skyUp=1');
  game.tick(10,16);
  game.node('lift-up').onclick();
  game.tick(500,16);
  let p=game.readWorld().player;
  assert.ok(Math.abs(p.y+15.7)<.1,'on the dock, not '+p.y);
  await import('./game.js?skyAgain=1');
  game.tick(60,16);
  p=game.readWorld().player;
  assert.ok(Math.abs(p.y+15.7)<.1,'still on the dock, not '+p.y);
  assert.equal(game.readWorld().sky.open,true);
});

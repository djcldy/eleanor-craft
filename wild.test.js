import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,grantRescue,WIDTH,HEIGHT,SURFACE,treasures,activeHearts,solid,overlapsSolid,wildFriends} from './world.js';
import {lighting} from './simulation.js';
import {habitat,lampAt,levelLights,wildlife,createAnimal,stepAnimal,villagePlan} from './wild.js';
import {sprites,pose} from './models.js';

function cave(lamp,floor='stone'){
  const w=createWorld();
  for(let x=4;x<=24;x++){for(let y=96;y<100;y++)w.tiles[y][x]=null;w.tiles[100][x]=floor;}
  w.tiles[96][14]=lamp;w.built[96*WIDTH+14]=true;
  const sources=new Int32Array(WIDTH*HEIGHT),light=lighting(w.tiles,false,sources);
  return habitat(w,{light,sources,water:new Set()},[4,24,94,101]);
}
test('each light color grows its own plants and brings its own animals',()=>{
  for(const [lamp,plant,animal] of [['lampBlue','crystal','beetle'],['lampGreen','fern','gecko'],['lampPink','blossom','snail'],['lampPurple','toadstool','bat']]){
    const {plants,homes}=cave(lamp);
    assert.ok(plants.size>4,lamp);
    assert.deepEqual([...new Set([...plants.values()].map(p=>p.kind))],[plant]);
    assert.ok(homes.some(h=>h.kind===animal),lamp+' brings '+animal);
  }
  assert.deepEqual(cave('lamp').homes.map(h=>h.kind),['moth']);
  assert.equal(cave('lampBlue','brick').plants.size>0&&[...cave('lampBlue','brick').plants.values()].some(p=>p.up),false);
});
test('lanterns in the mine take their level color, but one you place keeps its own',()=>{
  const w=createWorld(),k=20*WIDTH+28;
  assert.equal(w.tiles[20][28],'lamp');
  assert.equal(lampAt(w,k),levelLights[1]);
  w.built[k]=true;
  assert.equal(lampAt(w,k),'lamp');
  assert.ok(new Set(levelLights).size>=5);
});
test('bunnies and birds fill the top level, and animals never walk through walls or into holes',()=>{
  const w=createWorld(),sources=new Int32Array(WIDTH*HEIGHT),light=lighting(w.tiles,false,sources);
  const {homes}=habitat(w,{light,sources,water:new Set()},[0,WIDTH-1,1,SURFACE]);
  const count=kind=>homes.filter(h=>h.kind===kind).length;
  // Enough to feel alive, few enough to be a treat.
  assert.ok(count('bunny')>=3&&count('bunny')<=8,'bunnies '+count('bunny'));
  assert.ok(count('bird')>=3&&count('bird')<=8,'birds '+count('bird'));
  const perches=homes.filter(h=>h.kind==='bird');
  for(const h of homes){
    const a=createAnimal(h);
    for(let i=0;i<900;i++){
      stepAnimal(a,w.tiles,{x:i%300<60?a.x:-99,y:a.y-1.7,vx:5},.05,Math.random,perches);
      if(a.kind==='bunny'){
        assert.ok(!solid(w.tiles[Math.floor(a.y-.1)][((Math.floor(a.x)%WIDTH)+WIDTH)%WIDTH]));
        assert.ok(solid(w.tiles[Math.floor(a.y+.02)][((Math.floor(a.x)%WIDTH)+WIDTH)%WIDTH]));
      }
    }
    assert.ok(!a.gone,h.kind);
  }
});
test('the friends\' terraces leave hearts, the cottage and the path below clear',()=>{
  const w=createWorld();
  for(const [x,y,id] of villagePlan){
    assert.equal(w.tiles[y][x],null,[x,y]+'');
    assert.ok(!treasures.some(([a,b],i)=>activeHearts.has(i)&&a===x&&b===y));
    w.tiles[y][x]=id==='gift'?'giftmommyFound':id;
  }
  for(let x=23;x<30;x++)assert.ok(!overlapsSolid(w.tiles,x+.16,SURFACE-1.7));
  for(let x=47;x<53;x++)assert.ok(!overlapsSolid(w.tiles,x+.16,SURFACE-1.7));
  assert.doesNotThrow(()=>validateWorld(JSON.parse(JSON.stringify(w))));
});
test('wild friends and building progress survive a save',()=>{
  const w=createWorld();
  assert.deepEqual(Object.keys(wildlife),wildFriends);
  w.wildFriends=['bunny','dragon'];w.villageBuilt=7;
  const saved=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.deepEqual(saved.wildFriends,['bunny']);
  assert.equal(saved.villageBuilt,7);
});
test('every model turns all the way around with solid geometry',()=>{
  for(const [kind,[w,h,frames]] of Object.entries(sprites))for(let f=0;f<frames;f++)for(const yaw of [0,-.8,-1.57,-Math.PI]){
    const faces=pose(kind,f,yaw);
    assert.ok(faces.length>=4,kind);
    for(const {points,color} of faces){
      assert.match(color,/^#[0-9a-f]{6}$/);
      for(const [x,y] of points)assert.ok(Number.isFinite(x+y)&&Math.abs(x)<=w/32+.12&&Math.abs(y)<=h/16+.1,kind+' '+[x,y]);
    }
  }
});
test('a cottage floor chewed up in an older save is mended once, and later digging stays dug',()=>{
  const w=createWorld();
  w.tiles[11][32]=null;w.tiles[12][33]=null;
  assert.equal(validateWorld(JSON.parse(JSON.stringify(w))).tiles[11][32],null);
  delete w.cottageMended;
  const saved=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.equal(saved.tiles[11][32],'stone');
  assert.equal(saved.tiles[12][33],'stone');
});

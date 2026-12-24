import test from 'node:test';
import assert from 'node:assert/strict';
import {activeHearts,grantRescue,rescueSamples,materials,residents,rescueRoute,routeBlock,claimHeart,heartMeter,unlockNext,availableHeart,liftColumn,seaFloor,depthLimit,meadowHearts,cottageHearts,fares,treasures,goals,stageAt,liftStops,createWorld,validateWorld,overlapsSolid,SURFACE,HEIGHT,WIDTH} from './world.js';
test('starter home has a clear spawn, connected elevator, and bedroom',()=>{
  const w=createWorld();assert.equal(overlapsSolid(w.tiles,w.player.x,w.player.y),false);
  for(let y=9;y<=34;y++)assert.equal(w.tiles[y][41],'rail');
  for(let y=10;y<=33;y++)assert.equal(overlapsSolid(w.tiles,41,y),false);
  assert.equal(w.tiles[23][28],'bed');assert.equal(w.tiles[SURFACE][0],'grass');
});
test('exports round trip and imports cannot reference the original tile array',()=>{
  const original=createWorld();const loaded=validateWorld(JSON.parse(JSON.stringify(original)));assert.deepEqual(loaded,original);
  const copy=validateWorld(original);copy.tiles[0][0]='wood';assert.equal(original.tiles[0][0],null);
});
test('rejects malformed worlds and invalid player positions',()=>{
  for(const mutate of [w=>w.tiles.pop(),w=>w.tiles[0].pop(),w=>w.tiles[0][0]='unknown',w=>w.player.x=-1,w=>w.player.y=HEIGHT,w=>w.player.x=Infinity,w=>w.version=5,w=>w.night='yes']){const w=createWorld();mutate(w);assert.throws(()=>validateWorld(w));}
  assert.throws(()=>validateWorld(null));
});
test('collision stops at walls and world bounds while furniture stays passable',()=>{
  const w=createWorld();assert.equal(overlapsSolid(w.tiles,-1,1),false);assert.equal(overlapsSolid(w.tiles,WIDTH,1),false);assert.equal(overlapsSolid(w.tiles,1,HEIGHT),true);assert.equal(overlapsSolid(w.tiles,0,SURFACE),true);assert.equal(overlapsSolid(w.tiles,28,22),false);w.tiles[10][0]='wood';assert.equal(overlapsSolid(w.tiles,WIDTH-.25,10),true);w.tiles[10][WIDTH-1]='wood';assert.equal(overlapsSolid(w.tiles,-.25,10),true);
});

test('original saves gain deeper rock while keeping builds and unlocked bricks',()=>{
  const w=createWorld();
  w.version=1;
  w.tiles.length=48;
  w.tiles[45][12]='prism';
  w.hearts=6;
  const loaded=validateWorld(w);
  assert.equal(loaded.tiles.length,HEIGHT);
  assert.equal(loaded.tiles[45][12],'prism');
  assert.equal(loaded.tiles[HEIGHT-1][12],'stone');
  assert.equal(loaded.hearts,6);
});

test('each elevator landing has a task until the final destination',()=>{
  assert.equal(liftStops.length,goals.length+1);
  liftStops.forEach((floor,i)=>assert.equal(stageAt(floor-.35),i));
  const {tiles}=createWorld();
  for(const id of goals)assert.ok(id==='swim'||materials.some(m=>m.id===id));
  assert.equal(goals[0],'brick');
  assert.equal(goals[3],'lamp');
  for(const [i,x,y] of [[1,38,23],[2,44,34]]){
    assert.equal(tiles[y][x],goals[i]);
    assert.equal(stageAt(y),i);
  }
});

test('tasks and spare hearts survive reloads and older saves retain their progress',()=>{
  const w=createWorld();
  w.taskDone=true;
  w.bank=3;
  assert.deepEqual(validateWorld(w),w);
  delete w.bank;
  delete w.stationsAdded;
  w.halfHeart=true;
  w.hearts=2;
  w.tiles[34][44]='lamp';
  const migrated=validateWorld(w);
  assert.equal(migrated.bank,1);
  assert.equal(migrated.hearts,2);
  assert.equal(migrated.tiles[34][44],'lamp');
});

test('legacy mines keep heart IDs, unlocked floors, family and purchases',()=>{
  const old=createWorld();
  old.tiles.length=120;
  delete old.cavesAdded;
  old.mommyFound=true;
  old.tiles[84][36]='moon';
  old.owned=['opal'];
  old.hearts=6;
  old.collected=[0,1,2];
  const loaded=validateWorld(old);
  assert.equal(loaded.tiles.length,168);
  assert.equal(loaded.tiles[84][36],'moon');
  assert.equal(loaded.mommyFound,true);
  assert.deepEqual(loaded.owned,['opal']);
  assert.deepEqual(loaded.collected,old.collected);
  assert.equal(liftStops[loaded.hearts],120);
  assert.deepEqual(validateWorld(loaded),loaded);
});
test('residents have distinct depths and the completed album persists',()=>{
  const w=createWorld();
  const people=residents(w);
  assert.equal(new Set(people.map(p=>p.floor)).size,10);
  for(const {floor,key,x} of people){
    assert.equal(w[key],false);
    assert.equal(overlapsSolid(w.tiles,x+.16,floor-1.7),false);
    // Ivey swims through the open ocean. Everyone else needs a tunnel.
    if(key!=='miloFound')assert.ok(routeBlock(w.tiles,x,floor));
    w[key]=true;
  }
  const loaded=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.ok(people.every(({key})=>loaded[key]));
  assert.equal(fares.length,liftStops.length-1);
  for(const [i,cost] of fares.entries()){
    const floor=liftStops[i];
    assert.ok(treasures.filter(([x,y],id)=>activeHearts.has(id)&&Math.abs(x-41)<=16 && y<=floor+2 && y>=floor-5).length>=cost);
  }
});

test('all first-ride hearts are visible and walkable in the cottage',()=>{
  const w=createWorld();
  assert.equal(new Set(cottageHearts).size,fares[0]);
  for(const id of cottageHearts){
    const [x,y]=treasures[id];
    assert.equal(y,SURFACE-2);
    assert.ok(Math.abs(x-w.player.x)<9);
    for(let col=Math.min(x,38);col<=Math.max(x,38);col++)
      assert.equal(overlapsSolid(w.tiles,col+.16,SURFACE-2.7),false);
  }
});

test('first level has a shallow dig site and hearts outside both doors',()=>{
  const w=createWorld();
  assert.equal(depthLimit(w),SURFACE+7);
  assert.equal(stageAt(depthLimit(w)-.1),0);
  assert.equal(w.tiles[SURFACE][35],'stone');
  for(const x of [31,45])assert.equal(overlapsSolid(w.tiles,x,9.3),false);
  w.player={x:35,y:15.3};
  w.tiles[15][35]=w.tiles[16][35]=null;
  assert.equal(validateWorld(w).player.y,15.3);
});

test('hearts stay available at a fixed location until saved as collected',()=>{
  const w=createWorld();
  const id=treasures.findIndex(([x,y])=>x===46&&y===61);
  assert.equal(availableHeart(w,id),false);
  w.hearts=4;
  for(const x of [0,46,87]){
    w.player={x,y:58};
    assert.equal(availableHeart(w,id),true);
  }
  w.collected.push(id);
  assert.equal(availableHeart(validateWorld(w),id),false);
});
test('ocean stage allows digging under the entire seabed',()=>{
  const w=createWorld();
  w.hearts=4;
  for(let x=0;x<WIDTH;x++)assert.ok(depthLimit(w)>=seaFloor(x)+3);
  assert.equal(stageAt(depthLimit(w)-.1),4);
  assert.ok(depthLimit(w)<liftStops[5]);
});
test('reload repairs a blocked or missing shaft even in a previously upgraded save',()=>{
  const old=createWorld();
  old.fullLift=true;
  old.tiles[23][liftColumn]=null;
  old.tiles[72][liftColumn]='stone';
  old.tiles[140][liftColumn]='brick';
  old.tiles[140][liftColumn+1]='lamp';
  const loaded=validateWorld(old);
  assert.ok(loaded.tiles.slice(SURFACE).every(row=>row[liftColumn]==='rail'));
  assert.equal(loaded.tiles[140][liftColumn+1],'lamp');
});

test('only the hearts still needed are shown, and an old save always has enough',()=>{
  const w=createWorld();
  assert.equal(activeHearts.size,fares.reduce((a,b)=>a+b)+fares.length-1);
  for(let floor=0;floor<fares.length;floor++){
    w.hearts=floor;w.bank=0;w.hasScuba=true;
    const shown=()=>treasures.filter((_,id)=>availableHeart(w,id));
    assert.equal(shown().length,fares[floor]+(floor?1:0));
    assert.ok(shown().every(([,y])=>stageAt(y)===floor));
    w.bank=fares[floor];
    assert.equal(shown().length,0);
  }
  w.hearts=4;w.bank=0;w.collected=[...activeHearts];
  const loaded=validateWorld(w);
  assert.equal(treasures.filter((_,id)=>availableHeart(loaded,id)).length,fares[4]+1);
});
test('each heart has one location and can only be claimed once, including after reload',()=>{
  const world=createWorld();
  assert.equal(new Set(treasures.map(([x,y])=>y*WIDTH+x)).size,treasures.length);
  for(const id of cottageHearts){
    assert.ok(claimHeart(world,id));
    assert.equal(claimHeart(world,id),false);
  }
  world.bank=fares[0];
  const deep=treasures.findIndex(([,y])=>y>60);
  assert.equal(claimHeart(world,deep),false);
  const loaded=validateWorld(JSON.parse(JSON.stringify(world)));
  assert.ok(cottageHearts.every(id=>!claimHeart(loaded,id)));
});
test('a full meter stays full until descent and shows spares on arrival',()=>{
  const world=createWorld();
  world.bank=3;
  assert.ok(unlockNext(world,0));
  assert.deepEqual(heartMeter(world,0),{ready:true,fare:2,filled:2,spare:1});
  const loaded=validateWorld(world);
  assert.deepEqual(heartMeter(loaded,1),{ready:false,fare:2,filled:1,spare:0});
  loaded.bank++;
  assert.equal(unlockNext(loaded,0),false);
  assert.equal(unlockNext(loaded,1),true);
  assert.equal(loaded.bank,0);
});

test('side rooms need a two-block tunnel and keep their villagers after reload',()=>{
  const w=createWorld(),side=residents(w).filter(p=>p.entry);
  assert.equal(side.length,4);
  for(const p of side){
    assert.ok(Math.abs(p.x-liftColumn)>22);
    assert.equal(overlapsSolid(w.tiles,p.x,p.floor-1.7),false);
    if(p.key!=='miloFound')assert.ok(routeBlock(w.tiles,p.x,p.floor));
    for(let i=0;i<WIDTH;i++){
      const b=routeBlock(w.tiles,p.x,p.floor);
      if(!b)break;
      w.tiles[b.y][b.x]=null;
    }
    assert.equal(routeBlock(w.tiles,p.x,p.floor),null);
    w[p.key]=true;
  }
  const loaded=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.deepEqual(residents(loaded),residents(w));
  for(const p of side){
    assert.equal(loaded[p.key],true);
    assert.equal(routeBlock(loaded.tiles,p.x,p.floor),null);
  }
});

test('retired machines disappear from new and saved worlds without losing progress',()=>{
  const w=createWorld();
  for(const id of ['lever','pulley']){
    assert.ok(!w.tiles.flat().includes(id));
    assert.ok(!materials.some(m=>m.id===id));
    assert.ok(!goals.includes(id));
  }
  w.tiles[11][46]='lever';
  w.tiles[49][44]='pulley';
  w.tiles[22][27]='pulley';
  w.tiles[11][49]='glass';
  w.hearts=3;
  w.points=95;
  w.collected=[1,2,3];
  const loaded=validateWorld(w);
  assert.equal(loaded.tiles[11][46],null);
  assert.equal(loaded.tiles[49][44],null);
  assert.equal(loaded.tiles[22][27],null);
  assert.equal(loaded.tiles[11][49],'glass');
  assert.deepEqual(loaded.collected,w.collected);
  assert.equal(loaded.hearts,3);
  assert.equal(loaded.points,95);
});

test('rescue routes require headroom and a staircase for a high ledge',()=>{
  const tiles=Array.from({length:HEIGHT},()=>Array(WIDTH).fill('stone'));
  for(let y=19;y<24;y++)tiles[y][liftColumn]='rail';
  for(let x=36;x<41;x++)tiles[20][x]=null;
  for(let y=19;y<24;y++)tiles[y][36]=null;
  assert.equal(rescueRoute(tiles,36,24).path,null);
  for(let x=37;x<41;x++)tiles[19][x]=null;
  assert.equal(rescueRoute(tiles,36,24).path,null,'cannot fly up a three-block ledge');
  for(let x=36;x<=40;x++){
    const base=Math.max(21,24-(x-36));
    for(let y=18;y<24;y++)tiles[y][x]=y<base?null:'stone';
  }
  const {path}=rescueRoute(tiles,36,24);
  assert.ok(path.some(step=>step.y<21));
  assert.equal(path.at(-1).x,liftColumn+.16);
  for(const step of path)assert.equal(overlapsSolid(tiles,step.x,step.y),false);
});

test('opening a gallery is permanent and loading an old save protects builds and rescues',()=>{
  const w=createWorld();
  const mom=residents(w)[0];
  delete w.galleriesAdded;
  w.daddyFound=true;
  w.tiles[20][54]='glass';
  w.built[20*WIDTH+54]=true;
  const migrated=validateWorld(w);
  assert.equal(migrated.daddyFound,true);
  assert.equal(migrated.tiles[20][54],'glass');
  assert.equal(migrated.galleriesAdded,true);
  for(let x=liftColumn+1;x<=mom.x;x++)for(let y=20;y<=21;y++)migrated.tiles[y][x]=null;
  assert.ok(rescueRoute(validateWorld(migrated).tiles,mom.x,mom.floor).path);
});

test('underground gold is limited to three blocks per rescue roof, with personal builds preserved',()=>{
  const w=createWorld();
  const roofs=new Set();
  for(const p of residents(w)){
    if(p.key==='miloFound')continue; // Her sea bed has no roof.
    for(let x=p.x-1;x<=p.x+1;x++){
      const y=p.floor-4;
      roofs.add(y*WIDTH+x);
      assert.equal(w.tiles[y][x],'wood',p.name);
    }
  }
  for(let y=SURFACE+1;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
    if(w.tiles[y][x]==='wood')assert.ok(roofs.has(y*WIDTH+x),[x,y].join(','));
  }
  delete w.shortRoofs;
  w.tiles[18][36]='wood';
  w.tiles[21][20]='wood';
  w.tiles[20][42]='wood';
  w.tiles[21][19]='wood';
  w.built[21*WIDTH+19]=true;
  w.tiles[21][18]=null;
  const loaded=validateWorld(w);
  assert.equal(loaded.tiles[18][36],'stone');
  assert.equal(loaded.tiles[21][20],'stone');
  assert.equal(loaded.tiles[20][42],'stone');
  assert.equal(loaded.tiles[21][19],'wood');
  assert.equal(loaded.tiles[21][18],null);
  assert.deepEqual(validateWorld(loaded),loaded);
});

test('a rescue stops at a deep pit until a bridge is built, or swims if flooded',()=>{
  const tiles=Array.from({length:HEIGHT},()=>Array(WIDTH).fill('stone'));
  for(let x=38;x<=liftColumn;x++)for(const y of [22,23])tiles[y][x]=null;
  for(let y=24;y<30;y++)tiles[y][39]=null;
  const gap=rescueRoute(tiles,38,24,new Set(),35);
  assert.equal(gap.path,null);
  assert.deepEqual(gap.blocked,{x:39,y:24,build:true});
  const pool=new Set([23*WIDTH+39]);
  assert.ok(rescueRoute(tiles,38,24,pool,35).path);
  tiles[24][39]='brick';
  assert.ok(rescueRoute(tiles,38,24,new Set(),35).path);
  tiles[22][39]='wood';
  assert.equal(rescueRoute(tiles,38,24,new Set(),35).path,null);
  assert.equal(tiles[22][39],'wood');
});

test('a tall open ledge suggests a ladder, which creates a rescue route',()=>{
  const tiles=Array.from({length:HEIGHT},()=>Array(WIDTH).fill('stone'));
  for(let x=38;x<=liftColumn;x++)for(let y=18;y<(x===38?24:21);y++)tiles[y][x]=null;
  const route=()=>rescueRoute(tiles,38,24,new Set(),32);
  assert.deepEqual(route().blocked,{x:38,y:23,ladder:true});
  for(let y=20;y<=23;y++)tiles[y][38]='ladder';
  assert.ok(route().path);
});

test('all ten gifts persist once each, with a lantern from Penelope even in reverse order',()=>{
  for(const reverse of [false,true]){
    let w=createWorld();
    const sequence=residents(w).sort((a,b)=>a.floor-b.floor);
    if(reverse)sequence.reverse();
    for(const [i,p] of sequence.entries()){
      grantRescue(w,p.key);
      assert.ok(w.freeGifts.includes(rescueSamples[p.key]));

      assert.equal(w.freeGifts.includes('lamp'),w.penelopeFound);
      const saved=validateWorld(w);
      assert.deepEqual(saved.freeGifts,w.freeGifts);
      w=saved;
    }
    assert.equal(w.freeGifts.length,10);
    w.freeGifts=[];
    for(const p of sequence)grantRescue(w,p.key);
    assert.deepEqual(validateWorld(w).freeGifts,[]);
  }
});

test('retired heart locations preserve the saved bank and points',()=>{
  const w=createWorld();
  w.collected=[121,122,0];
  w.bank=2;
  w.points=95;
  const loaded=validateWorld(w);
  assert.equal(loaded.bank,2);
  assert.equal(loaded.points,95);
  assert.equal(availableHeart(loaded,0),false);
  assert.equal(availableHeart(createWorld(),121),false);
});
test('older saves keep tools from the old rescue order and unused free blocks',()=>{
  const w=createWorld();
  delete w.legacyKit;
  w.mommyFound=w.daddyFound=true;
  w.freeGifts=['wood','lamp'];
  const loaded=validateWorld(w);
  assert.deepEqual(loaded.legacyKit,['ladder','brick','lamp']);
  assert.deepEqual(loaded.freeGifts,['wood','lamp']);
  assert.deepEqual(validateWorld(loaded).legacyKit,loaded.legacyKit);
});

test('older albums preserve built decorations and earned opal and star rewards',()=>{
  const w=createWorld();
  w.irisFound=w.lunaFound=true;
  w.freeGifts=['opal','starry'];
  w.tiles[8][34]='giftirisFound';
  w.tiles[8][35]='giftlunaFound';
  const saved=validateWorld(w);
  assert.equal(residents(saved).length,10);
  assert.deepEqual(saved.tiles[8].slice(34,36),w.tiles[8].slice(34,36));
  assert.deepEqual(saved.freeGifts,w.freeGifts);
  for(const id of w.freeGifts)assert.ok(saved.legacyKit.includes(id));
  assert.deepEqual(validateWorld(saved),saved);
});

test('three working waterworks start in new worlds, reach old untouched ones and spare builds',async()=>{
  const {springSpots,depthLimit}=await import('./world.js'),{pipeNetworks,springFlow}=await import('./simulation.js');
  const count=w=>w.tiles.flat().filter(id=>id==='pipe').length;
  const fresh=createWorld(),nets=pipeNetworks(fresh.tiles);
  springFlow(fresh.tiles,springSpots.map(([x,y])=>y*WIDTH+x),depthLimit({hearts:8}),new Set(),nets);
  assert.equal(nets.length,6);
  assert.ok(nets.every(n=>n.level<Infinity),'every pipe carries water');
  for(const [x,y] of treasures)assert.notEqual(fresh.tiles[y][x],'pipe');
  const old=JSON.parse(JSON.stringify(fresh));
  delete old.waterworksAdded;
  for(const row of old.tiles)row.forEach((id,x)=>{if(id==='pipe')row[x]='stone';});
  assert.equal(count(validateWorld(old)),count(fresh));
  old.tiles[15][24]='glass';old.built[15*WIDTH+24]=true;
  const kept=validateWorld(old);
  assert.equal(kept.tiles[15][24],'glass');
  assert.ok(count(kept)<count(fresh));
  assert.equal(count(validateWorld(JSON.parse(JSON.stringify(kept)))),count(kept));
});

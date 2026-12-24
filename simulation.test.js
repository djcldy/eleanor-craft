import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT,SURFACE,liftColumn,protectedBlock,createWorld,overlapsSolid,validateWorld} from './world.js';
import {waterSpans,pouringWater,soakRock,waterLift,pondRuns,weatherAt,springFlow,wetGrowth,gravityFactor,onLadder,beamSupport,rainPools,settleStacks,rainGrowth,settle,lighting,makeRoom,digPassage,extendLadder} from './simulation.js';
const empty=()=>Array.from({length:HEIGHT},()=>Array(WIDTH).fill(null));
const away={x:70,y:5};
function transaction(tiles){const changes=[];return {changes,change(x,y,id){if(tiles[y][x]!==id){changes.push({x,y,old:tiles[y][x]});tiles[y][x]=id;}},undo(){for(const c of changes.reverse())tiles[c.y][c.x]=c.old;}};}
test('loose earth and furniture settle onto supports, structural blocks stay put',()=>{
  const tiles=empty();tiles[20][10]='wood';tiles[8][10]='dirt';tiles[6][10]='plant';tiles[5][11]='stone';
  const tx=transaction(tiles);const falls=settle(tiles,away,tx.change);
  assert.equal(tiles[19][10],'dirt');assert.equal(tiles[18][10],'plant');assert.equal(tiles[5][11],'stone');assert.equal(falls.length,2);
});
test('undo restores the edit and its automatic falling changes together',()=>{
  const tiles=empty();tiles[10][10]='dirt';tiles[11][10]='wood';tiles[20][10]='stone';const original=structuredClone(tiles);
  const tx=transaction(tiles);tx.change(10,11,null);settle(tiles,away,tx.change);assert.equal(tiles[19][10],'dirt');tx.undo();assert.deepEqual(tiles,original);
});
test('falling earth never occupies the player',()=>{
  const tiles=empty();tiles[4][10]='dirt';const player={x:10,y:8};const tx=transaction(tiles);settle(tiles,player,tx.change);
  assert.equal(overlapsSolid(tiles,player.x,player.y),false);assert.equal(tiles[7][10],'dirt');
});
test('lantern light adapts to a doorway opening or closing',()=>{
  const tiles=empty();tiles[5].fill('stone');tiles[20][10]='lamp';for(let y=0;y<HEIGHT;y++)tiles[y][12]='stone';
  assert.equal(lighting(tiles)[20][13],0);tiles[20][12]=null;assert.ok(lighting(tiles)[20][13]>.7);tiles[20][12]='wood';assert.equal(lighting(tiles)[20][13],0);tiles[20][10]=null;assert.equal(lighting(tiles)[20][11],0);
});
test('magic room preserves lift and player, adds furniture, and fully undoes',()=>{
  const w=createWorld(),original=structuredClone(w.tiles),tx=transaction(w.tiles);
  assert.equal(makeRoom(w.tiles,40,22,w.player,tx.change),true);assert.equal(w.tiles[22][41],'rail');assert.equal(w.tiles[24][38],'bed');assert.equal(overlapsSolid(w.tiles,w.player.x,w.player.y),false);tx.undo();assert.deepEqual(w.tiles,original);
});
test('invalid room taps do not change the world',()=>{
  const w=createWorld(),tx=transaction(w.tiles);for(const [x,y] of [[30,5],[30,HEIGHT-1]])assert.equal(makeRoom(w.tiles,x,y,w.player,tx.change),false);assert.equal(tx.changes.length,0);
});
test('walking digs only the body-sized passage and preserves the floor',()=>{
  const w=createWorld(),before=structuredClone(w.tiles),tx=transaction(w.tiles);
  const removed=digPassage(w.tiles,25.8,22.3,tx.change);
  assert.equal(removed.length,2);assert.equal(overlapsSolid(w.tiles,25.8,22.3),false);
  assert.equal(w.tiles[24][25],'stone');assert.equal(w.tiles[21][25],before[21][25]);
  tx.undo();assert.deepEqual(w.tiles,before);
});
test('walk digging respects world bounds and leaves furniture and lift rails alone',()=>{
  const w=createWorld(),tx=transaction(w.tiles);
  assert.deepEqual(digPassage(w.tiles,0,-1,tx.change),[]);
  assert.deepEqual(digPassage(w.tiles,0,HEIGHT,tx.change),[]);
  assert.deepEqual(digPassage(w.tiles,41,22.3,tx.change),[]);
  assert.deepEqual(digPassage(w.tiles,28,22.3,tx.change),[]);
  assert.equal(tx.changes.length,0);
});
test('up and down extend a climbable shaft through blocks and save correctly',()=>{
  const w=createWorld(),tx=transaction(w.tiles);
  // Keep the test shaft free of the new gallery's gold beams.
  for(let y=18;y<=29;y++)w.tiles[y][36]='stone';
  let p={x:35.7,y:22.3};
  for(let i=0;i<90;i++){const n=extendLadder(w.tiles,p,1,1/60,tx.change);p={x:n.x,y:n.y};assert.equal(overlapsSolid(w.tiles,p.x,p.y),false);}
  assert.ok(p.y>28);for(let y=22;y<=29;y++)assert.equal(w.tiles[y][36],'ladder');
  for(let i=0;i<150;i++){const n=extendLadder(w.tiles,p,-1,1/60,tx.change);p={x:n.x,y:n.y};assert.equal(overlapsSolid(w.tiles,p.x,p.y),false);}
  assert.ok(p.y<19);w.player=p;assert.doesNotThrow(()=>validateWorld(JSON.parse(JSON.stringify(w))));
});
test('ladder creation respects boundaries, existing lift rails, and undo',()=>{
  const w=createWorld(),original=structuredClone(w.tiles),tx=transaction(w.tiles);
  extendLadder(w.tiles,{x:41,y:10},1,.1,tx.change);assert.equal(tx.changes.length,0);
  assert.equal(extendLadder(w.tiles,{x:0,y:0},-1,.1,tx.change).y,0);
  assert.equal(extendLadder(w.tiles,{x:87,y:HEIGHT-1.7},1,.1,tx.change).y,HEIGHT-1.7);
  tx.undo();assert.deepEqual(w.tiles,original);
});

test('gold walls and floors block automatic digging without partial damage',()=>{
  const w=createWorld(),tx=transaction(w.tiles);
  w.tiles[10][31]='stone';
  w.tiles[11][31]='wood';
  assert.deepEqual(digPassage(w.tiles,31.8,10.3,tx.change),[]);
  w.tiles[12][40]='wood';
  const player={x:40,y:10.3};
  assert.equal(extendLadder(w.tiles,player,1,.03,tx.change).y,player.y);
  assert.equal(tx.changes.length,0);
});

test('old trunks become breakable bark while cottage gold stays protected',()=>{
  const world=createWorld({cottage:true});
  delete world.barkAdded;
  world.tiles[11][12]='wood';
  const {tiles}=validateWorld(world);
  const change=(x,y,id)=>tiles[y][x]=id;
  assert.equal(tiles[11][12],'bark');
  assert.equal(digPassage(tiles,12,10.3,change).length,2);
  assert.equal(digPassage(tiles,31,9.3,change).length,0);
});
test('walls marked as fixed stay up when the block under them goes',()=>{
  const tiles=empty();
  tiles[8][5]=tiles[9][5]='stone';
  const run=fixed=>settleStacks(tiles,new Set([10*WIDTH+5]),[],(x,y,id)=>{tiles[y][x]=id;},fixed).falls.length;
  assert.equal(run(()=>true),0);
  assert.ok(run()>0);
});

test('rain opens outdoor buds but leaves covered flowers alone',()=>{
  const {tiles}=createWorld({cottage:true});
  rainGrowth(tiles);
  assert.equal(tiles[11][16],'bud');
  rainGrowth(tiles);
  assert.equal(tiles[11][16],'bloom');
  assert.equal(tiles[10][34],'plant');
});

test('rock stack drops to gold, leaving separate ceilings intact',()=>{
  const tiles=empty(),tx=transaction(tiles);
  for(let y=9;y<=13;y++)tiles[y][9]='stone';
  tiles[8][9]='grass';
  tiles[16][9]='wood';
  tiles[19][9]='wood';
  tiles[4][9]='stone';
  tiles[13][10]='stone';
  const run=y=>settleStacks(tiles,new Set([y*WIDTH+9]),[],tx.change);
  assert.equal(run(14).falls.length,6);
  assert.equal(tiles[10][9],'grass');
  assert.equal(tiles[15][9],'stone');
  assert.equal(tiles[16][9],'wood');
  assert.equal(tiles[13][10],'stone');
  assert.equal(tiles[4][9],'stone');
  tx.change(9,16,null);
  assert.equal(run(16).falls.length,6);
  assert.equal(tiles[18][9],'stone');
  tx.undo();
  assert.equal(tiles[16][9],'wood');
  assert.equal(tiles[8][9],'grass');
});
test('a tunnel stays open until the player steps clear',()=>{
  const tiles=empty(),tx=transaction(tiles);
  tiles[10][8]=tiles[11][8]='stone';
  tiles[14][8]='wood';
  const gaps=new Set([12*WIDTH+8,13*WIDTH+8]);
  const first=settleStacks(tiles,gaps,[{x:8.16,y:12.3}],tx.change);
  assert.equal(first.falls.length,0);
  assert.equal(first.waiting.length,1);
  const next=settleStacks(tiles,new Set(first.waiting),[{x:9.16,y:12.3}],tx.change);
  assert.equal(next.falls.length,2);
  assert.equal(tiles[13][8],'stone');
  assert.equal(tiles[12][8],'stone');
  assert.equal(tiles[11][8],null);
});

test('storms fill uncovered pits from below and persist without flooding the shaft',()=>{
  const {tiles}=createWorld();
  for(const x of [2,4]){
    for(let y=0;y<SURFACE+4;y++)tiles[y][x]=null;
  }
  tiles[8][4]='glass';
  for(let y=0;y<SURFACE;y++)tiles[y][liftColumn]=null;
  let pools=new Set();
  for(let n=1;n<=4;n++){
    pools=rainPools(tiles,pools,true,true);
    for(let step=0;step<4;step++)pools=rainPools(tiles,pools,true,false);
    assert.ok(pools.has((SURFACE+4-n)*WIDTH+2));
    for(const k of pools)assert.ok(k%WIDTH!==4 && k%WIDTH!==liftColumn);
  }
  tiles[SURFACE+2][2]='brick';
  pools=rainPools(tiles,pools,true,false);
  assert.ok(!pools.has((SURFACE+2)*WIDTH+2));
  const remaining=pools.size;
  assert.ok(remaining>=3);
  for(let i=0;i<80;i++)pools=rainPools(tiles,pools,false,true);
  assert.equal(pools.size,remaining);
});

test('a saved stone wall stops a whole digging step, unlike natural rock',()=>{
  const original=createWorld();
  const x=1,y=40;
  original.built[y*WIDTH+x]=true;
  const w=validateWorld(JSON.parse(JSON.stringify(original)));
  const tx=transaction(w.tiles);
  const dig=()=>digPassage(w.tiles,x+.16,y+.1,tx.change,(col,row)=>protectedBlock(w,col,row));
  assert.equal(dig().length,0);
  assert.equal(tx.changes.length,0);
  delete w.built[y*WIDTH+x];
  assert.equal(dig().length,2);
});

test('an older save keeps additions while gaining new side rooms once',()=>{
  const w=createWorld();
  delete w.built;
  delete w.sideRoomsAdded;
  w.tiles[10][36]='stone';
  w.tiles[21][20]='glass';
  w.tiles[22][13]='stone';
  const loaded=validateWorld(w);
  assert.equal(protectedBlock(loaded,36,10),true);
  assert.equal(protectedBlock(loaded,20,21),true);
  assert.equal(loaded.tiles[21][20],'glass');
  assert.equal(loaded.tiles[22][13],null);
  loaded.tiles[22][13]='brick';
  assert.equal(validateWorld(loaded).tiles[22][13],'brick');
});

test('walls contain a spring, irrigate a plant and release flow when dug',()=>{
  const tiles=empty(),key=(x,y)=>y*WIDTH+x;
  tiles[7][10]='spring';
  tiles[9][11]='plant';
  for(let y=6;y<=9;y++)tiles[y][8]=tiles[y][12]='glass';
  tiles[10].fill('stone',8,13);
  const fill=()=>springFlow(tiles,[key(10,7)],16);
  const pool=fill();
  assert.ok(pool.has(key(11,9)));
  assert.ok(!pool.has(key(13,10)));
  wetGrowth(tiles,pool.keys());
  assert.equal(tiles[9][11],'bud');
  tiles[9][12]=null;
  assert.ok(fill().has(key(13,10)));
  tiles[7][10]=null;
  assert.equal(fill().size,0);
});
test('ladders, gold supports and low gravity survive a save across the map seam',()=>{
  const w=createWorld();
  for(const [x,y,id] of [[0,6,'ladder'],[WIDTH-1,6,'wood'],[WIDTH-1,7,'prism']]){
    w.tiles[y][x]=id;
    w.built[y*WIDTH+x]=true;
  }
  const saved=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.equal(saved.built[6*WIDTH],true);
  assert.ok(onLadder(saved.tiles,{x:.1,y:5}));
  assert.ok(beamSupport(saved.tiles,0,6));
  assert.ok(gravityFactor(saved.tiles,0,7)<gravityFactor(saved.tiles,5,7));
});

test('a garden wicks water through three soil blocks, stopping at glass and growing once per pulse',()=>{
  const tiles=empty();
  tiles[10].fill('dirt',6,15);
  tiles[10][10]=null;
  tiles[10][8]='glass';
  tiles[9].fill('plant',6,15);
  tiles[9][10]=null;
  const channel=[10*WIDTH+10,10*WIDTH+10];
  wetGrowth(tiles,channel);
  assert.deepEqual(tiles[9].slice(6,15),['plant','plant','plant','bud',null,'bud','bud','bud','plant']);
  wetGrowth(tiles,channel);
  assert.equal(tiles[9][13],'bloom');
});

test('three showers build gradually, water faster in stronger rain and clear after rainbows',()=>{
  const storms=[16,76,136].map(weatherAt);
  assert.equal(new Set(storms.map(w=>w.name)).size,3);
  for(const [i,w] of storms.entries()){
    const start=i*60+16,end=start+w.duration;
    assert.equal(weatherAt(start-6).cover,0);
    assert.equal(weatherAt(start-3).cover,.5);
    assert.equal(weatherAt(start-1).raining,false);
    assert.equal(w.raining,true);
    assert.equal(w.cover,1);
    assert.equal(weatherAt(end).raining,false);
    assert.equal(weatherAt(end+5).rainbow,1);
    assert.equal(weatherAt(end+15).rainbow,0);
    if(i)assert.ok(w.pulse<storms[i-1].pulse && w.growth<storms[i-1].growth);
  }
  assert.deepEqual(weatherAt(180),weatherAt(0));
});

test('above-ground glass pools fill to the rim, persist and drain through a hole',()=>{
  const w=createWorld(),tiles=w.tiles;
  for(let x=1;x<=5;x++){
    for(let y=0;y<12;y++)tiles[y][x]=null;
    tiles[11][x]='glass';
    if(x===1||x===5)tiles[9][x]=tiles[10][x]='glass';
  }
  let water=new Set();
  for(let i=0;i<6;i++)water=rainPools(tiles,water,true,true);
  const inside=k=>k%WIDTH>=2 && k%WIDTH<=4;
  assert.equal([...water].filter(inside).length,6);
  w.rainWater=[...water];
  const saved=validateWorld(w);
  water=rainPools(tiles,new Set(saved.rainWater),false,true);
  assert.equal([...water].filter(inside).length,6);
  tiles[11][3]=null;
  tiles[12][3]=null;
  water=rainPools(tiles,water,false,false);
  assert.ok(water.has(11*WIDTH+3));
  water=rainPools(tiles,water,false,false);
  assert.ok(water.has(12*WIDTH+3));
});
test('old cottage opens a dig spot without replacing hand-built gold',()=>{
  const w=createWorld();
  delete w.stoneCottage;
  w.tiles[12].fill('wood',37,40);
  w.built[12*WIDTH+39]=true;
  assert.deepEqual(validateWorld(w).tiles[12].slice(37,40),['stone','stone','wood']);
});

test('water fills a hole above grass and only spills through a lower open outlet',()=>{
  for(const [holeX,holeY] of [[4,11],[7,10],[7,9]]){
    const tiles=empty();
    tiles[12].fill('grass');
    tiles[11].fill('glass',1,8);
    for(const y of [9,10])tiles[y][1]=tiles[y][7]='glass';
    let water=new Set();
    for(let i=0;i<3;i++)water=rainPools(tiles,water,true,true);
    const inside=()=>[...water].filter(k=>k%WIDTH>=2 && k%WIDTH<=6).length;
    assert.equal(inside(),10);
    tiles[holeY][holeX]=null;
    for(let i=0;i<30;i++)water=rainPools(tiles,water,false,i%3===0);
    assert.equal(water.size,10);
    assert.equal(inside(),holeY===11?10:holeY===9?5:0,'opening at '+holeY);
    if(holeY===11)assert.ok(water.has(11*WIDTH+holeX));
    else assert.ok(water.has(11*WIDTH+8));
  }
});

test('stacked skylights light a deep fox route by day while opaque roofs and night cut daylight',()=>{
  const tiles=empty();
  tiles[SURFACE][8]='glass';
  tiles[SURFACE+3][8]='glass';
  tiles[39].fill('stone');
  const day=lighting(tiles);
  assert.equal(day[38][8],1);
  assert.ok(day[38][11]>.08);
  assert.equal(day[40][8],0);
  assert.equal(lighting(tiles,true)[38][8],0);
  tiles[5].fill('wood');
  assert.equal(lighting(tiles)[38][8],0);
  tiles[37][8]='lamp';
  assert.ok(lighting(tiles,true)[38][8]>.08);
});

test('fish wait for still water and leave when a pond drains',()=>{
  const tiles=empty(),ages=new Map(),pool=new Set([8*WIDTH+2,8*WIDTH+3]);
  const run=()=>pondRuns(tiles,pool,pool,ages);
  for(let i=0;i<19;i++)assert.deepEqual(run(),[]);
  assert.deepEqual(run(),[{x:2,y:8,width:2}]);
  pool.clear();
  assert.deepEqual(run(),[]);
  assert.equal(ages.size,0);
});

test('stone cottage has a clear glass skylight with daylight and softer night glow',()=>{
  const {tiles}=createWorld({cottage:true});
  for(let x=35;x<=39;x++){
    assert.equal(tiles[6][x],'glass');
    assert.equal(tiles[8][x],null);
    assert.equal(tiles[SURFACE][x],'stone');
  }
  assert.equal(lighting(tiles)[10][37],1);
  assert.ok(lighting(tiles,true)[10][37]<1);
});

test('raised cottage keeps rain out with standing water outside both doors',()=>{
  const {tiles}=createWorld();
  let pools=new Set();
  for(let i=0;i<30;i++){
    pools.add(11*WIDTH+30);
    pools.add(11*WIDTH+46);
    pools=rainPools(tiles,pools,true,true);
    for(const key of pools){
      const col=key%WIDTH,row=Math.floor(key/WIDTH);
      assert.ok(col<31 || col>45 || row>11);
    }
  }
});

test('opal holds a pool between storms and star bricks illuminate the room at night',()=>{
  const tiles=empty();
  tiles[10].fill('opal',4,8);
  tiles[9][4]=tiles[9][7]='opal';
  const full=rainPools(tiles,new Set(),true,true);
  const dry=rainPools(tiles,full,false,true);
  assert.ok(dry.has(9*WIDTH+5));
  tiles[7][5]='starry';
  assert.ok(lighting(tiles,true)[9][5]>.08);
});

test('a sustained flow softens only exposed natural stone inside the playable level',()=>{
  const tiles=empty(),k=25*WIDTH,water=new Set([k]);
  tiles[25][WIDTH-1]=tiles[25][1]=tiles[26][0]='stone';
  const built={[k+1]:true};
  let wet=new Map();
  for(let i=0;i<14;i++)wet=soakRock(tiles,built,water,wet,26);
  assert.equal(wet.size,1);
  assert.equal(wet.get(k+WIDTH-1),14);
  assert.equal(soakRock(tiles,built,new Set(),wet,26).size,0);
});
test('buoyancy fades at the surface',()=>{
  const k=23*WIDTH;
  const pool=new Set([k,k+WIDTH,k+2*WIDTH]);
  assert.equal(waterLift(pool,k),0);
  assert.ok(waterLift(pool,k+2*WIDTH)<0);
});
test('sunlight reaches the bottom of an open shaft and fades into side tunnels',()=>{
  const tiles=empty();
  for(const row of tiles)row.fill('stone');
  for(let y=0;y<HEIGHT;y++)tiles[y][17]=null;
  tiles[32][17]='ladder';
  tiles[100].fill(null,18,36);
  const light=lighting(tiles);
  assert.equal(light[HEIGHT-1][17],1);
  assert.ok(light[100][21]>.6 && light[100][21]<1);
  assert.equal(light[100][35],0);
  assert.equal(lighting(tiles,true)[100][17],0);
  tiles[22][17]='wood';
  assert.equal(lighting(tiles)[100][17],0);
  tiles[22][17]='glass';
  assert.equal(lighting(tiles)[100][17],1);
});

test('a saved puddle drips down a freshly dug shaft one tile per update and stops on dirt',()=>{
  const w=createWorld(),x=18;
  for(let y=14;y<=22;y++){
    w.tiles[y][x]=null;
    w.tiles[y][x-1]=w.tiles[y][x+1]='stone';
  }
  w.tiles[23][x]='dirt';
  w.rainWater=[14*WIDTH+x];
  const saved=validateWorld(w),falling=new Set();
  let drops=new Set(saved.rainWater);
  for(let y=15;y<=22;y++){
    drops=rainPools(saved.tiles,drops,false,true,falling);
    assert.deepEqual([...drops],[y*WIDTH+x]);
    assert.deepEqual(falling,drops);
  }
  for(let i=0;i<100;i++)drops=rainPools(saved.tiles,drops,false,true,falling);
  assert.equal(falling.size,0);
  assert.deepEqual([...drops],[22*WIDTH+x]);
});

test('water spreads both ways across a level floor then rests without losing volume',()=>{
  const tiles=empty(),base=20*WIDTH;
  tiles[21].fill('stone');
  const flow=new Map();
  let drops=new Set(Array.from({length:5},(_,i)=>base+9-i*WIDTH));
  drops=rainPools(tiles,drops,false,false,new Set(),flow);
  assert.equal(flow.get(base+8),-1);
  for(let i=0;i<10;i++)drops=rainPools(tiles,drops,false,false,new Set(),flow);
  assert.deepEqual(drops,new Set([7,8,9,10,11].map(x=>base+x)));
  assert.equal(flow.size,0);
});
test('opening a side wall lets a pool fill a flat tunnel without crossing the next wall',()=>{
  const tiles=empty(),base=20*WIDTH;
  tiles[21].fill('stone');
  for(let y=16;y<=20;y++)for(const x of [4,6,9])tiles[y][x]='glass';
  let drops=new Set([base+5,base+5-WIDTH,base+5-2*WIDTH,base+5-3*WIDTH]);
  assert.deepEqual(rainPools(tiles,drops,false,false),drops);
  tiles[20][6]=null;
  for(let i=0;i<10;i++)drops=rainPools(tiles,drops,false,false);
  assert.deepEqual(drops,new Set([5,6,7,8].map(x=>base+x)));
});

test('beam candles light the tunnel for Ding Ding and go out with the wood',()=>{
  const tiles=empty(),sources=new Int32Array(WIDTH*HEIGHT);
  for(let x=19;x<=21;x++)tiles[30][x]='stone';
  tiles[30][20]='timber';
  tiles[29][19]=tiles[29][21]=tiles[28][20]='stone';
  const lit=lighting(tiles,true,sources);
  assert.ok(lit[32][21]>.08 && lit[30][20]<1);
  assert.equal(sources[32*WIDTH+21],30*WIDTH+20);
  assert.equal(lit[29][20],0);
  tiles[30][20]=null;
  assert.equal(lighting(tiles,true,sources)[32][21],0);
  assert.equal(sources[32*WIDTH+21],-1);
});

test('pipes carry spring water downhill, never uphill, and stop when broken',async()=>{
  const {pipeNetworks,pipeMouths}=await import('./simulation.js');
  const tiles=Array.from({length:HEIGHT},()=>Array(WIDTH).fill('stone'));
  const key=(x,y)=>y*WIDTH+x;
  // Spring room, a pipe down to a lower room and a branch up to a higher one.
  tiles[20][10]='spring';tiles[26][14]=null;tiles[15][12]=null;
  for(const [x,y] of [[11,20],[12,20],[12,19],[12,18],[12,17],[12,16],[13,20],[14,20],[14,21],[14,22],[14,23],[14,24],[14,25]])tiles[y][x]='pipe';
  assert.deepEqual(pipeMouths(tiles,11,20),[[-1,0]]);
  assert.deepEqual(pipeMouths(tiles,14,25),[[0,1]]);
  assert.deepEqual(pipeMouths(tiles,14,20),[]);
  const run=(limit=60)=>springFlow(tiles,[key(10,20)],limit,new Set(),pipeNetworks(tiles));
  assert.ok(run().has(key(14,26)));
  assert.ok(!run().has(key(12,15)));
  assert.ok(!run(26).has(key(14,26)),'locked levels stay dry');
  tiles[23][14]='stone';
  assert.ok(!run().has(key(14,26)));
});

test('a drain keeps a filling room shallow',async()=>{
  const {pipeNetworks}=await import('./simulation.js');
  const tiles=Array.from({length:HEIGHT},()=>Array(WIDTH).fill('stone'));
  for(let y=20;y<26;y++)for(let x=10;x<16;x++)tiles[y][x]=null;
  tiles[20][12]='spring';
  const flood=()=>{const basins=new Set();springFlow(tiles,[20*WIDTH+12],60,basins,pipeNetworks(tiles));return new Set([...basins].map(k=>Math.floor(k/WIDTH)));};
  assert.equal(flood().size,6);
  tiles[24][16]=tiles[24][17]=tiles[25][17]='pipe';
  assert.deepEqual([...flood()].sort(),[24,25]);
});

test('stored water and rain drop through pipes without being copied',async()=>{
  const {pipeNetworks,pipeDrops}=await import('./simulation.js');
  const tiles=Array.from({length:HEIGHT},()=>Array(WIDTH).fill(null));
  for(let y=5;y<9;y++)tiles[y][20]='pipe';
  const pools=new Set([4*WIDTH+20]);
  pipeDrops(tiles,pipeNetworks(tiles),pools,60);
  assert.deepEqual([...pools],[9*WIDTH+20]);
  pools.clear();
  pipeDrops(tiles,pipeNetworks(tiles),pools,60,false);
  assert.equal(pools.size,0);
  pipeDrops(tiles,pipeNetworks(tiles),pools,60,true);
  assert.deepEqual([...pools],[9*WIDTH+20]);
});

test('a pool shows one flat level part-way up a tile, and real steps stay steps',()=>{
  const tiles=empty(),water=new Set();
  for(let y=5;y<=9;y++){tiles[y][9]='stone';tiles[y][14]='stone';tiles[y][19]='stone';}
  for(let x=10;x<14;x++)water.add(8*WIDTH+x);
  water.add(7*WIDTH+11);
  let spans=waterSpans(tiles,water);
  assert.equal(spans.length,1);
  assert.equal(spans[0].level,7.75);
  assert.equal(spans[0].width,4);
  // A separate pool behind the wall keeps its own height.
  for(let y=6;y<9;y++)for(let x=15;x<19;x++)water.add(y*WIDTH+x);
  spans=waterSpans(tiles,water).sort((a,b)=>a.x-b.x);
  assert.deepEqual(spans.map(s=>s.level),[7.75,6]);
  // Falling water never lifts the level.
  assert.equal(waterSpans(tiles,water,k=>k===7*WIDTH+11).find(s=>s.x===10).level,8);
});

test('water under a ledge or around a bend shares the level of the pool it joins',()=>{
  const tiles=empty(),water=new Set();
  for(let y=4;y<=9;y++){tiles[y][9]='stone';tiles[y][16]='stone';}
  for(let x=9;x<=16;x++)tiles[9][x]='stone';
  // A ledge hangs over two columns, and a wall reaches down to the last row.
  tiles[5][10]=tiles[5][11]='wood';
  for(let y=4;y<8;y++)tiles[y][13]='wood';
  for(let x=10;x<16;x++)water.add(8*WIDTH+x);
  for(const [x,y] of [[11,7],[11,6],[12,7],[12,6],[12,5]])water.add(y*WIDTH+x);
  const spans=waterSpans(tiles,water);
  assert.equal(new Set(spans.map(s=>s.level)).size,1);
  // 11 tiles of water: the walled column holds 1, five open columns share 10.
  assert.equal(spans[0].level,7);
});

test('a pool keeps one surface while drops move inside it',()=>{
  const tiles=empty(),water=new Set();
  for(let y=4;y<=9;y++){tiles[y][9]='stone';tiles[y][20]='stone';}
  for(let x=9;x<=20;x++)tiles[9][x]='stone';
  for(let y=7;y<9;y++)for(let x=10;x<20;x++)water.add(y*WIDTH+x);
  const inside=[7*WIDTH+14,8*WIDTH+14],loose=5*WIDTH+16;
  water.add(loose);
  const pouring=pouringWater(tiles,water,new Set([...inside,loose]));
  assert.deepEqual([...pouring],[loose]);
  const spans=waterSpans(tiles,water,k=>pouring.has(k));
  assert.equal(spans.length,1);
  assert.equal(spans[0].width,10);
  assert.equal(spans[0].level,7);
});

test('a waterfall pours without end into a shallow pool, while a spring fills to the brim',()=>{
  const room=id=>{
    const tiles=empty();
    for(let y=20;y<=32;y++){tiles[y][9]='stone';tiles[y][17]='stone';}
    for(let x=9;x<=17;x++)tiles[32][x]='stone';
    tiles[24][13]=id;
    const basins=new Set(),flow=springFlow(tiles,[24*WIDTH+13],60,basins);
    for(let y=24;y<32;y++)assert.ok(flow.has(y*WIDTH+13),id+' falls through row '+y);
    return new Set([...basins].map(k=>Math.floor(k/WIDTH))).size;
  };
  assert.equal(room('waterfall'),2);
  assert.ok(room('spring')>=8);
});

test('walking or falling into a rope bridge never breaks it, and Level 4 has one by the elevator',()=>{
  const w=createWorld();
  assert.deepEqual([34,35,36,37,38].map(x=>w.tiles[50][x]),['stone','bridge','bridge','bridge','stone']);
  const cut=[];
  assert.deepEqual(digPassage(w.tiles,35.2,48.4,(x,y)=>cut.push([x,y])),[]);
  assert.deepEqual(cut,[]);
});

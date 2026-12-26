import test from 'node:test';
import assert from 'node:assert/strict';
// The address decides the mode, before any game file loads.
globalThis.location={search:'?build',pathname:'/',hash:''};
const world=await import('./world.js');
const {examples,exampleWide,clearSpot}=await import('./examples.js');
const {floatSky}=await import('./sky.js');
const {WIDTH,COTTAGE,createWorld,validateWorld,depthLimit,liftColumn,residents,materials,solid}=world;

test('the build world is only dirt and sky, with no elevator and nobody lost',()=>{
  const w=createWorld();
  assert.ok(w.sandbox&&w.hasPick&&liftColumn<0);
  const kinds=new Set(w.tiles.flat());
  assert.deepEqual([...kinds].sort(),['dirt','grass',null].sort());
  assert.ok(w.tiles.slice(0,COTTAGE).flat().every(t=>t===null)&&w.tiles[COTTAGE].every(t=>t==='grass'));
  assert.equal(residents(w).length,0);assert.ok(depthLimit(w)>30);
  assert.ok(floatSky(w.tiles)[-14].every(t=>t===null),'no islands');
});
test('a build world saves and opens again, and a story world is refused',()=>{
  const w=createWorld();w.tiles[9][41]='glass';w.built[9*WIDTH+41]=true;
  const again=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.equal(again.tiles[9][41],'glass','the old elevator column is free');
  assert.ok(again.built[9*WIDTH+41]&&again.sandbox);
  assert.deepEqual(again.tiles,w.tiles);
  assert.throws(()=>validateWorld({...JSON.parse(JSON.stringify(w)),sandbox:false}));
});
test('examples use real blocks, fit their space and find clear ground',()=>{
  const ids=new Set([null,'bloom',...materials.map(m=>m.id)]);
  for(const e of examples)for(const [x,y,id] of e.blocks){
    assert.ok(ids.has(id),e.name+' '+id);
    assert.ok(x>=0&&x<exampleWide&&y>=-COTTAGE+1&&y<8,e.name+' '+[x,y]);
  }
  const w=createWorld();
  assert.equal(clearSpot(w.tiles,w.built,30,exampleWide,COTTAGE,WIDTH),30);
  w.tiles[5][40]='wood';
  const spot=clearSpot(w.tiles,w.built,30,exampleWide,COTTAGE,WIDTH);
  assert.ok(spot+exampleWide<40||spot>41,String(spot));
  for(let x=0;x<WIDTH;x+=10)w.tiles[5][x]='wood';
  assert.equal(clearSpot(w.tiles,w.built,30,exampleWide,COTTAGE,WIDTH),null);
});

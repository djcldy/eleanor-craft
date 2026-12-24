import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,WIDTH,SURFACE,solid,dams} from './world.js';
import {planMagic,span} from './magic.js';
import {planLanterns} from './lanterns.js';
import {planLadders} from './ladders.js';
import {planGlade} from './glade.js';
import {rainPools,lighting} from './simulation.js';

function hill(things=[]){
  const w=createWorld();
  for(let y=1;y<SURFACE;y++)for(let x=50;x<86;x++)w.tiles[y][x]=null;
  for(const [x,y,id] of things){w.tiles[y][x]=id;w.built[y*WIDTH+x]=true;}
  return w;
}
const plan=w=>planMagic(w,planGlade(w).arches,planLanterns(w).lamps,planLadders(w.tiles));
const doorway=(x,id)=>[[x,11,'door'],[x,9,'glass'],[x+1,9,id]];

test('a door under glass with a lantern close by is a magic doorway',()=>{
  const [g]=plan(hill(doorway(60,'lampBlue'))).gates;
  assert.deepEqual([g.x,g.y,g.top,g.id,g.to],[60,11,10,'lampBlue',null]);
  assert.equal(plan(hill([[60,11,'door'],[60,9,'wood'],[61,9,'lampBlue']])).gates.length,0);
  assert.equal(plan(hill([[60,11,'door'],[60,9,'glass']])).gates.length,0);
});
test('an open archway works too',()=>{
  const w=hill([[60,11,'wood'],[60,10,'wood'],[60,9,'wood'],[61,9,'glass'],[62,9,'wood'],[62,10,'wood'],[62,11,'wood'],[63,9,'lamp']]);
  assert.deepEqual(plan(w).gates.map(g=>[g.x,g.y]),[[61,11]]);
});
test('doorways of one color lead to each other, in turn',()=>{
  const {gates}=plan(hill([...doorway(54,'lamp'),...doorway(62,'lamp'),...doorway(70,'lamp'),...doorway(78,'lampPink')]));
  const by=Object.fromEntries(gates.map(g=>[g.x,g]));
  assert.equal(by[54].to,by[62].k);assert.equal(by[62].to,by[70].k);assert.equal(by[70].to,by[54].k);
  assert.equal(by[78].to,null);
});
test('glass throws light onward and a lantern lights a whole ladder',()=>{
  const {beams,lit}=plan(hill([[60,8,'lampPink'],[62,8,'glass'],[70,9,'ladder'],[70,10,'ladder'],[70,11,'ladder'],[71,9,'lampGreen']]));
  assert.deepEqual(beams.find(b=>b.side===1),{x:63,y:8,side:1,long:5,id:'lampPink'});
  assert.deepEqual([9,10,11].map(y=>lit.get(y*WIDTH+70)?.id),['lampGreen','lampGreen','lampGreen']);
  assert.ok(beams.some(b=>b.side===0&&b.x===62));
});
test('a rope bridge holds people up but lets water and light through',()=>{
  assert.equal(solid('bridge'),true);assert.equal(dams('bridge'),false);assert.equal(dams('wood'),true);
  const w=hill();
  for(let x=60;x<=63;x++)for(let y=12;y<=14;y++)w.tiles[y][x]=null;
  assert.deepEqual(span(w.tiles,60,12),[61,62,63]);
  assert.deepEqual(span(w.tiles,63,12),[62,61,60]);
  for(let x=60;x<=63;x++)w.tiles[12][x]='bridge';
  let pools=new Set();
  for(let i=0;i<400;i++)pools=rainPools(w.tiles,pools,true,i%4===0);
  assert.ok([60,61,62,63].every(x=>pools.has(14*WIDTH+x)),'rain fills the hole below');
  assert.ok(lighting(w.tiles)[14][61]>.8);
  assert.equal(validateWorld(JSON.parse(JSON.stringify(w))).tiles[12][61],'bridge');
});

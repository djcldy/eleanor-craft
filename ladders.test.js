import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,WIDTH} from './world.js';
import {planLadders,unroll,reachBridge} from './ladders.js';
import {planGlade} from './glade.js';
import {plantNeeds} from './garden.js';

// An empty cave on Level 2, from row 20 to 31.
function cave(things=[]){
  const w=createWorld();
  for(let y=19;y<=33;y++)for(let x=52;x<=82;x++)w.tiles[y][x]=y>=20&&y<=31&&x>=54&&x<=80?null:'stone';
  for(const [x,y,id] of things){w.tiles[y][x]=id;w.built[y*WIDTH+x]=true;}
  return w;
}
const column=(x,a,b,id)=>Array.from({length:b-a+1},(_,i)=>[x,a+i,id]);
const row=(y,a,b,id)=>Array.from({length:b-a+1},(_,i)=>[a+i,y,id]);

test('ladders take their shape from what is around them',()=>{
  const style=(w,x,y)=>planLadders(w.tiles).get(y*WIDTH+x);
  assert.equal(style(cave(column(54,26,31,'ladder')),54,28).style,'wall');
  assert.equal(style(cave(column(60,26,31,'ladder')),60,28).style,'wood');
  assert.equal(style(cave(column(60,24,28,'ladder')),60,26).style,'rope');
  const pair=planLadders(cave([...column(60,26,31,'ladder'),...column(61,26,31,'ladder')]).tiles);
  assert.deepEqual([pair.get(28*WIDTH+60).stair,pair.get(28*WIDTH+61).stair],[0,1]);
  const floor=cave([...row(26,56,64,'wood'),...column(60,26,31,'ladder')]);
  assert.equal(style(floor,60,26).hatch,true);
});
test('a ladder at an edge unrolls to the floor, and one in mid-air does not',()=>{
  const w=cave(row(24,54,58,'stone'));
  assert.deepEqual(unroll(w.tiles,new Set(),59,24,35),[25,26,27,28,29,30,31]);
  assert.deepEqual(unroll(w.tiles,new Set(),66,24,35),[]);
  assert.deepEqual(unroll(w.tiles,new Set([28*WIDTH+59]),59,24,35),[25,26,27]);
});
test('blocks join up underground too',()=>{
  const plan=planGlade(cave([...row(28,58,64,'wood'),...column(58,29,31,'wood'),...column(64,29,31,'wood')]));
  assert.ok(plan.caps.some(c=>c.kind==='roof'&&c.w===7));
  assert.ok(plan.arches.some(a=>a.w===5));
  assert.ok(plan.rooms.has(30*WIDTH+61));
});
test('a thin stack between floor and ceiling is a pillar, but a house wall is not',()=>{
  const plan=planGlade(cave(column(60,20,31,'stone')));
  assert.equal(plan.pillars.get(20*WIDTH+60),'top');
  assert.equal(plan.pillars.get(31*WIDTH+60),'foot');
  const house=planGlade(cave([...row(28,58,64,'wood'),...column(58,29,31,'wood'),...column(64,29,31,'wood')]));
  assert.equal(house.pillars.size,0);
});
test('glass beside a pool lights the dry side only',()=>{
  const w=cave(column(60,28,31,'glass')),water=new Set();
  for(let y=28;y<=31;y++)for(let x=61;x<=66;x++)water.add(y*WIDTH+x);
  const {ripples}=planGlade(w,water);
  assert.equal(ripples.length,4);
  assert.ok(ripples.every(r=>r.side===-1));
});
test('plants grow better under a glass roof',()=>{
  const needs=id=>{
    const w=cave([...row(25,58,64,id),[61,31,'plant']]);
    const light=w.tiles.map(r=>r.map(()=>.8));
    return plantNeeds(w,{light,sources:new Int32Array(WIDTH*168).fill(-1),soil:new Set(),water:new Set()},61,31);
  };
  assert.equal(needs('glass').greenhouse,true);
  assert.equal(needs('wood').greenhouse,false);
  assert.ok(needs('glass').target>needs('wood').target);
});

test('a ladder and a bridge tie together into one rope piece',()=>{
  const {tiles}=cave([...row(26,56,64,'bridge'),...column(60,26,31,'ladder')]);
  const cells=planLadders(tiles),top=cells.get(26*WIDTH+60);
  assert.equal(top.style,'rope');assert.equal(top.tied,true);assert.equal(top.hatch,false);
  assert.equal(cells.get(28*WIDTH+60).tied,false);
  const under=cave(row(26,56,64,'bridge')).tiles;
  assert.deepEqual(reachBridge(under,new Set(),60,29),[28,27,26]);
  under[28][60]='stone';
  assert.deepEqual(reachBridge(under,new Set(),60,29),[]);
});

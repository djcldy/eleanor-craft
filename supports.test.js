import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT} from './world.js';
import {planSupports,planBridges} from './supports.js';
const room=(floor,roof)=>{
  const w={tiles:Array.from({length:HEIGHT},(_,y)=>Array(WIDTH).fill(y===floor||y===roof?'stone':null)),built:{}};
  w.put=(x,y,id)=>{w.tiles[y][x]=id;w.built[y*WIDTH+x]=true;return w;};
  return w;
};
test('a floating shelf stands on two legs, and a high one hangs from the ceiling',()=>{
  const low=room(60,20);for(const x of [30,31,32])low.put(x,55,'wood');
  const a=planSupports(low);
  assert.deepEqual(a.posts.map(p=>[p.x,p.y,p.tall,p.kind]),[[30,56,4,'timber'],[32,56,4,'timber']]);
  assert.equal(a.ties.length,1);assert.equal(a.ropes.length+a.balloons.length,0);
  const high=room(60,20);for(const x of [30,31,32])high.put(x,28,'stone');
  const b=planSupports(high);
  assert.deepEqual(b.ropes.map(r=>[r.x,r.y,r.tall,r.chain]),[[30,21,7,true],[32,21,7,true]]);
  assert.equal(b.posts.length+b.balloons.length,0);
});
test('with nothing near, balloons lift it, and more of them for more blocks',()=>{
  const w=room(100);w.put(30,50,'glass');for(let x=50;x<58;x++)w.put(x,50,'stone');
  const p=planSupports(w);
  assert.equal(p.balloons.length,2);assert.ok(p.balloons[1].n>p.balloons[0].n);
});
test('blocks that touch the ground or a wall need no help',()=>{
  const w=room(60,20);w.put(30,59,'wood');w.put(30,58,'wood');w.put(31,58,'wood');
  const p=planSupports(w);
  assert.equal(p.posts.length+p.ropes.length+p.balloons.length,0);
});
test('a loose bridge end finds a post, a rope or a balloon, and a tied end finds nothing',()=>{
  const w=room(60,20);w.put(29,55,'stone');w.tiles[55][29]='stone';delete w.built[55*WIDTH+29];
  for(const x of [30,31,32])w.put(x,55,'bridge');
  let p=planSupports(w);
  assert.deepEqual(p.posts.map(q=>[q.x,q.tall]),[[32,4]]);
  const high=room(60,20);high.put(40,25,'bridge');p=planSupports(high);
  assert.equal(p.ropes.length,2);
  const air=room(100);air.put(40,50,'bridge');p=planSupports(air);
  assert.equal(p.balloons.length,2);
});
test('a long shelf on a wall gets a bracket, and support never runs through a toy',()=>{
  const w=room(60,20);for(let y=40;y<60;y++)w.tiles[y][29]='stone';
  for(const x of [30,31,32])w.put(x,45,'wood');
  assert.deepEqual(planSupports(w).braces.map(b=>[b.x,b.y,b.side]),[[30,46,-1]]);
  const t=room(60);t.put(40,55,'wood');t.put(40,57,'lamp');
  assert.equal(planSupports(t).posts.length,0);assert.equal(planSupports(t).balloons.length,1);
});
test('a floating house keeps its rooms clear of legs',()=>{
  const w=room(60);
  for(let x=30;x<=35;x++){w.put(x,50,'wood');w.put(x,54,'wood');}
  for(let y=51;y<54;y++){w.put(30,y,'wood');w.put(35,y,'wood');}
  const p=planSupports(w);
  assert.ok(p.posts.length>1);assert.ok(p.posts.every(q=>q.y===55),JSON.stringify(p.posts));
});
test('a bridge takes after two matching walls, and is rope between anything else',()=>{
  const w=room(60),make=(x,a,b,y)=>{w.put(x,y,a);w.put(x+4,y,b);for(let i=1;i<4;i++)w.put(x+i,y,'bridge');};
  make(10,'stone','stone',50);make(20,'glass','glass',50);make(30,'wood','stone',50);make(40,'rose','brick',50);
  let p=planBridges(w);
  assert.deepEqual([11,21,31,41].map(x=>p.get(50*WIDTH+x).style),['stone','rainbow','rope','heart']);
  delete w.built[50*WIDTH+10];
  w.put(20,49,'bloom');w.put(31,48,'lamp');
  p=planBridges(w,id=>id==='lamp');
  assert.equal(p.get(50*WIDTH+11).style,'rope','natural rock keeps the rope bridge');
  assert.ok(p.get(50*WIDTH+21).green>p.get(50*WIDTH+23).green);
  assert.equal(p.get(50*WIDTH+33).lamp,'lamp');
});

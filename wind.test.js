import test from 'node:test';
import assert from 'node:assert/strict';
import {planWind,windReach,liftReach,skyRoof} from './wind.js';
import {WIDTH} from './world.js';

const room=()=>Array.from({length:40},(_,y)=>Array.from({length:WIDTH},()=>y>=30?'stone':null));
const key=(x,y)=>y*WIDTH+x;
test('a fan on the floor blows up and a ceiling stops it',()=>{
  const t=room();t[29][20]='fan';
  let plan=planWind(t,[key(20,29)]);
  assert.equal(plan.streams[0].length,liftReach);
  assert.deepEqual(plan.cells.get(key(20,20)),{dx:0,dy:-1,top:29-liftReach+1});
  t[25][20]='stone';plan=planWind(t,[key(20,29)]);
  assert.equal(plan.streams[0].length,4);
});
test('a fan on a wall blows away from it, across the edge of the world too',()=>{
  const t=room();t[20][WIDTH-3]='stone';t[20][WIDTH-2]='fan';
  const plan=planWind(t,[key(WIDTH-2,20)]);
  assert.equal(plan.cells.get(key(3,20)).dx,1);
  assert.equal(plan.streams[0].length,windReach);
  t[20][40]='stone';t[20][39]='fan';
  assert.equal(planWind(t,[key(39,20)]).streams[0].dx,-1);
});
test('water stills a fan and rising wind wins where streams cross',()=>{
  const t=room();t[29][20]='fan';
  assert.equal(planWind(t,[key(20,29)],new Set([key(20,29)])).streams.length,0);
  t[25][15]='stone';t[25][16]='fan';
  for(const fans of [[key(20,29),key(16,25)],[key(16,25),key(20,29)]])assert.equal(planWind(t,fans).cells.get(key(20,25)).dy,-1);
});
test('outside, the wind blows on past the top row of the world, up to the roof of the sky',()=>{
  const t=room();t[10][20]='fan';t[11][20]='grass';
  const s=planWind(t,[key(20,10)]).streams[0];
  assert.equal(s.length,liftReach);assert.ok(s.y-s.length+1<0&&s.y-s.length+1>=skyRoof);
});
test('fans that were taken away stop blowing',()=>assert.equal(planWind(room(),[key(20,29)]).streams.length,0));

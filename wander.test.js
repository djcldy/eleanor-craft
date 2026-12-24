import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from './world.js';
import {createWanderer,wander} from './wander.js';
test('exploring chooses a connected lift landing without editing the world',()=>{
  const w=createWorld(),before=JSON.stringify(w.tiles),state=createWanderer();
  const input=wander(w.tiles,{x:41,y:10.3,grounded:true},state,.016);
  assert.equal(input.down,true);assert.equal(state.ride.y,22.3);assert.equal(JSON.stringify(w.tiles),before);
});
test('arriving at a landing exits toward the supported floor',()=>{
  const w=createWorld(),state=createWanderer();state.ride={y:22.3,side:-1};
  const input=wander(w.tiles,{x:41.16,y:22.3,grounded:true},state,.016);
  assert.equal(input.left,true);assert.equal(state.ride,null);assert.ok(state.cooldown>0);
});
test('blocked lift gives up rather than pushing indefinitely',()=>{
  const w=createWorld(),state=createWanderer(),p={x:41.16,y:15,grounded:true};state.ride={y:22.3,side:-1};state.last={x:p.x,y:p.y};state.stuck=.9;
  wander(w.tiles,p,state,.016);assert.equal(state.ride,null);assert.ok(state.cooldown>0);
});
test('walking turns around at an unjumpable wall',()=>{
  const w=createWorld({cottage:true}),state=createWanderer(),p={x:44.3,y:7,grounded:true};state.last={x:p.x,y:p.y};state.stuck=.3;
  assert.equal(wander(w.tiles,p,state,.016).left,true);
});

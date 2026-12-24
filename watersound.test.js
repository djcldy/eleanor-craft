import test from 'node:test';
import assert from 'node:assert/strict';
import {mixWater,plinkNote,scale,createWaterSound} from './watersound.js';

test('falls get louder as Eleanor comes near and come from the right side',()=>{
  const at=x=>mixWater({falls:[[20,30,6]],x,y:30});
  assert.ok(at(19).stream>at(12).stream&&at(12).stream>at(2).stream);
  assert.ok(at(12).pan>0&&at(28).pan<0);
  assert.equal(mixWater({}).stream,0);
  assert.ok(mixWater({falls:Array(30).fill([0,0,12])}).stream<=1);
});
test('water notes stay in one scale, on any column',()=>{
  for(let x=-90;x<180;x+=.5)assert.ok(scale.includes(plinkNote(x)));
});
test('water sounds stay silent without a running sound system',()=>{
  const s=createWaterSound();
  for(const a of [null,undefined,{state:'suspended'},{state:'running'}]){
    s.update(a,null,true,{falls:[[0,0,3]]});s.plink(a,null,3);s.splash(a,null,1);s.bubble(a,null);
  }
});

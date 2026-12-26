import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,overlapsSolid,solid,liftColumn} from './world.js';
import {floatSky,skySave,skyGems,skyStars,puffs,islands,skyDeck} from './sky.js';

test('the sky holds Eleanor up but never enters a save',()=>{
  const w=createWorld(),before=JSON.stringify(w);
  floatSky(w.tiles);
  assert.equal(JSON.stringify(w),before);assert.equal(w.tiles.length,createWorld().tiles.length);
  assert.equal(overlapsSolid(w.tiles,liftColumn+.16,skyDeck-1.7),false);
  assert.equal(overlapsSolid(w.tiles,liftColumn+.16,skyDeck-1.6),true);
  for(const [x,y] of [...skyGems,...skyStars])assert.ok(!solid(w.tiles[y][x]),x+','+y+' is inside a cloud');
});
test('every island can be reached from another by puffs and gliding',()=>{
  // A bounce rises about 3.5 blocks, and an umbrella then drifts a long way.
  const spots=[...islands.map(i=>({a:i.from,b:i.to,y:i.top})),...puffs.map(([x,y])=>({a:x,b:x+1,y}))];
  const reached=new Set([0]);
  for(let more=true;more;){more=false;for(const i of [...reached])spots.forEach((t,j)=>{
    const f=spots[i],gap=Math.max(0,t.a-f.b-1,f.a-t.b-1),up=f.y-t.y,bouncy=i>=islands.length;
    if(!reached.has(j)&&up<=(bouncy?3:1)&&gap<=4){reached.add(j);more=true;}
  });}
  assert.equal(reached.size,spots.length,[...reached].join());
});
test('sky progress survives a save and bad values are dropped',()=>{
  const w=createWorld();
  assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))).sky,{gems:[],open:false,stars:[]});
  w.sky={gems:[2,0,0,9,'x',1],open:false,stars:[4,-1]};
  assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))).sky,{gems:[2,0,1],open:true,stars:[4]});
  assert.deepEqual(skySave(null),{gems:[],open:false,stars:[]});
});

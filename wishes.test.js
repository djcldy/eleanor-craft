import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,unlockNext,needsScuba,wishKeys,WIDTH,SURFACE} from './world.js';
import {wishes,wishers,findPlace,wishDone,cosyBed,nearestBed} from './wishes.js';
import {springFlow} from './simulation.js';
import {villagePlan} from './wild.js';

const put=(w,x,y,id)=>{w.tiles[y][x]=id;w.built[y*WIDTH+x]=true;};

test('a fresh world has every wish still to do',()=>{
  const w=createWorld();
  assert.deepEqual([...wishers].sort(),[...wishKeys].sort());
  for(const key of wishers){
    assert.equal(wishDone(findPlace(w,key)),false,key);
    assert.equal(wishes[key].parts.length,wishes[key].steps.length);
  }
});

test('a stable needs a roof Eleanor built, a light and a plant',()=>{
  const w=createWorld();
  for(const x of [48,49,50])put(w,x,7,'wood');
  assert.deepEqual(findPlace(w,'sumiFound').parts,[true,false,false]);
  put(w,48,8,'lampPink');put(w,50,SURFACE-1,'bud');
  assert.ok(wishDone(findPlace(w,'sumiFound')));
  w.tiles[9][49]='stone';
  assert.equal(findPlace(w,'sumiFound'),null);
});

test('the friends\' own terraces do not count as the stable roof',()=>{
  const w=createWorld();
  for(const [x,y,id] of villagePlan)put(w,x,y,id==='gift'?'wood':id);
  assert.equal(findPlace(w,'sumiFound'),null);
});

test('Ivey needs eight blocks of joined water and a flower planted in it',()=>{
  const w=createWorld(),water=new Set();
  for(let x=60;x<64;x++)water.add(13*WIDTH+x);
  assert.equal(findPlace(w,'miloFound',water),null);
  for(let x=60;x<64;x++)water.add(14*WIDTH+x);
  const pool=findPlace(w,'miloFound',water);
  assert.deepEqual([pool.parts,pool.left,pool.right,pool.y],[[true,false],60,63,13]);
  put(w,61,14,'plant');
  assert.ok(wishDone(findPlace(w,'miloFound',water)));
});

test('three lanterns touching one tree light it for Dada, and lanterns elsewhere do not',()=>{
  const w=createWorld({cottage:true});
  put(w,60,10,'lamp');
  assert.deepEqual(findPlace(w,'dadaFound').parts,[true,false,false,false]);
  const leaves=[];
  for(let y=4;y<9;y++)for(let x=8;x<17;x++)if(w.tiles[y][x]==='leaves')leaves.push([x,y]);
  const free=[...new Set(leaves.flatMap(([x,y])=>[[x-1,y],[x+1,y],[x,y-1]]).filter(([x,y])=>w.tiles[y][x]===null).map(String))].slice(0,3);
  for(const spot of free){const [x,y]=spot.split(',').map(Number);put(w,x,y,'lampGreen');}
  const place=findPlace(w,'dadaFound');
  assert.ok(wishDone(place));
  assert.equal(place.y,SURFACE);
});

test('only wishes of rescued friends are saved',()=>{
  const w=createWorld();
  w.sumiFound=true;w.wishes=['sumiFound','dadaFound','nobody'];
  assert.deepEqual(validateWorld(w).wishes,['sumiFound']);
  assert.deepEqual(validateWorld({...w,wishes:undefined}).wishes,[]);
});

test('the ocean stays shut until the scuba gear is found',()=>{
  const w=createWorld();
  w.hearts=3;w.bank=2;
  assert.equal(needsScuba(w),true);
  assert.equal(unlockNext(w,3),false);
  assert.equal(w.bank,2);
  w.hasScuba=true;
  assert.equal(unlockNext(w,3),true);
  assert.deepEqual([w.hearts,w.bank],[4,0]);
});

test('a cosy bed has a roof, a light and something pretty close by',()=>{
  const w=createWorld();
  assert.equal(nearestBed(w.tiles,60,11),null);
  put(w,60,11,'bed');
  assert.deepEqual(cosyBed(w.tiles,60,11).parts,[true,false,false,false]);
  put(w,60,8,'glass');put(w,62,9,'lampBlue');put(w,59,11,'plant');
  assert.deepEqual(nearestBed(w.tiles,58,11).parts,[true,true,true,true]);
});

test('a spring at ground level fills its hole without flooding the meadow',()=>{
  const w=createWorld();
  for(let x=49;x<=53;x++)for(let y=12;y<=14;y++)w.tiles[y][x]=null;
  for(let x=48;x<=54;x++)w.tiles[15][x]='stone';
  w.tiles[12][53]='spring';
  const flow=springFlow(w.tiles,[12*WIDTH+53],70);
  assert.ok(flow.has(12*WIDTH+49));
  assert.deepEqual([...flow.keys()].filter(k=>k<12*WIDTH),[]);
});

test('a cypress with three lanterns beside it is a tree for Dada',()=>{
  const w=createWorld(),k=(SURFACE-1)*WIDTH+60;
  w.tiles[SURFACE-1][60]='bloom';w.flowers={[k]:[6,1,'cypress']};
  assert.deepEqual(findPlace(w,'dadaFound').parts,[true,false,false,false]);
  for(const [x,y] of [[59,8],[61,7],[59,6]])w.tiles[y][x]='lamp';
  assert.ok(wishDone(findPlace(w,'dadaFound')));
  w.flowers[k]=[6,1,'sunflower'];
  assert.equal(findPlace(w,'dadaFound'),null);
});

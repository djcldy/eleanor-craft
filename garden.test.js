import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,WIDTH,giantFlowers} from './world.js';
import {plantNeeds,createFlower,growFlower,sculptFlower,flowerKinds,giantHeight} from './garden.js';
import {wetGrowth} from './simulation.js';

// A closed cave with one plant on dirt, a chosen lamp and optional water.
function cave({lamp='lamp',glow=.9,wet=true,room=8,ground='dirt',id='bloom',deep=0}={}){
  const world=createWorld(),x=20,y=100;
  for(let c=x-6;c<=x+6;c++){for(let j=y-10;j<=y;j++)world.tiles[j][c]=null;world.tiles[y+1][c]='stone';world.tiles[y-room][c]='stone';}
  world.tiles[y][x]=id;world.tiles[y+1][x]=ground;world.tiles[y-1][x+4]=lamp;world.built[(y-1)*WIDTH+x+4]=true;
  const light=world.tiles.map(r=>r.map(()=>glow)),sources=new Int32Array(world.tiles.length*WIDTH).fill((y-1)*WIDTH+x+4);
  const water=new Set();for(let j=0;j<deep;j++)water.add((y-j)*WIDTH+x);
  return {world,light,sources,water,soil:new Set(wet?[(y+1)*WIDTH+x]:[]),x,y};
}
const needs=o=>{const c=cave(o);return plantNeeds(c.world,c,c.x,c.y);};
function settle(o){const n=needs(o),f=createFlower('bloom',true);for(let i=0;i<4000;i++)growFlower(f,n,.05);return f;}

test('light color, soil and water decide what a plant becomes',()=>{
  for(const [lamp,kind] of [['lamp','sunflower'],['lampGreen','palm'],['lampPink','peony'],['lampPurple','moonbell'],['lampBlue','crystal']])
    assert.equal(needs({lamp}).kind,kind);
  assert.equal(needs({ground:'opal'}).kind,'crystal');
  assert.equal(needs({deep:4}).kind,'kelp');
  assert.deepEqual(flowerKinds,giantFlowers);
});
test('only a plant with light, water and room becomes a giant',()=>{
  assert.ok(settle({}).h>=giantHeight);
  for(const poor of [{glow:.05},{glow:.4},{wet:false},{room:3},{ground:'stone'}])assert.ok(settle(poor).h<giantHeight,JSON.stringify(poor));
  assert.equal(needs({glow:.3}).weakest,'light');
  assert.equal(needs({wet:false}).weakest,'water');
  assert.ok(settle({room:3}).h<=2.8,'stays under its ceiling');
  assert.ok(settle({deep:4}).h<=4,'a water lily stops at the surface');
});
test('plants droop in the dark, recover in light, and dry out after a drink',()=>{
  const dark=settle({glow:0}),lit=needs({});
  assert.ok(dark.wilt>.9&&dark.h>0);
  for(let i=0;i<400;i++)growFlower(dark,lit,.05);
  assert.ok(dark.wilt<.05);
  const dry=needs({wet:false}),f=createFlower('plant');f.wet=1;
  for(let i=0;i<1000;i++)growFlower(f,dry,.05);
  assert.ok(f.wet>0&&f.wet<.5);
  for(let i=0;i<1000;i++)growFlower(f,dry,.05);
  assert.equal(f.wet,0);
});
test('a plant leans to the brighter side and regrows when its light changes',()=>{
  const c=cave();for(const r of c.light)for(let x=0;x<WIDTH;x++)r[x]=Math.max(0,1-Math.abs(x-24)*.12);
  assert.ok(plantNeeds(c.world,c,c.x,c.y).lean>.2);
  const f=settle({}),pink=needs({lamp:'lampPink'});let turned=0;
  for(let i=0;i<4000;i++)turned+=growFlower(f,pink,.05);
  assert.equal(turned,1);assert.equal(f.kind,'peony');assert.ok(f.h>=giantHeight);
});
test('dark plants wait to bloom, and saved plants must still exist',()=>{
  const c=cave({id:'plant'}),k=c.y*WIDTH+c.x;
  assert.equal(wetGrowth(c.world.tiles,c.water,c.soil,()=>false).length,0);
  assert.equal(wetGrowth(c.world.tiles,c.water,c.soil).length,1);
  const saved=validateWorld({...c.world,giants:['palm','weed'],flowers:{[k]:[2.5,.5,'palm'],[k+1]:[2,1,'palm']}});
  assert.deepEqual(saved.flowers,{[k]:[2.5,.5,'palm']});assert.deepEqual(saved.giants,['palm']);
});
test('every plant draws only finite facets at any age',()=>{
  for(const kind of flowerKinds)for(const id of ['plant','bud','bloom'])for(const h of [.2,1,6])
    for(const [points,color] of sculptFlower(kind,id,{h,lean:1,wilt:1,sway:1,t:3})){assert.match(color,/^(#|rgb)/);assert.ok(points.flat().every(Number.isFinite));}
});

// Open sky and grass on the hill, with a pond two tiles away if asked.
function hill({pond=true,ground='grass',id='bloom',now=null,roof=false,built=true,rock=null,night=false}={}){
  const world=createWorld(),x=60,y=11,water=new Set();
  for(let j=0;j<=y;j++)for(let c=x-6;c<=x+6;c++)world.tiles[j][c]=null;
  world.tiles[y][x]=id;world.tiles[y+1][x]=ground;
  if(built)world.built[y*WIDTH+x]=true;
  if(roof)world.tiles[4][x]='glass';
  if(rock){world.tiles[y][x+2]='stone';if(rock==='placed')world.built[y*WIDTH+x+2]=true;}
  world.night=night;
  if(pond)for(const c of [x+2,x+3,x+4]){world.tiles[y+1][c]=null;water.add((y+1)*WIDTH+c);}
  const light=world.tiles.map(r=>r.map(()=>1)),sources=new Int32Array(world.tiles.length*WIDTH).fill(-1);
  return plantNeeds(world,{light,sources,water,soil:new Set(pond?[(y+1)*WIDTH+x]:[]),now},x,y);
}
test('a plant beside an open pond becomes a cypress, taller than anything else',()=>{
  assert.equal(hill().kind,'cypress');
  assert.equal(hill({pond:false}).kind,'sunflower');
  assert.equal(hill({ground:'stone'}).kind,'sunflower');
  assert.equal(hill({roof:true}).kind,'sunflower');
  assert.equal(hill({built:false}).kind,'sunflower'); // Wildflowers never turn into trees.
  const f=createFlower('bloom',true);
  for(let i=0;i<6000;i++)growFlower(f,hill(),.05);
  assert.equal(f.kind,'cypress');
  assert.ok(f.h>9.5&&f.h<=10.6,'height '+f.h);
  assert.ok(hill({id:'plant'}).target<hill({id:'bud'}).target);
});
test('a cypress that has taken root stays one when its pond is drained',()=>{
  const dry=hill({pond:false,now:'cypress'});
  assert.equal(dry.kind,'cypress');
  assert.ok(dry.target>=giantHeight);
});

test('a stone block beside a hill plant grows a cedar, and a pond still wins',()=>{
  assert.equal(hill({pond:false,rock:'placed'}).kind,'cedar');
  assert.equal(hill({pond:false,rock:'natural'}).kind,'sunflower');
  assert.equal(hill({rock:'placed'}).kind,'cypress');
  assert.equal(hill({pond:false,now:'cedar'}).kind,'cedar'); // It stays when the stone goes.
  assert.equal(hill({now:'cedar'}).kind,'cedar');
  const f=createFlower('bloom',true);
  for(let i=0;i<6000;i++)growFlower(f,hill({pond:false,rock:'placed'}),.05);
  assert.ok(f.h>7.5,'height '+f.h);
});
test('trees keep their height at night',()=>{
  for(const site of [{},{pond:false,rock:'placed'}]){
    assert.equal(hill({...site,night:true}).target,hill(site).target);
  }
});

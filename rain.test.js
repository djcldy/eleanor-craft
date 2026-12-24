import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,WIDTH,SURFACE} from './world.js';
import {planGlade} from './glade.js';
import {planRain,holdsRain,moveRain} from './rain.js';
import {weatherAt,pipeNetworks,pipeDrops} from './simulation.js';

function build(rows,x=60){
  const w=createWorld();
  for(let y=1;y<SURFACE;y++)for(let c=x-4;c<x+18;c++)w.tiles[y][c]=null;
  for(let y=SURFACE;y<19;y++)for(let c=x-4;c<x+18;c++)w.tiles[y][c]='grass';
  rows.forEach((row,j)=>[...row].forEach((c,i)=>{
    if(c!=='#')return;
    const y=SURFACE-rows.length+j;
    w.tiles[y][x+i]='wood';w.built[y*WIDTH+x+i]=true;
  }));
  return w;
}
const plan=(w,water)=>planRain(w.tiles,planGlade(w,water).caps,water);

test('a roof shares its rain between both open edges',()=>{
  const {streams}=plan(build(['####','####']));
  assert.deepEqual(streams.map(s=>[s.x,s.flow,s.on]),[[59,2,'grass'],[64,2,'grass']]);
});
test('roofs built like stairs hand the rain down and the stream grows',()=>{
  const {streams}=plan(build(['##','##','####','####','######','######']));
  const last=streams.filter(s=>s.on==='grass'&&s.side===1);
  assert.equal(last.length,1);
  assert.equal(last[0].steps,3);
  assert.equal(last[0].flow,5);
});
test('a covered roof gathers nothing, and an empty hill has no streams',()=>{
  assert.equal(plan(createWorld()).streams.length,0);
  const w=build(['####','####']);
  for(let x=55;x<70;x++)w.tiles[2][x]='glass';
  assert.equal(plan(w).streams.length,0);
});
test('a wheel under the edge of a roof catches the stream',()=>{
  const w=build(['####','####','####']);
  w.tiles[SURFACE-1][64]='wheel';
  assert.deepEqual(plan(w).streams.map(s=>s.wheels.length),[0,1]);
});
test('a closed hole holds rain up to its rim but flat ground and leaky holes do not',()=>{
  const w=build([]),pit=SURFACE*WIDTH+64;
  w.tiles[SURFACE][64]=w.tiles[SURFACE][65]=null;
  assert.equal(holdsRain(w.tiles,new Set(),pit),true);
  assert.equal(holdsRain(w.tiles,new Set([pit,pit+1]),pit-WIDTH),false);
  // Two walls on the grass do not make a pond by themselves.
  const yard=build(['#...#']);
  assert.equal(holdsRain(yard.tiles,new Set(),pit-WIDTH-2),false);
  w.tiles[SURFACE+1][65]=null;
  assert.equal(holdsRain(w.tiles,new Set(),pit),false);
  assert.equal(holdsRain(w.tiles,new Set([pit+1+WIDTH]),pit),true);
});
test('a pipe under a roof edge carries its rain away',()=>{
  const w=build(['####','####','####']);
  for(const [x,y] of [[64,10],[64,11],[65,11],[66,11]])w.tiles[y][x]='pipe';
  const pools=new Set(),fed=new Set(plan(w).streams.map(s=>s.key));
  w.tiles[2][64]='glass'; // No open sky: only the roof can feed it.
  for(let y=12;y<15;y++)w.tiles[y][67]=null;
  pipeDrops(w.tiles,pipeNetworks(w.tiles),pools,19,false,fed);
  assert.equal(pools.size,1);
});
test('calling the rain brings clouds first, and sending it away brings a rainbow',()=>{
  for(const clock of [0,5,40,100,170]){
    const next=moveRain(clock,weatherAt(clock));
    assert.equal(weatherAt(next).raining,false);
    assert.equal(weatherAt(next+3.01).raining,true);
    const over=moveRain(next+5,weatherAt(next+5));
    assert.equal(weatherAt(over).raining,false);
    assert.equal(weatherAt(over+4.5).rainbow,1);
  }
});
test('the top level has no trees, and older saves lose only the ones Eleanor did not build',()=>{
  const top=w=>w.tiles.slice(0,SURFACE).flat().filter(id=>id==='leaves'||id==='bark').length;
  assert.equal(top(createWorld()),0);
  const old=createWorld({cottage:true});
  assert.ok(top(old)>0);
  delete old.treesCleared;
  old.tiles[4][60]='leaves';old.built[4*WIDTH+60]=true;
  const kept=validateWorld(JSON.parse(JSON.stringify(old)));
  assert.equal(top(kept),1);
  kept.rainGoals=['pond','nope'];
  assert.deepEqual(validateWorld(kept).rainGoals,['pond']);
});

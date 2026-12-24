import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,WIDTH,SURFACE,liftColumn} from './world.js';
import {planGlade,inGlade,roofHeight,joins} from './glade.js';

// '#' is a block Eleanor placed. The last row sits on the grass.
function build(rows,x=60,id='wood'){
  const w=createWorld();
  for(let y=1;y<SURFACE;y++)for(let c=x-3;c<x+16;c++)w.tiles[y][c]=null;
  rows.forEach((row,j)=>[...row].forEach((c,i)=>{
    if(c!=='#')return;
    const y=SURFACE-rows.length+j;
    w.tiles[y][x+i]=id;w.built[y*WIDTH+x+i]=true;
  }));
  return w;
}
const kinds=w=>planGlade(w).caps.map(c=>c.kind+c.w);

test('only the top level is the glade',()=>{
  assert.ok(inGlade(0)&&inGlade(SURFACE-1)&&inGlade(SURFACE+3));
  assert.ok(!inGlade(22)&&!inGlade(100));
  assert.ok(joins('giftmommyFound')&&!joins('ladder')&&!joins(null));
});
test('a fresh world, including the cottage, is left alone',()=>{
  for(const cottage of [false,true])assert.equal(planGlade(createWorld({cottage})).walls.size,0);
  const plan=planGlade(createWorld());
  assert.equal(plan.walls.size+plan.caps.length+plan.rooms.size,0);
});
test('walls grow roofs, and a taller side turns the roof into a lean-to',()=>{
  assert.deepEqual(kinds(build(['###','###','###'])),['roof3']);
  assert.deepEqual(kinds(build(['#','#'])),['roof1']);
  assert.deepEqual(kinds(build(['##','##','####','####'])).sort(),['lean2','roof2']);
});
test('a low row is a path and a loose slab becomes a canopy',()=>{
  assert.deepEqual(kinds(build(['####'])),['path4']);
  assert.deepEqual(kinds(build(['###','...','...','...'])),['canopy3']);
});
test('a slab between two towers is a bridge',()=>{
  const plan=planGlade(build(['#....#','######','#....#','#....#']));
  assert.ok(plan.caps.some(c=>c.kind==='bridge'&&c.w===4));
  assert.equal(plan.caps.filter(c=>c.kind==='roof').length,2);
});
test('something standing on top keeps the roof away',()=>{
  const w=build(['###','###']);
  w.tiles[SURFACE-3][61]='plant';
  assert.deepEqual(kinds(w),['terrace3']);
});
test('gaps in a wall become arches',()=>{
  const small=planGlade(build(['###','#.#','#.#'])).arches;
  assert.deepEqual(small,[{x:61,y:SURFACE-2,w:1}]);
  const wide=planGlade(build(['#####','#...#','#...#'])).arches;
  assert.deepEqual(wide,[{x:61,y:SURFACE-2,w:3}]);
});
test('rooms are the closed-in air, not the meadow outside',()=>{
  const {rooms}=planGlade(build(['#####','#...#','#...#']));
  assert.equal(rooms.size,6);
  assert.ok(!rooms.has((SURFACE-1)*WIDTH+59));
  assert.equal(planGlade(build(['###','...','...','...'])).rooms.size,0);
});
test('big walls get panes, and blocks over water stand on stilts',()=>{
  assert.ok(planGlade(build(['#####','#####','#####','#####'])).windows.size>=2);
  const w=build(['###','...','...']),water=new Set();
  for(const x of [60,61,62])for(const y of [SURFACE-1,SURFACE-2])water.add(y*WIDTH+x);
  assert.ok(planGlade(w,water).stilts.length>=2);
});
test('roofs never reach into a block above and stay modest',()=>{
  for(let w=1;w<20;w++)for(const clear of [1,2,4])for(const kind of ['roof','lean','canopy']){
    const h=roofHeight({kind,w,clear});
    assert.ok(h>0&&h<=2.3&&h<clear,`${kind} ${w} ${clear}`);
  }
});
test('a new game opens on an empty hill, and older cottages stay',()=>{
  const fresh=createWorld(),old=createWorld({cottage:true});
  for(let y=0;y<SURFACE-1;y++)for(let x=0;x<WIDTH;x++)
    assert.ok([null,'rail','plant'].includes(fresh.tiles[y][x]),x+','+y+' '+fresh.tiles[y][x]);
  for(let x=31;x<=45;x++)if(x!==liftColumn)assert.equal(fresh.tiles[SURFACE-1][x],'stone');
  const again=validateWorld(JSON.parse(JSON.stringify(fresh)));
  assert.equal(again.openHill,true);
  assert.deepEqual(again.tiles,fresh.tiles);
  const kept=validateWorld(JSON.parse(JSON.stringify(old)));
  assert.equal(kept.openHill,false);
  assert.equal(kept.tiles[6][33],'wood');
  assert.equal(kept.tiles[6][37],'glass');
});

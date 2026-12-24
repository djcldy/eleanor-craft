import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,WIDTH,SURFACE} from './world.js';
import {planGlade} from './glade.js';
import {doorSpot,findHouses,settleHomes,plots,frame,extras,extraOf,hasExtra,roofOf,floorOf,storeys,favors,askList,around} from './houses.js';
import {settle} from './simulation.js';

function build(rows,x=60){
  const w=createWorld();
  for(let y=1;y<SURFACE;y++)for(let c=x-4;c<x+18;c++)w.tiles[y][c]=null;
  rows.forEach((row,j)=>[...row].forEach((c,i)=>{
    if(c==='.')return;
    const y=SURFACE-rows.length+j;
    w.tiles[y][x+i]=c==='D'?'door':'wood';w.built[y*WIDTH+x+i]=true;
  }));
  return w;
}
const houses=w=>findHouses(w);
const cut=(w,x,y)=>{const s=doorSpot(w,x,y);if(s){if(s.clear)w.tiles[s.y-1][s.x]=null;w.tiles[s.y][s.x]='door';}return s;};

test('tapping any part of a wall cuts a doorway down to the floor',()=>{
  for(const y of [9,10,11])assert.deepEqual(doorSpot(build(['#####','#...#','#...#','#...#']),60,y),{x:60,y:11,clear:true});
  // In the air a door needs a block right under it.
  assert.equal(doorSpot(build([]),62,8),null);
  for(const y of [10,11])assert.deepEqual(doorSpot(build([]),62,y),{x:62,y:11,clear:false});
  assert.equal(doorSpot(build([]),62,SURFACE+2),null);
});
test('an upstairs door stands on the upstairs floor',()=>{
  const w=build(['#####','#...#','#...#','#####','#...#','#...#']);
  assert.equal(doorSpot(w,60,7).y,8);
  assert.equal(doorSpot(w,60,10).y,11);
});
test('a floor and a roof with something holding it up is a home, door or not',()=>{
  const w=build(['#####','#...#','#...#','#...#']);
  assert.deepEqual([houses(w)[0].room,houses(w)[0].top],[[61,63],8]);
  cut(w,60,10);
  const [h]=houses(w);
  assert.deepEqual([h.x,h.y,h.side,h.room],[60,11,1,[61,63]]);
  assert.deepEqual(h.walk,[57,63]);
  w.tiles[8][62]=null;
  assert.equal(houses(w).length,0);
  assert.equal(houses(build(['####','#...','#...'])).length,1);
  assert.equal(houses(build(['####','....','....'])).length,0);
});
test('one friend\'s roof is the next one\'s floor, and taking a door away keeps the home',()=>{
  const w=build(['#####','#...#','#...#','#####','#...#','#...#','#####','#...#','#...#']);
  assert.deepEqual(houses(w).map(h=>h.y),[5,8,11]);
  assert.equal(planGlade(w).caps.filter(c=>c.y>3).every(c=>c.kind==='path'),true);
  cut(w,60,11);
  const h=houses(w).find(h=>h.y===11);
  assert.deepEqual(settleHomes({[11*WIDTH+60]:'mommyFound'},houses(w),[]),{[h.k]:'mommyFound'});
  w.tiles[11][60]='wood';w.tiles[10][60]='wood';
  assert.deepEqual(settleHomes({[h.k]:'mommyFound'},houses(w),[]),{[h.k]:'mommyFound'});
});
test('two doors into one room make one house, two rooms make two',()=>{
  const one=build(['#####','#...#','#...#','#...#']);
  cut(one,60,10);cut(one,64,10);
  assert.equal(houses(one).length,1);
  const two=build(['#######','#..#..#','#..#..#','#..#..#']);
  cut(two,60,10);cut(two,66,10);
  assert.equal(houses(two).length,2);
});
test('friends keep their homes, and an empty house goes to the next one waiting',()=>{
  const a={k:5},b={k:9};
  assert.deepEqual(settleHomes({},[a],['mommyFound','daddyFound']),{5:'mommyFound'});
  assert.deepEqual(settleHomes({5:'mommyFound'},[a,b],['daddyFound','mommyFound']),{5:'mommyFound',9:'daddyFound'});
  assert.deepEqual(settleHomes({5:'mommyFound'},[b],['mommyFound']),{9:'mommyFound'});
});
test('homes survive a save, and a door falls when its floor is dug away',()=>{
  const w=build(['D']),k=11*WIDTH+60;
  w.homes={[k]:'mommyFound',7:'daddyFound'};w.housed=['mommyFound',3];
  const kept=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.equal(kept.homes[k],'mommyFound');
  assert.deepEqual(kept.housed,['mommyFound']);
  w.tiles[SURFACE][60]=null;
  settle(w.tiles,{x:5,y:5},(x,y,id)=>{w.tiles[y][x]=id;});
  assert.equal(w.tiles[SURFACE][60],'door');
});

test('friends share a site as a tower, and each floor needs only a roof',()=>{
  for(const key of Object.keys(plots)){
    const w=build([]);
    for(let y=1;y<SURFACE;y++)for(let c=plots[key]-4;c<=plots[key]+5;c++)w.tiles[y][c]=null;
    const set=(c,y,id)=>{w.tiles[y][c]=id;w.built[y*WIDTH+c]=true;};
    for(let floor=0;floor<storeys;floor++){
      assert.ok(floorOf(key,floor).every(([c,y])=>w.tiles[y][c]!==null),key+floor);
      for(const [c,y,id] of frame(key,floor))set(c,y,id==='gift'?'gift'+key:id);
      const here=()=>houses(w).find(h=>h.y===SURFACE-1-3*floor);
      assert.equal(here(),undefined,key+floor);
      for(const [c,y] of roofOf(key,floor))set(c,y,'wood');
      const h=here();
      assert.ok(h,key+floor);
      assert.deepEqual(settleHomes({},[h],['zzzFound',key],plots),{[h.k]:key});
      assert.equal(hasExtra(w.tiles,h,key),false,key+floor);
      set(plots[key],h.y,extraOf(key,floor>0).id);
      assert.equal(hasExtra(w.tiles,h,key),true,key+floor);
      w.tiles[h.y][plots[key]]=null;
    }
  }
});
test('what friends have built and been given survives a save',()=>{
  const w=createWorld();
  w.furnished=['mommyFound','<bad>'];w.plotBuilt={mommyFound:3,daddyFound:99};
  const saved=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.deepEqual(saved.furnished,['mommyFound']);
  assert.deepEqual(saved.plotBuilt,{mommyFound:3});
  w.plotFloor={daddyFound:1,gramaFound:7};w.decor={mommyFound:4,daddyFound:9};
  const again=validateWorld(JSON.parse(JSON.stringify(w)));
  assert.deepEqual([again.plotFloor,again.decor],[{daddyFound:1},{mommyFound:4}]);
});

test('friends ask for two more things, and each can be met near the house',()=>{
  assert.deepEqual(Object.keys(askList).sort(),Object.keys(plots).sort());
  const w=build([]),house={x:62,y:11},set=(x,y,id)=>{w.tiles[y][x]=id;w.built[y*WIDTH+x]=true;};
  const met=(id,water,gates)=>favors[id].count(around(w,house,water,gates))>=favors[id].parts.length;
  for(const id of Object.keys(favors))assert.equal(met(id),false,id);
  for(const x of [64,65,66])set(x,11,'plant');
  set(60,8,'lamp');set(63,8,'lampBlue');
  for(const x of [56,57,58])set(x,12,'bridge');
  assert.deepEqual(['garden','lights','bridge'].filter(id=>!met(id)),[]);
  for(const x of [56,57,58])for(const y of [13,14])w.tiles[y][x]=null;
  assert.ok(met('pond',new Set([56,57,58].flatMap(x=>[13*WIDTH+x,14*WIDTH+x]))));
  assert.ok(met('magic',new Set(),[{x:60,y:11}]));
  w.flowers={[11*WIDTH+64]:[4,1,'cypress']};
  assert.ok(met('tree'));
  w.favors={mommyFound:1,daddyFound:9};
  assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(w))).favors,{mommyFound:1});
});

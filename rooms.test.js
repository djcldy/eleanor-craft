import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT} from './world.js';
import {planRooms,roomKinds} from './rooms.js';
const house=(...things)=>{
  const tiles=Array.from({length:HEIGHT},()=>Array(WIDTH).fill(null)),cells=new Set();
  for(let x=29;x<=36;x++){tiles[6][x]='wood';tiles[10][x]='wood';}
  for(let y=7;y<10;y++){tiles[y][29]=tiles[y][36]='wood';for(let x=30;x<36;x++)cells.add(y*WIDTH+x);}
  for(const [x,id] of things)tiles[9][x]=id;
  return {tiles,cells};
};
const kindOf=(w,water)=>planRooms(w,w.cells,water).rooms[0]?.kind;
test('a room takes its name from what is inside',()=>{
  assert.equal(kindOf(house()),undefined);
  assert.equal(kindOf(house([32,'lamp'])),'parlour');
  assert.equal(kindOf(house([32,'lamp'],[33,'bed'])),'bedroom');
  assert.equal(kindOf(house([32,'plant'],[33,'bloom'])),'garden');
  assert.equal(kindOf(house([32,'wheel'])),'play');
  assert.equal(kindOf(house([32,'hive'])),'honey');
  assert.equal(kindOf(house([33,'bed']),new Set([9*WIDTH+31])),'bath');
});
test('small things only stand on bare floor and never on top of hers',()=>{
  const w=house([30,'bed'],[32,'lamp'],[35,'plant']),{look}=planRooms(w,w.cells);
  let props=0;
  for(const [k,c] of look)if(c.prop){
    props++;assert.equal(w.tiles[Math.floor(k/WIDTH)][k%WIDTH],null);
    const {floor,wall}=roomKinds.bedroom;assert.ok((c.floor?floor:wall).includes(c.prop));
  }
  assert.equal(props,4);
  assert.ok([...planRooms(w,w.cells,new Set(),()=>true).look.values()].every(c=>!c.prop),'a friend brings their own things');
});

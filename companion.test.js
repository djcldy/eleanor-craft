import test from 'node:test';
import {sniffPath} from './companion.js';
import assert from 'node:assert/strict';
import {createWorld,overlapsSolid} from './world.js';
import {scout,foxBlocks,createCompanion,followPlayer} from './companion.js';
test('Ding Ding follows a route without modifying blocks or crowding Eleanor',()=>{
  const w=createWorld(),p={x:34,y:9.3},fox=createCompanion(p,w.tiles),before=JSON.stringify(w.tiles);
  for(let i=0;i<120;i++){p.x+=.03;followPlayer(fox,p,w.tiles,1/60);}
  assert.ok(fox.x>35);assert.ok(p.x-fox.x>.7);assert.ok(p.x-fox.x<1.1);assert.equal(JSON.stringify(w.tiles),before);
});
test('Ding Ding catches up safely after fast travel',()=>{
  const w=createWorld(),p={x:38,y:9.3},fox=createCompanion(p,w.tiles);p.x=41;p.y=22.3;followPlayer(fox,p,w.tiles,1/60);
  assert.ok(Math.hypot(fox.x-p.x,fox.y-p.y)<=1);assert.equal(overlapsSolid(w.tiles,fox.x,fox.y),false);
});
test('building over the old trail brings the fox safely back to Eleanor',()=>{
  const w=createWorld(),p={x:38,y:9.3},fox=createCompanion(p,w.tiles);w.tiles[10][37]='wood';followPlayer(fox,p,w.tiles,1/60);
  assert.equal(overlapsSolid(w.tiles,fox.x,fox.y),false);
});

test('Ding Ding explores a side tunnel and comes back without crossing gold',()=>{
  const {tiles}=createWorld(),p={x:51.16,y:10.3};
  const fox=createCompanion(p,tiles);
  tiles[11][49]='dirt';
  tiles[11][48]='wood';
  scout(fox,p,tiles,2,()=>0);
  assert.equal(fox.path[0].x,fox.x-1);
  const dig=(x,y)=>{
    for(const b of foxBlocks(tiles,x,y,12))tiles[b.y][b.x]=null;
  };
  for(let i=0;i<90;i++)followPlayer(fox,p,tiles,1/60,dig);
  assert.equal(tiles[11][49],null);
  assert.equal(tiles[11][48],'wood');
  assert.ok(Math.abs(fox.x-p.x)<1);
});

test("Ding Ding chases a loose ball before returning to Eleanor",()=>{
  const {tiles}=createWorld(),p={x:38,y:9.3};
  const fox=createCompanion(p,tiles);
  scout(fox,p,tiles,2,()=>.2,{x:34.5,y:10.64});
  assert.equal(fox.path[0].x,34);
  assert.equal(fox.romp,true);
  for(let i=0;i<90;i++)followPlayer(fox,p,tiles,1/60);
  assert.ok(Math.abs(fox.x-p.x)<1);
});

test('fox waits for a lit path and resumes once a lamp lights the gap',()=>{
  const {tiles}=createWorld(),p={x:35,y:9.3};
  let lamp=false;
  const lit=x=>lamp||x<36||x>38;
  const fox=createCompanion(p,tiles,lit);
  for(let i=0;i<100;i++){p.x+=.05;followPlayer(fox,p,tiles,1/60,null,lit);}
  assert.ok(fox.waiting && fox.x<36);
  scout(fox,p,tiles,20,()=>0,null,lit);
  assert.equal(fox.scouting,false);
  lamp=true;
  for(let i=0;i<90;i++)followPlayer(fox,p,tiles,1/60,null,lit);
  assert.ok(!fox.waiting && fox.x>38);
});
test('fox will not chase a ball or fast travel into darkness',()=>{
  const {tiles}=createWorld(),p={x:36,y:9.3};
  const lit=x=>x<36;
  const fox=createCompanion(p,tiles,lit);
  scout(fox,p,tiles,3,()=>.5,{x:39,y:10.6},lit);
  assert.ok(fox.path.filter(point=>point.outing).every(point=>lit(point.x)));
  p.x=55;
  followPlayer(fox,p,tiles,.02,null,lit);
  assert.ok(fox.waiting && lit(fox.x));
});

test('the fox keeps working on a three-hit rock and cannot warp past a wall',()=>{
  const {tiles}=createWorld(),p={x:38,y:9.3};
  const fox=createCompanion(p,tiles);
  tiles[10][39]='stone';
  let hits=0;
  const dig=()=>{
    if(++hits===3)tiles[10][39]=null;
    return true;
  };
  p.x=41;
  for(let i=0;i<40&&hits<3;i++){
    followPlayer(fox,p,tiles,.03,dig);
    if(hits<3)assert.ok(fox.x<38.4);
  }
  assert.equal(hits,3);
  tiles[10][40]='wood';
  for(let i=0;i<100;i++){
    p.x+=.1;
    followPlayer(fox,p,tiles,.03,()=>false);
  }
  assert.ok(fox.x<39.4);
});
test('Ding Ding smells a way through a one-block gap, digs only when he must, and gives up on brick',()=>{
  const map=['#######','#..#..#','#.#x#.#','#....x#','BBBBBBB','.......'],at=(x,y)=>map[y]?.[x];
  const open=(x,y)=>at(x,y)==='.',soft=(x,y)=>at(x,y)==='#'||at(x,y)==='x';
  const gap=sniffPath(open,soft,{x:1,y:1},{x:4,y:3});
  assert.deepEqual(gap.map(p=>p.x+','+p.y),['1,2','1,3','2,3','3,3','4,3']);
  assert.deepEqual(sniffPath(open,soft,{x:1,y:1},{x:3,y:2}).at(-1),{x:3,y:2});
  assert.equal(sniffPath(open,soft,{x:1,y:1},{x:3,y:5}),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,WIDTH} from './world.js';
import {planLanterns,blend} from './lanterns.js';
import {lighting} from './simulation.js';

// An empty cave on Level 2, from row 20 to 31.
function cave(things=[]){
  const w=createWorld();
  for(let y=19;y<=33;y++)for(let x=52;x<=82;x++)w.tiles[y][x]=y>=20&&y<=31&&x>=54&&x<=80?null:'stone';
  for(const [x,y,id] of things){w.tiles[y][x]=id;w.built[y*WIDTH+x]=true;}
  return w;
}
const lamp=(w,x,y,water)=>planLanterns(w,water).lamps.get(y*WIDTH+x);

test('a lantern takes its shape from where it hangs',()=>{
  assert.equal(lamp(cave([[60,31,'lamp']]),60,31).style,'post');
  assert.equal(lamp(cave([[54,27,'lamp']]),54,27).style,'wall');
  const hung=lamp(cave([[60,23,'lampBlue']]),60,23);
  assert.deepEqual([hung.style,hung.drop,hung.id],['hang',3,'lampBlue']);
  assert.equal(lamp(cave([[60,28,'lamp']]),60,28).style,'sky');
  assert.equal(lamp(cave([[60,28,'lamp']]),60,28,new Set([29*WIDTH+60])).style,'float');
});
test('lanterns side by side join into one chandelier on one chain',()=>{
  const {lamps,strings}=planLanterns(cave([[60,22,'lamp'],[61,22,'lampPink'],[62,22,'lamp'],[61,23,'lamp']]));
  const found=[...lamps.values()].filter(c=>c.x>=60&&c.x<=62&&c.y>=22&&c.y<=23);
  assert.equal(found.length,4);
  assert.ok(found.every(c=>c.style==='cluster'));
  assert.deepEqual(found.filter(c=>c.chain).map(c=>[c.x,c.y]),[[61,22]]);
  assert.equal(strings.length,0);
});
test('two lanterns near each other share a string, unless something is in the way',()=>{
  const two=[[60,24,'lamp'],[65,25,'lampBlue']];
  assert.deepEqual(planLanterns(cave(two)).strings,[{x:60,y:24,dx:5,dy:1,from:'lamp',to:'lampBlue'}]);
  assert.equal(planLanterns(cave([...two,[62,24,'stone'],[62,25,'stone']])).strings.length,0);
  assert.equal(planLanterns(cave([[60,24,'lamp'],[69,24,'lamp']])).strings.length,0);
  const w=cave(two);w.built={};
  assert.equal(planLanterns(w).strings.length,0); // Only Eleanor's own.
});
test('joined lanterns shine further, and light never goes over full',()=>{
  const one=lighting(cave([[60,22,'lamp']]).tiles),three=lighting(cave([[59,22,'lamp'],[60,22,'lamp'],[61,22,'lamp']]).tiles);
  assert.ok(three[31][60]>one[31][60]+.1);
  assert.ok(three.every(r=>r.every(v=>v<=1)));
});
test('mixed light stays bright',()=>{
  assert.equal(blend([['#ff0000',1],['#0000ff',1]]),'#ff00ff');
  assert.equal(blend([['#ffad54',1]]),'#ffad54');
});

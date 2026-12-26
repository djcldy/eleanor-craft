import {skySave} from './sky.js?v=play196';
export const WIDTH=88, HEIGHT=168, SURFACE=12;
export const wrapX=x=>((x%WIDTH)+WIDTH)%WIDTH;
export const COTTAGE=SURFACE-1;
// Opened as ?build, the game is a free building world: dirt, sky and every toy.
// It has its own save, so it can never touch the story.
export const sandbox=/^\?build\b/.test(globalThis.location?.search||'');
const sandboxDepth=48;
const treeColumns=[12,21,55,65,74];
export const pixelInkOffset=9; // Freehand uses -1 through 7, fine pixels use 8 through 16, large pixels use 17 through 25.
const legacyUnlocks=['rose','opal','starry','prism','moon'];
export const pickCosts=[15,35,60];
export const gifts=[
  ['mommyFound','Daisy','#f775ad','flower'],['daddyFound','Copper','#ed8950','gear'],
  ['gramaFound','Honey','#efae32','honey'],['dadaFound','Sapphire','#4278d7','gem'],
  ['banjoFound','Paw','#bb724e','paw'],['piperFound','Tulip','#e86792','flower'],
  ['graceFound','Butterfly','#a773eb','wings'],['penelopeFound','Pearl','#23babb','pearl'],
  ['sumiFound','Mosaic','#f05797','art'],['miloFound','Sun','#ed9331','sun'],
].map(([owner,name,color,mark])=>({id:'gift'+owner,name:name+' brick',owner,color,mark}));
// One complimentary placement per rescue. The bicycle is always free to ride.
export const rescueSamples=Object.freeze({
  mommyFound:'ladder',graceFound:'brick',daddyFound:'wheel',penelopeFound:'lamp',
  sumiFound:'prism',gramaFound:'room',miloFound:'plank',dadaFound:'moon',
  banjoFound:'ramp',piperFound:'rose'
});
export function grantRescue(world,key){
  if(world[key]||!Object.hasOwn(rescueSamples,key))return;
  world[key]=true;
  world.freeGifts.push(rescueSamples[key]);

}
// Keep old decorations intact without adding their owners to new albums.
const archivedArt={giftirisFound:{color:'#47b886',mark:'leaf'},giftlunaFound:{color:'#6655ce',mark:'star'}};
export const giftById={...archivedArt,...Object.fromEntries(gifts.map(g=>[g.id,g]))};
// Lantern id: name, glow, frame and flame colors. Every light costs the same.
export const lights={
  lamp:['Lantern','#ffad54','#b18430','#ffe68b'],
  lampPink:['Pink lantern','#ff4fa8','#a83a72','#ffb0d8'],
  lampBlue:['Blue lantern','#3f9dff','#2f5fae','#a9dcff'],
  lampGreen:['Green lantern','#3fe07a','#2c8a52','#b4ffc9'],
  lampPurple:['Purple lantern','#a560ff','#6a3bb0','#dcbcff']
};
export const isLight=id=>Object.hasOwn(lights,id);
export const prices=Object.freeze({
  ...Object.fromEntries(Object.keys(lights).map(id=>[id,100])),
  ...Object.fromEntries(gifts.map(g=>[g.id,6])),
  // One heart buys a gold block. A rescue buys one lantern of any color.
  plant:1,leaves:2,bark:2,ladder:2,stone:2,painting:0,
  brick:10,ramp:4,plank:5,wheel:5,bed:6,
  wood:10,spring:5,waterfall:5,prism:10,moon:12,rose:12,
  glass:15,opal:20,pipe:5,door:5,bridge:2,fan:10,hive:15,room:40,starry:50
});
// What goes in the bag when a tile is dug up or picked up again.
export const bagged=id=>({bud:'plant',bloom:'plant',timber:'wood',bridge:'ladder',spring:'pipe',waterfall:'pipe'})[id]||(prices[id]>0&&id!=='room'?id:null);
// Ladders and rope bridges are one toy, and so are pipes, springs and waterfalls.
// What an older bag held under the other names joins the toy's own pile.
const oneRope=bag=>{
  const out={...bag};
  for(const [from,to] of [['bridge','ladder'],['spring','pipe'],['waterfall','pipe']]){
    const n=out[from],m=out[to];
    delete out[from];
    if(Number.isInteger(n)&&n>0)out[to]=Math.min(9999,n+(Number.isInteger(m)&&m>0?m:0));
  }
  return out;
};
export const materials=[
  ['wood','Gold block','#e0b549'],['stone','Stone','#8872c5'],
  ['glass','Glass','#68b7fa'],['brick','Brick','#e581bd'],
  ['bridge','Rope bridge','#c98a4e'],['bed','Bed','#f082c3'],['fan','Wind fan','#6fdcc8'],['lamp','Lantern','#ffd465'],
  ['plant','Plant','#c17be0'],['ladder','Ladder and bridge','#ffc064'],
  ['plank','Floating wood','#c47746'],['spring','Water spring','#28bbff'],['waterfall','Waterfall','#5fd4ff'],['pipe','Water','#4fc3a1'],['hive','Beehive','#f2b53c'],
  ['door','Door','#4fa3a5'],['ramp','Slide','#68b7fa'],['wheel','Wheel','#ef89bd'],
  ['prism','Rainbow brick','#ff89c9'],['moon','Moon brick','#7560cb'],
  ['leaves','Leaves','#d984cd'],['bark','Tree trunk','#aa5870'],
  ['rose','Heart brick','#ee589b'],['opal','Opal brick','#60ddec'],['starry','Star brick','#7641be'],
  ...Object.entries(lights).slice(1).map(([id,[name,,,flame]])=>[id,name,flame])
].map(([id,name,color])=>({id,name,color})).concat(gifts);
export const solid=id=>Object.hasOwn(giftById,id)||['cloud','puff','bridge','timber','plank','pipe','dirt','grass','stone','wood','glass','brick','leaves','bark','prism','moon','rose','opal','starry'].includes(id);
// A rope bridge holds people up, but water, rain and light pass through it.
export const dams=id=>id!=='bridge'&&solid(id);
export const treasures=[[44,COTTAGE-1],[45,16],[50,22],[25,22],[43,37],[34,39]];
for(let y=15;y<118;y+=9){
  for(let x=4;x<WIDTH;x+=15){
    const column=wrapX(x+Math.floor(y/9)*7);
    if(y<40 && column>=23 && column<=52)continue;
    treasures.push([column,y+(x%3)]);
  }
}
// Extra hearts beside the shaft keep each landing playable.
treasures.push([39,25],[43,48],[38,59],[43,85]);
export const artChests=[[40,15],[36,23],[46,34],[41,49],[33,60],[53,63],[41,82],[22,99]];
export const paints=['#fff4d8','#ff5798','#ffc735','#753fb7','#4399ff','#34ebd5','#ff8a44','#35235e'];
export const seaFloor=x=>65+Math.round(2*Math.sin(x*.35));
function carveOcean(tiles){
  for(let x=0;x<WIDTH;x++){
    const roof=52+Math.round(1.6*Math.cos(x*.26));
    for(let y=roof;y<seaFloor(x);y++)if(tiles[y][x]==='stone')tiles[y][x]=null;
  }
}
// Append so the buried hearts keep their original save IDs.
export const starterHeart=treasures.length;
treasures.push([40,COTTAGE-1],[33,COTTAGE-1],[36,22],[46,33],[38,36],[36,49],[43,57],[36,86]);
export const cottageHearts=[starterHeart+1,0];
// Keep the original sky heart in place for saved collections.
treasures.push([49,8]);
export const liftStops=[COTTAGE,24,35,50,65,88,120,144,HEIGHT];
export const goals=['brick','plant','wheel','lamp','swim','prism','wheel','lamp'];
// What one missing gem costs in stars. Finding them is always free.
export const gemPrice=500;
export const fares=[2,2,2,2,3,3,3,3];
export const family=[
  ['mommyFound','Mom',45,23,'#e570ab','#713b55'],
  ['daddyFound','Dad',28,31,'#599fee','#523645'],
  ['gramaFound','Grama',21,82,'#b87cef','#ddd2ec'],
  ['dadaFound','Dada',62,113,'#d8343f','#fbf6ee'],
  ['banjoFound','Banjo',19,136,'#e29448','#282337'],
  ['piperFound','Piper',62,158,'#23c6b0','#b15539']
].map(([key,name,x,floor,color,hair])=>({key,name,x,floor,color,hair}));
// Ivey rolls a new distance on a fresh world only.
const sideRooms=[
  ['graceFound','Grace',13,24,'#ed72cb','#743d62',26,33],
  ['penelopeFound','Penelope',71,35,'#26adc4','#e9904f',50,36],
  ['sumiFound','Aunt Sumi',9,50,'#bd86ff','#382446',40,40],
  // Her save key predates her name, so older worlds still load.
  ['miloFound','Ivey',71,65,'#ff9fc4','#d8437f',49,28],
];
export function residents(world){
  if(sandbox)return [];
  return family.concat(sideRooms.map(([key,name,x,floor,color,hair,entry,home],i)=>({
    key,name,x:x+(i<3?0:world.villageOffsets[i-3]),
    // Ivey waits on the sea bed, wherever the floor dips.
    floor:key==='miloFound'?seaFloor(x+world.villageOffsets[0]):floor,color,hair,entry,home
  })));
}
function addSideRooms(world){
  const {tiles}=world;
  const rock=(x,y)=>tiles[y][x]==='stone' && !world.built[y*WIDTH+x];
  for(const p of residents(world).slice(family.length)){
    for(let x=p.x-2;x<=p.x+2;x++){
      const roof=p.floor-4;
      if(Math.abs(x-p.x)<=1 && rock(x,roof))tiles[roof][x]='wood';
      for(let y=roof+1;y<p.floor;y++)if(rock(x,y))tiles[y][x]=null;
      if(x===p.x && tiles[roof+1][x]===null)tiles[roof+1][x]='lamp';
    }
  }
}
// A short stair gallery joins each raised room to its landing. Leave
// rock plugs for Eleanor to clear, with a little more digging at depth.
export function galleryFloor(person,distance){
  const landing=liftStops[stageAt(person.floor-1)];
  const length=Math.max(1,Math.abs(person.x-liftColumn)-2);
  return landing-Math.round((landing-person.floor)*Math.min(1,distance/length));
}
function addGalleries(world){
  const {tiles,built}=world;
  for(const p of family){
    if(world[p.key])continue;
    const dir=Math.sign(p.x-liftColumn),distance=Math.abs(p.x-liftColumn);
    for(let d=1;d<=distance+1;d++){
      const x=liftColumn+d*dir,base=galleryFloor(p,d);
      const room=d>=distance-1;
      const plug=d===distance-2 || (distance>16 && d===distance-5);
      const roof=base-4;
      const natural=y=>tiles[y][x]==='stone' && !built[y*WIDTH+x];
      const heart=y=>treasures.some(([tx,ty])=>tx===x&&ty===y);
      if(room&&natural(roof)&&!heart(roof))tiles[roof][x]='wood';
      for(let y=roof+1;y<base;y++){
        if(!plug && natural(y))tiles[y][x]=null;
      }
      if(room && x===p.x && tiles[roof+1][x]===null && !heart(roof+1))tiles[roof+1][x]='lamp';
    }
  }
}

// Only retire the old generated beams. Player-built gold, room caps,
 // holes dug through the beams and the surface cottage stay untouched.
function shortenRoofs(world){
  const replace=(x,y)=>{
    if(world.tiles[y][x]==='wood' && !world.built[y*WIDTH+x])world.tiles[y][x]='stone';
  };
  for(let x=26;x<=49;x++){replace(x,18);replace(x,24);}
  for(let x=34;x<=50;x++)replace(x,35);
  // Previous saves put Mom's gallery farther to the right.
  for(let d=1;d<12;d++)replace(liftColumn+d,galleryFloor({x:54,floor:22},d)-4);
  for(const p of residents(world)){
    if(p.entry){
      const dir=Math.sign(p.x-p.entry);
      for(let x=p.entry;(x-p.x)*dir<=2;x+=dir){
        if(Math.abs(x-p.x)<=1)continue;
        let y=p.floor-(Math.abs(x-p.x)<=2?4:3);
        if(treasures.some(([tx,ty])=>tx===x&&ty===y))y--;
        replace(x,y);
      }
    }else{
      const dir=Math.sign(p.x-liftColumn);
      for(let d=1;d<Math.abs(p.x-liftColumn)-1;d++){
        replace(liftColumn+d*dir,galleryFloor(p,d)-4);
      }
    }
  }
}

// A dry route must have footing. A hop needs one tile of headroom,
 // and an unsupported edge leads down to the next floor, not across air.
export function rescueRoute(tiles,x,floor,water=new Set(),limit=digLimits[stageAt(floor-1)],leader=null){
  const bottom=limit;
  const stageBottom=digLimits[stageAt(floor-1)];
  const wet=(col,base)=>water.has((base-1)*WIDTH+col);
  const ladder=(col,base)=>tiles[base-1]?.[col]==='ladder'||tiles[base-2]?.[col]==='ladder'||tiles[base]?.[col]==='ladder';
  const support=(col,base)=>ladder(col,base)||base>=bottom || solid(tiles[base]?.[col]) ||
    ((col===liftColumn||col===liftColumn+1)&&liftStops.includes(base));
  const start=floor*WIDTH+wrapX(Math.floor(x+.32));
  const via=new Map([[start,null]]),queue=[start];
  let blocked=null,best=Infinity;
  // A friend following Eleanor may only be able to reach the next wall.
  let closest=start,remaining=Infinity;
  function pathTo(key){
    const path=[];
    for(let k=key;k!==start;k=via.get(k)){
      path.push({x:k%WIDTH+.16,y:Math.floor(k/WIDTH)-1.7});
    }
    return path.reverse();
  }
  for(let i=0;i<queue.length;i++){
    const key=queue[i],col=key%WIDTH,base=Math.floor(key/WIDTH);
    if(leader){
      const dx=Math.abs(wrapX(leader.x)-col-.16);
      const d=Math.hypot(Math.min(dx,WIDTH-dx),leader.y-base+1.7);
      if(d<remaining){remaining=d;closest=key;}
      if(d<.55)break;
      if(col===liftColumn)continue;
    }else if(col===liftColumn)return {path:pathTo(key),blocked:null};
    const dir=Math.sign(liftColumn-col);
    const swimming=wet(col,base);
    const directions=swimming||ladder(col,base)?[[dir,0],[0,1],[0,-1],[-dir,0]]:[[dir,0],[-dir,0]];
    for(const [dx,dy] of directions){
      const nx=wrapX(col+dx);
      let ny=base+dy;
      if(ny<2||ny>bottom)continue;
      if(dy && !swimming && !ladder(nx,ny))continue;
      const canHop=dx && !swimming && support(col,base) && base>=3 &&
        solid(tiles[base-1][nx]) && !solid(tiles[base-3][col]) &&
        !solid(tiles[base-3][nx]) && !solid(tiles[base-2][nx]);
      if(canHop)ny--;
      const wall=solid(tiles[ny-2][nx])?ny-2:solid(tiles[ny-1][nx])?ny-1:null;
      if(wall!==null){
        const distance=Math.abs(nx-liftColumn);
        const slope=galleryFloor({x:Math.floor(x+.32),floor},distance);
        const score=distance*3+Math.abs(ny-slope)*2+(tiles[wall][nx]==='wood'?500:0);
        if(score<best){
          blocked={x:nx,y:wall};
          best=score;
          // Suggest climbing beside an open ledge only when there is
          // room to stand on top and a clear shaft to reach it.
          if(dx===dir && !swimming && !ladder(col,base)){
            let top=base;
            while(top>=3 && solid(tiles[top-1][nx]))top--;
            if(top>=2 && base-top>=2 && !solid(tiles[top-2][nx]) &&
               tiles.slice(top-2,base).every(row=>!solid(row[col]))){
              blocked={x:col,y:base-1,ladder:true};
            }
          }
        }
        continue;
      }
      while(nx!==liftColumn && !support(nx,ny) && !wet(nx,ny))ny++;
      if(ny>stageBottom){
        const score=Math.abs(nx-liftColumn)*3;
        if(score<best){blocked={x:nx,y:base,build:true};best=score;}
        continue;
      }
      const next=ny*WIDTH+nx;
      if(via.has(next))continue;
      via.set(next,key);
      queue.push(next);
    }
  }
  return {path:leader?pathTo(closest):null,blocked};
}
export function routeBlock(tiles,x,floor){
  return rescueRoute(tiles,x,floor).blocked;
}
export function protectedBlock(world,x,y){
  const col=wrapX(x),id=world.tiles[y]?.[col];
  return id==='wood' || id==='brick' || id==='pipe' || (solid(id) && world.built[y*WIDTH+col]===true);
}
export const caves=[
  {floor:88,left:26,right:49,trim:'leaves',pieces:['plant','bloom','bud']},
  {floor:120,left:33,right:57,trim:'opal',pieces:['wheel','lamp','ramp']},
  {floor:144,left:25,right:56,trim:'rose',pieces:['painting','lamp','prism']},
  {floor:168,left:21,right:54,trim:'starry',pieces:['moon','plant','bed']}
];
// IDs are save data. Keep this list independent of elevator fares and
// append new locations at the end of the table, never in the middle.
treasures.push(
  [45,22],[32,22],[48,22],
  [36,33],[44,33],[32,33],[49,33],
  [38,48],[45,48],[32,48],[55,46],[28,48],
  [36,63],[45,63],[32,63],[49,63],[28,63],
  [36,84],[45,85],[32,86],[48,85],[28,85],[53,86],
  [36,116],[45,117],[32,118],[49,116],[28,117],[53,118],
  [36,140],[45,141],[32,142],[49,140],[28,141],[53,142],[26,141]
);
// Append bonus hearts after all existing IDs so saved collections stay intact.

treasures.push([36,COTTAGE-1],[42,COTTAGE-1]);
// New IDs go at the end so older saves keep the same collected hearts.
export const meadowHearts=[];
for(const x of [5,14,26,51,60,70,80]){
  meadowHearts.push(treasures.length);
  treasures.push([x,11]);
}
treasures.push([35,15],[28,14],[48,14],[64,15],[20,15]);
// Stable save IDs, grouped by floor. Each floor has its fare plus one to spare.
// The first floor has just its two, close to where Eleanor starts.
export const activeHearts=new Set([
  ...cottageHearts,
  2,3,78,
  72,79,88,
  4,81,95,
  30,97,99,100,
  39,83,105,107,
  52,108,109,113,
  114,115,117,120
]);
// A heart belongs to the deepest unlocked layer, regardless of camera or player
// distance. Leftovers fade away once the fare is in hand.
export function availableHeart(world,id){
  return activeHearts.has(id) && stageAt(treasures[id][1])===world.hearts && treasures[id][1]<depthLimit(world) &&
    world.bank<fares[world.hearts] && !world.collected.includes(id);
}
// The ocean stays shut until the scuba gear is found, so nobody digs into it early.
export const needsScuba=world=>world.hearts===oceanLevel-1 && world.hasScuba===false;
// hearts is the deepest unlocked stop. bank holds unspent pickups.
// Pay once per landing, even if there are enough spare hearts for several.
export function unlockNext(world,floor){
  const fare=fares[world.hearts];
  if(floor!==world.hearts || !fare || world.bank<fare || needsScuba(world))return false;
  world.bank-=fare;
  world.hearts++;
  world.taskDone=false;
  return true;
}
export function heartMeter(world,floor){
  const ready=floor<world.hearts;
  const fare=fares[floor]||0;
  return {ready,fare,filled:ready?fare:Math.min(fare,world.bank),spare:ready?world.bank:0};
}
export function claimHeart(world,id){
  if(!availableHeart(world,id))return false;
  world.collected.push(id);
  return true;
}
// Include the two stone rows below the cottage dirt. The heart gate
// belongs at the top of the open gallery, below its stone ceiling.
const firstDigLimit=SURFACE+7;
function renovateCottage(tiles,built={}){
  const original=(x,y)=>!built[y*WIDTH+x];
  for(let x=31;x<=45;x++){
    const floor=tiles[SURFACE][x];
    if(original(x,SURFACE) && (floor==='wood'||(x>=35&&x<=39&&floor==='grass')))
      tiles[SURFACE][x]='stone';
    if(x>=35&&x<=39&&original(x,6)&&tiles[6][x]==='wood')tiles[6][x]='glass';
  }
  // Retire only the intact floating window strip from the original cottage.
  if([33,34,35,36,37].every(x=>original(x,8)&&tiles[8][x]==='glass'))tiles[8].fill(null,33,38);
}
function openGarden(tiles){
  // Only replace intact starter sections, leaving custom rooms alone.
  if([9,10,11].every(y=>tiles[y][31]==='wood') && ['wood','stone'].includes(tiles[SURFACE][31])){
    tiles[10][31]=tiles[11][31]=null;
  }
}
function carveCaves(tiles){
  for(const {floor,left,right,trim,pieces} of caves){
    for(let x=left;x<=right;x++){
      const roof=floor-5-Math.round(2*Math.sin(Math.PI*(x-left)/(right-left)));
      for(let y=roof;y<floor;y++){
        if(tiles[y][x]!=='stone')continue;
        const edge=x===left||x===right;
        const slot=(x-left)%7;
        let tile=null;
        if(x!==41 && x!==42){
          if(edge||y===roof)tile=trim;
          else if(y===roof+1 && slot===3)tile='lamp';
          else if(y===floor-1 && slot===2)tile=pieces[Math.floor((x-left)/7)%3];
        }
        tiles[y][x]=tile;
      }
    }
  }
}
const digLimits=liftStops.map(stop=>stop===COTTAGE?firstDigLimit:stop===65?70:stop);
export function stageAt(y){
  return digLimits.findIndex(limit=>y<limit);
}
function addStations(tiles){
  if(tiles[23][38]===null)tiles[23][38]='plant';
  if(tiles[34][44]===null)tiles[34][44]='wheel';
  if([46,47,48,49].every(y=>tiles[y][44]==='stone')){
    for(let y=46;y<49;y++)tiles[y][44]=null;
    tiles[49][44]=null;
  }
}
export const depthLimit=world=>sandbox?sandboxDepth:digLimits[world.hearts];

export const liftColumn=sandbox?-1:41;
function connectLift(tiles){
  if(sandbox)return;
  for(let y=COTTAGE-2;y<HEIGHT;y++){
    tiles[y][liftColumn]='rail';
  }
}
// Raise only intact foundation sections. Leave dug shafts and custom builds open.
function raiseCottage(tiles,built={}){
  for(const x of [31,45]){
    if(tiles[9][x]==='wood'&&!built[9*WIDTH+x])tiles[9][x]=null;
  }
  for(let x=31;x<=45;x++){
    if(x===liftColumn||built[COTTAGE*WIDTH+x]||built[SURFACE*WIDTH+x]||tiles[SURFACE][x]!=='stone')continue;
    const item=tiles[COTTAGE][x];
    if(item!==null){
      if(!['plant','bud','bloom','bed','lamp'].includes(item)||tiles[COTTAGE-1][x]!==null)continue;
      tiles[COTTAGE-1][x]=item;
    }
    tiles[COTTAGE][x]='stone';
  }
}
function starterTiles(){
  const tiles=Array.from({length:HEIGHT},(_,y)=>Array(WIDTH).fill(y<SURFACE?null:y===SURFACE?'grass':y<17?'dirt':'stone'));
  const put=(x,y,id)=>tiles[y][x]=id;
  for(let x=31;x<=45;x++){put(x,6,'wood');put(x,12,'stone');}
  for(let y=7;y<12;y++){put(31,y,'wood');put(45,y,'wood');}
  for(let x=35;x<=39;x++)put(x,6,'glass');
  put(45,10,null);put(45,11,null);put(34,11,'plant');put(40,8,'lamp');
  for(let y=18;y<24;y++)for(let x=26;x<=49;x++)put(x,y,null);
  for(let x=26;x<=49;x++)put(x,18,'stone');
  put(28,23,'bed');put(29,23,'bed');put(31,23,'plant');put(28,20,'lamp');put(46,20,'lamp');
  for(let y=30;y<35;y++)for(let x=34;x<=50;x++)put(x,y,null);

  put(48,32,'lamp');put(49,34,'plant');
  for(let y=7;y<=34;y++){put(41,y,'rail');if(y!==SURFACE)put(42,y,null);}
  put(41,35,'ladder');
  for(const x of treeColumns){
    for(let y=9;y<SURFACE;y++)put(x,y,'bark');
    for(let y=5;y<9;y++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+(8-y)<5)put(x+dx,y,'leaves');
  }
  for(let x=16;x<20;x++)put(x,11,'plant');
  openGarden(tiles);
  raiseCottage(tiles);
  carveOcean(tiles);
  addStations(tiles);
  carveCaves(tiles);
  connectLift(tiles);
  return tiles;
}
// Working pipes in the starting map. Each has a spring, a visible pour and
// a drain that keeps the pool shallow. Boxes are [left, top, right, bottom].
const waterworks=[
  // Beside the cottage: a spring pool pours into a pond with flowers and bees.
  {caves:[[27,14,29,15],[19,17,23,18],[14,16,18,17]],soil:[[16,18,18,18]],things:[[16,17,'plant'],[17,17,'plant'],[18,17,'plant'],[14,16,'hive']],spring:[29,14],pipes:[[22,15,26,15],[22,16,22,16],[24,18,25,18],[25,19,25,20]],lamps:[[27,14],[20,17],[15,16]]},
  // Level 4: a waterfall turns a wheel and fills the pit, then runs into the ocean.
  {things:[[48,45,'wheel']],caves:[[55,38,56,39]],spring:[55,39],pipes:[[48,39,54,39],[48,40,48,43],[50,47,53,47],[53,48,53,52]],lamps:[[56,38],[51,44]]},
  // Level 7: a shallow pool overflows into a hidden pond.
  {caves:[[29,108,30,109],[31,121,35,123]],spring:[30,109],pipes:[[31,109,36,109],[36,110,36,114],[32,119,33,119],[32,120,32,120]],lamps:[[29,108],[34,121]]}
];
// Animals that move into still water, smallest pool first. IDs are save data.
export const seaFriends=['duck','turtle','penguin','seahorse','jelly','octopus','dolphin','whale','narwhal','lanternfish'];
export const giantFlowers=['sunflower','palm','peony','moonbell','crystal','kelp','cypress','cedar'];
export const isTree=kind=>kind==='cypress'||kind==='cedar';
export const wildFriends=['bunny','bird','butterfly','mouse','frog','moth','snail','gecko','beetle','bat'];
export const wishKeys=['sumiFound','miloFound','dadaFound'];
export const rainGoals=['pond','steps','light','garden'];
export const waterGoals=['pour','spin','bloom','honey'];
// Scuba gear waits across the Level 4 pool, just before the ocean.
export const scubaSpot=[52,46],oceanLevel=4;
export const springSpots=[[73,32],[46,84],...waterworks.map(w=>w.spring)];
// Older worlds get a spot only if nobody has dug or built there.
function addWaterworks({tiles,built}){
  const cells=([left,top,right,bottom])=>{
    const list=[];
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)list.push([x,y]);
    return list;
  };
  const natural=['stone','dirt','opal'];
  for(const {caves,spring,pipes,lamps,soil=[],things=[]} of waterworks){
    const pipe=pipes.flatMap(cells),cave=caves.flatMap(cells);
    if(!pipe.every(([x,y])=>[...natural,'pipe'].includes(tiles[y][x])&&!built[y*WIDTH+x]) ||
       cave.some(([x,y])=>built[y*WIDTH+x]))continue;
    for(const [x,y] of cave)if(natural.includes(tiles[y][x]))tiles[y][x]=null;
    for(const [x,y] of pipe)tiles[y][x]='pipe';
    for(const [x,y] of lamps)if(tiles[y][x]===null)tiles[y][x]='lampBlue';
    for(const [x,y] of soil.flatMap(cells))if(tiles[y][x]==='stone'&&!built[y*WIDTH+x])tiles[y][x]='dirt';
    for(const [x,y,id] of things)if(tiles[y][x]===null)tiles[y][x]=id;
    tiles[spring[1]][spring[0]]='spring';
  }
}
// The top level starts bare. Trees Eleanor built stay.
function clearTrees({tiles,built}){
  for(let y=0;y<SURFACE;y++)for(let x=0;x<WIDTH;x++)
    if(['leaves','bark'].includes(tiles[y][x])&&!built[y*WIDTH+x])tiles[y][x]=null;
}
// New games open on an empty hill, ready to build on. Older saves, and
// createWorld({cottage:true}), keep the cottage they started with.
function createSandbox(){
  const tiles=Array.from({length:HEIGHT},(_,y)=>Array(WIDTH).fill(y<COTTAGE?null:y===COTTAGE?'grass':'dirt'));
  return openSandbox({version:4,sandbox:true,tiles,player:{x:38,y:COTTAGE-1.7},night:false,...discoveries({tiles})});
}
function openSandbox(world){
  Object.assign(world,{openHill:true,hasPick:true,hasScuba:true,hearts:goals.length,bank:0,tired:0,finds:world.finds.map(()=>true)});
  return world;
}
export function createWorld({cottage=false}={}){
  if(sandbox)return createSandbox();
  const world={version:4,tiles:starterTiles(),player:{x:38,y:COTTAGE-1.7},night:false,...discoveries(),hasPick:false,points:10};
  world.villageOffsets=world.villageOffsets.map(()=>Math.floor(Math.random()*9)-4);
  addSideRooms(world);
  addGalleries(world);
  // Seed only fresh mines so existing builds and excavations stay intact.
  // A small dig beside the first landing introduces the first rescue.
  for(let x=44;x<=46;x++){
    world.tiles[19][x]='wood';
    world.tiles[23][x]='stone';
  }
  world.tiles[21][43]=world.tiles[22][43]='dirt';
  world.tiles[32][73]='spring';
  // Short experiments beside the deeper landings. Keep the main exits open.
  // Two ledges over a shallow pit let Eleanor bridge or jump the gap.
  for(let x=45;x<=52;x++)for(let y=44;y<=49;y++){
    if(world.tiles[y][x]==='stone' && (y<47 || (x>=47&&x<=49)))world.tiles[y][x]=null;
  }
  const accents=[[46,84,'spring'],[44,87,'glass'],[47,86,'stone'],[48,86,'stone'],
    [38,117,'glass'],[48,117,'glass'],[45,143,'moon'],[46,143,'rose'],
    [35,165,'painting'],[49,165,'painting'],[37,167,'bloom'],[47,167,'bloom']];
  for(const [x,y,id] of accents){
    if(world.tiles[y][x]===null && !treasures.some(([a,b])=>a===x&&b===y))world.tiles[y][x]=id;
  }
  if(world.tiles[157][63]===null)world.tiles[157][63]='bloom';
  addWaterworks(world);
  if(!cottage){
    world.openHill=true;
    for(let y=0;y<COTTAGE;y++)for(let x=31;x<=45;x++)if(x!==liftColumn||y<COTTAGE-2)world.tiles[y][x]=null;
    world.tiles[COTTAGE-1][34]='plant';
    clearTrees(world);
  }
  // A rope bridge beside the elevator, so nobody drops into the sea below.
  for(let x=35;x<=37;x++)if(world.tiles[50][x]===null)world.tiles[50][x]='bridge';
  return world;
}
function discoveries(value={}){
  const ball=value.ball;
  const valid=Number.isFinite(ball?.x)&&ball.x>=0&&ball.x<WIDTH&&Number.isFinite(ball.y)&&ball.y>=.36&&ball.y<=HEIGHT-.36;
  return {
    sky:skySave(value.sky),
    // Keep tools earned under the earlier rescue order without granting them in new worlds.
    legacyKit:Array.isArray(value.legacyKit)?value.legacyKit.filter(id=>['ladder','brick','lamp','plank','opal','starry'].includes(id)):
      [...(gifts.some(g=>value[g.owner])?['ladder','brick']:[]),
       ...(gifts.filter(g=>value[g.owner]).length>=2?['lamp']:[]),
       ...(value.penelopeFound?['plank']:[])],
    freeGifts:Array.isArray(value.freeGifts)?[...new Set(value.freeGifts.filter(id=>
      (['opal','starry'].includes(id) && (value.legacyKit?.includes?.(id)||value[id==='opal'?'irisFound':'lunaFound'])) ||
      gifts.some(g=>value[g.owner]===true && rescueSamples[g.owner]===id) ||
      (id==='lamp' && gifts.filter(g=>value[g.owner]).length>=2) ||
      (id==='wood' && value.mommyFound) || (id==='glass' && value.graceFound) ||
      (id==='spring' && value.penelopeFound)))]:[],
    hasPick:value.hasPick!==false, // Worlds saved before the pickup already have it.
    // Worlds that already reached the ocean keep diving.
    hasScuba:typeof value.hasScuba==='boolean'?value.hasScuba:value.hearts>=4,
    waterGoals:waterGoals.filter(id=>Array.isArray(value.waterGoals)&&value.waterGoals.includes(id)),
    rainGoals:rainGoals.filter(id=>Array.isArray(value.rainGoals)&&value.rainGoals.includes(id)),
    treesCleared:true,
    // Which friend lives in which room, and who has had a first home.
    homes:Object.fromEntries(Object.entries(value.homes||{}).filter(([k,key])=>/^\d+$/.test(k)&&
      !solid(value.tiles?.[Math.floor(k/WIDTH)]?.[k%WIDTH]??null)&&k<WIDTH*HEIGHT&&/^[a-z]+Found$/.test(key))),
    housed:Array.isArray(value.housed)?[...new Set(value.housed.filter(key=>typeof key==='string'&&/^[a-z]+Found$/.test(key)))]:[],
    // Friends whose house has its special thing, and how far each has built.
    furnished:Array.isArray(value.furnished)?[...new Set(value.furnished.filter(key=>typeof key==='string'&&/^[a-z]+Found$/.test(key)))]:[],
    favors:Object.fromEntries(Object.entries(value.favors||{}).filter(([key,n])=>/^[a-z]+Found$/.test(key)&&Number.isInteger(n)&&n>=0&&n<=2)),
    plotBuilt:Object.fromEntries(Object.entries(value.plotBuilt||{}).filter(([key,n])=>/^[a-z]+Found$/.test(key)&&Number.isInteger(n)&&n>=0&&n<=12)),
    bag:Object.fromEntries(Object.entries(oneRope(value.bag||{})).filter(([id,n])=>bagged(id)===id&&Number.isInteger(n)&&n>0&&n<=9999)),
    plotFloor:Object.fromEntries(Object.entries(value.plotFloor||{}).filter(([key,n])=>/^[a-z]+Found$/.test(key)&&[0,1,2].includes(n))),
    decor:Object.fromEntries(Object.entries(value.decor||{}).filter(([key,n])=>/^[a-z]+Found$/.test(key)&&[0,1,2,3,4].includes(n))),
    seaFriends:seaFriends.filter(id=>Array.isArray(value.seaFriends)&&value.seaFriends.includes(id)),
    wildFriends:wildFriends.filter(id=>Array.isArray(value.wildFriends)&&value.wildFriends.includes(id)),
    tired:Number.isFinite(value.tired)?Math.max(0,Math.min(1,value.tired)):0,
    wishes:wishKeys.filter(id=>Array.isArray(value.wishes)&&value.wishes.includes(id)&&value[id]===true),
    giants:giantFlowers.filter(id=>Array.isArray(value.giants)&&value.giants.includes(id)),
    // Height, water and kind of every plant that is still standing.
    flowers:Object.fromEntries(Object.entries(value.flowers||{}).filter(([k,f])=>/^\d+$/.test(k)&&
      ['plant','bud','bloom'].includes(value.tiles?.[Math.floor(k/WIDTH)]?.[k%WIDTH])&&Array.isArray(f)&&
      Number.isFinite(f[0])&&f[0]>=.1&&f[0]<=12&&Number.isFinite(f[1])&&f[1]>=0&&f[1]<=1&&giantFlowers.includes(f[2])).map(([k,f])=>[k,f.slice(0,3)])),
    villageBuilt:Number.isInteger(value.villageBuilt)?Math.max(0,Math.min(100,value.villageBuilt)):0,
    waterBlooms:Number.isInteger(value.waterBlooms)?Math.max(0,Math.min(3,value.waterBlooms)):0,
    honey:Object.fromEntries(Object.entries(value.honey||{}).filter(([k,n])=>/^\d+$/.test(k)&&
      value.tiles?.[Math.floor(k/WIDTH)]?.[k%WIDTH]==='hive'&&Number.isFinite(n)&&n>=0&&n<=1)),
    pickTier:Number.isInteger(value.pickTier)?Math.max(0,Math.min(pickCosts.length,value.pickTier)):0,
    sideRoomsAdded:true,
    galleriesAdded:true,stoneCottage:true,raisedCottage:true,
    rainWater:Array.isArray(value.rainWater)?[...new Set(value.rainWater.filter(k=>Number.isInteger(k)&&k>=0&&k<HEIGHT*WIDTH))]:[],
    shortRoofs:true,cottageMended:true,openHill:value.openHill===true,
    villageOffsets:Array.from({length:1},(_,i)=>{
      const n=value.villageOffsets?.[i];
      return Number.isInteger(n)&&Math.abs(n)<=4?n:0;
    }),
    ...Object.fromEntries(sideRooms.map(([key])=>[key,value[key]===true])),
    built:Object.fromEntries(Object.entries(value.built||{}).filter(([k,v])=>
      v===true && /^\d+$/.test(k) && Number(k)<HEIGHT*WIDTH && value.tiles?.[Math.floor(k/WIDTH)]?.[k%WIDTH]!=null)),
    familyBuilds:['mommyFound','daddyFound'].map((_,i)=>{
      const n=value.familyBuilds?.[i];
      return Number.isInteger(n)&&n>=0&&n<=3?n:0;
    }),
    points:Number.isSafeInteger(value.points)&&value.points>0?value.points:0,
    owned:legacyUnlocks.filter(id=>Array.isArray(value.owned)&&value.owned.includes(id)),

    gardenAdded:true,waterworksAdded:2,
    cavesAdded:true,
    victorySeen:value.victorySeen===true,
    gramaFound:value.gramaFound===true,
    dadaFound:value.dadaFound===true,
    banjoFound:value.banjoFound===true,
    piperFound:value.piperFound===true,
    barkAdded:true,
    stationsAdded:true,
    taskDone:value.taskDone===true,
    bank:Number.isInteger(value.bank)?Math.max(0,Math.min(treasures.length,value.bank)):Number(value.halfHeart===true),
    finds:artChests.map((_,i)=>value.finds?.[i]===true),
    drawings:Array.isArray(value.drawings)?value.drawings.filter(line=>
      Array.isArray(line)&&line.length>=3&&line.length%2===1&&line.every((n,i)=>
        Number.isInteger(n)&&(i===0?n>=-1&&n<2*pixelInkOffset+paints.length:i%2?Math.abs(n)<=WIDTH*32*4:n>=0&&n<HEIGHT*32))):[],
    stickers:Object.fromEntries(Object.entries(value.stickers||{}).filter(([key,design])=>
      /^(0|[1-9]\d*)$/.test(key)&&Number(key)<WIDTH*HEIGHT&&typeof design==='string'&&/^[0-7]{64}$/.test(design))),
    picture:Array.from({length:64},(_,i)=>{
      const color=value.picture?.[i];
      return Number.isInteger(color)&&paints[color]?color:0;
    }),
    hearts:Number.isInteger(value.hearts)?Math.min(goals.length,Math.max(0,value.hearts)):0,
    collected:value.version>=2&&Array.isArray(value.collected)?[...new Set(value.collected.filter(i=>Number.isInteger(i)&&i>=0&&i<treasures.length))]:[],
    visits:value.visits===true,
    ball:valid?{x:ball.x,y:ball.y}:{x:47.5,y:11.64},
    mommyFound:value.mommyFound===true,
    daddyFound:value.daddyFound===true
  };
}
export function validateWorld(value){
  const retired=new Set(['pulley','lever']);
  const allowed=new Set([...Object.keys(archivedArt),null,'timber','crystal',...retired,'rail','dirt','grass','ladder','bud','bloom','painting','mushroom',...materials.map(m=>m.id)]);
  const rows=value?.version===1?48:value?.tiles?.length===120&&!value.cavesAdded?120:HEIGHT;
  const p=value?.player;
  if(![1,2,3,4].includes(value?.version)||!Array.isArray(value.tiles)||value.tiles.length!==rows||
    value.tiles.some(row=>!Array.isArray(row)||row.length!==WIDTH||row.some(t=>!allowed.has(t)))||
    !Number.isFinite(p?.x)||!Number.isFinite(p?.y)||p.x<0||p.x>=WIDTH||p.y<-60||p.y>rows-1.7|| // Above row 0 she is flying.
   
    typeof value.night!=='boolean')throw new Error('This is not a valid Ding Ding & the Deep world.');
  if(!!value.sandbox!==sandbox)throw new Error('This world belongs to the other way to play.');
  if(sandbox)return openSandbox({version:4,sandbox:true,tiles:value.tiles.map(row=>[...row]),player:{x:p.x,y:Math.min(p.y,sandboxDepth-1.7)},night:value.night,...discoveries(value)});
  const tiles=value.tiles.map(row=>row.map((id,x)=>
    id==='crystal'?'glass':retired.has(id)?null:id==='rail'&&x!==liftColumn?'ladder':id));
  while(tiles.length<HEIGHT)tiles.push(Array(WIDTH).fill('stone'));
  if(value.version<3)carveOcean(tiles);
  if(!value.barkAdded)for(const x of treeColumns){
    if(tiles[8][x]!=='leaves')continue;
    for(let y=9;y<SURFACE;y++)if(tiles[y][x]==='wood')tiles[y][x]='bark';
  }
  if(!value.stationsAdded)addStations(tiles);
  if(!value.gardenAdded)openGarden(tiles);
  if(!value.cavesAdded)carveCaves(tiles);
  connectLift(tiles);
  const saved=discoveries(value);
  for(const [key,id] of [['irisFound','opal'],['lunaFound','starry']]){
    if(value[key]===true&&!saved.legacyKit.includes(id))saved.legacyKit.push(id);
  }
  // Some saves still have gold underneath a renovated cottage. Repair only
  // original floor tiles, before inferring ownership for old exports.
  for(let x=31;x<=45;x++){
    if(tiles[SURFACE][x]==='wood'&&!saved.built[SURFACE*WIDTH+x])tiles[SURFACE][x]='stone';
  }
  // Older exports did not track who placed a block. Preserve visible
  // additions by comparing them with the original terrain before migration.
  if(!value.built){
    const initial=starterTiles();
    for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
      const id=tiles[y][x];
      if(solid(id) && id!==initial[y][x] && !['grass','dirt'].includes(id))saved.built[y*WIDTH+x]=true;
    }
  }
  if(!value.stoneCottage)renovateCottage(tiles,value.built);
  if(!value.raisedCottage){
    raiseCottage(tiles,saved.built);
    saved.rainWater=saved.rainWater.filter(k=>!solid(tiles[Math.floor(k/WIDTH)][k%WIDTH]));
  }
  // Ding Ding used to dig through the cottage floor. Put it back once.
  if(!value.cottageMended)for(let x=31;x<=45;x++)for(const y of [COTTAGE,SURFACE]){
    if(x===liftColumn||tiles[y][x]!==null||(wrapX(x-p.x+1)<1.65&&y+1>p.y&&y<p.y+1.7))continue;
    tiles[y][x]='stone';
  }
  // Dada keeps a tree that already has its lanterns.
  if(!value.treesCleared&&!saved.wishes.includes('dadaFound'))clearTrees({tiles,...saved});
  if(!value.shortRoofs)shortenRoofs({tiles,...saved});
  if(!value.sideRoomsAdded)addSideRooms({tiles,...saved});
  if(!value.galleriesAdded)addGalleries({tiles,...saved});
  if(!(value.waterworksAdded>=2))addWaterworks({tiles,...saved});
  if(value.version<4){
    const reached=liftStops.findIndex(stop=>stop>=p.y+1.68);
    saved.hearts=Math.max(saved.hearts,reached);
  }
  // An older save may have spent this floor's hearts already. Put them back
  // rather than leave the elevator locked for good.
  const onFloor=id=>activeHearts.has(id)&&stageAt(treasures[id][1])===saved.hearts;
  if(saved.bank+[...activeHearts].filter(id=>onFloor(id)&&!saved.collected.includes(id)).length<(fares[saved.hearts]||0))
    saved.collected=saved.collected.filter(id=>!onFloor(id));
  const raised=!value.raisedCottage && p.y>COTTAGE-1.7 && p.y<=SURFACE-1.68 &&
    overlapsSolid(tiles,p.x,p.y) && !overlapsSolid(tiles,p.x,COTTAGE-1.7);
  return {version:4,tiles,player:{x:p.x,y:raised?COTTAGE-1.7:Math.min(p.y,depthLimit(saved)-1.68)},night:value.night,...saved};
}
export function overlapsSolid(tiles,x,y){
  for(let ty=Math.floor(y+.02);ty<=Math.floor(y+1.68);ty++)for(let tx=Math.floor(x+.02);tx<=Math.floor(x+.63);tx++){
    if(ty>=HEIGHT)return true;
    if(solid(tiles[ty]?.[wrapX(tx)]??null))return true;
  }
  return false;
}

import {WIDTH,SURFACE,liftColumn,wrapX,solid,isLight,isTree} from './world.js?v=play184';
import {villagePlan} from './wild.js?v=play184';

// Each friend wishes for a place of their own on the top level. A wish is a
// short list of parts, shown as pictures. Finding a finished place is enough:
// it can be built in any order, anywhere on Level 1, in any shape that fits.
export const wishes={
  sumiFound:{name:'Aunt Sumi',place:'stable',parts:['wood','lamp','plant'],
    ask:'Aunt Sumi wishes for a stable: a roof, a lantern and a plant to snack on!',
    steps:['Build a roof of 3 blocks. Leave 3 empty squares under it for the horse.','Hang a lantern under the roof.','Put a plant on the grass under the roof. Plants need light and water to grow!'],
    thanks:'A stable! Aunt Sumi and her horse are moving in!'},
  miloFound:{name:'Ivey',place:'pool',parts:['spring','plant'],
    ask:'Ivey wishes for a pool with a water lily in it!',
    steps:['Dig a hole 4 wide and 2 deep in the grass. Then tap the cloud, and rain fills it!','Put a plant under the water. It climbs to the top and opens into a water lily!'],
    thanks:'A lily pool! Ivey is moving in with a splash!'},
  dadaFound:{name:'Dada',place:'tree',parts:['leaves','lamp','lamp','lamp'],
    ask:'Dada wishes for a tree with 3 lanterns on it!',
    steps:['Dig a pond and fill it with rain. Put a plant on the grass beside it. It grows into a giant tree!','Hang a lantern right beside the tree.','Hang another lantern on the tree.','One more lantern!'],
    thanks:'Look at it shine! Dada put a star on top!'}
};
export const wishers=Object.keys(wishes);
const at=(tiles,x,y)=>tiles[y]?.[wrapX(x)];
const plant=id=>id==='plant'||id==='bud'||id==='bloom';
const count=place=>place?place.parts.filter(Boolean).length:0;
const better=(a,b)=>count(b)>count(a)?b:a;

const shared=new Set(villagePlan.filter(([,,id])=>id==='gift').map(([x,y])=>y*WIDTH+x));
// The roof has to be Eleanor's work, not the cottage or the friends' terraces.
function stable({tiles,built}){
  let best=null;
  for(let y=2;y<=SURFACE-4;y++)for(let x=1;x<WIDTH-3;x++){
    if(![0,1,2].every(i=>solid(at(tiles,x+i,y))&&built[y*WIDTH+x+i]&&!shared.has(y*WIDTH+x+i))||[0,1,2].some(i=>x+i===liftColumn))continue;
    let floor=0;
    for(let f=y+4;f<=Math.min(SURFACE,y+6)&&!floor;f++)if([0,1,2].every(i=>solid(at(tiles,x+i,f))))floor=f;
    if(!floor)continue;
    let blocked=false,lit=false,snack=false;
    for(let r=y+1;r<floor;r++)for(let c=x;c<x+3;c++){
      const id=at(tiles,c,r);
      blocked||=solid(id);lit||=isLight(id);snack||=plant(id);
    }
    if(!blocked)best=better(best,{x:x+1,y:floor,top:y,left:x,parts:[true,lit,snack]});
  }
  return best;
}
function groups(cells){
  const left=new Set(cells),found=[];
  for(const start of cells){
    if(!left.delete(start))continue;
    const group=[start];
    for(let i=0;i<group.length;i++){
      const x=group[i]%WIDTH,y=Math.floor(group[i]/WIDTH);
      for(const k of [y*WIDTH+wrapX(x-1),y*WIDTH+wrapX(x+1),(y-1)*WIDTH+x,(y+1)*WIDTH+x])if(left.delete(k))group.push(k);
    }
    found.push(group);
  }
  return found;
}
const poolFloor=SURFACE+6;
function pool({tiles,built,water}){
  const cells=[];
  for(let y=2;y<=poolFloor;y++)for(let x=0;x<WIDTH;x++)if(water.has(y*WIDTH+x))cells.push(y*WIDTH+x);
  let best=null;
  for(const group of groups(cells)){
    if(group.length<8)continue;
    const lily=group.find(k=>plant(tiles[Math.floor(k/WIDTH)][k%WIDTH])&&built[k]);
    // Swim along the widest stretch near the top, where she can be seen.
    const top=Math.min(...group.map(k=>Math.floor(k/WIDTH)));
    let run=null;
    for(const y of [top,top+1]){
      const row=group.filter(k=>Math.floor(k/WIDTH)===y).map(k=>k%WIDTH).sort((a,b)=>a-b);
      let from=0;
      for(let i=1;i<=row.length;i++)if(row[i]!==row[i-1]+1){
        if(!run||i-from>run.right-run.left+1)run={left:row[from],right:row[i-1],y};
        from=i;
      }
    }
    best=better(best,{x:(run.left+run.right)/2,y:run.y,...run,size:group.length,parts:[true,lily!==undefined]});
  }
  return best;
}
function tree({tiles,flowers={}}){
  let best=null;
  // A cypress or cedar Eleanor grew is a tree too. Lanterns go right beside it.
  for(const [key,[h,,kind]] of Object.entries(flowers)){
    const x=key%WIDTH,y=Math.floor(key/WIDTH),top=y-Math.floor(h)+1;
    if(!isTree(kind)||h<3||!plant(at(tiles,x,y)))continue;
    let lamps=0;
    for(let r=top-1;r<=y;r++)for(const d of [-1,0,1])if(isLight(at(tiles,x+d,r)))lamps++;
    const side=[1,-1,2,-2].find(d=>solid(at(tiles,x+d,y+1))&&!solid(at(tiles,x+d,y))&&!solid(at(tiles,x+d,y-1))&&wrapX(x+d)!==liftColumn);
    if(side)best=better(best,{x:wrapX(x+side),y:y+1,trunk:x,top,crown:x,parts:[true,lamps>0,lamps>1,lamps>2]});
  }
  const cells=[];
  for(let y=1;y<SURFACE;y++)for(let x=0;x<WIDTH;x++)if(tiles[y][x]==='leaves'||tiles[y][x]==='bark')cells.push(y*WIDTH+x);
  for(const group of groups(cells)){
    const leaves=group.filter(k=>tiles[Math.floor(k/WIDTH)][k%WIDTH]==='leaves');
    if(leaves.length<3)continue;
    const lamps=new Set();
    for(const k of leaves){
      const x=k%WIDTH,y=Math.floor(k/WIDTH);
      for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(isLight(at(tiles,a,b)))lamps.add(b*WIDTH+wrapX(a));
    }
    const top=group.reduce((a,b)=>Math.floor(b/WIDTH)<Math.floor(a/WIDTH)?b:a);
    const crown=group.filter(k=>Math.floor(k/WIDTH)===Math.floor(top/WIDTH)).map(k=>k%WIDTH);
    const trunk=group.reduce((a,b)=>b>a?b:a)%WIDTH;
    // Stand beside the trunk, on whichever side has room.
    let spot=null;
    for(const x of [trunk+1,trunk-1,trunk+2,trunk-2])for(let y=SURFACE-3;y<=SURFACE&&!spot;y++)
      if(solid(at(tiles,x,y))&&!solid(at(tiles,x,y-1))&&!solid(at(tiles,x,y-2))&&wrapX(x)!==liftColumn)spot={x:wrapX(x),y};
    if(!spot)continue;
    best=better(best,{...spot,trunk,top:Math.floor(top/WIDTH),crown:crown[crown.length>>1],parts:[true,lamps.size>0,lamps.size>1,lamps.size>2]});
  }
  return best;
}
const plans={sumiFound:stable,miloFound:pool,dadaFound:tree};
// The most finished place for this wish, or null when nothing is started.
export const findPlace=(world,key,water=new Set())=>plans[key]({tiles:world.tiles,flowers:world.flowers,built:world.built,water});
// How much water the biggest pool on the top level holds, to cheer it along.
export const poolSize=water=>Math.max(0,...groups([...water].filter(k=>k>=2*WIDTH&&k<(poolFloor+1)*WIDTH)).map(g=>g.length));
export const wishDone=place=>!!place&&place.parts.every(Boolean);

// Eleanor's own wish: somewhere nice to sleep. A bed is enough for a nap, and
// each cosy part, a roof, a light and something pretty, makes the dreams better.
export const bedParts=['bed','wood','lamp','plant'];
export const bedSteps=['Put down a bed.','Build a roof over the bed.','Hang a lantern near the bed.','Add a plant to make it pretty.'];
const pretty=id=>plant(id)||id==='painting'||id==='prism';
export function cosyBed(tiles,x,y){
  const near=test=>{
    for(let r=y-4;r<=y+1;r++)for(let c=x-4;c<=x+4;c++)if(test(at(tiles,c,r)))return true;
    return false;
  };
  let roof=false;
  for(let r=y-1;r>=y-7&&!roof;r--)roof=solid(at(tiles,x,r));
  return {x:wrapX(x),y,parts:[at(tiles,x,y)==='bed',roof,near(isLight),near(pretty)]};
}
export function nearestBed(tiles,x,y,reach=9){
  let best=null;
  for(let r=Math.max(0,y-6);r<=y+6;r++)for(let c=x-reach;c<=x+reach;c++)if(at(tiles,c,r)==='bed')best=better(best,cosyBed(tiles,c,r));
  return best;
}

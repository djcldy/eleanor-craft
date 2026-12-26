import {WIDTH,HEIGHT,liftColumn,wrapX,solid,stageAt} from './world.js?v=play185';
import {chance} from './wild.js?v=play185';

// Plain blocks join up, on the hill and all the way down the mine. This file
// decides what they turn into. (Building is only free on the top level.)
// Nothing here changes a tile, so every shape stays easy to edit and undo.
export const inGlade=y=>y>=0&&stageAt(y)===0;
const wallIds=new Set(['wood','stone','brick','glass','prism','moon','rose','opal','starry']);
export const joins=id=>wallIds.has(id)||typeof id==='string'&&id.startsWith('gift');

// caps:  what tops a run of blocks (roof, lean, canopy, bridge, terrace, path, float)
// arches: openings under a wall      windows: small panes inside big walls
// stilts: posts down into water      rooms: sheltered air behind the walls
// vines: ivy on outside edges       pillars: thin stacks that hold something up
export function planGlade({tiles,built},water=new Set()){
  const at=(x,y)=>tiles[y]?.[wrapX(x)]??null;
  const wall=(x,y)=>y>0&&y<HEIGHT-1&&built[y*WIDTH+wrapX(x)]===true&&joins(at(x,y));
  const plan={walls:new Set(),caps:[],arches:[],windows:new Set(),stilts:[],rooms:new Set(),vines:new Map(),pillars:new Map(),ripples:[]};
  const rows=new Set();
  for(const key of Object.keys(built)){
    const k=+key,y=Math.floor(k/WIDTH);
    if(wall(k%WIDTH,y)){plan.walls.add(k);rows.add(y);}
  }
  if(!plan.walls.size)return plan;
  // Only look at rows with something in them, or just under it.
  const near=(y,down)=>{for(let r=0;r<=down;r++)if(rows.has(y-r))return true;return false;};

  for(let y=1;y<HEIGHT-1;y++)if(rows.has(y))for(let x=0;x<WIDTH;x++){
    if(!wall(x,y))continue;
    const k=y*WIDTH+x,open=!solid(at(x,y-1));
    // Start of a run whose tops are all open to the sky.
    if(open&&!(wall(x-1,y)&&!solid(at(x-1,y-1)))){
      let w=1;
      while(w<WIDTH&&wall(x+w,y)&&!solid(at(x+w,y-1)))w++;
      plan.caps.push(cap(x,y,w));
    }
    // A pane appears in the middle of a big plain wall.
    if(at(x,y)!=='glass'&&wall(x-1,y)&&wall(x+1,y)&&wall(x,y-1)&&wall(x,y+1)&&(x+y)%2===0&&
       ['wood','stone','brick'].includes(at(x,y)))plan.windows.add(k);
    for(const side of [-1,1])if(at(x+side,y)===null&&!water.has(y*WIDTH+wrapX(x+side))&&chance(x,y,side+4)<.34)
      plan.vines.set(k,(plan.vines.get(k)||0)+(side<0?1:2));
    if(at(x,y+1)===null&&water.has((y+1)*WIDTH+x)){
      const edge=!wall(x-1,y)||!wall(x+1,y);
      if(edge||x%3===0){
        let deep=1;
        while(deep<7&&!solid(at(x,y+1+deep)))deep++;
        plan.stilts.push({x,y:y+1,deep});
      }
    }
  }
  function cap(x,y,w){
    const end=x+w-1,left=solid(at(x-1,y)),right=solid(at(end+1,y)),tallL=solid(at(x-1,y-1)),tallR=solid(at(end+1,y-1));
    let clear=4,items=false,under=false,ground=true,drop=0;
    for(let i=x;i<=end;i++){
      if(at(i,y-1)!==null)items=true;
      for(let r=1;r<=clear;r++)if(y-r<0||solid(at(i,y-r)))clear=r-1;
      if(!solid(at(i,y+1)))under=true;
      if(!solid(at(i,y+1))||wall(i,y+1))ground=false;
    }
    const footed=wall(x,y+1)||wall(end,y+1);
    // Posts for a loose slab reach the first solid thing below its ends.
    while(drop<7&&!solid(at(x,y+1+drop))&&!solid(at(end,y+1+drop)))drop++;
    const shape={x,y,w,clear,drop};
    const lift=x<=liftColumn&&end>=liftColumn;
    if(ground)return {...shape,kind:'path'};
    // The floor of a room upstairs stays flat.
    if(Array.from({length:w},(_,i)=>i).every(i=>[2,3,4,5].some(r=>solid(at(x+i,y-r)))))return {...shape,kind:'path'};
    if(items||lift||!clear)return {...shape,kind:'terrace'};
    if(left&&right&&under&&!wall(x,y+1)&&!wall(end,y+1))return {...shape,kind:'bridge'};
    if(tallL&&tallR)return {...shape,kind:'path'};
    if(tallL||tallR)return {...shape,kind:footed||left||right?'lean':'float',side:tallL?-1:1};
    if(footed)return {...shape,kind:'roof'};
    if(w>1&&under&&drop>=2&&drop<7)return {...shape,kind:'canopy'};
    return {...shape,kind:'float'};
  }
  // Openings: a gap between two walls with a wall across the top.
  for(let y=2;y<HEIGHT-1;y++)if(near(y,1))for(let x=0;x<WIDTH;x++){
    if(solid(at(x,y))||!wall(x-1,y)||!wall(x,y-1))continue;
    let w=1;
    while(w<=6&&!solid(at(x+w,y))&&wall(x+w,y-1))w++;
    if(w>6||!wall(x+w,y))continue;
    plan.arches.push({x,y,w});
  }
  // Air under a roof, closed in on both sides, reads as the inside of a room.
  const covered=(x,y)=>{
    if(solid(at(x,y))||wrapX(x)===liftColumn)return false;
    for(let r=1;r<=6;r++)if(solid(at(x,y-r)))return wall(x,y-r);
    return false;
  };
  for(let y=2;y<HEIGHT-1;y++)if(near(y,6))for(let x=0;x<WIDTH;x++){
    if(!covered(x,y)||covered(x-1,y))continue;
    let w=1;
    while(w<=14&&covered(x+w,y))w++;
    if(w>14)continue;
    // Look up the sides too, so a doorway still belongs to its room.
    const closed=col=>{for(let r=0;r<=3;r++)if(wall(col,y-r)&&solid(at(col,y-r)))return true;return false;};
    const inner=closed(x-1)||wall(x,y-1)&&wall(x,y-2),outer=closed(x+w)||wall(x+w-1,y-1)&&wall(x+w-1,y-2);
    const shut=col=>at(col,y)==='door'||at(col,y+1)==='door';
    if((inner||shut(x))&&(outer||shut(x+w-1)))for(let i=0;i<w;i++)plan.rooms.add(y*WIDTH+wrapX(x+i));
  }
  for(const k of plan.walls){
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    // Glass beside water throws rippling light into the air on its other side.
    if(at(x,y)==='glass')for(const side of [-1,1])
      if(water.has(y*WIDTH+wrapX(x+side))&&!solid(at(x-side,y))&&!water.has(y*WIDTH+wrapX(x-side)))plan.ripples.push({x,y,side:-side});
    if(at(x,y)==='glass'||wall(x,y-1)&&!plan.pillars.has(k-WIDTH)&&lone(x,y-1)||!lone(x,y)||!solid(at(x,y-1)))continue;
    let end=y;
    while(wall(x,end+1)&&lone(x,end+1)&&at(x,end+1)!=='glass')end++;
    if(end===y||!solid(at(x,end+1)))continue;
    for(let r=y;r<=end;r++)plan.pillars.set(r*WIDTH+x,r===y?'top':r===end?'foot':'mid');
  }
  function lone(x,y){return [-1,1].every(d=>!solid(at(x+d,y))&&!plan.rooms.has(y*WIDTH+wrapX(x+d))&&at(x+d,y)!=='door');}
  return plan;
}
// How tall a roof stands above its blocks, in tiles.
export function roofHeight({kind,w,clear}){
  const tall=kind==='lean'?Math.min(.95,.35+w*.16):w===1?1.05:Math.min(2.3,.45+w*.3);
  return Math.max(.2,Math.min(tall,clear-.08));
}
// Three quiet palettes, taken from colors already in the scene, so any mix of
// blocks still looks like one place: [light, base, shade, deep].
const roofs=[['#f58fb0','#d9668f','#b34a7d','#7c2f66'],['#7fc6d6','#4f9dbd','#3d7aa6','#2c4f80'],['#a88be0','#7f62c4','#62489f','#432e78']];
export const roofTone=id=>roofs[id==='stone'||id==='moon'||id==='opal'?1:id==='brick'||id==='rose'||id==='glass'?2:0];

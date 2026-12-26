import {WIDTH,SURFACE,wrapX,solid,isLight} from './world.js?v=play188';

// Glass, openings, ladders and lanterns change each other. Glass above an
// opening with a lantern close by makes a magic doorway, and doorways of one
// color are linked. Glass throws colored beams, and lanterns wake up ladders.
const at=(tiles,x,y)=>tiles[y]?.[wrapX(x)]??null;
export function planMagic({tiles},arches=[],lamps=new Map(),ladders=new Map(),light=null){
  const gates=[],beams=[],lit=new Map();
  const openings=arches.filter(a=>a.w<=2).map(({x,y,w})=>({x,top:y,w}));
  for(let y=2;y<tiles.length;y++)for(let x=0;x<WIDTH;x++)if(tiles[y][x]==='door'&&!solid(at(tiles,x,y-1)))openings.push({x,top:y-1,w:1});
  const near=(x,y,w,h,reach)=>{
    let best=null,far=Infinity;
    for(const c of lamps.values()){
      let left=c.x;
      if(left-x>WIDTH/2)left-=WIDTH;else if(x-left>WIDTH/2)left+=WIDTH;
      const dx=Math.max(0,x-left,left-(x+w-1)),dy=Math.max(0,y-c.y,c.y-(y+h-1));
      if(dx<=reach&&dy<=reach&&dx+dy<far){far=dx+dy;best=c.id;}
    }
    return best;
  };
  const taken=new Set();
  for(const {x,top,w} of openings){
    let glass=true,foot=top;
    for(let i=0;i<w;i++)glass&&=at(tiles,x+i,top-1)==='glass';
    if(!glass)continue;
    while(foot-top<4&&!solid(at(tiles,x,foot+1)))foot++;
    const k=foot*WIDTH+wrapX(x);
    if(!solid(at(tiles,x,foot+1))||foot===top||taken.has(k))continue;
    const id=near(x,top,w,foot-top+1,2);
    if(!id)continue;
    taken.add(k);gates.push({k,x:wrapX(x),y:foot,top,w,id,to:null});
  }
  // Each doorway leads to the next one of its color, and the last to the first.
  for(const g of gates){
    const same=gates.filter(o=>o.id===g.id);
    if(same.length>1)g.to=same[(same.indexOf(g)+1)%same.length].k;
  }
  // A lantern shines sideways through glass, and out the far side.
  for(const c of lamps.values())for(const side of [-1,1]){
    let d=1;
    while(d<=4&&!solid(at(tiles,c.x+side*d,c.y)))d++;
    if(at(tiles,c.x+side*d,c.y)!=='glass')continue;
    while(d<=9&&at(tiles,c.x+side*d,c.y)==='glass')d++;
    let long=0;
    while(long<5&&!solid(at(tiles,c.x+side*(d+long),c.y))&&!isLight(at(tiles,c.x+side*(d+long),c.y)))long++;
    if(long>1)beams.push({x:c.x+side*d,y:c.y,side,long,id:c.id});
  }
  // Sunlight falls through a glass roof all the way to the floor.
  for(let x=0;x<WIDTH;x++){
    let y=0;
    while(y<SURFACE&&!solid(tiles[y][x]))y++;
    if(y>=SURFACE||tiles[y][x]!=='glass')continue;
    while(tiles[y]?.[x]==='glass')y++;
    let long=0;
    while(long<9&&y+long<tiles.length&&!solid(tiles[y+long][x]))long++;
    if(long)beams.push({x,y,side:0,long,id:null});
  }
  // One lantern beside a ladder lights every rung.
  for(const [k,c] of ladders){
    if(c.row)continue;
    const x=k%WIDTH,y=Math.floor(k/WIDTH),id=near(x,y,1,c.tall,1);
    if(id)for(let r=0;r<c.tall;r++)lit.set(k+r*WIDTH,{id,row:r,tall:c.tall});
  }
  return {gates,beams,lit};
}
// A rope bridge ties itself across to the far side of a hole.
export const longestBridge=12;
export function span(tiles,x,y){
  x=wrapX(x);
  const holds=c=>solid(at(tiles,c,y))||at(tiles,c,y)==='ladder';
  for(const side of [1,-1]){
    if(!holds(x-side))continue;
    const cells=[];
    for(let d=1;d<longestBridge;d++){
      if(holds(x+side*d))return cells;
      if(at(tiles,x+side*d,y)!==null)break;
      cells.push(wrapX(x+side*d));
    }
  }
  return [];
}

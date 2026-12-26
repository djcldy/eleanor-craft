import {WIDTH,HEIGHT,liftColumn,wrapX,solid} from './world.js?v=play196';

// A ladder looks like what it hangs from. Beside a wall it is bolted on, over
// a drop it is a rope ladder that sways, and two side by side make stairs.
const at=(tiles,x,y)=>tiles[y]?.[wrapX(x)]??null;
export function planLadders(tiles){
  const cells=new Map();
  for(let x=0;x<WIDTH;x++)for(let y=0;y<HEIGHT;y++){
    if(tiles[y][x]!=='ladder')continue;
    const top=y;
    while(y+1<HEIGHT&&tiles[y+1][x]==='ladder')y++;
    const tall=y-top+1;
    let left=0,right=0;
    for(let r=top;r<=y;r++){if(solid(at(tiles,x-1,r)))left++;if(solid(at(tiles,x+1,r)))right++;}
    const wall=Math.max(left,right)*2>=tall?(left>=right?-1:1):0;
    // A bridge tied to any rung makes one rope thing of the two.
    const ties=[];
    for(let r=top;r<=y;r++)if([-1,1].some(d=>at(tiles,x+d,r)==='bridge'))ties.push(r);
    const style=ties.length?'rope':wall?'wall':solid(at(tiles,x,y+1))?'wood':'rope';
    // Climbing up through a floor opens a hatch.
    const hatch=!ties.includes(top)&&solid(at(tiles,x-1,top))&&solid(at(tiles,x+1,top))&&!solid(at(tiles,x,top-1));
    for(let r=top;r<=y;r++)cells.set(r*WIDTH+x,{style,wall,row:r-top,tall,hatch:hatch&&r===top,foot:r===y,tied:ties.includes(r),pinned:solid(at(tiles,x,y+1)),ties});
  }
  // Pairs, counted from the left, become a flight of stairs.
  for(const [k,c] of cells){
    if(c.stair!==undefined)continue;
    const x=k%WIDTH,row=k-x;
    if(cells.has(row+wrapX(x-1)))continue;
    for(let i=0;cells.has(row+wrapX(x+i))&&i<WIDTH;i+=2){
      const a=cells.get(row+wrapX(x+i)),b=cells.get(row+wrapX(x+i+1));
      if(b&&i+1<WIDTH){a.stair=0;b.stair=1;}
    }
  }
  return cells;
}
// Under a bridge a ladder climbs to the planks and ties on. The last cell it
// names is the bridge plank that becomes the top rung.
export function reachBridge(tiles,water,x,y){
  x=wrapX(x);
  if(x===liftColumn)return [];
  const rungs=[];
  for(let r=y-1;r>=0&&rungs.length<14;r--){
    rungs.push(r);
    if(at(tiles,x,r)==='bridge')return rungs;
    if(at(tiles,x,r)!==null||water.has(r*WIDTH+x))return [];
  }
  return [];
}
// Let go of a ladder at the edge of a drop and it unrolls to the floor.
export function unroll(tiles,water,x,y,limit){
  const rungs=[];
  x=wrapX(x);
  // It hangs from the edge of a drop, or from a bridge it is tied to.
  const tied=[y,y-1].some(r=>at(tiles,x-1,r)==='bridge'||at(tiles,x+1,r)==='bridge');
  if(x===liftColumn||!tied&&![-1,1].some(d=>solid(at(tiles,x+d,y))||solid(at(tiles,x+d,y+1))))return rungs;
  let r=y+1;
  while(r<limit&&at(tiles,x,r)===null&&!water.has(r*WIDTH+x)){rungs.push(r);r++;if(rungs.length>14)return [];}
  return r<limit&&(solid(at(tiles,x,r))||water.has(r*WIDTH+x)||at(tiles,x,r)==='ladder')?rungs:[];
}

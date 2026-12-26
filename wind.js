import {WIDTH,wrapX,solid} from './world.js?v=play196';

// A fan takes its direction from its place, like a lantern does: on a floor it
// blows up, on a wall it blows away from the wall. Rock and water stop the wind.
export const windReach=10,liftReach=26;
// How far above the top row of the world Eleanor can fly.
export const skyRoof=-36;
export function planWind(tiles,fans,water=new Set()){
  const at=(x,y)=>tiles[y]?.[wrapX(x)]??null;
  const cells=new Map(),streams=[];
  for(const k of fans){
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    if(at(x,y)!=='fan'||water.has(k))continue;
    const dx=solid(at(x,y+1))?0:solid(at(x-1,y))?1:solid(at(x+1,y))?-1:0,dy=dx?0:-1;
    const stream={x,y,dx,dy,length:0,cells:[]};
    for(let i=0;i<(dy?liftReach:windReach);i++){
      const cx=wrapX(x+dx*i),cy=y+dy*i,key=cy*WIDTH+cx;
      if(cy<skyRoof||solid(at(cx,cy))||water.has(key))break;
      stream.length++;stream.cells.push(key);
    }
    streams.push(stream);
  }
  // Where two streams cross, the rising one wins, so nobody drops out of the air.
  for(const s of streams)for(const key of s.cells){
    const old=cells.get(key),top=s.dy?s.y-s.length+1:null;
    if(!old||s.dy&&(!old.dy||top<old.top))cells.set(key,{dx:s.dx,dy:s.dy,top});
  }
  return {cells,streams};
}

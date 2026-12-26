import {WIDTH,SURFACE,COTTAGE,liftColumn,wrapX,dams,stageAt} from './world.js?v=play188';

// Roofs gather rain. Each one passes its water off its open edges, and
// whatever is underneath gets it: a lower roof, a pond, a pipe, a wheel or a
// flower bed. So stacking roofs like stairs makes one big stream.
const sheds=new Set(['roof','lean','canopy']);
const at=(tiles,x,y)=>tiles[y]?.[wrapX(x)]??null;

export function planRain(tiles,caps,water=new Set()){
  const open=(x,y)=>wrapX(x)!==liftColumn&&!dams(at(tiles,x,y));
  const roofs=caps.filter(c=>sheds.has(c.kind)).sort((a,b)=>a.y-b.y).map(c=>({...c,flow:0,steps:1}));
  const roofAt=new Map(),streams=[];
  for(const c of roofs)for(let i=0;i<c.w;i++){
    roofAt.set(c.y*WIDTH+wrapX(c.x+i),c);
    let sky=true;
    for(let y=0;y<c.y&&sky;y++)sky=!dams(at(tiles,c.x+i,y));
    if(sky)c.flow++;
  }
  // Highest first, so a roof has all its water before it passes it on.
  for(const c of roofs){
    if(!c.flow)continue;
    const sides=[-1,1].filter(side=>!(c.kind==='lean'&&side===c.side)&&open(side<0?c.x-1:c.x+c.w,c.y));
    for(const side of sides){
      const x=wrapX(side<0?c.x-1:c.x+c.w),wheels=[];
      let y=c.y;
      while(stageAt(y)===0&&open(x,y)&&!water.has(y*WIDTH+x)){
        if(at(tiles,x,y)==='wheel')wheels.push(y*WIDTH+x);
        y++;
      }
      const flow=c.flow/sides.length,wet=water.has(y*WIDTH+x),below=roofAt.get(y*WIDTH+x);
      if(below){below.flow+=flow;below.steps=Math.max(below.steps,c.steps+1);}
      streams.push({x,side,edge:side<0?c.x-.3:c.x+c.w+.3,from:c.y,to:y,flow,steps:c.steps,wheels,
        key:(y-1)*WIDTH+x,on:stageAt(y)!==0?null:wet?'water':below?'roof':at(tiles,x,y)});
    }
  }
  return {roofs,streams};
}

// A dug hole holds rain when both banks and its whole floor are closed.
export function holdsRain(tiles,water,key){
  const x=key%WIDTH,y=Math.floor(key/WIDTH);
  const fits=col=>!dams(at(tiles,col,y))&&wrapX(col)!==liftColumn&&(dams(at(tiles,col,y+1))||water.has((y+1)*WIDTH+wrapX(col)));
  // Rain never climbs above the grass, so houses and paths stay dry.
  if(y<(x>=31&&x<=45?COTTAGE:SURFACE)||!fits(x))return false;
  for(const side of [-1,1]){
    let d=1;
    while(d<=14&&!dams(at(tiles,x+side*d,y))){if(!fits(x+side*d))return false;d++;}
    if(d>14)return false;
  }
  return true;
}
// Where the clock goes when Eleanor calls the rain, or sends it away.
export function moveRain(clock,{raining,duration}){
  const start=Math.floor(clock/60)*60,now=clock-start;
  return raining?start+16+duration:(now<13?start+13:(start+73)%180);
}

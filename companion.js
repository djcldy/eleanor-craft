import {overlapsSolid,wrapX,solid,WIDTH,SURFACE} from './world.js?v=play196';
const alwaysLit=()=>true;
export function createCompanion(player,tiles,lit=alwaysLit){
  const x=tiles&&lit(player.x-1,player.y)&&!overlapsSolid(tiles,player.x-1,player.y)?player.x-1:player.x;return {x,y:player.y,direction:1,path:[{x:player.x,y:player.y}],last:{x:player.x,y:player.y},moving:false,waiting:false,scoutIn:1.2,scouting:false,romp:false};}
export function followPlayer(fox,player,tiles,dt,dig,lit=alwaysLit,physics=null){
  const distance=Math.hypot(player.x-fox.last.x,player.y-fox.last.y);
  const travelled=fox.previousPlayer?Math.hypot(player.x-fox.previousPlayer.x,player.y-fox.previousPlayer.y):distance;
  fox.previousPlayer={x:player.x,y:player.y};
  if(travelled>7||overlapsSolid(tiles,fox.x,fox.y)){
    if(lit(player.x,player.y))Object.assign(fox,createCompanion(player,tiles,lit));
    else {fox.moving=false;fox.waiting=true;}
    return;
  }
  if(fox.waiting){
    // Discard the dark detour if Eleanor doubles back to the fox.
    if(Math.hypot(player.x-fox.x,player.y-fox.y)<1.1 && lit(player.x,player.y)){
      fox.path=[];
      fox.last={x:fox.x,y:fox.y};
    }
    fox.waiting=false;
  }
  if(distance>.04){fox.path.push({x:player.x,y:player.y});fox.last={x:player.x,y:player.y};}
  if(!lit(fox.x,fox.y)){
    fox.waiting=true;fox.moving=false;return;
  }
  let remaining=0,previous=fox;
  for(const point of fox.path){remaining+=Math.hypot(point.x-previous.x,point.y-previous.y);previous=point;}
  let budget=Math.min(Math.max(0,remaining-(fox.scouting?0:.9)),dt*(fox.scouting?(fox.romp?6.8:4.2):8));fox.moving=budget>.01;
  while(budget>0&&fox.path.length){
    if(fox.scouting&&!fox.path[0].outing){fox.scouting=false;break;}
    const point=fox.path[0],dx=point.x-fox.x,dy=physics&&!physics.wet?0:point.y-fox.y,d=Math.hypot(dx,dy);
    if(physics && fox.grounded && point.y<fox.y-.35){
      fox.vy=-physics.jumpSpeed;
      fox.grounded=false;
    }
    if(d<.001){fox.path.shift();continue;}
    const step=Math.min(d,budget),nx=fox.x+dx/d*step,ny=fox.y+dy/d*step;
    if(!lit(nx,ny)){
      fox.waiting=true;
      fox.moving=fox.scouting=fox.romp=false;
      while(fox.path[0]?.outing)fox.path.shift();
      break;
    }
    if(physics && fox.vy<0 && overlapsSolid(tiles,nx,ny))break;
    if(dig && overlapsSolid(tiles,nx,ny) && dig(nx,ny) && overlapsSolid(tiles,nx,ny)){
      fox.moving=false;
      break;
    }
    if(overlapsSolid(tiles,nx,ny)){
      fox.moving=false;
      fox.path=[];
      fox.last={x:fox.x,y:fox.y};
      break;
    }
    if(Math.abs(dx)>.01)fox.direction=Math.sign(dx);
    fox.x=nx;fox.y=ny;budget-=step;if(step===d)fox.path.shift();
  }
}

export function foxBlocks(tiles,x,y,limit){
  const blocks=[];
  for(let row=Math.floor(y+.02);row<=Math.floor(y+1.68);row++){
    for(let col=Math.floor(x+.02);col<=Math.floor(x+.63);col++){
      const tile=tiles[row]?.[wrapX(col)];
      if(!solid(tile))continue;
      if(tile==='wood'||row>=limit)return [];
      blocks.push({x:col,y:row});
    }
  }
  return blocks;
}

// Add an out-and-back trip to the front of the trail so the fox can
// rejoin Eleanor even after she turns a corner or takes the elevator.
export function scout(fox,player,tiles,dt,random=Math.random,ball=null,lit=alwaysLit){
  if(fox.waiting||!lit(fox.x,fox.y))return;
  fox.scouting=!!fox.path[0]?.outing;
  fox.scoutIn-=dt;
  if(fox.scouting || fox.scoutIn>0 || Math.hypot(player.x-fox.x,player.y-fox.y)>2)return;
  fox.scoutIn=2.1+random()*2.6;
  const floor=Math.floor(fox.y+1.8);
  const options=[];
  for(const dir of [-1,1]){
    for(let n=1;n<=6;n++){
      const x=fox.x+dir*n,col=wrapX(Math.floor(x+.32));
      if(!lit(x,fox.y))break;
      const support=tiles[floor]?.[col];
      if(!solid(support)&&support!=='rail'&&!(col===42&&floor===SURFACE))break;
      const blocks=foxBlocks(tiles,x,fox.y,floor);
      if(overlapsSolid(tiles,x,fox.y) && (!blocks.length || blocks.some(b=>
        !['grass','dirt','stone','bark','leaves'].includes(tiles[b.y][wrapX(b.x)]))))break;
      options.push({x,y:fox.y,outing:true,dig:blocks.length>0});
      if(blocks.length)break;
    }
  }
  const digs=options.filter(p=>p.dig);
  const choices=digs.length && random()<.75?digs:options;
  if(!choices.length)return;
  // Chase a loose ball, or dash to the far side and back for zoomies.
  const chase=ball && Math.abs(ball.y-fox.y-1.35)<.8 &&
    options.find(p=>Math.abs(wrapX(p.x+.32-ball.x+WIDTH/2)-WIDTH/2)<.65);
  const target=chase||choices[Math.floor(random()*choices.length)];
  const home={x:fox.x,y:fox.y,outing:true};
  fox.romp=!!chase||(!target.dig&&random()<.45);
  const other=fox.romp&&!chase&&options.filter(p=>(p.x-fox.x)*(target.x-fox.x)<0&&!p.dig).pop();
  if(other)fox.path.unshift(target,home,other,home);
  else fox.path.unshift(target,home);
  fox.scouting=true;
}

// The way to something he can smell: through gaps of one block, and through
// soft ground when that is shorter. Returns cells, nearest first, or null.
export function sniffPath(open,soft,from,to,reach=9,limit=18){
  const id=(x,y)=>x+','+y,best=new Map([[id(from.x,from.y),0]]),back=new Map();
  const queue=[{x:from.x,y:from.y,cost:0}];
  while(queue.length){
    let n=0;
    for(let i=1;i<queue.length;i++)if(queue[i].cost<queue[n].cost)n=i;
    const at=queue.splice(n,1)[0],key=id(at.x,at.y);
    if(at.cost>best.get(key))continue;
    if(at.x===to.x&&at.y===to.y){
      const path=[];
      for(let p=at;p&&(p.x!==from.x||p.y!==from.y);p=back.get(id(p.x,p.y)))path.unshift({x:p.x,y:p.y});
      return path;
    }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=at.x+dx,y=at.y+dy;
      if(Math.abs(x-from.x)>reach||Math.abs(y-from.y)>reach)continue;
      const cost=at.cost+(open(x,y)?1:soft(x,y)?3:Infinity);
      if(cost>limit||cost>=(best.get(id(x,y))??Infinity))continue;
      best.set(id(x,y),cost);back.set(id(x,y),at);queue.push({x,y,cost});
    }
  }
  return null;
}

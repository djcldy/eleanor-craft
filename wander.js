import {HEIGHT, wrapX, solid, overlapsSolid} from './world.js?v=play188';

export function createWanderer(){return {direction:1,cooldown:0,ride:null,stuck:0,last:null};}

// This controller only suggests movement. The normal collision system still
// handles every step; exploration never digs or changes a child's construction.
export function wander(tiles,player,state,dt){
  const controls={left:false,right:false,up:false,down:false,jump:false,align:null};
  state.cooldown=Math.max(0,state.cooldown-dt);
  if(state.last && Math.abs(player.x-state.last.x)+Math.abs(player.y-state.last.y)<.002)state.stuck+=dt;else state.stuck=0;
  state.last={x:player.x,y:player.y};
  const railX=Math.floor(player.x+.32);
  const rail=[Math.floor(player.y+.3),Math.floor(player.y+1.5)].find(y=>['rail','ladder'].includes(tiles[y]?.[wrapX(railX)]));
  if(state.ride && (rail===undefined || state.stuck>.8)) {state.ride=null;state.cooldown=3;state.direction*=-1;state.stuck=0;}
  if(rail!==undefined && !state.ride && state.cooldown===0){
    let top=rail,bottom=rail;
    while(top>0 && ['rail','ladder'].includes(tiles[top-1][wrapX(railX)]))top--;
    while(bottom<HEIGHT-1 && ['rail','ladder'].includes(tiles[bottom+1][wrapX(railX)]))bottom++;
    const stops=[];
    for(let floor=top+2;floor<=Math.min(HEIGHT-1,bottom+1);floor++)for(const side of [-1,1]){
      const x=railX+side,y=floor-1.7;
      if(Math.abs(y-player.y)<2)continue;
      if(solid(tiles[floor][wrapX(x)])&&!overlapsSolid(tiles,x,y)&&!overlapsSolid(tiles,railX+.16,y))stops.push({y,side});
    }
    const down=stops.filter(s=>s.y>player.y).sort((a,b)=>a.y-b.y);
    state.ride=down[0] || stops.sort((a,b)=>b.y-a.y)[0] || null;
  }
  if(state.ride){
    const delta=state.ride.y-player.y;
    if(Math.abs(delta)<.13){state.direction=state.ride.side;state.ride=null;state.cooldown=5;}
    else {controls.align=railX+.16;controls.up=delta<0;controls.down=delta>0;return controls;}
  }
  const ahead=player.x+state.direction*.38;
  if(overlapsSolid(tiles,ahead,player.y)){
    if(player.grounded&&state.stuck<.15&&!overlapsSolid(tiles,ahead,player.y-1.1)&&!overlapsSolid(tiles,player.x,player.y-1.1))controls.jump=true;
    else if(state.stuck>.2){state.direction*=-1;state.stuck=0;}
  }
  controls.left=state.direction<0;controls.right=state.direction>0;
  return controls;
}

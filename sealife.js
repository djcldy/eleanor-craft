import {WIDTH,SURFACE,solid,seaFriends} from './world.js?v=play185';

// Bigger pools attract bigger visitors. size counts connected water tiles;
// w and h are the clear water a visitor needs, air the open tiles above it.
// Sizes are chosen beside Eleanor, who is 1.7 tiles tall. depth is the first row cold enough to live in.
export const visitors={
  duck:{name:'Duck',size:6,w:2,h:1,surface:true,air:1,speed:.6,hint:'Ducks paddle on little ponds.'},
  turtle:{name:'Turtle',size:10,w:2,h:1,speed:.45,hint:'Turtles like a pond 10 tiles big.'},
  penguin:{name:'Penguin',size:6,w:3,h:1,surface:true,air:1,depth:88,speed:.4,hint:'Penguins love cold pools deep down, on Level 7 and below.'},
  seahorse:{name:'Seahorse',size:20,w:1,h:1,speed:.25,hint:'Seahorses need a pool 20 tiles big.'},
  jelly:{name:'Jellyfish',size:24,w:2,h:2,speed:.25,hint:'Jellyfish drift in deep pools.'},
  octopus:{name:'Octopus',size:36,w:2,h:2,deep:true,speed:.35,hint:'Octopuses hide near the bottom of big pools.'},
  dolphin:{name:'Dolphin',size:60,w:6,h:2,surface:true,air:2,speed:2.4,hint:'Dolphins need a very long pool and room to leap.'},
  whale:{name:'Whale',size:250,w:14,h:5,surface:true,speed:.8,hint:'Whales need a huge body of water. Try the ocean!'},
  narwhal:{name:'Narwhal',size:250,w:7,h:2,speed:1,hint:'Narwhals only live in the ocean.'},
  lanternfish:{name:'Lantern fish',size:250,w:2,h:1,deep:true,speed:.4,hint:'Lantern fish hide at the very bottom of the ocean.'}
};

// Find each connected body of still water, wrapping around the world.
export function waterBodies(still){
  const seen=new Set(),bodies=[];
  for(const start of still){
    if(seen.has(start))continue;
    const cells=new Set([start]);
    seen.add(start);
    for(const k of cells){
      const x=k%WIDTH,row=k-x;
      for(const n of [row+(x+1)%WIDTH,row+(x+WIDTH-1)%WIDTH,k-WIDTH,k+WIDTH]){
        if(still.has(n)&&!seen.has(n)){seen.add(n);cells.add(n);}
      }
    }
    bodies.push(cells);
  }
  return bodies;
}
// Every widest stretch of clear water that fits this visitor.
function roomsFor(kind,cells,tiles){
  const {w,h,air=0,surface,depth=0}=visitors[kind],rows=new Set(),rooms=[];
  for(const k of cells)rows.add(Math.floor(k/WIDTH));
  for(const y of rows){
    if(y<depth)continue;
    const fits=x=>{
      for(let i=0;i<h;i++)if(!cells.has((y+i)*WIDTH+x))return false;
      if(surface&&cells.has((y-1)*WIDTH+x))return false;
      for(let i=1;i<=air;i++)if(y-i<0||solid(tiles[y-i][x]))return false;
      return true;
    };
    const clear=Array.from({length:WIDTH},(_,x)=>fits(x));
    if(clear.every(Boolean)){rooms.push({x:0,y,width:WIDTH});continue;}
    for(let x=0;x<WIDTH;x++){
      if(!clear[x]||clear[(x+WIDTH-1)%WIDTH])continue;
      let width=1;
      while(clear[(x+width)%WIDTH])width++;
      if(width>=w)rooms.push({x,y,width});
    }
  }
  return rooms;
}
export function seaLife(tiles,still){
  const out=[];
  for(const cells of waterBodies(still)){
    seaFriends.forEach((kind,i)=>{
      const v=visitors[kind];
      if(cells.size<v.size)return;
      let rooms=roomsFor(kind,cells,tiles);
      if(!rooms.length)return;
      if(v.deep){
        const bed=Math.max(...rooms.map(r=>r.y));
        rooms=rooms.filter(r=>r.y>=bed-1);
      }else{
        const widest=Math.max(...rooms.map(r=>r.width));
        rooms=rooms.filter(r=>r.width===widest);
      }
      const room=rooms[(i*3)%rooms.length];
      // Long waters split into territories so a visitor is never far away.
      // The giants are one of a kind. Smaller animals live in three places at most.
      const homes=v.deep?(cells.size<200?1:Math.min(3,rooms.length)):v.w>5?1:Math.min(3,Math.max(1,Math.floor(room.width/28)));
      for(let n=0;n<homes;n++){
        const r=v.deep?rooms[n]:{...room,x:(room.x+Math.floor(room.width*n/homes))%WIDTH,width:Math.floor(room.width/homes)};
        out.push({kind,...r,h:v.h,phase:i*1.7+n*2.3+r.y});
      }
    });
  }
  return out;
}
export function visitorAt({kind,x,width,phase},t){
  const v=visitors[kind],roam=Math.max(0,(width-v.w)/2);
  const p=phase+(roam?t*v.speed/roam:0);
  return {x:x+width/2+roam*Math.sin(p),dir:Math.cos(p)>=0?1:-1,turn:roam?Math.max(-1,Math.min(1,Math.cos(p)*4)):1};
}

// Streams tug, waterfalls press down and a burst pool sweeps everyone along.
// A stream is always slower than Eleanor, so she can never be trapped by one.
export function waterPush(k,{current,basins,water,sideFlow,dripping}){
  let x=0,y=0,surge=0;
  if(current.has(k)&&!basins.has(k)){
    x=current.get(k)*2;
    if(!x&&water.has(k+WIDTH))y=2;
  }
  const col=k%WIDTH,row=Math.floor(k/WIDTH);
  if(row>SURFACE+1&&(sideFlow.size+dripping.size)>5){
    let moving=0,lean=0;
    for(let dy=-3;dy<=3;dy++)for(let dx=-4;dx<=4;dx++){
      const n=(row+dy)*WIDTH+(col+dx+WIDTH)%WIDTH;
      if(sideFlow.has(n)){moving++;lean+=sideFlow.get(n);}
      else if(dripping.has(n))moving++;
    }
    if(moving>5){
      surge=Math.min(5.5,moving*.55);
      if(lean)x=Math.sign(lean)*surge;
      else y=Math.max(y,1.5);
    }
  }
  return {x,y,surge};
}

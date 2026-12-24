import {isLight,WIDTH, HEIGHT, SURFACE, liftColumn, solid, dams, wrapX, seaFloor} from './world.js?v=play171';

export function extendLadder(tiles,player,direction,dt,change){
  const column=Math.floor(player.x+.32);
  const x=column+.16,y=Math.max(0,Math.min(HEIGHT-1.7,player.y+direction*4*dt));
  const placed=[];
  for(let row=Math.floor(y+.02);row<=Math.floor(y+1.68);row++){
    if(tiles[row][wrapX(column)]==='wood') return {x:player.x,y:player.y,placed};
  }
  for(let row=Math.floor(Math.min(player.y,y)+.02);row<=Math.floor(Math.max(player.y,y)+1.68);row++){
    if(tiles[row][wrapX(column)]==='rail'||tiles[row][wrapX(column)]==='ladder')continue;
    change(wrapX(column),row,'ladder');placed.push({x:column,y:row});
  }
  return {x,y,placed};
}

export function digPassage(tiles,x,y,change,protectedAt=()=>false){
  if(y<0||y+1.7>HEIGHT)return [];
  const removed=[];
  for(let row=Math.floor(y+.02);row<=Math.floor(y+1.68);row++){
    for(let col=Math.floor(x+.02);col<=Math.floor(x+.63);col++){
      if(['wood','bridge'].includes(tiles[row][wrapX(col)])||protectedAt(col,row)) return []; // Bumping never breaks these. A tap does.
    }
  }
  for(let ty=Math.floor(y+.02);ty<=Math.floor(y+1.68);ty++)for(let tx=Math.floor(x+.02);tx<=Math.floor(x+.63);tx++){
    if(solid(tiles[ty][wrapX(tx)])){removed.push({x:tx,y:ty});change(wrapX(tx),ty,null);}
  }
  return removed;
}

// Only wake the stack above a changed support. Natural cavern ceilings
// elsewhere remain intact, and a gold beam interrupts the chain.
const loose=new Set(['stone','dirt','grass','bed','door','plant','bud','bloom']);
export function settleStacks(tiles,openings,actors,change,fixed=()=>false){
  const falls=[],waiting=[],visited=new Set();
  const occupied=(x,y)=>actors.some(a=>wrapX(x-a.x+.98)<1.61 &&
    y+1>a.y+.02 && y<a.y+1.68);
  for(const key of [...openings].sort((a,b)=>b-a)){
    const x=key%WIDTH;
    let gap=Math.floor(key/WIDTH);
    if(tiles[gap]?.[x]!==null)continue;
    while(gap>0 && tiles[gap-1][x]===null && openings.has((gap-1)*WIDTH+x))gap--;
    if(visited.has(gap*WIDTH+x))continue;
    visited.add(gap*WIDTH+x);
    for(let from=gap-1;from>=0;from--){
      const id=tiles[from][x];
      if(!loose.has(id)||fixed(x,from))break;
      if(beamSupport(tiles,x,from))break;
      let to=from;
      while(to+1<HEIGHT && tiles[to+1][x]===null){
        if(occupied(x,to+1)){
          waiting.push((to+1)*WIDTH+x);
          break;
        }
        to++;
      }
      if(to===from)break;
      change(x,from,null);
      change(x,to,id);
      falls.push({x,from,to,id});
    }
  }
  return {falls,waiting};
}

// Every automatic change uses the same undo transaction as the child's edit.
export function settle(tiles, player, change) {
  const falls = [];
  for (let y = HEIGHT - 2; y >= 0; y--) for (let x = 0; x < WIDTH; x++) {
    const id = tiles[y][x];
    if (!['dirt', 'grass', 'bed', 'door', 'plant', 'bud', 'bloom'].includes(id)) continue;
    let end = y;
    while (end + 1 < HEIGHT && tiles[end + 1][x] === null) {
      if (wrapX(x-player.x+1)<1.65 && end + 2 > player.y && end + 1 < player.y + 1.7) break;
      end++;
    }
    if (end === y) continue;
    change(x, y, null);
    change(x, end, id);
    falls.push({x, from:y, to:end, id});
  }
  return falls;
}

// Flood light through connected air, never through a solid wall.
// Glass carries light with almost no loss, so a row of it works like a light
// pipe. Water wheels listed in powered shine like lanterns.
export const airLoss=.075,glassLoss=.008;
export function lighting(tiles,night=false,sources=null,powered=null) {
  const light = Array.from({length:HEIGHT}, () => new Float32Array(WIDTH));
  const queue = [];
  if(sources)sources.fill(-1);
  // Open air and glass carry daylight down the shaft until an opaque block.
  // Seed each lit cell so the beam can also illuminate adjoining rooms.
  for(let x=0;x<WIDTH;x++){
    let sky=!night,throughGlass=false;
    for(let y=0;y<HEIGHT;y++){
      const tile=tiles[y][x];
      if(tile==='glass')throughGlass=true;
      else if(dams(tile))sky=false;
      if((sky&&(throughGlass||y>=SURFACE-1))||isLight(tile)||powered?.has(y*WIDTH+x)||tile==='starry'||tile==='mushroom'||tile==='timber'){
        if(sources)sources[y*WIDTH+x]=y*WIDTH+x;
        // Lanterns side by side shine further together.
        const together=isLight(tile)?[tiles[y][wrapX(x-1)],tiles[y][wrapX(x+1)],tiles[y-1]?.[x],tiles[y+1]?.[x]].filter(isLight).length:0;
        light[y][x]=tile==='timber' ? .69 : 1+.15*together;
        queue.push([x,y]);
      }
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const [x,y] = queue[i], next = light[y][x] - (tiles[y][x]==='glass'?glassLoss:airLoss);
    if (next <= 0) continue;
    for (const [nx,ny] of [[wrapX(x-1),y],[wrapX(x+1),y],[x,y-1],[x,y+1]]) {
      // The candle faces into the tunnel. Its wooden backing blocks light above.
      if(tiles[y][x]==='timber' && ny<y)continue;
      if (nx<0 || nx>=WIDTH || ny<0 || ny>=HEIGHT || (dams(tiles[ny][nx])&&tiles[ny][nx]!=='glass') || light[ny][nx]>=next) continue;
      if(sources)sources[ny*WIDTH+nx]=sources[y*WIDTH+x];
      light[ny][nx] = next; queue.push([nx,ny]);
    }
  }
  for(const row of light)for(let x=0;x<WIDTH;x++)if(row[x]>1)row[x]=1;
  return light;
}

export function makeRoom(tiles, cx, cy, player, change) {
  // Never overwrite the player or an elevator; leave the existing route intact.
  if (cy < SURFACE + 3 || cy > HEIGHT - 4) return false;
  for (let y=cy-2;y<=cy+3;y++) for (let x=cx-4;x<=cx+4;x++) {
    if (['rail','ladder'].includes(tiles[y][wrapX(x)])) continue;
    const border = y===cy-2 || y===cy+3 || x===cx-4 || x===cx+4;
    const onPlayer=wrapX(x-player.x+1)<1.65 && y+1>player.y && y<player.y+1.7;
    change(wrapX(x),y,border && !onPlayer ? 'brick' : null);
  }
  for (const [x,y,id] of [[cx-2,cy+2,'bed'],[cx-1,cy+2,'bed'],[cx+2,cy+2,'plant'],[cx-2,cy-1,'lamp'],[cx+2,cy-1,'lamp']]) {
    if (!['rail','ladder'].includes(tiles[y][wrapX(x)])) change(wrapX(x),y,id);
  }
  // A two-block doorway opens each side to adjoining rooms.
  for (const x of [cx-4,cx+4]) for (const y of [cy+1,cy+2]) if (!['rail','ladder'].includes(tiles[y][wrapX(x)])) change(wrapX(x),y,null);
  return true;
}

export function rainGrowth(tiles){
  const grown=[];
  for(let x=0;x<WIDTH;x++){
    for(let y=0;y<SURFACE;y++){
      const tile=tiles[y][x];
      if(dams(tile))break;
      if(tile==='plant'||tile==='bud'){
        tiles[y][x]=tile==='plant'?'bud':'bloom';
        grown.push({x,y});
      }
    }
  }
  return grown;
}

// Storm water stays separate from permanent ocean sources. One tile of rain
// enters each uncovered opening per pulse. Flow never crosses a solid wall.
export const oceanTop=56;
export function rainPools(tiles,previous,raining,pulse,falling=new Set(),sideFlow=new Map()){
  sideFlow.clear();
  falling.clear();
  const pools=new Set();
  const open=(x,y)=>y>=0 && y<HEIGHT && x!==liftColumn && !dams(tiles[y][x]);
  for(const key of previous){
    if(open(key%WIDTH,Math.floor(key/WIDTH)))pools.add(key);
  }
  // A glass or opal row holds rain between storms. A flat roof has no rim.
  const basin=(x,y)=>{
    let lined=['glass','opal'].includes(tiles[y+1]?.[x]);
    for(const side of [-1,1]){
      let col=x;
      for(let d=1;d<=WIDTH;d++){
        col=wrapX(col+side);
        if(col===x||col===liftColumn)return false;
        if(dams(tiles[y][col])){
          if(['glass','opal'].includes(tiles[y][col]))lined=true;
          break;
        }
        if(open(col,y+1)&&!pools.has((y+1)*WIDTH+col))return false;
      }
    }
    return lined;
  };
  if(raining && pulse){
    for(let x=0;x<WIDTH;x++){
      if(x===liftColumn)continue;
      let y=0;
      while(y<=SURFACE && open(x,y) && !pools.has(y*WIDTH+x))y++;
      if(y>SURFACE)pools.add(SURFACE*WIDTH+x);
      else if(y>0 && basin(x,y-1))pools.add((y-1)*WIDTH+x);
    }
  }
  // Settle from the bottom up. A drop can spill into a lower side passage
  // without creating extra water or passing through the elevator.
  const free=(x,y)=>open(x,y)&&!pools.has(y*WIDTH+x);
  for(const key of [...pools].sort((a,b)=>b-a)){
    let y=Math.floor(key/WIDTH),x=key%WIDTH;
    // A full column follows its bottom drop. Never dry a pool on a sunny day.
    if(free(x,y+1)){
      pools.delete(key);
      y++;
      if(y>=oceanTop && y<seaFloor(x))continue;
      pools.add(key+WIDTH);
      falling.add(key+WIDTH);
      continue;
    }
    // Pressure travels through a full row, but an exposed stream only
    // advances one empty square per tick on its way to a lower opening.
    // Water above supplies pressure even on a level floor. Transfer one
    // unit to the nearest open edge, then let the column settle behind it.
    const pressed=pools.has(key-WIDTH);
    let target=-1,best=WIDTH,side=0;
    for(const dir of [-1,1]){
      let first=-1;
      for(let d=1;d<=WIDTH/2 && d<best;d++){
        const col=wrapX(x+dir*d);
        if(!open(col,y))break;
        if(!free(col,y))continue;
        if(first<0)first=y*WIDTH+col;
        if(pressed || free(col,y+1)){
          side=dir;
          target=first;
          best=d;
          break;
        }
      }
    }
    if(target>=0){
      pools.delete(key);
      pools.add(target);
      sideFlow.set(target,side);
    }
  }
  return pools;
}

export function beamSupport(tiles,x,y){
  const left=tiles[y]?.[wrapX(x-1)],right=tiles[y]?.[wrapX(x+1)];
  return left==='wood'||right==='wood'||left==='timber'||right==='timber';
}
export function onLadder(tiles,a){
  const col=wrapX(Math.floor(a.x+.32));
  return [.03,1.35,1.72].some(d=>tiles[Math.floor(a.y+d)]?.[col]==='ladder');
}
export function gravityFactor(tiles,x,y){
  const col=Math.floor(x),row=Math.floor(y);
  for(let j=row-3;j<=row+3;j++)for(let i=col-3;i<=col+3;i++){
    if((i-col)**2+(j-row)**2>9)continue;
    if(['prism','moon'].includes(tiles[j]?.[wrapX(i)]))return .43;
  }
  return row>=120&&row<144?.62:1;
}
export function mineral(x,y){
  return y>=25 && ((x*37+y*17+x*y)%41===3);
}
export function irrigatedSoil(tiles,water){
  const soil=new Set();
  for(const key of water){
    const x=key%WIDTH,y=Math.floor(key/WIDTH);
    if(['dirt','grass'].includes(tiles[y+1]?.[x]))soil.add(key+WIDTH);
    // A bank wicks water through three connected soil blocks.
    for(const side of [-1,1])for(let d=1;d<=3;d++){
      const col=wrapX(x+side*d);
      if(!['dirt','grass'].includes(tiles[y]?.[col]))break;
      soil.add(y*WIDTH+col);
    }
  }
  return soil;
}
export function wetGrowth(tiles,water,soil,ready=()=>true){
  if(!soil){
    water=new Set(water);
    soil=irrigatedSoil(tiles,water);
  }
  const grown=[],seen=new Set();
  const grow=(x,y)=>{
    const tile=tiles[y]?.[x],key=y*WIDTH+x;
    if((tile!=='plant'&&tile!=='bud')||seen.has(key)||!ready(key))return;
    seen.add(key);
    tiles[y][x]=tile==='plant'?'bud':'bloom';
    grown.push({x,y});
  };
  for(const key of water){
    const x=key%WIDTH,y=Math.floor(key/WIDTH);
    for(const [i,j] of [[x,y],[wrapX(x-1),y],[wrapX(x+1),y],[x,y-1],[x,y+1]]){
      grow(i,j);
    }
  }
  for(const key of soil)grow(key%WIDTH,Math.floor(key/WIDTH)-1);
  return grown;
}
// Springs feed a finite column and spread across floors. Recomputing the
// connected flow lets a wall redirect a waterfall and a removed source dry up.
// A pipe joins its neighbors. A loose end opens away from the pipe it joins,
// and a single pipe is open on both sides.
export function pipeMouths(tiles,x,y){
  const joined=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dy])=>tiles[y+dy]?.[wrapX(x+dx)]==='pipe');
  if(!joined.length)return [[-1,0],[1,0]];
  return joined.length===1?[[0-joined[0][0],0-joined[0][1]]]:[];
}
export function pipeNetworks(tiles){
  const seen=new Set(),networks=[];
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
    if(tiles[y][x]!=='pipe'||seen.has(y*WIDTH+x))continue;
    const cells=[y*WIDTH+x],mouths=[];
    seen.add(cells[0]);
    for(let i=0;i<cells.length;i++){
      const cx=cells[i]%WIDTH,cy=Math.floor(cells[i]/WIDTH);
      for(const [dx,dy] of pipeMouths(tiles,cx,cy)){
        if(cy+dy>=0&&cy+dy<HEIGHT)mouths.push({x:wrapX(cx+dx),y:cy+dy,key:(cy+dy)*WIDTH+wrapX(cx+dx),up:dy<0});
      }
      for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
        const key=(cy+dy)*WIDTH+wrapX(cx+dx);
        if(tiles[cy+dy]?.[wrapX(cx+dx)]==='pipe'&&!seen.has(key)){seen.add(key);cells.push(key);}
      }
    }
    networks.push({cells,mouths,level:Infinity});
  }
  return networks;
}
// The way through a pipe from one opening to the nearest other opening that
// passes the exit test. Columns stay unwrapped so a ride can cross the seam.
export function pipeRoute(tiles,x,y,from,exit){
  const start={x,y,back:null},queue=[start],seen=new Set([y*WIDTH+wrapX(x)]);
  for(const at of queue){
    for(const [dx,dy] of pipeMouths(tiles,at.x,at.y)){
      if(at===start&&dx===from[0]&&dy===from[1])continue;
      const mouth={x:at.x+dx,y:at.y+dy};
      if(!exit(mouth))continue;
      const path=[mouth];
      for(let step=at;step;step=step.back)path.unshift({x:step.x,y:step.y});
      path.unshift({x:x+from[0],y:y+from[1]});
      return path;
    }
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const key=(at.y+dy)*WIDTH+wrapX(at.x+dx);
      if(tiles[at.y+dy]?.[wrapX(at.x+dx)]!=='pipe'||seen.has(key))continue;
      seen.add(key);
      queue.push({x:at.x+dx,y:at.y+dy,back:at});
    }
  }
  return null;
}
// Move stored water, and rain falling into an open top, one drop at a time.
export function pipeDrops(tiles,networks,pools,limit,rain=false,fed=new Set()){
  const open=(x,y)=>y>=0&&y<limit&&x!==liftColumn&&!dams(tiles[y][x]);
  const sky=m=>{for(let y=0;y<=m.y;y++)if(dams(tiles[y][m.x]))return false;return m.y<=SURFACE;};
  for(const n of networks){
    if(n.level<Infinity)continue;
    for(const m of n.mouths){
      const stored=pools.has(m.key);
      if(!stored&&!(m.up&&(rain&&sky(m)||fed.has(m.key))))continue;
      const out=n.mouths.find(o=>o.y>m.y&&open(o.x,o.y)&&!pools.has(o.key));
      if(!out)continue;
      if(stored)pools.delete(m.key);
      if(!(out.y>=oceanTop&&out.y<seaFloor(out.x)))pools.add(out.key);
      n.level=m.y;
      break;
    }
  }
}
// A spring fills a basin to the brim. A waterfall keeps pouring into a pool
// that stays two tiles deep, so it never floods the room.
export function springFlow(tiles,sources,limit,basins=new Set(),networks=[]){
  const flow=new Map(),queue=[],depth=new Map();
  const open=(x,y)=>y>=0&&y<limit&&x!==liftColumn&&!dams(tiles[y][x]);
  for(const key of sources){
    const x=key%WIDTH,y=Math.floor(key/WIDTH);
    if(open(x,y)&&['spring','waterfall'].includes(tiles[y][x]))queue.push([x,y,0,0,tiles[y][x]==='waterfall'?2:10]);
  }
  const ocean=m=>m.y>=oceanTop&&m.y<seaFloor(m.x)&&open(m.x,m.y);
  for(let i=0,round=0;;round++){
  for(;i<queue.length;i++){
    const [x,y,dir,d,fill=10]=queue[i],key=y*WIDTH+x;
    if(flow.has(key)||d>25||(networks.length&&ocean({x,y})))continue; // The ocean swallows a stream.
    flow.set(key,dir);depth.set(key,fill);
    if(open(x,y+1))queue.push([x,y+1,0,d+1,fill]);
    else for(const side of [-1,1]){
      const col=wrapX(x+side);
      if(open(col,y))queue.push([col,y,side,d+1,fill]);
    }
  }
  // Backfill enclosed basins from their beds to the first open lip.
  // Both side walls and a floor are required, so open streams still run off.
  const starts=[...flow.keys()].filter(k=>!open(k%WIDTH,Math.floor(k/WIDTH)+1))
    .sort((a,b)=>(depth.get(b)??10)-(depth.get(a)??10));
  // A pipe mouth is a drain unless its own network is already pouring from it.
  const drains=new Set(networks.flatMap(n=>n.mouths.filter(m=>m.y<=n.level).map(m=>m.key)));
  const filled=basins;
  filled.clear();
  for(const start of starts){
    const x=start%WIDTH;
    for(let row=Math.floor(start/WIDTH),h=0;row>=0&&h<(depth.get(start)??10);row--,h++){
      if(filled.has(row*WIDTH+x)||!open(x,row))break;
      const cells=[x];
      let contained=true;
      for(const side of [-1,1]){
        for(let d=1;d<=15;d++){
          const col=wrapX(x+side*d);
          // Trees are not dams, and open ground above the grass is no bathtub.
          if(!open(col,row)){if(row<SURFACE&&tiles[row][col]==='bark')contained=false;break;}
          if(row<SURFACE&&cells.length>8){contained=false;break;}
          if(d===15 || (open(col,row+1)&&!flow.has((row+1)*WIDTH+col))){
            contained=false;
            break;
          }
          cells.push(col);
        }
      }
      if(!contained)break;
      for(const col of cells){
        const key=row*WIDTH+col;
        filled.add(key);
        if(!flow.has(key))flow.set(key,0);
      }
      if(cells.some(col=>drains.has(row*WIDTH+col)))break;
    }
  }
  // Water enters the highest wet mouth and leaves every mouth level with it or below.
  let changed=false;
  for(const n of networks){
    const level=Math.min(...n.mouths.filter(m=>flow.has(m.key)||ocean(m)).map(m=>m.y));
    if(level>=n.level)continue;
    n.level=level;
    changed=true;
    for(const m of n.mouths)if(m.y>=level&&!flow.has(m.key)&&open(m.x,m.y)&&!ocean(m))queue.push([m.x,m.y,0,0]);
  }
  if(!changed||round>60)break;
  }
  return flow;
}

// One weather cycle per day or night. Each shower has a calm lead-in and tail.
const showers=[
  {name:'mist',duration:10,growth:4,pulse:10,drops:45,speed:5,wind:0,
    bands:['#664ca7','#9473d9','#eb9eba','#ffd08d'],drop:'#fff2c6cf'},
  {name:'squall',duration:14,growth:3,pulse:6,drops:85,speed:8,wind:1.8,
    bands:['#352a86','#5258be','#489ad0','#8fe2e3'],drop:'#caf7ffbf'},
  {name:'downpour',duration:16,growth:2,pulse:3,drops:135,speed:11,wind:-.9,
    bands:['#231743','#422c83','#7351b4','#c582ce'],drop:'#dfd7ffbd'}
];
export function weatherAt(seconds){
  const kind=showers[Math.floor(seconds/60)%3];
  const elapsed=seconds%60-16;
  const after=elapsed-kind.duration;
  return {...kind,raining:elapsed>=0 && after<0,
    cover:Math.max(0,Math.min(1,1+elapsed/6,1-after/7)),
    rainbow:Math.max(0,Math.min(1,after/4,(15-after)/5))};
}

export function pondRuns(tiles,water,basins,ages){
  const runs=[];
  for(const k of ages.keys())if(!water.has(k)||!basins.has(k)||dams(tiles[Math.floor(k/WIDTH)][k%WIDTH]))ages.delete(k);
  for(const k of basins){
    if(water.has(k)&&!dams(tiles[Math.floor(k/WIDTH)][k%WIDTH]))ages.set(k,Math.min(20,(ages.get(k)||0)+1));
  }
  const ready=k=>ages.get(k)===20;
  for(const k of ages.keys()){
    if(!ready(k))continue;
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    if(ready(y*WIDTH+wrapX(x-1)))continue;
    let width=1;
    while(width<WIDTH && ready(y*WIDTH+wrapX(x+width)))width++;
    if(width>=2 && !ready(k-WIDTH))runs.push({x,y,width});
  }
  return runs;
}

// Only loose drops and thin streams count as pouring. A drop moving inside a
// pool is still part of that pool, so the surface never splits around it.
export function pouringWater(tiles,water,dripping){
  const pouring=new Set(),seen=new Set();
  const wet=k=>water.has(k)&&!dams(tiles[Math.floor(k/WIDTH)][k%WIDTH]);
  for(const start of dripping){
    if(seen.has(start)||!wet(start))continue;
    const row=start-start%WIDTH,run=[start];
    for(const side of [-1,1])for(let d=1;d<WIDTH;d++){
      const k=row+wrapX(start%WIDTH+side*d);
      if(!wet(k)||run.length>=WIDTH)break;
      run.push(k);
    }
    for(const k of run)seen.add(k);
    if(run.length<3&&run.every(k=>dripping.has(k)))for(const k of run)pouring.add(k);
  }
  return pouring;
}

// Connected standing water finds one flat level, as it would in real life:
// under ledges, around corners and part-way up a tile. Pools that only meet
// through falling water stay separate, like steps.
export function waterSpans(tiles,water,moving=()=>false){
  const at=new Map(),parts=[];
  const wet=(x,y)=>water.has(y*WIDTH+x)&&!moving(y*WIDTH+x)&&!dams(tiles[y]?.[x]);
  for(const k of water){
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    if(!wet(x,y)||(y>0&&wet(x,y-1)))continue;
    let bottom=y+1,roof=y;
    while(bottom<HEIGHT&&wet(x,bottom))bottom++;
    while(roof>0&&y-roof<12&&!dams(tiles[roof-1][x]))roof--;
    const part={x,top:y,bottom,roof};
    if(!at.has(x))at.set(x,[]);
    at.get(x).push(part);
    parts.push(part);
  }
  const beside=(part,side)=>(at.get(wrapX(part.x+side))||[]).filter(p=>p.top<part.bottom&&part.top<p.bottom);
  const spans=[];
  for(const first of parts){
    if(first.body)continue;
    const body=first.body={parts:[first],level:0};
    for(const part of body.parts)for(const side of [-1,1])for(const next of beside(part,side)){
      if(!next.body){next.body=body;body.parts.push(next);}
    }
    // Same amount of water, poured flat. Ceilings hold down what is under them.
    const amount=body.parts.reduce((sum,p)=>sum+p.bottom-p.top,0);
    let high=Math.min(...body.parts.map(p=>p.roof)),low=Math.max(...body.parts.map(p=>p.bottom));
    for(let i=0;i<24;i++){
      const middle=(high+low)/2;
      if(body.parts.reduce((sum,p)=>sum+Math.max(0,p.bottom-Math.max(middle,p.roof)),0)>amount)high=middle;
      else low=middle;
    }
    body.level=Math.round(low*1000)/1000;
    // Split the body into side-by-side runs that can be drawn in one go.
    for(const part of body.parts){
      if(part.used)continue;
      part.used=true;
      const run=[part],free=side=>beside(side<0?run[0]:run.at(-1),side).find(p=>!p.used);
      for(let n;(n=free(-1));){n.used=true;run.unshift(n);}
      for(let n;(n=free(1));){n.used=true;run.push(n);}
      spans.push({x:run[0].x,width:run.length,parts:run,level:body.level,body});
    }
  }
  return spans;
}

// Only natural rock in direct contact with water softens. Track consecutive
// flow ticks so a passing splash cannot loosen an entire tunnel.
export function soakRock(tiles,built,water,previous,limit){
  const next=new Map();
  for(const k of water){
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    for(const n of [k+WIDTH,k-WIDTH,y*WIDTH+wrapX(x-1),y*WIDTH+wrapX(x+1)]){
      if(n<0||n>=limit*WIDTH||built[n]||next.has(n))continue;
      if(tiles[Math.floor(n/WIDTH)][n%WIDTH]==='stone')next.set(n,Math.min(14,(previous.get(n)||0)+1));
    }
  }
  return next;
}
export function waterLift(water,k){
  // Stop floating just below the surface. Swim up to jump out.
  if(!water.has(k-WIDTH))return 0;
  return water.has(k-2*WIDTH)||water.has(k+WIDTH)?-2.6:-1;
}

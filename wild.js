import {WIDTH,HEIGHT,SURFACE,wrapX,solid,isLight,liftColumn,stageAt} from './world.js?v=play172';

// Light color decides what grows. Blocks and plants decide who moves in.
export const wildlife={
  bunny:{name:'Bunny',hint:'Bunnies live on the grass at the top.'},
  bird:{name:'Bird',hint:'Birds perch on leaves. Build a tree for more!'},
  butterfly:{name:'Butterfly',hint:'Butterflies visit plants and flowers.'},
  mouse:{name:'Mouse',hint:'Mice like gold blocks and floating wood.'},
  frog:{name:'Frog',hint:'Frogs sit on the bank beside water.'},
  moth:{name:'Moth',hint:'Yellow light brings moths.',meet:'Yellow light brings moths!'},
  snail:{name:'Snail',hint:'Pink light grows blossoms, and blossoms bring snails.',meet:'Pink light grew blossoms, and a snail moved in!'},
  gecko:{name:'Gecko',hint:'Green light grows ferns, and ferns bring geckos.',meet:'Green light grew ferns, and a gecko moved in!'},
  beetle:{name:'Crystal beetle',hint:'Blue light in the dark grows crystals, and crystals bring beetles.',meet:'Blue light grew crystals, and a crystal beetle moved in!'},
  bat:{name:'Bat',hint:'Purple light grows toadstools and wakes the bats.',meet:'Purple light grew toadstools, and the bats woke up!'}
};
// Lanterns that came with the mine take the color of their level.
export const levelLights=['lamp','lampPink','lampPurple','lampGreen','lampBlue','lampGreen','lampBlue','lampPurple','lamp'];
export function lampAt(world,k){
  const y=Math.floor(k/WIDTH),id=world.tiles[y]?.[k%WIDTH];
  return id==='lamp'&&y>SURFACE&&!world.built[k]?levelLights[stageAt(y)]||id:id;
}
const flora={lampBlue:'crystal',mushroom:'crystal',wheel:'fern',lampGreen:'fern',lampPink:'blossom',lampPurple:'toadstool'};
const roots={crystal:['stone','opal','glass','moon'],fern:['stone','dirt','grass','leaves'],blossom:['stone','dirt','grass','leaves','rose'],toadstool:['stone','dirt','bark','timber']};
export const chance=(x,y,n=0)=>{const v=Math.sin(x*127.1+y*311.7+n*74.7)*43758.5453;return v-Math.floor(v);};

// Everything that should be growing and living inside one window of the map.
export function habitat(world,{light,sources,water},[left,right,top,bottom],avoid=new Set()){
  const {tiles}=world,plants=new Map(),spots=[];
  const at=(x,y)=>tiles[y]?.[wrapX(x)];
  // The footing of an open hill is turf too.
  const turf=(x,y)=>tiles[y][x]==='grass'||world.openHill===true&&y===SURFACE-1&&x>=31&&x<=45&&tiles[y][x]==='stone'&&!world.built[y*WIDTH+x];
  const want=(kind,x,y,odds,extra)=>{if(chance(wrapX(x),y,kind.length*3+kind.charCodeAt(1))<odds)spots.push({kind,x,y,k:y*WIDTH+wrapX(x),...extra});};
  for(let y=Math.max(1,top);y<=Math.min(HEIGHT-2,bottom);y++)for(let vx=left;vx<=right;vx++){
    const x=wrapX(vx),k=y*WIDTH+x,id=tiles[y][x],below=tiles[y+1][x];
    if(solid(id)||x===liftColumn)continue;
    const outside=y<SURFACE,lit=light[y][x],wet=water.has(k);
    if(isLight(id)){
      if(!wet&&lampAt(world,k)==='lamp')want('moth',vx,y,outside?.5:.9);
      continue;
    }
    if(wet)continue;
    if(['plant','bud','bloom'].includes(id)&&(outside||lit>.25))want('butterfly',vx,y,id==='bloom'?1:.8);
    const source=!outside&&lit>.3&&sources[k]>=0?flora[lampAt(world,sources[k])]:null;
    const floor=solid(below),clear=id===null&&!avoid.has(k);
    if(floor){
      if(clear&&source&&roots[source].includes(below)&&chance(x,y)<(below==='stone'?.62:.85)){
        plants.set(k,{kind:source,up:true,size:(below==='opal'||below==='glass'?1.25:.7+.4*chance(x,y,2))*(.6+.5*lit)});
        if(source==='crystal')want('beetle',vx,y,.5);
        if(source==='fern')want('gecko',vx,y,.55);
        if(source==='blossom')want('snail',vx,y,.5);
      }else if(clear&&outside&&turf(x,y+1)&&chance(x,y)<.72)plants.set(k,{kind:'meadow',up:true,size:.7+.5*chance(x,y,2)});
      if(id===null){
        if(outside&&turf(x,y+1)){want('bunny',vx,y,.3);want('bird',vx,y,.12);}
        if(below==='leaves')want('bird',vx,y,outside?.9:.45);
        if(['wood','plank','bark'].includes(below)&&(outside||lit>.2))want('mouse',vx,y,.28);
        if([-1,1].some(d=>water.has((y+1)*WIDTH+wrapX(x+d))))want('frog',vx,y,.8);
      }
    }
    if(!outside&&id===null&&solid(tiles[y-1][x])){
      if(clear&&!plants.has(k)&&source==='crystal'&&roots.crystal.includes(at(x,y-1))&&chance(x,y,1)<.4)
        plants.set(k,{kind:'crystal',up:false,size:(.5+.4*chance(x,y,2))*(.6+.5*lit)});
      if(source==='toadstool')want('bat',vx,y,.4);
    }
  }
  // Give each animal some room. The same corner always gets the same friends.
  const homes=[];
  for(const s of spots){
    const space={bunny:8,bird:4,butterfly:5,moth:5}[s.kind]||4;
    if(!homes.some(h=>h.kind===s.kind&&Math.abs(h.x-s.x)<space&&Math.abs(h.y-s.y)<3))homes.push(s);
  }
  return {plants,homes};
}

export function createAnimal({kind,x,y,k}){
  return {kind,k,home:x,x:x+.5,y:y+1,rest:y+1,dir:chance(x,y,5)<.5?-1:1,turn:0,wait:chance(x,y,6)*3,hop:0,fade:0,phase:chance(x,y,7)*6.28,fly:null,scared:0,gone:false};
}
const pace={bunny:1.5,mouse:1.7,frog:1.3,snail:.16,gecko:1.1,beetle:.45};
const jump={bunny:.42,frog:.5};
// Small walkers roam near home, stop at ledges, and keep out of Eleanor's way.
export function stepAnimal(a,tiles,player,dt,random=Math.random,perches=[]){
  a.fade=a.gone?a.fade-dt*3:Math.min(1,a.fade+dt*2.5);
  a.turn+=(a.dir-a.turn)*Math.min(1,dt*9);
  a.phase+=dt;
  const dx=a.x-player.x-.32,near=Math.abs(dx)<1.7&&Math.abs(a.rest-player.y-1.7)<1.6;
  a.scared=near&&Math.abs(player.vx||0)>1?1.1:Math.max(0,a.scared-dt);
  if(a.kind==='bird'){
    if(a.fly){
      const f=a.fly;f.age+=dt;
      const p=Math.min(1,f.age/f.time);
      a.x=f.x+(f.tx-f.x)*p;a.y=f.y+(f.ty-f.y)*p-Math.sin(p*Math.PI)*f.lift;
      if(p===1){a.fly=null;a.rest=a.y=f.ty;a.wait=5+random()*9;}
      return;
    }
    a.wait-=dt;
    if((a.wait<0||a.scared)&&perches.length){
      const spot=perches[Math.floor(random()*perches.length)],distance=Math.abs(spot.x+.5-a.x);
      if(distance<1||distance>22){a.wait=1;return;}
      a.dir=Math.sign(spot.x+.5-a.x);
      a.fly={x:a.x,y:a.y,tx:spot.x+.5,ty:spot.y+1,age:0,time:.8+distance*.22,lift:1.2+distance*.12};
    }
    return;
  }
  const speed=pace[a.kind];
  if(!speed)return;
  const col=wrapX(Math.floor(a.x)),row=Math.floor(a.y-.05);
  if(solid(tiles[row]?.[col])){a.gone=true;return;}
  if(!solid(tiles[Math.floor(a.y+.02)]?.[col])){
    a.y+=dt*7;
    if(a.y>a.rest+14)a.gone=true;
    return;
  }
  a.y=a.rest=Math.floor(a.y+.02);
  if(a.scared){a.dir=Math.sign(dx)||1;a.wait=0;}
  else if((a.wait-=dt)>0){a.hop=0;return;}
  else if(a.wait<-1.2-chance(a.k%WIDTH,a.rest,Math.floor(a.phase))*2){
    a.wait=.8+random()*3;
    const away=a.x-a.home-.5;
    a.dir=Math.abs(away)>3?-Math.sign(away):random()<.5?-1:1;
    return;
  }
  const next=a.x+a.dir*speed*(a.scared?2.2:1)*dt,edge=wrapX(Math.floor(next+a.dir*.3));
  if(solid(tiles[a.rest-1]?.[edge])||!solid(tiles[a.rest]?.[edge])||edge===liftColumn){a.hop=0;if(!a.scared)a.dir*=-1;return;}
  a.x=next;
  a.hop=jump[a.kind]?Math.abs(Math.sin(a.phase*7))*jump[a.kind]:0;
}

// Friends build two shared terraces beside the cottage, one block at a time.
// Gift slots take the builder's own brick, so everyone leaves a mark.
export const villagePlan=[];
for(const [ladder,columns] of [[24,[25,26,27,28,29]],[52,[51,50,49,48,47]]]){
  for(let y=SURFACE-1;y>=SURFACE-4;y--)villagePlan.push([ladder,y,'ladder']);
  for(const x of columns)villagePlan.push([x,SURFACE-4,'gift']);
  for(const [i,id] of [[0,'plant'],[2,ladder===24?'lampPink':'lampBlue'],[3,'plant'],[4,'bloom']])villagePlan.push([columns[i],SURFACE-5,id]);
}
export const piecesPerFriend=3;

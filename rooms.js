import {WIDTH,wrapX,solid,isLight} from './world.js?v=play196';

// A room becomes what Eleanor puts in it. A bed makes a bedroom, water a bath
// house, two plants a garden room. The wallpaper and small things around the
// walls follow by themselves, only where nothing of hers is standing.
const at=(tiles,x,y)=>tiles[y]?.[wrapX(x)]??null;
export const roomKinds={
  bedroom:{name:'a bedroom',floor:['nightstand','teddy'],wall:['moonWindow','stars']},
  bath:{name:'a bath house',floor:['stool','bottles'],wall:['mirror','towel']},
  honey:{name:'a honey kitchen',floor:['barrel','stool'],wall:['jars','spoons']},
  garden:{name:'a garden room',floor:['can','pots'],wall:['basket','basket']},
  play:{name:'a playroom',floor:['blocks','teddy'],wall:['kite','flags']},
  parlour:{name:'a cozy parlour',floor:['books','chair'],wall:['portrait','clock']}
};
export function planRooms({tiles},cells,water=new Set(),lived=()=>false){
  const look=new Map(),rooms=[],seen=new Set();
  for(const start of cells){
    if(seen.has(start)||solid(tiles[Math.floor(start/WIDTH)][start%WIDTH]))continue;
    const own=[],queue=[start];
    seen.add(start);
    while(queue.length){
      const k=queue.pop(),x=k%WIDTH,y=(k-x)/WIDTH;
      own.push(k);
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const n=(y+dy)*WIDTH+wrapX(x+dx);
        if(cells.has(n)&&!seen.has(n)&&!solid(at(tiles,x+dx,y+dy))){seen.add(n);queue.push(n);}
      }
    }
    if(own.length<4)continue;
    const ids=own.map(k=>tiles[Math.floor(k/WIDTH)][k%WIDTH]),has=(...list)=>ids.some(id=>list.includes(id));
    const wet=own.some(k=>water.has(k)||water.has(k+WIDTH)),green=ids.filter(id=>['plant','bud','bloom'].includes(id)).length;
    const kind=wet?'bath':has('bed')?'bedroom':has('hive')?'honey':green>1?'garden':has('wheel','ramp','fan')?'play':ids.some(isLight)?'parlour':null;
    if(!kind)continue;
    own.sort((a,b)=>a-b);
    const mine=new Set(own),lamp=ids.find(isLight)||null;
    const bare=k=>mine.has(k)&&tiles[Math.floor(k/WIDTH)][k%WIDTH]===null&&!water.has(k);
    for(const k of own){
      const x=k%WIDTH,y=(k-x)/WIDTH;
      look.set(k,{kind,lamp,floor:solid(at(tiles,x,y+1)),roof:solid(at(tiles,x,y-1)),
        left:!mine.has(y*WIDTH+wrapX(x-1)),right:!mine.has(y*WIDTH+wrapX(x+1)),prop:null});
    }
    rooms.push({k:own[0],kind,size:own.length});
    if(lived(own))continue;
    const {floor,wall}=roomKinds[kind];
    // Along the floor from the sides in, leaving the doorway and the middle free.
    const spots=own.filter(k=>look.get(k).floor&&bare(k)&&bare(k-WIDTH)&&at(tiles,k%WIDTH-1,Math.floor(k/WIDTH))!=='door'&&at(tiles,k%WIDTH+1,Math.floor(k/WIDTH))!=='door');
    [spots[0],spots.at(-1)].forEach((k,i)=>{if(k!==undefined&&(!i||spots.length>2))look.get(k).prop=floor[i];});
    // Pictures hang at eye level, not right above something tall.
    const eye=own.filter(k=>bare(k)&&!look.get(k).floor&&look.get(k+WIDTH)?.floor&&!look.get(k+WIDTH).prop);
    if(eye.length)look.get(eye[Math.floor((eye.length-1)/3)]).prop=wall[0];
    if(eye.length>2)look.get(eye[Math.floor((eye.length-1)*.8)]).prop=wall[1];
  }
  return {look,rooms};
}

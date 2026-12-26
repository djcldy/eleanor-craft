import {WIDTH,SURFACE,liftColumn,wrapX,solid,isLight,isTree} from './world.js?v=play188';
import {joins} from './glade.js?v=play188';

// A floor with a roof over it, held up on at least one side, is a home. Doors
// are optional, so homes can stack: one friend's roof is the next one's floor.
// A door is one tile standing on a block, and swings up like a hatch.
const at=(tiles,x,y)=>tiles[y]?.[wrapX(x)]??null;
const headroom=(tiles,x,y)=>!solid(at(tiles,x,y))&&!solid(at(tiles,x,y-1))&&solid(at(tiles,x,y+1));

// Tapping a wall cuts the doorway. In the air, tap just above a block.
export function doorSpot({tiles,built},x,y){
  x=wrapX(x);
  if(x===liftColumn)return null;
  const wall=r=>solid(at(tiles,x,r))&&built[r*WIDTH+x]===true&&joins(at(tiles,x,r));
  const free=r=>r>0&&(wall(r)||!solid(at(tiles,x,r)));
  for(let r=y;r<y+7;r++){
    // In the air a door needs a block right under it.
    if(!free(r)||!wall(y)&&r>y+1)return null;
    // In a wall, the floor of the room next door sets the height.
    const sill=!solid(at(tiles,x,r+1))?false:!wall(r+1)||[-1,1].some(d=>!solid(at(tiles,x+d,r))&&solid(at(tiles,x+d,r+1)));
    if(!sill)continue;
    if(!free(r-1)||at(tiles,x,r)!==null&&!wall(r))return null;
    return {x,y:r,clear:solid(at(tiles,x,r-1))};
  }
  return null;
}
export function findHouses({tiles,built},water=new Set()){
  const houses=[];
  const roofAt=(x,y)=>{
    for(let r=y-2;r>=Math.max(0,y-5);r--){
      const id=at(tiles,x,r);
      if(solid(id))return built[r*WIDTH+wrapX(x)]&&joins(id)?r:null;
    }
    return null;
  };
  const door=(x,y)=>at(tiles,x,y)==='door';
  for(let y=3;y<SURFACE+6;y++){
    const roofs=Array.from({length:WIDTH},(_,x)=>x!==liftColumn&&!door(x,y)&&headroom(tiles,x,y)?roofAt(x,y):null);
    for(let x=0;x<WIDTH;x++){
      if(roofs[x]===null||roofs[wrapX(x-1)]!==null)continue;
      let wide=1;
      while(wide<=14&&roofs[wrapX(x+wide)]!==null)wide++;
      if(wide<2||wide>14)continue;
      const end=x+wide-1,held=c=>door(c,y)||solid(at(tiles,c,y))||solid(at(tiles,c,y-1));
      if(!held(x-1)&&!held(end+1))continue;
      const doors=[x-1,end+1].filter(c=>door(c,y));
      const stroll=(c,d)=>{
        let reach=c-d;
        if(door(c,y)&&headroom(tiles,c,y)){reach=c;c+=d;}
        for(let n=0;n<3&&headroom(tiles,c,y)&&!water.has(y*WIDTH+wrapX(c))&&wrapX(c)!==liftColumn;n++,c+=d)reach=c;
        return reach;
      };
      const side=doors[0]===end+1?-1:1;
      houses.push({k:y*WIDTH+x,x:side<0?end+1:x-1,y,side,wide,room:[x,end],
        top:Math.min(...Array.from({length:wide},(_,i)=>roofs[wrapX(x+i)])),
        walk:[stroll(x-1,-1),stroll(end+1,1)],
        keys:[...Array.from({length:wide},(_,i)=>x+i),...doors].map(c=>y*WIDTH+wrapX(c))});
    }
  }
  return houses;
}
// Keep friends where they are, then give empty houses to whoever has none.
// The friend waiting closest to a new house gets it.
export function settleHomes(homes,houses,waiting,spots={}){
  const next={};
  for(const [k,key] of Object.entries(homes)){
    const h=houses.find(h=>(h.keys||[h.k]).includes(+k));
    if(h&&!next[h.k]&&!Object.values(next).includes(key))next[h.k]=key;
  }
  const housed=new Set(Object.values(next)),queue=waiting.filter(key=>!housed.has(key));
  const far=(key,h)=>{
    if(!(key in spots))return WIDTH;
    const [x,y]=[spots[key]].flat(),d=Math.abs(x-h.x);
    return Math.min(d,WIDTH-d)+(y===undefined?0:Math.abs(y-h.y)*2);
  };
  for(const h of houses)if(!next[h.k]&&queue.length){
    const key=queue.reduce((a,b)=>far(b,h)<far(a,h)?b:a);
    queue.splice(queue.indexOf(key),1);next[h.k]=key;
  }
  return next;
}
// There are only three building sites on the hill, so homes go up instead of
// out. Each friend slowly puts up the sides of their floor, a ladder if it is
// upstairs, and asks Eleanor for the roof and one special thing.
export const plots={mommyFound:55,daddyFound:55,gramaFound:55,graceFound:20,penelopeFound:20,banjoFound:20,piperFound:71};
export const storeys=3;
const base=floor=>SURFACE-3*floor;
export const frame=(key,floor=0)=>{
  const x=plots[key],b=base(floor);
  if(x===undefined)return [];
  if(!floor)return [[x-2,b-1,'door'],[x-2,b-3,'gift'],[x+3,b-1,'door'],[x+3,b-3,'gift']];
  return [...[b+2,b+1,b,b-1].map(y=>[x+4,y,'ladder']),
    [x+3,b-1,'door'],[x+3,b-3,'gift'],[x-2,b-1,'gift'],[x-2,b-2,'gift'],[x-2,b-3,'gift']];
};
// The blocks a friend asks for: the roof, or the floor they need to stand on.
export const roofOf=(key,floor)=>[-1,0,1,2].map(d=>[plots[key]+d,base(floor)-3]);
export const floorOf=(key,floor)=>floor?[-2,-1,0,1,2,3].map(d=>[plots[key]+d,base(floor)]):[];
const plant=id=>id==='plant'||id==='bud'||id==='bloom';
export const extras={
  mommyFound:{id:'plant',test:plant,step:'Put a plant inside, on the grass. Plants need light and water. Tap the cloud for rain!'},
  graceFound:{id:'glass',test:id=>id==='glass',step:'Put a glass block in the roof. It lets the sun in!'},
  daddyFound:{id:'wheel',test:id=>id==='wheel',step:'Put a wheel inside the house.'},
  penelopeFound:{id:'hive',test:id=>id==='hive',step:'Hang the beehive in the house. Flowers near it make honey!'},
  gramaFound:{id:'bed',test:id=>id==='bed',step:'Put a bed inside.'},
  banjoFound:{id:'starry',test:id=>id==='starry',step:'Put a star brick in the roof.'},
  piperFound:{id:'lamp',test:isLight,step:'Hang a lantern inside. Any color!'}
};
// Once the house is just right, friends ask for things to go around it.
export const favors={
  garden:{parts:['plant','plant','plant'],count:n=>n.plants,ask:' would love a flower garden!',step:'Put 3 plants on the grass near the house. Rain helps them grow!'},
  lights:{parts:['lamp','lamp'],count:n=>n.lamps,ask:' wants party lights!',step:'Hang 2 lanterns near each other. A string of little lights joins them!'},
  pond:{parts:['spring'],count:n=>n.water>=6?1:0,ask:' wants a pond for ducks!',step:'Dig a hole 3 wide and 2 deep near the house. Tap the cloud to fill it!'},
  bridge:{parts:['bridge'],count:n=>n.bridge>=3?1:0,ask:' wants a rope bridge!',step:'Dig a hole 3 wide near the house. Put a rope bridge across the top!'},
  magic:{parts:['door','glass','lamp'],count:n=>n.gates?3:n.glass?2:1,ask:' dreams of a magic doorway!',step:'Put glass right above a door. Then hang a lantern next to it!'},
  tree:{parts:['plant'],count:n=>n.trees,ask:' wants the tallest tree on the hill!',step:'Make a pond. Put a plant on the grass beside it, and watch it grow!'}
};
export const askList={
  mommyFound:['garden','lights'],daddyFound:['bridge','magic'],graceFound:['pond','magic'],penelopeFound:['lights','garden'],
  gramaFound:['pond','tree'],banjoFound:['bridge','tree'],piperFound:['magic','lights']
};
// What stands around a house, on the hill and in the ground under it.
export function around({tiles,built,flowers={}},house,water=new Set(),gates=[]){
  const n={plants:0,lamps:0,water:0,bridge:0,glass:0,gates:0,trees:0},reach=9;
  for(let y=0;y<=SURFACE+5;y++)for(let x=house.x-reach;x<=house.x+reach;x++){
    const id=at(tiles,x,y),k=y*WIDTH+wrapX(x);
    if(water.has(k)&&!solid(id))n.water++;
    if(!built[k])continue;
    if(plant(id)){n.plants++;if(isTree(flowers[k]?.[2])&&flowers[k][0]>=3)n.trees=1;}
    else if(isLight(id))n.lamps++;
    else if(id in n)n[id]++;
  }
  const far=x=>{const d=Math.abs(x-wrapX(house.x));return Math.min(d,WIDTH-d);};
  n.gates=gates.filter(g=>g.y<=SURFACE&&far(g.x)<=reach).length;
  return n;
}
// Plants need the ground, so upstairs Mom asks for a sunny window instead.
export const extraOf=(key,upstairs)=>key==='mommyFound'&&upstairs?{...extras.graceFound,step:'Put a glass block in the roof or the wall, for a sunny window!'}:extras[key];
export function hasExtra(tiles,house,key){
  const {test}=extraOf(key,house.y!==SURFACE-1);
  for(let y=house.top;y<=house.y;y++)for(let x=house.room[0]-1;x<=house.room[1]+1;x++)if(test(at(tiles,x,y)))return true;
  return false;
}


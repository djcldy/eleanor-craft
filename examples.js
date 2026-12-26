// Ready-made scenes for the build world, one for each group of mechanics.
// Each is a list of blocks measured from the left end of a clear stretch of
// grass. Row 0 stands on the grass, -1 is one block up, and 1 is dug into it.
export const exampleWide=24;
const list=paint=>{const out=[];const put=(x,y,id)=>out.push([x,y,id]);
  paint(put,(a,b,c,d,id)=>{for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)put(x,y,id);});return out;};
const house=(box,a,wall,wide=7,up=0)=>{box(a,-3-up,a+wide,-3-up,wall);box(a,-2-up,a,-up,wall);box(a+wide,-2-up,a+wide,-up,wall);};
export const examples=[
  {name:'Bridges',say:'Bridges take after what they join. Swap a tower and watch!',blocks:list((put,box)=>{
    const pair=(a,wall,other)=>{box(a,-2,a,0,wall);box(a+5,-2,a+5,0,other||wall);box(a+1,-2,a+4,-2,'bridge');};
    pair(0,'stone');pair(6,'wood');pair(12,'glass');pair(18,'brick');put(17,-3,'lamp');put(6,-3,'bloom');
    box(5,-6,5,-3,'stone');box(11,-6,11,-3,'wood');box(6,-6,10,-6,'bridge');
  })},
  {name:'Rooms',say:'A room becomes what you put inside it.',blocks:list((put,box)=>{
    for(const [i,wall] of ['stone','wood','brick'].entries()){house(box,i*7,wall,7);house(box,i*7,wall==='wood'?'stone':'wood',7,4);}
    box(0,-4,21,-4,'wood');
    put(3,0,'hive');put(10,0,'wheel');put(16,0,'plant');put(18,0,'bloom');put(3,-4-1,'bed');put(5,-5,'lamp');put(11,-5,'lampPink');put(17,-5,'plant');put(19,-5,'plant');
  })},
  {name:'Floating',say:'Nothing just hangs in the air. Take a block away and see!',blocks:list((put,box)=>{
    box(0,-4,2,-4,'wood');box(5,-4,7,-4,'stone');put(10,0,'bed');box(12,-5,14,-5,'bridge');
    box(17,-6,19,-6,'glass');box(21,-7,23,-7,'bridge');put(9,-7,'ladder');put(9,-6,'ladder');
  })},
  {name:'Water',say:'Water runs down, fills pools and turns wheels.',blocks:list((put,box)=>{
    box(0,-6,3,-6,'stone');put(2,-5,'waterfall');box(1,1,8,2,null);put(5,0,'wheel');
    box(11,-4,11,0,'glass');box(12,1,18,3,null);put(14,3,'spring');put(16,-4,'waterfall');box(15,-5,17,-5,'stone');box(19,-4,19,0,'glass');put(21,0,'plant');put(22,0,'bloom');
  })},
  {name:'Wind',say:'Stand on a fan and hold jump to fly!',blocks:list((put,box)=>{
    put(3,0,'fan');for(let i=1;i<7;i++){put(1,-i,i%2?'glass':'stone');put(5,-i,['lamp','lampPink','lampBlue','lampGreen','lampPurple','lamp'][i-1]);}
    box(1,0,1,0,'stone');box(5,0,5,0,'stone');put(11,0,'fan');put(10,0,'plant');put(12,0,'bloom');put(17,0,'fan');put(16,-3,'wheel');put(18,-3,'wheel');box(16,-2,16,0,'wood');box(18,-2,18,0,'wood');
  })},
  {name:'Garden',say:'Plants grow by their light, water and neighbors.',blocks:list((put,box)=>{
    box(1,1,4,2,null);put(2,2,'spring');put(0,0,'plant');put(5,0,'plant');put(8,0,'stone');put(9,0,'plant');
    put(12,0,'plant');put(13,0,'lampGreen');put(15,0,'plant');put(16,0,'lampPink');
    box(18,-3,23,-3,'glass');box(18,-2,18,0,'glass');box(23,-2,23,0,'glass');put(20,0,'plant');put(21,0,'plant');
  })}
];
// The nearest clear stretch of grass, so an example never lands on her own build.
export function clearSpot(tiles,built,from,wide,ground,width){
  const at=x=>((x%width)+width)%width;
  const free=c=>{
    if(tiles[ground][c]!=='grass'||built[ground*width+c])return false;
    for(let y=0;y<ground;y++)if(tiles[y][c]!==null)return false;
    return true;
  };
  for(let d=0;d<=width/2;d++)for(const side of d?[1,-1]:[1]){
    const a=Math.floor(from)+d*side;
    let ok=true;
    for(let i=-1;i<=wide&&ok;i++)ok=free(at(a+i));
    if(ok)return a;
  }
  return null;
}

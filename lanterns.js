import {WIDTH,wrapX,solid,isLight} from './world.js?v=play188';

// Lanterns take their shape from where they hang. Nothing here is saved.
const longestChain=6,longestString=7;
export function planLanterns({tiles,built},water=new Set()){
  const at=(x,y)=>tiles[y]?.[wrapX(x)]??null,lit=(x,y)=>isLight(at(x,y));
  const lamps=new Map(),strings=[];
  for(let y=1;y<tiles.length;y++)for(let x=0;x<WIDTH;x++){
    if(!lit(x,y))continue;
    const links={left:lit(x-1,y),right:lit(x+1,y),up:lit(x,y-1),down:lit(x,y+1)};
    const joined=links.left||links.right||links.up||links.down;
    let drop=0;
    while(drop<longestChain&&y-drop>0&&at(x,y-1-drop)===null)drop++;
    const roof=solid(at(x,y-1-drop));
    const wall=solid(at(x-1,y))?-1:solid(at(x+1,y))?1:0;
    const style=joined?'cluster':solid(at(x,y+1))?'post':wall?'wall':roof?'hang':
      water.has((y+1)*WIDTH+x)?'float':'sky';
    lamps.set(y*WIDTH+x,{x,y,id:at(x,y),style,links,wall,drop:roof?drop:null});
  }
  // One chain holds a whole chandelier, near the middle of its top row.
  for(const c of lamps.values())if(c.style==='cluster'){
    let left=0,right=0;
    if(!c.links.up){
      while(left<WIDTH&&lit(c.x-left-1,c.y)&&!lit(c.x-left-1,c.y-1))left++;
      while(right<WIDTH&&lit(c.x+right+1,c.y)&&!lit(c.x+right+1,c.y-1))right++;
    }
    c.chain=!c.links.up&&c.drop!==null&&left===Math.floor((left+right)/2);
  }
  // Two lanterns Eleanor hung near each other get a string of little lights.
  for(const [k,c] of lamps){
    if(!built[k]||c.links.right)continue;
    next:for(let d=2;d<=longestString;d++)for(const e of [0,-1,1,-2,2]){
      const other=(c.y+e)*WIDTH+wrapX(c.x+d);
      if(!lamps.has(other)||!built[other])continue;
      let clear=true;
      for(let i=1;i<d&&clear;i++){
        const r=Math.floor(c.y+.5+e*i/d);
        if(at(c.x+i,r)!==null)clear=false;
      }
      if(clear)strings.push({x:c.x,y:c.y,dx:d,dy:e,from:c.id,to:lamps.get(other).id});
      break next;
    }
  }
  return {lamps,strings};
}

// Colors of light add up, so they stay bright and vivid where they meet.
export function blend(parts){
  if(parts.length<2)return parts[0]?.[0]||'#ffffff';
  const sum=[0,0,0];
  for(const [hex,w] of parts)for(let i=0;i<3;i++)sum[i]+=parseInt(hex.slice(1+i*2,3+i*2),16)*w;
  const total=parts.reduce((n,[,w])=>n+w,0),main=Math.max(...parts.map(([,w])=>w))/total;
  const grey=Math.min(...sum)*.6*Math.min(1,(1-main)*2);
  for(let i=0;i<3;i++)sum[i]-=grey;
  const top=Math.max(...sum)||1;
  return '#'+sum.map(v=>Math.round(v/top*255).toString(16).padStart(2,'0')).join('');
}

import {WIDTH,HEIGHT,liftColumn,wrapX,solid} from './world.js?v=play190';

// Nothing just hangs in the air. What Eleanor leaves floating finds its own
// support in what is around it: legs to a floor below, ropes from a ceiling
// above, and balloons where there is neither. It is only a picture, so
// nothing falls down and nothing gets in her way.
export const legReach=8,ropeReach=10;
const at=(tiles,x,y)=>tiles[y]?.[wrapX(x)]??null;
const rocky=new Set(['stone','brick','rose','reef','gem','deep']);
export function planSupports({tiles,built}){
  const posts=[],ties=[],ropes=[],balloons=[],braces=[],done=new Set();
  const mine=(x,y)=>{const id=at(tiles,x,y);return !!built[y*WIDTH+wrapX(x)]&&(solid(id)||id==='bed');};
  // Rows of clear air until something solid, or null when it is too far or something is in the way.
  const clear=(x,y,step,reach)=>{
    if(wrapX(x)===liftColumn)return null;
    for(let d=1;d<=reach+1;d++){
      const r=y+step*d;
      if(r<0||r>=HEIGHT)return null;
      const id=at(tiles,x,r);
      if(solid(id))return d-1||null;
      if(id!==null)return null;
    }
    return null;
  };
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
    const id=tiles[y][x],k=y*WIDTH+x;
    if(id==='bridge'){
      for(const side of [-1,1]){
        const next=at(tiles,x+side,y);
        if(next==='bridge'||next==='ladder'||solid(next))continue;
        const spot=side<0?.09:.92,down=clear(x,y,1,legReach),up=down?null:clear(x,y,-1,ropeReach);
        if(down)posts.push({x,y:y+1,tall:down,spot,kind:'timber',thin:true});
        else if(up)ropes.push({x,y:y-up,tall:up+.45,spot});
        else balloons.push({x,y,spot,lift:.55,n:1});
      }
      continue;
    }
    if(id==='ladder'){
      if(at(tiles,x,y-1)==='ladder')continue;
      let foot=y,held=solid(at(tiles,x,y-1));
      for(;;foot++){
        for(const d of [-1,1]){const next=at(tiles,x+d,foot);held||=solid(next)||next==='bridge';}
        if(at(tiles,x,foot+1)!=='ladder')break;
      }
      if(held||solid(at(tiles,x,foot+1))||at(tiles,x-1,y)==='ladder')continue;
      const up=clear(x,y,-1,ropeReach);
      if(up)for(const spot of [.27,.77])ropes.push({x,y:y-up,tall:up,spot});
      else balloons.push({x,y,spot:.5,lift:0,n:2});
      continue;
    }
    if(done.has(k)||!mine(x,y))continue;
    // One piece: every block of hers that touches another.
    const cells=[],queue=[[x,y]];
    let held=false;
    done.add(k);
    while(queue.length){
      const [cx,cy]=queue.pop();
      cells.push([cx,cy]);
      if(cy+1>=HEIGHT)held=true;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=cx+dx,ny=cy+dy;
        if(mine(nx,ny)){
          const key=ny*WIDTH+wrapX(nx);
          if(!done.has(key)){done.add(key);queue.push([nx,ny]);}
        }else if(solid(at(tiles,nx,ny)))held=true;
      }
    }
    if(held){
      // A shelf with a free end gets a bracket under it, against the wall it grows from.
      for(const [cx,cy] of cells)for(const side of [-1,1]){
        if(mine(cx+side,cy)||!solid(at(tiles,cx+side,cy))||!mine(cx-side,cy))continue;
        let end=2;
        while(end<9&&mine(cx-side*end,cy))end++;
        if(solid(at(tiles,cx-side*end,cy)))continue;
        const free=[[0,1],[-side,1],[0,2]].every(([dx,dy])=>at(tiles,cx+dx,cy+dy)===null);
        if(free&&[1,2].every(dy=>solid(at(tiles,cx+side,cy+dy))))braces.push({x:cx,y:cy+1,side,kind:rocky.has(at(tiles,cx,cy))?'stone':'timber'});
      }
      continue;
    }
    // The open edges of the piece: the bottoms can stand, the tops can hang.
    const edge=(dy,reach)=>{
      const row=cells.filter(([cx,cy])=>at(tiles,cx,cy+dy)===null).sort((a,b)=>a[1]-b[1]||a[0]-b[0]),runs=[];
      for(const c of row){const last=runs.at(-1)?.at(-1);if(last&&last[1]===c[1]&&c[0]-last[0]===1)runs.at(-1).push(c);else runs.push([c]);}
      // Both ends of a run, and one in between for every four blocks, wherever there is something to reach.
      return runs.map(all=>{
        const run=all.filter(([cx,cy])=>clear(cx,cy,dy,reach));
        if(!run.length)return [];
        const n=run.length<2?1:Math.max(2,Math.ceil(run.length/4)+1);
        return Array.from({length:n},(_,i)=>({cell:run[n<2?0:Math.round(i*(run.length-1)/(n-1))],first:!i,lone:n<2}));
      });
    };
    let stands=false;
    for(const run of edge(1,legReach)){
      let before=null;
      for(const {cell:[cx,cy],first,lone} of run){
        const tall=clear(cx,cy,1,legReach);
        stands=true;
        const kind=rocky.has(at(tiles,cx,cy))?'stone':'timber';
        const post={x:cx,y:cy+1,tall,spot:lone?.5:first?.25:.75,kind};
        posts.push(post);
        if(before&&Math.min(before.tall,tall)>1)ties.push({x:before.x,y:cy+1,from:before.spot,to:cx-before.x+post.spot,tall:Math.min(before.tall,tall,3),kind});
        before=post;
      }
    }
    if(stands)continue;
    let hangs=false;
    for(const run of edge(-1,ropeReach))for(const {cell:[cx,cy],first,lone} of run){
      const tall=clear(cx,cy,-1,ropeReach);
      hangs=true;
      ropes.push({x:cx,y:cy-tall,tall,spot:lone?.5:first?.25:.75,chain:rocky.has(at(tiles,cx,cy))});
    }
    if(hangs)continue;
    const high=Math.min(...cells.map(c=>c[1])),tops=cells.filter(c=>c[1]===high).sort((a,b)=>a[0]-b[0]),mid=tops[Math.floor((tops.length-1)/2)];
    balloons.push({x:mid[0],y:high,spot:tops.length%2?.5:1,lift:0,n:Math.max(2,Math.min(6,Math.ceil(cells.length/2)+1))});
  }
  return {posts,ties,ropes,balloons,braces};
}

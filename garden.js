import {WIDTH,HEIGHT,SURFACE,wrapX,solid,isTree} from './world.js?v=play185';
import {lampAt,chance} from './wild.js?v=play185';
import {mix} from './models.js?v=play185';

// What a plant becomes depends on where it lives. How tall it gets depends on
// light, water, soil and headroom. A thirsty or dark plant droops but never dies.
export const flowers={
  sunflower:{name:'Sunflower',hint:'Sunflowers love open sky and yellow light.'},
  palm:{name:'Fern palm',hint:'Green light grows fern palms.'},
  peony:{name:'Peony tree',hint:'Pink light grows peony trees.'},
  moonbell:{name:'Moonbell',hint:'Purple light grows moonbells that shine softly.'},
  crystal:{name:'Crystal lily',hint:'Blue light, or opal underneath, grows crystal lilies.'},
  kelp:{name:'Water lily',hint:'Put a plant under water and it climbs to the top.'},
  cypress:{name:'Cypress',hint:'Plant beside a pond, under the open sky, for a towering cypress.'},
  cedar:{name:'Cedar',hint:'Plant on the hill with a stone block beside it for a great wide cedar.'}
};
export const flowerKinds=Object.keys(flowers);
export const giantHeight=3.4;
export const isPlant=id=>id==='plant'||id==='bud'||id==='bloom';
const byLight={lamp:'sunflower',lampGreen:'palm',wheel:'palm',lampPink:'peony',lampPurple:'moonbell',starry:'moonbell',lampBlue:'crystal',mushroom:'crystal'};
// Moon bricks weigh less, so stems on them stretch further.
const richness={dirt:1,grass:1,moon:1.25,leaves:.85,opal:.85,rose:.85,stone:.5};
const stageCap={plant:1.7,bud:2.8,bloom:6},treeCap={plant:2.8,bud:5.5,bloom:10.6};

export function plantNeeds(world,{light,sources,soil,water,raining=false,damp=0,now=null},x,y){
  const {tiles}=world,k=y*WIDTH+x,below=tiles[y+1]?.[x],id=tiles[y][x],afloat=water.has(k)||water.has(k-WIDTH);
  const at=(i,j)=>tiles[j]?.[wrapX(i)];
  let room=0,sky=y<SURFACE;
  for(let j=y;j>=0&&room<12&&!solid(tiles[j][x]);j--)room++;
  for(let j=y;j>=0&&sky;j--)if(solid(tiles[j][x])&&tiles[j][x]!=='glass')sky=false;
  // Under a glass roof it stays warm and damp, like a greenhouse.
  let cover=y-1;
  while(cover>=0&&y-cover<9&&!solid(tiles[cover][x]))cover--;
  const greenhouse=cover>=0&&y-cover<9&&tiles[cover][x]==='glass';
  if(greenhouse)damp=Math.max(damp,.75);
  // A water lily stops at the surface.
  if(afloat){let deep=1;while(water.has(k-deep*WIDTH))deep++;room=Math.min(room,deep-.15);}
  const glow=light[y][x],sun=sky?(world.night?.42:1):y<SURFACE?.6:0;
  const lit=Math.min(1,Math.max(sun,glow*1.15));
  const wet=afloat||soil.has(k+WIDTH)||[-1,1].some(d=>water.has(y*WIDTH+wrapX(x+d))||water.has((y+1)*WIDTH+wrapX(x+d)))||(raining&&sky);
  let near=0,bees=false;
  for(let d=-5;d<=5;d++)for(let j=y-4;j<=y+2;j++){
    const other=at(x+d,j);
    if(other==='hive')bees=true;
    if(d&&Math.abs(d)<3&&j===y&&isPlant(other))near++;
  }
  const ground=richness[below]??.4,source=sources[k]>=0?lampAt(world,sources[k]):null;
  // Only plants Eleanor puts there become trees; wildflowers stay flowers.
  // A cypress starts on the bank of a pond. Once it has taken root it stays
  // one, even if the pond is drained.
  const outside=sky&&!greenhouse&&!!world.built?.[k]&&(below==='grass'||below==='dirt');
  const bank=outside&&[-2,-1,1,2].some(d=>water.has((y+1)*WIDTH+wrapX(x+d))||water.has(y*WIDTH+wrapX(x+d)));
  // A cedar is a mountain tree: it wants a stone block Eleanor put beside it.
  const rocky=outside&&[-2,-1,1,2].some(d=>at(x+d,y)==='stone'&&world.built[y*WIDTH+wrapX(x+d)]);
  const grown=!afloat&&outside&&(isTree(now)?now:bank?'cypress':rocky?'cedar':null);
  const kind=grown?grown:afloat?'kelp':below==='opal'?'crystal':glow>.2&&byLight[source]&&!(sky&&!world.night&&source==='lamp')?byLight[source]:'sunflower';
  // Growth multiplies, so every need matters.
  const vigor=lit<.15?0:lit*(.22+.78*(wet?1:damp))*ground*(bees?1.2:1)*(greenhouse?1.3:1)*(near>2&&!isTree(kind)?.8:1);
  const tree=isTree(kind),full=tree?room:Math.min(room,7);
  // Trees keep their height through the night, and cedars hardly mind dry soil.
  const hardy=Math.max(.42,(.22+.78*(wet?1:kind==='cedar'?Math.max(.75,damp):damp))*ground);
  const target=Math.max(.35,Math.min(afloat?full:full-.2,(tree?treeCap:stageCap)[id]??1.7,.45+(tree?10.4:afloat?6:5.4)*(tree?hardy:vigor)));
  // Leaves reach for the brighter side.
  const side=d=>solid(at(x+d,y))?0:light[y][wrapX(x+d)];
  const lean=tree?0:sky&&!world.night?.12:Math.max(-1,Math.min(1,(side(1)+side(2)-side(-1)-side(-2))*3.2));
  const weakest=[['light',lit],['water',wet?1:damp],['soil',Math.min(1,ground)],['room',Math.min(1,room/5)]].sort((a,b)=>a[1]-b[1])[0];
  return {kind,target,lean,lit,wet,soil:Math.min(1,ground),room:Math.min(1,room/5),bees,greenhouse,vigor,weakest:weakest[1]<.75?weakest[0]:null};
}
export function createFlower(id,fresh=false){
  return {h:fresh?.2:{plant:.8,bud:1.2,bloom:1.6}[id]??.8,kind:null,wet:0,lean:0,wilt:0,rustle:0};
}
// One step of life. A new light color makes a plant fold up and start again.
export function growFlower(f,needs,dt){
  f.wet=needs.wet?1:Math.max(0,f.wet-dt/75);
  f.kind??=needs.kind;
  f.lean+=(needs.lean-f.lean)*Math.min(1,dt*.5);
  f.wilt+=((needs.vigor<.12?1:0)-f.wilt)*Math.min(1,dt*.35);
  if(f.kind!==needs.kind&&needs.lit>.15){
    f.h=Math.max(.3,f.h-dt*1.5);
    if(f.h>.3)return false;
    f.kind=needs.kind;
    return true;
  }
  if(f.h<needs.target)f.h=Math.min(needs.target,f.h+dt*(.02+.075*needs.vigor)*(isTree(needs.kind)?1.8:1));
  else if(f.h>needs.target+.05)f.h=Math.max(needs.target,f.h-dt*(f.h>needs.target+1?1:.02));
  return false;
}

const tones={
  sunflower:{stem:['#2f7d4f','#58b866'],leaf:['#2f8f58','#6fcf6f'],bloom:['#e88a1e','#ffc93c','#ffe98a'],core:['#5a2c1c','#8a4a28']},
  palm:{stem:['#6b4a3a','#a9764e'],leaf:['#17755a','#3fc58a'],bloom:['#2fae78','#6fe39a','#c8ffb0'],core:['#e0653a','#ffb05c']},
  peony:{stem:['#6a3a55','#a55f7c'],leaf:['#3a8a5c','#7fd18a'],bloom:['#d63f86','#ff86bd','#ffd3e6'],core:['#ffb93c','#fff0a8']},
  moonbell:{stem:['#3d3a86','#6f6cc8'],leaf:['#4a4aa0','#8f8cf0'],bloom:['#7a45d0','#b98cff','#ecdcff'],core:['#ffe27a','#fffbd6']},
  crystal:{stem:['#2a6fa8','#59b6e6'],leaf:['#2f7fc0','#7fdcff'],bloom:['#3f7fe8','#8fe4ff','#f0ffff'],core:['#b8f4ff','#ffffff']},
  kelp:{stem:['#157a6a','#35b98f'],leaf:['#178a72','#58d9a0'],bloom:['#f07fb4','#ffc0da','#fff2f6'],core:['#ffc53c','#fff0a0']},
  cypress:{stem:['#5d3a48','#96606a'],leaf:['#1d5f5c','#2f8a6e'],bloom:['#174a50','#5fbf8c','#a5e3a4'],core:['#c98a5a','#ffd9a0']},
  cedar:{stem:['#5a3340','#a4664f'],leaf:['#20586a','#33807f'],bloom:['#1a4560','#57a894','#a9dcb4'],core:['#b5704a','#f3c187']}
};
// Draws one plant as flat facets, in tiles, with its foot at 0,0.
export function sculptFlower(kind,id,{h=1,lean=0,wilt=0,sway=0,t=0,seed=.5,open=1}){
  const out=[],skin=tones[kind],size=Math.min(1,.45+h*.16);
  const put=(color,...points)=>out.push([points,wilt>.02?mix(color,'#7a6a90',wilt*.55):color]);
  const spine=p=>[lean*.42*h*p**1.7+sway*h*.09*p*p+wilt*.4*p**3,-h*p*(1-wilt*.3*p*p)];
  const leaf=(x,y,length,angle,wide=.3)=>{
    const [c,s]=[Math.cos(angle),Math.sin(angle)],tip=[x+c*length,y+s*length],mid=[x+c*length*.45,y+s*length*.45],w=length*wide;
    put(skin.leaf[1],[x,y],[mid[0]+s*w,mid[1]-c*w],tip);
    put(skin.leaf[0],[x,y],tip,[mid[0]-s*w*.8,mid[1]+c*w*.8]);
  };
  const petals=(x,y,r,count,turn=0,squash=1)=>{
    for(let i=0;i<count;i++){
      const a=turn+i/count*Math.PI*2,b=Math.PI/count*.95,p=(q,k)=>[x+Math.cos(q)*r*k,y+Math.sin(q)*r*k*squash];
      const shade=skin.bloom[Math.max(0,Math.min(2,Math.round(1-Math.cos(a-3.9)*-1.1)))];
      put(shade,p(a-b,.42),p(a,1),p(a+b,.42),[x,y]);
    }
  };
  if(kind==='cypress'){
    // A tall flame of layered tufts: bright on the sunny side, deep on the other.
    const wide=Math.min(.66,.15+h*.066),foot=Math.min(.34,h*.09),rows=Math.max(3,Math.ceil(h*1.5));
    put('#7a4a5c',[-.2,0],[-.1,-.07],[.1,-.08],[.22,0]);
    put(skin.stem[1],[-.07,0],[0,0],[0,-foot-.2],[-.05,-foot-.2]);put(skin.stem[0],[0,0],[.08,0],[.05,-foot-.2],[0,-foot-.2]);
    const line=p=>[sway*h*.022*p*p+wilt*.35*p**3,-foot-(h-foot)*p];
    const girth=p=>wide*Math.min(1,(p+.05)/.2)**.7*(1-p)**.58;
    for(let i=0;i<rows;i++){
      const a=i/rows,b=(i+1)/rows,[x0,y0]=line(a),[x1,y1]=line(b),g0=girth(a)*(1.02+.14*chance(i,seed*31)),g1=i===rows-1?0:girth(b)*.86,mid=(chance(i,seed*17)-.5)*g0*.5;
      put(skin.leaf[1],[x0-g0,y0],[x0+mid,y0+.05],[x1+mid*.6,y1],[x1-g1,y1]);
      put(skin.leaf[0],[x0+mid,y0+.05],[x0+g0,y0],[x1+g1,y1],[x1+mid*.6,y1]);
      put(skin.bloom[1],[x0-g0,y0],[x0-g0*.28,y0+.02],[x1-g1*.95,y1]);
      put(skin.bloom[0],[x0+g0,y0],[x0+g0*.42,y0+.03],[x1+g1*.9,y1]);
      if(i%2===0)put(skin.bloom[2],[x0-g0*.92,y0],[x0-g0*.6,y0],[x0-g0*.72,y0-(y0-y1)*.55]);
      if(id==='bloom'&&i&&i<rows-1&&chance(i,seed*53)>.45){const cx=x0+(chance(i,seed*71)-.5)*g0*1.1,cy=(y0+y1)/2;put(skin.core[0],[cx-.05,cy],[cx,cy-.06],[cx+.05,cy],[cx,cy+.06]);put(skin.core[1],[cx-.05,cy],[cx,cy-.06],[cx,cy]);}
    }
    return out;
  }
  if(kind==='cedar'){
    // A thick trunk with wide, flat shelves of needles, one above the other.
    const wide=Math.min(1.75,.3+h*.17),thick=Math.min(.24,.05+h*.02),rows=Math.max(2,Math.round(h*1.15));
    const line=p=>sway*h*.012*p*p+wilt*.3*p**3;
    put('#6b4054',[-.12-thick*1.6,0],[-thick,-.16],[thick,-.16],[.14+thick*1.6,0]);
    put(skin.stem[1],[-thick,0],[0,0],[line(1),-h*.9],[line(1)-thick*.3,-h*.9]);
    put(skin.stem[0],[0,0],[thick,0],[line(1)+thick*.3,-h*.9],[line(1),-h*.9]);
    for(let i=0;i<rows;i++){
      const q=rows>1?i/(rows-1):1,p=.24+.7*q,y=-h*p,x=line(p),deep=Math.min(.86,h*.17)*(1-.22*q);
      const half=wide*(1-.74*q**1.3),l=half*(.86+.28*chance(i,seed*31)),r=half*(.86+.28*chance(i,seed*43)),mid=(chance(i,seed*17)-.5)*half*.4;
      put(skin.bloom[0],[x-l,y],[x+r,y],[x+r*.62,y+deep*.2],[x-l*.66,y+deep*.2]);
      put(skin.leaf[1],[x-l,y],[x-l*.52,y-deep*.62],[x+mid,y-deep],[x+mid*.5,y]);
      put(skin.leaf[0],[x+mid*.5,y],[x+mid,y-deep],[x+r*.55,y-deep*.58],[x+r,y]);
      put(skin.bloom[1],[x-l,y],[x-l*.52,y-deep*.62],[x-l*.2,y-deep*.5],[x-l*.44,y-deep*.12]);
      put(skin.bloom[2],[x-l*.52,y-deep*.62],[x+mid,y-deep],[x+mid*.6-l*.12,y-deep*.7]);
      // Cones stand up on the shelves once it blooms.
      if(id==='bloom'&&i<rows-1&&chance(i,seed*53)>.35){const cx=x+(chance(i,seed*71)-.5)*half*1.2,cy=y-deep*.5;put(skin.core[0],[cx-.06,cy],[cx,cy-.18],[cx+.06,cy]);put(skin.core[1],[cx-.06,cy],[cx,cy-.18],[cx-.01,cy]);}
    }
    return out;
  }
  if(kind!=='kelp')put('#7a4a5c',[-.2,0],[-.1,-.07],[.1,-.08],[.22,0]);
  const steps=Math.max(2,Math.ceil(h*2.4)),thick=(kind==='palm'||kind==='peony'?.06:.035)+h*.011;
  const strands=kind==='kelp'?[-.24,0,.22]:[0];
  for(const [n,shift] of strands.entries()){
    const reach=n===1||strands.length===1?1:.6+.25*chance(n,seed*9);
    const at=p=>{const [x,y]=spine(p);return [x+shift+(kind==='kelp'?Math.sin(p*h*2.1+t*1.5+n*2)*.12*p:0),y*reach];};
    for(let i=0;i<steps;i++){
      const p=at(i/steps),q=at((i+1)/steps),w=thick*(1-.55*i/steps),v=thick*(1-.55*(i+1)/steps);
      put(skin.stem[1],[p[0]-w,p[1]],[p[0]+w*.2,p[1]],[q[0]+v*.2,q[1]],[q[0]-v,q[1]]);
      put(skin.stem[0],[p[0]+w*.2,p[1]],[p[0]+w,p[1]],[q[0]+v,q[1]],[q[0]+v*.2,q[1]]);
      if(kind==='palm'&&i<steps-1){if(i%2)leaf(q[0],q[1],.13,-.5,.4);continue;}
      if(i===0||i===steps-1&&steps>2)continue;
      const side=(i+n)%2?1:-1,long=(kind==='kelp'?.34:.3)*size*(1.15-.5*i/steps);
      leaf(p[0],p[1],long*(kind==='crystal'?1.2:1),side>0?-.45+wilt*.9+sway*.2:Math.PI+.45-wilt*.9+sway*.2,kind==='crystal'?.16:.3);
    }
  }
  if(id==='plant'||h<.45){
    const [x,y]=spine(1);
    if(kind==='palm')for(const a of [-2.6,-1.57,-.5])leaf(x,y,.32*size,a+sway*.2,.22);
    else if(kind!=='kelp'){leaf(x,y,.26*size,-1.1+wilt*1.4,.34);leaf(x,y,.26*size,-2.05-wilt*1.4,.34);}
    return out;
  }
  const budded=id==='bud',[x,y]=spine(1),r=(budded?.16:.34)*(.62+.42*size)*(1-.25*wilt);
  if(kind==='palm'){
    const fronds=budded?5:8;
    for(let i=0;i<fronds;i++){
      const a=-Math.PI*(.02+.96*i/(fronds-1)),long=(.4+.12*h)*(.85+.3*chance(i,seed*7)),dx=Math.cos(a),dy=Math.sin(a);
      let last=[x,y],w=.075*size;
      for(let j=1;j<=4;j++){
        const p=j/4,next=[x+dx*long*p,y+dy*long*p*.75+long*.62*p*p*(1+wilt)+sway*.06*p*(i%2?1:-1)],v=j===4?0:.11*size*(1-p*.6);
        put(skin.bloom[j%2],[last[0],last[1]-w],[next[0],next[1]-v],[next[0],next[1]+v*.4],[last[0],last[1]+w*.4]);
        put(skin.leaf[0],[last[0],last[1]+w*.4],[next[0],next[1]+v*.4],[next[0]-dx*.05,next[1]+v*1.5+.02]);
        last=next;w=v;
      }
    }
    if(!budded)for(const [a,b] of [[-.08,.08],[.07,.09],[0,.15]]){put(skin.core[1],[x+a-.06,y+b],[x+a,y+b-.06],[x+a,y+b+.06]);put(skin.core[0],[x+a+.06,y+b],[x+a,y+b-.06],[x+a,y+b+.06]);}
  }else if(kind==='moonbell'){
    // The tip arches over and bells hang along it.
    const side=lean<0?-1:1,bells=budded?2:Math.min(6,2+Math.floor(h));
    let last=[x,y];
    for(let i=1;i<=bells;i++){
      const p=i/bells,next=[x+side*p*(.3+.13*h),y-.2*size*Math.sin(p*2.6)+p*p*.22];
      put(skin.stem[1],[last[0],last[1]-.025],[next[0],next[1]-.02],[next[0],next[1]+.02],[last[0],last[1]+.025]);
      const swing=sway*.05+Math.sin(t*1.6+i)*.015,b=r*(.62+.2*(1-p)),bx=next[0],by=next[1]+.05,wide=b*(.55+.2*open);
      put(skin.bloom[2],[bx,by],[bx-b*.38,by+b*.35],[bx+swing,by+b*.5]);
      put(skin.bloom[1],[bx-b*.38,by+b*.35],[bx-wide+swing,by+b*1.15],[bx+swing,by+b*.95],[bx,by]);
      put(skin.bloom[0],[bx,by],[bx+b*.38,by+b*.35],[bx+wide+swing,by+b*1.15],[bx+swing,by+b*.95]);
      if(!budded)put(skin.core[1],[bx-.03+swing,by+b*1.05],[bx+.03+swing,by+b*1.05],[bx+swing,by+b*1.3]);
      last=next;
    }
  }else if(kind==='peony'){
    const heads=budded?[[0,0,1]]:h>2.2?[[-.34*size,.24,.8],[.36*size,.34,.75],[0,-.05,1.12]]:h>1.3?[[-.2,.16,.7],[.08,-.02,1]]:[[0,0,1]];
    for(const [a,b,k] of heads){
      const cx=x+a+sway*.03,cy=y+b;
      put(skin.stem[0],[x-.02,y+b+.22],[x+.03,y+b+.24],[cx+.02,cy],[cx-.02,cy]);
      if(budded){petals(cx,cy,r,5,.3,1.2);continue;}
      petals(cx,cy,r*k*1.08,7,seed+a,.86);petals(cx,cy-r*.08,r*k*.74,6,seed*2+a,.86);petals(cx,cy-r*.14,r*k*.42,5,seed*3,.86);
      put(skin.core[1],[cx-.035,cy-r*.12],[cx,cy-r*.12-.035],[cx+.035,cy-r*.12],[cx,cy-r*.12+.035]);
    }
  }else if(kind==='crystal'){
    const count=budded?3:7;
    for(let i=0;i<count;i++){
      const a=-Math.PI/2+(i-(count-1)/2)*(budded?.28:.42)*(.7+.3*open),long=r*(1.75-.35*Math.abs(i-(count-1)/2)/count*2),c=Math.cos(a),s=Math.sin(a),w=r*.24;
      const tip=[x+c*long,y+s*long],mx=x+c*long*.62,my=y+s*long*.62;
      put(skin.bloom[1],[x,y],[mx+s*w,my-c*w],tip);put(skin.bloom[i%2?0:1],[x,y],[mx-s*w,my+c*w],tip);
      put(skin.bloom[2],[mx+s*w,my-c*w],[mx+s*w*.2,my-c*w*.2],tip);
    }
    put(skin.core[1],[x-.05,y],[x,y-.06],[x+.05,y],[x,y+.05]);
  }else{
    const lily=kind==='kelp',cx=x+(lily?Math.sin(h*2.1+t*1.5+2)*.12:0),turn=lily?.2:.1*Math.sin(t*.5+seed*6);
    if(lily){put('#1d9a74',[cx-.42,y+.02],[cx-.2,y-.05],[cx+.25,y-.04],[cx+.44,y+.03],[cx,y+.1]);put('#5fe0a0',[cx-.42,y+.02],[cx-.2,y-.05],[cx+.25,y-.04],[cx,y+.02]);}
    const cy=y-(lily?.12:0),wide=budded?r*.9:r*(.55+.45*open)*(lily?.95:1.25);
    if(budded)petals(cx,cy,wide,5,turn,1.25);
    else {
      petals(cx,cy,wide,lily?8:12,turn,lily?.7:1);petals(cx,cy,wide*.76,lily?6:12,turn+.26,lily?.7:1);
      const q=r*(lily?.2:.5);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=a+Math.PI/4;put(skin.core[Math.cos(a-3.7)>0?1:0],[cx,cy],[cx+Math.cos(a)*q,cy+Math.sin(a)*q*(lily?.7:1)],[cx+Math.cos(b)*q,cy+Math.sin(b)*q*(lily?.7:1)]);}
    }
  }
  return out;
}

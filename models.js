// Small faceted 3D animals. Each one is a handful of tubes and flat fins,
// lit from the upper left, so it can turn around instead of flipping over.
// Units are tiles: x forward, y down, z toward the viewer.
export const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function sculpt(){
  const faces=[];
  const face=(points,color,out=null,lift=0)=>faces.push({points,color,out,lift});
  // A tube follows [x, y, height, depth, z] rings. Ends close to a point.
  function tube(rings,color,{belly=null,sides=7,up=false}={}){
    const ring=([x,y,a,b=a,z=0])=>Array.from({length:sides},(_,i)=>{
      const t=(i+.5)/sides*Math.PI*2;
      return up?[x+a*Math.cos(t),y,z+b*Math.sin(t)]:[x,y-a*Math.cos(t),z+b*Math.sin(t)];
    });
    const loops=rings.map(ring);
    for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){
      const k=(i+1)%sides,points=[loops[j-1][i],loops[j-1][k],loops[j][k],loops[j][i]];
      const axis=[0,1,4].map(n=>((rings[j-1][n]??0)+(rings[j][n]??0))/2);
      const low=-Math.cos((i+1)/sides*Math.PI*2)>.38;
      face(points,belly&&low?belly:color,axis);
    }
  }
  const ball=(x,y,z,a,b,c,color,options)=>tube([-1,-.72,0,.72,1].map(t=>[x+a*t,y,b*Math.sqrt(1-t*t)+.001,c*Math.sqrt(1-t*t)+.001,z]),color,options);
  const fin=(points,color,lift=0)=>face(points,color,null,lift);
  function eye(x,y,z,r=.035,color='#2a1838'){
    for(const side of [-1,1])for(const [size,ink,lift] of [[1,color,.05],[.38,'#fff8f0',.06]]){
      const q=r*size,ox=size<1?r*.35:0,oy=size<1?-r*.35:0;
      faces.push({points:[[x+ox-q,y+oy-q,side*z],[x+ox+q,y+oy-q,side*z],[x+ox+q,y+oy+q,side*z],[x+ox-q,y+oy+q,side*z]],color:ink,side,lift,flat:true});
    }
  }
  return {faces,tube,ball,fin,eye};
}
// kind: [width, height, feet on the ground?, frames, build(sculptor, swing -1..1, phase 0..1)]
const kinds={
  bunny:[1,1.05,true,4,({ball,tube,eye},w)=>{
    ball(-.12,-.25,0,.29,.22,.2,'#f4e6f2');ball(-.4,-.27,0,.1,.1,.1,'#ffffff');ball(.18,-.47,0,.17,.15,.15,'#fbf0f7');
    for(const z of [-.07,.07])tube([[.13,-.55,.04,.03,z],[.08-w*.03,-.78,.065,.035,z*1.3],[.03-w*.07,-.98,.005,.005,z*1.5]],z>0?'#f7d3e6':'#e9bfd8',{up:true,sides:5});
    ball(-.18+w*.05,-.06,.13,.15,.06,.06,'#e6d2e6');ball(-.18-w*.05,-.06,-.13,.15,.06,.06,'#d3bcd6');ball(.13,-.06,0,.07,.06,.12,'#f4e6f2');
    eye(.24,-.5,.145,.035);ball(.35,-.46,0,.03,.03,.03,'#ff8fb8');}],
  mouse:[.8,.5,true,4,({ball,tube,eye},w)=>{
    ball(-.04,-.15,0,.22,.14,.13,'#b9a4cf');ball(.2,-.17,0,.12,.09,.09,'#c9b6dc');
    for(const z of [-.09,.09])ball(.12,-.28,z,.02,.08,.07,'#ffb6cf');
    tube([[-.22,-.12,.02],[-.36,-.1+w*.03,.015],[-.4,-.22-w*.03,.004]],'#ff9fbe',{sides:4});eye(.24,-.2,.085,.022);ball(.32,-.16,0,.02,.02,.02,'#ff7da8');}],
  frog:[.8,.6,true,4,({ball,eye},w)=>{
    ball(-.03,-.17+w*.015,0,.25,.16,.2,'#55c878',{belly:'#dff5b0'});ball(.12,-.33,.1,.07,.07,.06,'#7fe093');ball(.12,-.33,-.1,.07,.07,.06,'#7fe093');
    for(const z of [-.2,.2]){ball(-.16,-.08,z,.14,.07,.06,'#3aa367');ball(.16,-.04,z*.8,.07,.04,.05,'#7fe093');}eye(.14,-.34,.165,.035);}],
  snail:[.8,.6,true,4,({ball,tube,eye},w)=>{
    tube([[-.32,-.03,.03],[-.05,-.07,.07,.09],[.18,-.09,.07,.08],[.29,-.2,.06,.06],[.33,-.24,.01]],'#ffd9a6');
    ball(-.06,-.27,0,.2,.2,.11,'#ff86a8',{sides:8});ball(-.05,-.27,.07,.11,.11,.07,'#ffc06b');
    for(const z of [-.05,.05])tube([[.28,-.22,.015,.015,z],[.34+w*.02,-.38,.02,.02,z*1.5]],'#f0b980',{up:true,sides:4});eye(.35,-.4,.08,.026);}],
  gecko:[1,.45,true,4,({ball,tube,eye},w)=>{
    tube([[-.45,-.05+w*.02,.01],[-.25,-.1,.05],[0,-.14,.09,.11],[.2,-.15,.06],[.32,-.17,.09,.1],[.45,-.14,.02]],'#3fd6a0',{belly:'#eaffc2'});
    for(const [x,s] of [[-.1,1],[.17,-1]])for(const z of [-.12,.12])ball(x+s*w*.05*Math.sign(z),-.04,z,.05,.04,.05,'#2ba983');eye(.34,-.21,.1,.028);}],
  beetle:[.7,.5,true,4,({ball,tube,fin,eye},w)=>{
    ball(-.05,-.17,0,.23,.15,.17,'#4a8dff',{sides:6});ball(.2,-.14,0,.1,.09,.1,'#5b4bb8');
    for(const [x,h] of [[-.16,.16],[-.02,.22],[.1,.13]])fin([[x-.05,-.28,0],[x+.06,-.28,0],[x+.01,-.28-h,0]],'#9ff0ff',.1);
    for(const x of [-.15,0,.13])for(const z of [-.16,.16])ball(x+w*.03*Math.sign(z),-.03,z,.03,.03,.04,'#332a70');eye(.25,-.16,.09,.025,'#e8ffff');}],
  bird:[.9,.8,true,4,({ball,tube,fin,eye},w)=>{
    ball(-.03,-.27,0,.2,.16,.14,'#5fb7ff',{belly:'#fff0d8'});ball(.14,-.45+w*.015,0,.12,.12,.11,'#7ecbff');tube([[.24,-.44,.035],[.36,-.42,.003]],'#ffb13d',{sides:4});
    fin([[-.15,-.32,0],[-.45,-.3+w*.02,.05],[-.43,-.2,-.05]],'#3d86dc');
    for(const z of [-.14,.14]){fin([[.04,-.34,z],[-.32,-.22,z],[-.06,-.16,z]],'#3d86dc',.06);ball(0,-.06,z*.5,.02,.07,.02,'#ffb13d');}eye(.19,-.48,.1,.028);}],
  flyer:[1.2,1.1,false,6,({ball,tube,fin,eye},w)=>{
    tube([[-.28,.02,.02],[-.05,0,.13,.12],[.15,-.03,.12,.11],[.27,-.05,.09,.09],[.34,-.05,.01]],'#5fb7ff',{belly:'#fff0d8'});tube([[.33,-.05,.03],[.44,-.03,.003]],'#ffb13d',{sides:4});
    fin([[-.2,0,0],[-.5,-.04,.09],[-.5,.02,-.09]],'#3d86dc');
    for(const z of [-1,1]){fin([[.14,-.04,z*.08],[-.12,-.03,z*.08],[-.12,-.24*w,z*.36],[.08,-.26*w,z*.36]],z>0?'#8fd4ff':'#3d86dc',z*.05);fin([[.08,-.26*w,z*.36],[-.12,-.24*w,z*.36],[-.14,-.5*w,z*.52]],'#3d86dc',z*.05);}eye(.26,-.08,.085,.025);}],
  butterfly:[.7,.7,false,6,({tube,fin},w,p,c=['#ff8fc8','#ffd166'])=>{
    const a=.35+.6*(w+1)/2;tube([[-.14,.04,.02],[0,0,.035],[.14,-.05,.02]],'#40264a',{sides:4});
    for(const z of [-1,1]){const y=-Math.sin(a)*.32,d=z*Math.cos(a)*.32;fin([[.08,-.02,0],[.22,y*1.15,d],[.02,y,d],[-.04,0,0]],c[0],z*.03);fin([[-.02,0,0],[-.04,y*.7,d*.8],[-.22,y*.65,d*.75],[-.12,.02,0]],c[1],z*.03);}}],
  moth:[.7,.7,false,6,(s,w,p)=>kinds.butterfly[4](s,w,p,['#fff0c2','#e0a95c'])],
  bat:[1.2,.9,false,6,({ball,tube,fin,eye},w)=>{
    ball(0,0,0,.13,.15,.12,'#6b4fa8');ball(.1,-.13,0,.11,.1,.1,'#7f61c2');for(const z of [-.06,.06])fin([[.04,-.19,z],[.15,-.19,z],[.08,-.34,z*1.6]],'#8f6fd8',.04);
    for(const z of [-1,1]){fin([[.08,-.05,z*.08],[-.1,.06,z*.08],[-.14,-.18*w,z*.34],[.06,-.24*w,z*.34]],z>0?'#8767cf':'#51398a',z*.05);fin([[.06,-.24*w,z*.34],[-.14,-.18*w,z*.34],[-.05,-.34*w+.05,z*.56]],'#51398a',z*.05);}eye(.16,-.15,.09,.026,'#ffe27a');}],
  sleeper:[.5,.7,false,1,({tube,ball,fin})=>{
    tube([[0,-.3,.03],[0,-.15,.1],[0,.08,.13],[0,.2,.02]],'#51398a',{up:true,sides:6});ball(0,.2,0,.09,.08,.09,'#7f61c2');for(const x of [-.05,.05])fin([[x-.03,.25,.05],[x+.03,.25,.05],[x*1.6,.36,.05]],'#8f6fd8',.05);}],
  duck:[1,.95,false,4,({ball,tube,fin,eye},w)=>{
    ball(-.06,.12,0,.36,.2,.24,'#ffd84a',{belly:'#f0b22e'});fin([[-.32,.08,0],[-.5,-.1-w*.02,.05],[-.36,.2,0]],'#ffd84a');ball(.2,-.2,0,.17,.16,.15,'#ffe26a');tube([[.32,-.18,.05,.08],[.47,-.15,.02,.05]],'#ff9440',{sides:5});
    for(const z of [-.23,.23])fin([[.12,.05,z],[-.3,-.04+w*.02,z],[-.1,.2,z]],'#f0b22e',.05);eye(.26,-.24,.14,.034);}],
  turtle:[1.4,.8,false,4,({ball,tube,fin,eye},w)=>{
    ball(-.05,0,0,.42,.24,.34,'#3f9d78',{belly:'#f4e2a4',sides:6});tube([[.33,.03,.08],[.5,-.03,.11,.1],[.64,-.02,.03]],'#8fdc8a');eye(.55,-.07,.09,.03);
    for(const z of [-1,1]){fin([[.24,.1,z*.24],[.02,.12,z*.26],[-.08,.2+w*.16,z*.58]],'#8fdc8a',z*.04);fin([[-.28,.1,z*.18],[-.4,.08,z*.12],[-.52,.16-w*.09,z*.32]],'#6fc47c',z*.04);}}],
  penguin:[1.5,1.6,false,4,({ball,tube,fin,eye},w)=>{
    tube([[0,.56,.48,.36],[0,.6,.62,.46],[0,.78,.4,.3]],'#e8fbff',{up:true,sides:6});
    tube([[0,.57,.18,.17],[0,.3,.25,.23],[0,-.05,.22,.2],[0,-.2,.16,.15]],'#33365e',{up:true,sides:8});ball(.09,.24,0,.2,.28,.18,'#fffaf0');ball(.02,-.3,0,.2,.18,.18,'#33365e');ball(.1,-.27,0,.13,.11,.14,'#fffaf0');
    tube([[.2,-.27,.04],[.35,-.24,.004]],'#ffa23e',{sides:4});for(const z of [-.24,.24])fin([[.02,-.05,z],[-.1,.32,z*1.4+w*.05],[.08,.1,z*1.1]],'#4a4f80',.05);eye(.14,-.34,.155,.03);}],
  seahorse:[.9,1.4,false,4,({tube,ball,fin,eye},w)=>{
    tube([[.06,.6,.02],[-.08,.56,.045],[-.12,.4,.07],[0,.18,.13],[.03,-.06,.16],[-.03,-.3,.1],[.02,-.42,.12],[.05,-.52,.03]],'#ff9d5c',{up:true,sides:6});tube([[.08,-.42,.06],[.32,-.36,.035],[.35,-.36,.01]],'#ffc27d',{sides:5});
    fin([[-.12,-.18,0],[-.36,-.08+w*.05,0],[-.1,.12,0]],'#ffe08a');fin([[-.02,-.5,0],[-.16,-.62,0],[-.1,-.36,0]],'#ffe08a');eye(.07,-.44,.125,.032);}],
  jelly:[1.3,1.6,false,6,({tube,fin,eye},w,p)=>{
    const q=1+w*.07;tube([[0,-.68,.05],[0,-.58,.28*q],[0,-.35,.42*q],[0,-.12,.44*q],[0,-.05,.36*q]],'#d6a4ff',{up:true,sides:9});eye(.13,-.24,.42,.034);
    for(let i=0;i<7;i++){const a=i/7*6.28,x=.27*Math.cos(a),z=.27*Math.sin(a),s=.07*Math.sin(p*6.28+i*1.7);fin([[x-.045,-.06,z],[x+.045,-.06,z],[x+s,.38+.2*(i%2),z]],i%2?'#ffc0ee':'#a873e6');}}],
  octopus:[1.9,1.5,false,4,({ball,tube,eye},w,p)=>{
    ball(0,-.25,0,.34,.36,.32,'#ff6f91',{sides:8});eye(.17,-.18,.3,.05);
    for(let i=0;i<8;i++){const a=(i+.5)/8*6.28,x=Math.cos(a),z=Math.sin(a),s=Math.sin(p*6.28+i)*.07;tube([[x*.16,0,.1,.09,z*.18],[x*.36,.24,.08,.07,z*.36],[x*.56,.4+s,.05,.05,z*.5],[x*.74,.36+s*2,.008,.008,z*.55]],i%2?'#ff6f91':'#e0507d',{sides:5,up:true});}}],
  dolphin:[3.9,1.9,false,6,({tube,fin,eye},w)=>{
    tube([[-1.55,.1+w*.16,.03],[-1.1,.02+w*.08,.13,.11],[-.5,-.08,.32,.27],[.2,-.1,.38,.32],[.85,-.04,.32,.28],[1.2,.03,.22,.2],[1.35,.09,.1,.1],[1.75,.13,.05,.06],[1.8,.13,.005]],'#5c9be0',{belly:'#f2f8ff',sides:8});
    fin([[.12,-.44,0],[-.42,-.8,0],[-.35,-.37,0]],'#4680c8');for(const z of [-1,1]){fin([[.6,.14,z*.24],[.25,.2,z*.25],[.1,.52,z*.56]],'#4680c8',z*.06);fin([[-1.45,.1+w*.16,0],[-1.85,.12+w*.25,z*.42],[-1.65,.12+w*.2,0]],'#4680c8',z*.02);}eye(1.13,-.03,.205,.045);}],
  narwhal:[6.2,2.4,false,6,({tube,fin,eye,ball},w)=>{
    tube([[-2.1,.1+w*.2,.05],[-1.5,.05+w*.1,.24,.2],[-.6,0,.58,.5],[.4,-.03,.66,.58],[1.1,.02,.55,.5],[1.5,.08,.36,.34],[1.72,.12,.05]],'#9aa6d8',{belly:'#f4f3ff',sides:9});
    tube([[1.6,.02,.06],[2.4,-.18,.04],[3.05,-.34,.004]],'#ffe6a0',{sides:4});for(const z of [-1,1]){fin([[.75,.36,z*.42],[.3,.42,z*.44],[.25,.86,z*.8]],'#7380ba',z*.08);fin([[-2,.1+w*.2,0],[-2.6,.1+w*.34,z*.65],[-2.25,.1+w*.24,0]],'#7380ba',z*.02);}
    for(const [x,y,z] of [[-.7,-.45,.33],[-.1,-.52,.4],[.45,-.45,.48]])for(const q of [-1,1])ball(x,y,z*q,.08,.05,.06,'#7380ba',{sides:4});eye(1.38,.05,.36,.06);}],
  whale:[11.4,5.6,false,6,({tube,fin,eye},w)=>{
    tube([[-4.6,-.5+w*.45,.12],[-3.6,-.3+w*.22,.55,.42],[-2.3,-.08+w*.06,1.15,.95],[-.7,.05,1.9,1.6],[1,.08,2.15,1.9],[2.7,.12,2,1.8],[4,.24,1.5,1.4],[4.85,.38,.8,.85],[5.15,.44,.05]],'#3f6fb5',{belly:'#dce9f7',sides:11});
    for(const z of [-1,1]){fin([[1.9,1.1,z*1.6],[.7,1.3,z*1.65],[-.2,2.35+w*.12,z*2.5],[.5,2.3+w*.12,z*2.6]],'#345d9c',z*.2);fin([[-4.3,-.45+w*.42,0],[-5.2,-.8+w*.7,z*1.6],[-5.6,-.7+w*.72,z*1.4],[-5,-.55+w*.52,0]],'#345d9c',z*.05);}
    fin([[-1.8,-1.25,0],[-2.7,-1.6,0],[-2.6,-.95,0]],'#345d9c');eye(3.95,.42,1.42,.13);}],
  lanternfish:[1.3,1.2,false,4,({ball,tube,fin,eye},w)=>{
    ball(-.04,.12,0,.36,.29,.22,'#7a51c8',{belly:'#b08cf0'});fin([[-.34,.1,0],[-.6,-.1,w*.1],[-.6,.32,w*.1]],'#5b3a9c');
    tube([[.05,-.14,.025],[.2,-.42,.02],[.42,-.4,.02]],'#b08cf0',{sides:4});ball(.47,-.36,0,.08,.08,.08,'#fff7b0');eye(.13,.06,.19,.055,'#ffffff');for(const x of [.16,.25])fin([[x,.2,.17],[x+.06,.2,.15],[x+.03,.28,.16]],'#ffffff',.08);}]
};
const fishColors=['#ffd84f','#ff967c','#69a8ff','#b98bff','#7fe0a0','#ff8fc6'];
fishColors.forEach((color,i)=>{kinds['fish'+i]=[1,.7,false,4,({ball,fin,eye},w)=>{
  ball(.06,0,0,.27,i%2?.2:.16,.1,color,{belly:'#fff4dc',sides:6});fin([[-.16,0,0],[-.4,-.18,w*.12],[-.4,.18,w*.12]],mix(color,'#40206a',.2));fin([[.1,-.16,0],[-.1,-.3,0],[-.08,-.12,0]],mix(color,'#40206a',.2));eye(.2,-.04,.085,.03);}];});
export const fishKinds=fishColors.length;
export const sprites=Object.fromEntries(Object.entries(kinds).map(([kind,[w,h,,frames]])=>[kind,[w*16,h*16,frames]]));
export const grounded=kind=>kinds[kind][2];

// Flat-shaded polygons, back to front, in tiles from the model's own origin.
const light=[-.42,-.76,.5];
export function pose(kind,frame,yaw){
  const [,,,frames,build]=kinds[kind],maker=sculpt(),phase=frame/frames;
  build(maker,Math.sin(phase*Math.PI*2),phase);
  const [cy,sy,cp,sp]=[Math.cos(yaw),Math.sin(yaw),Math.cos(.16),Math.sin(.16)];
  const turn=([x,y,z])=>{const a=x*cy+z*sy,b=z*cy-x*sy;return [a,y*cp+b*sp,b*cp-y*sp];};
  const out=[];
  for(const {points,color,out:axis,side,lift,flat} of maker.faces){
    const p=points.map(turn),[a,b,c]=[p[0],p[1],p[2]],d=p.at(-1);
    let n=[0,1,2].map(i=>{const j=(i+1)%3,k=(i+2)%3;return (c[j]-a[j])*(d[k]-b[k])-(c[k]-a[k])*(d[j]-b[j]);});
    if(p.length===3)n=[0,1,2].map(i=>{const j=(i+1)%3,k=(i+2)%3;return (b[j]-a[j])*(c[k]-a[k])-(b[k]-a[k])*(c[j]-a[j]);});
    const size=Math.hypot(...n);
    if(size<1e-7)continue;
    n=n.map(v=>v/size);
    const middle=[0,1,2].map(i=>p.reduce((sum,q)=>sum+q[i],0)/p.length);
    if(axis){
      const o=turn(axis);
      if(n.reduce((sum,v,i)=>sum+v*(middle[i]-o[i]),0)<0)n=n.map(v=>-v);
      if(n[2]<0)continue;
    }else if(side!=null){
      if(turn([0,0,side])[2]<.12)continue;
    }else if(n[2]<0)n=n.map(v=>-v);
    const lit=n[0]*light[0]+n[1]*light[1]+n[2]*light[2];
    out.push({points:p,z:middle[2]+lift,color:flat?color:lit>.35?mix(color,'#fff6e6',Math.min(.42,(lit-.35)*.6)):mix(color,'#2c1a5c',Math.min(.55,(.35-lit)*.5))});
  }
  return out.sort((a,b)=>a.z-b.z);
}
// Turning is drawn in ten steps. Pictures are made once and kept.
const pictures=new Map(),steps=10;
export function picture(kind,frame,turn){
  const step=Math.round((1-Math.max(-1,Math.min(1,turn)))/2*steps),key=kind+'/'+frame+'/'+step;
  if(pictures.has(key))return pictures.get(key);
  const [w,h,floor]=kinds[kind],u=32,canvas=document.createElement('canvas'),pen=canvas.getContext('2d');
  canvas.width=Math.ceil(w*u);canvas.height=Math.ceil(h*u);
  pen.lineWidth=.8;pen.lineJoin='round';
  // Side on, animals still show a little of their face.
  for(const {points,color} of pose(kind,frame,-.22-(Math.PI-.44)*step/steps)){
    pen.beginPath();
    points.forEach(([x,y],i)=>pen[i?'lineTo':'moveTo'](canvas.width/2+x*u,(floor?canvas.height-1:canvas.height/2)+y*u));
    pen.closePath();
    pen.fillStyle=pen.strokeStyle=color;
    pen.fill();pen.stroke();
  }
  pictures.set(key,canvas);
  return canvas;
}

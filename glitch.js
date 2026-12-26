// One pixel grid for the whole world. The scene is drawn normally, then snapped
// to 32 pixels a tile, so curves, faces and water all share the same edges.
// Rare events make a few rows slip sideways for a moment.
const vertex='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragment=`precision highp float;
uniform sampler2D scene;uniform vec2 size,origin;uniform float cell,time,power;
float hash(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
vec3 at(vec2 c){return texture2D(scene,((c+.5)*cell+origin)/size).rgb;}
void main(){
  vec2 c=floor((vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-origin)/cell);
  float split=0.;
  if(power>.02){
    float tick=floor(time*9.),band=floor(c.y/7.);
    if(hash(vec2(band,tick))<power*.45){c.x+=floor((hash(vec2(tick,band))-.5)*power*26.);split=1.;}
  }
  vec3 color=at(c);
  if(split>0.){color.r=at(c+vec2(2.,0.)).r;color.b=at(c-vec2(2.,0.)).b;}
  gl_FragColor=vec4(color,1.);
}`;
// Falls back to the plain drawing where WebGL is missing or its context is lost.
export function createScreen(canvas,scene){
  let gl=null,spots={};
  function start(){
    gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false});
    if(!gl?.createShader){gl=null;return;}
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(program));gl.failed=true;return;}
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.bindAttribLocation(program,0,'p');
    gl.vertexAttribPointer(gl.getAttribLocation(program,'p'),2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const [name,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST]])gl.texParameteri(gl.TEXTURE_2D,name,value);
    spots=Object.fromEntries(['size','origin','cell','time','power'].map(id=>[id,gl.getUniformLocation(program,id)]));
  }
  start();
  canvas.addEventListener?.('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener?.('webglcontextrestored',start);
  const plain=gl?null:canvas.getContext('2d');
  return {
    show(cell,x,y,time,power){
      if(plain){plain.drawImage(scene,0,0,canvas.width,canvas.height);return;}
      if(!gl||gl.failed)return;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,scene);
      gl.uniform2f(spots.size,canvas.width,canvas.height);
      gl.uniform2f(spots.origin,x,y);
      gl.uniform1f(spots.cell,cell);gl.uniform1f(spots.time,time%97);gl.uniform1f(spots.power,power);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
}

// Bare geometry: flat-shaded solids.
const g=(1+Math.sqrt(5))/2;
const ico={points:[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(p=>p.map(n=>n/1.902)),
  faces:[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]};
const tetra={points:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(p=>p.map(n=>n/1.732)),faces:[[0,1,2],[0,3,1],[0,2,3],[1,3,2]]};
export const solids={ico,tetra};
// Rotate, cull and shade. Returns screen triangles, back to front.
export function project(solid,x,y,r,a,b){
  const [ca,sa,cb,sb]=[Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b)];
  const points=solid.points.map(([px,py,pz])=>{
    const x1=px*ca+pz*sa,z1=pz*ca-px*sa;
    return [x+r*x1,y+r*(py*cb-z1*sb),py*sb+z1*cb];
  });
  return solid.faces.map(face=>{
    const [p,q,s]=face.map(i=>points[i]),u=q.map((n,i)=>n-p[i]),v=s.map((n,i)=>n-p[i]);
    let n=[u[1]*v[2]/r-u[2]*v[1]/r,u[2]*v[0]/r-u[0]*v[2]/r,(u[0]*v[1]-u[1]*v[0])/r/r];
    const length=Math.hypot(...n)||1,z=(p[2]+q[2]+s[2])/3,out=n[0]*((p[0]+q[0]+s[0])/3-x)/r+n[1]*((p[1]+q[1]+s[1])/3-y)/r+n[2]*z<0?-1:1;
    n=n.map(k=>k*out/length);
    return {points:[p,q,s],z,front:n[2]>0,light:Math.max(0,Math.min(1,.5-n[0]*.35-n[1]*.55+n[2]*.1))};
  }).filter(f=>f.front).sort((m,k)=>m.z-k.z);
}

// Five-row block letters that survive the pixel grid.
const letters={A:'757',B:'',H:'',I:'',0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'74757',7:'71111',8:'75757',9:'75717','!':'22202','/':'11244',' ':'00000','+':'02720','\u2665':'57720','\u25c6':'27720'};
Object.assign(letters,{A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',P:'65644',Q:'25563',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247'});
export function pixelText(paint,text,x,y,u,color,shadow){
  const glyphs=[...text.toUpperCase()].filter(c=>letters[c]),left=x-(glyphs.length*4-1)*u/2;
  for(const [dx,dy,ink] of [[u,u,shadow],[0,0,color]])if(ink)glyphs.forEach((c,i)=>[...letters[c]].forEach((row,j)=>{
    for(let k=0;k<3;k++)if(+row&(4>>k))paint(left+(i*4+k)*u+dx,y+j*u+dy,u,u,ink);
  }));
}

// Everything water says: falls you can find by ear, a hushed world under the
// surface, and soft plinks tuned to the music. All of it sits below the tunes.
export const scale=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.5];
// Notes climb from left to right, like a glockenspiel laid across the pool.
export const plinkNote=x=>scale[((Math.floor(x)%scale.length)+scale.length)%scale.length];

// How loud the nearby water should be. Near falls count most; pan follows them.
export function mixWater({falls=[],x=0,y=0,under=false,filling=0}){
  let sum=0,lean=0;
  for(const [fx,fy,tall=1] of falls){
    const near=Math.exp(-Math.hypot(fx-x,(fy-y)*1.2)/4.5)*Math.min(1.4,.55+tall*.12);
    sum+=near;lean+=near*Math.max(-1,Math.min(1,(fx-x)/9));
  }
  const stream=Math.min(1,sum+Math.min(.5,filling));
  return {stream,pan:sum?lean/sum*.7:0,under:under?1:0};
}

export function createWaterSound(){
  let audio=null,bed=null,last=-1;
  function noise(){
    const rate=audio.sampleRate,length=rate*4,buffer=audio.createBuffer(1,length,rate),d=buffer.getChannelData(0);
    let low=0;
    for(let i=0;i<length;i++){low+=.22*(Math.random()*2-1-low);d[i]=low*1.8;}
    // Round off the loop point.
    for(let i=0;i<rate*.05;i++){const p=i/(rate*.05);d[i]=d[i]*p+d[length-Math.floor(rate*.05)+i]*(1-p);}
    return buffer;
  }
  function start(out){
    const source=audio.createBufferSource(),wash=audio.createBiquadFilter(),deep=audio.createBiquadFilter();
    const washGain=audio.createGain(),deepGain=audio.createGain(),pan=audio.createStereoPanner?.();
    source.buffer=noise();source.loop=true;
    wash.type='bandpass';wash.frequency.value=950;wash.Q.value=.5;
    deep.type='lowpass';deep.frequency.value=190;
    washGain.gain.value=deepGain.gain.value=0;
    source.connect(wash);wash.connect(washGain);source.connect(deep);deep.connect(deepGain);
    if(pan){washGain.connect(pan);pan.connect(out);}else washGain.connect(out);
    deepGain.connect(out);
    source.start();
    bed={source,wash,washGain,deepGain,pan};
  }
  function tone(out,hz,to,peak,tail,type='sine',at=audio.currentTime){
    const note=audio.createOscillator(),env=audio.createGain();
    note.type=type;
    note.frequency.setValueAtTime(hz,at);
    note.frequency.exponentialRampToValueAtTime(to,at+tail*.6);
    env.gain.setValueAtTime(.0001,at);
    env.gain.linearRampToValueAtTime(peak,at+.008);
    env.gain.exponentialRampToValueAtTime(.0001,at+tail);
    note.connect(env);env.connect(out);
    note.start(at);note.stop(at+tail+.02);
  }
  const ready=a=>a?.state==='running'&&!!a.createBiquadFilter;
  return {
    update(context,out,on,state){
      if(!ready(context))return;
      if(audio!==context){audio=context;bed=null;}
      const {stream,pan,under}=mixWater(state),loud=on?1:0;
      if(!bed){if(!loud||!(stream>.02||under))return;start(out);}
      const now=audio.currentTime;
      if(now-last<.08)return;
      last=now;
      bed.washGain.gain.setTargetAtTime(loud*stream*(under?.02:.075),now,.25);
      bed.wash.frequency.setTargetAtTime(under?380:850+350*stream,now,.2);
      bed.deepGain.gain.setTargetAtTime(loud*(under*.05+stream*.045),now,.3);
      bed.pan?.pan.setTargetAtTime(pan,now,.2);
    },
    // A drop landing: a quick upward blip, then a tuned ring.
    plink(context,out,x,level=1){
      if(!ready(context))return;
      audio=context===audio?audio:(bed=null,context);
      const hz=plinkNote(x);
      tone(out,hz*.5,hz,.026*level,.16);
      tone(out,hz,hz,.013*level,.75,'sine',audio.currentTime+.03);
    },
    splash(context,out,power){
      if(!ready(context))return;
      audio=context===audio?audio:(bed=null,context);
      const now=audio.currentTime,source=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=audio.createGain();
      source.buffer=bed?.source.buffer||noise();
      filter.type='bandpass';filter.Q.value=.6;
      filter.frequency.setValueAtTime(1500,now);
      filter.frequency.exponentialRampToValueAtTime(420,now+.35);
      env.gain.setValueAtTime(.0001,now);
      env.gain.linearRampToValueAtTime(.12*power,now+.02);
      env.gain.exponentialRampToValueAtTime(.0001,now+.25+.3*power);
      source.connect(filter);filter.connect(env);env.connect(out);
      source.start(now,Math.random()*2);source.stop(now+.7);
      tone(out,150+60*power,70,.05*power,.22);
    },
    bubble(context,out,level=1){
      if(!ready(context))return;
      audio=context===audio?audio:(bed=null,context);
      for(let i=0;i<3;i++){const hz=260+Math.random()*240;tone(out,hz,hz*1.7,.014*level,.09,'sine',audio.currentTime+i*.07);}
    }
  };
}

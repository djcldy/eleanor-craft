// Original tunes, played live with Web Audio. No sound files are needed.
// Each song has eight bars of eight steps. A digit is a note of the scale
// (7 and up are in the next octave) and a dot is a rest.
const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],lydian=[0,2,4,6,7,9,11],dorian=[0,2,3,5,7,9,10];
export const songs={
  home:{bpm:104,root:261.63,scale:major,chords:[0,4,5,3,0,4,3,0],
    tune:['4.2.4.5.','4.1...1.','2.0.2.4.','3.....2.','4.2.4.7.','6.4...4.','5.4.3.1.','0.......']},
  mine:{bpm:92,root:220,scale:minor,chords:[0,3,0,6,5,3,4,0],
    tune:['0..2..4.','3..2....','0..2..4.','6..8....','5..4..2.','3..5....','1..4..6.','0.......']},
  ocean:{bpm:72,root:293.66,scale:lydian,chords:[0,1,0,1,0,1,4,0],
    tune:['4...8...','8...5...','4...7...','8.......','7...9...','8...5...','6...4...','7.......']},
  deep:{bpm:80,root:196,scale:dorian,chords:[0,6,0,0,2,3,4,0],
    tune:['0...4.2.','1...3...','0...4.6.','7.......','6.4.6...','3...5...','1.4.6...','0.......']}
};
export function placeFor(level){return level===0?'home':level===4?'ocean':level<4?'mine':'deep';}
// Tune, bass and drum play from the start. Rescued friends add the rest.
export function band(friends){
  return {shaker:friends>=1,harmony:friends>=3,sparkle:friends>=5,clap:friends>=7,party:friends>=10};
}
export function pitch(song,degree){
  const n=song.scale.length;
  return song.root*2**((song.scale[((degree%n)+n)%n]+12*Math.floor(degree/n))/12);
}
// Every note for one step, as [voice, frequency, length in steps, volume].
export function notesAt(song,step,friends){
  const bar=Math.floor(step/8)%8,verse=Math.floor(step/64)%2,beat=step%8,chord=song.chords[bar],joined=band(friends),notes=[];
  const mark=song.tune[bar][beat];
  if(mark!=='.'){
    const degree=Number(mark);
    notes.push(['tune',pitch(song,degree),2.6,.03]);
    // The second verse answers with a quick echo an octave up.
    if(verse && beat<6 && song.tune[bar][beat+1]==='.')notes.push(['echo',pitch(song,degree)*2,1.4,.012,1]);
    if(joined.harmony)notes.push(['tune',pitch(song,degree-2),2.2,.012]);
  }
  if(beat===0)for(const d of [0,2,4])notes.push(['pad',pitch(song,chord+d)/2,8.5,.011]);
  if((beat===0||beat===4||(joined.party&&beat===6)))notes.push(['bass',pitch(song,chord)/4*(beat===4?1.5:1),2.4,.045]);
  if(beat===0||beat===4)notes.push(['drum',beat?98:82,1.1,beat?.05:.07]);
  if(joined.clap && (beat===2||beat===6))notes.push(['shaker',0,.7,.035]);
  if(joined.shaker && beat%2===1)notes.push(['shaker',0,.35,beat===3||beat===7?.02:.011]);
  if(joined.sparkle && beat%2===0)notes.push(['tune',pitch(song,chord+[0,2,4,7][beat/2])*2,1.2,.007]);
  return notes;
}
const loudness=2.2;
export function createMusic(){
  let place='',step=0,next=0,noise=null,out=null,context=null;
  function play(audio,[voice,hz,length,volume,late=0],at,unit){
    at+=late*unit;
    const env=audio.createGain(),end=at+length*unit;
    const slow=voice==='pad';
    env.gain.value=.0001; // A new gain starts at 1, which would click.
    env.gain.setValueAtTime(.0001,at);
    env.gain.linearRampToValueAtTime(volume,at+(slow?unit*2:.012));
    if(slow)env.gain.linearRampToValueAtTime(.0001,end);
    else env.gain.exponentialRampToValueAtTime(.0001,end);
    env.connect(out);
    let source;
    if(voice==='shaker'){
      if(!noise){
        const size=Math.floor(audio.sampleRate*.2);
        noise=audio.createBuffer(1,size,audio.sampleRate);
        const data=noise.getChannelData(0);
        let last=0;
        for(let i=0;i<size;i++){const v=Math.random()*2-1;data[i]=(v-last)*.5;last=v;}
      }
      source=audio.createBufferSource();
      source.buffer=noise;
    }else{
      source=audio.createOscillator();
      source.type=voice==='pad'||voice==='drum'?'sine':'triangle';
      source.frequency.setValueAtTime(voice==='drum'?hz*1.8:hz,at);
      if(voice==='drum')source.frequency.exponentialRampToValueAtTime(hz*.55,at+.12);
    }
    source.connect(env);
    source.start(at);
    source.stop(end+.02);
  }
  // Call every frame. Notes are queued slightly ahead so slow frames stay in time.
  return function update(audio,master,where,friends,on,hurry=1){
    if(audio?.state!=='running'||!master)return;
    if(context!==audio){
      context=audio;noise=null;next=0;
      out=audio.createGain();
      out.gain.value=0;
      out.connect(master);
    }
    const now=audio.currentTime;
    out.gain.setTargetAtTime?.(on?loudness:0,now,.15);
    if(!on){next=0;return;}
    if(place!==where){place=where;step=0;}
    if(next<now)next=now+.06;
    const song=songs[place],unit=60/(song.bpm*(band(friends).party&&place==='home'?1.15:1)*hurry)/2;
    while(next<now+.3){
      for(const note of notesAt(song,step,friends))play(audio,note,next,unit);
      step=(step+1)%128;
      next+=unit;
    }
  };
}

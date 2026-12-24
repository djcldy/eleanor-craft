import test from 'node:test';
import assert from 'node:assert/strict';
import {songs,notesAt,placeFor,createMusic,pitch} from './music.js';

test('every level has a complete eight-bar song',()=>{
  for(let level=0;level<9;level++)assert.ok(songs[placeFor(level)]);
  assert.equal(placeFor(4),'ocean');
  for(const song of Object.values(songs)){
    assert.equal(song.chords.length,8);
    assert.ok(song.tune.length===8 && song.tune.every(bar=>/^[0-9.]{8}$/.test(bar)));
    // The first note of each bar belongs to its chord.
    song.tune.forEach((bar,i)=>assert.ok([0,2,4].includes(((Number(bar[0])-song.chords[i])%7+7)%7),bar));
  }
  assert.equal(Math.round(pitch(songs.home,7)/pitch(songs.home,0)),2);
});

test('the band grows with rescues',()=>{
  const total=friends=>{let n=0;for(let i=0;i<64;i++)n+=notesAt(songs.home,i,friends).length;return n;};
  const sizes=[0,1,3,5,7,10].map(total);
  for(let i=1;i<sizes.length;i++)assert.ok(sizes[i]>sizes[i-1],sizes.join());
});

test('music keeps time, stops when switched off and never piles up after a pause',()=>{
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};
  const starts=[];
  const node=()=>({connect(){},gain:param,frequency:param,start(at){starts.push(at);},stop(){}});
  const audio={state:'running',currentTime:0,sampleRate:8000,createGain:node,createOscillator:node,createBufferSource:node,
    createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)})};
  const play=createMusic();
  for(let i=0;i<300;i++){audio.currentTime+=1/60;play(audio,node(),'home',10,true);}
  assert.ok(starts.length>50 && starts.every(at=>at>0 && at<5.9));
  const before=starts.length;
  for(let i=0;i<60;i++){audio.currentTime+=1/60;play(audio,node(),'home',10,false);}
  assert.equal(starts.length,before);
  audio.currentTime+=600;
  play(audio,node(),'home',10,true);
  assert.ok(starts.length-before<20);
});

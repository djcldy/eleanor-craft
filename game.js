import {createScreen,solids,project,pixelText} from './glitch.js?v=play196';
import {visitors,seaLife,visitorAt,waterPush} from './sealife.js?v=play196';
import {sprites,picture as animalPicture,fishKinds} from './models.js?v=play196';
import {wildlife,lampAt,habitat,createAnimal,stepAnimal,villagePlan,piecesPerFriend,chance} from './wild.js?v=play196';
import {planGlade,inGlade,joins,roofHeight,roofTone} from './glade.js?v=play196';
import {doorSpot,findHouses,settleHomes,plots,frame as doorFrame,extraOf,hasExtra,favors,askList,around,storeys,roofOf,floorOf} from './houses.js?v=play196';
import {planLadders,unroll,reachBridge} from './ladders.js?v=play196';
import {planMagic,span} from './magic.js?v=play196';
import {planLanterns,blend} from './lanterns.js?v=play196';
import {wishes,wishers,findPlace,wishDone,bedParts,bedSteps,cosyBed,nearestBed,poolSize} from './wishes.js?v=play196';
import {examples,exampleWide,clearSpot} from './examples.js?v=play196';
import {planRooms,roomKinds} from './rooms.js?v=play196';
import {planSupports,planBridges} from './supports.js?v=play196';
import {floatSky,skyDeck,islands,puffs,skyGems,skyStars,harp,whaleHome,whaleHigh,whaleLap,whaleAt,onBack} from './sky.js?v=play196';
import {planWind,skyRoof} from './wind.js?v=play196';
import {sandbox,isTree,gemPrice,rainGoals,needsScuba,bagged,seaFriends,waterGoals,scubaSpot,oceanLevel,springSpots,lights,isLight,dams,pixelInkOffset,activeHearts,grantRescue,gifts,giftById,claimHeart,heartMeter,unlockNext,availableHeart,liftColumn,residents,protectedBlock,rescueRoute,fares,prices,goals,stageAt,cottageHearts,meadowHearts,liftStops,depthLimit,artChests,paints,seaFloor,treasures,WIDTH,HEIGHT,SURFACE,COTTAGE,materials,solid,createWorld,validateWorld,overlapsSolid,wrapX} from './world.js?v=play196';
import {waterSpans,pouringWater,waterLift,soakRock,pondRuns,weatherAt,mineral,gravityFactor,onLadder,beamSupport,springFlow,pipeNetworks,pipeMouths,pipeRoute,pipeDrops,irrigatedSoil,wetGrowth,rainPools,oceanTop,rainGrowth,settleStacks,lighting,makeRoom,digPassage} from './simulation.js?v=play196';
import {flowers as flowerInfo,flowerKinds,giantHeight,isPlant,plantNeeds,createFlower,growFlower,sculptFlower} from './garden.js?v=play196';
import {createWanderer,wander} from './wander.js?v=play196';
import {scout,createCompanion,followPlayer,foxBlocks,sniffPath} from './companion.js?v=play196';
import {planRain,holdsRain,moveRain} from './rain.js?v=play196';
import {createWaterSound,plinkNote} from './watersound.js?v=play196';
import {createMusic,placeFor} from './music.js?v=play196';
const $=id=>document.getElementById(id), canvas=$('game');
// Everything is drawn on a hidden scene, then shown through one digital screen.
const scene=document.createElement('canvas'),sceneInk=scene.getContext('2d'),screen2d=createScreen(canvas,scene);
let ctx=sceneInk; // The tile layer below borrows the brushes for a moment.
let glitchPower=0;
function glitch(power){if(!reducedMotion)glitchPower=Math.max(glitchPower,power);}
const SAVE_KEY=sandbox?'eleanor-craft-build-v1':'eleanor-craft-world-v1';
let world=createWorld(), storageOK=true,firstVisit=true;
try{const saved=localStorage.getItem(SAVE_KEY);if(saved){try{world=validateWorld(JSON.parse(saved));firstVisit=false;}catch(problem){localStorage.setItem(SAVE_KEY+'-unreadable',saved);throw problem;}}}catch{storageOK=false;} // A save that will not open is set aside, never written over.
floatSky(world.tiles);
let player={...world.player,vx:0,vy:0,grounded:false}, camera={x:player.x+.3,y:player.y+.85}, follow=true;
let dingDing=createCompanion(player,world.tiles);
let tileSize=40, screenW=900,screenH=550, selected='brick', mode='build', hover=null, drag=null, history=[], stroke=[], dirty=false, feedback=null;
const sources=new Int32Array(WIDTH*HEIGHT);
const powered=new Set(); // Wheels turning in running water.
let light=lighting(world.tiles,world.night,sources,powered), particles=[], falling=[], initialSize=true;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touches=new Map();let pinch=null, multiTouch=false;
const keys=new Set();
let extension=null,stampIndex=0;
const designs=[
  ['Heart','01100110','11111111','12111111','11111111','01111110','00111100','00011000','00000000'],
  ['Star','00022000','00022000','22222222','02222220','00222200','02200220','02000020','00000000'],
  ['Rainbow','00111100','01666610','16222261','62555526','25444452','54333345','43000034','30000003'],
  ['Flower','00011000','00111100','01122110','01122110','00111100','05055000','05555050','00055550'],
  ['Ding Ding','66000066','67600676','66666666','66666666','06766760','00677600','00066000','00000000'],
  ['Butterfly','11000011','13177131','13377331','01377310','00577500','05577550','05400450','00000000'],
  ['Moon','00022200','00220000','02200002','02200000','02200000','02220002','00222220','00022200'],
  ['Crystal','00055000','00544500','05444450','54433445','54433445','05444450','00544500','00055000'],
  ['Crown','00022000','20022002','22222222','26211262','22222222','06666660','02222220','00000000'],
  ['Eraser']
].map(([name,...rows])=>({name,art:rows.join('')}));
function stampIcon(button,index){
  const {name,art}=designs[index];
  button.setAttribute('aria-label',name);
  button.innerHTML=art?'<svg width="78%" height="78%" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">'+
    [...art].map((n,i)=>n==='0'?'':'<rect x="'+i%8+'" y="'+Math.floor(i/8)+'" width="1" height="1" fill="'+paints[n]+'"/>').join('')+'</svg>':'&#9003;';
}

let jumpFinger=null,jumpQueued=false,edgeGrace=0;
let autoExplore=false,wanderer=createWanderer();
function setExplore(enabled){autoExplore=enabled;wanderer=createWanderer();$('wander').classList.toggle('active',enabled);$('wander').setAttribute('aria-pressed',String(enabled));$('wander').setAttribute('aria-label',enabled?'Stop automatic exploring':'Let Eleanor explore by herself');if(enabled){keys.clear();follow=true;}}
$('wander').onclick=()=>{setExplore(!autoExplore);toggleToys(false);};
function hint(text){$('hint').textContent=text;if(/first|side|deeper|nothing|before travelling|could not|too large|not a valid/i.test(text)&&hover)feedback={x:hover.x,y:hover.y,life:.65};}

function save(){try{world.player={x:wrapX(player.x),y:player.y};localStorage.setItem(SAVE_KEY,JSON.stringify(world));storageOK=true;$('save-state').textContent='✓ Saved in this browser';dirty=false;}catch{storageOK=false;$('save-state').textContent='Use Export to save your world';}}
if(!storageOK)hint('Could not load a browser save. Use Export to keep a backup.');
function markDirty(){dirty=true;$('save-state').textContent='Saving your hideaway…';}
setInterval(()=>{if(dirty)save();},1500);
addEventListener('pagehide',()=>{quietRain();save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){quietRain();releaseControls();save();}});
let viewMode='normal',beforeCreative=null,zoomTransition=null;
function easeZoom(from,to){
  tileSize=to;
  if(reducedMotion||Math.abs(to-from)<.1)return;
  tileSize=from;
  zoomTransition={from,to,elapsed:0};
}
function toolZoom(next){
  const from=tileSize;
  if(next==='draw'||next==='build'){
    if(viewMode==='paint' && beforeCreative)return;
    const size=zoomTransition?.to??tileSize;
    beforeCreative??={mode:viewMode,size};
    if(viewMode==='wide')return;
    setView('paint');
    if(tileSize>size){setView('normal');tileSize=size;}
    easeZoom(from,tileSize);
  }else if((next==='dig'||next==='hand') && beforeCreative){
    beforeCreative=null;
    setView('close');
    easeZoom(from,tileSize);
  }else if(beforeCreative){
    const saved=beforeCreative;
    beforeCreative=null;
    setView(saved.mode);
    easeZoom(from,saved.mode==='normal'?Math.max(wideSize(),saved.size):tileSize);
  }
}
function updateZoom(dt){
  if(!zoomTransition||drag||pinch)return;
  const z=zoomTransition;
  z.elapsed+=dt;
  const t=Math.min(1,z.elapsed/.28);
  tileSize=z.from+(z.to-z.from)*t*t*(3-2*t);
  if(t===1)zoomTransition=null;
}
function wideSize(){
  return Math.max(screenW/(WIDTH-2),screenH/HEIGHT,Math.min(screenH/48,screenW/40));
}
function setView(mode){
  zoomTransition=null;
  viewMode=mode;
  const wide=mode==='wide';
  if(mode!=='normal'){
    // Start close enough to see Eleanor while keeping the cottage hearts in view.
    tileSize=wide?wideSize():mode==='paint'?Math.min(48,screenW/26,screenH/19):mode==='start'
      ?Math.min(80,screenW/16,screenH/10)
      :Math.min(90,screenW/8,screenH/7);
    follow=true;
    camera.x=player.x+.32;
    camera.y=player.y+.85;
    hover=null;
  }
  $('view').classList.toggle('wide',wide);
  $('view').setAttribute('aria-label',wide?'Zoom in on Eleanor':'Zoom way out');
}
$('view').onclick=()=>{setView(viewMode==='wide'?'close':'wide');toggleToys(false);};
function zoomBy(delta){
  setView('normal');
  tileSize=Math.max(wideSize(),Math.min(90,tileSize+delta));
  $('help-dialog').close();
}
function resize(){const box=canvas.getBoundingClientRect();screenW=box.width;screenH=box.height;if(initialSize){initialSize=false;setView("start");}else if(viewMode!=="normal")setView(viewMode);canvas.width=Math.round(screenW);canvas.height=Math.round(screenH);sceneScale=0;fitScene();}
// The screen snaps to 32 pixels a tile, so the hidden scene never needs more
// detail than that. Drawing it smaller is the biggest saving there is.
let sceneScale=0,slowFor=0,lite=false,tiny=false;
function fitScene(){
  const cell=tileSize/32,want=tiny?.5:lite?cell>=1?.5:.75:cell>=2?.5:cell>=4/3?.75:1;
  if(sceneScale&&(zoomTransition||pinch||want===sceneScale))return;
  sceneScale=want;
  scene.width=Math.round(screenW*want);scene.height=Math.round(screenH*want);
  ctx.setTransform(scene.width/screenW,0,0,scene.height/screenH,0,0);
  ctx.imageSmoothingEnabled=false;
}
// A device that keeps missing frames gets a lighter picture until next time.
function watchSpeed(ms){
  if(tiny||ms<=0||ms>400)return;
  // The second step is only for devices that still struggle after the first.
  slowFor=Math.max(0,slowFor+(ms>(lite?45:27)?ms:-ms*2));
  if(slowFor>3000){if(lite)tiny=true;lite=true;slowFor=0;}
}
new ResizeObserver(resize).observe(canvas);
function bagPage(page){
  $('toybox').dataset.page=page;
  if(page==='friends' && parents){
    const ordered=[...parents].sort((a,b)=>a.floor-b.floor);
    Array.from($('album').children).forEach((card,i)=>{
      const p=ordered[i],label=card.querySelector('small');
      if(label)label.textContent='Lv '+(p.level+1)+' '+String.fromCharCode(p.x<liftColumn?8592:8594);
    });
  }
  for(const id of ['build','friends','tools'])$('bag-'+id).setAttribute('aria-pressed',String(page===id));
  $('toybox').scrollTop=0;
}
for(const page of ['build','friends','tools'])$('bag-'+page).onclick=()=>bagPage(page);
function toggleToys(open){$('toybox').hidden=!open;if(open){$('family-toast').hidden=true;releaseControls();showExtras(false);bagPage('build');}$('toybox-toggle').setAttribute('aria-expanded',String(open));$('toybox-toggle').setAttribute('aria-label',open?'Close building toys':'Open building toys');}
$('toybox-toggle').onclick=()=>toggleToys($('toybox').hidden);

const tools=['dig','room','look'];
// Riding always uses free hands. Getting off gives the pickaxe back.
let biking=false,bikeHands=false;
const handsFree=()=>mode==='hand'||biking;
const rescueTools={
  mommyFound:['ladder','plant','leaves','bark'],daddyFound:['bike','wheel'],
  graceFound:['brick','glass'],penelopeFound:['lamp','pipe','hive'],
  sumiFound:['prism'],gramaFound:['bed','room'],
  dadaFound:['moon','opal'],banjoFound:['ramp','starry'],piperFound:['rose'],
  miloFound:['plank']
};
// The bag starts small. Each new level she opens adds a few more toys.
const kitByLevel=[['wood','stone','ladder','door','palette'],['bed','fan','glass'],['lamp','pipe'],[...Object.keys(lights).slice(1)]];
const inKit=id=>kitByLevel.findIndex(kit=>kit.includes(id));
const advice={
  ladder:'Swipe up for a ladder, or across for a bridge!',
  brick:'Jump on a pink brick to bounce!',
  plank:'Put my floating wood in water to make a raft!',
  lamp:'Light a tunnel for Ding Ding!',
  plant:'Give it light, water and room to grow tall. Each light color grows a different plant!',
  bike:'Ride faster on my bike!',
  glass:'Build a glass pool to catch rain. Keep heavy dirt off the glass!',
  pipe:'Swipe for a pipe. Tap a ceiling for a waterfall, or a floor for a spring!',
  hive:'Hang a hive near 3 flowers. Tap it when honey drips!',
  prism:'Use my rainbow brick to build a colourful house!',
  bed:'Tap underground to build a bedroom!',
  moon:'Jump near my moon brick to float higher!',
  ramp:'Kick the ball up my ramp to make it fly!',
  rose:'Jump on my heart brick to bounce high! Try the ball too!',
  opal:'My opal holds water like glass, and dirt cannot break it!',
  starry:'My star brick lights up dark tunnels. Make a glowing ceiling!'
};
function giftItems(key){
  return rescueTools[key].filter(id=>advice[id]);
}
const hasRescue=()=>gifts.some(g=>world[g.owner]);
function unlocked(id){
  if(sandbox)return true;
  if(inKit(id)>=0&&inKit(id)<=world.hearts||world.legacyKit.includes(id)||world.bag[id]>0)return true;
  if(giftById[id])return world[giftById[id].owner];

  return gifts.some(g=>world[g.owner] && rescueTools[g.owner].includes(id));
}
function refreshKit(){
  for(const id of ['palette','room','bike'])$(id).hidden=!unlocked(id);
  $('more-blocks').hidden=!hasRescue();
  // Goals appear once she has what they need.
  $('rain-goals').hidden=!hasRescue();$('water-goals').hidden=world.hearts<2;
  $('dig').disabled=false;
  showExtras(false);
}
function choose(id){
  id=toyOf(id);
  if(!unlocked(id))return;
  selected=id;
  if(isLight(id)&&id!==lampPick){lampPick=id;showExtras(false);}
  setMode('build');
}
function setMode(next){
  extension=null;
  if(next==='build'&&!unlocked(selected) || next==='room'&&!unlocked('room'))next='dig';
  if(biking&&next==='dig'){next='hand';bikeHands=true;}
  if(mode!==next && (mode==='draw'||next==='draw'))releaseControls();
  $('jump').hidden=next==='draw';
  if(next==='build'||(mode!==next && (next==='draw'||beforeCreative)))toolZoom(next);
  mode=next;

  for(const id of tools){
    $(id).classList.toggle('active',mode===id);
    $(id).setAttribute('aria-pressed',String(mode===id));
  }
  for(const item of $('inventory').children){
    const active=mode==='build' && item.dataset.id===selected;
    item.classList.toggle('active',active);
    item.setAttribute('aria-pressed',String(active));
  }
  $('dig').setAttribute('aria-label',mode==='dig'?'Digging. Switch to drawing':mode==='draw'?'Drawing. Switch to free hands':mode==='hand'?'Free hands. Switch to digging':'Switch to digging');
  if(mode==='build')$('current-tool').innerHTML='<svg viewBox="0 0 56 56" aria-hidden="true">'+pictures[selected]+'</svg>';
  else $('current-tool').textContent=['dig','draw','hand'].includes(mode)?'':$(mode).textContent;
  $('colour').hidden=mode!=='draw';
  if(mode==='draw')stampIcon($('colour'),stampIndex);
  $('dig').dataset.drawing=String(mode==='draw');
  $('dig').dataset.hands=String(mode==='hand');
  canvas.style.cursor=mode==='look'?'grab':'crosshair';
  toggleToys(false);
}
const pickColors=['#96f5ff','#ffb331','#eb6da8','#9a73ff'];
const pictures={
 bridge:'<path fill="none" stroke="#8a5a3a" stroke-width="4" d="M3 14q25 14 50 0M3 32q25 14 50 0"/><path stroke="#e6b765" stroke-width="6" d="M8 30v10M18 34v10M28 36v10M38 34v10M48 30v10"/><path stroke="#8a5a3a" stroke-width="3" d="M8 16v14M28 21v14M48 16v14"/>',
 ladder:'<path stroke="#854552" stroke-width="7" d="M7 3v50M25 3v50M7 11h18M7 24h18M7 37h18M7 49h18"/><path stroke="#ffc556" stroke-width="4" d="M7 3v50M25 3v50M7 11h18M7 24h18M7 37h18M7 49h18"/><path fill="none" stroke="#8a5a3a" stroke-width="3" d="M25 8q14 12 29 0M25 24q14 12 29 0"/><path stroke="#e6b765" stroke-width="6" d="M31 22v9M39 25v9M47 22v9"/>',
 door:'<path fill="#e9a94f" stroke="#7a4a1f" stroke-width="3" stroke-linejoin="round" d="M4 43h48v10H4z"/><path fill="#8a5a72" stroke="#4b2d5e" stroke-width="3" stroke-linejoin="round" d="M6 5h16v8H6z"/><path fill="#5b3a6e" opacity=".3" d="M10 13h8v30h-8z"/><path fill="#4fa3a5" stroke="#23505f" stroke-width="3" stroke-linejoin="round" d="M12 12l7-5 30 18-6 9z"/><path fill="#c9f3f5" d="M22 14l3-2 10 6-3 4z"/><circle cx="15" cy="10" r="3.5" fill="#ffe29a" stroke="#4b2d5e" stroke-width="2"/><path fill="none" stroke="#ff8fb3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M28 39q12-1 15-7M37 32l6-1 2 6"/>',
 plank:'<path fill="#b45b40" d="M4 16h48v23H4z"/><path stroke="#ffbe65" stroke-width="6" d="M6 20h44M6 30h44"/><path stroke="#53d8ed" stroke-width="6" d="M2 46h52"/>',
 hive:'<path stroke="#8a5a1f" stroke-width="4" d="M28 2v8"/><path fill="#f2b53c" stroke="#8a5a1f" stroke-width="3" d="M28 8Q46 10 48 30 50 46 40 50H16Q6 46 8 30 10 10 28 8Z"/><path stroke="#c98420" stroke-width="3" d="M12 21h32M9 33h38"/><circle cx="28" cy="40" r="6" fill="#5b3218"/>',
 pipe:'<path fill="#2f8f78" stroke="#1d4f55" stroke-width="3" d="M2 16h26q14 0 14 14v24H22V36H2Z"/><path stroke="#a4f2d3" stroke-width="4" fill="none" d="M4 21h23q10 0 10 10v20"/><path fill="#56d2ab" stroke="#1d4f55" stroke-width="3" d="M17 42h30v9H17zM1 12h9v28H1z"/>',
 waterfall:'<path fill="#5fd4ff" d="M14 22h28v30H14z"/><path fill="#d9f8ff" d="M19 24h4v24h-4zM31 28h4v24h-4z"/><path fill="#8a74c9" stroke="#4b2d72" stroke-width="3" stroke-linejoin="round" d="M5 5h46l-5 19H10z"/><path fill="#b9a6ea" d="M9 8h38l-1 5H10z"/>',
 spring:'<path fill="#38bdff" stroke="#6855bd" stroke-width="3" d="M28 4Q-8 49 28 52Q64 49 28 4"/><path stroke="white" stroke-width="5" d="M18 30v9"/>',
 rose:'<rect x="4" y="4" width="48" height="48" rx="8" fill="#ee589b"/><path fill="#fff0cb" d="M28 44C-9 19 20 7 28 21 36 7 65 19 28 44"/>',
 opal:'<rect x="4" y="4" width="48" height="48" rx="8" fill="#478acd"/><path fill="#6ef4ed" d="M28 5 51 28 28 51 5 28Z"/><path fill="white" d="M28 5 28 28 5 28Z"/>',
 starry:'<rect x="4" y="4" width="48" height="48" rx="8" fill="#7641be"/><path fill="#ffe383" d="M28 7 34 22 49 28 34 34 28 49 22 34 7 28 22 22Z"/>',
 bark:'<rect x="8" y="4" width="40" height="48" rx="6" fill="#aa5870"/><path stroke="#713e61" stroke-width="5" d="M16 5v31M39 20v32M26 40v12"/><ellipse cx="28" cy="23" rx="6" ry="10" stroke="#f4a579" stroke-width="4" fill="#713e61"/>',
 swim:'<circle cx="39" cy="16" r="8" fill="#bc62ed"/><path d="M6 34L27 22 15 12 5 19M4 40q6-6 12 0t12 0t12 0t12 0M4 49q6-6 12 0t12 0t12 0t12 0" fill="none" stroke="#248adb" stroke-linecap="round" stroke-width="5"/>',
 painting:'<rect x="4" y="4" width="48" height="48" fill="#db983e"/><rect x="9" y="9" width="38" height="38" fill="#fff3d4"/><circle cx="29" cy="26" r="12" fill="#f15d95"/>',
 ramp:'<path fill="#67bcff" stroke="#6052a3" stroke-width="3" d="M5 48V13L51 48Z"/><circle cx="21" cy="15" r="9" fill="#ff82ba"/>',
 wheel:'<circle cx="28" cy="28" r="21" fill="#ff93c5" stroke="#743f99" stroke-width="5"/><path stroke="#fff4cb" stroke-width="5" d="M28 7v42M7 28h42M13 13l30 30M13 43l30-30"/>',
 fan:'<path d="M28 28v24M18 52h20" stroke="#8a5a72" stroke-width="5"/><path fill="#ff6fae" d="M28 26V4L44 10z"/><path fill="#ffd45e" d="M28 26h22L44 42z"/><path fill="#5fd6c4" d="M28 26v20L12 42z"/><path fill="#a77bf0" d="M28 26H6L12 10z"/><circle cx="28" cy="26" r="5" fill="#fff4cb"/>',
 prism:'<path stroke="#ef70b8" stroke-width="14" d="M5 14h46"/><path stroke="#ffda62" stroke-width="14" d="M5 28h46"/><path stroke="#69cfff" stroke-width="14" d="M5 42h46"/>',
 moon:'<rect x="4" y="4" width="48" height="48" rx="9" fill="#6942ac"/><path fill="#ffe686" d="M29 10A18 18 0 1 0 46 34Q16 39 29 10"/>',
 wood:'<path fill="#e5b84f" d="M8 7h40v42H8z"/><path d="M8 21h40M8 35h40M19 7v14M37 21v14M23 35v14" stroke="#a97329" stroke-width="2"/>',
 stone:'<path fill="#9478d4" d="m28 5 21 20-9 24H15L6 25z"/><path fill="#c1a9ef" d="m28 5 3 22L6 25z"/><path fill="#7050ab" d="m31 27 18-2-9 24z"/>',
 glass:'<rect x="7" y="6" width="42" height="44" rx="3" fill="#8dcaff" stroke="#568fd4" stroke-width="3"/><path d="M28 7v42M8 28h40M13 20l9-9M34 43l9-9" stroke="#edf7ff" stroke-width="3"/>',
 brick:'<rect x="6" y="8" width="44" height="40" rx="3" fill="#e57cb8"/><path d="M6 21h44M6 35h44M21 8v13M38 21v14M21 35v13" stroke="#ffd4ee" stroke-width="3"/>',
 bed:'<path d="M6 46V20M50 46V30" stroke="#bd923b" stroke-width="5"/><path fill="#ee83bf" d="M7 27h42v14H7z"/><rect x="9" y="21" width="15" height="10" rx="3" fill="#fff5fb"/><path d="M27 28h21v12H27z" fill="#d766ae"/>',
 lamp:'<path d="M28 4v10M18 14h20" stroke="#af7f28" stroke-width="4"/><path fill="#edbd48" d="m17 16-4 30h30l-4-30z"/><path fill="#fff3a9" d="m22 20-3 20h18l-3-20z"/><path d="M5 22 1 19M51 22l4-3M5 37H1M51 37h4" stroke="#ffda62" stroke-width="3"/>',
 plant:'<path d="M28 39V16" stroke="#8955ab" stroke-width="4"/><path fill="#d592e5" d="M27 29C7 31 5 11 16 13c10 1 11 16 11 16M29 22C48 22 50 3 39 7c-9 3-10 15-10 15"/><path fill="#e5b64a" d="M15 36h26l-4 16H19z"/>',
 rail:'<rect x="12" y="5" width="32" height="46" rx="4" fill="#f9dc84" stroke="#b48a31" stroke-width="3"/><path d="M28 13v29m-8-21 8-8 8 8m-16 13 8 8 8-8" fill="none" stroke="#8c6128" stroke-width="4"/>',
 leaves:'<path d="M26 38v14" stroke="#ca9a40" stroke-width="6"/><path fill="#dc89d3" d="M10 34V14h10V6h19v10h9v23H16v-5z"/><path fill="#f8b8e8" d="M16 16h10v9H16zM33 26h8v8h-8z"/>'
};
// Pixel motifs are shared by each villager's sign, reward and backpack icon.
const motifs={
  flower:[28,28,107,119,107,28,28],gear:[42,62,99,99,99,62,42],honey:[28,54,99,127,99,54,28],
  gem:[28,62,127,107,54,28,8],paw:[34,85,85,8,28,62,54],wings:[65,99,119,62,119,99,34],
  pearl:[28,62,103,111,127,62,28],art:[28,54,119,95,120,52,24],sun:[8,73,28,119,28,73,8],
  leaf:[7,31,59,119,111,60,64],star:[8,28,127,62,62,54,34]
};
function motif(mark,put){
  motifs[mark].forEach((row,j)=>{for(let i=0;i<7;i++)if(row&(64>>i))put(i,j);});
}
for(const g of gifts){
  let path='';
  motif(g.mark,(i,j)=>path+='M'+(14+i*4)+' '+(14+j*4)+'h4v4h-4Z');
  pictures[g.id]='<rect x="3" y="3" width="50" height="50" rx="9" fill="'+g.color+'"/><path fill="#fff4cd" d="'+path+'"/>';
}
for(const [id,[,glow,frame,flame]] of Object.entries(lights).slice(1)){
  pictures[id]=pictures.lamp.replaceAll('#af7f28',frame).replaceAll('#edbd48',glow).replaceAll('#fff3a9',flame).replaceAll('#ffda62',glow);
}
// Several tiles can share one toy. The place or the swipe picks which one it makes.
const toyOf=id=>({bridge:'ladder',spring:'pipe',waterfall:'pipe'})[id]||id;
const essentials=['wood','stone','glass','door','bed','brick','ladder','fan','plant','lamp','prism','pipe',...Object.keys(lights).slice(1)];
const drawerItems=[...essentials.map(id=>materials.find(m=>m.id===id)),...materials.filter(m=>!essentials.includes(m.id)&&toyOf(m.id)===m.id)];
// All the lantern colors share one tile. Tap it again for the next color.
let lampPick='lamp';
function nextLamp(){
  const colors=Object.keys(lights).filter(unlocked);
  lampPick=colors[(colors.indexOf(lampPick)+1)%colors.length];
  choose(lampPick);
  showExtras($('more-blocks').textContent!=='+');
  playPlucks([523.25,659.25],.06,.25,.03);
}
function showExtras(open){
  if(!unlocked(lampPick))lampPick='lamp';
  for(const item of $('inventory').children){
    const id=item.dataset.id;
    item.hidden=!unlocked(id)||isLight(id)&&id!==lampPick||(!open&&!essentials.includes(id)&&!world.freeGifts.includes(id)&&item.dataset.new!=='true');
  }
  $('more-blocks').hidden=!open && !Array.from($('inventory').children).some(b=>b.hidden&&unlocked(b.dataset.id)&&!isLight(b.dataset.id));
  $('more-blocks').setAttribute('aria-expanded',String(open));
  $('more-blocks').textContent=open?'\u2212':'+';
}
$('more-blocks').onclick=()=>showExtras($('more-blocks').textContent==='+');
drawerItems.forEach(m=>{const b=document.createElement('button');b.className='item';b.dataset.id=m.id;b.setAttribute('aria-label',m.name);b.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true">${pictures[m.id]}</svg>`;if(isLight(m.id))b.dataset.colors='';b.onclick=()=>{
    b.dataset.new='false';
    if(isLight(m.id)&&selected===m.id&&mode==='build'){nextLamp();return;}
    choose(m.id);
  };$('inventory').append(b);});
refreshKit();
selected=unlocked('brick')?'brick':'wood';
setMode('dig');
for(const id of tools)$(id).onclick=()=>{
  releaseControls();
  if(id==='dig' && biking && mode==='hand')setBike(false);
  setMode(id!=='dig'?id:mode==='dig'?'draw':mode==='draw'?'hand':'dig');
};
function change(x,y,next,built=false){
  if(x===liftColumn && y>=COTTAGE-2 && next!=='rail')return;
  const old=world.tiles[y][x],key=y*WIDTH+x;
  if(old===next)return;
  soaked.delete(key);
  flowering.delete(key);
  damage.delete(key);
  glassStress.delete(key);
  stroke.push({x,y,old,built:!!world.built[key]});
  gladeClock=0;
  if(built&&joins(next))gladeBorn.set(key,sceneTime);
  if(built && next)world.built[key]=true;
  else delete world.built[key];
  world.tiles[y][x]=next;
}
function burst(x,y,color){if(reducedMotion)return;for(let i=0;i<10;i++)particles.push({x:x+.5,y:y+.5,vx:(Math.random()-.5)*4,vy:-Math.random()*4,life:.7,color});if(particles.length>180)particles.splice(0,particles.length-180);}
// Create the audio context during a gesture, including on mobile Safari.
let audioContext,master,effects,hits,swish,lastSwish=-1;
const soundKey='ding-ding-sound';
let soundOn=true;
try{soundOn=localStorage.getItem(soundKey)!=='off';}catch{}
function syncSound(){
  $('sound').setAttribute('aria-pressed',String(soundOn));
  $('sound').setAttribute('aria-label',soundOn?'Mute sound':'Turn sound on');
  if(master)master.gain.value=soundOn?1.5:0;
}
syncSound();
$('sound').onclick=()=>{
  soundOn=!soundOn;
  try{localStorage.setItem(soundKey,soundOn?'on':'off');}catch{}
  syncSound();
  if(soundOn){enableAudio();playPlucks([659,988],.08,.35,.04);}
};
// Music can be turned off by itself. The speaker button silences everything.
const musicKey='ding-ding-music',playMusic=createMusic();
let musicOn=true;
try{musicOn=localStorage.getItem(musicKey)!=='off';}catch{}
function syncMusic(){
  $('music').setAttribute('aria-pressed',String(musicOn));
  $('music').setAttribute('aria-label',musicOn?'Turn music off':'Turn music on');
}
syncMusic();
$('music').onclick=()=>{
  musicOn=!musicOn;
  try{localStorage.setItem(musicKey,musicOn?'on':'off');}catch{}
  syncMusic();
};
function updateMusic(){
  if(!parents)return;
  const friends=parents.filter(p=>world[p.key]).length;
  playMusic(audioContext,master,placeFor(currentFloor()),friends,musicOn&&soundOn&&!document.hidden,onBike()?1.18:1);
}
let muffle=null,hushed=false;
const waterSound=createWaterSound();
const headUnder=()=>{
  if(rideTarget!=null||pipeRide||!inWater(player))return false;
  const level=surfaceAt(player.x+.32,player.y+1.35);
  return level==null||player.y+floatDepth-level>.45;
};
function updateWaterSound(){
  const on=soundOn&&!document.hidden&&mode!=='draw'&&!$('welcome').open,under=on&&headUnder();
  let filling=0;
  for(const span of waterBodiesNow)
    if(Math.abs(span.level-span.shown)>.1&&Math.abs(nearestX(span.x+span.width/2,player.x)-player.x)<span.width/2+6&&Math.abs(span.shown-player.y)<8)filling=.45;
  waterSound.update(audioContext,effects,on,{falls,x:nearestX(player.x+.32,camera.x),y:player.y+.85,under,filling});
  if(muffle&&under!==hushed){
    hushed=under;
    muffle.frequency.setTargetAtTime(under?900:20000,audioContext.currentTime,under?.09:.16);
  }
}
let lastPluck=-1,pluckIndex=0;
function enableAudio(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!soundOn || !Audio || audioContext?.state==='running')return;
  try{
    if(!audioContext||audioContext.state==='closed'){
      audioContext=new Audio();
      master=audioContext.createGain();
      // Everything passes through here, so the whole world goes quiet under water.
      muffle=audioContext.createBiquadFilter?.()||null;
      if(muffle){
        muffle.type='lowpass';muffle.frequency.value=20000;
        master.connect(muffle);muffle.connect(audioContext.destination);
      }else master.connect(audioContext.destination);
      syncSound();
      effects=audioContext.createGain();
      effects.connect(master);
      // Digging happens constantly, so keep it soft and rounded under the music.
      hits=audioContext.createGain();
      hits.gain.value=.25;
      if(audioContext.createBiquadFilter){
        const soften=audioContext.createBiquadFilter();
        soften.type='lowpass';
        soften.frequency.value=1100;
        hits.connect(soften);
        soften.connect(effects);
      }else hits.connect(effects);
      lastKnock=lastHeartTime=lastSwish=lastPluck=-1;
      heartChimes.clear();
      swish=null;
      rainAudio=null;
    }
    audioContext.resume().catch(()=>{});
    // Start a silent sample inside the gesture for touch browsers.
    const primer=audioContext.createBufferSource();
    primer.buffer=audioContext.createBuffer(1,1,audioContext.sampleRate);
    primer.connect(master);
    primer.start();
  }catch{ /* Gameplay remains available without audio. */ }
}
for(const event of ['pointerdown','pointerup','touchend','click','keydown']){
  addEventListener(event,enableAudio,{capture:true,passive:true});
}
// A soft stereo wash with short, scattered raindrops. Reuse the buffer across storms.
let rainAudio=null;
function rainBuffer(audio){
  const rate=24000,length=rate*6;
  const buffer=audio.createBuffer(2,length,rate);
  for(let channel=0;channel<2;channel++){
    const samples=buffer.getChannelData(channel);
    let low=0,body=0;
    for(let i=0;i<length;i++){
      body+=.36*(Math.random()*2-1-body);
      low+=.032*(body-low);
      samples[i]=(body-low)*.42+low*.75;
    }
    for(let drop=0;drop<460;drop++){
      const start=Math.floor(Math.random()*length);
      const pitch=2*Math.PI*(650+Math.random()*2350)/rate;
      const level=.035+Math.random()**3*.32;
      for(let i=0;i<840;i++){
        const envelope=level*Math.min(1,i/12)*Math.exp(-i/140);
        samples[(start+i)%length]+=envelope*(Math.sin(i*pitch*(1+i*.00045))+.42*(Math.random()-.5));
      }
    }
  }
  return buffer;
}
function quietRain(){
  if(!rainAudio?.source)return;
  const now=audioContext.currentTime;
  rainAudio.volume.gain.setTargetAtTime(0,now,.12);
  rainAudio.source.stop(now+.8);
  rainAudio.source=null;
}
function updateRainAudio(){
  if(mode==='draw' || $('welcome').open || !weather.raining || document.hidden || audioContext?.state!=='running' ||
     player.y>=SURFACE+7 || !audioContext.createBiquadFilter){
    quietRain();
    return;
  }
  const audio=audioContext;
  if(!rainAudio?.source){
    const source=audio.createBufferSource(),tone=audio.createBiquadFilter(),volume=audio.createGain();
    source.buffer=rainAudio?.buffer||rainBuffer(audio);
    source.loop=true;
    source.playbackRate.value=weather.name==='mist'?.78:weather.name==='squall'?1:1.14;
    tone.type='lowpass';
    volume.gain.value=0;
    source.connect(tone);
    tone.connect(volume);
    volume.connect(effects);
    source.start(0,Math.random()*source.buffer.duration);
    rainAudio={source,buffer:source.buffer,tone,volume,next:0};
  }
  const now=audio.currentTime;
  if(now<rainAudio.next)return;
  rainAudio.next=now+.12;
  const x=wrapX(Math.floor(player.x+.32));
  let sheltered=false;
  for(let y=0;y<Math.floor(player.y+.3);y++){
    if(solid(world.tiles[y][x])){sheltered=true;break;}
  }
  const depth=Math.max(0,player.y+1.7-SURFACE);
  const strength=weather.name==='mist'?.095:weather.name==='squall'?.17:.25;
  const gust=1+.08*Math.sin(weatherClock*2.3)+.06*Math.sin(weatherClock*4.7);
  const gain=strength*gust*(sheltered?.63:1)*Math.exp(-depth*.45);
  rainAudio.tone.frequency.setTargetAtTime(inWater(player)?480:sheltered?1750:5900,now,.16);
  rainAudio.volume.gain.setTargetAtTime(gain,now,.23);
}
const heartChimes=new Map();
let lastHeartTime=-1;
function heartSound(unlocked){
  const audio=audioContext;
  // A suspended context queues scheduled sources until its clock starts.
  if(!audio||audio.state==='closed'||document.hidden)return;
  const gap=audio.currentTime-lastHeartTime;
  const start=Math.max(audio.currentTime,lastHeartTime+.085);
  lastHeartTime=start;
  // Leave space for the pickup bell even when it comes from a mined tile.
  const level=effects.gain;
  level.cancelScheduledValues?.(audio.currentTime);
  level.setValueAtTime(level.value??1,audio.currentTime);
  level.linearRampToValueAtTime(.6,audio.currentTime+.018);
  level.setValueAtTime(.6,start+.2);
  level.linearRampToValueAtTime(1,start+.58);
  if(!heartChimes.has(unlocked)){
    const rate=audio.sampleRate;
    const buffer=audio.createBuffer(1,Math.ceil(rate*(unlocked ? 1.22 : .97)),rate);
    const samples=buffer.getChannelData(0);
    // One soft, low note. A second joins it when a floor opens.
    const notes=[[0,440,.055]];
    if(unlocked)notes.push([.16,587.33,.05]);
    for(const [start,hz,volume] of notes){
      for(let i=Math.ceil(start*rate);i<samples.length;i++){
        const t=i/rate-start,phase=2*Math.PI*hz*t;
        const envelope=Math.min(1,t/.025)*Math.exp(-6.5*t)*Math.min(1,(samples.length-i)/(.06*rate));
        samples[i]+=volume*envelope*Math.sin(phase);
      }
    }
    heartChimes.set(unlocked,buffer);
  }
  const source=audio.createBufferSource();
  source.buffer=heartChimes.get(unlocked);
  const gain=audio.createGain();
  gain.gain.value=gap<.25 ? .55 : 1;
  source.connect(gain);
  gain.connect(master);
  source.start(start);
}
// One short pitched knock per swing, even if two tiles are hit together.
let lastKnock=-1;
function tapSound(id,hp){
  const audio=audioContext;
  if(!audio||audio.state==='closed'||document.hidden)return;
  const now=audio.currentTime;
  if(now-lastKnock<.07)return;
  lastKnock=now;
  const soft=id==='dirt'||id==='bark'||id==='timber';
  const note=audio.createOscillator(),volume=audio.createGain();
  note.type=soft?'triangle':'sine';
  const pitch=id==='brick'?523.25:soft?(id==='bark'?293.66:220):hp===1?659.25:493.88;
  note.frequency.setValueAtTime(pitch*1.36,now);
  note.frequency.exponentialRampToValueAtTime(pitch,now+.025);
  volume.gain.setValueAtTime(.001,now);
  volume.gain.linearRampToValueAtTime(soft?.067:.078,now+.005);
  volume.gain.exponentialRampToValueAtTime(.001,now+.12);
  note.connect(volume);
  volume.connect(id==='brick'?effects:hits); // Bounces stay bright.
  note.start(now);
  note.stop(now+.13);
}
// Short pentatonic plucks. A swipe plays once, regardless of its length.
function playPlucks(notes,spacing,tail,peak){
  const audio=audioContext;
  if(audio?.state!=='running'||document.hidden)return;
  notes.forEach((hz,i)=>{
    const at=audio.currentTime+i*spacing;
    const tone=audio.createOscillator(),env=audio.createGain();
    tone.type='sine';
    tone.frequency.setValueAtTime(hz*1.04,at);
    tone.frequency.exponentialRampToValueAtTime(hz,at+.035);
    env.gain.setValueAtTime(.0001,at);
    env.gain.linearRampToValueAtTime(peak,at+.009);
    env.gain.exponentialRampToValueAtTime(.0001,at+tail);
    tone.connect(env);
    env.connect(effects);
    tone.start(at);
    tone.stop(at+tail+.01);
  });
}
function placeSound(){
  const now=audioContext?.currentTime;
  if(now==null||now-lastPluck<.095)return;
  if(now-lastPluck>1.2)pluckIndex=0;
  lastPluck=now;
  const scale=[329.63,392,440,523.25,440,392];
  const pitch=scale[pluckIndex++%scale.length];
  playPlucks([pitch,pitch*2],.018,.25,.045);
}
function breakSound(count,material){
  const audio=audioContext;
  if(audio?.state!=='running' || document.hidden || audio.currentTime-lastHeartTime<.15 || audio.currentTime-lastSwish<.075)return;
  lastSwish=audio.currentTime;
  if(!swish){
    const rate=audio.sampleRate,duration=.32;
    swish=audio.createBuffer(1,Math.ceil(rate*duration),rate);
    const samples=swish.getChannelData(0),tau=2*Math.PI;
    let air=0;
    for(let i=0;i<samples.length;i++){
      const t=i/rate;
      air=.83*air+.17*(Math.random()*2-1);
      const wave=Math.sin(Math.PI*Math.min(1,t/.19))**2;
      // A breath of air and a rising glissando under three bell notes.
      samples[i]=wave*(.09*air+.029*Math.sin(tau*(310*t+980*t*t)));
    }
    for(const [start,hz] of [[0,523.25],[.047,659.25],[.095,783.99]]){
      for(let i=Math.ceil(start*rate);i<samples.length;i++){
        const t=i/rate-start;
        const envelope=Math.min(1,t/.009)*Math.exp(-15*t)*Math.min(1,(duration-i/rate)/.04);
        samples[i]+=.052*envelope*(Math.sin(tau*hz*t)+.17*Math.sin(2*tau*hz*t));
      }
    }
  }
  const source=audio.createBufferSource();
  source.buffer=swish;
  source.playbackRate.value=material==='glass'?1.3348:
    ['grass','dirt','bark'].includes(material)?.749:count>1?.8909:1;
  source.connect(hits);
  source.start(audio.currentTime);
}
let swing=null,landingAge=1,stepAge=1,stepWay=1;
const stepTime=.17;
const chips=[];
function scatterChips(x,y,color,count){
  if(reducedMotion)return;
  for(let i=0;i<count;i++){
    const side=i%2?1:-1;
    chips.push({x,y,vx:side*(.5+Math.random()*2),vy:-.8-Math.random()*2.3,
      age:0,size:.045+Math.random()*.075,color:i%3?color:'#fff0bd'});
  }
  if(chips.length>72)chips.splice(0,chips.length-72);
}
const damage=new Map();
const glassStress=new Map();
let nextGlassCheck=0;
function checkGlass(){
  if(stroke.length || digTime<nextGlassCheck)return;
  nextGlassCheck=digTime+.1;
  let broken=0;
  for(let y=1;y<HEIGHT;y++){
    const row=world.tiles[y];
    for(let x=row.indexOf('glass');x>=0;x=row.indexOf('glass',x+1)){
      const key=y*WIDTH+x,above=world.tiles[y-1][x];
      if((above!=='dirt' && above!=='grass') || beamSupport(world.tiles,x,y-1)){
        glassStress.delete(key);
        continue;
      }
      const start=glassStress.get(key)??digTime;
      glassStress.set(key,start);
      if(digTime-start<1.25)continue;
      change(x,y,null);
      pendingFalls.add(key);
      burst(nearestX(x,camera.x),y,'#9dfaff');
      broken++;
    }
  }
  if(broken)breakSound(broken,'glass');
}
const strikeInterval=.29;
let digTime=0;
const pendingFalls=new Set();
function settleOpenings(gaps){
  if(!gaps.size)return;
  const actors=[player,dingDing,...(parents||[])];
  // Let a companion finish stepping into a cleared square before the roof settles.
  for(const friend of parents||[]){
    if(friend.following && friend.path?.length)actors.push(friend.path[0]);
  }
  if(breakingJump && player.vy<0)actors.push({x:player.x,y:player.y-.7});
  let carrying=false;
  const {falls,waiting}=settleStacks(world.tiles,gaps,actors,(x,y,next)=>{
    if(next===null)carrying=!!world.built[y*WIDTH+x];
    change(x,y,next,carrying);
  },(x,y)=>!!world.built[y*WIDTH+x]&&joins(world.tiles[y][x])); // Walls stay where she put them.
  for(const key of waiting)pendingFalls.add(key);
  if(reducedMotion)return;
  const moving=new Set(falls.map(f=>f.from*WIDTH+f.x));
  falling=falling.filter(f=>!moving.has(f.to*WIDTH+f.x)&&world.tiles[f.to][f.x]===f.id);
  for(const f of falls)falling.push({...f,progress:0,duration:Math.sqrt((f.to-f.from)/21)});
}
// Blocks fly into the bag, and the first of each kind says so.
const gathered=new Set(),flyers=[];
function gatherFly(ids,at){
  if(!reducedMotion&&at)for(const [i,id] of ids.slice(0,6).entries())if(flyers.length<14)flyers.push({id,x:at.x,y:at.y,age:-i*.06});
  const id=ids.find(id=>!gathered.has(id));
  if(!id)return;
  gathered.add(id);
  if((world.bag[id]||0)>ids.length||clueTime>0)return;
  showClue('Into your bag: '+materials.find(m=>m.id===id)?.name+'!',3);
}
function finishStroke(byFox=false,dug=false){
  if(!stroke.length)return;
  const gaps=new Set(),broken=new Set();
  let payout=0;
  const counted=new Set(),gained=[];
  const collect=id=>{if(!bagged(id)||freeWater(id))return;id=bagged(id);world.bag[id]=(world.bag[id]||0)+1;gained.push(id);};
  for(const {x,y,old,built} of stroke){
    const key=y*WIDTH+x;
    if((old==='wood'||old==='timber') && world.tiles[y][x]!==old){
      for(const side of [-1,1])gaps.add((y+1)*WIDTH+wrapX(x+side));
    }
    if(built && !allRescued() && !stroke.room && !counted.has(key) && world.tiles[y][x]!==old){
      counted.add(key);
      // Whatever she placed goes back in the bag. A plant that only grew is still there.
      if(!bagged(old)||bagged(old)!==bagged(world.tiles[y][x])||toyOf(old)!==old||world.tiles[y][x]&&toyOf(world.tiles[y][x])!==world.tiles[y][x])collect(old);
    }
    if(world.tiles[y][x]===null){
      if(!stroke.room&&!counted.has(key)){
        counted.add(key);
        if(!allRescued())collect(old);
        if(solid(old)&&old!=='brick'){
          const rare=old==='stone'&&mineral(x,y);
          payout+=rare?5:old==='stone'?2:1;
          if(rare&&!allRescued())collect('wood');
          if(rare)burst(nearestX(x,camera.x),y,'#ffdc51');
        }
      }
      // A doorway keeps its shape when it is cut.
      if(world.tiles[y+1]?.[x]!=='door')gaps.add(y*WIDTH+x);
      if(!stroke.room && solid(old))broken.add(y*WIDTH+x);
    }else if(world.tiles[y+1]?.[x]===null && ['stone','dirt','grass','plant','bud','bloom','bed'].includes(world.tiles[y][x])){
      gaps.add((y+1)*WIDTH+x);
    }
  }
  if(stroke.room || ((stroke.spent||stroke.used||stroke.creative) && !stroke.glade && stroke.length>=4)){
    playPlucks([329.63,392,523.25],.042,.52,.055);
  }else if(!stroke.glade&&(stroke.creative||stroke.spent||stroke.used||stroke.gifts?.length))placeSound();
  stroke.earned=payout+(stroke.flowers||0);
  if(gained.length){stroke.gained=gained;syncShop();gatherFly(gained,stroke[0]);}
  if(payout)earn(payout);
  if(broken.size){
    const first=stroke.find(c=>broken.has(c.y*WIDTH+c.x));
    breakSound(broken.size,first?.old);
    if(!byFox && !reducedMotion){
      const key=broken.values().next().value;
      swing={x:nearestX(key%WIDTH+.5,player.x),y:Math.floor(key/WIDTH)+.5,age:0};
    }
  }
  if(dug)for(const key of broken){
    const id=treasures.findIndex(([x,y])=>y*WIDTH+x===key);
    if(id>=0)takeHeart(id);
  }
  settleOpenings(gaps);
  light=lighting(world.tiles,world.night,sources,powered);
  scanWaterToys();
  history.push(stroke);
  if(history.length>80)history.shift();
  stroke=[];
  markDirty();
}
function releaseFalls(){
  if(stroke.length)return;
  checkGlass();
  if(!pendingFalls.size)return;
  const gaps=new Set(pendingFalls);
  pendingFalls.clear();
  settleOpenings(gaps);
  if(!stroke.length)return;
  // Keep delayed drops in the same reverse order as the edits preceding them.
  if(history.length)history[history.length-1].push(...stroke);
  stroke=[];
  light=lighting(world.tiles,world.night,sources,powered);
  markDirty();
}
function undo(){
  if(mode==='draw'&&!history.at(-1)?.[0]?.drawing)return;
  extension=null;finishStroke();swing=null;const changes=history.pop();if(!changes){hint('Nothing to undo yet.');return;}if(changes.gifts){world.freeGifts.push(...changes.gifts);syncShop();}
  for(const key of changes.bloomed||[])paidBlooms.delete(key);
  for(const id of changes.gained||[])if(world.bag[id]&&!--world.bag[id])delete world.bag[id];
  for(const id of changes.used||[])world.bag[id]=(world.bag[id]||0)+1;
  if(changes.gained||changes.used)syncShop();
  if(changes.earned||changes.spent){world.points=Math.max(0,world.points+(changes.spent||0)-(changes.earned||0));syncShop();}for(const c of [...changes].reverse()){
    if(c.drawing){
      if(c.before)world.stickers[c.key]=c.before;
      else delete world.stickers[c.key];
      paintView=null;
      continue;
    }
    damage.delete(c.y*WIDTH+c.x);
    glassStress.delete(c.y*WIDTH+c.x);
    world.tiles[c.y][c.x]=c.old;
    if(c.built)world.built[c.y*WIDTH+c.x]=true;
    else delete world.built[c.y*WIDTH+c.x];
  }if(changes[0]?.drawing){markDirty();return;}
  gladeClock=0;
  scanWaterToys();falling=[];light=lighting(world.tiles,world.night,sources,powered);rescue();markDirty();hint('All better! Your last change is undone.');}
$('quick-undo').onclick=$('undo').onclick=undo;
function rescue(){if(!overlapsSolid(world.tiles,player.x,player.y))return;for(let r=0;r<HEIGHT;r++)for(let y=Math.max(0,Math.floor(player.y)-r);y<=Math.min(depthLimit(world)-2,Math.floor(player.y)+r);y++)for(let x=Math.floor(player.x)-r;x<=Math.floor(player.x)+r;x++)if(!overlapsSolid(world.tiles,x,y)){player.x=x;player.y=y;player.vy=0;return;}}
rescue();
function returnHome(){
  releaseControls();
  rideTarget=pipeRide=vault=null;
  player.climbing=player.perched=false;
  setExplore(false);
  for(let distance=0;distance<WIDTH/2;distance++){
    const middle=sandbox?38:liftColumn;
    for(const x of [middle-distance,middle+distance]){
      if(overlapsSolid(world.tiles,x,COTTAGE-1.7))continue;
      Object.assign(player,{x:wrapX(x),y:COTTAGE-1.7,vx:0,vy:0});
      setView('start');
      syncRewards();
      markDirty();
      return;
    }
  }
  hint('Dig some space here before travelling to this level.');
}
$('home').onclick=()=>{returnHome();$('help-dialog').close();};
// The way out when Eleanor is stuck. It asks first, so a stray tap loses nothing.
$('go-home').onclick=()=>{releaseControls();toggleToys(false);$('home-ask').showModal();};
$('home-no').onclick=()=>{$('home-ask').close();canvas.focus();};
$('home-yes').onclick=()=>{$('home-ask').close();returnHome();canvas.focus();playPlucks([392,523.25,659.25],.09,.42,.05);};
function syncHomeButton(){
  const hidden=currentFloor()===0&&!inSky()||rideTarget!=null||!!pipeRide||!!nap||mode==='draw';
  if($('go-home').hidden!==hidden)$('go-home').hidden=hidden;
}
function updateDayButton(){$('day').textContent=world.night?'☀':'☾';}
$('day').onclick=()=>{world.night=!world.night;light=lighting(world.tiles,world.night,sources,powered);updateDayButton();markDirty();};updateDayButton();
$('zoom-in').onclick=()=>zoomBy(6);
$('zoom-out').onclick=()=>zoomBy(-6);
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();}else if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();}else{hint('Already filling your screen! Use Share → Add to Home Screen for app mode.');}}catch{hint('For app mode on iPad: Share → Add to Home Screen.');}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Enter full screen');});
const backupKey = SAVE_KEY + '-previous';
try {
  $('restore').hidden = !localStorage.getItem(backupKey);
} catch {
  $('restore').hidden = true;
}

function restartLevel(restore,requested=false) {
  const question = restore
    ? 'Swap this world with your previous world?'
    : sandbox ? 'Clear everything and start with plain dirt and sky? What you built becomes your one backup.'
    : 'Start over with an empty hill and a new mine? Your current world will become your one backup.';
  if (!requested && !confirm(question)) return;

  let next;
  try {
    next = restore ? validateWorld(JSON.parse(localStorage.getItem(backupKey))) : createWorld();
    const current = {...world, player: {x: wrapX(player.x), y: player.y}};
    localStorage.setItem(backupKey, JSON.stringify(current));
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    alert('Could not save both worlds. Your current level is still open.');
    return;
  }

  loadWorld(next);
  if(!restore)showWelcome();
  $('restore').hidden = false;
}

function loadWorld(next){
  world = next;
  floatSky(world.tiles);skyGrow=world.sky.open?1:0;
  setExplore(false);
  clearStick();
  keys.clear();
  touches.clear();
  multiTouch = false;
  drag = pinch = hover = feedback = null;
  history = [];
  paidBlooms.clear();
  vault=null;gliding=false;fallen=0;seeds.length=0;seeded.clear();windClock=0;foxRide=false;foxTrip=scent=null;scentIn=4;foxRest=0;puffHits.clear();harpAge=[];Object.assign(whale,whaleHome,{d:0,on:false,wait:0,spout:9});
  stroke = [];
  particles = [];
  player = {...world.player, vx:0, vy:0, grounded:false};
  rescue();
  resetJumpButton();
  gateFlash=liftDirection=jumpBuffer=0;
  jumpHeld=breakingJump=false;
  light = lighting(world.tiles,world.night,sources,powered);
  camera = {x:player.x, y:Math.max(15, player.y+1)};
  follow = true;
  beforeCreative=null;
  initialSize = true;
  resize();
  selected=unlocked('brick')?'brick':'wood';
  for(const item of $('inventory').children)item.dataset.new='false';
  refreshKit();
  setMode('dig');
  updateDayButton();
  dirty = false;
  startPlay();
  $('help-dialog').close();
  canvas.focus();
}
$('reset').onclick = () => restartLevel(false);
$('restore').onclick = () => restartLevel(true);

$('help').onclick=()=>{toggleToys(false);releaseControls();$('help-dialog').showModal();};$('close-help').onclick=()=>{$('help-dialog').close();canvas.focus();};
$('export').onclick=()=>{world.player={x:wrapX(player.x),y:player.y};const url=URL.createObjectURL(new Blob([JSON.stringify(world)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ding-ding-and-the-deep-world.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);hint('World exported. Keep this file to bring your hideaway with you.');};
$('import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5000000)throw new Error('That file is too large for a Ding Ding & the Deep world.');const next=validateWorld(JSON.parse(await file.text()));if(!confirm('Replace this world with the imported world? Export your current world first if you want to keep it.'))return;loadWorld(next);save();hint('Welcome back to your hideaway.');}catch(error){hint(error.message);}finally{e.target.value='';}};
addEventListener('keydown',e=>{if($('victory').open||$('welcome').open||$('lift-math').open||$('studio').open||$('help-dialog').open||$('home-ask').open||$('gem-shop').open||['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();undo();return;}if(mode==='draw'||e.ctrlKey||e.metaKey||e.altKey)return;keys.add(k);if(/^[1-9]$/.test(k))choose(drawerItems[Number(k)-1].id);});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
const stick=$('joystick');
const stickBuffer=20; // Extra touch radius, in CSS pixels.
stick.style.setProperty?.('--stick-buffer',stickBuffer+'px');
let stickPointer=null,stickOrigin=null,quickDirection=0;
function centerStick(){
  for(const k of ['a','d','w','s'])keys.delete(k);
  stick.firstElementChild.style.transform='';
  stick.dataset.direction='';
  if(stickOrigin){
    stickOrigin.axis='';
    stickOrigin.slow=false;
    stickOrigin.pending=0;
  }
}
function clearStick(){
  centerStick();
  stickOrigin=null;
  stickPointer=null;
  quickDirection=0;
}
function moveStick(e){
  if(e.pointerId!==stickPointer)return;
  const dx=e.clientX-stickOrigin.x,dy=e.clientY-stickOrigin.y;
  const distance=Math.hypot(dx,dy),radius=stickOrigin.radius;
  const amount=distance/radius;
  // The center is neutral only until a direction is chosen. Keep steering
  // through the center and beyond the rim until release or a new direction.
  if(amount<.24){
    if(!stickOrigin.axis)centerStick();
    return;
  }
  const ax=Math.abs(dx),ay=Math.abs(dy);
  const horizontal=dx<0?'a':'d',vertical=dy<0?'w':'s';
  const held=stickOrigin.axis;
  const swimming=inWater(player);
  // Keep the chosen direction until a deliberate turn crosses the diagonal.
  const verticalFirst=ay>ax*(held==='y' ? .76 : held==='x' ? 1.32 : 1);
  const diagonal=swimming?Math.min(ax,ay)>.43*Math.max(ax,ay):
    dy<0 && amount>.47 && ay>ax*.87 && ax>ay*.64 && !atDoor() && !onLadder(world.tiles,player);
  const moveX=diagonal||!verticalFirst,moveY=diagonal||verticalFirst;
  for(const key of ['a','d','w','s'])keys.delete(key);
  if(moveX)keys.add(horizontal);
  if(moveY)keys.add(vertical);
  stickOrigin.axis=verticalFirst?'y':'x';
  stickOrigin.slow=amount<.44 && !diagonal;
  stickOrigin.pending=moveY&&!moveX?Math.sign(dy):horizontal;
  stick.dataset.direction=(moveX?horizontal:'')+(moveY?vertical:'');
  const reach=radius*.59*Math.min(1,amount)*(diagonal ? .707 : 1);
  stick.firstElementChild.style.transform='translate('+(moveX?Math.sign(dx)*reach:0)+'px,'+(moveY?Math.sign(dy)*reach:0)+'px)';
}
stick.onpointerdown=e=>{
  if(stickPointer!==null)return;
  const bounds=stick.getBoundingClientRect();
  const x=bounds.left+bounds.width/2,y=bounds.top+bounds.height/2;
  const radius=Math.min(bounds.width,bounds.height)/2;
  if(Math.hypot(e.clientX-x,e.clientY-y)>radius+stickBuffer)return;
  e.preventDefault();
  stick.setPointerCapture(e.pointerId);
  toggleToys(false);
  quickDirection=0;
  stickOrigin={x,y,radius};
  stickPointer=e.pointerId;
  setExplore(false);
  hover=null;
  moveStick(e);
};
stick.onpointermove=moveStick;
stick.onpointerup=stick.onpointercancel=e=>{
  if(e.pointerId!==stickPointer)return;
  const tap=e.type==='pointerup'?stickOrigin.pending:0;
  clearStick();
  quickDirection=tap;
};
// If a browser drops capture, track the same finger until its actual release.
document.addEventListener('pointermove',e=>{
  if(e.pointerId===stickPointer && e.target!==stick)moveStick(e);
},true);
document.addEventListener('pointerup',stick.onpointerup,true);
document.addEventListener('pointercancel',stick.onpointercancel,true);
// A separate right-thumb action leaves the left thumb free to steer.
const jumpButton=$('jump');
function resetJumpButton(){
  jumpFinger=null;
  jumpQueued=false;
  edgeGrace=0;
  jumpButton.dataset.held='false';
}
function requestJump(){
  if(mode==='draw'||rideTarget!=null || $('welcome').open || liftMath.open)return;
  setExplore(false);
  follow=true;
  jumpQueued=true;
}
jumpButton.onpointerdown=e=>{
  if(mode==='draw'||jumpFinger!==null)return;
  e.preventDefault();
  jumpFinger=e.pointerId;
  jumpButton.setPointerCapture(e.pointerId);
  jumpButton.dataset.held='true';
  requestJump();
};
jumpButton.onpointerup=jumpButton.onpointercancel=jumpButton.onlostpointercapture=e=>{
  if(e.pointerId!==jumpFinger)return;
  jumpFinger=null;
  jumpButton.dataset.held='false';
  if(e.type!=='pointerup')jumpQueued=false;
};
jumpButton.onclick=e=>{if(e.detail===0)requestJump();};
function releaseControls(){
  resetJumpButton();
  clearStick();
  keys.clear();
  touches.clear();
  drag=pinch=hover=null;
  multiTouch=false;
  boarding=jumpBuffer=liftDirection=0;
  jumpHeld=false;
  finishStroke();
}
addEventListener('blur',releaseControls);
function pointer(e){const r=canvas.getBoundingClientRect();return {sx:e.clientX-r.left,sy:e.clientY-r.top,x:Math.floor((e.clientX-r.left-screenW/2)/tileSize+camera.x),y:Math.floor((e.clientY-r.top-screenH/2)/tileSize+camera.y)};}
let gateFlash=0,rideTarget=null,jumpHeld=false,jumpBuffer=0,breakingJump=false,liftDirection=0;
function currentFloor(){
  return Math.min(world.hearts,stageAt(player.y+1.35));
}
// The elevator can also go up, once three sky gems have built it that far.
let skyGrow=world.sky.open?1:0;
const inSky=()=>player.y+1.7<=-6;
const stopHere=()=>inSky()?skyDeck:liftStops[currentFloor()];
const skyKnown=()=>world.sky.open||world.sky.gems.length>0;
const levelName=()=>sandbox?'Build':inSky()?'Sky':'Level '+(currentFloor()+1);
let doorFlash=0,doorOpen=0,heartGuide=0,boarding=0;
// A swimmer can approach the landing from above, below or either side.
function waterDock(){
  const y=liftStops[currentFloor()]-1.7;
  if(!inWater(player) && wrapX(Math.floor(player.x+.32))!==liftColumn)return null;
  if(!water.has((liftStops[currentFloor()]-1)*WIDTH+liftColumn))return null;
  const x=nearestX(liftColumn+.16,player.x);
  const dx=x-player.x,dy=y-player.y;
  if(Math.abs(dx)>3 || Math.abs(dy)>3)return null;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)*8));
  for(let i=1;i<=steps;i++){
    if(overlapsSolid(world.tiles,player.x+dx*i/steps,player.y+dy*i/steps))return null;
  }
  return {x,y};
}
function nearLift(){
  if(sandbox)return false;
  if(rideTarget!=null)return false;
  if(atDoor() || waterDock())return true;
  if(inWater(player))return false;
  const dx=nearestX(liftColumn+.16,player.x)-player.x;
  if(Math.abs(dx)>2.5 || Math.abs(player.y+1.7-stopHere())>.13 || Math.abs(player.vy)>.1)return false;
  // A short automatic walk must never cross a wall or an open pit.
  const steps=Math.ceil(Math.abs(dx)*5);
  for(let i=0;i<steps;i++){
    const x=player.x+dx*i/steps;
    if(overlapsSolid(world.tiles,x,player.y))return false;
    const col=wrapX(Math.floor(x+.32));
    const platform=col===liftColumn || (currentFloor()>0 && col===liftColumn+1);
    if(!platform&&!overlapsSolid(world.tiles,x,player.y+.16))return false;
  }
  return true;
}
function boardLift(dir){
  const stop=currentFloor()+dir;
  if(boarding||rideTarget!=null||mode==='draw')return;
  const skyward=inSky()?dir>0:currentFloor()===0&&dir<0;
  if(!nearLift()||!skyward&&(inSky()||stop<0||stop>world.hearts)){doorFlash=1.8;return;}
  releaseControls();
  setExplore(false);
  follow=true;
  if(atDoor())callLift(dir);
  else boarding=dir;
}
$('ride-down').onclick=()=>boardLift(1);
function atDoor(){
  return rideTarget==null && wrapX(Math.floor(player.x+.32))===liftColumn &&
    Math.abs(player.y+1.7-stopHere())<.13 && Math.abs(player.vy)<.1;
}
function askForScuba(){
  showClue('The ocean is next! Swim across the pool to get the scuba gear \u2192',7);
  playPlucks([392,330],.12,.3,.04);
}
function callLift(direction,fromStick=false){
  if(mode==='draw'||rideTarget!=null || liftMath.open)return;
  const from=currentFloor(),to=from+direction;
  if(atDoor()&&(inSky()?direction>0:from===0&&direction<0)){
    if(inSky()||world.sky.open)startRide(inSky()?liftStops[0]:skyDeck,direction,fromStick);
    else{boarding=0;if(skyKnown()&&clueTime<=0)skyClue();}
    return;
  }
  if(inSky()){doorFlash=1.8;return;}
  if(atDoor() && direction>0 && to===oceanLevel && !world.hasScuba && (world.hearts>=to || world.bank>=fares[from])){
    boarding=0;
    askForScuba();
    return;
  }
  if(!atDoor() || to<0 || to>world.hearts){doorFlash=1.8;return;}
  startRide(liftStops[to],direction,fromStick);
}
function startRide(stop,direction,fromStick){
  const x=nearestX(liftColumn,player.x),y=stopHere()-1.7,target=stop-1.7;
  setExplore(false);
  toggleToys(false);
  if(!fromStick){clearStick();keys.clear();}
  burst(player.x,player.y,'#ffe697');
  Object.assign(player,{x:x+.16,y,vx:0,vy:0,grounded:false});
  burst(player.x,player.y,'#ffe697');
  playPlucks(direction>0?[440,329.63,261.63]:[261.63,329.63,440],.105,.48,.061);
  rideTarget=target;
  dingDing.path=[];
  dingDing.scouting=dingDing.moving=false;
  follow=true;
  syncRewards();
}
$('lift-up').onclick=()=>boardLift(-1);
function takeHeart(id,viewX=camera.x){
  if(!claimHeart(world,id))return;
  const [x,y]=treasures[id];
  reward(nearestX(x,camera.x),y,10,true);
  // Show the exact pickup travelling into the meter even when the camera moves.
  if(!reducedMotion && typeof document.body?.animate==='function'){
    const start=canvas.getBoundingClientRect(),end=$('badges').getBoundingClientRect();
    const sx=start.left+screenW/2+(nearestX(x+.5,viewX)-camera.x)*tileSize;
    const sy=start.top+screenH/2+(y+.5-camera.y)*tileSize;
    const icon=document.createElement('span');
    icon.className='heart-flight';
    icon.textContent='\u25c6';
    icon.setAttribute('aria-hidden','true');
    document.body.append(icon);
    const animation=icon.animate([
      {left:sx+'px',top:sy+'px',opacity:1},
      {left:sx+'px',top:(sy-24)+'px',opacity:1,offset:.22},
      {left:(end.left+end.width*.6)+'px',top:(end.top+end.height/2)+'px',opacity:.8}
    ],{duration:520,easing:'ease-in-out'});
    animation.onfinish=animation.oncancel=()=>icon.remove();
  }
}
function foxDig(x,y){
  if(!world.hasPick||y<0)return false;
  const blocks=foxBlocks(world.tiles,x,y,depthLimit(world));
  // The cottage floor is home, not a tunnel.
  if(blocks.some(b=>protectedBlock(world,b.x,b.y)||cottageTile(b.x,b.y)))return false;
  if(dingDing.scouting && blocks.some(b=>!['grass','dirt','stone','bark','leaves'].includes(world.tiles[b.y][wrapX(b.x)])))return false;
  if(!blocks.length || stroke.length || rideTarget!=null)return false;
  for(const block of blocks){
    strikeBlock(wrapX(block.x),block.y,dingDing);
  }
  finishStroke(true);
  return true;
}
function litForFox(x,y){
  const col=wrapX(Math.floor(x+.32)),row=Math.floor(y+1.35);
  return row<0 || (row<SURFACE&&!world.night) || light[row]?.[col]>.08 ||
    world.tiles[row]?.[col]==='rail' || water.has(row*WIDTH+col);
}
function tapFox(){
  if(foxTrip)return;
  if(dingDing.waiting){choose('lamp');return;}
  if(scent){
    foxTrip={...scent,i:0,back:false,stuck:0,start:{x:dingDing.x,y:dingDing.y}};
    scent=null;
    playPlucks([659.25,987.77,1318.5],.06,.3,.04);
    return;
  }
  const x=Math.floor(dingDing.x+.32),y=Math.floor(dingDing.y+1.35);
  const side=dingDing.direction;
  for(const [dx,dy] of [[side,0],[side,-1],[-side,0],[-side,-1],[0,1],[0,-2]]){
    const col=x+dx,row=y+dy;
    if(row<0||row>=depthLimit(world))continue;
    const tile=world.tiles[row][wrapX(col)];
    if(!solid(tile)||protectedBlock(world,col,row))continue;
    if(dx)dingDing.direction=dx;
    strikeBlock(wrapX(col),row,dingDing);
    finishStroke(true);
    return;
  }
  burst(x,y,'#ffe59e');
}
// Ding Ding's nose. A gem or chest close by makes a scent; a tap sends him for it.
let foxTrip=null,scent=null,scentIn=6,foxRest=0,scentTold=false;
const foxSoft=(x,y)=>world.hasPick&&y<depthLimit(world)&&['grass','dirt','stone','bark','leaves'].includes(world.tiles[y]?.[wrapX(x)])&&
  !protectedBlock(world,x,y)&&!cottageTile(wrapX(x),y);
const foxOpen=(x,y)=>y>=0&&y<depthLimit(world)&&!solid(world.tiles[y]?.[wrapX(x)]);
function sniff(){
  const x=Math.floor(dingDing.x+.32),y=Math.floor(dingDing.y+1.35),near=[];
  const smell=(kind,id,[tx,ty])=>{
    const cx=nearestX(tx,x),d=Math.hypot(cx-x,ty-y);
    // She can reach the ones right beside her on her own.
    if(d<=9&&Math.hypot(nearestX(tx+.5,player.x)-player.x-.32,ty+.5-player.y-.85)>3)near.push({kind,id,x:cx,y:ty,d});
  };
  treasures.forEach((at,id)=>{if(availableHeart(world,id))smell('gem',id,at);});
  artChests.forEach((at,id)=>{if(!world.finds[id]&&at[1]<depthLimit(world))smell('chest',id,at);});
  for(const to of near.sort((a,b)=>a.d-b.d).slice(0,3)){
    const path=sniffPath(foxOpen,foxSoft,{x,y},to);
    if(path?.length)return {...to,path};
  }
  return null;
}
function endTrip(){
  foxTrip=null;foxRest=6;
  dingDing.vy=0;dingDing.moving=dingDing.scouting=false;
  const x=nearestX(player.x,dingDing.x);
  if(Math.abs(player.y-dingDing.y)<.5&&Math.abs(x-dingDing.x)<8)
    Object.assign(dingDing,{path:[{x:player.x,y:player.y}],last:{x:player.x,y:player.y},previousPlayer:{x:player.x,y:player.y}});
  else dingDing=createCompanion(player,world.tiles,litForFox);
}
function fetchStep(dt){
  const trip=foxTrip,goal=trip.back?trip.i<0:trip.i>=trip.path.length;
  if(Math.hypot(nearestX(dingDing.x,player.x)-player.x,dingDing.y-player.y)>20){endTrip();return;}
  if(goal&&!trip.back){
    if(trip.kind==='chest'){if(!world.finds[trip.id])findArt(trip.id);}
    else if(availableHeart(world,trip.id))takeHeart(trip.id);
    trip.back=true;trip.i=trip.path.length-2;
    return;
  }
  const cell=trip.path[trip.i],to=goal?trip.start:{x:cell.x+.18,y:cell.y-.7};
  dingDing.moving=true;
  if(!goal&&solid(world.tiles[cell.y][wrapX(cell.x)])){
    trip.stuck+=dt;
    if(trip.back||trip.stuck>4||!foxSoft(cell.x,cell.y)){endTrip();return;}
    if(cell.x+.18!==dingDing.x)dingDing.direction=Math.sign(cell.x+.18-dingDing.x)||dingDing.direction;
    if(!stroke.length){strikeBlock(wrapX(cell.x),cell.y,dingDing);finishStroke(true);}
    return;
  }
  trip.stuck=0;
  const dx=to.x-dingDing.x,dy=to.y-dingDing.y,d=Math.hypot(dx,dy),step=Math.min(d,dt*9);
  if(Math.abs(dx)>.05)dingDing.direction=Math.sign(dx);
  if(d>.001){dingDing.x+=dx/d*step;dingDing.y+=dy/d*step;}
  if(step>=d-.001){if(goal)endTrip();else trip.i+=trip.back?-1:1;}
}
function updateNose(dt){
  foxRest=Math.max(0,foxRest-dt);
  if((scentIn-=dt)>0)return;
  scentIn=.5;
  scent=foxRest||!world.hasPick||dingDing.waiting||foxRide||inSky()||allRescued()?null:sniff();
  if(scent&&!scentTold&&clueTime<=0){
    scentTold=true;
    showClue(scent.kind==='gem'?'Ding Ding smells a gem! Tap the fox to fetch it.':'Ding Ding smells treasure! Tap the fox to fetch it.',6);
  }
}
function drawScent(ox,oy,s,t){
  if(!scent||foxTrip)return;
  const way=[{x:dingDing.x+.32+dingDing.direction*.5,y:dingDing.y+1.25},...scent.path.map(p=>({x:p.x+.5,y:p.y+.5}))],n=Math.min(5,way.length-1);
  // Curls of scent drift off along the way he would go.
  for(let i=0;i<4;i++){
    const p=((reducedMotion?.2:t*.5)+i/4)%1*n,a=way[Math.floor(p)],b=way[Math.min(n,Math.floor(p)+1)],f=p%1;
    ctx.globalAlpha=Math.sin(Math.PI*p/n)*.85;
    star(ox+(a.x+(b.x-a.x)*f)*s,oy+(a.y+(b.y-a.y)*f+Math.sin(t*4+i*2)*.12)*s,s*.15,i%2?'#ffd0ea':'#ffe99a');
  }
  ctx.globalAlpha=1;
  const x=ox+(dingDing.x+.32)*s,y=oy+(dingDing.y+.12+(reducedMotion?0:Math.sin(t*4)*.06))*s,r=s*.2;
  oval(x-s*.12,y+s*.5,s*.08,s*.08,'#fff8ee');oval(x,y,s*.46,s*.4,'#fff8ee');
  if(scent.kind==='gem'){
    facet([[x-r*.6,y-r],[x+r*.6,y-r],[x+r,y-r*.3],[x-r,y-r*.3]],'#ffb9d8');
    facet([[x-r,y-r*.3],[x,y-r*.3],[x,y+r*1.1]],'#ff6fab');facet([[x,y-r*.3],[x+r,y-r*.3],[x,y+r*1.1]],'#d63c86');
  }else{rect(x-r,y-r*.7,r*2,r*1.5,'#7c3769');rect(x-r*.85,y-r*.55,r*1.7,r*.5,'#ffab54');rect(x-r*.2,y-r*.2,r*.4,r*.6,'#fff1a2');}
}
function hitFox(p){
  const x=p.sx==null?p.x+.5:(p.sx-screenW/2)/tileSize+camera.x;
  const y=p.sy==null?p.y+.5:(p.sy-screenH/2)/tileSize+camera.y;
  const dx=(x-dingDing.x-.32)*dingDing.direction;
  if(scent&&Math.abs(dx)<=.9&&y>=dingDing.y-.45&&y<=dingDing.y+1.84)return true; // The bubble counts too.
  return dx>=-.86 && dx<=.84 && y>=dingDing.y+.4 && y<=dingDing.y+1.84;
}
function heartAtPointer(p){
  const x=(p.sx-screenW/2)/tileSize+camera.x;
  const y=(p.sy-screenH/2)/tileSize+camera.y;
  // Never steal a tap on a neighboring toy, chest or elevator.
  const exact=treasures.findIndex(([tx,ty])=>tx===wrapX(p.x)&&ty===p.y);
  if(availableHeart(world,exact))return exact;
  const tile=world.tiles[p.y]?.[wrapX(p.x)];
  const interactive=machineTypes.includes(tile)||['plant','bud','bloom','rail'].includes(tile)||
    artChests.some(([tx,ty],i)=>!world.finds[i]&&tx===wrapX(p.x)&&ty===p.y);
  if(interactive)return -1;
  let nearest=-1,best=Math.max(.56,Math.min(.84,22/tileSize));
  treasures.forEach(([tx,ty],id)=>{
    if(!availableHeart(world,id))return;
    const distance=Math.hypot(nearestX(tx+.5,x)-x,ty+.5-y);
    if(distance<best){best=distance;nearest=id;}
  });
  return nearest;
}
function occupiedByFriend(x,y){
  return [dingDing,...(parents||[])].some(a=>wrapX(x-a.x+.98)<1.61 && y+1>a.y+.02 && y<a.y+1.68);
}
function goldTarget(p){
  if(mode!=='build'||selected!=='wood'||p.y<=0||p.y>=depthLimit(world))return p;
  const x=wrapX(p.x),above=p.y-1;
  if(!['grass','dirt'].includes(world.tiles[p.y]?.[x]))return p;
  // A second tap on the same bank must not replace the soil under the new beam.
  if(world.tiles[above][x]===null || world.tiles[above][x]==='wood')return {...p,y:above};
  return p;
}
// Tapping a placed object again, with the same toy selected, takes it away.
let placed={key:-1,at:0};
function tappedAgain(p){
  const x=wrapX(p.x),key=p.y*WIDTH+x,id=world.tiles[p.y]?.[x];
  if(mode!=='build' || drag?.painting || drag?.aim || !world.built[key])return false;
  // Plants grow when tapped, so only a full bloom can be picked.
  if(selected==='plant'?id!=='bloom':toyOf(id)!==selected)return false;
  return placed.key!==key || digTime-placed.at>.35; // Ignore an accidental double tap.
}
// Full hives drip. Tap one in any mode to collect the honey.
function collectHoney(p){
  const key=p.y*WIDTH+wrapX(p.x);
  if(drag?.painting || world.tiles[p.y]?.[wrapX(p.x)]!=='hive' || !(world.honey[key]>=1) || p.y>=depthLimit(world))return false;
  world.honey[key]=0;
  earn(25);
  burst(p.x,p.y,'#ffc93c');
  playPlucks([392,494,587,784],.07,.4,.05);
  reachWaterGoal('honey');
  markDirty();
  return true;
}
function placeDoor(p){
  const spot=p.y>=0&&p.y<depthLimit(world)&&doorSpot(world,p.x,p.y);
  if(!spot||spot.y>=depthLimit(world)){
    feedback={x:p.x,y:p.y,life:.5};
    showClue('Doors stand on a block! Tap a wall, or just above a block.',4);
    return;
  }
  if(!payFor('door',spot.y))return;
  if(spot.clear)change(spot.x,spot.y-1,null);
  change(spot.x,spot.y,'door',true);
  placed={key:spot.y*WIDTH+spot.x,at:digTime};
  doorTold={k:spot.y*WIDTH+spot.x,wait:1.6};
  playPlucks([392,523.25],.09,.3,.04);
  burst(p.x,spot.y,'#8fd6cf');markDirty();
}
// One rope toy, two shapes. A swipe picks: across for a bridge, up or down for a
// ladder. A tap looks at the place: the rim of a hole with a far side gets a
// bridge, a tap beside a ladder or bridge carries it on, anything else a ladder.
let ropeForced=null;
function ropeShape(x,y){
  if(ropeForced)return ropeForced;
  if(drag?.painting)return drag.axis==='x'?'bridge':'ladder';
  const at=(c,r)=>world.tiles[r]?.[wrapX(c)]??null;
  if([at(x,y-1),at(x,y+1)].some(id=>id==='ladder')||at(x,y-1)==='bridge')return 'ladder';
  if(at(x-1,y)==='bridge'||at(x+1,y)==='bridge')return 'bridge';
  if([-1,1].some(d=>at(x+d,y)==='ladder')&&!solid(at(x,y+1))&&span(world.tiles,x,y).length)return 'bridge';
  const rim=[-1,1].some(d=>solid(at(x+d,y))&&!solid(at(x+d,y-1)));
  return rim&&!solid(at(x,y+1))&&span(world.tiles,x,y).length?'bridge':'ladder';
}
// Water works the same way. A swipe lays pipe, and so does a tap that carries a
// pipe on. A tap on a floor wells up as a spring; anywhere higher it falls.
function waterShape(x,y){
  if(ropeForced)return ropeForced;
  if(drag?.painting)return 'pipe';
  const at=(c,r)=>world.tiles[r]?.[wrapX(c)]??null;
  if([[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>at(x+dx,y+dy)==='pipe'))return 'pipe';
  if(solid(at(x,y-1))&&!solid(at(x,y+1)))return 'waterfall';
  return solid(at(x,y+1))?'spring':'waterfall';
}
function edit(p,remove){
  if(collectHoney(p))return;
  // Either half of a door is the door.
  if((remove||selected==='door')&&world.tiles[p.y]?.[wrapX(p.x)]===null&&world.tiles[p.y+1]?.[wrapX(p.x)]==='door')p={...p,y:p.y+1};
  if(!remove && tappedAgain(p)){
    const bed=selected==='bed'?bedRun(wrapX(p.x),p.y):null;
    change(wrapX(p.x),p.y,null);
    if(bed?.wide===2){const other=wrapX(bed.left+(bed.half?0:1));if(world.built[p.y*WIDTH+other])change(other,p.y,null);}
    stroke.removed=true;
    extension=null;
    burst(p.x,p.y,'#c6a0ef');
    return;
  }
  if(!remove&&selected==='door'&&mode==='build'){if(!drag?.painting)placeDoor(p);return;}
  if(!remove){
    const target=goldTarget(p);
    if(target!==p){
      if(!aimAllowed(target))return;
      p=target;
    }
  }
  if(remove && cottageTile(p.x,p.y)){
    strikeBlock(wrapX(p.x),p.y,player,!drag?.painting&&!drag?.mining);
    return;
  }
  if(!drag?.painting && wrapX(p.x)===liftColumn && mode!=='room'){
    const floor=liftStops.findIndex(stop=>p.y>=stop-2&&p.y<stop);
    if(floor>=0){
      if(floor!==currentFloor()){doorFlash=1.8;return;}
      boardLift(floor===0?1:floor===world.hearts?-1:p.y===liftStops[floor]-2?-1:1);
      return;
    }
  }
  if(!drag?.painting){
    const heart=treasures.findIndex(([x,y])=>x===wrapX(p.x)&&y===p.y);
    if(availableHeart(world,heart)){
      takeHeart(heart);
      return;
    }
  }
  const chest=artChests.findIndex(([x,y],i)=>!world.finds[i] && y<depthLimit(world) && x===wrapX(p.x) && y===p.y);
  if(chest>=0 && !solid(world.tiles[p.y][wrapX(p.x)])){
    findArt(chest);
    return;
  }
  if(['build','dig','hand'].includes(mode) && !drag?.painting && !drag?.aim && rideTarget==null && hitFox(p)){
    tapFox();
    return;
  }
  if((mode==='hand'||remove)&&!drag?.painting&&playWater(p))return;
  if(mode==='hand'){if(!drag?.painting&&world.tiles[p.y]?.[wrapX(p.x)]==='bed'&&bedNear()?.y===p.y)climbIn();return;}
  if(!world.hasPick&&remove){if(!interact(p))guideToPick();return;}
  if(wrapX(p.x)===liftColumn && p.y>=COTTAGE-2 && mode!=='room')return;
  if(p.y+(mode==='room'&&!remove?3:0)>=depthLimit(world)){
    gateFlash=2;
    return;
  }
  if(!remove && mode==='build' && isLight(selected) &&
     (world.tiles[p.y]?.[wrapX(p.x)]!==null || water.has(p.y*WIDTH+wrapX(p.x)))){
    feedback={x:p.x,y:p.y,life:.5};
    return;
  }
  if((!remove || drag?.guide) && !drag?.painting && !drag?.aim && interact(p)) return;
  if(p.y<0||p.y>=HEIGHT)return;
  if(mode==='room'&&!remove){
    // Plan the whole room first so an invalid or identical room costs nothing.
    const plan=new Map();
    const valid=makeRoom(world.tiles,p.x,p.y,player,(x,y,id)=>plan.set(y*WIDTH+x,{x,y,id}));
    if(!valid){hint('Try a little deeper underground.');return;}
    const edits=[...plan.values()].filter(({x,y,id})=>world.tiles[y][x]!==id);
    if(!edits.length || edits.some(e=>solid(e.id)&&occupiedByFriend(e.x,e.y)) || !payFor('room'))return;
    stroke.room=true;
    for(const {x,y,id} of edits)change(x,y,id,false);
    burst(p.x,p.y,'#ffdf79');
    return;
  }
  const column=wrapX(p.x),old=world.tiles[p.y][column],next=remove?null:selected==='ladder'?ropeShape(column,p.y):selected==='pipe'?waterShape(column,p.y):selected;if(old===next)return;
  if(next==='bridge'&&old==='ladder')return; // It ties itself to a ladder in its way.
  if(!remove&&solid(next)&&wrapX(p.x-player.x+1)<1.65&&p.y+1>player.y&&p.y<player.y+1.7){hint('Walk a little to the side, then build here.');return;}
  if(solid(next)&&occupiedByFriend(column,p.y))return;
  if(remove && (old==='stone'||old==='timber')){
    strikeBlock(column,p.y,player,!drag?.painting&&!drag?.mining);
    return;
  }
  // Keep painted routes intact when another stroke crosses them.
  if(!remove && drag?.painting && !(next==='ladder'&&old==='bridge') && (world.built[p.y*WIDTH+column] || old==='wood' || old==='spring' || old==='waterfall'))return;
  // Leave hearts out in the open, however quickly the wall goes up.
  if(!remove&&solid(next)&&treasures.some(([x,y],id)=>x===column&&y===p.y&&availableHeart(world,id)))return;
  if(!remove && !payFor(next,p.y))return;
  change(column,p.y,next,true);
  if(next==='bed'&&!drag?.painting){
    // A bed is two tiles long whenever there is room.
    const side=[1,-1].find(d=>world.tiles[p.y][wrapX(column+d)]===null&&solid(world.tiles[p.y+1]?.[wrapX(column+d)])&&!water.has(p.y*WIDTH+wrapX(column+d))&&wrapX(column+d)!==liftColumn&&
      !treasures.some(([x,y],i)=>x===wrapX(column+d)&&y===p.y&&availableHeart(world,i)));
    if(side)change(wrapX(column+side),p.y,'bed',true);
  }
  if(next==='ladder'&&!drag?.painting){
    // Up to the bridge overhead first, then down to the floor.
    const up=reachBridge(world.tiles,water,column,p.y);
    const down=unroll(world.tiles,water,column,p.y,depthLimit(world));
    if(up.length&&!down.length)for(let r=p.y+1;r<depthLimit(world)&&down.length<14&&world.tiles[r][column]===null&&!water.has(r*WIDTH+column);r++)down.push(r);
    for(const r of [...up,...down]){
      if(!payFor('ladder',r))break;
      change(column,r,'ladder',true);
    }
  }
  if(next==='bridge'&&!drag?.painting)for(const c of span(world.tiles,column,p.y)){
    if(c===liftColumn||!payFor('ladder',p.y))break;
    change(c,p.y,'bridge',true);
  }
  if(!remove&&inGlade(p.y))gladeNote(column,p.y);
  placed={key:p.y*WIDTH+column,at:digTime};
  if(!remove && (solid(next)||next==='ladder'))extension={x:column,y:p.y,id:next,until:digTime+4};
  if(next==='brick'||next==='prism'||isLight(next))completeTask(isLight(next)?'lamp':next,column,p.y);if(isLight(next)||isLight(old))gladeClock=0;burst(p.x,p.y,remove?'#c6a0ef':materials.find(m=>m.id===selected)?.color||'#ffc485');markDirty();

}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  // A tap wakes her early.
  if(nap){if(nap.age>1)nap.age=Math.max(nap.age,napLength()*.94);return;}
  // A resting second finger must not move the view or cancel the active stamp.
  if(mode==='draw' && (touches.size || e.button===1 || e.button===2))return;
  canvas.focus();
  const p=pointer(e);
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,p);
  if(touches.size>1){
    multiTouch=true;
    setView('normal');
    finishStroke();
    drag=null;
    hover=null;
    const [a,b]=touches.values();
    const mx=(a.sx+b.sx)/2,my=(a.sy+b.sy)/2;
    pinch={distance:Math.max(1,Math.hypot(a.sx-b.sx,a.sy-b.sy)),size:tileSize,
      x:camera.x+(mx-screenW/2)/tileSize,y:camera.y+(my-screenH/2)/tileSize};
    follow=false;
    return;
  }
  const pan=mode!=='draw' && (mode==='look'||e.button===1||e.shiftKey);
  const dismiss=!$('toybox').hidden;
  if(dismiss) toggleToys(false);
  drag={pan,dismiss,last:p,hold:0,pending:[],started:e.timeStamp,visited:new Set(),heart:heartAtPointer(p),id:e.pointerId,remove:mode!=='hand'&&(e.button===2||mode==='dig'),
    sx:p.sx,sy:p.sy,cx:camera.x,cy:camera.y};
  drag.guide=(mode==='dig'||mode==='hand') && !pan && !dismiss && e.pointerType==='touch' && e.button!==2;
  if(!dismiss)follow=false;
  hover=buildingTouch()?p:null;
  if(mode==='draw'&&!pan&&!dismiss&&!drag.remove){
    drag.stamping=true;
    drag.touch=e.pointerType==='touch';
  }
};
function buildingTouch(){
  return mode==='build' && drag && !drag.remove && !drag.pan && !drag.dismiss && !multiTouch;
}
// A held brush moves just one block. Keep the preview and release rules identical.
function aimAllowed(p){
  const x=wrapX(p.x),y=p.y,k=y*WIDTH+x;
  if(y<0 || y>=HEIGHT || y>=depthLimit(world) || (x===liftColumn && y>=COTTAGE-2))return false;
  const old=world.tiles[y][x];
  if(toyOf(old)===selected || machineTypes.includes(old)||['plant','bud','bloom','rail'].includes(old))return false;
  if(isLight(selected) && (old!==null || water.has(k)))return false;
  if(solid(selected) && (occupiedByFriend(x,y) ||
    (wrapX(x-player.x+1)<1.65&&y+1>player.y&&y<player.y+1.7)))return false;
  if(artChests.some(([tx,ty],i)=>!world.finds[i]&&tx===x&&ty===y))return false;
  if(treasures.some(([tx,ty],i)=>tx===x&&ty===y&&availableHeart(world,i)))return false;
  return allRescued()||world.bag[selected]>0||freeWater(selected)||world.freeGifts.includes(selected)||prices[selected]<=world.points;
}
function steadyTile(p){
  // A little hysteresis prevents flickering back and forth at a grid line.
  const x=camera.x+(p.sx-screenW/2)/tileSize,y=camera.y+(p.sy-screenH/2)/tileSize;
  return {...p,x:Math.abs(x-drag.last.x-.5)<.59?drag.last.x:p.x,
    y:Math.abs(y-drag.last.y-.5)<.59?drag.last.y:p.y};
}
function aimAt(p){hover=steadyTile(p);}
function aimStamp(p,e){
  drag.last=drag.touch?steadyTile(p):p;
  // Pointer capture keeps sending events even over the toolbar and off screen.
  const target=document.elementFromPoint?.(e.clientX,e.clientY);
  drag.cancelStamp=p.sx<0||p.sy<0||p.sx>=screenW||p.sy>=screenH||
    !!target?.closest?.('button,dialog,#toybox')||drag.last.y<0||drag.last.y>=depthLimit(world);
}
// Fill every tile crossed between samples, including a fast swipe's last tile.
function paintTo(p){
  // A ladder is one column, and a bridge one row, even when a finger drifts across tile edges.
  if(!drag.remove && selected==='ladder'){
    drag.axis??='y';
    p=drag.axis==='x'?{...p,y:drag.last.y}:{...p,x:drag.last.x};
  }
  if(buildingTouch() && selected!=='ladder'){
    // Keep a slightly wobbly swipe on its row until the finger turns a corner.
    const dx=p.sx-drag.last.sx,dy=p.sy-drag.last.sy;
    const col=camera.x+(p.sx-screenW/2)/tileSize,row=camera.y+(p.sy-screenH/2)/tileSize;
    if(Math.abs(row-drag.last.y-.5)<.75 && (drag.axis==='x'||Math.abs(dx)>2*Math.abs(dy))){
      p={...p,y:drag.last.y};
    }else if(Math.abs(col-drag.last.x-.5)<.75 && (drag.axis==='y'||Math.abs(dy)>2*Math.abs(dx))){
      p={...p,x:drag.last.x};
    }
    if(p.x!==drag.last.x)drag.axis='x';
    else if(p.y!==drag.last.y)drag.axis='y';
  }
  drag.painting=true;
  const {x,y}=drag.last;
  const count=stroke.length;
  const dx=p.x-x,dy=p.y-y;
  const steps=Math.max(1,Math.abs(dx),Math.abs(dy));
  for(let i=0;i<=steps;i++){
    const col=Math.round(x+dx*i/steps),row=Math.round(y+dy*i/steps);
    if(row<0 || row>=HEIGHT)continue;
    const wrapped=wrapX(col),key=row*WIDTH+wrapped;
    if(drag.visited.has(key))continue;
    drag.visited.add(key);
    const tile=world.tiles[row][wrapped];
    if(!drag.remove && (tile==='rail'||machineTypes.includes(tile)||['plant','bud','bloom'].includes(tile)))continue;
    if(artChests.some(([tx,ty],j)=>!world.finds[j]&&tx===wrapped&&ty===row))continue;
    edit({x:col,y:row},drag.remove);
  }
  if(buildingTouch() && stroke.length>count && !stroke.glade)placeSound();
  drag.last=p;
  hover=p;
}
function paintStroke(p){
  drag.aim=false;
  if(selected==='ladder'&&!drag.axis)drag.axis=Math.abs(p.sx-drag.sx)>1.5*Math.abs(p.sy-drag.sy)?'x':'y';
  for(const sample of drag.pending)paintTo(sample);
  drag.pending.length=0;
  paintTo(p);
}
function isStroke(p){
  if(buildingTouch() && !drag.painting && !drag.pending.length){
    return Math.hypot(p.sx-drag.sx,p.sy-drag.sy)>Math.min(21,tileSize*.48);
  }
  return !drag.pan && !drag.dismiss && mode!=='room' && mode!=='hand' &&
    (drag.painting || drag.pending.length>0 || Math.hypot(p.sx-drag.sx,p.sy-drag.sy)>Math.min(12,tileSize*.45));
}
canvas.onpointermove=e=>{
  const p=pointer(e);
  if(touches.has(e.pointerId)) touches.set(e.pointerId,p);
  if(pinch && touches.size>1){
    const [a,b]=touches.values();
    tileSize=Math.max(wideSize(),Math.min(90,pinch.size*Math.hypot(a.sx-b.sx,a.sy-b.sy)/pinch.distance));
    camera.x=pinch.x-((a.sx+b.sx)/2-screenW/2)/tileSize;
    camera.y=pinch.y-((a.sy+b.sy)/2-screenH/2)/tileSize;
    return;
  }
  if(!drag){
    if(mode!=='draw' && e.pointerType==='mouse') hover=p;
    return;
  }
  if(drag.id!==e.pointerId || multiTouch || drag.dismiss) return;
  const dx=p.sx-drag.sx,dy=p.sy-drag.sy;
  if(drag.stamping){aimStamp(p,e);return;}
  if(drag.guide){drag.last=p;return;}
  if(drag.pan){
    camera.x=drag.cx-dx/tileSize;
    camera.y=drag.cy-dy/tileSize;
  }else if(isStroke(p)){
    // Give a second finger a moment to join a pinch before changing the world.
    if(e.pointerType==='touch' && e.timeStamp-drag.started<65){
      drag.pending.push(p);
      return;
    }
    paintStroke(p);
  }else if(drag.aim)aimAt(p);
};
function releasePointer(e){
  if(!touches.delete(e.pointerId))return;
  if(e.type==='pointerup' && drag && !multiTouch && !drag.dismiss){
    const p=pointer(e);
    const tap=buildingTouch()||Math.hypot(p.sx-drag.sx,p.sy-drag.sy)<=14;
    if(drag.stamping){
      aimStamp(p,e);
      const key=drag.last.y*WIDTH+wrapX(drag.last.x),before=world.stickers[key],art=designs[stampIndex].art;
      if(!drag.cancelStamp && (before||'')!==art){
        finishStroke();
        if(art)world.stickers[key]=art;
        else delete world.stickers[key];
        history.push([{drawing:true,key,before}]);
        if(history.length>80)history.shift();
        placeSound();
        markDirty();
      }
    }else if(drag.guide && (drag.walking||!tap)){
      // Releasing a walk never mines the distant tile under the finger.
    }else if(isStroke(p))paintStroke(p);
    else if(drag.aim && buildingTouch()){
      aimAt(p);
      const target=goldTarget(hover);
      if(aimAllowed(target))edit(hover,false);
      else feedback={x:target.x,y:target.y,life:.5};
    }else if(tap && catchStar(p)){
      // A wish.
    }else if(tap && !drag.pan && askAt(p)){
      // A friend answered.
    }else if(tap && drag.heart>=0 && !(drag.remove && cottageTile(p.x,p.y)))takeHeart(drag.heart,drag.cx+(drag.sx-screenW/2)/tileSize);
    else if(tap && !drag.pan && !drag.mining){
      const target=buildingTouch()?drag.last:p;
      const extended=buildingTouch() && tileSize>=32 && !chat && extendAt(target);
      if(!extended && !(drag.guide && gardenTap(p)) && ((drag.remove && cottageTile(target.x,target.y)) || !tapPerson(target)))edit(target,drag.remove);
    }
  }
  finishStroke();
  drag=null;
  pinch=null;
  hover=null;
  if(!touches.size) multiTouch=false;
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=releasePointer;
canvas.onpointerleave=()=>hover=null;
function onRail(a=player){
  return [Math.floor(a.y+.3),Math.floor(a.y+1.5)].some(y=>['rail','ladder'].includes(world.tiles[y]?.[wrapX(Math.floor(a.x+.32))]));
}
function platformAt(a){
  if(sandbox)return false;
  const col=wrapX(Math.floor(a.x+.32));
  if(a===player && currentFloor()===0)return col===liftColumn;
  return col===liftColumn || col===liftColumn+1;
}
const gravity=24,terminalSpeed=18,jumpSpeed=9;
function fallSpeed(a,dt){
  return Math.min(terminalSpeed,(a.vy||0)+gravity*gravityFactor(world.tiles,a.x+.32,a.y+.85)*dt);
}
// Each bouncy brick pays once until Eleanor lands somewhere else.
let lastBounce=-1;
function settleActor(a,ny,landing){
  const bottom=depthLimit(world)-1.7;
  const feet=Math.round(a.y+1.7)-1.7;
  if(a.vy>3 && overlapsSolid(world.tiles,a.x,ny) &&
     ['brick','rose','puff'].includes(world.tiles[Math.floor(ny+1.68)]?.[wrapX(Math.floor(a.x+.32))])){
    const puff=ny+1.68<0;
    a.vy=puff?-14:-12;
    a.grounded=false;
    // A bounce touches the waypoint without ever settling on its floor.
    const step=(a.trip==='run'||a.following) && a.path?.[0];
    if(step && Math.abs(nearestX(step.x,a.x)-a.x)<.36 && Math.abs(step.y-ny)<.4)a.path.shift();
    burst(a.x,a.y+1,puff?'#d9f4ff':'#ff87c5');
    if(puff){if(a===player)squeezePuff(Math.floor(ny+1.68),wrapX(Math.floor(a.x+.32)));return;}
    tapSound('brick',1);
    if(a===player){
      const key=Math.floor(ny+1.68)*WIDTH+wrapX(Math.floor(a.x+.32));
      if(key!==lastBounce){
        lastBounce=key;
        earn(10);
        burst(a.x,a.y+.5,'#ffd051');
      }
    }
    return;
  }
  if(a.vy>=0 && Math.abs(a.y-feet)<.021 && overlapsSolid(world.tiles,a.x,feet+.04)){
    a.y=feet;
  }else if(platformAt(a) && a.vy>=0 && a.y<=landing+.03 && ny>=landing){
    a.y=landing;
  }else if(!overlapsSolid(world.tiles,a.x,ny)){
    a.y=ny;
    if(ny<bottom){a.grounded=false;return;}
  }else if(a.vy<0){
    const ceiling=Math.floor(ny+.02)+1;
    if(ceiling<=a.y && !overlapsSolid(world.tiles,a.x,ceiling))a.y=ceiling;
    a.vy=0;
    a.grounded=false;
    return;
  }else{
    const floor=Math.floor(ny+1.68)-1.7;
    if(floor>=a.y-.02&&!overlapsSolid(world.tiles,a.x,floor))a.y=floor;
  }
  a.vy=0;
  a.grounded=true;
  if(a===player)lastBounce=-1;
}
function gravityStep(a,dt){
  if((a.trip==='run'||a.following) && onLadder(world.tiles,a) && a.path?.length){
    a.grounded=true;a.vy=0;return;
  }
  if(inWater(a)){a.grounded=false;a.vy=0;return;}
  a.vy=fallSpeed(a,dt);
  const landing=liftStops[Math.min(world.hearts,stageAt(a.y+1.35))]-1.7;
  settleActor(a,Math.max(0,Math.min(depthLimit(world)-1.7,a.y+a.vy*dt)),landing);
}
// Keep motion transient so old saves, imports and resets all start at rest.
let activeWorld, parents, motion;
const nearestX = (x, reference) => x + WIDTH * Math.round((reference-x)/WIDTH);
function ballFits(x,y){
  if(y<.36 || y>HEIGHT-.36) return false;
  for(const dx of [-.36,.36]) for(const dy of [-.36,.35999]){
    if(solid(world.tiles[Math.floor(y+dy)][wrapX(Math.floor(x+dx))])) return false;
  }
  return true;
}

const machineTypes=['wheel','ramp'];
const icons={};
for(const id of [...machineTypes,'spring','plank']){
  const icon=new Image();
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 56 56">'+pictures[id]+'</svg>';
  icon.src='data:image/svg+xml,'+encodeURIComponent(svg);
  icons[id]=icon;
}
const triggered=new Map();
function completeTask(id,x,y){
  if(world.taskDone || goals[world.hearts]!==id || stageAt(y)!==world.hearts ||
     stageAt(player.y+1.35)!==world.hearts)return;
  world.taskDone=true;
  reward(x,y);
}
function checkStage(){
  if(rideTarget!=null || !unlockNext(world,currentFloor()))return false;
  heartGuide=0;
  doorFlash=3;
  if(questFriend?.level>currentFloor())guideToFriend(questFriend);
  const fresh=(kitByLevel[world.hearts]||[]).map(id=>materials.find(m=>m.id===id)?.name).filter(Boolean).slice(0,3);
  refreshKit();if(fresh.length){syncShop();showClue('New in your bag: '+fresh.join(', ')+'!',6);}
  burst(player.x,player.y,'#ffd051');
  burst(player.x,player.y-1,'#ff87cb');
  markDirty();
  return true;
}
let showingDescent=false,showingDoor=false;
function earn(n){
  world.points+=n;
  syncShop();
  if(!reducedMotion)$('points').animate?.([{transform:'scale(1.24)'},{transform:'scale(1)'}],300);
  markDirty();
}
const goalInfo={
  pour:['Pour','pipe','Swipe with the water toy to lay a pipe that water runs through.'],
  spin:['Spin','wheel','Put a wheel in falling water. It makes free light!'],
  bloom:['Bloom','plant','Plant 3 flowers beside water and watch them bloom.'],
  honey:['Honey','hive','Bees need a hive near 3 flowers. Tap it when honey drips!']
};
const waterMaster=()=>world.waterGoals.length===waterGoals.length;
const freeWater=id=>waterMaster()&&['pipe','spring','waterfall'].includes(id);
function showClue(text,seconds=5,person=null){
  $('clue').textContent=text;
  if(person)$('clue').insertAdjacentHTML?.('afterbegin',faceIcon(person));
  clueTime=seconds;
}
function syncWaterGoals(tip=''){
  $('water-goals').innerHTML='<b>'+(waterMaster()?'Water master! Pipes, springs and waterfalls are free.':'Water master '+world.waterGoals.length+'/'+waterGoals.length)+'</b>'+
    waterGoals.map(id=>'<button data-goal="'+id+'" class="'+(world.waterGoals.includes(id)?'done':'')+'" aria-label="'+goalInfo[id][0]+(world.waterGoals.includes(id)?', done':'')+'"><svg viewBox="0 0 56 56" aria-hidden="true">'+pictures[goalInfo[id][1]]+'</svg>'+goalInfo[id][0]+'</button>').join('')+
    (tip?'<p>'+tip+'</p>':'');
}
$('water-goals').onclick=e=>{
  const id=e.target.closest?.('button[data-goal]')?.dataset.goal;
  if(id)syncWaterGoals(goalInfo[id][2]);
};
// The rain is Eleanor's to call, and her roofs decide where it goes.
const rainInfo={
  pond:['Pond','spring','Dig a hole 3 blocks wide under the edge of a roof. The rain fills it!'],
  steps:['Steps','brick','Build 3 roofs like stairs. The rain runs down them all!'],
  light:['Light','wheel','Put a wheel under the edge of a roof. Rain makes it shine!'],
  garden:['Garden','plant','Grow 3 flowers where the rain runs off a roof.']
};
const rainMaster=()=>world.rainGoals.length===rainGoals.length;
function syncRainGoals(tip=''){
  $('rain-goals').innerHTML='<b>'+(rainMaster()?'Rain master! Your rainbow stays.':'Rain master '+world.rainGoals.length+'/'+rainGoals.length)+'</b>'+
    rainGoals.map(id=>'<button data-goal="'+id+'" class="'+(world.rainGoals.includes(id)?'done':'')+'" aria-label="'+rainInfo[id][0]+(world.rainGoals.includes(id)?', done':'')+'"><svg viewBox="0 0 56 56" aria-hidden="true">'+pictures[rainInfo[id][1]]+'</svg>'+rainInfo[id][0]+'</button>').join('')+
    (tip?'<p>'+tip+'</p>':'');
}
$('rain-goals').onclick=e=>{
  const id=e.target.closest?.('button[data-goal]')?.dataset.goal;
  if(id)syncRainGoals(rainInfo[id][2]);
};
function reachRainGoal(id){
  if(world.rainGoals.includes(id))return;
  world.rainGoals.push(id);
  earn(50);
  syncRainGoals();
  playPlucks([523,659,784,1047],.09,.5,.05);
  burst(player.x,player.y,'#5fdcff');
  showClue(rainMaster()?'Rain master! Your rainbow will stay in the sky.':rainInfo[id][0]+'! +50 stars. Rain master '+world.rainGoals.length+'/'+rainGoals.length,6);
  save();
}
let rainAsked=0;
$('rain').onclick=()=>{
  enableAudio();
  const stopping=weather.raining;
  weatherClock=moveRain(weatherClock,weather);
  if(stopping)return;
  const next=rainGoals.find(id=>!world.rainGoals.includes(id));
  showClue(!rainworks.roofs.length?'Here comes the rain! Build a wall and its roof will catch it.':next?rainInfo[next][2]:'Here comes the rain!',6);
};
function syncRainButton(){
  if(sandbox){
    // The clouds take a moment to gather, so the button shows they are coming.
    const on=String(weather.raining||rainAsked>sceneTime);
    if($('build-rain').getAttribute('aria-pressed')!==on)$('build-rain').setAttribute('aria-pressed',on);
    return;
  }
  // The rain button waits until the first friend is home.
  const hidden=!hasRescue()||currentFloor()!==0||rideTarget!=null||mode==='draw';
  if($('rain').hidden!==hidden)$('rain').hidden=hidden;
  const label=weather.raining?'Stop the rain':'Call the rain';
  if($('rain').ariaLabel!==label){$('rain').ariaLabel=label;$('rain').setAttribute('aria-pressed',String(weather.raining));}
}
let rainworks={roofs:[],streams:[]},runoff=0,rainNoteClock=0,rainNote=0,sproutClock=1;
const rainBuckets=new Map(),rainCharge=new Map(),rainDamp=new Map();
const catching=()=>runoff>.05?rainworks.streams:[];
function resetRain(){
  runoff=0;rainworks={roofs:[],streams:[]};
  rainBuckets.clear();rainCharge.clear();rainDamp.clear();syncRainGoals();
}
function updateRain(dt){
  // Roofs keep running for a while after the shower.
  runoff=weather.raining?Math.min(1,runoff+dt/2):Math.max(0,runoff-dt/10);
  if(rainMaster()&&!weather.raining)weather.rainbow=Math.max(weather.rainbow,(1-weather.cover)*.6);
  syncRainButton();syncHomeButton();
  if(runoff<.3||!rainworks.streams.length)return;
  // Every edge has its own note, so a row of roofs plays a small tune.
  if((rainNoteClock-=dt)<=0){
    rainNoteClock=.44;
    const near=rainworks.streams.filter(q=>q.on&&Math.abs(nearestX(q.x,player.x)-player.x)<13).sort((a,b)=>nearestX(a.x,player.x)-nearestX(b.x,player.x));
    if(near.length&&player.y<SURFACE+7){
      const q=near[rainNote++%near.length];
      waterSound.plink(audioContext,effects,q.x,.5*runoff*(1-Math.abs(nearestX(q.x,player.x)-player.x)/14));
    }
  }
  if((sproutClock-=dt)<=0){
    sproutClock=2.2;
    // Wildflowers come up where the water lands.
    const beds=rainworks.streams.filter(q=>q.on==='grass'||q.on==='dirt');
    const q=beds[Math.floor(Math.random()*beds.length)];
    if(!q)return;
    const x=wrapX(q.x+Math.floor(Math.random()*3)-1),y=q.to-1,k=y*WIDTH+x;
    sprout(x,y,k);
  }
}
function sprout(x,y,k){
  if(x===liftColumn||world.tiles[y]?.[x]!==null||!['grass','dirt'].includes(world.tiles[y+1]?.[x])||water.has(k)||glade.rooms.has(k))return false;
  if([...treasures,...artChests].some(([a,b])=>a===x&&b===y))return false;
  world.tiles[y][x]='plant';
  burst(nearestX(x,camera.x),y,'#80efbd');markDirty();
  return true;
}
// One step of the water clock: fill ponds, wind wheels and soak flower beds.
function catchRain(taken){
  for(const [k,left] of rainCharge)if(left<=.14||world.tiles[Math.floor(k/WIDTH)][k%WIDTH]!=='wheel')rainCharge.delete(k);else rainCharge.set(k,left-.14);
  for(const [k,left] of rainDamp)if(left<=.14)rainDamp.delete(k);else rainDamp.set(k,left-.14);
  const blooms=new Set();
  for(const q of catching()){
    // A wheel stays wound until the next shower.
    for(const k of q.wheels){rainCharge.set(k,55);if(world.built[k])reachRainGoal('light');}
    if(q.steps>=3&&runoff>.5)reachRainGoal('steps');
    if(!q.on||q.on==='roof')continue;
    for(const d of [-1,0,1]){
      const x=wrapX(q.x+d);
      if(['grass','dirt'].includes(world.tiles[q.to]?.[x]))rainDamp.set(q.to*WIDTH+x,60);
      if(world.tiles[q.to-1]?.[x]==='bloom')blooms.add((q.to-1)*WIDTH+x);
    }
    if(q.on==='water'&&runoff>.5){
      let wide=1;
      for(const side of [-1,1])for(let d=1;d<4&&pools.has(q.to*WIDTH+wrapX(q.x+side*d));d++)wide++;
      if(wide>=3&&pools.has(q.to*WIDTH+q.x))reachRainGoal('pond');
    }
    const fill=(rainBuckets.get(q.x)||0)+q.flow*runoff*.05;
    rainBuckets.set(q.x,fill%1);
    if(fill<1)continue;
    let key=q.key;
    while(pools.has(key))key-=WIDTH;
    if(taken.has(key)||current.has(key)||!holdsRain(world.tiles,water,key))continue;
    pools.add(key);
  }
  if(blooms.size>=3)reachRainGoal('garden');
}
function drawRainworks(ox,oy,s,t,minX,maxX){
  const u=s/16;
  for(const q of rainworks.streams){
    const col=nearestX(q.x,camera.x);
    if(col<minX-1||col>maxX+1)continue;
    const cx=ox+(col+.5+(q.side<0?.2:-.2))*s,top=oy+(q.from+.12)*s;
    const foot=oy+(q.on==='water'?surfaceAt(q.x,q.to)??q.to:q.to)*s;
    // A chain of little cups shows where the water will go, even when dry.
    for(let y=top,i=0;y<foot-u*2;y+=u*3.5,i++){
      rect(cx-u*.4,y,u*.8,u*3.5,world.night?'#6b4a63':'#a8617a');
      rect(cx-u*1.4,y+u,u*2.8,u*1.5,world.night?'#8d6a68':'#e3a37c');
      rect(cx-u*1.4,y+u,u*2.8,u*.5,world.night?'#b48a78':'#ffd7a3');
    }
    if(runoff<=.05)continue;
    const wide=u*(1.4+1.3*Math.min(7,q.flow))*(.35+.65*runoff);
    rect(cx-wide/2,top,wide,foot-top,'#6fd6ff'+(q.flow<2?'99':'bb'));
    rect(cx-wide*.18,top,wide*.36,foot-top,'#e9ffffcc');
    if(!reducedMotion)for(let i=0;i<4;i++){
      const y=top+((t*(1.1+i*.16)+i*.27+q.x*.13)%1)*(foot-top),h=Math.min(foot-y,u*(4+i));
      rect(cx+wide*(i/3-.5)*.8,y,Math.max(1,u*.8),h,i%2?'#ffffffcc':'#2f8fe699');
    }
    if(q.on&&q.on!=='roof'){
      const r=u*(3+1.6*Math.min(6,q.flow))*runoff;
      if(q.on!=='water'){rect(cx-r*1.5,foot-u,r*3,u*1.6,'#6fd6ffcc');rect(cx-r*1.5,foot-u,r*3,u*.6,'#e9ffff');}
      for(let i=0;i<6;i++){
        const p=(t*1.5+i/6+q.x*.3)%1,side=i%2?1:-1;
        ctx.globalAlpha=1-p;
        rect(cx+side*r*(.4+p*(.6+i*.12)),foot-u*(1+Math.sin(p*Math.PI)*(3+i*.6)),u*1.2,u*1.2,'#e9ffff');
      }
      ctx.globalAlpha=1;
    }
  }
}
// Water collects along the eaves and hurries to the open edge.
function drawEaves(ox,oy,s,t,minX,maxX){
  if(runoff<=.05)return;
  const u=s/16;
  for(const c of rainworks.roofs){
    if(!c.flow)continue;
    const at=nearestX(c.x,camera.x);
    if(at+c.w<minX||at>maxX+1)continue;
    const y=oy+c.y*s+u*1.2,out=rainworks.streams.filter(q=>q.from===c.y&&(q.x===wrapX(c.x-1)||q.x===wrapX(c.x+c.w)));
    ctx.globalAlpha=runoff*.85;
    rect(ox+(at-.2)*s,y,(c.w+.4)*s,u*1.2,'#8fe6ff');
    if(!reducedMotion)for(let i=0;i<c.w*3;i++){
      const half=out.length>1,dir=half?i%2?1:-1:out[0]?.side||1,p=(t*(.5+.12*(i%3))+i*.37)%1;
      const x=half?at+c.w/2+dir*p*(c.w/2+.2):dir>0?at-.2+p*(c.w+.4):at+c.w+.2-p*(c.w+.4);
      rect(ox+x*s,y-u*.4,u*2.4,u*1.2,'#f2ffff');
    }
    ctx.globalAlpha=1;
  }
}
function reachWaterGoal(id){
  if(world.waterGoals.includes(id))return;
  world.waterGoals.push(id);
  earn(50);
  syncWaterGoals();
  playPlucks([523,659,784,1047],.09,.5,.05);
  burst(player.x,player.y,'#5fdcff');
  showClue(waterMaster()?'Water master! Pipes and springs are free now!':goalInfo[id][0]+'! +50 stars. Water master '+world.waterGoals.length+'/'+waterGoals.length,6);
  save();
}
function payFor(id,y=HEIGHT-1){
  id=toyOf(id);
  if(!unlocked(id))return false;
  if(inGlade(y))stroke.glade=true;
  if(freeWater(id)){stroke.creative=true;return true;}
  if(allRescued()){stroke.creative=true;return true;}
  // Blocks from the bag come first. Stars buy one when there are none left.
  if(world.bag[id]>0){
    if(!--world.bag[id])delete world.bag[id];
    (stroke.used??=[]).push(id);
    syncShop();
    return true;
  }
  if(world.freeGifts.includes(id)){
    world.freeGifts=world.freeGifts.filter(g=>g!==id);
    (stroke.gifts??=[]).push(id);
    syncShop();
    return true;
  }
  const amount=prices[id];
  if(!amount || amount>world.points){
    if(!drag?.short && !reducedMotion)$('points').animate?.([{transform:'scale(1.3)'},{transform:'scale(1)'}],240);
    if(drag)drag.short=true;
    return false;
  }
  world.points-=amount;
  stroke.spent=(stroke.spent||0)+amount;
  syncShop();
  return true;
}
function priceTag(button,id,name){
  if(allRescued()){
    button.dataset.price='\u221e';
    button.setAttribute('aria-label',name+', unlimited');
    button.disabled=false;
    return;
  }
  // A friend's first sample is a present, so it never looks like a price change.
  const held=world.bag[id]||0;
  if(held&&!freeWater(id)){
    button.dataset.price='\u00d7'+held;
    button.setAttribute('aria-label',name+', '+held+' in your bag');
    button.disabled=false;
    return;
  }
  const free=freeWater(id)?'Free':world.freeGifts.includes(id)?'Gift':'';
  const amount=free?0:prices[id];
  button.dataset.price=free||'\u2605 '+amount;
  button.setAttribute('aria-label',name+', '+(free?free.toLowerCase():amount+(amount===1?' star':' stars')));
  button.disabled=amount>world.points;
}
function syncShop(){
  const tier=world.pickTier;
  $('dig').style.setProperty?.('--pick',pickColors[tier]);
  $('points').textContent=world.points;
  $('points').setAttribute('aria-label',world.points+' stars');
  for(const item of $('inventory').children){
    const id=item.dataset.id;
    priceTag(item,id,materials.find(m=>m.id===id).name);
  }
  priceTag($('room'),'room','Build a bedroom');

}
function syncRewards(){
  $('level').textContent=levelName();
  const badge=$('badges');
  const {ready,fare,filled}=heartMeter(world,currentFloor());
  showingDescent=ready;
  showingDoor=atDoor();
  if(inSky()||currentFloor()===0&&!skyKnown()||rideTarget!=null)$('lift-up').hidden=true;
  $('lift-up').disabled=badge.disabled=rideTarget!=null;

  const symbol=ready&&!atDoor()?pictures.rail:ready?
    '<path d="M28 9v36M12 29l16 16 16-16" fill="none" stroke="#492261" stroke-width="8" stroke-linejoin="round"/>':
    '<path fill="#ff5b9d" d="M15 9h26l12 15-25 25L3 24z"/><path fill="#ffb3d3" d="M15 9h13l-9 15H3z"/><path fill="#c7307a" d="M37 24h16L28 49z"/><path fill="#ff8dbd" d="M28 9 19 24h18z"/>';
  // One gem and a number, and only while there are gems to find.
  const count=fare&&!ready?filled+'/'+fare:'';
  badge.innerHTML='<svg class="goal-icon'+(ready?' ready':'')+'" viewBox="0 0 56 56" aria-hidden="true">'+symbol+'</svg>'+count;
  badge.hidden=!fare;
  badge.setAttribute('aria-label',ready?(atDoor()?'Ride down, ':'Find the elevator door, ')+'open':
    'Find a gem, '+filled+' of '+fare+' gems');
  badge.dataset.shop=String(!ready&&gemsOwed()>0&&world.points>=gemPrice);
  syncShop();
}
$('badges').onclick=()=>{
  toggleToys(false);
  follow=true;
  if(showingDescent){boardLift(1);return;}
  heartGuide=4;
  if(!gemsOwed())return;
  if(world.points>=gemPrice)openGemShop();
  else showClue('Follow the arrow to a gem! Or save '+gemPrice+' stars to buy one.',5);
};
// Short of a gem? One can be bought, for a price that makes finding them better.
const gemsOwed=()=>world.hearts<goals.length&&currentFloor()===world.hearts?Math.max(0,fares[world.hearts]-world.bank):0;
function openGemShop(){
  const owed=gemsOwed();
  if(!owed||rideTarget!=null)return;
  releaseControls();
  $('gem-need').textContent='You need '+owed+' more gem'+(owed===1?'':'s')+'.';
  $('gem-buy').disabled=world.points<gemPrice;
  $('gem-buy').textContent='\u2605 '+gemPrice;
  $('gem-shop').showModal();
}
$('gem-find').onclick=()=>{$('gem-shop').close();heartGuide=6;canvas.focus();};
$('gem-buy').onclick=()=>{
  $('gem-shop').close();
  canvas.focus();
  if(!gemsOwed()||world.points<gemPrice)return;
  world.points-=gemPrice;
  world.bank++;
  const opened=checkStage();
  if(!opened&&needsScuba(world)&&world.bank>=fares[world.hearts])askForScuba();
  heartSound(opened);
  burst(player.x+.32,player.y,'#ff69ae');
  syncRewards();
  save();
};
// Only suggest open squares. Never snap onto an object, friend or hidden heart.
function extensions(){
  const a=extension;
  if(!a||a.until<digTime||mode!=='build'||selected!==toyOf(a.id)||rideTarget!=null||
     !$('toybox').hidden||world.tiles[a.y][a.x]!==a.id)return [];
  const choices=[];
  for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
    if(a.id==='ladder'&&dx||a.id==='bridge'&&dy)continue;
    const x=wrapX(a.x+dx),y=a.y+dy;
    if(world.tiles[y]?.[x]===null && aimAllowed({x,y}))choices.push({x,y});
  }
  return choices;
}
function extendAt(p){
  const x=camera.x+(p.sx-screenW/2)/tileSize,y=camera.y+(p.sy-screenH/2)/tileSize;
  const col=wrapX(p.x);
  if(world.tiles[p.y]?.[col]!=null && !(extension?.x===col&&extension.y===p.y))return false;
  const choice=extensions().find(cell=>Math.hypot(nearestX(cell.x+.5,x)-x,cell.y+.5-y)<.64);
  if(!choice)return false;
  ropeForced=['ladder','pipe'].includes(toyOf(extension.id))?extension.id:null;
  try{edit({x:nearestX(choice.x,camera.x),y:choice.y},false);}finally{ropeForced=null;}
  return true;
}
function drawExtensions(ox,oy,s){
  if(drag||s<32||chat)return;
  for(const cell of extensions()){
    const x=ox+nearestX(cell.x+.5,camera.x)*s,y=oy+(cell.y+.5)*s;
    const r=Math.min(22,s*.31);
    ctx.save();
    ctx.globalAlpha=Math.min(1,(extension.until-digTime)*3);
    oval(x,y,r,r,'#442354bc');
    ctx.strokeStyle='#fff2af';ctx.lineWidth=2;ctx.stroke();
    ctx.lineCap='round';ctx.lineWidth=Math.max(3,r*.24);
    ctx.beginPath();ctx.moveTo(x-r*.43,y);ctx.lineTo(x+r*.43,y);
    ctx.moveTo(x,y-r*.43);ctx.lineTo(x,y+r*.43);ctx.stroke();
    ctx.restore();
  }
}
function drawBrushPreview(ox,oy,s){
  const target=goldTarget(hover);
  const x=ox+target.x*s,y=oy+target.y*s;
  const valid=aimAllowed(target),ink=valid?'#86ffe1':'#ff719a';
  const size=Math.max(48,Math.min(74,s));
  const cx=Math.max(size/2+10,Math.min(screenW-size/2-10,x+s/2));
  const cy=y>size+56?y-size/2-39:y+s+size/2+39;
  ctx.save();
  ctx.strokeStyle=ink;
  ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x+s/2,cy<y?y:y+s);ctx.lineTo(cx,cy);ctx.stroke();
  rect(x,y,s,s,valid?'#78ffda55':'#ff498855');
  ctx.strokeRect(x+1,y+1,s-2,s-2);
  rect(cx-size/2-6,cy-size/2-6,size+12,size+12,'#32154f');
  block(selected,cx-size/2,cy-size/2,size,wrapX(target.x),target.y);
  ctx.strokeStyle=ink;ctx.lineWidth=4;
  ctx.strokeRect(cx-size/2-5,cy-size/2-5,size+10,size+10);
  if(!valid){
    ctx.beginPath();ctx.moveTo(cx-size/2,cy+size/2);ctx.lineTo(cx+size/2,cy-size/2);ctx.stroke();
  }
  ctx.restore();
}
function drawHeartGuide(ox,oy,s,time){
  if(mode==='draw'||rideTarget!=null||!$('toybox').hidden||chat)return;
  if(!friendGuide&&!heartGuide)return;
  const friend=friendGuide && !heartGuide && parents.filter(p=>p.level===currentFloor()&&!world[p.key])
    .sort((a,b)=>Number(b===questFriend)-Number(a===questFriend)||Math.abs(a.x-player.x)-Math.abs(b.x-player.x))[0];
  if(!heartGuide&&!friend)return;
  let best=Infinity,dx,dy;
  if(friend){
    dx=(nearestX(friend.x,player.x)-player.x)*s;
    dy=(friend.y-player.y)*s;
    best=Math.hypot(dx,dy);
  }else treasures.forEach(([x,y],id)=>{
    if(!availableHeart(world,id)||(!world.hasPick && y>=SURFACE))return;
    const a=nearestX(x+.5,player.x+.32)-player.x-.32,b=y+.5-player.y-.85;
    const cost=Math.hypot(a,b)+(stageAt(y)===currentFloor()?0:12);
    if(cost<best){best=cost;dx=a*s;dy=b*s;}
  });
  if(!Number.isFinite(best))return;
  const px=ox+(player.x+.32)*s,py=oy+(player.y+.85)*s;
  const x=px+dx,y=py+dy;
  const pulse=reducedMotion?0:Math.sin(time/170);
  ctx.save();
  ctx.globalAlpha=Math.min(1,(friend?friendGuide:heartGuide)*3);
  if(x>42 && x<screenW-42 && y>108 && y<screenH-130){
    ctx.beginPath();
    ctx.arc(x,y,Math.max(22,s*.62)+pulse*3,0,Math.PI*2);
    ctx.strokeStyle='#ffef97';ctx.lineWidth=4;ctx.stroke();
  }else{
    const angle=Math.atan2(dy,dx),r=Math.min(screenW*.22,screenH*.22,s*1.55+32)+pulse*3;
    ctx.translate(px+r*Math.cos(angle),py+r*Math.sin(angle));
    ctx.rotate(angle);
    oval(0,0,21,21,'#56205b');
    ctx.beginPath();ctx.moveTo(-6,-10);ctx.lineTo(7,0);ctx.lineTo(-6,10);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle=friend?'#8bfff3':'#ffdf79';ctx.stroke();
    if(friend){ctx.rotate(-angle);pixelText(rect,friend.name,0,-42,Math.max(3,s/16),'#ffffff','#07060d');}
  }
  ctx.restore();
}
const flowering=new Map();
// A spot pays for its first bloom only, so replanting the same flower earns nothing.
const paidBlooms=new Set();
function bloomReward(x,y,manual=false){
  const key=y*WIDTH+x;
  flowering.set(key,digTime);
  if(!paidBlooms.has(key)){
    paidBlooms.add(key);
    earn(5);
    if(manual){stroke.flowers=(stroke.flowers||0)+5;(stroke.bloomed??=[]).push(key);}
  }
  completeTask('plant',x,y);
}
function gardenTap(p){
  if(mode!=='build' && !drag?.guide) return false;
  const x=wrapX(p.x);
  const tile=world.tiles[p.y]?.[x];
  if(!['plant','bud','bloom'].includes(tile)) return false;
  const key=p.y*WIDTH+x;
  if(drag?.watered===key) return true;
  if(drag) drag.watered=key;
  change(x,p.y,tile==='plant'?'bud':'bloom',!!world.built[key]);
  placed={key,at:digTime};
  if(tile==='bud')bloomReward(x,p.y,true);
  burst(p.x,p.y,tile==='plant'?'#71dcff':'#ffb4ec');
  const f=flowerBed.get(key);
  if(f){f.wet=1;f.rustle=1;if(f.needs)showClue(flowerClue(f),4);}
  return true;
}
// A tapped plant gets a drink, then says what it still wants.
function flowerClue(f){
  const name=flowerInfo[f.kind||f.needs.kind].name,{weakest,lit}=f.needs;
  if(f.h>=(isTree(f.kind)?8:giantHeight))return name+': as tall as can be!';
  if(f.needs.greenhouse&&weakest!=='light'&&lit>=.15)return name+': I love this greenhouse!';
  if(lit<.15)return name+': too dark! Put a lantern near me.';
  if(weakest==='water')return name+': thanks for the drink! I grow best beside water.';
  return name+': '+({light:'more light, please!',soil:'I like dirt, grass or moon bricks under me.',room:'I need more room above me.'}[weakest]||'happy and growing!');
}
const flowerBed=new Map();
let gardenClock=0,gardenFresh=true;
function tendGarden(dt){
  if((gardenClock-=dt)<=0){
    gardenClock=.5;
    const lost=new Map();
    for(const [k,f] of flowerBed)if(!isPlant(world.tiles[Math.floor(k/WIDTH)][k%WIDTH])){lost.set(k%WIDTH,f);flowerBed.delete(k);}
    const site={light,sources,soil,water,raining:weather.raining};
    for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
      const id=world.tiles[y][x];
      if(!isPlant(id))continue;
      const k=y*WIDTH+x;
      let f=flowerBed.get(k);
      if(!f){
        // A plant that dropped down its own column keeps its height.
        const saved=gardenFresh&&world.flowers?.[k];
        f=saved?Object.assign(createFlower(id),{h:saved[0],wet:saved[1],kind:saved[2]}):lost.get(x)||createFlower(id,!gardenFresh);
        flowerBed.set(k,f);
      }
      f.needs=plantNeeds(world,{...site,damp:f.wet,now:f.kind},x,y);
    }
    gardenFresh=false;
    world.flowers=Object.fromEntries([...flowerBed].filter(([,f])=>f.kind).map(([k,f])=>[k,[Math.round(f.h*100)/100,Math.round(f.wet*100)/100,f.kind]]));
  }
  const px=player.x+.32;
  for(const [k,f] of flowerBed){
    if(!f.needs)continue;
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    if(growFlower(f,f.needs,dt))burst(nearestX(x,camera.x),y,'#fff3a0');
    // Stems brush aside as Eleanor passes.
    f.rustle=Math.max(0,f.rustle-dt*.8);
    if(Math.abs(player.vx)>.5&&Math.abs(nearestX(x+.5,px)-px)<.6&&Math.abs(player.y+1.7-y-1)<2)f.rustle=1;
    if(f.h<giantHeight||world.tiles[y][x]!=='bloom'||f.kind!==f.needs.kind||world.giants.includes(f.kind)||Math.abs(nearestX(x,px)-px)>14||Math.abs(y-player.y)>9)continue;
    world.giants.push(f.kind);
    earn(25);markDirty();syncWildFriends();
    burst(nearestX(x,camera.x),Math.floor(y-f.h),'#ffd35a');
    showClue('A giant '+flowerInfo[f.kind].name.toLowerCase()+'! '+world.giants.length+' of '+flowerKinds.length+' grown.',5);
  }
}
function drawFlower(id,f,x,y,s,seed,t,opening=1){
  const kind=f.kind||'sunflower',gust=weather.raining?1.7:1;
  const sway=reducedMotion?0:(Math.sin(t*1.3+seed*9)*.5+Math.sin(t*.7+seed*5)*.4)*gust+f.rustle*Math.sin(t*13)*1.6;
  const asleep=kind==='sunflower'&&world.night?.55:kind==='moonbell'&&f.needs?.lit>.9?.5:1;
  for(const [points,color] of sculptFlower(kind,id,{h:f.h,lean:f.lean,wilt:f.wilt,sway,t:reducedMotion?0:t,seed,open:asleep*opening}))
    facet(points.map(([a,b])=>[x+a*s,y+b*s]),color);
}
function drawGarden(ox,oy,s,t,minX,maxX,minY,maxY){
  for(const [k,f] of flowerBed){
    const x=nearestX(k%WIDTH,camera.x),y=Math.floor(k/WIDTH),id=world.tiles[y][k%WIDTH];
    if(!isPlant(id)||x<minX-3||x>maxX+3||y<minY-1||y>maxY+12)continue;
    const start=flowering.get(k),opening=reducedMotion||start===undefined?1:Math.min(1,.2+(digTime-start)/1.6);
    drawFlower(id,f,ox+(x+.5)*s,oy+(y+1)*s,s,chance(k%WIDTH,y,5),t,opening);
    if(id==='bloom'&&(f.kind==='moonbell'||f.kind==='crystal')&&crystalLamps.length<16)
      crystalLamps.push({x:x+.5+f.lean*.42*f.h,y:y+1-f.h,reach:1.2+f.h*.35,color:f.kind==='crystal'?'#58b8ff':'#b98cff'});
  }
}

const graceInk={k:'#46234f',w:'#fff9ed',s:'#e8cedf',p:'#ff98b8',v:'#a458e4',g:'#ffda49',r:'#d84482'};
const graceEars=[
  '..kkk......kkk..',
  '.kwwwk....kwwwk.',
  '.kwpwk....kwpwk.',
  '.kwppwk..kwppwk.',
  '..kwpwk..kwpwk..',
  '..kwpwk..kwpwk..',
  '..kwwwkkkkwwwk..'
];
const graceFace=[
  '..kwwwwwwwwwwk..',
  '.kwwwwwwwwwwwwk.',
  '.kwwwwwwwwwwwwk.',
  'kwwwkkwwwwkkwwwk',
  'kwwwkwwwwwwkwwwk',
  'kwwwkkwwwwkkwwwk',
  'kwppwwwrrwwwppwk',
  'kswwwwkkkkwwwwsk',
  '.kswwwwwwwwwwsk.',
  '..kksssssssskk..',
  '....kppkkppk....',
  '....krpggprk....',
  '....kppkkppk....'
];
function graceCard(found){
  const rows=graceEars.concat(graceFace);
  const pixels=rows.map((row,y)=>[...row].map((id,x)=>graceInk[id]?
    '<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+(found?graceInk[id]:'#513467')+'"/>':'').join('')).join('');
  return '<figure class="'+(found?'found':'missing')+'"><svg viewBox="-3 -1 22 22" shape-rendering="crispEdges" aria-hidden="true">'+pixels+'</svg><figcaption>'+(found?'Grace':'&#9825;')+'</figcaption></figure>';
}
function banjoCard(found){
  const markings=found?'<path fill="#d9914d" d="M16 24Q24 18 29 26L23 40 18 34ZM48 24Q40 18 35 26L41 40 46 34Z"/><path fill="#fff8e6" d="M32 9L35 29 42 41Q42 54 32 55Q22 54 22 41L29 29Z"/><g fill="#211b32"><ellipse cx="23" cy="29" rx="3" ry="4"/><ellipse cx="41" cy="29" rx="3" ry="4"/><path d="M26 43Q32 40 38 43Q32 55 26 43"/></g><path stroke="white" stroke-width="2" d="M22 27v2M40 27v2"/><circle cx="32" cy="60" r="4" fill="#ffcc44"/>':'';
  return '<figure class="'+(found?'found':'missing')+'"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#fff8e6" d="M17 64 24 39H40L47 64Z"/><path fill="#282337" d="M15 16Q32 -3 49 16Q60 17 60 52L53 47 54 54Q43 50 46 32L37 48H27L18 32Q21 50 10 54L11 47 4 52Q4 17 15 16Z"/>'+markings+'</svg><figcaption>'+(found?'Banjo':'&#9825;')+'</figcaption></figure>';
}
// Ivey is an axolotl: pink, smiling, with three feathery gills on each side.
function iveyCard(found){
  let gills='';
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const x=32+side*20,y=22+i*8,tx=32+side*(27+(i===1?3:0)),ty=10+i*15;
    gills+='<path stroke="#e2447f" stroke-width="5" stroke-linecap="round" d="M'+x+' '+y+'L'+tx+' '+ty+'"/>';
  }
  return '<figure class="'+(found?'found':'missing')+'"><svg viewBox="0 0 64 64" aria-hidden="true">'+gills+
    '<path fill="#ff9fc4" d="M14 64Q15 46 32 46T50 64Z"/><ellipse cx="32" cy="31" rx="24" ry="18" fill="#ffb3d0"/>'+
    (found?'<circle cx="19" cy="29" r="3" fill="#3b244a"/><circle cx="45" cy="29" r="3" fill="#3b244a"/><path d="M23 36Q32 44 41 36" fill="none" stroke="#a8386a" stroke-width="2.5" stroke-linecap="round"/><g fill="#ff7fb0"><circle cx="15" cy="36" r="3"/><circle cx="49" cy="36" r="3"/></g>':'')+
    '</svg><figcaption>'+(found?'Ivey':'&#9825;')+'</figcaption></figure>';
}
function showGift(friend,portrait,replay){
  const toast=$('family-toast'),items=giftItems(friend.key);
  const ids=replay?items:items.slice(0,1);
  toast.hidden=false;
  clearTimeout(showFamily.timer);
  toast.innerHTML=portrait+'<div class="advice">'+ids.map(id=>{
    const icon=id==='bike'?'&#128690;':id==='palette'?'&#127912;':'<svg viewBox="0 0 56 56">'+pictures[id]+'</svg>';
    return '<button data-gift="'+id+'"><span>'+icon+'</span>'+advice[id]+'<b aria-hidden="true">&#9654;</b></button>';
  }).join('')+'</div>';
  toast.onclick=e=>{
    const id=e.target.closest?.('button[data-gift]')?.dataset.gift;
    if(!ids.includes(id)||!unlocked(id))return;
    clearTimeout(showFamily.timer);
    toast.hidden=true;
    releaseControls();
    setExplore(false);
    if(id==='bike'){
      setBike(true);
      setMode('dig');
    }else if(id==='bed')setMode('room');
    else choose(id);
    playPlucks([659,988],.08,.32,.05);
    follow=true;
    canvas.focus();
  };
  showFamily.timer=setTimeout(()=>toast.hidden=true,ids.length>1?12000:8500);
}
const santaSkin='#9a623c';
let victoryDelay=0,friendGuide=0,questFriend=null,clueTime=0;
function guideToFriend(friend){
  if(!friend || world[friend.key])return;
  questFriend=friend;
  const here=currentFloor(),level=friend.level;
  const local=here===level;
  const needsHearts=level>here && here===world.hearts;
  heartGuide=needsHearts?7:0;
  friendGuide=local?15:0;
  doorFlash=!local&&!needsHearts?6:0;
  const action=local?'Find '+friend.name+'!':needsHearts?'Find gems':level>here?'Ride down':'Ride up';
  $('clue').textContent=local?action:friend.name+'  '+String.fromCharCode(9733)+'  Level '+(level+1)+'  '+String.fromCharCode(183)+'  '+action;
  clueTime=5;
}
// Everything is free once everyone is home, and always in the build world.
const allRescued=()=>sandbox||parents?.length>0 && parents.every(p=>world[p.key]);
$('rescue-count').onclick=()=>{
  if(!$('toybox').hidden && $('toybox').dataset.page==='friends'){toggleToys(false);return;}
  toggleToys(true);
  bagPage('friends');
};
// The last rescue ends at home: ride up together, cheer, then celebrate.
let broughtHome=false;
function bringHome(){
  broughtHome=true;
  releaseControls();
  setExplore(false);
  boarding=0;
  chat=null;
  for(const p of parents)if(p.trip!=='home'){
    Object.assign(p,{trip:'arrive',x:liftColumn+.16,y:COTTAGE-1.7,vy:0,path:null,blocked:null,following:false,returning:false});
  }
  Object.assign(player,{x:liftColumn+.16,y:Math.min(player.y,liftStops[1]-1.7),vx:0,vy:0});
  rideTarget=COTTAGE-1.7;
  cheerCooldown=0;inGroup=false;
  setView('start');
  victoryDelay=3.4;
}
function showVictory(){
  if(sandbox || !allRescued() || $('victory').open)return;
  victoryDelay=0;
  releaseControls();
  toggleToys(false);
  $('family-toast').hidden=true;
  paintHeroes($('heroes'));
  stampIcon($('crown-art'),designs.length-2);
  $('confetti').innerHTML=reducedMotion?'':Array.from({length:38},(_,i)=>
    '<i style="left:'+((i*37)%100)+'%;background:'+paints[1+i%6]+';animation-delay:'+((i*i*3+11*i)%31)/16+'s"></i>').join('');
  $('victory').showModal();
  playPlucks([392,494,587,784,659,784,988,1175,1568],.135,.82,.067);
}
function continuePlaying(){
  if(!$('victory').open)return;
  $('victory').close();
  world.victorySeen=true;
  save();
  // Keep the crown ready on the brush, and open the free building toys.
  stampIndex=designs.length-2;
  setMode('dig');
  toggleToys(true);
  for(const dx of [-2,0,2])burst(player.x+dx,player.y-1,'#ffcf40');
  canvas.focus();
}
$('free-play').onclick=continuePlaying;
$('victory').oncancel=e=>{e.preventDefault();continuePlaying();};
function friendCard(p,found){
    if(p.key==='graceFound')return graceCard(found);
    if(p.key==='banjoFound')return banjoCard(found);
    if(p.key==='miloFound')return iveyCard(found);
    const santa=p.key==='dadaFound';
    const glasses=['gramaFound','dadaFound'].includes(p.key);
    const extra=p.key==='piperFound'?'<circle cx="9" cy="25" r="8"/><circle cx="55" cy="25" r="8"/>':
      ['mommyFound','gramaFound'].includes(p.key)?'<circle cx="20" cy="11" r="9"/>':'';
    return '<figure class="'+(found?'found':'missing')+'"><svg viewBox="0 0 64 64" aria-hidden="true">'+
      '<path fill="'+p.color+'" d="M7 64Q8 42 32 42T57 64Z"/><g fill="'+p.hair+'">'+extra+
      '<circle cx="32" cy="26" r="22"/></g>'+
      (found?'<ellipse cx="32" cy="31" rx="18" ry="17" fill="'+(santa?santaSkin:'#ffd2ae')+'"/>'+(santa?'<path fill="#fffaf2" d="M14 33Q20 38 32 36 44 38 50 33 50 57 32 59 14 57 14 33"/>':'')+'<path d="M22 30v2m20-2v2" stroke="#472b5b" stroke-linecap="round" stroke-width="5"/><path d="M27 38q5 6 10 0" fill="none" stroke="#b65272" stroke-width="2"/>'+
      (santa?'<path fill="#d8343f" d="M11 17Q17 -2 38 1 54 4 57 19L50 17Z"/><rect x="8" y="13" width="48" height="8" rx="4" fill="#fffaf2"/><circle cx="57" cy="21" r="5" fill="#fffaf2"/>':'')+
      (p.key==='sumiFound'?'<path fill="#9a5b34" stroke="#5b3322" stroke-width="1.5" d="M42 64 45 48 43 40 49 44Q60 47 62 57 60 62 53 59L52 64Z"/><circle cx="52" cy="51" r="1.7" fill="#2b1a26"/>':'')+
      (glasses?'<g fill="none" stroke="#744787" stroke-width="2"><circle cx="22" cy="31" r="7"/><circle cx="42" cy="31" r="7"/></g>':''):
      '')+
      '</svg><figcaption>'+(found?p.name:'&#9825;')+'</figcaption></figure>';
}
function faceIcon(person){
  if(person)return friendCard(person,true).match(/<svg[\s\S]*?<\/svg>/)[0];
  const pixels=elliePixels.slice(0,17).map((row,y)=>[...row].map((c,x)=>ellieInk[c]?
    '<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+ellieInk[c]+'"/>':'').join('')).join('');
  return '<svg viewBox="-2 -1 20 20" shape-rendering="crispEdges" aria-hidden="true">'+pixels+'</svg>';
}
function showFamily(newFriend){
  if(sandbox){syncShop();return;}
  const complete=allRescued();
  syncShop();
  const count=parents.filter(p=>world[p.key]).length;
  const counter=$('rescue-count');
  counter.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffcc4a" d="M1 10 12 1l11 9v3h-3v9H4v-9H1Z"/><path fill="#b62f70" d="M7 11h4v2h2v-2h4v5l-5 4-5-4Z"/></svg>'+count+'/'+parents.length;
  counter.setAttribute('aria-label',count+' of '+parents.length+' rescued. Open friends');
  counter.dataset.complete=String(complete);
  if(!complete)world.victorySeen=false;
  victoryDelay=complete && !world.victorySeen?(newFriend?4:.45):0;
  $('mission').textContent=complete?'Play the celebration again':'Tap a friend for a clue!';
  $('mission').dataset.complete=String(complete);
  $('mission').disabled=!complete;
  $('mission').onclick=()=>{if(complete)showVictory();};
  const cards=parents.map(p=>friendCard(p,world[p.key]));
  // Album order follows the descent, even when rescues happen out of order.
  const order=parents.map((_,i)=>i).sort((a,b)=>parents[a].floor-parents[b].floor);
  $('album').innerHTML=order.map(i=>{
    const p=parents[i];
    if(world[p.key])return cards[i];
    return cards[i].replace('&#9825;',p.name+'<small>Lv '+(p.level+1)+' '+(p.x<liftColumn?'&#8592;':'&#8594;')+'</small>');
  }).join('');
  if(complete)$('reunion').innerHTML=order.map(i=>cards[i]).join('');
  Array.from($('album').children).forEach((card,i)=>{
    const friend=parents[order[i]];
    card.tabIndex=0;
    card.setAttribute('role','button');
    const replay=()=>{
      toggleToys(false);
      if(world[friend.key]){showGift(friend,cards[order[i]],true);return;}
      setExplore(false);
      setMode('dig');
      follow=true;
      chat=null;
      $('family-toast').hidden=true;
      guideToFriend(friend);
      canvas.focus();
    };
    card.onclick=replay;
    card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();replay();}};
  });
  $('album').classList.toggle('complete',complete);
  const toast=$('family-toast');
  toast.hidden=!newFriend;
  clearTimeout(showFamily.timer);
  if(newFriend){
    showGift(newFriend,cards[parents.indexOf(newFriend)],false);
    for(const item of $('inventory').children){
      const id=item.dataset.id;
      if(rescueTools[newFriend.key].includes(id)||giftItems(newFriend.key).includes(id)||giftById[id]?.owner===newFriend.key)item.dataset.new='true';
    }
    showExtras(false);
    $('toybox-toggle').animate?.([{transform:'scale(1)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],650);
    toast.classList.toggle('complete',complete);

    if(questFriend===newFriend)questFriend=null;
    clueTime=0;
    friendGuide=12;
    if(complete)for(let i=-3;i<=3;i++)burst(player.x+i,player.y-2,'#ffd967');
  }
}
let facing=1,travelled=0,running=false;
function setBike(enabled){
  biking=enabled;
  if(enabled && mode==='dig')setMode('dig');
  if(!enabled){
    const restore=bikeHands && mode==='hand';
    bikeHands=false;
    if(restore)setMode('dig');
  }
  $('bike').classList.toggle('active',enabled);
  $('bike').setAttribute('aria-pressed',String(enabled));
  $('bike').setAttribute('aria-label',enabled?'Get off bicycle':'Ride bicycle');
}
$('bike').onclick=()=>{
  if(!unlocked('bike'))return;
  setBike(!biking);
  toggleToys(false);
  follow=true;
  canvas.focus();
};
function onBike(){
  return biking && rideTarget==null && !inWater(player);
}
function startPlay(){
  activeWorld=world;
  chat=null;
  motion={vx:0,vy:0,angle:0,cooldown:0};
  parents=residents(world).map(familyMember);
  cheerTime=cheerCooldown=0;inGroup=false;broughtHome=false;
  questFriend=null;clueTime=friendGuide=0;
  if(!allRescued() && stampIndex===designs.length-2)stampIndex=0;
  glassStress.clear();nextGlassCheck=0;
  damage.clear();pickReveal=0;digTime=doorOpen=doorFlash=heartGuide=0;
  pendingFalls.clear();falling=[];swing=null;
  setBike(false);
  facing=1;
  travelled=0;stepAge=landingAge=1;chips.length=0;
  showFamily();
  boarding=0;
  rideTarget=null;
  water.clear();powered.clear();wetPipes.clear();hiveBlooms.clear();syncWaterGoals();
  soaked.clear();flowering.clear();foxWet=false;shakeDry=lastMudStep=0;
  waterAge=0;soil.clear();current.clear();scanWaterToys();
  pools=new Set(world.rainWater);
  dripping.clear();
  sideFlow.clear();
  springBasins.clear();
  pondAge.clear();ponds=[];seaVisitors=[];seaAge=0;washed=0;pipeRide=null;syncSeaFriends();
  flowerBed.clear();gardenClock=0;gardenFresh=true;
  houses=[];homeClock=0;doorTold=null;doorSwing.clear();places.clear();wishTicks.clear();wishClock=0;wishTold=null;asked.clear();syncWishes();gladeClock=0;gladeBorn.clear();lampBorn.clear();lampKick.clear();lanternsFresh=true;gladeGrow=new Map();glade=planGlade(world);resetRain();for(const c of glade.caps)for(let i=0;i<c.w;i++)gladeGrow.set(c.y*WIDTH+wrapX(c.x+i),1);nap=null;bedRest=yawn=rested=0;
  animals.clear();plants=new Map();wildClock=0;wildFresh=true;syncWildFriends();
  rainPulse=0;
  fillOcean(water);
  for(const k of pools)water.add(k);
  foxShift=0;waterColumns=new Map();waterGrace=1.5;drops.length=rings.length=petals.length=drips.length=airs.length=scares.length=0;updateWaterLevels();
  dingDing=createCompanion(player,world.tiles,litForFox);
  rainTimer=weatherClock=waterClock=pounceDelay=0;
  weather=weatherAt(0);
  foxTarget=-1;
  triggered.clear();
  checkStage();
  syncRewards();
}
// Only real hearts pay for the elevator. Rescues and tasks earn stars.
function reward(x,y,amount=10,heart=false){
  earn(amount);
  gateFlash=0;
  if(heart && world.hearts<goals.length)world.bank++;
  const unlocked=checkStage();
  if(heart && !unlocked && needsScuba(world) && world.bank>=fares[world.hearts])askForScuba();
  if(!world.hearts)heartGuide=4;
  heartSound(unlocked);
  burst(nearestX(x,camera.x),y,'#ff69ae');
  syncRewards();
  if(!reducedMotion)$('badges').animate?.([{transform:'scale(1.1)'},{transform:'scale(1)'}],260);
}
// Tapping open water plays a note and startles the fish.
let lastPlink=-1;
function playWater(p){
  const x=wrapX(p.x),level=surfaceAt(x,p.y+.9);
  if(p.y<0||world.tiles[p.y]?.[x]!==null||level==null||p.y+.95<level||!water.has(p.y*WIDTH+x))return false;
  if(digTime-lastPlink<.1)return true;
  lastPlink=digTime;
  waterSound.plink(audioContext,effects,x);
  startle(p.x+.5,p.y+.5);
  if(p.y-level<1){ripple(p.x+.5,level,.9);spray(p.x+.5,level,.3);}
  else bubbles(p.x+.5,p.y+.5,6);
  return true;
}
const scares=[];
function startle(x,y){if(!reducedMotion){scares.push({x,y,age:0});if(scares.length>5)scares.shift();}}
// Fish dart aside, then drift back to where they were going.
function dodge(x,y){
  let dx=0,dy=0;
  const away=(sx,sy,reach,power)=>{
    const ax=x-nearestX(sx,x),ay=y-sy,d=Math.hypot(ax,ay);
    if(d<reach&&power>0){const push=(1-d/reach)*power;dx+=(ax||.1)/(d||.1)*push;dy+=ay/(d||.1)*push*.5;}
  };
  for(const q of scares)away(q.x,q.y,3.6,2.2*Math.min(1,q.age*7)*Math.exp(-q.age*1.1));
  if(!reducedMotion&&inWater(player))away(player.x+.32,player.y+.9,1.8,.9);
  const to=wrapX(Math.floor(x+dx)),row=Math.floor(y+dy),level=surfaceAt(to,row+.9);
  return water.has(row*WIDTH+to)&&!solid(world.tiles[row]?.[to])&&(level==null||y+dy>level+.3)?[dx,dy]:[0,0];
}
function interact(p){
  if(gardenTap(p)) return true;
  const x=wrapX(p.x);
  const id=world.tiles[p.y]?.[x];
  if(!machineTypes.includes(id)||mode!=='build') return false;
  // Tapping a toy brings the ball back for another experiment.
  if(ballFits(x+.5,p.y+.5)){
    Object.assign(world.ball,{x:x+.5,y:p.y+.5});
    motion.vx=motion.vy=0;
    motion.charged=false;
    triggered.delete(p.y*WIDTH+x);
    markDirty();
  }
  return true;
}
const surfaceHearts=[...cottageHearts,...meadowHearts];
function playStep(dt){
  if(rideTarget==null && !document.hidden && (follow||Math.abs(player.vx)+Math.abs(player.vy)>.01))treasures.forEach(([x,y],id)=>{
    if(Math.abs(y-player.y-.4)>1.07 ||
       Math.abs(nearestX(x+.5,player.x)-player.x-.32)>.68)return;
    if(!solid(world.tiles[y][x]))takeHeart(id);
  });
  const ball=world.ball;
  for(const [key,left] of triggered){
    if(left<=dt) triggered.delete(key);
    else triggered.set(key,left-dt);
  }
  const bx=Math.floor(ball.x), by=Math.floor(ball.y), key=by*WIDTH+bx;
  const toy=world.tiles[by]?.[bx];
  if(machineTypes.includes(toy) && !triggered.has(key)){
    triggered.set(key,1);
    if(toy==='wheel'){completeTask(toy,bx,by);motion.vx=10;motion.vy=-3;motion.charged=true;}
    if(toy==='ramp'){
      motion.vx=Math.max(1,Math.abs(motion.vx));
      motion.vy=0;
    }
    burst(nearestX(bx,camera.x),by,'#85eaff');
    dirty=true;
  }
  if(toy==='ramp'){
    // Roll downhill along the diagonal, gaining speed toward the foot.
    const slope=by+.12+(ball.x-bx)*.52;
    if(ballFits(ball.x,slope)){
      ball.y=slope;
      motion.vx=Math.min(9,motion.vx+12*dt);
      motion.vy=0;
    }
  }
}
const pickX=liftColumn+.5,pickY=liftStops[1]-.85;
let pickReveal=0;
function guideToPick(){
  if(world.hearts)doorFlash=3;
  else heartGuide=4;
}
function takePick(){
  if(world.hasPick)return;
  world.hasPick=true;
  pickReveal=1.65;
  playPlucks([523,659,784,1047],.075,.48,.05);
  burst(nearestX(pickX,player.x)-.5,pickY-.5,'#ffdf5f');
  save();
}
const scubaX=scubaSpot[0]+.5,scubaY=scubaSpot[1]+.5;
function takeScuba(){
  world.hasScuba=true;
  playPlucks([392,523,659,784,1047],.085,.55,.055);
  burst(nearestX(scubaX,player.x)-.5,scubaY-.5,'#5fdcff');
  showClue('Scuba gear! Hold down in water to dive.',7);
  if(checkStage())syncRewards();
  save();
}
function drawScuba(x,y,s,time){
  if(!reducedMotion)y+=Math.sin(time/260)*s*.07;
  ctx.save();
  ctx.translate(x,y);ctx.scale(s/18,s/18);
  oval(0,0,13,13,'#7df1ff44');oval(0,0,9.5,9.5,'#7df1ff55');
  for(const side of [-1,1]){rect(side*3.2-2.2,-2,4.4,9,'#1d4f55');rect(side*3.2-1.5,-1.3,3,7.6,'#ffcf4d');}
  rect(-1,-3.5,2,3,'#1d4f55');
  diveMask(0,-5,1);
  star(9,-8,2.4,'#fffba1');
  ctx.restore();
}
function drawPickup(x,y,s,time){
    if(!reducedMotion)y+=Math.sin(time/260)*s*.07;
    ctx.save();
    ctx.translate(x,y);ctx.scale(s/20,s/20);
    const glow=ctx.createRadialGradient(0,0,0,0,0,15);
    glow.addColorStop(0,'#fff8b8');glow.addColorStop(1,'#ffdf5900');
    rect(-15,-15,30,30,glow);
    pixelLine(-6,7,4,-4,5,'#522653');
    pixelLine(-6,7,4,-4,3,'#ffbc43');
    for(const [a,b,c,d] of [[-4,-7,2,-6],[2,-6,7,-1],[7,-1,8,4]])pixelLine(a,b,c,d,5,'#442260');
    for(const [a,b,c,d] of [[-4,-7,2,-6],[2,-6,7,-1],[7,-1,8,4]])pixelLine(a,b,c,d,3,'#74ecff');
    rect(1,-6,3,3,'#fff49b');
    star(-9,-2,2.6,'#fff');star(9,-8,2,'#fffba1');
    ctx.restore();
}
function drawPlay(ox,oy,s,time){
  if(!world.hasScuba && world.hearts>=oceanLevel-1)drawScuba(ox+nearestX(scubaX,camera.x)*s,oy+scubaY*s,s,time);
  if(!world.hasPick && world.hearts)drawPickup(ox+nearestX(pickX,camera.x)*s,oy+pickY*s,s,time);
  const screenX=x=>ox+nearestX(x,camera.x)*s;
  treasures.forEach(([x,y],i)=>{
    if(!availableHeart(world,i))return;
    const cy=oy+(y+.5)*s;
    if(cy<-s || cy>screenH+s)return;
    const period=WIDTH*s;
    const first=screenX(x+.5);
    for(let cx=first+Math.ceil((-s-first)/period)*period;cx<=screenW+s;cx+=period){
    ctx.save();
    ctx.translate(cx,cy);
    // A small cut gem, in the same facets as the hills and lanterns.
    const r=s*.3,p=([a,b])=>[a*r,b*r+(reducedMotion?0:Math.sin(time/900+x)*s*.03)];
    const top=[[-.56,-.78],[.56,-.78]],girdle=[[-1.04,-.2],[-.4,-.2],[.4,-.2],[1.04,-.2]],tip=[0,1.02];
    [[[top[0],girdle[1],girdle[0]],'#ffb9d8'],[[top[0],[0,-.78],girdle[1]],'#ff93c0'],[[[0,-.78],girdle[2],girdle[1]],'#ffd9ea'],[[[0,-.78],top[1],girdle[2]],'#ff7fb4'],[[top[1],girdle[3],girdle[2]],'#e24a8e'],
      [[girdle[0],girdle[1],tip],'#ff6fab'],[[girdle[1],girdle[2],tip],'#f2508f'],[[girdle[2],girdle[3],tip],'#bd2f78']].forEach(([points,color])=>facet(points.map(p),color));
    ctx.restore();
    }
  });
}
// Use the same contact edges as ballFits. A kick can break one block,
// including a landing on a brick, without drilling into ordinary ground.
function ballImpact(x,y,horizontal){
  const speed=horizontal?motion.vx:motion.vy;
  if(!motion.charged || Math.hypot(motion.vx,motion.vy)<3 || stroke.length)return;
  const landing=!horizontal && speed>0;
  const edge=speed<0?-.36:landing?.35999:.36;
  for(const side of [0,-.36,horizontal?.35999:.36]){
    const col=wrapX(Math.floor(x+(horizontal?edge:side)));
    const row=Math.floor(y+(horizontal?side:edge));
    const id=world.tiles[row]?.[col];
    if(!solid(id))continue;
    if(row>=depthLimit(world)||cottageTile(col,row)||id==='wood')continue;
    const built=world.built[row*WIDTH+col];
    if(landing && !built && !['brick','rose','glass'].includes(id))continue;
    if(!built && !['brick','rose','stone','dirt','grass','glass'].includes(id))continue;
    motion.charged=false;
    if(id==='stone'){
      strikeBlock(col,row,world.ball,true);
      if(stroke.length)finishStroke(true);
      return;
    }
    change(col,row,null);
    scatterChips(col+.5,row+.5,'#ffcb61',10);
    burst(nearestX(col,camera.x),row,'#ffeb89');
    finishStroke(true);
    if(built)breakSound(1,id);
    return;
  }
}
function updateBall(dt){
  const ball=world.ball;
  const oldX=ball.x, oldY=ball.y;
  if(!ballFits(ball.x,ball.y)){
    // A block placed over the ball nudges it up into open air.
    let row=Math.floor(ball.y);
    while(row>=0 && !ballFits(ball.x,row+.5)) row--;
    if(row>=0) ball.y=row+.5;
    else {
      ball.x=wrapX(player.x+.32);
      ball.y=player.y+.85;
    }
    motion.vx=motion.vy=0;
    motion.charged=false;
  }
  const dx=nearestX(ball.x,player.x)-player.x-.32;
  motion.cooldown-=dt;
  if(Math.abs(dx)<.79 && Math.abs(ball.y-player.y-1.31)<.75 &&
     motion.cooldown<=0 && (player.vx || player.vy>1)){
    motion.vx=8*(Math.sign(player.vx)||Math.sign(dx)||1);
    // Keep the apex below a single brick so a low wall is a reliable target.
    motion.vy=-4;
    motion.cooldown=.35;
    motion.charged=true;
    burst(nearestX(ball.x,player.x)-.5,ball.y-.5,'#ffe695');
  }
  const ballCell=Math.floor(ball.y)*WIDTH+wrapX(Math.floor(ball.x));
  const ballTop=surfaceAt(ball.x,ball.y+.3),afloat=ballTop==null?water.has(ballCell):ball.y+.12>=ballTop;
  if(afloat!==ballWet){if(afloat&&ballTop!=null&&motion.vy>2)splash(ball.x,ballTop,Math.min(.7,motion.vy/14),.8);ballWet=afloat;}
  if(afloat&&ballTop!=null&&ball.y-ballTop<.7){
    // The ball bobs with its top third showing.
    motion.vx+=((current.get(ballCell)||0)*3-motion.vx)*Math.min(1,dt*1.4);
    motion.vy+=((ballTop-ball.y)*22-motion.vy*3.2)*dt;
  }else if(afloat){
    motion.vx+=((current.get(ballCell)||0)*3-motion.vx)*Math.min(1,dt*4);
    motion.vy=Math.max(-3,motion.vy-13*dt);
  }else{
    motion.vy=Math.min(12,motion.vy+19*gravityFactor(world.tiles,ball.x,ball.y)*dt);
    const w=windAt(ball.x,ball.y);
    if(w?.dy)motion.vy=Math.max(-5,motion.vy-40*dt);
    else if(w)motion.vx+=(w.dx*5-motion.vx)*Math.min(1,dt*3);
  }
  const nextX=wrapX(ball.x+motion.vx*dt);
  if(ballFits(nextX,ball.y)){
    ball.x=nextX;
    motion.angle+=motion.vx*dt/.36;
  }else {ballImpact(nextX,ball.y,true);motion.vx*=-.75;}
  const nextY=ball.y+motion.vy*dt;
  if(ballFits(ball.x,nextY)) ball.y=nextY;
  else {
    ballImpact(ball.x,nextY,false);
    const bounce=motion.vy>0&&['brick','rose'].includes(world.tiles[Math.floor(nextY+.36)]?.[Math.floor(ball.x)]);
    motion.vy=bounce?-11:Math.abs(motion.vy)<1.3?0:-motion.vy*.62;
    motion.vx*=Math.exp(-4*dt);
    if(Math.abs(motion.vx)<.08) motion.vx=0;
  }
  if(Math.hypot(motion.vx,motion.vy)<1)motion.charged=false;
  if(ball.x!==oldX || ball.y!==oldY) dirty=true;
}

// One friend at a time fetches a block, carries it over and fixes it in place.
function villageJob(person,dt){
  if(world.night){person.job=null;return false;}
  if(!person.job){
    person.jobIn=(person.jobIn??2+parents.indexOf(person)*1.3)-dt;
    if(person.jobIn>0||person.wait>0||parents.some(p=>p.job))return false;
    const rescued=parents.filter(p=>p.trip==='home').length;
    const piece=plotPiece(person);
    if(piece){
      const [x,y,id]=piece;
      person.job={x,y,id:id==='gift'?'gift'+person.key:id,age:0,plot:true};
      return true;
    }
    if(plotSpot(person)!=null&&Math.abs(person.x-plotSpot(person))>5)return false;
    if(world.villageBuilt>=Math.min(villagePlan.length,rescued*piecesPerFriend))return false;
    const [x,y,id]=villagePlan[world.villageBuilt];
    // Never build over anything Eleanor has made or a heart she still needs.
    if(world.tiles[y][x]!==null||heartCells.has(y*WIDTH+x)){world.villageBuilt++;markDirty();return false;}
    // The closest friend with nothing else to do takes the job.
    if(parents.some(p=>p!==person&&p.trip==='home'&&!p.wait&&(p.jobIn??1)<=0&&Math.abs(p.x-x)<Math.abs(person.x-x)-.01))return false;
    person.job={x,y,id:id==='gift'?'gift'+person.key:id,age:0};
  }
  const job=person.job;
  job.age+=dt;
  if(job.laying){
    person.wait=Math.max(person.wait,.1);
    if((job.laying-=dt)>0)return true;
    job.laying=.2;
    const busy=[player,dingDing,...parents].some(a=>Math.abs(nearestX(a.x,job.x)-job.x-.18)<.9&&job.y+1>a.y&&job.y<a.y+1.7);
    if(stroke.length||(busy&&solid(job.id))){if(job.age>25){person.job=null;person.jobIn=12;}return true;}
    if(world.tiles[job.y][job.x]===null){
      change(job.x,job.y,job.id,!!job.plot);finishStroke();
      if(isLight(job.id))light=lighting(world.tiles,world.night,sources,powered);
      burst(nearestX(job.x,camera.x),job.y,person.color);
    }
    if(job.plot)world.plotBuilt[person.key]=(world.plotBuilt[person.key]||0)+1;else world.villageBuilt++;
    markDirty();
    person.job=null;person.jobIn=(job.plot?14:7)+Math.random()*6;person.heart=1.4;person.activity='wave';person.wait=1.3;
    return true;
  }
  const target=job.x+.16+(job.plot?Math.sign(plots[person.key]-job.x):job.x<liftColumn?1:-1);
  if(!person.grounded&&job.age<20)return true; // Stepping off the cottage ledge.
  person.wait=0;person.activity='';
  if(Math.abs(person.x-target)<.12){
    person.direction=Math.sign(job.x-target)||1;person.activity='build';job.laying=1.5;return true;
  }
  if(job.age<20&&walkVillage(person,target,dt))return true;
  person.job=null;person.jobIn=12;
  return false;
}
function familyProject(person,column,floor){
  if(!['mommyFound','daddyFound'].includes(person.key))return false;
  const mom=person.key==='mommyFound',index=mom?0:1;
  const plan=mom?['plant','lamp','plant']:['lamp','bed','lamp'];
  const id=plan[world.familyBuilds[index]];
  if(!id || stroke.length || floor!==COTTAGE || person.trip!=='home')return false;
  const y=floor-1;
  for(const side of [person.direction,-person.direction]){
    const x=wrapX(column+side);
    if(x<32 || x>44 || Math.abs(x-41)<=1 || world.tiles[y][x]!==null || !solid(world.tiles[floor][x]))continue;
    if([...artChests,...treasures].some(([tx,ty])=>tx===x&&ty===y))continue;
    if([player,dingDing].some(a=>Math.abs(nearestX(x,a.x)-a.x)<1 && Math.abs(y-a.y)<2))continue;
    change(x,y,id);
    finishStroke();
    world.familyBuilds[index]++;
    person.activity=id==='plant'?'water':'build';
    person.wait=1.7;
    person.walk=0;
    person.direction=side;
    person.projectIn=6+Math.random()*5;
    burst(nearestX(x,camera.x),y,mom?'#ff9fcf':'#ffe084');
    return true;
  }
  return false;
}

const cottageSpots={mommyFound:34,daddyFound:43,gramaFound:32,dadaFound:39,banjoFound:37,piperFound:44};
const villageFloor=x=>sandbox||x>=31&&x<=45?COTTAGE:SURFACE;
function cottageSpot(person){
  const desired=person.home??cottageSpots[person.key];
  for(let d=0;d<=12;d++)for(const col of [desired-d,desired+d]){
    if(col<24||col>56||!solid(world.tiles[villageFloor(col)][col]))continue;
    if(!overlapsSolid(world.tiles,col+.16,villageFloor(col)-1.7))return col+.16;
  }
  return liftColumn+.16;
}
function familyMember(person){
  const home=world[person.key];
  return {...person,level:stageAt(person.floor-1),trip:home?'home':'waiting',
    x:home?cottageSpot(person):person.x+.16,y:(home?villageFloor(Math.floor(cottageSpot(person))):person.floor)-1.7,
    direction:person.x<liftColumn?1:-1,hello:0,nearby:false,heart:0,wait:0,walk:0,projectIn:1.4,activity:''};
}
function runTo(person,destination,dt){
  const dx=destination-person.x;
  person.direction=Math.sign(dx)||person.direction;
  const step=Math.min(Math.abs(dx),dt*(person.key==='banjoFound'?6:4.6));
  const next=person.x+person.direction*step;
  if(overlapsSolid(world.tiles,next,person.y)){
    return false;
  }
  person.blocked=null;
  person.x=next;
  return Math.abs(dx)<=step;
}
function planRescue(person){
  if(!person.grounded&&!inWater(person)&&!onLadder(world.tiles,person))return false;
  const route=rescueRoute(world.tiles,person.x,Math.round(person.y+1.7),water,depthLimit(world));
  person.blocked=route.blocked;
  person.path=route.path;
  return !!route.path;
}
function followTunnel(person,dt){
  if(!person.path && !planRescue(person))return false;
  if(!person.path.length)return true;
  const target=person.path[0];
  const dx=nearestX(target.x,person.x)-person.x,dy=target.y-person.y;
  const wet=inWater(person)||onLadder(world.tiles,person);
  const speed=wet?3.7:person.following?6.1:person.key==='banjoFound'?5.4:4.6;
  if(wet){
    const y=person.y+Math.sign(dy)*Math.min(Math.abs(dy),speed*dt);
    if(overlapsSolid(world.tiles,person.x,y)){person.path=null;return false;}
    person.y=y;
    if(dy<-.05)return false;
  }else if(person.grounded && dy<-.05){
    if(dy< -1.05 || overlapsSolid(world.tiles,person.x,person.y-1)){
      person.path=null;
      return false;
    }
    person.vy=-jumpSpeed;
    person.grounded=false;
  }
  const x=person.x+Math.sign(dx)*Math.min(Math.abs(dx),speed*dt);
  if(dx)person.direction=Math.sign(dx);
  if(!overlapsSolid(world.tiles,x,person.y))person.x=wrapX(x);
  else if(person.grounded || wet){
    person.path=null;
    return false;
  }
  const aligned=Math.abs(nearestX(target.x,person.x)-person.x)<.001;
  if(aligned && (Math.abs(person.y-target.y)<.05 || Math.floor(target.x)===liftColumn)){
    person.path.shift();
  }else if(aligned && person.grounded && !wet){
    person.path=null;
    return false;
  }
  return !person.path.length;
}
// Only send a passenger along a continuous stretch of floor after the ride.
function safeExit(person){
  const desired=Math.floor(cottageSpot(person));
  let best=liftColumn;
  for(const side of [-1,1]){
    for(let col=liftColumn+side;col>=31&&col<=45;col+=side){
      if(!solid(world.tiles[COTTAGE][col])||overlapsSolid(world.tiles,col+.16,COTTAGE-1.7))break;
      if(best===liftColumn||Math.abs(col-desired)<Math.abs(best-desired))best=col;
    }
  }
  return best+.16;
}
function returnToCottage(person,dt){
  if(person.trip==='run'){
    if(followTunnel(person,dt)){
      const landing=liftStops[person.level]-1.7;
      if(!person.returning && inWater(person))person.y+=Math.sign(landing-person.y)*Math.min(Math.abs(landing-person.y),dt*3.7);
      // A fall can end between landings. Pick up returning passengers at
      // their tunnel instead of waiting for gravity to reach a higher stop.
      if(!person.returning && Math.abs(person.y-landing)>.05)return;
      person.vy=0;
      person.blocked=null;
      person.trip='lift';
      burst(person.x,person.y,'#ffdc68');
    }
  }else if(person.trip==='lift'){
    person.y=Math.max(COTTAGE-1.7,person.y-dt*16);
    if(person.y===COTTAGE-1.7){
      person.trip='arrive';
      burst(person.x,person.y,'#ffdc68');
    }
  }else if(runTo(person,safeExit(person),dt)){
    person.returning=false;
    person.trip='home';
    person.nearby=false;
    person.wait=.5;
  }
}
const liftMath=$('lift-math');
let puzzle=null;
function openLiftMath(person){
  releaseControls();
  toggleToys(false);
  const total=3+Math.floor(Math.random()*(person.floor<=24?3:7));
  const min=Math.max(1,total-5),max=Math.min(5,total-1);
  const a=min+Math.floor(Math.random()*(max-min+1));
  puzzle={person,total,count:0,low:1,high:9};
  $('passenger-face').innerHTML=faceIcon(person);
  for(const key of $('digits').children){key.disabled=false;key.dataset.ready='false';}
  const number=n=>'<span>'+n+'<small aria-hidden="true">'+'<i></i>'.repeat(n)+'</small></span>';
  $('passenger').textContent=person.name+'  \u2191  \u2302';
  $('sum').innerHTML=number(a)+' + '+number(total-a)+' = <strong id="answer">?</strong>';
  $('math-note').textContent='Tap to count';
  liftMath.showModal();
}
function celebrateRescue(person){
  playPlucks([392,523.25,659.25,783.99,1046.5],.11,.68,.071);
  if(reducedMotion||!document.body?.animate)return;
  const box=canvas.getBoundingClientRect(),meter=$('points').getBoundingClientRect();
  const x=box.left+screenW/2+(nearestX(person.x+.32,camera.x)-camera.x)*tileSize;
  const y=box.top+screenH/2+(person.y+.5-camera.y)*tileSize;
  const endX=meter.left+meter.width/2,endY=meter.top+meter.height/2;
  for(let i=0;i<=10;i++){
    const icon=document.createElement('span');
    icon.className='rescue-star';
    icon.textContent=i===10?'+100':'\u2605';
    icon.setAttribute('aria-hidden','true');
    document.body.append(icon);
    const at=(a,b)=>'translate('+a+'px,'+b+'px) translate(-50%,-50%)';
    const motion=icon.animate(i===10?
      [{transform:at(x,y)},{transform:at(x,y-60),opacity:1,offset:.65},{transform:at(x,y-82),opacity:0}]:
      [{transform:at(x,y)},{transform:at(x+62*Math.cos(i*.63),y-66+42*Math.sin(i*.63)),offset:.32},
       {transform:at(endX,endY)}],
      {duration:i===10?1450:720,delay:i===10?0:i*55,easing:'ease-in-out',fill:'both'});
    motion.onfinish=motion.oncancel=()=>icon.remove();
  }
}
function countDot(){
  if(!puzzle)return;
  if(puzzle.count===puzzle.total)return;
  puzzle.count++;
  const {count,total}=puzzle;
  const dots=$('sum').querySelectorAll?.('i')||[];
  dots.forEach((dot,i)=>dot.classList.toggle('lit',i<count));
  $('answer').textContent=count===total?total:'?';
  $('math-note').textContent=count===total?'Press '+total+'!':String(count);
  for(const key of $('digits').children)key.dataset.ready=String(count===total && Number(key.textContent)===total);
  playPlucks([[392,440,494,523,587,659,740,784,880][count-1]],0,.36,.047);
}
$('math-note').onclick=$('sum').onclick=countDot;
function tryDigit(n){
  if(!puzzle||n<puzzle.low||n>puzzle.high)return;
  const {person,total}=puzzle;
  if(n!==total){
    if(n<total)puzzle.low=n+1;
    else puzzle.high=n-1;
    for(const key of $('digits').children){
      const value=Number(key.textContent);
      key.disabled=value<puzzle.low||value>puzzle.high;
    }
    if(puzzle.count!==total){
      $('answer').textContent='?';
      $('math-note').textContent='Tap to count the dots';
      if(!reducedMotion)$('math-note').animate?.([{transform:'scale(.96)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],400);
    }
    playPlucks([392,440],.1,.27,.034);
    return;
  }
  puzzle=null;
  liftMath.close();
  person.trip='run';
  person.nearby=false;
  grantRescue(world,person.key);
  refreshKit();
  showFamily(person);
  reward(person.x,person.y,100);
  celebrateRescue(person);
  burst(nearestX(person.x,player.x),person.y,'#ff97ce');
  save();
}
$('digits').onclick=e=>{if(e.target.tagName==='BUTTON')tryDigit(Number(e.target.textContent));};
liftMath.onkeydown=e=>{
  if(/^[1-9]$/.test(e.key)){
    e.stopPropagation();
    if(!e.repeat)tryDigit(Number(e.key));
  }
};
function tryLater(){
  if(puzzle){puzzle.person.trip='waiting';puzzle.person.met=false;}
  puzzle=null;
  liftMath.close();
}
$('later').onclick=tryLater;
liftMath.oncancel=e=>{e.preventDefault();tryLater();};

// Walk toward shelter or a garden without crossing a wall or a dug pit.
function walkVillage(person,target,dt){
  if(!person.grounded)return false;
  const dx=target-person.x;
  if(Math.abs(dx)<.09)return true;
  const side=Math.sign(dx),x=person.x+side*Math.min(Math.abs(dx),dt*2.25);
  let y=person.y;
  if(overlapsSolid(world.tiles,x,y)){
    const edge=Math.floor(x+(side>0?.63:.02));
    if(![31,45].includes(edge)||world.tiles[COTTAGE][edge]!=='stone'||
       world.built[COTTAGE*WIDTH+edge]||overlapsSolid(world.tiles,x,y-1))return false;
    y--;
  }
  const col=wrapX(Math.floor(x+.32));
  if(col!==liftColumn && !solid(world.tiles[villageFloor(col)][col])&&world.tiles[villageFloor(col)][col]!=='ladder')return false;
  // The elevator platform carries them across its shaft.
  if(col!==liftColumn && !overlapsSolid(world.tiles,x,y+.08) && !overlapsSolid(world.tiles,x,y+1.08))return false;
  person.x=x;person.y=y;person.direction=side;
  return true;
}
const greetings={
  mommyFound:'Eleanor! I have a ladder for you! Can we go home?',
  daddyFound:'There you are! Want to hear my new song at home?',
  graceFound:'My paws are tired. Can we hop home together?',
  penelopeFound:'I hear running water! Can we swim out?',
  sumiFound:'Giddy up! We found the prettiest purple! Let us ride home and paint.',
  gramaFound:'Hello, sweetheart! Shall we bake together?',
  dadaFound:'Ho ho ho! Look how high I can jump! Where is the lift?',
  banjoFound:'Woof! Woof! I miss my ball!',
  piperFound:'I saved you a flower! Let us get home.',
  miloFound:'Blub blub! I made a floating plank! Can we swim home?',
};
let chat=null;
function talk(person){
  const home=person.trip==='home';
  person.nearby=true;
  person.heart=person.wait=2.6;
  person.direction=Math.sign(nearestX(player.x,person.x)-person.x)||1;
  if(!home){
    person.following=false;
    person.met=Math.hypot(nearestX(person.x,player.x)-player.x,person.y-player.y)<=2.3;
    person.trip='greet';
    planRescue(person);
  }
  chat={person,home,age:0};
  playPlucks(person.key==='banjoFound'?[330,392]:[523,659],.09,.22,.045);
}
function advanceDialogue(){
  if(chat)chat.age=chat.age<2.8?2.8:5.4;
}
$('dialogue').onclick=advanceDialogue;
function tapPerson(p){
  if(rideTarget!=null || !parents)return false;
  const x=(p.sx-screenW/2)/tileSize+camera.x,y=(p.sy-screenH/2)/tileSize+camera.y;
  const person=parents.find(a=>['waiting','home','greet'].includes(a.trip) &&
    (a.trip==='home'?mode==='dig'||mode==='hand':a.floor<=depthLimit(world)) &&
    Math.abs(nearestX(a.x+.32,x)-x)<.63 && y>a.y-.32 && y<a.y+1.73 &&
    Math.hypot(nearestX(a.x,player.x)-player.x,a.y-player.y)<5.5 && currentFloor()===a.level);
  if(!person)return false;
  if(chat?.person===person)advanceDialogue();
  else talk(person);
  return true;
}
let cheerTime=0,cheerCooldown=0,inGroup=false;
function updateCheer(dt){
  cheerTime=Math.max(0,cheerTime-dt);
  cheerCooldown=Math.max(0,cheerCooldown-dt);
  const surface=rideTarget==null && currentFloor()===0;
  const nearby=surface?parents.filter(p=>p.trip==='home' &&
    Math.hypot(nearestX(p.x,player.x)-player.x,p.y-player.y)<(inGroup?6.5:5.5)):[];
  if(nearby.length<2){
    inGroup=false;
    cheerTime=0;
    return;
  }
  if(inGroup || cheerCooldown || chat)return;
  inGroup=true;
  for(const p of parents)delete p.cheerDelay;
  cheerTime=2.2;
  cheerCooldown=10;
  nearby.sort((a,b)=>a.x-b.x).forEach((p,i)=>{
    p.cheerDelay=i*.07;
    p.wait=p.heart=cheerTime;
    p.direction=Math.sign(player.x-p.x)||1;
    p.hello=0;
    p.nearby=true;
    burst(nearestX(p.x,player.x)+.32,p.y-.32,paints[i%5+1]);
  });
  playPlucks([523,659,784,1047,988,1175],.095,.52,.047);
}
// Friends who are home wish for a place of their own. Once it is built they
// move in, and if it is taken apart they simply go back to the cottage.
const places=new Map(),wishTicks=new Map();
let wishClock=0,wishTold=null;
const asked=new Set();
const wishIcons={};
function wishIcon(id){
  if(wishIcons[id])return wishIcons[id];
  const icon=new Image();
  icon.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 56 56">'+pictures[id]+'</svg>');
  return wishIcons[id]=icon;
}
const partsDone=place=>place?place.parts.filter(Boolean).length:0;
function syncWishes(tip=''){
  const row=$('wishes');
  row.innerHTML='<b>Wishes '+world.wishes.length+'/'+wishers.length+' &middot; Homes '+Object.keys(world.homes).length+'/'+(parents?.length?settlers().length:7)+'</b>';
  for(const key of wishers){
    const wish=wishes[key],home=world[key],granted=world.wishes.includes(key),place=places.get(key);
    const card=document.createElement('button');
    card.className=granted?'found':home?'open':'';
    card.setAttribute('aria-label',granted?wish.name+' has a '+wish.place:home?wish.ask:'Rescue '+wish.name+' to hear a wish');
    card.innerHTML=(home?faceIcon(parents.find(p=>p.key===key)):'<i>?</i>')+
      (home?'<span>'+wish.parts.map((id,i)=>'<svg viewBox="0 0 56 56" aria-hidden="true" class="'+(granted||place?.parts[i]?'have':'')+'">'+pictures[id]+'</svg>').join('')+'</span>':'');
    card.onclick=()=>syncWishes(!home?'Rescue '+wish.name+' to hear this wish.':granted?wish.name+' loves the '+wish.place+'!':nextStep(key));
    row.append(card);
  }
  // Friends who are home and would still like something.
  if(parents?.length)for(const p of settlers()){
    const needs=world[p.key]&&p.trip==='home'&&needsOf(p);
    if(!needs)continue;
    const card=document.createElement('button');
    card.className='open';card.setAttribute('aria-label',needs.step);
    card.innerHTML=faceIcon(p)+'<span>'+needs.parts.map((id,i)=>'<svg viewBox="0 0 56 56" aria-hidden="true" class="'+(needs.have?.[i]?'have':'')+'">'+pictures[id]+'</svg>').join('')+'</span>';
    card.onclick=()=>syncWishes(needs.step);
    row.append(card);
  }
  if(tip){const line=document.createElement('p');line.textContent=tip;row.append(line);}
}
function nextStep(key){
  const wish=wishes[key],place=places.get(key),i=place?place.parts.indexOf(false):0;
  if(key==='miloFound'&&!place){
    const size=poolSize(water);
    if(size>1)return wish.name+': The pool has '+size+' of 8 squares of water. Dig it bigger and tap the cloud!';
  }
  return wish.name+': '+wish.steps[Math.max(0,i)];
}
function moveIn(person,place){
  if(!person.den||person.den.x!==place.x||person.den.y!==place.y)person.den={...place,age:0,dir:1};
  else Object.assign(person.den,place);
}
function grantWish(person,place){
  world.wishes.push(person.key);
  earn(100);
  moveIn(person,place);
  person.heart=3;
  for(let i=-1;i<=1;i++)burst(nearestX(place.x+i,camera.x),place.y-1,person.color);
  cheerTime=Math.max(cheerTime,2.2);
  playPlucks([392,523.25,659.25,783.99,1046.5],.12,.5,.05);
  showClue(wishes[person.key].thanks+' +100 stars',7);
  save();
}
function updateWishes(dt){
  if((wishClock-=dt)<=0){
    wishClock=.8;
    let changed=false;
    for(const person of parents)if(wishes[person.key]){
      const {key}=person;
      if(person.trip!=='home'){person.den=null;person.away=true;continue;}
      if(person.away&&clueTime<=0&&!chat&&rideTarget==null){
        person.away=false;
        if(!world.wishes.includes(key)&&currentFloor())showClue(person.name+' is home, and has a wish! Visit Level 1.',6);
      }
      if(!world[key]||stroke.length)continue;
      const place=findPlace(world,key,water),had=wishTicks.get(key)??-1,have=partsDone(place);
      places.set(key,place);
      if(have!==had){
        changed=true;
        wishTicks.set(key,have);
        // Parts that were already there on arrival do not count as news.
        if(had>=0&&have>had&&!world.wishes.includes(key)&&!wishDone(place)&&currentFloor()===0){
          playPlucks([523.25,659.25],.09,.35,.04);
          person.heart=1.4;
          showClue(nextStep(key),6);
        }
      }
      if(!wishDone(place))person.den=null;
      else if(world.wishes.includes(key))moveIn(person,place);
      else if(rideTarget==null){grantWish(person,place);changed=true;}
    }
    if(changed)syncWishes();
  }
  const near=wishing();
  if(near&&clueTime<=0&&!chat){
    // First what they wish for, then how to do the next part.
    const {ask,step}=needsOf(near),first=!asked.has(near.key),told=near.key+step;
    if(first){asked.add(near.key);showClue(ask,5,near);}
    else if(told!==wishTold){wishTold=told;showClue(step,8,near);}
  }
}
// Only the closest friend shows a wish, so the bubbles never pile up.
// What a friend at home would like next: pictures, and words that explain how.
const needsNow=new Map();
function needsOf(person){
  const kept=needsNow.get(person.key);
  if(kept?.world===world&&Math.abs(digTime-kept.at)<.4)return kept.needs;
  const needs=findNeeds(person);
  needsNow.set(person.key,{world,at:digTime,needs});
  return needs;
}
function findNeeds(person){
  const {key,name}=person,wish=wishes[key];
  if(wish)return world.wishes.includes(key)?null:{parts:wish.parts,have:places.get(key)?.parts,ask:wish.ask,step:nextStep(key)};
  if(!(key in plots))return null;
  const house=houses.find(h=>world.homes[h.k]===key),floor=house?0:storeyOf(person);
  const extra=extraOf(key,house?house.y!==SURFACE-1:floor>0);
  if(world.furnished.includes(key)&&house){
    const favor=favors[askList[key][world.favors[key]||0]];
    if(!favor)return null;
    const n=favor.count(around(world,house,water,magic.gates));
    return {parts:favor.parts,have:favor.parts.map((_,i)=>i<n),ask:name+favor.ask,step:name+': '+favor.step,done:n>=favor.parts.length};
  }
  if(floor>0){
    // Whoever lives downstairs goes first, so only one friend in a tower asks.
    const done=houses.some(h=>h.y===SURFACE+2-3*floor&&Math.abs((h.room[0]+h.room[1])/2-plots[key]-.5)<4);
    if(!done&&settlers().some(p=>p!==person&&world[p.key]&&plots[p.key]===plots[key]&&storeyOf(p)<floor))return null;
  }
  if(house){
    // An outline shows exactly where the next block goes.
    const mid=wrapX(Math.round((house.room[0]+house.room[1])/2)),lift={hive:1,lamp:1,glass:2,starry:2}[extra.id]||0;
    return {parts:['wood','door',extra.id],have:[true,true,false],ghosts:[[mid,house.y-lift,extra.id]],
      ask:name+' loves this home! One more thing, please?',step:name+': '+extra.step};
  }
  const open=cells=>cells.filter(([a,b])=>!solid(world.tiles[b][a])).map(([a,b])=>[a,b,'wood']);
  if(floor===null)return {parts:['wood','wood',extra.id],have:[false,false,false],ghosts:[],ask:name+' needs a home!',step:name+': Build me a floor, a wall and a roof. Anywhere you like!'};
  const up=world.plotFloor[key]===floor&&(world.plotBuilt[key]||0)>=doorFrame(key,floor).length;
  const under=floor&&open(floorOf(key,floor)),below=floor&&settlers().find(p=>p!==person&&plots[p.key]===plots[key]&&houses.some(h=>world.homes[h.k]===p.key&&h.y===SURFACE+2-3*floor));
  return {parts:['wood','door',extra.id],have:[false,up,false],ghosts:under?.length?under:up?open(roofOf(key,floor)):[],
    ask:floor?'No room on the ground! '+name+' wants to live on top'+(below?' of '+below.name:'')+'!':name+' picked this spot for a home! Can you help build it?',
    step:name+': '+(under?.length?'Finish the roof downstairs first. It will be my floor!':up?'Now put a roof on top, where the dotted squares are!':floor?'I am building my walls and a ladder. Then I need a roof!':'I am making the doors. Then I need a roof!')};
}
// Which floor of the little tower on their site a friend gets. The first one
// there lives on the ground, and the next ones go on top.
function storeyOf(person){
  const kept=world.plotFloor[person.key];
  if(kept!=null)return kept;
  const taken=new Set(),queue=[];
  for(const p of settlers()){
    if(plots[p.key]!==plots[person.key]||!world[p.key])continue;
    const house=houses.find(h=>world.homes[h.k]===p.key);
    if(house){if(Math.abs((house.room[0]+house.room[1])/2-plots[p.key]-.5)<4)taken.add((SURFACE-1-house.y)/3);}
    else if(world.plotFloor[p.key]!=null)taken.add(world.plotFloor[p.key]);
    else queue.push(p);
  }
  for(const p of queue){
    let floor=0;
    while(taken.has(floor))floor++;
    if(p===person)return floor<storeys?floor:null;
    taken.add(floor);
  }
  return null;
}
const nextPart=needs=>needs.parts[Math.max(0,needs.parts.findIndex((_,i)=>!needs.have?.[i]))];
// Tapping a friend puts the right block in Eleanor's hand and says what to do.
function askAt(p){
  if(currentFloor()!==0||rideTarget!=null||!$('toybox').hidden||mode==='draw')return false;
  const x=(p.sx-screenW/2)/tileSize+camera.x,y=(p.sy-screenH/2)/tileSize+camera.y;
  const person=parents.find(a=>a.trip==='home'&&Math.abs(nearestX(a.x+.32,x)-x)<.55&&y>a.y-.35&&y<a.y+1.75&&needsOf(a));
  // Taps on a flower or lamp, or with the right block already in hand, are for building.
  if(!person||world.tiles[Math.floor(y)]?.[wrapX(Math.floor(x))]!=null)return false;
  const needs=needsOf(person),part=nextPart(needs),id=part==='leaves'?'plant':part==='wood'&&!world.bag.wood&&world.bag.stone?'stone':part;
  if(selected===id&&mode==='build')return false;
  person.heart=1.2;person.wait=Math.max(person.wait,2);asked.add(person.key);wishTold=person.key+needs.step;
  if(id==='spring'||!unlocked(toyOf(id)))setMode(world.hasPick?'dig':'hand');else choose(id);
  playPlucks([523.25,659.25],.08,.3,.035);
  showClue(id==='plant'&&!unlocked('plant')?'Bring Mom home first. She has the plants!':needs.step,9,person);
  return true;
}
// A present never leaves Eleanor poorer: it pays at least what it cost.
const prizeFor=parts=>Math.max(50,parts.reduce((n,id)=>n+(prices[id]||0),0));
function grantFavor(person,house){
  const done=favors[askList[person.key][world.favors[person.key]||0]].parts;
  world.favors[person.key]=(world.favors[person.key]||0)+1;
  needsNow.delete(person.key);person.favorIn=digTime+12;
  const prize=prizeFor(done);
  earn(prize);person.heart=3;cheerTime=Math.max(cheerTime,1.6);
  playPlucks([392,493.88,587.33,783.99,987.77],.1,.45,.045);
  burst(nearestX(house.x,camera.x),house.y-1,person.color);
  const more=askList[person.key].length>world.favors[person.key];
  showClue(person.name+(more?' loves it! +':' has the best home ever! +')+prize+' stars',6,person);
  syncWishes();save();
}
function drawGhosts(ox,oy,s,time){
  if(currentFloor()!==0||rideTarget!=null||activeWorld!==world)return;
  const u=s/16,beat=reducedMotion?.6:.5+.25*Math.sin(time/320);
  for(const p of parents){
    if(p.trip!=='home')continue;
    for(const [x,y,id] of needsOf(p)?.ghosts||[]){
      const px=ox+nearestX(x,camera.x)*s,py=oy+y*s,icon=wishIcon(id);
      ctx.globalAlpha=beat*.45;rect(px+u,py+u,14*u,14*u,'#fff8dc');
      ctx.globalAlpha=beat;if(icon.complete&&icon.naturalWidth)ctx.drawImage(icon,px+2.5*u,py+2.5*u,11*u,11*u);
      ctx.globalAlpha=Math.min(1,beat+.3);
      for(let i=0;i<4;i++){const d=i*4*u+u*.4;rect(px+d,py,2.4*u,1.4*u,'#ffffff');rect(px+d,py+14.6*u,2.4*u,1.4*u,'#ffffff');rect(px,py+d,1.4*u,2.4*u,'#ffffff');rect(px+14.6*u,py+d,1.4*u,2.4*u,'#ffffff');}
    }
  }
  ctx.globalAlpha=1;
}
// Where a friend without a house waits: their own spot on the hill.
function plotSpot(person){
  const x=plots[person.key];
  if(x===undefined||person.den||world.housed.includes(person.key)&&houses.some(h=>world.homes[h.k]===person.key))return null;
  for(const d of [0,1,-1,2,-3,4,-4]){
    const col=x+d;
    if(solid(world.tiles[SURFACE][col])&&!water.has((SURFACE-1)*WIDTH+col)&&!overlapsSolid(world.tiles,col+.16,SURFACE-1.7))return col+.16;
  }
  return null;
}
// The next piece of a friend's own doorways, once they are standing there.
function plotPiece(person){
  const {key}=person,floor=storeyOf(person);
  if(floor===null||plotSpot(person)==null||Math.abs(person.x-plots[key]-.16)>4)return null;
  // Upstairs has to wait until the floor under it is finished.
  if(floorOf(key,floor).some(([x,y])=>!solid(world.tiles[y][x])))return null;
  if(world.plotFloor[key]==null){world.plotFloor[key]=floor;world.plotBuilt[key]=0;}
  const list=doorFrame(key,floor);
  for(let n=world.plotBuilt[key]||0;n<list.length;n++){
    const [x,y,id]=list[n],k=y*WIDTH+x;
    const clear=world.tiles[y][x]===null&&!heartCells.has(k)&&!water.has(k)&&
      (id!=='door'||solid(world.tiles[y+1][x])&&!solid(world.tiles[y-1][x]));
    if(clear){world.plotBuilt[key]=n;return [x,y,id];}
    world.plotBuilt[key]=n+1;markDirty();
  }
  return null;
}
// A friend stuck behind something makes a way through: a door in a wall, or a
// ladder down a pit. Never beside water, so no pool is ever let out.
// Beside Eleanor but stuck: a friend pushes a block of earth aside, bridges a gap or adds a rung.
function clearWay(person,dt){
  const b=person.blocked;
  person.stuck=(person.stuck||0)+dt;
  if(person.stuck<(b?.build?1.5:5)||stroke.length||!b||b.x===liftColumn)return;
  const k=b.y*WIDTH+b.x;
  if(b.ladder||b.build){
    if(world.tiles[b.y]?.[b.x]!==null)return;
    person.stuck=b.ladder?3.5:0;
    if(b.ladder)change(b.x,b.y,'ladder',true);
    // Lay the whole bridge at once. A half-built one drops Eleanor into the gap.
    else for(const x of new Set([b.x,...span(world.tiles,b.x,b.y)]))if(x!==liftColumn&&world.tiles[b.y][x]===null)change(x,b.y,'bridge',true);
    showWay(person,b.x,b.y,b.ladder?' made a ladder!':' made a bridge!');
    person.path=null;
    return;
  }
  if(!world.tiles[b.y]?.[b.x]||world.built[k]||[-1,1,-WIDTH].some(d=>water.has(k+d)))return;
  person.stuck=0;
  change(b.x,b.y,null);
  showWay(person,b.x,b.y,' pushed a block out of the way!');
  person.path=null;
}
function openWay(person,side){
  if((person.helpIn=(person.helpIn??0))>digTime||stroke.length)return;
  const y=Math.round(person.y+1.7)-1,x=wrapX(Math.floor(person.x+.32+side*.75));
  if(x===liftColumn||y!==SURFACE-1&&y!==COTTAGE-1)return;
  for(let r=y-2;r<=y+8;r++)for(const d of [-1,0,1])if(water.has(r*WIDTH+wrapX(x+d)))return;
  if(solid(world.tiles[y][x])||solid(world.tiles[y-1][x])){
    const spot=doorSpot(world,x,y);
    if(!spot||spot.y!==y||!world.built[y*WIDTH+x]&&!world.built[(y-1)*WIDTH+x])return;
    if(spot.clear)change(x,y-1,null);
    change(x,y,'door',true);
    showWay(person,x,y,' put in a door to walk through!');
  }else if(world.tiles[y+1][x]===null){
    let deep=1;
    while(deep<9&&world.tiles[y+1+deep]?.[x]===null)deep++;
    if(deep<2||!solid(world.tiles[y+1+deep]?.[x]))return;
    for(let r=1;r<=deep;r++)change(x,y+r,'ladder',true);
    showWay(person,x,y,' put a ladder in the hole!');
  }
}
function showWay(person,x,y,words){
  finishStroke();
  person.helpIn=digTime+20;person.heart=1.4;
  burst(nearestX(x,camera.x),y,person.color);
  if(Math.abs(nearestX(x,player.x)-player.x)<12&&currentFloor()===person.level&&clueTime<=0)showClue(person.name+words,4);
  markDirty();
}
function wishing(){
  if(currentFloor()!==0||rideTarget!=null||cheerTime||weather.raining)return null;
  let best=null,reach=5;
  for(const p of parents){
    if(p.trip!=='home'||!needsOf(p))continue;
    const d=Math.hypot(nearestX(p.x,player.x)-player.x,p.y-player.y);
    if(d<reach){best=p;reach=d;}
  }
  return best;
}
// Life at a friend's own place. Returns false while they are still walking there.
// A closed room behind a door is a house. Friends without a wish of their own
// move into the first empty one, stroll out by day and tuck in for the night.
let houses=[],homeClock=0,doorTold=null;
const doorOwner=new Map();
// Friends slowly make their home their own.
const homeTouches=[' rolled out a rug!',' hung up curtains!',' put up a picture!',' hung up party flags!'];
const homePictures={mommyFound:'plant',graceFound:'brick',daddyFound:'wheel',penelopeFound:'hive',gramaFound:'bed',banjoFound:'starry',piperFound:'moon'};
function decorate(person,house){
  const n=world.decor[person.key]||0;
  if(n>=homeTouches.length||!person.den.in||world.night||rideTarget!=null||currentFloor()!==0)return;
  person.decorAt??=digTime+12;
  if(digTime<person.decorAt||stroke.length)return;
  person.decorAt=digTime+25;
  world.decor[person.key]=n+1;
  person.heart=1.6;
  burst(nearestX((house.room[0]+house.room[1])/2,camera.x),house.y-(n?1:0),person.color);
  if(clueTime<=0&&Math.abs(nearestX(house.x,player.x)-player.x)<12)showClue(person.name+homeTouches[n],4,person);
  markDirty();
}
function drawTouches(ox,oy,s,time,minX,maxX){
  const u=s/16;
  for(const h of houses){
    const person=parents.find(p=>p.key===world.homes[h.k]),n=person&&world.decor[person.key]||0;
    const l=nearestX(h.room[0],camera.x),r=l+h.wide;
    if(!n||r<minX||l>maxX)continue;
    const x=ox+l*s,w=h.wide*s,floor=oy+(h.y+1)*s,top=oy+(h.top+1)*s,mid=x+w/2,color=person.color;
    // A rug.
    facet([[x+w*.2,floor-u*2.2],[x+w*.8,floor-u*2.2],[x+w*.86,floor],[x+w*.14,floor]],color);
    facet([[x+w*.27,floor-u*1.7],[x+w*.73,floor-u*1.7],[x+w*.76,floor-u*.6],[x+w*.24,floor-u*.6]],'#ffffff4d');
    if(n>1)for(const d of [1,-1]){
      const a=d>0?x:x+w,tall=Math.min(floor-top,s*2)*.9;
      facet([[a,top],[a+d*s*.62,top],[a+d*s*.2,top+tall*.62],[a+d*s*.3,top+tall],[a,top+tall]],color);
      facet([[a,top],[a+d*s*.3,top],[a+d*s*.08,top+tall*.62],[a+d*s*.12,top+tall],[a,top+tall]],'#ffffff30');
      rect(Math.min(a,a+d*s*.26),top+tall*.6,s*.26,u*1.3,'#ffe29a');
    }
    if(n>2){
      const z=s*.72,y=top+s*.42,icon=wishIcon(homePictures[person.key]);
      rect(mid-z/2-u,y-u,z+2*u,z+2*u,'#e9b872');rect(mid-z/2,y,z,z,'#fff3dd');
      if(icon.complete&&icon.naturalWidth)ctx.drawImage(icon,mid-z*.38,y+z*.12,z*.76,z*.76);
    }
    if(n>3)for(let i=0,count=h.wide*3;i<count;i++){
      const t=(i+.5)/count,a=x+t*w,y=top+Math.sin(t*Math.PI)*s*.2+(reducedMotion?0:Math.sin(time/500+i)*u*.4),z=w/count*.42;
      facet([[a-z,y],[a+z,y],[a,y+s*.24]],[color,'#ffe29a','#fff3dd','#8fd6cf'][i%4]);
    }
  }
}
const doorSwing=new Map(),homeFaces=new Map();
function homeFace(person){
  if(!homeFaces.has(person.key)){
    const image=new Image();
    image.src='data:image/svg+xml,'+encodeURIComponent(faceIcon(person).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" '));
    homeFaces.set(person.key,image);
  }
  return homeFaces.get(person.key);
}
const settlers=()=>parents.filter(p=>!wishes[p.key]);
function updateHomes(dt){
  if(doorTold)doorTold.wait-=dt;
  if((homeClock-=dt)<=0&&!stroke.length){
    homeClock=.8;
    // A stable or a pool that was a wish stays just for that friend.
    houses=findHouses(world,water).filter(h=>inGlade(h.y)&&!parents.some(p=>{
      if(!p.den||p.den.house||Math.abs(p.den.y-h.y-1)>1)return false;
      const x=nearestX(p.den.x,h.room[0]);
      return x>=h.room[0]-1&&x<=h.room[1]+1;
    }));
    const homes=settleHomes(world.homes,houses,settlers().filter(p=>p.trip==='home'&&world[p.key]).map(p=>p.key),Object.fromEntries(settlers().map(p=>[p.key,[plots[p.key],SURFACE-1-3*(storeyOf(p)??0)]])));
    if(JSON.stringify(homes)!==JSON.stringify(world.homes)){world.homes=homes;markDirty();syncWishes();}
    doorOwner.clear();
    for(const h of houses)for(const k of h.keys)if(homes[h.k])doorOwner.set(k,homes[h.k]);
    for(const person of settlers()){
      const house=houses.find(h=>homes[h.k]===person.key);
      if(!house){
        if(person.den){
          // Back to the hill if the house is taken apart.
          person.den=null;delete world.plotFloor[person.key];delete world.plotBuilt[person.key];
          const x=32.16+parents.indexOf(person),y=COTTAGE-1.7;
          if(!overlapsSolid(world.tiles,x,y)){burst(nearestX(person.x,camera.x),person.y,person.color);person.x=x;person.y=y;person.vy=0;}
        }
        continue;
      }
      if(person.trip!=='home')continue;
      const spot={house,x:wrapX(house.x+house.side),y:house.y+1};
      if(person.den?.house?.k!==house.k)person.den={...spot,age:0,dir:1};else Object.assign(person.den,spot);
      decorate(person,house);
      if(world.housed.includes(person.key)&&!world.furnished.includes(person.key)&&rideTarget==null&&hasExtra(world.tiles,house,person.key)){
        world.furnished.push(person.key);
        const prize=prizeFor([extraOf(person.key,house.y!==SURFACE-1).id]);
        earn(prize);person.heart=3;syncWishes();
        playPlucks([392,493.88,587.33,783.99],.11,.45,.045);
        burst(nearestX(house.x,camera.x),house.y-1,person.color);
        showClue('Just what '+person.name+' wanted! +'+prize+' stars',6,person);
        needsNow.delete(person.key);person.favorIn=digTime+12;
        save();
      }else if(world.furnished.includes(person.key)&&rideTarget==null&&!(person.favorIn>digTime)&&needsOf(person)?.done)grantFavor(person,house);
      if(!world.housed.includes(person.key)&&rideTarget==null){
        world.housed.push(person.key);homeShine.set(house.k,sceneTime);
        earn(50);person.heart=3;syncWishes();
        playPlucks([392,523.25,659.25,783.99],.11,.45,.045);
        burst(nearestX(house.x,camera.x),house.y-1,person.color);
        showClue(person.name+' has a new home! +50 stars',6,person);
        needsNow.delete(person.key);
        if(house.keys.includes(doorTold?.k))doorTold=null;
        save();
      }
    }
    if(doorTold?.wait<0){
      const house=houses.find(h=>h.keys.includes(doorTold.k));
      if(inGlade(Math.floor(doorTold.k/WIDTH))&&world.tiles[Math.floor(doorTold.k/WIDTH)][doorTold.k%WIDTH]==='door'){
        if(!house)showClue('Nice door! Add walls and a roof to make a house for a friend.',6);
        else if(!world.homes[house.k])showClue(settlers().every(p=>world[p.key])?'What a lovely house!':'What a lovely house! Rescue a friend to live here.',6);
      }
      doorTold=null;
    }
  }
}
// Doors swing open for whoever comes close, and shut behind them.
function swingDoors(dt){
  for(const [k,open] of doorSwing){
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    if(world.tiles[y][x]!=='door'){doorSwing.delete(k);continue;}
    const near=(a,reach)=>Math.abs(nearestX(a.x+.32,x+.5)-x-.5)<reach&&Math.abs(a.y+1.7-y-1)<.9;
    const hers=near(player,1.15),wanted=hers||near(dingDing,.95)||parents.some(a=>a.trip!=='waiting'&&near(a,.9));
    if(wanted&&open.to===0&&hers)playPlucks([293.66,392],.07,.22,.022);
    // It swings away from whoever is coming through.
    if(wanted&&!open.to){const who=hers?player:[dingDing,...parents].find(a=>near(a,.95))||player;open.way=nearestX(who.x+.32,x+.5)<x+.5?1:-1;}
    open.to=wanted?1:0;
    open.at=reducedMotion?open.to:open.at+(open.to-open.at)*Math.min(1,dt*9);
  }
}
// Planks on two ropes. It hangs a little in the middle and has gaps for rain.
// A ladder that crosses a bridge carries its planks on, so both sag as one.
const planked=(c,y)=>{
  const id=world.tiles[y]?.[wrapX(c)];
  return id==='bridge'||id==='ladder'&&[-1,1].some(d=>world.tiles[y][wrapX(c+d)]==='bridge');
};
function bridgeRun(x,y){
  let a=0,b=0;
  while(x!=null&&a<14&&planked(x-a-1,y))a++;
  while(x!=null&&b<14&&planked(x+b+1,y))b++;
  return [a,b];
}
function bridgeSag(x,y,u,[a,b]=bridgeRun(x,y)){
  const wide=a+b+1;
  if(x!=null&&['stone','truss','rainbow'].includes(bridges.get(y*WIDTH+wrapX(x))?.style))return ()=>0;
  return p=>Math.sin(Math.PI*Math.max(0,Math.min(1,(a+p)/wide)))*Math.min(3,wide*.6)*u+(reducedMotion||x==null?0:Math.sin(sceneTime/900+(x+p)*.8)*u*.4);
}
const rainbowInk=['#ff5c9a','#ff9a4d','#ffd84d','#5fdc8c','#4fc0ff','#9a7bff'];
function drawBridge(px,py,s,x,y){
  const u=s/16,[a,b]=bridgeRun(x,y),sag=bridgeSag(x,y,u,[a,b]),look=x==null?null:bridges.get(y*WIDTH+wrapX(x)),style=look?.style||'rope';
  const e=s+.5,wide=a+b+1;
  if(style==='stone'){
    // One arch from wall to wall, with a parapet to look over.
    const rise=Math.min(wide*2.1,11),under=v=>5*u+(2*Math.abs((a+v)/wide-.5))**2.2*rise*u;
    for(let i=0;i<8;i++)facet([[px+i*2*u,py],[px+i*2*u+2*u+.5,py],[px+i*2*u+2*u+.5,py+under((i+1)/8)],[px+i*2*u,py+under(i/8)]],(a*8+i)%4<2?'#9a86d0':'#8b76c4');
    for(let i=0;i<8;i++)facet([[px+i*2*u,py+under(i/8)-1.6*u],[px+i*2*u+2*u+.5,py+under((i+1)/8)-1.6*u],[px+i*2*u+2*u+.5,py+under((i+1)/8)],[px+i*2*u,py+under(i/8)]],'#5f4c96');
    rect(px,py,e,1.6*u,'#d0c2f3');
    for(const i of [1.4,6.7,12])rect(px+i*u,py-4.4*u,2.2*u,4.4*u,'#a795da');
    rect(px,py-6*u,e,1.8*u,'#c3b4ec');rect(px,py-4.4*u,e,.7*u,'#6c5ba3');
  }else if(style==='truss'){
    rect(px,py,e,2.8*u,'#e6b765');rect(px,py,e,.8*u,'#ffe3a2');rect(px,py+2.8*u,e,1.4*u,'#8a5a3a');
    for(const i of [5,10.6])rect(px+i*u,py,.7*u,2.8*u,'#b07b3c');
    rect(px,py-9.4*u,e,1.6*u,'#b07b3c');rect(px,py-9.4*u,e,.6*u,'#e6b765');
    (a%2?[[0,0],[16,-8.4]]:[[0,-8.4],[16,0]]).reduce((p,q)=>beam(px+p[0]*u,py+p[1]*u,px+q[0]*u,py+q[1]*u,1.7*u,'#8a5a3a'));
    rect(px-.9*u,py-9.4*u,1.9*u,10*u,'#a56d3c');if(!b)rect(px+15*u,py-9.4*u,1.5*u,10*u,'#a56d3c');
  }else if(style==='rainbow'){
    // Bands of light, brightest where she last looked.
    const shine=reducedMotion?.5:.5+.5*Math.sin(sceneTime/500-(x||0)*.9);
    rainbowInk.forEach((color,i)=>rect(px,py+i*1.8*u,e,1.9*u,color));
    rect(px,py,e,.6*u,'#ffffffcc');
    ctx.globalAlpha=.22;rect(px,py+10.8*u,e,2.4*u,'#ffffff');ctx.globalAlpha=.35+.6*shine;
    star(px+(3+(a*5)%10)*u,py+5*u,(1.6+shine*1.2)*u,'#ffffff');ctx.globalAlpha=1;
  }else{
    const pink=style==='heart',[rope,deep,plank,plank2,pale]=pink?['#ff9fc6','#a83f78','#ff8db9','#ffb3d0','#ffe3ef']:['#8a5a3a','#6a4163','#d59a55','#e6b765','#ffe3a2'];
    for(let i=0;i<8;i++){
      const h=sag(i/8),t=py+h;
      rect(px+i*2*u,t-6.4*u,2*u+.5,u,rope);rect(px+i*2*u,t+3.2*u,2*u+.5,u,deep);
    }
    for(const i of [0,1,2,3]){
      const h=sag((i+.5)/4),X=px+(i*4+.4)*u;
      rect(X,py+h,3*u,2.6*u,i%2?plank:plank2);rect(X,py+h,3*u,.8*u,pale);rect(X,py+h+2.6*u,3*u,.9*u,pink?deep:'#8a5a3a');
    }
    rect(px+7.4*u,py+sag(.5)-6*u,1.1*u,6*u,pink?'#ff9fc6':'#b07b3c');
    if(pink)for(const v of [.25,.75]){
      const X=px+v*s,Y=py+sag(v)-4.6*u,c=(a*2+(v>.5?1:0))%2?'#ff4f8f':'#fff4e0';
      rect(X-1.6*u,Y,1.4*u,1.4*u,c);rect(X+.4*u,Y,1.4*u,1.4*u,c);rect(X-1.6*u,Y+1.2*u,3.4*u,1.2*u,c);rect(X-.8*u,Y+2.4*u,1.8*u,1*u,c);
    }
    if(!a||!b)for(const [end,at] of [[!a,.2],[!b,13.6]])if(end){rect(px+at*u,py-8.6*u,2.4*u,11*u,pink?'#d65c95':'#8a5a3a');rect(px+at*u,py-9.4*u,2.4*u,1.6*u,pink?'#ffe3ef':'#ffe29a');}
  }
  const rail=style==='rainbow'?0:style==='truss'?-9:-6;
  if(look?.green&&style!=='rainbow'&&chance(x,y,8)<look.green+.15)for(const v of [.12,.42,.72]){
    const X=px+v*s,Y=py+sag(v)+rail*u,c=chance(x,y,v*40|0);
    rect(X,Y-.8*u,3.6*u,2.2*u,c<.5?'#4fae72':'#6fcf86');rect(X+u,Y+1.2*u,1.8*u,(1+c*3)*u,'#4fae72');
    if(c>.45){rect(X+.6*u,Y-1.5*u,2.2*u,2.2*u,c>.75?'#ffb3d4':'#fff0b8');rect(X+1.3*u,Y-.8*u,.9*u,.9*u,'#ff8f3c');}
  }
  if(look?.lamp){
    const [,tint,,pale]=lights[look.lamp];
    for(const v of [.25,.75]){
      const X=px+v*s,Y=py+sag(v)+(rail+1.4)*u,on=reducedMotion?.8:.7+.3*Math.sin(sceneTime/420+(a+v)*2.4);
      ctx.globalAlpha=.28*on;oval(X,Y+1.4*u,3.6*u,3.6*u,tint);ctx.globalAlpha=1;
      rect(X-.4*u,Y-1.2*u,.8*u,1.4*u,'#5b3a63');rect(X-1.1*u,Y,2.2*u,2.6*u,tint);rect(X-.6*u,Y+.4*u,1.1*u,1.3*u,pale);
    }
  }
  // Drops fall between the planks.
  if(x!=null&&weather.raining&&!reducedMotion)for(let i=0;i<2;i++){
    const p=(sceneTime/520+chance(x,y,i+3))%1;
    ctx.globalAlpha=1-p;rect(px+(4.2+i*8)*u,py+(4+p*13)*u,u,2.6*u,'#9fe6ff');
  }
  ctx.globalAlpha=1;
}
// ---- Rooms that furnish themselves ----
let roomLook=new Map(),roomWorld=null;
const roomsMet=new Set();
function nameRooms(){
  const homes=houses.filter(h=>world.homes?.[h.k]);
  const lived=own=>homes.some(h=>own.includes(h.y*WIDTH+wrapX(h.room[0])));
  const plan=planRooms(world,glade.rooms,water,lived),fresh=roomWorld!==world;
  roomWorld=world;roomLook=plan.look;
  if(fresh)roomsMet.clear();
  for(const {k,kind} of plan.rooms){
    if(roomsMet.has(kind))continue;
    roomsMet.add(kind);
    if(fresh)continue;
    // The first of each kind gets a small fanfare.
    if(clueTime<=0)showClue('You made '+roomKinds[kind].name+'!',4);
    playPlucks([523.25,659.25,783.99],.08,.5,.04);
    burst(nearestX(k%WIDTH+1,camera.x),Math.floor(k/WIDTH)+1,'#ffe59e');
  }
}
const papers={bedroom:['#54479a','#6153ab','#8f82d8'],bath:['#3d88a8','#4b9bb9','#a5e0ee'],honey:['#b87a3a','#c78a45','#f0bd6c'],
  garden:['#447f6c','#50907a','#93cfa3'],play:['#b34f86','#c25d95','#f59cc4'],parlour:['#7d4568','#8b5076','#c98aa6']};
// Each different piece of wall is painted once and then reused as a picture.
const roomArt=new Map();
function drawRoomCell(px,py,s,x,y,c){
  if(s<14){rect(px,py,s+.5,s+.5,papers[c.kind][0]);if(nightAt(y)){rect(px,py,s+.5,s+.5,dusk);if(c.lamp)rect(px,py,s+.5,s+.5,lights[c.lamp][1]+'30');}return;}
  const vx=x%3,vy=y%2,dark=nightAt(y),key=[c.kind,c.prop,c.floor,c.roof,c.left||c.right,vx,vy,dark,dark&&c.lamp].join();
  let art=roomArt.get(key);
  if(!art){
    if(roomArt.size>240)roomArt.clear();
    art=document.createElement('canvas');art.width=48;art.height=72;
    const was=ctx;
    ctx=art.getContext('2d');
    // Row 0 or 1 is above the grass, so ask for the night by name instead.
    try{paintRoomCell(0,24,48,vx,vy,c,dark);}finally{ctx=was;}
    roomArt.set(key,art);
  }
  const top=c.prop==='books'?0:24;
  ctx.drawImage(art,0,top,48,72-top,px,py-(24-top)/48*s,s+.5,(72-top)/48*s+.5);
}
function paintRoomCell(px,py,s,x,y,c,dark){
  const u=s/16,e=s+.5,[base,alt,pale]=papers[c.kind],box=(a,b,w,h,color)=>rect(px+a*u,py+b*u,w*u,h*u,color);
  rect(px,py,e,e,base);
  if(s>=14){
    if(c.kind==='bath'){box(0,7.6,16.4,.8,alt);box(7.6,0,.8,16.4,alt);box(0,0,16.4,.6,alt);if((x+y)%3===0)box(8.4,8.4,7.6,7.6,alt);}
    else if(c.kind==='garden')for(let i=0;i<4;i++){box(i*4,i*4,2,2,alt);box(12-i*4,i*4,2,2,alt);}
    else if(c.kind==='honey')for(const [a,b] of [[2,2],[10,2],[6,8],[14,8]]){box(a,b,3,3,alt);box(a+.8,b-.8,1.4,4.6,alt);}
    else if(c.kind==='bedroom')for(const i of [1,2]){const a=chance(x,y,i)*13+1,b=chance(x,y,i+4)*11+2;box(a,b-1,1,3,pale+'99');box(a-1,b,3,1,pale+'99');}
    else{box(2,0,3.2,16.4,alt);box(10,0,3.2,16.4,alt);if(c.kind==='parlour')box(7,5+(x%2)*3,1.6,2.6,pale+'55');}
    if(c.roof){box(0,0,16.4,1.5,pale);box(0,1.5,16.4,.8,'#2b174055');}
    if(c.floor){box(0,11.4,16.4,.7,pale+'aa');box(0,12.1,16.4,4.3,alt);box(0,14.8,16.4,1.6,pale);}
    // A rug runs between the walls of the softer rooms.
    if(c.floor&&!c.left&&!c.right&&['bedroom','parlour','play'].includes(c.kind)){box(0,14.6,16.4,1.8,c.kind==='bedroom'?'#ff9fc6':c.kind==='play'?'#ffd257':'#d9576b');for(let i=0;i<4;i++)box(i*4+1,15.1,2,.7,'#fff0d6');}
    if(c.prop)drawProp(c.prop,px,py,s,x,y,box,pale);
  }
  if(dark){rect(px,py,e,e,dusk);if(c.lamp)rect(px,py,e,e,lights[c.lamp][1]+'30');}
}
// Small furniture, each inside its own block so it never covers a toy.
function drawProp(id,px,py,s,x,y,box){
  const u=s/16,X=a=>px+a*u,Y=b=>py+b*u,ink='#4a2a55',wood='#a8683c',gold='#e6b765';
  if(id==='nightstand'){box(3,8,10,8,wood);box(3,8,10,1.4,gold);box(4.4,10.6,7.2,3.6,'#8a5230');box(7.2,12,1.6,1,'#ffe29a');box(4.4,5.6,4.6,2.4,'#5fb0e8');box(4.4,5,4.6,.9,'#fff4e0');box(10.4,4.6,1.4,3.4,'#fff4e0');star(X(11.1),Y(3.4),1.7*u,'#ffd84f');}
  else if(id==='teddy'){oval(X(8),Y(12.4),3.6*u,3.4*u,'#c98a4e');oval(X(8),Y(12.8),2*u,2.2*u,'#f0c98a');for(const a of [5.4,10.6]){oval(X(a),Y(5.4),1.5*u,1.5*u,'#c98a4e');oval(X(a-1.2+(a>8?2.4:0)),Y(12),1.3*u,1.6*u,'#b0733c');oval(X(a),Y(15),1.7*u,1.2*u,'#b0733c');}oval(X(8),Y(7.6),3.2*u,2.8*u,'#c98a4e');oval(X(8),Y(8.6),1.4*u,1*u,'#f0c98a');box(6.4,6.6,.9,.9,ink);box(8.8,6.6,.9,.9,ink);box(7.5,8,1,.8,ink);}
  else if(id==='moonWindow'){box(2.4,2,11.2,11.6,gold);box(3.6,3.2,8.8,9.2,'#2c2566');oval(X(8.6),Y(7),2.6*u,2.6*u,'#fff0b8');oval(X(9.8),Y(6.2),2.2*u,2.2*u,'#2c2566');for(const [a,b] of [[5,5],[5.6,9.8],[11,10.4]])box(a,b,.9,.9,'#ffffff');box(7.6,3.2,.7,9.2,gold);box(1.6,1.4,3,11.4,'#ff9fc6');box(11.4,1.4,3,11.4,'#ff9fc6');box(1.2,.8,13.6,1.4,wood);}
  else if(id==='stars'){box(0,2,16.4,.6,'#fff0d6');for(const [a,b,c] of [[2.6,5,'#ffd84f'],[8,7,'#ff9fc6'],[13.2,5,'#8de9ff']]){box(a-.2,2.4,.5,b-2.6,'#fff0d6');star(X(a),Y(b),2.1*u,c);}}
  else if(id==='stool'){box(3,10,10,1.8,gold);box(4,11.8,1.6,4.2,wood);box(10.4,11.8,1.6,4.2,wood);box(4.6,7.6,6.8,2.4,'#fff4e0');box(4.6,8.6,6.8,.8,'#ff9fc6');}
  else if(id==='bottles'){for(const [a,h,c] of [[2.4,6,'#ff8db9'],[6.4,8,'#8de9ff'],[10.6,5,'#b9a2ff']]){box(a,16-h,3,h,c);box(a+.8,14.4-h,1.4,1.8,'#fff4e0');box(a+.4,17-h,.7,h-2,'#ffffff99');}for(const [a,b,q] of [[4,5,1.2],[9,3.4,.9],[12,7,1.1]])oval(X(a),Y(b),q*u,q*u,'#e8fbff99');}
  else if(id==='mirror'){oval(X(8),Y(8),5.4*u,6.2*u,gold);oval(X(8),Y(8),4.2*u,5*u,'#bfeaf7');facet([[X(5.6),Y(9.6)],[X(9),Y(4)],[X(10.4),Y(4.6)],[X(6.6),Y(11.4)]],'#ffffffaa');}
  else if(id==='towel'){box(2,3,12,1.2,gold);box(3.4,3.6,5,8.6,'#ff9fc6');box(3.4,9.6,5,1.2,'#fff4e0');box(9.4,3.6,3.6,6,'#fff4e0');box(9.4,7.4,3.6,1,'#8de9ff');}
  else if(id==='barrel'){box(3,6,10,10,wood);box(2.4,8,11.2,6,wood);for(const b of [7.6,13])box(2.4,b,11.2,1.3,'#5b4a86');box(3,5.2,10,1.6,'#ffc93c');box(9.8,6.4,2,4,'#ffc93c');box(10.2,10.4,1.2,1.4,'#ffe58a');}
  else if(id==='jars'){box(1,10,14,1.4,wood);box(1,4.4,14,1.2,wood);for(const [a,b] of [[2,6.2],[6.4,6.2],[10.8,6.2],[4,.8],[9,.8]]){box(a,b,3.2,3.7,'#ffb52e');box(a,b,3.2,1.1,'#fff4e0');box(a+.5,b+1.5,.7,1.7,'#ffe58a');}}
  else if(id==='spoons'){box(2,3,12,1.1,wood);for(const [a,c] of [[3.4,gold],[7.4,'#fff4e0'],[11.2,gold]]){box(a,4,1,6,c);oval(X(a+.5),Y(11),1.6*u,1.9*u,c);}}
  else if(id==='can'){box(4,9.6,7,6.4,'#6fc7b0');box(4,9.6,7,1.2,'#b8f0dc');facet([[X(11),Y(13)],[X(15),Y(8.4)],[X(15.4),Y(9.6)],[X(11),Y(15)]],'#4f9f8b');box(2,10.6,1.2,4,'#4f9f8b');box(2,10.2,2.4,1.1,'#4f9f8b');box(5.4,7.4,4,1.1,'#4f9f8b');}
  else if(id==='pots'){for(const [a,b,w] of [[1.6,10.4,5.6],[8.6,10.4,5.6],[5,4.8,5.6]]){box(a,b,w,1.6,'#e89a68');box(a+.7,b+1.6,w-1.4,4,'#c97a4e');}box(7,2.4,1,2.6,'#6fcf86');box(5.8,2,1.8,1.4,'#6fcf86');box(7.6,1.2,1.8,1.4,'#93e0a0');}
  else if(id==='basket'){box(7.6,0,.7,4,'#fff0d6');facet([[X(3.6),Y(5.6)],[X(12.4),Y(5.6)],[X(10.6),Y(10)],[X(5.4),Y(10)]],wood);box(3.2,4.8,9.6,1.4,gold);for(const [a,h] of [[3,6],[6,9],[9.4,7],[12,4.6]]){box(a,5.2,1.4,h,'#6fcf86');box(a-.7,5.6+h-2,1.6,1.4,'#93e0a0');}for(const [a,c] of [[4.4,'#ff9fc6'],[8,'#ffe27a'],[11.2,'#ff9fc6']])box(a-.9,3,2,2,c);}
  else if(id==='blocks'){for(const [a,b,c,m] of [[1.4,10.4,'#ff6fab','#ffd0e6'],[7.8,10.4,'#5fb0e8','#d6f0ff'],[4.8,4.6,'#ffc93c','#fff2b0']]){box(a,b,5.8,5.6,c);box(a+.8,b+.8,4.2,4,m);star(X(a+2.9),Y(b+2.8),1.7*u,c);}}
  else if(id==='kite'){facet([[X(8),Y(1)],[X(13),Y(6)],[X(8),Y(12)],[X(3),Y(6)]],'#ff9a5c');facet([[X(8),Y(1)],[X(13),Y(6)],[X(8),Y(6)]],'#ffd84f');facet([[X(3),Y(6)],[X(8),Y(6)],[X(8),Y(12)]],'#8de9ff');box(8,12,.8,2,'#fff0d6');box(9,13.4,1.8,1.2,'#ff6fab');box(6.6,14.6,1.8,1.2,'#5fdca4');}
  else if(id==='flags'){box(0,3,16.4,.7,'#fff0d6');['#ffd84f','#8de9ff','#5fdca4'].forEach((c,i)=>facet([[X(1+i*5.2),Y(3.6)],[X(4.8+i*5.2),Y(3.6)],[X(2.9+i*5.2),Y(8.4)]],c));}
  else if(id==='books'){box(1.6,-8,12.8,24,wood);box(2.8,-6.8,10.4,21.6,'#5b3350');for(let row=0;row<4;row++){const b=-1.6+row*5.4;box(2.8,b,10.4,1,gold);for(let i=0;i<5;i++){const h=2.8+chance(x+i,y+row,2)*1.5;box(3.1+i*2,b-h,1.7,h,['#ff8db9','#8de9ff','#ffd257','#93e0a0','#b9a2ff'][(i+row*2)%5]);}}}
  else if(id==='chair'){box(2.4,4.4,11.2,9.6,'#d9576b');box(2.4,4.4,11.2,1.8,'#f07f8e');box(1.2,8.4,3,6.4,'#b8425a');box(11.8,8.4,3,6.4,'#b8425a');box(4.2,10,7.6,2.8,'#f07f8e');box(5.6,7.2,4.8,3,'#ffd257');box(2.4,14.6,1.8,1.6,wood);box(11.8,14.6,1.8,1.6,wood);}
  else if(id==='portrait'){box(2,1.4,12,12.4,gold);box(3.4,2.8,9.2,9.6,'#7fb8d8');facet([[X(4.4),Y(4)],[X(7),Y(6)],[X(4.6),Y(8)]],'#ff8a3d');facet([[X(11.6),Y(4)],[X(9),Y(6)],[X(11.4),Y(8)]],'#ff8a3d');box(4.8,6,6.4,4.4,'#ff8a3d');box(6,8.4,4,3,'#fff4e0');box(5.8,7,1,1.1,ink);box(9.2,7,1,1.1,ink);box(7.5,9,1,.9,ink);}
  else if(id==='clock'){box(7.2,10,1.6,4.4,wood);oval(X(8),Y(14.2),1.5*u,1.5*u,gold);oval(X(8),Y(6),4.8*u,4.8*u,wood);oval(X(8),Y(6),3.7*u,3.7*u,'#fff4e0');box(7.7,3.6,.8,2.8,ink);box(8,5.8,2.4,.8,ink);}
}
// ---- What holds up everything she leaves in the air ----
let bridges=new Map(),supports={posts:[],ties:[],ropes:[],balloons:[],braces:[]},heldWorld=null;
const heldSince=new Map();
function holdUp(){
  supports=planSupports(world);
  bridges=planBridges(world,isLight);
  const fresh=heldWorld!==world,seen=new Set();
  heldWorld=world;
  let grew=false,floats=false;
  for(const [kind,list] of Object.entries(supports))for(const q of list){
    q.k=kind+q.x+','+q.y+','+(q.spot??q.side);seen.add(q.k);
    if(!heldSince.has(q.k)){heldSince.set(q.k,fresh?-9999:sceneTime);if(!fresh){grew=true;floats||=kind==='balloons';}}
  }
  for(const k of heldSince.keys())if(!seen.has(k))heldSince.delete(k);
  if(grew)playPlucks(floats?[523.25,783.99,1046.5]:[196,246.94],.07,.28,.035);
}
const supportTones={timber:['#6a4163','#8a5a3a','#b07b3c','#e6b765'],stone:['#4d3f7c','#6c5ba3','#8f7dc6','#c3b4ec']};
function beam(x1,y1,x2,y2,w,color){
  const d=Math.hypot(x2-x1,y2-y1)||1,a=(y1-y2)/d*w/2,b=(x2-x1)/d*w/2;
  facet([[x1+a,y1+b],[x2+a,y2+b],[x2-a,y2-b],[x1-a,y1-b]],color);
}
function drawSupports(ox,oy,s,time,minX,maxX,minY,maxY){
  const u=s/16,t=reducedMotion?0:time/1000,tiny=s<14;
  const left=q=>ox+nearestX(q.x,camera.x)*s,out=(q,x)=>x<-9*s||x>screenW+3*s||q.y>maxY+12||q.y+(q.tall||0)<minY-6;
  // New support grows into place, with a little overshoot.
  const grown=q=>{const p=Math.min(1,(sceneTime-(heldSince.get(q.k)??-9999))/420);return reducedMotion||p>=1?1:1-(1-p)**3*Math.cos(p*5);};
  for(const q of supports.ties){
    const x=left(q);
    if(tiny||out(q,x))continue;
    const p=grown(q),[deep,dark,mid,pale]=supportTones[q.kind],a=x+q.from*s,b=x+q.to*s,y=oy+q.y*s,h=q.tall*s*.86;
    if(p<.6)continue;
    if(q.kind==='stone'){
      // Two stone legs carry an arch.
      const n=10,rise=Math.min(h*.55,(b-a)*.32);
      for(let i=0;i<n;i++){const f=i/n,g=(i+1)/n,at=v=>y+rise*(2*v-1)**2;facet([[a+(b-a)*f,y],[a+(b-a)*g,y],[a+(b-a)*g,at(g)+3*u],[a+(b-a)*f,at(f)+3*u]],i%2?dark:mid);}
    }else{
      beam(a,y+h,b,y+2*u,1.6*u,deep);beam(a,y+2*u,b,y+h,1.6*u,dark);
      rect(a,y+h-u,b-a,2.2*u,mid);rect(a,y+h-u,b-a,.7*u,pale);
      rect((a+b)/2-1.3*u,y+h/2,2.6*u,2.6*u,pale);
    }
  }
  for(const q of supports.posts){
    const x=left(q);
    if(out(q,x))continue;
    const lift=q.thin?.8*s:0,cx=x+q.spot*s,y=oy+q.y*s-lift,h=(q.tall*s+lift)*Math.min(1,grown(q)),[deep,dark,mid,pale]=supportTones[q.kind],stone=q.kind==='stone',w=(stone?5.4:q.thin?2.4:3.2)*u;
    rect(cx-w/2,y,w,h,dark);rect(cx-w/2,y,w*.42,h,mid);
    if(tiny)continue;
    if(stone){
      for(let i=0;i<q.tall*2&&i*s*.5<h;i++)rect(cx-w/2,y+i*s*.5+(i%2)*u,w,.8*u,deep);
      rect(cx-4.6*u,y,9.2*u,2*u,pale);rect(cx-3.8*u,y+2*u,7.6*u,1.4*u,dark);
      rect(cx-4.4*u,y+h-2.6*u,8.8*u,2.6*u,mid);rect(cx-4.4*u,y+h-2.6*u,8.8*u,.8*u,pale);
    }else{
      if(!q.thin){beam(cx,y+5*u,cx-4*u,y+.6*u,1.6*u,dark);beam(cx,y+5*u,cx+4*u,y+.6*u,1.6*u,dark);rect(cx-4.8*u,y,9.6*u,1.4*u,pale);}
      else for(let i=0;i<3;i++)rect(cx-1.6*u,y+(1+i*1.5)*u,3.2*u,.9*u,'#ffe3a2');
      rect(cx-2.8*u,y+h-1.6*u,5.6*u,1.6*u,deep);
    }
  }
  for(const q of supports.braces){
    const x=left(q);
    if(tiny||out(q,x))continue;
    const p=Math.min(1,grown(q)),[deep,dark,mid,pale]=supportTones[q.kind],wall=x+(q.side<0?0:1)*s,y=oy+q.y*s,d=-q.side;
    rect(wall-(q.side<0?0:2.2*u),y,2.2*u,s*1.5*p,dark);
    beam(wall+d*u,y+s*1.4*p,wall+d*s*1.35*p,y+.8*u,2.6*u,deep);beam(wall+d*u,y+s*1.34*p,wall+d*s*1.3*p,y+.4*u,1.4*u,mid);
    rect(wall+d*s*1.35*p-2*u,y,4*u,1.4*u,pale);
  }
  for(const q of supports.ropes){
    const x=left(q);
    if(out(q,x))continue;
    const cx=x+q.spot*s,y=oy+q.y*s,h=q.tall*s*Math.min(1,grown(q));
    if(q.chain){
      rect(cx-.5*u,y,u,h,'#54407c');
      if(!tiny)for(let i=0;i*4*u<h-2*u;i++){const Y=y+i*4*u;if(i%2)rect(cx-.6*u,Y,1.2*u,3.4*u,'#d8c4f5');else{rect(cx-1.5*u,Y,3*u,3.4*u,'#a58fd6');rect(cx-.5*u,Y+u,u,1.4*u,'#3a2a5c');}}
    }else{
      rect(cx-.7*u,y,1.4*u,h,'#b07b3c');
      if(!tiny)for(let i=0;i*3*u<h;i++)rect(cx-.7*u,y+i*3*u,1.4*u,u,'#ffe3a2');
    }
    if(tiny)continue;
    rect(cx-2.6*u,y,5.2*u,1.6*u,'#e6b765');rect(cx-1.6*u,y+1.6*u,3.2*u,1.2*u,'#8a5a3a');
    if(h>=q.tall*s-1){rect(cx-1.8*u,y+h-2.2*u,3.6*u,2.4*u,'#e6b765');rect(cx-1.8*u,y+h-2.2*u,3.6*u,.8*u,'#fff0cb');}
  }
  for(const q of supports.balloons){
    const x=left(q);
    if(out(q,x))continue;
    const cx=x+q.spot*s,y=oy+(q.y-q.lift)*s,p=grown(q),her=nearestX(player.x+.32,q.x)-q.x-q.spot;
    for(let i=0;i<q.n;i++){
      const fan=q.n<2?0:(i/(q.n-1)-.5)*2,row=i%2,seed=chance(wrapX(q.x),q.y,i+5);
      let bx=(fan*(.5+q.n*.13)+Math.sin(t*.9+i*1.7+seed*6)*.09)*s,by=(-1.75-row*.62+Math.abs(fan)*.25+Math.sin(t*1.3+i*2.1)*.07)*s;
      // They lean out of her way as she passes.
      const away=bx/s-her,high=(q.y-q.lift)+by/s-player.y-.6;
      if(Math.abs(away)<1.1&&Math.abs(high)<1.4)bx+=(away<0?-1:1)*(1.1-Math.abs(away))*s*.5;
      bx*=p;by*=p;
      const [low,main,shine]=[['#c23f86','#ff6fab','#ffd0e6'],['#d99a1e','#ffc93c','#fff2b0'],['#3f7fd8','#69b6ff','#d6f0ff'],['#6a3bb0','#a97bf0','#e6d6ff'],['#2f9f78','#5fdca4','#d5ffe8'],['#d9643a','#ff9a5c','#ffe0c4']][(i+Math.floor(seed*6))%6];
      ctx.strokeStyle='#fff3da';ctx.lineWidth=Math.max(1,u*.7);ctx.beginPath();ctx.moveTo(cx,y);ctx.quadraticCurveTo(cx+bx*.25,y+by*.55,cx+bx,y+by+s*.4);ctx.stroke();
      const r=s*.36*p;
      facet([[cx+bx,y+by+r*1.05],[cx+bx-r*.28,y+by+r*1.45],[cx+bx+r*.28,y+by+r*1.45]],low);
      oval(cx+bx,y+by,r,r*1.18,low);oval(cx+bx-r*.08,y+by-r*.1,r*.88,r*1.02,main);oval(cx+bx-r*.35,y+by-r*.5,r*.2,r*.28,shine);
    }
    rect(cx-1.4*u,y-1.2*u,2.8*u,1.8*u,'#e6b765');
  }
}
// ---- Magic between glass, openings, ladders and lanterns ----
let magic={gates:[],beams:[],lit:new Map()},gateLock=null,gateGlow=0,lastRung=-1,gateTold=false;
function updateMagic(dt){
  gateGlow=Math.max(0,gateGlow-dt);
  if(rideTarget!=null||pipeRide||nap||activeWorld!==world)return;
  const x=player.x+.32,foot=player.y+1.7;
  const gate=magic.gates.find(g=>Math.abs(nearestX(g.x+g.w/2,x)-x)<.34&&Math.abs(g.y+1-foot)<.35);
  if(!gate)gateLock=null;
  else if(gateLock!==gate.k){
    const to=magic.gates.find(g=>g.k===gate.to&&g.y<depthLimit(world));
    gateLock=gate.k;
    if(!to){
      if(!gateTold&&clueTime<=0){gateTold=true;showClue('A magic doorway! Make another with the same color light to travel between them.',7);}
    }else{
      const px=wrapX(to.x+to.w/2-.32),py=to.y+1-1.7;
      if(!overlapsSolid(world.tiles,px,py)){
        burst(player.x,player.y+.6,lights[gate.id][3]);
        player.x=px;player.y=py;player.vy=0;gateLock=to.k;gateGlow=1;
        camera.x=nearestX(camera.x,player.x);
        burst(player.x,player.y+.6,lights[to.id][3]);burst(player.x,player.y-.2,lights[to.id][1]);
        playPlucks([392,493.88,587.33,739.99,880],.055,.5,.035);
        if(!gateTold){gateTold=true;showClue('Whoosh! Doorways with the same color light are joined.',6);}
        dirty=true;
      }
    }
  }
  // Each lit rung plays its own note on the way up.
  const k=Math.floor(player.y+1.35)*WIDTH+wrapX(Math.floor(x)),rung=magic.lit.get(k);
  if(!rung)lastRung=-1;
  else if(lastRung!==k){
    const scale=[392,440,493.88,587.33,659.25],n=Math.min(9,rung.tall-1-rung.row);
    if(lastRung!==-1)playPlucks([scale[n%5]*(n>4?2:1)],0,.5,.03);
    lastRung=k;
  }
}
function drawMagic(ox,oy,s,time,minX,maxX,minY,maxY){
  const u=s/16,t=reducedMotion?0:time/1000,seen=(x,y,w=1)=>{const at=nearestX(x,camera.x);return at+w>=minX-6&&at<=maxX+6&&y>=minY-9&&y<=maxY+3?ox+at*s:null;};
  ctx.save();ctx.globalCompositeOperation='screen';
  const rainbow=['#ff8fb8','#ffc27a','#fff0a0','#9df0b4','#8fd8ff','#c8a4ff'];
  for(const b of magic.beams){
    const px=seen(b.x,b.y);
    if(px==null)continue;
    if(b.side){
      const color=lights[b.id][1],far=b.long*s,y=oy+(b.y+.5)*s,x=b.side>0?px:px+s,d=b.side;
      for(let i=0;i<3;i++){
        ctx.globalAlpha=[.2,.16,.1][i]*(.85+.15*Math.sin(t*1.3+i));
        const h=far*(.45+i*.28);
        ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-s*.32);ctx.lineTo(x+d*h,y-s*(.32+i*.22));ctx.lineTo(x+d*h,y+s*(.32+i*.22));ctx.lineTo(x,y+s*.32);ctx.closePath();ctx.fill();
      }
    }else{
      // Sun by day, moonlight at night, split into soft colors.
      const top=oy+b.y*s,h=b.long*s,slant=s*.35;
      ctx.globalAlpha=(world.night?.1:.2)*(1-weather.cover*.6)*(.85+.15*Math.sin(t*.8+b.x));
      ctx.fillStyle=world.night?'#a9c4ff':rainbow[((b.x%6)+6)%6];
      ctx.beginPath();ctx.moveTo(px,top);ctx.lineTo(px+s,top);ctx.lineTo(px+s+slant,top+h);ctx.lineTo(px+slant,top+h);ctx.closePath();ctx.fill();
      if(!reducedMotion)for(let i=0;i<2;i++){const p=(t*.12+chance(b.x,b.y,i))%1;ctx.globalAlpha=.7*Math.sin(p*Math.PI);rect(px+s*(.2+.6*chance(b.x,i,5))+slant*p,top+h*p,u,u,'#fffbe0');}
    }
  }
  for(const g of magic.gates){
    const px=seen(g.x,g.y,g.w);
    if(px==null)continue;
    const [,mid,,pale]=lights[g.id],top=oy+g.top*s,h=(g.y+1-g.top)*s,wide=g.w*s,on=g.to!==null,n=g.w*6;
    // A curtain of light. Linked doorways shimmer, a lone one only glows.
    for(let i=0;i<n;i++){
      const wave=.5+.5*Math.sin(t*2.4+i*1.1+g.x);
      ctx.globalAlpha=(on?.3+.4*wave:.16+.08*wave)+gateGlow*.2;
      rect(px+i*wide/n,top+h*(on?.04*wave:0),wide/n+.5,h,i%2?mid:pale);
    }
    if(on)for(let i=0;i<5;i++){
      const p=(t*.35+i/5)%1;
      ctx.globalAlpha=Math.sin(p*Math.PI);star(px+wide*(.15+.7*chance(g.x,i,8)),top+h*(1-p),u*1.5,'#ffffff');
    }
  }
  for(const [k,c] of magic.lit){
    const y=Math.floor(k/WIDTH),px=seen(k%WIDTH,y);
    if(px==null)continue;
    const [,mid,,pale]=lights[c.id],py=oy+y*s;
    for(let i=0;i<3;i++){
      // Light runs up the rungs.
      const wave=Math.max(0,Math.sin(t*3+(c.row*3+i)*.7));
      ctx.globalAlpha=.3+.6*wave;rect(px+3*u,py+(i*5.33+1.4)*u,10.2*u,2.2*u,wave>.6?pale:mid);
    }
    ctx.globalAlpha=.14;rect(px-2*u,py,s+4*u,s,mid);
  }
  ctx.restore();
}
// The planks run over the ladder's ropes, and both are knotted where they meet.
function drawLadder(px,py,s,c,x,y){
  drawRungs(px,py,s,c,x,y);
  if(!c.tied)return;
  drawBridge(px,py,s,x,y);
  const u=s/16,sag=bridgeSag(x,y,u);
  for(const side of [3.4,11.6]){
    const h=py+sag((side+.6)/16);
    rect(px+(side-.9)*u,h-.6*u,3.1*u,4.4*u,'#8a5a3a');rect(px+(side-.4)*u,h-.2*u,2.1*u,1.4*u,'#fff0cb');rect(px+(side-.4)*u,h+1.9*u,2.1*u,1.2*u,'#f3dcb4');
  }
}
function drawRungs(px,py,s,c,x,y){
  const u=s/16,rail='#b07b3c',lit='#e6b765',rung='#ffe3a2';
  if(c.stair!==undefined){
    // Each pair of tiles is one flight, turning at every row.
    const up=(c.row+c.stair)%2===0,rise=c.row%2===0;
    for(let i=0;i<4;i++){
      const step=c.stair*4+i,level=rise?7-step:step,yy=py+(level*2+1)*u;
      rect(px+i*4*u,yy,4*u+.5,2*u,rung);rect(px+i*4*u,yy+2*u,4*u+.5,1.4*u,'#a8683c');
      if(i%2===0){rect(px+i*4*u+u,yy-6*u,u,6*u,rail);rect(px+i*4*u,yy-6.6*u,8*u,u,lit);}
    }
    return;
  }
  if(c.style==='rope'){
    // It swings most between its knots and the floor, and keeps still at both.
    const top=y-c.row,ends=[...c.ties.map(r=>r-top),...(c.pinned?[c.tall]:[])];
    const sway=r=>reducedMotion?0:Math.sin(sceneTime/900+x*1.7-r*.35)*u*Math.min(2.6,...(c.ties.length?[]:[r*.45]),...ends.map(e=>Math.abs(r-e)*.45));
    const a=sway(c.row),b=sway(c.row+1);
    for(const side of [3.4,11.6])for(let i=0;i<8;i++){const p=i/8;rect(px+side*u+a+(b-a)*p,py+i*2*u,1.3*u,2*u+.5,i%2?'#d9b48a':'#f3dcb4');}
    for(let i=0;i<3;i++){const p=(i+.35)/3,d=a+(b-a)*p;rect(px+3*u+d,py+p*s,10.4*u,2*u,'#c78a4d');rect(px+3*u+d,py+p*s,10.4*u,.8*u,rung);}
    if(!c.row&&!c.tied){rect(px+2*u,py-u*.6,12*u,1.8*u,'#8a5a3a');rect(px+2*u,py-u*.6,12*u,.7*u,lit);}
    if(c.foot)for(const side of [3.4,11.6])rect(px+side*u+b-u*.4,py+s,2*u,1.6*u,'#f3dcb4');
    return;
  }
  for(const side of [3,11.4]){rect(px+side*u,py,1.8*u,s+.5,rail);rect(px+side*u,py,.8*u,s+.5,lit);}
  for(let i=0;i<3;i++){const yy=py+(i*5.33+1.6)*u;rect(px+3*u,yy,10.2*u,1.7*u,rung);rect(px+3*u,yy+1.7*u,10.2*u,.7*u,'#8a5a3a80');}
  if(c.style==='wall'&&c.row%2===0){
    // Iron brackets hold it to the wall.
    const a=c.wall<0?0:12.6;
    rect(px+a*u,py+4*u,3.4*u,1.5*u,'#6d5f9c');rect(px+(c.wall<0?0:14.8)*u,py+2.6*u,1.2*u,4.4*u,'#9d90cc');
  }
  if(c.style==='wood'&&c.foot){rect(px+1.6*u,py+s-2*u,12.8*u,2*u,'#8a5a3a');rect(px+1.6*u,py+s-2*u,12.8*u,.8*u,lit);}
  if(c.hatch){
    // The lid leans back beside the hole.
    facet([[px+14*u,py+u*.5],[px+22*u,py-9*u],[px+23.6*u,py-8*u],[px+16*u,py+u*1.6]],'#c78a4d');
    rect(px,py-u*.8,s,1.8*u,'#8a5a3a');rect(px,py-u*.8,s,.7*u,lit);
  }
}
// Two bed tiles make one bed. The cosier the corner, the prettier it gets.
function bedRun(x,y){
  let i=0;
  while(i<WIDTH&&world.tiles[y]?.[wrapX(x-1-i)]==='bed')i++;
  const half=i%2,left=wrapX(x-half);
  return {left,half,wide:half||world.tiles[y]?.[wrapX(x+1)]==='bed'?2:1};
}
function drawBed(px,py,s,x,y){
  const {left,half,wide}=bedRun(x,y);
  if(half)return;
  const u=s/16,w=wide*s,parts=cosyBed(world.tiles,left,y).parts,cosy=parts.every(Boolean),wood='#a5654a',shine='#e3a66c',dark='#6b3b4a';
  // Four posts and a curtain once the corner has a roof, a light and a plant.
  if(cosy){
    for(const a of [0,w-1.6*u]){rect(px+a,py-13*u,1.6*u,29*u,wood);rect(px+a,py-13*u,.7*u,29*u,shine);rect(px+a-.6*u,py-14.6*u,2.8*u,2*u,'#ffe29a');}
    rect(px,py-13*u,w,2.4*u,'#8d63c9');
    for(let i=0;i<wide*4;i++)facet([[px+i*4*u,py-10.7*u],[px+(i+1)*4*u,py-10.7*u],[px+(i+.5)*4*u,py-7.8*u]],i%2?'#b48be6':'#8d63c9');
    facet([[px+1.6*u,py-10.7*u],[px+5*u,py-10.7*u],[px+1.6*u,py+5*u]],'#b48be6cc');facet([[px+w-1.6*u,py-10.7*u],[px+w-5*u,py-10.7*u],[px+w-1.6*u,py+5*u]],'#b48be6cc');
    for(let i=1;i<wide*3;i++)rect(px+w*i/(wide*3)-u*.6,py-7.4*u+(i%2)*u,1.3*u,1.3*u,(Math.floor(sceneTime/500)+i)%3?'#fff0b9':'#ffc56f');
  }
  // Headboard, mattress, pillow, quilt, footboard and legs.
  rect(px,py+.6*u,2.4*u,15.4*u,wood);rect(px,py+.6*u,u,15.4*u,shine);rect(px-.5*u,py-.2*u,3.4*u,1.6*u,shine);
  rect(px+w-2*u,py+5.6*u,2*u,10.4*u,wood);rect(px+w-2*u,py+5.6*u,.8*u,10.4*u,shine);rect(px+w-2.5*u,py+4.8*u,3*u,1.5*u,shine);
  rect(px+2*u,py+12*u,w-4*u,2*u,dark);
  rect(px+2.4*u,py+8.4*u,w-4.4*u,4*u,'#fff4fa');rect(px+2.4*u,py+11.4*u,w-4.4*u,u,'#d9c3e4');
  const q=px+(wide>1?11:7)*u,qw=px+w-2*u-q;
  rect(px+3*u,py+5.6*u,(wide>1?7.4:4)*u,3.6*u,'#ffffff');rect(px+3*u,py+8.2*u,(wide>1?7.4:4)*u,u,'#dccbea');
  rect(q,py+7*u,qw,5.6*u,'#e56fae');rect(q,py+7*u,qw,u,'#ffb0d4');rect(q,py+7*u,2.4*u,5.6*u,'#fff0fc');
  if(parts[1])for(let i=0;q+(3+i*3.4)*u<q+qw-2*u;i++)rect(q+(3+i*3.4)*u,py+(8.6+(i%2)*1.8)*u,1.7*u,1.7*u,i%3?'#ffd767':'#9fe3e0');
  if(parts[3])for(const [a,c] of [[-.2,'#ff9fc4'],[1.6,'#ffe29a']]){rect(px+a*u,py-1.8*u,1.8*u,1.8*u,c);rect(px+(a+.5)*u,py-1.3*u,.8*u,.8*u,'#fff8e6');}
}
function drawDoor(px,py,s,x,y){
  // Seen from the side: a panel hung from the top that swings up like a hatch.
  const k=y*WIDTH+x,u=s/16;
  if(!doorSwing.has(k))doorSwing.set(k,{at:0,to:0,way:1});
  const {at,way=1}=doorSwing.get(k),tall=(!solid(world.tiles[y-1]?.[x])?1.94:.97)*s,top=py+s-tall;
  const base=parents?.find(p=>p.key===doorOwner.get(k))?.color||'#4fa3a5',dark=world.night;
  rect(px+4*u,top,8*u,tall,dark?'#2a1a4466':'#5b3a6e40');
  // The sill and the beam it hangs from.
  rect(px-u*.5,py+s-u*1.4,s+u,u*1.6,dark?'#a08a90':'#f3cfa8');
  rect(px-u*.5,top-u*.4,s+u,u*2.4,dark?'#5a3b5f':'#8a5a72');rect(px-u*.5,top-u*.4,s+u,u*.7,dark?'#7a5878':'#c98a93');
  const ease=at*at*(3-2*at),angle=ease*1.5*way,cx=px+s/2,cy=top+u*2,length=tall-u*3.6,half=u*1.9;
  const spot=(along,across)=>[cx+Math.sin(angle)*along*length+Math.cos(angle)*across*half,cy+Math.cos(angle)*along*length-Math.sin(angle)*across*half];
  const slab=(a,b,l,r,color)=>facet([spot(a,l),spot(a,r),spot(b,r),spot(b,l)],color);
  slab(0,1,-1,1,base);slab(0,1,-1,-.25,'#ffffff3d');slab(0,1,.55,1,'#3a145433');
  slab(.18,.5,-.5,.6,dark?'#ffd07a':'#c9f3f5');
  slab(.7,.78,-1.5,1.5,'#ffe29a');slab(.97,1,-1.2,1.2,'#8a5a72');
  if(dark)slab(0,1,-1,1,'#2d1b5444');
  rect(cx-u*1.6,cy-u*1.6,u*3.2,u*3.2,'#ffe29a');rect(cx-u*.7,cy-u*.7,u*1.4,u*1.4,'#8a5a72');
}
// A small portrait over the door says who lives there.
function drawHomeSigns(ox,oy,s,minX,maxX){
  for(const h of houses){
    const person=parents.find(p=>p.key===world.homes[h.k]),at=nearestX(h.x,camera.x);
    if(!person||at<minX-1||at>maxX+1)continue;
    const u=s/16,z=s*.78,x=ox+(at+.5)*s-z/2,y=oy+(h.y-1)*s-z*.96,face=homeFace(person);
    rect(x-u,y-u,z+2*u,z+2*u,'#5b3a6e');rect(x,y,z,z,world.night?'#cdb8d8':'#fff3dd');rect(x,y,z,u,person.color);
    if(face.complete&&face.naturalWidth)ctx.drawImage(face,x+u,y+u*1.4,z-2*u,z-2*u);
  }
}
function liveAtHome(person,den,dt){
  const {x,room,walk,y}=den.house,indoors=world.night||weather.raining;
  person.wait=Math.max(0,person.wait-dt);
  den.at??=nearestX(den.x,x)+.16;
  if(indoors&&den.goal!=null&&(den.goal<room[0]||den.goal>room[1]+.36))den.goal=null;
  if(den.goal==null&&(!person.wait||indoors&&(den.at<room[0]||den.at>room[1]+.36))){
    const [a,b]=indoors?room:walk;
    den.goal=a+.02+Math.random()*(b-a+.3);
  }
  if(den.goal!=null){
    const dx=den.goal-den.at,next=den.at+Math.sign(dx)*Math.min(Math.abs(dx),dt*1.25);
    if(Math.abs(dx)<.03||overlapsSolid(world.tiles,wrapX(next),y-.7)){den.goal=null;person.wait=2+Math.random()*4;}
    else{person.direction=Math.sign(dx);den.at=next;person.activity='';}
  }else person.activity=world.night?'sleep':'';
  person.x=wrapX(den.at);person.y=y-.7;person.vy=0;person.grounded=true;
  if(Math.hypot(nearestX(person.x,player.x)-player.x,person.y-player.y)<2.2&&currentFloor()===0){
    if(!person.nearby){person.nearby=true;person.heart=person.hello=2;}
  }else person.nearby=false;
  return true;
}
function stayHome(person,dt){
  const den=person.den;
  if(!den)return false;
  den.age+=dt;
  const swims=person.key==='miloFound',room=swims?Math.max(0,(den.right-den.left)/2-.65):person.key==='sumiFound'?.7:.35;
  if(!den.in){
    if(!swims&&den.age<12&&Math.abs(person.x-den.x-.16)>.3&&walkVillage(person,den.x+.16,dt)){person.wait=0;return true;}
    burst(nearestX(person.x,camera.x),person.y,person.color);
    den.in=true;den.roam=0;den.at=null;
    person.x=den.x+.16;
    burst(nearestX(den.x,camera.x),den.y-1,person.color);
  }
  if(den.house)return liveAtHome(person,den,dt);
  person.wait=Math.max(0,person.wait-dt);
  if(world.night){person.activity='sleep';person.wait=1;}
  else{
    if(person.activity==='sleep')person.activity='';
    if(!person.wait&&room){
      den.roam+=den.dir*dt*(swims?1.1:.5);
      if(Math.abs(den.roam)>=room){
        den.roam=Math.sign(den.roam)*room;den.dir*=-1;
        person.wait=1.5+Math.random()*3;
        person.activity=person.key==='sumiFound'&&Math.random()<.5?'paint':'';
      }
    }
  }
  person.direction=den.dir;
  person.x=den.x+.16+den.roam;
  const level=swims?surfaceAt(person.x+.32,den.y+.5):null;
  person.y=swims?(level??den.y)-.75:den.y-1.7;
  person.vy=0;person.grounded=!swims;
  if(Math.hypot(nearestX(person.x,player.x)-player.x,person.y-player.y)<2.2&&currentFloor()===0){
    if(!person.nearby){person.nearby=true;person.heart=person.hello=2;}
  }else person.nearby=false;
  return true;
}
function drawWishes(ox,oy,s,time){
  for(const person of parents){
    const den=person.den;
    if(!den?.in)continue;
    const cx=x=>ox+nearestX(x,camera.x)*s,u=s/16;
    if(person.key==='sumiFound'){
      // Hay to nibble and a horseshoe over the door.
      const x=cx(den.left),y=oy+den.y*s;
      rect(x+u*3,y-u*5,u*13,u*5,'#b8862f');rect(x+u*4,y-u*6,u*10,u*2,'#e0b549');
      for(let i=0;i<4;i++)rect(x+u*(4+i*3),y-u*(7-i%2),u,u*3,'#f3d47a');
      const hx=cx(den.x+.5),hy=oy+(den.top+.5)*s;
      for(const [a,b,w,h] of [[-4,-4,2,7],[2,-4,2,7],[-3,-5,6,2]]){rect(hx+(a-.5)*u,hy+(b-.5)*u,(w+1)*u,(h+1)*u,'#4a3560');rect(hx+a*u,hy+b*u,w*u,h*u,'#dfe6f2');}
    }else if(person.key==='dadaFound'){
      const x=cx(den.crown+.5),y=oy+(den.top-.35)*s;
      ctx.save();ctx.translate(x,y);
      ctx.beginPath();
      for(let i=0;i<10;i++){const r=(i%2?.17:.4)*s,a=-Math.PI/2+i*Math.PI/5;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
      ctx.closePath();ctx.lineWidth=Math.max(1,u*1.2);ctx.strokeStyle='#7a4a24';ctx.fillStyle='#ffd766';ctx.stroke();ctx.fill();
      ctx.restore();
      const side=den.x>den.trunk?-1:1,py=oy+den.y*s;
      [['#d8343f','#ffe08a',7],['#4b8fd6','#fff4d8',5]].forEach(([box,bow,h],i)=>{
        const w=8-i,px=cx(den.trunk+.5)+side*u*(12+i*9)-u*w/2;
        rect(px,py-u*h,u*w,u*h,box);rect(px+u*(w/2-1),py-u*h,u*2,u*h,bow);rect(px+u*(w/2-2),py-u*(h+1.5),u*4,u*1.5,bow);
      });
    }else if(person.key==='miloFound'){
      const level=surfaceAt(den.x+.5,den.y+.5);
      if(level!=null)for(const [i,f] of [.18,.82].entries()){
        const spot=den.left+(den.right-den.left+1)*f;
        if(Math.abs(spot-person.x-.32)<1.1)continue; // Pads drift under when she surfaces there.
        const x=cx(spot),y=oy+level*s+(reducedMotion?0:Math.sin(time/700+i*2)*u*.5);
        rect(x-u*5,y-u,u*10,u*2,'#2f7a55');rect(x-u*4,y-u*2,u*7,u,'#57b27c');
        if(i){rect(x-u*2,y-u*4,u*4,u*2,'#ff9fc4');rect(x-u,y-u*5,u*2,u*2,'#ffd6e5');}
      }
    }
  }
  const person=wishing();
  if(!$('toybox').hidden)return;
  // Friends further off show just the next thing they would like.
  if(!person&&currentFloor()===0&&rideTarget==null&&!cheerTime&&!weather.raining)for(const p of parents){
    const needs=p!==person&&p.trip==='home'&&!p.job&&needsOf(p);
    if(!needs||person&&Math.abs(nearestX(p.x,person.x)-person.x)<3.2)continue;
    const px=ox+(nearestX(p.x,camera.x)+.32)*s;
    if(px>-s&&px<screenW+s)drawWish(px,oy+(p.y-(p.key==='sumiFound'?.95:.55))*s,[nextPart(needs)],[true],s,time,true);
  }
  if(!person)return;
  const wish=needsOf(person);
  drawWish(ox+(nearestX(person.x,camera.x)+.32)*s,oy+(person.y-(person.key==='sumiFound'?.95:.55))*s,[nextPart(wish)],[true],s,time,true);
}
// A thought bubble with one picture per part, ticked as they are built.
function drawWish(px,bottom,parts,have,s,time,small=false){
  const z=Math.max(24,Math.min(40,s*.62)),w=parts.length*z+14,h=z+14;
  const x=Math.max(6,Math.min(screenW-w-6,px-w/2)),y=Math.max(70,bottom-h-24);
  const bob=reducedMotion?0:Math.round(Math.sin(time/420)*2);
  ctx.save();ctx.translate(0,bob);
  for(const [r,d] of [[5,9],[3,16]])for(const [pad,color] of [[2,'#572865'],[0,'#fff8dc']])rect(px-r-pad,y+h+d-r-6-pad,2*(r+pad),2*(r+pad)-2,color);
  for(const [pad,color] of [[3,'#572865'],[0,'#fff8dc']]){rect(x-pad,y+5-pad,w+2*pad,h-10+2*pad,color);rect(x+5-pad,y-pad,w-10+2*pad,h+2*pad,color);}
  parts.forEach((id,i)=>{
    const ix=x+7+i*z,done=have?.[i],icon=wishIcon(id);
    ctx.globalAlpha=done?1:.45;
    if(icon.complete)ctx.drawImage(icon,ix+2,y+9,z-4,z-4);
    ctx.globalAlpha=1;
    if(done&&!small){pixelLine(ix+z*.55,y+z*.8+6,ix+z*.7,y+z+6,5,'#1f7a4d');pixelLine(ix+z*.7,y+z+6,ix+z*1.02,y+z*.55+6,5,'#1f7a4d');}
  });
  ctx.restore();
}
// Eleanor slowly gets sleepy. She yawns and walks a little slower until she
// has slept, but nothing stops her from playing on.
const dayLength=400;
let nap=null,bedRest=0,yawn=0,rested=0;
const sleepy=()=>world.tired>=1;
let drowsyTold=false;
let lateNight=0,bestBed=null,bedLook=-9,wokeAt=-99;
function setNight(on){
  if(world.night===on)return;
  world.night=on;updateDayButton();
  light=lighting(world.tiles,world.night,sources,powered);markDirty();
}
// The bed to go home to: on this level if there is one, then the coziest.
function homeBed(){
  if(digTime-bedLook<1&&digTime>=bedLook)return bestBed;
  bedLook=digTime;bestBed=null;
  let best=-1;
  for(let y=1;y<depthLimit(world);y++)for(let x=0;x<WIDTH;x++){
    if(world.tiles[y][x]!=='bed'||x&&world.tiles[y][x-1]==='bed'||overlapsSolid(world.tiles,x+.16,y-.7)||water.has(y*WIDTH+x))continue;
    const worth=cosyBed(world.tiles,x,y).parts.filter(Boolean).length+(stageAt(y)===currentFloor()?10:0)+(world.built[y*WIDTH+x]?5:0);
    if(worth>best){best=worth;bestBed={x,y};}
  }
  return bestBed;
}
const bedtime=()=>sleepy()||world.night&&world.tired>.5;
function updateSleep(dt){
  rested=Math.max(0,rested-dt);
  if(sandbox||rideTarget!=null||pipeRide||broughtHome&&victoryDelay)return;
  const before=world.tired;
  world.tired=Math.min(1,world.tired+dt/dayLength);
  // Evening comes when Eleanor starts to get tired, and sleep brings the morning.
  if(before<.8&&world.tired>=.8&&!world.night){
    setNight(true);
    if(clueTime<=0)showClue('The moon is up. Bedtime soon!',5);
    playPlucks([392,330,294,262],.18,.7,.025);
  }
  // Nobody has to sleep: after a while the sun comes back by itself.
  lateNight=sleepy()&&world.night?lateNight+dt:0;
  if(lateNight>180){world.tired=.4;setNight(false);}
  if(sleepy()){
    if(before<1)yawn=0;
    if((yawn-=dt)<=0&&!chat&&clueTime<=0){
      yawn=50;
      showClue(homeBed()?'Eleanor is sleepy. Tap the moon to go to bed!':unlocked('bed')?'Eleanor is sleepy. Put down a bed for her!':'Eleanor is sleepy. Beds are waiting on Level 2!',7);
      playPlucks([392,330,294],.22,.5,.025);
    }
  }
  const x=wrapX(Math.floor(player.x+.32)),y=Math.floor(player.y+1.2);
  const still=player.grounded&&!player.vx&&!drag&&!chat&&!stroke.length&&mode!=='build';
  bedRest=still&&world.tiles[y]?.[x]==='bed'&&(sleepy()||world.night&&world.tired>.3)?bedRest+dt:0;
  if(bedRest>.8)startNap(x,y);
}
// The closest bed she could climb into from where she stands.
function bedNear(){
  if(nap||rideTarget!=null||pipeRide||chat||!player.grounded)return null;
  const y=Math.floor(player.y+1.2),x=Math.floor(player.x+.32);
  for(const d of [0,1,-1,2,-2])if(world.tiles[y]?.[wrapX(x+d)]==='bed'&&(!d||Math.abs(d)<2||!solid(world.tiles[y][wrapX(x+Math.sign(d))])))return {x:wrapX(x+d),y};
  return null;
}
function climbIn(){
  const near=bedNear(),bed=near||bedtime()&&!nap&&rideTarget==null&&!pipeRide&&!chat&&homeBed();
  if(!bed)return;
  if(!near){
    // Off to bed in a swirl of stars, from wherever she is.
    for(const color of ['#fff3a0','#ffb3dc','#b9a3ff'])burst(player.x,player.y,color);
    if(biking)setBike(false);
    player.climbing=false;follow=true;
    player.x=bed.x+.16;player.y=bed.y-.7;player.vx=player.vy=0;
    camera.x=player.x+.32;camera.y=player.y+.85;
  }
  if(!overlapsSolid(world.tiles,bed.x+.16,bed.y-.7)){player.x=bed.x+.16;player.y=bed.y-.7;player.vy=0;}
  startNap(bed.x,bed.y);
}
$('sleep').onclick=climbIn;
function placeSleepButton(ox,oy,s){
  const bed=mode!=='draw'&&mode!=='build'&&$('toybox').hidden&&!(victoryDelay>0)&&digTime-wokeAt>20?bedNear():null;
  const call=!bed&&mode!=='draw'&&$('toybox').hidden&&!nap&&rideTarget==null&&!pipeRide&&!chat&&!(victoryDelay>0)&&bedtime()&&homeBed();
  if($('sleep').hidden!==!(bed||call))$('sleep').hidden=!(bed||call);
  if(call){
    $('sleep').style.left=Math.max(60,Math.min(screenW-60,ox+(nearestX(player.x,camera.x)+.32)*s))+'px';
    $('sleep').style.top=Math.max(110,oy+(player.y-.75)*s)+'px';
  }
  if(!bed)return;
  const run=bedRun(bed.x,bed.y);
  $('sleep').style.left=Math.max(60,Math.min(screenW-60,ox+(nearestX(run.left,camera.x)+run.wide/2)*s))+'px';
  $('sleep').style.top=Math.max(60,oy+(bed.y-1.75)*s)+'px';
}
function startNap(x,y){
  releaseControls();
  setExplore(false);
  const {parts}=cosyBed(world.tiles,x,y);
  const {left,wide}=bedRun(x,y),tired=world.tired>.3;
  const friend=parents.filter(p=>!world[p.key]).sort((a,b)=>a.level-b.level||a.floor-b.floor)[0];
  nap={age:0,tired,parts,left,y,wide,friend};
  bedRest=0;clueTime=0;
  // Ding Ding curls up at the foot of the bed.
  if(!overlapsSolid(world.tiles,left+wide+.1,y-.7)&&solid(world.tiles[y+1]?.[wrapX(left+wide)])){dingDing=createCompanion({...player,x:wrapX(left+wide+.1),y:y-.7},world.tiles,litForFox);}
  playPlucks([523.25,392,440,330,392,262],.42,.9,.03);
}
const napLength=()=>reducedMotion?2.6:5.2;
// Magic happens while she sleeps: the garden grows and friends finish something.
function overnight(){
  const news=[];
  let grown=0;
  for(const f of flowerBed.values())if(f.needs){
    const from=f.h;
    for(let i=0;i<45;i++)growFlower(f,f.needs,1);
    if(f.h>from+.15)grown++;
  }
  if(grown)news.push(grown===1?'a plant grew':grown+' plants grew');
  for(const h of houses){
    const key=world.homes[h.k],n=world.decor[key]||0,p=parents.find(p=>p.key===key);
    if(!p||n>=homeTouches.length)continue;
    world.decor[key]=n+1;homeShine.set(h.k,sceneTime);
    if(news.length<2)news.push(p.name+homeTouches[n].slice(0,-1));
  }
  for(const p of parents)if(p.trip==='home'){p.heart=3;p.activity='wave';p.wait=Math.max(p.wait,2);}
  return news.length?'While you slept, '+news.join(' and ')+'!':'';
}
function wakeUp(){
  const cosy=nap.parts.slice(1).filter(Boolean).length,missing=nap.parts.indexOf(false),{friend,tired}=nap;
  nap=null;wokeAt=digTime;
  world.tired=0;drowsyTold=false;
  weatherClock=0;weather=weatherAt(0);
  const news=tired?overnight():'';
  if(world.night){world.night=false;updateDayButton();}
  light=lighting(world.tiles,world.night,sources,powered);
  // Stars are for a good night's sleep, not for every quick nap.
  if(cosy&&tired){earn(cosy*15);rested=90;}
  burst(player.x,player.y,'#ffe697');
  playPlucks([392,494,587,784],.11,.45,.045);
  if(missing<0){
    showClue(news||'Sweet dreams!'+(tired?' +45 stars':'')+(friend?'. She dreamed of '+friend.name+' on Level '+(friend.level+1)+'!':''),7);
  }else showClue(news||'Good morning! Make it cosier: '+bedSteps[missing],7);
  save();
}
function drawNap(ox,oy,s,time){
  const x=ox+nearestX(nap.left,camera.x)*s,y=oy+(nap.y+.6)*s,u=s*nap.wide/30;
  const breath=reducedMotion?0:Math.sin(time/700)*.7;
  ctx.save();
  ctx.translate(x+u*16,y);ctx.scale(u,u);ctx.rotate(-Math.PI/2);
  stamp('asleep',elliePixels.slice(0,16).map((row,i)=>[9,11].includes(i)?row.replace(/[wk]{3}/g,'fff'):row),ellieInk,-3,-15,1);
  ctx.restore();
  rect(x+u*13,y-u*(8+breath),u*16,u*(12+breath),'#a8447f');
  rect(x+u*14,y-u*(7+breath),u*14,u*(10+breath),'#e56fae');
  rect(x+u*14,y-u*(7+breath),u*3,u*(10+breath),'#fff0fc');
  for(const i of [0,1])rect(x+u*(20+i*4),y-u*(4-i*3),u*1.6,u*1.6,'#ffd767');
}
let dreamFace=null;
function drawDream(ox,oy,s,time){
  const t=nap.age/napLength(),dark=Math.min(1,t*5,(1-t)*4);
  ctx.globalAlpha=.62*Math.max(0,dark);
  rect(0,0,screenW,screenH,'#130a33');
  ctx.globalAlpha=Math.max(0,dark);
  for(let i=0;i<36;i++){
    const tw=reducedMotion?.7:.45+.45*Math.sin(time/600+i*2.1);
    rect(Math.round((i*137.5%100)/100*screenW),Math.round((i*61.8%62)/100*screenH),i%5?2:4,i%5?2:4,'rgba(255,244,205,'+tw.toFixed(2)+')');
  }
  const x=ox+(nearestX(nap.left,camera.x)+nap.wide*.5)*s,y=oy+(nap.y-.2)*s;
  for(let i=0;i<3;i++){
    const rise=reducedMotion?i*.33:(time/2600+i/3)%1;
    ctx.globalAlpha=Math.max(0,dark)*(1-rise);
    pixelText(rect,'Z',x-s*(.5+rise*.4),y-s*(.2+rise),s*(.05+.02*i),'#d9ccff');
  }
  // With somewhere cosy to sleep, she dreams of the next friend to find.
  if(nap.parts.every(Boolean)&&t>.2){
    const grow=Math.min(1,(t-.2)*8)*Math.min(1,(1-t)*6),r=Math.max(34,s*.95),cx=Math.min(screenW-r-10,x+s*.9),cy=Math.max(r+8,y-s*2);
    ctx.globalAlpha=Math.max(0,grow);
    for(const [dx,dy,k] of [[-.95,1.25,.16],[-.75,.98,.24]])oval(cx+dx*r,cy+dy*r,r*k,r*k,'#fff8ec');
    for(const [dx,dy,k] of [[-.55,.1,.62],[.55,.1,.62],[0,-.3,.75],[0,.3,.7]])oval(cx+dx*r,cy+dy*r,r*k,r*k,'#fff8ec');
    if(dreamFace?.friend!==nap.friend){
      dreamFace={friend:nap.friend,image:new Image()};
      const art=nap.friend?faceIcon(nap.friend):'<svg viewBox="0 0 16 15"><path fill="#ff468e" d="M1 3h2V1h3v2h4V1h3v2h2v5h-2v2h-2v2H9v2H7v-2H5v-2H3V8H1Z"/></svg>';
      dreamFace.image.src='data:image/svg+xml,'+encodeURIComponent(art.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" '));
    }
    if(dreamFace.image.complete&&dreamFace.image.naturalWidth)ctx.drawImage(dreamFace.image,cx-r*.62,cy-r*.68,r*1.24,r*1.24);
  }
  ctx.globalAlpha=1;
}
function drawSleepy(ox,oy,s,time){
  if(!sleepy()||rideTarget!=null||pipeRide)return;
  const x=ox+(player.x+.32)*s,y=oy+player.y*s;
  for(let i=0;i<2;i++){
    const rise=reducedMotion?i*.5:(time/3000+i*.5)%1;
    ctx.globalAlpha=(1-rise)*.9;
    pixelText(rect,'Z',x+s*(.45+rise*.35),y-s*(.1+rise*.7),s*(.05+.02*i),'#d9ccff');
  }
  ctx.globalAlpha=1;
  if(yawn>40&&!chat&&$('toybox').hidden&&!wishing()){
    const bed=nearestBed(world.tiles,Math.floor(player.x+.32),Math.floor(player.y+1.2));
    drawWish(x,y,bedParts,bed?.parts,s,time);
  }
}
// The glade: blocks on the top level join into walls, roofs, arches and bridges.
let glade=planGlade({tiles:[],built:{}}),gladeClock=0,gladeGrow=new Map(),lastTone=-1;
const gladeBorn=new Map();
let shelters=[],ladders=new Map(),lanterns=planLanterns({tiles:[],built:{}}),lanternsFresh=true;
const lampBorn=new Map(),lampKick=new Map();
// The hill goes dusky after dark. The mine has its own light all day.
const nightAt=y=>world.night&&y<SURFACE;
function updateGlade(dt){
  const part=reducedMotion?1:Math.min(1,dt*9);
  if((gladeClock-=dt)<=0){
    gladeClock=.6;
    glade=planGlade(world,water);
    ladders=planLadders(world.tiles);
    const hung=planLanterns(world,water);
    for(const k of hung.lamps.keys())if(!lanternsFresh&&!lanterns.lamps.has(k))lampBorn.set(k,sceneTime);
    for(const [k,t] of lampBorn)if(sceneTime-t>2500)lampBorn.delete(k);
    lanterns=hung;lanternsFresh=false;
    magic=planMagic(world,glade.arches,lanterns.lamps,ladders);
    holdUp();
    nameRooms();
    rainworks=planRain(world.tiles,glade.caps,water);
    shelters=[...glade.rooms].filter(k=>{
      const x=k%WIDTH,y=Math.floor(k/WIDTH);
      return x>=24&&x<=56&&y===villageFloor(x)-1&&solid(world.tiles[y+1][x])&&!overlapsSolid(world.tiles,x+.16,y-.7);
    }).map(k=>k%WIDTH);
    const grown=new Map();
    for(const c of glade.caps){
      // A longer row keeps the roof it already had, then stretches it.
      let h=0;
      for(let i=-1;i<=c.w;i++)h=Math.max(h,gladeGrow.get(c.y*WIDTH+wrapX(c.x+i))||0);
      for(let i=0;i<c.w;i++)grown.set(c.y*WIDTH+wrapX(c.x+i),h);
    }
    gladeGrow=grown;
    for(const [k,t] of gladeBorn)if(sceneTime-t>60000)gladeBorn.delete(k);
  }
  for(const [k,h] of gladeGrow)if(h<1)gladeGrow.set(k,h>.995?1:h+(1-h)*part);
  // Lanterns swing when Eleanor brushes past.
  for(const [k,v] of lampKick)if((v.age+=dt)>3)lampKick.delete(k);
  if(!reducedMotion&&Math.abs(player.vx)>.5)for(const [k,c] of lanterns.lamps)
    if(Math.abs(nearestX(c.x+.5,player.x)-player.x-.32)<.8&&c.y+1>player.y-.4&&c.y<player.y+1.8&&!(lampKick.get(k)?.age<.6))lampKick.set(k,{age:0,way:Math.sign(player.vx)});
}
// Every color has its own cut: gold has six sides, pink a tulip, blue a drop of
// ice, green a seed and purple a star.
const lampCuts={
  lamp:[[-.6,-1],[.6,-1],[1,0],[.6,1],[-.6,1],[-1,0]],
  lampPink:[[-.95,-.75],[-.4,-.35],[0,-1],[.4,-.35],[.95,-.75],[.8,.45],[0,1],[-.8,.45]],
  lampBlue:[[0,-1.25],[.72,-.3],[.55,.55],[0,1.15],[-.55,.55],[-.72,-.3]],
  lampGreen:[[0,-1.1],[.6,-.55],[.95,.25],[.5,.95],[-.5,.95],[-.95,.25],[-.6,-.55]],
  lampPurple:Array.from({length:10},(_,i)=>{const r=i%2?.62:1.18,a=i*Math.PI/5-Math.PI/2;return [Math.cos(a)*r,Math.sin(a)*r];})
};
function drawShade(cx,cy,r,id,power=1){
  const [,mid,dark,pale]=lights[id],cut=lampCuts[id],n=cut.length;
  cut.forEach(([x,y],i)=>{
    const [a,b]=cut[(i+1)%n],side=(x+a)/2+(y+b)/2;
    facet([[cx,cy],[cx+x*r,cy+y*r],[cx+a*r,cy+b*r]],side<-.45?pale:side<.5?mid:dark);
  });
  const f=r*.46*power;
  facet([[cx,cy-f*1.25],[cx+f*.8,cy],[cx,cy+f],[cx-f*.8,cy]],'#fffbe0');
}
function drawLantern(px,py,s,c,id){
  const k=c.y*WIDTH+c.x,[,mid,dark,pale]=lights[id],u=s/16,size=.24+.05*chance(c.x,c.y,31),mx=px+s/2;
  const born=lampBorn.get(k),wake=born==null||reducedMotion?1:Math.min(1,(sceneTime-born)/700);
  const breath=reducedMotion?1:.94+.06*Math.sin(sceneTime/700+c.x*1.9+c.y);
  const power=wake*breath,r=s*size*(.7+.3*wake)*(c.style==='cluster'?1.12:1);
  const kick=lampKick.get(k),swing=reducedMotion?0:Math.sin(sceneTime/1400+c.x*1.3)*.035+(kick?kick.way*Math.sin(kick.age*5)*.3*Math.exp(-kick.age*1.3):0);
  const hang=(length,at)=>{
    // The whole chain swings from the ceiling.
    const top=py-c.drop*s,x=mx+Math.sin(swing)*length,y=top+Math.cos(swing)*length;
    rect(mx-2.4*u,top,4.8*u,1.4*u,dark);
    const links=Math.max(2,Math.round(length/(3*u)));
    for(let i=0;i<links;i++){const p=(i+.5)/links;rect(mx+(x-mx)*p-u*.45,top+(y-top)*p-u,u*.9,u*(i%2?1.2:2),i%2?pale:dark);}
    at(x,y);
  };
  if(c.style==='hang'){
    hang(c.drop*s+s*.2,(x,y)=>{rect(x-1.8*u,y-.6*u,3.6*u,1.6*u,dark);drawShade(x,y+r*.95,r,id,power);rect(x-.4*u,y+r*1.95,.8*u,2.4*u,pale);});
  }else if(c.style==='post'){
    // A little street lamp.
    rect(mx-.9*u,py+s*.5,1.8*u,s*.5,dark);rect(mx-.9*u,py+s*.5,.7*u,s*.5,pale);
    facet([[mx-3.6*u,py+s],[mx-2*u,py+s-2.4*u],[mx+2*u,py+s-2.4*u],[mx+3.6*u,py+s]],dark);
    rect(mx-2.4*u,py+s*.55,4.8*u,1.1*u,dark);
    drawShade(mx,py+s*.3,r,id,power);
  }else if(c.style==='wall'){
    const wx=c.wall<0?px:px+s,to=c.wall<0?1:-1,x=wx+to*s*.42;
    rect(Math.min(wx,wx+to*1.8*u),py+s*.14,1.8*u,s*.5,dark);
    facet([[wx,py+s*.56],[wx,py+s*.46],[x,py+s*.12],[x+to*u,py+s*.18]],dark);
    rect(Math.min(wx,x),py+s*.12,Math.abs(x-wx)+u*.5,1.2*u,pale);
    drawShade(x+Math.sin(swing)*s*.3,py+s*.22+r,r*.92,id,power);
  }else if(c.style==='float'){
    const bob=reducedMotion?0:Math.sin(sceneTime/800+c.x)*u*.8,y=py+s-3.4*u+bob;
    facet([[mx-6*u,y],[mx-3.6*u,y+3*u],[mx+3.6*u,y+3*u],[mx+6*u,y]],dark);
    facet([[mx-6*u,y],[mx-2*u,y+1.4*u],[mx+2*u,y+1.4*u],[mx+6*u,y]],pale);
    drawShade(mx,y-r*.95,r,id,power);
  }else if(c.style==='cluster'){
    const {left,right,up,down}=c.links;
    if(c.chain&&c.drop)hang(c.drop*s+u,()=>{});
    if(left)rect(px,py+2*u,s/2,1.4*u,dark);
    if(right)rect(mx,py+2*u,s/2+.5,1.4*u,dark);
    if(up||down)rect(mx-.6*u,up?py:py+s/2,1.2*u,up&&down?s:s/2,dark);
    if(!up){rect(mx-u*.5,py+u,u,3*u,pale);if(!left||!right){const e=!left?-1:1;facet([[mx,py+2*u],[mx+e*5*u,py-1.4*u],[mx+e*3.6*u,py+3.4*u]],pale);}}
    drawShade(mx,py+s*.54,r,id,power);
    if(!down)rect(mx-.4*u,py+s*.54+r,.8*u,2.6*u,pale);
  }else{
    // Nothing holds it up, so it drifts like a paper sky lantern.
    const x=mx+(reducedMotion?0:Math.sin(sceneTime/1700+c.x)*u*1.2)+Math.sin(swing)*s*.3,y=py+s*.45+(reducedMotion?0:Math.sin(sceneTime/1100+c.x*2)*u*1.4);
    facet([[x-r*.7,y+r*.8],[x+r*.7,y+r*.8],[x+r*.45,y+r*1.35],[x-r*.45,y+r*1.35]],dark);
    drawShade(x,y,r*1.08,id,power);
    for(const e of [-1,1])rect(x+e*r*.4-u*.3,y+r*1.35,u*.6,2.4*u,pale);
  }
  // Specks of light rise from it.
  if(!reducedMotion&&!lite)for(let i=0;i<2;i++){
    const p=(sceneTime/4200+chance(c.x,c.y,i+40))%1,d=Math.sin(p*7+i*3)*s*.3;
    ctx.globalAlpha=Math.sin(p*Math.PI)*.75;
    rect(mx+d,py+s*(.2-p*1.3),u,u,pale);
  }
  ctx.globalAlpha=1;
  if(wake<1){
    ctx.globalAlpha=(1-wake)*.6;ctx.strokeStyle=mid;ctx.lineWidth=u*1.2;
    ctx.beginPath();ctx.arc(mx,py+s/2,s*(.3+wake*2.2),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  }
}
// Lanterns are the light, so they go on top of it and keep their color.
function drawLanterns(ox,oy,s,minX,maxX,minY,maxY){
  drawLampStrings(ox,oy,s,minX,maxX,minY,maxY);
  for(const c of lanterns.lamps.values()){
    if(c.y<minY-1||c.y>maxY+longestDrop)continue;
    for(let x=c.x+WIDTH*Math.floor((minX-1-c.x)/WIDTH);x<=maxX+1;x+=WIDTH)
      if(x>=minX-1)drawLantern(ox+x*s,oy+c.y*s,s,c,lampAt(world,c.y*WIDTH+c.x)||c.id);
  }
}
const longestDrop=7;
function drawLampStrings(ox,oy,s,minX,maxX,minY,maxY){
  const u=s/16;
  for(const c of lanterns.strings){
    const left=nearestX(c.x,camera.x);
    if(left>maxX+1||left+c.dx<minX-1||c.y<minY-3||c.y>maxY+3)continue;
    const n=c.dx*2,sway=reducedMotion?0:Math.sin(sceneTime/1500+c.x)*.05;
    const spot=p=>[ox+(left+.5+c.dx*p+sway*Math.sin(p*Math.PI))*s,oy+(c.y+.3+c.dy*p+Math.sin(p*Math.PI)*(.16+c.dx*.055))*s];
    ctx.strokeStyle='#4a2a5e';ctx.lineWidth=Math.max(1,u*.8);ctx.beginPath();
    for(let i=0;i<=n;i++){const [x,y]=spot(i/n);i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
    ctx.stroke();
    for(let i=1;i<n;i++){
      const p=i/n,[x,y]=spot(p),color=blend([[lights[c.from][1],1-p],[lights[c.to][1],p]]);
      // Twinkles run along the string, one bulb after another.
      const t=reducedMotion?.5:.5+.5*Math.sin(sceneTime/420-i*.9),b=u*(1.3+.5*t);
      ctx.globalAlpha=.18+.2*t;oval(x,y+b*1.2,b*2.4,b*2.4,color);ctx.globalAlpha=1;
      facet([[x,y],[x+b,y+b*1.2],[x,y+b*2.4],[x-b,y+b*1.2]],color);
      rect(x-b*.35,y+b*.8,b*.7,b*.7,'#fffbe0');
    }
  }
}
// Each place on the hill has its own soft note, so a swipe plays a tune.
function gladeNote(x,y){
  const now=audioContext?.currentTime;
  if(now==null||now-lastTone<.06)return;
  lastTone=now;
  playPlucks([plinkNote(x+2*(SURFACE-y))/2],0,.34,.026);
}
const dusk='#1b0f4c70'; // Buildings go quiet after dark, so lit windows stand out.
const wallTones={wood:'#efbd62',stone:'#9786d6',brick:'#e88bb8',glass:'#6fb9de'};
const wallTone=id=>wallTones[id]||giftById[id]?.color||'#9786d6';
function drawPane(x,y,w,h,night){
  const u=w/8;
  rect(x-u,y,w+2*u,h+u,'#5a3a70');
  facet([[x,y+h],[x,y+u*2],[x+u*2,y],[x+w-u*2,y],[x+w,y+u*2],[x+w,y+h]],night?'#ffc979':'#74cbe6');
  facet([[x,y+h],[x,y+u*2],[x+u*2,y],[x+w*.6,y]],night?'#ffe3a3':'#a9ecf5');
  rect(x+w/2-u*.4,y,u*.8,h,'#5a3a70');
  rect(x-u*1.6,y+h,w+u*3.2,u*1.3,'#fff0c9');
}
// A thin stack that holds something up is carved into a column.
function drawPillar(px,py,s,tone,part){
  const u=s/16;
  rect(px+4*u,py,8*u,s+.5,tone);rect(px+4*u,py,2*u,s+.5,'#ffffff55');rect(px+7*u,py,1.2*u,s+.5,'#3a145426');rect(px+10*u,py,2*u,s+.5,'#3a14544d');
  if(part==='mid')return;
  const y=part==='top'?py:py+s-5*u,wide=i=>part==='top'?7-i*1.4:3.6+i*1.4;
  for(let i=0;i<3;i++){
    const w=wide(i);
    rect(px+(8-w)*u,y+i*1.7*u,2*w*u,1.8*u,tone);rect(px+(8-w)*u,y+i*1.7*u,2*w*u,.7*u,'#ffffff55');rect(px+(8+w-2)*u,y+i*1.7*u,2*u,1.8*u,'#3a145440');
  }
}
// Light shivers across the room on the dry side of a pool window.
function drawRipples(ox,oy,s,t,minX,maxX,minY,maxY){
  for(const {x,y,side} of glade.ripples){
    const col=nearestX(x,camera.x);
    if(y<minY-1||y>maxY||col<minX-4||col>maxX+4)continue;
    for(let d=1;d<=4;d++){
      const c=wrapX(x+side*d);
      if(solid(world.tiles[y][c])||water.has(y*WIDTH+c))break;
      const lit=Math.min(1,.35+light[y][c]*.8);
      for(let i=0;i<4;i++){
        const wave=Math.sin(t*1.3+i*1.9+(x+side*d)*1.1+y*.7),w=s*(.3+.18*Math.sin(t*.9+i*2.3+d));
        ctx.globalAlpha=lit*(.26-.05*d)*(.6+.4*wave);
        rect(ox+(col+side*d+.12+.4*(.5+.5*Math.sin(t*.7+i+d*1.7)))*s,oy+(y+.1+i*.24+.05*wave)*s,w,s*.055,'#c8f8ff');
      }
    }
  }
  ctx.globalAlpha=1;
}
// One wall block. Edges are drawn only where the wall ends.
function drawGladeWall(px,py,s,x,y){
  const k=y*WIDTH+x,id=world.tiles[y][x],has=(a,b)=>glade.walls.has(b*WIDTH+wrapX(a));
  const age=(sceneTime-(gladeBorn.get(k)??-1e6))/280,pop=age>=0&&age<1&&!reducedMotion;
  if(pop){
    const grow=1-(1-age)**2*.34*Math.cos(age*8);
    ctx.save();ctx.translate(px+s/2,py+s);ctx.scale(2-grow,grow);ctx.translate(-px-s/2,-py-s);
  }
  if(!wallTones[id]&&!giftById[id])block(id,px,py,s,x,y);
  else{
    const e=s+.5,u=s/16,n=chance(x,y,1),flip=chance(x,y,2)<.5,pillar=glade.pillars.get(k);
    if(pillar)drawPillar(px,py,s,wallTone(id),pillar);
    else rect(px,py,e,e,wallTone(id));
    if(pillar){}
    else if(id==='glass'){
      // Glass takes the color of the lantern that lights it.
      const lamp=sources[k]>=0?lampAt(world,sources[k]):null;
      if(isLight(lamp)&&light[y][x]>.2&&!(y<SURFACE&&!world.night)){
        const [,tint,,pale]=lights[lamp];
        ctx.globalAlpha=Math.min(.85,light[y][x]);
        rect(px,py,e,e,tint);facet((x+y)%2?[[px,py],[px+e,py],[px,py+e]]:[[px+e,py],[px+e,py+e],[px,py+e]],pale+'8c');
        facet([[px+s*.5,py+s*.2],[px+s*.8,py+s*.5],[px+s*.5,py+s*.8],[px+s*.2,py+s*.5]],'#ffffff55');
        ctx.globalAlpha=1;
      }else 
if(nightAt(y))rect(px,py,e,e,'#ffc97999');
      facet([[px,py+e],[px,py+s*.35],[px+s*.65,py],[px+e,py]],nightAt(y)?'#ffeab566':'#d6fbff66');
      const lead=(a,b,w,h)=>rect(px+a*u,py+b*u,w*u,h*u,'#5b4a94');
      const same=(a,b)=>world.tiles[b]?.[wrapX(a)]==='glass';
      lead(7.4,0,1.2,16.5);
      if(!same(x-1,y))lead(0,0,1.6,16.5);
      if(!same(x+1,y))lead(14.4,0,2,16.5);
      if(!same(x,y-1))lead(0,0,16.5,1.6);
      if(!same(x,y+1))lead(0,14.4,16.5,2);
    }else{
      // Two flat facets per block, like the hills behind.
      facet(flip?[[px,py],[px+e,py],[px,py+e]]:[[px,py],[px+e,py],[px+e,py+e]],n<.5?'#ffffff1c':'#ffffff0c');
      facet(flip?[[px+e,py],[px+e,py+e],[px,py+e]]:[[px,py],[px+e,py+e],[px,py+e]],n<.4?'#3a14541c':'#3a14540a');
      if(n>.62){const a=2+Math.floor(chance(x,y,6)*7),b=3+Math.floor(chance(x,y,7)*8);rect(px+a*u,py+b*u,5*u,1.4*u,'#4a1c5230');rect(px+a*u,py+(b-1)*u,5*u,u,'#ffffff30');}
      if(giftById[id])motif(giftById[id].mark,(i,j)=>rect(px+(i+4.5)*u,py+(j+4.5)*u,u+.3,u+.3,'#fff0b988'));
      if(glade.windows.has(k))drawPane(px+4*u,py+3*u,8*u,9*u,world.night||y>=SURFACE);
    }
    if(!pillar)drawSeams(px,py,s,u,id,x,y);
    if(!pillar&&!has(x-1,y))rect(px,py,1.6*u,e,'#ffffff3a');
    if(!pillar&&!has(x+1,y))rect(px+14.2*u,py,2*u,e,'#3a145440');
    if(!pillar&&!has(x,y+1)&&!solid(world.tiles[y+1]?.[x]))rect(px,py+14*u,e,2.4*u,'#3a14545c');
  }
  if(nightAt(y))rect(px,py,s+.5,s+.5,dusk);
  if(pop)ctx.restore();
}
// Where two materials meet they are fitted together: stone in teeth, wood
// behind a pegged beam, and a ledge wherever one is laid on top of another.
function drawSeams(px,py,s,u,id,x,y){
  const kind=t=>t==='stone'?'stone':t==='wood'?'wood':t==='glass'?'glass':'plain';
  const meets=(c,r)=>{const t=world.tiles[r]?.[wrapX(c)];return t&&t!==id&&(wallTones[t]||giftById[t])&&glade.walls.has(r*WIDTH+wrapX(c))&&!glade.pillars.has(r*WIDTH+wrapX(c))?t:null;};
  const side=meets(x-1,y),above=meets(x,y-1),stone=wallTone('stone'),post='#a8703c';
  if(side){
    if(kind(id)==='stone'||kind(side)==='stone'){
      const d=kind(id)==='stone'?-1:1;
      for(const v of [1,9]){const X=d>0?px:px-4*u;rect(X,py+v*u,4*u,5*u,stone);rect(X,py+v*u,4*u,u,'#ffffff40');rect(X,py+(v+4.2)*u,4*u,.8*u,'#3a145440');rect(d>0?X+3.4*u:X,py+v*u,.7*u,5*u,'#3a145430');}
    }else{
      rect(px-1.5*u,py,3*u,s+.5,post);rect(px-1.5*u,py,u,s+.5,'#e0a964');rect(px+1.5*u,py,.7*u,s+.5,'#3a145440');
      for(const v of [3,11])rect(px-.6*u,py+v*u,1.4*u,1.4*u,'#ffe3a2');
    }
  }
  if(above){
    const rock=kind(id)==='stone'||kind(above)==='stone',[light,base]=rock?['#dccff8','#8f7dc6']:['#f2c98a','#b07b3c'];
    rect(px,py-1.2*u,s+.5,2.8*u,base);rect(px,py-1.2*u,s+.5,u,light);rect(px,py+1.6*u,s+.5,u,'#3a145438');
    if(rock)for(const v of [1,6.4,11.8])rect(px+v*u,py+1.6*u,2.6*u,1.6*u,base);
  }
}
// Behind everyone: rooms, chimneys, and the posts that hold things up.
function drawGladeBack(ox,oy,s,time,minX,maxX){
  if(!glade.walls.size)return;
  const u=s/16;
  const each=(x,w,paint)=>{const at=nearestX(x,camera.x);if(at+w+1>=minX&&at-1<=maxX)paint(ox+at*s);};
  for(const k of glade.rooms)each(k%WIDTH,1,px=>{
    const y=Math.floor(k/WIDTH),py=oy+y*s;
    if(solid(world.tiles[y][k%WIDTH])||roomLook.has(k))return;
    rect(px,py,s+.5,s+.5,nightAt(y)?'#4a2f63d8':'#7a4f86c8');
    if((k%WIDTH+y)%2)facet([[px,py],[px+s+.5,py],[px,py+s+.5]],'#ffffff0d');
  });
  for(const {x,y,deep} of glade.stilts)each(x,1,px=>{
    rect(px+6*u,oy+y*s,4*u,deep*s,'#6a4163');rect(px+6*u,oy+y*s,1.5*u,deep*s,'#a86d74');
    rect(px+3*u,oy+y*s,10*u,2*u,'#6a4163');
  });
  for(const c of glade.caps)each(c.x,c.w,px=>{
    const top=oy+c.y*s;
    if(c.kind==='canopy')for(const a of [px+3*u,px+c.w*s-6*u]){
      rect(a,top+s,3*u,c.drop*s,'#6a4163');rect(a,top+s,1.2*u,c.drop*s,'#c08a80');
    }
    if(c.kind==='roof'&&c.w>=4&&c.clear>2){
      const h=roofHeight(c)*s*(gladeGrow.get(c.y*WIDTH+c.x)??1),x=px+c.w*s*.74,y=top-h*.72-s*.55;
      rect(x,y,s*.5,h+s*.4,'#8b5a7c');rect(x,y,s*.14,h+s*.4,'#c98a93');rect(x-u*1.5,y-u*1.5,s*.5+3*u,u*3,'#f3cfa8');
      for(let i=0;i<3;i++){
        const t=reducedMotion?.2+i*.3:(time/4200+i/3)%1;
        ctx.globalAlpha=(1-t)*.5;
        const r=s*(.12+t*.2);
        rect(x+s*.25-r+Math.sin(t*4+c.x)*s*.18,y-u*4-t*s*1.5-r,r*2,r*1.5,nightAt(c.y)?'#b9a3d6':'#fff4e6');
      }
      ctx.globalAlpha=1;
    }
  });
}
// All glass on top makes a greenhouse: clear panes on a pale frame.
function drawGlassRoof(px,top,s,c,grow){
  const u=s/16,h=Math.min(c.clear-.08,.5+c.w*.24,2)*s*grow,l=px-u*2,r=px+c.w*s+u*2,eave=top+u*2,night=world.night||c.y>=SURFACE;
  const high=c.kind==='lean'?(c.side<0?0:1):.5,rib=6;
  const y=p=>{const d=c.kind==='lean'?(high?p:1-p):1-Math.abs(p-.5)*2;return eave-h*Math.sin(d*Math.PI/2);};
  for(let i=0;i<rib;i++){
    const a=i/rib,b=(i+1)/rib,x0=l+(r-l)*a,x1=l+(r-l)*b,pane=[[x0,eave],[x0,y(a)],[x1,y(b)],[x1,eave]];
    facet(pane,night?'#ffe0a24d':'#bff1ff73');
    facet([[x0,eave],[x0,y(a)],[x1,y(b)]],i%2?'#ffffff40':'#ffffff1f');
    pixelLine(x0,y(a),x1,y(b),Math.max(2,u*1.2),'#fff3dd');
    if(i)rect(x0-u*.4,y(a),u*.8,eave-y(a),'#fff3ddb0');
  }
  rect(l,eave-u,r-l,u*2.2,'#6fb9de');rect(l,eave-u*1.4,r-l,u,'#fff3dd');
  if(c.kind!=='lean')rect((l+r)/2-u,y(.5)-u*3,u*2,u*3,'#ffe29a');
}
function drawRoof(px,top,s,c,grow){
  let glass=true;
  for(let i=0;i<c.w&&glass;i++)glass=world.tiles[c.y][wrapX(c.x+i)]==='glass';
  if(glass){drawGlassRoof(px,top,s,c,grow);return;}
  const [light,base,shade,deep]=roofTone(world.tiles[c.y][c.x]),u=s/16;
  const h=roofHeight(c)*s*grow,l=px-(c.kind==='lean'&&c.side<0?0:s*.26),r=px+c.w*s+(c.kind==='lean'&&c.side>0?0:s*.26),eave=top+u*2.5;
  if(c.kind==='lean'){
    const high=c.side<0?l:r;
    facet([[l,eave],[r,eave],[high,eave-h]],base);
    facet([[c.side<0?l:r,eave-h],[c.side<0?l:r,eave],[(l+r)/2,eave]],shade+'aa');
  }else{
    // Wide roofs get a flat ridge, narrow ones a point.
    const slope=Math.min((r-l)/2,h*1.15),a=l+slope,b=r-slope,y=eave-h;
    facet([[l,eave],[a,y],[b,y],[r,eave]],base);
    facet([[l,eave],[a,y],[a,eave]],light);
    facet([[b,y],[r,eave],[b,eave]],shade);
    const n=Math.max(1,Math.round((b-a)/s));
    for(let i=0;i<n;i++){
      const x0=a+(b-a)*i/n,x1=a+(b-a)*(i+1)/n;
      facet(i%2?[[x0,y],[x1,y],[x1,eave]]:[[x0,y],[x0,eave],[x1,eave]],i%3===1?light+'88':shade+'66');
    }
    if(c.w===1)rect(px+s/2-u,y-u*4,u*2,u*5,'#ffe29a');
  }
  rect(l,eave-u,r-l,u*2.6,deep);rect(l,eave-u*1.6,r-l,u*1.1,light);
  if(nightAt(c.y)){
    const slope=Math.min((r-l)/2,h*1.15);
    facet(c.kind==='lean'?[[l,eave],[r,eave],[c.side<0?l:r,eave-h]]:[[l,eave],[l+slope,eave-h],[r-slope,eave-h],[r,eave]],dusk);
  }
}
// After dark somebody is home: every window and glass wall is lit from inside.
function drawGladeGlow(ox,oy,s,minX,maxX){
  const u=s/16;
  // Someone is home, so the lights are on.
  if(world.night)for(const h of houses)if(parents.some(p=>p.key===world.homes[h.k]&&p.den?.in))for(let c=h.room[0];c<=h.room[1];c++){
    const x=nearestX(c,camera.x);
    if(x<minX-1||x>maxX)continue;
    for(let y=h.y,i=0;i<5&&glade.rooms.has(y*WIDTH+wrapX(c));y--,i++)rect(ox+x*s,oy+y*s,s+.5,s+.5,'#ffb765'+['4a','42','38','2c','20'][i]);
  }
  for(const k of glade.walls){
    const x=nearestX(k%WIDTH,camera.x),y=Math.floor(k/WIDTH),glass=world.tiles[y][k%WIDTH]==='glass';
    if(y<SURFACE&&!world.night||y>=SURFACE&&glass||x<minX-1||x>maxX||!glass&&!glade.windows.has(k))continue;
    const px=ox+x*s,py=oy+y*s;
    if(glass){rect(px+1.6*u,py+1.6*u,5.6*u,12.8*u,'#ffd68ab8');rect(px+8.8*u,py+1.6*u,5.4*u,12.8*u,'#ffc56fa8');}
    else{
      for(const [r,a] of [[9,'14'],[5,'1e'],[2,'2e']])rect(px+(4-r)*u,py+(3-r)*u,(8+2*r)*u,(9+2*r)*u,'#ffb45c'+a);
      rect(px+4.6*u,py+4*u,3*u,7.8*u,'#ffe09a');rect(px+8.4*u,py+4*u,3*u,7.8*u,'#ffc56f');
    }
  }
}
function drawGladeFront(ox,oy,s,time,minX,maxX){
  if(!glade.walls.size)return;
  const u=s/16,flowing=reducedMotion?0:time/1000;
  drawRainworks(ox,oy,s,flowing,minX,maxX);
  const each=(x,w,paint)=>{const at=nearestX(x,camera.x);if(at+w+1>=minX&&at-1<=maxX)paint(ox+at*s);};
  for(const {x,y,w} of glade.arches)each(x,w,px=>{
    const py=oy+y*s,tone=wallTone(world.tiles[y][wrapX(x-1)]),r=Math.min(w*.5,.72)*s;
    for(const side of [-1,1]){
      const e=side<0?px-.5:px+w*s+.5,d=-side;
      const corner=[[e,py-.5],[e+d*r,py-.5],[e+d*r*.42,py+r*.3],[e+d*r*.13,py+r*.62],[e,py+r]];
      facet(corner,tone);
      if(nightAt(y))facet(corner,dusk);
      facet([[e+d*r,py-.5],[e+d*r*.42,py+r*.3],[e+d*r*.13,py+r*.62],[e,py+r],[e+d*r*.22,py+r*.62],[e+d*r*.52,py+r*.36]],'#3a145466');
    }
  });
  for(const c of glade.caps)each(c.x,c.w,px=>{
    const top=oy+c.y*s,grow=gladeGrow.get(c.y*WIDTH+c.x)??1,wide=c.w*s;
    if(c.kind==='roof'||c.kind==='canopy'||c.kind==='lean')drawRoof(px,top,s,c,grow);
    else if(c.kind==='bridge'||c.kind==='terrace'&&c.w>1){
      // A slim rail stands behind whoever walks across.
      const rail=s*.42*grow;
      for(let i=0;i<=c.w;i++)if(wrapX(c.x+i)!==liftColumn&&wrapX(c.x+i-1)!==liftColumn){
        const x=Math.min(px+wide-u*2,Math.max(px,px+i*s-u));
        rect(x,top-rail,u*2,rail,'#7d4a72');rect(x,top-rail-u,u*2,u*2,'#ffe29a');
      }
      rect(px,top-rail+u*2,wide,u*1.6,'#c98a93');
      if(c.kind==='bridge')for(const side of [-1,1]){
        const e=side<0?px:px+wide,d=-side*Math.min(wide/2,s*1.1);
        const corner=[[e,top+s-.5],[e+d,top+s-.5],[e+d*.42,top+s*1.2],[e+d*.12,top+s*1.5],[e,top+s*1.8]];
        facet(corner,wallTone(world.tiles[c.y][c.x]));
        if(nightAt(c.y))facet(corner,dusk);
      }
    }else for(let i=0;i<c.w;i++){
      // Low walls and loose blocks gather moss and a few flowers.
      const x=px+i*s,n=chance(c.x+i,c.y,9);
      if(world.tiles[c.y-1]?.[wrapX(c.x+i)]!=null)continue;
      rect(x,top-u*.6,s+.5,u*2.4,'#6fae86');rect(x,top-u*.6,s+.5,u,'#a5d9a0');
      rect(x+s*n*.7,top+u*1.4,u*4,u*2,'#6fae86');
      if(n<.45){rect(x+s*(.2+n),top-u*4*grow,u,u*4*grow,'#4f8f74');rect(x+s*(.2+n)-u,top-u*5.5*grow,u*3,u*2.4,n<.2?'#ffd9ec':'#ffe29a');}
      if(c.kind==='float'&&n>.4)for(let j=0;j<3;j++)rect(x+s*(.15+j*.3),top+s,u*1.6,s*(.2+.4*chance(c.x+i,j,3))*grow,j%2?'#6fae86':'#4f8f74');
    }
  });
  drawEaves(ox,oy,s,flowing,minX,maxX);
  drawHomeSigns(ox,oy,s,minX,maxX);
  for(const [k,sides] of glade.vines)each(k%WIDTH,1,px=>{
    // Ivy creeps over new walls within a minute.
    if(nightAt(Math.floor(k/WIDTH)))ctx.globalAlpha=.62;
    const x=k%WIDTH,y=Math.floor(k/WIDTH),age=reducedMotion?1:Math.min(1,(sceneTime-(gladeBorn.get(k)??-1e6))/45000);
    for(const side of [1,2])if(sides&side)for(let j=0;j<7*age;j++){
      const n=chance(x,y,j+side*9),e=side===1?px-u*1.5:px+s-u*3+u;
      rect(e+n*u*3-(side===2?u*2.2:0),oy+y*s+j*s/7,u*(2.2+n*2.4),u*2.6,n>.6?'#8fcf94':n>.3?'#6fae86':'#4f8f74');
      if(n>.93)rect(e+n*u*3,oy+y*s+j*s/7,u*1.8,u*1.8,'#ffd9ec');
    }
    ctx.globalAlpha=1;
  });
}
function updateFamily(dt){
  updateWishes(dt);
  updateHomes(dt);
  swingDoors(dt);
  updateGlade(dt);
  updateMagic(dt);

  updateBall(dt);
  playStep(dt);
  if(chat){
    const a=chat.person;
    const away=rideTarget!=null || currentFloor()!==a.level ||
      Math.hypot(nearestX(a.x,player.x)-player.x,a.y-player.y)>6;
    if(away || (chat.age+=dt)>=5.4)chat=null;
  }
  for(const person of parents){
    if(person.trip==='waiting' && person.floor>depthLimit(world))continue;
    if(person.trip!=='lift'){
      gravityStep(person,dt);
      person.level=stageAt(person.y+1.35);
    }
    if(person.trip==='home'&&person.den){
      person.heart=Math.max(0,person.heart-dt);person.hello=Math.max(0,person.hello-dt);
      if(stayHome(person,dt))continue;
    }
    if((person.trip==='home'||person.trip==='arrive') &&
       person.y+1.7>villageFloor(wrapX(Math.floor(person.x+.32)))+.15){
      if(chat?.person===person)chat=null;
      person.trip='run';
      person.returning=true;
      person.path=null;
      person.activity='';
      person.wait=0;
      person.nearby=false;
    }
    person.heart=Math.max(0,person.heart-dt);
    person.wait=Math.max(0,person.wait-dt);
    person.hello=Math.max(0,person.hello-dt);
    if(person.trip==='greet'){
      if(rideTarget!=null || currentFloor()!==person.level){
        person.following=false;person.path=null;
        person.trip='waiting';
        person.met=false;
        person.blocked=null;
        person.nearby=false;
        continue;
      }
      const distance=Math.hypot(nearestX(person.x,player.x)-player.x,person.y-player.y);
      if(distance<=2.3)person.met=true;
      if(distance>6&&!person.met){
        person.trip='waiting';person.nearby=false;person.blocked=null;
        continue;
      }
      // Finish the step before replanning, especially during a hop or ladder climb.
      if(person.following && person.path?.length){
        followTunnel(person,dt);
        continue;
      }
      person.following=false;
      const ready=planRescue(person);
      if(!person.met)continue;
      if(!ready&&!chat&&distance<2.3)clearWay(person,dt);
      else person.stuck=0;
      if(!ready || chat || distance>5.5){
        if(distance>1.02 && (person.grounded||inWater(person)||onLadder(world.tiles,person))){
          const route=rescueRoute(world.tiles,person.x,Math.round(person.y+1.7),water,depthLimit(world),player);
          if(route.path.length){
            person.path=[route.path[0]];
            person.following=true;
            person.wait=0;
            followTunnel(person,dt);
          }
        }
        continue;
      }
      openLiftMath(person);
      return;
    }
    if(person.trip!=='home' && person.trip!=='waiting'){
      returnToCottage(person,dt);
      continue;
    }
    const home=person.trip==='home';

    const distance=Math.hypot(nearestX(person.x,player.x)-player.x,person.y-player.y);
    const sameFloor=rideTarget==null && currentFloor()===(home?0:person.level);
    if(!sameFloor || distance>5)person.nearby=false;
    if(!home && sameFloor && distance<=4.6 && !person.nearby && !chat){
      talk(person);
      continue;
    }
    if(home && sameFloor && distance<=2.2 && !person.nearby){
      person.nearby=true;
      person.hello=person.wait=person.heart=2;

    }
    if(home && person.key==='daddyFound'){
      person.songIn=(person.songIn??4)-dt;
      if(person.songIn<=0 && distance<9 && !weather.raining){
        person.songIn=24;
        person.activity='music';
        person.wait=2;
        playPlucks([196,293.66,392,493.88,392,329.63,293.66],.18,.84,.048);
      }
    }
    if(home&&villageJob(person,dt))continue;
    const plot=home?plotSpot(person):null;
    if(plot!=null&&!(weather.raining&&shelters.length)&&Math.abs(person.x-plot)>1.3){
      person.wait=0;
      if(walkVillage(person,plot,dt)){person.stuck=0;continue;}
      openWay(person,Math.sign(plot-person.x));
      if((person.stuck=(person.stuck||0)+dt)>5){
        person.stuck=0;burst(nearestX(person.x,camera.x),person.y,person.color);
        person.x=plot;person.y=SURFACE-1.7;person.vy=0;
        burst(nearestX(plot,camera.x),person.y,person.color);
      }
      continue;
    }
    if(home && weather.raining && (shelters.length||plot==null)){
      const slot=parents.indexOf(person);
      // Friends shelter from the rain in rooms Eleanor has built on the hill.
      const target=(shelters.length?shelters[slot%shelters.length]:32+slot+(slot>=9?1:0))+.16;
      person.wait=0;
      if(walkVillage(person,target,dt)){
        if(Math.abs(person.x-target)<.1)person.wait=.2;
        continue;
      }
    }else if(home && plot==null && (person.x<31 || person.x>45 || Math.abs(person.x-cottageSpot(person))>7)){
      if(Math.abs(person.x-cottageSpot(person))>1 && walkVillage(person,cottageSpot(person),dt))continue;
    }
    if(home && plot==null && person.key==='graceFound' && !weather.raining && person.wait<=0){
      const flowers=world.tiles[COTTAGE-1];
      const patch=flowers.findIndex((id,x)=>x>=32&&x<=40&&['plant','bud','bloom'].includes(id));
      if(patch>=0 && Math.abs(person.x-patch-.16)>.3 && walkVillage(person,patch+.16,dt))continue;
    }
    if(home && person.key==='banjoFound' && person.grounded && Math.abs(person.y+1.25-world.ball.y)<.8){
      const dx=nearestX(world.ball.x,person.x)-person.x-.32;
      if(Math.abs(dx)<.85 && motion.cooldown<=0){
        motion.vx=5.8*(Math.sign(dx)||1);motion.vy=-5;
        motion.cooldown=1.2;person.heart=.75;
      }else if(Math.abs(dx)<5 && Math.abs(dx)>.75){
        const nx=person.x+Math.sign(dx)*dt*3.8;
        if(!overlapsSolid(world.tiles,nx,person.y) && overlapsSolid(world.tiles,nx,person.y+.1)){
          person.x=nx;person.direction=Math.sign(dx);continue;
        }
      }
    }
    const floor=villageFloor(Math.floor(person.x+.32));
    if(!home||person.wait>0||!person.grounded||Math.abs(person.y-(floor-1.7))>.05)continue;
    person.activity='';
    if(world.night&&distance>2.4){person.activity='sleep';person.wait=1;continue;}
    person.socialIn=(person.socialIn??5+Math.random()*8)-dt;
    if(person.socialIn<=0){
      person.socialIn=12+Math.random()*8;
      const pal=parents.find(p=>p!==person&&p.trip==='home'&&!p.job&&p.wait<=0&&Math.abs(p.x-person.x)<2.4&&Math.abs(p.y-person.y)<.2);
      if(pal){
        for(const [a,b] of [[person,pal],[pal,person]]){a.direction=Math.sign(b.x-a.x)||1;a.activity='wave';a.wait=2.4;a.heart=1.2;}
        continue;
      }
    }
    // A lit bedside draws visitors along a walkable stretch of the village.
    const beds=world.tiles[floor-1];
    const homeX=plot??cottageSpot(person);
    const bed=beds.findIndex((id,x)=>id==='bed' && Math.abs(x-homeX)<=5 &&
      world.tiles.slice(floor-5,floor).some(row=>row.slice(x-3,x+4).some(isLight)));
    if(bed>=0 && Math.abs(person.x-bed)>.5)person.direction=Math.sign(bed-person.x);
    const next=person.x+person.direction*dt*1.15;
    const column=Math.floor(next+.32);
    if((bed<0?Math.abs(next-homeX)>1.05:Math.abs(next-homeX)>6) || plot==null&&(column<24 || column>56) ||
       overlapsSolid(world.tiles,next,person.y)||!solid(world.tiles[floor][column])){
      person.direction*=-1;
      person.wait=.6;
      continue;
    }
    person.x=next;
    person.walk+=dt;
    person.projectIn-=dt;
    if(person.projectIn<=0 && distance<12 && familyProject(person,column,floor))continue;
    if(person.key==='mommyFound' && person.projectIn<=0){
      person.projectIn=9;
      const x=world.tiles[floor-1].findIndex((id,x)=>Math.abs(column-x)<=2 && (id==='plant'||id==='bud'));
      if(x>=0){
        const row=world.tiles[floor-1];
        row[x]=row[x]==='plant'?'bud':'bloom';
        if(row[x]==='bloom')bloomReward(x,floor-1);
        person.activity='water';person.wait=1.3;
        burst(x,floor-1,'#91ecff');markDirty();continue;
      }
    }
    const item=world.tiles[floor-1][column];
    if(person.walk>1 && (['plant','bud','bloom'].includes(item)||item==='bed'||person.walk>5)){
      person.activity=['plant','bud','bloom'].includes(item)?'water':item==='bed'?'tidy':'wave';
      person.wait=2;
      person.walk=0;
      if(person.key==='gramaFound')person.activity='bake';
      if(person.key==='sumiFound')person.activity='paint';
      if(person.key==='piperFound')person.activity='flower';
      if(person.activity==='wave' && distance<4) person.heart=1.5;
    }
  }
}

const banjoInk={k:'#201d32',b:'#39344d',t:'#dd9149',w:'#fff6df',g:'#ffcd46',p:'#f75498'};
const banjoPixels=[
 '..................kkkkkk',
 '.................kbbkkwwk',
 '................kbbkkktwwk',
 '................kbkkkwkkttkk',
 '................kbkkkttwwwwwkk',
 '................kbkkktttwwwkk',
 '................kkbkkwwwkkk',
 '.................kbkkwwk',
 '.................kkkwwk',
 '................kpppgwk',
 '...kkkkkkkkkkkkkkbkwgwk',
 '..kbbkkkkkkkkkkkkkkwwk',
 '.kbkkkkkkkkkkkkkkkwwwk',
 '.kkkttkkkbbbkkkkktwwk',
 '.kktttkk....kkkktwwwk',
 '..kttk.......kktwwwk',
 '...kk.........kkwwk'
];
function drawGrace(person,time){
  const moving=!reducedMotion && !person.wait && person.grounded &&
    (person.following||['run','arrive','home'].includes(person.trip));
  const hop=moving?Math.max(0,Math.sin(time/85)):0;
  const twitch=!reducedMotion && time%2900<350?Math.sin(time%2900*Math.PI/350):0;
  ctx.scale(person.direction/16,1/16);
  ctx.translate(0,-Math.round(hop*4));
  ctx.save();
  ctx.translate(0,-18);
  ctx.rotate(.14*twitch-.09*hop);
  stamp('grace-ears',graceEars,graceInk,-8,-7,1);
  ctx.restore();
  oval(-5,-4,3,3,graceInk.k);
  oval(-5,-4,2.4,2.4,graceInk.w);
  oval(0,-6,5.6,6,graceInk.k);
  oval(0,-6,4.8,5.6,graceInk.w);
  for(const side of [-1,1]){
    const x=side*(3+hop);
    oval(x,-1.6,2.8,1.6,graceInk.k);
    oval(x,-1.6,2.2,1.1,graceInk.s);
    oval(side*4,-5,1.5,1.6,graceInk.s);
  }
  stamp('grace-face',graceFace,graceInk,-8,-18,1);
  if(person.trip!=='lift'&&submerged(person.x+.32,person.y+.86-hop*.25)){
    diveSuit(0,-5,.8,'#ff87de');
    diveMask(0,-13.5,1);
  }
  if(person.heart)star(0,-30,4,'#ffb6dc');
  else if(!world.graceFound)star(0,-30,3,'#ffe373');
}
function drawBanjo(person,time){
  const wag=reducedMotion?0:Math.sin(time/(person.heart?65:185));
  const trot=(person.following||world.banjoFound)&&person.trip!=='lift'&&!person.wait&&!reducedMotion?Math.sin(time/100):0;
  ctx.scale(person.direction/18,1/18);
  const lift=Math.round(Math.abs(trot));
  for(const side of [-1,1]){
    const step=Math.round(side*trot*3);
    const paw=-1-Math.max(0,Math.round(side*trot*2));
    const ink=side===1?'#ebb276':'#925767';
    pixelLine(-8,-10,-10+step,-6,2,ink);
    pixelLine(-10+step,-6,-9+step,paw,2,ink);
    pixelLine(5,-10,5-step,paw,2,ink);
    for(const x of [-9+step,5-step])rect(x-1,paw-1,4,2,'#fff6df');
  }
  pixelLine(-9,-14,-15,-11+wag,2,'#282337');
  pixelLine(-15,-11+wag,-19,-8+wag*3,2,'#282337');
  pixelLine(-19,-8+wag*3,-22,-10+wag*4,2,'#fff6df');
  stamp('banjo',banjoPixels,banjoInk,-12,-25-lift,1);
  if(person.trip!=='lift'&&submerged(person.x+.32,person.y+.5)){
    diveSuit(0,-11-lift,.95,'#ff9045');
    oval(10,-21.5-lift,3.2,2.4,'#40dfff80');
    ctx.strokeStyle='#71fbff';ctx.lineWidth=.8;ctx.stroke();
  }
  if(person.heart)star(0,-30,5,'#ffb6dc');
  else if(!world.banjoFound)star(0,-30,4,'#ffe373');
}
function drawIvey(person,time){
  const wet=submerged(person.x+.32,person.y+.86);
  const moving=(person.following||world.miloFound)&&person.trip!=='lift'&&!person.wait&&!reducedMotion;
  const sway=reducedMotion?0:Math.sin(time/(moving?90:420));
  ctx.scale(person.direction/16,1/16);
  if(wet&&!reducedMotion)ctx.translate(0,-2+Math.sin(time/380)*1.5);
  // Tail, feet and body
  pixelLine(-4,-5,-10,-4+sway,5,'#d8437f');
  pixelLine(-10,-4+sway,-15,-6+sway*3,3,'#ff9fc4');
  for(const side of [-1,1])oval(side*4+(moving?side*sway:0),-1.3,2.4,1.4,'#e96a9f');
  oval(0,-5.5,5.6,5,'#ff9fc4');
  oval(0,-4.8,3.6,3.6,'#ffd6e5');
  // Feathery gills
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const tx=side*(12.5+(i===1?1.5:0)),ty=-20+i*5+sway*(1-i*.4);
    pixelLine(side*7,-15+i*2,tx,ty,2,'#e2447f');
    oval(tx,ty,1.6,1.6,'#ff7fb0');
  }
  oval(0,-13,9.4,6.8,'#d8437f');
  oval(0,-13,8.7,6.1,'#ffb3d0');
  for(const side of [-1,1]){
    oval(side*5,-13.5,1.2,1.5,'#3b244a');
    oval(side*5-.4,-14,.4,.5,'white');
    oval(side*6.3,-10.9,1.3,.8,'#ff7fb0');
  }
  ctx.strokeStyle='#a8386a';ctx.lineWidth=.8;
  ctx.beginPath();ctx.arc(0,-12.4,3,.25,Math.PI-.25);ctx.stroke();
  if(person.heart)star(0,-28,4,'#ffb6dc');
  else if(!world.miloFound)star(0,-28,3,'#ffe373');
}
function drawHorse(time,direction){
  const trot=time?Math.sin(time/75):0;
  ctx.save();
  ctx.scale(direction,1);
  for(const [x,phase] of [[-.4,1],[-.26,-1],[.24,1],[.38,-1]]){
    const foot=x+phase*trot*.1;
    ctx.strokeStyle=phase>0?'#7b4527':'#9a5b34';ctx.lineWidth=.12;
    ctx.beginPath();ctx.moveTo(x,-.5);ctx.lineTo(foot,-.08);ctx.stroke();
    rect(foot-.07,-.1,.15,.1,'#3f2430');
  }
  ctx.strokeStyle='#4c2a24';ctx.lineWidth=.13;
  ctx.beginPath();ctx.moveTo(-.52,-.76);ctx.quadraticCurveTo(-.82,-.7,-.76+trot*.05,-.3);ctx.stroke();
  oval(0,-.64,.58,.25,'#9a5b34');
  ctx.strokeStyle='#9a5b34';ctx.lineWidth=.26;
  ctx.beginPath();ctx.moveTo(.42,-.7);ctx.lineTo(.66,-1.08);ctx.stroke();
  ctx.strokeStyle='#4c2a24';ctx.lineWidth=.1;
  ctx.beginPath();ctx.moveTo(.32,-.86);ctx.lineTo(.55,-1.26);ctx.stroke();
  oval(.78,-1.1,.23,.14,'#9a5b34');
  oval(.92,-1.06,.11,.1,'#d9a679');
  rect(.58,-1.36,.08,.17,'#9a5b34');
  oval(.74,-1.15,.035,.045,'#2b1a26');
  rect(-.2,-.9,.4,.16,'#bd86ff');
  ctx.restore();
}
function drawGreetings(ox,oy,s){
  const yay=$('cheer');
  yay.hidden=!cheerTime||!!chat||rideTarget!=null||!$('toybox').hidden;
  if(!yay.hidden){
    yay.style.left=Math.max(90,Math.min(screenW-90,ox+(player.x+.32)*s))+'px';
    yay.style.top=Math.max(66,oy+player.y*s-Math.max(36,s*1.25))+'px';
  }
  const bubble=$('dialogue');
  bubble.hidden=!chat||rideTarget!=null||!$('toybox').hidden;
  if(!bubble.hidden){
    const {person,age,home}=chat;
    const reply=age>=2.8,who=reply?player:person;
    const b=person.blocked;
    const message=home?(reply?'Thanks for helping me!':advice[giftItems(person.key)[0]]):
      !reply?greetings[person.key]:b?.ladder?'I can build you a ladder!':
      b?.build?'I can build a bridge!':b?'I will dig a path for you!':'Come with me to the lift!';
    const name=reply?'Eleanor':person.name;
    if($('speaker').textContent!==name||$('words').textContent!==message){
      $('speaker-face').innerHTML=faceIcon(reply?null:person);
      $('speaker').textContent=name;
      $('words').textContent=message;
      bubble.dataset.reply=String(reply);
      if(!reducedMotion)bubble.animate?.([{opacity:0,marginTop:'7px'},{opacity:1,marginTop:'0px'}],180);
    }
    const cx=ox+nearestX(who.x+.32,camera.x)*s;
    const half=Math.min(132,screenW*.36);
    const center=Math.max(half+6,Math.min(screenW-half-6,cx));
    bubble.style.left=center+'px';
    bubble.style.top=Math.max((bubble.offsetHeight||116)+10,oy+(who.y-.52)*s)+'px';
    bubble.style.setProperty?.('--tail',Math.max(14,Math.min(half*2-14,half+cx-center))+'px');
    return;
  }
  if(rideTarget!=null)return;
  for(const person of parents){
    if(cheerTime||!person.hello||!person.nearby)continue;
    const dog=person.key==='banjoFound';
    const u=Math.min(1.5,Math.max(.82,s/36));
    ctx.save();
    ctx.translate(ox+(nearestX(person.x,camera.x)+.32)*s,oy+(person.y-.84)*s);
    ctx.scale(u,u);
    if(!reducedMotion)ctx.globalAlpha=Math.min(1,person.hello*4,(2-person.hello)*10);
    const w=dog?44:29;
    for(const [pad,color] of [[3,'#572865'],[0,'#fff8dc']]){
      rect(-w-pad,-36-pad,2*(w+pad),30+2*pad,color);
      rect(-w+5-pad,-41-pad,2*(w+pad-5),40+2*pad,color);
      rect(-5-pad,-3,10+pad*2,8+pad,color);
      rect(-2-pad,4,4+pad*2,5+pad,color);
    }
    pixelText(rect,dog?'WOOF!':'HI!',0,-29,dog?4:5,'#07060d');
    ctx.restore();
  }
}
function drawApron(){
  for(const sign of [-1,1])rect(sign*.15-.03,-1.065,.06,.23,'#fff7d9');
  rect(-.19,-.94,.38,.26,'#fff9de');
  rect(-.26,-.72,.52,.28,'#fff9de');
  rect(-.32,-.48,.64,.075,'#ffd681');
  rect(-.33,-.77,.66,.065,'#feac43');
  rect(-.14,-.66,.28,.15,'#ff94ac');
  rect(-.14,-.66,.28,.04,'#ec4977');
  for(const side of [-1,1])rect(side*.047-.042,-.90,.084,.083,'#ec4977');
  rect(-.05,-.84,.1,.075,'#ec4977');
}
function drawGuitar(wave,waving){
  ctx.save();
  ctx.translate(-.12,-.61);
  ctx.rotate(-.39+.03*wave);
  ctx.scale(.041,.041);
  // Swept fins, offset headstock and twin pickups.
  const shape=[[-13,-7],[2,-5],[7,-2],[5,1],[8,6],[-5,4],[-15,8],[-9,1]];
  ctx.beginPath();
  for(const [i,p] of shape.entries())if(i)ctx.lineTo(...p);else ctx.moveTo(...p);
  ctx.closePath();ctx.lineWidth=1.7;ctx.strokeStyle='#391946';ctx.stroke();
  ctx.fillStyle='#ff604c';ctx.fill();
  rect(-7,-3,11,6,'#fff1b9');
  rect(3,-1.4,15,2.8,'#422346');
  for(let i=5;i<18;i+=2)rect(i,-1.25,.35,2.5,'#ffc670');
  rect(17,-1.4,5,2.8,'#ff7243');rect(20,-2.5,4,2.5,'#fb4f52');
  for(let i=18;i<24;i+=2)rect(i,-2.6,1,1,'#ffe478');
  for(const i of [-5,1])rect(i,-2,1.5,4,'#482550');
  for(const j of [-.6,.6])rect(-7,j,27,.32,'#fff9d4');
  oval(-3,1+wave*1.6,2,1.8,'#ffd2ae');
  if(!waving)oval(12,.8,1.8,1.7,'#ffd2ae');
  ctx.restore();
}
function drawDiscoveries(ox,oy,s,time){
  const ball=world.ball;
  ctx.save();
  ctx.translate(ox+nearestX(ball.x,camera.x)*s,oy+ball.y*s);
  if(motion.charged){
    oval(0,0,.48*s,.48*s,'#ffed854d');
    ctx.beginPath();ctx.arc(0,0,.39*s,0,Math.PI*2);
    ctx.strokeStyle='#fff4a4';ctx.lineWidth=Math.max(1,s*.04);ctx.stroke();
  }
  ctx.rotate(motion.angle);
  for(let i=0;i<6;i++){
    ctx.fillStyle=['#ff78b9','#ffdc60','#63ccff'][i%3];
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.arc(0,0,.36*s,i*Math.PI/3,(i+1)*Math.PI/3+.01);
    ctx.fill();
  }
  oval(0,0,.09*s,.09*s,'#fffafa');
  ctx.beginPath();
  ctx.arc(0,0,.36*s,0,Math.PI*2);
  ctx.strokeStyle='#fff5df';
  ctx.lineWidth=s*.045;
  ctx.stroke();
  ctx.restore();

  for(const person of parents){
    if(person.trip==='waiting' && person.floor>depthLimit(world))continue;
    if(person.blocked && person.level===currentFloor()){
      const {x,y}=person.blocked;
      const bx=Math.max(4,Math.min(screenW-s-4,ox+nearestX(x,camera.x)*s)),by=oy+y*s;
      ctx.strokeStyle='#ffdf65';
      ctx.lineWidth=3;
      ctx.strokeRect(bx+2,by+2,s-4,s-4);
      ctx.save();
      ctx.translate(bx+s*.5,by+s*.5);
      if(person.blocked.ladder){
        for(const side of [-1,1])rect(side*s*.24-s*.05,-s*.41,s*.1,s*.82,'#ffa64b');
        for(const rung of [-1,0,1])rect(-s*.25,rung*s*.26-s*.04,s*.5,s*.08,'#fff2ae');
      }else if(person.blocked.build){
        rect(-s*.37,-s*.28,s*.74,s*.56,'#ed74b0');
        rect(-s*.37,-1,s*.74,2,'#fff3dc');
        rect(-s*.13,-s*.28,2,s*.28,'#fff3dc');
        rect(s*.13,0,2,s*.28,'#fff3dc');
      }else{
        ctx.rotate(reducedMotion?0:Math.sin(time/170)*.4);
        pixelLine(-s*.19,s*.24,s*.18,-s*.15,4,'#ffe087');
        pixelLine(0,-s*.31,s*.32,0,6,'#f4ffff');
      }
      ctx.restore();
    }
    if(person.trip==='lift')magicLift(ox+nearestX(liftColumn,camera.x)*s,oy+person.y*s,s,time,true);
    ctx.save();
    ctx.translate(ox+(nearestX(person.x,camera.x)+.32)*s,oy+(person.y+1.7)*s);
    ctx.scale(s,s);
    const cheering=cheerTime>0 && person.cheerDelay!=null && person.trip==='home';
    if(cheering&&!reducedMotion){
      const beat=(2.2-cheerTime-person.cheerDelay)/.48;
      if(beat>0 && beat<3){
        const t=beat%1;
        ctx.translate(0,-1.36*t*(1-t));
        ctx.rotate(.065*Math.sin(beat*Math.PI*2));
      }
    }
    if(person.key==='graceFound'){drawGrace(person,time);ctx.restore();continue;}
    if(person.key==='banjoFound'){drawBanjo(person,time);ctx.restore();continue;}
    if(person.key==='miloFound'){drawIvey(person,time);ctx.restore();continue;}
    const santa=person.key==='dadaFound',skin=santa?santaSkin:'#ffd2ae';
    const diving=person.trip!=='lift'&&submerged(person.x+.32,person.y+.28);
    const mom=person.key==='mommyFound';
    const hair=person.hair;
    const runningHome=person.following||person.trip==='run'||person.trip==='arrive';
    const moving=(person.following||world[person.key])&&!person.wait&&!reducedMotion&&person.trip!=='lift';
    const climbing=(person.following||person.trip==='run') && onLadder(world.tiles,person) && Math.abs((person.path?.[0]?.y??person.y)-person.y)>.04;
    const step=moving&&!climbing?(runningHome?.17:.07)*Math.sin(time/(runningHome?68:110)):0;
    if(runningHome){
      ctx.translate(0,-Math.abs(step)*.65);
      ctx.scale(person.direction,1);
      ctx.rotate(.06);
    }
    const wave=reducedMotion?0:Math.sin(time/160);
    const riding=person.key==='sumiFound'&&!climbing;
    if(riding){
      drawHorse(moving?time:0,runningHome?1:person.direction);
      ctx.translate(0,-.5);
      ctx.scale(.84,.84);
    }
    for(const side of [-1,1]){
      const foot=climbing&&!reducedMotion?ladderGrip(person.y+1.7,-.21,side):side*step;
      rect(side*(.15+(runningHome&&!riding?step:0))-.09,-.52,.18,riding?.3:Math.max(.07,.52+foot),santa?'#7d2430':'#46408a');
    }
    rect(-.33,-1.12,.66,.72,person.color);
    if(santa){
      rect(-.35,-.5,.7,.1,'#fffaf2');
      rect(-.33,-.72,.66,.1,'#3a2230');
      rect(-.09,-.74,.18,.14,'#ffcf53');
    }
    oval(0,-1.45,.45,.44,hair);
    if(mom||person.key==='gramaFound')oval(-.28,-1.8,.2,.2,hair);
    if(person.key==='piperFound')for(const side of [-1,1])oval(side*.42,-1.55,.2,.27,hair);
    oval(0,-1.4,.37,.34,skin);
    if(santa)oval(0,-1.13,.33,.24,'#fffaf2');
    for(const side of [-1,1]){
      oval(side*.16,-1.42,.055,.077,'#3b244a');
      oval(side*.16-.015,-1.445,.018,.023,'white');
      oval(side*.26,-1.28,.06,.035,'#ff969b');
    }
    if(person.key==='gramaFound'||person.key==='dadaFound'){
      ctx.strokeStyle='#71427a';ctx.lineWidth=.032;
      for(const side of [-1,1]){ctx.beginPath();ctx.arc(side*.16,-1.42,.133,0,Math.PI*2);ctx.stroke();}
      if(person.key==='dadaFound')oval(0,-1.29,.14,.045,hair);
    }
    ctx.strokeStyle=santa?'#8d3654':hair;
    ctx.lineWidth=.03;
    ctx.beginPath();
    ctx.arc(0,santa?-1.23:-1.29,.08,0,Math.PI);
    ctx.stroke();
    if(person.key==='daddyFound'||person.key==='dadaFound')rect(-.14,-1.34,.28,.045,hair);
    if(santa){
      ctx.fillStyle='#d8343f';
      ctx.beginPath();ctx.moveTo(-.4,-1.62);ctx.quadraticCurveTo(-.2,-2.12,.2,-2.05);ctx.quadraticCurveTo(.46,-2,.52,-1.72);ctx.lineTo(.38,-1.62);ctx.fill();
      rect(-.45,-1.72,.9,.14,'#fffaf2');
      oval(.53,-1.68,.1,.1,'#fffaf2');
    }
    if(cheering){
      oval(0,-1.25,.085,.069,'#8d3654');
      for(const side of [-1,1]){
        const lift=-1.32+wave*.1;
        ctx.strokeStyle=person.color;ctx.lineWidth=.14;
        ctx.beginPath();ctx.moveTo(side*.23,-.97);ctx.lineTo(side*.55,lift);ctx.stroke();
        oval(side*.56,lift,.1,.11,skin);
      }
    }else oval(-.36,-.78,.09,.16,skin);
    const waving=person.heart || person.activity==='wave';
    if(!cheering)oval(waving?.47:.36,waving?-1.2+wave*.12:-.78,.1,.16,skin);
    if(climbing){
      for(const side of [-1,1]){
        const grip=reducedMotion?-1:ladderGrip(person.y+1.7,-1,-side);
        const foot=reducedMotion?-.1:ladderGrip(person.y+1.7,-.21,side);
        rect(side*.38-.07,Math.min(grip,-.8),.14,Math.abs(grip+.8)+.03,person.color);
        oval(side*.38,grip,.1,.09,'#ffdcba');
        rect(side*.18-.1,foot-.09,.21,.1,'#522949');
      }
    }
    if(diving){
      diveSuit(0,-.77,.073,person.color);
      diveMask(0,-1.42,.059);
    }else if(mom)drawApron();
    if(!diving && person.key==='daddyFound'){
      drawGuitar(wave,waving);
      if(person.activity==='music' && person.wait>0){
        for(let i=0;i<2;i++){
          const rise=reducedMotion?.5:(time/1150+i*.5)%1;
          const x=.5+rise*.4,y=-1-rise;
          const ink=i?'#ffe477':'#fd94cb';
          oval(x,y,.09,.064,ink);rect(x+.05,y-.29,.04,.29,ink);rect(x+.05,y-.29,.15,.06,ink);
        }
      }
    }
    if(person.activity==='water'){
      rect(.25,-.86,.35,.25,'#76dfff');
      for(let i=0;i<3;i++) oval(.6+i*.08,-.55+((reducedMotion?0:time/750)+i/3)%1*.5,.04,.06,'#80eaff');
    }
    if(person.activity==='build'){
      ctx.save();
      ctx.translate(person.direction*.45,-.84);
      ctx.rotate(person.direction*(.55+wave*.45));
      rect(-.045,-.48,.09,.52,'#ac6346');
      rect(-.21,-.53,.42,.17,'#ffcf53');
      ctx.restore();
    }
    if(person.activity==='bake'){
      oval(.3,-.72,.37,.17,'#e8a744');
      for(let n=0;n<3;n++)rect(.09+n*.16,-.86,.07,.14,'#ffe6ad');
    }
    if(person.activity==='paint'){
      oval(.33,-.72,.28,.19,'#fff1cd');
      for(let n=0;n<3;n++)oval(.17+n*.15,-.72,.06,.06,paints[n+1]);
    }
    if(person.activity==='flower'){
      rect(.35,-1,.05,.47,'#61b555');star(.38,-1,.22,'#ff7ac2');
    }
    if(person.activity==='tidy') star(.44,-.54,.19+wave*.04,'#fff79b');
    if(person.heart)star(0,-2.24,.27,'#ffb6dc');
    else if(!world[person.key]) star(0,-2.22,.19,'#ffe373');
    ctx.restore();
  }
  for(const person of parents){
    const x=ox+(nearestX(person.x,camera.x)+.32)*s,y=oy+person.y*s;
    if(person.job&&!person.job.laying){
      const bob=reducedMotion?0:Math.abs(Math.sin(time/110))*s*.05;
      ctx.save();ctx.translate(x-s*.3,y-s*.92-bob);block(person.job.id,0,0,s*.6);ctx.restore();
    }else if(person.activity==='sleep'&&person.wait>0)for(let i=0;i<2;i++){
      const rise=reducedMotion?i*.5:(time/2600+i*.5)%1;
      ctx.globalAlpha=1-rise;pixelText(rect,'Z',x+s*(.35+rise*.3),y-s*(.2+rise*.8),s*(.05+.02*i),'#d9ccff');ctx.globalAlpha=1;
    }
  }
}

function inWater(actor,exact=actor===player){
  const x=wrapX(Math.floor(actor.x+.32));
  const y=Math.floor(actor.y+1.35);
  // Eleanor meets the water at the level that is drawn, not at the edge of a tile.
  const level=exact?surfaceAt(x,actor.y+1.35):null;
  if(level!=null)return actor.y+1.35>=level && !solid(world.tiles[y]?.[x]);
  return water.has(y*WIDTH+x) && !solid(world.tiles[y]?.[x]);
}

let swimPhase=0,swimMoving=false,washed=0;
// Push into an open pipe and Eleanor zips through to the other end. She is
// placed at the exit straight away, so a save can never leave her in a pipe.
let pipeRide=null,pipeRest=0;
function standAt(mouth){
  const x=mouth.x+.18;
  for(const y of [mouth.y-.7,mouth.y,mouth.y-.35]){
    if(y>=0&&y<=depthLimit(world)-1.7&&!overlapsSolid(world.tiles,x,y))return {x,y};
  }
  return null;
}
function enterPipe(horizontal,vertical){
  if(pipeRest>0||onBike())return false;
  const col=Math.floor(player.x+.32),tries=[];
  if(horizontal&&(horizontal>0?player.x+.63>col+.74:player.x+.02<col+.26)){
    for(let y=Math.floor(player.y+.1);y<=Math.floor(player.y+1.6);y++)tries.push([col+horizontal,y,[-horizontal,0]]);
  }
  if(vertical>0)tries.push([col,Math.floor(player.y+1.8),[0,-1]]);
  if(vertical<0)tries.push([col,Math.floor(player.y-.12),[0,1]]);
  for(const [x,y,from] of tries){
    if(world.tiles[y]?.[wrapX(x)]!=='pipe'||!pipeMouths(world.tiles,wrapX(x),y).some(([a,b])=>a===from[0]&&b===from[1]))continue;
    let gear=false,room=false;
    const path=pipeRoute(world.tiles,x,y,from,m=>{
      if(m.y>=depthLimit(world))return false;
      if(!world.hasScuba&&m.y>=liftStops[oceanLevel-1]){gear=true;return false;}
      if(standAt(m))return true;
      room=true;
      return false;
    });
    if(!path){
      if(clueTime<=0&&(gear||room))showClue(gear?'This pipe goes to the ocean. Find the scuba gear first!':'This pipe needs more room at the other end.',4);
      continue;
    }
    pipeRide={path,d:0};
    glitch(.4);
    Object.assign(player,standAt(path.at(-1)),{vx:0,vy:0,grounded:false,climbing:false});
    dingDing=createCompanion(player,world.tiles,litForFox);
    playPlucks([392,330,262,196],.05,.3,.05);
    return true;
  }
  return false;
}
function pipeSpot(d){
  const {path}=pipeRide,p=Math.max(0,Math.min(path.length-1,d)),i=Math.min(path.length-2,Math.floor(p)),f=p-i;
  return {x:path[i].x+.5+(path[i+1].x-path[i].x)*f,y:path[i].y+.5+(path[i+1].y-path[i].y)*f,dir:path[i+1].x-path[i].x};
}
function advancePipe(dt){
  pipeRide.d+=dt*9;
  facing=pipeSpot(pipeRide.d).dir||facing;
  follow=true;
  if(pipeRide.d<pipeRide.path.length-1)return;
  pipeRide=null;
  glitch(.3);
  pipeRest=.4;
  playPlucks([262,392,523],.05,.3,.05);
  burst(player.x-.18,player.y+.4,'#8eeaff');
}
function drawPipeRide(ox,oy,s,time){
  const small=(spot,paint)=>{
    ctx.save();
    ctx.translate(ox+spot.x*s,oy+spot.y*s);
    ctx.scale(.5,.5);
    paint();
    ctx.restore();
  };
  if(pipeRide.d>1.1)small(pipeSpot(pipeRide.d-1.1),()=>foxSprite(-.32*s,-1.2*s,s,time));
  small(pipeSpot(pipeRide.d),()=>ellieSprite(-.32*s,-.9*s,s,time));
}
const floatDepth=.95;
// How hard to leap from the water to land on the edge beside her, up to three blocks up.
function rimLeap(horizontal){
  if(!horizontal)return 7;
  const x=player.x+horizontal*.4;
  for(let row=Math.floor(player.y+1.7);row>=Math.floor(player.y-1.2);row--){
    const top=row-1.7;
    if(top>=player.y)continue;
    if(overlapsSolid(world.tiles,player.x,top))return 7;
    if(!overlapsSolid(world.tiles,x,top))return Math.max(7,Math.sqrt(2*gravity*(player.y-top+.35)));
  }
  return 7;
}
function swim(dt,horizontal,vertical,manual){
  if(vertical>0 && !world.hasScuba){
    // Without the gear Eleanor floats, and can only swim along the top.
    vertical=0;
    if(clueTime<=0)showClue(world.hearts>=oceanLevel-1?'Find the scuba gear on Level 4 to dive!':'Eleanor floats! Scuba gear waits on Level 4.',4);
  }
  const speed=3.7/Math.max(1,Math.hypot(horizontal,vertical));
  const k=Math.floor(player.y+1.35)*WIDTH+wrapX(Math.floor(player.x+.32));
  const shaft=k%WIDTH===liftColumn;
  const push=shaft?{x:0,y:0,surge:0}:waterPush(k,{current,basins:springBasins,water,sideFlow,dripping});
  // Eleanor rests with her shoulders at the waterline, wherever that is.
  const level=surfaceAt(player.x+.32,player.y+1.35),rest=level==null?null:level-floatDepth-player.y;
  const lift=shaft||push.y?0:rest==null||vertical?waterLift(water,k):Math.max(-2.6,Math.min(2.2,rest*6));
  washed=Math.max(0,washed-dt);
  if(push.surge>3){
    if(!washed){
      glitch(.45);
      showClue('Whoosh! Hold on!',2.5);
      burst(player.x,player.y+1,'#8eeaff');
      playPlucks([330,262,196],.07,.35,.04);
    }
    washed=3;
  }
  // Strokes build up, and Eleanor glides on when she stops paddling.
  if(!wasSwimming)glide=horizontal*speed;
  glide+=(horizontal*speed-glide)*Math.min(1,dt*(horizontal?10:3.2));
  if(Math.abs(glide)<.05)glide=0;
  player.vx=glide+push.x;
  player.vy=(vertical?vertical*speed+(vertical<0?lift*.6:0):lift)+push.y;
  player.grounded=false;
  let striking=false;
  const x=player.x+player.vx*dt;
  if(manual && horizontal)breakInto(x,player.y);
  if(!overlapsSolid(world.tiles,x,player.y)) player.x=x;
  else if(!horizontal)glide=0;
  else if(manual && !vertical){
    // Hold depth while striking a rock so buoyancy can't interrupt the second hit.
    const col=wrapX(Math.floor(x+(horizontal>0?.63:.02)));
    for(let row=Math.floor(player.y+.02);row<=Math.floor(player.y+1.68);row++){
      if(damage.has(row*WIDTH+col)){player.vy=0;striking=true;break;}
    }
  }
  // Swimming against a low rim climbs out of the water onto it.
  if(horizontal && !vertical && !striking && overlapsSolid(world.tiles,x,player.y) &&
      !inWater({...player,y:player.y-1.35},true) && !overlapsSolid(world.tiles,player.x,player.y-1.35)){
    const leap=rimLeap(horizontal);
    if(leap>7||!overlapsSolid(world.tiles,x,player.y-1.35))player.vy=-leap;
  }
  const y=Math.max(0,Math.min(depthLimit(world)-1.7,player.y+player.vy*dt));
  if(manual && vertical && y!==player.y)breakInto(player.x,y);
  if(vertical>0 && y===player.y && y>=depthLimit(world)-1.7)gateFlash=1.5;
  if(!overlapsSolid(world.tiles,player.x,y)) player.y=y;
  // Launch out of a pool far enough to land on its rim.
  if(vertical<0 && !inWater(player))player.vy=-rimLeap(horizontal);
  // Flood the tile just entered without waiting for the slower flow tick.
  const col=wrapX(Math.floor(player.x+.32)),row=Math.floor(player.y+1.35);
  if(waterOpen(col,row))water.add(row*WIDTH+col);
}

// Collision hits are timed in simulation seconds, independent of frame rate.
// Each tile keeps its cracks until it is removed, replaced or the world reloads.
// The two original stone courses form one breakable cottage floor.
function cottageTile(x,y){
  if(sandbox)return false;
  x=wrapX(x);
  return (y===COTTAGE||y===SURFACE) && x>=31 && x<=45 && x!==liftColumn &&
    world.tiles[y][x]==='stone' && !world.built[y*WIDTH+x];
}
function strikeBlock(x,y,actor=player,distinctHit=false){
  if(y<0)return; // Clouds never break.
  const key=y*WIDTH+x;
  const hit=damage.get(key);
  const material=world.tiles[y][x];
  const rock=material==='stone';
  if(!world.hasPick && actor===player)return;
  // A sleepy Eleanor needs one more hit for everything.
  const drowsy=actor===player&&sleepy();
  const max=(material==='timber'?2:actor===dingDing&&!rock?3:1)+drowsy;
  if(drowsy&&!drowsyTold){
    drowsyTold=true;
    showClue('Eleanor is sleepy! Digging takes more hits until she sleeps.',6);
  }
  if(!distinctHit && hit && max>1 && digTime<hit.next)return;
  const power=1;
  const hp=Math.max(0,Math.min(hit?.hp??max,max)-power);
  if(!hp){
    if(actor===player && cottageTile(x,y)){
      const other=y===COTTAGE?SURFACE:COTTAGE;
      if(cottageTile(x,other)){
        change(x,other,null);
        scatterChips(x+.5,other+.5,'#94e7ed',7);
      }
    }else if(actor===player && material==='stone' && soaked.get(key)===14){
      // Send one impact through the wet seam without triggering a chain.
      const adjacent=[y*WIDTH+wrapX(x-1),y*WIDTH+wrapX(x+1),key+WIDTH,key-WIDTH];
      const extra=adjacent.find(k=>soaked.get(k)===14 && k<depthLimit(world)*WIDTH &&
        world.tiles[Math.floor(k/WIDTH)]?.[k%WIDTH]==='stone' && !world.built[k]);
      if(extra!==undefined){
        const col=extra%WIDTH,row=Math.floor(extra/WIDTH);
        change(col,row,null);
        scatterChips(col+.5,row+.5,'#69eefe',8);
      }
    }
    scatterChips(x+.5,y+.5,material==='stone'?'#c7a3ff':'#ef9cc5',7);
    change(x,y,null);
    burst(nearestX(x,actor.x),y,actor===player?'#f2c5ff':'#ffb8cf');
    return;
  }
  damage.set(key,{hp,max,next:digTime+strikeInterval});
  tapSound(material,hp);
  if(!reducedMotion){
    const impact={x:nearestX(x+.5,actor.x),y:y+.5,age:0};
    if(actor===player)swing=impact;
    for(let i=0;i<3;i++)particles.push({x:impact.x,y:impact.y,
      vx:Math.random()*3-1.5,vy:-1-Math.random()*2,life:.28,color:'#ffe6a8'});
  }
}
function digBelow(nextY){
  // Grounding cancels tiny falls every frame. Probe past the foot inset
  // independently of frame rate, but only move by the real travel distance.
  const probe=Math.min(depthLimit(world)-1.7,Math.max(nextY,player.y+.055));
  const row=Math.floor(probe+1.68);
  for(let x=Math.floor(player.x+.02);x<=Math.floor(player.x+.63);x++){
    if(protectedBlock(world,x,row)){
      feedback={x,y:row,life:.65};
      return;
    }
  }
  breakInto(player.x,nextY,probe);
}
// Recess the beam in the ceiling so every traveler keeps two tiles of clearance.
function braceTunnel(row){
  if(row<=SURFACE)return;
  const roof=world.tiles[row];
  for(const {x,y,old} of stroke){
    if(y!==row+1 || !['stone','dirt','grass'].includes(old) || world.tiles[y][x]!==null)continue;
    if(!['stone','dirt'].includes(roof[x]) || world.built[row*WIDTH+x] || beamSupport(world.tiles,x,row))continue;
    if(roof[wrapX(x-2)]==='timber'||roof[wrapX(x+2)]==='timber')continue;
    change(x,row,'timber');
  }
}
let nudgedAt=-9;
function breakInto(x,y,probe=y){
  if(!overlapsSolid(world.tiles,x,probe))return;
  if(handsFree()){
    // Free hands never break anything. Point out the button that digs.
    if(!reducedMotion && digTime-nudgedAt>1.5){
      nudgedAt=digTime;
      $('dig').animate?.([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],300);
    }
    return;
  }
  if(!world.hasPick){guideToPick();return;}
  if(stroke.length)finishStroke();
  digPassage(world.tiles,x,probe,(col,row)=>strikeBlock(col,row),(col,row)=>protectedBlock(world,col,row));
  if(!stroke.length)return;
  if(x!==player.x && probe===player.y)braceTunnel(Math.floor(probe+.02)-1);
  // Only reserve the opening once every block in the way has broken.
  if(!overlapsSolid(world.tiles,x,probe)){
    player.x=x;
    player.y=y;
  }
  finishStroke(false,true);
}

// Holding up at the bottom of a narrow shaft builds the ladder out of it. Rungs
// come from the bag, then cost stars, and are free when she has neither.
let upHeld=0;
// Climbing ends on something: she pulls herself over the edge onto the next
// brick, or stands on the top rung when there is no brick to step onto.
let vault=null,skyView=0; // 0 stops the view at the roof of the world, 1 lets it rise.
const ladderAt=(x,y)=>world.tiles[y]?.[wrapX(x)]==='ladder';
function ladderTop(col){
  let row=[1.72,1.35,.03].map(d=>Math.floor(player.y+d)).find(y=>ladderAt(col,y));
  if(row===undefined)return null;
  while(ladderAt(col,row-1))row--;
  return row;
}
function findLedge(col,top,side){
  const left=Math.floor(player.x+.32);
  let away=side;
  // The far half of a staircase is not the landing.
  if(ladderAt(col+side,top))away+=side;
  // A brick level with the top rung, or one higher that she can reach.
  for(const row of [top,top-1]){
    const x=left+away+.18,y=row-1.7;
    if(row<2||!solid(world.tiles[row]?.[wrapX(col+away)])||overlapsSolid(world.tiles,x,y)||overlapsSolid(world.tiles,player.x,y))continue;
    return {x,y};
  }
  return null;
}
function startVault(direction){
  if(vault||rideTarget!=null||pipeRide||inWater(player))return false;
  const col=wrapX(Math.floor(player.x+.32));
  if(col===liftColumn||!onLadder(world.tiles,player))return false;
  const top=ladderTop(col),push=Math.sign(player.vx);
  if(top===null||player.y>top-1.7+.34||player.y<top-1.7-.3||direction>0||!(direction<0||push&&player.climbing))return false;
  for(const side of push?[push]:[facing,-facing]){
    const spot=findLedge(col,top,side);
    if(!spot)continue;
    vault={...spot,fromX:player.x,fromY:player.y,age:0,side,time:reducedMotion?.12:.3+.08*Math.max(0,Math.abs(spot.x-player.x)-1)};
    facing=side;
    player.climbing=player.perched=false;
    return true;
  }
  return false;
}
function advanceVault(dt){
  vault.age+=dt;
  const p=Math.min(1,vault.age/vault.time),ease=t=>t*t*(3-2*t);
  // Up first, then across, so she never cuts through the corner.
  player.y=vault.fromY+(vault.y-vault.fromY)*ease(Math.min(1,p/.55));
  player.x=vault.fromX+(vault.x-vault.fromX)*ease(Math.max(0,(p-.4)/.6));
  player.vx=player.vy=0;
  player.grounded=true;
  if(p<1)return;
  player.x=vault.x;player.y=vault.y;
  vault=null;
  scatterChips(player.x+.32,player.y+1.65,'#ffe7b0',4);
  tapSound('wood',1);
}
// Holding jump on a long way down opens a leaf umbrella. Letting go folds it.
const glideSpeed=2.2;
let gliding=false,glideAge=0,glideTold=false,fallen=0;
// Fans make streams of air. An open umbrella rides them, and seeds and petals do too.
let fans=[],wind={cells:new Map(),streams:[]},windClock=0,seedClock=3,windTold=false,lofted=false,foxRide=false,gustClock=1,chimeAt=0;
const chimes=new Map();
const seeds=[],seeded=new Set();
const windAt=(x,y)=>wind.cells.get(Math.floor(y)*WIDTH+wrapX(Math.floor(x)));
// Out on the hill a light breeze changes its mind every half minute or so.
const underSky=(x,y)=>y<SURFACE&&!world.tiles.slice(0,Math.max(0,Math.floor(y))).some(row=>solid(row[wrapX(Math.floor(x))]));
const breeze=()=>(weather.raining?1.5:.8)*Math.sin(weatherClock*.2);
function updateWind(dt){
  if((windClock-=dt)<=0){windClock=.25;wind=planWind(world.tiles,fans,water);}
  if(!windTold&&clueTime<=0&&rideTarget==null&&!gliding&&windAt(player.x+.32,player.y+1.5)?.dy){
    windTold=true;showClue('Hold jump in the wind to fly up!',5);
  }
  if((gustClock-=dt)<=0){gustClock=1.1;meetWind();}
  if((seedClock-=dt)<=0){
    seedClock=5;
    // One flower beside a stream lets a seed go.
    const ready=wind.streams.filter(q=>q.length>2&&Math.abs(nearestX(q.x,player.x)-player.x)<30&&Math.abs(q.y-player.y)<24)
      .flatMap(q=>q.cells.flatMap(k=>[0,-1,1].map(d=>Math.floor(k/WIDTH)*WIDTH+wrapX(k%WIDTH+d)).filter(j=>world.tiles[Math.floor(j/WIDTH)]?.[j%WIDTH]==='bloom').map(()=>k)));
    const k=ready[Math.floor(Math.random()*ready.length)];
    if(k!==undefined&&seeds.length<5)seeds.push({x:k%WIDTH+.5,y:Math.floor(k/WIDTH)+.5,drift:(Math.random()<.5?-1:1)*(.7+Math.random()),out:false,age:0});
  }
  for(const q of seeds){
    q.age+=dt;
    const w=q.out?null:windAt(q.x,q.y);
    if(w){
      const x=q.x+w.dx*3.4*dt,y=q.y+w.dy*3.4*dt;
      if(windAt(x,y)){q.x=wrapX(x);q.y=y;}else q.out=true;
      continue;
    }
    q.out=true;
    const x=q.x+(q.drift+(underSky(q.x,q.y)?breeze():0))*dt,y=q.y+1.4*dt;
    if(!solid(world.tiles[Math.floor(q.y)]?.[wrapX(Math.floor(x))]))q.x=wrapX(x);
    const col=wrapX(Math.floor(q.x)),row=Math.floor(y),k=(row-1)*WIDTH+col;
    if(row>=depthLimit(world)||water.has(row*WIDTH+col))q.age=99;
    else if(solid(world.tiles[row]?.[col])){
      // Each spot is seeded once, so flowers spread without filling the world or paying stars.
      if(!seeded.has(k)&&sprout(col,row-1,k)){seeded.add(k);paidBlooms.add(k);}
      q.age=99;
    }else q.y=y;
  }
  for(let i=seeds.length;i--;)if(seeds[i].age>25)seeds.splice(i,1);
}
// What stands in the wind, or right beside it, joins in: wheels spin and shine,
// glass and lanterns chime like bells, and flowers sway.
function meetWind(){
  const rung=[];
  for(const q of wind.streams)for(const k of q.cells){
    const y=Math.floor(k/WIDTH),x=k-y*WIDTH;
    if(y<0)break;
    for(const [dx,dy] of q.dy?[[0,0],[-1,0],[1,0]]:[[0,0],[0,-1],[0,1]]){
      const c=wrapX(x+dx),r=y+dy,id=world.tiles[r]?.[c],key=r*WIDTH+c;
      if(id==='wheel')rainCharge.set(key,Math.max(3,rainCharge.get(key)||0));
      else if(id==='glass'||isLight(id))rung.push(key);
      else if(isPlant(id)&&flowerBed.has(key))flowerBed.get(key).rustle=1;
    }
  }
  if(!rung.length)return;
  // One bell at a time, higher ones ringing higher, so a tall stack plays a tune.
  const near=[...new Set(rung)].filter(k=>Math.abs(nearestX(k%WIDTH,player.x)-player.x)<13&&Math.abs(Math.floor(k/WIDTH)-player.y)<11).sort((a,b)=>b-a);
  if(!near.length)return;
  const key=near[chimeAt++%near.length],y=Math.floor(key/WIDTH),scale=[523.25,587.33,659.25,783.99,880,1046.5];
  chimes.set(key,sceneTime);
  playPlucks([scale[((-y%6)+6)%6]*(isLight(world.tiles[y][key%WIDTH])?.5:1)],.05,.9,.016);
}
function drawChimes(ox,oy,s){
  for(const [key,at] of chimes){
    const p=(sceneTime-at)/900;
    if(p>=1||p<0){chimes.delete(key);continue;}
    const x=ox+(nearestX(key%WIDTH,camera.x)+.5)*s,y=oy+(Math.floor(key/WIDTH)+.5)*s;
    ctx.globalAlpha=(1-p)*.8;
    for(let i=0;i<6;i++){const a=i*Math.PI/3+.3,r=s*(.45+p*.6);star(x+Math.cos(a)*r,y+Math.sin(a)*r,s*.1*(1-p*.5),i%2?'#fff6c9':'#a8f3ff');}
  }
  ctx.globalAlpha=1;
}
function drawWind(ox,oy,s,time,minX,maxX,minY,maxY){
  const px=s/32,t=reducedMotion?0:time/1000;
  for(const q of wind.streams){
    const cx=nearestX(q.x,camera.x);
    if(cx+q.length<minX||cx-q.length>maxX||q.y-q.length>maxY||q.y<minY)continue;
    for(let i=0;i<q.length;i++){
      const along=(i+t*4.5)%q.length,side=.12+.76*((i*.618)%1),long=(9+i%3*4)*px;
      ctx.globalAlpha=.62*Math.min(1,along,(q.length-along)*.6);
      const color=i%3?'#e9fffb':'#9ff3e4';
      if(q.dy)rect(ox+(cx+side)*s,oy+(q.y+1-along)*s,2*px,long,color);
      else rect(ox+(cx+(q.dx>0?along:1-along))*s,oy+(q.y+side)*s,long,2*px,color);
    }
  }
  ctx.globalAlpha=1;
  for(const q of seeds){
    const x=ox+nearestX(q.x,camera.x)*s,y=oy+q.y*s;
    rect(x-px,y,2*px,5*px,'#8a5a3a');
    for(const [a,b] of [[-4,-3],[0,-5],[4,-3],[-2,-1],[2,-1]])rect(x+(a-1)*px,y+b*px,2*px,2*px,'#fffbe6');
  }
}
function drawFan(x,y,s,wx,wy){
  const q=wx==null?null:wind.streams.find(q=>q.x===wrapX(wx)&&q.y===wy),cx=x+s/2,cy=y+s*.45;
  if(q?.dx)rect(q.dx>0?x:cx,cy-s*.05,s*.5,s*.1,'#8a5a72');
  else{rect(cx-s*.05,cy,s*.1,s*.55,'#8a5a72');rect(x+s*.28,y+s*.9,s*.44,s*.1,'#8a5a72');}
  const turn=q&&!reducedMotion?sceneTime/130:0;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(turn);
  for(const color of ['#ff6fae','#ffd45e','#5fd6c4','#a77bf0']){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-s*.44);ctx.lineTo(s*.3,-s*.3);ctx.closePath();ctx.fill();
    ctx.rotate(Math.PI/2);
  }
  ctx.restore();
  oval(cx,cy,s*.09,s*.09,'#fff4cb');
}
// ---- The sky above the hill: gems, stars, rain clouds and a harp ----
let skyTold=false,skyWait=8,harpString=null,harpAge=[],skyCheer=9;
const puffHits=new Map(),skyRain=[];
function skyClue(){
  const left=skyGems.length-world.sky.gems.length;
  showClue(left===1?'One more sky gem and the elevator can fly!':left+' sky gems will build the elevator up into the sky!',5);
}
// The sky whale dreams of three things she can already do up here.
const whale={...whaleHome,d:0,on:false,wait:0,spout:9},whaleSpeed=5;
let whaleTold=false;
const starsLit=()=>world.sky.stars.length===skyStars.length;
const whaleHelp=()=>[world.sky.whale.includes(0),world.sky.whale.includes(1),starsLit()];
const whaleAwake=()=>world.sky.open&&whaleHelp().every(Boolean);
const overWhale=()=>onBack(nearestX(player.x+.32,whale.x)-whale.x);
function standOnWhale(fromFeet){
  const feet=player.y+1.7;
  const lands=world.sky.open&&player.vy>=0&&!player.grounded&&overWhale()&&fromFeet<=whale.y+.12&&feet>=whale.y-.02;
  if(!lands){
    // A hop on his back is still a ride, so Ding Ding stays aboard.
    if(whale.on&&(!overWhale()||feet>whale.y+.2||feet<whale.y-6))whale.on=false;
    return;
  }
  if(player.vy>4||!whale.on){
    whale.spout=0;
    playPlucks([130.81,164.81,196],.16,1.3,.06);
  }
  player.y=whale.y-1.7;player.vy=0;player.grounded=true;whale.on=true;
}
function sitOnWhale(){
  const dx=nearestX(player.x+.32,whale.x)-whale.x,side=dx>2.6?-1:dx<-3.2?1:-facing,want=player.x+side*1.05;
  dingDing.x=nearestX(dingDing.x,player.x);
  if(Math.abs(dingDing.x-want)>4)dingDing.x=want;
  dingDing.moving=Math.abs(want-dingDing.x)>.08;
  if(dingDing.moving)dingDing.direction=Math.sign(want-dingDing.x);else dingDing.direction=facing;
  dingDing.x+=(want-dingDing.x)*.14;
  dingDing.y=whale.y-1.7;
  Object.assign(dingDing,{vy:0,path:[],scouting:false,waiting:false,last:{x:player.x,y:player.y},previousPlayer:{x:player.x,y:player.y}});
}
function dream(id){
  if(world.sky.whale.includes(id))return;
  world.sky.whale.push(id);markDirty();
  if(!whaleAwake())showClue(id?'Rain! The whale is smiling in his sleep.':'What a lovely song! The whale hums along in his sleep.',5);
}
function updateWhale(dt){
  if(!world.sky.open)return;
  whale.spout+=dt;
  if(harpAge.filter(at=>sceneTime-at<20000).length>harp.to-harp.from)dream(0);
  if(puffHits.size>2)dream(1);
  const awake=whaleAwake();
  if(!awake){
    if(!whaleTold&&clueTime<=0&&inSky()&&Math.abs(nearestX(player.x,whale.x)-whale.x)<11){
      whaleTold=true;
      const help=whaleHelp(),left=['a harp song','rain from three clouds','all five stars'].filter((_,i)=>!help[i]);
      showClue('A sleeping whale! He is dreaming of '+left.join(', ').replace(/, ([^,]*)$/,' and $1')+'.',8);
    }
    return;
  }
  if(!world.sky.whale.includes(2)){
    // Remembered, so he only wakes up once.
    world.sky.whale.push(2);markDirty();
    whale.spout=0;skyCheer=0;
    playPlucks([130.81,196,261.63,329.63,392,523.25],.2,1.6,.06);
    showClue('The sky whale is awake! Hop on his back for a ride.',8);
  }
  whale.wait=whale.on?whale.wait+dt:0;
  if(!whale.d&&whale.wait<1.6)return;
  const was=whaleAt(whale.d),slow=whale.d<whaleHigh||whale.d>whaleLap-whaleHigh;
  if(!whale.d){whale.spout=0;playPlucks([196,261.63,392],.18,1.4,.06);}
  whale.d+=dt*(slow?3:whaleSpeed);
  const home=whale.d>=whaleLap,now=home?{x:whaleHome.x-WIDTH,y:whaleHome.y}:whaleAt(whale.d);
  const dx=now.x-was.x,dy=now.y-was.y;
  if(whale.on){player.x+=dx;player.y+=dy;dingDing.x+=dx;dingDing.y+=dy;}
  whale.x=now.x;whale.y=now.y;
  if(Math.floor(now.x)!==Math.floor(was.x)){
    // He waters every flower he swims over.
    const col=wrapX(Math.floor(now.x));
    for(let y=0;y<SURFACE;y++){const f=flowerBed.get(y*WIDTH+col);if(f){f.wet=1;f.rustle=1;}}
    if(col%5===0){skyRain.push({x:now.x,y:now.y+4,age:0});if(skyRain.length>5)skyRain.shift();}
    if(col%16===0){whale.spout=0;playPlucks([[261.63,293.66,329.63,392,440][col/16%5],523.25],.2,1.2,.035);}
  }
  if(home){
    whale.d=0;whale.wait=-4;whale.x=whaleHome.x;whale.y=whaleHome.y;
    if(whale.on){
      if(!whaleFlown){whaleFlown=true;earn(50);}
      showClue('All the way around the world! Stay on his back to go again.',6);
    }
  }
}
let whaleFlown=false;
function drawWhale(cx,y,s,t){
  const help=whaleHelp(),awake=whaleAwake(),lit=help.filter(Boolean).length,night=world.night;
  const [deep,skin,pale,belly]=awake?(night?['#3b3f9c','#5964cf','#8b9bf5','#cdd8ff']:['#5568d6','#7b92f5','#b0c4ff','#f2f6ff']):(night?['#393a73','#50538f','#7377b5','#a9add8']:['#6a6cae','#8a8ecb','#adb2e4','#d9dcf3']);
  const wag=reducedMotion?0:Math.sin(t*(whale.d?3:1.2))*(awake?.4:.12),breath=reducedMotion?0:Math.sin(t*1.1)*.09;
  const X=a=>cx+a*s,Y=b=>y+b*s,shape=(list,color)=>facet(list.map(([a,b])=>[X(a),Y(b)]),color);
  shape([[8,1],[9.3,-.4+wag*1.4],[10.7,-.8+wag*1.7],[10.1,.4+wag*1.5],[9,1.1+wag]],skin);
  shape([[8,1],[9.2,.9+wag],[10.5,1.7+wag*1.4],[10.2,2.2+wag*1.3],[8.9,1.8+wag]],deep);
  ctx.save();
  ctx.beginPath();ctx.moveTo(X(-6.3),Y(1.9));ctx.quadraticCurveTo(X(-6.2),Y(.05),X(-4.3),Y(.02));ctx.lineTo(X(3.9),Y(.02));
  ctx.bezierCurveTo(X(6),Y(.05),X(7),Y(.75),X(8.9),Y(.7+wag*.8));ctx.lineTo(X(8.9),Y(1.5+wag*.8));
  ctx.bezierCurveTo(X(6.6),Y(2.2),X(5),Y(3.8+breath),X(0),Y(4+breath));ctx.bezierCurveTo(X(-4.2),Y(4.1+breath),X(-6.4),Y(3.6),X(-6.3),Y(1.9));ctx.closePath();
  ctx.fillStyle=skin;ctx.fill();ctx.clip();
  oval(X(1.5),Y(3.7),s*7,s*1.7,deep);
  oval(X(-2.4),Y(4.15+breath),s*4.6,s*1.55,belly);
  for(let i=0;i<5;i++)rect(X(-5+i*1.05),Y(2.95+Math.abs(i-2)*.14),Math.max(1,s*.07),s*1.4,skin);
  rect(X(-6),Y(0),s*11,s*.3,pale);oval(X(-4.4),Y(.55),s*1.3,s*.3,pale);
  ctx.restore();
  // His freckles are stars, and more of them light with each dream.
  [[-2.4,1.2],[-.9,1.8],[.6,1.1],[2,1.9],[3.2,1.1],[4.5,1.7],[5.7,1.2],[6.8,1.4]].forEach(([a,b],i)=>{
    const on=i<lit*3;
    star(X(a),Y(b),s*(on?.2+.05*Math.sin(t*3+i):.1),on?'#fff2a0':pale);
  });
  const flap=reducedMotion?0:Math.sin(t*(whale.d?2.4:1))*(awake?.5:.12);
  shape([[-1.9,2.7],[.2,2.8],[1.7,4.5+flap],[.6,4.7+flap],[-1.2,3.9+flap*.5]],pale);
  shape([[-1.2,3.9+flap*.5],[.6,4.7+flap],[1.7,4.5+flap],[-.4,3.7+flap*.4]],deep);
  oval(X(-4.15),Y(2.5),s*.36,s*.2,'#ff9fc8');
  const blink=!reducedMotion&&t%4.3<.14;
  if(awake&&!blink){oval(X(-4.75),Y(1.85),s*.24,s*.3,'#2b2256');oval(X(-4.83),Y(1.73),s*.09,s*.1,'#ffffff');}
  else{rect(X(-5),Y(1.9),s*.5,s*.09,'#2b2256');rect(X(-5.05),Y(1.82),s*.09,s*.1,'#2b2256');rect(X(-4.55),Y(1.82),s*.09,s*.1,'#2b2256');}
  ctx.strokeStyle='#2b2256';ctx.lineWidth=Math.max(1,s*.08);ctx.beginPath();ctx.arc(X(-5.35),Y(2.2),s*.42,.35,Math.PI*.62);ctx.stroke();
  // A little garden grows on his back and opens when he wakes.
  [['peony',-3.7],['crystal',1.1],['moonbell',2],['sunflower',3.3]].forEach(([kind,a],i)=>
    drawFlower(awake?'bloom':'bud',{kind,h:.75+i%2*.35,lean:i%2?.15:-.15,wilt:awake?0:.45,rustle:0},X(a),Y(.06),s,i/4,t));
  if(whale.spout<2&&!reducedMotion){
    const p=whale.spout/2;
    for(let i=0;i<18;i++){
      const q=p*1.5-i/18*.5;
      if(q<=0||q>=1)continue;
      const dir=(i%6-2.5)/2.5;
      ctx.globalAlpha=1-q;
      oval(X(-2.3+dir*q*1.9),Y(-(4.6*q-3.6*q*q)*2.1),s*.14,s*.18,['#ff8ec4','#ffb27a','#ffe07a','#9ff0b0','#8de9ff','#b9a4ff'][i%6]);
    }
    ctx.globalAlpha=1;
  }
  if(!awake)help.forEach((done,i)=>{
    const bx=X(-6.6+i*1.5),by=Y(-1.5-.35*(i%2)+(reducedMotion?0:Math.sin(t*1.3+i*1.8)*.1)),r=s*.62,ink=done?'#ff9b2f':'#8a7fc4';
    ctx.globalAlpha=done?1:.8;
    if(!i){oval(X(-5.9),Y(-.25),s*.12,s*.12,'#fff8ee');oval(X(-6.1),Y(-.62),s*.18,s*.18,'#fff8ee');}
    if(done)oval(bx,by,r*1.16,r*1.16,'#ffd84f');
    oval(bx,by,r,r,'#fff8ee');
    if(i===0){oval(bx-s*.12,by+s*.2,s*.15,s*.11,ink);rect(bx,by-s*.3,s*.07,s*.52,ink);rect(bx,by-s*.3,s*.24,s*.11,ink);}
    if(i===1){facet([[bx,by-s*.36],[bx+s*.2,by+s*.08],[bx-s*.2,by+s*.08]],done?'#3fb4f5':ink);oval(bx,by+s*.1,s*.21,s*.2,done?'#3fb4f5':ink);}
    if(i===2)star(bx,by,s*.4,ink);
    ctx.globalAlpha=1;
  });
}
function squeezePuff(row,col){
  const p=puffs.findIndex(([x,y])=>y===row&&(wrapX(x)===col||wrapX(x+1)===col));
  if(p<0)return;
  puffHits.set(p,sceneTime);
  playPlucks([392+p*49,587+p*73],.05,.5,.035);
  // A squeezed cloud rains, all the way down to the garden on the hill.
  const [x]=puffs[p];
  skyRain.push({x:x+1,y:row+1,age:0});
  if(skyRain.length>4)skyRain.shift();
  for(let d=-2;d<=3;d++)for(let y=0;y<SURFACE;y++){
    const f=flowerBed.get(y*WIDTH+wrapX(x+d));
    if(f){f.wet=1;f.rustle=1;}
  }
}
function updateSky(dt){
  if(sandbox)return;
  updateWhale(dt);
  skyCheer+=dt;
  if(world.sky.open)skyGrow=Math.min(1,skyGrow+dt/(reducedMotion?.1:3.2));
  for(let i=skyRain.length;i--;)if((skyRain[i].age+=dt)>3)skyRain.splice(i,1);
  const px=player.x+.32,py=player.y+.85;
  if(rideTarget==null&&player.y<SURFACE-4){
    skyGems.forEach(([x,y],i)=>{
      if(world.sky.gems.includes(i)||Math.abs(nearestX(x+.5,px)-px)>1.25||Math.abs(y+.5-py)>1.5)return;
      world.sky.gems.push(i);
      earn(25);burst(nearestX(x,camera.x),y,'#8df1ff');markDirty();
      if(world.sky.gems.length===skyGems.length){
        world.sky.open=true;skyGrow=0;skyCheer=0;
        playPlucks([261.63,329.63,392,523.25,659.25,783.99,1046.5],.13,1.1,.06);
        showClue('The elevator is growing up into the sky! Ride it from the hill!',7);
      }else{playPlucks([659.25,880,1318.5],.08,.7,.05);skyClue();}
      syncRewards();
    });
    skyStars.forEach(([x,y],i)=>{
      if(world.sky.stars.includes(i)||Math.abs(nearestX(x+.5,px)-px)>1.1||Math.abs(y+.5-py)>1.4)return;
      world.sky.stars.push(i);
      const all=world.sky.stars.length===skyStars.length;
      earn(all?120:20);burst(nearestX(x,camera.x),y,'#fff2a0');markDirty();
      playPlucks(all?[523.25,659.25,783.99,1046.5,1318.5]:[783.99,1174.66],.1,.9,.05);
      if(all)skyCheer=0;
      showClue(all?'You lit the Ding Ding stars! Look up!':'A fallen star! '+world.sky.stars.length+' of '+skyStars.length+' back in the sky.',all?7:4);
    });
    // Each harp string she walks through sings its own note.
    const string=Math.floor(nearestX(px,harp.from+3)-harp.from);
    const inside=string>=0&&string<=harp.to-harp.from&&py>harp.top-4&&py<harp.top;
    if(inside&&string!==harpString){
      harpAge[string]=sceneTime;
      playPlucks([[392,440,523.25,587.33,659.25,783.99,880][string]],.05,1.4,.05);
    }
    harpString=inside?string:null;
  }
  if(!skyTold&&world.sky.gems.length<skyGems.length&&world.hearts>0&&currentFloor()===0&&!inSky()&&rideTarget==null&&clueTime<=0&&(skyWait-=dt)<=0){
    skyTold=true;
    if(skyKnown())skyClue();else showClue('Something sparkles high above the hill. Could the wind carry you?',6);
  }
}
// Clouds are heaps of soft circles: cream where the sun is, lilac underneath.
function drawIsland(isle,x0,oy,s,time){
  const night=world.night,[lo,mid,hi,top]=night?['#4a3a86','#7462b2','#a99be0','#dcd6ff']:['#a57fd2','#e4abda','#ffe4e6','#fffaf0'];
  const y=oy+isle.top*s,n=isle.to-isle.from+1,mid_=(n-1)/2;
  const hump=i=>1-((i-mid_)/(mid_+.6))**2;
  for(let i=0;i<n;i++){const r=.55+.5*chance(isle.from+i,9,1);oval(x0+(i+.5)*s,y+s*(.7+hump(i)*2.1),s*(r+.25),s*r,lo);}
  for(let i=0;i<n;i++){const r=.6+.35*chance(isle.from+i,9,2);oval(x0+(i+.5)*s,y+s*(.6+hump(i)*1.25),s*(r+.2),s*r,mid);}
  for(let i=0;i<n;i++)oval(x0+(i+.5)*s,y+s*(.55+hump(i)*.35),s*.75,s*.5,hi);
  // Soft puffs, flat enough to stand on, with round ends.
  rect(x0+s*.5,y,(n-1)*s,s*.26,top);
  for(let i=0;i<n;i++)oval(x0+(i+.5)*s,y+s*.27,s*.62,s*(.27+.1*chance(isle.from+i,9,4)),top);
  // Tufts along the edge she walks on, and light dripping off below.
  for(let i=0;i<n;i++){
    const c=chance(isle.from+i,9,3);
    if(c>.55)oval(x0+(i+.5)*s,y+s*.04,s*.3,s*.16,top);
    if(c<.3){const p=reducedMotion?.4:(time/2600+c*7)%1;ctx.globalAlpha=(1-p)*.8;star(x0+(i+.5)*s,y+s*(2.4+p*3),s*.09,'#fff3b4');ctx.globalAlpha=1;}
  }
}
function drawSky3(ox,oy,s,time,minX,maxX){
  if(sandbox)return;
  if(oy<-6*s&&!skyRain.length)return;
  const t=reducedMotion?0:time/1000,left=x=>ox+nearestX(x,camera.x)*s,seen=(x,w)=>left(x)<screenW+3*s&&left(x)+w*s>-3*s;
  // The shaft grows up from the hill, one ring at a time.
  if(world.sky.open&&skyGrow>0){
    const x=left(liftColumn),foot=oy+(COTTAGE-2)*s,high=COTTAGE-2-skyDeck,tip=foot-high*s*skyGrow;
    if(x>-2*s&&x<screenW+s){
      rect(x+s*.05,tip,s*.9,foot-tip,world.night?'#7fd8ff22':'#fff4c42e');
      for(const side of [.08,.83]){rect(x+s*side,tip,s*.09,foot-tip,'#c77ab8');rect(x+s*side,tip,s*.04,foot-tip,'#ffe48a');}
      for(let i=0;i<high*skyGrow;i++){
        const y=foot-(i+.5)*s;
        rect(x+s*.12,y,s*.76,s*.07,'#ffd667');
        star(x+s*(i%2?.1:.9),y,s*(.13+.04*Math.sin(t*3+i)),i%3?'#fff6cc':'#8df1ff');
      }
      if(skyGrow<1)star(x+s*.5,tip,s*(.7+.2*Math.sin(t*14)),'#fffbe0');
    }
  }
  for(const q of skyRain){
    const x=left(q.x),y=oy+q.y*s;
    for(let i=0;i<16;i++){
      const p=(q.age*.75+i*.137)-(i%4)*.09,fall=p*24*s;
      if(p<0||q.y+p*24>SURFACE)continue;
      ctx.globalAlpha=.8;rect(x+((i*.618%1)*3-1.5)*s,y+fall,Math.max(1,s*.06),s*.34,i%3?'#a5ecff':'#ffffff');
    }
    ctx.globalAlpha=1;
  }
  skyGems.forEach(([x,y],i)=>{
    if(world.sky.gems.includes(i)||!seen(x,1))return;
    const cx=left(x)+s*.5,cy=oy+(y+.5+.14*Math.sin(t*2+i))*s,r=s*.36;
    ctx.globalAlpha=.3+.1*Math.sin(t*3+i);oval(cx,cy,s*.8,s*.8,'#8df1ff');ctx.globalAlpha=1;
    facet([[cx-r*.6,cy-r],[cx+r*.6,cy-r],[cx+r,cy-r*.3],[cx-r,cy-r*.3]],'#d6fbff');
    facet([[cx-r,cy-r*.3],[cx,cy-r*.3],[cx,cy+r*1.1]],'#5fd9f5');facet([[cx,cy-r*.3],[cx+r,cy-r*.3],[cx,cy+r*1.1]],'#2f9fd6');
    star(cx-r*.5,cy-r*.6,s*.1,'#ffffff');
  });
  if(oy+-10*s<-4*s)return;
  constellation(ox,oy,s,t);
  for(const isle of islands)if(seen(isle.from,isle.to-isle.from+1)){
    const x=left(isle.from),y=oy+isle.top*s;
    drawIsland(isle,x,oy,s,time);
    if(isle.id==='garden')['peony','sunflower','moonbell','palm','crystal','sunflower'].forEach((kind,i)=>
      drawFlower('bloom',{kind,h:1.5+chance(i,3,4)*2.6,lean:(i%2?-1:1)*.25,wilt:0,rustle:0},x+(1.4+i*2.05)*s,y+s*.1,s,i/6,t));
    if(isle.id==='harp')drawHarp(left(harp.from),y,s);
    if(isle.id==='peak'){
      const cx=x+2.5*s,cy=y-s*3.4;
      for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.25;facet([[cx+Math.cos(a-.12)*s*.7,cy+Math.sin(a-.12)*s*.7],[cx+Math.cos(a)*s*1.9,cy+Math.sin(a)*s*1.9],[cx+Math.cos(a+.12)*s*.7,cy+Math.sin(a+.12)*s*.7]],i%2?'#ffe48a':'#ffb8dd');}
    }
  }
  if(world.sky.open&&seen(whale.x-8,20))drawWhale(left(whale.x),oy+whale.y*s,s,t);
  puffs.forEach(([x,y],i)=>{
    if(!seen(x,2))return;
    const since=(sceneTime-(puffHits.get(i)??-9999))/1000,squash=since<.7&&!reducedMotion?Math.cos(since*18)*Math.exp(-since*5)*.32:0;
    const cx=left(x)+s,base=oy+(y+1)*s,h=s*(1-squash),[a,b,c]=world.night?['#5a55a8','#8a90dc','#d3e4ff']:['#8fb4ea','#bfe0ff','#f6fdff'];
    for(const [dx,dy,r,color] of [[-.7,.1,.5,a],[.7,.1,.5,a],[0,.15,.6,a],[-.55,-.25,.5,b],[.55,-.25,.5,b],[0,-.45,.62,c],[-.62,-.48,.36,c],[.62,-.48,.36,c]])
      oval(cx+dx*s*(1+squash*.6),base+dy*h-s*.1,s*r*(1+squash*.5),h*r*.85,color);
    // A sleepy face that wakes when it is bounced on.
    const awake=since<1.2;
    for(const side of [-1,1])rect(cx+side*s*.28-s*.05,base-h*.42,s*.1,awake?s*.14:s*.05,'#4b4a86');
    rect(cx-s*.07,base-h*.2,s*.14,awake?s*.1:s*.04,'#e77fb0');
  });
  skyStars.forEach(([x,y],i)=>{
    if(world.sky.stars.includes(i)||!seen(x,1))return;
    const cx=left(x)+s*.5,cy=oy+(y+.5+.1*Math.sin(t*2.4+i*2))*s;
    ctx.globalAlpha=.35;oval(cx,cy,s*.62,s*.62,'#fff2a0');ctx.globalAlpha=1;
    star(cx,cy,s*(.46+.05*Math.sin(t*4+i)),'#ffd84f');star(cx,cy,s*.22,'#fffbe0');
  });
}
function drawHarp(x,floor,s){
  const n=harp.to-harp.from+1,arch=i=>s*(2.4+1.5*Math.sin(Math.PI*(i+.5)/n));
  for(let i=0;i<n;i++){
    const since=(sceneTime-(harpAge[i]??-9999))/1000,ring=since<1.4?Math.exp(-since*2.6):0,cx=x+(i+.5)*s,high=arch(i);
    const color=['#ff8ec4','#ffb27a','#ffe07a','#9ff0b0','#8de9ff','#9fb4ff','#d3a4ff'][i];
    if(ring>.05){ctx.globalAlpha=ring*.4;rect(cx-s*.3,floor-high,s*.6,high,color);ctx.globalAlpha=1;}
    for(let j=0;j<8;j++){
      const p=j/8,off=reducedMotion?0:Math.sin(Math.PI*(p+.06))*Math.sin(since*46)*ring*s*.2;
      rect(cx+off-s*.035,floor-high*(1-p),s*.07,high/8+1,ring>.05?'#ffffff':color);
    }
  }
  for(let i=0;i<=n*2;i++){const a=i/2-.5;oval(x+(a+.5)*s,floor-arch(a)-s*.1,s*.34,s*.26,i%2?'#fff1dc':'#ffd9ea');}
  for(const [e,a] of [[0,-.5],[n,n-.5]])rect(x+e*s-s*.14,floor-arch(a),s*.28,arch(a),'#ffe9f2');
}
// The fallen stars go back up one by one, and together they draw Ding Ding.
const foxStars=[[-5,2],[-3,.2],[0,.4],[2.2,-1],[2,-3.2],[3.3,-1.9],[4.6,-3.2],[4.6,-.6],[3.4,.6],[2.4,2.4],[-2,2.4]];
function constellation(ox,oy,s,t){
  const have=world.sky.stars.length;
  if(!have)return;
  const all=have===skyStars.length,cx=ox+nearestX(42,camera.x)*s,cy=oy-31.2*s,shown=all?foxStars.length:have*2;
  const at=i=>[cx+foxStars[i][0]*s*.85,cy+foxStars[i][1]*s*.8];
  if(all){
    const draw=Math.min(foxStars.length,skyCheer*5);
    ctx.strokeStyle='#bfeaff';ctx.lineWidth=Math.max(1,s*.06);ctx.globalAlpha=.75;ctx.beginPath();
    for(let i=0;i<=draw;i++){const [x,y]=at(i%foxStars.length);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
    ctx.stroke();ctx.globalAlpha=1;
  }
  for(let i=0;i<shown;i++){const [x,y]=at(i);star(x,y,s*(.24+.05*Math.sin(t*2+i*1.7)),i%3?'#fffbe0':'#ffe07a');}
}
function rideWind(dt){
  if(player.grounded||player.climbing||vault||pipeRide||inWater(player)){
    foxRide=false;
    dingDing=createCompanion(player,world.tiles,litForFox);
    return;
  }
  // He dangles just under her, or tucks in close where there is no room.
  const part=Math.min(1,dt*9),x=nearestX(dingDing.x,player.x),low=overlapsSolid(world.tiles,player.x,player.y+.8)?0:.8;
  dingDing.x=x+(player.x-x)*part;
  dingDing.y+=(player.y+low-dingDing.y)*part;
  if(overlapsSolid(world.tiles,dingDing.x,dingDing.y)){dingDing.x=player.x;dingDing.y=player.y;}
  dingDing.vy=0;dingDing.path=[];dingDing.moving=dingDing.scouting=false;
  dingDing.direction=facing;
}
function dropBelow(){
  const x=player.x,feet=Math.floor(player.y+1.7);
  for(let row=feet;row<feet+4;row++)for(const d of [.02,.63]){
    const col=wrapX(Math.floor(x+d));
    if(solid(world.tiles[row]?.[col])||water.has(row*WIDTH+col))return row-player.y-1.7;
  }
  return 4;
}
function updateGlide(dt,held){
  glideAge+=dt;
  fallen=player.vy>0&&!player.grounded?fallen+player.vy*dt:0;
  const falling=player.vy>0&&!player.grounded&&!inWater(player)&&!onBike();
  // Little hops stay quick: it only opens with a real drop underneath.
  // Look a little below her feet too, so she stays in the stream while hovering at its top.
  const near=windAt(player.x+.32,player.y+1.5),under=near?null:windAt(player.x+.32,player.y+2.2),w=near||(under?.dy?under:undefined);
  const open=held&&(w?!player.grounded&&!inWater(player)&&!onBike():falling&&(gliding||dropBelow()>2));
  if(open&&!gliding){
    glideAge=0;glideTold=true;
    playPlucks([587.33,880],.06,.35,.035);
    if(!reducedMotion)scatterChips(player.x+.32,player.y-.6,'#8fe3a0',5);
  }
  gliding=open;
  if(!w||!open)lofted=false;
  if(gliding){
    if(w){
      // Rising air slows near its top, so she hovers level with the ledge there.
      const aim=w.dy?-5.5*Math.min(1,Math.max(0,player.y+1.7-w.top)/1.5):.4;
      if(player.vy>aim)player.vy=Math.max(aim,player.vy-90*dt);
      player.vx+=w.dx*4.5;
      breakingJump=false;windTold=true;
      if(!lofted)playPlucks([392,523.25,659.25,880],.05,.3,.03);
      lofted=true;
      // Ding Ding catches hold too. Left behind, he would dig up through the ledge she lands on.
      if(!dingDing.waiting&&Math.abs(nearestX(dingDing.x,player.x)-player.x)<5&&Math.abs(dingDing.y-player.y)<8)foxRide=true;
    }else{
      player.vy=Math.max(Math.min(player.vy,glideSpeed),player.vy-46*dt);
      if(underSky(player.x+.32,player.y))player.vx+=breeze();
    }
    // The hand is busy, so a held key must be let go before it builds a ladder.
    upHeld=-9;
  }else if(!glideTold&&fallen>4&&clueTime<=0){
    glideTold=true;
    showClue('Hold jump while you fall to float down!',5);
  }
}
function drawUmbrella(gait){
  const open=reducedMotion?1:Math.min(1,glideAge/.16),swing=4+(reducedMotion?0:Math.sin(glideAge*3.1)*1.3),w=17*open,top=-50+swing*.3,rim=-41+(1-open)*5;
  // One hand holds the stalk beside her head, the other floats out for balance.
  pixelLine(-4,-11,-9,-13,3,'#f64a93');rect(-12,-15,3,3,'#ffdbba');
  pixelLine(10,-15,10,-33,2,'#7a4a34');pixelLine(10,-33,swing,rim,2,'#7a4a34');
  pixelLine(4,-11,9,-15,3,'#f64a93');rect(9,-19,3,3,'#ffdbba');
  // One big leaf: a sunny half, a shaded half, and a pale vein.
  facet([[swing-w,rim+2],[swing-w*.66,top+4],[swing,top],[swing,rim-1],[swing-w*.5,rim-1]],'#6fd58a');
  facet([[swing,top],[swing+w*.66,top+4],[swing+w,rim+2],[swing+w*.5,rim-1],[swing,rim-1]],'#3aa36c');
  facet([[swing-w*.62,top+5],[swing,top],[swing-w*.2,top+4]],'#b9f2a6');
  for(const k of [-.6,-.3,.3,.6])pixelLine(swing,top+1,swing+w*k,rim-1,1,'#2c8259');
  rect(Math.round(swing)-1,top-3,2,4,'#7a4a34');
}
// Two ladders side by side are a staircase. She walks each flight and turns.
function stairSpot(y){
  const x=Math.floor(player.x+.32),col=wrapX(x),feet=y+1.69,row=Math.floor(feet);
  const c=ladders.get(row*WIDTH+col);
  if(c?.stair===undefined||!ladderAt(col,row))return null;
  const left=x-c.stair,first=ladders.get(row*WIDTH+wrapX(left));
  if(!first)return null;
  const p=1-(feet-row),across=(first.row%2===0?p:1-p)*2;
  return left+Math.max(.02,Math.min(1.34,across-.32));
}
function shaftRow(col,y){
  const wall=dir=>[1,2].some(d=>solid(world.tiles[y]?.[wrapX(col+dir*d)]));
  return y>SURFACE && y<depthLimit(world) && wall(-1) && wall(1);
}
function climbOut(dt,wanted){
  upHeld=wanted?upHeld+dt:0;
  if(upHeld<.4 || rideTarget!=null || handsFree() || !world.hasPick || stroke.length || inWater(player))return;
  const col=wrapX(Math.floor(player.x+.32)),feet=Math.floor(player.y+1.66);
  const started=onLadder(world.tiles,player);
  if(col===liftColumn || !shaftRow(col,feet) || (!started && !(player.grounded&&shaftRow(col,feet-1)&&shaftRow(col,feet-2))))return;
  for(const y of [feet,feet-1]){
    if(!shaftRow(col,y) || world.tiles[y][col]!==null || water.has(y*WIDTH+col) || protectedBlock(world,col,y))continue;
    if(world.bag.ladder>0 || world.freeGifts.includes('ladder') || world.points>=prices.ladder)payFor('ladder',y);
    change(col,y,'ladder',true);
  }
  if(stroke.length)finishStroke();
}

function update(dt){
  glitchPower*=Math.exp(-dt*5.5);
  if(glitchPower<.03)glitchPower=0;
  if($('victory').open || $('welcome').open || !$('toybox').hidden || $('lift-math').open || $('studio').open || $('help-dialog').open || $('home-ask').open || $('gem-shop').open || document.hidden) return;
  if(activeWorld!==world)startPlay();
  if(mode==='draw')return;
  if(victoryDelay>0 && rideTarget==null && !drag){
    victoryDelay=Math.max(0,victoryDelay-dt);
    if(!victoryDelay){
      if(!broughtHome && currentFloor()!==0)bringHome();
      else {showVictory();return;}
    }
  }
  if(nap){
    if((nap.age+=dt)>=napLength())wakeUp();
    return;
  }
  updateSleep(dt);
  moveWishStar(dt);
  digTime+=dt;
  landingAge+=dt;
  stepAge+=dt;
  const fallVelocity=player.vy,wasAirborne=!player.grounded && rideTarget==null && !inWater(player);
  for(let i=chips.length-1;i>=0;i--){
    const chip=chips[i];
    chip.age+=dt;
    if(chip.age>.42){chips.splice(i,1);continue;}
    chip.x+=chip.vx*dt;chip.y+=chip.vy*dt;chip.vy+=15*dt;
  }
  if(buildingTouch() && !drag.painting){
    drag.hold+=dt;
    // Flush the first swipe even if the finger stops moving after the pinch window.
    if(drag.pending.length && drag.hold>=.065)paintStroke(drag.pending.pop());
    else if(!drag.aim && !drag.pending.length && drag.hold>.27){
      drag.aim=true;
      hover=drag.last;
    }
  }
  // A long press repeats the pickaxe on the touched rock. A pinch cancels it.
  if(drag?.remove && !drag.guide && !drag.dismiss && !drag.pan && !drag.pending.length && !multiTouch &&
     (drag.painting||drag.heart<0) && (drag.hold+=dt)>.18){
    const x=wrapX(drag.last.x),y=drag.last.y;
    if(y<depthLimit(world) && world.tiles[y]?.[x]==='stone' && !protectedBlock(world,x,y)){
      drag.mining=true;
      strikeBlock(x,y);
      if(stroke.length&&!drag.painting)finishStroke();
    }
  }
  for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=8*dt;}particles=particles.filter(p=>p.life>0);if(swing && (swing.age+=dt)>.27)swing=null;
  for(const f of falling)f.progress=Math.min(1,f.progress+dt/f.duration);falling=falling.filter(f=>f.progress<1);
  if(feedback){feedback.life-=dt;if(feedback.life<=0)feedback=null;}
  // Keep a short up/down tap until the next physics frame, never a cancelled touch.
  const leap=jumpQueued;
  jumpQueued=false;
  const step=typeof quickDirection==='string'?quickDirection:null;
  const tap=step?0:quickDirection;
  quickDirection=0;
  if(stickOrigin)stickOrigin.pending=0;
  const finger={};
  if(drag?.guide && !multiTouch && rideTarget==null){
    drag.hold+=dt;
    const p=drag.last;
    // Give deliberate taps on treasures time to land before steering.
    const onRock=['stone','timber'].includes(world.tiles[Math.floor((drag.sy-screenH/2)/tileSize+drag.cy)]?.[wrapX(Math.floor((drag.sx-screenW/2)/tileSize+drag.cx))]);
    const delay=drag.heart>=0 || onRock ? .32 : .13;
    if(drag.walking || drag.hold>delay || Math.hypot(p.sx-drag.sx,p.sy-drag.sy)>14){
      drag.walking=true;
      const dx=nearestX((p.sx-screenW/2)/tileSize+camera.x,player.x+.32)-player.x-.32;
      const dy=(p.sy-screenH/2)/tileSize+camera.y-player.y-.85;
      const verticalAim=Math.abs(dy)>1 && Math.abs(dy)>Math.abs(dx)*1.2;
      const swim=inWater(player);
      if(!verticalAim||swim){
        finger.left=dx<-.34;
        finger.right=dx>.34;
        finger.slow=Math.abs(dx)<1;
      }
      if(verticalAim||swim){
        finger.up=dy<-.75;
        finger.down=dy>.75;
      }
    }
  }
  const manual=!!drag?.walking||!!step||leap||jumpFinger!==null||!!tap||['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown',' '].some(k=>keys.has(k));
  if(rideTarget!=null && autoExplore)setExplore(false);
  if(manual&&autoExplore)setExplore(false);
  const auto=autoExplore?wander(world.tiles,player,wanderer,dt):{};
  const dock=boarding && !manual && !drag && waterDock();
  if(boarding){
    if(manual||drag||!nearLift())boarding=0;
    else if(atDoor()){
      const dir=boarding;
      boarding=0;
      callLift(dir);
    }else if(!dock){
      auto.left=nearestX(liftColumn+.16,player.x)<player.x;
      auto.right=!auto.left;
    }
  }
  if(auto.align!==undefined&&auto.align!==null&&!overlapsSolid(world.tiles,auto.align,player.y))player.x=auto.align;
  const left=finger.left||step==='a'||keys.has('a')||keys.has('arrowleft')||auto.left,right=finger.right||step==='d'||keys.has('d')||keys.has('arrowright')||auto.right,up=finger.up||tap<0||keys.has('w')||keys.has('arrowup')||auto.up,down=finger.down||tap>0||keys.has('s')||keys.has('arrowdown')||auto.down;const oldX=player.x,oldY=player.y;player.vx=(Number(!!right)-Number(!!left))*(autoExplore?2.5:(finger.slow||stickOrigin?.slow)?2.6:onBike()?7.2:5.4*(sleepy()?.85:rested?1.1:1));
  const vertical=(leap||jumpFinger!==null)?-1:Number(!!down)-Number(!!up || keys.has(' '));
  const bottom=depthLimit(world)-1.7;
  gateFlash=Math.max(0,gateFlash-dt);
  const jump=finger.up||tap<0||keys.has(' ')||keys.has('w')||keys.has('arrowup');
  const direction=leap?0:tap||(finger.down?1:finger.up?-1:0)||(Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup')));
  // A locked elevator says what it needs.
  const owed=(fares[world.hearts]||0)-world.bank;
  if(direction>0&&rideTarget==null&&owed>0&&world.hearts<goals.length&&currentFloor()===world.hearts&&clueTime<=0&&
      Math.abs(player.y+1.7-liftStops[world.hearts])<.2&&Math.abs(nearestX(liftColumn+.16,player.x)-player.x)<.6)
    showClue('The elevator is locked. Find '+owed+' more gem'+(owed===1?'':'s')+(world.points>=gemPrice?', or tap the gem to buy one!':'!'),4);
  doorFlash=Math.max(0,doorFlash-dt);
  heartGuide=Math.max(0,heartGuide-dt);
  friendGuide=Math.max(0,friendGuide-dt);
  clueTime=Math.max(0,clueTime-dt);
  doorOpen=Math.max(0,Math.min(1,doorOpen+(atDoor()?1:-1)*dt*5));
  const operating=direction!==0 && !player.vx && atDoor();
  if(operating && direction!==liftDirection && rideTarget==null)callLift(direction,true);
  liftDirection=direction;
  const pressed=leap||(jump&&!jumpHeld&&!operating);
  // Allow a late press just past an edge, and an early press just before landing.
  edgeGrace=player.grounded && player.vy>=0 ? .12 : Math.max(0,edgeGrace-dt);
  jumpHeld=jump;
  jumpBuffer=pressed ? .22 : Math.max(0,jumpBuffer-dt);
  if(!operating)startVault(direction);
  climbOut(dt,!vault && direction<0 && !leap && !keys.has(' ') && jumpFinger===null && !player.vx && !operating);
  // From the top rung a fresh press jumps, as it would from the ground.
  const climbing=!leap && !vault && rideTarget==null && !operating && onLadder(world.tiles,player) && (direction!==0||player.climbing) && !(player.perched&&pressed);
  if(!climbing || player.vx)player.climbing=player.perched=false;
  if(rideTarget!=null || operating || climbing || inWater(player))jumpBuffer=edgeGrace=0;
  if(rideTarget!=null || inWater(player) || player.vy>=0)breakingJump=false;
  pipeRest=Math.max(0,pipeRest-dt);
  if(vault||pipeRide||rideTarget!=null||climbing||inWater(player)){gliding=false;fallen=0;}
  if(vault)advanceVault(dt);
  else if(pipeRide)advancePipe(dt);
  else if(rideTarget==null && !boarding && !operating && manual && enterPipe(Math.sign(player.vx),vertical)){
    // The ride starts on the next frame.
  }else if(rideTarget!=null){
    const delta=rideTarget-player.y;
    // Brake over the last few blocks so short rides and long descents land gently.
    const distance=Math.abs(delta);
    const speed=Math.min(16,8+Math.max(0,distance-9),Math.max(1.5,Math.sqrt(32*distance)));
    const travel=Math.sign(delta)*Math.min(distance,dt*speed);
    player.y+=travel;
    player.vy=travel/Math.max(dt,.001);
    if(Math.abs(rideTarget-player.y)<.001){
      if(!world.hasPick && rideTarget===liftStops[1]-1.7)takePick();
      else playPlucks([523.25,783.99],.085,.63,.052);
      player.y=rideTarget;
      rideTarget=null;
    }
    if(rideTarget==null){
      player.vy=0;
      player.grounded=true;
      dingDing=createCompanion(player,world.tiles,litForFox);
      dingDing.scoutIn=.45;
      friendGuide=6;
      checkStage();
      guideToFriend(questFriend);
      syncRewards();

    }
    follow=true;
  }else if(boarding && dock){
    // Ease into the door without digging or fighting buoyancy.
    const dx=dock.x-player.x,dy=dock.y-player.y;
    const part=Math.min(1,dt*5/Math.max(.001,Math.hypot(dx,dy)));
    player.x+=dx*part;
    player.y+=dy*part;
    player.vx=player.vy=0;
    if(part===1){
      const dir=boarding;
      boarding=0;
      callLift(dir);
    }
  }else if(climbing&&!player.vx){
    const flight=stairSpot(player.y),center=flight??Math.floor(player.x+.32)+.16;
    const reach=flight===null?1:5.4*dt/Math.max(.001,Math.abs(center-player.x));
    const across=player.x+(center-player.x)*Math.min(1,reach);
    if(!overlapsSolid(world.tiles,across,player.y))player.x=across;
    // On stairs she reaches the foot of the flight before going up it.
    const speed=flight===null?3.3:Math.abs(center-player.x)>.3?0:2.1;
    let next=Math.max(0,Math.min(bottom,player.y+direction*speed*dt));
    const top=ladderTop(wrapX(Math.floor(player.x+.32)));
    if(direction<=0&&top!==null&&player.y>=top-1.7-.02)next=Math.max(next,top-1.7);
    player.perched=direction<=0&&top!==null&&Math.abs(next-(top-1.7))<.02;
    if(direction>0 && player.y<bottom && !handsFree())digBelow(next);
    if(!overlapsSolid(world.tiles,player.x,next))player.y=next;
    player.vy=0;
    player.grounded=true;
    player.climbing=true;
    breakingJump=false;
  }else if(inWater(player)){
    swim(dt,Math.sign(player.vx),operating?0:vertical,manual);
    if(manual && player.y+1.35>=oceanTop && (oldX!==player.x||oldY!==player.y))completeTask('swim',player.x,player.y+1.35);
  }else{
  const landing=liftStops[currentFloor()]-1.7;
  const platform=()=>platformAt(player);
  player.vy=fallSpeed(player,dt);
  updateGlide(dt,!auto.jump&&(jump||jumpFinger!==null));
  if(gliding)player.vx*=1.12;
  if((jumpBuffer>0||auto.jump) && (player.grounded || (leap&&edgeGrace>0) || overlapsSolid(world.tiles,player.x,player.y+.04) ||
      (platform() && Math.abs(player.y-landing)<.04))){
    breakingJump=jumpBuffer>0;
    jumpBuffer=edgeGrace=0;
    player.vy=-jumpSpeed;
    if(leap)playPlucks([440,659.25],.046,.14,.024);
    player.grounded=false;
  }
  const nx=player.x+player.vx*dt;
  // Check both halves of the step: room to rise, then room to move across.
  if(player.vx && player.grounded && player.vy>=0){
    const entry=wrapX(Math.floor(nx+(player.vx>0?.63:.02)));
    const row=Math.round(player.y+1.7)-1;
    const top=row-1.7;
    // Any single block with open space above is a stair. Taller rock is dug.
    if(top>=0 && Math.abs(player.y-top-1)<.04 && solid(world.tiles[row]?.[entry]) &&
       !overlapsSolid(world.tiles,player.x,top) && !overlapsSolid(world.tiles,nx,top)){
      player.y=top;
      player.vy=0;
      stepAge=0;stepWay=1;
    }else{
      // Down one step at a time, without a little fall at every edge.
      const down=Math.round(player.y+1.7)+1-1.7,below=[.02,.63].map(d=>world.tiles[Math.round(down+1.7)]?.[wrapX(Math.floor(nx+d))]);
      if(Math.abs(down-1-player.y)<.04 && !pressed && down<bottom && wrapX(Math.floor(nx+.32))!==liftColumn && !platformAt(player) &&
         !overlapsSolid(world.tiles,nx,player.y+.05) && !overlapsSolid(world.tiles,nx,down) && below.every(solid) &&
         !below.some(id=>id==='brick'||id==='rose') && !water.has(Math.floor(down+1.5)*WIDTH+wrapX(Math.floor(nx+.32))) && !onLadder(world.tiles,player)){
        player.y=down;
        stepAge=0;stepWay=-1;
      }
    }
  }
  if(manual && player.vx!==0 && (player.grounded||player.vy<3) && !gliding)breakInto(nx,player.y); // A fall never chews the edge of a hole.
  if(!overlapsSolid(world.tiles,nx,player.y))player.x=nx;
  const digging=!handsFree() && direction===1 && !player.vx && !operating && !platform();
  if(digging)player.vy=Math.min(5,player.vy);
  const ny=Math.min(bottom,Math.max(gliding||player.y<0?skyRoof:0,player.y+player.vy*dt));
  const rising=!handsFree() && breakingJump && player.vy<0;
  if(rising){
    // Reach just above the head, without moving Eleanor into the ceiling.
    const x=wrapX(Math.floor(player.x+.32));
    const row=Math.floor(ny-.65);
    const block=world.tiles[row]?.[x];
    if(solid(block) && !protectedBlock(world,x,row) && !protectedBlock(world,x,Math.floor(ny+.02))){
      strikeBlock(x,row);
      if(stroke.length)finishStroke(false,true);
    }
  }
  if(rising)breakInto(player.x,ny);
  else if(digging && player.vy>0 && player.y<bottom)digBelow(ny);
  if(digging && ny>=bottom && world.hearts<goals.length)gateFlash=1.5;
  const fromFeet=player.y+1.7;
  settleActor(player,ny,landing);
  // Where a ladder meets a bridge the planks carry on, until she asks to go down.
  const crossing=Math.floor(player.y+1.7),plank=wrapX(Math.floor(player.x+.32));
  if(!direction&&player.vy>=0&&!player.grounded&&fromFeet<=crossing+.02&&ladderAt(plank,crossing)&&[-1,1].some(d=>world.tiles[crossing][wrapX(plank+d)]==='bridge')&&!overlapsSolid(world.tiles,player.x,crossing-1.7)){
    player.y=crossing-1.7;player.vy=0;player.grounded=true;
  }
  standOnWhale(fromFeet);
  }
  if(player.y>=bottom){
    player.y=bottom;
    player.vy=0;
    player.grounded=true;
  }
  if(!reducedMotion&&wasAirborne&&player.grounded&&!player.climbing&&fallVelocity>4&&rideTarget==null){
    landingAge=0;
    scatterChips(player.x+.32,player.y+1.65,'#e4befb',6);
  }
  releaseFalls();
  // Advance animation by actual travel, so running into walls stops the feet.
  swimMoving=Math.hypot(player.x-oldX,player.y-oldY)>.001;
  if(!reducedMotion && inWater(player))swimPhase+=dt*(swimMoving?7:2.6);
  const stride=player.x-oldX;
  running=rideTarget==null && Math.abs(stride)>.0001 && Math.abs(stride)<.5;
  if(running){
    facing=Math.sign(stride);
    if(!reducedMotion)travelled+=Math.abs(stride);
    const ground=Math.round(player.y+1.7)*WIDTH+wrapX(Math.floor(player.x+.32));
    if(player.grounded && soil.has(ground) && digTime-lastMudStep>.17){
      lastMudStep=digTime;
      scatterChips(player.x+.32,player.y+1.65,'#916485',4);
    }
  }
  if(manual)follow=true;
  const soaring=follow&&tileSize>=24&&(rideTarget==null||player.y<4)&&player.y<SURFACE-3.5&&(gliding||player.y<SURFACE-5.5);
  skyView+=((soaring?1:0)-skyView)*Math.min(1,dt*3);
  if(follow){const spot=pipeRide&&pipeSpot(pipeRide.d),targetX=spot?spot.x:player.x+.3,targetY=spot?spot.y:player.y+.85-(gliding?Math.max(-1.2,Math.min(1.6,-player.vy*.3)):0);camera.x+=(targetX-camera.x)*Math.min(1,dt*4);camera.y+=(targetY-camera.y)*Math.min(1,dt*(gliding?8:4));}
  if(Math.abs(oldX-player.x)+Math.abs(oldY-player.y)>.001)dirty=true;
  updateFamily(dt);
  if(liftMath.open)return;
  updateCheer(dt);
  updateAdventure(dt);
  if(rideTarget==null && world.bank>=fares[world.hearts] && checkStage())syncRewards();
  if(rideTarget==null && (showingDoor!==atDoor() || $('level').textContent!==levelName() || showingDescent!==(currentFloor()<world.hearts)))syncRewards();
  if(rideTarget!=null){
    foxTrip=scent=null;
    dingDing.x=player.x;
    dingDing.y=player.y;
  }else{
    const wet=inWater(dingDing);
    shakeDry=Math.max(0,shakeDry-dt);
    if(foxWet&&!wet&&!reducedMotion){
      shakeDry=.58;
      scatterChips(dingDing.x+.3,dingDing.y+1,'#78eaff',10);
    }
    foxWet=wet;
    if(foxTrip){fetchStep(dt);return;}
    if(whale.on){sitOnWhale();return;}
    if(foxRide){rideWind(dt);return;}
    updateNose(dt);
    const looseBall=pounceDelay<=0 && Math.abs(motion.vx)<1 ? world.ball : null;
    gravityStep(dingDing,dt);
    if(dingDing.grounded)scout(dingDing,player,world.tiles,dt,Math.random,looseBall,litForFox);
    followPlayer(dingDing,player,world.tiles,dt,foxDig,litForFox,{wet:inWater(dingDing),jumpSpeed});
  }

}
const colors=Object.fromEntries(materials.map(m=>[m.id,m.color]));Object.assign(colors,{dirt:'#a583be',grass:'#ae87c5'});
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function star(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.3,y-r*.3);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.3,y+r*.3);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.3,y+r*.3);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.3,y-r*.3);ctx.closePath();ctx.fill();}
function oval(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
// Pixel masters stay at native resolution. Only the final blit scales with zoom.
const pixelCache=new Map();
function pixelMaster(key,w,h,paint){
  if(pixelCache.has(key))return pixelCache.get(key);
  const image=document.createElement('canvas');
  image.width=w;image.height=h;
  const brush=image.getContext('2d');
  paint((x,y,width,height,color)=>{
    brush.fillStyle=color;
    brush.fillRect(x,y,width,height);
  });
  pixelCache.set(key,image);
  return image;
}
function stamp(key,rows,palette,x,y,unit,flip=false){
  const w=Math.max(...rows.map(row=>row.length));
  const sprite=pixelMaster(key,w,rows.length,put=>{
    rows.forEach((row,j)=>[...row].forEach((id,i)=>{
      if(palette[id])put(i,j,1,1,palette[id]);
    }));
  });
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if(flip)ctx.scale(-1,1);
  ctx.drawImage(sprite,0,0,w*unit,rows.length*unit);
  ctx.restore();
}
const foxInk={k:'#482148',o:'#ff8749',s:'#d04b52',p:'#ff87af',w:'#fff5db',g:'#ffda56'};
const foxPixels=[
 '..........kk.......kk',
 '..........kok.....kok',
 '..........kpokkkkkopk',
 '..........kpooooooopk',
 '..........kooggggoook',
 '..........koooooooook',
 '.........kowkoooowkok',
 '.........kowkoowwwkok',
 '....kkkkkkppwwkwwwppk',
 '...koooooskwwwwwwwk',
 '..koooooooskkkkkkk',
 '..kooooosssgggggk',
 '..ksoooooswwwwwk',
 '...ksssssswwwwk',
 '....kkkkkkkkkk'
];
let foxGeared=false;
function foxSprite(x,y,s,time){
  const dir=dingDing.direction,u=s/16;
  const step=!reducedMotion&&dingDing.moving?Math.round(Math.sin(time/95)):0;
  const waterBob=inWater(dingDing)?(reducedMotion?-4:-4+Math.sin(time/320)*1.5):0;
  const base=x+s*.32+u*shakeDry*4*Math.sin(shakeDry*50),feet=y+s*1.7+waterBob*u;
  const wag=reducedMotion?0:Math.round(1.3*Math.sin(time/230));
  stamp('tail',['kkk','kwwkk','kwwwok','kwooook','.kooook','..kossk','...kkk'],foxInk,base-dir*u*17,feet-u*(10+wag),u,dir<0);
  for(const side of [-1,1])rect(base-dir*4*u+(side*4-1)*u,feet-4*u,3*u,(4+step*side)*u,foxInk.k);
  stamp('fox',foxPixels,foxInk,base-dir*u*14,feet-(16+Math.abs(step))*u,u,dir<0);
  const foxTop=surfaceAt(dingDing.x+.32,dingDing.y+1.35);
  foxGeared=!!waterBob&&(foxTop==null||dingDing.y+.89+foxShift-foxTop>(foxGeared?.05:.4));
  if(foxGeared){
    ctx.save();
    ctx.translate(base,feet-Math.abs(step)*u);
    ctx.scale(dir*u,u);
    diveSuit(-6,-5,.71,'#ff944c');
    diveMask(1.5,-9,.92);
    ctx.restore();
  }
}
const ellieInk={k:'#402044',h:'#834049',l:'#ba6552',g:'#ffbb32',y:'#fff687',w:'#fffaff',f:'#ffdbba',s:'#f9a584',p:'#ff789e',v:'#9045ce',d:'#6235aa',b:'#61dbfd',r:'#f44893'};
const elliePixels=[
 '........y........',
 '...y...ygy...y...',
 '...ggggggggggg...',
 '...gygggpgggyg...',
 '..khhhhhhhhhhhk..',
 '.khlllllhhhhhhkk.',
 '.khhhhhhffhhhhhk.',
 'khhhhfffffffhhhk',
 'khhffffffffffhhk',
 'khffwkkfffwkkfhk',
 'khffkkkfffkkkfhk',
 'khffkkkfffkkkfhk',
 'khfppfffffffpphk',
 'khhfffsfkfsffhhk',
 '.khhffffffffhhk.',
 '.khhkrwwwwrkhhk.',
 '.kkkrpryyrprkkk.',
 '..krrppggpprrk..',
 '..kfkppppppkfk..',
 '..kfkrrwwrrkfk..',
 '..kkvvvbbvvvkk..',
 '...kvvvvvvvvk...',
 '..kdvdvdvdvddk..',
 '..kwwwwwwwwwwk..',
 '...kkkkkkkkkk...'
];
// Draw jointed limbs and the bicycle on the sprite's own pixel grid.
function pixelLine(x,y,x2,y2,width,color){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x),Math.abs(y2-y))));
  const offset=Math.floor(width/2);
  for(let i=0;i<=n;i++)rect(Math.round(x+(x2-x)*i/n)-offset,Math.round(y+(y2-y)*i/n)-offset,width,width,color);
}
function bicycle(distance,phase){
  const angle=distance*16/5.5;
  for(const hub of [-10,10]){
    for(let i=0;i<6;i++){
      const a=angle+i*Math.PI/3;
      pixelLine(hub,-6,hub+5*Math.cos(a),-6+5*Math.sin(a),1,'#ffefbc');
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      rect(hub+Math.round(5*Math.cos(a))-1,-7+Math.round(5*Math.sin(a)),2,2,'#39204e');
    }
    rect(hub-1,-7,2,2,'#ffdc65');
    rect(hub+Math.round(4*Math.cos(angle)),-6+Math.round(4*Math.sin(angle)),1,1,'#ff67b7');
  }
  bikeLeg(phase+Math.PI,'#563375');
  for(const [x,y,a,b] of [[-10,-6,-4,-14],[-10,-6,0,-6],[-4,-14,0,-6],[0,-6,7,-14],[-4,-14,7,-14],[10,-6,6,-17]]){
    pixelLine(x,y,a,b,2,'#ef388b');
    pixelLine(x,y-1,a,b-1,1,'#ffb6da');
  }
  rect(-8,-16,8,2,'#472051');
  rect(5,-18,6,2,'#52235a');
  rect(9,-17,5,4,'#ef9b36');rect(8,-18,7,2,'#ffe168');
  rect(11,-20,2,2,'#ff84cb');
  rect(-2,-8,4,4,'#ffda54');
}
function bikeLeg(phase,color){
  const footX=3*Math.cos(phase),footY=-6+3*Math.sin(phase);
  const dx=footX+4,dy=footY+15;
  const length=Math.hypot(dx,dy);
  const bend=Math.sqrt(Math.max(0,49-length*length))/length;
  const kneeX=-4+dx/2+dy*bend,kneeY=-15+dy/2-dx*bend;
  pixelLine(-4,-15,kneeX,kneeY,3,color);
  pixelLine(kneeX,kneeY,footX,footY-1,2,color);
  pixelLine(0,-6,footX,footY,1,'#512458');
  rect(Math.round(footX)-1,Math.round(footY)-2,4,2,'#ffcf4d');
  rect(Math.round(footX)-1,Math.round(footY),4,1,'#401d47');
}
// Check the face, so wading in shallow pools leaves everyone's clothes dry.
// Scuba gear goes on once Eleanor's head is under, and stays on until she is
// clearly back at the top, so it never blinks at the surface.
let geared=false;
function wearsGear(){
  const level=surfaceAt(player.x+.32,player.y+1.35);
  if(!world.hasScuba||level==null)return geared=false;
  const depth=player.y+floatDepth-level;
  return geared=depth>(geared?.2:.6);
}
function submerged(x,y){
  const key=Math.floor(y)*WIDTH+wrapX(Math.floor(x));
  return water.has(key) && (water.has(key-WIDTH)||y>(surfaceAt(x,y)??Math.floor(y))+.22);
}
function diveSuit(x,y,scale,trim){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  rect(-7,-4,4,9,'#242048');
  rect(-6.5,-3.5,3,8,'#ffb433');
  rect(-6,-3,1,6,'#fff38e');
  rect(-7,-1,4,1,'#514489');
  rect(-4,-4,8,9,'#242048');
  rect(-3,-4,6,7,'#225493');
  for(const side of [-1,1])rect(side*2-1,-4,2,6,trim);
  rect(-4,2,8,1,'#73efff');
  rect(-1,1.5,2,2,'#ffe267');
  ctx.restore();
}
function diveMask(x,y,scale){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  ctx.lineCap='round';
  ctx.strokeStyle='#231a48';
  ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(0,3.5);ctx.quadraticCurveTo(-8,8,-6,2);ctx.stroke();
  for(const side of [-1,1]){
    const cx=side*2.85;
    oval(cx,0,3.1,2.45,'#28dcff55');
    ctx.beginPath();ctx.ellipse(cx,0,3.1,2.45,0,0,Math.PI*2);
    ctx.lineWidth=1.45;ctx.strokeStyle='#221948';ctx.stroke();
    ctx.lineWidth=.69;ctx.strokeStyle='#60f5ff';ctx.stroke();
    oval(cx-1,-1.25,.93,.36,'white');
  }
  oval(0,3.5,1.87,1.45,'#211743');
  oval(0,3.5,1.16,.86,'#ffcd42');
  rect(-.64,3.21,1.28,.52,'#52366e');
  ctx.restore();
}
// Keep her face upright while the shoulders roll and the legs flutter.
function swimSprite(x,y,s,time){
  const u=s/16,active=swimMoving;
  const phase=reducedMotion?0:swimPhase;
  const kick=Math.sin(phase*2)*(active?3.4:1.4);
  const bob=reducedMotion?0:Math.sin(time/420)*1.1;
  const blink=!reducedMotion&&time%4800>4650;
  const head=elliePixels.slice(0,16);
  if(blink)for(const i of [9,11])head[i]=head[i].replace(/[wk]{3}/g,'fff');
  ctx.save();
  ctx.translate(Math.round(x+.32*s),Math.round(y+.9*s+bob*u));
  ctx.scale(u*facing,u);
  const tilt=active?Math.max(.12,Math.min(1.25,.87+player.vy*.17)):.15;
  const diving=wearsGear();
  ctx.rotate(tilt);
  for(const side of [-1,1]){
    const knee=side*(2+kick*.55),foot=side*(2+kick);
    pixelLine(side*2,6,knee,10,3,'#7236ac');
    pixelLine(knee,10,foot,13,3,'#63349d');
    pixelLine(foot-1,13,foot+2,13,2,'#ffc953');
    if(diving){
      pixelLine(foot,13,foot+side*2,16,3,'#19bfd6');
      pixelLine(foot+side*2-2,16,foot+side*2+2,16,2,'#75f8ff');
    }
  }
  function arm(side){
    const reach=Math.sin(phase)*side;
    const elbow=side*(7+Math.cos(phase)*1.8);
    const handY=active?2+reach*8:4+reach*3;
    pixelLine(side*3,1,elbow,2+reach*3,3,'#f44893');
    pixelLine(elbow,2+reach*3,side*8,handY,2,'#ffdbba');
    rect(side*8-1,Math.round(handY)-1,3,3,'#ffdbba');
  }
  arm(-1);
  stamp('swimsuit',elliePixels.slice(16),ellieInk,-8,-1,1);
  if(diving)diveSuit(0,3,.92,'#ff62ae');
  arm(1);
  ctx.translate(0,-6);
  ctx.rotate(-tilt*.84);
  stamp(blink?'swim-blink':'swim-head',head,ellieInk,-8,-9,1);
  if(diving)diveMask(0,1.5,1);
  ctx.restore();
}
function heldTool(bob){
  if((!world.hasPick&&mode==='dig') || swing || (mode!=='build' && mode!=='dig' && mode!=='draw'))return;
  ctx.save();
  ctx.translate(6,-10+bob);
  pixelLine(-2,0,2,0,3,'#ffdbba');
  pixelLine(1,2,6,-5,3,'#58214f');
  pixelLine(1,2,6,-5,1,'#ffbe4e');
  if(mode==='dig'){
    pixelLine(3,-8,9,-2,3,'#4b285b');
    pixelLine(3,-8,9,-2,2,pickColors[world.pickTier]);
    rect(5,-6,2,2,'#ffdb56');
  }else{
    pixelLine(5,-5,8,-8,4,'#fff1c5');
    pixelLine(7,-7,9,-9,3,mode==='draw'?'#ffcc52':'#f3569a');
  }
  ctx.restore();
}
// Reuse the crown and hair palette for a rear-facing climb.
const climbRows=elliePixels.slice(0,8).concat([
  'khhlhhllhhhhhhhk','khhhhhhhhhhhhhhk','khhhhhhhhhhhhhhk',
  'khhhhhhhhhhhhhhk','khhhhllllhhhhhhk','khhhhhrrrhhhhhhk',
  '.khhhrryrrhhhhk.','..kkkrhhhrkkkk..','...kpklhhkpk....',
  '...krkhhhkrk....','...kkwkhkwwk....','...kvvvkvvvk....',
  '..kdvvvvvvvdk...','..kwwwwwwwwwk...','...kkkkkkkkk....'
]);
// Hold each grip on a fixed rung during the planted part of its cycle.
function ladderGrip(feet,offset,side){
  const r=(feet+offset-.13)*3;
  const base=Math.floor((r-side)/4)*4+side;
  const p=(r-base)/4;
  const f=Math.max(0,Math.min(1,(p-.24)/.52));
  return (base+4*f*f*(3-2*f)-r)/3+offset;
}
function drawClimber(x,y,s){

  const worldFeet=player.y+1.7;
  const sway=reducedMotion?0:Math.sin(worldFeet*Math.PI*1.5);
  const u=s/15;
  ctx.save();
  ctx.translate(Math.round(x+.32*s),Math.round(y+1.7*s));
  ctx.scale(u,u);
  for(const side of [-1,1]){
    const leg=reducedMotion?-2:15*ladderGrip(worldFeet,-.21,side);
    const knee=Math.min(-4,leg-2);
    pixelLine(side*2,-6,side*5,knee,3,'#6b3baf');
    pixelLine(side*5,knee,side*3,leg-1,3,'#854edf');
    rect(side*3-2,leg-2,4,2,'#442357');
    rect(side*3-2,leg-1,4,1,'#ffbb55');
  }
  stamp('climbing',climbRows,ellieInk,-8+sway,-29+Math.abs(sway),1);
  for(const side of [-1,1]){
    const grip=reducedMotion?-15:15*ladderGrip(worldFeet,-1.05,-side);
    pixelLine(side*4,-11,side*7,-10+Math.min(0,(grip+12)*.45),3,'#de4388');
    pixelLine(side*7,-10+Math.min(0,(grip+12)*.45),side*5,grip,3,'#ff7bb4');
    rect(side*5-2,grip-1,4,3,'#69304c');
    rect(side*5-1,grip-1,3,2,'#ffdbba');
  }
  ctx.restore();
}
function ellieSprite(x,y,s,time){
  const over=vault&&!reducedMotion?vault.age/vault.time:1;
  if(over<.45||player.climbing&&!player.perched&&rideTarget==null&&stairSpot(player.y)===null){drawClimber(x,y,s);return;}
  // How far she still has to straighten up after pulling herself over an edge.
  const rise=over<1?(1-over)/.55:0,stepping=!reducedMotion&&stepAge<stepTime?1-stepAge/stepTime:0;
  const ride=onBike(),wet=inWater(player);
  const u=s/(ride?18:14.5);
  const moving=running&&!reducedMotion&&!wet;
  const airborne=!player.grounded&&!wet&&rideTarget==null&&!reducedMotion;
  const stride=travelled*2*Math.PI/2.4;
  const gait=moving?Math.sin(stride):0;

  const recoil=swing&&!reducedMotion?Math.sin(Math.PI*swing.age/.27):0;
  const crouch=Math.max(rise*1.7,landingAge<.18?Math.sin(Math.PI*landingAge/.18):0);
  const phase=travelled*2*Math.PI/4.5;
  const blink=!reducedMotion&&time%4800>4650;
  const rows=blink?elliePixels.map((row,i)=>[9,11].includes(i)?row.replace(/[wk]{3}/g,'fff'):row):elliePixels;
  ctx.save();
  ctx.translate(Math.round(x+.32*s),Math.round(y+1.7*s));
  ctx.scale(u*facing,u);
  let torsoX=0,torsoY=-29;
  if(ride){
    bicycle(travelled,phase);
    torsoX=-3;torsoY=-37;
    pixelLine(-2,-21,6,-17,3,'#ec8d84');
  }else{
    const breath=!reducedMotion&&!moving&&!airborne&&rideTarget==null?.62*Math.sin(time/490):0;
    torsoY+=Math.round(breath+crouch*2.6+recoil*1.5-(moving?1.6*Math.abs(gait):0));
    torsoX=(moving?1:0)+Math.round(recoil*1.5+rise*3+(stepWay>0?stepping*1.6:0));
    for(const side of [-1,1]){
      const front=side*(gait||1)>0;
      const reach=rise?(side>0?6:-3):gliding?side*2-3+(reducedMotion?0:Math.sin(glideAge*4+side)*1.4):airborne?side*(player.vy<0?5:3):moving?side*gait*6:side*3;
      const lift=rise?(side>0?rise*7:0):stepping&&front&&!airborne?2+stepping*(stepWay>0?6:2):airborne?(player.vy<0?(side<0?5:2):.5):moving?Math.max(0,side*Math.cos(stride))*4:0;
      const hip=side*2,knee=hip+reach*.45+lift*.65;
      const footY=-2-lift;
      pixelLine(hip,torsoY+22,knee,-5-lift*.7,3,'#65349c');
      pixelLine(knee,-5-lift*.7,reach,footY,3,'#65349c');
      rect(Math.round(reach)-2,Math.round(footY),5,2,'#422048');
      rect(Math.round(reach)-1,Math.round(footY),3,1,'#ffb137');

    }
  }
  stamp(blink?'blink':'ellie',rows,ellieInk,torsoX-8,torsoY,1);
  if(rideTarget!=null){
    // Cradle the fox between the sleeves and the foreground mittens.
    const wiggle=reducedMotion?0:Math.round(Math.sin(time/145));
    for(const side of [-1,1])pixelLine(side*6,-11,side*7,-7,3,'#f74f98');
    stamp('tail',['kkk','kwwkk','kwwwok','kwooook','.kooook','..kossk','...kkk'],foxInk,-13,-11+wiggle,.83);
    stamp('fox',foxPixels,foxInk,-9,-15,.82);
    for(const side of [-1,1]){
      pixelLine(side*7,-7,side*3,-5,3,'#f19a8e');
      pixelLine(side*6,-7,side*3,-6,2,'#ffdfbd');
    }
  }else if(ride){
    bikeLeg(phase,'#814dd2');
    pixelLine(-5,-21,0,-17,3,'#ff609d');
    pixelLine(0,-17,6,-18,2,'#ffd4ae');
  }else if(chat && chat.age>=2.8 && !airborne && !moving){
    const wave=reducedMotion?0:Math.sin(chat.age*13);
    pixelLine(-4,-11,-8,-10,3,'#f64a93');
    pixelLine(-8,-10,-9+wave,-15,3,'#ff89ae');
    rect(-10+wave,-17,3,3,'#ffd8b0');
  }else if(gliding){
    // Both hands are on the umbrella.
  }else if(moving||airborne){
    const hand=airborne?(player.vy<0?7:-5):-6*gait;
    pixelLine(-3,torsoY+17,hand-2,torsoY+20,3,'#f64a93');
    pixelLine(hand-2,torsoY+20,hand,torsoY+18,2,'#ffdbba');
  }
  if(gliding)drawUmbrella(gait);
  else if(rideTarget==null&&!ride)heldTool(Math.round(gait+recoil));
  ctx.restore();
}
// Each level's darkness leans toward its own light.
const caveShades=['#0a0320','#1b0418','#10052e','#03170f','#03102c','#05180c','#031329','#150530','#1c0a10'];
const caveTints=['#753975','#803259','#493765','#2a665d','#1a4674','#284a65','#423370','#302859','#782863'];
const stoneTints=['#8a54b822','#fd4c854c','#7458ae30','#3bcb843f','#2475c144','#61eade33','#8364ea3d','#25399c44','#ef5cb23c'];
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const tileRamps={
  grass:['#ffdf90','#ff8cc1','#d151ae','#8c4599','#643675'],
  dirt:['#e9a6c9','#b773b3','#995cac','#804895','#633478'],
  stone:['#ceb0ff','#a583e0','#8666c4','#7152af','#563f92'],
  reef:['#a2edff','#7495e2','#576fc8','#4455a3','#37377d'],
  gem:['#f0a3ee','#a366c4','#7c4caa','#653c95','#452c72'],
  deep:['#af91ff','#6852b4','#493881','#392965','#2a2257'],
  wood:['#fff5a4','#ffcf50','#f5a035','#d07441','#9d4760'],
  leaves:['#ffdcf4','#ff9fd5','#ec69b1','#c04d9f','#8d3986']
};
function masonry(id,x,y,s,wx,wy){
  const type=id!=='stone'?id:wy<48?'stone':wy<72?'reef':wy<96?'gem':'deep';
  const ramp=tileRamps[type];
  if(!ramp)return false;
  const variant=((wx*31+wy*17+wx*wy*7)>>>0)%5;
  const art=pixelMaster(type+variant,16,16,put=>{
    const [shine,lit,base,shade,dark]=ramp;
    put(0,0,16,16,base);
    if(id==='wood'){
      put(0,0,16,2,shine);put(0,2,15,10,lit);
      put(0,0,2,14,shine);put(14,2,2,12,shade);
      put(0,14,16,2,shade);put(15,14,1,2,dark);
      put(3,3,5,1,'#ffffd2');put(3,4,2,1,'#ffffd2');
      for(let i=3;i<13;i++)put(i,12-i%2,1,1,base);
      return;
    }
    // Broad facets, with a narrow ordered transition along the shadow edge.
    for(let i=0;i<16;i++){
      const cut=14-Math.floor(((variant%2?15-i:i)+variant)/4);
      put(i,cut,1,16-cut,shade);
      for(let j=cut-3;j<cut;j++)if(bayer[(j%4)*4+i%4]<(j-cut+4)*4)put(i,j,1,1,shade);
    }
    put(0,0,8+variant,1,lit);put(0,0,1,4+variant,lit);
    if(variant%2){put(2+variant,3,4,1,lit);put(2+variant,4,2,1,lit);}
    put(11-variant,5+variant,2,1,shade);
    put(12,15,4,1,dark);
    if(id==='grass'||id==='leaves'){
      for(let i=0;i<16;i+=2){
        const depth=4+((i*i+variant*3+i)%5);
        put(i,0,2,depth+1,shade);put(i,0,2,depth,base);
        put(i,0,2,depth-2,lit);put(i,0,2,1,shine);
      }
      put(3,2,3,1,shine);put(10,3,2,1,shine);
    }
  });
  const left=Math.round(x),top=Math.round(y);
  ctx.drawImage(art,left,top,Math.round(x+s)-left,Math.round(y+s)-top);
  return true;
}
function drawCottageTile(x,y,s,col,row){
  const u=s/16;
  rect(x,y,s+.4,s+.4,'#553982');
  rect(x+u,y+u,s-2*u,s-3*u,row===COTTAGE?'#a38dd9':'#8278c0');
  rect(x+u,y+u,s-2*u,2*u,row===COTTAGE?'#bdf8f6':'#b8b4ea');
  rect(x+u,y+3*u,u,10*u,'#c3b9f0');
  rect(x+2*u,y+12*u,13*u,2*u,'#7460a9');
  const start=col%2?6:9;
  for(const [dx,dy,w,h] of [[0,0,1,4],[-2,4,3,2],[-2,6,1,2],[-1,8,2,1],[0,9,1,2]]){
    rect(x+(start+dx)*u,y+dy*u,w*u,h*u,'#584181');
  }
}
function drawBeamCandle(x,y,s,col,time){
  const u=s/16;
  const tip=reducedMotion?0:Math.round(Math.sin(time*.006+col));
  const pixel=(a,b,w,h,color)=>rect(x+a*u,y+b*u,w*u,h*u,color);
  const halo=ctx.createRadialGradient(x+8*u,y+6*u,0,x+8*u,y+6*u,s*.74);
  halo.addColorStop(0,'#fffa9fea');
  halo.addColorStop(.42,'#ff993c80');
  halo.addColorStop(1,'#ff6b2300');
  pixel(-4,-6,24,24,halo);
  pixel(4,12,8,3,'#55243e');
  pixel(4,12,8,1,'#ffca55');
  pixel(6,8,4,4,'#ffbf8d');
  pixel(6,8,3,4,'#fff3d9');
  pixel(7,7,1,2,'#70283b');
  pixel(6,4,4,3,'#ff801e');
  pixel(7+tip,2,2,3,'#ffdc39');
  pixel(7,4,2,3,'#fffce1');
}
// Pipes draw their own joints, flanged mouths and a glass strip of moving water.
function drawPipe(x,y,s,wx,wy){
  const u=s/16,wet=wetPipes.has(wy*WIDTH+wx),t=reducedMotion?0:sceneTime/1000;
  const joined=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dy])=>world.tiles[wy+dy]?.[wrapX(wx+dx)]==='pipe');
  const mouths=pipeMouths(world.tiles,wx,wy);
  rect(x,y,s,s,'#33204f');
  const arms=joined.concat(mouths);
  const layer=(half,color)=>{
    rect(x+(8-half)*u,y+(8-half)*u,half*2*u,half*2*u,color);
    for(const [dx,dy] of arms){
      if(dx)rect(x+(dx>0?8:0)*u,y+(8-half)*u,8*u,half*2*u,color);
      else rect(x+(8-half)*u,y+(dy>0?8:0)*u,half*2*u,8*u,color);
    }
  };
  layer(6,'#1d4f55');layer(5,'#2f8f78');layer(3.6,'#56d2ab');layer(2,wet?'#1f7fe0':'#27595f');
  if(wet)for(const [dx,dy] of arms){
    const p=(t*1.6+(wx+wy)*.37)%1;
    // Bubbles always sink, and drift along level stretches.
    if(dx)rect(x+(dx>0?8+p*7:p*7)*u,y+7*u,2*u,1.4*u,'#c9fbff');
    else rect(x+7*u,y+(dy>0?8+p*7:p*7)*u,1.4*u,2.4*u,'#c9fbff');
  }
  for(const [dx,dy] of mouths){
    if(dx){rect(x+(dx>0?12:0)*u,y+u,4*u,14*u,'#1d4f55');rect(x+(dx>0?13:1)*u,y+2*u,2*u,12*u,'#8bf0cb');}
    else{rect(x+u,y+(dy>0?12:0)*u,14*u,4*u,'#1d4f55');rect(x+2*u,y+(dy>0?13:1)*u,12*u,2*u,'#8bf0cb');}
  }
}
function block(id,x,y,s,wx,wy){
  if(id==='lamp'&&wy>SURFACE)id=lampAt(world,wy*WIDTH+wrapX(wx))||id;
  if(id==='pipe'){drawPipe(x,y,s,wx,wy);return;}
  if(id==='door'){
    // A friend carries the door before it has a place in the world.
    if(wx==null){rect(x+s*.2,y,s*.6,s,'#8a5a72');rect(x+s*.27,y+s*.07,s*.46,s*.9,'#4fa3a5');rect(x+s*.6,y+s*.5,s*.08,s*.1,'#ffe29a');}
    else drawDoor(x,y,s,wx,wy);
    return;
  }
  if(id==='bridge'){drawBridge(x,y,s,wx,wy);return;}
  if(id==='fan'){drawFan(x,y,s,wx,wy);return;}
  if(id==='hive'){
    const honey=world.honey[wy*WIDTH+wx]||0;
    rect(x+s*.47,y,s*.06,s*.16,'#8a5a1f');
    [[.3,.14,.4],[.2,.3,.6],[.14,.46,.72],[.17,.62,.66],[.25,.78,.5]].forEach(([a,b,w],i)=>{
      rect(x+s*a,y+s*b,s*w,s*.17,'#a8691c');
      rect(x+s*(a+.02),y+s*b,s*(w-.04),s*.13,i%2?'#f7c757':'#f2b53c');
    });
    oval(x+s*.5,y+s*.66,s*.11,s*.1,'#5b3218');
    if(honey>0)rect(x+s*.2,y+s*.96,s*.6*honey,s*.04,'#ffe27a');
    if(honey>=1){
      const drip=reducedMotion?.5:(sceneTime/900)%1;
      oval(x+s*.62,y+s*(.92+drip*.2),s*.06,s*.1,'#ffb21f');
      star(x+s*.86,y+s*.16,s*.17,'#fff6a8');
    }
    return;
  }
  if(id==='timber'){
    const u=s/16;
    const plank=(a,b,w,h,c)=>rect(x+a*u,y+b*u,w*u,h*u,c);
    plank(0,0,16,16,'#502943');
    for(const top of [1,8]){
      plank(0,top,16,6,'#ad5439');
      plank(0,top,16,4,'#e88e46');
      plank(0,top,16,1,'#ffda87');
      plank(top===1?4:7,top+2,5,1,'#bf623a');
    }
    for(const side of [1,12]){
      plank(side,0,3,15,'#633249');
      plank(side,1,2,12,'#995358');
      for(const h of [3,10])plank(side,h,2,2,'#ffe6a1');
    }
    return;
  }
  if(!id)return;
  if(giftById[id]){
    const gift=giftById[id];
    rect(x,y,s,s,gift.color);
    rect(x,y,s,s*.1,'#ffffff60');rect(x,y+s*.87,s,s*.13,'#46175144');
    motif(gift.mark,(i,j)=>rect(x+(i+2)*s/11,y+(j+2)*s/11,s/11+.3,s/11+.3,'#fff0b9'));
    return;
  }
  if(id==='mushroom'){
    rect(x+s*.4,y+s*.46,s*.2,s*.54,'#c9f1eb');
    rect(x+s*.12,y+s*.33,s*.76,s*.27,'#27cfc6');
    rect(x+s*.27,y+s*.19,s*.46,s*.18,'#8dfff0');
    star(x+s*.35,y+s*.38,s*.1,'#fff6c7');
    return;
  }
  if(id==='glass'&&wy===6&&wx>=35&&wx<=39&&!world.built[wy*WIDTH+wx]){
    const pane=pixelMaster('skylight',16,16,put=>{
      put(0,0,16,16,'#523a92');
      put(1,1,14,14,'#5ed7f1');
      for(let i=0;i<7;i++){
        put(1+i,1+i,14-2*i,1,'#a6f8ff');
        put(1+i,14-i,14-2*i,1,'#7084ed');
        put(14-i,1+i,1,14-2*i,'#4aa2e5');
      }
      put(1,1,14,1,'#eaffff');put(0,14,16,2,'#efaa45');
      put(0,14,16,1,'#fff3a1');put(4,3,1,5,'white');put(2,5,5,1,'white');
    });
    ctx.drawImage(pane,x,y,s+.4,s+.4);
    return;
  }
  if(id==='waterfall'){drawSpout(x,y,s);return;}
  if(id==='spring'||id==='plank'){
    const img=icons[id];
    if(img.naturalWidth)ctx.drawImage(img,x,y,s,s);
    return;
  }
  if(id==='painting'){
    rect(x,y,s,s,'#f9bc47');
    drawPicture(ctx,world.picture,x+s*.07,y+s*.07,s*.86);
    return;
  }
  if(machineTypes.includes(id)){
    const key=wy*WIDTH+wx;
    ctx.save();
    ctx.translate(x+s/2,y+s/2);
    if(id==='wheel' && powered.has(key)){
      oval(0,0,s*.62,s*.62,'#8ff6ff55');
      if(!reducedMotion)ctx.rotate(sceneTime/420);
    }else if(id==='wheel' && triggered.has(key) && !reducedMotion)ctx.rotate(triggered.get(key)*Math.PI*4);
    const icon=icons[id];
    if(icon.naturalWidth)ctx.drawImage(icon,-s/2,-s/2,s,s);
    ctx.restore();
    return;
  }
  if(id==='prism'||id==='moon'){
    rect(x,y,s,s,'#7747ae');
    if(id==='prism'){
      ['#ff8ccc','#ffde75','#71ceff'].forEach((c,i)=>rect(x+1,y+1+i*s*.31,s-2,s*.31,c));
    }else{
      oval(x+s*.47,y+s*.5,s*.34,s*.34,'#ffdf89');
      oval(x+s*.6,y+s*.39,s*.29,s*.29,'#7747ae');
    }
    star(x+s*.74,y+s*.27,s*.16,'white');
    return;
  }
  if(id==='rail' && wx===liftColumn && wy<COTTAGE-2)return;
  if(id==='rail' && wx===liftColumn && wy>=COTTAGE-2){
    rect(x,y,s+.5,s+.5,'#261a4a');
    for(const side of [.08,.83]){
      rect(x+s*side,y,s*.09,s+.5,'#b36387');
      rect(x+s*side,y,s*.045,s+.5,'#ffd667');
    }
    if(wy%3===0)rect(x+s*.45,y+s*.42,s*.10,s*.16,'#bfa1ff');
    return;
  }
  if(id==='ladder'&&ladders.has(wy*WIDTH+wx)){drawLadder(x,y,s,ladders.get(wy*WIDTH+wx),wx,wy);return;}
  if(id==='rail'||id==='ladder'){const ladder=id==='ladder';rect(x+s*.2,y,s*(ladder?.1:.07),s,ladder?'#d3a454':'#b07b26');rect(x+s*.73,y,s*(ladder?.1:.07),s,ladder?'#d3a454':'#b07b26');for(let i=0;i<3;i++)rect(x+s*.2,y+s*(i/3+.1),s*.6,s*.07,ladder?'#ffe3a2':'#ffda69');return;}
  if(isLight(id)&&wx!=null&&lanterns.lamps.has(wy*WIDTH+wrapX(wx)))return; // Drawn after the lighting.
  if(isLight(id)){const [,,frame,flame]=lights[id];rect(x+s*.46,y,s*.08,s*.3,'#9a6925');rect(x+s*.29,y+s*.25,s*.42,s*.56,frame);rect(x+s*.35,y+s*.32,s*.3,s*.38,flame);rect(x+s*.42,y+s*.36,s*.13,s*.28,'#fffde1');return;}
  if(id==='bed'){drawBed(x,y,s,wx,wy);return;}
  if(isPlant(id)){drawFlower(id,createFlower(id),x+s*.5,y+s,s,.5,0);return;}
  if(masonry(id,x,y,s,wx,wy)){
    if(id==='stone')rect(x,y,s+.4,s+.4,stoneTints[sandbox?0:stageAt(wy)]);
    if(id==='stone'&&mineral(wx,wy)&&!world.built[wy*WIDTH+wx]){
      star(x+s*.55,y+s*.48,s*.24,'#ffdf65');
      star(x+s*.31,y+s*.29,s*.1,'#fffbd2');
    }
    if(id==='wood'&&wy>SURFACE && (solid(world.tiles[wy-1]?.[wx])||beamSupport(world.tiles,wx,wy))){
      const wave=reducedMotion?0:Math.sin(sceneTime/450+wx);
      star(x+s*.78,y+s*.22,s*(.1+.04*wave),'#fffdcd');
    }
    return;
  }
  rect(x,y,s+.5,s+.5,colors[id]);rect(x,y,s,2,'#ffffff10');rect(x+s-2,y,2,s,'#00000012');rect(x,y+s-2,s,2,'#00000018');
  const noise=((wx*17+wy*31)%11)/11;
  if(id==='bark'){
    rect(x,y,s*.14,s,'#733e61');
    rect(x+s*.18,y,s*.08,s*.76,'#e28b76');
    rect(x+s*.78,y+s*.19,s*.12,s*.81,'#803c5b');
    oval(x+s*.5,y+s*(.32+noise*.35),s*.15,s*.23,'#ed9878');
    oval(x+s*.5,y+s*(.32+noise*.35),s*.08,s*.15,'#793d5e');
  }
  if(id==='starry'){
    star(x+s*.5,y+s*.5,s*.39,'#ffe383');
    star(x+s*.18,y+s*.18,s*.09,'#fff');
  }
  if(id==='opal'){
    ctx.fillStyle='#478acd';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+s,y);ctx.lineTo(x+s,y+s);ctx.fill();
    star(x+s*.48,y+s*.5,s*.39,'#d9fffd');
  }
  if(id==='rose'){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#fff0cb';
    ctx.beginPath();ctx.moveTo(.5,.82);ctx.bezierCurveTo(-.25,.32,.33,.03,.5,.36);
    ctx.bezierCurveTo(.67,.03,1.25,.32,.5,.82);ctx.fill();ctx.restore();
  }



  if(id==='glass'){rect(x+3,y+3,s-6,s-6,'#91caff');rect(x+s*.45,y,2,s,'#4c83ce');rect(x,y+s*.5,s,2,'#4c83ce');rect(x+5,y+5,s*.15,s*.3,'#e5f6ff');}
  if(id==='brick'){rect(x,y+s*.5,s,2,'#ffd0ed');rect(x+s*.5,y,2,s*.5,'#ffd0ed');rect(x+s*.25,y+s*.5,2,s*.5,'#ffd0ed');}

}
function drawSpout(x,y,s){
  const p=(a,b)=>[x+a*s,y+b*s];
  facet([p(.04,0),p(.96,0),p(.86,.16),p(.14,.16)],'#c3b2ef');
  facet([p(.04,0),p(.14,.16),p(.2,.44),p(.08,.34)],'#9a86d8');
  facet([p(.96,0),p(.86,.16),p(.8,.44),p(.92,.34)],'#5b4797');
  facet([p(.14,.16),p(.86,.16),p(.8,.44),p(.2,.44)],'#7a66bb');
  rect(x+s*.28,y+s*.25,s*.44,s*.19,'#2f8fd0');
  rect(x+s*.28,y+s*.36,s*.44,s*.08,'#a9f0ff');
}
// Locks are drawn in door units, 24 to a tile.
function padlock(x,y,u,tilt=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(u,u);
  rect(-5,-10,10,3,'#e9e4ff');rect(-5,-9,3,8,'#c9c0ec');rect(2,-9,3,8,'#9b90c9');
  rect(-8,-3,16,13,'#5e2f1c');rect(-7,-2,14,11,'#f2ae3a');rect(-7,-2,14,3,'#ffdf7d');rect(5,1,2,8,'#c97a26');
  rect(-1.5,1,3,3,'#5e2f1c');rect(-.8,3,1.6,4,'#5e2f1c');
  ctx.restore();
}
function chain(x,y,a,b){
  const n=Math.max(1,Math.round(Math.hypot(a-x,b-y)/4));
  for(let i=0;i<=n;i++){
    const cx=x+(a-x)*i/n,cy=y+(b-y)*i/n+Math.sin(i/n*Math.PI)*2;
    rect(cx-2,cy-1.5,4,3,'#2a2142');rect(cx-1.4,cy-1,2.8,2,i%2?'#a9a0cf':'#6f669b');
  }
}
let lockSeen=null,lockTime=-9999;
function drawDoors(ox,oy,s,time){
  if(sandbox)return;
  if(lockSeen!==null&&world.hearts===lockSeen+1)lockTime=time;
  lockSeen=world.hearts;
  const here=currentFloor(),pulse=reducedMotion?0:Math.sin(time/210);
  const center=ox+(nearestX(liftColumn,camera.x)+.5)*s;
  for(const [floor,stop] of [...liftStops.entries(),...(world.sky.open?[[-1,skyDeck]]:[])]){
    const feet=oy+stop*s;
    if(feet<0||feet-3*s>screenH)continue;
    const active=floor===(inSky()?-1:here) && rideTarget==null;
    const open=active?(reducedMotion?Number(atDoor()):doorOpen):0;
    const submerged=water.has((stop-1)*WIDTH+liftColumn);
    // Eleanor cannot ride at all until the first fare is paid.
    const locked=floor>world.hearts||(floor===0&&!world.hearts),fare=fares[floor]||0;
    const gold=!locked?(submerged?'#86fff2':'#ffd361'):'#6d658f';
    for(let cx=center+Math.ceil((-s-center)/(s*WIDTH))*s*WIDTH;cx<screenW+s;cx+=s*WIDTH){
      ctx.save();
      ctx.translate(Math.round(cx),Math.round(feet));
      ctx.scale(s/24,s/24);
      if(submerged && floor<=world.hearts){
        for(const side of [-1,1])for(let i=0;i<4;i++){
          const rise=(i/4+(reducedMotion?0:time/2600))%1;
          const x=side*(20+2*Math.sin(rise*7+i)),y=-5-rise*54;
          oval(x,y,1.65,1.65,'#99fffba8');
          rect(x-.8,y-1,1,1,'#ffffff');
        }
      }
      if(active&&!locked){
        const glow=ctx.createRadialGradient(0,-26,4,0,-26,doorFlash?52:37);
        glow.addColorStop(0,submerged?'#70ffffcc':'#fff190a8');glow.addColorStop(1,submerged?'#20dcff00':'#ffb44100');
        rect(-55,-80,110,110,glow);
      }
      rect(-18,-52,36,53,'#382051');
      rect(-16,-50,32,50,gold);
      rect(-13,-47,26,47,'#291a51');
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);
        const w=12*(1-open);
        if(w>.1){
          rect(12-w,-46,w,45,locked?'#3a3458':'#6845b6');
          rect(12-w,-44,w*.76,40,locked?'#4c4570':'#9866e7');
          rect(12-w,-45,Math.min(w,1),44,'#4b266e');
          // No light behind a locked door.
          rect(12-w*.69,-39,w*.36,11,locked?'#231d3b':'#9cefff');
          rect(12-w*.69,-29,w*.36,2,locked?'#2d2649':'#6cc4fc');
        }
        rect(14,-49,1,47,locked?'#8a82ad':'#fff0ae');
        for(const h of [-44,-25,-6])rect(14,h,2,2,locked?'#a59dc6':'#fff9e1');
        ctx.restore();
      }
      rect(-19,-3,38,4,gold);rect(-18,-3,36,1,locked?'#8f87b0':'#fffbd5');
      rect(-13,-61,26,12,'#42255d');rect(-12,-60,24,10,gold);
      rect(-11,-59,22,8,'#4e307a');
      for(const dir of [-1,1]){
        const enabled=floor<=world.hearts && (dir<0?floor>0||floor===0&&world.sky.open:floor<world.hearts||floor<0);
        const color=enabled?(dir<0?'#80fbff':'#ffed74'):'#8871a7';
        for(let j=-3;j<=3;j++)rect(dir*5+j-1,-56+dir*(2-Math.abs(j)),2,2,color);
      }
      if(locked){
        chain(-15,-40,15,-8);chain(15,-40,-15,-8);
        padlock(0,-23+(active?pulse*.4:0),1.05);
      }else if(open<.25){
        oval(0,-18,6,6,'#493575');
        star(0,-18,active?4.7+pulse*.55:4,gold);
      }
      if(floor===0&&skyKnown()&&!world.sky.open)skyGems.forEach((_,i)=>{
        // Three blue lamps wait for the sky gems.
        const on=world.sky.gems.length>i;
        if(on)oval((i-1)*11,-84,6,6,'#7fe9ff55');
        star((i-1)*11,-84,4.4,on?'#8df1ff':'#54467a');
      });
      if(floor===world.hearts&&fare){
        // One lamp per gem. They light up as the fare is collected.
        const {filled}=heartMeter(world,floor),step=Math.min(8,42/fare);
        rect(-step*fare/2-2,-72,step*fare+4,10,'#2a1a40');
        for(let i=0;i<fare;i++){
          const cx=(i-(fare-1)/2)*step,on=i<filled,ink=on?'#ff5b9d':'#5b4a78';
          if(on)oval(cx,-67,4.4,4.4,'#ff5b9d44');
          rect(cx-1.5,-69.8,3,1.2,ink);rect(cx-2.7,-68.6,5.4,1.6,ink);rect(cx-1.7,-67,3.4,1.3,ink);rect(cx-.7,-65.7,1.4,1.3,ink);
          if(on)rect(cx-1.6,-69.4,1.3,1,'#ffd9ea');
        }
      }
      // A barred hatch closes the shaft until the next level is paid for.
      if(floor===world.hearts&&fare){
        rect(-15,2,30,19,'#17112b');
        for(const bar of [-11,-4,3,10])rect(bar-1.5,2,3,19,'#8a82ad');
        rect(-16,3,32,3,'#b3abd3');rect(-16,16,32,3,'#6d658f');
        if(floor)padlock(0,11,.72);
      }
      const drop=(time-lockTime)/1000;
      if(floor===world.hearts-1&&drop>=0&&drop<1.1){
        ctx.globalAlpha=Math.max(0,1-Math.max(0,drop-.6)*2);
        if(reducedMotion)padlock(9,-10,1.05,.5);
        else padlock(9*drop,Math.min(-9,-23-26*drop+70*drop*drop),1.05,drop*2.2);
        ctx.globalAlpha=1;
      }
      ctx.restore();
    }
  }
  placeSleepButton(ox,oy,s);
  const panel=$('lift-controls');
  const visible=mode!=='draw' && activeWorld===world && !boarding && $('toybox').hidden && nearLift() &&
    center>=0 && center<=screenW && (here>0 || world.hearts>0 || inSky() || skyKnown());
  panel.hidden=!visible;
  $('lift-up').hidden=!visible||inSky()||here===0&&!skyKnown();
  $('ride-down').hidden=!visible||!inSky()&&here>=world.hearts;
  if(visible){
    const y=oy+(stopHere()-2.65)*s-42;
    // Keep the controls still through both halves of the conversation.
    const speakerX=chat?ox+nearestX(chat.person.x+.32,camera.x)*s:Infinity;
    const shift=chat && screenW>620?(speakerX>=center?-215:215):0;
    panel.style.left=Math.min(screenW-82,Math.max(82,center+shift))+'px';
    panel.style.top=Math.min(screenH-52,Math.max(48,y))+'px';
  }
  if(doorFlash>0 && !atDoor()){
    const targetY=oy+(stopHere()-1)*s;
    const x=Math.max(34,Math.min(screenW-34,center)),y=Math.max(46,Math.min(screenH-46,targetY));
    if(x!==center||y!==targetY){
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(targetY-y,center-x));
      oval(0,0,24,24,'#42255d');
      pixelLine(-12,0,10,0,5,'#ffe574');
      for(const side of [-1,1])pixelLine(0,side*10,11,0,5,'#ffe574');
      ctx.restore();
    }else if(here!==0)star(x,targetY-s*1.96,12+pulse*2,'#fff58d');
  }
}
function magicLift(x,y,s,time,passenger=false){
  const phase=reducedMotion?0:time/900,moving=passenger||Math.abs(player.vy)>.1;
  const feet=y+s*1.7,cx=x+s*.5;
  ctx.save();
  const glow=ctx.createRadialGradient(cx,feet-s*.75,s*.1,cx,feet-s*.75,s*1.7);
  glow.addColorStop(0,'#ffe9a84d');glow.addColorStop(.5,'#dfb0ff38');glow.addColorStop(1,'#a4ceff00');
  ctx.fillStyle=glow;ctx.fillRect(cx-s*1.7,feet-s*2.45,s*3.4,s*3.4);
  if(passenger||rideTarget!=null){
    for(const side of [-1,1]){
      const edge=cx+side*s*.72;
      rect(edge-s*.035,0,s*.07,feet,'#ffdc84');
      for(let j=0;j<5;j++)star(edge,feet-s*((j+phase*2)%5),s*.105,'#fff4be');
    }
    oval(cx,feet-2.03*s,.81*s,.14*s,'#ffce69');
    star(cx,feet-2.15*s,.24*s,'#fff3bc');
  }
  // An open halo instead of a cage: Eleanor and Ding Ding remain visible.
  ctx.strokeStyle='#e6c5ff8c';ctx.lineWidth=Math.max(1,s*.035);
  ctx.beginPath();ctx.ellipse(cx,feet-s*.91,s*.69,s*1.2,0,Math.PI*.97,Math.PI*2.03);ctx.stroke();
  oval(cx,feet+s*.18,s*.62,s*.12,'#b997f044');
  oval(cx,feet+s*.05,s*.76,s*.13,'#a078cd');
  oval(cx,feet-s*.01,s*.78,s*.13,'#edbf58');
  oval(cx,feet-s*.045,s*.62,s*.075,'#fff0bc');
  for(const side of [-1,1]){
    const crystalX=cx+side*s*.63,crystalY=feet-s*.75+(reducedMotion?0:Math.sin(phase*2+side)*s*.07);
    ctx.fillStyle=side<0?'#a4d9ff':'#f5b7e4';ctx.beginPath();ctx.moveTo(crystalX,crystalY-s*.25);ctx.lineTo(crystalX+s*.13,crystalY);ctx.lineTo(crystalX,crystalY+s*.25);ctx.lineTo(crystalX-s*.13,crystalY);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#fff2e2';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(crystalX,crystalY-s*.21);ctx.lineTo(crystalX,crystalY+s*.21);ctx.stroke();
  }
  star(cx,feet-s*2.06,s*.13,'#ffe69b');
  for(let i=0;i<9;i++){
    const angle=i*2.4+phase*(moving?.8:.3),radius=s*(.39+(i%3)*.12);
    const rise=reducedMotion?i/9:((time/(moving?1000:2500)+i/9)%1);
    ctx.globalAlpha=.25+Math.sin(rise*Math.PI)*.65;
    star(cx+Math.cos(angle)*radius,feet+s*.4-rise*s*2.1,s*(i%2?.045:.065),i%3===0?'#ffd3ef':i%3===1?'#d0ecff':'#ffeaa6');
  }
  ctx.restore();
}
const water=new Set(),wetPipes=new Set();
let soaked=new Map(),foxWet=false,shakeDry=0;
let lastMudStep=0;
let soil=new Set(),ponds=[];
const animals=new Map(),grown=new Map();
let plants=new Map(),perches=[],wildClock=0,wildFresh=true,quietClue=6;
const heartCells=new Set([...treasures.filter((_,i)=>activeHearts.has(i)),...artChests].map(([x,y])=>y*WIDTH+x));
function updateWild(dt){
  quietClue=Math.max(0,quietClue-dt);
  if((wildClock-=dt)<=0){
    wildClock=.5;
    const reach=Math.min(46,Math.ceil(screenW/tileSize/2)+4),tall=Math.ceil(screenH/tileSize/2)+3;
    const cx=Math.floor(camera.x),cy=Math.floor(camera.y);
    const found=habitat(world,{light,sources,water},[cx-reach,cx+Math.min(reach,WIDTH-1-reach),cy-tall,cy+tall],heartCells);
    plants=found.plants;
    for(const k of grown.keys())if(!plants.has(k))grown.delete(k);
    for(const k of plants.keys())if(!grown.has(k))grown.set(k,wildFresh?1:0);
    perches=found.homes.filter(h=>h.kind==='bird');
    // Tall trees make good lookouts.
    for(const [k,f] of flowerBed)if(isTree(f.kind)&&f.h>2.5)perches.push({x:k%WIDTH,y:Math.floor(k/WIDTH)+.3-f.h});
    // New rooftops are the best seats on the hill.
    for(const c of glade.caps)if(c.y<SURFACE&&(c.kind==='roof'||c.kind==='canopy'))perches.push({x:c.x+c.w/2-.5,y:c.y-.9-roofHeight(c)},{x:c.x+c.w/2-.5,y:c.y-.9-roofHeight(c)});
    const homes=new Set();
    for(const h of found.homes){
      const key=h.kind+h.k;homes.add(key);
      if(!animals.has(key))animals.set(key,createAnimal(h));
    }
    for(const [key,a] of animals)if(!homes.has(key))a.gone=true;
    wildFresh=false;
  }
  for(const [k,size] of grown)if(size<1)grown.set(k,Math.min(1,size+dt/5));
  for(const [key,a] of animals){
    if(reducedMotion){a.fade=a.gone?0:1;a.turn=a.dir;}
    else stepAnimal(a,world.tiles,{x:nearestX(player.x,a.x),y:player.y,vx:player.vx},dt,Math.random,perches);
    if(a.fade<=0&&a.gone){animals.delete(key);continue;}
    if(world.wildFriends.includes(a.kind)||a.fade<.9||rideTarget!=null)continue;
    if(Math.abs(nearestX(a.x,player.x)-player.x-.32)>3||Math.abs(a.y-player.y-1.7)>2.6)continue;
    const {meet}=wildlife[a.kind];
    // Only the ones that teach a light color speak up, never over anything else.
    if(meet&&(clueTime>0||chat||quietClue>0))continue;
    world.wildFriends.push(a.kind);markDirty();syncWildFriends();
    if(meet){quietClue=20;burst(a.x-.5,a.y-1,'#fff3a0');showClue(meet,5);}
  }
}
const floraTones={crystal:['#3f63d8','#7fd0ff','#e2fbff'],fern:['#1f7a58','#3fc07a','#a5f29a'],blossom:['#c23f86','#ff8fc4','#ffe0ef'],toadstool:['#6a3bb0','#b07cf0','#eedcff'],meadow:['#4f9c6a','#8fd87a','#d6f59a']};
function drawPlant(kind,x,y,s,size,up,seed,t){
  const [dark,mid,pale]=floraTones[kind],d=up?-1:1,sway=reducedMotion||kind==='crystal'?0:Math.sin(t*1.4+seed*9)*.03;
  const shard=(a,w,h,lean)=>{
    const tip=[x+(a+lean+sway)*s,y+d*h*s],l=[x+(a-w)*s,y],r=[x+(a+w)*s,y],m=[x+(a+w*.25)*s,y];
    facet([l,m,tip],mid);facet([m,r,tip],dark);
  };
  if(kind==='crystal'){
    for(const [a,w,h,lean] of [[-.2,.09,.42,-.13],[.22,.08,.34,.13],[0,.12,.78,.03]]){
      const q=h*size,shoulder=q*.72,cx=x+a*s,lx=lean*size;
      const p=(dx,up2,f)=>[cx+(dx+lx*f)*s,y+d*up2*s];
      facet([p(-w,0,0),p(w*.2,0,0),p(w*.2,shoulder*.94,.8),p(-w,shoulder,.8)],mid);
      facet([p(w*.2,0,0),p(w,0,0),p(w,shoulder,.8),p(w*.2,shoulder*.94,.8)],dark);
      facet([p(-w,shoulder,.8),p(w*.2,shoulder*.94,.8),p(0,q,1)],pale);
      facet([p(w*.2,shoulder*.94,.8),p(w,shoulder,.8),p(0,q,1)],mid);
    }
  }else if(kind==='toadstool'){
    for(const [a,h,w] of seed>.5?[[-.12,.55,.26],[.24,.3,.16]]:[[.1,.46,.24],[-.22,.26,.15]]){
      const top=y-h*size*s,cx=x+(a+sway)*s,cap=w*size*s;
      facet([[cx-.045*s,y],[cx+.045*s,y],[cx+.03*s,top],[cx-.03*s,top]],pale);
      facet([[cx-cap,top],[cx,top+cap*.22],[cx-cap*.35,top-cap*.75]],mid);
      facet([[cx+cap,top],[cx,top+cap*.22],[cx+cap*.4,top-cap*.7]],dark);
      facet([[cx,top+cap*.22],[cx-cap*.35,top-cap*.75],[cx+cap*.4,top-cap*.7]],mid);
      rect(cx-cap*.15,top-cap*.35,cap*.2,cap*.18,pale);
    }
  }else if(kind==='fern'){
    for(const [h,lean] of [[.4,-.34],[.38,.34],[.58,-.15],[.62,.13]])shard(0,.055,h*size,lean*size);
  }else{
    const tall=kind==='meadow'?.3:.42;
    for(const [a,h,lean] of [[-.22,.75,-.06],[.02,1,.03],[.24,.7,.07]])shard(a,.035,tall*h*size,lean);
    const bloom=kind==='blossom'||seed>.72;
    if(bloom)for(const [a,h,lean] of kind==='blossom'?[[-.22,.75,-.06],[.02,1,.03],[.24,.7,.07]]:[[.02,1,.03]]){
      const cx=x+(a+lean+sway)*s,cy=y-tall*h*size*s,q=(kind==='blossom'?.11:.085)*s,[one,two]=kind==='blossom'?[mid,pale]:[['#ff8fc4','#ffd6ea'],['#ffd166','#fff3c0'],['#b98bff','#eadcff']][Math.floor(seed*97)%3];
      facet([[cx-q,cy],[cx,cy-q],[cx,cy+q]],two);facet([[cx+q,cy],[cx,cy-q],[cx,cy+q]],one);
    }
  }
}
function drawFlora(ox,oy,s,t,minX,maxX,minY,maxY){
  drawGarden(ox,oy,s,t,minX,maxX,minY,maxY);
  for(const [k,{kind,up,size}] of plants){
    const x=nearestX(k%WIDTH,camera.x),y=Math.floor(k/WIDTH);
    if(x<minX-1||x>maxX+1||y<minY-1||y>maxY+1)continue;
    const seed=chance(k%WIDTH,y,3),part=grown.get(k)??1;
    drawPlant(kind,ox+(x+.5+(seed-.5)*.2)*s,oy+(up?y+1:y)*s,s,size*part,up,seed,t);
    if(kind==='crystal'&&seed<.45&&crystalLamps.length<16)crystalLamps.push({x:x+.5,y:y+.5,reach:1.9*part+.01,color:'#58b8ff'});
  }
}
function drawWild(ox,oy,s,t,minX,maxX,minY,maxY){
  crystalLamps=[];
  farLayer('flora',ox,oy,s,sceneTime,(a,b,more)=>drawFlora(a,b,s,t,minX-more,maxX+more*3,minY-more,maxY+more*3));
  for(const a of animals.values()){
    let x=nearestX(a.x,camera.x),y=a.y;
    if(x<minX-2||x>maxX+3||y<minY-3||y>maxY+4)continue;
    let kind=a.kind,frame=a.phase*(a.wait>0&&!a.scared?1.2:9),turn=a.turn,middle=true;
    if(kind==='butterfly'||kind==='moth'){
      const p=a.phase*(kind==='moth'?1.5:.7),wide=kind==='moth'?.8:1.3;
      x+=Math.sin(p)*wide;y+=-.9+Math.sin(p*1.7+1)*.45;turn=Math.cos(p)*2;frame=a.phase*14;
    }else if(kind==='bat'){
      const awake=(Math.sin(a.phase*.35)+1)/2>.55&&!reducedMotion;
      if(awake){const p=a.phase*1.6;x+=Math.sin(p)*2.2;y+=-.25+Math.abs(Math.sin(p*.9))*.8;turn=Math.cos(p)*2;frame=a.phase*13;}
      else {kind='sleeper';y-=.65;}
    }else if(kind==='bird'&&a.fly){kind='flyer';frame=a.phase*12;y-=.3;}
    else middle=false;
    y-=a.hop;
    ctx.globalAlpha=Math.max(0,a.fade);
    drawAnimal(kind,ox+x*s,oy+y*s-(middle?0:sprites[kind][1]/32*s),turn,s,frame+7);
    ctx.globalAlpha=1;
  }
  // A loose flock crosses the evening sky.
  if(minY<SURFACE-2&&!world.night&&!reducedMotion)for(let f=0;f<2;f++){
    const span=screenW+s*10,dir=f?-1:1,lead=((t*s*(1.1+f*.3)+f*span*.55)%span)-s*5;
    for(let i=0;i<5;i++){
      const back=Math.ceil(i/2)*.95,x=dir>0?lead-back*s:screenW-lead+back*s;
      const y=oy+(2.2+f*1.7+Math.sin(t*.6+f)*.4+(i%2?-1:1)*Math.ceil(i/2)*.42)*s;
      drawAnimal('flyer',x,y,dir,s*.62,t*9+i*2);
    }
  }
}
let seaVisitors=[],seaAge=0,seaTime=0;
// Once a second, see which animals the still water is big enough for.
function updateSeaLife(){
  if(++seaAge<7)return;
  seaAge=0;
  const still=new Set();
  for(const [k,age] of pondAge)if(age===20)still.add(k);
  for(const k of water){
    const y=Math.floor(k/WIDTH);
    if(y>=oceanTop&&y<seaFloor(k%WIDTH))still.add(k);
  }
  seaVisitors=seaLife(world.tiles,still);
  if(rideTarget!=null||clueTime>0)return;
  const met=seaVisitors.find(v=>!world.seaFriends.includes(v.kind)&&
    Math.abs(v.y+v.h/2-player.y-.85)<4.5&&
    Math.abs(nearestX(visitorAt(v,seaTime).x,player.x)-player.x-.32)<6);
  if(!met)return;
  world.seaFriends.push(met.kind);
  const keeper=world.seaFriends.length===seaFriends.length;
  earn(keeper?110:10);
  syncSeaFriends();
  playPlucks([587,784,988],.08,.4,.045);
  if(keeper)burst(player.x,player.y,'#5fdcff');
  showClue(visitors[met.kind].name+(keeper?'! That is everyone. You are Keeper of the Water! +110 stars':'! Sea friend '+world.seaFriends.length+' of '+seaFriends.length+'. +10 stars'),keeper?9:5);
}
// Crystals are the only living lamps. Sea animals never glow. They are lit by
// the same daylight, lanterns and depth as everything around them.
let crystalLamps=[];
const schools=16;
const school=(i,t)=>({x:nearestX(WIDTH/schools*i+t*(i%2?.8:-.6),camera.x),y:57.4+i*3%7+.3*Math.sin(t+i),dir:i%2?1:-1});
function drawAnimal(kind,x,y,turn,s,frame,tilt=0){
  const [w,h,frames]=sprites[kind],u=s/16;
  if(x<-w*u||x>screenW+w*u||y<-h*u||y>screenH+h*u)return;
  ctx.save();
  ctx.translate(x,y);
  if(tilt)ctx.rotate(tilt);
  ctx.drawImage(animalPicture(kind,reducedMotion?0:Math.floor(frame)%frames,turn),-w*u/2,-h*u/2,w*u,h*u);
  ctx.restore();
}
function drawFish(i,x,y,dir,s,t){
  const wx=(x-screenOrigin[0])/s,wy=(y-screenOrigin[1])/s,[dx,dy]=dodge(wx,wy),fast=Math.hypot(dx,dy)>.35;
  drawAnimal('fish'+i,x+dx*s,y+dy*s,fast&&Math.abs(dx)>.2?Math.sign(dx):dir,s,t*(fast?18:7)+i);
}
let leaping=false;
function drawVisitor(v,ox,oy,s,t){
  const {kind}=v,[w,h]=sprites[kind],spot=visitorAt(v,t),u=s/16;
  const wx=nearestX(spot.x,camera.x),px=ox+wx*s;
  if(px<-w*u||px>screenW+w*u)return;
  if(!water.has(v.y*WIDTH+wrapX(Math.floor(spot.x))))return;
  const afloat=visitors[kind].surface?Math.max(-1,Math.min(1,(surfaceAt(spot.x,v.y)??v.y)-v.y)):0;
  let cy=v.y+v.h/2+.1*Math.sin(t*1.5+v.phase),tilt=0;
  // Ducks and ice floes sit on the waterline.
  if(kind==='duck')cy=v.y+.02+.04*Math.sin(t*2+v.phase);
  if(kind==='penguin')cy=v.y-.5+.05*Math.sin(t*1.4+v.phase);
  if(kind==='jelly')cy=v.y+v.h/2+.4*Math.sin(t*.8+v.phase);
  if(kind==='dolphin'){
    const leap=(t*.17+v.phase)%1;
    if(!reducedMotion&&(leap<.2)!==leaping){
      leaping=leap<.2;
      const top=surfaceAt(spot.x,v.y);
      if(top!=null)splash(wx,top,.8,Math.max(0,.7-Math.hypot(wx-player.x,v.y-player.y)/18));
    }
    if(!reducedMotion&&leap<.2){cy-=Math.sin(leap/.2*Math.PI)*2.1;tilt=-Math.cos(leap/.2*Math.PI)*.6*spot.dir;}
  }
  if(kind==='whale')cy=v.y+.3+h/32+.12*Math.sin(t*.7+v.phase);
  cy+=afloat;
  const py=oy+cy*s;
  if(py<-h*u||py>screenH+h*u)return;
  if(kind==='whale'&&!solid(world.tiles[v.y-1]?.[wrapX(Math.floor(spot.x))])){
    const blow=reducedMotion?.3:(t*.14+v.phase)%1;
    if(blow<.4)for(let i=0;i<9;i++){
      const p=(blow*6+i/9)%1,side=(i%3-1)*p;
      oval(px+spot.dir*34*u+side*s*1.3,oy+(v.y+.2-2.4*Math.sin(p*Math.PI*.75))*s,s*.14,s*.2,'#d8f7ffd0');
    }
  }
  drawAnimal(kind,px,py,spot.turn,s,t*(kind==='whale'?2:v.h>1?4:6)+v.phase*3,tilt);
}
function syncWildFriends(tip=''){
  const row=$('wild-friends'),kinds=Object.keys(wildlife);
  row.innerHTML='<b>Wild friends '+world.wildFriends.length+'/'+kinds.length+'</b>';
  let next=true; // Only what she has found, and one shape to look for.
  for(const kind of kinds){
    if(!world.wildFriends.includes(kind)&&!(next&&!(next=false)))continue;
    const found=world.wildFriends.includes(kind),button=document.createElement('button');
    const [w,h]=sprites[kind],picture=document.createElement('canvas');
    picture.width=w*2;picture.height=h*2;
    picture.getContext('2d').drawImage(animalPicture(kind,1,1),0,0);
    button.className=found?'found':'';
    button.setAttribute('aria-label',found?wildlife[kind].name:'Not found yet');
    button.append(picture);
    button.onclick=()=>syncWildFriends((found?wildlife[kind].name+': ':'')+wildlife[kind].hint);
    row.append(button);
  }
  const heading=document.createElement('b');heading.textContent='Giant plants '+world.giants.length+'/'+flowerKinds.length;row.append(heading);
  next=true;
  for(const kind of flowerKinds){
    if(!world.giants.includes(kind)&&!(next&&!(next=false)))continue;
    const found=world.giants.includes(kind),button=document.createElement('button'),picture=document.createElement('canvas'),c=picture.getContext('2d');
    picture.width=72;picture.height=72;
    for(const [points,color] of sculptFlower(kind,'bloom',{h:.72})){
      c.beginPath();points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](36+x*56,70+y*56));c.closePath();c.fillStyle=color;c.fill();
    }
    button.className=found?'found':'';
    button.setAttribute('aria-label',found?'Giant '+flowerInfo[kind].name:'Not grown yet');
    button.append(picture);
    button.onclick=()=>syncWildFriends(flowerInfo[kind].hint+' It also needs water and lots of room.');
    row.append(button);
  }
  if(tip){const line=document.createElement('p');line.textContent=tip;row.append(line);}
}
function syncSeaFriends(tip=''){
  const row=$('sea-friends');
  row.innerHTML='<b>Sea friends '+world.seaFriends.length+'/'+seaFriends.length+'</b><p class="tale">'+(world.seaFriends.length===seaFriends.length?
    'Everyone has clean water again. You are Keeper of the Water!':'The deep hole broke the old pipes, and the sea friends lost their pools. Make water for them and they will come back!')+'</p>';
  let next=true;
  for(const kind of seaFriends){
    if(!world.seaFriends.includes(kind)&&!(next&&!(next=false)))continue;
    const found=world.seaFriends.includes(kind),button=document.createElement('button');
    const [w,h]=sprites[kind],picture=document.createElement('canvas');
    picture.width=w*2;picture.height=h*2;
    picture.getContext('2d').drawImage(animalPicture(kind,0,1),0,0);
    button.className=found?'found':'';
    button.setAttribute('aria-label',found?visitors[kind].name:'Not found yet');
    button.append(picture);
    button.onclick=()=>syncSeaFriends((found?visitors[kind].name+': ':'')+visitors[kind].hint);
    row.append(button);
  }
  if(tip){
    const line=document.createElement('p');
    line.textContent=tip;
    row.append(line);
  }
}
const pondAge=new Map(),springBasins=new Set(),dripping=new Set(),sideFlow=new Map();
let pools=new Set(),rainPulse=0,current=new Map();
let springs=[],floats=[],waterAge=0;
let hives=[];
const hiveBlooms=new Map();
function tendHives(dt){
  hiveBlooms.clear();
  for(const k of hives){
    const x=k%WIDTH,y=Math.floor(k/WIDTH),blooms=[];
    for(let dy=-4;dy<=4;dy++)for(let dx=-6;dx<=6;dx++)
      if(world.tiles[y+dy]?.[wrapX(x+dx)]==='bloom')blooms.push([x+dx,y+dy]);
    if(blooms.length<3)continue;
    hiveBlooms.set(k,blooms);
    const before=world.honey[k]||0;
    if(before>=1)continue;
    // Three flowers fill a hive in 40 seconds. Six or more take 20.
    world.honey[k]=Math.min(1,before+dt*Math.min(2,blooms.length/3)/40);
    if(world.honey[k]>=1){burst(nearestX(x,camera.x),y,'#ffc93c');markDirty();}
  }
}
function turnWheels(){
  const turning=[...new Set([...current.keys(),...rainCharge.keys()])].filter(k=>world.tiles[Math.floor(k/WIDTH)][k%WIDTH]==='wheel');
  if(turning.length!==powered.size || turning.some(k=>!powered.has(k))){
    powered.clear();
    for(const k of turning)powered.add(k);
    light=lighting(world.tiles,world.night,sources,powered);
  }
  if(turning.some(k=>world.built[k]&&(current.has(k)||rainCharge.get(k)>3)))reachWaterGoal('spin'); // Wind turns wheels too, but only water counts here.
  if([...wetPipes].some(k=>world.built[k]))reachWaterGoal('pour');
}
function scanWaterToys(){
  springs=[];floats=[];hives=[];fans=[];windClock=0;
  world.tiles.forEach((row,y)=>row.forEach((id,x)=>{if(id==='hive')hives.push(y*WIDTH+x);else if(id==='fan')fans.push(y*WIDTH+x);}));
  for(const [x,y] of springSpots){
    const pool=y*WIDTH+x;
    if(world.tiles[y][x]==='spring'&&!world.built[pool])springs.push(pool);
  }
  for(const k of Object.keys(world.built)){
    const id=world.tiles[Math.floor(k/WIDTH)][k%WIDTH];
    if(id==='spring'||id==='waterfall')springs.push(+k);
    if(id==='plank')floats.push(+k);
  }
}
function floatWood(){
  if(stroke.length||!floats.length)return;
  const occupied=[player,dingDing,...parents];
  for(const k of floats){
    const x=k%WIDTH,y=Math.floor(k/WIDTH);
    if(world.tiles[y][x]!=='plank')continue;
    const up=water.has(k-WIDTH);
    const floating=!up && water.has(k+WIDTH);
    const dx=floating?current.get(k+WIDTH)||0:0;
    const dest=wrapX(x+dx),dy=floating?0:up?-1:1,to=y+dy;
    if((!dx&&!dy)||to>=depthLimit(world)||dest===liftColumn||world.tiles[to]?.[dest]!==null)continue;
    if(dx&&!water.has((y+1)*WIDTH+dest))continue;
    const riders=occupied.filter(a=>Math.floor(wrapX(a.x+.32))===x && Math.abs(a.y+1.7-y)<.06);
    if(occupied.some(a=>!riders.includes(a)&&wrapX(dest-a.x+.98)<1.61&&to+1>a.y&&to<a.y+1.7))continue;
    // Check headroom and landing space without counting the old plank.
    world.tiles[y][x]=null;
    const blocked=riders.some(a=>overlapsSolid(world.tiles,a.x+dx,a.y+dy));
    world.tiles[y][x]='plank';
    if(blocked)continue;
    change(x,y,null);
    change(dest,to,'plank',true);
    for(const a of riders){
      a.x+=dx;a.y+=dy;
      a.vy=0;a.grounded=true;
      if(a.path&&(a.trip==='run'||a.following))a.path=null;
    }
  }
  if(stroke.length){
    if(history.length)history[history.length-1].push(...stroke);
    stroke=[];
    scanWaterToys();
    light=lighting(world.tiles,world.night,sources,powered);
    markDirty();
  }
}
function waterOpen(x,y){
  return y>=oceanTop && y<HEIGHT && !(y>=68 && wrapX(x)===liftColumn) &&
    !dams(world.tiles[y][wrapX(x)]);
}
function fillOcean(target){
  for(let x=0;x<WIDTH;x++)for(let y=oceanTop;y<seaFloor(x);y++){
    if(waterOpen(x,y))target.add(y*WIDTH+x);
  }
}
let weather=weatherAt(0);
let rainTimer=0,waterClock=0, weatherClock=0, foxTarget=-1, pounceDelay=0;

function drawPicture(context,pixels,x,y,size){
  const unit=size/8;
  pixels.forEach((color,index)=>{
    context.fillStyle=paints[color];
    context.fillRect(x+index%8*unit,y+Math.floor(index/8)*unit,unit+.3,unit+.3);
  });
}
// Magnify the actual target and its surroundings clear of the fingertip.
function drawStampTarget(ox,oy,s){
  const p=drag.last;
  if(p.y<0 || p.y>=depthLimit(world))return;
  const cx=ox+(p.x+.5)*s,cy=oy+(p.y+.5)*s;
  const cell=Math.max(72,s+8),radius=Math.ceil(cell*.77),scale=canvas.width/screenW;
  const x=Math.max(radius+6,Math.min(screenW-radius-6,cx));
  const offset=radius+46;
  const y=Math.max(radius+6,Math.min(screenH-radius-6,p.sy>offset+radius+6?p.sy-offset:p.sy+offset));
  const span=radius*s*scale/cell;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x,y,radius,0,2*Math.PI);
  ctx.save();
  ctx.clip();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(canvas,cx*scale-span,cy*scale-span,span*2,span*2,x-radius,y-radius,radius*2,radius*2);
  ctx.restore();
  ctx.strokeStyle='#482268';
  ctx.lineWidth=9;
  ctx.stroke();
  ctx.strokeStyle='#fff2d9';
  ctx.lineWidth=5;
  ctx.stroke();
  ctx.strokeStyle=designs[stampIndex].art?'#fff4a1':'#ff6593';
  ctx.lineWidth=3;
  ctx.strokeRect(x-cell/2,y-cell/2,cell,cell);
  ctx.restore();
}
function drawSticker(design,x,y,s){
  const unit=s/10;
  for(let i=0;i<64;i++){
    if(design[i]==='0')continue;
    const px=x+(1+i%8)*unit,py=y+(1+Math.floor(i/8))*unit;
    rect(px-unit*.35,py-unit*.35,unit*1.7,unit*1.7,'#fff9ed');
  }
  for(let i=0;i<64;i++){
    if(design[i]!=='0')rect(x+(1+i%8)*unit,y+(1+Math.floor(i/8))*unit,unit+.3,unit+.3,paints[design[i]]);
  }
}
// Compact world coordinates keep the art in place across zoom, reload and map seams.
const paintLayer=document.createElement('canvas');
let paintView=null;
// Saved strokes use 32 units per tile. Each brush has nine codes including erase.
function pixelRadius(code){
  return code>=2*pixelInkOffset-1?4:code>=pixelInkOffset-1?1:0;
}
// Keep artwork from earlier versions visible.
function drawPaint(ox,oy,s){
  if(!world.drawings.length)return;
  const scale=Math.min(devicePixelRatio||1,2);
  const width=Math.round(screenW*scale),height=Math.round(screenH*scale);
  const key=[ox,oy,s,width,height,world.drawings.length].join('/');
  if(paintView?.key!==key||paintView.world!==world){
    if(paintLayer.width!==width||paintLayer.height!==height){
      paintLayer.width=width;paintLayer.height=height;
    }
    const brush=paintLayer.getContext('2d');
    brush.setTransform(scale,0,0,scale,0,0);
    brush.clearRect(0,0,screenW,screenH);
    brush.lineCap=brush.lineJoin='round';
    function trace(line){
      if(line.length<3)return;
      const pixel=pixelRadius(line[0]);
      const colour=(line[0]+1)%pixelInkOffset-1,unit=s/32;
      brush.globalCompositeOperation=colour<0?'destination-out':'source-over';
      brush.strokeStyle=paints[colour]||'#fff';
      brush.lineWidth=s*(colour<0 ? .56 : .19);
      let min=line[1],max=min;
      for(let i=3;i<line.length;i+=2){min=Math.min(min,line[i]);max=Math.max(max,line[i]);}
      const period=WIDTH*s;
      for(let start=ox+period*Math.ceil((-ox-max*unit-s)/period);start+min*unit<screenW+s;start+=period){
        if(pixel){
          brush.fillStyle=brush.strokeStyle;
          // Round shared edges in device pixels so adjacent squares have no seams.
          const edge=v=>Math.round(v*scale)/scale;
          function square(x,y){
            const left=edge(start+(x-pixel)*unit),top=edge(oy+(y-pixel)*unit);
            brush.fillRect(left,top,edge(start+(x+pixel)*unit)-left,edge(oy+(y+pixel)*unit)-top);
          }
          square(line[1],line[2]);
          for(let i=3;i<line.length;i+=2){
            const dx=(line[i]-line[i-2])/(2*pixel),dy=(line[i+1]-line[i-1])/(2*pixel);
            const steps=Math.max(Math.abs(dx),Math.abs(dy));
            for(let j=1;j<=steps;j++){
              square(line[i-2]+2*pixel*Math.round(j*dx/steps),line[i-1]+2*pixel*Math.round(j*dy/steps));
            }
          }
          continue;
        }
        brush.beginPath();
        brush.moveTo(start+line[1]*unit,oy+line[2]*unit);
        if(line.length===3)brush.lineTo(start+line[1]*unit+.01,oy+line[2]*unit);
        // Join samples at their midpoints for a smooth continuous finger stroke.
        for(let i=3;i<line.length-2;i+=2){
          brush.quadraticCurveTo(start+line[i]*unit,oy+line[i+1]*unit,
            start+(line[i]+line[i+2])*unit/2,oy+(line[i+1]+line[i+3])*unit/2);
        }
        if(line.length>3)brush.lineTo(start+line.at(-2)*unit,oy+line.at(-1)*unit);
        brush.stroke();
      }
    }
    world.drawings.forEach(trace);
    paintView={key,world};
  }
  ctx.drawImage(paintLayer,0,0,screenW,screenH);
}
$('colour').onclick=$('palette').onclick=()=>{
  releaseControls();
  toggleToys(false);
  const tray=$('paints');
  tray.replaceChildren();
  designs.forEach((design,i)=>{
    if(design.name==='Crown' && !allRescued())return;
    const b=document.createElement('button');
    stampIcon(b,i);
    b.setAttribute('aria-pressed',String(i===stampIndex));
    b.onclick=()=>{
      stampIndex=i;
      $('studio').close();
      setMode('draw');
      canvas.focus();
    };
    tray.append(b);
  });
  $('studio').showModal();
};
$('dismiss').onclick=()=>$('studio').close();

function findArt(i){
  earn(10);
  const [x,y]=artChests[i];
  world.finds[i]=true;
  burst(nearestX(x,camera.x),y,paints[(i+3)%8]);

  markDirty();
  $('palette').animate?.([{transform:'scale(.88)'},{transform:'scale(1)'}],350);
}
function updateAdventure(dt){
  pickReveal=Math.max(0,pickReveal-dt);
  if(!world.hasPick && world.hearts && rideTarget==null && Math.hypot(nearestX(pickX,player.x)-player.x-.32,player.y+.85-pickY)<.79)takePick();
  if(!world.hasScuba && world.hearts>=oceanLevel-1 && rideTarget==null && Math.hypot(nearestX(scubaX,player.x)-player.x-.32,player.y+.85-scubaY)<1.05)takeScuba();
  weatherClock+=dt;
  const wasRaining=weather.raining;
  weather=weatherAt(weatherClock);
  if(wasRaining!==weather.raining)rainPulse=0;
  updateRain(dt);
  rainTimer=weather.raining?rainTimer+dt:0;
  if(rainTimer>=weather.growth){
    rainTimer-=weather.growth;
    const grown=rainGrowth(world.tiles);
    for(const {x,y} of grown){
      burst(nearestX(x,camera.x),y,world.tiles[y][x]==='bud'?'#8beeff':'#ffaddd');
      if(world.tiles[y][x]==='bloom')bloomReward(x,y);
    }
    if(grown.length)markDirty();
  }
  if(weatherClock>=180){
    weatherClock-=180;
    world.night=!world.night;light=lighting(world.tiles,world.night,sources,powered);
    updateDayButton();
    markDirty();
  }
  pounceDelay-=dt;
  const ball=world.ball;
  const foxDistance=Math.hypot(nearestX(ball.x,dingDing.x)-dingDing.x-.32,ball.y-dingDing.y-1.35);
  if(rideTarget==null && !dingDing.waiting && foxDistance<1 && pounceDelay<=0 && Math.abs(motion.vx)<1){
    const toward=nearestX(player.x+.32,ball.x)-ball.x;
    motion.vx=(Math.abs(toward)>1?Math.sign(toward):dingDing.direction)*(4+Math.random()*3);
    motion.vy=-5;
    pounceDelay=2.5;
    burst(dingDing.x,dingDing.y+1,'#ffb889');
  }
  foxTarget=-1;
  let closest=world.daddyFound?10:6;
  artChests.forEach(([x,y],i)=>{
    if(world.finds[i] || y>=depthLimit(world))return;
    const d=Math.hypot(nearestX(x+.5,player.x)-player.x-.32,y+.5-player.y-.85);
    if(rideTarget==null && d<1.2&&!solid(world.tiles[y][x])){
      findArt(i);
    }else if(d<closest){
      closest=d;
      foxTarget=i;
    }
  });
  tendGarden(dt);
  updateWind(dt);
  updateSky(dt);
  updateWild(dt);
  easeWater(dt);
  waterClock+=dt;
  if(waterClock<.14)return;
  waterClock-=.14;
  const next=new Set();
  const open=waterOpen;
  fillOcean(next);
  for(const key of water){
    const x=key%WIDTH,y=Math.floor(key/WIDTH);
    if(!open(x,y)||current.has(key)||pools.has(key))continue;
    if(open(x,y+1))next.add(key+WIDTH);
    if(!open(x,y+1)||water.has(key+WIDTH)){
      for(const side of [-1,1]){
        if(open(x+side,y))next.add(y*WIDTH+wrapX(x+side));
      }
      next.add(key);
    }
  }
  rainPulse=(rainPulse+1)%60;
  const oldFlow=current;
  const networks=pipeNetworks(world.tiles);
  current=springFlow(world.tiles,springs,depthLimit(world),springBasins,networks);
  // Disconnected spring water becomes ordinary stored water. Only the
  // still-connected part is replenished by the source.
  for(const key of oldFlow.keys()){
    if(!current.has(key)&&!next.has(key))pools.add(key);
  }
  for(const key of current.keys())pools.delete(key);
  pipeDrops(world.tiles,networks,pools,depthLimit(world),weather.raining&&rainPulse%weather.pulse===0,
    new Set(runoff>.3&&rainPulse%4===0?rainworks.streams.filter(q=>q.on==='pipe').map(q=>q.key):[]));
  catchRain(next);
  wetPipes.clear();
  for(const n of networks)for(const k of n.cells)if(Math.floor(k/WIDTH)>=n.level)wetPipes.add(k);
  dripping.clear();
  sideFlow.clear();
  if(weather.raining||pools.size){
    pools=rainPools(world.tiles,pools,weather.raining,rainPulse%weather.pulse===0,dripping,sideFlow);
    for(const key of pools)next.add(key);
  }
  if(world.rainWater.length!==pools.size || world.rainWater.some(k=>!pools.has(k))){
    world.rainWater=[...pools];
    markDirty();
  }
  for(const key of current.keys())next.add(key);
  water.clear();
  for(const key of next)water.add(key);
  updateWaterLevels();
  turnWheels();
  tendHives(.14);
  if(rainPulse%2===0)floatWood();
  for(const k of pools)springBasins.add(k);
  ponds=pondRuns(world.tiles,water,springBasins,pondAge);
  updateSeaLife();
  soil=irrigatedSoil(world.tiles,water);
  for(const k of rainDamp.keys())soil.add(k);
  soaked=soakRock(world.tiles,world.built,water,soaked,depthLimit(world));
  if(++waterAge>=20){
    waterAge=0;
    const grown=wetGrowth(world.tiles,water,soil,k=>!(flowerBed.get(k)?.needs?.lit<.15));
    for(const {x,y} of grown){
      burst(nearestX(x,camera.x),y,'#9dfbd7');
      if(world.tiles[y][x]==='bloom'){
        bloomReward(x,y);
        if(world.built[y*WIDTH+x] && world.waterBlooms<3 && ++world.waterBlooms===3)reachWaterGoal('bloom');
      }
    }
    // Let a few wildflowers root on empty, damp banks beside open water.
    for(const k of soil){
      const x=k%WIDTH,y=Math.floor(k/WIDTH)-1;
      if(y<0 || world.tiles[y][x]!==null || water.has(k-WIDTH) || x===liftColumn)continue;
      if(![-1,1].some(d=>water.has((y+1)*WIDTH+wrapX(x+d))))continue;
      if(treasures.some(([a,b])=>a===x&&b===y) || artChests.some(([a,b])=>a===x&&b===y))continue;
      world.tiles[y][x]='plant';
      burst(nearestX(x,camera.x),y,'#80efbd');
      markDirty();
    }
    let sprouted=false;
    for(const key of current.keys()){
      const x=key%WIDTH,y=Math.floor(key/WIDTH);
      if(y<SURFACE+2 || (x*7+y*13)%5!==0)continue;
      if(world.tiles[y][x]!==null||!solid(world.tiles[y+1]?.[x]))continue;
      if(treasures.some(([tx,ty])=>tx===x&&ty===y))continue;
      world.tiles[y][x]='mushroom';
      burst(nearestX(x,camera.x),y,'#87ffed');
      sprouted=true;
    }
    if(sprouted)light=lighting(world.tiles,world.night,sources,powered);
    if(sprouted||grown.length)markDirty();
  }
  if(world.mommyFound){
    for(const person of parents){
      if(person.key!=='mommyFound'||person.activity!=='water')continue;
      const row=Math.floor(person.y+1.8)-1,col=wrapX(Math.floor(person.x+.32));
      if(['plant','bud'].includes(world.tiles[row]?.[col])){
        world.tiles[row][col]='bloom';
        burst(col,row,'#ff98d6');
        markDirty();
      }
    }
  }
}

// One shadow sample per tile, interpolated at display resolution.
const shadeMap=document.createElement('canvas'),shade=shadeMap.getContext('2d');
let shadeFor={};
function drawShadows(ox,oy,s,minX,maxX,minY,maxY){
  if(maxY<SURFACE)return;
  const left=minX-1,top=Math.max(SURFACE-1,minY-1);
  const width=maxX-minX+3,height=maxY-top+2;
  const paint=()=>{
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(shadeMap,ox+left*s,oy+top*s,width*s,height*s);
    ctx.restore();
  };
  // From far away the shadows can be a few frames old without anyone noticing.
  const mark=[left,top,width,height,world.night].join();
  if(s<24&&shadeFor.light===light&&shadeFor.mark===mark&&sceneTime>=shadeFor.at&&sceneTime-shadeFor.at<140){paint();return;}
  shadeFor={light,mark,at:sceneTime};
  if(shadeMap.width!==width)shadeMap.width=width;
  if(shadeMap.height!==height)shadeMap.height=height;
  shade.clearRect(0,0,width,height);
  for(let j=0;j<height;j++){
    const y=top+j;
    if(y<SURFACE)continue;
    shade.fillStyle=caveShades[sandbox?0:stageAt(Math.min(y,HEIGHT-1))];
    for(let i=0;i<width;i++){
      const x=wrapX(left+i);
      const dx=nearestX(x+.5,player.x)-player.x-.32,dy=y-player.y-.35;
      const reach=Math.max(0,1-(dx*dx+dy*dy)/13);
      const sky=Math.max(0,1-(y-SURFACE)/4)*(world.night?.32:.92-weather.cover*.25);
      const l=light[y]?.[x]||0;
      const reflected=solid(world.tiles[y]?.[x])?.68*Math.max(
        light[y-1]?.[x]||0,light[y+1]?.[x]||0,
        light[y]?.[wrapX(x-1)]||0,light[y]?.[wrapX(x+1)]||0):0;
      // Water keeps some light at its surface and loses it with depth.
      const under=water.has(y*WIDTH+x)?surfaceAt(x,y):null;
      const ambient=under!=null&&y+1<=under?0:under!=null?Math.max(.4,.74-.05*Math.max(0,y-under)):water.has(y*WIDTH+x)?.6:0;
      let glowing=0;
      for(const lamp of crystalLamps){
        const gx=left+i+.5-lamp.x,gy=y+.5-lamp.y,d=(gx*gx+gy*gy)/(lamp.reach*lamp.reach);
        if(d<1)glowing=Math.max(glowing,(1-d)*.75);
      }
      const visible=Math.max(sky,sandbox?world.night?.3:.62:0,reach*.82,ambient,glowing,reflected,Math.min(1,l*l*1.65));
      shade.globalAlpha=.94*(1-visible);
      shade.fillRect(i,j,1,1);
    }
  }
  paint();
}

function drawRain(ox,oy,s,t,minX,maxX){
  const heavy=weather.name==='downpour',mist=weather.name==='mist';
  const wind=weather.wind,rate=weather.speed;
  const count=heavy?22:mist?5:12;
  ctx.save();
  ctx.lineCap='round';
  for(let col=minX-2;col<=maxX+2;col++){
    const x=wrapX(col);
    let roof=0;
    while(roof<SURFACE&&!dams(world.tiles[roof][x])&&!water.has(roof*WIDTH+x))roof++;
    if(!roof)continue;
    const floor=oy+roof*s;
    for(let i=0;i<count;i++){
      const seed=((x+13)*137+i*89+i*i*41+x*i*17)%997,near=i%3===0;
      const speed=rate*(near?1.65:1.1);
      const cycle=(t*speed+seed*.4831)%SURFACE;
      const gap=SURFACE-cycle;
      const hit=ox+s*(col+.06+.88*((seed*43%101)/101));
      const length=Math.min(gap,rate*(near?.057:.031));
      if(gap<=roof){
        const head=hit-gap*s*wind/rate;
        const yy=floor-gap*s;
        // Keep slanted streaks out of buildings when they cross columns.
        const lane=wrapX(Math.floor((head-ox)/s));
        let blocked=false;
        if(lane!==x)for(let r=0;r<=Math.floor(roof-gap);r++){
          if(solid(world.tiles[r]?.[lane])){blocked=true;break;}
        }
        if(!blocked){
          ctx.strokeStyle=weather.drop;
          ctx.globalAlpha=reducedMotion?.25:near?.84:.42;
          ctx.lineWidth=Math.max(1,s*(near?.038:.019));
          ctx.beginPath();ctx.moveTo(head,yy);
          ctx.lineTo(head+wind/rate*length*s,yy+length*s);ctx.stroke();
        }
      }
      if(!reducedMotion && gap<1.45 && (roof<SURFACE||solid(world.tiles[roof][x])||water.has(roof*WIDTH+x))){
        const p=1-gap/1.45;
        ctx.globalAlpha=.85*(1-p);
        for(const side of [-1,1])rect(hit+side*s*p*.24,floor-s*(.035+Math.sin(p*Math.PI)*.15),s*.05,s*.045,'#d5ffff');
        rect(hit-p*s*.36,floor-1,p*s*.72,2,'#beefff');
      }
    }
    if(heavy){
      ctx.globalAlpha=.14;
      rect(ox+col*s,floor-s*.06,s+.5,s*.07,'#b9edff');
    }
  }
  ctx.restore();
}

// Shade only cells reached by the light flood. Opaque walls stop the glow.
// Sample the same occluded light field as the shadows, blending between tiles.
const glowMap=document.createElement('canvas'),glow=glowMap.getContext('2d');
// Lanterns that light the same space form a group, and their colors mix by
// distance. Worked out once for each change of light, then kept.
let mixedFor=null;
const mixGroups=new Map(),mixCells=new Map();
function mixColors(){
  mixGroups.clear();mixCells.clear();
  const join=(a,b)=>{
    if(a===b||a<0||b<0||!isLight(lampAt(world,a))||!isLight(lampAt(world,b)))return;
    const p=mixGroups.get(a)||[a],q=mixGroups.get(b)||[b];
    if(p===q)return;
    p.push(...q);for(const k of p)mixGroups.set(k,p);
  };
  for(let y=0;y<HEIGHT-1;y++)for(let x=0;x<WIDTH;x++){
    const here=sources[y*WIDTH+x];
    if(here>=0){join(here,sources[y*WIDTH+wrapX(x+1)]);join(here,sources[(y+1)*WIDTH+x]);}
  }
}
function mixedAt(source,x,y){
  const group=mixGroups.get(source);
  if(!group)return lights[lampAt(world,source)][1];
  const cell=y*WIDTH+x;
  let color=mixCells.get(cell);
  if(!color){
    const own=Math.hypot(nearestX(source%WIDTH,x)-x,Math.floor(source/WIDTH)-y);
    const parts=[];
    for(const k of group){
      const d=Math.hypot(nearestX(k%WIDTH,x)-x,Math.floor(k/WIDTH)-y)-own;
      if(d<6)parts.push([lights[lampAt(world,k)][1],(1-Math.max(0,d)/6)**2]);
    }
    mixCells.set(cell,color=blend(parts));
  }
  return color;
}
function drawLighting(ox,oy,s,time,minX,maxX,minY,maxY){
  // Above the world the light of its top row carries on up.
  const left=minX-1,top=Math.min(minY,Math.floor(-oy/s))-1,w=maxX-minX+3,h=maxY-top+2;
  if(glowMap.width!==w)glowMap.width=w;
  if(glowMap.height!==h)glowMap.height=h;
  glow.clearRect(0,0,w,h);
  if(mixedFor!==light){mixedFor=light;mixColors();}
  for(let row=top;row<Math.min(HEIGHT,top+h);row++){
    const y=Math.max(0,row);
    for(let col=left;col<left+w;col++){
      const x=wrapX(col),source=sources[y*WIDTH+x];
      if(source<0)continue;
      const id=lampAt(world,source);
      const warm=isLight(id)||id==='starry'||id==='timber',cool=id==='mushroom'||id==='wheel';
      const strength=light[y][x];
      const flicker=id==='timber'&&!reducedMotion ? .94+.04*Math.sin(time*.005+source)+.02*Math.sin(time*.013+source) : 1;
      glow.fillStyle=isLight(id)?mixedAt(source,x,y):warm?'#ffad54':cool?'#54eaff':'#fff1bf';
      glow.globalAlpha=flicker*strength*strength*(isLight(id)?y<SURFACE?.4:.56:(warm||cool) ? .78 : y>SURFACE+1?.42:.21-weather.cover*.09); // Daylight carried underground stays easy to see.
      glow.fillRect(col-left,row-top,1,1);
    }
  }
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(glowMap,ox+left*s,oy+top*s,w*s,h*s);
  for(const {x,y,reach,color} of crystalLamps){
    ctx.save();
    ctx.translate(ox+x*s,oy+y*s);
    const halo=ctx.createRadialGradient(0,0,0,0,0,reach*s);
    halo.addColorStop(0,color+'3c');halo.addColorStop(.5,color+'1c');halo.addColorStop(1,color+'00');
    rect(-reach*s,-reach*s,reach*2*s,reach*2*s,halo);
    ctx.restore();
  }
  ctx.restore();
}
// Trace connected pools in world space so the crests cross tile boundaries.
const waterColors=['#43ffe6be','#129edabb','#1565c3c3','#3042abc6','#322790cf','#211b68d2'];
// Falling water is drawn as drops and cascades, not as part of a pool.
let pouring=new Set();
const isFalling=k=>(!reducedMotion&&pouring.has(k))||
  (current.has(k)&&!springBasins.has(k)&&water.has(k+WIDTH));
let waterBodiesNow=[],waterColumns=new Map();
function updateWaterLevels(){
  const last=waterColumns;
  pouring=pouringWater(world.tiles,water,dripping);
  waterBodiesNow=waterSpans(world.tiles,water,isFalling);
  waterColumns=new Map();
  // Carry the shown level over, so joined, split and pouring pools glide to
  // their new height. Every part of one pool always shows the same level.
  for(const {body,parts,level} of waterBodiesNow){
    body.sum??=0;body.count??=0;
    if(!reducedMotion)for(const part of parts){
      const before=last.get(part.x)?.find(p=>p.top<=part.bottom&&part.top<=p.bottom)?.span.body.shown;
      if(before!=null&&Math.abs(before-level)<14){body.sum+=before;body.count++;}
    }
  }
  for(const span of waterBodiesNow){
    const body=span.body;
    body.shown??=body.count?body.sum/body.count:
      reducedMotion||waterGrace?body.level:Math.max(body.level,...body.parts.map(p=>p.bottom-.05));
    span.shown=body.shown;
    for(const part of span.parts){
      part.span=span;
      if(!waterColumns.has(part.x))waterColumns.set(part.x,[]);
      waterColumns.get(part.x).push(part);
    }
  }
}
function surfaceAt(x,y){
  const part=waterColumns.get(wrapX(Math.floor(x)))?.find(p=>y>=Math.min(p.top,p.span.shown)-1&&y<p.bottom);
  return part?part.span.shown:null;
}
let foxShift=0,waterGrace=1.5,wasSwimming=false,paddle=0;
const drops=[],rings=[];
function easeWater(dt){
  // Pools fill and drain at a speed you can watch.
  waterGrace=Math.max(0,waterGrace-dt);
  const part=Math.min(1,dt*5),most=reducedMotion||waterGrace?Infinity:dt*1.5;
  for(const body of new Set(waterBodiesNow.map(span=>span.body)))
    body.shown+=Math.max(-most,Math.min(most,(body.level-body.shown)*part));
  for(const span of waterBodiesNow)span.shown=span.body.shown;
  // Ding Ding paddles at the visible level too.
  const x=dingDing.x+.32,row=Math.floor(dingDing.y+1.35),key=row*WIDTH+wrapX(Math.floor(x));
  const level=inWater(dingDing)&&!water.has(key-WIDTH)?surfaceAt(x,row):null;
  foxShift+=((level==null?0:Math.max(-1,Math.min(1,level-row)))-foxShift)*Math.min(1,dt*7);
  const swimming=rideTarget==null&&!pipeRide&&inWater(player),px=player.x+.32,top=surfaceAt(px,player.y+1.35);
  if(!reducedMotion&&swimming!==wasSwimming&&top!=null)splash(px,top,Math.min(1,Math.abs(player.vy)/9+.25));
  wasSwimming=swimming;
  if(swimming&&swimMoving&&top!=null&&player.y+.2<top&&(paddle-=dt)<=0){paddle=.4;ripple(px,top,.5);}
  updateWaterLife(dt);
  for(const d of drops){d.life-=dt;d.vy+=15*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;if(d.vy>0&&d.y>d.top)d.life=0;}
  for(let i=drops.length;i--;)if(drops[i].life<=0)drops.splice(i,1);
  for(const q of rings)q.age+=dt;
  while(rings[0]?.age>1.6)rings.shift();
}
// Petals and leaves shed near water, land on it and ride the current.
const petals=[],drips=[],airs=[];
let petalClock=1,dripClock=2,breathClock=1,rainClock=0,wasFoxWet=false,ballWet=false,glide=0;
function bubbles(x,y,count){if(!reducedMotion)for(let i=0;i<count;i++)airs.push({x:x+(Math.random()-.5)*.6,y:y+(Math.random()-.5)*.3,seed:Math.random()*6,size:1+Math.floor(Math.random()*3)});if(airs.length>70)airs.splice(0,airs.length-70);}
function updateWaterLife(dt){
  for(const q of scares)q.age+=dt;
  while(scares[0]?.age>4)scares.shift();
  if(reducedMotion)return;
  const seen=(x,y,wide=screenW/tileSize/2+2,tall=screenH/tileSize/2+2)=>Math.abs(nearestX(x,camera.x)-camera.x)<wide&&Math.abs(y-camera.y)<tall;
  if((petalClock-=dt)<=0){
    petalClock=.9;
    const near=[...flowerBed].filter(([k])=>world.tiles[Math.floor(k/WIDTH)][k%WIDTH]==='bloom'&&seen(k%WIDTH,Math.floor(k/WIDTH)));
    if(near.length&&petals.length<26){
      const [k,f]=near[Math.floor(Math.random()*near.length)];
      petals.push({x:k%WIDTH+.5+f.lean*.4*f.h,y:Math.floor(k/WIDTH)+1-f.h,vx:0,age:0,wet:false,
        color:{sunflower:'#ffc93c',palm:'#6fe39a',peony:'#ff9fcb',moonbell:'#c7a2ff',crystal:'#a9ecff',kelp:'#ffd3e6'}[f.kind]||'#ffc93c',seed:Math.random()*6});
    }
  }
  for(const q of petals){
    q.age+=dt;
    const x=wrapX(Math.floor(q.x)),row=Math.floor(q.y),level=surfaceAt(q.x,q.y+.3);
    if(level!=null&&q.y>=level-.06){
      if(!q.wet){q.wet=true;q.age=0;ripple(q.x,level,.12);}
      q.y=level+.03;
      let push=(current.get(Math.floor(level+.5)*WIDTH+x)||0)*1.1+.12*Math.sin(q.seed);
      for(const g of rings){const d=nearestX(q.x,g.x)-g.x;if(Math.abs(g.y-level)<.6&&Math.abs(Math.abs(d)-.3-g.age*2.6)<.35)push+=Math.sign(d)*g.power*3;}
      q.vx+=(push-q.vx)*Math.min(1,dt*1.6);
    }else if(solid(world.tiles[row]?.[x])){q.vx=0;q.age+=dt*5;}
    else {const w=windAt(q.x,q.y);q.wet=false;q.vx=.6*Math.sin(q.age*2.2+q.seed)+(w?w.dx*3.6:underSky(q.x,q.y)?breeze():0);q.y=Math.max(skyRoof,q.y+dt*(w?w.dy*3.2:.7+.25*Math.sin(q.age*3+q.seed)));}
    const next=q.x+q.vx*dt;
    if(!solid(world.tiles[row]?.[wrapX(Math.floor(next))]))q.x=next;else q.vx*=-.4;
  }
  for(let i=petals.length;i--;)if(petals[i].age>16||!seen(petals[i].x,petals[i].y,40,30))petals.splice(i,1);
  // Still caves drip. Every pool answers with its own note.
  if((dripClock-=dt)<=0){
    dripClock=1.6+Math.random()*3.4;
    const spans=waterBodiesNow.filter(b=>b.shown>SURFACE&&b.parts.some(p=>seen(p.x,b.shown)));
    const span=spans[Math.floor(Math.random()*spans.length)],part=span?.parts[Math.floor(Math.random()*span.parts.length)];
    if(part&&seen(part.x,span.shown)&&part.roof>0&&span.shown-part.roof>1.2&&solid(world.tiles[part.roof-1]?.[part.x]))
      drips.push({x:part.x+.5,y:part.roof+.05,vy:0,hang:.7});
  }
  for(const d of drips){
    if((d.hang-=dt)>0)continue;
    d.vy+=16*dt;d.y+=d.vy*dt;
    const level=surfaceAt(d.x,d.y);
    if(level!=null&&d.y>=level){
      d.done=true;spray(d.x,level,.16);
      waterSound.plink(audioContext,effects,d.x,.55*Math.max(0,1-Math.hypot(nearestX(d.x,player.x)-player.x,level-player.y)/14));
    }else if(level==null&&solid(world.tiles[Math.floor(d.y)]?.[wrapX(Math.floor(d.x))]))d.done=true;
  }
  for(let i=drips.length;i--;)if(drips[i].done)drips.splice(i,1);
  // Rain dots every pool under the open sky.
  if(weather.raining&&(rainClock-=dt)<=0){
    rainClock=.07;
    const open=waterBodiesNow.flatMap(b=>b.shown<SURFACE+2?b.parts.filter(p=>p.roof<=Math.max(0,p.top-11)&&seen(p.x,b.shown)).map(p=>[p.x,b.shown]):[]);
    if(open.length){const [x,y]=open[Math.floor(Math.random()*open.length)];ripple(x+Math.random(),y,.08);}
  }
  if(headUnder()&&(breathClock-=dt)<=0){
    breathClock=2.4+Math.random()*1.4;
    bubbles(player.x+.32+facing*.45,player.y+.7,5);
    waterSound.bubble(audioContext,effects,.8);
  }
  for(const a of airs){a.y-=dt*(1.1+a.size*.35);a.x+=Math.sin(a.y*4+a.seed)*dt*.5;}
  for(let i=airs.length;i--;){const a=airs[i],level=surfaceAt(a.x,a.y);if(!water.has(Math.floor(a.y)*WIDTH+wrapX(Math.floor(a.x)))||(level!=null&&a.y<level+.1)){if(level!=null&&a.size>2)ripple(a.x,level,.1);airs.splice(i,1);}}
  const foxWet=inWater(dingDing),foxLevel=foxWet?surfaceAt(dingDing.x+.32,dingDing.y+1.35):null;
  if(foxWet&&!wasFoxWet&&foxLevel!=null)splash(dingDing.x+.32,foxLevel,.35,.6);
  wasFoxWet=foxWet;
}
function drawWaterLife(ox,oy,s,t){
  const px=s/32;
  for(const q of petals){
    const x=ox+gridY(nearestX(q.x,camera.x))*s,y=oy+gridY(q.y)*s,turn=q.wet?1:Math.abs(Math.cos(q.age*3+q.seed));
    ctx.globalAlpha=Math.min(1,(16-q.age)/2);
    rect(x-2*px,y,Math.max(2,Math.round(5*turn))*px,2*px,q.color);
    rect(x-px,y-px,Math.max(1,Math.round(2*turn))*px,px,'#fff3d6');
  }
  ctx.globalAlpha=1;
  for(const d of drips){
    const x=ox+nearestX(d.x,camera.x)*s,y=oy+d.y*s,swell=d.hang>0?1-d.hang/.7:1;
    rect(x-px,y,2*px,(2+3*swell)*px,'#a5f3ff');rect(x-px,y+px,px,px,'#ffffff');
  }
  for(const a of airs){
    const x=ox+gridY(nearestX(a.x,camera.x))*s,y=oy+gridY(a.y)*s,u=(a.size+1)*px;
    ctx.globalAlpha=.75;
    rect(x,y,u,u,'#9deaffaa');rect(x,y,px,px,'#ffffff');
  }
  ctx.globalAlpha=1;
}
function ripple(x,y,power){if(!reducedMotion){rings.push({x,y,power,age:0});if(rings.length>40)rings.shift();}}
function splash(x,y,power,heard=1){
  waterSound.splash(audioContext,effects,power*heard);
  startle(x,y+.4);
  spray(x,y,power);
}
function spray(x,y,power){
  ripple(x,y,power);ripple(x,y,power*.6);
  for(let i=0;i<6+16*power;i++)drops.push({x:x+(Math.random()-.5)*.6,y,top:y+.05,vx:(Math.random()-.5)*4*power,
    vy:-(1.5+Math.random()*5.5*power),life:1.2,size:Math.random()<.3?3:2});
  if(drops.length>90)drops.splice(0,drops.length-90);
}
// Keep a run of water inside its own columns, below any ceiling.
function clipWater(span,first,last,start,ox,oy,s){
  ctx.beginPath();
  for(let x=first;x<last;x++){
    const p=span.parts[x-start],left=Math.round(ox+x*s);
    const top=oy+Math.max(p.roof,span.shown-.2)*s,bottom=Math.round(oy+p.bottom*s);
    if(bottom>top)ctx.rect(left,top,Math.round(ox+(x+1)*s)-left,bottom-top);
  }
  ctx.clip();
}
const mirrorTall=2,mirrorArt=document.createElement('canvas'),mirrorPen=mirrorArt.getContext('2d');
// The picture is copied after a frame is finished. Reading it halfway through
// makes the graphics chip stop and wait, which froze the game near ponds.
let mirrorWanted=false,mirrorView=null;
function keepMirror(){
  if(!mirrorWanted){mirrorView=null;return;}
  mirrorWanted=false;
  const w=Math.ceil(scene.width/2),h=Math.ceil(scene.height/2);
  if(mirrorArt.width!==w||mirrorArt.height!==h){mirrorArt.width=w;mirrorArt.height=h;}
  mirrorPen.globalCompositeOperation='copy';
  mirrorPen.drawImage(scene,0,0,w,h);
  mirrorView={ox:screenOrigin[0],oy:screenOrigin[1],s:tileSize};
}
const mirror=Array.from({length:5},(_,i)=>[i*.4,.4,.34*(1-i/5)**1.4]);
const farMirror=[[0,.6,.27],[.6,.6,.13]]; // Seen from far away, two bands are enough.
function drawWaterBodies(ox,oy,s,t,minX,maxX,minY,maxY){
  for(const span of waterBodiesNow){
    if(span.shown>maxY+1||Math.max(...span.parts.map(p=>p.bottom))<minY)continue;
    const home=nearestX(span.x,camera.x);
    for(const shift of [-WIDTH,0,WIDTH]){
      const first=Math.max(minX,home+shift),last=Math.min(maxX+1,home+shift+span.width);
      if(first>=last)continue;
      const py=oy+gridY(span.shown)*s;
      ctx.save();
      clipWater(span,first,last,home+shift,ox,oy,s);
      // Colour follows depth below the surface, without tile edges.
      const tint=ctx.createLinearGradient(0,py+s,0,py+6*s);
      for(let i=1;i<6;i++)tint.addColorStop((i-1)/5,waterColors[i]);
      tint.addColorStop(1,waterColors[5]);
      const from=Math.round(py+s);
      rect(ox+first*s-1,from,(last-first)*s+2,Math.max(0,oy+(maxY+2)*s-from),tint);
      surfaceRun(first,last,ox,py,s);
      // The still surface mirrors what stands above it.
      const from2=ox+first*s,wide=(last-first)*s,line=py+s*3/32;
      // Paint what stands above the pool upside down, in fading bands.
      const a=Math.max(0,from2),b=Math.min(screenW,from2+wide),high=Math.min(line,mirrorTall*s);
      if(!lite&&b-a>s*1.5&&high>s*.4&&line<screenH+s){
        mirrorWanted=true;
        // Last frame's picture, moved along with the camera.
        if(mirrorView?.s===s){
          const k=mirrorArt.width/screenW,mx=a-ox+mirrorView.ox,my=line-oy+mirrorView.oy;
          if(mx>=0&&mx+b-a<=screenW+1&&my-high>=-1&&my<=screenH)for(const [skip,tall,alpha] of s<30?farMirror:mirror){
            if((skip+tall)*s>high)break;
            ctx.save();ctx.globalAlpha=alpha;
            ctx.translate(0,line+(skip+tall)*s);ctx.scale(1,-1);
            ctx.drawImage(mirrorArt,mx*k,Math.max(0,my-(skip+tall)*s)*k,(b-a)*k,tall*s*k,a,0,b-a,tall*s);
            ctx.restore();
          }
        }
      }
      ctx.restore();
    }
  }
}
// The waterline is drawn last, so it stays one clean bright line in the dark.
function drawWaterlines(ox,oy,s,t,minX,maxX,minY,maxY){
  for(const span of waterBodiesNow){
    const bottom=Math.max(...span.parts.map(p=>p.bottom));
    if(span.shown>maxY+1||bottom<minY)continue;
    const home=nearestX(span.x,camera.x);
    for(const shift of [-WIDTH,0,WIDTH]){
      const first=Math.max(minX,home+shift),last=Math.min(maxX+1,home+shift+span.width);
      if(first>=last)continue;
      ctx.save();
      clipWater(span,first,last,home+shift,ox,oy,s);
      const top=oy+gridY(span.shown)*s,left=ox+first*s,width=(last-first)*s;
      // Everything under the surface takes on the colour of the water.
      const veil=ctx.createLinearGradient(0,top,0,top+7*s);
      veil.addColorStop(0,'#d2f4fb');veil.addColorStop(.3,'#bfe0f8');veil.addColorStop(1,'#b4bff2');
      ctx.globalCompositeOperation='multiply';
      rect(left,top+s*3/32,width,(maxY+2)*s+oy-top,veil);
      ctx.globalCompositeOperation='screen';
      // Light slants down from the surface, only where there is light to fall.
      for(let u=Math.floor((first-3)/1.7);u<=last/1.7;u++){
        const x=u*1.7+.9*Math.sin(u*2.4)+(reducedMotion?0:.25*Math.sin(t*.4+u)),col=wrapX(Math.floor(x));
        const lit=light[Math.max(0,Math.floor(span.shown)-1)]?.[col]||0;
        if(lit<.2||(s<30&&u%2))continue;
        const wide=.3+.35*chance(u,3),deep=1.8+1.6*chance(u,7),glow=.2*lit*(reducedMotion?.8:.7+.3*Math.sin(t*.8+u*1.9));
        const beam=ctx.createLinearGradient(0,top,0,top+deep*s);
        beam.addColorStop(0,'rgba(170,255,240,'+glow.toFixed(3)+')');beam.addColorStop(1,'rgba(120,220,255,0)');
        const px=ox+x*s;
        ctx.beginPath();ctx.moveTo(px,top);ctx.lineTo(px+wide*s,top);ctx.lineTo(px+(wide*1.8+deep*.35)*s,top+deep*s);ctx.lineTo(px+deep*.35*s,top+deep*s);ctx.closePath();
        ctx.fillStyle=beam;ctx.fill();
      }
      ctx.globalCompositeOperation='source-over';
      rect(left,top+s*2/32,width,s*2/32,'#e6ffff');
      rect(left,top+s*4/32,width,s*3/32,'#3fdcf066');
      // Uneven glints drift by. They never bend the line.
      const drift=reducedMotion?0:t*.22;
      for(let u=Math.floor(first-drift)-1;u<last-drift+1;u++)for(const row of [0,1]){
        const luck=chance(u,row,11);
        if(luck<.72)continue;
        const long=(4+Math.floor(chance(u,row,5)*16))/32,twinkle=reducedMotion?.6:.5+.5*Math.sin(t*1.1+u*2.3);
        ctx.globalAlpha=.55*twinkle*(row?.55:1);
        rect(ox+gridY(u+chance(u,row,2)+drift*(row?.6:1))*s,top+s*(row?12:8)/32,long*s,s/32,'#e6ffff');
      }
      // Ripples run outward along the straight surface.
      for(const q of rings){
        if(Math.abs(q.y-span.shown)>.7)continue;
        const x=nearestX(q.x,camera.x),reach=.3+q.age*2.6,fade=Math.max(0,1-q.age/1.6)*Math.min(1,.4+q.power);
        for(const side of [-1,1])for(let i=0;i<2;i++){
          const at=x+side*(reach-i*.45);
          if((at-x)*side<.2)continue;
          ctx.globalAlpha=fade*(i?.5:.95);
          rect(ox+gridY(at-.16)*s,top+s*(i?8:5)/32,s*10/32,s*2/32,'#ffffff');
        }
      }
      ctx.restore();
    }
  }
  drawWaterLife(ox,oy,s,t);
  drawFoam(ox,oy,s,t);
  for(const d of drops){
    const u=s*d.size/32;
    ctx.globalAlpha=Math.min(1,d.life*3);
    rect(ox+nearestX(d.x,camera.x)*s,oy+d.y*s,u,u,d.size>2?'#8ef0ff':'#e9ffff');
  }
  ctx.globalAlpha=1;
}
// The surface is one straight line on the pixel grid. Waves would be chopped
// into steps there, so movement comes from glints sliding along it instead.
const gridY=y=>Math.round(y*32)/32;
function surfaceRun(first,last,ox,py,s){
  const left=ox+first*s-1,width=(last-first)*s+2,top=py+s*2/32;
  const face=ctx.createLinearGradient(0,top,0,py+s);
  face.addColorStop(0,'#7dfff0ef');
  face.addColorStop(.3,'#2ad7e9e4');
  face.addColorStop(1,waterColors[1]);
  rect(left,top,width,Math.round(py+s)-top,face);
}
// Falls run in one piece from lip to pool, because every streak is placed in
// world space instead of starting again in each tile.
let falls=[];
function drawCascade(px,py,s,t,x,y){
  const ribbon=ctx.createLinearGradient(px,0,px+s,0);
  for(const [pos,color] of [[0,'#5fd8ff00'],[.1,'#c9ffffd8'],[.2,'#4fd2fdb8'],[.5,'#2f8fe6a4'],[.8,'#4fd2fdb8'],[.9,'#c9ffffd8'],[1,'#5fd8ff00']])ribbon.addColorStop(pos,color);
  rect(px,py,s,s+.5,ribbon);
  for(let i=0;i<7;i++){
    const speed=5.2+2.4*chance(x,i,1),long=.5+.8*chance(x,i,2),every=long+.7+chance(x,i,3),wide=(1+Math.floor(chance(x,i,4)*3))/32;
    const shift=t*speed+chance(x,i,5)*9;
    for(let n=Math.floor((y-shift-long)/every);n*every+shift<y+1;n++){
      const a=Math.max(y,n*every+shift),b=Math.min(y+1,n*every+shift+long);
      if(b>a)rect(px+s*(.14+.72*i/6),py+(a-y)*s,s*wide,(b-a)*s,i%3?'#e6ffff8c':'#1f7fd673');
    }
  }
}
// White water churns where a fall lands, and fine mist hangs above it.
function drawFoam(ox,oy,s,t){
  for(const [x,y,tall] of falls){
    const px=ox+x*s,py=oy+(y+.1)*s;
    for(let i=0;i<11;i++){
      const seed=chance(i,x,8),life=(t*(.9+seed*.7)+seed*7)%1,side=(i/10-.5)*2;
      const u=(3+Math.round(3*(1-life)*(1-Math.abs(side)*.5)))/32*s;
      ctx.globalAlpha=(1-life)*.9;
      rect(px+side*s*(.35+.55*life)-u/2,py-u/2-s*.32*Math.sin(life*Math.PI)*seed,u,u,i%3?'#f4ffff':'#a4f0ff');
    }
    for(let i=0;i<5;i++){const p=(t*.3+i/5)%1;ctx.globalAlpha=.15*Math.sin(p*Math.PI);oval(px+(i-2)*s*.24,py-s*(.05+.5*p),s*(.16+.16*p),s*(.1+.08*p),'#dffcff');}
    // The drum of falling water makes bubbles underneath.
    ctx.globalAlpha=.55;
    for(let i=0;i<6;i++){const p=(t*.8+chance(i,x,4))%1;rect(px+(chance(i,x,6)-.5)*s*.9,py+s*(.15+.9*p),s*2/32,s*2/32,'#dfffff');}
    // Bright mist holds a small rainbow.
    const lit=light[Math.max(0,Math.floor(y)-2)]?.[wrapX(Math.floor(x))]||0;
    if(lit>.45){
      ctx.lineWidth=s*3/32;
      ['#ff8fa8','#ffc777','#fff3a0','#8ff0c4','#8cc8ff','#c3a0ff'].forEach((color,i)=>{
        ctx.globalAlpha=.3*(lit-.45)/.55*(reducedMotion?1:.8+.2*Math.sin(t*.9));
        ctx.strokeStyle=color;ctx.beginPath();ctx.arc(px,py+s*.1,s*(1.35-i*.09),Math.PI*1.04,Math.PI*1.96);ctx.stroke();
      });
    }
    ctx.globalAlpha=1;
  }
}
function drawAdventure(ox,oy,s,time,minX,maxX,minY,maxY){
  const t=reducedMotion?0:time/1000;
  if(minY<SURFACE && weather.raining)drawRain(ox,oy,s,t,minX,maxX);
  falls=[];
  drawWaterBodies(ox,oy,s,t,minX,maxX,minY,maxY);
  for(let y=Math.max(0,minY);y<=maxY;y++)for(let vx=minX;vx<=maxX;vx++){
    const x=wrapX(vx),key=y*WIDTH+x;
    if(!water.has(key)||solid(world.tiles[y][x]))continue;
    const px=ox+vx*s,py=oy+y*s;
    const edge=!water.has(key-WIDTH)||(!reducedMotion&&dripping.has(key-WIDTH));
    const origin=sources[key],source=origin<0?null:world.tiles[Math.floor(origin/WIDTH)][origin%WIDTH];
    if(pouring.has(key)&&!reducedMotion){
      const progress=Math.min(1,waterClock/.14);
      const dropY=py+s*(progress-.5);
      const dropX=px+s*.5;
      if(pouring.has(key-WIDTH))rect(dropX-s*.105,dropY-s,s*.21,s,"#5adfffaa");
      oval(dropX,dropY-s*.18,s*.065,s*.29,'#8eeaff99');
      oval(dropX,dropY,s*.16,s*.23,'#39bbef');
      oval(dropX-s*.05,dropY-s*.06,s*.05,s*.09,'#e4ffff');
      continue;
    }
    const waterfall=current.has(key)&&!springBasins.has(key)&&water.has(key+WIDTH);
    if(waterfall){
      drawCascade(px,py,s,t,x,y);
      // Falls reach all the way down to a level that sits part-way up a tile.
      if(!isFalling(key+WIDTH)){
        const foot=surfaceAt(x,y+1)??y+1,gap=foot+.16-y-1;
        if(gap>.02){
          ctx.save();
          ctx.beginPath();ctx.rect(px,py+s,s,s*gap);ctx.clip();
          for(let row=1;row<=Math.ceil(gap);row++)drawCascade(px,py+row*s,s,t,x,y+row);
          ctx.restore();
        }
        let tall=1;
        while(tall<12&&current.has(key-tall*WIDTH)&&!springBasins.has(key-tall*WIDTH))tall++;
        falls.push([vx+.5,foot,tall]);
      }
    }else{
      const top=Math.max(0,Math.min(1,(surfaceAt(x,y)??y)-y+(edge?.33:0)));
      if(top>=1)continue;
      for(const side of [-1,1]){
        if(sideFlow.has(key)||!solid(world.tiles[y][wrapX(x+side)]))continue; // Only real banks cast shade.
        const bank=px+(side<0?0:s),shadow=ctx.createLinearGradient(bank,0,bank-side*s*.28,0);
        shadow.addColorStop(0,'#190e5888');
        shadow.addColorStop(1,'#190e5800');
        rect(bank,py+top*s,-side*s*.28,s*(1-top),shadow);
      }
      if(sideFlow.has(key)&&!reducedMotion){
        const dir=sideFlow.get(key),progress=Math.min(1,waterClock/.14);
        const cx=px+s*(.5+dir*(progress-.5)*.75);
        oval(cx,py+s*.36,s*.16,s*.034,'#d6ffffeb');
        oval(cx-dir*s*.14,py+s*.55,s*.09,s*.023,'#bafcffbb');
      }else if(current.has(key)&&!springBasins.has(key)){
        const flow=current.get(key),phase=(t*1.2+x*.33+y*.5)%1;
        oval(px+s*(flow<0?1-phase:phase),py+s*.56,s*.08,s*.026,'#bcffffab');
      }
    }
    // Nothing floats above the shown surface.
    const line=surfaceAt(x,y);
    if(!waterfall&&line!=null&&y+.45<line)continue;
    if((isLight(source)||source==='starry')&&edge&&chance(x,y,6)<.3&&(line==null||line>y-.2)){
      oval(px+s*(.5+.13*Math.sin(t*2+y)),py+s*(.37+Math.max(0,(line??y)-y)),s*.18,s*.03,'#ffe29caa');
    }
    if(waterLift(water,key)<-1 && (x+y)%3===0){
      const rise=(t*.87+x*.31+y*.13)%1;
      oval(px+s*(.5+.12*Math.sin(t*3+y)),py+s*(1-rise),s*.05,s*.055,'#d4ffffb0');
    }
    if((x*7+y*11)%17===0)star(px+s*.5,py+s*(.5+.16*Math.sin(t+x)),s*.09,'#8ffffa');
    if(y===seaFloor(x)-1 && x%3===0){
      for(const side of [-1,0,1]){
        const h=s*(.5+.22*Math.cos(x+side));
        rect(px+s*(.5+side*.22),py+s-h,.07*s,h,'#58e6d2');
        oval(px+s*(.5+side*.22),py+s-h,s*.12,s*.15,side?'#f8a0ed':'#ffe99c');
      }
    }
  }
  // The stone lip stays in front of the water it pours.
  for(const k of springs)if(world.tiles[Math.floor(k/WIDTH)][k%WIDTH]==='waterfall')
    drawSpout(ox+nearestX(k%WIDTH,camera.x)*s,oy+Math.floor(k/WIDTH)*s,s);
  drawWild(ox,oy,s,t,minX,maxX,minY,maxY);
  for(const v of seaVisitors)drawVisitor(v,ox,oy,s,t);
  for(const {x,y,width} of ponds){
    if(y<minY||y>maxY)continue;
    const phase=t*1.6/width+x+y,dir=Math.cos(phase)>=0?1:-1;
    const center=x+width*.5+(width*.5-.43)*Math.sin(phase);
    const fx=ox+nearestX(center,camera.x)*s,fy=oy+(y+.56+.10*Math.sin(t*2+x))*s;
    if([-.45,0,.45].some(d=>solid(world.tiles[y][wrapX(Math.floor(center+d))])))continue;
    drawFish((x*3+y)%fishKinds,fx,fy+((surfaceAt(center,y)??y)-y)*s*.8,dir,s,t);
  }
  if(maxY>=54 && minY<68)for(let i=0;i<schools;i++){
    const {x,y,dir}=school(i,t);
    if(!water.has(Math.floor(y)*WIDTH+wrapX(Math.floor(x))))continue;
    // Little schools of two or three.
    for(let j=0;j<1+i%3;j++)drawFish(i%fishKinds,ox+(x-j*.8*dir)*s,oy+(y+(j%2)*.45)*s,dir,s,t+j);
  }
  drawShadows(ox,oy,s,minX,maxX,minY,maxY);
  drawLighting(ox,oy,s,time,minX,maxX,minY,maxY);
  drawGladeGlow(ox,oy,s,minX,maxX);
  drawRipples(ox,oy,s,t,minX,maxX,minY,maxY);
  seaTime=t;
  for(const [k,blooms] of hiveBlooms){
    const hx=nearestX(k%WIDTH,camera.x)+.5,hy=Math.floor(k/WIDTH)+.6;
    if(hy<minY-5||hy>maxY+5||hx<minX-7||hx>maxX+7)continue;
    for(let i=0;i<Math.min(6,blooms.length);i++){
      const [bx,by]=blooms[i],p=(Math.sin(t*(.7+i*.06)+i*2.1)+1)/2;
      const x=ox+(hx+(nearestX(bx,camera.x)+.5-hx)*p)*s,y=oy+(hy+(by+.25-hy)*p-.3*Math.sin(p*Math.PI)+.06*Math.sin(t*9+i))*s;
      const wing=reducedMotion?.08:.05+.05*Math.abs(Math.sin(t*22+i));
      oval(x-s*.03,y-s*.1,s*.06,s*wing,'#e9fbffcc');oval(x+s*.05,y-s*.1,s*.06,s*wing,'#e9fbffcc');
      oval(x,y,s*.12,s*.08,'#ffd23f');
      rect(x-s*.05,y-s*.07,s*.03,s*.14,'#40264a');rect(x+s*.02,y-s*.07,s*.03,s*.14,'#40264a');
    }
  }
  artChests.forEach(([x,y],i)=>{
    if(world.finds[i] || y>=depthLimit(world))return;
    const px=ox+nearestX(x,camera.x)*s,py=oy+y*s;
    if(solid(world.tiles[y][x])&&foxTarget!==i)return;
    rect(px+.04*s,py+.23*s,.92*s,.7*s,'#7c3769');
    rect(px+.09*s,py+.27*s,.82*s,.25*s,'#ffab54');
    rect(px+.08*s,py+.54*s,.84*s,.09*s,'#ffd45c');
    rect(px+.4*s,py+.44*s,.2*s,.3*s,'#fff1a2');
    star(px+s*.5,py+s*(.07+.07*Math.sin(t*3)),s*.17,'#fff2af');
  });
}
function drawWeatherSky(top,height,s,night){
  const {cover,bands,rainbow}=weather;
  if(!cover&&!rainbow)return;
  ctx.save();
  if(cover){
    const veil=pixelMaster('weather-'+weather.name,16,96,put=>{
      for(let j=0;j<96;j++){
        const f=j/96*3,level=Math.floor(f);
        put(0,j,16,1,bands[level]);
        for(let i=0;i<16;i++)if(bayer[(j%4)*4+i%4]<(f-level)*16)put(i,j,1,1,bands[level+1]);
      }
    });
    ctx.globalAlpha=cover*(night?.55:.86);
    if(top>0)rect(0,0,screenW,Math.round(top),bands[0]);
    const span=Math.ceil(s*2);
    for(let i=0;i<screenW;i+=span)ctx.drawImage(veil,i,Math.round(top),span,Math.ceil(height)+1);
    const wrap=screenW+8*s;
    for(let i=0;i<11;i++){
      const dx=reducedMotion?0:(weatherClock%60)*(weather.wind||.25)*s*.28;
      const x=((i*wrap/11+dx-camera.x*3)%wrap+wrap)%wrap-4*s;
      const y=top+height*(.18+(i*5%11)*.044),u=s*.19;
      rect(x,y,18*u,2*u,bands[0]);
      rect(x+2*u,y-2*u,13*u,3*u,bands[1]);
      rect(x+5*u,y-4*u,7*u,3*u,bands[1]);
      rect(x+6*u,y-4*u,5*u,u,bands[2]);
    }
  }
  if(rainbow){
    ctx.globalAlpha=rainbow*(night?.46:.72);
    const u=Math.max(2,Math.round(s/10)),cx=screenW*.36;
    ['#ff7f9c','#ffbc68','#fff695','#83efce','#7bbbff','#be90ff'].forEach((color,i)=>{
      const r=54-i;
      for(let j=-r;j<=r;j++){
        const h=Math.round(Math.sqrt(r*r-j*j));
        const prev=Math.round(Math.sqrt(r*r-Math.max(0,Math.abs(j)-1)**2));
        rect(cx+j*u,top+height*.94-prev*u,u,(1+prev-h)*u,color);
      }
    });
  }
  ctx.restore();
}
function facet(points,color){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle=ctx.strokeStyle=color;
  ctx.fill();ctx.lineWidth=1;ctx.stroke();
}
function drawSolid(solid,x,y,r,a,b,tones){
  for(const face of project(solid,x,y,r,a,b)){
    facet(face.points,tones[Math.min(tones.length-1,Math.floor(face.light*tones.length))]);
  }
}
const terrain=(i,layer)=>{const n=Math.sin(i*127.1+layer*311.7)*43758.5453;return n-Math.floor(n);};
function drawSky(horizon,s,time){
  const night=world.night, height=SURFACE*s, top=horizon-height,t=reducedMotion?0:time/1000;
  const bands=night?['#231941','#392263','#514097','#8050b2','#ce77b2']:
    ['#7143b3','#ab58c2','#e575ac','#ff9385','#ffb85c','#ffda70','#ffefac'];
  const sky=pixelMaster(night?'night':'day',32,192,put=>{
    for(let j=0;j<192;j++){
      const value=(j/192)*(bands.length-1);
      const level=Math.floor(value);
      const amount=(value-level-.25)*32;
      put(0,j,32,1,bands[level]);
      for(let i=0;i<32;i++)if(bayer[(j%4)*4+i%4]<amount)put(i,j,1,1,bands[level+1]);
    }
  });
  if(top>0){
    rect(0,0,screenW,Math.ceil(top)+1,bands[0]);
    for(let i=0;i<70;i++)star((i*173.3+31)%screenW,top-s*(.6+(i*.7331%1)*36),Math.min(3.4,s*.08),'#fff5c7');
    // Clouds to climb past, so she can feel how high she is.
    for(let i=0;i<9;i++){
      const w=s*(2.6+i*37%5*.6),x=((i*.618%1)*(screenW+w*2)+t*s*(.05+i%3*.03))%(screenW+w*2)-w,y=top-s*(3+i*3.1);
      if(y>screenH||y<-s*2)continue;
      const [lo,mid,hi]=night?['#5a4796','#7a62b4','#a48fd6']:['#c98ad0','#e9b3dc','#fff0ec'];
      rect(x,y,w,s*.34,lo);rect(x+w*.12,y-s*.28,w*.7,s*.34,mid);rect(x+w*.28,y-s*.5,w*.36,s*.26,hi);
    }
  }
  const spanWidth=Math.max(1,Math.round(2*s));
  for(let i=0;i<screenW;i+=spanWidth)ctx.drawImage(sky,i,Math.round(top),spanWidth,Math.ceil(height)+1);
  const x=screenW*.8,y=top+height*(night?.31:.39),r=s*(night?.83:1.2);
  const halo=pixelMaster(night?'moonHalo':'sunHalo',96,96,put=>{
    for(let i=0;i<96;i++)for(let j=0;j<96;j++){
      const distance=Math.hypot(i-47.5,j-47.5);
      if(distance>46)continue;
      if(distance<20)put(i,j,1,1,night?'#ffefbc':'#fff7bc');
      else if(distance<23 || bayer[(j%4)*4+i%4]<(38-distance)*.62)
        put(i,j,1,1,night?'#9984dc88':'#ffea8b90');
    }
  });
  ctx.drawImage(halo,x-r*2.4,y-r*2.4,r*4.8,r*4.8);
  for(let i=0;i<(night?48:15);i++){
    const px=(i*131.7+59)%screenW,py=top+height*((i*0.387)%1)*(night?.84:.34);
    const size=Math.min(4,s*.1)*(reducedMotion?1:1+.22*Math.sin(time/800+i));
    if(i%3===0)star(px,py,size,'#fff5c7');
    else rect(px,py,2,2,'#fff9dbad');
  }
  if(!night){
    const span=screenW+s*6;
    for(let i=0;i<7;i++){
      const drift=i*span/7+(reducedMotion?0:time*.004)-camera.x*3;
      const cx=((drift%span)+span)%span-s*3,cy=top+height*(.16+(i*3%7)*.078);
      const w=s*(1.15+i%3*.42);
      if(Math.abs(cx-x)<w+r && Math.abs(cy-y)<r+w*.3)continue;
      const u=w/12;
      rect(cx-w,cy,w*2,u*2,'#ffbdac');
      rect(cx-w+u*2,cy-u,w*1.65,2*u,'#ffe3bd');
      rect(cx-w*.5,cy-u*3,w*.95,2*u,'#fff0ce');
      rect(cx-u*3,cy-u*4,5*u,u,'#fff0ce');
    }
  }
  // A plain turning solid hangs where a painted sun would be.
  drawSolid(solids.ico,x,y,r*.98,t*.1,t*.07+.5,night?['#8f86c9','#b9b0e0','#ded8f5','#fff6dc']:['#f0776f','#ff9a72','#ffbd68','#ffe08a']);
  for(let i=0;i<3;i++){
    const a=t*(.04+i*.015)+i*2.2;
    drawSolid(solids.tetra,x+Math.cos(a)*r*(1.9+i*.5),y+Math.sin(a)*r*.7,r*(.12+i*.05),t*.3+i,t*.2+i,night?['#514097','#8050b2','#b9b0e0']:['#ab58c2','#e575ac','#ffd0a0']);
  }
  drawWeatherSky(top,height,s,night);
  const hills=night?['#504080','#3e306c','#342554']:['#d988ae','#a366ae','#714c99'];
  // Faceted ridges in the same tones as the sky.
  const lit=night?['#6251a0','#4b3a82','#3d2f66']:['#eba6b8','#b97abb','#8059aa'];
  hills.forEach((color,layer)=>{
    const step=s*(2.6-layer*.5),slide=camera.x*s*(.09+layer*.08),first=Math.floor(slide/step)-1;
    const peak=i=>[i*step-slide,horizon-s*(2.7-layer*.8)*(.45+.55*terrain(i,layer))];
    for(let i=first;i*step-slide<screenW+step;i++){
      const a=peak(i),b=peak(i+1),m=[(i+.35+.3*terrain(i,layer+3))*step-slide,horizon-s*(.8-layer*.25)*terrain(i+9,layer)];
      const low=horizon+2,left=a[1]<b[1];
      facet([a,b,m],left?color:lit[layer]);
      facet([a,m,[m[0],low],[a[0],low]],lit[layer]);
      facet([b,m,[m[0],low],[b[0],low]],color);
    }
  });
}

function drawCracks(px,py,s,{hp,max}){
  const u=s/16;
  const lines=[[7,0,7,4],[7,4,10,7],[10,7,6,11],[8,5,4,5],[4,5,2,7]];
  if(hp<=max/2)lines.push([6,11,9,14],[9,14,9,16],[9,8,13,8],[13,8,16,5],[6,11,3,11],[3,11,0,14]);
  ctx.save();
  ctx.translate(px,py);
  ctx.scale(u,u);
  for(const [x,y,a,b] of lines)pixelLine(x,y,a,b,2,'#ffe49d');
  for(const [x,y,a,b] of lines)pixelLine(x,y,a,b,1,'#422051');
  if(max>3){
    rect(1,13,14,2,'#38204e');
    rect(1.4,13.35,13.2*hp/max,1.3,hp<=2?'#ff8ebc':'#ffda61');
  }
  ctx.restore();
}
function drawPick(px,py,s){
  if(!swing||rideTarget!=null)return;
  const dx=swing.x-player.x-.32,dy=swing.y-player.y-.92;
  const side=dx<0?-1:1;
  const t=swing.age/.27;
  const progress=Math.min(1,t/.4);
  const impact=progress*progress*(3-2*progress);
  const angle=Math.atan2(dy,Math.abs(dx))-.95*(1-impact)-.48*Math.max(0,t-.43);
  ctx.save();
  ctx.translate(px+.32*s,py+.92*s);
  ctx.scale(side*s/16,s/16);
  ctx.rotate(angle);
  // A stepped trail follows the blade and fades as the pick recoils.
  if(t<.62)for(let i=1;i<=5;i++){
    ctx.globalAlpha=.48*(1-i/6)*Math.sin(t/.62*Math.PI);
    ctx.rotate(-.085);
    rect(14,-2,2.5,4,i<3?pickColors[world.pickTier]:'#ffb2eb');
  }
  if(t<.62)ctx.rotate(.425);
  ctx.globalAlpha=Math.min(1,(1-t)*4);
  // Pink sleeve, mitten, and a curved gold pick with a blue steel edge.
  rect(0,-2,7,4,'#d94394');
  rect(3,-1,14,2,'#773152');
  rect(4,-1,12,1,'#ffae47');
  rect(5,-2,4,4,'#ffcfaa');
  rect(14,-5,3,10,'#673677');
  rect(15,-5,2,10,pickColors[world.pickTier]);
  for(const sign of [-1,1]){
    rect(14,sign*5-1,2,2,'#ffe886');
    rect(12,sign*6-1,3,2,'#9affff');
    rect(10,sign*7-1,3,1,'#f2ffff');
  }
  rect(15,-1,2,2,'#fff7d3');
  if(t>.25&&t<.72)star(18,0,2.8,'#fff5ab');
  ctx.restore();
}
let screenOrigin=[0,0],warmFrames=3;
// The graphics chip needs a moment the first time it meets each kind of effect,
// and the game used to freeze when the first pond filled. Paint them all while
// the page loads. The real picture covers them straight away.
// Dug-up blocks sail into the bag with a sparkling tail.
function drawFlyers(ox,oy,s,dt){
  if(!flyers.length)return;
  const r=$('toybox-toggle').getBoundingClientRect(),c=canvas.getBoundingClientRect();
  const tx=r.left+r.width/2-c.left,ty=r.top+r.height/2-c.top;
  for(let i=flyers.length;i--;){
    const f=flyers[i];
    if((f.age+=dt)>=.62){
      flyers.splice(i,1);
      $('toybox-toggle').animate?.([{transform:'scale(1.12)'},{transform:'scale(1)'}],220);
      continue;
    }
    if(f.age<0)continue;
    const icon=wishIcon(f.id),x0=ox+(nearestX(f.x,camera.x)+.5)*s,y0=oy+(f.y+.5)*s;
    const at=a=>{const p=a/.62,q=p*p*(3-2*p);return [x0+(tx-x0)*q,y0+(ty-y0)*q-Math.sin(p*Math.PI)*s*1.6,p];};
    for(let j=4;j>0;j--){if(f.age<j*.035)continue;const [x,y]=at(f.age-j*.035);ctx.globalAlpha=.75-j*.15;star(x+Math.sin(j*9)*4,y+Math.cos(j*7)*4,s*.1,j%2?'#fff3a0':'#ffb3dc');}
    const [x,y,p]=at(f.age),z=s*(.7-.35*p);
    ctx.globalAlpha=1;
    if(icon.complete&&icon.naturalWidth)ctx.drawImage(icon,x-z/2,y-z/2,z,z);
  }
  ctx.globalAlpha=1;
}
// Night on the hill: fireflies, and now and then a falling star to catch.
let wishStar=null,wishIn=9;
function moveWishStar(dt){
  if(!world.night||currentFloor()!==0||rideTarget!=null||nap){wishStar=null;return;}
  if(wishStar){if((wishStar.age+=dt)>4)wishStar=null;return;}
  if((wishIn-=dt)>0)return;
  wishIn=22+Math.random()*16;
  const way=Math.random()<.5?1:-1;
  wishStar={age:0,way,x:way>0?.12+Math.random()*.2:.68+Math.random()*.2,y:.14+Math.random()*.1};
}
const wishAt=()=>[(wishStar.x+wishStar.way*wishStar.age*.13)*screenW,(wishStar.y+wishStar.age*.045)*screenH];
function catchStar(p){
  if(!wishStar)return false;
  const [x,y]=wishAt();
  if(Math.hypot(p.sx-x,p.sy-y)>58)return false;
  const wx=(x-screenW/2)/tileSize+camera.x-.5,wy=(y-screenH/2)/tileSize+camera.y-.5;
  for(const color of ['#fff3a0','#ffb3dc','#9ff0ff'])burst(wx,wy,color);
  wishStar=null;
  earn(25);
  playPlucks([659.25,783.99,987.77,1318.5],.07,.7,.04);
  showClue('You caught a falling star! +25 stars',4);
  return true;
}
function drawNightMagic(ox,oy,s,time,minX,maxX){
  if(!world.night||currentFloor()!==0||oy+SURFACE*s<0)return;
  const t=reducedMotion?0:time/1000;
  for(let c=minX;c<=maxX;c++){
    const x=wrapX(c);
    if(chance(x,5,41)<.55)continue;
    const base=villageFloor(x),y=base-.5-chance(x,6,42)*2.6+Math.sin(t*.7+x)*.3,on=reducedMotion?.7:Math.max(0,Math.sin(t*1.3+x*2.7));
    if(on<.1||solid(world.tiles[Math.max(0,Math.floor(y))][x]))continue;
    const px=ox+(c+.5+Math.sin(t*.5+x*1.7)*.6)*s,py=oy+y*s;
    ctx.globalAlpha=on*.22;oval(px,py,s*.2,s*.2,'#fff3a0');
    ctx.globalAlpha=on;rect(px-s*.035,py-s*.035,s*.07,s*.07,'#fffbd0');
  }
  if(wishStar){
    const [x,y]=wishAt(),fade=Math.min(1,wishStar.age*3,(4-wishStar.age)*2);
    for(let i=12;i>0;i--){ctx.globalAlpha=Math.max(0,fade*(1-i/13)*.8);star(x-wishStar.way*i*9,y-i*3.2,Math.max(1.5,9-i*.6),i%3?'#fff3a0':'#ffb3dc');}
    ctx.globalAlpha=Math.max(0,fade);star(x,y,17+(reducedMotion?0:Math.sin(time/90)*2.5),'#fffbd0');star(x,y,9,'#ffffff');
  }
  ctx.globalAlpha=1;
}
// A finished home fills with light from the floor up.
const homeShine=new Map();
function drawHomeShine(ox,oy,s,time){
  for(const [k,born] of homeShine){
    const h=houses.find(h=>h.k===k),age=(time-born)/1000;
    if(age>2.4||!h||reducedMotion){homeShine.delete(k);continue;}
    const x=ox+(nearestX(h.room[0],camera.x)-1)*s,w=(h.wide+2)*s,floor=oy+(h.y+1)*s,high=(h.y-h.top+2)*s,rise=Math.min(1,age/1.1),fade=Math.min(1,(2.4-age)*1.2);
    for(let i=0;i<6;i++){ctx.globalAlpha=fade*.16*(1-i/7);rect(x,floor-high*rise+i*s*.2,w,Math.max(0,high*rise-i*s*.2),'#fff3a0');}
    for(let i=0;i<16;i++){
      const p=(age*.8+chance(i,k,9))%1;
      ctx.globalAlpha=fade*(1-p);star(x+w*chance(i,k,4),floor-(high+s*2)*p,s*(.1+.08*chance(i,k,5)),['#fff3a0','#ffb3dc','#9ff0ff'][i%3]);
    }
    ctx.globalAlpha=1;
  }
}
function warmUp(){
  warmFrames--;
  const s=Math.max(24,tileSize),fade=(x,y,stops)=>{const g=ctx.createLinearGradient(0,0,x,y);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g;};
  const paints=[fade(s*.28,0,['#190e5888','#190e5800']),fade(0,5*s,waterColors.slice(1)),fade(0,s,['#7dfff0ef','#2ad7e9e4',waterColors[1]]),fade(0,7*s,['#d2f4fb','#bfe0f8','#b4bff2']),fade(0,3*s,['rgba(170,255,240,.2)','rgba(120,220,255,0)'])];
  const slant=()=>{ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*.5,0);ctx.lineTo(s*1.6,s*2.4);ctx.lineTo(s*.9,s*2.4);ctx.closePath();ctx.fill();};
  // Without a mask, then inside a flat, a two-step and an uneven one, like pools.
  for(const steps of [0,1,2,4]){
    ctx.save();
    ctx.translate(s*2,s*2);
    if(steps){ctx.beginPath();for(let i=0;i<steps;i++)ctx.rect(i*s,i*s*.37,s,s*4);ctx.clip();}
    for(const mode of ['source-over','multiply','screen']){
      ctx.globalCompositeOperation=mode;
      for(const paint of paints)for(const alpha of [1,.5]){ctx.globalAlpha=alpha;ctx.fillStyle=paint;ctx.fillRect(0,.4,s*4,s*3.3);ctx.fillRect(s*.3,0,-s*.28,s);slant();}
    }
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=.3;ctx.fillStyle='#e6ffff';ctx.fillRect(0,1.3,s*4,2.6);oval(s,s,s*.18,s*.03,'#ffe29caa');star(s,s,s*.09,'#8ffffa');
    if(mirrorArt.width>1){ctx.scale(1,-1);ctx.drawImage(mirrorArt,0,0,40.5,9.3,0,-s*2,s*3,s*.4);}
    ctx.restore();
  }
  mirrorWanted=true;
}
function drawTiles(ox,oy,s,time,minX,maxX,minY,maxY){
  const airborneTiles=new Set(falling.map(f=>f.to*WIDTH+f.x));
  for(let y=minY;y<=maxY;y++)for(let visibleX=minX;visibleX<=maxX;visibleX++){const x=wrapX(visibleX),px=ox+visibleX*s,py=oy+y*s;
    if((!solid(world.tiles[y][x])||world.tiles[y][x]==='bridge')&&y>=SURFACE){const backdrop=caveTints[sandbox?0:stageAt(y)];
      rect(px,py,s+.5,s+.5,backdrop);
      if(stageAt(y)===8 && y>=161 && y<=167){
        // Distant palace windows in the deepest hall.
        const bay=x%6;
        if(bay===0||bay===5){
          rect(px,py,s+.5,s+.5,'#5f245f');
          rect(px+s*.2,py,s*.12,s,'#bd6493');
          if(y===161||y===166)rect(px,py,s,s*.18,'#f3b251');
        }else if(y>=162&&y<=165){
          const inset=bay===1||bay===4;
          const dy=y===162&&inset?s*.55:0;
          rect(px,py+dy,s+.5,s-dy+.5,['#6e45b3','#9260cf','#df77ba','#ffae76'][y-162]);
          if(bay===2)rect(px+s*.94,py,s*.09,s,'#612959');
          if(y===164)rect(px,py,s,s*.09,'#612959');
          if(y===163&&inset)star(px+s*.5,py+s*.5,s*.19,'#fff4ac');
        }
      }
      if(stageAt(y)===2 && (x*13+y*7)%11===1){
        const t=reducedMotion?0:time/800+x;
        star(px+s*(.5+.27*Math.sin(t)),py+s*(.45+.26*Math.cos(t*1.3)),.09*s,'#ffec93');
      }
      if(stageAt(y)===3&&solid(world.tiles[y-1]?.[x]) && x%3===0){
        rect(px+s*.3,py,s*.07,s*.6,'#53a976');oval(px+s*.44,py+s*.58,s*.18,s*.09,'#87e184');
      }
      if(y>=68 && (x*7+y*13)%17===0){
        const pulse=reducedMotion?1:1+.3*Math.sin(time/480+x+y);
        star(px+s*.34,py+s*.46,s*.08*pulse,y<120?'#8cffed':'#ffdc94');
      }
      }
    const papered=roomLook.get(y*WIDTH+x);
    if(papered&&!solid(world.tiles[y][x]))drawRoomCell(px,py,s,x,y,papered);
    const preview=drag?.stamping && !drag.cancelStamp && wrapX(drag.last.x)===x && drag.last.y===y && y<depthLimit(world);
    const sticker=preview?designs[stampIndex].art:world.stickers[y*WIDTH+x];
    if(preview){ctx.strokeStyle=sticker?'#fff6bf':'#ff6194';ctx.lineWidth=3;ctx.strokeRect(px,py,s,s);}
    if(sticker && !solid(world.tiles[y][x]))drawSticker(sticker,px,py,s);
    if(!airborneTiles.has(y*WIDTH+x)){
      const hit=damage.get(y*WIDTH+x);
      const loose=hit&&solid(world.tiles[y-1]?.[x])&&!beamSupport(world.tiles,x,y-1);
      const shake=loose&&!reducedMotion&&hit.next>digTime?Math.sin(time/26)*s*.027:0;
      if(cottageTile(x,y)){
        // On an open hill the same footing is simply turf.
        if(world.openHill)block(y===COTTAGE?'grass':'dirt',px+shake,py,s,x,y);
        else drawCottageTile(px+shake,py,s,x,y);
      }
      else if(glade.walls.has(y*WIDTH+x)&&joins(world.tiles[y][x]))drawGladeWall(px,py,s,x,y);
      else if(!isPlant(world.tiles[y][x])||!flowerBed.has(y*WIDTH+x))block(world.tiles[y][x],px+shake,py,s,x,y);
      if(world.tiles[y][x]==='timber')drawBeamCandle(px+shake,py,s,x,time);
      if(sticker && solid(world.tiles[y][x]))drawSticker(sticker,px,py,s);
      const saturation=soaked.get(y*WIDTH+x);
      if(saturation && world.tiles[y][x]==='stone'){
        ctx.globalAlpha=saturation/14;
        rect(px,py,s,s,'#103d7199');
        rect(px+s*.18,py+s*.2,s*.12,s*.09,'#9bffff');
        if(saturation===14){
          for(let j=0;j<5;j++)rect(px+s*(.3+j*.07),py+s*(.3+j*.09+(j%2)*.08),s*.09,s*.12,'#77e4ff');
        }
        ctx.globalAlpha=1;
      }
      if(soil.has(y*WIDTH+x) && ['dirt','grass'].includes(world.tiles[y][x])){
        rect(px,py,s,s,'#3650a25c');
        for(let d=1;d<=3;d++)oval(px+s*.24*d,py+s*(.14+.08*(d%2)),s*.04,s*.06,'#88d8ff');
      }
      const stress=glassStress.get(y*WIDTH+x);
      if(stress!==undefined)drawCracks(px,py,s,{hp:digTime-stress<.6?2:1,max:3});
      else if(hit)drawCracks(px,py,s,hit);
    }
    if(solid(world.tiles[y][x])&&!solid(world.tiles[y-1]?.[x]))rect(px,py,s,2,'#fff1cc55');
    if(y>=SURFACE&&solid(world.tiles[y][x])&&!solid(world.tiles[y+1]?.[x]))rect(px,py+s-3,s,3,'#28123f44');
  }
}
// On a slow device, far away scenery is painted a few times a second and reused in between.
const farLayers=new Map();
function farLayer(name,ox,oy,s,time,paint){
  if(!lite||s>=24||zoomTransition||pinch||stroke.length||falling.length){farLayers.delete(name);paint(ox,oy,0);return;}
  const k=sceneScale||1,pad=2*s,w=Math.ceil((screenW+2*pad)*k),h=Math.ceil((screenH+2*pad)*k),last=history.at(-1);
  let t=farLayers.get(name);
  if(!t||t.w!==w||t.h!==h||t.s!==s||t.world!==world||t.night!==world.night||t.last!==last||time<t.at||time-t.at>t.wait||Math.abs(ox-t.ox)>pad-s||Math.abs(oy-t.oy)>pad-s){
    const began=performance.now(),image=t?.image||document.createElement('canvas');
    if(image.width!==w||image.height!==h){image.width=w;image.height=h;}
    const ink=t?.ink||image.getContext('2d');
    ink.setTransform(k,0,0,k,0,0);ink.imageSmoothingEnabled=false;ink.clearRect(0,0,w/k,h/k);
    ctx=ink;
    try{paint(ox+pad,oy+pad,2);}finally{ctx=sceneInk;}
    t={image,ink,w,h,s,ox,oy,world,night:world.night,last,at:time,wait:Math.min(700,Math.max(160,(performance.now()-began)*10)),lamps:crystalLamps};
    farLayers.set(name,t);
  }else if(name==='flora')crystalLamps=t.lamps;
  const snap=n=>Math.round(n*k)/k;
  ctx.drawImage(t.image,snap(ox-t.ox-pad),snap(oy-t.oy-pad),w/k,h/k);
}
// Zoomed out, thousands of tiny tiles are on screen. Keep them on their own layer
// and repaint it a few times a second, or at once when a block changes. A slower device
// waits longer between repaints, so they never take more than a small share of its time.
let tileLayer=null;
const layerMargin=3;
function drawTileLayer(ox,oy,s,time){
  const k=sceneScale||1,pad=layerMargin*s,last=history.at(-1);
  const w=Math.ceil((screenW+2*pad)*k),h=Math.ceil((screenH+2*pad)*k);
  const t=tileLayer,busy=falling.length||stroke.length||drag?.stamping;
  if(!t||busy||t.w!==w||t.h!==h||t.s!==s||t.k!==k||t.world!==world||t.night!==world.night||t.last!==last||t.hits!==damage.size||
     time<t.at||time-t.at>Math.min(2500,Math.max(220,t.cost*16))||Math.abs(ox-t.ox)>pad-s||Math.abs(oy-t.oy)>pad-s){
    const began=performance.now(),image=t?.image||document.createElement('canvas');
    if(!t||t.w!==w||t.h!==h){image.width=w;image.height=h;}
    const ink=t?.ink||image.getContext('2d');
    ink.setTransform(k,0,0,k,0,0);
    ink.imageSmoothingEnabled=false;
    ink.clearRect(0,0,w/k,h/k);
    ctx=ink;
    try{
      drawTiles(ox+pad,oy+pad,s,time,Math.floor(-(ox+pad)/s),Math.ceil((screenW+pad-ox)/s),
        Math.max(0,Math.floor(-(oy+pad)/s)),Math.min(HEIGHT-1,Math.ceil((screenH+pad-oy)/s)));
    }finally{ctx=sceneInk;}
    tileLayer={image,ink,w,h,s,k,ox,oy,world,night:world.night,last,hits:damage.size,at:time,cost:performance.now()-began};
  }
  const snap=n=>Math.round(n*k)/k;
  ctx.drawImage(tileLayer.image,snap(ox-tileLayer.ox-pad),snap(oy-tileLayer.oy-pad),w/k,h/k);
}
function draw(time){
  fitScene();
  if(warmFrames)warmUp();
  // Keep free pans on the same copy of the world as Eleanor.
  camera.x=nearestX(camera.x,player.x+.32);
  // Stop at the roof of the sky and the bottom of the mine, including pinch and pan.
  const halfView=Math.min(HEIGHT/2,screenH/(2*tileSize));
  // High in the air there is more sky to see, so the view rises with her instead of stopping there.
  const roof=Math.min(halfView,player.y+.85-1.6*skyView);
  // The build world has open sky to look at from the start.
  camera.y=Math.max(sandbox?Math.min(halfView,-6):halfView+(roof-halfView)*skyView,Math.min(HEIGHT-halfView,camera.y));
  const s=tileSize,ox=screenW/2-camera.x*s,oy=screenH/2-camera.y*s;
  screenOrigin=[ox,oy];
  const horizon=oy+SURFACE*s;
  if(horizon>0){drawSky(horizon,s,time);}
  rect(0,Math.max(0,horizon),screenW,screenH,'#36264f');
  const minX=Math.floor(-ox/s),maxX=Math.ceil((screenW-ox)/s),minY=Math.max(0,Math.floor(-oy/s)),maxY=Math.min(HEIGHT-1,Math.ceil((screenH-oy)/s));
  drawGladeBack(ox,oy,s,time,minX,maxX);
  drawTouches(ox,oy,s,time,minX,maxX);
  if(s<24&&!zoomTransition&&!pinch)drawTileLayer(ox,oy,s,time);
  else drawTiles(ox,oy,s,time,minX,maxX,minY,maxY);
  drawSupports(ox,oy,s,time,minX,maxX,minY,maxY);
  drawSky3(ox,oy,s,time,minX,maxX);
  for(const f of falling)block(f.id,ox+(f.x+WIDTH*Math.round((camera.x-f.x)/WIDTH))*s,oy+(f.from+(f.to-f.from)*f.progress*f.progress)*s,s,f.x,f.to);
  if(weather.raining)drawGladeFront(ox,oy,s,time,minX,maxX);
  else farLayer('front',ox,oy,s,time,(a,b,more)=>drawGladeFront(a,b,s,time,minX-more,maxX+more*3));
  drawGhosts(ox,oy,s,time);
  drawHomeShine(ox,oy,s,time);
  drawNightMagic(ox,oy,s,time,minX,maxX);
  drawPaint(ox,oy,s);
  drawAdventure(ox,oy,s,time,minX,maxX,minY,maxY);
  drawMagic(ox,oy,s,time,minX,maxX,minY,maxY);
  drawLanterns(ox,oy,s,minX,maxX,minY,maxY);
  drawWind(ox,oy,s,time,minX,maxX,minY,maxY);
  drawChimes(ox,oy,s);
  if(world.hearts<goals.length){
    const line=oy+depthLimit(world)*s;
    if(line<screenH){
      rect(0,line,screenW,screenH-line,'#24144445');
      rect(0,line,screenW,gateFlash>0?4:2,gateFlash>0?'#ff90cd':'#ffdd8399');
      if(gateFlash>0){
        const cx=ox+(player.x+.32)*s;
        oval(cx,line+s*.52,s*.47,s*.47,'#653880');
        rect(cx-s*.21,line+s*.45,s*.42,s*.3,'#ffdc78');
        ctx.strokeStyle='#ffdc78';
        ctx.lineWidth=s*.065;
        ctx.beginPath();ctx.arc(cx,line+s*.45,s*.13,Math.PI,Math.PI*2);ctx.stroke();
        rect(cx-s*.035,line+s*.54,s*.07,s*.12,'#653880');
        const missing=Math.max(0,fares[world.hearts]-world.bank);
        if(missing){
          pixelText(rect,missing+' \u25c6',cx+s*.95,line+s*.4,Math.max(2,s/16),'#ff86c8','#07060d');
        }
      }
    }
  }
  drawDoors(ox,oy,s,time);
  if(activeWorld===world) drawPlay(ox,oy,s,time);
  if(activeWorld===world) drawDiscoveries(ox,oy,s,time);
  // The enchanted platform follows Eleanor along the elevator rails.
  const stepOffset=!reducedMotion && stepAge<stepTime && rideTarget==null ? stepWay*(1-stepAge/stepTime)**2 : 0;
  const px=ox+player.x*s,py=oy+(player.y+stepOffset)*s;
  if(rideTarget!=null)magicLift(ox+Math.floor(player.x+.32)*s,py,s,time);
  if(rideTarget==null && !pipeRide){
  const hop=dingDing.waiting?0:dingDing.scouting&&dingDing.moving&&!reducedMotion?Math.abs(Math.sin(time/105))*(dingDing.romp ? .36 : .18):foxTarget>=0&&!reducedMotion?Math.abs(Math.sin(time/180))*.22:0;
  foxSprite(ox+dingDing.x*s,oy+(dingDing.y-hop+(inWater(dingDing)?foxShift:0))*s,s,time);
  if(dingDing.waiting){
    const x=ox+(dingDing.x+.32)*s,y=oy+dingDing.y*s;
    oval(x,y,s*.43,s*.43,'#4a2359');
    rect(x-s*.18,y-s*.2,s*.36,s*.42,'#ffab3d');
    rect(x-s*.12,y-s*.14,s*.24,s*.29,'#fff9b2');
    rect(x-s*.22,y-s*.25,s*.44,s*.09,'#f9d570');
    star(x+s*.27,y-s*.25,s*.13,'#fff7ac');
  }
  if(!dingDing.waiting && foxTarget>=0 && world.daddyFound){
    const [tx,ty]=artChests[foxTarget];
    const dx=nearestX(tx,player.x)-player.x,dy=ty-player.y;
    for(let j=1;j<=3;j++){
      const f=j/4;
      star(px+s*(.4+dx*f),py+s*(.7+dy*f),s*.075,'#ffe881');
    }
  }
  drawScent(ox,oy,s,time/1000);
  if(!dingDing.waiting && !scent && !foxTrip && foxTarget>=0) star(ox+(dingDing.x+.3)*s,oy+(dingDing.y+.18-hop)*s,s*.17,'#ffe071');
  }
  const swimming=rideTarget==null && !pipeRide && inWater(player);

  if(swimming){
    ctx.strokeStyle='#d4ffffbc';
    ctx.lineWidth=1.4;
    for(let i=0;i<4;i++){
      const rise=(i/4+(reducedMotion?0:time/2100))%1;
      const bx=player.x+.32+facing*(.58+.12*Math.sin(rise*9)),by=player.y+.74-rise*1.6;
      const key=Math.floor(by)*WIDTH+wrapX(Math.floor(bx));
      if(!water.has(key)||(!water.has(key-WIDTH)&&by%1<.31))continue;
      ctx.beginPath();
      ctx.arc(ox+bx*s,oy+by*s,s*(.035+.05*rise),0,Math.PI*2);
      ctx.stroke();
    }
  }
  if(swimming){
    swimSprite(px,py,s,time);
    // Small bow waves sit in front of the swimmer at the waterline.
    const row=Math.floor(player.y+1.35),col=Math.floor(player.x+.32),level=surfaceAt(player.x+.32,player.y+1.35);
    const waterline=oy+((level??row)+.12)*s;
    if(level!=null&&Math.abs(player.y+floatDepth-level)<.35){
      ctx.save();
      ctx.lineCap='round';
      ctx.lineWidth=Math.max(1,s*.028);
      for(const side of [-1,1]){
        if(!water.has(row*WIDTH+wrapX(col+side)))continue;
        for(let i=0;i<2;i++){
          const r=(i*.5+(reducedMotion?0:time/(swimMoving?950:2100)))%1;
          ctx.strokeStyle='#ddffff';
          ctx.globalAlpha=(1-r)*(swimMoving?.86:.43);
          ctx.beginPath();
          ctx.ellipse(px+s*.32,waterline,s*(.5+r*.56),s*(.07+r*.06),side<0?Math.PI:0,-.85,1.08);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }else if(pipeRide)drawPipeRide(ox,oy,s,time);
  else if(nap)drawNap(ox,oy,s,time);
  else ellieSprite(px,py,s,time);
  // The water goes in front, so what is under the surface looks wet.
  drawWaterlines(ox,oy,s,reducedMotion?0:time/1000,minX,maxX,minY,maxY);
  if(!pipeRide&&!nap)drawPick(px,py,s);
  if(pickReveal>0){
    ctx.save();
    ctx.globalAlpha=Math.min(1,pickReveal*3);
    drawPickup(px+s*.32,py-s*(reducedMotion?1:1.3-pickReveal*.32),s,time);
    ctx.restore();
  }
  if(!swimming && !pipeRide && world.finds[0]) for(let i=0;i<5;i++){
    const fx=px+s*(.04+i*.14),fy=py-s*((onBike()?.24:.04)+.08*Math.sin(i*Math.PI/4));
    oval(fx,fy,s*.105,s*.105,paints[1+i%3]);
    oval(fx,fy,s*.043,s*.043,'#fff0ad');
  }
  for(const chip of chips){
    const size=s*chip.size*(1-chip.age/.42);
    rect(ox+nearestX(chip.x,camera.x)*s,oy+chip.y*s,size,size,chip.color);
  }
  for(const p of particles){ctx.globalAlpha=p.life/.7;star(ox+p.x*s,oy+p.y*s,4,p.color);}ctx.globalAlpha=1;
  for(let i=0;i<14;i++){const fx=ox+(25+(i*7)%28)*s,fy=oy+(19+(i*3)%14)*s;if(fy<0||fy>screenH)continue;const tx=Math.floor((fx-ox)/s),ty=Math.floor((fy-oy)/s);if(!solid(world.tiles[ty]?.[tx])){ctx.globalAlpha=reducedMotion?.45:.3+Math.sin(time/850+i)*.25;star(fx,fy,2,'#ffe7a3');}}ctx.globalAlpha=1;

  drawExtensions(ox,oy,s);
  if(hover&&drag?.aim && buildingTouch())drawBrushPreview(ox,oy,s);
  else if(hover&&mode!=='look'&&mode!=='hand'&&hover.y>=0&&hover.y<HEIGHT){const x=ox+(hover.x-(mode==='room'?4:0))*s,y=oy+(hover.y-(mode==='room'?2:0))*s,w=mode==='room'?s*9:s,h=mode==='room'?s*6:s;ctx.fillStyle=mode==='dig'?'#f38bca44':'#ffe28a22';ctx.fillRect(x,y,w,h);ctx.strokeStyle=mode==='dig'?'#ff9bd7':'#ffe28a';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);}
  if(feedback){ctx.globalAlpha=feedback.life/.65;ctx.strokeStyle='#ff9fcb';ctx.lineWidth=4;ctx.strokeRect(ox+feedback.x*s+2,oy+feedback.y*s+2,s-4,s-4);ctx.globalAlpha=1;}
  if(world.night){rect(0,0,screenW,screenH,'#24134422');}
  if(drag?.stamping && drag.touch && !drag.cancelStamp)drawStampTarget(ox,oy,s);
  $('clue').hidden=!clueTime||!!chat||rideTarget!=null||!$('toybox').hidden;
  const last=history.at(-1);
  const editable=last && (mode==='draw'?last[0]?.drawing:last.spent||last.used||last.gifts?.length||last.room||last.removed||last.creative);
  $('quick-undo').hidden=!(mode==='draw'||mode==='build'||mode==='room')||!editable||!$('toybox').hidden||(mode!=='draw'&&rideTarget!=null);
  if(activeWorld===world){drawHeartGuide(ox,oy,s,time);if(nap)drawDream(ox,oy,s,time);else{drawWishes(ox,oy,s,time);drawSleepy(ox,oy,s,time);drawGreetings(ox,oy,s);}}
  drawFlyers(ox,oy,s,Math.min(.05,Math.max(0,(time-flyTime)/1000)));flyTime=time;
  showScreen(time);
}
let flyTime=0;
function showScreen(time){
  const cell=Math.max(1,tileSize/32),[x,y]=screenOrigin;
  screen2d.show(cell,((x%cell)+cell)%cell,((y%cell)+cell)%cell,time/1000,glitchPower);
  keepMirror();
}
// Show the story once to everyone, including players with an older saved world.
const storyKey='ding-ding-story';
let storySeen=true;
try{storySeen=!!localStorage.getItem(storyKey);}catch{}
function showWelcome(){
  releaseControls();
  if(activeWorld!==world)startPlay();
  paintCard($('welcome-art'));
  $('welcome-friends').innerHTML=parents.map(faceIcon).join('');
  $('welcome').showModal();
  $('welcome').scrollTop=0;
}
// The picture on the title card: Eleanor, Ding Ding and the deep hole at sunset.
function paintCard(target){
  const art=target.getContext('2d'),W=120,H=52,u=4,ground=40;
  const px=(x,y,w,h,c)=>{art.fillStyle=c;art.fillRect(x*u,y*u,w*u,h*u);};
  const shape=(points,c)=>{art.fillStyle=c;art.beginPath();points.forEach(([x,y],i)=>i?art.lineTo(x*u,y*u):art.moveTo(x*u,y*u));art.closePath();art.fill();};
  const sky=['#7143b3','#ab58c2','#e575ac','#ff9385','#ffb85c','#ffda70'];
  for(let y=0;y<ground;y++)for(let x=0;x<W;x++){
    const v=y/ground*(sky.length-1),n=Math.floor(v);
    px(x,y,1,1,sky[n+(bayer[(y%4)*4+x%4]<(v-n-.2)*26?1:0)]);
  }
  const sun=[[88,3],[97,6],[100,14],[95,22],[86,23],[79,16],[80,7]];
  sun.forEach((a,i)=>shape([[89,13],a,sun[(i+1)%7]],['#fff0a0','#ffe08a','#ffbd68','#ff9a72','#ff9a72','#ffbd68','#ffe08a'][i]));
  for(const [x,y,w] of [[8,8,16],[52,5,13],[104,17,14]]){px(x,y,w,2,'#ffbdac');px(x+3,y-1,w-5,1,'#ffe3bd');px(x+5,y-2,w-10,1,'#fff0ce');}
  for(const [a,top,b,c,d] of [[-6,24,30,'#d988ae','#eba6b8'],[22,20,66,'#d988ae','#eba6b8'],[58,25,96,'#d988ae','#eba6b8'],[84,22,128,'#d988ae','#eba6b8'],[2,31,48,'#a366ae','#b97abb'],[40,29,88,'#a366ae','#b97abb'],[78,31,126,'#a366ae','#b97abb']]){
    const m=(a+b)/2;shape([[a,ground],[m,top],[m+4,ground]],d);shape([[m,top],[b,ground],[m+4,ground]],c);
  }
  // Two tall cypresses.
  for(const [x,top,w] of [[7,9,4],[15,18,3]])for(let i=0;i<6;i++){
    const y=top+(ground-top-2)*i/6,h=(ground-top)/6+3,r=w*(.35+.65*(i+1)/6);
    shape([[x,y],[x-r,y+h],[x,y+h]],'#5fbf8c');shape([[x,y],[x+r,y+h],[x,y+h]],'#1f6a62');
  }
  px(0,ground,W,12,'#6d4a9c');px(0,ground,W,2,'#ff9ccb');px(0,ground+2,W,1,'#c75fa8');
  for(let x=2;x<W;x+=7){px(x,ground+6+x%3,3,1,'#8a64ba');px(x,ground-1,1,1,'#7fdc8f');}
  // The hole, with lights far below.
  shape([[78,ground],[112,ground],[106,H],[84,H]],'#22103f');shape([[82,ground+3],[108,ground+3],[104,H],[87,H]],'#120726');
  for(const [x,y,c] of [[90,47,'#7fe6ff'],[97,45,'#ff8fd0'],[101,49,'#ffe27a'],[94,50,'#a5e3a4']]){px(x,y-1,1,3,c);px(x-1,y,3,1,c);}
  // A string of lanterns.
  const wire=x=>4+Math.sin((x-20)/62*Math.PI)*7;
  for(let x=20;x<=82;x++)px(x,wire(x),1,.6,'#5b2c6e');
  ['#ffad54','#ff4fa8','#3f9dff','#3fe07a','#a560ff','#ffad54'].forEach((c,i)=>{const x=25+i*10.5,y=wire(x);shape([[x,y],[x+2.2,y+3],[x,y+6],[x-2.2,y+3]],c);px(x-.5,y+2.3,1,1.4,'#fffbe0');});
  const paint=(rows,colors,x,y)=>rows.forEach((line,j)=>[...line].forEach((c,i)=>{if(colors[c])px(x+i,y+j,1,1,colors[c]);}));
  paint(elliePixels,ellieInk,54,ground-elliePixels.length+1);
  paint(foxPixels,foxInk,29,ground-foxPixels.length+1);
  const bunny=animalPicture('bunny',0,1);
  art.drawImage(bunny,20*u,(ground-10)*u,10*u,10.5*u);
}
function paintHeroes(target){
  const art=target.getContext('2d');
  art.clearRect(0,0,64,30);
  function paint(rows,colors,x,y){
    rows.forEach((line,j)=>[...line].forEach((c,i)=>{
      if(colors[c]){art.fillStyle=colors[c];art.fillRect(x+i,y+j,1,1);}
    }));
  }
  paint(foxPixels,foxInk,6,13);
  paint(elliePixels,ellieInk,29,1);
  paint(['.pp.pp.','ppppppp','ppppppp','.ppppp.','..ppp..','...p...'],{p:'#ff539e'},49,5);
}
$('story').onclick=()=>{toggleToys(false);showWelcome();};
$('play-now').onclick=()=>{
  $('welcome').close();
  try{localStorage.setItem(storyKey,'seen');}catch{}
  if(!world.hearts)heartGuide=6;
  canvas.focus();
  playPlucks([392,523.25,659.25],.09,.42,.05);
};
// ---- The build world: every toy, no story ----
let exampleNext=0;
function startBuilding(){
  document.body.dataset.build='true';
  $('build-bar').hidden=false;
  showClue('Build anything! Everything is free here.',6);
  const lamp=()=>{const on=String(world.night);if($('build-day').getAttribute('aria-pressed')!==on)$('build-day').setAttribute('aria-pressed',on);};
  $('build-day').onclick=()=>{setNight(!world.night);lamp();};
  $('build-rain').onclick=()=>{rainAsked=weather.raining?0:sceneTime+5000;$('rain').onclick();};
  $('build-example').onclick=showExample;
  $('build-leave').onclick=()=>{save();location.href=location.pathname;};
  lamp();
}
function showExample(){
  const {name,say,blocks}=examples[exampleNext%examples.length];
  releaseControls();toggleToys(false);
  const a=clearSpot(world.tiles,world.built,player.x-4,exampleWide,COTTAGE,WIDTH);
  if(a===null){showClue('No clear ground left. Take something away, or start fresh with the pink arrow.',6);return;}
  exampleNext++;
  finishStroke();
  for(const [x,y,id] of blocks)change(wrapX(a+x),COTTAGE-1+y,id,id!==null);
  finishStroke();
  // One step to the side of it, on the grass, with all of it in view.
  Object.assign(player,{x:wrapX(a-.9),y:COTTAGE-1.7,vx:0,vy:0});
  dingDing=createCompanion(player,world.tiles,litForFox);
  setView('normal');follow=false;
  tileSize=Math.max(18,Math.min(46,screenW/(exampleWide+3)));
  camera.x=nearestX(a+exampleWide/2,player.x);camera.y=COTTAGE-Math.min(4,screenH/tileSize/5);
  scanWaterToys();light=lighting(world.tiles,world.night,sources,powered);markDirty();
  showClue(name+': '+say,7);
  playPlucks([523.25,659.25,783.99],.08,.5,.04);
}
// The fresh-start preview link is consumed once, so refresh resumes play.
if(globalThis.location?.hash==='#fresh'){
  globalThis.history.replaceState(null,'',location.pathname+location.search);
  restartLevel(false,true);
}else if(sandbox)startBuilding();
else if(firstVisit || !storySeen || globalThis.location?.hash==='#welcome')showWelcome();
// The first animation timestamp can predate module initialization on reload.
let previous=null,sceneTime=0;
function frame(now){
  const dt=previous===null?0:Math.max(0,Math.min((now-previous)/1000,.035));
  watchSpeed(previous===null?0:now-previous);
  updateZoom(previous===null?0:Math.max(0,(now-previous)/1000));
  previous=now;
  update(dt);
  updateRainAudio();
  updateMusic();
  updateWaterSound();
  if(mode!=='draw')sceneTime=now;
  draw(sceneTime);
  requestAnimationFrame(frame);
}
resize();
requestAnimationFrame(frame);
hint('Welcome, Eleanor! Pick a treasure, then tap to build.');
globalThis.dingDingReady=true;

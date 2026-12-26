import {WIDTH,wrapX} from './world.js?v=play188';

// The sky above the hill. Its rows are negative, so nothing in the mine moves
// and no save changes size. The islands are always the same and never saved.
export const skyDeck=-14,skyTop=-40;
// Each island: first and last column, and the row she walks on.
export const islands=[
  {id:'dock',from:35,to:47,top:skyDeck},
  {id:'garden',from:57,to:69,top:-19},
  {id:'harp',from:17,to:28,top:-18},
  {id:'peak',from:40,to:44,top:-26}
];
// Bouncy rain clouds between them, two columns wide.
export const puffs=[[50,-15],[54,-17],[31,-15],[46,-17],[49,-20],[46,-23]];
export const skyGems=[[32,-4],[53,-8],[26,-11]];
export const skyStars=[[36,-16],[63,-22],[69,-21],[19,-20],[42,-28]];
export const harp={from:20,to:26,top:-18};
// How many blocks of cloud hang under a column of an island.
export const thick=(isle,x)=>1+Math.min(2,Math.floor(Math.min(x-isle.from,isle.to-x)/2));
// Negative rows are extra properties of the array. They stay out of loops, copies and saves.
export function floatSky(tiles){
  for(let y=skyTop;y<0;y++)Object.defineProperty(tiles,y,{value:Array(WIDTH).fill(null),enumerable:false,configurable:true,writable:true});
  for(const isle of islands)for(let x=isle.from;x<=isle.to;x++)for(let i=0;i<thick(isle,x);i++)tiles[isle.top+i][wrapX(x)]='cloud';
  for(const [x,y] of puffs)for(const d of [0,1])tiles[y][wrapX(x+d)]='puff';
  return tiles;
}
export function skySave(value){
  const pick=(list,n)=>Array.isArray(list)?[...new Set(list.filter(i=>Number.isInteger(i)&&i>=0&&i<n))]:[];
  const gems=pick(value?.gems,skyGems.length);
  return {gems,open:gems.length===skyGems.length,stars:pick(value?.stars,skyStars.length)};
}

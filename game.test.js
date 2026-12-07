import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,layout,deal,geometry,isFree,canPair,hasPair,restore} from './game.js';
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
for(const [level,count] of Object.entries({easy:32,medium:60,hard:96,extra:120,extreme:144})){
 test(level+' has '+count+' tiles and 80 verified winning deals',()=>{
  for(let seed=0;seed<80;seed++){
   const {tiles,solution}=deal(level,rng(seed)), graph=geometry(tiles),live=new Set(tiles.map(t=>t.id)),moves=[];
   assert.equal(tiles.length,count);
   assert.equal(new Set(tiles.map(t=>[t.x,t.y,t.z].join(':'))).size,count);
   assert(hasPair(tiles,graph,live));
   for(const [a,b] of solution){assert(canPair(tiles,graph,live,a,b));live.delete(a);live.delete(b);moves.push([a,b]);}
   assert.equal(live.size,0);
   const faces=tiles.map(t=>t.face);
   assert.equal(restore({level,faces,moves:moves.slice(0,4),ms:500}).live.size,count-8);
   assert.equal(restore({level,faces,moves,ms:1000}).live.size,0);
  }
 });
}
test('higher levels add rows and stacking without widening the mobile board',()=>{
 for(const [key,height,depth] of [['extra',8,4],['extreme',9,5]]){
  const tiles=layout(key);
  assert.equal(LEVELS[key].layers.length,depth);
  assert.equal(1+Math.max(...tiles.map(t=>t.x)),8);
  assert.equal(1+Math.max(...tiles.map(t=>t.y)),height);
  assert(LEVELS[key].layers.every(([w,h])=>(w*h)%2===0));
 }
});
test('cover and two neighbours block; an exposed left or right edge frees a tile',()=>{
 const tiles=[{id:0,x:0,y:0,z:0},{id:1,x:1,y:0,z:0},{id:2,x:2,y:0,z:0},{id:3,x:.5,y:.5,z:1}],g=geometry(tiles);
 const live=new Set([0,1,2,3]);assert(!isFree(g,live,0));assert(!isFree(g,live,1));assert(isFree(g,live,3));assert(isFree(g,live,2));
 live.delete(3);assert(isFree(g,live,0));assert(!isFree(g,live,1));live.delete(2);assert(isFree(g,live,1));
});
test('invalid saved moves and foreign data are rejected',()=>{
 const {tiles,solution}=deal('easy',rng(43)), faces=tiles.map(t=>t.face), base={faces,moves:[],level:'easy',ms:0};
 for(const x of [{...base,level:'bad'},{...base,ms:-1},{...base,faces:faces.slice(1)},{...base,moves:[solution[0],solution[0]]},{...base,moves:[[0,999]]},{...base,moves:[[5,5]]}])assert.equal(restore(x),null);
});

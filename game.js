// Mahjong Solitairen säännöt, jaon rakentaminen ja tallenteen palautus.
// Tiedosto ei piirrä laattoja eikä tunne teemoja. app.js hoitaa näkymät ja syötteen.
// Vaikeustason jokainen [leveys, korkeus] kuvaa yhden laattakerroksen.
export const LEVELS = {
 easy:{name:'Helppo',layers:[[6,4],[4,2]]},
 medium:{name:'Keskitaso',layers:[[8,5],[6,3],[2,1]]},
 hard:{name:'Vaikea',layers:[[8,7],[6,5],[4,2],[2,1]]},
 extra:{name:'Extra vaikea',layers:[[8,8],[6,6],[4,4],[2,2]]},
 extreme:{name:'Älyttömän vaikea',layers:[[8,9],[6,7],[4,5],[2,4],[2,1]]},
};
// Kuva-ID ei ole kuvatiedosto: d = ympyrä, b = bambu, m = merkki;
// loput ovat ilmansuuntia ja lohikäärmeitä. Samaa ID:tä käytetään parituksessa.
export const FACES = [...['d','b','m'].flatMap(s=>Array.from({length:9},(_,i)=>s+(i+1))), 'east','south','west','north','red','green','white'];
// Keskitä jokainen kerros pohjakerrokseen. Laatan tunnus vastaa paikkaa
// taulukossa ja pysyy samana, vaikka laatta poistettaisiin laudalta.
export function layout(level) {
 const layers=LEVELS[level]?.layers;
 if(!layers) throw new RangeError('Tuntematon vaikeustaso');
 const [wide,tall]=layers[0];
 return layers.flatMap(([w,h],z)=>Array.from({length:w*h},(_,i)=>({x:(wide-w)/2+i%w,y:(tall-h)/2+Math.floor(i/w),z})))
  .map((t,id)=>({...t,id}));
}
// Laske kerran, mitkä laatat voivat peittää toisia tai olla niiden sivuilla.
// Naapuruus ei muutu pelin edetessä; vain jäljellä olevien ID:iden joukko muuttuu.
export function geometry(tiles) {
 return tiles.map(a=>{
  const above=[],left=[],right=[];
  for(const b of tiles){
   if(b.id===a.id||Math.abs(a.y-b.y)>=1) continue;
   if(b.z>a.z && Math.abs(a.x-b.x)<1) above.push(b.id);
   else if(b.z===a.z && b.x===a.x-1) left.push(b.id);
   else if(b.z===a.z && b.x===a.x+1) right.push(b.id);
  }
  return {above,left,right};
 });
}
// Vapaa laatta on laudalla, sen päällä ei ole mitään ja ainakin toinen sivu
// on auki. Pari edellyttää kahta eri vapaata laattaa samalla kuva-ID:llä.
export function isFree(graph,live,id){
 const g=graph[id]; return !!(g&&live.has(id)&&!g.above.some(n=>live.has(n))&&
   (!g.left.some(n=>live.has(n))||!g.right.some(n=>live.has(n))));
}
export function canPair(tiles,graph,live,a,b){
 return a!==b&&isFree(graph,live,a)&&isFree(graph,live,b)&&tiles[a].face===tiles[b].face;
}
// Tarvitaanko käyttäjälle peruutusvinkki? Yksi kierros vapaiden laattojen
// yli riittää löytämään toistuvan kuva-ID:n; kaikkia pareja ei tarvitse vertailla.
export function hasPair(tiles,graph,live){
 const faces=new Set();
 for(const id of live) if(isFree(graph,live,id)){
  if(faces.has(tiles[id].face))return true;
  faces.add(tiles[id].face);
 }
 return false;
}
function shuffle(a,rng){
 const copy=[...a];
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}
// Rakenna varmasti ratkottava aloitus: simuloi laillinen poistopolku ylhäältä
// alas ja anna kullekin poistetulle parille sama kuva. Tämä takaa yhden
// ratkaisupolun, mutta pelaajan muut valinnat voivat silti johtaa umpikujaan.
export function deal(level,rng=Math.random){
 const tiles=layout(level), graph=geometry(tiles), live=new Set(tiles.map(t=>t.id)), solution=[];
 const pool=shuffle(FACES,rng), faces=shuffle(Array.from({length:tiles.length/2},(_,i)=>pool[i%pool.length]),rng);
 // Every layer starts with an even number. Pair free ends on the highest layer,
 // then assign a matching face to both positions. Replaying the trace solves the board.
 for(let z=LEVELS[level].layers.length-1;z>=0;z--){
  const ids=tiles.filter(t=>t.z===z).map(t=>t.id);
  while(ids.some(id=>live.has(id))){
   const [a,b]=shuffle(ids.filter(id=>isFree(graph,live,id)),rng);
   if(b===undefined)throw new Error('Jako ei ole ratkottavissa');
   tiles[a].face=tiles[b].face=faces[solution.length];
   solution.push([a,b]); live.delete(a); live.delete(b);
  }
 }
 return {tiles,solution};
}
// Tallenne ei sisällä piirtoa eikä vapaiden laattojen joukkoa. Rakenna ne
// uudelleen vaikeustasosta ja kuva-ID:istä; toista siirrot sääntöjen läpi.
// Virheellinen tallenne palauttaa null.
export function restore(record){
 if(!record||!Object.hasOwn(LEVELS,record.level)||!Array.isArray(record.faces)||!Array.isArray(record.moves)||
    !Number.isFinite(record.ms)||record.ms<0) return null;
 const positions=layout(record.level);
 if(record.faces.length!==positions.length||!record.faces.every(f=>FACES.includes(f)))return null;
 const tiles=positions.map((t,i)=>({...t,face:record.faces[i]}));
 const graph=geometry(tiles), live=new Set(tiles.map(t=>t.id));
 for(const move of record.moves){
  if(!Array.isArray(move)||move.length!==2||!move.every(Number.isInteger)||
     !canPair(tiles,graph,live,...move))return null;
  move.forEach(id=>live.delete(id));
 }
 return {level:record.level,tiles,graph,live,moves:record.moves.map(x=>[...x]),ms:record.ms};
}

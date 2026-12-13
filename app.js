// Mahjongin käyttöliittymä: game.js päättää säännöt, tämä tiedosto näyttää
// laudan, käsittelee syötteet ja tallentaa ajan, siirrot sekä ennätykset.
import {LEVELS,deal,restore,isFree,canPair,hasPair} from './game.js';
const $=id=>document.getElementById(id);
const home=$('home'),game=$('game'),board=$('board'),level=$('level'),theme=$('theme'),status=$('status');
for (const [id, info] of Object.entries(LEVELS)) {
 const option=document.createElement('option');
 option.value=id;
 option.textContent=info.name+' · '+info.layers.reduce((n,[w,h])=>n+w*h,0)+' laattaa';
 level.append(option);
}
// Laattojen materiaalit vaihtavat vain ulkoasua CSS:n kautta. Kuvioiden
// tunnukset ja parit pysyvät samoina. Materiaali valitaan aloitusnäkymässä.
const tileSets={classic:'Klassinen norsunluusävy',bamboo:'Bambu',celluloid:'Selluloidi'};
const tileSelect=$('tile-set');
const saveKey='mahjong-fi-v1',themeKey='mahjong-theme',tileKey='mahjong-tiles',system=matchMedia('(prefers-color-scheme: dark)');
function get(key){try{return localStorage.getItem(key)}catch{return null}}
function put(key,value){try{localStorage.setItem(key,value)}catch{}}
let choice=get(themeKey);
// Vanha Posliini-valinta siirtyy viileään Selluloidiin. Muille poistuneille
// tyyleille käytetään klassista, eikä tallennettua peliä tarvitse muuttaa.
const savedTileSet=get(tileKey);
const storedTileSet=savedTileSet==='porcelain'?'celluloid':savedTileSet;
let tileSet=Object.hasOwn(tileSets,storedTileSet)?storedTileSet:'classic';
document.documentElement.dataset.tileSet=tileSet;
for (const [id,label] of Object.entries(tileSets)) {
 const option=document.createElement('option');
 option.value=id;
 option.textContent=label;
 tileSelect.append(option);
}
tileSelect.value=tileSet;
tileSelect.addEventListener('change',()=>{
 if(showing||!Object.hasOwn(tileSets,tileSelect.value))return;
 tileSet=tileSelect.value;
 put(tileKey,tileSet);
 document.documentElement.dataset.tileSet=tileSet;
 renderPreview();
});
function renderTheme(){
 const dark=choice==='dark'||(choice!=='light'&&system.matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.querySelector('meta[name=theme-color]').content=dark?'#171918':'#f4efe4';
 theme.setAttribute('aria-pressed',String(dark));
}
theme.onclick=()=>{choice=theme.getAttribute('aria-pressed')==='true'?'light':'dark';put(themeKey,choice);renderTheme()};
system.addEventListener('change',renderTheme);renderTheme();

// current sisältää pelin säännöistä palautetun tilan, wins tasokohtaiset
// ennätykset ja selected sen yksittäisen laatan, jota pelaaja on napauttanut.
let current=null, wins={}, selected=null, startAt=null, showing=false, returnTimer=null;
try{
 const saved=JSON.parse(get(saveKey));
 if(saved){
  current=restore(saved.game);
  for(const name of Object.keys(LEVELS)){
   const r=saved.wins?.[name];
   if(r&&Number.isInteger(r.count)&&r.count>0&&Number.isFinite(r.best)&&r.best>=0)wins[name]={count:r.count,best:r.best};
  }
 }
}catch{}
if(current)level.value=current.level;
// Laske aika kertyneestä ajasta ja nykyisestä jaksosta. Jakso keskeytetään
// aloitusnäkymään palattaessa tai sivun jäädessä taustalle.
function elapsed(){return current?current.ms+(startAt===null?0:Math.max(0,performance.now()-startAt)):0}
const fmt=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function clock(){$('timer').textContent=fmt(elapsed())}
function pause(){if(current)current.ms=elapsed();startAt=null;clock()}
function resume(){if(current?.live.size&&showing&&!document.hidden&&startAt===null)startAt=performance.now();clock()}
// Tallenna laudan kuva-ID:t ja siirtohistoria, älä itse HTML-lautaa.
// Seuraavalla kerralla game.js toistaa lailliset siirrot tallenteesta.
function save(){
 const g=current&&{level:current.level,faces:current.tiles.map(t=>t.face),moves:current.moves,ms:Math.floor(elapsed())};
 put(saveKey,JSON.stringify({game:g,wins}));
}
function message(text='',kind=''){status.textContent=text;status.dataset.kind=kind}
const canContinue=()=>!!current?.live.size;
function homeInfo(){
 $('continue').hidden=!canContinue();
 if(canContinue())$('continue').textContent='Jatka peliä · '+LEVELS[current.level].name;
 const r=wins[level.value];
 $('records').textContent=r?'Ratkaistu '+r.count+' · Paras aika '+fmt(r.best):'Tällä tasolla ei vielä ratkaistuja pelejä.';
}
function showHome(){
 if(returnTimer!==null){clearTimeout(returnTimer);returnTimer=null}
 pause();showing=false;selected=null;home.hidden=false;game.hidden=true;$('confirm').hidden=true;save();homeInfo();$('new').focus();
}
const pieces=new Map();
const points={
 1:[[20,25]],2:[[13,16],[27,34]],3:[[12,13],[20,25],[28,37]],
 4:[[12,15],[28,15],[12,35],[28,35]],5:[[12,14],[28,14],[20,25],[12,36],[28,36]],
 6:[[12,12],[28,12],[12,25],[28,25],[12,38],[28,38]],
 7:[[10,13],[20,13],[30,13],[12,26],[28,26],[12,39],[28,39]],
 8:[[11,10],[29,10],[11,20],[29,20],[11,30],[29,30],[11,40],[29,40]],
 9:[[9,13],[20,13],[31,13],[9,25],[20,25],[31,25],[9,37],[20,37],[31,37]]
};
const honors={east:['東','Itä','#195849','I'],south:['南','Etelä','#195849','E'],west:['西','Länsi','#195849','L'],north:['北','Pohjoinen','#195849','P'],red:['中','Punainen lohikäärme','#a52e38',''],green:['發','Vihreä lohikäärme','#1a684c',''],white:['','Valkoinen lohikäärme','#27397e','']};
// Muunna pelimoottorin kuva-ID SVG-kuvioksi ja suomenkieliseksi nimeksi.
// Ruudunlukija käyttää nimeä; myös aloitusnäkymän esikatselu hyödyntää SVG:tä.
// Uusissa materiaaleissa merkki piirretään selkeällä, vähävärisellä paletilla.
// Ykkösbambun lintu on perinteinen poikkeus; molemmilla sarjoilla on oma siluetti.
const inkFor={
 bamboo:{dark:'#252a21',red:'#852d28',leaf:'#305442',blue:'#294f56'},
 celluloid:{dark:'#202a2d',red:'#982e34',leaf:'#294e4e',blue:'#344d66'}
};
const chineseDigits='〇一二三四五六七八九';
const bird={
 bamboo:'<path d="M5 38c7-4 17-3 29-8M20 35l-2 9m2-9 5 7" fill="none" stroke="LEAF" stroke-width="2.2" stroke-linecap="round"/><path d="M10 15l4-2c2-6 7-8 12-4 3 2 3 4 2 7 6 5 8 10 5 13-6 8-20 2-17-10l-6-4z" fill="LEAF" stroke="DARK" stroke-width="1"/><path d="M15 13c4-5 8-7 12-3l1 3-9 2z" fill="RED"/><path d="M22 20c4-1 8 4 9 8-5 3-10 0-12-5m9 6 7 6-3 1-7-6" fill="RED" stroke="DARK" stroke-width="1.25" stroke-linejoin="round"/><circle cx="18" cy="14" r="1.55" fill="#faf2d9"/><circle cx="18" cy="14" r=".7" fill="DARK"/>',
 celluloid:'<path d="M23 27C25 12 33 8 36 11c0 3-2 7-5 11 4-5 7-5 7-2 0 5-6 11-13 13 6-3 11-1 8 2-2 3-8 6-14 3" fill="none" stroke="LEAF" stroke-width="2.6" stroke-linecap="round"/><path d="M5 19l5-3c0-3 2-6 6-6 5 0 7 4 6 7-1 4-5 5-4 8 3 0 4-2 7-3 3 6-1 13-7 14-8 0-12-6-7-14z" fill="DARK"/><path d="M11 12l1-6m3 4 3-5m-2 30-4 7m7-8 3 7" fill="none" stroke="RED" stroke-width="1.9" stroke-linecap="round"/><path d="M16 28q4 4 8-2" fill="none" stroke="RED" stroke-width="2.2" stroke-linecap="round"/><circle cx="14" cy="16" r="1.4" fill="#fff3dc"/>'
};
function icon(face){
 const n=Number(face[1]),s=face[0],ink=inkFor[tileSet];let art='',label='';
 if(s==='d'&&n){
  label='Ympyrät '+n;
  art=points[n].map(([x,y],i)=>{
   const c=ink?(n===1||n%2===1&&i===Math.floor(n/2)?ink.red:ink.blue):i%3===0?'#ab3036':i%3===1?'#253d78':'#21654f';
   const r=n===1?10:4.1;
   return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="2.1"/>'+
    (ink?'<circle cx="'+x+'" cy="'+y+'" r="'+(r*.48)+'" fill="none" stroke="'+ink.dark+'" stroke-width="1.1"/>':'<circle cx="'+x+'" cy="'+y+'" r="'+(r/2.5)+'" fill="'+c+'"/>');
  }).join('');
 }else if(s==='b'&&n){
  label='Bambut '+n;
  if(n===1&&ink){
   art=bird[tileSet].replaceAll('LEAF',ink.leaf).replaceAll('RED',ink.red).replaceAll('DARK',ink.dark);
  }else if(ink){
   // Bambuvarsien määrä säilyy, vaikka lovet ja värien painotus vaihtuvat.
   const stems=points[n].map(([x,y])=>[x,y]);
   if(n===2){stems[0]=[13,25];stems[1]=[27,25]}
   if(n===3){stems[0]=[20,14];stems[1]=[12,34];stems[2]=[28,34]}
   const long=n<=2?8:n<=5?5.5:3.3;
   art=stems.map(([x,y],i)=>{
    const c=n%2===1&&i===Math.floor(n/2)?ink.red:ink.leaf;
    return '<path d="M'+x+' '+(y-long)+'v'+(long*2)+'m-2.6 '+(-long)+'h5.2" fill="none" stroke="'+c+'" stroke-linecap="round" stroke-width="'+(tileSet==='bamboo'?2.9:2.5)+'"/>';
   }).join('');
  }else{
  art=points[n].map(([x,y],i)=>'<path d="M'+x+' '+(y-5)+'v10 m-2 -6h4 m-4 3h4" fill="none" stroke="'+(i%3===0?'#9e4039':'#21654f')+'" stroke-linecap="round" stroke-width="2"/>').join('');
  }
 }else if(s==='m'&&n){
  label='Merkit '+n;
  if(ink){
   art='<text x="20" y="21" text-anchor="middle" fill="'+ink.dark+'" font-family="serif" font-size="21" font-weight="800">'+chineseDigits[n]+'</text>'+
    '<text x="20" y="43" text-anchor="middle" fill="'+ink.red+'" font-family="serif" font-size="22" font-weight="800">萬</text>';
  }else{
  art='<text x="20" y="23" text-anchor="middle" fill="#222b24" font-size="24" font-weight="800">'+n+'</text><text x="20" y="43" text-anchor="middle" fill="#9e3037" font-size="18" font-weight="700">萬</text>';
  }
 }else{
  const [char,name,classicInk,small]=honors[face];label=name;
  const c=ink?(face==='red'?ink.red:face==='white'?ink.blue:ink.leaf):classicInk;
  art=char?'<text x="20" y="'+(small?31:35)+'" text-anchor="middle" fill="'+c+'" font-size="27" font-weight="800">'+char+'</text>'+
    (small?'<text x="20" y="44" text-anchor="middle" fill="'+c+'" font-size="11" font-weight="800">'+small+'</text>':''):
    '<rect x="7" y="9" width="26" height="32" rx="4" fill="none" stroke="'+c+'" stroke-width="2.5"/><path d="M9 17v-6h6 m10 28h6v-6" fill="none" stroke="'+c+'" stroke-width="2"/>';
 }
 return {label,svg:'<svg viewBox="0 0 40 50" aria-hidden="true">'+art+'</svg>'};
}
// Esikatselussa näkyy yksi ympyrälaatta, lintu ja lohikäärme.
// Laudalla ja esikatselussa käytetään aina samaa piirtotapaa.
function renderPreview(){
 const preview=$('tile-material-preview');
 preview.replaceChildren();
 for(const face of ['d3','b1','red']){
  const sample=document.createElement('span');
  sample.className='tile-sample';
  sample.innerHTML=icon(face).svg;
  preview.append(sample);
 }
}
renderPreview();
// Luo jokaiselle laatalle nappi. Kerros vaikuttaa pieneen sivu- ja
// pystysiirtymään sekä siihen, mitä piirretään päälle. Säännöt pysyvät game.js:ssä.
function openGame(){
 selected=null;showing=true;game.hidden=false;home.hidden=true;$('confirm').hidden=true;
 $('active').textContent=LEVELS[current.level].name;
 board.replaceChildren();pieces.clear();
 const [cols,rows]=LEVELS[current.level].layers[0];
 const depth=LEVELS[current.level].layers.length-1;
 const px=3, py=4+depth*2.7;
 const w=cols*46+6+depth*2.3,h=rows*55+py+2;
 board.style.setProperty('--ratio',w+' / '+h);
 board.style.setProperty('--natural-width',w*1.47+'px');
 for(const t of current.tiles){
  const button=document.createElement('button');button.type='button';button.className='tile';
  button.style.left=(px+t.x*46+t.z*2.3)/w*100+'%';
  button.style.top=(py+t.y*55-t.z*2.7)/h*100+'%';
  button.style.width=45/w*100+'%';button.style.height=54/h*100+'%';button.style.zIndex=String(1+t.z);
  const design=icon(t.face);button.innerHTML=design.svg;
  button.setAttribute('aria-label',design.label);
  button.onclick=()=>pick(t.id);pieces.set(t.id,button);board.append(button);
 }
 update();resume();$('back').focus();
}
// Päivitä olemassa olevien nappien näkyvyys, vapautuminen, valinta ja
// näppäimistökohdistus. Vapaiden parien loppuessa siirron voi vielä perua.
function update(prefix=''){
 for(const [id,p] of pieces){
  p.hidden=!current.live.has(id);const free=isFree(current.graph,current.live,id);
  p.setAttribute('aria-disabled',String(!free));
  p.setAttribute('aria-pressed',String(selected===id));p.tabIndex=free?0:-1;
 }
 $('remain').textContent='Laattoja '+current.live.size;
 $('undo').disabled=!current.moves.length||!current.live.size;
 if(!current.live.size)return;
 if(!hasPair(current.tiles,current.graph,current.live))message('Vapaita pareja ei ole. Peru viimeisin pari ja kokeile toista valintaa.');
 else message(prefix||'Valitse kaksi samanlaista vapaata laattaa.');
}
function begin(){
 pause();const chosen=level.value, {tiles}=deal(chosen);
 current=restore({level:chosen,faces:tiles.map(t=>t.face),moves:[],ms:0});openGame();save();
}
// Ensimmäinen napautus valitsee vapaan laatan, toinen joko poistaa parin
// tai vaihtaa valintaa. Tallenna poistettu pari, jotta peruutus voi palauttaa sen.
function pick(id){
 if(!showing||!current.live.size)return;
 if(!isFree(current.graph,current.live,id)){message('Laatta ei ole vapaa.');return}
 if(selected===id){selected=null;update();return}
 if(selected===null){selected=id;update('Valitse samanlainen vapaa laatta.');return}
 if(!canPair(current.tiles,current.graph,current.live,selected,id)){
  selected=id;update('Laatat eivät olleet pari. Valitse samanlainen vapaa laatta.');return;
 }
 const removed=[selected,id];removed.forEach(n=>current.live.delete(n));current.moves.push(removed);selected=null;
 update('Pari poistettu.');
 if(current.live.size){
  save();
  const next=[...pieces.values()].find(p=>!p.hidden&&p.tabIndex===0);(next||$('undo')).focus({preventScroll:true});
  return;
 }
 pause();const r=wins[current.level]??{count:0,best:Infinity};
 wins[current.level]={count:r.count+1,best:Math.min(r.best,current.ms)};save();
 message('Läpäisit tason '+LEVELS[current.level].name+'! Aika '+fmt(current.ms)+'.','won');
 returnTimer=setTimeout(()=>{if(showing&&!current.live.size)showHome()},3000);
}
// Peruutus koskee viimeisintä poistettua paria, ei aikaa tai koko peliä.
$('undo').onclick=()=>{
 if(!showing||!current.live.size||!current.moves.length)return;
 current.moves.pop().forEach(n=>current.live.add(n));selected=null;update('Viimeisin pari palautettiin.');save();
};
$('new').onclick=()=>{if(canContinue()){$('confirm').hidden=false;$('replace').focus()}else begin()};
$('replace').onclick=begin;$('cancel').onclick=()=>{$('confirm').hidden=true;$('new').focus()};
$('continue').onclick=()=>{if(canContinue())openGame()};$('back').onclick=showHome;
level.addEventListener('change',homeInfo);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();save()}else resume()});
window.addEventListener('pagehide',()=>{pause();save()});window.addEventListener('pageshow',resume);
setInterval(clock,500);homeInfo();

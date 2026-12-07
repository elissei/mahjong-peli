import {LEVELS,deal,restore,isFree,canPair,hasPair} from './game.js';
const $=id=>document.getElementById(id);
const home=$('home'),game=$('game'),board=$('board'),level=$('level'),theme=$('theme'),status=$('status');
for (const [id, info] of Object.entries(LEVELS)) {
 const option=document.createElement('option');
 option.value=id;
 option.textContent=info.name+' · '+info.layers.reduce((n,[w,h])=>n+w*h,0)+' laattaa';
 level.append(option);
}
const tileSets={classic:'Klassiset',shapes:'Kuviot',letters:'Kirjaimet'};
const tileSetControls=[$('tile-set'),$('game-tile-set')];
const saveKey='mahjong-fi-v1',themeKey='mahjong-theme',tileKey='mahjong-tiles',system=matchMedia('(prefers-color-scheme: dark)');
function get(key){try{return localStorage.getItem(key)}catch{return null}}
function put(key,value){try{localStorage.setItem(key,value)}catch{}}
let choice=get(themeKey),tileSet=get(tileKey);
if(!Object.hasOwn(tileSets,tileSet))tileSet='classic';
for (const control of tileSetControls) {
 for (const [id,label] of Object.entries(tileSets)) {
  const option=document.createElement('option');
  option.value=id;
  option.textContent=label;
  control.append(option);
 }
 control.value=tileSet;
 control.addEventListener('change',()=>{
  if(!Object.hasOwn(tileSets,control.value))return;
  tileSet=control.value;
  put(tileKey,tileSet);
  for(const select of tileSetControls) select.value=tileSet;
  if(current) for(const [id,p] of pieces) p.innerHTML=icon(current.tiles[id].face).svg;
 });
}
function renderTheme(){
 const dark=choice==='dark'||(choice!=='light'&&system.matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.querySelector('meta[name=theme-color]').content=dark?'#171918':'#f4efe4';
 theme.setAttribute('aria-pressed',String(dark));
}
theme.onclick=()=>{choice=theme.getAttribute('aria-pressed')==='true'?'light':'dark';put(themeKey,choice);renderTheme()};
system.addEventListener('change',renderTheme);renderTheme();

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
function elapsed(){return current?current.ms+(startAt===null?0:Math.max(0,performance.now()-startAt)):0}
const fmt=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function clock(){$('timer').textContent=fmt(elapsed())}
function pause(){if(current)current.ms=elapsed();startAt=null;clock()}
function resume(){if(current?.live.size&&showing&&!document.hidden&&startAt===null)startAt=performance.now();clock()}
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
const honorShape={
 east:'M20 6 35 21 20 36 5 21Z',south:'M7 8h26v26H7Z',west:'M20 6 35 34H5Z',
 north:'M12 7h16l8 14-8 14H12L4 21Z',red:'M20 6 24 16 35 16 26 23 30 35 20 28 10 35 14 23 5 16 16 16Z',
 green:'M20 6v30M5 21h30M10 11l20 20m0-20L10 31',white:'M20 6a15 15 0 1 0 0 30 15 15 0 0 0 0-30ZM20 15a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z'
};
const honorCode={east:'IT',south:'ET',west:'LÄ',north:'PO',red:'PU',green:'VI',white:'VA'};
const suitCode={d:'Y',b:'B',m:'M'}, suitInk={d:'#3f5261',b:'#395147',m:'#684d40'};
function altArt(face,n,s){
 const ink=n?suitInk[s]:'#45494e';
 if(tileSet==='letters'){
  const code=n?suitCode[s]+n:honorCode[face];
  return '<text x="20" y="33" text-anchor="middle" fill="'+ink+'" font-family="system-ui,sans-serif" font-size="24" font-weight="800">'+code+'</text>';
 }
 if(!n)return '<path d="'+honorShape[face]+'" transform="translate(0 4)" fill="none" stroke="'+ink+'" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>';
 const marker={d:'M20 30a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z',b:'M15 31h10v10H15Z',m:'M20 30l7 6-7 6-7-6Z'}[s];
 return '<text x="20" y="27" text-anchor="middle" fill="'+ink+'" font-family="system-ui,sans-serif" font-size="25" font-weight="800">'+n+'</text><path d="'+marker+'" fill="none" stroke="'+ink+'" stroke-width="2.5"/>';
}
function icon(face){
 const n=Number(face[1]),s=face[0];let art='',label='';
 if(s==='d'&&n){
  label='Ympyrät '+n;
  art=points[n].map(([x,y],i)=>{const c=i%3===0?'#ab3036':i%3===1?'#253d78':'#21654f';const r=n===1?10:4.1;return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="2.1"/><circle cx="'+x+'" cy="'+y+'" r="'+(r/2.5)+'" fill="'+c+'"/>'}).join('');
 }else if(s==='b'&&n){
  label='Bambut '+n;
  art=points[n].map(([x,y],i)=>'<path d="M'+x+' '+(y-5)+'v10 m-2 -6h4 m-4 3h4" fill="none" stroke="'+(i%3===0?'#9e4039':'#21654f')+'" stroke-linecap="round" stroke-width="2"/>').join('');
 }else if(s==='m'&&n){
  label='Merkit '+n;
  art='<text x="20" y="23" text-anchor="middle" fill="#222b24" font-size="24" font-weight="800">'+n+'</text><text x="20" y="43" text-anchor="middle" fill="#9e3037" font-size="18" font-weight="700">萬</text>';
 }else{
  const [char,name,c,small]=honors[face];label=name;
  art=char?'<text x="20" y="'+(small?31:35)+'" text-anchor="middle" fill="'+c+'" font-size="27" font-weight="800">'+char+'</text>'+
    (small?'<text x="20" y="44" text-anchor="middle" fill="'+c+'" font-size="11" font-weight="800">'+small+'</text>':''):
    '<rect x="7" y="9" width="26" height="32" rx="4" fill="none" stroke="'+c+'" stroke-width="2.5"/><path d="M9 17v-6h6 m10 28h6v-6" fill="none" stroke="'+c+'" stroke-width="2"/>';
 }
 if(tileSet!=='classic')art=altArt(face,n,s);
 return {label,svg:'<svg viewBox="0 0 40 50" aria-hidden="true">'+art+'</svg>'};
}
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

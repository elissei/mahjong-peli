import test from 'node:test';
import assert from 'node:assert/strict';
import {deal} from './game.js';
test('pair, undo, resume, wins, theme and return',async()=>{
 class Node {
  constructor(){this.children=[];this.dataset={};this.style={setProperty(){}};this.attrs=new Map();this.events=new Map();}
  replaceChildren(){this.children=[]} append(x){this.children.push(x)} focus(){}
  setAttribute(k,v){this.attrs.set(k,v)} getAttribute(k){return this.attrs.get(k)} addEventListener(k,v){this.events.set(k,v)}
 }
 const {tiles,solution}=deal('easy',()=>.4);
 const els=new Map('home game title board level theme status timer continue records new confirm back undo remain active replace cancel tile-set tile-material-preview'.split(' ').map(k=>[k,new Node()]));
 const elsGet=k=>els.get(k),saved=new Map(), html=new Node();
 saved.set('mahjong-fi-v1',JSON.stringify({game:{level:'easy',faces:tiles.map(t=>t.face),moves:[],ms:7000}}));
 let time=0, finish=null;const events=new Map();
 globalThis.document={documentElement:html,querySelector:()=>new Node(),getElementById:elsGet,createElement:()=>new Node(),addEventListener:(k,v)=>events.set(k,v),hidden:false};
 globalThis.window={addEventListener(){}};
 globalThis.localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
 globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
 Object.defineProperty(globalThis,'performance',{value:{now:()=>time},configurable:true});
 globalThis.setInterval=()=>{};
 globalThis.setTimeout=(fn,ms)=>{assert.equal(ms,3000);finish=fn;return 1};
 globalThis.clearTimeout=()=>{finish=null};
 saved.set('mahjong-tiles','shapes');
 await import('./app.js');
 assert.equal(html.dataset.tileSet,'classic');
 assert.equal(elsGet('tile-material-preview').children.length,3);
 const controller=elsGet('tile-set');
 const classicPreview=elsGet('tile-material-preview').children[1].innerHTML;
 assert.deepEqual(controller.children.map(x=>x.value),['classic','bamboo','celluloid']);
 controller.value='celluloid';controller.events.get('change')();
 assert.equal(saved.get('mahjong-tiles'),'celluloid');
 assert.equal(html.dataset.tileSet,'celluloid');
 const celluloidBird=elsGet('tile-material-preview').children[1].innerHTML;
 assert.notEqual(classicPreview,celluloidBird);
 assert.equal(elsGet('continue').hidden,false);
 elsGet('theme').onclick();assert.equal(html.dataset.theme,'dark');
 assert.equal(saved.get('mahjong-theme'),'dark');
 elsGet('continue').onclick();assert.equal(elsGet('home').hidden,true);
 const pair=([a,b])=>{elsGet('board').children[a].onclick();elsGet('board').children[b].onclick()};
 const button=elsGet('board').children[solution[0][0]];
 const traditional=button.innerHTML;button.onclick();
 controller.value='bamboo';controller.events.get('change')();
 assert.equal(html.dataset.tileSet,'celluloid');
 assert.equal(button.innerHTML,traditional);
 assert.equal(button.getAttribute('aria-pressed'),'true');
 elsGet('board').children[solution[0][1]].onclick();assert.equal(elsGet('remain').textContent,'Laattoja 30');
 elsGet('undo').onclick();assert.equal(elsGet('remain').textContent,'Laattoja 32');
 pair(solution[0]);time=3000;
 elsGet('back').onclick();assert.equal(JSON.parse(saved.get('mahjong-fi-v1')).game.ms,10000);
 controller.value='bamboo';controller.events.get('change')();
 assert.equal(html.dataset.tileSet,'bamboo');
 assert.equal(saved.get('mahjong-tiles'),'bamboo');
 const bambooBird=elsGet('tile-material-preview').children[1].innerHTML;
 assert.notEqual(bambooBird,celluloidBird);
 assert.notEqual(bambooBird,classicPreview);
 elsGet('continue').onclick();assert.equal(elsGet('remain').textContent,'Laattoja 30');
 assert.equal(elsGet('board').children[solution[0][0]].getAttribute('aria-label'),button.getAttribute('aria-label'));
 assert.equal(elsGet('timer').textContent,'00:10');
 solution.slice(1).forEach(pair);
 assert.equal(elsGet('status').textContent,'Läpäisit tason Helppo! Aika 00:10.');
 finish();assert.equal(elsGet('game').hidden,true);assert.equal(elsGet('continue').hidden,true);
 assert.match(elsGet('records').textContent,/Ratkaistu 1/);
});

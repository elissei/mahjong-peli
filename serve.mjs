import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const files={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/game.js':'game.js','/style.css':'style.css'};
const types={html:'text/html',js:'text/javascript',css:'text/css'};
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(!Object.hasOwn(files,path)){res.writeHead(404).end();return}
 try{const file=files[path];res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]+'; charset=utf-8'});res.end(await readFile(new URL(file,import.meta.url)))}
 catch{res.writeHead(500).end()}
}).listen(Number(process.env.PORT)||3010,'127.0.0.1',()=>console.log('Mahjong: http://127.0.0.1:'+(process.env.PORT||3010)));

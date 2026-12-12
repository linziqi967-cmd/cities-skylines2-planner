import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {dirname,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../portal');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.json':'application/json; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 try{
  const url=new URL(req.url,'http://127.0.0.1:8767');
  if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({plugin:'cities-skylines2-planner',readOnly:true}));return;}
  const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!path.startsWith(root+sep)||!types[extname(path)]){res.writeHead(403);res.end('Forbidden');return;}
  const info=await stat(path);if(!info.isFile())throw Error('not a file');
  res.writeHead(200,{'Content-Type':types[extname(path)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:await readFile(path));
 }catch{res.writeHead(404);res.end('Not found');}
});
server.listen(8767,'127.0.0.1',()=>console.log('CS2 planning board: http://127.0.0.1:8767'));
server.on('error',e=>{console.error(e.message);process.exitCode=1;});

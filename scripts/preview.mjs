import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicFiles } from './build.mjs';
const root=join(dirname(fileURLToPath(import.meta.url)),'..','dist');
const types={woff2:'font/woff2',txt:'text/plain',html:'text/html; charset=utf-8',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8',json:'application/json; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 const path=req.url==='/'?'index.html':req.url.slice(1);
 if(!['GET','HEAD'].includes(req.method)||!publicFiles.includes(path)){res.writeHead(404);res.end('Not found');return;}
 try{const data=await readFile(join(root,path));res.writeHead(200,{'Content-Type':types[path.split('.').at(-1)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data);}catch{res.writeHead(404);res.end('Run npm run build first');}
});
server.listen(4173,'127.0.0.1',()=>console.log('Static preview: http://127.0.0.1:4173'));

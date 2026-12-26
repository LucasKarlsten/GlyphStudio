import { publicFiles } from './build.mjs';
import http from 'node:http';
import { readFile, mkdir, open, realpath } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportBash } from '../src/exporters/bash.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=join(root,'exports');
const port=5173, host='127.0.0.1';
const hosts=new Set(['127.0.0.1:5173','localhost:5173']);
const types={'.woff2':'font/woff2','.txt':'text/plain','.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.json':'application/json; charset=utf-8'};
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
export async function saveExport(project,alignment,directory=output){
  const script=exportBash(project,alignment);
  await mkdir(directory,{recursive:true,mode:0o700});
  if(await realpath(directory)!==resolve(directory))throw Error('Export directory must not be a symlink');
  for(let n=0;n<10000;n++){
    const name=n?'banner-'+n+'.sh':'banner.sh',path=join(directory,name);
    let file;
    try{file=await open(path,'wx',0o700);}catch(e){if(e.code==='EEXIST')continue;throw e;}
    try{await file.writeFile(script,'utf8');}finally{await file.close();}
    return path;
  }
  throw Error('Export directory is full');
}
export function createServer(){
 return http.createServer(async(req,res)=>{
  if(!hosts.has(req.headers.host))return json(res,403,{error:'Invalid host'});
  if(req.method==='GET'&&req.url==='/api/capabilities')return json(res,200,{localExport:true});
  if(req.method==='POST'&&req.url==='/api/export'){
   if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return json(res,403,{error:'Invalid origin or content type'});
   try{
    let size=0;const chunks=[];
    for await(const chunk of req){size+=chunk.length;if(size>2_000_000){json(res,413,{error:'Project too large'});return;}chunks.push(chunk);}
    const {project,alignment}=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(!['left','center','right'].includes(alignment))throw Error('Invalid alignment');
    const path=await saveExport(project,alignment);return json(res,201,{path});
   }catch(e){return json(res,400,{error:'Export failed: '+e.message});}
  }
  if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});
  const path=req.url==='/'?'index.html':req.url.slice(1);
  if(!publicFiles.includes(path))return json(res,404,{error:'Not found'});
  try{const absolute=join(root,path);if(await realpath(absolute)!==absolute)return json(res,403,{error:'Invalid path'});const data=await readFile(absolute);res.writeHead(200,{'Content-Type':types[path.slice(path.lastIndexOf('.'))],'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(data);}catch{return json(res,404,{error:'Not found'});}
 });
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))createServer().listen(port,host,()=>console.log('Glyph Studio: http://127.0.0.1:5173 (local exports: '+output+')'));

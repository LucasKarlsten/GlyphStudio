import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {saveExport,createServer} from '../scripts/dev.mjs';
import {createDemo} from '../src/examples/demo.mjs';
test('local export generates distinct files without overwriting',async()=>{const dir=await mkdtemp(join(tmpdir(),'glyph-'));try{const a=await saveExport(createDemo(),'center',dir),b=await saveExport(createDemo(),'right',dir);assert.equal(a,join(dir,'banner.sh'));assert.equal(b,join(dir,'banner-1.sh'));assert.match(await readFile(a,'utf8'),/^#!\/usr\/bin\/env bash/);await symlink(dir,join(dir,'alias'));await assert.rejects(saveExport(createDemo(),'left',join(dir,'alias')),/symlink/);}finally{await rm(dir,{recursive:true,force:true});}});
test('local server rejects untrusted host, cross-origin and traversal',async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const url='http://127.0.0.1:'+server.address().port;assert.equal((await fetch(url)).status,403);const req=await import('node:http');const request=(path,headers,method='GET')=>new Promise((resolve,reject)=>{const q=req.request(url+path,{method,headers},res=>{res.resume();resolve(res.statusCode);});q.on('error',reject);q.end();});assert.equal(await request('/',{Host:'localhost:5173'}),200);assert.equal(await request('/api/capabilities',{Host:'localhost:5173'}),200);assert.equal(await request('/api/export',{Host:'localhost:5173',Origin:'https://example.com','Content-Type':'application/json'},'POST'),403);assert.equal(await request('/src/../package.json',{Host:'localhost:5173'}),404);}finally{await new Promise(r=>server.close(r));}});

import { smoke } from '../scripts/smoke.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { build, publicFiles } from '../scripts/build.mjs';
async function walk(dir,prefix=''){
 const result=[];
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const name=prefix+entry.name;
  if(entry.isDirectory())result.push(...await walk(join(dir,entry.name),name+'/'));
  else result.push(name);
 }
 return result;
}
test('static build contains exactly the public frontend files and all relative imports',async()=>{
 await build();
 assert.deepEqual((await walk('dist')).sort(),[...publicFiles].sort());
 for(const path of publicFiles){
  const source=await readFile(path);
  assert.deepEqual(await readFile(join('dist',path)),source);
  if(path.endsWith('.woff2'))assert.equal(source.toString('ascii',0,4),'wOF2');
  if(path.endsWith('.css')){
   for(const [,file] of source.toString().matchAll(/url\((fonts\/[^)]+)\)/g)){
    assert.ok(publicFiles.includes('src/editor/'+file),'Missing font: '+file);
   }
  }
  if(path.endsWith('.mjs')){
   for(const match of source.toString().matchAll(/(?:from\s+|import\s+)['"]([^'"]+)['"]/g)){
    assert.ok(match[1].startsWith('.'),'Unexpected external import: '+match[1]);
    const target=new URL(match[1],new URL(path,'https://build.invalid/')).pathname.slice(1);
    assert.ok(publicFiles.includes(target),'Missing import: '+target);
   }
  }
 }
 assert.match(await readFile('dist/index.html','utf8'),/id="export-local"[^>]*hidden/);
});

test('production smoke check distinguishes challenges from failures',async()=>{
  await build();
  const challenge=()=>new Response('Challenge',{status:403,headers:{'CF-Mitigated':'challenge'}});
  const local=async url=>{
    const path=new URL(url).pathname;
    return new Response(await readFile(path==='/'?'dist/index.html':'dist'+path));
  };
  const clean=await smoke(local,0);
  assert.equal(clean.failed,false);
  assert.equal(clean.results.length,7);
  assert.ok(clean.results.every(r=>r.status==='verified'));

  const blocked=await smoke(challenge,0);
  assert.equal(blocked.failed,false);
  assert.ok(blocked.results.every(r=>r.status==='challenged'));

  const mixed=await smoke(url=>url.endsWith('/')?challenge():new Response('',{status:403}),0);
  assert.equal(mixed.failed,true);
  assert.equal(mixed.results[0].status,'challenged');
  assert.match(mixed.results[1].reason,/HTTP 403/);

  for(const invalid of [
    ()=>new Response('Forbidden',{status:403}),
    ()=>new Response('',{status:503}),
    ()=>new Response(''),
    ()=>new Response('<html>Wrong page</html>'),
    ()=>{throw Error('Network failed');}
  ]){
    const {failed,results}=await smoke(invalid,0);
    assert.equal(failed,true);
    assert.ok(results.every(r=>r.status==='failed'));
  }
});

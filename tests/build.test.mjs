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
  const source=await readFile(path,'utf8'),built=await readFile(join('dist',path),'utf8');
  assert.equal(built,source);
  if(path.endsWith('.mjs')){
   for(const match of built.matchAll(/(?:from\s+|import\s+)['"]([^'"]+)['"]/g)){
    assert.ok(match[1].startsWith('.'),'Unexpected external import: '+match[1]);
    const target=new URL(match[1],new URL(path,'https://build.invalid/')).pathname.slice(1);
    assert.ok(publicFiles.includes(target),'Missing import: '+target);
   }
  }
 }
 assert.match(await readFile('dist/index.html','utf8'),/id="export-local"[^>]*hidden/);
});

import { appendFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const base='https://glyph.luccelito.com';
const paths=['/','/src/editor/main.mjs','/src/editor/style.css','/src/engine/render.mjs','/favicon.svg','/manifest.webmanifest','/apple-touch-icon.png'];

function validate(path,body,expected){
  // Cloudflare can append scripts to the served HTML.
  if(path==='/'){
    if(!body.includes('GLYPH STUDIO')||!body.includes('src/editor/main.mjs'))throw Error('Missing Studio page or entry module');
  }else if(!body.trim()||body!==expected){
    throw Error('Empty asset or content differs from dist');
  }
}

async function probe(path,expected,request,retries){
  let failure;
  for(let attempt=0;attempt<=retries;attempt++){
    if(attempt)await delay(5000);
    try{
      const response=await request(base+path,{redirect:'manual',signal:AbortSignal.timeout(20000)});
      if(response.headers.get('cf-mitigated')==='challenge'){
        await response.body?.cancel();
        // A later challenge cannot clear a previously observed error.
        return failure??{status:'challenged'};
      }
      if(response.status!==200){
        await response.body?.cancel();
        throw Error('HTTP '+response.status);
      }
      validate(path,await response.text(),expected);
      return {status:'verified'};
    }catch(error){
      failure={status:'failed',reason:error.message};
    }
  }
  return failure;
}

export async function smoke(request=fetch,retries=5){
  const results=[];
  for(const path of paths){
    const expected=await readFile('dist'+(path==='/'?'/index.html':path),'utf8');
    validate(path,expected,expected);
    const outcome=await probe(path,expected,request,retries);
    results.push({path,...outcome});
  }
  return {results,failed:results.some(({status})=>status==='failed')};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {results,failed}=await smoke();
  if(failed)process.exitCode=1;
  const summary=['### Production smoke check'];
  for(const {path,status,reason} of results){
    summary.push('- '+path+' — '+status+(reason?' ('+reason+')':''));
    if(status==='challenged')console.warn('::warning::Cloudflare challenged '+path+'. Availability unverified.');
  }
  const report=summary.join('\n')+'\n';
  console.log(report);
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,report);
}

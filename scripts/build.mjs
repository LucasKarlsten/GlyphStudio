import { cp, mkdir, rm, lstat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const files=[
  'src/editor/fonts/sans-400.woff2','src/editor/fonts/sans-600.woff2',
  'src/editor/fonts/mono-500.woff2','src/editor/fonts/OFL.txt',
  'index.html','favicon.svg','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','src/editor/main.mjs','src/editor/icons.mjs','src/editor/import-art.mjs','src/editor/onboarding.mjs','src/editor/style.css','src/editor/text-art.mjs','src/engine/effects.mjs','src/engine/geometry.mjs','src/engine/keyframes.mjs','src/engine/project.mjs','src/engine/presets.mjs','src/engine/raster.mjs','src/engine/render.mjs','src/engine/timeline.mjs','src/examples/blank.mjs','src/examples/default-icons.mjs','src/examples/demo.mjs','src/examples/hires-icons.mjs','src/examples/timeline-demo.mjs','src/examples/startup.mjs','src/examples/startup-project.json','src/exporters/bash.mjs','src/exporters/glyph.mjs'];
export const publicFiles=Object.freeze(files);
export async function build(){
 const dist=join(root,'dist');
 await rm(dist,{recursive:true,force:true});
 await mkdir(dist);
 for(const path of publicFiles){
  const source=join(root,path),target=join(dist,path);
  if(!(await lstat(source)).isFile())throw Error('Not a regular public file: '+path);
  await mkdir(dirname(target),{recursive:true});await cp(source,target);
 }
 console.log('Built '+publicFiles.length+' public files in dist/');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await build();

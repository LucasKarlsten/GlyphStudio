// Renders the home screen icons from favicon.svg. Run npm run icons after changing it.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const icons=Object.freeze({'apple-touch-icon.png':180,'icon-192.png':192,'icon-512.png':512});
// Phones cut out their own shape, so the background fills the square without rounded corners.
export async function renderIcon(size){
  const svg=await readFile(join(root,'favicon.svg'),'utf8');
  const square=svg.replace(/(<rect\b[^>]*) rx="[^"]+"/,'$1');
  if(square===svg)throw Error('No rounded background found in favicon.svg');
  return sharp(Buffer.from(square),{density:72*size/64}).resize(size,size).removeAlpha().png({compressionLevel:9}).toBuffer();
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  for(const [name,size] of Object.entries(icons))await writeFile(join(root,name),await renderIcon(size));
}

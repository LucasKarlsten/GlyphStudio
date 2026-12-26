import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { publicFiles } from '../scripts/build.mjs';
import { icons, renderIcon } from '../scripts/icons.mjs';

const read=path=>readFile(new URL('../'+path,import.meta.url));

test('home screen icons are opaque squares rendered from the current logo',async()=>{
  for(const [name,size] of Object.entries(icons)){
    const file=await read(name);
    const {format,width,height,hasAlpha}=await sharp(file).metadata();
    assert.deepEqual({format,width,height,hasAlpha},{format:'png',width:size,height:size,hasAlpha:false},name);
    const [actual,expected]=await Promise.all([file,await renderIcon(size)].map(png=>sharp(png).raw().toBuffer()));
    // Allow for rounding on other processors.
    assert.ok(actual.every((value,i)=>Math.abs(value-expected[i])<=2),name+' is outdated: run npm run icons');
  }
});

test('the page and manifest reference published icons and keep browser launch',async()=>{
  const html=String(await read('index.html')),manifest=JSON.parse(await read('manifest.webmanifest'));
  const links=[...html.matchAll(/<link\b[^>]*\bhref="\.\/([^"]+)"/g)].map(([,path])=>path);
  for(const path of ['apple-touch-icon.png','manifest.webmanifest','favicon.svg'])assert.ok(links.includes(path),path);
  for(const path of [...links,...manifest.icons.map(icon=>icon.src)])assert.ok(publicFiles.includes(path),'Not published: '+path);
  for(const {src,sizes} of manifest.icons)assert.equal(sizes,icons[src]+'x'+icons[src]);
  for(const size of ['192x192','512x512'])assert.ok(manifest.icons.some(icon=>icon.sizes===size&&!icon.purpose));
  assert.ok(manifest.icons.some(icon=>icon.purpose==='maskable'));
  assert.equal(manifest.short_name,'Glyph Studio');
  assert.equal(manifest.display,'browser');
  assert.ok(html.includes('<meta name="theme-color" content="'+manifest.theme_color+'">'));
});

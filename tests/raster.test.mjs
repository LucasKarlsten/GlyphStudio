import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {rasterize,supportedArt} from '../src/engine/raster.mjs';
import {artBounds} from '../src/engine/geometry.mjs';
import {render} from '../src/engine/render.mjs';
import {createDemo} from '../src/examples/demo.mjs';
import {exportBash} from '../src/exporters/bash.mjs';
test('all eight Braille dots map to Unicode bits',()=>{const bits=[[1,8],[2,16],[4,32],[64,128]];for(let y=0;y<4;y++)for(let x=0;x<2;x++){const mask=Array.from({length:4},()=>[0,0]);mask[y][x]=1;assert.equal(rasterize(mask),String.fromCharCode(0x2800+bits[y][x]));}assert.equal(rasterize(Array.from({length:4},()=>[1,1])),'⣿');});
test('half-block mapping and partial edge padding',()=>{assert.equal(rasterize([[1,0,1],[0,1,1]],'block'),'▀▄█');assert.equal(rasterize([[0,0,1]]),' ⠁');assert.equal(rasterize([[0,1]],'ascii'),' #');});
test('blank Braille is transparent for geometry and rendering',()=>{assert.equal(artBounds('⠀ '),null);const p=createDemo();p.layers=[{...p.layers[0],text:'X⠀⠁',effect:'none',effect2:'none',keys:[{...p.layers[0].keys[0],x:0,y:0}]}];assert.deepEqual(render(p,0)[0].slice(0,3).map(c=>c.ch),['X',' ','⠁']);});
test('only supported glyphs allowed and Unicode Bash parses',()=>{assert.ok(supportedArt('⣿▀▄█ ABC\n'));for(const c of ['\x1b','\t','😀','\u0301','界'])assert.equal(supportedArt(c),false);const p=createDemo();p.layers[0].text='⣿▀▄█';const script=exportBash(p);assert.match(script,/locale charmap/);assert.match(script,/⣿/);assert.equal(spawnSync('bash',['-n'],{input:script}).status,0);assert.equal(spawnSync('bash',[],{input:script}).status,0);});

test('export alignment presets and Zsh delegation are emitted',()=>{for(const mode of ['left','center','right']){const script=exportBash(createDemo(),mode);assert.ok(script.includes('alignment=${1:-'+mode+'}'));assert.ok(script.includes('exec bash "$0" "$@"'));assert.match(script,/while IFS= read -r line/);assert.equal(spawnSync('bash',['-n'],{input:script}).status,0);assert.equal(spawnSync('bash',['-s','--','bad'],{input:script}).status,2);}assert.throws(()=>exportBash(createDemo(),'bad'),/Invalid alignment/);});

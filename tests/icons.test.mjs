import test from 'node:test';
import assert from 'node:assert/strict';
import { ICONS, iconText } from '../src/examples/default-icons.mjs';
import { createDemo } from '../src/examples/demo.mjs';
import { render } from '../src/engine/render.mjs';
import { exportBash } from '../src/exporters/bash.mjs';
test('all original icons are nonempty fixed-size printable ASCII',()=>{assert.equal(Object.keys(ICONS).length,16);for(const art of Object.values(ICONS)){assert.match(art,/[^ \n]/);assert.doesNotMatch(art,/[^\x20-\x7e\n]/);const rows=art.split('\n');assert.equal(rows.length,9);assert.ok(rows.every(r=>r.length===16));}});
test('unknown icons are rejected',()=>assert.throws(()=>iconText('toString'),/Unknown icon/));
test('all icons render and export with the same demo animation',()=>{for(const name of Object.keys(ICONS)){const p=createDemo();p.layers[0].text=iconText(name);const frame=render(p,p.duration);assert.ok(frame.slice(0,9).some(row=>row.some(cell=>cell.ch!==' ')));assert.match(exportBash(p),/^#!\/usr\/bin\/env bash/);}});

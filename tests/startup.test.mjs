import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createTimelineDemo } from '../src/examples/timeline-demo.mjs';
import { loadStartupProject, prepareStartupProject } from '../src/examples/startup.mjs';
import { exportBash } from '../src/exporters/bash.mjs';

const fixture=JSON.parse(await readFile(new URL('../src/examples/startup-project.json',import.meta.url),'utf8'));

test('startup fixture is editable, isolated and compatible with the renderer and export',()=>{
  const edited=prepareStartupProject(fixture);
  edited.layers[0].keys[0].x+=1;
  assert.notDeepEqual(edited,fixture);
  assert.deepEqual(prepareStartupProject(fixture),fixture);
  assert.match(exportBash(prepareStartupProject(fixture)),/^#!\/usr\/bin\/env bash/);
});

test('loads the provided fixture and recovers from malformed or missing JSON',async()=>{
  const approved={...fixture,fps:24};
  assert.deepEqual(await loadStartupProject(async url=>{
    assert.equal(url.pathname.split('/').at(-1),'startup-project.json');
    return {ok:true,json:async()=>approved};
  }),approved);
  assert.deepEqual(await loadStartupProject(async()=>({ok:true,json:async()=>({})})),createTimelineDemo());
  assert.deepEqual(await loadStartupProject(async()=>({ok:false})),createTimelineDemo());
  assert.deepEqual(await loadStartupProject(async()=>{throw Error('offline');}),createTimelineDemo());
});

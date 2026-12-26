import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFAULT_COLOR, PROJECT_LIMITS, valid } from '../src/engine/project.mjs';
import { createBlankProject } from '../src/examples/blank.mjs';
import { exportBash } from '../src/exporters/bash.mjs';
import { exportGlyph } from '../src/exporters/glyph.mjs';
import { createTimelineDemo } from '../src/examples/timeline-demo.mjs';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');

test('validation accepts exactly the published project limits',()=>{
  const project=createTimelineDemo();
  // Shorten the animation so that every duration in the range is valid.
  project.layers=[{...project.layers[0],start:0,end:.1,effects:[],keys:[{...project.layers[0].keys[0],t:0}]}];
  for(const [name,[min,max]] of Object.entries(PROJECT_LIMITS)){
    const step=name==='duration'?.1:1;
    for(const value of [min,max])assert.ok(valid({...project,[name]:value}),name+' '+value);
    for(const value of [min-step,max+step])assert.ok(!valid({...project,[name]:value}),name+' '+value);
  }
});

test('an empty canvas is a valid project that can be exported',()=>{
  const project=createBlankProject();
  assert.ok(valid(project));
  assert.match(exportBash(project),/^#!\/usr\/bin\/env bash/);
  assert.ok(exportGlyph(project).length);
});

test('the .glyph schema covers every valid project',async()=>{
  const {properties}=JSON.parse(await read('spec/glyph-v1.schema.json'));
  for(const [name,scale] of [['width',1],['height',1],['fps',1],['duration',1e6]]){
    const {minimum,maximum}=properties[name==='duration'?'durationUs':name];
    assert.deepEqual([minimum,maximum],PROJECT_LIMITS[name].map(n=>Math.round(n*scale)),name);
  }
});

test('limits and the default color have one source in the editor',async()=>{
  const [html,css,editor]=await Promise.all(['index.html','src/editor/style.css','src/editor/main.mjs'].map(read));
  for(const id of Object.keys(PROJECT_LIMITS)){
    assert.doesNotMatch(html.match(new RegExp('<input id="'+id+'"[^>]*>'))[0],/\b(min|max)=/);
  }
  assert.doesNotMatch(editor+css,new RegExp(DEFAULT_COLOR,'i'));
});

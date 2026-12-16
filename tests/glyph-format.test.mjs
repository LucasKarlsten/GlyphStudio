import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { exportGlyph, parseGlyph, validateGlyph, MAX_GLYPH_BYTES } from '../src/exporters/glyph.mjs';
import { render } from '../src/engine/render.mjs';
import { createTimelineDemo } from '../src/examples/timeline-demo.mjs';

const project={width:10,height:3,fps:5,duration:.25,version:3,layers:[{id:'hello',name:'Hello',text:'Hi ⣿▄',start:0,end:.25,effects:[],keys:[{t:0,x:1,y:1,color:'#A0B1C2',opacity:1,ease:'linear'}]}]};
test('matches the shared fixture and the renderer, with a partial final interval',async()=>{
  const text=exportGlyph(project);
  assert.equal(text,await readFile(new URL('../spec/fixtures/hello.glyph',import.meta.url),'utf8'));
  const glyph=parseGlyph(text);
  assert.deepEqual(glyph.frames.map(f=>f.atUs),[0,200000,250000]);
  for(const frame of glyph.frames){
    const grid=render(project,frame.atUs/1_000_000);
    assert.deepEqual(frame.rows.map(r=>r.text),grid.map(row=>row.map(cell=>cell.ch).join('')));
    assert.deepEqual(frame.rows.map(r=>r.colors.flatMap(([n,c])=>Array(n).fill(c))),grid.map(row=>row.map(cell=>cell.color.toLowerCase()||null)));
  }
});

test('rejects unsupported, invalid or oversized playback input',()=>{
  const edit=fn=>{const glyph=parseGlyph(exportGlyph(project));fn(glyph);return ()=>validateGlyph(glyph);};
  assert.throws(edit(g=>g.version=2),/version/);
  assert.throws(edit(g=>g.frames.pop()),/frame count/);
  assert.throws(edit(g=>g.frames[1].atUs=3),/timestamp/);
  assert.throws(edit(g=>g.frames[0].rows[0].text='short'),/width/);
  assert.throws(edit(g=>g.frames[0].rows[0].colors[0][0]=1),/fill/);
  assert.throws(edit(g=>g.frames[0].rows[0].colors[0][1]='red'),/color run/);
  assert.throws(edit(g=>g.frames[0].rows[0].text='\t         '),/row text/);
  assert.throws(()=>parseGlyph(' '.repeat(MAX_GLYPH_BYTES+1)),/size/);
  assert.throws(()=>exportGlyph({...project,layers:[{...project.layers[0],text:'🙂'}]}),/supports/);
});

test('normalizes fractional frame times and exports the actual Studio demo',()=>{
  const glyph=parseGlyph(exportGlyph({...project,fps:30,duration:.205,layers:[{...project.layers[0],end:.205}]}));
  assert.deepEqual(glyph.frames.map(f=>f.atUs),[0,33333,66667,100000,133333,166667,200000,205000]);
  assert.equal(parseGlyph(exportGlyph(createTimelineDemo())).width,100);
});

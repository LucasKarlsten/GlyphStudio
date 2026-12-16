import test from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/engine/render.mjs';
import { validateProject } from '../src/engine/project.mjs';
import { scatterDots } from '../src/engine/effects.mjs';
import { ansi, exportBash } from '../src/exporters/bash.mjs';
import { exportGlyph, parseGlyph } from '../src/exporters/glyph.mjs';

function example(text='⣿⣿',strength=1){
  return {version:3,width:40,height:16,fps:10,duration:2,layers:[{
    id:'shape',name:'Shape',text,start:0,end:2,
    keys:[{t:0,x:18,y:7,opacity:1,color:'#abcdef',ease:'linear'}],
    effects:[{id:'dots',type:'dot-assemble',start:0,end:1,strength}]
  }]};
}

test('all 256 Braille patterns round trip and coincident dots share a cell',()=>{
  for(let n=0;n<256;n++){
    const buffer=new Uint16Array(1);
    scatterDots(buffer,String.fromCharCode(0x2800+n),0,0,0,0,0,1,1);
    assert.equal(buffer[0],n);
    scatterDots(buffer,'⠈',0,0,0,0,0,1,1);
    assert.equal(buffer[0],n|8);
  }
});

test('one cell scatters into independent dots, respects strength, then settles exactly',()=>{
  const p=example('⣿'),still=example('⣿',0);
  still.layers[0].effects=[];
  const frame=render(p,.25);
  assert.ok(frame.flat().filter(c=>c.ch!==' ').length>1);
  assert.deepEqual(frame,render(p,.25));
  assert.notDeepEqual(frame,render(example('⣿',.4),.25));
  assert.deepEqual(render(example('⣿',0),.25),render(still,.25));
  assert.deepEqual(render(p,1),render(still,1));
  assert.deepEqual(render(p,2),render(still,2));
  assert.deepEqual(render(p,.25),frame);
});

test('scattered dots clip at canvas bounds and retain correct hit map and stacking',()=>{
  const p=example('⣿A');
  p.layers[0].keys[0].x=0;
  const hits=Array.from({length:p.height},()=>Array(p.width).fill(null));
  const frame=render(p,.5,hits);
  assert.equal(frame[7][1].ch,'A');
  assert.equal(frame.length,16);
  frame.forEach((row,y)=>{
    assert.equal(row.length,40);
    row.forEach((cell,x)=>assert.equal(hits[y][x],cell.ch===' '?null:'shape'));
  });
  const upper=example('⠁').layers[0];
  upper.id='top';
  upper.effects=[];
  upper.keys[0].x=1;
  p.layers.push(upper);
  assert.equal(render(p,.5,hits)[7][1].ch,'⠁');
  assert.equal(hits[7][1],'top');
});

test('dot assembly composes with existing effects and both exports sample preview frames',()=>{
  const p=example();
  p.layers[0].effects.push({id:'wave',type:'wave',start:0,end:2,strength:.5});
  const saved=validateProject(JSON.parse(JSON.stringify(p)));
  const glyph=parseGlyph(exportGlyph(saved)),bash=exportBash(saved);
  for(const [index,frame] of glyph.frames.entries()){
    const grid=render(p,index/p.fps);
    assert.deepEqual(frame.rows.map(r=>r.text),grid.map(row=>row.map(c=>c.ch).join('')));
    assert.ok(bash.includes(ansi(grid)));
  }
});

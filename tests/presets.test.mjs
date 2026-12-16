import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, presetClips } from '../src/engine/presets.mjs';

test('named sequences become independent, scaled timeline clips',()=>{
  let id=0;
  const make=()=>presetClips('orbital',{start:1,duration:2,strength:.5},()=>`preset-${++id}`);
  const a=make(),b=make();
  assert.deepEqual(a,[{id:'preset-1',type:'orbit',start:1,end:2.7,strength:.5},{id:'preset-2',type:'reveal',start:1.8,end:3,strength:.375}]);
  assert.notEqual(a[0].id,b[0].id);
  a[0].strength=0;
  assert.equal(b[0].strength,.5);
  assert.deepEqual(Object.keys(PRESETS),['orbital','glitch','fade']);
});

test('rejects unknown presets and invalid values',()=>{
  const clips=(name,options)=>presetClips(name,{start:0,duration:1,strength:1,...options},()=> 'id');
  assert.throws(()=>clips('toString'),/unknown/i);
  assert.throws(()=>clips('fade',{duration:0}),/timing/);
  assert.throws(()=>clips('fade',{strength:2}),/strength/);
  assert.throws(()=>clips('fade',{start:-1}),/timing/);
});

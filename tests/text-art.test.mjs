import test from 'node:test';
import assert from 'node:assert/strict';
import {textArt,textDimensions,fontStyle,TEXT_FONTS} from '../src/editor/text-art.mjs';
test('text dimensions preserve terminal aspect ratio',()=>{assert.deepEqual(textDimensions(400,100,48),{cols:48,rows:6});assert.throws(()=>textDimensions(0,100,48));assert.throws(()=>textDimensions(10,100,100));});
test('classic text remains editable and rejects control characters',()=>{assert.equal(textArt('Luccelito','classic'),'Luccelito');assert.throws(()=>textArt('','classic'));assert.throws(()=>textArt('a\n b','classic'));assert.throws(()=>textArt('å','classic'));});

test('font choices use distinct explicit font stacks',()=>{assert.equal(new Set(Object.keys(TEXT_FONTS).map(f=>fontStyle(f,'bold'))).size,5);assert.match(fontStyle('mono','normal'),/Courier New/);assert.throws(()=>fontStyle('unknown','bold'));});

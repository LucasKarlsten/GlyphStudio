import test from 'node:test';
import assert from 'node:assert/strict';
import {textArt,textDimensions} from '../src/editor/text-art.mjs';
test('text dimensions preserve terminal aspect ratio',()=>{assert.deepEqual(textDimensions(400,100,48),{cols:48,rows:6});assert.throws(()=>textDimensions(0,100,48));assert.throws(()=>textDimensions(10,100,100));});
test('classic text remains editable and rejects control characters',()=>{assert.equal(textArt('Luccelito','classic'),'Luccelito');assert.throws(()=>textArt('','classic'));assert.throws(()=>textArt('a\n b','classic'));assert.throws(()=>textArt('å','classic'));});

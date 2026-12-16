import test from 'node:test';
import assert from 'node:assert/strict';
import { importMask, readArtwork } from '../src/editor/import-art.mjs';

test('inverting and thresholding respect alpha and fully transparent pixels',()=>{
  const data=[0,0,0,255,255,255,255,255,0,0,0,0,0,0,0,100,255,255,255,0];
  assert.deepEqual(importMask(data,5,1,96,false),[[true,false,false,true,false]]);
  assert.deepEqual(importMask(data,5,1,128,false),[[true,false,false,false,false]]);
  assert.deepEqual(importMask(data,5,1,96,true),[[false,true,false,false,false]]);
});

test('file size and PNG dimensions are checked before browser decoding',async()=>{
  for(const name of ['file.png','file.svg']){
    await assert.rejects(readArtwork({name,size:6*1024*1024}),/Maximum size/);
  }
  await assert.rejects(readArtwork(new File(['hello'],'file.png')),/Invalid PNG/);
  const bytes=new Uint8Array(33);
  bytes.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
  const data=new DataView(bytes.buffer);
  for(const [w,h] of [[4097,1],[3000,3000],[1,0]]){
    data.setUint32(16,w);
    data.setUint32(20,h);
    await assert.rejects(readArtwork(new File([bytes],'file.png')),/4096/);
  }
});

test('reject XML declarations with external resources before parsing',async()=>{
  for(const xml of ['<!DOCTYPE svg><svg/>','<?xml-stylesheet href="remote.css"?><svg/>']){
    await assert.rejects(readArtwork(new File([xml],'file.svg')),/static SVG/);
  }
});

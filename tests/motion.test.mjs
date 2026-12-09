import test from 'node:test';
import assert from 'node:assert/strict';
import { EFFECTS } from '../src/engine/effects.mjs';
import { pose, render } from '../src/engine/render.mjs';
import { validateProject } from '../src/engine/project.mjs';
import { moveKeyframe, snapTime, stepFrame } from '../src/engine/keyframes.mjs';
import { createDemo } from '../src/examples/demo.mjs';
import { exportBash } from '../src/exporters/bash.mjs';
test('every effect is deterministic and settles at its end',()=>{
  for(const effect of EFFECTS){const p=createDemo();p.layers[0].effect=effect;p.layers[0].strength=1;p.layers[0].effect2='none';
    assert.deepEqual(render(p,.4),render(p,.4));
    const final=render(p,p.duration);p.layers[0].effect='none';assert.deepEqual(final,render(p,p.duration));}
});
test('zero strength equals no effect',()=>{const p=createDemo();p.layers[0].strength=0;p.layers[0].strength2=0;const f=render(p,.4);p.layers[0].effect='none';p.layers[0].effect2='none';assert.deepEqual(f,render(p,.4));});
test('combined effects change the intermediate frame and export',()=>{const p=createDemo();p.layers[0].effect='orbit';p.layers[0].effect2='wave';p.layers[0].strength2=1;validateProject(p);const f=render(p,.5);p.layers[0].effect2='none';assert.notDeepEqual(f,render(p,.5));p.layers[0].effect2='wave';assert.match(exportBash(p),/^#!\/usr\/bin\/env bash/);});
test('legacy single-effect projects validate',()=>{const p=createDemo();delete p.layers[0].effect2;delete p.layers[0].strength;delete p.layers[0].strength2;validateProject(p);assert.ok(render(p,.5).length);});
test('invalid strength, unknown effect and duplicate key times rejected',()=>{for(const update of [{strength:1.2},{effect2:'unknown'},{keys:[{...createDemo().layers[0].keys[0]},{...createDemo().layers[0].keys[0]}]}]){const p=createDemo();Object.assign(p.layers[0],update);assert.throws(()=>validateProject(p),/Invalid project/);}});
test('keyframe move snaps, preserves properties and does not mutate source',()=>{const keys=createDemo().layers[0].keys;const moved=moveKeyframe(keys,0,.49,2.4,24);assert.equal(moved[0].t,.5);assert.equal(moved[0].color,keys[0].color);assert.equal(keys[0].t,0);assert.equal(snapTime(10,2.4,24),2.4);});
test('keyframe collisions are rejected',()=>{const keys=createDemo().layers[0].keys;assert.throws(()=>moveKeyframe(keys,0,1.2,2.4,5),/occupies/);});
test('color interpolates and exact key retains easing',()=>{const a={t:0,x:0,y:0,opacity:1,color:'#000000',ease:'linear'},b={...a,t:1,color:'#ffffff'},c={...a,t:2};const l={keys:[a,b,c]};assert.equal(pose(l,.5).color,'#808080');assert.deepEqual(pose(l,1),b);});

test('frame stepping uses FPS and does not accumulate rounded time',()=>{let t=0;for(let i=0;i<24;i++)t=stepFrame(t,1,4,24);assert.equal(t,1);for(let i=0;i<24;i++)t=stepFrame(t,-1,4,24);assert.equal(t,0);});
test('frame stepping handles scrubbed times and partial final frames',()=>{assert.equal(stepFrame(.5,1,2.4,24),13/24);assert.equal(stepFrame(.51,-1,2.4,24),.5);assert.equal(stepFrame(2.375,1,2.4,24),2.4);assert.equal(stepFrame(2.4,-1,2.4,24),57/24);assert.equal(stepFrame(2.4,1,2.4,24),2.4);assert.equal(stepFrame(0,-1,2.4,24),0);assert.equal(stepFrame(snapTime(1/24,4,24),-1,4,24),0);});

import test from 'node:test';
import assert from 'node:assert/strict';
import {resizeArt,resizeFromCorner,resizeMode,moveLayer} from '../src/engine/geometry.mjs';
import {createTimelineDemo} from '../src/examples/timeline-demo.mjs';
import {validateProject} from '../src/engine/project.mjs';
import {render} from '../src/engine/render.mjs';
test('Braille scaling operates on dots, not repeated cells',()=>{
 assert.equal(resizeArt('⠁',2,2),'⠛ \n  ');
 assert.equal(resizeArt('▀',2,2),'██\n  ');
 assert.equal(resizeMode('GLYPH'),null);
 assert.deepEqual(resizeFromCorner('GLYPH','se',5,5),{text:'GLYPH',dx:0,dy:0});
 assert.deepEqual(resizeFromCorner('⣿⣿\n⣿⣿','nw',-2,-2),{text:'⣿⣿⣿⣿\n⣿⣿⣿⣿\n⣿⣿⣿⣿\n⣿⣿⣿⣿',dx:-2,dy:-2});
 assert.equal(resizeFromCorner('⣿⣿\n⣿⣿','se',20,20,3,3).text,'⣿⣿⣿\n⣿⣿⣿\n⣿⣿⣿');
});
test('startup canvas is 100 x 16 at 30 FPS',()=>{const p=createTimelineDemo();validateProject(p);assert.deepEqual([p.width,p.height,p.fps],[100,16,30]);});
test('foreground ordering changes actual compositing',()=>{const p=createTimelineDemo();const k={t:0,x:0,y:0,opacity:1,color:'#ffffff',ease:'linear'};p.layers=[{id:'a',text:'A',start:0,end:p.duration,keys:[k],effects:[]},{id:'b',text:'B',start:0,end:p.duration,keys:[k],effects:[]}];assert.equal(render(p,0)[0][0].ch,'B');assert.equal(moveLayer(p.layers,'a',1),true);assert.equal(render(p,0)[0][0].ch,'A');assert.equal(moveLayer(p.layers,'a',1),false);});

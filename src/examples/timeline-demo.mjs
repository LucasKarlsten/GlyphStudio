import { recenterKeys } from '../engine/geometry.mjs';
import { createDemo } from './demo.mjs';
import { migrateProject } from '../engine/timeline.mjs';
export function createTimelineDemo(){
  const p=createDemo();p.duration=4;
  const v=migrateProject(p);
  v.layers[0].effects[1].start=2.4;v.layers[0].effects[1].end=3.1;v.layers[0].effects[1].strength=.7;
  v.layers[2].effects.push({id:'outro',type:'fade-out',start:3.3,end:4,strength:1});
  for(const l of v.layers)l.keys=recenterKeys(l,v.width,v.height,100,16);
  v.width=100;v.height=16;v.fps=30;
  return v;
}

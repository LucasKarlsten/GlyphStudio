import { supportedArt } from '../engine/raster.mjs';
import { render } from '../engine/render.mjs';
import { validateProject } from '../engine/project.mjs';

export const MAX_GLYPH_BYTES=24*1024*1024;
const MICROS=1_000_000;
const own=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const frameCount=(durationUs,fps)=>Math.ceil(durationUs*fps/MICROS)+1;
const timestamp=(i,durationUs,fps)=>Math.min(durationUs,Math.round(i*MICROS/fps));
const singleCellRow=text=>typeof text==='string'&&!text.includes('\n')&&supportedArt(text);
const hex=color=>typeof color==='string'&&/^#[a-f0-9]{6}$/.test(color);
function demand(ok,message){if(!ok)throw new Error('Invalid .glyph: '+message);}

// This validator checks relationships that a structural JSON Schema cannot express.
export function validateGlyph(glyph) {
  demand(own(glyph,['format','version','width','height','fps','durationUs','frames']),'document fields');
  const {format,version,width,height,fps,durationUs,frames}=glyph;
  demand(format==='glyph'&&version===1,'unsupported format or version');
  demand(integer(width,10,100)&&integer(height,3,35)&&integer(fps,5,30)&&integer(durationUs,200_000,10_000_000),'dimensions or timing');
  demand(Array.isArray(frames)&&frames.length===frameCount(durationUs,fps),'frame count');
  for(const [index,frame] of frames.entries()) {
    demand(own(frame,['atUs','rows'])&&frame.atUs===timestamp(index,durationUs,fps),'frame timestamp');
    demand(Array.isArray(frame.rows)&&frame.rows.length===height,'row count');
    for(const row of frame.rows) {
      demand(own(row,['text','colors'])&&singleCellRow(row.text)&&row.text.length===width,'row text or width');
      demand(Array.isArray(row.colors)&&row.colors.length>=1&&row.colors.length<=width,'color runs');
      let length=0;
      for(const run of row.colors) {
        demand(Array.isArray(run)&&run.length===2&&integer(run[0],1,width)&&(run[1]===null||hex(run[1])),'color run');
        length+=run[0];
      }
      demand(length===width,'color runs must fill the row');
    }
  }
  return glyph;
}

export function parseGlyph(text) {
  demand(typeof text==='string'&&text.length<=MAX_GLYPH_BYTES&&new TextEncoder().encode(text).length<=MAX_GLYPH_BYTES,'file size');
  return validateGlyph(JSON.parse(text));
}

function encodeRow(cells) {
  const colors=[];
  for(const {color} of cells) {
    const value=color?color.toLowerCase():null,last=colors.at(-1);
    if(last&&last[1]===value)last[0]++;
    else colors.push([1,value]);
  }
  return {text:cells.map(cell=>cell.ch).join(''),colors};
}

export function exportGlyph(project) {
  validateProject(project);
  if(project.layers.some(layer=>!supportedArt(layer.text)))throw new Error('.glyph export supports printable ASCII, Braille and half-block glyphs only.');
  const {width,height,fps}=project,durationUs=Math.round(project.duration*MICROS);
  const count=frameCount(durationUs,fps);
  const frames=Array.from({length:count},(_,i)=>({
    atUs:timestamp(i,durationUs,fps),
    rows:render(project,i===count-1?project.duration:i/fps).map(encodeRow),
  }));
  const exported=JSON.stringify(validateGlyph({format:'glyph',version:1,width,height,fps,durationUs,frames}))+'\n';
  demand(new TextEncoder().encode(exported).length<=MAX_GLYPH_BYTES,'file size');
  return exported;
}

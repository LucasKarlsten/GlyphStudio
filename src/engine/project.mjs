import { EFFECTS } from './effects.mjs';
import { CLIP_TYPES, MAX_CLIPS } from './timeline.mjs';
// The editor also shows and applies these limits.
export const PROJECT_LIMITS=Object.freeze({
  width:Object.freeze([10,100]),height:Object.freeze([3,35]),duration:Object.freeze([.2,10]),fps:Object.freeze([5,30])
});
export const DEFAULT_COLOR='#8ce4bc';
const numberBetween=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const withinLimits=(p,name)=>numberBetween(p[name],...PROJECT_LIMITS[name]);
export function valid(p) {
  return !!(p&&(p.version===undefined||p.version===2||p.version===3)&&Number.isInteger(p.width)&&withinLimits(p,'width')&&
    Number.isInteger(p.height)&&withinLimits(p,'height')&&withinLimits(p,'duration')&&
    Number.isInteger(p.fps)&&withinLimits(p,'fps')&&Array.isArray(p.layers)&&p.layers.length>0&&p.layers.length<=50&&
    p.layers.every(l=>l&&typeof l.name==='string'&&typeof l.text==='string'&&l.text.length<=20000&&
      (p.version===3 ? typeof l.id==='string'&&l.id.length>0&&p.layers.filter(o=>o?.id===l.id).length===1&&l.end>=l.start&&Array.isArray(l.effects)&&l.effects.length<=MAX_CLIPS&&new Set(l.effects.map(c=>c?.id)).size===l.effects.length&&l.effects.every(c=>c&&typeof c.id==='string'&&c.id.length>0&&CLIP_TYPES.includes(c.type)&&numberBetween(c.start,0,p.duration)&&numberBetween(c.end,0,p.duration)&&c.end>c.start&&numberBetween(c.strength,0,1)) : EFFECTS.includes(l.effect)&&EFFECTS.includes(l.effect2??'none')&&numberBetween(l.strength??1,0,1)&&numberBetween(l.strength2??1,0,1))&&
      numberBetween(l.start,0,p.duration)&&numberBetween(l.end,0,p.duration)&&
      Array.isArray(l.keys)&&l.keys.length>0&&l.keys.length<=1000&&
      new Set(l.keys.map(k=>k?.t)).size===l.keys.length&&
      l.keys.every(k=>k&&numberBetween(k.t,0,p.duration)&&Number.isFinite(k.x)&&Number.isFinite(k.y)&&
        numberBetween(k.opacity,0,1)&&typeof k.color==='string'&&/^#[0-9a-f]{6}$/i.test(k.color)&&
        ['linear','in','out','inout'].includes(k.ease))));
}
export function validateProject(p) { if (!valid(p)) throw new Error('Invalid project'); return p; }

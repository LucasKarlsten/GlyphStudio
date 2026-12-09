import { EFFECTS } from './effects.mjs';
const numberBetween=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
export function valid(p) {
  return !!(p&&Number.isInteger(p.width)&&numberBetween(p.width,10,100)&&
    Number.isInteger(p.height)&&numberBetween(p.height,3,35)&&numberBetween(p.duration,.2,10)&&
    Number.isInteger(p.fps)&&numberBetween(p.fps,5,30)&&Array.isArray(p.layers)&&p.layers.length>0&&p.layers.length<=50&&
    p.layers.every(l=>l&&typeof l.name==='string'&&typeof l.text==='string'&&l.text.length<=20000&&
      EFFECTS.includes(l.effect)&&EFFECTS.includes(l.effect2??'none')&&
      numberBetween(l.strength??1,0,1)&&numberBetween(l.strength2??1,0,1)&&
      numberBetween(l.start,0,p.duration)&&numberBetween(l.end,0,p.duration)&&
      Array.isArray(l.keys)&&l.keys.length>0&&l.keys.length<=1000&&
      new Set(l.keys.map(k=>k?.t)).size===l.keys.length&&
      l.keys.every(k=>k&&numberBetween(k.t,0,p.duration)&&Number.isFinite(k.x)&&Number.isFinite(k.y)&&
        numberBetween(k.opacity,0,1)&&typeof k.color==='string'&&/^#[0-9a-f]{6}$/i.test(k.color)&&
        ['linear','in','out','inout'].includes(k.ease))));
}
export function validateProject(p) { if (!valid(p)) throw new Error('Invalid project'); return p; }

import { applyEffect, hash } from './effects.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const easing={linear:t=>t,in:t=>t*t,out:t=>1-(1-t)**3,inout:t=>t<.5?2*t*t:1-2*(1-t)**2};
function mixColor(a,b,p) {
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-p)+parseInt(b.slice(i,i+2),16)*p).toString(16).padStart(2,'0')).join('');
}
export function pose(layer,t) {
  const keys=[...layer.keys].sort((a,b)=>a.t-b.t);
  if(t<=keys[0].t)return keys[0];
  if(t>=keys.at(-1).t)return keys.at(-1);
  const i=keys.findIndex(k=>k.t>t),a=keys[i-1],b=keys[i];
  if(t===a.t)return a;
  const p=(easing[b.ease]||easing.linear)((t-a.t)/(b.t-a.t));
  return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p,opacity:a.opacity+(b.opacity-a.opacity)*p,color:mixColor(a.color,b.color,p),ease:b.ease};
}
export function render(p,t) {
  const grid=Array.from({length:p.height},()=>Array.from({length:p.width},()=>({ch:' ',color:''})));
  for(const l of p.layers) {
    if(l.hidden||t<l.start)continue;
    const s=pose(l,t),q=l.end<=l.start?1:clamp((t-l.start)/(l.end-l.start),0,1);
    const lines=l.text.split('\n');
    for(let y=0;y<lines.length;y++) {
      const chars=Array.from(lines[y]);
      for(let x=0;x<chars.length;x++) {
        const ch=chars[x];
        if(ch===' '||hash(x,y)>=s.opacity)continue;
        const context={x,y,t,q,width:chars.length};
        let cell=applyEffect({ch,dx:0,dy:0,visible:true},l.effect,l.strength??1,context);
        cell=applyEffect(cell,l.effect2??'none',l.strength2??1,context);
        if(!cell.visible)continue;
        const xx=Math.round(s.x+x+cell.dx),yy=Math.round(s.y+y+cell.dy);
        if(xx>=0&&xx<p.width&&yy>=0&&yy<p.height)grid[yy][xx]={ch:cell.ch,color:s.color};
      }
    }
  }
  return grid;
}

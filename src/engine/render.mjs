import { blankCell } from './raster.mjs';
import { applyEffect, hash, scatterDots } from './effects.mjs';
import { activeEffects, clipProgress } from './timeline.mjs';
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
// Optional hit map tracks the topmost object contributing each visible cell.
export function render(p,t,hitMap=null) {
  const grid=Array.from({length:p.height},()=>Array.from({length:p.width},()=>({ch:' ',color:''})));
  for(const l of p.layers) {
    if(l.hidden||t<l.start||(Array.isArray(l.effects)&&t>l.end))continue;
    const s=pose(l,t),clips=activeEffects(l,t);
    // Apply dot motion to the result of the existing cell effects. Overlapping
    // assembly clips use the larger spread. Never combine dots across layers.
    let spread=0;
    for(const c of clips)if(c.type==='dot-assemble'){
      spread=Math.max(spread,c.strength*(1-clipProgress(c,t))**2);
    }
    const dots=spread?new Uint16Array(p.width*p.height):null;
    const lines=l.text.split('\n');
    for(let y=0;y<lines.length;y++) {
      const chars=Array.from(lines[y]);
      for(let x=0;x<chars.length;x++) {
        const ch=chars[x];
        if(blankCell(ch)||hash(x,y)>=s.opacity)continue;
        let cell={ch,dx:0,dy:0,visible:true};
        for(const c of clips) {
          if(c.type==='dot-assemble')continue;
          const q=clipProgress(c,t);
          if(c.type==='fade-in'||c.type==='fade-out') {
            const alpha=1-c.strength*(c.type==='fade-in'?1-q:q);
            if(hash(x,y)>=alpha)cell.visible=false;
          } else cell=applyEffect(cell,c.type,c.strength,{x,y,t,q,width:chars.length});
        }
        if(!cell.visible)continue;
        const xx=Math.round(s.x+x+cell.dx),yy=Math.round(s.y+y+cell.dy);
        if(dots&&cell.ch>='⠁'&&cell.ch<='⣿'){
          scatterDots(dots,cell.ch,x,y,xx,yy,spread,p.width,p.height);
        }else if(xx>=0&&xx<p.width&&yy>=0&&yy<p.height){
          grid[yy][xx]={ch:cell.ch,color:s.color};
          if(hitMap)hitMap[yy][xx]=l.id??null;
          if(dots)dots[yy*p.width+xx]=256; // Reserve literal text in mixed artwork.
        }
      }
    }
    if(dots)for(let i=0;i<dots.length;i++){
      if(!dots[i]||dots[i]>255)continue;
      const x=i%p.width,y=Math.floor(i/p.width);
      grid[y][x]={ch:String.fromCharCode(0x2800+dots[i]),color:s.color};
      if(hitMap)hitMap[y][x]=l.id??null;
    }
  }
  return grid;
}

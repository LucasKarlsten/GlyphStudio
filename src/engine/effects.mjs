import { brailleBit } from './raster.mjs';
// Stateless effects. Every effect settles into the original artwork at progress 1.
export const EFFECTS = Object.freeze(['none','assemble','reveal','decode','wave','orbit','glitch','drop']);
export function hash(x,y,seed=0) {
  return ((Math.imul(x+17,73856093)^Math.imul(y+31,19349663)^Math.imul(seed+1,83492791))>>>0)/4294967296;
}
// Avalanche the coordinate hash for time-varying effects.
function noise(x,y,seed) {
  let n=(Math.imul(x+17,73856093)^Math.imul(y+31,19349663)^Math.imul(seed+1,83492791))>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
export function applyEffect(cell, effect, strength, {x,y,t,q,width}) {
  if (effect==='none' || strength===0 || q>=1) return cell;
  const h=hash(x,y), remaining=1-q;
  const result={...cell};
  switch(effect) {
    case 'assemble':
      result.dx+=(hash(x,y,2)-.5)*24*remaining**2*strength;
      result.dy+=(hash(x,y,3)-.5)*12*remaining**2*strength;
      if(q<h*.35*strength) result.visible=false;
      break;
    case 'reveal':
      if(x>=Math.ceil(width*(1-remaining*strength))) result.visible=false;
      break;
    case 'decode':
      if(q<h && (strength===1||hash(x,y,5)<strength)) result.ch='@#%01*+'[Math.floor(hash(x,y,Math.floor(t*20))*7)];
      break;
    case 'wave':
      result.dy+=Math.sin(x*.45+t*9)*2*remaining*strength;
      break;
    case 'orbit': {
      const angle=h*2*Math.PI+t*9;
      result.dx+=Math.cos(angle)*12*remaining**2*strength;
      result.dy+=Math.sin(angle)*5*remaining**2*strength;
      break;
    }
    case 'glitch': {
      const tick=Math.floor(t*16);
      if(noise(0,y,tick)<remaining*strength*.65) result.dx+=(noise(1,y,tick)-.5)*14*remaining*strength;
      if(noise(x,y,tick)<remaining*strength*.3) result.ch='#%+*'[Math.floor(h*4)];
      break;
    }
    case 'drop':
      result.dy-=8*(1-q*q)*strength*(.5+h*.5);
      break;
  }
  return result;
}

// Each dot has a stable launch offset in artwork coordinates. At zero spread
// the original 2x4 patterns re-form, regardless of playback direction or FPS.
export function scatterDots(buffer,ch,x,y,left,top,spread,width,height){
  const pattern=ch.charCodeAt(0)-0x2800;
  for(let j=0;j<4;j++)for(let i=0;i<2;i++){
    if(!(pattern&brailleBit(i,j)))continue;
    const u=2*x+i,v=4*y+j;
    const dx=2*left+i+Math.round((noise(u,v,11)-.5)*48*spread);
    const dy=4*top+j+Math.round((noise(u,v,12)-.5)*48*spread);
    if(dx<0||dy<0||dx>=2*width||dy>=4*height)continue;
    const index=Math.floor(dy/4)*width+Math.floor(dx/2);
    buffer[index]|=brailleBit(dx%2,dy%4);
  }
}

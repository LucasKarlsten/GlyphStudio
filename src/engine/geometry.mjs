import { blankCell } from './raster.mjs';
// Bounds cover non-space characters, not padding in the ASCII source.
export function artBounds(text) {
  let left=Infinity,top=Infinity,right=-1,bottom=-1;
  text.split('\n').forEach((row,y)=>Array.from(row).forEach((ch,x)=>{
    if(blankCell(ch))return;
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
  }));
  return right<0?null:{left,top,right,bottom,width:right-left+1,height:bottom-top+1};
}
export function fitsCanvas(text,width,height) {
  const b=artBounds(text);
  return !b||(b.width<=width&&b.height<=height);
}
export function boundPosition(text,x,y,width,height) {
  const b=artBounds(text);
  if(!b)return {x:Math.round(x),y:Math.round(y)};
  // Oversized art cannot fit; allow positioning to choose which part is visible.
  const limit=(v,min,max)=>Math.max(Math.min(min,max),Math.min(Math.max(min,max),Math.round(v)));
  return {x:limit(x,-b.left,width-1-b.right),y:limit(y,-b.top,height-1-b.bottom)};
}
export function positionFits(text,x,y,width,height) {
  const b=artBounds(text);
  return !b||(Math.round(x)+b.left>=0&&Math.round(y)+b.top>=0&&Math.round(x)+b.right<width&&Math.round(y)+b.bottom<height);
}
// Center coordinates refer to the visible artwork's center, rounded to the cell grid.
export function centerOrigin(text,width,height) {
  const b=artBounds(text);
  return b?{x:Math.floor((width-b.width)/2)-b.left,y:Math.floor((height-b.height)/2)-b.top}:{x:Math.floor(width/2),y:Math.floor(height/2)};
}
export function toCentered(text,x,y,width,height) {
  const o=centerOrigin(text,width,height);return {x:x-o.x,y:y-o.y};
}
export function fromCentered(text,x,y,width,height) {
  const o=centerOrigin(text,width,height);return {x:x+o.x,y:y+o.y};
}
export function recenterKeys(layer,oldWidth,oldHeight,width,height) {
  const a=centerOrigin(layer.text,oldWidth,oldHeight),b=centerOrigin(layer.text,width,height);
  return layer.keys.map(k=>({...k,x:k.x+b.x-a.x,y:k.y+b.y-a.y}));
}

 // Resample visible character cells; always use the original art for each drag update.
export function resizeArt(text,width,height){
 const b=artBounds(text);
 if(!b||!Number.isInteger(width)||!Number.isInteger(height)||width<1||width>100||height<1||height>35)throw Error('Invalid resize');
 const lines=text.split('\n').map(r=>Array.from(r));
 return Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>lines[b.top+Math.min(b.height-1,Math.floor((y+.5)*b.height/height))]?.[b.left+Math.min(b.width-1,Math.floor((x+.5)*b.width/width))]??' ').join('')).join('\n');
}
export function resizeFromCorner(text,corner,dx,dy){
 const b=artBounds(text);if(!b||!['nw','ne','sw','se'].includes(corner))throw Error('Invalid resize corner');
 const west=corner.includes('w'),north=corner.includes('n');
 const sx=(west?-dx:dx)/b.width,sy=(north?-dy:dy)/b.height;
 const scale=Math.max(Math.max(1/b.width,1/b.height),Math.min(100/b.width,35/b.height,1+(Math.abs(sx)>=Math.abs(sy)?sx:sy)));
 const width=Math.max(1,Math.min(100,Math.round(b.width*scale))),height=Math.max(1,Math.min(35,Math.round(b.height*scale)));
 const art=resizeArt(text,width,height);
 if(!artBounds(art))return {text,dx:0,dy:0};
 return {text:art,dx:b.left+(west?b.width-width:0),dy:b.top+(north?b.height-height:0)};
}
export function moveLayer(layers,id,direction){
 const i=layers.findIndex(l=>l.id===id),j=i+direction;
 if(i<0||![-1,1].includes(direction)||j<0||j>=layers.length)return false;
 [layers[i],layers[j]]=[layers[j],layers[i]];return true;
}

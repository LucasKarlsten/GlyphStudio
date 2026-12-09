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

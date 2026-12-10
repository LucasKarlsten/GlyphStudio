import { blankCell, rasterize } from './raster.mjs';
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

// Only pixel-encoded artwork can be scaled without repeating literal text.
export function resizeMode(text){
 const chars=Array.from(text).filter(c=>!blankCell(c)&&c!=='\n');
 if(!chars.length)return null;
 if(chars.every(c=>c.codePointAt(0)>=0x2800&&c.codePointAt(0)<=0x28ff))return 'braille';
 if(chars.every(c=>'▀▄█'.includes(c)))return 'block';
 if(chars.every(c=>c==='#'))return 'ascii';
 return null;
}
export function resizeArt(text,width,height){
 const b=artBounds(text),mode=resizeMode(text);
 if(!b||!mode||!Number.isInteger(width)||!Number.isInteger(height)||width<1||width>100||height<1||height>35)throw Error('Only pixel artwork can be resized');
 const [dx,dy]=mode==='braille'?[2,4]:mode==='block'?[1,2]:[1,1];
 const lines=text.split('\n').map(r=>Array.from(r)),bits=[[1,8],[2,16],[4,32],[64,128]];
 const pixel=(x,y)=>{
  const c=lines[b.top+Math.floor(y/dy)]?.[b.left+Math.floor(x/dx)]??' ';
  if(blankCell(c))return false;
  if(mode==='braille')return !!((c.codePointAt(0)-0x2800)&bits[y%dy][x%dx]);
  if(mode==='block')return !!(' ▀▄█'.indexOf(c)&(1<<(y%dy)));
  return c==='#';
 };
 const mask=Array.from({length:height*dy},(_,y)=>Array.from({length:width*dx},(_,x)=>pixel(Math.floor((x+.5)*b.width/width),Math.floor((y+.5)*b.height/height))));
 return rasterize(mask,mode);
}
export function resizeFromCorner(text,corner,dx,dy,maxWidth=100,maxHeight=35){
 const b=artBounds(text);if(!b||!resizeMode(text)||!['nw','ne','sw','se'].includes(corner))return {text,dx:0,dy:0};
 const west=corner.includes('w'),north=corner.includes('n');
 const sx=(west?-dx:dx)/b.width,sy=(north?-dy:dy)/b.height;
 const scale=Math.max(Math.max(1/b.width,1/b.height),Math.min(maxWidth/b.width,maxHeight/b.height,1+(Math.abs(sx)>=Math.abs(sy)?sx:sy)));
 const width=Math.max(1,Math.min(100,Math.round(b.width*scale))),height=Math.max(1,Math.min(35,Math.round(b.height*scale)));
 if(width===b.width&&height===b.height)return {text,dx:0,dy:0};
 const art=resizeArt(text,width,height),a=artBounds(art);
 if(!a)return {text,dx:0,dy:0};
 return {text:art,dx:west?b.right-a.right:b.left-a.left,dy:north?b.bottom-a.bottom:b.top-a.top};
}
export function moveLayer(layers,id,direction){
 const i=layers.findIndex(l=>l.id===id),j=i+direction;
 if(i<0||![-1,1].includes(direction)||j<0||j>=layers.length)return false;
 [layers[i],layers[j]]=[layers[j],layers[i]];return true;
}

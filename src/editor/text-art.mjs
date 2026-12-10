import { rasterize } from '../engine/raster.mjs';
export const TEXT_FONTS=Object.freeze({sans:'Arial, sans-serif',mono:'"Courier New", monospace',serif:'"Times New Roman", serif',display:'Georgia, serif',condensed:'"Arial Narrow", Impact, sans-serif'});
export function fontStyle(font,weight){
 if(!Object.hasOwn(TEXT_FONTS,font)||!['normal','bold'].includes(weight))throw Error('Invalid font settings');
 return weight+' 100px '+TEXT_FONTS[font];
}
export function textDimensions(w,h,cols){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!Number.isInteger(cols)||cols<8||cols>100)throw Error('Invalid text dimensions');
 const rows=Math.max(1,Math.ceil(cols*h/w/2));
 if(rows>35)throw Error('Text is too tall; reduce resolution');
 return {cols,rows};
}
export function textArt(value,mode,cols=32,font='sans',weight='bold'){
 if(typeof value!=='string'||!value.trim()||value.length>80||/[\u0000-\u001f\u007f]/.test(value))throw Error('Enter 1–80 characters on one line');
 if(mode==='classic'){if(/[^ -~]/.test(value))throw Error('Classic text requires printable ASCII');return value;}
 if(!['ascii','block','braille'].includes(mode)||!Object.hasOwn(TEXT_FONTS,font)||!['normal','bold'].includes(weight))throw Error('Invalid text settings');
 const [dx,dy]=mode==='braille'?[2,4]:mode==='block'?[1,2]:[1,1];
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const style=fontStyle(font,weight);ctx.font=style;
 const m=ctx.measureText(value),left=m.actualBoundingBoxLeft??0,right=m.actualBoundingBoxRight??m.width;
 const ascent=m.actualBoundingBoxAscent??80,descent=m.actualBoundingBoxDescent??20;
 const w=Math.max(1,left+right),h=Math.max(1,ascent+descent);
 const {rows}=textDimensions(w,h,cols);
 canvas.width=cols*dx;canvas.height=rows*dy;
 const sx=canvas.width/w,sy=sx*dy/(2*dx);
 ctx.font=style;ctx.fillStyle='white';ctx.textBaseline='alphabetic';
 ctx.setTransform(sx,0,0,sy,left*sx,(canvas.height-h*sy)/2+ascent*sy);
 ctx.fillText(value,0,0);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const mask=Array.from({length:canvas.height},(_,y)=>Array.from({length:canvas.width},(_,x)=>data[(y*canvas.width+x)*4+3]>64));
 const art=rasterize(mask,mode);if(!art.trim())throw Error('Text disappeared at this resolution; increase resolution');
 return art;
}

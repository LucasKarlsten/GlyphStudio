import { rasterize } from '../engine/raster.mjs';

const svgNS='http://www.w3.org/2000/svg';
const elements=new Set('svg g path rect circle ellipse line polyline polygon title desc'.split(' '));
const attributes=new Set(('id viewBox preserveAspectRatio width height x y x1 y1 x2 y2 cx cy r rx ry d points transform '+
  'fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-opacity stroke-miterlimit '+
  'stroke-dasharray stroke-dashoffset opacity color vector-effect version role aria-hidden aria-label').split(' '));

function checkDimensions(width,height){
  if(![width,height].every(n=>Number.isFinite(n)&&n>0&&n<=4096)||width*height>8_388_608){
    throw Error('Use an image up to 4096 px per side and 8 megapixels.');
  }
}

// Parse detached XML and allow only static geometry. Never mount imported markup.
function staticSvg(source){
  const unsupported='Use a static SVG with paths and shapes, or export it as PNG.';
  const xml=source.trim().replace(/^<\?xml\s[^?]*\?>/i,'');
  if(/<!(?:doctype|entity)|<\?/i.test(xml))throw Error(unsupported);
  const doc=new DOMParser().parseFromString(xml,'image/svg+xml');
  const root=doc.documentElement;
  if(root.localName!=='svg'||root.namespaceURI!==svgNS||doc.getElementsByTagName('*').length>3000)throw Error(unsupported);
  for(const node of doc.getElementsByTagName('*')){
    if(node.namespaceURI!==svgNS||!elements.has(node.localName)||(node!==root&&node.localName==='svg'))throw Error(unsupported);
    for(const {name,value} of node.attributes){
      if(node===root&&name==='xmlns'&&value===svgNS)continue;
      if(!attributes.has(name))throw Error(unsupported);
      if(['stroke','fill','color'].includes(name)&&!/^(?:#[a-f0-9]{3,8}|[a-z]+|rgba?\([\d.,%\s/]+\))$/i.test(value.trim()))throw Error(unsupported);
    }
  }
  const box=root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if(box&&(box.length!==4||!box.every(Number.isFinite)||box[2]<=0||box[3]<=0))throw Error('Invalid SVG viewBox.');
  const size=(name,index)=>{
    const value=root.getAttribute(name);
    return value==null||value==='100%'?box?.[index]:Number(value.replace(/px$/,''));
  };
  const width=size('width',2),height=size('height',3);
  checkDimensions(width,height);
  if(!box)root.setAttribute('viewBox','0 0 '+width+' '+height);
  root.setAttribute('width',width);
  root.setAttribute('height',height);
  return new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'});
}

function staticPng(bytes){
  const data=new DataView(bytes);
  if(data.byteLength<33||data.getUint32(0)!==0x89504e47||data.getUint32(4)!==0x0d0a1a0a||
     data.getUint32(8)!==13||data.getUint32(12)!==0x49484452)throw Error('Invalid PNG header.');
  checkDimensions(data.getUint32(16),data.getUint32(20));
  for(let offset=8;offset+12<=data.byteLength;offset+=12+data.getUint32(offset)){
    if(data.getUint32(offset+4)===0x6163544c)throw Error('Choose a still PNG instead of an animated PNG.');
  }
  return new Blob([bytes],{type:'image/png'});
}

export async function readArtwork(file){
  if(!file||!/\.(png|svg)$/i.test(file.name))throw Error('Choose one PNG or SVG file.');
  const svg=/\.svg$/i.test(file.name);
  if(file.size>(svg?512*1024:5*1024*1024))throw Error('Maximum size is 512 KiB for SVG or 5 MiB for PNG.');
  const blob=svg?staticSvg(await file.text()):staticPng(await file.arrayBuffer());
  const url=URL.createObjectURL(blob);
  try{
    const image=new Image();
    image.src=url;
    await image.decode();
    return image;
  }catch{
    throw Error('Unable to decode this image. Try another PNG or static SVG.');
  }finally{URL.revokeObjectURL(url);}
}

export function importMask(data,width,height,threshold,invert){
  return Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>{
    const i=4*(y*width+x);
    const light=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
    const ink=(invert?light:255-light)*data[i+3]/255;
    return ink>=threshold;
  }));
}

export function imageArt(image,mode,cols,threshold,invert){
  const [dx,dy]=mode==='braille'?[2,4]:mode==='block'?[1,2]:[1,1];
  // One terminal cell is approximately twice as tall as it is wide.
  const rows=cols*image.naturalHeight/(2*image.naturalWidth);
  if(rows>35)throw Error('Image is too tall. Reduce resolution.');
  const canvas=document.createElement('canvas');
  canvas.width=cols*dx;
  canvas.height=Math.ceil(rows)*dy;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  const height=Math.max(1,rows*dy);
  ctx.drawImage(image,0,(canvas.height-height)/2,canvas.width,height);
  const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
  const art=rasterize(importMask(data,canvas.width,canvas.height,threshold,invert),mode);
  if(!art.trim())throw Error('No visible pixels. Lower the threshold or invert the image.');
  return art;
}

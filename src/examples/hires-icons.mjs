import { rasterize } from '../engine/raster.mjs';
// Original geometric vector artwork, no third-party assets.
export const HIRES_ICONS=Object.freeze({
 Search:'<circle cx="42" cy="40" r="26"/><path d="M61 60L86 85"/>',
 Globe:'<circle cx="50" cy="50" r="38"/><ellipse cx="50" cy="50" rx="17" ry="38"/><path d="M12 50H88M20 30H80M20 70H80"/>',
 Shield:'<path d="M50 10L84 25V48Q84 73 50 91Q16 73 16 48V25Z M32 48L45 61L68 36"/>',
 Heart:'<path d="M50 87C30 68 9 53 9 32C9 9 38 7 50 30C62 7 91 9 91 32C91 53 70 68 50 87Z"/>',
 Rocket:'<path d="M50 7Q75 29 66 66L34 66Q25 29 50 7Z M30 48L14 76L35 68 M70 48L86 76L65 68 M40 76L50 95L60 76"/><circle cx="50" cy="37" r="9"/>',
 Cube:'<path d="M50 8L87 29V72L50 93L13 72V29Z M13 29L50 50L87 29M50 50V93"/>',
 Spark:'<path d="M50 6Q54 40 94 50Q54 55 50 94Q44 55 6 50Q44 44 50 6Z"/>',
 Link:'<path d="M43 32L59 16Q73 3 87 17Q100 31 85 45L68 62 M57 68L41 84Q27 97 13 83Q0 69 15 55L32 38 M34 66L66 34"/>',
 Terminal:'<rect x="8" y="17" width="84" height="66" rx="8"/><path d="M23 34L39 49L23 64M49 65H76"/>',
 Lock:'<rect x="20" y="43" width="60" height="46" rx="6"/><path d="M32 43V29a18 18 0 0 1 36 0v14M50 61V75"/><circle cx="50" cy="60" r="4"/>',
 Folder:'<path d="M8 25H39L48 35H92V83H8Z"/>',
 Code:'<path d="M32 24L8 50L32 76M68 24L92 50L68 76M60 14L40 86"/>',
 Diamond:'<path d="M50 7L93 50L50 93L7 50Z M7 50H93M30 50L50 7L70 50L50 93Z"/>',
 Cloud:'<path d="M25 79a17 17 0 0 1-3-34a29 29 0 0 1 56-3a19 19 0 0 1-2 37Z"/>',
 Check:'<path d="M15 49L39 73L85 23"/>',
 Signal:'<path d="M10 31Q50-4 90 31M23 47Q50 22 77 47M36 63Q50 49 64 63"/><circle cx="50" cy="82" r="4"/>'
});
export async function rasterIcon(name,cols=16,mode='braille',stroke=4){
 if(!Object.hasOwn(HIRES_ICONS,name)||!Number.isInteger(cols)||cols<8||cols>32||!['ascii','block','braille'].includes(mode)||!Number.isFinite(stroke)||stroke<2||stroke>10)throw Error('Invalid icon settings');
 const rows=Math.ceil(cols/2),[dx,dy]=mode==='braille'?[2,4]:mode==='block'?[1,2]:[1,1];
 const canvas=document.createElement('canvas');canvas.width=cols*dx;canvas.height=rows*dy;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const img=new Image();
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" preserveAspectRatio="none"><g fill="none" stroke="white" stroke-width="'+stroke+'" stroke-linecap="round" stroke-linejoin="round">'+HIRES_ICONS[name]+'</g></svg>';
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Icon rasterization failed'));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});
 ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const mask=Array.from({length:canvas.height},(_,y)=>Array.from({length:canvas.width},(_,x)=>data[(y*canvas.width+x)*4+3]>64));
 return rasterize(mask,mode);
}

// Unicode orders the bottom two dots after the first three rows.
const dots=[1,8,2,16,4,32,64,128];
export const brailleBit=(x,y)=>dots[2*y+x];

// Convert a binary pixel mask into single-column terminal glyphs.
// Blank cells are ordinary spaces, so existing compositing remains transparent.
export function rasterize(mask,mode='braille'){
  const h=mask.length,w=mask[0]?.length??0;
  if(!h||!w||mask.some(row=>row.length!==w))throw Error('Invalid pixel mask');
  if(!['ascii','block','braille'].includes(mode))throw Error('Unknown render mode');
  const [dx,dy]=mode==='braille'?[2,4]:mode==='block'?[1,2]:[1,1];
  const rows=[];
  for(let y=0;y<h;y+=dy){
    let row='';
    for(let x=0;x<w;x+=dx){
      let code=0;
      for(let j=0;j<dy;j++)for(let i=0;i<dx;i++)if(mask[y+j]?.[x+i])code|=mode==='braille'?brailleBit(i,j):1<<j;
      row+=mode==='braille'?(code?String.fromCharCode(0x2800+code):' '):mode==='block'?[' ','▀','▄','█'][code]:code?'#':' ';
    }
    rows.push(row);
  }
  return rows.join('\n');
}
export const supportedArt=text=>!/[^ -~\n\u2800-\u28ff▀▄█]/u.test(text);
export const blankCell=ch=>ch===' '||ch==='\u2800';

// One 16px grid for editor controls. Project glyphs are rendered separately.
const paths={
  undo:'M6 3 2 7l4 4M2 7h8q4 0 4 4v2',
  redo:'M10 3l4 4-4 4m4-4H6q-4 0-4 4v2',
  save:'M2 2h9l3 3v9H2zM5 2v5h6V2M5 14v-4h6v4',
  open:'M1 13V3h5l2 2h6v3M1 13l2-5h12l-2 5z',
  download:'M8 1v9M4 6l4 4 4-4M2 11v3h12v-3',
  canvas:'M1 3h14v10H1Z',
  reset:'M2 2v12M13 3 5 8l8 5Z',
  play:'M5 2l9 6-9 6Z',
  pause:'M4 3h2v10H4ZM10 3h2v10h-2Z',
  loop:'M2 7V4h12l-3-3m3 3-3 3m3 2v3H2l3 3m-3-3 3-3',
  plus:'M3 8h10M8 3v10',
  chevron:'M5 3l5 5-5 5',
  up:'M8 14V2M3 7l5-5 5 5',
  down:'M8 2v12M3 9l5 5 5-5',
  remove:'M2 4h12M6 2h4M4 6l1 8h6l1-8'
};
export function icon(name){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 16 16');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','icon icon-'+name);
  path.setAttribute('d',paths[name]??paths.canvas);
  svg.append(path);
  const dock={assets:[2,4,4,8],properties:[10,4,4,8],timeline:[2,9,12,3]}[name];
  if(dock){
    const fill=document.createElementNS(ns,'rect');
    ['x','y','width','height'].forEach((key,i)=>fill.setAttribute(key,dock[i]));
    svg.append(fill);
  }
  return svg;
}

import { imageArt, readArtwork } from './import-art.mjs';
import { icon } from './icons.mjs';
import { textArt, TEXT_FONTS } from './text-art.mjs';
import { HIRES_ICONS, rasterIcon } from '../examples/hires-icons.mjs';
import { artBounds, fitsCanvas, boundPosition, positionFits, centerOrigin, toCentered, fromCentered, recenterKeys, resizeFromCorner, resizeMode, moveLayer } from '../engine/geometry.mjs';
import { ICONS, iconText } from '../examples/default-icons.mjs';
import { pose, render } from '../engine/render.mjs';
import { DEFAULT_COLOR, PROJECT_LIMITS, validateProject } from '../engine/project.mjs';
import { CLIP_TYPES, MAX_CLIPS, migrateProject, adjustClip, adjustObject, pasteItem, clamp } from '../engine/timeline.mjs';
import { snapTime, moveKeyframe, stepFrame } from '../engine/keyframes.mjs';
import { loadStartupProject } from '../examples/startup.mjs';
import { createTimelineDemo } from '../examples/timeline-demo.mjs';
import { createBlankProject } from '../examples/blank.mjs';
import { bindOnboarding } from './onboarding.mjs';
import { exportBash } from '../exporters/bash.mjs';
import { PRESETS, presetClips } from '../engine/presets.mjs';
import { exportGlyph } from '../exporters/glyph.mjs';

const $=id=>document.getElementById(id);
const names={'dot-assemble':'Dot assembly','assemble':'Particle assembly','orbit':'Orbital assembly','drop':'Gravity drop','fade-in':'Fade in','fade-out':'Fade out','glitch':'Glitch','wave':'Wave','reveal':'Reveal','decode':'Decode'};
const effectColors={'dot-assemble':'--teal',assemble:'--green',orbit:'--green',drop:'--teal',glitch:'--mauve',wave:'--blue',decode:'--peach',reveal:'--peach','fade-in':'--pink','fade-out':'--pink'};
// Show the finished composition on startup. Play restarts at zero from the end.
let project=await loadStartupProject(),time=project.duration,selected=null,selection='none',clipId=null,keyTime=null,playing=false,raf=0,origin=0;
const collapsed=new Set(),past=[],future=[];
let clipboard=null,hitMap=[],stageDrag=null;
const object=()=>project.layers.find(l=>l.id===selected);
const clip=()=>object()?.effects.find(c=>c.id===clipId);
const msg=(text,error=false)=>{
  $('message').textContent=text;
  $('message').classList.toggle('error',error);
};
const fail=error=>msg(error.message,true);
const uid=()=>globalThis.crypto?.randomUUID?.()??'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const key=(t,x=0,y=0,opacity=1,color=DEFAULT_COLOR,ease='out')=>({t,x,y,opacity,color,ease});
const clone=()=>structuredClone(project);
for(const control of document.querySelectorAll('[data-icon]')){
  control.prepend(icon(control.dataset.icon));
}
function updateTransport(){
  $('play').replaceChildren(icon(playing?'pause':'play'));
  $('play').setAttribute('aria-label',playing?'Pause':'Play');
}
function paintRange(input){
  const min=Number(input.min),max=Number(input.max);
  const percent=max>min?100*(input.valueAsNumber-min)/(max-min):0;
  input.style.setProperty('--progress',percent+'%');
}
document.addEventListener('input',event=>{
  if(event.target.type==='range')paintRange(event.target);
});
for(const input of document.querySelectorAll('input[type=range]'))paintRange(input);
function stop(){
  if(!playing)return;
  playing=false;
  cancelAnimationFrame(raf);
  updateTransport();
}
// Lets the tour follow edits, selection and playback. Set once the tour is ready.
let followTour=()=>{};
function record(before){past.push(before);if(past.length>100)past.shift();future.length=0;updateHistory();}
let baseline=JSON.stringify(project), cleanLabel='Unchanged';
function warn(event){
  event.preventDefault();
  event.returnValue=true;
}
function updateState(){
  const dirty=JSON.stringify(project)!==baseline;
  $('state').classList.toggle('dirty',dirty);
  // A requested download is not proof that the file was saved.
  $('state').classList.toggle('clean',!dirty&&cleanLabel!=='Download requested');
  $('state').textContent=dirty?'Unsaved changes':cleanLabel;
  if(dirty)window.addEventListener('beforeunload',warn);
  else window.removeEventListener('beforeunload',warn);
}
function markClean(label){
  baseline=JSON.stringify(project);
  cleanLabel=label;
  updateState();
}
function updateHistory(){updateState();$('undo').disabled=!past.length;$('redo').disabled=!future.length;}
function repairSelection(){if(!object()){selected=null;selection='none';clipId=null;keyTime=null;}if(selection==='clip'&&!clip())selection='object';if(selection==='key'&&!object()?.keys.some(k=>k.t===keyTime))selection='object';time=clamp(time,0,project.duration);}
function change(fn){stop();msg('');const before=clone();try{fn();validateProject(project);record(before);repairSelection();draw();}catch(e){project=before;repairSelection();draw();fail(e);}}
function history(from,to){if(!from.length)return;stop();msg('');to.push(clone());project=from.pop();repairSelection();draw();}
$('undo').onclick=()=>history(past,future);$('redo').onclick=()=>history(future,past);
// Keep terminal elements and text nodes alive across playback, scrubs and edits.
let cells=[],previousFrame=[];
function resizePreview(){
  const {width,height}=project,pre=$('preview');
  pre.style.width=width+'ch';
  pre.style.height=(height*1.22)+'em';
  const fragment=document.createDocumentFragment();
  cells=Array.from({length:height},()=>{
    const line=element('span','terminal-row');
    fragment.append(line);
    return Array.from({length:width},()=>{
      const cell=element('span','terminal-cell',' ');
      line.append(cell);
      return cell;
    });
  });
  pre.replaceChildren(fragment);
  hitMap=Array.from({length:height},()=>Array(width));
  previousFrame=[];
}
function preview(){
  if(cells.length!==project.height||cells[0].length!==project.width)resizePreview();
  // Clear hits even when two overlapping layers produce identical glyphs.
  for(const row of hitMap)row.fill(null);
  const grid=render(project,time,hitMap);
  for(let y=0;y<grid.length;y++){
    const row=grid[y],before=previousFrame[y];
    for(let x=0;x<row.length;x++){
      const next=row[x],old=before?.[x];
      if(next.ch!==old?.ch)cells[y][x].firstChild.data=next.ch;
      if(next.color!==old?.color)cells[y][x].style.color=next.color;
    }
  }
  previousFrame=grid;
  updateSelectionOutline();
  $('seek').value=time;
  paintRange($('seek'));
  $('now').textContent=time.toFixed(3);
  $('track-time').textContent=time.toFixed(3)+' s';
  document.querySelectorAll('.playhead').forEach(e=>e.style.left=100*time/project.duration+'%');
  const handle=$('playhead-handle');if(handle){handle.setAttribute('aria-valuenow',String(time));handle.setAttribute('aria-valuetext',time.toFixed(3)+' seconds');}
  followTour();
}
function updateSelectionOutline(){
  const l=object(),pre=$('preview'),overlay=$('selection-outline');
  if(!l||l.hidden||time<l.start||time>l.end){overlay.hidden=true;return;}
  const b=artBounds(l.text);if(!b){overlay.hidden=true;return;}
  const p=pose(l,time),x=Math.round(p.x)+b.left,y=Math.round(p.y)+b.top;
  const left=Math.max(0,x),top=Math.max(0,y),right=Math.min(project.width,x+b.width),bottom=Math.min(project.height,y+b.height);
  overlay.hidden=right<=left||bottom<=top;
  overlay.style.left=left/project.width*100+'%';overlay.style.top=top/project.height*100+'%';
  overlay.style.width=Math.max(0,right-left)/project.width*100+'%';overlay.style.height=Math.max(0,bottom-top)/project.height*100+'%';
  overlay.classList.toggle('clipped',!positionFits(l.text,p.x,p.y,project.width,project.height));
  overlay.classList.toggle('resizable',!!resizeMode(l.text)&&positionFits(l.text,p.x,p.y,project.width,project.height));
}
function stagePoint(e){
  const r=$('preview').getBoundingClientRect();
  return {x:(e.clientX-r.left)/r.width*project.width,y:(e.clientY-r.top)/r.height*project.height};
}
function bindStage(){
  const surface=$('canvas-surface');
  surface.onpointerdown=e=>{
    if(e.button!==0||stageDrag)return;
    const point=stagePoint(e),x=Math.floor(point.x),y=Math.floor(point.y);
    const corner=e.target.dataset.resize;
    if(corner&&object()&&resizeMode(object().text)){
      e.preventDefault();stop();const l=object();selection='object';clipId=null;keyTime=null;
      const b=artBounds(l.text),p=pose(l,time),x=Math.round(p.x)+b.left,y=Math.round(p.y)+b.top;
      stageDrag={pointer:e.pointerId,point,before:clone(),keys:structuredClone(l.keys),layerId:l.id,corner,text:l.text,moved:false,maxWidth:corner.includes('w')?x+b.width:project.width-x,maxHeight:corner.includes('n')?y+b.height:project.height-y};
      surface.setPointerCapture(e.pointerId);surface.focus({preventScroll:true});return;
    }
    let id=hitMap[y]?.[x],l=object();
    // Clicking an empty cell inside the selected object's base bounds also permits moving sparse art.
    if(!id&&l&&!l.hidden&&time>=l.start&&time<=l.end){
      const b=artBounds(l.text),p=pose(l,time);
      if(b&&x>=Math.round(p.x)+b.left&&x<=Math.round(p.x)+b.right&&y>=Math.round(p.y)+b.top&&y<=Math.round(p.y)+b.bottom)id=l.id;
    }
    if(!id){deselect();return;}
    e.preventDefault();stop();selected=id;selection='object';clipId=null;keyTime=null;l=object();
    const p=pose(l,time);
    stageDrag={pointer:e.pointerId,point,pose:{...p},before:clone(),keys:structuredClone(l.keys),layerId:id,at:snapTime(time,project.duration,project.fps),moved:false};
    surface.setPointerCapture(e.pointerId);surface.focus({preventScroll:true});surface.classList.add('dragging');draw();
  };
  surface.onpointermove=e=>{
    const d=stageDrag;if(!d||d.pointer!==e.pointerId)return;
    const l=project.layers.find(o=>o.id===d.layerId),p=stagePoint(e);
    const dx=Math.round(p.x-d.point.x),dy=Math.round(p.y-d.point.y);
    if(!d.moved&&dx===0&&dy===0)return;
    d.moved=true;
    if(d.corner){const next=resizeFromCorner(d.text,d.corner,dx,dy,d.maxWidth,d.maxHeight);l.text=next.text;l.keys=d.keys.map(k=>({...k,x:k.x+next.dx,y:k.y+next.dy}));preview();inspect();return;}
    const pos=boundPosition(l.text,d.pose.x+dx,d.pose.y+dy,project.width,project.height);
    if(d.keys.length===1){l.keys=[{...d.keys[0],...pos}];}
    else{
      const k={...d.pose,...pos,t:d.at,ease:d.pose.ease??'out'};
      l.keys=d.keys.filter(k=>Math.abs(k.t-d.at)>.001).concat(k).sort((a,b)=>a.t-b.t);
      time=d.at;
    }
    preview();inspect();
  };
  const cancel=()=>{
    if(!stageDrag)return;
    project=stageDrag.before;stageDrag=null;surface.classList.remove('dragging');draw();
  };
  surface.onpointercancel=surface.onlostpointercapture=cancel;
  surface.onpointerup=e=>{
    if(!stageDrag||stageDrag.pointer!==e.pointerId)return;
    const d=stageDrag;stageDrag=null;surface.classList.remove('dragging');
    if(d.moved){try{validateProject(project);record(d.before);msg(d.corner?'Object resized.':object().keys.length===1?'Object moved.':'Position keyframe set at '+time.toFixed(3)+'s.');}catch(err){project=d.before;fail(err);}}
    draw();
  };
}
function seek(t){stop();time=clamp(t,0,project.duration);preview();inspect();}
function deselect(){if(selected===null)return;selected=null;selection='none';clipId=null;keyTime=null;draw();}
function select(id,kind='object',value=null){selected=id;selection=kind;clipId=kind==='clip'?value:null;keyTime=kind==='key'?value:null;draw();}
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function button(text,fn,cls=''){
  const e=element('button',cls,text);
  if(cls==='set-key')e.prepend(icon('plus'));
  if(fn===removeSelection){e.classList.add('remove');e.prepend(icon('remove'));}
  e.onclick=fn;
  return e;
}
// Committing rebuilds the inspector. Let Tab or a full click reach its target first.
let queued=null,pressing=false;
function flushCommit(){
  const commit=queued;
  queued=null;
  commit?.();
}
function queueCommit(commit){
  flushCommit();
  queued=commit;
  if(!pressing)setTimeout(flushCommit);
}
document.addEventListener('pointerdown',()=>{pressing=true;},true);
document.addEventListener('click',flushCommit,true);
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,()=>{
  pressing=false;
  setTimeout(flushCommit);
},true);
function field(parent,label,value,fn,options={}){
  const wrap=element('label','field');
  wrap.append(element('span','',label));
  let input;
  if(options.choices){input=element('select');for(const [v,n] of options.choices){const opt=element('option','',n);opt.value=v;input.append(opt);}}
  else if(options.type==='textarea'){input=element('textarea');input.spellcheck=false;}
  else{input=element('input');input.type=options.type??'number';if(options.min!==undefined)input.min=options.min;if(options.max!==undefined)input.max=options.max;if(options.step!==undefined)input.step=options.step;}
  input.value=value;
  input.dataset.focus=label;
  if(input.type==='range'){
    const output=element('output','',Number(value).toFixed(2));
    input.addEventListener('input',()=>output.value=input.valueAsNumber.toFixed(2));
    wrap.classList.add('slider');
    wrap.append(output);
    paintRange(input);
  }
  if(input.type==='color'){
    const swatch=element('span','swatch',value.toUpperCase());
    swatch.style.setProperty('--color',value);
    wrap.append(swatch);
    input.setAttribute('aria-label',label);
  }
  input.committed=input.value;
  input.commit=()=>{
    if(input.value===input.committed)return;
    const v=input.type==='number'||input.type==='range'?Number(input.value):input.value;
    if(typeof v==='number'&&!Number.isFinite(v))return;
    input.committed=input.value;
    fn(v);
  };
  input.onchange=()=>queueCommit(input.commit);
  input.onkeydown=e=>{
    if(e.key!=='Enter'||e.isComposing||input.tagName!=='INPUT')return;
    e.preventDefault();
    input.commit();
    // Release focus so Space and the arrow keys control playback again.
    document.activeElement.blur();
  };
  wrap.insertBefore(input,wrap.querySelector('output'));
  parent.append(wrap);
  return input;
}
function copySelection(){
  const l=object();if(!l)return;
  const value=selection==='clip'?clip():selection==='key'?l.keys.find(k=>k.t===keyTime):l;
  if(!value)return;
  clipboard={kind:selection,value:structuredClone(value)};
  msg('Copied '+(selection==='object'?l.name:selection==='clip'?names[value.type]:'keyframe')+'.');
}
function pasteSelection(){
  if(!clipboard)return;
  if(clipboard.kind!=='object'&&!object()){msg('Select a target object first.');return;}
  change(()=>{
    const kind=clipboard.kind,l=object(),at=snapTime(time,project.duration,project.fps);
    if(kind==='object'){
      if(project.layers.length>=50)throw Error('Object limit reached');
      const pasted=pasteItem(clipboard,at,project.duration,uid);
      project.layers.splice(l?project.layers.indexOf(l)+1:project.layers.length,0,pasted);selected=pasted.id;selection='object';time=pasted.start;
    }else if(kind==='clip'){
      if(l.effects.length>=MAX_CLIPS)throw Error('Effect limit reached');
      const pasted=pasteItem(clipboard,at,project.duration,uid);
      l.effects.push(pasted);selection='clip';clipId=pasted.id;time=pasted.start;
    }else{
      const pasted=pasteItem(clipboard,at,project.duration,uid);
      if(l.keys.some(k=>Math.abs(k.t-pasted.t)<.0005))throw Error('A keyframe already occupies that time');
      l.keys.push(pasted);l.keys.sort((a,b)=>a.t-b.t);selection='key';keyTime=pasted.t;time=pasted.t;
    }
    collapsed.delete(selected);msg('Pasted '+kind+'.');
  });
}
function removeSelection(){
  const l=object();if(!l)return;
  change(()=>{
    if(selection==='clip'){
      const index=l.effects.findIndex(c=>c.id===clipId);if(index<0)return;
      l.effects.splice(index,1);
      const next=l.effects[Math.min(index,l.effects.length-1)];
      selection=next?'clip':'object';clipId=next?.id??null;
    }else if(selection==='key'){
      if(l.keys.length<2)throw Error('Keep at least one keyframe');
      l.keys=l.keys.filter(k=>k.t!==keyTime);selection='object';keyTime=null;
    }else{
      if(project.layers.length<2)throw Error('Keep at least one object');
      const index=project.layers.indexOf(l);project.layers.splice(index,1);
      selected=project.layers[Math.min(index,project.layers.length-1)].id;selection='object';
    }
  });
}
function inspect(){
  const p=$('inspector'),active=document.activeElement;
  const focus=p.contains(active)?active.dataset.focus:null;
  buildInspector(p);
  showColor();
  if(focus)p.querySelector('[data-focus="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
}
let artOpen=false;
// Keep the source glyphs available without pushing the transform out of view.
function artworkDetails(parent,l){
  const details=element('details'),sample=element('pre','art-sample');
  details.open=artOpen;
  details.append(element('summary','','Artwork'));
  sample.setAttribute('aria-hidden','true');
  sample.style.color=editedKey(l).k.color;
  details.append(sample);
  field(details,'Glyph art (raw)',l.text,v=>change(()=>l.text=v),{type:'textarea'});
  if(!resizeMode(l.text))details.append(element('p','hint','Literal text and classic art are fixed-size terminal cells. Convert text to Braille or half-block art to resize.'));
  parent.append(details);
  drawArt(sample,l.text);
  details.ontoggle=()=>{artOpen=details.open;sizeArt(sample);};
}
// The keyframe an edit applies to. Between keys it is a new one, added by commitKey.
function editedKey(l){
  const at=selection==='key'?keyTime:snapTime(time,project.duration,project.fps);
  const existing=selection!=='key'&&l.keys.length===1?l.keys[0]:l.keys.find(k=>k.t===at);
  return {at,existing,k:existing??{...pose(l,at),t:at}};
}
function commitKey(l,{at,k},values){
  if(!l.keys.includes(k)){l.keys.push(k);l.keys.sort((a,b)=>a.t-b.t);}
  if(l.keys.length>1||selection==='key')time=at;
  Object.assign(k,values);
}
// One color for the preview, the picker and the artwork you add. A selected object lends its own.
let assetColor=DEFAULT_COLOR;
const colorInput=field($('asset-color'),'Color',DEFAULT_COLOR,color=>{
  const l=object();
  if(l)change(()=>commitKey(l,editedKey(l),{color}));
  else{assetColor=color;showColor();}
},{type:'color'});
colorInput.setAttribute('aria-describedby','color-target');
colorInput.addEventListener('input',()=>paintColor(colorInput.value));
function paintColor(color){
  const swatch=$('asset-color').querySelector('.swatch');
  swatch.textContent=color.toUpperCase();
  swatch.style.setProperty('--color',color);
  $('icon-preview').style.color=color;
}
function showColor(){
  const l=object(),target=l&&editedKey(l),color=target?target.k.color:assetColor;
  colorInput.value=colorInput.committed=color;
  paintColor(color);
  $('color-target').textContent=!l?'For the next object you add.':
    'Edits '+l.name+(l.keys.length===1?'':' · '+(target.existing?'key':'adds key')+' at '+target.at.toFixed(3)+' s');
}
function buildInspector(p){
  const l=object();
  $('icon-replace').title=l?'Replace art on '+l.name:'Select an object to replace its art';
  $('effects-hint').textContent=l?'Click to add to '+l.name+' at the playhead.':'Select an object to add by click, or drag onto a track.';
  $('preset-hint').textContent=l?'Adds editable clips to '+l.name+' and keeps its effects.':'Select an object to apply a preset.';
  p.replaceChildren();$('icon-replace').disabled=!l||assetText===null;$('apply-preset').disabled=!l;for(const b of $('effects').querySelectorAll('button'))b.setAttribute('aria-description',l?'Click to add or drag onto an object':'Drag onto an object or select an object first');if(!l){$('inspector-title').replaceChildren();p.append(element('p','hint','Select an object, effect or keyframe to edit its properties.'));return;}
  const subject=element('strong','',l.name);
  subject.title=l.name;
  const detail=element('span','detail '+selection+'-detail',selection==='clip'?names[clip().type]:selection==='key'?'Key '+keyTime.toFixed(3)+' s':'Object');
  if(selection==='clip')detail.style.setProperty('--effect-color','var('+effectColors[clip().type]+')');
  $('inspector-title').replaceChildren(element('span','corners'),subject,detail);
  if(selection==='clip'&&clip()){
    const c=clip();
    const types=CLIP_TYPES.filter(type=>type===c.type||supportsEffect(l,type));
    field(p,'Effect',c.type,v=>change(()=>c.type=v),{choices:types.map(v=>[v,names[v]])});
    field(p,'Start (s)',c.start,v=>change(()=>Object.assign(c,adjustClip(c,'start',v,project.duration))),{min:0,max:project.duration,step:.01});
    field(p,'End (s)',c.end,v=>change(()=>Object.assign(c,adjustClip(c,'end',v,project.duration))),{min:0,max:project.duration,step:.01});
    field(p,'Strength',c.strength,v=>change(()=>c.strength=clamp(v,0,1)),{type:'range',min:0,max:1,step:.05});
    if(c.type==='dot-assemble')p.append(element('p','hint','Assembles individual Braille dots. Other characters stay in place.'));
    p.append(button('Remove effect',removeSelection));
    return;
  }
  if(selection==='object'){
    field(p,'Name',l.name,v=>change(()=>l.name=v),{type:'text'});
  }
  const {at,existing,k}=editedKey(l);
  if(selection==='key'||l.keys.length===1){
    p.append(element('h2','',selection==='key'?'Transform':'Object transform'));
  }else{
    const label=existing?'Keyed':'Interpolated · edits add key';
    p.append(element('h2',existing?'keyed':'interpolated',label+' at '+at.toFixed(3)+' s'));
  }
  const values={...k,...toCentered(l.text,k.x,k.y,project.width,project.height)};
  const position=element('div','position');
  position.append(element('span','','Position'));
  p.append(position);
  for(const [prop,label] of [['x','X'],['y','Y'],['opacity','Opacity'],['ease','Easing']]){
    const opts=prop==='ease'?{choices:[['linear','Linear'],['in','Ease in'],['out','Ease out'],['inout','Ease in/out']]}:prop==='opacity'?{min:0,max:1,step:.05}:{step:1};
    const axis=prop==='x'||prop==='y';
    const value=prop==='opacity'&&Number.isInteger(k.opacity*100)?k.opacity.toFixed(2):values[prop];
    const control=field(axis?position:p,label,value??'out',v=>{
      values[prop]=v;
      change(()=>{
        const pos=axis&&fromCentered(l.text,values.x,values.y,project.width,project.height);
        commitKey(l,{at,k},axis?boundPosition(l.text,pos.x,pos.y,project.width,project.height):{[prop]:v});
      });
    },opts);
    if(axis){
      control.title=label+' (center = 0)';
      control.setAttribute('aria-label',control.title);
    }
  }
  if(selection==='key'){
    field(p,'Time (s)',Number.isInteger(k.t*1000)?k.t.toFixed(3):k.t,v=>change(()=>{l.keys=moveKeyframe(l.keys,k.t,v,project.duration,project.fps);keyTime=snapTime(v,project.duration,project.fps);time=keyTime;}),{min:0,max:project.duration,step:.01}).classList.add('key-time');
    p.append(button('Delete keyframe',removeSelection));
  }else{
    p.append(button('Set keyframe',()=>change(()=>{const t=snapTime(time,project.duration,project.fps);l.keys=l.keys.filter(k=>Math.abs(k.t-t)>.001);const pos=fromCentered(l.text,values.x,values.y,project.width,project.height),bounded=boundPosition(l.text,pos.x,pos.y,project.width,project.height);l.keys.push(key(t,bounded.x,bounded.y,values.opacity,values.color,values.ease));l.keys.sort((a,b)=>a.t-b.t);selection='key';keyTime=t;time=t;}),'set-key'));
    p.append(element('h2','','Visibility'));
    field(p,'From (s)',l.start,v=>change(()=>l.start=clamp(v,0,l.end)),{min:0,max:project.duration,step:.01});
    field(p,'Until (s)',l.end,v=>change(()=>l.end=clamp(v,l.start,project.duration)),{min:0,max:project.duration,step:.01});
    artworkDetails(p,l);
    p.append(button('Delete object',removeSelection));
  }
}
function supportsEffect(layer,type){
  return type!=='dot-assemble'||/[⠁-⣿]/u.test(layer.text);
}
function addEffect(type,id=selected,start=time){
  if(!CLIP_TYPES.includes(type))return;
  if(!id){msg('Select an object or drag the effect onto its track.');return;}
  change(()=>{
    const l=project.layers.find(o=>o.id===id);
    if(!l||l.effects.length>=MAX_CLIPS)throw Error('Effect limit reached');
    if(!supportsEffect(l,type))throw Error('Dot assembly needs Braille artwork. Choose Braille HD first.');
    const length=Math.min(1,project.duration);
    const latest=project.duration-length;
    const actual=clamp(snapTime(start,project.duration,project.fps),0,latest);
    const c={id:uid(),type,start:actual,end:actual+length,strength:1};
    l.effects.push(c);
    if(type==='dot-assemble')time=actual;
    const reason=length<1?' · shortened to project duration.':
      start>latest?' · shifted earlier to fit before project end.':'';
    msg(names[type]+' · '+actual.toFixed(2)+'–'+c.end.toFixed(2)+' s'+reason);
    selected=id;selection='clip';clipId=c.id;collapsed.delete(id);
  });
}
function at(e,rail){const r=rail.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width*project.duration,0,project.duration);}
function row(label,cls=''){const r=element('div','track '+cls),title=element('div','track-label',label),rail=element('div','rail');r.append(title,rail);rail.append(element('div','playhead'));return {r,title,rail};}
function position(bar,start,end){bar.style.left=100*start/project.duration+'%';bar.style.width=100*(end-start)/project.duration+'%';}
function bindClip(bar,rail,l,c,kind='clip',group=null){
  let drag=null;
  bar.onpointerdown=e=>{if(e.button!==0)return;e.stopPropagation();stop();bar.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,mode:e.target.dataset.edge??'move',original:structuredClone(c),before:clone()};selected=l.id;selection=kind;clipId=kind==='clip'?c.id:null;};
  bar.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=(e.clientX-drag.x)/rail.clientWidth*project.duration;if(Math.abs(e.clientX-drag.x)<3&&!drag.moved)return;drag.moved=true;const original=drag.original,base=drag.mode==='end'?original.end:original.start;Object.assign(c,(kind==='object'?adjustObject:adjustClip)(original,drag.mode,snapTime(base+d,project.duration,project.fps),project.duration));msg(c.start.toFixed(3)+' – '+c.end.toFixed(3)+' s');position(bar,c.start,c.end);if(kind==='object'&&group){group.querySelectorAll('.effect-clip').forEach((el,i)=>position(el,c.effects[i].start,c.effects[i].end));group.querySelectorAll('.key').forEach((el,i)=>el.style.left=100*c.keys[i].t/project.duration+'%');}preview();};
  bar.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;e.stopPropagation();if(drag.moved){try{validateProject(project);record(drag.before);}catch(err){project=drag.before;fail(err);}}drag=null;draw();};
  bar.onpointercancel=()=>{if(drag){Object.assign(c,drag.original);drag=null;draw();}};
  bar.onclick=e=>{e.stopPropagation();if(e.detail===0)select(l.id,kind,kind==='clip'?c.id:null);};
}
function bindKey(dot,rail,l,k){
  let drag=null;
  dot.onpointerdown=e=>{if(e.button!==0)return;stop();e.stopPropagation();dot.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,to:k.t};};
  dot.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;if(Math.abs(e.clientX-drag.x)<3&&!drag.moved)return;drag.moved=true;drag.to=snapTime(at(e,rail),project.duration,project.fps);dot.style.left=100*drag.to/project.duration+'%';time=drag.to;preview();};
  dot.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;e.stopPropagation();const target=drag.to;drag=null;selected=l.id;selection='key';keyTime=k.t;time=k.t;if(target===k.t){draw();return;}change(()=>{l.keys=moveKeyframe(l.keys,k.t,target,project.duration,project.fps);keyTime=target;time=target;});};
  dot.onpointercancel=()=>{drag=null;draw();};dot.onclick=e=>{e.stopPropagation();if(e.detail===0){time=k.t;select(l.id,'key',k.t);}};
}
function bindScrub(rail){
  let pointer=null;
  rail.onpointerdown=e=>{
    if(e.button!==0||pointer!==null)return;
    e.preventDefault();stop();
    pointer=e.pointerId;rail.setPointerCapture(pointer);
    $('playhead-handle').focus({preventScroll:true});
    seek(snapTime(at(e,rail),project.duration,project.fps));
  };
  rail.onpointermove=e=>{if(pointer===e.pointerId)seek(snapTime(at(e,rail),project.duration,project.fps));};
  rail.onpointerup=e=>{if(pointer!==e.pointerId)return;seek(snapTime(at(e,rail),project.duration,project.fps));pointer=null;};
  rail.onpointercancel=rail.onlostpointercapture=()=>{pointer=null;};
}
const tracksRoot=$('tracks');
function showTrackSelection(){
  const l=object();
  const part=selection==='key'?'Keyframe':selection==='clip'&&clip()?names[clip().type]:'Object';
  $('track-name').textContent=l?l.name+' / '+part:'';
}
function describeTrack(event){
  const button=event.target.closest('button');
  if(button)$('track-name').textContent=button.getAttribute('aria-label')||button.title;
}
tracksRoot.onfocusin=tracksRoot.onpointerover=describeTrack;
tracksRoot.onfocusout=tracksRoot.onpointerleave=showTrackSelection;
function timeline(){
  const tracks=$('tracks'),scroll=tracks.scrollTop,left=tracks.scrollLeft;
  const active=document.activeElement, focus=tracks.contains(active)?active.dataset.focus:null;
  showTrackSelection();
  tracks.replaceChildren();
  const ruler=row('Layers','ruler');
  const frames=Math.ceil(project.duration*project.fps);
  const stride=Math.ceil(frames/((tracks.clientWidth<500?2:4)*Number($('scale').value)));
  const ticks=[0];
  for(let i=stride;i<=frames-stride*.7;i+=stride)ticks.push(i/project.fps);
  ticks.push(project.duration);
  for(const t of ticks){
    const tick=element('span','tick',t.toFixed(2));
    tick.style.left=100*t/project.duration+'%';
    if(t===project.duration)tick.classList.add('endpoint');
    ruler.rail.append(tick);
  }
  const minor=Math.max(1,Math.round(stride/10));
  for(let i=minor;i<frames;i+=minor){
    const tick=element('span','minor');
    tick.style.left=100*i/project.fps/project.duration+'%';
    ruler.rail.append(tick);
  }
  const handle=element('div','playhead playhead-handle');handle.id='playhead-handle';handle.tabIndex=0;handle.setAttribute('role','slider');handle.setAttribute('aria-label','Timeline playhead');handle.setAttribute('aria-valuemin','0');handle.setAttribute('aria-valuemax',String(project.duration));handle.title='Drag to scrub · Left/Right to step frames';ruler.rail.append(handle);bindScrub(ruler.rail);tracks.append(ruler.r);
  for(const l of [...project.layers].reverse()){
    const group=element('div','object-group');
    group.dataset.layer=l.id;
    group.classList.toggle('current',l.id===selected);
    const a=row('','object-track');
    const toggle=button('',()=>{
      if(!collapsed.delete(l.id))collapsed.add(l.id);
      draw();
    },'collapse');
    a.title.append(toggle,button(l.name,()=>select(l.id),'object-label'));
    toggle.append(icon('chevron'));
    toggle.setAttribute('aria-expanded',String(!collapsed.has(l.id)));
    toggle.setAttribute('aria-label',(collapsed.has(l.id)?'Expand ':'Collapse ')+l.name);
    a.title.lastChild.title=l.name;
    for(const [dir,arrow,label] of [[1,'up','Bring forward'],[-1,'down','Send backward']]){const order=button('',()=>change(()=>{moveLayer(project.layers,l.id,dir);selected=l.id;selection='object';}),'layer-order');order.append(icon(arrow));order.title=label;order.setAttribute('aria-label',label+' '+l.name);const index=project.layers.indexOf(l);order.disabled=index+dir<0||index+dir>=project.layers.length;a.title.append(order);}
    const bar=button('',()=>select(l.id),'object-bar');
    bar.setAttribute('aria-label',l.name+' · Object');
    if(l.id===selected)bar.classList.add('corners');
    position(bar,l.start,l.end);if(l.id===selected&&selection==='object')bar.classList.add('selected');for(const edge of ['start','end']){const h=element('span','trim '+edge);h.dataset.edge=edge;bar.append(h);}bindClip(bar,a.rail,l,l,'object',group);a.rail.append(bar);a.rail.onclick=e=>{if(e.target===a.rail)seek(at(e,a.rail));};a.rail.ondragover=e=>e.preventDefault();a.rail.ondrop=e=>{e.preventDefault();addEffect(e.dataTransfer.getData('text/plain'),l.id,at(e,a.rail));};group.append(a.r);
    if(!collapsed.has(l.id)){
      const krow=row('Transform','child-track');krow.rail.onclick=e=>{selected=l.id;selection='object';seek(at(e,krow.rail));};
      for(const k of l.keys){const dot=button('','', 'key');dot.dataset.item=k.t;dot.onclick=null;dot.style.left=100*k.t/project.duration+'%';if(l.id===selected&&selection==='key'&&keyTime===k.t)dot.classList.add('selected');dot.title=k.t.toFixed(2)+'s';dot.setAttribute('aria-label','Keyframe at '+dot.title);bindKey(dot,krow.rail,l,k);krow.rail.append(dot);}group.append(krow.r);
      for(const c of l.effects){const f=row(names[c.type],'child-track');const b=button(names[c.type],()=>{},'effect-clip');f.title.style.setProperty('--effect-color','var('+effectColors[c.type]+')');f.title.classList.add('effect-name');b.dataset.item=c.id;b.style.setProperty('--effect-color', 'var('+effectColors[c.type]+')');if(l.id===selected&&selection==='clip'&&c.id===clipId)b.classList.add('selected');position(b,c.start,c.end);for(const edge of ['start','end']){const h=element('span','trim '+edge);h.dataset.edge=edge;b.append(h);}bindClip(b,f.rail,l,c);f.rail.append(b);f.rail.onclick=e=>seek(at(e,f.rail));group.append(f.r);}
    }
    for(const [i,b] of group.querySelectorAll('button').entries()){
      b.dataset.focus=JSON.stringify([l.id,b.classList[0],b.dataset.item??i]);
      if(!b.title)b.title=b.getAttribute('aria-label')||b.textContent;
    }
    for(const rail of group.querySelectorAll('.rail')){
      for(const t of ticks){
        const guide=element('span','guide');
        guide.style.left=100*t/project.duration+'%';
        rail.prepend(guide);
      }
    }
    tracks.append(group);
  }
  tracks.scrollTop=scroll;tracks.scrollLeft=left;
  if(active.id===handle.id)handle.focus({preventScroll:true});
  if(focus){
    const match=tracks.querySelector('[data-focus="'+CSS.escape(focus)+'"]');
    (match&&!match.disabled?match:tracks.querySelector('.selected')??handle).focus({preventScroll:true});
  }
}
function listNames(layers){
  const names=layers.slice(0,2).map(l=>l.name);
  if(layers.length>2)names.push(layers.length-2+' more');
  return names.length>1?names.slice(0,-1).join(', ')+' and '+names.at(-1):names[0];
}
function draw(){
  $('end-time').textContent=project.duration.toFixed(3);
  time=clamp(time,0,project.duration);repairSelection();for(const id of ['width','height','duration','fps'])$(id).value=project[id];$('seek').max=project.duration;$('dimensions').textContent=project.width+' × '+project.height+' · '+project.fps+' FPS';const oversized=project.layers.filter(l=>!fitsCanvas(l.text,project.width,project.height));const outside=project.layers.filter(l=>fitsCanvas(l.text,project.width,project.height)&&l.keys.some(k=>!positionFits(l.text,k.x,k.y,project.width,project.height)));$('canvas-warning').textContent=[oversized.length?listNames(oversized)+(oversized.length>1?' are':' is')+' too large for the canvas.':'',outside.length?listNames(outside)+(outside.length>1?' extend':' extends')+' past the canvas edge.':''].filter(Boolean).join(' ');timeline();inspect();preview();fit();updateHistory();}
$('seek').oninput=e=>seek(Number(e.target.value));$('reset').onclick=()=>seek(0);
$('play').onclick=()=>{if(playing){stop();inspect();return;}if(time>=project.duration)time=0;playing=true;origin=performance.now()-time*1000;updateTransport();function tick(n){if(!playing)return;time=(n-origin)/1000;if(time>=project.duration){if($('loop').checked){time=0;origin=n;}else{time=project.duration;stop();}}preview();if(playing)raf=requestAnimationFrame(tick);else inspect();}raf=requestAnimationFrame(tick);};
for(const [id,[min,max]] of Object.entries(PROJECT_LIMITS)){
  const input=$(id),range=element('span','range',min+'–'+max);
  Object.assign(input,{min,max});
  range.id=id+'-range';
  input.setAttribute('aria-describedby',range.id);
  input.labels[0].after(range);
}
for(const id of Object.keys(PROJECT_LIMITS))$(id).onchange=()=>change(()=>{const e=$(id),oldWidth=project.width,oldHeight=project.height;project[id]=clamp(Number(e.value),...PROJECT_LIMITS[id]);if(id!=='duration')project[id]=Math.round(project[id]);for(const l of project.layers){if(id==='width'||id==='height')l.keys=recenterKeys(l,oldWidth,oldHeight,project.width,project.height);l.start=Math.min(l.start,project.duration);l.end=Math.min(l.end,project.duration);l.effects=l.effects.map(c=>({...c,end:Math.min(c.end,project.duration)})).filter(c=>c.start<c.end);l.keys=[...new Map(l.keys.map(k=>[Math.min(k.t,project.duration),{...k,t:Math.min(k.t,project.duration)}])).values()];}});
function addObject(name,text){change(()=>{if(project.layers.length>=50)throw Error('Object limit reached');const id=uid(),pos=centerOrigin(text,project.width,project.height),color=colorInput.value;project.layers.push({id,name,text,start:0,end:project.duration,keys:[key(0,pos.x,pos.y,1,color)],effects:[]});selected=id;selection='object';});}
// Use the same cell widths for fallback glyphs as the terminal renderer.
function drawArt(container,art){
  const rows=art.split('\n');
  const grid=element('span','art-grid');
  const columns=Math.max(1,...rows.map(row=>row.length));
  grid.style.width=columns+'ch';
  for(const row of rows){
    const line=element('span','art-row');
    for(const char of row)line.append(element('span','',char));
    grid.append(line);
  }
  container.replaceChildren(grid);
  container.dataset.columns=columns;
  container.dataset.rows=rows.length;
  sizeArt(container);
}
function sizeArt(container){
  if(!container.clientWidth||!container.dataset.columns)return;
  const columns=Number(container.dataset.columns);
  const heightLimit=container.id==='icon-preview'?80/(container.dataset.rows*1.22):14;
  container.style.fontSize=Math.min(14,heightLimit,(container.clientWidth-20)/(columns*.62))+'px';
}
new ResizeObserver(()=>sizeArt($('icon-preview'))).observe($('asset-panel'));
new ResizeObserver(()=>{
  const sample=document.querySelector('.art-sample');
  if(sample)sizeArt(sample);
}).observe($('properties'));
const textMode=document.querySelector('input[name=kind][value=text]');
const importMode=document.querySelector('input[name=kind][value=import]');
let assetGeneration=0,assetText=null;
let imported=null,importGeneration=0;
function importResolution(){
  if(!imported)return 32;
  const {naturalWidth:w,naturalHeight:h}=imported.image;
  return Math.max(1,Math.min(project.width,Math.floor(2*project.height*w/h)));
}
async function showAsset(){
  const generation=++assetGeneration,mode=$('glyph-mode').value;
  const isText=textMode.checked,name=$('icon-choice').value,cols=Number($('glyph-resolution').value);
  $('font-sample').textContent=$('asset-text').value||'Aa';$('font-sample').style.fontFamily=TEXT_FONTS[$('asset-font').value];$('font-sample').style.fontWeight=$('asset-weight').value;$('asset-font').disabled=mode==='classic';$('asset-weight').disabled=mode==='classic';
  $('glyph-resolution').disabled=mode==='classic';$('glyph-stroke').disabled=mode==='classic';
  $('resolution-value').value=cols;
  $('stroke-value').value=$('glyph-stroke').value;
  paintRange($('glyph-resolution'));
  $('glyph-size').textContent='';
  $('import-error').textContent='';
  $('threshold-value').value=$('threshold').value;
  $('icon-preview').dataset.empty=importMode.checked?'Choose a file to preview it':'No preview yet';
  assetText=null;$('icon-add').disabled=true;$('icon-replace').disabled=true;
  try{
    let art;
    if(importMode.checked){
      if(!imported){$('icon-preview').replaceChildren();return;}
      art=imageArt(imported.image,mode,cols,$('threshold').valueAsNumber,$('invert-art').checked);
    }else if(isText){
      art=textArt($('asset-text').value,mode,cols,$('asset-font').value,$('asset-weight').value);
    }else{
      art=mode==='classic'?iconText(name):await rasterIcon(name,cols,mode,Number($('glyph-stroke').value));
    }
    if(generation!==assetGeneration)return;
    assetText=art;
    const lines=art.split('\n');
    $('glyph-size').textContent=Math.max(...lines.map(l=>l.length))+' × '+lines.length;
    drawArt($('icon-preview'),art);
    $('icon-add').disabled=false;
    $('icon-replace').disabled=!object();
  }catch(e){
    if(generation!==assetGeneration)return;
    $('icon-preview').replaceChildren();
    if(importMode.checked)$('import-error').textContent=e.message;
    else fail(e);
  }
}
function populateIcons(){
  const choice=$('icon-choice'),previous=choice.value||'Spark';choice.replaceChildren();
  const names=$('glyph-mode').value==='classic'?Object.keys(ICONS):Object.keys(HIRES_ICONS);
  for(const name of names){const o=element('option','',name);o.value=name;choice.append(o);}
  choice.value=names.includes(previous)?previous:names[0];showAsset();
}
function switchAsset(){
  const text=textMode.checked,local=importMode.checked;
  $('text-settings').hidden=!text;
  $('icon-settings').hidden=text||local;
  $('stroke-settings').hidden=text||local;
  $('import-settings').hidden=$('import-options').hidden=!local;
  $('glyph-mode').querySelector('[value=classic]').disabled=local;
  if(local&&$('glyph-mode').value==='classic')$('glyph-mode').value='braille';
  const resolution=$('glyph-resolution');
  resolution.min=local?1:8;
  resolution.step=local?1:2;
  resolution.max=text||local?100:32;
  resolution.value=local?importResolution():text?48:16;
  populateIcons();
}
async function loadArt(file){
  const generation=++importGeneration;
  imported=null;
  importMode.checked=true;
  $('art-source').classList.remove('error');
  $('art-source').textContent='Reading artwork…';
  switchAsset();
  try{
    const image=await readArtwork(file);
    if(generation!==importGeneration)return;
    imported={image,name:file.name.replace(/\.[^.]+$/,'')||'Artwork'};
    $('art-source').textContent=file.name+' · '+image.naturalWidth+' × '+image.naturalHeight;
    if(importMode.checked){
      $('glyph-resolution').value=importResolution();
      showAsset();
    }
  }catch(error){
    if(generation!==importGeneration)return;
    $('art-source').textContent=error.message;
    $('art-source').classList.add('error');
  }
}
$('choose-art').onclick=()=>$('art-file').click();
$('art-file').onchange=e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(file)loadArt(file);
};
const assets=$('asset-panel');
assets.ondragover=e=>{
  if(!e.dataTransfer.types.includes('Files'))return;
  e.preventDefault();
  assets.classList.add('dropping');
};
assets.ondragleave=e=>{
  if(!assets.contains(e.relatedTarget))assets.classList.remove('dropping');
};
assets.ondrop=e=>{
  e.preventDefault();
  assets.classList.remove('dropping');
  if(!e.dataTransfer.files.length)return;
  assets.scrollTop=0;
  loadArt(e.dataTransfer.files.length===1?e.dataTransfer.files[0]:null);
};
$('threshold').oninput=$('invert-art').onchange=showAsset;
$('asset-kind').onchange=switchAsset;$('asset-text').oninput=showAsset;for(const id of ['asset-font','asset-weight'])$(id).onchange=showAsset;
$('glyph-mode').onchange=populateIcons;$('icon-choice').onchange=showAsset;
$('glyph-resolution').oninput=showAsset;$('glyph-stroke').oninput=showAsset;
const terminal=document.querySelector('.terminal');
function fit(){
  const pre=$('preview'),zoom=$('preview-zoom').value;
  if(zoom!=='fit'){pre.style.fontSize=zoom+'px';return;}
  pre.style.fontSize='14px';
  const bounds=pre.getBoundingClientRect();
  const scale=Math.min((terminal.offsetWidth-34)/bounds.width,(terminal.offsetHeight-34)/bounds.height);
  pre.style.fontSize=Math.max(1,14*scale)+'px';
}
$('preview-zoom').onchange=fit;
new ResizeObserver(fit).observe(terminal);
$('scale').onchange=()=>{
  $('tracks').style.setProperty('--scale',$('scale').value);
  timeline();preview();
};
$('icon-add').onclick=()=>{if(assetText!==null)addObject(importMode.checked?imported.name:textMode.checked?$('asset-text').value:$('icon-choice').value,assetText);};
$('icon-replace').onclick=()=>{if(object()&&assetText!==null)change(()=>{
  const l=object(),old=centerOrigin(l.text,project.width,project.height);
  l.text=assetText;const next=centerOrigin(l.text,project.width,project.height);
  l.keys=l.keys.map(k=>({...k,x:k.x+next.x-old.x,y:k.y+next.y-old.y}));
});};
$('add').onclick=()=>{if(!textMode.checked){textMode.checked=true;switchAsset();}$('glyph-mode').value='classic';populateIcons();$('asset-text').focus();};
switchAsset();
window.addEventListener('pageshow',event=>{if(event.persisted)switchAsset();});
for(const type of CLIP_TYPES){const b=button(names[type],()=>addEffect(type),'effect-preset');b.style.setProperty('--effect-color', 'var('+effectColors[type]+')');if(type==='dot-assemble')b.title='Assemble individual Braille dots';b.append(icon('plus'));b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',type);$('effects').append(b);}
for(const [id,preset] of Object.entries(PRESETS)){
  const option=element('option','',preset.label);option.value=id;$('preset-choice').append(option);
}
function presetOptions(start=0){
  return {start,duration:Number($('preset-duration').value),strength:Number($('preset-strength').value)};
}
function showPresetPreview(){
  for(const id of ['preset-strength','preset-position'])$(id+'-value').value=$(id).valueAsNumber.toFixed(2);
  const options=presetOptions();
  try{
    let id=0;
    const project={width:21,height:5,layers:[{text:'  +   *   +\n*  GLYPH  *\n  +   *   +',start:0,end:options.duration,
      keys:[key(0,5,1)],effects:presetClips($('preset-choice').value,options,()=>String(++id))}]};
    const grid=render(project,options.duration*Number($('preset-position').value));
    $('preset-preview').textContent=grid.map(row=>row.map(cell=>cell.ch).join('')).join('\n');
  }catch{$('preset-preview').textContent='Enter a valid duration.';}
}
for(const id of ['preset-choice','preset-duration','preset-strength','preset-position'])$(id).oninput=showPresetPreview;
$('apply-preset').onclick=()=>{
  const target=object();
  if(!target)return;
  change(()=>{
    const at=snapTime(time,project.duration,project.fps);
    const options=presetOptions(at);
    if(at<target.start||at+options.duration>target.end)throw Error('The preset does not fit after the playhead. Shorten it or move the playhead.');
    const clips=presetClips($('preset-choice').value,options,uid);
    if(target.effects.length+clips.length>MAX_CLIPS)throw Error('Effect limit reached');
    target.effects.push(...clips);
    selection='clip';clipId=clips[0].id;collapsed.delete(target.id);
  });
};
showPresetPreview();
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=element('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('save').onclick=()=>{
  try{
    download('glyph-project.json',JSON.stringify(project,null,2),'application/json');
    markClean('Download requested');
    msg('Project download requested. Check your downloads for glyph-project.json.');
  }catch(e){fail(e);}
};
$('load').onclick=()=>{$('file').click();};
// Undo brings the previous project back.
function replaceProject(next,label='Loaded',at=0){
  if(JSON.stringify(project)!==baseline&&!confirm('Replace this project and discard unsaved changes?'))return false;
  change(()=>{project=next;selected=null;selection='none';clipId=null;keyTime=null;time=at;});
  markClean(label);
  return true;
}
// The ways to begin that the tour offers on its last step.
const starts={
  blank:async()=>[createBlankProject(),'Blank project ready. Add artwork to begin.'],
  startup:async()=>[await loadStartupProject(),'Glyph Studio template opened. Press Play to watch it.'],
  demo:async()=>[createTimelineDemo(),'Spark template opened. Press Play to watch it.'],
};
async function startProject(name){
  const [next,message]=await starts[name]();
  // Templates open on their finished frame, like the editor does.
  const opened=replaceProject(next,'Unchanged',next.layers.length?next.duration:0);
  msg(opened?message:'Current project retained.');
  return opened;
}
$('file').onchange=async()=>{
  const file=$('file').files[0];
  if(!file)return;
  $('file').value='';
  msg('Opening project…');
  try{
    const raw=JSON.parse(await file.text());
    validateProject(raw);
    const next=migrateProject(raw);
    validateProject(next);
    if(replaceProject(next))msg('Project loaded.');
    else msg('Open canceled. Current project retained.');
  }catch(e){fail(e);}
};
$('export').onclick=()=>{try{download('banner.sh',exportBash(project,$('export-alignment').value),'text/x-shellscript');msg('Download requested for banner.sh. Run: bash banner.sh or zsh banner.sh');}catch(e){fail(e);}};
$('export-glyph').onclick=()=>{try{download('animation.glyph',exportGlyph(project),'application/json');msg('Download requested for animation.glyph (data only).');}catch(e){fail(e);}};
// Only probe the current origin when running on the local dev server.
async function enableLocalExport(){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||location.port!=='5173'||location.protocol!=='http:')return;
 try{const res=await fetch('/api/capabilities',{cache:'no-store'});if(res.ok&&res.headers.get('content-type')?.includes('application/json')&&(await res.json()).localExport===true)$('export-local').hidden=false;}catch{/* Static hosting has no local export API. */}
}
enableLocalExport();
$('export-local').onclick=async()=>{
 msg('Exporting locally…');const b=$('export-local');b.disabled=true;
 try{
  const res=await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,alignment:$('export-alignment').value})});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Local export requires npm run dev with the local server.');
  const result=await res.json();if(!res.ok)throw Error(result.error||'Export failed');
  msg('Saved locally: '+result.path);
 }catch(e){fail(e);}finally{b.disabled=false;}
};
// Commit a pending edit before the canvas or timeline changes the selection.
document.addEventListener('pointerdown',e=>{
  if(!$('inspector').contains(e.target))document.activeElement.commit?.();
},true);
document.addEventListener('pointerdown',e=>{if(e.button!==0||stageDrag)return;const target=e.target;if(target.closest('summary,nav,#canvas-surface,.rail,button,input,textarea,select,label,summary,[contenteditable],#inspector,.motion-presets'))return;if(target.closest('.stage,.timeline,main,aside,header')||target===document.body)deselect();});
document.addEventListener('keydown',e=>{if(stageDrag)return;if(e.defaultPrevented||e.isComposing)return;if(e.key==='Escape'){deselect();return;}
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='s'){
    e.preventDefault();
    if(e.repeat)return;
    document.activeElement.commit?.();
    $('save').click();
    return;
  }
  // A field without pending typing has nothing to undo, so use the project history.
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='z'&&e.target.commit&&e.target.value===e.target.committed){
    e.preventDefault();
    e.shiftKey?history(future,past):history(past,future);
    return;
  }
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&(e.target.id==='seek'||!e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))){e.preventDefault();seek(stepFrame(time,e.key==='ArrowRight'?1:-1,project.duration,project.fps));return;}if(e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='Delete'||e.key==='Backspace')){if(!object())return;e.preventDefault();if(!e.repeat)removeSelection();return;}if(e.code==='Space'&&!e.target.closest('button,summary,a[href]')&&e.target.closest?.('button,a[href],summary'))return;if(e.code==='Space'&&!e.target.closest('button,summary,a[href]')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){e.preventDefault();if(!e.repeat)$('play').click();return;}if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const shortcut=e.key.toLowerCase();if(!e.shiftKey&&shortcut==='c'){if(!object())return;e.preventDefault();if(!e.repeat)copySelection();return;}if(!e.shiftKey&&shortcut==='v'&&clipboard){e.preventDefault();if(!e.repeat)pasteSelection();return;}if(shortcut==='z'){e.preventDefault();e.shiftKey?history(future,past):history(past,future);}});

const compact=matchMedia('(max-width:850px), (max-height:539px)');
const panels=document.querySelectorAll('[data-panel]');
const closed=new Set();
let tab='timeline',focused=false;
function layout(){
  document.body.dataset.tab=tab;
  for(const button of panels){
    const name=button.dataset.panel;
    const visible=compact.matches?tab===name:!focused&&!closed.has(name);
    document.body.classList.toggle('hide-'+name,!visible);
    button.setAttribute('aria-expanded',String(visible));
  }
  $('focus-mode').setAttribute('aria-pressed',String(focused));
}
for(const button of panels)button.onclick=()=>{
  const name=button.dataset.panel;
  if(compact.matches)tab=name;
  else if(focused){focused=false;closed.delete(name);}
  else if(!closed.delete(name))closed.add(name);
  layout();
};
$('focus-mode').onclick=()=>{focused=!focused;layout();};
compact.onchange=()=>{layout();timeline();preview();};
for(const grip of document.querySelectorAll('.split')){
  const name=grip.dataset.size,vertical=name==='timeline';
  const size=()=>vertical?$('tour-timeline').offsetHeight:$(name==='assets'?'asset-panel':'properties').offsetWidth;
  const apply=value=>document.body.style.setProperty('--'+name,value+'px');
  const direction=name==='assets'?1:-1;
  grip.onpointerdown=e=>{
    if(e.button!==0)return;
    const start=size(),pos=vertical?e.clientY:e.clientX;
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove=event=>apply(start+direction*((vertical?event.clientY:event.clientX)-pos));
  };
  grip.onlostpointercapture=()=>{grip.onpointermove=null;};
  grip.onkeydown=e=>{
    const delta=vertical?{ArrowUp:-1,ArrowDown:1}:{ArrowLeft:-1,ArrowRight:1};
    if(!delta[e.key])return;
    e.preventDefault();apply(size()+direction*delta[e.key]*16);
  };
}
function reveal(target){
  const button=[...panels].find(b=>$(b.getAttribute('aria-controls')).contains(target));
  if(button?.getAttribute('aria-expanded')==='false')button.click();
}
layout();bindStage();draw();
followTour=bindOnboarding({project:()=>project,selected:()=>selected,time:()=>time,select,reveal,start:startProject});

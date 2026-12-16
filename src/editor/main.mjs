import { textArt, TEXT_FONTS } from './text-art.mjs';
import { HIRES_ICONS, rasterIcon } from '../examples/hires-icons.mjs';
import { artBounds, fitsCanvas, boundPosition, positionFits, centerOrigin, toCentered, fromCentered, recenterKeys, resizeFromCorner, resizeMode, moveLayer } from '../engine/geometry.mjs';
import { ICONS, iconText } from '../examples/default-icons.mjs';
import { pose, render } from '../engine/render.mjs';
import { validateProject } from '../engine/project.mjs';
import { CLIP_TYPES, MAX_CLIPS, migrateProject, adjustClip, adjustObject, pasteItem, clamp } from '../engine/timeline.mjs';
import { snapTime, moveKeyframe, stepFrame } from '../engine/keyframes.mjs';
import { loadStartupProject } from '../examples/startup.mjs';
import { bindOnboarding } from './onboarding.mjs';
import { exportBash } from '../exporters/bash.mjs';
import { PRESETS, presetClips } from '../engine/presets.mjs';
import { exportGlyph } from '../exporters/glyph.mjs';

const $=id=>document.getElementById(id);
const names={'assemble':'Particle assembly','orbit':'Orbital assembly','drop':'Gravity drop','fade-in':'Fade in','fade-out':'Fade out','glitch':'Glitch','wave':'Wave','reveal':'Reveal','decode':'Decode'};
const effectColors={assemble:'--green',orbit:'--green',drop:'--teal',glitch:'--mauve',wave:'--blue',decode:'--peach',reveal:'--peach','fade-in':'--pink','fade-out':'--pink'};
let project=await loadStartupProject(),time=0,selected=null,selection='none',clipId=null,keyTime=null,playing=false,raf=0,origin=0;
const collapsed=new Set(),past=[],future=[];
let clipboard=null,hitMap=[],stageDrag=null;
const object=()=>project.layers.find(l=>l.id===selected);
const clip=()=>object()?.effects.find(c=>c.id===clipId);
const msg=s=>$('message').textContent=s;
const uid=()=>globalThis.crypto?.randomUUID?.()??'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const key=(t,x=0,y=0,opacity=1,color='#8ce4bc',ease='out')=>({t,x,y,opacity,color,ease});
const clone=()=>structuredClone(project);
function stop(){playing=false;cancelAnimationFrame(raf);$('play').textContent='▶ Play';}
function record(before){past.push(before);if(past.length>100)past.shift();future.length=0;updateHistory();}
function updateHistory(){$('undo').disabled=!past.length;$('redo').disabled=!future.length;}
function repairSelection(){if(!object()){selected=null;selection='none';clipId=null;keyTime=null;}if(selection==='clip'&&!clip())selection='object';if(selection==='key'&&!object()?.keys.some(k=>k.t===keyTime))selection='object';time=clamp(time,0,project.duration);}
function change(fn){stop();const before=clone();try{fn();validateProject(project);record(before);repairSelection();draw();}catch(e){project=before;repairSelection();draw();msg(e.message);}}
function history(from,to){if(!from.length)return;stop();to.push(clone());project=from.pop();repairSelection();draw();}
$('undo').onclick=()=>history(past,future);$('redo').onclick=()=>history(future,past);
function preview(){
  hitMap=Array.from({length:project.height},()=>Array(project.width).fill(null));
  const grid=render(project,time,hitMap),pre=$('preview');pre.replaceChildren();
  pre.style.width=project.width+'ch';pre.style.height=(project.height*1.22)+'em';
  const fragment=document.createDocumentFragment();
  for(const row of grid){const line=document.createElement('span');line.className='terminal-row';for(const c of row){const cell=document.createElement('span');cell.className='terminal-cell';cell.textContent=c.ch;cell.style.color=c.color;line.append(cell);}fragment.append(line);}pre.append(fragment);
  updateSelectionOutline();
  $('seek').value=time;$('clock').textContent=time.toFixed(2)+' / '+project.duration.toFixed(2)+' s';
  document.querySelectorAll('.playhead').forEach(e=>e.style.left=100*time/project.duration+'%');
  const handle=$('playhead-handle');if(handle){handle.setAttribute('aria-valuenow',String(time));handle.setAttribute('aria-valuetext',time.toFixed(3)+' seconds');}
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
    if(d.moved){try{validateProject(project);record(d.before);msg(d.corner?'Object resized.':object().keys.length===1?'Object moved.':'Position keyframe set at '+time.toFixed(3)+'s.');}catch(err){project=d.before;msg(err.message);}}
    draw();
  };
}
function seek(t){stop();time=clamp(t,0,project.duration);preview();inspect();}
function deselect(){if(selected===null)return;selected=null;selection='none';clipId=null;keyTime=null;draw();}
function select(id,kind='object',value=null){selected=id;selection=kind;clipId=kind==='clip'?value:null;keyTime=kind==='key'?value:null;draw();}
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function button(text,fn,cls=''){const e=element('button',cls,text);e.onclick=fn;return e;}
function field(parent,label,value,fn,options={}){
  const wrap=element('label','field');wrap.append(document.createTextNode(label));
  let input;
  if(options.choices){input=element('select');for(const [v,n] of options.choices){const opt=element('option','',n);opt.value=v;input.append(opt);}}
  else if(options.type==='textarea'){input=element('textarea');input.spellcheck=false;}
  else{input=element('input');input.type=options.type??'number';if(options.min!==undefined)input.min=options.min;if(options.max!==undefined)input.max=options.max;if(options.step!==undefined)input.step=options.step;}
  input.value=value;input.onchange=()=>{const v=input.type==='number'||input.type==='range'?Number(input.value):input.value;if(typeof v==='number'&&!Number.isFinite(v))return;fn(v);};wrap.append(input);parent.append(wrap);return input;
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
  const l=object(),p=$('inspector');p.replaceChildren();$('icon-replace').disabled=!l||assetText===null;$('apply-preset').disabled=!l;for(const b of $('effects').querySelectorAll('button'))b.setAttribute('aria-description',l?'Click to add or drag onto an object':'Drag onto an object or select an object first');if(!l){$('inspector-title').textContent='Inspector';p.append(element('p','hint','Select an object, effect or keyframe to edit its properties.'));return;}
  $('inspector-title').textContent=l.name+' / '+selection;
  if(selection==='clip'&&clip()){
    const c=clip();field(p,'Effect',c.type,v=>change(()=>c.type=v),{choices:CLIP_TYPES.map(v=>[v,names[v]])});
    field(p,'Start (s)',c.start,v=>change(()=>Object.assign(c,adjustClip(c,'start',v,project.duration))),{min:0,max:project.duration,step:.01});
    field(p,'End (s)',c.end,v=>change(()=>Object.assign(c,adjustClip(c,'end',v,project.duration))),{min:0,max:project.duration,step:.01});
    field(p,'Strength',c.strength,v=>change(()=>c.strength=clamp(v,0,1)),{type:'range',min:0,max:1,step:.05});
    p.append(button('Remove effect',removeSelection));
    return;
  }
  if(selection==='object'){
    field(p,'Name',l.name,v=>change(()=>l.name=v),{type:'text'});
    field(p,'ASCII text',l.text,v=>change(()=>l.text=v),{type:'textarea'});
    if(!resizeMode(l.text))p.append(element('p','hint','Literal text and classic art are fixed-size terminal cells. Convert text to Braille or half-block art to resize.'));
    field(p,'Visible from (s)',l.start,v=>change(()=>l.start=clamp(v,0,l.end)),{min:0,max:project.duration,step:.01});
    field(p,'Visible until (s)',l.end,v=>change(()=>l.end=clamp(v,l.start,project.duration)),{min:0,max:project.duration,step:.01});
  }
  const k=selection==='key'?l.keys.find(k=>k.t===keyTime):pose(l,time);
  if(!k)return;
  p.append(element('h2','',selection==='key'?'Edit keyframe':'Transform at playhead'));
  const values={...k,...toCentered(l.text,k.x,k.y,project.width,project.height)};
  for(const [prop,label] of [['x','X (center = 0)'],['y','Y (center = 0)'],['opacity','Opacity'],['color','Color'],['ease','Easing']]){
    const opts=prop==='color'?{type:'color'}:prop==='ease'?{choices:[['linear','Linear'],['in','Ease in'],['out','Ease out'],['inout','Ease in/out']]}:prop==='opacity'?{min:0,max:1,step:.05}:{step:1};
    field(p,label,values[prop]??'out',v=>{values[prop]=v;if(selection==='key')change(()=>{if(prop==='x'||prop==='y'){const pos=fromCentered(l.text,values.x,values.y,project.width,project.height);Object.assign(k,boundPosition(l.text,pos.x,pos.y,project.width,project.height));}else k[prop]=v;});},opts);
  }
  if(selection==='key'){
    field(p,'Time (s)',k.t,v=>change(()=>{l.keys=moveKeyframe(l.keys,k.t,v,project.duration,project.fps);keyTime=snapTime(v,project.duration,project.fps);time=keyTime;}),{min:0,max:project.duration,step:.01});
    p.append(button('Delete keyframe',removeSelection));
  }else{
    p.append(button('+ Set keyframe',()=>change(()=>{const t=snapTime(time,project.duration,project.fps);l.keys=l.keys.filter(k=>Math.abs(k.t-t)>.001);const pos=fromCentered(l.text,values.x,values.y,project.width,project.height),bounded=boundPosition(l.text,pos.x,pos.y,project.width,project.height);l.keys.push(key(t,bounded.x,bounded.y,values.opacity,values.color,values.ease));l.keys.sort((a,b)=>a.t-b.t);selection='key';keyTime=t;time=t;}),'primary'));
    p.append(button('Delete object',removeSelection));
  }
}
function addEffect(type,id=selected,start=time){
  if(!CLIP_TYPES.includes(type))return;
  if(!id){msg('Select an object or drag the effect onto its track.');return;}
  change(()=>{const l=project.layers.find(o=>o.id===id);if(!l||l.effects.length>=MAX_CLIPS)throw Error('Effect limit reached');const length=Math.min(1,project.duration);start=clamp(snapTime(start,project.duration,project.fps),0,project.duration-length);const c={id:uid(),type,start,end:start+length,strength:1};l.effects.push(c);selected=id;selection='clip';clipId=c.id;collapsed.delete(id);});
}
function at(e,rail){const r=rail.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width*project.duration,0,project.duration);}
function row(label,cls=''){const r=element('div','track '+cls),title=element('div','track-label',label),rail=element('div','rail');r.append(title,rail);rail.append(element('div','playhead'));return {r,title,rail};}
function position(bar,start,end){bar.style.left=100*start/project.duration+'%';bar.style.width=100*(end-start)/project.duration+'%';}
function bindClip(bar,rail,l,c,kind='clip',group=null){
  let drag=null;
  bar.onpointerdown=e=>{if(e.button!==0)return;e.stopPropagation();stop();bar.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,mode:e.target.dataset.edge??'move',original:structuredClone(c),before:clone()};selected=l.id;selection=kind;clipId=kind==='clip'?c.id:null;};
  bar.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=(e.clientX-drag.x)/rail.clientWidth*project.duration;if(Math.abs(e.clientX-drag.x)<3&&!drag.moved)return;drag.moved=true;const original=drag.original,base=drag.mode==='end'?original.end:original.start;Object.assign(c,(kind==='object'?adjustObject:adjustClip)(original,drag.mode,snapTime(base+d,project.duration,project.fps),project.duration));position(bar,c.start,c.end);if(kind==='object'&&group){group.querySelectorAll('.effect-clip').forEach((el,i)=>position(el,c.effects[i].start,c.effects[i].end));group.querySelectorAll('.key').forEach((el,i)=>el.style.left=100*c.keys[i].t/project.duration+'%');}preview();};
  bar.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;e.stopPropagation();if(drag.moved){try{validateProject(project);record(drag.before);}catch(err){project=drag.before;msg(err.message);}}drag=null;draw();};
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
function timeline(){
  const tracks=$('tracks'),scroll=tracks.scrollTop;tracks.replaceChildren();
  const ruler=row('SECONDS','ruler');for(let i=0;i<=4;i++){const tick=element('span','tick',(project.duration*i/4).toFixed(2));tick.style.left=i*25+'%';ruler.rail.append(tick);}const handle=element('div','playhead playhead-handle');handle.id='playhead-handle';handle.tabIndex=0;handle.setAttribute('role','slider');handle.setAttribute('aria-label','Timeline playhead');handle.setAttribute('aria-valuemin','0');handle.setAttribute('aria-valuemax',String(project.duration));handle.title='Drag to scrub · Left/Right to step frames';ruler.rail.append(handle);bindScrub(ruler.rail);tracks.append(ruler.r);
  for(const l of [...project.layers].reverse()){
    const group=element('div','object-group');const a=row('','object-track');a.title.append(button(collapsed.has(l.id)?'▸':'▾',()=>{collapsed.has(l.id)?collapsed.delete(l.id):collapsed.add(l.id);draw();},'collapse'),button(l.name,()=>select(l.id),'object-label'));
    for(const [dir,arrow,label] of [[1,'↑','Bring forward'],[-1,'↓','Send backward']]){const order=button(arrow,()=>change(()=>{moveLayer(project.layers,l.id,dir);selected=l.id;selection='object';}),'layer-order');order.title=label;order.setAttribute('aria-label',label+' '+l.name);const index=project.layers.indexOf(l);order.disabled=index+dir<0||index+dir>=project.layers.length;a.title.append(order);}
    const bar=button(l.name+' · ASCII object',()=>select(l.id),'object-bar');position(bar,l.start,l.end);if(l.id===selected&&selection==='object')bar.classList.add('selected');for(const edge of ['start','end']){const h=element('span','trim '+edge);h.dataset.edge=edge;bar.append(h);}bindClip(bar,a.rail,l,l,'object',group);a.rail.append(bar);a.rail.onclick=e=>{if(e.target===a.rail)seek(at(e,a.rail));};a.rail.ondragover=e=>e.preventDefault();a.rail.ondrop=e=>{e.preventDefault();addEffect(e.dataTransfer.getData('text/plain'),l.id,at(e,a.rail));};group.append(a.r);
    if(!collapsed.has(l.id)){
      const krow=row('Transform','child-track');krow.rail.onclick=e=>{selected=l.id;selection='object';seek(at(e,krow.rail));};
      for(const k of l.keys){const dot=button('','', 'key');dot.onclick=null;dot.style.left=100*k.t/project.duration+'%';if(l.id===selected&&selection==='key'&&keyTime===k.t)dot.classList.add('selected');dot.title=k.t.toFixed(2)+'s';dot.setAttribute('aria-label','Keyframe at '+dot.title);bindKey(dot,krow.rail,l,k);krow.rail.append(dot);}group.append(krow.r);
      for(const c of l.effects){const f=row(names[c.type],'child-track');const b=button(names[c.type],()=>{},'effect-clip');b.style.setProperty('--effect-color', 'var('+effectColors[c.type]+')');if(l.id===selected&&selection==='clip'&&c.id===clipId)b.classList.add('selected');position(b,c.start,c.end);for(const edge of ['start','end']){const h=element('span','trim '+edge);h.dataset.edge=edge;b.append(h);}bindClip(b,f.rail,l,c);f.rail.append(b);f.rail.onclick=e=>seek(at(e,f.rail));group.append(f.r);}
    }
    tracks.append(group);
  }
  tracks.scrollTop=scroll;
}
function draw(){repairSelection();for(const id of ['width','height','duration','fps'])$(id).value=project[id];$('seek').max=project.duration;$('dimensions').textContent=project.width+' × '+project.height+' · '+project.fps+' FPS';const oversized=project.layers.filter(l=>!fitsCanvas(l.text,project.width,project.height));const outside=project.layers.filter(l=>fitsCanvas(l.text,project.width,project.height)&&l.keys.some(k=>!positionFits(l.text,k.x,k.y,project.width,project.height)));$('canvas-warning').textContent=[oversized.length?oversized.length+' object(s) too large for canvas.': '',outside.length?outside.length+' object(s) have positions outside canvas.':''].filter(Boolean).join(' ');timeline();inspect();preview();updateHistory();}
$('seek').oninput=e=>seek(Number(e.target.value));$('reset').onclick=()=>seek(0);
$('play').onclick=()=>{if(playing){stop();inspect();return;}if(time>=project.duration)time=0;playing=true;origin=performance.now()-time*1000;$('play').textContent='Ⅱ Pause';function tick(n){if(!playing)return;time=(n-origin)/1000;if(time>=project.duration){if($('loop').checked){time=0;origin=n;}else{time=project.duration;stop();}}preview();if(playing)raf=requestAnimationFrame(tick);else inspect();}raf=requestAnimationFrame(tick);};
for(const id of ['width','height','duration','fps'])$(id).onchange=()=>change(()=>{const e=$(id),oldWidth=project.width,oldHeight=project.height;project[id]=clamp(Number(e.value),Number(e.min),Number(e.max));if(id!=='duration')project[id]=Math.round(project[id]);for(const l of project.layers){if(id==='width'||id==='height')l.keys=recenterKeys(l,oldWidth,oldHeight,project.width,project.height);l.start=Math.min(l.start,project.duration);l.end=Math.min(l.end,project.duration);l.effects=l.effects.map(c=>({...c,end:Math.min(c.end,project.duration)})).filter(c=>c.start<c.end);l.keys=[...new Map(l.keys.map(k=>[Math.min(k.t,project.duration),{...k,t:Math.min(k.t,project.duration)}])).values()];}});
function addObject(name,text){change(()=>{if(project.layers.length>=50)throw Error('Object limit reached');const id=uid(),pos=centerOrigin(text,project.width,project.height);project.layers.push({id,name,text,start:0,end:project.duration,keys:[key(0,pos.x,pos.y)],effects:[]});selected=id;selection='object';});}
let assetGeneration=0,assetText=null;
async function showIcon(){
  const generation=++assetGeneration,mode=$('glyph-mode').value;
  const isText=$('asset-kind').value==='text',name=$('icon-choice').value,cols=Number($('glyph-resolution').value);
  $('font-sample').textContent=$('asset-text').value||'Aa';$('font-sample').style.fontFamily=TEXT_FONTS[$('asset-font').value];$('font-sample').style.fontWeight=$('asset-weight').value;$('asset-font').disabled=mode==='classic';$('asset-weight').disabled=mode==='classic';
  $('glyph-resolution').disabled=mode==='classic';$('glyph-stroke').disabled=mode==='classic';
  $('glyph-size').textContent=mode==='classic'?'16 × 9':cols+' × '+Math.ceil(cols/2);
  assetText=null;$('icon-add').disabled=true;$('icon-replace').disabled=true;
  try{
    const art=isText?textArt($('asset-text').value,mode,cols,$('asset-font').value,$('asset-weight').value):mode==='classic'?iconText(name):await rasterIcon(name,cols,mode,Number($('glyph-stroke').value));
    if(generation!==assetGeneration)return;
    assetText=art;const lines=art.split('\n');$('glyph-size').textContent=Math.max(...lines.map(l=>l.length))+' × '+lines.length;$('icon-preview').textContent=art;$('icon-add').disabled=false;$('icon-replace').disabled=!object();
  }catch(e){if(generation===assetGeneration){$('icon-preview').textContent='';msg(e.message);}}
}
function populateIcons(){
  const choice=$('icon-choice'),previous=choice.value||'Spark';choice.replaceChildren();
  const names=$('glyph-mode').value==='classic'?Object.keys(ICONS):Object.keys(HIRES_ICONS);
  for(const name of names){const o=element('option','',name);o.value=name;choice.append(o);}
  choice.value=names.includes(previous)?previous:names[0];showIcon();
}
function switchAsset(){const t=$('asset-kind').value==='text';$('text-settings').hidden=!t;$('icon-settings').hidden=t;$('stroke-settings').hidden=t;$('glyph-resolution').max=t?100:32;$('glyph-resolution').value=t?48:16;$('icon-add').textContent=t?'Add art':'Add icon';showIcon();}
$('asset-kind').onchange=switchAsset;$('asset-text').oninput=showIcon;for(const id of ['asset-font','asset-weight'])$(id).onchange=showIcon;
$('glyph-mode').onchange=populateIcons;$('icon-choice').onchange=showIcon;
$('glyph-resolution').oninput=showIcon;$('glyph-stroke').oninput=showIcon;
$('preview-zoom').onchange=()=>{$('preview').style.fontSize=$('preview-zoom').value+'px';preview();};
$('icon-add').onclick=()=>{if(assetText!==null)addObject($('asset-kind').value==='text'?$('asset-text').value:$('icon-choice').value,assetText);};
$('icon-replace').onclick=()=>{if(object()&&assetText!==null)change(()=>{
  const l=object(),old=centerOrigin(l.text,project.width,project.height);
  l.text=assetText;const next=centerOrigin(l.text,project.width,project.height);
  l.keys=l.keys.map(k=>({...k,x:k.x+next.x-old.x,y:k.y+next.y-old.y}));
});};
$('add').onclick=()=>{if($('asset-kind').value!=='text'){$('asset-kind').value='text';switchAsset();}$('asset-text').focus();};
populateIcons();
for(const type of CLIP_TYPES){const b=button(names[type],()=>addEffect(type),'effect-preset');b.style.setProperty('--effect-color', 'var('+effectColors[type]+')');b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',type);$('effects').append(b);}
for(const [id,preset] of Object.entries(PRESETS)){
  const option=element('option','',preset.label);option.value=id;$('preset-choice').append(option);
}
function presetOptions(start=0){
  return {start,duration:Number($('preset-duration').value),strength:Number($('preset-strength').value)};
}
function showPresetPreview(){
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
$('save').onclick=()=>download('glyph-project.json',JSON.stringify(project,null,2),'application/json');$('load').onclick=()=>$('file').click();$('file').onchange=async()=>{try{const raw=JSON.parse(await $('file').files[0].text());validateProject(raw);const next=migrateProject(raw);validateProject(next);change(()=>{project=next;selected=null;selection='none';clipId=null;keyTime=null;time=0;});msg('Project loaded.');}catch(e){msg(e.message);}$('file').value='';};
$('export').onclick=()=>{try{download('banner.sh',exportBash(project,$('export-alignment').value),'text/x-shellscript');msg('Exported banner.sh. Run: bash banner.sh or zsh banner.sh');}catch(e){msg(e.message);}};
$('export-glyph').onclick=()=>{try{download('animation.glyph',exportGlyph(project),'application/json');msg('Exported animation.glyph (data only).');}catch(e){msg(e.message);}};
// Only probe the current origin when running on the local dev server.
async function enableLocalExport(){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||location.port!=='5173'||location.protocol!=='http:')return;
 try{const res=await fetch('/api/capabilities',{cache:'no-store'});if(res.ok&&res.headers.get('content-type')?.includes('application/json')&&(await res.json()).localExport===true)$('export-local').hidden=false;}catch{/* Static hosting has no local export API. */}
}
enableLocalExport();
$('export-local').onclick=async()=>{
 const b=$('export-local');b.disabled=true;
 try{
  const res=await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,alignment:$('export-alignment').value})});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Local export requires npm run dev with the local server.');
  const result=await res.json();if(!res.ok)throw Error(result.error||'Export failed');
  msg('Saved locally: '+result.path);
 }catch(e){msg(e.message);}finally{b.disabled=false;}
};
document.addEventListener('pointerdown',e=>{if(e.button!==0||stageDrag)return;const target=e.target;if(target.closest('#canvas-surface,.rail,button,input,textarea,select,label,summary,[contenteditable],#inspector,.motion-presets'))return;if(target.closest('.stage,.timeline,main,aside,header')||target===document.body)deselect();});
document.addEventListener('keydown',e=>{if(stageDrag)return;if(e.defaultPrevented||e.isComposing)return;if(e.key==='Escape'){deselect();return;}if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&(e.target.id==='seek'||!e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))){e.preventDefault();seek(stepFrame(time,e.key==='ArrowRight'?1:-1,project.duration,project.fps));return;}if(e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='Delete'||e.key==='Backspace')){if(!object())return;e.preventDefault();if(!e.repeat)removeSelection();return;}if(e.code==='Space'&&e.target.closest?.('button,a[href],summary'))return;if(e.code==='Space'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){e.preventDefault();if(!e.repeat)$('play').click();return;}if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const shortcut=e.key.toLowerCase();if(!e.shiftKey&&shortcut==='c'){if(!object())return;e.preventDefault();if(!e.repeat)copySelection();return;}if(!e.shiftKey&&shortcut==='v'&&clipboard){e.preventDefault();if(!e.repeat)pasteSelection();return;}if(shortcut==='z'){e.preventDefault();e.shiftKey?history(future,past):history(past,future);}});
bindStage();draw();bindOnboarding();

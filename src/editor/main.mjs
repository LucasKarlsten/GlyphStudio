import { moveKeyframe, snapTime } from "../engine/keyframes.mjs";
import { ICONS, iconText } from "../examples/default-icons.mjs";
import { pose, render as renderFrame } from "../engine/render.mjs";
import { exportBash } from "../exporters/bash.mjs";
import { validateProject } from "../engine/project.mjs";
import { createDemo } from "../examples/demo.mjs";

const $=id=>document.getElementById(id);const key=(t,x,y,opacity=1,color='#8ce4bc',ease='out')=>({t,x,y,opacity,color,ease});
for(const option of $('effect').options) $('effect2').append(option.cloneNode(true));
let project=createDemo();let selected=0,t=0,playing=false,origin=0,raf=0;const msg=s=>$('message').textContent=s;const layer=()=>project.layers[selected];function stop(){playing=false;cancelAnimationFrame(raf);$('play').textContent='▶ Play';}function render(){const grid=renderFrame(project,t),pre=$('preview');pre.replaceChildren();grid.forEach((row,i)=>{let run='',c='';function flush(){if(!run)return;let span=document.createElement('span');span.textContent=run;span.style.color=c;pre.append(span);run='';}for(const cell of row){if(cell.color!==c){flush();c=cell.color;}run+=cell.ch;}flush();if(i<grid.length-1)pre.append('\n');});$('seek').value=t;$('clock').textContent=t.toFixed(2)+' / '+project.duration.toFixed(2)+' s';document.querySelectorAll('.playhead').forEach(e=>e.style.left=(100*t/project.duration)+'%');}
function inspector(){let l=layer();for(const id of ['name','effect','start','end'])$(id).value=l[id];$('art').value=l.text;$('effect2').value=l.effect2??'none';for(const id of ['strength','strength2']){$(id).value=l[id]??1;$(id+'-value').textContent=Math.round(+$(id).value*100)+'%';}let k=pose(l,t);for(const id of ['x','y','opacity','color'])$(id).value=id==='x'||id==='y'?Math.round(k[id]):id==='opacity'?Math.round(k[id]*100)/100:k[id];$('ease').value=k.ease||'out';}
function bindKeyframe(d,rail,l,i,k) {
  let drag=null;
  const at=x=>snapTime((x-rail.getBoundingClientRect().left)/rail.clientWidth*project.duration,project.duration,project.fps);
  d.onclick=e=>{e.stopPropagation();if(e.detail===0){selected=i;seek(k.t);draw();}};
  d.onpointerdown=e=>{
    if(e.button!==0)return;
    e.stopPropagation();stop();selected=i;
    drag={id:e.pointerId,x:e.clientX,from:k.t,to:k.t};
    d.setPointerCapture(e.pointerId);
  };
  d.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(Math.abs(e.clientX-drag.x)<3&&drag.to===drag.from)return;
    drag.to=at(e.clientX);d.style.left=100*drag.to/project.duration+'%';
    t=drag.to;render();
  };
  d.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    e.stopPropagation();
    const target=drag.to;drag=null;
    try{if(target!==k.t)l.keys=moveKeyframe(l.keys,k.t,target,project.duration,project.fps);t=target;msg('Keyframe at '+target.toFixed(2)+'s.');}
    catch(err){t=k.t;msg(err.message);}
    draw();
  };
  d.onpointercancel=()=>{if(drag){t=drag.from;drag=null;draw();}};
}
function seek(v){stop();t=Math.max(0,Math.min(project.duration,v));render();inspector();}function draw(){for(const id of ['width','height','duration','fps'])$(id).value=project[id];$('seek').max=project.duration;let list=$('layers'),tracks=$('tracks');list.replaceChildren();tracks.replaceChildren();project.layers.forEach((l,i)=>{let b=document.createElement('button');b.textContent=(i===selected?'◆ ':'◇ ')+l.name;b.className=i===selected?'selected':'';b.onclick=()=>{selected=i;draw();};list.append(b);let track=document.createElement('div');track.className='track';let title=document.createElement('strong');title.textContent=l.name;let rail=document.createElement('div');rail.className='rail';rail.onclick=e=>{selected=i;seek((e.clientX-rail.getBoundingClientRect().left)/rail.clientWidth*project.duration);draw();};for(let k of l.keys){let d=document.createElement('button');d.className='key';d.style.left=100*k.t/project.duration+'%';d.title=k.t.toFixed(2)+'s — drag to move';d.setAttribute('aria-label',l.name+' keyframe at '+k.t.toFixed(2)+' seconds');bindKeyframe(d,rail,l,i,k);rail.append(d);}let head=document.createElement('div');head.className='playhead';rail.append(head);track.append(title,rail);tracks.append(track);});inspector();render();}
$('play').onclick=()=>{if(playing){stop();return;}if(t>=project.duration)t=0;playing=true;origin=performance.now()-t*1000;$('play').textContent='Ⅱ Pause';function tick(n){if(!playing)return;t=Math.min(project.duration,(n-origin)/1000);render();if(t>=project.duration){stop();inspector();}else raf=requestAnimationFrame(tick);}raf=requestAnimationFrame(tick);};$('reset').onclick=()=>seek(0);$('seek').oninput=e=>seek(+e.target.value);
for(const id of ['name','effect','effect2','start','end','art'])$(id).onchange=()=>{let l=layer();l[id==='art'?'text':id]=['start','end'].includes(id)?Math.max(0,Math.min(project.duration,+$(id).value)):$(id).value;if(l.end<l.start){if(id==='end')l.start=l.end;else l.end=l.start;}draw();};
for(const id of ['strength','strength2'])$(id).oninput=()=>{stop();layer()[id]=+$(id).value;$(id+'-value').textContent=Math.round(+$(id).value*100)+'%';render();};
for(const id of ['width','height','duration','fps'])$(id).onchange=()=>{let a=$(id);project[id]=Math.max(+a.min,Math.min(+a.max,+a.value||+a.min));if(id!=='duration')project[id]=Math.round(project[id]);for(const l of project.layers){l.start=Math.min(l.start,project.duration);l.end=Math.min(l.end,project.duration);l.keys=l.keys.map(k=>({...k,t:Math.min(k.t,project.duration)}));l.keys=[...new Map(l.keys.map(k=>[k.t,k])).values()];}t=Math.min(t,project.duration);draw();};
$('key').onclick=()=>{let l=layer();let k=key(snapTime(t,project.duration,project.fps),+$('x').value,+$('y').value,Math.max(0,Math.min(1,+$('opacity').value)),$('color').value,$('ease').value);l.keys=l.keys.filter(v=>Math.abs(v.t-k.t)>.001);l.keys.push(k);l.keys.sort((a,b)=>a.t-b.t);t=k.t;draw();msg('Keyframe set.');};$('delkey').onclick=()=>{let l=layer();if(l.keys.length<2)return msg('Keep at least one keyframe.');let n=l.keys.filter(k=>Math.abs(k.t-t)>.002);if(n.length===l.keys.length)return msg('Select a keyframe first.');l.keys=n;draw();};$('add').onclick=()=>{if(project.layers.length>=50)return msg('Maximum 50 layers.');project.layers.push({name:'Layer '+(project.layers.length+1),text:'YOUR TEXT',effect:'none',start:0,end:project.duration,keys:[key(0,0,0)]});selected=project.layers.length-1;draw();};$('remove').onclick=()=>{if(project.layers.length===1)return msg('Keep at least one layer.');project.layers.splice(selected,1);selected=Math.max(0,selected-1);draw();};
function download(name,data,type){let url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}$('save').onclick=()=>download('glyph-project.json',JSON.stringify(project,null,2),'application/json');$('load').onclick=()=>$('file').click(); $('file').onchange=async()=>{try{let p=JSON.parse(await $('file').files[0].text());validateProject(p);stop();project=p;selected=0;t=0;draw();msg('Project loaded.');}catch(e){msg(e.message);} $('file').value='';};$('export').onclick=()=>{if(project.layers.some(l=>/[^\x20-\x7e\n]/.test(l.text)))return msg('Bash export currently supports printable ASCII only.');try{download('banner.sh',exportBash(project),'text/x-shellscript');msg('Exported banner.sh. Run: bash banner.sh');}catch(e){msg(e.message);}};draw();

// Asset selection is independent of animation settings.
const iconChoice=$('icon-choice');
for(const name of Object.keys(ICONS)){const option=document.createElement('option');option.value=name;option.textContent=name;iconChoice.append(option);}
iconChoice.value='Spark';
function showIcon(){ $('icon-preview').textContent=iconText(iconChoice.value); }
iconChoice.onchange=showIcon;
$('icon-replace').onclick=()=>{stop();layer().text=iconText(iconChoice.value);draw();msg('Art replaced; existing motion preserved.');};
$('icon-add').onclick=()=>{if(project.layers.length>=50)return msg('Maximum 50 layers.');stop();const name=iconChoice.value;project.layers.push({name,text:iconText(name),effect:'assemble',start:0,end:Math.min(1.2,project.duration),keys:[key(0,Math.max(0,Math.floor((project.width-16)/2)),Math.max(0,Math.floor((project.height-9)/2)))]});selected=project.layers.length-1;t=0;draw();msg('Animated icon added.');};
showIcon();

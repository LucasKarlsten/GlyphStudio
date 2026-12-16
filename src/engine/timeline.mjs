import { EFFECTS } from './effects.mjs';
export const CLIP_TYPES=Object.freeze([...EFFECTS.filter(x=>x!=='none'),'fade-in','fade-out','dot-assemble']);
export const MAX_CLIPS=64;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function migrateProject(project) {
  const p=structuredClone(project);
  if(p.version===3)return p;
  if(p.version!==undefined&&p.version!==2)throw new Error('Unsupported project version');
  p.version=3;
  p.layers=p.layers.map((l,i)=>{
    const {effect,effect2,strength,strength2,start,end,...rest}=l;
    const clips=[[effect,strength],[effect2,strength2]].filter(([type])=>type&&type!=='none'&&end>start).map(([type,s],j)=>({id:'fx-'+i+'-'+j,type,start,end,strength:s??1}));
    return {...rest,id:'object-'+i,start,end:p.duration,effects:clips};
  });
  return p;
}
export function activeEffects(layer,t) {
  if(Array.isArray(layer.effects))return layer.effects.filter(c=>c.type==='fade-in'||(t>=c.start&&(t<c.end||c.type==='fade-out')));
  const q=layer.end<=layer.start?1:clamp((t-layer.start)/(layer.end-layer.start),0,1);
  return [{type:layer.effect,strength:layer.strength??1,q},{type:layer.effect2??'none',strength:layer.strength2??1,q}];
}
export function clipProgress(c,t){return c.q??clamp((t-c.start)/(c.end-c.start),0,1);}
export function adjustClip(c,mode,value,duration) {
  if(!Number.isFinite(value)||!['move','start','end'].includes(mode))throw new Error('Invalid clip edit');
  const min=Math.min(.01,c.end-c.start);
  if(mode==='move'){const start=clamp(value,0,duration-(c.end-c.start));return {...c,start,end:start+(c.end-c.start)};}
  if(mode==='start')return {...c,start:clamp(value,0,c.end-min)};
  return {...c,end:clamp(value,c.start+min,duration)};
}

// Moving an object translates its entire animation. Trimming changes visibility only.
export function adjustObject(object,mode,value,duration) {
  if(!Number.isFinite(value)||!['move','start','end'].includes(mode))throw new Error('Invalid object edit');
  if(mode!=='move')return {...object,...adjustClip(object,mode,value,duration)};
  const earliest=Math.min(object.start,...object.keys.map(k=>k.t),...object.effects.map(c=>c.start));
  const latest=Math.max(object.end,...object.keys.map(k=>k.t),...object.effects.map(c=>c.end));
  const delta=clamp(value-object.start,-earliest,duration-latest);
  const shift=t=>clamp(t+delta,0,duration);
  return {...object,start:shift(object.start),end:shift(object.end),keys:object.keys.map(k=>({...k,t:shift(k.t)})),effects:object.effects.map(c=>({...c,start:shift(c.start),end:shift(c.end)}))};
}
// Clipboard snapshots are detached, and pasted objects/clips receive fresh IDs.
export function pasteItem(item,at,duration,uid) {
  const value=structuredClone(item.value);
  if(item.kind==='object'){
    const first=Math.min(value.start,...value.keys.map(k=>k.t),...value.effects.map(c=>c.start));
    const last=Math.max(value.end,...value.keys.map(k=>k.t),...value.effects.map(c=>c.end));
    if(last-first>duration+1e-9)throw new Error('Copied object does not fit in project');
    const delta=clamp(at-value.start,-first,Math.max(-first,duration-last));
    const shift=t=>clamp(t+delta,0,duration);
    return {...value,id:uid(),name:value.name+' copy',start:shift(value.start),end:shift(value.end),keys:value.keys.map(k=>({...k,t:shift(k.t)})),effects:value.effects.map(c=>({...c,id:uid(),start:shift(c.start),end:shift(c.end)}))};
  }
  if(item.kind==='clip'){
    if(value.end-value.start>duration)throw new Error('Copied effect does not fit in project');
    return {...adjustClip(value,'move',at,duration),id:uid()};
  }
  if(item.kind==='key')return {...value,t:clamp(at,0,duration)};
  throw new Error('Unknown clipboard item');
}

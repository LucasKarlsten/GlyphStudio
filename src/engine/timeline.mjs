import { EFFECTS } from './effects.mjs';
export const CLIP_TYPES=Object.freeze([...EFFECTS.filter(x=>x!=='none'),'fade-in','fade-out']);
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

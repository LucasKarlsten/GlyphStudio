export const PRESETS=Object.freeze({
  orbital:Object.freeze({label:'Orbital intro',clips:Object.freeze([Object.freeze(['orbit',0,.85,1]),Object.freeze(['reveal',.4,1,.75])])}),
  glitch:Object.freeze({label:'Glitch reveal',clips:Object.freeze([Object.freeze(['reveal',0,1,1]),Object.freeze(['glitch',0,.65,.7])])}),
  fade:Object.freeze({label:'Fade outro',clips:Object.freeze([Object.freeze(['fade-out',0,1,1])])}),
});

export function presetClips(name,{start,duration,strength},makeId) {
  if(!Object.hasOwn(PRESETS,name))throw Error('Unknown animation preset.');
  if(!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<.1||
     !Number.isFinite(strength)||strength<0||strength>1)throw Error('Invalid preset timing or strength.');
  return PRESETS[name].clips.map(([type,from,to,multiplier])=>({
    id:makeId(),type,start:start+duration*from,end:start+duration*to,strength:strength*multiplier,
  }));
}

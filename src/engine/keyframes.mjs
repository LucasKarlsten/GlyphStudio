// Frame-snapped time, with exact project end available even at fractional frame counts.
export function snapTime(time, duration, fps) {
  if(!Number.isFinite(time))throw new Error('Invalid keyframe time');
  if(time<=0)return 0;
  if(time>=duration)return duration;
  return Math.min(duration,Math.round(Math.round(time*fps)/fps*1000)/1000);
}
export function moveKeyframe(keys, from, to, duration, fps) {
  const source=keys.find(k=>k.t===from);
  if(!source)throw new Error('Keyframe not found');
  const t=snapTime(to,duration,fps);
  if(keys.some(k=>k!==source&&Math.abs(k.t-t)<.0005))throw new Error('Another keyframe already occupies that time');
  return keys.map(k=>k===source?{...k,t}:k).sort((a,b)=>a.t-b.t);
}

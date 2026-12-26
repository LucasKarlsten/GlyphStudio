const seenKey='glyph-studio:onboarding-v1';
const GAP=12;

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const art=project=>project.layers.map(({id,text,keys})=>[id,text,keys]);
const clipIds=project=>project.layers.flatMap(l=>l.effects.map(c=>c.id));
const seconds=t=>t.toFixed(2);

/* Each step describes itself from the current project, so undo, deletion and a changed selection
   are handled by reading state again. `done` returns the text to show once the user has tried it.
   `rings` lists what to highlight. The first one is where to interact. `avoid` lists what else the
   tour panel should not cover. */
const steps=[
  {
    title:'Add your first artwork',
    text:({get})=>get('icon-add').disabled?
      'Choose a file to import, or switch to Icon or Text. Then press Add artwork.':
      'The preview shows exactly what you will add, in the color you pick. Press Add artwork to put it on the canvas.',
    done:({added})=>added&&added.name+' is on the canvas, with the same shape and color as the preview.',
    rings:({get,done})=>done?[get('selection-outline'),get('icon-preview')]:
      [get('icon-add'),[get('asset-kind'),get('icon-add').parentElement]],
    avoid:({get,done})=>done?[get('canvas-surface')]:[],
  },
  {
    title:'Move it on the canvas',
    text:()=>'Click artwork to select it, then drag to move it. Drag a corner handle to resize it. Try it, or just keep going.',
    done:({project,before})=>!same(art(project),before.art)&&project.layers.length===before.art.length&&
      'That is all it takes. Undo takes back any edit.',
    rings:({get})=>[get('canvas-surface')],
  },
  {
    title:'Bring it to life',
    text:({target,selected})=>!target?'There is nothing to animate yet. Press Add artwork first.':
      selected?target.name+' is selected in the timeline. Click an effect to add it to that row.':
      'Select '+target.name+' in the timeline, then click an effect to add it.',
    done:({clip,clipName})=>clip&&clipName+' runs at '+seconds(clip.start)+'–'+seconds(clip.end)+
      ' s. Drag the clip to move it, or drag its edges to trim it.',
    rings:({get,target,selected,clip,row,bar})=>!target?[get('icon-add')]:
      clip?[bar(clip.id)]:selected?[get('effects'),row(target.id)]:[row(target.id)],
  },
  {
    title:'Play it back',
    text:()=>'The playhead marks the current frame. Press Play to run the animation, or drag the playhead to stop at any moment.',
    done:({moved})=>moved&&'The canvas always shows the frame under the playhead. The Left and Right keys step one frame at a time.',
    rings:({get})=>[get('playhead-handle'),get('play')],
    // The playhead travels along the whole ruler.
    avoid:({get})=>[get('playhead-handle').parentElement,get('canvas-surface')],
  },
  {
    title:'Take it to your terminal',
    text:()=>'Script downloads your animation as a Bash file you can run. Use .glyph for playback data only, and Save to keep a project you can edit. There is no need to download anything now.',
    rings:({get})=>[get('export')],
  },
  {
    title:'What do you want to do next?',
    text:()=>'You can open this tour again from Help.',
    rings:()=>[],
  },
];

/** `editor` gives access to the project: see the call in main.mjs. Returns refresh(), to call after every change. */
export function bindOnboarding(editor,doc=document) {
  const get=id=>doc.getElementById(id),view=doc.defaultView;
  const welcome=get('welcome'),tour=get('onboarding-tour'),help=get('onboarding-help');
  const next=get('tour-next'),back=get('tour-back'),heading=get('tour-title'),copy=get('tour-copy');
  let index=0,before=null,addedId=null,revealed='',frame=0,listening=null;
  const rings=[];
  function remember(){
    try{view.localStorage.setItem(seenKey,'1');}catch{/* The tour also works without storage. */}
  }
  function focusHelp(){help.focus({preventScroll:true});}

  const tracks=get('tracks');
  const row=id=>tracks.querySelector('[data-layer="'+view.CSS.escape(id)+'"] .object-track');
  const bar=id=>tracks.querySelector('.effect-clip[data-item="'+view.CSS.escape(id)+'"]');
  function context(){
    const project=editor.project(),layer=id=>project.layers.find(l=>l.id===id);
    const fresh=project.layers.filter(l=>!before.layers.includes(l.id));
    if(index===0&&fresh.length)addedId=fresh.at(-1).id;
    const selected=layer(editor.selected());
    const clips=project.layers.flatMap(l=>l.effects).filter(c=>!before.clips.includes(c.id));
    const clip=clips.at(-1);
    if(editor.time()!==before.time)before.moved=true;
    return {get,row,bar,project,before,selected,clip,clipName:clip&&bar(clip.id)?.textContent,
      added:fresh.at(-1),moved:before.moved,
      // Effects go to the selected object. Without a selection, suggest the one added in step 1.
      target:selected??layer(addedId)??project.layers.at(-1)};
  }

  // The part of the timeline that sticky labels and the ruler leave visible.
  function trackBounds(el){
    const box=tracks.getBoundingClientRect(),ruler=tracks.querySelector('.ruler').getBoundingClientRect();
    const label=tracks.querySelector('.track-label').getBoundingClientRect();
    return {left:el.closest('.rail')?label.right:box.left,top:el.closest('.ruler')?box.top:ruler.bottom,
      right:box.left+tracks.clientWidth,bottom:box.top+tracks.clientHeight};
  }
  function revealTrack(el,across=el){
    const box=trackBounds(across),r=el.getBoundingClientRect(),x=across.getBoundingClientRect();
    if(r.top<box.top)tracks.scrollTop-=box.top-r.top;
    else if(r.bottom>box.bottom)tracks.scrollTop+=r.bottom-box.bottom;
    if(x.right<box.left+GAP||x.left>box.right-GAP)tracks.scrollLeft+=x.left-box.left-2*GAP;
  }
  function show(el){
    if(!el)return;
    editor.reveal(el);
    if(!tracks.contains(el))el.scrollIntoView({block:'nearest',inline:'nearest'});
    else revealTrack(el,el.querySelector('.object-bar')??el);
  }
  // What the user can see of an element, or null.
  function visible(el){
    const r=el.getBoundingClientRect();
    const box={left:r.left,top:r.top,right:r.right,bottom:r.bottom};
    const clip=b=>{
      box.left=Math.max(box.left,b.left);box.top=Math.max(box.top,b.top);
      box.right=Math.min(box.right,b.right);box.bottom=Math.min(box.bottom,b.bottom);
    };
    if(!r.width||!r.height)return null;
    if(tracks.contains(el))clip(trackBounds(el));
    for(let p=el.parentElement;p&&p!==doc.body;p=p.parentElement){
      const {overflowX,display}=view.getComputedStyle(p);
      // On small screens main and header have no box of their own.
      if(overflowX!=='visible'&&display!=='contents')clip(p.getBoundingClientRect());
    }
    clip({left:0,top:0,right:view.innerWidth,bottom:view.innerHeight});
    return box.right>box.left&&box.bottom>box.top?box:null;
  }
  function outline(target){
    const boxes=[target].flat().filter(Boolean).map(visible).filter(Boolean);
    if(!boxes.length)return null;
    // The playhead is two pixels wide. Its handle is wider and starts above it.
    const pad=target.id==='playhead-handle'?{x:9,y:9}:Array.isArray(target)?{x:8,y:8}:{x:3,y:3};
    return {left:Math.max(1,Math.min(...boxes.map(b=>b.left))-pad.x),top:Math.max(1,Math.min(...boxes.map(b=>b.top))-pad.y),
      right:Math.min(view.innerWidth-1,Math.max(...boxes.map(b=>b.right))+pad.x),
      bottom:Math.min(view.innerHeight-1,Math.max(...boxes.map(b=>b.bottom))+pad.y)};
  }

  const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*
    Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  function place(boxes,force){
    const width=tour.offsetWidth,height=tour.offsetHeight;
    const right=view.innerWidth-width-GAP,bottom=view.innerHeight-height-GAP;
    const at=(left,top)=>{
      left=Math.max(GAP,Math.min(left,right));top=Math.max(GAP,Math.min(top,bottom));
      return {left,top,right:left+width,bottom:top+height};
    };
    const cost=box=>boxes.reduce((sum,b)=>sum+overlap(box,b),0);
    const now=tour.getBoundingClientRect();
    // Stay put unless something needs the space.
    if(!force&&!cost(now)&&now.left>=0&&now.top>=0&&now.right<=view.innerWidth&&now.bottom<=view.innerHeight)return;
    let options=[at((view.innerWidth-width)/2,(view.innerHeight-height)/2)];
    if(boxes.length){
      const x=b=>(b.left+b.right-width)/2,y=b=>(b.top+b.bottom-height)/2;
      options=[...boxes.map(b=>at(b.right+GAP,y(b))),...boxes.map(b=>at(x(b),b.bottom+GAP)),
        ...boxes.map(b=>at(x(b),b.top-GAP-height)),...boxes.map(b=>at(b.left-GAP-width,y(b))),
        at(right,bottom),at(GAP,bottom),at(right,GAP),at(GAP,GAP)];
    }
    const best=options.reduce((a,b)=>cost(b)<cost(a)?b:a);
    tour.style.left=best.left+'px';tour.style.top=best.top+'px';
  }

  function paint(force=false){
    if(tour.hidden)return;
    const step=steps[index],state=context();
    const done=state.done=step.done?.(state)||'';
    const text=done||step.text(state);
    if(copy.textContent!==text)copy.textContent=text;
    tour.classList.toggle('done',Boolean(done));
    const targets=step.rings(state);
    // Bring a new target into view once. After that, scrolling belongs to the user.
    const id=[index,Boolean(done),state.target?.id,state.clip?.id].join();
    if(id!==revealed){
      revealed=id;
      for(const target of [...targets].reverse())show([target].flat().at(-1));
    }
    const boxes=targets.map(outline);
    while(rings.length<boxes.length){
      const ring=doc.createElement('div');
      ring.className='tour-ring';ring.setAttribute('aria-hidden','true');
      tour.before(ring);rings.push(ring);
    }
    while(rings.length>boxes.length)rings.pop().remove();
    boxes.forEach((b,i)=>{
      const ring=rings[i];
      ring.hidden=!b;
      if(b)Object.assign(ring.style,{left:b.left+'px',top:b.top+'px',width:b.right-b.left+'px',height:b.bottom-b.top+'px'});
    });
    const avoid=(step.avoid?.(state)??[]).map(outline);
    place([...boxes,...avoid].filter(Boolean),force);
  }
  // Many events can move a target. Measure once, in the next frame.
  function refresh(){
    if(tour.hidden||frame)return;
    frame=view.requestAnimationFrame(()=>{frame=0;paint();});
  }
  function listen(){
    listening=new view.AbortController();
    const options={capture:true,passive:true,signal:listening.signal};
    view.addEventListener('scroll',refresh,options);
    // A smaller window can push the target out of its panel.
    view.addEventListener('resize',()=>{revealed='';refresh();},options);
    for(const type of ['input','change','toggle'])doc.addEventListener(type,refresh,options);
    // Panels are resized, hidden and refilled without a window event.
    const sizes=new view.ResizeObserver(refresh);
    for(const el of doc.querySelectorAll('main,main>*,#asset-panel>*,#canvas-surface,.timeline,#tracks'))sizes.observe(el);
    listening.signal.addEventListener('abort',()=>sizes.disconnect());
  }

  function showStep(){
    const project=editor.project(),last=index===steps.length-1;
    before={layers:project.layers.map(l=>l.id),clips:clipIds(project),art:art(project),time:editor.time(),moved:false};
    heading.textContent=steps[index].title;
    get('tour-progress').textContent='Step '+(index+1)+' of '+steps.length;
    back.disabled=index===0;
    get('tour-finish').hidden=!last;
    get('tour-skip').hidden=last;
    next.textContent=last?'Continue editing':'Next';
    revealed='';
    // Effects apply to the selected object, so step 3 starts with the artwork from step 1.
    if(index===2){
      const target=project.layers.find(l=>l.id===addedId)??context().target;
      if(target&&editor.selected()!==target.id)editor.select(target.id);
    }
    tour.scrollTop=0;
    paint(true);
    heading.focus({preventScroll:true});
  }
  function closeTour(){
    remember();
    listening?.abort();listening=null;
    view.cancelAnimationFrame(frame);frame=0;
    for(const ring of rings.splice(0))ring.remove();
    tour.hidden=true;
    focusHelp();
  }
  function startTour(){
    remember();
    welcome.close();
    index=0;addedId=null;
    tour.hidden=false;
    listen();
    showStep();
  }
  get('welcome-dismiss').onclick=()=>{remember();welcome.close();focusHelp();};
  get('welcome-tour').onclick=startTour;
  welcome.addEventListener('cancel',e=>{e.preventDefault();remember();welcome.close();focusHelp();});
  get('tour-skip').onclick=closeTour;
  next.onclick=()=>{if(index===steps.length-1)closeTour();else{index++;showStep();}};
  back.onclick=()=>{if(index){index--;showStep();}};
  // The tour stays open if the user decides to keep unsaved changes.
  for(const choice of get('tour-finish').querySelectorAll('button')){
    choice.onclick=async()=>{if(await editor.start(choice.dataset.start))closeTour();};
  }
  help.onclick=()=>{if(tour.hidden)welcome.showModal();else closeTour();};
  doc.addEventListener('keydown',e=>{
    if(welcome.open){
      // Allow native dialog dismissal, Tab and button activation, but not editor shortcuts.
      e.stopPropagation();
    }else if(!tour.hidden&&e.key==='Escape'){
      e.preventDefault();e.stopPropagation();closeTour();
    }
  },true);
  let seen=false;
  try{seen=view.localStorage.getItem(seenKey)==='1';}catch{/* First visit without storage. */}
  if(!seen)welcome.showModal();
  return refresh;
}

const seenKey='glyph-studio:onboarding-v1';
const steps=[
  {target:'asset-panel',title:'1 / 5 · Pick your artwork',text:'Choose an icon or build text. See what Braille HD looks like in the asset preview, then use Add icon or Add art to put it on the canvas.'},
  {target:'canvas-surface',title:'2 / 5 · Move it on the canvas',text:'Click visible artwork to select it. Drag it to reposition it, or drag a corner handle to resize it. You can try it or just keep going.'},
  {target:'tour-timeline',title:'3 / 5 · Add some motion',text:'Each object has a track. Drag an effect from Assets onto a track, or select an object and click an effect. Trim a clip to change when it runs.'},
  {target:'playback-controls',title:'4 / 5 · Scrub or play',text:'Drag the playhead to inspect a moment, or click Play to run the animation. Outside controls, use Left and Right to step through frames.'},
  {target:'export-controls',title:'5 / 5 · Take it to your terminal',text:'Save project keeps an editable JSON. Download script makes runnable Bash. Download .glyph saves data only.'},
];

export function bindOnboarding(doc=document) {
  const get=id=>doc.getElementById(id);
  const welcome=get('welcome'), tour=get('onboarding-tour'), help=get('onboarding-help');
  const next=get('tour-next'), back=get('tour-back'), heading=get('tour-title');
  let index=0,highlight=null;
  function remember(){
    try{doc.defaultView.localStorage.setItem(seenKey,'1');}catch{/* The tour also works without storage. */}
  }
  function focusHelp(){help.focus({preventScroll:true});}
  function showStep(){
    highlight?.classList.remove('tour-highlight');
    const step=steps[index];
    highlight=get(step.target);
    highlight.classList.add('tour-highlight');
    heading.textContent=step.title;
    get('tour-copy').textContent=step.text;
    back.disabled=index===0;
    next.textContent=index===steps.length-1?'Finish':'Next';
    const bounds=highlight.getBoundingClientRect();
    const tourHeight=tour.getBoundingClientRect().height;
    // Keep the walkthrough away from lower targets like the timeline.
    tour.dataset.side=bounds.top>tourHeight+36?'top':'bottom';
    highlight.scrollIntoView({block:'nearest',inline:'nearest'});
    heading.focus({preventScroll:true});
  }
  function closeTour(){
    remember();
    highlight?.classList.remove('tour-highlight');
    highlight=null;
    tour.hidden=true;
    focusHelp();
  }
  function startTour(){
    remember();
    welcome.close();
    index=0;
    tour.hidden=false;
    showStep();
  }
  get('welcome-dismiss').onclick=()=>{remember();welcome.close();focusHelp();};
  get('welcome-tour').onclick=startTour;
  welcome.addEventListener('cancel',e=>{e.preventDefault();remember();welcome.close();focusHelp();});
  get('tour-skip').onclick=closeTour;
  next.onclick=()=>{if(index===steps.length-1)closeTour();else{index++;showStep();}};
  back.onclick=()=>{if(index){index--;showStep();}};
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
  try{seen=doc.defaultView.localStorage.getItem(seenKey)==='1';}catch{/* First visit without storage. */}
  if(!seen)welcome.showModal();
}

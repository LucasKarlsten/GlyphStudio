// Run with a Playwright Page on a fresh Studio preview using the startup fixture.
export async function checkWorkspace(page){
  const assert=(ok,message)=>{if(!ok)throw Error(message);};
  const click=selector=>page.locator(selector).first().click({timeout:3000});
  const state=()=>page.innerText('#state');
  const paint=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const edit=(selector,value,event='change')=>page.locator(selector).evaluate((el,[value,event])=>{
    el.value=value;
    el.dispatchEvent(new Event(event));
  },[value,event]);
  if(await page.isVisible('#welcome-dismiss'))await click('#welcome-dismiss');
  assert(await page.textContent('#now')==='4.000','Expected the finished startup frame');
  assert(await page.locator('#preview').evaluate(e=>e.textContent.includes('create motion, not frames.')),'Missing startup subtitle');
  await click('#play');
  await page.waitForFunction(()=>document.querySelector('#seek').valueAsNumber<1,null,{timeout:2000});
  await click('#play');
  // The startup project changes glyphs and clears old positions across the loop.
  await page.evaluate(async()=>{
    const {render}=await import('/src/engine/render.mjs');
    const {loadStartupProject}=await import('/src/examples/startup.mjs');
    const project=await loadStartupProject();
    const seek=document.querySelector('#seek'),preview=document.querySelector('#preview');
    const nodes=Array.from(preview.querySelectorAll('.terminal-cell'),cell=>cell.firstChild);
    const sample=document.createElement('span');
    for(const t of [0,1.2,2.7,3.98,0]){
      seek.value=t;
      seek.dispatchEvent(new Event('input'));
      const expected=render(project,t).flat();
      const cells=preview.querySelectorAll('.terminal-cell');
      if(cells.length!==expected.length)throw Error('Incorrect terminal dimensions');
      cells.forEach((cell,i)=>{
        if(cell.firstChild!==nodes[i])throw Error('Terminal rebuilt while scrubbing');
        sample.style.color=expected[i].color;
        if(cell.textContent!==expected[i].ch||cell.style.color!==sample.style.color){
          throw Error('Stale terminal cell '+i+' at '+t);
        }
      });
    }
  });
  for(const [width,height] of [[1920,1080],[900,560],[390,800],[1280,800]]){
    await page.setViewportSize({width,height});
    await paint();
    assert(await page.evaluate(()=>{
      const view=document.querySelector('.terminal'),pre=document.querySelector('#preview');
      return view.clientWidth>=pre.offsetWidth+20&&view.clientHeight>=pre.offsetHeight+20&&document.body.scrollHeight<=innerHeight;
    }),'Canvas overflow at '+width);
    if(width===390||width===1280){
      await click('#onboarding-help');
      await click('#welcome-tour');
      for(let step=0;step<5;step++){
        await paint();
        assert(await page.evaluate(()=>{
          const a=document.querySelector('.tour-highlight').getBoundingClientRect();
          const b=document.querySelector('#onboarding-tour').getBoundingClientRect();
          return a.width>0&&a.top>=0&&a.bottom<=innerHeight&&(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
        }),'Tour overlap at '+width+' step '+step);
        await click('#tour-next');
      }
    }
    if(width===390){
      await click('.object-label');
      for(const panel of ['assets','properties','timeline','properties']){
        await click('[data-panel='+panel+']');
        assert(await page.isVisible('#play'),'Playback hidden');
      }
      assert((await page.textContent('#inspector-title')).includes('Glyph Studio'),'Mobile selection lost');
    }
  }
  await page.evaluate(()=>document.fonts.ready);
  assert(await page.evaluate(()=>['13px Plex','600 14px Plex','12px PlexMono'].every(font=>document.fonts.check(font))),'Editor fonts unavailable');
  await click('.key');
  assert(await page.textContent('#now')==='0.000'&&await page.textContent('#track-time')==='0.000 s','Transport and ruler disagree');
  assert(await page.isVisible('.current .object-bar.corners')&&await page.isVisible('#selection-outline'),'Selection marks missing');
  const x=page.getByLabel('X (center = 0)');
  await x.fill('2');
  await x.press('Enter');
  assert(await x.inputValue()==='2','Position field did not commit');
  await click('#undo');
  // Commits rebuild the inspector. Editing must continue where the user left off.
  const settle=()=>page.evaluate(()=>new Promise(done=>setTimeout(done,20)));
  const focused=()=>page.evaluate(()=>document.activeElement.getAttribute('aria-label'));
  const canvasTop=()=>page.locator('#preview').evaluate(el=>el.getBoundingClientRect().top);
  const initial=Number(await x.inputValue()),top=await canvasTop();
  await x.focus();
  for(let i=0;i<3;i++){await page.keyboard.press('ArrowUp');await settle();}
  assert(await x.inputValue()===String(initial+3),'Arrow stepping lost focus');
  for(let i=0;i<3;i++)await page.keyboard.press('Control+z');
  assert(await x.inputValue()===String(initial)&&await state()==='Unchanged','Undo blocked by a committed field');
  await x.fill('2');
  await page.keyboard.press('Tab');
  await settle();
  assert(await x.inputValue()==='2'&&await focused()==='Y (center = 0)','Tab lost its place');
  await x.fill('3');
  await page.getByLabel('Y (center = 0)').click();
  await settle();
  assert(await x.inputValue()==='3'&&await focused()==='Y (center = 0)','Click between fields lost focus');
  await click('#undo');
  await click('#undo');
  await click('.object-label');
  await x.fill('4');
  await page.locator('.set-key').click({delay:50});
  assert((await page.textContent('#inspector-title')).includes('Key 0.000')&&await x.inputValue()==='4','Pending edit swallowed a click');
  await click('#undo');
  await click('#undo');
  await click('.object-label');
  await click('.effect-preset');
  assert((await page.innerText('#message')).includes('Particle assembly')&&await canvasTop()===top,'Message moved the canvas');
  await click('#undo');
  assert(await state()==='Unchanged'&&await page.innerText('#message')==='','Stale message');
  await click('#reset');
  await click('#loop');
  assert(await page.isChecked('#loop'),'Loop toggle');
  await edit('#seek','3.9','input');
  const firstCell=await page.locator('.terminal-cell').first().elementHandle();
  await click('#play');
  assert(await page.getByRole('button',{name:'Pause',exact:true}).isVisible(),'Missing Pause label');
  await page.waitForFunction(()=>document.querySelector('#seek').valueAsNumber<1);
  assert(await firstCell.evaluate(cell=>cell===document.querySelector('.terminal-cell')),'Terminal rebuilt at loop boundary');
  await click('#play');
  await click('#loop');
  await click('#reset');
  await page.getByRole('radio',{name:'Text',exact:true}).check();
  await page.fill('#asset-text','TEST');
  await click('#icon-add');
  assert(await page.textContent('#inspector-title strong')==='TEST','Text asset selection');
  await click('#undo');
  await page.getByRole('radio',{name:'Icon',exact:true}).check();
  const toggle=page.locator('.collapse').first();
  await toggle.focus();
  for(const expanded of ['false','true']){
    await page.keyboard.press('Space');
    assert(await toggle.getAttribute('aria-expanded')===expanded&&await toggle.evaluate(el=>el===document.activeElement),'Toggle focus lost');
  }
  await click('.object-label');
  const color='#inspector input[type=color]';
  await edit(color,'#123456');
  assert(await state()==='Unsaved changes'&&await page.inputValue(color)==='#123456','Single-key color');
  assert(await page.locator('header').evaluate(el=>el.scrollWidth<=el.clientWidth),'Command strip overflow');
  assert(await page.textContent('#inspector .swatch')==='#123456','Stale swatch');
  await click('#undo');
  assert(await state()==='Unchanged','Undo dirty');
  await click('#redo');
  await click('#export');
  await click('#save');
  assert((await page.innerText('#message')).includes('glyph-project.json'),'Stale export status');
  // The wordmark has a single transform. Animate it before testing insertion.
  await edit('#seek','1.2','input');
  await click('.set-key');
  await click('.object-label');
  await edit('#seek','.522','input');
  await edit(color,'#abcdef');
  assert((await page.textContent('#inspector h2.keyed')).includes('Keyed at 0.533'),'Missing snapped key');
  await click('#undo');
  await click('#undo');
  assert(await state()==='Download requested','Saved baseline lost');
  await click('#redo');
  for(const accept of [false,true]){
    await page.evaluate(async accept=>{
      const file=await (await fetch('./src/examples/startup-project.json')).blob();
      const transfer=new DataTransfer();
      transfer.items.add(new File([file],'fixture.json'));
      const input=document.querySelector('#file');
      input.files=transfer.files;
      const original=window.confirm;
      let asked=false;
      window.confirm=()=>{asked=true;return accept;};
      try{await input.onchange();}finally{window.confirm=original;}
      if(!asked)throw Error('Missing replacement warning');
    },accept);
    assert(await state()===(accept?'Loaded':'Unsaved changes'),'Replacement state');
  }
  await page.selectOption('#scale','4');
  assert(await page.locator('#tracks').evaluate(el=>el.scrollWidth>el.clientWidth*3),'Timeline zoom');
  return 'Workspace checks passed';
}

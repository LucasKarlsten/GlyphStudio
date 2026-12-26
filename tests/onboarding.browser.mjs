import {expect} from '@playwright/test';
import {test} from './studio.mjs';

const tour='#onboarding-tour',ring='.tour-ring:visible';
const titles=['Add your first artwork','Move it on the canvas','Bring it to life','Play it back','Take it to your terminal','What do you want to do next?'];
// Where the user should act on each step.
const targets=['#icon-add','#canvas-surface','#effects','#playhead-handle','#export'];

const start=page=>page.click('#welcome-tour');
const next=page=>page.click('#tour-next');
const goTo=async(page,step)=>{for(let i=1;i<step;i++)await next(page);await at(page,step);};
const at=async(page,step)=>{
  await expect(page.locator('#tour-progress')).toHaveText('Step '+step+' of 6');
  await expect(page.locator('#tour-title')).toHaveText(titles[step-1]);
};
const layers=page=>page.locator('.object-label').allTextContents();
const row=(page,name)=>page.locator('.object-group',{has:page.getByRole('button',{name,exact:true})}).locator('.object-track');
const box=(page,selector)=>page.locator(selector).first().evaluate(el=>{
  const {left,top,right,bottom}=el.getBoundingClientRect();
  return {left,top,right,bottom};
});

/** The tour panel is on screen and covers none of the highlights. */
async function clear(page){
  await expect(async()=>{
    const problems=await page.evaluate(()=>{
      const rect=el=>el.getBoundingClientRect(),panel=rect(document.querySelector('#onboarding-tour'));
      const rings=[...document.querySelectorAll('.tour-ring:not([hidden])')].map(rect),found=[];
      if(panel.left<0||panel.top<0||panel.right>innerWidth||panel.bottom>innerHeight)found.push('The panel leaves the screen');
      if(!rings.length&&document.querySelector('#tour-finish').hidden)found.push('Nothing is highlighted');
      for(const r of rings){
        if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)found.push('A highlight leaves the screen');
        if(r.left<panel.right&&r.right>panel.left&&r.top<panel.bottom&&r.bottom>panel.top)found.push('The panel covers a highlight');
      }
      return found;
    });
    expect(problems).toEqual([]);
  }).toPass({timeout:3000});
}
/** Highlight `index` surrounds the target, and the pointer reaches the target through it. */
async function highlights(page,target,index=0,clickable=true){
  const locator=typeof target==='string'?page.locator(target).first():target;
  await expect(async()=>{
    const r=await page.locator(ring).nth(index).boundingBox({timeout:500}),t=await locator.boundingBox({timeout:500});
    const x=t.x+t.width/2,y=t.y+t.height/2;
    expect(x>r.x&&x<r.x+r.width&&y>r.y&&y<r.y+r.height,'The highlight is not on its target').toBe(true);
    const [dx,dy]=[r.width-t.width,r.height-t.height];
    expect(dx<40&&dy<40,'The highlight is much larger than its target').toBe(true);
    if(clickable)expect(await locator.evaluate((el,[x,y])=>el.contains(document.elementFromPoint(x,y)),[x,y]),'Something covers the target').toBe(true);
  }).toPass({timeout:3000});
}

for(const [width,height] of [[1280,720],[1366,768],[1440,900],[1920,1080]]){
  test('tour, every step at '+width+'x'+height,async({page},info)=>{
    await page.setViewportSize({width,height});
    const shot=async name=>info.attach(name,{body:await page.screenshot(),contentType:'image/png'});
    const before=await layers(page),canvas=await box(page,'#canvas-surface');
    await start(page);
    await at(page,1);
    expect(await box(page,'#canvas-surface'),'The tour moved the editor').toEqual(canvas);
    await highlights(page,targets[0]);
    await expect(page.locator(ring)).toHaveCount(2);
    await clear(page);
    await shot('step-1');
    await page.selectOption('#icon-choice','Diamond');
    await page.click('#icon-add');
    await expect(page.locator('#tour-copy')).toContainText('Diamond is on the canvas');
    expect(await layers(page)).toEqual(['Diamond',...before]);
    // The preview and the object it became.
    await highlights(page,'#selection-outline',0,false);
    await highlights(page,'#icon-preview',1);
    await clear(page);
    await shot('step-1-done');

    await next(page);
    await at(page,2);
    await highlights(page,targets[1]);
    await clear(page);
    await shot('step-2');
    const art=await box(page,'#selection-outline'),x=(art.left+art.right)/2,y=(art.top+art.bottom)/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x-60,y,{steps:4});
    await page.mouse.up();
    await expect(page.locator('#tour-copy')).toContainText('Undo');

    await next(page);
    await at(page,3);
    await expect(page.locator('#tour-copy')).toContainText('Diamond is selected');
    await expect(page.locator('.object-group.current .object-label')).toHaveText('Diamond');
    await highlights(page,targets[2]);
    await highlights(page,row(page,'Diamond'),1);
    await clear(page);
    await shot('step-3');
    await page.locator('.effect-preset',{hasText:'Reveal'}).click();
    await expect(page.locator('#tour-copy')).toContainText('Reveal runs at 3.00–4.00 s');
    await highlights(page,'.effect-clip.selected');
    await clear(page);
    await shot('step-3-done');

    await next(page);
    await at(page,4);
    await highlights(page,targets[3]);
    await highlights(page,'#play',1);
    await clear(page);
    await shot('step-4');
    await page.click('#play');
    await page.waitForFunction(()=>{const t=document.querySelector('#seek').valueAsNumber;return t>.5&&t<3;});
    await page.click('#play');
    await highlights(page,targets[3]);
    await clear(page);
    await shot('step-4-done');

    await next(page);
    await at(page,5);
    await highlights(page,targets[4]);
    await clear(page);
    await shot('step-5');

    await next(page);
    await at(page,6);
    await expect(page.locator(ring)).toHaveCount(0);
    await clear(page);
    await shot('step-6');
    // Nothing had to be downloaded, and the work is still here.
    await page.getByRole('button',{name:'Continue editing'}).click();
    await expect(page.locator(tour)).toBeHidden();
    expect(await layers(page)).toEqual(['Diamond',...before]);
    await expect(page.locator('#state')).toHaveText('Unsaved changes');
  });
}

test('tour scrolls the timeline to the artwork from step 1',async({page})=>{
  await start(page);
  await page.click('#icon-add');
  await page.selectOption('#scale','8');
  // The object bar starts halfway in, and both scroll positions hide it.
  await page.getByLabel('From (s)').fill('1');
  await page.getByLabel('From (s)').press('Enter');
  await page.getByLabel('Until (s)').fill('1.5');
  await page.getByLabel('Until (s)').press('Enter');
  await page.locator('.object-label').last().click();
  const tracks=page.locator('#tracks');
  await tracks.evaluate(el=>{el.scrollTop=el.scrollHeight;el.scrollLeft=el.scrollWidth;});
  await goTo(page,3);
  const added=page.locator('.object-group').first();
  await expect(added).toHaveClass(/current/);
  await highlights(page,'#effects');
  await expect(page.locator(ring)).toHaveCount(2);
  const [bar,view,label,ruler]=[await added.locator('.object-bar').boundingBox(),await tracks.boundingBox(),
    await added.locator('.track-label').first().boundingBox(),await page.locator('.ruler').boundingBox()];
  expect(bar.x).toBeGreaterThanOrEqual(label.x+label.width-1);
  expect(bar.x).toBeLessThan(view.x+view.width);
  expect(bar.y).toBeGreaterThanOrEqual(ruler.y+ruler.height-1);
  expect(bar.y+bar.height).toBeLessThanOrEqual(view.y+view.height);
  // From here on, scrolling belongs to the user. The highlight leaves with its row.
  await tracks.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await expect(page.locator(ring)).toHaveCount(1);
  await clear(page);
});

test('tour follows another selection, a removed object and undo',async({page})=>{
  const copy=page.locator('#tour-copy');
  await start(page);
  await page.click('#icon-add');
  await goTo(page,3);
  await expect(copy).toContainText('Spark is selected');
  await page.getByRole('button',{name:'Glyph Studio',exact:true}).click();
  await expect(copy).toContainText('Glyph Studio is selected');
  await highlights(page,row(page,'Glyph Studio'),1);
  // Without a selection, the tour points back at the artwork from step 1.
  await page.locator('.stage-label span').first().click();
  await expect(copy).toContainText('Select Spark in the timeline');
  await highlights(page,page.locator('.object-track').first());
  await page.locator('.object-label').first().click();
  await expect(copy).toContainText('Spark is selected');
  await page.keyboard.press('Delete');
  await expect(copy).not.toContainText('Spark is selected');
  await expect(copy).toContainText('is selected in the timeline');
  await page.locator('.effect-preset',{hasText:'Wave'}).click();
  await expect(copy).toContainText('Wave runs at');
  await highlights(page,'.effect-clip.selected');
  await page.click('#undo');
  await expect(copy).toContainText('Click an effect');
  await clear(page);
});

test('tour goes back, can be left at any step and starts over',async({page})=>{
  await start(page);
  await expect(page.locator('#tour-back')).toBeHidden();
  await goTo(page,6);
  for(let step=5;step>=1;step--){
    await page.click('#tour-back');
    await at(page,step);
    await highlights(page,targets[step-1]);
    await clear(page);
  }
  for(let step=1;step<=5;step++){
    await goTo(page,step);
    if(step%2)await page.click('#tour-skip');
    else await page.keyboard.press('Escape');
    await expect(page.locator(tour)).toBeHidden();
    await expect(page.locator('.tour-ring')).toHaveCount(0);
    await expect(page.locator('#onboarding-help')).toBeFocused();
    await page.click('#onboarding-help');
    await start(page);
    await at(page,1);
  }
  await page.click('#tour-skip');
  // Looking around changed nothing, and the choice is remembered.
  await expect(page.locator('#state')).toHaveText('Unchanged');
  await page.reload();
  await page.waitForSelector('.key');
  await expect(page.locator('#welcome')).toBeHidden();
});

test('tour leaves nothing behind',async({page})=>{
  await start(page);
  await goTo(page,4);
  await page.click('#tour-skip');
  await page.evaluate(()=>{
    window.frames_=0;
    const request=window.requestAnimationFrame;
    window.requestAnimationFrame=fn=>{window.frames_++;return request(fn);};
    document.querySelector('#tracks').scrollTop=40;
    document.querySelector('#seek').value=1;
    document.querySelector('#seek').dispatchEvent(new Event('input',{bubbles:true}));
  });
  await page.setViewportSize({width:1100,height:700});
  await page.evaluate(()=>new Promise(done=>setTimeout(done,100)));
  expect(await page.evaluate(()=>window.frames_)).toBe(0);
  await expect(page.locator('.tour-ring')).toHaveCount(0);
});

test('tour can start from scratch without losing work by accident',async({page})=>{
  await start(page);
  await page.click('#icon-add');
  const work=await layers(page);
  await goTo(page,6);
  page.once('dialog',dialog=>dialog.dismiss());
  await page.click('[data-start=blank]');
  await expect(page.locator('#message')).toHaveText('Current project retained.');
  await at(page,6);
  expect(await layers(page)).toEqual(work);
  await expect(page.locator('#state')).toHaveText('Unsaved changes');

  let question;
  page.once('dialog',dialog=>{question=dialog.message();return dialog.accept();});
  await page.click('[data-start=blank]');
  await expect(page.locator(tour)).toBeHidden();
  expect(question).toContain('discard unsaved changes');
  expect(await layers(page)).toEqual([]);
  await expect(page.locator('#state')).toHaveText('Unchanged');
  await page.click('#undo');
  expect(await layers(page)).toEqual(work);
  await page.click('#redo');

  // The tour also works on an empty canvas.
  await page.click('#onboarding-help');
  await start(page);
  await goTo(page,3);
  await expect(page.locator('#tour-copy')).toContainText('nothing to animate yet');
  await highlights(page,'#icon-add');
  await page.click('#icon-add');
  await expect(page.locator('#tour-copy')).toContainText('Spark is selected');
  await highlights(page,'#effects');
  expect(await layers(page)).toEqual(['Spark']);
});

test('tour opens each template',async({page})=>{
  const asked=[];
  page.on('dialog',dialog=>{asked.push(dialog.message());return dialog.accept();});
  await start(page);
  for(const [name,expected] of [['demo',['Subtitle','Title','Spark']],['startup',await layers(page)]]){
    await goTo(page,6);
    await page.click('[data-start='+name+']');
    await expect(page.locator(tour)).toBeHidden();
    expect(await layers(page)).toEqual(expected);
    await expect(page.locator('#state')).toHaveText('Unchanged');
    await page.click('#onboarding-help');
    await start(page);
  }
  // Nothing was edited, so nothing had to be confirmed.
  expect(asked).toEqual([]);
});

test('tour highlight pulses unless motion is reduced',async({page})=>{
  const animation=()=>page.locator(ring).first().evaluate(el=>getComputedStyle(el,'::after').animationName);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await start(page);
  expect(await animation()).toBe('tour-pulse');
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await animation()).toBe('none');
  const style=await page.locator(ring).first().evaluate(el=>{const s=getComputedStyle(el);return [s.borderTopWidth,s.borderTopColor,s.pointerEvents];});
  expect(style).toEqual(['2px','rgb(203, 166, 247)','none']);
});

test('tour follows its targets when the workspace changes',async({page})=>{
  await start(page);
  for(let step=1;step<=5;step++){
    await at(page,step);
    for(const [width,height] of [[1000,700],[1920,1080],[1280,800]]){
      await page.setViewportSize({width,height});
      await highlights(page,targets[step-1]);
      await clear(page);
    }
    if(step===1){
      // Panel sizes and scrolling move targets without a window resize.
      await page.getByRole('button',{name:'Resize assets with arrow keys'}).focus();
      for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');
      await highlights(page,targets[0]);
      await page.locator('#asset-panel').evaluate(el=>{el.scrollTop=60;});
      await highlights(page,targets[0]);
      await page.getByRole('radio',{name:'Text',exact:true}).check();
      await page.locator('#icon-add').scrollIntoViewIfNeeded();
      await highlights(page,targets[0]);
      await clear(page);
    }
    if(step===4){
      await page.locator('#playhead-handle').focus();
      await page.locator('#seek').fill('1');
      await highlights(page,targets[3]);
      await page.selectOption('#scale','2');
      await highlights(page,targets[3]);
    }
    await next(page);
  }
});

test('tour works from the keyboard',async({page})=>{
  await expect(page.locator('#welcome-tour')).toBeFocused();
  await page.keyboard.press('Enter');
  for(let step=1;step<=5;step++){
    await at(page,step);
    await expect(page.locator('#tour-title')).toBeFocused();
    await page.locator('#tour-next').focus();
    await page.keyboard.press('Enter');
  }
  await at(page,6);
  await page.keyboard.press('Escape');
  await expect(page.locator(tour)).toBeHidden();
});

for(const [width,height] of [[390,800],[320,568],[844,390]]){
  test('tour stays usable at '+width+'x'+height,async({page},info)=>{
    await page.setViewportSize({width,height});
    await start(page);
    for(let step=1;step<=6;step++){
      await at(page,step);
      if(step<6)await expect(page.locator(ring).first()).toBeVisible();
      const panel=await box(page,tour);
      expect(panel.left>=0&&panel.top>=0&&panel.right<=width&&panel.bottom<=height,'The panel leaves the screen').toBe(true);
      if(width===390&&step<6)await clear(page);
      await info.attach('step-'+step,{body:await page.screenshot(),contentType:'image/png'});
      // Playwright refuses to click anything that is covered or off screen.
      await page.locator(step<6?'#tour-skip':'#tour-next').click({trial:true});
      if(step<6)await next(page);
    }
    await page.keyboard.press('Escape');
    await expect(page.locator(tour)).toBeHidden();
  });
}

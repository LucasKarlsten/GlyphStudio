// Run with a fresh Playwright Page on the local Studio preview.
export async function checkImports(page){
  const assert=(ok,message)=>{if(!ok)throw Error(message);};
  if(await page.isVisible('#welcome-dismiss'))await page.click('#welcome-dismiss');
  const svg=body=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32">'+body+'</svg>';
  const requests=[];
  const track=request=>{if(/^https?:/.test(request.url()))requests.push(request.url());};
  try{
    await page.getByRole('radio',{name:'Import'}).check();
    await page.reload();
    await page.waitForSelector('.key');
    if(await page.getByRole('radio',{name:'Import'}).isChecked()){
      assert(await page.isVisible('#choose-art'),'Restored Import tab has hidden controls');
      assert(await page.isHidden('#icon-settings'),'Restored Import tab shows Icon controls');
    }else{
      await page.getByRole('radio',{name:'Import'}).check();
    }
    page.on('request',track);
    const choose=async source=>{
      await page.locator('#art-file').setInputFiles({name:'logo.svg',mimeType:'image/svg+xml',buffer:Buffer.from(source)});
      await page.waitForFunction(()=>!document.querySelector('#art-source').textContent.includes('Reading'));
    };
    for(const source of [
      svg('<script/>'),svg('<path onclick="alert(1)"/>'),svg('<image href="https://invalid.example/file"/>'),
      svg('<path fill="url(https://invalid.example/paint)"/>'),svg('<foreignObject/>'),
      svg('<style/>'),'<svg',svg('<path/>').replace('viewBox','width="9000" viewBox')
    ]){
      await choose(source);
      assert(await page.isDisabled('#icon-add'),'Accepted invalid SVG');
    }
    await choose(svg('<rect width="32" height="32"/><circle cx="48" cy="16" r="10" fill="#aaa"/>'));
    assert(await page.textContent('#glyph-size')==='64 × 16','SVG aspect ratio');
    const art=()=>page.textContent('#icon-preview');
    assert((await art()).includes('⣿'),'No SVG dots');
    const before=await art();
    await page.locator('#threshold').fill('40');
    assert(before!==await art(),'Threshold did not change mask');
    await page.check('#invert-art');
    assert((await art()).startsWith(' '),'Invert failed');
    await page.uncheck('#invert-art');
    for(const [mode,pattern] of [['ascii',/^[ #]+$/],['block',/^[ ▀▄█]+$/],['braille',/^[ ⠁-⣿]+$/]]){
      await page.selectOption('#glyph-mode',mode);
      assert(pattern.test(await art()),'Incorrect format '+mode);
    }
    await page.click('#reset');
    await page.click('#icon-add');
    assert(await page.textContent('#inspector-title strong')==='logo','Missing imported object');
    await page.locator('#seek').fill('4');
    await page.locator('.effect-preset').filter({hasText:'Dot assembly'}).click();
    assert(await page.textContent('.clip-detail')==='Dot assembly','Missing dot effect');
    assert(Number(await page.inputValue('#seek'))===3,'Playhead did not move to the new effect');
    await page.locator('#inspector input[type=range]').fill('0.5');
    await page.locator('.object-label').first().click();
    const original=await page.inputValue('#inspector textarea');
    await page.evaluate(async()=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=64;
      canvas.getContext('2d').fillRect(0,0,32,64);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve));
      const dataTransfer=new DataTransfer();
      dataTransfer.items.add(new File([blob],'half.png',{type:'image/png'}));
      document.querySelector('#asset-panel').dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true}));
    });
    await page.waitForFunction(()=>document.querySelector('#art-source').textContent.startsWith('half.png'));
    assert(await page.textContent('#glyph-size')==='32 × 16','PNG dimensions');
    assert((await art()).startsWith('⣿'.repeat(16)+' '.repeat(16)),'PNG alpha lost');
    await page.click('#icon-replace');
    assert(original!==await page.inputValue('#inspector textarea'),'Replacement failed');
    await page.click('#undo');
    assert(original===await page.inputValue('#inspector textarea'),'Undo replacement');
    await page.click('#redo');
    await page.locator('.effect-clip').first().click();
    assert(await page.inputValue('#inspector input[type=range]')==='0.5','Effect strength lost');
    assert(!requests.length,'Unexpected network request during import');
    while(await page.isEnabled('#undo'))await page.click('#undo');
    return 'Import and dot assembly checks passed';
  }finally{page.off('request',track);}
}

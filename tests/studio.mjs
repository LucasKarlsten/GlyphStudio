// Shared by the browser tests. Every test gets its own browser context, so storage starts empty.
import {test as base} from '@playwright/test';

export const test=base.extend({
  // An open editor. Uncaught errors fail the test. The console is attached to any failure.
  page:async({page},use,info)=>{
    const log=[],uncaught=[];
    page.on('console',message=>{if(['error','warning'].includes(message.type()))log.push(message.type()+': '+message.text());});
    page.on('pageerror',error=>uncaught.push(String(error.stack??error)));
    await page.goto('/');
    await page.waitForSelector('.key');
    await use(page);
    if(uncaught.length||info.status!==info.expectedStatus){
      await info.attach('console',{body:[...uncaught,...log].join('\n')||'No errors or warnings',contentType:'text/plain'});
    }
    if(uncaught.length)throw Error('Uncaught in the page:\n'+uncaught.join('\n'));
  },
});

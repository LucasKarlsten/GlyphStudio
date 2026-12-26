import {defineConfig,devices} from '@playwright/test';

const ci=Boolean(process.env.CI);
const url='http://127.0.0.1:4173';

export default defineConfig({
  testDir:'tests',
  testMatch:'*.browser.mjs',
  outputDir:'coverage/browser',
  fullyParallel:true,
  forbidOnly:ci,
  timeout:90_000,
  reporter:[...(ci?[['github']]:[]),['list'],['html',{open:'never',outputFolder:'coverage/browser-report'}]],
  use:{baseURL:url,viewport:{width:1280,height:800},screenshot:'only-on-failure',trace:{mode:'retain-on-failure',screenshots:false}},
  projects:[
    {name:'chromium',use:{browserName:'chromium'}},
    {name:'webkit',use:{browserName:'webkit'}},
  ],
  webServer:{command:'npm run build && npm run preview',url,timeout:30_000},
});

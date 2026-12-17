import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests',timeout:35000,workers:1,
 use:{baseURL:process.env.TEST_BASE_URL||'http://localhost:3000',headless:true,launchOptions:{
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
 }},
 webServer:process.env.TEST_BASE_URL?undefined:{command:'npm run dev -- --hostname 0.0.0.0 --port 3000',url:'http://localhost:3000',reuseExistingServer:!process.env.CI,env:{APP_MODE:'demo'}},
});

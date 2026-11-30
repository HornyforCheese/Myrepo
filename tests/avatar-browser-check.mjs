import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const root = path.resolve(new URL('..', import.meta.url).pathname);
const out = await fs.mkdtemp(path.join(os.tmpdir(), 'mutiny-avatar-browser-'));
await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import {PirateAvatar} from './src/lib/mutiny/pirate-avatar'; function App(){const [state,S]=React.useState('idle'),[enabled,E]=React.useState(true),[visible,V]=React.useState(true); window.avatar={state:S,enabled:E,visible:V}; return <PirateAvatar state={state} visible={visible} enabled={enabled}/>;} createRoot(document.getElementById('root')).render(<App/>);`, resolveDir: root, loader: 'tsx' }, bundle: true, jsx: 'automatic', nodePaths: [process.env.NODE_PATH], outfile: path.join(out,'app.js') });
const server = http.createServer(async (req,res) => {
  try {
    const url = req.url.split('?')[0];
    if(url === '/test-video.mp4' && process.env.TEST_VIDEO) { res.setHeader('content-type','video/mp4'); res.end(await fs.readFile(process.env.TEST_VIDEO)); return; }
    if(url === '/') { res.setHeader('content-type','text/html'); res.end('<link rel="stylesheet" href="/app.css"><style>body{background:#111;color:white}#root{padding:20px}.large .mutiny-pirate{width:640px}</style><div id="root"></div><script src="/app.js"></script>'); return; }
    const file = url === '/app.js' || url === '/app.css' ? path.join(out,url.slice(1)) : url === '/ai-avatar/pixel_pirate_with_charcoal_glove.png' ? path.join(root,'public',url) : null;
    if(!file){res.writeHead(404);res.end();return;}
    if(url.endsWith('.js'))res.setHeader('content-type','text/javascript');
    if(url.endsWith('.css'))res.setHeader('content-type','text/css');
    res.end(await fs.readFile(file));
  } catch { res.writeHead(500);res.end(); }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
try {
  const page=await browser.newPage({viewport:{width:1000,height:850}});
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  const avatar=page.locator('.mutiny-pirate');
  await page.waitForFunction(()=>!!window.avatar);
  await page.evaluate(()=>window.avatar.state('thinking'));
  await page.waitForFunction(()=>document.querySelector('.mutiny-pirate').dataset.state==='thinking');
  await page.evaluate(()=>window.avatar.enabled(false));
  await page.waitForFunction(()=>document.querySelector('.mutiny-pirate').dataset.state==='idle');
  await page.evaluate(()=>window.avatar.enabled(true));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('.mutiny-pirate').dataset.state==='idle');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>window.avatar.state('talking'));
  await page.waitForFunction(()=>document.querySelector('.mutiny-pirate').dataset.state==='talking');
  await page.evaluate(()=>document.getElementById('root').style.marginTop='1500px');
  await page.waitForFunction(()=>document.querySelector('.mutiny-pirate').dataset.state==='idle');
  await page.evaluate(()=>document.getElementById('root').style.marginTop='0');
  await page.waitForFunction(()=>document.querySelector('.mutiny-pirate').dataset.state==='talking');
  await page.evaluate(()=>window.avatar.visible(false));
  await page.waitForFunction(()=>document.querySelector('.mutiny-pirate').dataset.state==='idle');
  assert.equal(await avatar.getAttribute('data-state'),'idle');
  if(process.env.TEST_VIDEO) {
    await page.evaluate(async()=>{const video=document.createElement('video');video.id='measurement-video';video.muted=true;video.loop=true;video.width=640;video.src='/test-video.mp4';document.body.append(video);await video.play();window.avatar.visible(true);});
    const measure=async enabled=>{
      await page.evaluate(value=>window.avatar.enabled(value),enabled);
      return page.evaluate(async()=>{const v=document.getElementById('measurement-video');const before=v.getVideoPlaybackQuality(),start=v.currentTime;await new Promise(r=>setTimeout(r,4000));const after=v.getVideoPlaybackQuality();return {advancedSeconds:v.currentTime-start,totalFrames:after.totalVideoFrames-before.totalVideoFrames,droppedFrames:after.droppedVideoFrames-before.droppedVideoFrames};});
    };
    const disabled=await measure(false), animated=await measure(true);
    assert.ok(disabled.advancedSeconds>2 && animated.advancedSeconds>2,'Video must keep advancing in both samples');
    assert.ok(disabled.totalFrames>0 && animated.totalFrames>0,'Samples must contain decoded frames');
    console.log('Browser video measurement (4-second sequential samples; not Windows/mpv):',JSON.stringify({disabled,animated}));
  }
  console.log('PASS: real Chromium avatar enable/disable, reduced motion, offscreen pause/recovery and visibility recovery.');
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }

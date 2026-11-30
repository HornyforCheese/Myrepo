import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url), {build}=require('esbuild'), {chromium}=require('playwright-core');
const root=path.resolve(new URL('..',import.meta.url).pathname), out=await fs.mkdtemp(path.join(os.tmpdir(),'mutiny-askai-ui-'));
const mocks={
  '@/lib/onboarding':'export const useOnboarding=()=>({onboarded:false});',
  './brand-runtime':'export const startMutinyBranding=()=>()=>{};',
  './desktop-media-actions':'export const DesktopMediaActions=()=>null;',
  'lucide-react':'export const MessageCircle=()=>null; export const Settings=()=>null;',
  '@/lib/ai-models':'export const DEFAULT_AI_MODEL="fixture"; export const aiKey=()=>"test-key";',
  '@/lib/settings':'export const useSettings=()=>({settings:{aiSearchProvider:"openrouter",aiSearchModel:"fixture",aiAvatarAnimation:false,aiWebSearch:false},update:()=>{}});',
  '@/lib/mutiny/use-ai-models':'export const useAiModels=()=>({models:[{id:"fixture",label:"Fixture"}],status:"ready",refresh:()=>{}});',
  '@/lib/mutiny/live-web':'export const liveWebContext=async()=>null;',
  '@/lib/window':'export const openUrl=()=>{};',
  '@/components/search/ai-search/ai-result-list':'export const AiResultList=()=>null;',
  '@/lib/ai-search':'export const resolveAiSuggestions=async()=>[];',
  '@/lib/mutiny/ai-services':`export const AI_SERVICES={openrouter:{label:'Fixture',field:'aiSearchKey',keys:'https://example.org',placeholder:''}};export const defaultServiceModel=()=> 'fixture';export async function aiCompletion(p,k,m,body,signal,request,onText){window.calls.push(body.messages.filter(x=>x.role==='user').at(-1).content);if(window.fail){window.fail=false;throw Error('fixture failure');}if(window.hold)await new Promise((resolve,reject)=>{signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true});window.release=resolve;});if(signal.aborted)throw Error('aborted');onText?.('{"answer":"fixture answer",');return JSON.stringify({answer:'fixture answer',results:[]});}`,
};
await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{MutinyDesktopActions}from'./src/lib/mutiny/desktop-actions';window.calls=[];createRoot(document.getElementById('root')).render(<MutinyDesktopActions available={true} onSettings={()=>{}} onSearchSettings={()=>{}}/>);`,resolveDir:root,loader:'tsx'},bundle:true,jsx:'automatic',nodePaths:[process.env.NODE_PATH],outfile:path.join(out,'app.js'),plugins:[{name:'test-boundaries',setup(b){b.onResolve({filter:/.*/},a=>a.path in mocks?{path:a.path,namespace:'fixture'}:undefined);b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:mocks[a.path],loader:'jsx'}));}}]});
const server=http.createServer(async(req,res)=>{try{if(req.url==='/'){res.setHeader('content-type','text/html');res.end('<div id="root"></div><script src="/app.js"></script>');return;}if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');res.end(await fs.readFile(path.join(out,'app.js')));return;}res.writeHead(404);res.end();}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}`);
 await page.getByRole('button',{name:'Ask AI',exact:true}).click();
 assert.equal(await page.getByRole('combobox',{name:'AI provider',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Change API key',exact:true}).count(),0);
 await page.getByRole('button',{name:/Chat\s*Discuss/}).click();
 await page.evaluate(()=>window.fail=true);await page.getByRole('textbox',{name:'Message',exact:true}).fill('failed question');await page.getByRole('button',{name:'Send',exact:true}).click();await page.getByRole('alert').filter({hasText:'fixture failure'}).waitFor();
 await page.getByRole('button',{name:'Retry response',exact:true}).click();await page.getByRole('button',{name:'Copy response',exact:true}).waitFor();assert.deepEqual(await page.evaluate(()=>window.calls),['failed question','failed question']);
 await page.evaluate(()=>window.hold=true);await page.getByRole('textbox',{name:'Message',exact:true}).fill('cancel me');await page.getByRole('button',{name:'Send',exact:true}).click();await page.getByRole('button',{name:'Stop generation'}).click();await page.getByRole('textbox',{name:'Message',exact:true}).isEnabled().then(x=>assert.ok(x));
 await page.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:'Ask AI',exact:true}).click();
 await page.getByRole('button',{name:/Titles Only\s*Find/}).click();assert.equal(await page.getByRole('button',{name:'New chat',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Retry search',exact:true}).isEnabled(),false);
 console.log('PASS: actual Ask AI React UI failed-request retry, cancellation, close/reopen, mode switch and Titles Only controls with fixture service boundaries.');
}finally{await browser.close();await new Promise(r=>server.close(r));}

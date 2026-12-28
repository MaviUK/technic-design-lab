/* Real browser, real full application, original licensed photo uploads.
 * Fixture clicks simulate confirmation; they do not certify user review. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),http=require('node:http'),O=require('node:os'),A=require('node:assert/strict'),{spawn}=require('node:child_process');
const dir=P.resolve(process.argv[2]),root=P.resolve(__dirname,'..'),tmp=fs.mkdtempSync(P.join(O.tmpdir(),'outline-browser-')),pause=ms=>new Promise(r=>setTimeout(r,ms));
let server,chrome,ws,id=0,stderr='',errors=[],pending=new Map();
const timeout=async(fn,msg)=>{for(let i=0;i<240;i++){const x=await fn();if(x)return x;await pause(250);}throw Error(msg);};
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
async function send(method,params={}){const key=++id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(key);reject(Error('CDP timeout '+method));},60000);pending.set(key,(m)=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});ws.send(JSON.stringify({id:key,method,params}));});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const sel=s=>'document.querySelector('+JSON.stringify(s)+')',host=(v)=>'#car-'+v+'-outline-review',bt=(v,t)=>'Array.from('+sel(host(v))+'.querySelectorAll("button")).find(b=>b.textContent==='+JSON.stringify(t)+')';
const visible=e=>'!!('+e+'&&'+e+'.getClientRects().length&&getComputedStyle('+e+').visibility!=="hidden")';
async function clickXY(x,y){await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}
async function click(e){const b=await evaluate('(()=>{const e='+e+';if(!e||e.disabled||!e.getClientRects().length)throw Error("Control not usable");e.scrollIntoView({block:"center",inline:"center"});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()');await clickXY(...b);}
async function upload(selector,path){
 // Resolve the LIVE input in the current execution context. A DOM root
 // nodeId can be invalidated between getDocument and querySelector during
 // page navigation or asynchronous application setup.
 A(fs.statSync(path).isFile());const name=P.basename(path),expr=sel(selector),fileState=()=>evaluate('(()=>{const e='+expr+';return e&&e.type==="file"?{disabled:e.disabled,files:Array.from(e.files||[]).map(f=>f.name)}:null;})()');
 await timeout(async()=>{const r=await fileState();return r&&!r.disabled;},'File input unavailable: '+selector);
 let done=false,last=null;
 for(let attempt=0;attempt<4&&!done;attempt++){
  let objectId=null;
  try{
   const r=await send('Runtime.evaluate',{expression:expr,returnByValue:false,objectGroup:'outline-file-input'});
   objectId=r.result?.objectId;A(objectId&&r.result.subtype==='node','Current file input is not a live DOM node');
   await send('DOM.setFileInputFiles',{objectId,files:[path]});
   done=true;
  }catch(e){
   last=e;const current=await fileState().catch(()=>null);
   // If the first call already took effect, never trigger another upload.
   if(current?.files?.length===1&&current.files[0]===name)done=true;
   else if(!/Could not find node|Cannot find context|Could not find object|Execution context was destroyed|not a live DOM node/.test(e.message))throw e;
   else await pause(250);
  }finally{if(objectId)await send('Runtime.releaseObject',{objectId}).catch(()=>{});}
 }
 if(!done)throw last||Error('Native file upload did not complete: '+selector);
 await timeout(async()=>{const r=await fileState();return r?.files?.length===1&&r.files[0]===name;},'Actual selected file was not observed: '+selector);
}
async function enabled(s){return evaluate('!'+sel(s)+'.disabled');}
async function text(s){return evaluate(sel(s)+'.textContent');}
async function waitButton(v){await timeout(()=>evaluate(visible(bt(v,'Trace vehicle outline'))),'Outline fallback missing: '+v);}
async function trace(v,role,{confirm=true,shot=false}={}){
 await waitButton(v);await click(bt(v,'Trace vehicle outline'));A.equal(await evaluate(bt(v,'Use this outline')+'.disabled'),true);
 const data=JSON.parse(fs.readFileSync(P.join(dir,role+'-edge-proposal.json'))),meta=JSON.parse(fs.readFileSync(P.join(dir,role+'.json'))),canvas=sel(host(v)+' canvas');
 // Scroll the actual narrow-layout canvas into view, then click its content pixels.
 const rect=await evaluate('(()=>{const c='+canvas+';c.scrollIntoView({block:"center",inline:"center"});const r=c.getBoundingClientRect();return [r.x+c.clientLeft,r.y+c.clientTop,c.clientWidth,c.clientHeight]})()');
 A(rect[2]>100&&rect[3]>30);
 for(const [x,y] of data.priorOutline)await clickXY(rect[0]+rect[2]*x/meta.width,rect[1]+rect[3]*y/meta.height);
 await click(bt(v,'Preview outline'));A.equal(await evaluate(bt(v,'Use this outline')+'.disabled'),false,await evaluate(sel(host(v)+' [role=status]')+'.textContent'));
 if(shot){await evaluate(canvas+'.scrollIntoView({block:"center"})');const cap=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(P.join(dir,'manual-outline-browser-preview.png'),Buffer.from(cap.data,'base64'));}
 if(confirm){await click(bt(v,'Use this outline'));await waitButton(v);A.equal(await evaluate(visible(bt(v,'Use this outline'))),false);}
}
(async()=>{try{
 server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,p=P.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(root+P.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':mime[P.extname(p)]||'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:"});res.end(fs.readFileSync(p));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-background-timer-throttling','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+tmp,'about:blank'],{stdio:['ignore','ignore','pipe']});chrome.stderr.on('data',x=>stderr=(stderr+x).slice(-2000));
 const port=await timeout(()=>{try{return +fs.readFileSync(P.join(tmp,'DevToolsActivePort'),'utf8').split('\n')[0];}catch{return null;}},'Chromium did not start: '+stderr);
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),target=tabs.find(x=>x.type==='page');A(target);
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const fn=pending.get(m.id);pending.delete(m.id);fn?.(m);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);});
 await send('Page.enable');await send('Runtime.enable');await send('DOM.enable');await send('Emulation.setDeviceMetricsOverride',{width:430,height:900,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:origin+'/'});
 await timeout(()=>evaluate('!!window.TechnicCarPhotoUI&&!!'+bt('side','Trace vehicle outline')),'Actual Photo UI not loaded');
 await evaluate('(()=>{const e='+sel('#car-scale-mode')+';e.value="compact";e.dispatchEvent(new Event("change",{bubbles:true}));})()');
 console.log('OUTLINE_BROWSER_STAGE side-upload');await upload('#car-photo-file',P.join(dir,'side.jpg'));await waitButton('side');A.equal(await enabled('#car-photo-generate'),false);A.match(await text('#car-photo-status'),/Trace the vehicle outline/);
 await trace('side','side',{shot:true});A.equal(await enabled('#car-photo-generate'),true);A.equal(await enabled('#car-mark-wheels'),true);A.equal(await enabled('#car-front-file'),true);
 // This fixture can have a confirmed body outline without an automatic wheel estimate.
 // Mark the visible wheel centres on the actual side canvas only when necessary.
 if(!(await evaluate("['#car-wheel-left','#car-wheel-right','#car-wheel-diameter'].every(s=>Number(document.querySelector(s).value)>0)"))){
  console.log('OUTLINE_BROWSER_STAGE manual-wheel-centres');
  await click(sel('#car-mark-wheels'));
  const r=await evaluate('(()=>{const e=document.querySelector("#car-photo-source");e.scrollIntoView({block:"center"});const b=e.getBoundingClientRect();return [b.left,b.top,b.width,b.height];})()');
  for(const x of [201,744])await clickXY(r[0]+r[2]*x/900,r[1]+r[3]*261/367);
  A.equal(await evaluate("['#car-wheel-left','#car-wheel-right','#car-wheel-diameter'].every(s=>Number(document.querySelector(s).value)>0)"),true,'Confirmed outline requires manual wheel centres');
 }
 console.log('OUTLINE_BROWSER_STAGE front-upload');await upload('#car-front-file',P.join(dir,'front.jpg'));await waitButton('front');A.equal(await enabled('#car-photo-generate'),false);await trace('front','front');A.equal(await enabled('#car-photo-generate'),true);A.match(await text('#car-front-status'),/explicitly confirmed/);
 await evaluate('(()=>{const e='+sel('#car-end-role')+';e.value="front";e.dispatchEvent(new Event("change",{bubbles:true}));})()');
 A.equal(await enabled('#car-opposite-file'),true);console.log('OUTLINE_BROWSER_STAGE rear-upload');await upload('#car-opposite-file',P.join(dir,'rear.jpg'));await waitButton('opposite');await trace('opposite','rear');A.equal(await enabled('#car-photo-generate'),true);A.match(await text('#car-opposite-status'),/explicitly confirmed/);
 // Export must preserve review identity and original assigned view without altering the candidate.
 A.equal(await enabled('#car-photo-save'),true,'Selected compact design not exportable');
 console.log('OUTLINE_BROWSER_STAGE export-review-identity');const saved=await evaluate('(()=>{const original=window.download;let payload;window.download=(name,data)=>{payload=JSON.parse(data)};try{document.querySelector("#car-photo-save").click();return payload?.originalPhotoOutlineReview;}finally{window.download=original;}})()');
 A.deepEqual(saved.map(r=>r.view).sort(),['front','rear','side']);A(saved.every(r=>r.method==='user-traced-and-confirmed'&&r.original?.length===64&&r.proposalIdentity?.length===64&&r.maskHash?.length===64&&!r.independentCamera&&!r.physicalFitCertified));
 // Reset while an exact preview is still waiting for confirmation.
 console.log('OUTLINE_BROWSER_STAGE invalidate-draft');await trace('opposite','rear',{confirm:false});await click(sel('#car-opposite-clear'));A.equal(await evaluate(visible(bt('opposite','Use this outline'))),false);A.equal(await evaluate(visible(bt('opposite','Trace vehicle outline'))),false);
 // Reanalysis expressly drops traced source profiles and returns to raw extraction.
 await evaluate('(()=>{const e='+sel('#car-photo-reanalyse')+';e.closest("details").open=true;})()');await click(sel('#car-photo-reanalyse'));A.equal(await enabled('#car-photo-generate'),false);A.match(await text('#car-photo-status'),/Trace the vehicle outline/);
 const relevant=errors.filter(e=>/car-(photo-ui|manual-outline-review|guided-foreground|outline-edge-refinement|external-foreground-proposal)\.js/.test(e.url||e.exception?.description||''));A.equal(relevant.length,0,JSON.stringify(relevant));
 const out={threeActualUploads:true,viewportWidth:430,confirmedOriginalOutlineFor:['side','front','rear'],reviewSimulated:true,removedDraftCannotConfirm:true,exportPreservesOriginalReviewIdentity:true,reanalyseRestoresUnconfirmedRaw:true,overheadSynthesized:false,physicalFitCertified:false,releaseEligible:false};fs.writeFileSync(P.join(dir,'manual-outline-browser-report.json'),JSON.stringify(out,null,2));console.log('MANUAL_OUTLINE_BROWSER '+JSON.stringify(out));
 }finally{ws?.close();chrome?.kill('SIGTERM');server?.close();setTimeout(()=>{try{fs.rmSync(tmp,{recursive:true,force:true});}catch{}},1000).unref();}
})().catch(e=>{console.error(e,stderr,JSON.stringify(errors).slice(0,5000));process.exitCode=1;});

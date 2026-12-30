/* Actual headless Chromium test of the original-image handoff. No paid AI
 * call, external photo or guessed camera enters this synthetic fixture. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),http=require('node:http'),{spawn,spawnSync}=require('node:child_process');
const dist=P.resolve(__dirname,'../dist');
async function browserTest(){
 const q=id=>document.getElementById(id),check=(ok,why)=>{if(!ok)throw Error(why);};
 function car(w,h,kind,colour){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),img=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x/w,Y=y/h,side=kind==='side',hit=side?((X>.07&&X<.93&&Y>.49&&Y<.72)||(X>.30&&X<.72&&Y>.28&&Y<.56)||[.23,.77].some(k=>((X-k)*w)**2+((Y-.71)*h)**2<(h*.135)**2)):kind==='end'?Math.abs(X-.5)<(Y<.35?.23:.39)&&Y>.16&&Y<.86:kind==='top'?X>.08&&X<.92&&Math.abs(Y-.5)<(X<.2||X>.85?.28:.4):Math.abs(X-.5)<.39&&Y>.23&&Y<.77;
   const wheel=side&&[.23,.77].some(k=>((X-k)*w)**2+((Y-.71)*h)**2<(h*.135)**2),rgb=wheel?[25,25,25]:hit?colour:[250,250,250];img.data.set([...rgb,255],(y*w+x)*4);}
  ctx.putImageData(img,0,0);return c;
 }
 const sheet=document.createElement('canvas');sheet.width=960;sheet.height=640;const s=sheet.getContext('2d');s.fillStyle='#fafafa';s.fillRect(0,0,960,640);
 for(let i=0;i<9;i++){const kind=[2,6].includes(i)?'side':[0,4].includes(i)?'end':i===8?'top':'persp',w=kind==='end'?250:304,h=kind==='side'?143:170,c=car(w,h,kind,[186,36,29]);s.drawImage(c,i%3*320+Math.floor((320-w)/2),Math.floor(Math.floor(i/3)*640/3)+Math.floor((213-h)/2));}
 const original=car(320,150,'side',[30,85,200]);const toFile=async(c,name)=>new File([await new Promise(r=>c.toBlob(r,'image/png'))],name,{type:'image/png'});
 function choose(input,f){const dt=new DataTransfer();dt.items.add(f);input.files=dt.files;}
 const o=await toFile(original,'original-synthetic-side.png'),g=await toFile(sheet,'synthetic-nine-angle-sheet.png'),sheetData=sheet.toDataURL('image/png').split(',')[1];
 let calls=0,acks=0,saved=null;const nativeFetch=window.fetch.bind(window);
 window.TechCloud={...window.TechCloud,referenceToken:async()=> 'local-synthetic-token'};
 window.fetch=(url,opt)=>{if(String(url).startsWith('/api/car-reference/generate')){calls++;return Promise.resolve(new Response('{}',{status:202}));}if(String(url).startsWith('/api/car-reference/status')){if(opt?.method==='DELETE'){acks++;return Promise.resolve(new Response('{}'));}return Promise.resolve(new Response(JSON.stringify({state:'ready',mimeType:'image/png',data:sheetData}),{headers:{'Content-Type':'application/json'}}));}return nativeFetch(url,opt);};
 window.confirm=()=>true;window.download=(name,data)=>{saved=JSON.parse(data);};
 q('car-scale-mode').value='compact';const ai=q('car-reference-ai-file'),role=q('car-reference-original-role'),use=q('car-reference-use'),panel=q('car-reference-original-role-panel'),save=q('car-photo-save');
 choose(ai,o);await ai.onchange();
 check(calls===1&&acks===1,'exactly one mocked authenticated original generation');check(!panel.classList.contains('hidden')&&!use.disabled,'original role and generated sheet available');check(role.value==='none','default no original measurement');
 use.click();check(q('car-wheel-arc-review').classList.contains('hidden')&&q('car-wheel-arc-apply').disabled,'No second estimate on generated reference');check(!save.disabled,'initial estimate concept available: '+q('car-photo-status').textContent+' / '+q('car-reference-status').textContent);save.click();check(saved?.referenceBasis?.side==='ai-generated-sheet'&&saved.referenceBasis.front==='ai-generated-sheet'&&saved.referenceBasis.top==='ai-generated-sheet'&&!saved.referenceBasis.calibrated,'all three default reference roles remain estimates: '+JSON.stringify(saved?.referenceBasis));
 role.value='side-right';role.dispatchEvent(new Event('change'));use.click();check(!save.disabled,'actual side concept available: '+q('car-photo-status').textContent+' / '+q('car-reference-status').textContent);save.click();
 check(saved?.referenceBasis?.side==='uploaded-photo'&&saved.referenceBasis.front==='ai-generated-sheet'&&saved.referenceBasis.top==='ai-generated-sheet'&&!saved.referenceBasis.calibrated,'only original side becomes actual: '+JSON.stringify(saved?.referenceBasis)+' / '+q('car-reference-status').textContent);
 check(q('car-front-end').value==='right'&&q('car-top-reverse').checked,'actual side nose direction and generated overhead realigned');check(q('car-photo-source').width===320&&q('car-photo-source').height===150,'original raster dimensions preserved');
 const p=q('car-photo-source').getContext('2d').getImageData(160,88,1,1).data;check(p[2]>p[0]+70,'original blue body is used, not red generated side');
 check(q('car-reference-status').textContent.includes('Original side photo retained'),'explicit evidence status');check(calls===1,'choosing actual role does not trigger new AI call');
 const fitPanel=q('car-wheel-arc-review'),apply=q('car-wheel-arc-apply'),restore=q('car-wheel-arc-restore'),diam=q('car-wheel-diameter'),initial=Number(diam.value);
 check(!fitPanel.classList.contains('hidden')&&!apply.disabled&&restore.disabled,'actual side has optional second fit');check(saved.source.wheels.diameter===initial,'initial saved unchanged');
 apply.click();const fitted=Number(diam.value);check(!save.disabled&&Math.abs(fitted-40.5)<1&&Math.abs(fitted-initial)>.3&&apply.disabled&&!restore.disabled,'second fit applied through actual UI: '+diam.value);
 save.click();check(saved.source.wheels.method==='multi-band circular contour estimate'&&saved.source.wheels.diameter===fitted&&saved.referenceBasis.side==='uploaded-photo','saved estimate method but unchanged photo basis');
 restore.click();check(Number(diam.value)===initial&&!apply.disabled&&restore.disabled,'initial estimate restored exactly');save.click();check(saved.source.wheels.method==='bottom-contour estimate','initial evidence label restored');
 apply.click();diam.value=String(fitted+.5);diam.onchange();save.click();check(saved.source.wheels.method==='user-corrected wheel landmarks'&&!apply.disabled&&restore.disabled,'manual correction wins over previous selected fit');

 const importer=q('car-reference-import-file');choose(importer,g);await importer.onchange();check(panel.classList.contains('hidden')&&role.value==='none','original evidence resets on unrelated imported sheet');
 use.click();check(fitPanel.classList.contains('hidden')&&apply.disabled&&restore.disabled,'imported sheet cannot inherit wheel fit');save.click();check(saved?.referenceBasis?.side==='imported-sheet'&&saved.referenceBasis.front==='imported-sheet'&&saved.referenceBasis.top==='imported-sheet','import cannot inherit original-photo metadata: '+JSON.stringify(saved?.referenceBasis));check(calls===1,'import uses no network AI call');
 return {passed:true,calls,acks,retainedActualRole:'side',staleEvidenceCleared:true,optionalMultiBandFit:true,manualCorrectionRetained:true,physicalFitCertified:false};
}
(async()=>{
 const browser=process.env.CHROME_BIN||['google-chrome','chromium','chromium-browser'].map(x=>spawnSync('which',[x],{encoding:'utf8'}).stdout.trim()).find(Boolean);A(browser,'Chromium is required for actual browser intake test');
 const index=fs.readFileSync(P.join(dist,'index.html'),'utf8'),injected='<script>(async()=>{const p=document.createElement("pre");p.id="wheel-arc-browser-result";document.body.append(p);try{const result=await ('+browserTest.toString()+')();p.textContent=JSON.stringify(result);}catch(e){p.textContent=JSON.stringify({passed:false,error:e.stack||String(e)});}})();</script>';
 const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.gz':'application/gzip'};
 const server=http.createServer((req,res)=>{try{const name=new URL(req.url,'http://localhost').pathname.replace(/^\//,'')||'index.html',file=P.resolve(dist,name);if(!file.startsWith(dist+P.sep)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}const body=name==='index.html'?index.replace(/<script src="https:\/\/cdn\.jsdelivr\.net[^"]*"><\/script>/g,'').replace('</body>',injected+'</body>'):fs.readFileSync(file);res.setHeader('Content-Type',mime[P.extname(file)]||'application/octet-stream');res.end(body);}catch(e){res.writeHead(404);res.end();}});
 await new Promise((r,j)=>server.listen(0,'127.0.0.1',r).once('error',j));let child;try{
  const url='http://127.0.0.1:'+server.address().port+'/',args=['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--dump-dom','--virtual-time-budget=36000',url];let stdout='',stderr='';
  child=spawn(browser,args,{stdio:['ignore','pipe','pipe']});child.stdout.on('data',d=>stdout+=d);child.stderr.on('data',d=>stderr+=d);
  const status=await new Promise((r,j)=>{const timeout=setTimeout(()=>{child.kill('SIGKILL');j(Error('Actual Chromium intake timed out'));},120000);child.on('error',e=>{clearTimeout(timeout);j(e);});child.on('close',n=>{clearTimeout(timeout);r(n);});});
  A.equal(status,0,stderr.slice(-2000));const match=stdout.match(/<pre id="wheel-arc-browser-result">([^<]*)<\/pre>/);A(match,'Actual browser did not complete '+stderr.slice(-2000));const result=JSON.parse(match[1].replace(/&quot;/g,'"').replace(/&amp;/g,'&'));A(result.passed,JSON.stringify(result));console.log('ACTUAL_MULTI_BAND_WHEEL_BROWSER '+JSON.stringify(result));
 }finally{if(child&&!child.killed)child.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

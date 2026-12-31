'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),http=require('node:http'),O=require('node:os'),{spawn,spawnSync}=require('node:child_process'),F=require('./original-mesh-depth-vehicle-fixtures');
const root=P.resolve(__dirname,'..'),dist=P.join(root,'dist'),out=process.argv[2],fixtures=new Map(),rad=Math.PI/180;
for(const [id,name,yaw] of [['straight','hatchback',0],['oblique','hatchback',40],['estate-oblique','estate',25],['straight-again','hatchback',0]]){
 fixtures.set(id,F.render(F.mesh(name),'left',{width:320,height:180,background:'studio',researchSideCamera:{forward:[Math.sin(yaw*rad),-Math.cos(yaw*rad),0],perspective:false}}));
}
async function browserTest(){
 const q=id=>document.getElementById(id),check=(ok,why)=>{if(!ok)throw Error(why);},send=async(kind,value)=>{await fetch('/evidence/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});};
 window.confirm=()=>true;q('car-scale-mode').value='compact';q('car-photo-tolerance').value='55';q('car-mount-style').value='mounted';q('car-scale-bodywork-style').value='side';q('car-front-end').value='left';
 const results=[];
 for(const id of ['straight','oblique','estate-oblique','straight-again']){
  const raw=await (await fetch('/fixture/'+id+'.rgba')).arrayBuffer(),canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(raw),320,180),0,0);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png')),f=new File([blob],id+'.png',{type:'image/png'}),dt=new DataTransfer();dt.items.add(f);const file=q('car-photo-file');file.files=dt.files;await file.onchange();
  const p=window.TechnicCarPhoto.foregroundRuns.attach(window.TechnicCarPhoto.analyse({width:320,height:180,data:new Uint8ClampedArray(raw)},{view:'side',includeMask:true}));
  const note=window.TechnicCarPhoto.sideIntakeReview(p),status=q('car-photo-status').textContent,review=q('car-photo-review').textContent,fields=['car-wheel-left','car-wheel-right','car-wheel-diameter'].map(id=>q(id).value);
  const warning=/at least three sustained separated lobes/.test(status+' '+review);
  results.push({id,status,review,fields,warning,advisoryStatus:note.status,openDisabled:q('car-photo-open').disabled});
  check(fields.every(Boolean),'Original wheel landmarks not shown: '+id+' '+status);
  check(fields.map(Number).every((v,i)=>Math.abs(v-[p.wheels.leftX,p.wheels.rightX,p.wheels.diameter][i])<=.02),'Wheel landmarks changed on upload: '+id);
  check(warning===id.includes('oblique'),'Unexpected or missing advisory: '+id+' '+status+' '+review);
  check(note.advisoryOnly&&note.calibrated===false,'Advisory overstated calibration');
 }
 check(!results[0].openDisabled&&!results[3].openDisabled,'Straight controls did not create editable concepts');
 check(JSON.stringify(results[0].fields)===JSON.stringify(results[3].fields),'Replacement source did not restore initial landmarks');
 await send('done',{results,actualChromium:true,actualUploadedPhotos:true,syntheticOnly:true,physicalFitCertified:false});
}
const index=fs.readFileSync(P.join(dist,'index.html'),'utf8'),injected='<script>(async()=>{try{await ('+browserTest.toString()+')();}catch(e){await fetch("/evidence/error",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({error:e.stack||String(e)})});}})();</script>',mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.gz':'application/octet-stream'};
(async()=>{let chrome,watchdog,server,finished=false;const profile=fs.mkdtempSync(P.join(O.tmpdir(),'side-lobes-browser-'));try{
 const evidence=await new Promise((resolve,reject)=>{
  const stop=(e,value)=>{if(finished)return;finished=true;e?reject(e):resolve(value);};
  server=http.createServer((req,res)=>{const reply=(code,body,type='text/plain')=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);};
   try{const url=new URL(req.url,'http://127.0.0.1'),p=url.pathname;
    if(p.startsWith('/evidence/')){let data='';req.on('data',x=>data+=x);req.on('end',()=>{try{const e=JSON.parse(data);reply(200,'ok');stop(p.endsWith('/error')?Error(e.error):null,e);}catch(e){stop(e);}});return;}
    const match=/^\/fixture\/([a-zA-Z-]+)\.rgba$/.exec(p);if(match&&fixtures.has(match[1]))return reply(200,Buffer.from(fixtures.get(match[1]).data),'application/octet-stream');
    const n=p.replace(/^\//,'')||'index.html',file=P.resolve(dist,n);if(!file.startsWith(dist+P.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return reply(404,'not found');
    const body=n==='index.html'?index.replace(/<script src="https:\/\/cdn\.jsdelivr\.net[^"]*"><\/script>/g,'').replace('</body>',injected+'</body>'):fs.readFileSync(file);reply(200,body,mime[P.extname(file)]||'application/octet-stream');
   }catch(e){reply(500,e.message);stop(e);}
  });server.listen(0,'127.0.0.1',()=>{const bin=process.env.CHROME_BIN||['google-chrome','chromium','chromium-browser'].map(x=>spawnSync('which',[x],{encoding:'utf8'}).stdout.trim()).find(Boolean);if(!bin)return stop(Error('Chromium required'));chrome=spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+'/'],{stdio:['ignore','ignore','pipe']});let stderr='';chrome.stderr.on('data',x=>{stderr=(stderr+x).slice(-2000);});chrome.on('error',stop);chrome.on('exit',n=>stop(Error('Chrome exited '+n+' '+stderr)));watchdog=setTimeout(()=>stop(Error('Browser timed out '+stderr)),180000);});
 });A(evidence.actualChromium&&evidence.results.length===4);if(out)fs.writeFileSync(out,JSON.stringify(evidence,null,2));console.log('SIDE_LOBES_BROWSER_RESULT '+JSON.stringify({uploads:evidence.results.length,angledWarnings:true,straightControls:true,unchangedLandmarks:true,replacementRestored:true,physicalFitCertified:false}));
 }finally{clearTimeout(watchdog);chrome?.kill('SIGTERM');server?.close();try{fs.rmSync(profile,{recursive:true,force:true});}catch(e){}}
})().catch(e=>{console.error(e);process.exitCode=1;});

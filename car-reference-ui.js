/* Intake of one photo -> nine-view AI sheet; explicit review -> designer. */
(function(root){
 'use strict';
 const Sheet=root.TechnicCarReferenceSheet,Review=root.TechnicCarReferenceReview,q=id=>document.getElementById(id);
 if(!Sheet||!q('car-reference-ai-file'))return;
 const ai=q('car-reference-ai-file'),importer=q('car-reference-import-file'),state=q('car-reference-status'),gallery=q('car-reference-gallery'),sheetCanvas=q('car-reference-sheet'),original=q('car-reference-original'),apply=q('car-reference-use'),download=q('car-reference-download'),clear=q('car-reference-clear'),side=q('car-reference-side'),front=q('car-reference-front'),top=q('car-reference-top'),sideDir=q('car-reference-side-dir'),topDir=q('car-reference-top-dir'),otherSide=q('car-reference-other-side'),otherEnd=q('car-reference-other-end'),otherDir=q('car-reference-other-side-dir'),tileGrid=q('car-reference-tiles'),evidenceEl=q('car-reference-evidence');
 const originalPanel=q('car-reference-original-role-panel'),originalRole=q('car-reference-original-role');
 let ticket=0,active=null,current=null,basis=null,tiles=null,reviewed=null,originalPixels=null;
 const originalChoices={none:null,'side-left':{role:'side',direction:'left'},'side-right':{role:'side',direction:'right'},front:{role:'front'},rear:{role:'rear'},'top-left':{role:'top',direction:'left'},'top-right':{role:'top',direction:'right'}};
 function originalEvidence(){if(!originalPixels||basis!=='ai-generated-sheet'||!originalRole||originalRole.value==='none')return null;const choice=originalChoices[originalRole.value];if(!choice)throw Error('Choose a supported original-photo role.');return {...choice,pixels:originalPixels};}
 const say=(msg,error=false)=>{state.textContent=msg;state.classList.toggle('error',error);};
 const options=[side,front,top,otherSide,otherEnd];
 for(const selector of options){
   if(selector===otherSide||selector===otherEnd){const option=document.createElement('option');option.value='none';option.textContent='Do not use';selector.append(option);}
   for(const [index,label] of Sheet.views.entries()){const option=document.createElement('option');option.value=String(index);option.textContent=(index+1)+'. '+label;selector.append(option);}
 }
 function defaults(){side.value='2';front.value='0';top.value='8';otherSide.value='6';otherEnd.value='4';sideDir.value=topDir.value='left';otherDir.value='right';}
 const selection=()=>({side:Number(side.value),front:Number(front.value),top:Number(top.value),otherSide:otherSide.value==='none'?null:Number(otherSide.value),otherEnd:otherEnd.value==='none'?null:Number(otherEnd.value),sideDirection:sideDir.value,otherSideDirection:otherDir.value,topDirection:topDir.value});
 const add=(parent,tag,content,cls)=>{const e=document.createElement(tag);if(content!==null)e.textContent=content;if(cls)e.className=cls;parent.append(e);return e;};
 function tileDownload(canvas,index){const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='car-view-'+(index+1)+'-'+Sheet.views[index].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')+'.png';a.click();}
 function refresh(autoSelect=false){
   if(!tiles)return;
   reviewed=null;apply.disabled=true;tileGrid.replaceChildren();
   const switched=[];
   try{if(Review){
     reviewed=Review.inspect(tiles,selection());
     if(autoSelect){
       // Keep the selected direction paired with its image when swapping.
       const p=reviewed.profiles;
       if(p.otherSide&&(!p.side||(!p.side.wheels&&p.otherSide.wheels))){
         [side.value,otherSide.value]=[otherSide.value,side.value];[sideDir.value,otherDir.value]=[otherDir.value,sideDir.value];switched.push('Selected the clearer opposite side automatically.');
       }
       if(!p.front&&p.otherEnd){[front.value,otherEnd.value]=[otherEnd.value,front.value];switched.push('Selected the clearer opposite end automatically.');}
       if(switched.length)reviewed=Review.inspect(tiles,selection());
     }
   }}
   catch(e){evidenceEl.textContent=e.message;say('Correct the selected reference cells before building.',true);}
   for(const [i,t] of tiles.entries()){
     const item=add(tileGrid,'article',null,'car-ref-tile'),c=add(item,'canvas',null);display(c,t.pixels);c.setAttribute('aria-label',t.label);
     const meta=add(item,'div',null,'car-ref-tile-meta'),v=reviewed?.evidence.views[i];
     add(meta,'strong',t.label);
     if(v){const label={side:'Primary side',otherSide:'Opposite side',front:'Primary end',otherEnd:'Opposite end',top:'Overhead',perspective:'Appearance reference'}[v.role];const recovered=v.method?.includes('inset')||v.method?.includes('adaptive')||v.method?.includes('fallback');
       add(meta,'small',label+(v.usable?(v.reason||v.method?.includes('review landmarks')?' · check landmarks':recovered?' · recovered':' · extracted'):' · review needed'),v.usable?'':'error');
       if(!v.usable)add(meta,'small',v.reason||'No reliable foreground found.','error');}
     const b=add(meta,'button','Save view','ghost');b.type='button';b.onclick=()=>tileDownload(c,i);
   }
   if(reviewed){const v=reviewed.evidence.views,count=v.filter(x=>x.usable).length,actualSide=!!originalPixels&&basis==='ai-generated-sheet'&&['side-left','side-right'].includes(originalRole?.value),sideOk=!!reviewed.profiles.side||actualSide;
     evidenceEl.textContent=count+' of 9 views yielded a silhouette or appearance cue. '+(sideOk?(reviewed.profiles.side?.wheels?'Review the images, then build.':'A side outline is ready; mark wheels in the designer if needed.'):'Choose a clearer primary side view.')+(actualSide?' The original side photo will be analysed locally when you build.':'')+(switched.length?' '+switched.join(' '):'')+(v.some(x=>!x.usable)?' Uncertain views remain available visually.':'');
     apply.disabled=!sideOk;
   }else if(!Review){evidenceEl.textContent='Check the nine views before building.';apply.disabled=false;}
 }
 for(const input of [...options,sideDir,topDir,otherDir])input.onchange=()=>{
   if(input===side&&side.value===otherSide.value)otherSide.value=side.value==='6'?'2':side.value==='2'?'6':'none';
   if(input===front&&front.value===otherEnd.value)otherEnd.value=front.value==='4'?'0':front.value==='0'?'4':'none';
   if(input===side&&['2','6'].includes(side.value)){sideDir.value=side.value==='2'?'left':'right';if(['2','6'].includes(otherSide.value))otherDir.value=otherSide.value==='2'?'left':'right';}
   if(input===otherSide&&['2','6'].includes(otherSide.value))otherDir.value=otherSide.value==='2'?'left':'right';
   refresh();
 };
 if(originalRole)originalRole.onchange=()=>refresh();
 function display(c,p){c.width=p.width;c.height=p.height;c.getContext('2d').putImageData(new ImageData(p.data,p.width,p.height),0,0);c.classList.remove('hidden');}
 function reset(){ticket++;active?.abort();active=null;current=basis=tiles=reviewed=originalPixels=null;originalPanel?.classList.add('hidden');if(originalRole)originalRole.value='none';tileGrid.replaceChildren();evidenceEl.textContent='';gallery.classList.add('hidden');original.classList.add('hidden');apply.disabled=download.disabled=true;defaults();}
 function image(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not decode the reference image.'));img.src=src;});}
 async function readFile(f,max){
   if(!f||!/^image\/(jpeg|png|webp|avif|bmp)$/i.test(f.type)||f.size>15*1024*1024)throw Error('Choose a supported JPEG, PNG or WebP image up to 15 MB.');
   const url=URL.createObjectURL(f);
   try{const img=await image(url);return raster(img,max);}finally{URL.revokeObjectURL(url);}
 }
 function raster(img,max){
   const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h||w*h>40e6)throw Error('Choose an image under 40 megapixels.');
   const ratio=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio));
   const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,c.width,c.height);return {canvas:c,pixels:ctx.getImageData(0,0,c.width,c.height)};
 }
 function jpeg(p){
   // Background functions have a 256KB request limit; leave ample JSON headroom.
   for(const max of [900,750,600,450])for(const quality of [.82,.67,.52,.4]){
     const ratio=Math.min(1,max/Math.max(p.canvas.width,p.canvas.height)),c=document.createElement('canvas');c.width=Math.round(p.canvas.width*ratio);c.height=Math.round(p.canvas.height*ratio);const ctx=c.getContext('2d');
     ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(p.canvas,0,0,c.width,c.height);const data=c.toDataURL('image/jpeg',quality).split(',')[1];if(data.length<=213332)return data;
   }
   throw Error('The photo is too large for the reference generator.');
 }
 function show(p,kind){
   // Validate grid geometry; this does not prove the AI supplied nine correct angles.
   tiles=Sheet.split(p);current=p;basis=kind;display(sheetCanvas,p);sheetCanvas.classList.add('hidden');gallery.classList.remove('hidden');download.disabled=false;refresh(true);
   say(kind==='ai-generated-sheet'?'Nine reference images created automatically. Check them, then build the LEGO concept.':'Nine reference images loaded locally. Check them, then build the LEGO concept.');
 }
 const delay=(ms,signal)=>new Promise((resolve,reject)=>{const id=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve();},ms);function cancel(){clearTimeout(id);reject(new DOMException('Cancelled','AbortError'));}signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();});
 async function token(){if(!root.TechCloud?.referenceToken)throw Error('The account service is unavailable. Import a reference sheet instead.');return root.TechCloud.referenceToken();}
 // One explicit AI upload is the request/consent. The two local inputs never
 // call the server. No retries of paid jobs; a new selection is a new job.
 ai.onchange=async()=>{
   const f=ai.files?.[0];if(!f)return;reset();ai.value='';importer.value='';const epoch=ticket,controller=new AbortController();active=controller;
   try{
     say('Reading original photo…');const p=await readFile(f,1200);if(epoch!==ticket)return;display(original,p.pixels);
     const local=document.createElement('canvas'),ratio=Math.min(1,800/Math.max(p.canvas.width,p.canvas.height));local.width=Math.max(1,Math.round(p.canvas.width*ratio));local.height=Math.max(1,Math.round(p.canvas.height*ratio));const lx=local.getContext('2d',{willReadFrequently:true});lx.drawImage(p.canvas,0,0,local.width,local.height);originalPixels=lx.getImageData(0,0,local.width,local.height);originalPanel?.classList.remove('hidden');
     const auth=await token();if(epoch!==ticket)return;
     const id=crypto.randomUUID(),source=jpeg(p);
     say('Generating nine matching views. This may take a minute or two…');
     const r=await fetch('/api/car-reference/generate',{method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer '+auth},body:JSON.stringify({jobId:id,jpeg:source}),signal:controller.signal});
     if(r.status!==202)throw Error(r.status===429?'Too many requests. Please wait before generating another sheet.':'AI reference service unavailable. Import an existing sheet or use local photos.');
     const began=Date.now();
     while(Date.now()-began<4*60*1000){
       await delay(4000,controller.signal);if(epoch!==ticket)return;
       const bearer=await token();if(epoch!==ticket)return;
       const url='/api/car-reference/status?id='+encodeURIComponent(id),res=await fetch(url,{headers:{authorization:'Bearer '+bearer},cache:'no-store',signal:controller.signal});
       const result=await res.json().catch(()=>({error:'Reference service returned an invalid response.'}));
       if(!res.ok||result.state==='error')throw Error(result.error||'Reference generation failed.');
       if(result.state==='ready'){
         if(!['image/png','image/jpeg','image/webp'].includes(result.mimeType)||typeof result.data!=='string'||result.data.length>4000000)throw Error('The generated image is invalid.');
         const decoded=raster(await image('data:'+result.mimeType+';base64,'+result.data),4096).pixels;
         // Acknowledge only after decoding; do not block the user on cleanup.
         void fetch(url,{method:'DELETE',headers:{authorization:'Bearer '+bearer},cache:'no-store'}).catch(()=>{});
         if(epoch!==ticket)return;show(decoded,'ai-generated-sheet');return;
       }
       if(!['pending','processing'].includes(result.state))throw Error('This job is no longer available.');
     }
     throw Error('Generation took too long. No automatic retry was made. Import an existing sheet or try again later.');
   }catch(e){if(epoch===ticket&&e.name!=='AbortError')say(e.message,true);}
   finally{if(epoch===ticket)active=null;}
 };
 importer.onchange=async()=>{const f=importer.files?.[0];if(!f)return;reset();importer.value='';ai.value='';const epoch=ticket;try{say('Reading existing 3 × 3 sheet locally…');const p=await readFile(f,4096);if(epoch===ticket)show(p.pixels,'imported-sheet');}catch(e){if(epoch===ticket)say(e.message,true);}};
 apply.onclick=()=>{
   if(!current)return;
   try{
     const chosen=selection(),ids=[chosen.side,chosen.front,chosen.top,chosen.otherSide,chosen.otherEnd].filter(i=>i!==null);if(new Set(ids).size!==ids.length)throw Error('Choose a different cell for each straight-on reference.');
     const result=root.TechnicCarPhotoUI?.applySheet({side:Sheet.crop(current,ids[0]),front:Sheet.crop(current,ids[1]),top:Sheet.crop(current,ids[2]),tiles,selection:chosen,basis,frontDirection:sideDir.value,topReversed:sideDir.value!==topDir.value,originalEvidence:originalEvidence()});
     if(result?.cancelled)return;if(!result?.applied)throw Error('The car designer is unavailable.');
     say((result.generated?'Preliminary design generated using the reviewed nine-view reference.':'Sheet side profile loaded. Review landmarks and generate the model.')+(result.skips.length?' Some views were withheld: '+result.skips.join(' '):'')+(result.originalRole?' Original '+(result.originalRole==='top'?'overhead':result.originalRole)+' photo retained as a real assigned reference.':'')+' AI or imported views are not verified measurements.');
   }catch(e){say(e.message,true);}
 };
 download.onclick=()=>{if(current){const a=document.createElement('a');a.href=sheetCanvas.toDataURL('image/png');a.download='car-nine-angle-reference.png';a.click();}};
 clear.onclick=()=>{reset();ai.value=importer.value='';say('Choose a car photo for AI views, or import an existing nine-angle sheet locally. A submitted job may continue in the background.');};
 defaults();apply.disabled=download.disabled=true;
})(window);

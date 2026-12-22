/* Intake of one photo -> nine-view AI sheet; explicit review -> designer. */
(function(root){
 'use strict';
 const Sheet=root.TechnicCarReferenceSheet,q=id=>document.getElementById(id);
 if(!Sheet||!q('car-reference-ai-file'))return;
 const ai=q('car-reference-ai-file'),importer=q('car-reference-import-file'),state=q('car-reference-status'),gallery=q('car-reference-gallery'),sheetCanvas=q('car-reference-sheet'),original=q('car-reference-original'),apply=q('car-reference-use'),download=q('car-reference-download'),clear=q('car-reference-clear'),side=q('car-reference-side'),front=q('car-reference-front'),top=q('car-reference-top'),sideDir=q('car-reference-side-dir'),topDir=q('car-reference-top-dir');
 let ticket=0,active=null,current=null,basis=null;
 const say=(msg,error=false)=>{state.textContent=msg;state.classList.toggle('error',error);};
 const options=[side,front,top];
 for(const selector of options)for(const [index,label] of Sheet.views.entries()){const option=document.createElement('option');option.value=String(index);option.textContent=(index+1)+'. '+label;selector.append(option);}
 function defaults(){side.value='2';front.value='0';top.value='8';sideDir.value=topDir.value='left';}
 function display(c,p){c.width=p.width;c.height=p.height;c.getContext('2d').putImageData(new ImageData(p.data,p.width,p.height),0,0);c.classList.remove('hidden');}
 function reset(){ticket++;active?.abort();active=null;current=basis=null;gallery.classList.add('hidden');original.classList.add('hidden');apply.disabled=download.disabled=true;defaults();}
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
   Sheet.split(p);current=p;basis=kind;display(sheetCanvas,p);gallery.classList.remove('hidden');apply.disabled=download.disabled=false;
   say(kind==='ai-generated-sheet'?'AI reference sheet ready. Check all nine angles and the selected design views before using.':'Reference sheet loaded locally. Check the selected design views before using.');
 }
 const delay=(ms,signal)=>new Promise((resolve,reject)=>{const id=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve();},ms);function cancel(){clearTimeout(id);reject(new DOMException('Cancelled','AbortError'));}signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();});
 async function token(){if(!root.TechCloud?.referenceToken)throw Error('The account service is unavailable. Import a reference sheet instead.');return root.TechCloud.referenceToken();}
 // One explicit AI upload is the request/consent. The two local inputs never
 // call the server. No retries of paid jobs; a new selection is a new job.
 ai.onchange=async()=>{
   const f=ai.files?.[0];if(!f)return;reset();ai.value='';importer.value='';const epoch=ticket,controller=new AbortController();active=controller;
   try{
     say('Reading original photo…');const p=await readFile(f,1200);if(epoch!==ticket)return;display(original,p.pixels);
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
     const ids=[side,front,top].map(s=>Number(s.value));if(new Set(ids).size!==3)throw Error('Select three different views: side, front or rear, and overhead.');
     const result=root.TechnicCarPhotoUI?.applySheet({side:Sheet.crop(current,ids[0]),front:Sheet.crop(current,ids[1]),top:Sheet.crop(current,ids[2]),basis,frontDirection:sideDir.value,topReversed:sideDir.value!==topDir.value});
     if(result?.cancelled)return;if(!result?.applied)throw Error('The car designer is unavailable.');
     say((result.generated?'Preliminary design generated from the reviewed sheet.':'Sheet side profile loaded. Review landmarks and generate the model.')+(result.skips.length?' Some views were withheld: '+result.skips.join(' '):'')+' AI or imported views are not verified measurements.');
   }catch(e){say(e.message,true);}
 };
 download.onclick=()=>{if(current){const a=document.createElement('a');a.href=sheetCanvas.toDataURL('image/png');a.download='car-nine-angle-reference.png';a.click();}};
 clear.onclick=()=>{reset();ai.value=importer.value='';say('Choose a car photo for AI views, or import an existing nine-angle sheet locally. A submitted job may continue in the background.');};
 defaults();apply.disabled=download.disabled=true;
})(window);

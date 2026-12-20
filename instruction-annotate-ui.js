/* Assisted page-image marking. Photos stay in browser memory; exports carry
 * only reviewer-supplied part placements and unverified page-region coordinates.
 * NO OCR, part identification, automatic pose recovery, upload or model training.
 */
(function(root){
 'use strict';
 const A=root.TechnicImageAssist,I=root.TechnicStepImporter,M=root.TechnicEditorModel,
   P=root.TechnicParts,R=root.TechnicPartSuggestions,q=s=>document.querySelector(s);
 if(!A||!I||!q('#image-page'))return;
 const canvas=q('#image-canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),
   status=q('#image-status'),markers=q('#image-markers'),stagesPanel=q('#image-stages'),
   suggestionList=q('#image-suggestions');
 let base=null,imageName='',pending=null,annotations=[],stages=[],seq=0,last=null,chosenRegion=null,
   cropMode=false,cropStart=null;
 const field=id=>q('#image-'+id).value.trim();
 const text=(tag,value,klass)=>{const n=document.createElement(tag);
   if(value!==undefined)n.textContent=value;if(klass)n.className=klass;return n;};
 const tell=(message,bad=false)=>{status.textContent=message;status.classList.toggle('error',bad);};
 function download(filename,data){
   const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),
     url=URL.createObjectURL(blob),link=document.createElement('a');
   link.download=filename;link.href=url;document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
 }
 function selection(){
   const p=field('set');
   const record=I.template(p||'');
   record.title=field('title')||record.title;
   record.focus=field('focus')||record.focus;
   record.source.locator=field('source')||'';
   record.source.note='Manually marked image regions; image files were not exported.';
   return record;
 }
 function draw(){
   if(!base)return;
   ctx.putImageData(base,0,0);
   const shade=(rect,colour,index)=>{
     const [x,y,w,h]=rect.map((v,i)=>v*(i%2?canvas.height:canvas.width));
     ctx.strokeStyle=colour;ctx.lineWidth=3;
     ctx.strokeRect(x,y,Math.max(2,w),Math.max(2,h));
     ctx.font='bold 15px system-ui';ctx.fillStyle=colour;
     ctx.fillText(String(index),Math.min(canvas.width-20,x+3),Math.max(16,y-5));
   };
   annotations.forEach((a,i)=>shade(a.rect,'#11796d',i+1));
   if(pending)shade(pending.rect,'#d45b18','?');
 }
 function render(){
   markers.replaceChildren();stagesPanel.replaceChildren();
   annotations.forEach((item,i)=>{
     const row=text('div',undefined,'image-mark-row');
     row.append(text('span',(i+1)+'. '+item.part+' at '+item.position.join(', ')+' · '+item.origin,'technique-meta'));
     const remove=text('button','Remove','ghost');remove.type='button';
     remove.onclick=()=>{
       annotations.splice(i,1);render();draw();
     };row.append(remove);markers.append(row);
   });
   if(stages.length)stagesPanel.append(text('h4','Recorded stages ('+stages.length+')'));
   stages.forEach((step,i)=>{
     const row=text('div',undefined,'image-mark-row');
     row.append(text('span','Stage '+step.number+': '+step.add.length+' parts · '+step.locator,'technique-meta'));
     const remove=text('button','Remove last','ghost');remove.type='button';
     remove.disabled=i!==stages.length-1;
     remove.onclick=()=>{
       stages.pop();render();tell('Removed final stage; earlier stages are unchanged.');
     };row.append(remove);stagesPanel.append(row);
   });
   q('#image-remaining').textContent=(100-stages.reduce((n,s)=>n+s.add.length,annotations.length))+
      ' part placements remaining (maximum 100 per study).';
 }
 function clearSuggestions(){suggestionList.replaceChildren();}
 function showSuggestions(candidate){
   clearSuggestions();
   if(!candidate||!R){suggestionList.append(text('p',
     'No reliable colour region for shape matching. Choose the part ID manually.','note'));return;}
   let results;
   try{results=R.rank(candidate,{imageWidth:canvas.width,imageHeight:canvas.height,limit:5});}
   catch(e){tell('Shape comparison unavailable: '+e.message,true);return;}
   suggestionList.append(text('p',
     'Possible part matches from simplified 3D silhouettes. Scores are relative shape similarity, NOT identification probabilities.','note'));
   const diagnostic=R.review(candidate,results,{imageWidth:canvas.width,imageHeight:canvas.height});
   suggestionList.append(text('p',diagnostic.reasons.length?
     'Review warnings: '+diagnostic.reasons.join('; '):
     'No automatic warning detected. Identification and fit still require manual confirmation.','note'));
   if(!results.length){suggestionList.append(text('p',
     'Not enough segmented pixels for a meaningful comparison. Choose manually.','note'));return;}
   for(const item of results){
     const button=text('button',undefined,'image-suggestion');
     button.type='button';
     button.append(text('strong',item.id+' · '+item.name));
     button.append(text('small','Shape score '+item.score+'/100 · '+item.view+
       ' view · '+item.maskAgreement+'% silhouette overlap'));
     button.onclick=()=>{
       partSelect.value=item.id;
       tell('Selected '+item.id+' as a tentative suggestion. Check the actual element and 3D position before adding.');
     };
     suggestionList.append(button);
   }
 }
 const partSelect=q('#image-part');
 for(const part of P.catalog.filter(p=>p.geometryStatus==='nominal')){
   const option=text('option',part.name+' · '+part.id);option.value=part.id;partSelect.append(option);
 }
 partSelect.value='32524';
 q('#image-set').onchange=()=>{
   const set=field('set'),record=I.template(set);
   q('#image-title').value=record.title;
   q('#image-focus').value=record.focus;
   q('#image-source').value='';
   tell(set?'A blank study of a premium set: no source pages or pieces have been imported.':
     'Original-design draft. Include a source description and accurate positions.');
 };
 const input=q('#image-page');
 input.onchange=async()=>{
   const file=input.files?.[0];if(!file)return;
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000){
     tell('Choose a PNG, JPEG or WebP image no larger than 12 MB.',true);return;
   }
   try{
     const bitmap=await createImageBitmap(file);
     if(!bitmap.width||!bitmap.height||bitmap.width>12000||bitmap.height>12000){
       bitmap.close();throw Error('Page image dimensions are unsupported.');
     }
     const scale=Math.min(1,1000/Math.max(bitmap.width,bitmap.height));
     canvas.width=Math.max(1,Math.round(bitmap.width*scale));
     canvas.height=Math.max(1,Math.round(bitmap.height*scale));
     ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
     base=ctx.getImageData(0,0,canvas.width,canvas.height);
     imageName=file.name.slice(0,120);
     pending=null;chosenRegion=null;cropStart=null;cropMode=false;draw();clearSuggestions();
     tell('Page image loaded locally. Click a coloured piece region, then choose the part ID and enter its 3D position.');
   }catch(e){base=null;pending=null;tell('Could not decode image: '+e.message,true);}
 };
 q('#image-box-mode').onclick=()=>{
   cropMode=!cropMode;cropStart=null;pending=null;chosenRegion=null;
   clearSuggestions();draw();
   tell(cropMode?'Full-piece crop mode: tap the first corner, then the opposite corner of the piece. Leave a little background border.':
     'Back to colour-region selection.');
 };
 canvas.onclick=e=>{
   if(!base){tell('Load a page image first.',true);return;}
   const box=canvas.getBoundingClientRect(),px=(e.clientX-box.left)/box.width*canvas.width,
     py=(e.clientY-box.top)/box.height*canvas.height;
   if(!Number.isFinite(px)||!Number.isFinite(py))return;
   let candidate;
   if(cropMode){
     if(!cropStart){
       cropStart=[px,py];pending=null;chosenRegion=null;clearSuggestions();draw();
       tell('First corner marked. Tap the opposite corner to analyse the full piece.');return;
     }
     try{candidate=A.regionBox(base,cropStart[0],cropStart[1],px,py);}
     catch(error){tell('Could not mark full piece: '+error.message,true);return;}
     cropStart=null;cropMode=false;
   }else candidate=A.regionStable(base,px,py);
   chosenRegion=candidate;
   pending=candidate?{rect:candidate.rect,origin:candidate.origin||'seeded-colour'}:
     {rect:A.pointBox(px,py,canvas.width,canvas.height),origin:'manual-point'};
   draw();showSuggestions(candidate);
   tell(candidate?'Highlighted a possible piece region ('+candidate.pixels+
     ' pixels; '+pending.origin+'). Confirm its part number and exact 3D placement manually.':
     'Placed a manual reference marker; no reliable colour region was detected.');
 };
 q('#image-add-part').onclick=()=>{
   try{
     if(!pending)throw Error('Click a part region on the image first.');
     if(!base)throw Error('Load an image first.');
     const count=stages.reduce((n,step)=>n+step.add.length,annotations.length);
     if(count>=100)throw Error('Maximum 100 parts per study.');
     const position=['x','y','z'].map(key=>{
       const raw=field(key);
       if(!raw)throw Error('Enter all three measured 3D coordinates.');
       return Number(raw);
     });
     const id='annotated-'+(++seq),part=field('part');
     const placed=M.clean({id,part,position,axis:[0,0,1],along:[1,0,0]});
     annotations.push({id,part:placed.part,position:placed.position,axis:placed.axis,
       along:placed.along,colour_key:placed.colour_key,imageRef:imageName,
       rect:[...pending.rect],origin:pending.origin});
     pending=null;draw();render();clearSuggestions();tell('Added candidate '+part+' as manually positioned piece '+id+
       '. The image alone did not identify its part or 3D position.');
   }catch(e){tell(e.message,true);}
 };
 q('#image-add-stage').onclick=()=>{
   try{
     const locator=field('stage');
     if(!locator||locator.length>200)throw Error('Enter the exact page/step locator for this stage.');
     if(!annotations.length)throw Error('Mark and add at least one part before recording the stage.');
     if(stages.length>=100||stages.some(s=>s.locator===locator))
       throw Error('Maximum stages reached or source locator already used.');
     const step={number:stages.length+1,locator,note:field('note'),add:annotations.map(x=>({
       id:x.id,part:x.part,position:[...x.position],axis:[...x.axis],along:[...x.along],
       colour_key:x.colour_key
     })),annotations:annotations.map(x=>({
       placementId:x.id,imageRef:x.imageRef,rect:[...x.rect],origin:x.origin
     }))};
     const candidate=selection();candidate.steps=[...stages,step];
     // Validate the entire draft before recording, rather than losing data on export.
     I.parse(candidate);
     stages.push(step);annotations=[];pending=null;draw();render();
     q('#image-stage').value='';
     tell('Recorded stage '+step.number+'. Image pixels remain local and are not embedded in exported JSON.');
   }catch(e){tell('Could not record stage: '+e.message,true);}
 };
 q('#image-export').onclick=()=>{
   try{
     if(annotations.length||pending)throw Error('Record or clear the current unfinished annotations first.');
     const candidate=selection();candidate.steps=[...stages];
     const result=I.parse(candidate);last=result;
     download('technic-image-assisted-steps-'+(candidate.source.setNumber||'original')+'.json',candidate);
     tell('Downloaded a stage-sequence draft with region coordinates only. Check each part and source manually.');
   }catch(e){tell('Could not export: '+e.message,true);}
 };
 q('#image-open').onclick=()=>{
   try{
     if(annotations.length||pending)throw Error('Record the current stage before opening the model.');
     const candidate=selection();candidate.steps=[...stages];
     const result=I.parse(candidate);last=result;
     root.TechnicEditor.loadTechnique(result.stages.at(-1).placements);
     q('[data-tab="editor"]').click();
     tell('Opened manually placed model; no automatic 3D reconstruction or physical verification was performed.');
   }catch(e){tell('Could not open model: '+e.message,true);}
 };
 q('#image-clear').onclick=()=>{
   base=null;pending=null;annotations=[];stages=[];seq=0;last=null;imageName='';
   chosenRegion=null;cropMode=false;cropStart=null;canvas.width=640;canvas.height=350;ctx.clearRect(0,0,canvas.width,canvas.height);
   input.value='';render();clearSuggestions();
   tell('Cleared all local page annotations and stages.');
 };
 root.TechnicImageSelection={current(){return chosenRegion?{region:chosenRegion,imageWidth:canvas.width,imageHeight:canvas.height,imageName}:null;}};
 render();
})(window);
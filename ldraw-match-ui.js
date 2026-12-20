/* Optional LDraw on-demand visual comparisons. No full-catalogue scan.
 * The user explicitly supplies 1-6 model IDs, and matches remain preview-only.
 */
(function(root){
 'use strict';
 const q=s=>document.querySelector(s),Matcher=root.TechnicLDrawMatcher;
 const ids=q('#ldraw-compare-ids'),button=q('#ldraw-compare'),
   output=q('#ldraw-compare-results'),status=q('#ldraw-compare-status');
 if(!ids||!button||!output||!status||!Matcher)return;
 let request=0;
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);
   if(value!=null)n.textContent=value;
   if(cls)n.className=cls;
   return n;
 };
 const message=(value,bad=false)=>{
   status.textContent=value;status.classList.toggle('error',bad);
 };
 async function render(result,epoch){
   if(epoch!==request)return;
   output.replaceChildren();
   if(!result.results.length){
     output.append(el('p','No usable shape comparisons from these candidate IDs. Try other available LDraw model IDs.','note'));
   }
   const preview=root.LDrawPreview;
   for(const hit of result.results){
     const card=el('article',null,'ldraw-compare-card');
     card.append(el('strong','LDraw '+hit.id+'.dat · '+hit.score+'/100','ldraw-compare-title'));
     card.append(el('small','Visual-only candidate · '+hit.view+
       ' projection · '+hit.maskAgreement+'% silhouette agreement','technique-meta'));
     const c=el('canvas');c.width=180;c.height=110;c.setAttribute('aria-label','LDraw model '+hit.id+' geometry preview');
     card.append(c);
     const link=el('a','Inspect source in LDraw Parts Library','ldraw-compare-link');
     link.href='https://library.ldraw.org/parts/list?tableSearch='+encodeURIComponent(hit.id+'.dat');
     link.target='_blank';link.rel='noopener noreferrer';card.append(link);
     const note=el('small','Not a confirmed identification. Visual model cannot be inserted into a certified source-study build.','note');
     card.append(note);output.append(card);
     try{
       const model=await preview.get(hit.id);
       if(epoch!==request)return;
       preview.render(c,model);
     }catch{card.append(el('small','Preview could not be drawn.','note'));}
   }
   for(const item of result.skipped.slice(0,6))
     output.append(el('p',item.id+' · '+item.reason,'note'));
   message('Compared '+result.attempted+' selected available LDraw models from '+
     result.availableCount.toLocaleString('en-GB')+' currently listed. Results are unverified visual comparisons, not an exhaustive search.');
 }
 button.onclick=()=>{
   const chosen=root.TechnicImageSelection?.current();
   if(!chosen){
     message('Click a coloured region on your local page image first.',true);return;
   }
   const epoch=++request;output.replaceChildren();
   button.disabled=true;message('Checking selected LDraw model geometry…');
   void Matcher.compare(chosen.region,ids.value,root.LDrawPreview,{
     imageWidth:chosen.imageWidth,imageHeight:chosen.imageHeight,limit:5,
     onProgress:({attempted,total})=>{if(epoch===request)message('Comparing LDraw model '+attempted+' of '+total+'…');}
   }).then(result=>render(result,epoch)).catch(e=>{
     if(epoch===request){output.replaceChildren();message('Cannot compare LDraw models: '+e.message,true);}
   }).finally(()=>{if(epoch===request)button.disabled=false;});
 };
 // Clearing the original image selection must also invalidate any pending
 // comparisons (but does not destroy the existing LDraw cached model service).
 const clear=q('#image-clear');
 if(clear){
   const old=clear.onclick;
   clear.onclick=()=>{
     request++;button.disabled=false;output.replaceChildren();
     message('LDraw comparison cleared.');
     if(typeof old==='function')old();
   };
 }
})(window);
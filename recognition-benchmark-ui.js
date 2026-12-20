/* Private, local recognition scoring for Book One and Book Two 42083 sample pages.
 * Does not read PDF or upload images; records candidate rankings and reviewer
 * labels only, without ever treating labels as independently verified.
 */
(function(root){
 'use strict';
 const q=s=>document.querySelector(s),B=root.TechnicRecognitionBenchmark,
   R=root.TechnicPartSuggestions,P=root.TechnicParts;
 if(!B||!R||!P||!q('#benchmark-record'))return;
 const sample=q('#benchmark-case'),answer=q('#benchmark-answer'),
   step=q('#benchmark-step'),note=q('#benchmark-note'),
   status=q('#benchmark-status'),results=q('#benchmark-summary');
 let session=B.start();
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);if(value!==undefined)n.textContent=value;
   if(cls)n.className=cls;
   return n;
 };
 const reportStatus=(message,error=false)=>{
   status.textContent=message;status.classList.toggle('error',error);
 };
 for(const c of B.cases){
   const option=el('option',c.book+' · PDF page '+c.page+' · Steps '+c.steps+' · '+c.target);
   option.value=c.id;sample.append(option);
 }
 for(const [value,label] of [['unknown','Cannot identify from image'],
                              ['not-modelled','Part not in nominal model library']]){
   const option=el('option',label);option.value=value;answer.append(option);
 }
 for(const p of P.catalog.filter(x=>x.geometryStatus==='nominal')){
   const option=el('option',p.name+' · '+p.id);option.value=p.id;answer.append(option);
 }
 function show(){
   const s=B.report(session);results.replaceChildren();
   results.append(el('strong',s.total+' trials recorded'));
   results.append(el('p',s.labelled+' user-labelled nominal parts · '+s.unknown+
     ' unknown · '+s.unmodelled+' outside this model library','note'));
   const line=s.labelled?
     'Human-labelled top-1 agreement: '+s.top1+'/'+s.labelled+
     ' ('+(100*s.top1Rate).toFixed(0)+'%). Top-5: '+s.top5+'/'+s.labelled+
     ' ('+(100*s.top5Rate).toFixed(0)+'%).':
     'No independently checkable part-ID accuracy available. Label parts to measure top-1 and top-5 agreement.';
   results.append(el('p',line,'technique-meta'));
   for(const row of s.byBook){
     const value=row.labelled?'top-1 '+row.top1+'/'+row.labelled+', top-5 '+row.top5+'/'+row.labelled:
       'no user-labelled IDs yet';
     results.append(el('p',row.book+': '+row.trials+' trials · '+value,'technique-meta'));
   }
   results.append(el('p','These are comparisons with user-entered labels only, not independently verified accuracy. Original page images remain local.','note'));
 }
 sample.onchange=()=>{
   const c=B.cases.find(c=>c.id===sample.value);
   step.value=c?c.book+' / PDF page '+c.page+' / steps '+c.steps:'';
   reportStatus(c?'Selected '+c.book+', PDF page '+c.page+'. Load that exact page image above, tap one part, and confirm its ID.':'');
 };
 sample.value=B.cases.find(c=>c.book==='Book One').id;sample.onchange();
 q('#benchmark-record').onclick=()=>{
   try{
     const selected=root.TechnicImageSelection?.current();
     if(!selected)throw Error('Load a page image and click a coloured part before recording a trial.');
     const expected=answer.value;
     if(!expected)throw Error('Choose an identification status or a manually checked nominal part ID.');
     const ranked=R.rank(selected.region,{
       imageWidth:selected.imageWidth,imageHeight:selected.imageHeight,limit:5
     });
     const trial=B.add(session,{
       caseId:sample.value,region:selected.region,
       imageWidth:selected.imageWidth,imageHeight:selected.imageHeight,
       sourceFileName:selected.imageName||'',
       step:step.value,note:note.value,
       answers:ranked,label:expected==='unknown'?'unknown':
         expected==='not-modelled'?'not-modelled':'nominal-id',
       partId:!['unknown','not-modelled'].includes(expected)?expected:''
     });
     show();reportStatus('Recorded private trial for '+trial.sourceBook+', PDF page '+trial.sourcePage+
       ' ('+trial.candidates.length+' nominal shape suggestions). The label is user-entered, not verified.');
   }catch(e){reportStatus(e.message,true);}
 };
 q('#benchmark-export').onclick=()=>{
   try{
     if(!session.trials.length)throw Error('Record at least one trial before exporting results.');
     const snapshot={...session,summary:B.report(session)};
     const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'});
     const url=URL.createObjectURL(blob),a=document.createElement('a');
     a.download='technic-42083-two-books-recognition-benchmark.json';a.href=url;
     document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     reportStatus('Downloaded local trial metadata. No PDF pages or image pixels are included.');
   }catch(e){reportStatus(e.message,true);}
 };
 q('#benchmark-clear').onclick=()=>{
   session=B.start();show();reportStatus('Cleared local benchmark trials.');
 };
 show();
})(window);
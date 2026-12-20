/* Private, local recognition scoring for registered Technic instruction booklets.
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
   status=q('#benchmark-status'),results=q('#benchmark-summary'),
   registryStatus=q('#manual-registry-status'),registrySummary=q('#manual-registry-summary');
 let session=B.start();
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);if(value!==undefined)n.textContent=value;
   if(cls)n.className=cls;
   return n;
 };
 const reportStatus=(message,error=false)=>{
   status.textContent=message;status.classList.toggle('error',error);
 };
 function refreshCases(selected){
   const chosen=selected||sample.value;
   sample.replaceChildren();
   for(const c of session.cases){
     const option=el('option',(c.setNumber||'42083')+' · '+c.book+
       ' · PDF page '+c.page+' · Steps '+c.steps+' · '+c.target);
     option.value=c.id;sample.append(option);
   }
   sample.value=session.cases.some(c=>c.id===chosen)?chosen:session.cases[0].id;
   sample.onchange?.();
 }
 function refreshRegistry(){
   registrySummary.replaceChildren();
   registrySummary.append(el('strong',session.books.length+' booklets · '+
     session.cases.length+' source-page cases'));
   for(const book of session.books){
     const count=session.cases.filter(c=>(c.setNumber||'42083')===book.setNumber&&c.book===book.book).length;
     registrySummary.append(el('p',book.setNumber+' · '+book.setName+' · '+book.book+
       ' · '+count+' cases · '+book.sourceStatus,'technique-meta'));
   }
 }
 const registryMessage=(message,bad=false)=>{
   registryStatus.textContent=message;registryStatus.classList.toggle('error',bad);
 };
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
   const f=s.failures;
   results.append(el('p',
     'Error breakdown (human-labelled subset): '+f.top1Correct+' top-1 matches, '+
     f.inTop5ButNotFirst+' in top-five but misranked, '+
     f.absentFromTop5+' absent from top-five, '+f.noCandidates+
     ' without usable suggestions.','technique-meta'));
   if(s.confusions.length){
     results.append(el('strong','Frequent misidentifications (user-entered labels)'));
     for(const row of s.confusions.slice(0,5))
       results.append(el('p','Marked '+row.expected+' → suggested '+row.predicted+
         ' ('+row.count+' trials)','technique-meta'));
   }
   if(s.byKind.length){
     results.append(el('strong','By modelled part family'));
     for(const row of s.byKind)
       results.append(el('p',row.kind+': top-1 '+row.top1+'/'+row.labelled+
         ', top-five '+row.top5+'/'+row.labelled+
         (row.missing?' · '+row.missing+' no candidate':''),'technique-meta'));
   }
   for(const row of s.byBook){
     const value=row.labelled?'top-1 '+row.top1+'/'+row.labelled+', top-5 '+row.top5+'/'+row.labelled:
       'no user-labelled IDs yet';
     results.append(el('p',row.setNumber+' · '+row.book+': '+row.trials+' trials · '+value,'technique-meta'));
   }
   results.append(el('p','These are comparisons with user-entered labels only, not independently verified accuracy. Original page images remain local.','note'));
 }
 sample.onchange=()=>{
   const c=session.cases.find(c=>c.id===sample.value);
   step.value=c?c.book+' / PDF page '+c.page+' / steps '+c.steps:'';
   reportStatus(c?'Selected '+(c.setNumber||'42083')+' · '+c.book+
     ', PDF page '+c.page+'. Load that page image above, tap one part, and confirm its ID.':'');
 };
 refreshCases(B.cases.find(c=>c.book==='Book One').id);
 refreshRegistry();
 q('#manual-register-book').onclick=()=>{
   try{
     const count=q('#manual-page-count').value.trim();
     const item=B.registerBook(session,{
       setNumber:q('#manual-set-number').value.trim(),
       setName:q('#manual-set-name').value.trim(),
       book:q('#manual-book-name').value.trim(),
       pageCount:count?Number(count):null
     });
     refreshRegistry();
     registryMessage('Registered '+item.setNumber+' · '+item.book+
       ' as an uninspected local reference. Add individual test pages below.');
   }catch(e){registryMessage(e.message,true);}
 };
 q('#manual-register-case').onclick=()=>{
   try{
     const book=B.registerCase(session,{
       setNumber:q('#manual-set-number').value.trim(),
       book:q('#manual-book-name').value.trim(),
       page:Number(q('#manual-case-page').value),
       steps:q('#manual-case-steps').value.trim(),
       focus:q('#manual-case-focus').value.trim(),
       target:q('#manual-case-target').value.trim()
     });
     refreshCases(book.id);refreshRegistry();show();
     registryMessage('Added local PDF page '+book.page+' to the unverified study queue. The image must be loaded separately.');
   }catch(e){registryMessage(e.message,true);}
 };
 q('#manual-export-register').onclick=()=>{
   const registry=B.manifest(session);
   const blob=new Blob([JSON.stringify(registry,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.download='technic-local-booklet-source-register.json';a.href=url;
   document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
   registryMessage('Downloaded source metadata only; no PDF pages, part labels or private images.');
 };
 q('#benchmark-record').onclick=()=>{
   try{
     const selected=root.TechnicImageSelection?.current();
     if(!selected)throw Error('Load a page image and click a coloured part before recording a trial.');
     const expected=answer.value;
     if(!expected)throw Error('Choose an identification status or a manually checked nominal part ID.');
     const ranked=R.rank(selected.region,{
       imageWidth:selected.imageWidth,imageHeight:selected.imageHeight,limit:5
     });
     const quality=R.review(selected.region,ranked,{
       imageWidth:selected.imageWidth,imageHeight:selected.imageHeight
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
       ' for set '+trial.sourceSetNumber+' ('+trial.candidates.length+
       ' nominal shape suggestions; '+quality.status+'). The label is user-entered, not verified.');
   }catch(e){reportStatus(e.message,true);}
 };
 q('#benchmark-export').onclick=()=>{
   try{
     if(!session.trials.length)throw Error('Record at least one trial before exporting results.');
     const snapshot={...session,summary:B.report(session)};
     const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'});
     const url=URL.createObjectURL(blob),a=document.createElement('a');
     a.download='technic-local-recognition-benchmark.json';a.href=url;
     document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     reportStatus('Downloaded local trial metadata. No PDF pages or image pixels are included.');
   }catch(e){reportStatus(e.message,true);}
 };
 q('#benchmark-clear').onclick=()=>{
   session.trials.length=0;show();reportStatus('Cleared local benchmark trials. Booklet records are retained.');
 };
 show();
})(window);
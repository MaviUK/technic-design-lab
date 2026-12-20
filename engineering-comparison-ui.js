/* Private cross-car engineering review UI: source-page locators and original
 * design hypotheses, never copyrighted manual images or verified findings.
 */
(function(root){
 'use strict';
 const E=root.TechnicEngineeringStudies,T=root.TechnicTechniques;
 const q=s=>document.querySelector(s);
 const topic=q('#engineering-topic'),caseSelect=q('#engineering-case'),
   assessment=q('#engineering-assessment'),observation=q('#engineering-observation'),
   partCheck=q('#engineering-part-check'),geometry=q('#engineering-geometry-check'),
   physical=q('#engineering-physical-test'),
   results=q('#engineering-summary'),status=q('#engineering-status'),
   record=q('#engineering-record'),exportButton=q('#engineering-export'),
   example=q('#engineering-open-example');
 if(!E||!T||!topic||!caseSelect||!results||!record||!status)return;
 let session=E.start();
 const make=(tag,value,cls)=>{
   const el=document.createElement(tag);
   if(value!=null)el.textContent=value;
   if(cls)el.className=cls;
   return el;
 };
 const say=(message,isError=false)=>{
   status.textContent=message;status.classList.toggle('error',isError);
 };
 for(const t of E.topics){
   const opt=make('option',t.title);opt.value=t.id;topic.append(opt);
 }
 function render(){
   const selected=E.compare(topic.value,session),refs=selected.sourceReferences;
   results.replaceChildren();
   const intro=make('div',null,'engineering-hypothesis');
   intro.append(
     make('strong','Original engineering hypothesis — unverified'),
     make('p',selected.topic.hypothesis),
     make('p','What to inspect: '+selected.topic.test,'note'),
     make('p','Independent original prototype: '+selected.topic.prototype,'note')
   );
   results.append(intro);
   const counts=make('p',selected.referenceCount+' candidate instruction-page references across '+
     selected.referenceSets.length+' of the six indexed cars. '+
     selected.candidateReviews+' user-reported candidate observations.','technique-meta');
   results.append(counts);
   const scope=make('p','These are keyword-selected page references, not independently checked build methods. Missing a reference does not mean a car lacks this mechanism.','note');
   results.append(scope);
   const groups=new Map();
   for(const r of refs){
     if(!groups.has(r.setNumber))groups.set(r.setNumber,[]);
     groups.get(r.setNumber).push(r);
   }
   for(const [setNumber,items] of groups){
     const wrap=make('div',null,'engineering-car');
     wrap.append(make('h5','Set '+setNumber+' · '+items.length+' source-page leads'));
     for(const ref of items){
       const line=make('p',ref.book+' · PDF page '+ref.page+' · step '+ref.steps+
         ' — '+ref.focus,'engineering-reference');
       wrap.append(line);
     }
     results.append(wrap);
   }
   const missing=['42056','42083','42115','42143','42172','42232']
     .filter(id=>!selected.referenceSets.includes(id));
   if(missing.length)results.append(make('p','No page lead selected for sets '+
     missing.join(', ')+'. This is an indexing gap, not a claim the mechanism is absent.','note'));
   for(const item of selected.reviews){
     const line=make('p','Research note — '+item.setNumber+' / '+item.book+
       ' / PDF page '+item.page+' · '+item.assessment+
       ': '+item.observation+' (user-reported, unverified)','engineering-review');
     results.append(line);
   }
   const checks=make('p','Reviewer-reported checks: '+selected.userReportedPartChecks+
     ' parts, '+selected.userReportedGeometryChecks+' connection layouts, '+
     selected.userReportedPhysicalTests+' physical tests. These are not independently certified.','note');
   results.append(checks);
 }
 function fillCases(){
   const selected=topic.value,rows=E.references(selected);
   const old=caseSelect.value;caseSelect.replaceChildren();
   for(const r of rows){
     const opt=make('option',r.setNumber+' · '+r.book+' · PDF p'+r.page+
       ' · steps '+r.steps+' · '+r.target);
     opt.value=r.caseId;caseSelect.append(opt);
   }
   caseSelect.value=rows.some(c=>c.caseId===old)?old:rows[0]?.caseId||'';
   record.disabled=!rows.length;
   render();
 }
 topic.onchange=fillCases;
 record.onclick=()=>{
   try{
     const item=E.record(session,{
       topicId:topic.value,caseId:caseSelect.value,
       assessment:assessment.value,observation:observation.value,
       partCheck:partCheck.value,connectionCheck:geometry.value,
       physicalTest:physical.value
     });
     render();say('Saved local research note for '+item.setNumber+' / '+item.book+
       ' / PDF page '+item.page+'. No independent validation or server upload performed.');
   }catch(e){say(e.message,true);}
 };
 exportButton.onclick=()=>{
   try{
     const payload=E.exportSession(session);
     const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
     const url=URL.createObjectURL(blob),a=make('a');
     a.href=url;a.download='technic-original-engineering-research.json';
     document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Saved a local source-reference and research-note JSON. No PDF pages or images are included.');
   }catch(e){say(e.message,true);}
 };
 example.onclick=()=>{
   try{
     const id=E.compare(topic.value,session).topic.nominalExample;
     const model=T.build(id);
     if(!model.validation.ok)throw Error('Nominal sample requires review.');
     root.TechnicEditor.loadTechnique(model.placements);
     q('[data-tab="editor"]').click();
     say('Opened an original nominal model example; not copied from the indexed official instruction pages.');
   }catch(e){say('Could not open original example: '+e.message,true);}
 };
 fillCases();
})(window);
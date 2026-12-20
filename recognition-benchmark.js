/* Browser-local, human-tagged image recognition trial records.
 * Bugatti 42083 Book One and Book Two source locators were visually inspected
 * from privately user-supplied PDFs. No instruction images or copied pages are bundled.
 * "Agreement" below never means independently verified recognition accuracy.
 */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicRecognitionBenchmark=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P){
 'use strict';
 const SCHEMA='technic-local-recognition-benchmark-v1';
 const CASES=Object.freeze([
  Object.freeze({id:'42083-b2-p009',book:'Book Two',page:9,steps:'481–483',focus:'11L/15L beams and pin connections',target:'beams'}),
  Object.freeze({id:'42083-b2-p027',book:'Book Two',page:27,steps:'500–503',focus:'Connector and 5L axle subassemblies',target:'pins/axles'}),
  Object.freeze({id:'42083-b2-p028',book:'Book Two',page:28,steps:'504–506',focus:'Shaft orientation and 5L/7L sizing',target:'axles'}),
  Object.freeze({id:'42083-b2-p029',book:'Book Two',page:29,steps:'507–508',focus:'Grey beams, yellow axle and blue pins',target:'beams/pins'}),
  Object.freeze({id:'42083-b2-p074',book:'Book Two',page:74,steps:'577–580',focus:'Rectangular Technic frame and pin connections',target:'frames'}),
  Object.freeze({id:'42083-b1-p024',book:'Book One',page:24,steps:'1–4',focus:'First pinned connector and structural chassis frame',target:'pins/frame'}),
  Object.freeze({id:'42083-b1-p035',book:'Book One',page:35,steps:'21–23',focus:'Compact frame assembly with gearing and supports',target:'gear/frame'}),
  Object.freeze({id:'42083-b1-p067',book:'Book One',page:67,steps:'73–75',focus:'Axle supports and gear transmission assembly',target:'gears/axles'}),
  Object.freeze({id:'42083-b1-p080',book:'Book One',page:80,steps:'102',focus:'Gearbox gear carrier and connector layout',target:'gearbox'}),
  Object.freeze({id:'42083-b1-p088',book:'Book One',page:88,steps:'115',focus:'Gearbox engagement and mesh-alignment diagram',target:'gearbox'}),
  Object.freeze({id:'42083-b1-p112',book:'Book One',page:112,steps:'152',focus:'W16 crankshaft assembly sequence',target:'crankshaft'}),
  Object.freeze({id:'42083-b1-p120',book:'Book One',page:120,steps:'167–169',focus:'W16 engine crankshaft and gear connection',target:'engine'}),
  Object.freeze({id:'42083-b1-p142',book:'Book One',page:142,steps:'200–202',focus:'Box Two twin 15L liftarm chassis support',target:'chassis'})
 ]);
 const STARTER_BOOKS=Object.freeze([
   Object.freeze({setNumber:'42083',setName:'Bugatti Chiron',book:'Book One',pageCount:308,sourceStatus:'privately-inspected-reference'}),
   Object.freeze({setNumber:'42083',setName:'Bugatti Chiron',book:'Book Two',pageCount:322,sourceStatus:'privately-inspected-reference'})
 ]);
 const BOOK_KEY=(set,book)=>set+'::'+book.toLowerCase();
 const TEXT=/^[a-z0-9][a-z0-9._-]{0,79}$/;
 const good=(n)=>typeof n==='number'&&Number.isFinite(n);
 const fail=message=>{throw Error(message);};
 function start(){
   return {schema:SCHEMA,setNumber:'42083',book:'Book One and Book Two',
     books:STARTER_BOOKS.map(x=>({...x})),
     source:'User-supplied instruction PDFs, examined privately',
     sourceReview:'not-independently-verified',
     rightsReview:'private-test-only; do not publish page images',
     cases:CASES.map(c=>({...c,groundTruth:'not-provided'})),trials:[],
     note:'User-provided labels are not independently verified. Scores are silhouette heuristics, not calibrated probabilities.'};
 }
 // User-created entries are local research leads, not evidence that a PDF
 // has been imported, permission granted, or that its contents were analysed.
 function requireSession(session){
   if(!session||session.schema!==SCHEMA||!Array.isArray(session.books)||
     !Array.isArray(session.cases)||!Array.isArray(session.trials))
     fail('Invalid local benchmark session.');
 }
 const tidy=(value,label,max)=>{
   if(typeof value!=='string'||!value.trim()||value.trim().length>max)
     fail(label+' must contain 1–'+max+' characters.');
   return value.trim();
 };
 function registerBook(session,{setNumber,setName,book,pageCount=null}){
   requireSession(session);
   if(session.books.length>=24)fail('Maximum 24 registered booklets per session.');
   if(typeof setNumber!=='string'||!/^[0-9]{4,7}$/.test(setNumber))
     fail('Set number must contain 4–7 digits.');
   const name=tidy(setName,'Set name',100),label=tidy(book,'Booklet name',60);
   if(!/^[\p{L}\p{N} ._-]+$/u.test(label))
     fail('Booklet name contains unsupported characters.');
   if(pageCount===''||pageCount===undefined)pageCount=null;
   if(pageCount!==null&&(!Number.isInteger(pageCount)||pageCount<1||pageCount>2000))
     fail('Page count must be between 1 and 2000, or left blank.');
   if(session.books.some(x=>BOOK_KEY(x.setNumber,x.book)===BOOK_KEY(setNumber,label)))
     fail('This set and booklet are already registered.');
   const entry={setNumber,setName:name,book:label,pageCount,
     sourceStatus:'user-entered-not-inspected'};
   session.books.push(entry);
   return {...entry};
 }
 function registerCase(session,{setNumber,book,page,steps,focus,target}){
   requireSession(session);
   if(session.cases.length>=240)fail('Maximum 240 source-page cases per session.');
   const manual=session.books.find(x=>x.setNumber===setNumber&&x.book===book);
   if(!manual)fail('Register the set and booklet before adding a page.');
   if(!Number.isInteger(page)||page<1||page>2000||
     (manual.pageCount!=null&&page>manual.pageCount))
     fail('PDF page must be within the booklet page count.');
   const stepText=tidy(steps,'Step number or range',40),
     focusText=tidy(focus,'Engineering focus',160),
     typeText=tidy(target,'Part category',60);
   if(session.cases.some(x=>(x.setNumber||'42083')===setNumber&&x.book===book&&x.page===page))
     fail('This PDF page is already a registered test case.');
   const slug=book.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
   const id='local-'+setNumber+'-'+slug+'-p'+String(page).padStart(4,'0');
   if(session.cases.some(x=>x.id===id))fail('A source-page ID is already in use.');
   const entry={id,setNumber,book,page,steps:stepText,
     focus:focusText,target:typeText,groundTruth:'not-provided',
     sourceStatus:'user-entered-not-reviewed'};
   session.cases.push(entry);
   return {...entry};
 }
 function manifest(session){
   requireSession(session);
   // Deliberately exclude all trials and images; the source register is
   // metadata, not a collection of copyrighted manual content.
   return {schema:'technic-booklet-registry-v1',
     books:session.books.map(x=>({...x})),
     cases:session.cases.map(x=>({
       id:x.id,setNumber:x.setNumber||'42083',book:x.book,page:x.page,
       steps:x.steps,focus:x.focus,target:x.target,
       sourceStatus:x.sourceStatus||'privately-inspected-reference',
       groundTruth:'not-provided'
     })),
     sourceReview:'not-independently-verified',
     rightsReview:'not-cleared-for-redistribution',
     note:'Reference metadata only. Does not contain PDF pages, uploaded files or reviewed part labels.'};
 }

 function add(session,{caseId,region,imageWidth,imageHeight,answers,label='',partId:enteredId='',note='',step='',sourceFileName=''}){
   if(!session||session.schema!==SCHEMA||!Array.isArray(session.trials)||
     !Array.isArray(session.cases)||session.trials.length>=100||
     !session.cases.some(c=>c.id===caseId))fail('Invalid benchmark session or case.');
   if(!region||!Array.isArray(region.rect)||region.rect.length!==4||
     !region.rect.every(good)||region.rect.some(x=>x<0||x>1)||
     region.rect[2]<=0||region.rect[3]<=0||
     region.rect[0]+region.rect[2]>1.000001||
     region.rect[1]+region.rect[3]>1.000001||
     !good(imageWidth)||imageWidth<=0||!good(imageHeight)||imageHeight<=0)
     fail('Choose a valid local image region.');
   if(!Array.isArray(answers)||answers.length>5)fail('Invalid comparison shortlist.');
   if(!['unknown','not-modelled','nominal-id'].includes(label))
     fail('Choose an explicit human label type.');
   if(typeof note!=='string'||note.length>300||typeof step!=='string'||step.length>80||
     typeof sourceFileName!=='string'||sourceFileName.length>120)
     fail('Benchmark note or step locator is too long.');
   const ids=new Set();
   const matches=answers.map(a=>{
     if(!a||typeof a.id!=='string'||!TEXT.test(a.id)||ids.has(a.id)||
       !good(a.score)||a.score<0||a.score>100)fail('Invalid or duplicate candidate result.');
     ids.add(a.id);return {id:a.id,score:Math.round(a.score*10)/10};
   });
   const partId=label==='nominal-id'?notePart(enteredId):null;
   const matchedCase=session.cases.find(c=>c.id===caseId);
   const item={
     caseId,sourceSetNumber:matchedCase.setNumber||'42083',
     sourceBook:matchedCase.book,sourcePage:matchedCase.page,
     sourceStep:step.trim(),sourceFileName:sourceFileName.trim(),kind:label,partId,
     reviewerNote:note.trim(),
     region:region.rect.map(x=>Math.round(x*1000000)/1000000),
     imageSize:[Math.round(imageWidth),Math.round(imageHeight)],
     candidates:matches,
     reviewerBasis:'user-entered; no independent confirmation',
     sourceReview:'unverified',physicalReview:'not-tested'
   };
   // Incoming claims of verified/approved/confidence are never preserved.
   session.trials.push(item);
   return item;
 }
 function notePart(id){
   if(typeof id!=='string'||!TEXT.test(id)||P.byId[id]?.geometryStatus!=='nominal')
     fail('Choose a modelled nominal part ID.');
   return id;
 }
 function report(session){
   if(!session||session.schema!==SCHEMA||!Array.isArray(session.trials))
     fail('Invalid benchmark session.');
   const total=session.trials.length,
     labelled=session.trials.filter(t=>t.kind==='nominal-id'),
     unknown=session.trials.filter(t=>t.kind==='unknown').length,
     unmodelled=session.trials.filter(t=>t.kind==='not-modelled').length;
   const top1=labelled.filter(t=>t.candidates[0]?.id===t.partId).length;
   const top5=labelled.filter(t=>t.candidates.some(c=>c.id===t.partId)).length;
   // Errors are analysed only where the user supplied an explicit nominal
   // part label. They are not independently validated ground truth.
   const failures={top1Correct:top1,inTop5ButNotFirst:top5-top1,
     absentFromTop5:labelled.filter(t=>t.candidates.length&&!t.candidates.some(c=>c.id===t.partId)).length,
     noCandidates:labelled.filter(t=>!t.candidates.length).length};
   const confusion=new Map(),byKind=new Map();
   for(const t of labelled){
     const kind=P.byId[t.partId]?.kind||'unclassified';
     const previous=byKind.get(kind)||{kind,labelled:0,top1:0,top5:0,missing:0};
     previous.labelled++;
     if(t.candidates[0]?.id===t.partId)previous.top1++;
     if(t.candidates.some(c=>c.id===t.partId))previous.top5++;
     if(!t.candidates.length)previous.missing++;
     byKind.set(kind,previous);
     if(t.candidates[0]&&t.candidates[0].id!==t.partId){
       const key=t.partId+'|'+t.candidates[0].id,
         entry=confusion.get(key)||{expected:t.partId,predicted:t.candidates[0].id,count:0};
       entry.count++;
       confusion.set(key,entry);
     }
   }
   const confusions=[...confusion.values()].sort((a,b)=>b.count-a.count||
     a.expected.localeCompare(b.expected)||a.predicted.localeCompare(b.predicted)).slice(0,12);
   const byKindSummary=[...byKind.values()].sort((a,b)=>a.kind.localeCompare(b.kind));

   const byBook=(session.books||STARTER_BOOKS).map(manual=>{
     const {setNumber,book}=manual;
     const trials=session.trials.filter(t=>(t.sourceSetNumber||'42083')===setNumber&&t.sourceBook===book),
       labels=trials.filter(t=>t.kind==='nominal-id');
     const first=labels.filter(t=>t.candidates[0]?.id===t.partId).length;
     const five=labels.filter(t=>t.candidates.some(c=>c.id===t.partId)).length;
     return {setNumber,book,trials:trials.length,labelled:labels.length,top1:first,top5:five,
       top1Rate:labels.length?first/labels.length:null,top5Rate:labels.length?five/labels.length:null};
   });
   return {total,labelled:labelled.length,unknown,unmodelled,byBook,failures,confusions,byKind:byKindSummary,
     top1,top5,top1Rate:labelled.length?top1/labelled.length:null,
     top5Rate:labelled.length?top5/labelled.length:null,
     coverageByCase:session.cases.map(c=>({id:c.id,attempts:session.trials.filter(t=>t.caseId===c.id).length})),
     meaning:'Agreement with human-entered nominal IDs among labelled trials only; not independently verified accuracy or all-parts coverage.'};
 }
 return Object.freeze({schema:SCHEMA,cases:CASES,start,registerBook,registerCase,manifest,add,report});
});
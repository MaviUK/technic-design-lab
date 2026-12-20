/* Cross-car engineering research planner using *only* short source-page references.
 * A matching keyword does not establish that a construction method is present.
 * Original design hypotheses and user-reported observations are never promoted
 * to verified build rules or copied official instruction procedures.
 */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?
   require('./recognition-benchmark.js'):root.TechnicRecognitionBenchmark);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicEngineeringStudies=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(B){
 'use strict';
 const SCHEMA='technic-engineering-comparison-v1';
 const TOPICS=Object.freeze([
  Object.freeze({id:'gear-transmission',title:'Gearbox and gear trains',test:'Inspect gear direction, ratios, supported shafts, selector positions and interference through every moving state.',
    hypothesis:'A gear pair needs aligned shafts and repeatable centre spacing; shifting mechanisms also need clearance between positions.',
    prototype:'Make an original two-shaft gear coupon, rotate through a full cycle and check for axial drift or binding.',
    nominalExample:'spur-gear-pair',keywords:['gear','transmission','drivetrain','crankshaft']}),
  Object.freeze({id:'axle-support',title:'Axles and bearing supports',test:'Check the shaft type, support on each side of the loaded element, stop/retainer placement and free vs driven rotation.',
    hypothesis:'Supported axles can reduce sideways deflection; keyed axle holes differ from free-spinning round bearings.',
    prototype:'Make an original axle-support coupon and compare rotation with one support vs two under modest hand load.',
    nominalExample:'supported-axle',keywords:['axle','shaft','pin']}),
  Object.freeze({id:'suspension-steering',title:'Suspension and steering',test:'Identify pivot axes, wheel travel, tie-rod geometry, spring direction and clearance at both steering locks.',
    hypothesis:'Suspension and steering need adequate space to move without tyre, chassis or linkage collisions.',
    prototype:'Build a symmetric original double-arm wheel carrier and test compression, extension and steering lock.',
    nominalExample:'rolling-frame',keywords:['suspension','steering','wheel']}),
  Object.freeze({id:'chassis-bracing',title:'Chassis and structural reinforcement',test:'Compare connected frame loops, pin joint spacing, torsion resistance and load paths across a long structure.',
    hypothesis:'Multiple supported connection points and closed frame loops may resist racking better than single-point joints.',
    prototype:'Build original rectangular and open-ended frames with the same beams and compare gentle hand twisting.',
    nominalExample:'two-beam-pin',keywords:['chassis','frame','structur','beam','brace','support']}),
  Object.freeze({id:'pinned-linkages',title:'Pinned linkages and body attachments',test:'Trace the allowed degrees of freedom, pin seating, rotation arcs and bodywork attachment sequence.',
    hypothesis:'Pins and pivots must allow intended motion while restraining unintended movement and keeping neighbouring panels clear.',
    prototype:'Build an original two-beam hinge and check pin retention, sweep range and panel clearance.',
    nominalExample:'two-beam-pin',keywords:['linkage','connector','pin','panel','attachment']})
 ]);
 const byId=new Map(TOPICS.map(t=>[t.id,t]));
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const caseIds=new Set(B.cases.map(c=>c.id));
 const safeText=(v,max,label)=>{
   if(typeof v!=='string'||!v.trim()||v.trim().length>max)
     throw Error(label+' must be 1–'+max+' characters.');
   return v.trim();
 };
 function sourceMatch(c,topic){
   if(!topic)throw Error('Unknown engineering topic.');
   const text=((c.target||'')+' '+(c.focus||'')).toLowerCase();
   return topic.keywords.some(k=>text.includes(k));
 }
 function references(topicId){
   const topic=byId.get(topicId);
   if(!topic)throw Error('Unknown engineering topic.');
   const matches=B.cases.filter(c=>sourceMatch(c,topic)).map(c=>Object.freeze({
     caseId:c.id,setNumber:c.setNumber||'42083',book:c.book,page:c.page,
     steps:c.steps,focus:c.focus,target:c.target,
     evidenceStatus:'reference-only; engineering method not confirmed',
     sourceStatus:c.sourceStatus||'previously-selected-private-reference'
   }));
   return Object.freeze(matches);
 }
 function start(){
   return {schema:SCHEMA,reviews:[],status:'local-research-not-independently-verified',
     rightsReview:'not-cleared-for-redistribution',
     readyForPublicLearning:false};
 }
 function requireSession(session){
   if(!session||session.schema!==SCHEMA||!Array.isArray(session.reviews)||
     session.reviews.length>120)throw Error('Invalid local engineering comparison.');
 }
 function record(session,{topicId,caseId,assessment='unexamined',observation='',
   partCheck='not-checked',connectionCheck='not-checked',physicalTest='not-tested'}){
   requireSession(session);
   const topic=byId.get(topicId);
   if(!topic||!caseIds.has(caseId))throw Error('Unknown topic or source-page case.');
   if(!references(topicId).some(c=>c.caseId===caseId))
     throw Error('That source page is not in the selected topic queue.');
   if(!['candidate','not-relevant','needs-review'].includes(assessment)||
     !['not-checked','user-reported'].includes(partCheck)||
     !['not-checked','user-reported'].includes(connectionCheck)||
     !['not-tested','user-reported'].includes(physicalTest))
     throw Error('Invalid user-reported review status.');
   const explanation=safeText(observation,400,'Observation');
   if(session.reviews.length>=120&&
     !session.reviews.some(r=>r.topicId===topicId&&r.caseId===caseId))
     throw Error('Maximum 120 local page reviews.');
   const c=B.cases.find(x=>x.id===caseId);
   const entry={topicId,caseId,setNumber:c.setNumber||'42083',book:c.book,page:c.page,
     assessment,observation:explanation,partCheck,connectionCheck,physicalTest,
     reviewerStatus:'user-reported; not independently verified',
     physicalReview:physicalTest==='not-tested'?'not-tested':'user-reported-only',
     readyForPublicLearning:false};
   const i=session.reviews.findIndex(r=>r.topicId===topicId&&r.caseId===caseId);
   if(i>=0)session.reviews[i]=entry;
   else session.reviews.push(entry);
   return {...entry};
 }
 function compare(topicId,session=start()){
   requireSession(session);
   const topic=byId.get(topicId);
   if(!topic)throw Error('Unknown engineering topic.');
   const refs=references(topicId);
   const sets=[...new Set(refs.map(r=>r.setNumber))].sort();
   const reviews=session.reviews.filter(r=>r.topicId===topicId);
   const reviewed=reviews.filter(r=>r.assessment==='candidate');
   return {topic:{id:topic.id,title:topic.title,hypothesis:topic.hypothesis,
       test:topic.test,prototype:topic.prototype,nominalExample:topic.nominalExample},
     sourceReferences:refs,referenceCount:refs.length,referenceSets:sets,
     candidateReviews:reviewed.length,rejectedAsNotRelevant:
       reviews.filter(r=>r.assessment==='not-relevant').length,
     userReportedPartChecks:reviews.filter(r=>r.partCheck==='user-reported').length,
     userReportedGeometryChecks:reviews.filter(r=>r.connectionCheck==='user-reported').length,
     userReportedPhysicalTests:reviews.filter(r=>r.physicalTest==='user-reported').length,
     reviews:reviews.map(r=>({...r})),readyForPublicLearning:false,
     evidenceLevel:'source-reference-shortlist / user-reported-only',
     note:'References are found by short keyword matches, not by analysing manual images. No absence of a selected page proves a mechanism is absent from that car. No physical test or verified rule is inferred.'
   };
 }
 function exportSession(session){
   requireSession(session);
   const records=[];
   for(const topic of TOPICS){
     const item=compare(topic.id,session);
     records.push({topicId:topic.id,hypothesis:topic.hypothesis,
       sourceReferences:item.sourceReferences.map(r=>({
         caseId:r.caseId,setNumber:r.setNumber,book:r.book,page:r.page,steps:r.steps
       }))});
   }
   // Construct the export from recognised fields, ignoring any imported claims.
   return {schema:SCHEMA,topicNotes:records,
     reviews:session.reviews.map(r=>{
       const d={};
       for(const k of ['topicId','caseId','setNumber','book','page','assessment',
         'observation','partCheck','connectionCheck','physicalTest'])d[k]=r[k];
       return {...d,reviewerStatus:'user-reported; not independently verified',
         readyForPublicLearning:false};
     }),
     sourceReview:'not-independently-verified',
     rightsReview:'not-cleared-for-redistribution',
     readyForPublicLearning:false,
     containsImages:false,
     note:'Original engineering research hypotheses, citation locators and local observations only. Not a validated LEGO build technique library.'};
 }
 return Object.freeze({schema:SCHEMA,topics:TOPICS,references,start,record,compare,exportSession});
});
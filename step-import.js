/* Locally import manually transcribed build stages into a source-study record.
 * No PDF/image parsing, storage, background training, permission or source verification.
 */
(function(root,factory){
 const api=factory(
  typeof module==='object'&&module.exports?require('./source-study.js'):root.TechnicSourceStudies,
  typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections,
  typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicStepImporter=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(S,C,M){
 'use strict';
 const SCHEMA='technic-step-sequence-v1',MAX_BYTES=160000,MAX_PARTS=100;
 const REVIEW=['not-reviewed','compared-by-user','needs-correction'];
 const fail=msg=>{throw Error(msg);};
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 function limited(value,label,max,required=true){
   if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim()))
     fail(label+' must be '+(required?'1':'0')+'–'+max+' characters.');
   return value.trim();
 }
 function parse(input){
   let data=input;
   if(typeof input==='string'){
     if(input.length>MAX_BYTES)fail('Step JSON exceeds 160 KB.');
     try{data=JSON.parse(input);}catch{fail('Invalid step-sequence JSON.');}
   }
   if(!plain(data)||data.schema!==SCHEMA)fail('Expected technic-step-sequence-v1 JSON.');
   const title=limited(data.title,'Title',120),focus=limited(data.focus,'Focus',240);
   const source=S.source(data.source);
   if(!Array.isArray(data.steps)||data.steps.length===0||data.steps.length>MAX_PARTS)
     fail('Provide 1–100 numbered build stages.');
   const seen=new Set(),placements=[],steps=[],locators=new Set();
   for(const [i,raw] of data.steps.entries()){
     if(!plain(raw)||raw.number!==i+1)fail('Stage numbers must be consecutive, starting at 1.');
     const locator=limited(raw.locator,'Stage '+(i+1)+' source locator',200);
     // A distinct locator prevents accidentally assigning one source step to
     // multiple stages. Entries can still share the same book/page with different steps.
     if(locators.has(locator))fail('Each stage needs a distinct, precise source locator.');
     locators.add(locator);
     const note=limited(raw.note??'','Stage note',260,false);
     if(!Array.isArray(raw.add)||!raw.add.length||raw.add.length>MAX_PARTS)
       fail('Every stage needs 1–100 added part placements.');
     const ids=[];
     for(const item of raw.add){
       if(!plain(item))fail('Stage placements must be objects.');
       const clean=M.clean(item);
       if(seen.has(clean.id))fail('Placement IDs must be unique across all stages.');
       seen.add(clean.id);placements.push(clean);ids.push(clean.id);
       if(placements.length>MAX_PARTS)fail('Step sequence exceeds 100 total placements.');
     }
     steps.push({number:i+1,add:ids,note,locator,
       ...(raw.annotations!==undefined?{annotations:raw.annotations}:{})});
   }
   const inspected=S.inspect({schema:S.schema,title,focus,source,placements,steps});
   const record=inspected.record;
   const groups=[],prefix=[],oldMates=new Set();
   for(const step of record.steps){
     for(const id of step.add)prefix.push(record.placements.find(p=>p.id===id));
     const checks=C.validateAssembly(prefix);
     const keys=checks.mates.map(m=>[m.shaft,m.host,m.port,m.type].join('|'));
     const introducedMates=keys.filter(k=>!oldMates.has(k)).length;
     keys.forEach(k=>oldMates.add(k));
     groups.push({number:step.number,locator:step.locator,note:step.note,
       addedIds:[...step.add],addedCount:step.add.length,totalCount:prefix.length,
       placements:prefix.map(p=>({...p,position:[...p.position],axis:[...p.axis],along:[...p.along]})),
       nominalIssues:checks.issues.map(i=>({code:i.code,parts:[...i.parts]})),
       connectedGroups:checks.components.length,introducedMates,
       annotations:step.annotations||[],stageStatus:checks.ok?'nominal-pass':'nominal-review',
       sourceReview:'not-independently-verified',physicalReview:'not-tested'});
   }
   return {schema:SCHEMA,record,stages:groups,parts:inspected.parts,
     validation:inspected.validation,features:inspected.features,
     sourceReview:'not-independently-verified',
     rightsReview:'not-independently-verified',
     physicalReview:'not-tested',readyForPublicLearning:false};
 }
 function worksheet(input,choices=[]){
   const result=parse(input);
   if(!Array.isArray(choices)||choices.length>result.stages.length)
     fail('Invalid local review choices.');
   const reviews=result.stages.map((stage,i)=>{
     const choice=choices[i]??{},status=choice.status??'not-reviewed';
     if(!plain(choice)||!REVIEW.includes(status))fail('Invalid local stage-review status.');
     const note=limited(choice.note??'','Review note',300,false);
     return {number:stage.number,locator:stage.locator,status,note};
   });
   return {schema:'technic-review-worksheet-v1',title:result.record.title,
     source:{kind:result.record.source.kind,setNumber:result.record.source.setNumber,
       creator:result.record.source.creator,locator:result.record.source.locator},
     stages:reviews,stageCount:reviews.length,
     nominalEngineering:result.validation.ok?'nominal-checks-pass':'nominal-issues',
     reviewOrigin:'local-user-self-attestation',
     rightsReview:'not-independently-verified',
     sourceReview:'not-independently-verified',
     physicalReview:'not-tested',readyForPublicLearning:false,
     disclaimer:'Review entries are user notes only. No independent source, permission or physical verification has occurred.'};
 }
 function demo(){
   const existing=S.demo(),byId=new Map(existing.placements.map(p=>[p.id,p]));
   return {schema:SCHEMA,title:existing.title,focus:existing.focus,source:existing.source,
     steps:existing.steps.map(step=>({number:step.number,
       locator:'Original Technic Design Lab example / stage '+step.number,
       add:step.add.map(id=>byId.get(id)),note:step.note}))};
 }
 function template(setNumber=''){
   const record=S.template(setNumber);
   return {schema:SCHEMA,title:record.title,focus:record.focus,source:record.source,steps:[]};
 }
 return Object.freeze({schema:SCHEMA,parse,worksheet,demo,template,reviewStatuses:Object.freeze(REVIEW)});
});
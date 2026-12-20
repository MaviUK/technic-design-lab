/* Local, source-attributed subassembly studies. Nothing is uploaded or trained.
 * A user-provided source locator is a CLAIM, not a reviewed citation or a licence.
 * Imported assemblies remain draft even when nominal connector checks pass.
 */
(function(root,factory){
 const api=factory(
  typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel,
  typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections,
  typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
  typeof module==='object'&&module.exports?require('./technique-library.js'):root.TechnicTechniques
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicSourceStudies=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,P,T){
 'use strict';
 const SCHEMA='technic-source-study-v1',MAX_BYTES=160000,MAX_PARTS=100;
 const sourceTypes=['official-instructions','licensed-model','original-design'];
 const accessTypes=['private-study','permission-documented','original'];
 const kindSets=new Set(T.referenceQueue.map(s=>s.set));
 const fail=message=>{throw Error(message);};
 const string=(value,name,limit=200,{required=true}={})=>{
   if(typeof value!=='string')fail(name+' must be text.');
   const s=value.trim();
   if((required&&!s)||s.length>limit)fail(name+' must be '+(required?'1–':'0–')+limit+' characters.');
   return s;
 };
 function source(data){
   if(!data||typeof data!=='object'||Array.isArray(data))fail('A source description is required.');
   if(!sourceTypes.includes(data.kind))fail('Unknown source kind.');
   const setNumber=data.setNumber==null?'':string(data.setNumber,'Set number',12,{required:false});
   if(setNumber&&!/^[0-9]{4,7}$/.test(setNumber))fail('Set number should contain 4–7 digits.');
   if(data.kind==='official-instructions'&&!setNumber)fail('Official instructions need a set number.');
   if(!accessTypes.includes(data.access))fail('Choose a source-use category.');
   if(data.kind==='official-instructions'&&data.access==='original')
     fail('Official instructions cannot be labelled original work.');
   if(data.kind==='original-design'&&data.access!=='original')
     fail('Original designs must use original source-use status.');
   if(data.kind!=='original-design'&&data.access==='original')
     fail('Only original designs may be marked original.');
   const locator=string(data.locator,'Book/page/step or model reference',200);
   const creator=string(data.creator,'Source creator',120);
   const note=string(data.note??'','Source notes',350,{required:false});
   return {kind:data.kind,setNumber,locator,creator,access:data.access,note};
 }
 const onlyNominal=placements=>placements.every(p=>P.byId[p.part]?.geometryStatus==='nominal');
 function patterns(placements,validation){
   const kinds={},connections={};
   for(const item of placements){const k=P.byId[item.part].kind;kinds[k]=(kinds[k]||0)+1;}
   for(const mate of validation.mates)connections[mate.type]=(connections[mate.type]||0)+1;
   const dimensions=M.bounds(placements).size.map(n=>Math.round(n*100)/100);
   return {pieceKinds:kinds,connectionTypes:connections,groups:validation.components.length,
     nominalIssues:validation.issues.map(i=>i.code),boundsStuds:dimensions};
 }
 function inspect(input){
   let data=input;
   if(typeof input==='string'){
     if(input.length>MAX_BYTES)fail('Study JSON exceeds the 160 KB local limit.');
     try{data=JSON.parse(input);}catch{fail('Study JSON is invalid.');}
   }
   if(!data||typeof data!=='object'||Array.isArray(data)||data.schema!==SCHEMA)
     fail('Use a technic-source-study-v1 JSON record.');
   const title=string(data.title,'Study title',120);
   const focus=string(data.focus,'Engineering focus',240);
   const origin=source(data.source);
   if(!Array.isArray(data.placements)||!data.placements.length||data.placements.length>MAX_PARTS)
     fail('Include 1–100 modelled placements.');
   const placements=M.validate(data.placements);
   if(!onlyNominal(placements))
     fail('Source studies currently accept only the nominal engineering part types; visual-only models are not validated.');
   const ids=new Set(placements.map(p=>p.id));
   if(!Array.isArray(data.steps)||!data.steps.length||data.steps.length>MAX_PARTS)
     fail('Add a build sequence with 1–100 steps.');
   const added=new Set();
   const steps=data.steps.map((step,index)=>{
     if(!step||typeof step!=='object'||Array.isArray(step)||step.number!==index+1)
       fail('Step numbers must start at 1 and increase by 1.');
     if(!Array.isArray(step.add)||!step.add.length||step.add.length>MAX_PARTS)
       fail('Each step needs a non-empty array of added placement IDs.');
     const add=step.add.map(id=>{
       if(typeof id!=='string'||!ids.has(id))fail('A step names a part that is not in the assembly.');
       if(added.has(id))fail('Each part can be added only once across all steps.');
       added.add(id);return id;
     });
     const locator=step.locator==null?'':string(step.locator,'Step source locator',200,{required:false});
     let annotations;
     if(step.annotations!==undefined){
       if(!Array.isArray(step.annotations)||step.annotations.length>add.length)
         fail('Step image annotations must match added parts.');
       const markerIds=new Set();
       annotations=step.annotations.map(annotation=>{
         if(!annotation||typeof annotation!=='object'||Array.isArray(annotation)||
           typeof annotation.placementId!=='string'||!add.includes(annotation.placementId)||
           markerIds.has(annotation.placementId))fail('Image annotation must refer to one unique part in its step.');
         markerIds.add(annotation.placementId);
         const imageRef=string(annotation.imageRef,'Page image label',120);
         if(!Array.isArray(annotation.rect)||annotation.rect.length!==4||
           annotation.rect.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1)||
           annotation.rect[2]<=0||annotation.rect[3]<=0||
           annotation.rect[0]+annotation.rect[2]>1.000001||
           annotation.rect[1]+annotation.rect[3]>1.000001)
           fail('Image annotation rectangle must be normalised within the page.');
         const origin=annotation.origin;
         if(!['seeded-colour','manual-point','manual-foreground'].includes(origin))
           fail('Unknown image annotation method.');
         return {placementId:annotation.placementId,imageRef,
           rect:annotation.rect.map(v=>Math.round(v*1000000)/1000000),
           origin,status:'unverified-annotation'};
       });
     }
     return {number:index+1,add,note:string(step.note??'','Step note',260,{required:false}),
       ...(locator?{locator}:{}),...(annotations?{annotations}:{})};
   });
   if(added.size!==placements.length)fail('Every assembly placement must appear in exactly one step.');
   const validation=C.validateAssembly(placements),parts=M.bom(placements);
   const features=patterns(placements,validation);
   const record={schema:SCHEMA,title,focus,source:origin,placements,steps};
   // Caller-provided "reviewed", "verified" and BOM fields are deliberately
   // ignored. Source authenticity, rights and physical fit are NOT inferable.
   return {record,parts,validation,features,
     sourceReview:'not-independently-verified',
     rightsReview:'not-independently-verified',
     engineeringReview:validation.ok?'nominal-checks-pass':'nominal-issues',
     physicalReview:'not-tested',
     readyForPublicLearning:false};
 }
 function template(setNumber=''){
   if(setNumber&&!kindSets.has(String(setNumber)))fail('Choose a listed research set.');
   const item=T.referenceQueue.find(x=>x.set===String(setNumber));
   return {
     schema:SCHEMA,
     title:item?'Study draft — '+item.name:'New original Technic subassembly',
     focus:item?item.topics[0]:'Structural connection',
     source:{
       kind:item?'official-instructions':'original-design',
       setNumber:item?item.set:'',
       locator:'',
       creator:item?'LEGO':'Technic Design Lab',
       access:item?'private-study':'original',
       note:'Record the precise source and review the permissions before any reuse.'
     },
     placements:[],steps:[]
   };
 }
 function demo(){
   const baseline=T.build('two-beam-pin'),ids=baseline.placements.map(x=>x.id);
   const item={
     schema:SCHEMA,title:'Original pinned-beam example (sample study)',
     focus:'Two-beam pinned structural connection',
     source:{kind:'original-design',setNumber:'',locator:'Technic Design Lab original two-beam nominal coupon',
       creator:'Technic Design Lab',access:'original',
       note:'Sample record for testing the local study workflow. Not taken from a LEGO manual.'},
     placements:baseline.placements,
     steps:[{number:1,add:ids.slice(0,2),note:'Position two beams.'},
       {number:2,add:ids.slice(2),note:'Add the modelled pins.'}]
   };
   return item;
 }
 return Object.freeze({schema:SCHEMA,inspect,source,patterns,template,demo});
});

/* v0.53: private in-memory register. Export raw inputs, not trusted claims. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./editor-model'):root.TechnicEditorModel,
   local?require('./gearbox-verification'):root.TechnicGearboxVerification,
   local?require('./gearbox-measurement-evidence'):root.TechnicGearboxMeasurementEvidence);
 if(local)module.exports=api;else root.TechnicGearboxValidationRegister=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,V,Physical){
 'use strict';
 const schema='technic-gearbox-validation-register-v1',maxDesigns=12,copy=x=>JSON.parse(JSON.stringify(x)),fail=x=>{throw Error(x);};
 const key=raw=>JSON.stringify(M.validate(raw).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
 function label(s){if(typeof s!=='string'||s.length>100)fail('Design title must have at most 100 characters.');return s.trim();}
 function validatedWorksheets(w={}){
   if(!w||typeof w!=='object'||Array.isArray(w)||Object.keys(w).some(k=>!['axialWorksheet','gearWorksheet','bearingWorksheet'].includes(k)))fail('Invalid raw worksheet collection.');
   const out={};for(const [k,v] of Object.entries(w)){if(v==null)continue;const n=Physical.normalise(v);if(k!==n.kind+'Worksheet')fail('Wrong worksheet type.');out[k]=n.worksheet;}return out;
 }
 function record(r,worksheets,title,origin){
   if(!r?.validationPlan||r.schema!==V.schema)fail('A recomputed gearbox review is required.');
   const p=r.validationPlan;
   return {key:key(r.placements),title:label(title)||r.ratio+':1 '+r.supportLayout.replaceAll('-',' '),placements:copy(r.placements),worksheets:copy(worksheets),
     summary:{ratio:r.ratio,supportLayout:r.supportLayout,partCount:r.partCount,physicalEvidence:p.physicalEvidence,checkWarnings:p.sourceWarningChecks.length,
       counts:copy(p.counts),nextAction:p.tasks.find(t=>t.id===p.nextAction)?.title??null,cadRequested:r.cad.requested,axialCadRequested:r.axialCad.requested,origin}};
 }
 function create(){
   const items=new Map();
   return Object.freeze({
     track(r,worksheets={},title=''){
       const w=validatedWorksheets(worksheets),k=key(r.placements);
       if(!items.has(k)&&items.size>=maxDesigns)fail('Register holds up to '+maxDesigns+' designs. Remove one before adding another.');
       // Verify raw worksheet reference applicability independently of the
       // report before it becomes portable. The actual live review supplies
       // the session CAD summary; it cannot be reconstructed on import.
       if(Object.keys(w).length)Physical.review(r.placements,w);
       const entry=record(r,w,title||items.get(k)?.title||'','captured-session-review');
       items.set(k,entry);return copy(entry);
     },
     get(k){const e=items.get(k);return e?copy(e):null;},
     list(){return [...items.values()].map(copy);},
     remove(k){return items.delete(k);},
     export(){return {schema,scope:'Private raw snapshot and worksheet register. Imported CAD and derived claims are not accepted; reload CAD and recompute.',entries:[...items.values()].map(e=>({title:e.title,placements:copy(e.placements),worksheets:copy(e.worksheets),lastSessionSummary:copy(e.summary)}))};},
     import(payload){
       if(payload?.schema!==schema||!Array.isArray(payload.entries)||payload.entries.length>maxDesigns)fail('Invalid or oversized validation register.');
       if(items.size+payload.entries.length>maxDesigns)fail('Imported designs exceed the register limit.');
       const incoming=new Map();
       for(const row of payload.entries){
         if(!row||!Array.isArray(row.placements)||row.placements.length<9||row.placements.length>30)fail('Invalid register design placements.');
         const k=key(row.placements);if(items.has(k)||incoming.has(k))fail('Duplicate exact design. Remove the existing entry before importing a replacement.');
         const w=validatedWorksheets(row.worksheets),r=V.analyse(row.placements,w);
         incoming.set(k,record(r,w,label(row.title),'imported-recomputed-without-cad'));
       }
       for(const [k,e] of incoming)items.set(k,e);
       return incoming.size;
     }
   });
 }
 return Object.freeze({schema,maxDesigns,key,create});
});

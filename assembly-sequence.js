/* v0.37 original bounded straight-line assembly reviewer.
 * Reverse one-piece disassembly, then reverse the witnessed moves.
 * Continuous swept nominal envelopes, not sampled triangles or real clutch,
 * tooth phase, friction, gravity, grip clearance or physical build proof.
 */
(function(root,factory){
 const load=typeof module==='object'&&module.exports;
 const api=factory(load?require('./connections.js'):root.TechnicConnections,load?require('./axial-retention.js'):root.TechnicAxialRetention);
 if(load)module.exports=api;else root.TechnicAssemblySequence=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,R){
 'use strict';
 const SCHEMA='technic-nominal-assembly-sequence-v1',EPS=1e-8,MAX=40,
   kinds=new Set(['axle','gear','bush','beam','technic-brick','plate']),
   dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),same=(a,b)=>Math.abs(dot(a,b))===1,
   negate=a=>a.map(n=>n===0?0:-n),axisIndex=a=>a.findIndex(v=>v!==0),
   label=a=>(a[axisIndex(a)]>0?'+':'−')+'XYZ'[axisIndex(a)],
   near=(a,b)=>Math.abs(a-b)<EPS,
   cells=p=>p.rod?[{box:p.rod.box}]:p.cells;
 const scope='One-piece, fixed-orientation, straight-line sweeps of simplified nominal bodies. Axles may slide through aligned round/cross bores; axial gear separation assumes tooth phase alignment. Stud joints disengage along their normals. Real mould surfaces, protruding studs, finger/tool access, gravity, friction and physical assembly are untested.';
 function prepare(raw){
   if(!Array.isArray(raw)||!raw.length||raw.length>MAX)throw Error('Review 1–'+MAX+' nominal placements.');
   const model=raw.map(p=>C.place(p));
   if(new Set(model.map(p=>p.id)).size!==model.length)throw Error('Duplicate placement IDs.');
   if(model.some(p=>!kinds.has(p.def.kind)||p.def.geometryStatus!=='nominal'||
     p.def.kind==='gear'&&p.def.profile!=='spur'))throw Error('Assembly path review supports nominal straight axles, spur gears, bushes, beams, plates and Technic bricks only.');
   return model;
 }
 function directions(p){
   const a=p.studs[0]?.normal||p.axis;
   return [a,negate(a)];
 }
 function coaxial(rod,port){
   if(!port||!['round','cross'].includes(port.type)||!same(rod.axis,port.axis))return false;
   const j=axisIndex(rod.axis);
   return rod.center.every((v,i)=>i===j||near(v,port.center[i]));
 }
 // The sweep is exact for the nominal rectangular cells, and for circular
 // envelopes translated along their own axis (transverse radius unchanged).
 // A translation extends the occupied interval continuously to outside all
 // fixed pieces. Partial bore engagement is allowed during axle insertion.
 function sweep(cell,a,distance){
   const j=axisIndex(a),box={min:[...cell.box.min],max:[...cell.box.max]};
   if(a[j]>0)box.max[j]+=distance;else box.min[j]-=distance;
   return {...cell,box};
 }
 function exit(p,remaining,a,mates){
   const others=remaining.filter(x=>x.id!==p.id),j=axisIndex(a),sign=a[j],
     moving=cells(p),fixed=others.flatMap(cells);
   const distance=fixed.length?Math.max(1,sign>0?
     Math.max(...fixed.map(c=>c.box.max[j]))-Math.min(...moving.map(c=>c.box.min[j]))+1:
     Math.max(...moving.map(c=>c.box.max[j]))-Math.min(...fixed.map(c=>c.box.min[j]))+1):1;
   const swept=moving.map(c=>sweep(c,a,distance)),blockers=[],assumptions=new Set();
   for(const h of others){
     const joints=mates.filter(m=>m.type==='stud-clutch'&&
       (m.shaft===p.id&&m.host===h.id||m.host===p.id&&m.shaft===h.id));
     // Host is above the shaft/stud owner. Move upper part out along
     // the mating normal, or lower part in the opposite direction.
     if(joints.some(m=>{
       const lower=m.shaft===p.id?p:h,normal=lower.studs.find(s=>s.id===m.stud)?.normal;
       return !normal||dot(a,normal)!==(m.host===p.id?1:-1);
     })){blockers.push({part:h.id,reason:'stud-joint-direction'});continue;}
     if(p.def.kind==='gear'&&h.def.kind==='gear'&&C.pitchMesh(p,h)&&same(a,p.axis)){
       assumptions.add('Align the mating teeth before axial sliding; actual phase and tooth shape not checked.');
       continue;
     }
     let blocked=false;
     for(const sc of swept)for(const fc of cells(h)){
       if(!C.cellOverlap(sc,fc))continue;
       if(p.rod&&coaxial(p.rod,fc.port)){
         if(fc.port.type==='cross')assumptions.add('Align axle cross-section with keyed bores; insertion friction is not checked.');
         continue;
       }
       // A modelled full bush may slide axially over its seated axle.
       // It is a friction-fit assumption, not a measured insertion force.
       if(p.def.kind==='bush'&&h.rod&&same(a,h.rod.axis)&&coaxial(h.rod,sc.port)){
         assumptions.add('Slide the full bush on/off its aligned axle; real clutch force and access are not checked.');
         continue;
       }
       // Other seated hosts still require shaft removal first.
       blocked=true;
     }
     if(blocked)blockers.push({part:h.id,reason:'swept-envelope'});
   }
   return {direction:[...a],directionLabel:label(a),travelStuds:Math.ceil(distance*10)/10,
     clear:blockers.length===0,blockers,assumptions:[...assumptions]};
 }
 function paths(p,remaining,mates){return directions(p).map(a=>exit(p,remaining,a,mates));}
 function rank(p){
   if(p.def.kind==='bush'&&/^axial-.*-(front|back)$/.test(p.id))return -1;
   if(p.def.kind==='axle')return 0;
   if(p.id.startsWith('support-back'))return 1;
   if(['gear','bush'].includes(p.def.kind))return 2;
   if(p.def.kind==='beam'||p.def.kind==='technic-brick')return 3;
   if(p.id.startsWith('frame-rail'))return 5;
   return 4;
 }
 function inspectExits(raw,id){
   const model=prepare(raw),p=model.find(x=>x.id===id);
   if(!p)throw Error('Unknown placement '+id);
   return paths(p,model,C.validateAssembly(raw).mates);
 }
 function analyse(raw,{externalFixtureRequired=false}={}){
   const model=prepare(raw),validation=C.validateAssembly(raw),mates=validation.mates,
     axialReview=raw.some(R.added)?R.review(raw):null,
     axles=model.filter(p=>p.def.kind==='axle').map(p=>{
       const directions=paths(p,model,mates),open=directions.filter(d=>d.clear).map(d=>d.directionLabel);
       const conditional=axialReview?.status==='conditional-nominal-stack-pass'?axialReview.shafts.find(s=>s.axleId===p.id):null;
       return {id:p.id,part:p.part,paths:directions,openDirectionLabels:open,conditionalStack:conditional??null,
         retentionStatus:conditional?'conditional-bush-stack':open.length?'unobstructed-axial-withdrawal':'retention-not-demonstrated',
         note:conditional?'The conditional stack limits nominal axial travel to '+conditional.totalTravelStuds+' studs if bushes grip the shaft. The geometric bore path remains open if they slip. No physical retention or friction is verified.':open.length?'A straight withdrawal route remains in the complete nominal assembly. No positive axial retention is demonstrated.':'Both full withdrawal routes are obstructed in the nominal model; limited axial play, retention and physical stops remain unverified.'};
     });
   const report={schema:SCHEMA,status:'review-needed',scope,physicalVerification:'not-tested',
     readyForPublicLearning:false,externalFixtureRequired:externalFixtureRequired===true,
     partCount:model.length,bom:C.billOfMaterials(raw),axles,axialReview,steps:[],blocked:[],issues:validation.issues,
     assumptions:['Keep loose pieces supported by hand or a temporary jig until connected. No hand or jig is modelled.',
       'Nominal assembly-path success does not validate moving gear clearance, fit, stiffness, tolerances or positive retention.']};
   if(!validation.ok){report.status='nominal-geometry-rejected';return report;}
   if(externalFixtureRequired){report.status='external-fixture-required';return report;}
   if(axialReview&&axialReview.status!=='conditional-nominal-stack-pass'){report.status='axial-stack-review-needed';report.issues=axialReview.issues;return report;}
   const remaining=[...model],removed=[];
   while(remaining.length){
     const order=[...remaining].sort((a,b)=>rank(a)-rank(b)||b.position[2]-a.position[2]||a.id.localeCompare(b.id));
     let chosen=null;const blocked=[];
     for(const p of order){
       const trials=paths(p,remaining,mates),clear=trials.find(t=>t.clear);
       if(clear){chosen={p,path:clear};break;}
       blocked.push({id:p.id,paths:trials});
     }
     if(!chosen){report.status='no-straight-line-sequence';report.blocked=blocked;return report;}
     const {p,path}=chosen;
     removed.push({id:p.id,part:p.part,name:p.def.name,fromDirection:path.direction,
       fromDirectionLabel:path.directionLabel,insertionDirection:negate(path.direction),
       insertionDirectionLabel:label(negate(path.direction)),travelStuds:path.travelStuds,
       assumptions:path.assumptions});
     remaining.splice(remaining.indexOf(p),1);
   }
   const byId=new Map(raw.map(p=>[p.id,p]));const prefix=[];
   report.steps=removed.reverse().map((s,i)=>{
     const p=byId.get(s.id);prefix.push(p);
     const partial=C.validateAssembly(prefix);
     return {...s,number:i+1,placement:JSON.parse(JSON.stringify(p)),
       holdLooseGroups:partial.components.length>1,groupCount:partial.components.length};
   });
   report.status='nominal-straight-line-sequence-found';
   return report;
 }
 return Object.freeze({SCHEMA,analyse,inspectExits});
});

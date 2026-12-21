/* v0.38 conditional axial bush stack: simplified 1L bush/bore envelopes,
 * assuming each bush remains fixed on its axle by friction. Not a lock,
 * a tolerance model, a load test or physical retention certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections.js'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicAxialRetention=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const EPS=1e-7,SCHEMA='technic-conditional-axial-bush-review-v1',
   near=(a,b)=>Math.abs(a-b)<EPS,round=n=>Math.round(n*1e6)/1e6,
   added=p=>typeof p?.id==='string'&&p.id.startsWith('axial-'),
   nominalAxis=p=>(p.axis??[0,0,1]).every((n,i)=>n===[0,0,1][i]);
 const scope='Conditional 1D stack-up using nominal 1L bearing, gear and full-bush envelopes. Assumes the bushes grip their axle and do not slip, wear or deform; zero nominal clearance is not a real tolerance or friction guarantee.';
 function plan(raw){
   const parts=raw.map(C.place),byId=new Map(parts.map(p=>[p.id,p])),v=C.validateAssembly(raw),
     items=[],shafts=[];
   if(!v.ok)throw Error('The base assembly fails nominal connections.');
   for(const axle of parts.filter(p=>p.def.kind==='axle')){
     const attached=v.mates.filter(m=>m.shaft===axle.id).map(m=>({m,host:byId.get(m.host)})),
       bearings=attached.filter(({m,host})=>m.type==='free-rotation'&&['beam','technic-brick'].includes(host.def.kind))
         .map(({m,host})=>({id:host.id,z:host.ports[m.port].center[2],depth:host.ports[m.port].depth})).sort((a,b)=>a.z-b.z),
       gears=attached.filter(({m,host})=>m.type==='keyed'&&host.def.kind==='gear')
         .map(({m,host})=>({id:host.id,z:host.ports[m.port].center[2],depth:host.ports[m.port].depth})).sort((a,b)=>a.z-b.z);
     if(!nominalAxis(axle)||bearings.length!==2||!gears.length||bearings.some(p=>!near(p.depth,1))||gears.some(p=>!near(p.depth,1)))
       throw Error('Requires +Z shafts, two 1L round bearings and at least one 1L working gear per shaft.');
     const [front,back]=bearings,span=back.z-front.z;
     if(!Number.isInteger(span)||span<2||gears.some(g=>g.z<=front.z||g.z>=back.z||!Number.isInteger(g.z-front.z)))
       throw Error('Only whole axial 1L stack slots are supported.');
     const mk=(role,z)=>({id:'axial-'+axle.id+'-'+role,part:'3713',position:[axle.position[0],axle.position[1],z],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
     const frontBush=mk('front',front.z-1),backBush=mk('back',back.z+1),
       low=axle.position[2]-axle.def.length/2,high=axle.position[2]+axle.def.length/2,
       extensionFront=frontBush.position[2]-.5-low,extensionBack=high-backBush.position[2]-.5;
     const spacers=[];
     for(let i=1;i<span;i++){
       const z=front.z+i;
       // Only flank each gear; don't fill unused gear planes on other shafts.
       // This avoids a spacer intruding into an adjacent stage's tip envelope.
       if(!gears.some(g=>near(g.z,z))&&gears.some(g=>near(Math.abs(g.z-z),1)))spacers.push(mk('spacer-'+i,z));
     }
     items.push(frontBush,backBush,...spacers);
     shafts.push({axleId:axle.id,front,back,gears,frontBush,backBush,spacers,
       extensionFront:round(extensionFront),extensionBack:round(extensionBack)});
   }
   if(!shafts.length)throw Error('No working shafts to retain.');
   return {items,shafts};
 }
 function add(raw){
   if(raw.some(added))throw Error('Start with an unretained base model.');
   let p;try{p=plan(raw);}catch(e){return null;}
   // Reserve a full nominal stud beyond each exterior bush for future
   // input/output coupling; actual coupling fit is not verified.
   if(p.shafts.some(s=>s.extensionFront<1-EPS||s.extensionBack<1-EPS))return null;
   return [...raw,...p.items];
 }
 function review(raw){
   const base=raw.filter(p=>!added(p)),actual=raw.filter(added),
     validation=C.validateAssembly(raw),issues=[...validation.issues],
     invalid=(code,message,parts)=>issues.push({code,message,parts});
   let p;
   try{p=plan(base);}catch(e){invalid('AXIAL_BASE_INVALID',e.message,[]);return {schema:SCHEMA,status:'review-needed',issues,shafts:[],meshes:[],scope,physicalVerification:'not-tested'};}
   const byId=new Map(actual.map(x=>[x.id,x])),wanted=new Set(p.items.map(x=>x.id));
   for(const ex of actual)if(!wanted.has(ex.id))invalid('UNEXPECTED_AXIAL_PART','Unexpected axial-stack component.',[ex.id]);
   for(const ex of p.items){
     const x=byId.get(ex.id);
     if(!x||x.part!=='3713'||!x.position.every((v,i)=>near(v,ex.position[i]))||!nominalAxis(x))
       invalid('AXIAL_STACK_SLOT','Required 1L bush is missing, misplaced or not coaxial in its designated slot.',[ex.id]);
   }
   const shafts=p.shafts.map(s=>{
     const get=x=>byId.get(x.id),f=get(s.frontBush),b=get(s.backBush);
     const seated=x=>x&&x.part==='3713'&&validation.mates.some(m=>m.type==='keyed'&&m.shaft===s.axleId&&m.host===x.id);
     const frontGap=seated(f)?round(s.front.z-.5-(f.position[2]+.5)):null,
       backGap=seated(b)?round(b.position[2]-.5-(s.back.z+.5)):null;
     if(s.extensionFront<1-EPS||s.extensionBack<1-EPS)
       invalid('AXLE_EXTENSION_SHORT','Reserve one full nominal stud beyond each outer bush.',[s.axleId]);
     const stack=[s.front,s.back,...s.gears,...s.spacers.map(get).filter(seated).map(x=>({id:x.id,z:x.position[2],depth:1}))].sort((a,b)=>a.z-b.z);
     const gears=s.gears.map(g=>{
       const i=stack.findIndex(x=>x.id===g.id),left=stack[i-1],right=stack[i+1];
       return {id:g.id,negativeGapStuds:left?round(g.z-g.depth/2-(left.z+left.depth/2)):null,
         positiveGapStuds:right?round(right.z-right.depth/2-(g.z+g.depth/2)):null};
     });
     return {axleId:s.axleId,frontBushId:s.frontBush.id,backBushId:s.backBush.id,
       positiveTravelStuds:frontGap,negativeTravelStuds:backGap,
       totalTravelStuds:frontGap===null||backGap===null?null:round(frontGap+backGap),
       frontExtensionStuds:s.extensionFront,backExtensionStuds:s.extensionBack,
       spacerCount:s.spacers.length,gears};
   });
   const meshes=[];
   for(const m of validation.mates.filter(m=>m.type==='gear-pitch')){
     const a=shafts.find(s=>s.gears.some(g=>g.id===m.shaft)),b=shafts.find(s=>s.gears.some(g=>g.id===m.host));
     const ag=a?.gears.find(g=>g.id===m.shaft),bg=b?.gears.find(g=>g.id===m.host);
     const gaps=[a?.negativeTravelStuds,a?.positiveTravelStuds,b?.negativeTravelStuds,b?.positiveTravelStuds,ag?.negativeGapStuds,ag?.positiveGapStuds,bg?.negativeGapStuds,bg?.positiveGapStuds];
     const overlap=gaps.every(n=>Number.isFinite(n)&&n>=-EPS)?round(Math.max(0,1-Math.max(
       gaps[0]+gaps[4]+gaps[3]+gaps[7],gaps[1]+gaps[5]+gaps[2]+gaps[6]))):null;
     meshes.push({gearIds:[m.shaft,m.host],conditionalMinimumFaceOverlapStuds:overlap});
   }
   return {schema:SCHEMA,status:issues.length?'review-needed':'conditional-nominal-stack-pass',issues,shafts,meshes,
     exteriorBushCount:actual.filter(x=>/-(front|back)$/.test(x.id)).length,
     interiorSpacerCount:actual.filter(x=>/-spacer-\d+$/.test(x.id)).length,scope,physicalVerification:'not-tested',readyForPublicLearning:false};
 }
 return Object.freeze({schema:SCHEMA,added,add,review,scope});
});

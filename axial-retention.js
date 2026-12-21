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
 const scope='Conditional 1D stack-up using nominal 1L bearing and gear, full- and half-bush envelopes. Assumes bushes grip the axle, gears remain keyed, and no slip, wear or deformation. Modelled clearance is not measured clearance or a friction guarantee.';
 const clearances=[0,.05,.10,.15,.20];
 function clearanceValue(g){
   if(typeof g!=='number'||!clearances.some(v=>near(v,g)))throw Error('Choose nominal clearance 0, 0.05, 0.10, 0.15 or 0.20 studs.');
   return round(g);
 }
 function plan(raw,g=0){
   g=clearanceValue(g);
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
     const mk=(role,z,part='3713')=>({id:'axial-'+axle.id+'-'+role,part,position:[axle.position[0],axle.position[1],round(z)],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
     if(g&&span!==6)throw Error('Adjustable clearance requires a six-stud compound bearing span.');
     const frontBush=mk('front',front.z-1-g),backBush=mk('back',back.z+1+g),
       low=axle.position[2]-axle.def.length/2,high=axle.position[2]+axle.def.length/2,
       extensionFront=frontBush.position[2]-.5-low,extensionBack=high-backBush.position[2]-.5;
     const spacers=[];
     for(let i=1;i<span;i++){
       const z=front.z+i;
       // Only flank each gear; don't fill unused gear planes on other shafts.
       // This avoids a spacer intruding into an adjacent stage's tip envelope.
       const adjacent=gears.filter(gear=>near(Math.abs(gear.z-z),1));
       if(!gears.some(gear=>near(gear.z,z))&&adjacent.length){
         // Shift each single flank toward the gear to leave the requested gap.
         // A shared half spacer between two gears is centred (0.25L each side).
         const offset=g&&adjacent.length===1?Math.sign(adjacent[0].z-z)*(.25-g):0;
         spacers.push(mk('spacer-'+i,z+offset,g?'4265c':'3713'));
       }
     }
     items.push(frontBush,backBush,...spacers);
     shafts.push({axleId:axle.id,front,back,gears,frontBush,backBush,spacers,
       extensionFront:round(extensionFront),extensionBack:round(extensionBack)});
   }
   if(!shafts.length)throw Error('No working shafts to retain.');
   if(g&&(shafts.length!==3||shafts.reduce((n,s)=>n+s.gears.length,0)!==4))throw Error('Adjustable clearance requires three shafts and four working gears.');
   return {items,shafts};
 }
 function add(raw,{clearanceStuds=0}={}){
   if(raw.some(added))throw Error('Start with an unretained base model.');
   let p;try{p=plan(raw,clearanceStuds);}catch(e){return null;}
   // Reserve a full nominal stud beyond each exterior bush for future
   // input/output coupling; actual coupling fit is not verified.
   if(p.shafts.some(s=>s.extensionFront<1-EPS||s.extensionBack<1-EPS))return null;
   return [...raw,...p.items];
 }
 function review(raw){
   const base=raw.filter(p=>!added(p)),actual=raw.filter(added),
     validation=C.validateAssembly(raw),issues=[...validation.issues],
     invalid=(code,message,parts)=>issues.push({code,message,parts});
   let p,g=0;
   try{
     p=plan(base);
     if(actual.some(x=>x.part==='4265c')){
       const front=actual.find(x=>x.id===p.shafts[0].frontBush.id);
       g=front?clearanceValue(round(p.shafts[0].frontBush.position[2]-front.position[2])):0;
       if(!g)invalid('AXIAL_CLEARANCE_UNSPECIFIED','Half-bush stack requires a supported positive nominal clearance.',[]);
       p=plan(base,g);
     }
   }catch(e){invalid('AXIAL_BASE_INVALID',e.message,[]);return {schema:SCHEMA,status:'review-needed',issues,shafts:[],meshes:[],scope,physicalVerification:'not-tested'};}
   const byId=new Map(actual.map(x=>[x.id,x])),wanted=new Set(p.items.map(x=>x.id));
   for(const ex of actual)if(!wanted.has(ex.id))invalid('UNEXPECTED_AXIAL_PART','Unexpected axial-stack component.',[ex.id]);
   for(const ex of p.items){
     const x=byId.get(ex.id);
     if(!x||x.part!==ex.part||!x.position.every((v,i)=>near(v,ex.position[i]))||!nominalAxis(x))
       invalid('AXIAL_STACK_SLOT','Required bush is missing, misplaced, wrong length or not coaxial in its designated slot.',[ex.id]);
   }
   const shafts=p.shafts.map(s=>{
     const get=x=>byId.get(x.id),f=get(s.frontBush),b=get(s.backBush);
     const seated=x=>x&&['3713','4265c'].includes(x.part)&&validation.mates.some(m=>m.type==='keyed'&&m.shaft===s.axleId&&m.host===x.id);
     const frontGap=seated(f)?round(s.front.z-.5-(f.position[2]+.5)):null,
       backGap=seated(b)?round(b.position[2]-.5-(s.back.z+.5)):null;
     if(s.extensionFront<1-EPS||s.extensionBack<1-EPS)
       invalid('AXLE_EXTENSION_SHORT','Reserve one full nominal stud beyond each outer bush.',[s.axleId]);
     const stack=[s.front,s.back,...s.gears,...s.spacers.map(get).filter(seated).map(x=>({id:x.id,z:x.position[2],depth:x.part==='4265c'?.5:1}))].sort((a,b)=>a.z-b.z);
     const gears=s.gears.map(g=>{
       const i=stack.findIndex(x=>x.id===g.id),left=stack[i-1],right=stack[i+1];
       return {id:g.id,negativeGapStuds:left?round(g.z-g.depth/2-(left.z+left.depth/2)):null,
         positiveGapStuds:right?round(right.z-right.depth/2-(g.z+g.depth/2)):null};
     });
     const spacers=stack.filter(x=>s.spacers.some(y=>y.id===x.id));
     const residual=spacers.length&&frontGap!==null&&backGap!==null?round(Math.min(...spacers.flatMap(x=>[
       x.z-x.depth/2-(s.front.z+.5)-backGap,s.back.z-.5-(x.z+x.depth/2)-frontGap
     ]))):null;
     return {minimumSpacerBearingGapStuds:residual,axleId:s.axleId,frontBushId:s.frontBush.id,backBushId:s.backBush.id,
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
     runningClearanceStuds:g,halfSpacerCount:actual.filter(x=>x.part==='4265c').length,
     exteriorBushCount:actual.filter(x=>/-(front|back)$/.test(x.id)).length,
     interiorSpacerCount:actual.filter(x=>/-spacer-\d+$/.test(x.id)).length,scope,physicalVerification:'not-tested',readyForPublicLearning:false};
 }
 function screen(report,{maxAxialPlayStuds=.2,minFaceOverlapStuds=.5}={}){
   if(!Number.isFinite(maxAxialPlayStuds)||maxAxialPlayStuds<0||maxAxialPlayStuds>1||
      !Number.isFinite(minFaceOverlapStuds)||minFaceOverlapStuds<0||minFaceOverlapStuds>1)
     throw Error('Axial play and face overlap screening thresholds must each be between 0 and 1 studs.');
   const issues=[];
   const valid=report?.status==='conditional-nominal-stack-pass'&&report.runningClearanceStuds>0&&report.shafts.length===3&&report.meshes.length===2;
   const play=valid?Math.max(...report.shafts.map(s=>s.totalTravelStuds)):null,
     overlap=valid?Math.min(...report.meshes.map(m=>m.conditionalMinimumFaceOverlapStuds)):null,
     spacerGap=valid?Math.min(...report.shafts.map(s=>s.minimumSpacerBearingGapStuds)):null;
   if(!valid)issues.push('Requires a valid adjustable compound stack.');
   else{
     if(!Number.isFinite(play)||play>maxAxialPlayStuds+EPS)issues.push('Conditional axial travel exceeds the selected maximum.');
     if(!Number.isFinite(overlap)||overlap<minFaceOverlapStuds-EPS)issues.push('Conditional gear-face overlap is below the selected minimum.');
     if(!Number.isFinite(spacerGap)||spacerGap<=EPS)issues.push('No positive conditional spacer-to-bearing gap at maximum travel.');
   }
   return {status:issues.length?'screen-rejected':'conditional-clearance-screen-pass',issues,maxAxialPlayStuds,minFaceOverlapStuds,
     maximumConditionalAxialPlayStuds:play,minimumConditionalFaceOverlapStuds:overlap,minimumConditionalSpacerBearingGapStuds:spacerGap,
     physicalVerification:'not-tested',readyForPublicLearning:false,scope:'User-selected nominal screening thresholds, not physical engineering limits.'};
 }
 return Object.freeze({schema:SCHEMA,added,add,review,scope,clearanceValue,screen});
});

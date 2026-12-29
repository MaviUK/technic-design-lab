'use strict';
// Exact unused plate socket + retained root relay. This is a research
// geometry study; all old visual roles and mates stay in place.
const fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),F=require('../car-fascia-visibility'),S=require('../car-nominal-support-paths'),Clash=require('../cad-graft-source-clash'),Motion=require('../car-steering-motion'),Boundary=require('../car-source-invariant-boundary'),Access=require('../car-candidate-access'),Hull=require('../car-steering-proven-hull-motion'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review');
const ax=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],eq=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),part=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),key=m=>JSON.stringify(m);
(async()=>{const [jobFile,parentFile,candidateFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),old=JSON.parse(fs.readFileSync(parentFile)).candidate,q=JSON.parse(fs.readFileSync(candidateFile)),parent=q.candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),prep=N.prepare(job.target,job.source),r=parent.researchSteering,root=job.base.placements.filter(p=>!r.removed.includes(p.id)).map(p=>p.id),targets=S.graph(old.placements,root).targets.filter(id=>!r.removed.includes(id)),baseline=S.graph(old.placements,root,targets),v=C.validateAssembly(parent.placements),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),parts=parent.placements.map(C.place),fixed=new Set(parts.filter(p=>!r.kinematics.groups[p.id]||r.kinematics.groups[p.id]==='fixed').map(p=>p.id)),clash=Clash.create(mesh),exact=Exact.create(prep,mesh,old.mount.groundPlaneStuds),guard=F.createEstimatedPreviewGuard(old,prep,mesh),options={};
for(const side of [-1,1]){
 const name=side===1?'a':'b',face=parts.find(p=>p.id==='end-face-592-1-'+name),prefix='restored-end-face-'+name,opts=[];
 const occupiedSocket=new Set(v.mates.filter(m=>m.type==='stud-clutch'&&m.host===face.id).map(m=>m.shaft)),existingStuds=parts.filter(p=>occupiedSocket.has(p.id)).flatMap(p=>p.studs);
 for(const socket of face.sockets){if(existingStuds.some(s=>eq(s.center,socket.center)))continue;const pinCenter=socket.center.map((n,i)=>n-socket.normal[i]*.5);
 for(const axis of ax.filter(a=>Math.abs(dot(a,socket.normal))===1))for(const along of ax.filter(a=>dot(a,axis)===0)){
  const cpos=pinCenter.map((n,i)=>n-along[i]),connector=part(prefix+'-connector','6536',cpos,axis,along),p=C.place(connector),cross=p.ports.find(x=>x.type==='cross');
  if(!p.ports.some(t=>t.type==='round'&&eq(t.center,pinCenter)&&Math.abs(dot(t.axis,socket.normal))===1))continue;
  for(const h of parts.filter(p=>fixed.has(p.id)&&!p.id.includes('left-side-seat')))for(const port of h.ports){if(used.has(port.id)||port.type!=='round'||Math.abs(dot(port.axis,cross.axis))!==1)continue;const delta=port.center.map((n,i)=>n-cross.center[i]);if(Math.abs(Math.abs(dot(delta,port.axis))-1)>1e-7||!eq(delta,port.axis.map(n=>n*dot(delta,port.axis))))continue;
   const shaft=part(prefix+'-axle','32062',port.center.map((n,i)=>(n+cross.center[i])/2),port.axis,ax.find(a=>dot(a,port.axis)===0)),pin=part(prefix+'-stud','4274',pinCenter,socket.normal,ax.find(a=>dot(a,socket.normal)===0)),added=[connector,shaft,pin],vv=C.validateAssembly(parent.placements.concat(added)),ids=new Set(vv.mates.map(key));
   if(!vv.ok||vv.components.length!==1||!v.mates.every(m=>ids.has(key(m))))continue;
   const expected=[[shaft.id,h.id,'free-rotation'],[shaft.id,connector.id,'keyed'],[pin.id,connector.id,'stud-pin-joint'],[pin.id,face.id,'stud-clutch']];
   if(!expected.every(([shaft,host,type])=>vv.mates.some(m=>m.shaft===shaft&&m.host===host&&m.type===type)))continue;
   if(!clash.screen(parent.placements,parent.placements.concat(added)).eligible)continue;
   opts.push({added,host:h.id,port:port.index,socket:socket.center});}
 }}
 options[name]=opts;console.log('END_FACE_RELAY_ATLAS',JSON.stringify({name,count:opts.length,roots:opts.map(o=>[o.host,o.port,o.socket])}));}
const reason={};let tested=0;
for(const a of options.a)for(const b of options.b){
 tested++;const placements=parent.placements.concat(a.added,b.added),vv=C.validateAssembly(placements);if(!vv.ok||vv.components.length!==1)continue;
 const risk=S.compare(baseline,S.graph(placements,root,targets));if(!risk.nonRegression){reason.support=(reason.support??0)+1;continue;}
 const candidate={...parent,placements,validation:vv,bom:C.billOfMaterials(placements),researchEndFaceRelay:{roots:[a.host,b.host],physicalFitCertified:false,releaseEligible:false}},source=exact.compare(old,candidate),roles=guard.full(candidate),sameArch={...candidate,mount:{...candidate.mount,staticArchReservations:old.mount.staticArchReservations}};
 if(!source.eligible||!source.foreground?.eligible||!roles.eligible||!Accuracy.protectExterior(old,sameArch,Skin)||!Shape.preservesRegions(Shape.regionalReview(old).regions,Shape.regionalReview(sameArch).regions)){reason.exterior=(reason.exterior??0)+1;continue;}
 const neutral=clash.screen(parent.placements,placements);if(!neutral.eligible){reason.clash=(reason.clash??0)+1;continue;}
 const kin=structuredClone(r.kinematics);for(const p of a.added.concat(b.added))kin.groups[p.id]='fixed';let motion=Motion.sweep(placements,kin,[],12);if(motion.neutral&&Math.min(-motion.minDegrees,motion.maxDegrees)<8)motion=Hull.sweep(placements,kin,mesh,8);
 if(!motion.neutral||Math.min(-motion.minDegrees,motion.maxDegrees)<8){reason.motion=(reason.motion??0)+1;continue;}
 const boundary=Boundary.review({records:B.exportModel(placements).records,kinematics:kin,motion,mates:vv.mates,meshes:mesh});if(boundary.remainingUnclassifiedPairs!==0){reason.boundary=(reason.boundary??0)+1;continue;}
 const access=await Access.review({id:'roadster-restored-end-face',placements},console.log);if(access.report.stats.residualParts!==0||!access.chaptersLdr){reason.access=(reason.access??0)+1;continue;}
 candidate.researchSteering={...r,kinematics:kin,motion};fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'result.json'),JSON.stringify({candidate,access,risk,source,roles,motion,boundary:{strict:boundary.strictSourceSurfacePairs,planes:boundary.exactSharedInvariantPlanePairs,remaining:boundary.remainingUnclassifiedPairs},physicalFitCertified:false,releaseEligible:false}));console.log('END_FACE_RELAY_SELECTED',JSON.stringify({parts:placements.length,chapters:access.report.chapters.length,source:source.foreground.views,roots:[a.host,b.host],risk:risk.nonRegression,motion:[motion.minDegrees,motion.maxDegrees]}));return;
}
console.log('END_FACE_RELAY_WITHHELD',JSON.stringify({tested,reason}));
})().catch(e=>{console.error(e);process.exitCode=1});

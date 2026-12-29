'use strict';
/* Research-only transplant of an existing original steering mechanism into
 * completed photo body. Retain every body part and neutral wheel transform.
 * Continuous nonmating source surface review is not running fit. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256'),S=require('../car-nominal-support-paths'),Steer=require('../car-registered-front-steering'),Motion=require('../car-steering-motion'),Boundary=require('../car-source-invariant-boundary'),J=require('../car-articulated-joint-source-profile'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),...flags};
}

const E=1e-7,beam={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},eq=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<E),part=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),mateKey=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),has=(v,x)=>v.mates.some(m=>Object.entries(x).every(([k,p])=>typeof p==='object'&&p!==null?same(m[k],p):m[k]===p));
function candidates(retained,v,fx,y){
 const occupied=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),ports=retained.filter(p=>p.id.startsWith('mount-frame-')||p.id.startsWith('wheelbase-')).flatMap(p=>C.place(p).ports.filter(t=>t.type==='round'&&Math.abs(t.axis[1])===1&&Math.abs(t.depth-1)<E&&Math.abs(Math.abs(t.center[0]-fx)-1)<E&&Math.abs(t.center[1]-y)<=2&&Math.abs(t.center[2])>=1&&!occupied.has(t.id)).map(t=>({host:p.id,port:t.index,center:t.center}))),out=[],seen=new Set(),issues={};let variants=0;
 const keep=new Set(v.mates.map(mateKey)),pin=(id,pos)=>part(id,'2780',pos),m=(shaft,host,port)=>({shaft,host,port,type:'pin-joint',friction:true});
 for(const a of ports.filter(q=>q.center[2]<0))for(const b of ports.filter(q=>q.center[2]>0&&eq(q.center,[a.center[0],a.center[1],-a.center[2]]))){
  const [px,py,z]=b.center;if(Math.abs(py-y)>E||z!==3)continue;
  for(const dy of [-1,1])for(const outer of [8,9,10])for(const anchorZ of [5,6])for(const spliceSide of [-1,1]){
   const cy=py+dy,by=py+2*dy,cross=part('front-support-crossmember','32278',[px,cy,-7],[0,1,0],[0,0,1]),extra=[cross],expected=[],support={a:null,b:null,a2:null,b2:null,extended:true,secondBearingY:by,spliceSide,settings:{px,cy,by,outer,anchorZ,spliceSide}};
   for(const [sg,p,name] of [[-1,a,'left'],[1,b,'right']]){
    const n='front-support-'+name,root=pin(n+'-root-pin',[px,py+dy*.5,sg*z]),outerSpan=outer===10?9:7,longStart=outer===10?4:4,long=part(n+'-long',beam[outerSpan],[px,by,sg*longStart],[0,1,0],[0,0,sg]),shortStart=outer===10?9:8,short=part(n+'-short','32523',[px,cy,sg*shortStart],[0,1,0],[0,0,sg]);
    extra.push(root,long,short);expected.push(m(root.id,p.host,p.port),m(root.id,cross.id,7+sg*z));
    for(const [i,k] of [anchorZ,anchorZ+1].entries()){
     const q=pin(n+'-long-pin-'+i,[px,cy+dy*.5,sg*k]);extra.push(q);expected.push(m(q.id,cross.id,7+sg*k),m(q.id,long.id,k-longStart));
    }
    for(const [i,k] of [shortStart,shortStart+1,shortStart+2].filter(k=>k!==outer).entries()){
     const q=pin(n+'-short-pin-'+i,[px,cy+dy*.5,sg*k]);extra.push(q);expected.push(m(q.id,short.id,k-shortStart),m(q.id,long.id,k-longStart));
    }
    support[sg<0?'a':'b']={host:short.id,port:outer-shortStart,center:[px,cy,sg*outer]};support[sg<0?'a2':'b2']={host:long.id,port:outer-longStart,center:[px,by,sg*outer]};
   }
   const k=JSON.stringify([extra,spliceSide]);if(seen.has(k))continue;seen.add(k);variants++;
   let vv;try{vv=C.validateAssembly(retained.concat(extra));}catch(e){issues.grid=(issues.grid??0)+1;continue;}
   if(!vv.ok||vv.components.length!==1){for(const q of vv.issues.slice(0,2))issues[q.code]=(issues[q.code]??0)+1;continue;}
   if(!v.mates.every(m=>has(vv,m))||!expected.every(m=>has(vv,m))||vv.mates.length!==v.mates.length+expected.length){issues.graph=(issues.graph??0)+1;continue;}
   if(!B.audit(extra).complete)continue;
   out.push({...support,extra,expected});
  }
 }
 return {supports:out.slice(0,48),ports,variants,issues};
}
function transformKey(r){return JSON.stringify([r.modelId,r.position,r.matrix]);}
function makeMount(parent,front,c){
 const mount=structuredClone(parent.mount),newFront=front.map((q,i)=>{const w=c.wheels[i],old=q,shaft=C.place(c.extra.find(p=>p.id===w.axle));return {...old,axleId:w.axle,rimId:w.rim,tyreId:w.tyre,shaftPart:shaft.part,shaftLengthStuds:shaft.rod.length,roundBearingCount:1,bearingCentresStuds:[Math.sign(q.centre[2])*c.settings.outer],centre:q.centre,nominalUnfilledAxialSpaceStuds:null,nominalShaftEndProtrusionStuds:null,researchSteering:true};});
 mount.mounts=mount.mounts.map(m=>newFront.find(q=>q.id===m.id)??m);mount.staticArchReservations=mount.staticArchReservations.map(r=>{const i=front.findIndex(m=>m.tyreId===r.wheelId);return i<0?r:{...r,wheelId:newFront[i].tyreId};});mount.architecture='Research-only registered parallel front steering; rear and body unchanged';mount.researchOnly=true;mount.staticOnly=true;mount.physicalFitCertified=false;mount.axialRetentionCertified=false;return mount;
}
(async()=>{
 const [name,originalFile,finishedFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(originalFile)),prior=JSON.parse(fs.readFileSync(finishedFile)),parent=prior.candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));fs.mkdirSync(out,{recursive:true});
 A.equal(mesh.size,103);A.equal(parent.placements.length,{roadster:542,crossover:563,estate:729,van:606}[name]);A(same(parent.placements,prior.access.placements)&&H.hash(JSON.stringify(parent.placements))===prior.access.placementHash&&same(parent.placements.slice(0,job.base.placements.length),job.base.placements));
 const full=parent.placements,v0=C.validateAssembly(full),by=new Map(full.map(p=>[p.id,p])),records=new Map(B.exportModel(full).records.map(r=>[r.id,r])),fx=parent.source.frontEnd==='left'?Math.min(...parent.mount.mounts.map(m=>m.centre[0])):Math.max(...parent.mount.mounts.map(m=>m.centre[0])),front=parent.mount.mounts.filter(m=>m.centre[0]===fx).sort((a,b)=>a.centre[2]-b.centre[2]);A.equal(front.length,2);const y=front[0].centre[1],centre=front[1].centre[2];A(front.every((m,i)=>eq(m.centre,[fx,y,i?centre:-centre])));
 const w=Object.values(J.wheelProfiles).find(q=>front.every(m=>by.get(m.rimId).part===q.rim&&by.get(m.tyreId).part===q.tyre));A(w,'Exact source-supported wheel pair required');
 const removed=new Set(front.flatMap(m=>[m.axleId,m.rimId,m.tyreId,'mount-inboard-stop-'+m.id,'mount-outboard-stop-'+m.id,...full.filter(p=>p.id.startsWith('mount-spacer-'+m.id+'-')).map(p=>p.id)]));A([...removed].every(id=>by.has(id)));const retained=full.filter(p=>!removed.has(p.id)),v=C.validateAssembly(retained);A(v.ok&&v.components.length===1);const lost=v0.mates.filter(m=>!removed.has(m.shaft)&&!removed.has(m.host)&&!has(v,m));if(lost.length){const report={name,starting:full.length,ending:full.length,selected:false,eligible:false,reason:'retained exact nominal mates lost before steering installation',lost:lost.slice(0,12),lostCount:lost.length,...flags};fs.writeFileSync(P.join(out,'steering-study.json'),JSON.stringify(report));console.log('OUTBOARD_STEERING_STUDY '+JSON.stringify(report));return;}
 const atlas=candidates(retained,v,fx,y),diag={name,start:full.length,retained:retained.length,removed:[...removed],front:front.map(m=>({id:m.id,centre:m.centre,wheel:by.get(m.rimId).part,tyre:by.get(m.tyreId).part})),ports:atlas.ports,supports:atlas.supports.length,supportVariants:atlas.variants,supportIssues:atlas.issues,settingsTested:0,nominal:0,sourceNeutral:0,motionTested:0,motionQualified:0,sourceMotionTested:0,rejected:{},motionBlockers:[],sourceBlockers:[],nominalBlockers:[]},no=k=>diag.rejected[k]=(diag.rejected[k]??0)+1;
 console.log('OUTBOARD_STEERING_ATLAS '+JSON.stringify({name,start:diag.start,removed:removed.size,front:diag.front,ports:atlas.ports,supports:diag.supports,supportVariants:atlas.variants,supportIssues:atlas.issues,physicalFitCertified:false}));
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds),guard=FV.create(parent,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),keepers=new Set(v.mates.map(mateKey)),rows=[];
 for(const support of atlas.supports)for(const armY of [y-2,y-1,y+1,y+2])for(const lever of [-1,1])for(const tieSide of [-1,1]){
  diag.settingsTested++;const c=Steer.constructSupported(fx,y,centre,w,support,armY,lever,tieSide);if(!c){no('stock steering geometry');continue;}const placements=retained.concat(c.extra);if(placements.length>C.MAX){no('capacity');continue;}let validation;try{validation=C.validateAssembly(placements);}catch(e){no('mapped grid');continue;}
  if(!validation.ok||validation.components.length!==1){no(validation.issues[0]?.code??'disconnected');if(diag.nominalBlockers.length<12)diag.nominalBlockers.push({settings:c.settings,issues:validation.issues.slice(0,5)});continue;}
  if(!v.mates.every(m=>has(validation,m))||!c.expected.every(m=>has(validation,m))||c.wheels.some(w=>!validation.mates.some(m=>m.type==='rim-tyre'&&[m.shaft,m.host].includes(w.rim)&&[m.shaft,m.host].includes(w.tyre)))){no('nominal exact attachment');continue;}
  const addedIds=new Set(c.extra.map(p=>p.id)),unlisted=validation.mates.filter(m=>!keepers.has(mateKey(m))&&m.type!=='rim-tyre'&&!c.expected.some(r=>Object.entries(r).every(([k,x])=>m[k]===x)));
  // Admit another actual co-axial kingpin bearing only when it is a
  // retained stationary host, with a distinct vertical round seat.
  let unexpected=false;for(const m of unlisted){const p=placements.find(p=>p.id===m.host),q=p&&C.place(p).ports[m.port],axis=placements.find(p=>p.id===m.shaft);if(m.type!=='free-rotation'||!m.shaft.endsWith('-kingpin')||!q||Math.abs(q.axis[1])!==1||c.k.groups[m.host]&&c.k.groups[m.host]!=='fixed'||!axis||Math.abs(axis.axis[1])!==1){unexpected=true;break;}c.k.joints.push(m);c.expected.push(m);}
  if(unexpected){no('unexpected nominal contact');if(diag.nominalBlockers.length<12)diag.nominalBlockers.push({settings:c.settings,unexpected:unlisted.slice(0,8)});continue;}if(!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged){no('native identity');continue;}
  const map=new Map(B.exportModel(placements).records.map(r=>[r.id,r]));if(front.some((m,i)=>transformKey(records.get(m.rimId))!==transformKey(map.get(c.wheels[i].rim))||transformKey(records.get(m.tyreId))!==transformKey(map.get(c.wheels[i].tyre)))){no('neutral exact original wheel source transform');continue;}diag.nominal++;
  const bearings=['left','right'].map(side=>validation.mates.filter(m=>m.shaft==='front-'+side+'-kingpin'&&m.type==='free-rotation'&&(!c.k.groups[m.host]||c.k.groups[m.host]==='fixed')).length);
  rows.push({c,placements,validation,bearings});
 }
 rows.sort((a,b)=>Math.min(...b.bearings)-Math.min(...a.bearings)||b.bearings.reduce((n,x)=>n+x,0)-a.bearings.reduce((n,x)=>n+x,0)||a.placements.length-b.placements.length);
 let chosen=null;
 for(const q of rows.slice(0,24)){
  const {c,placements,validation,bearings}=q,neutral=clash.screen(retained,placements);if(!neutral.eligible){no('neutral nonmating actual source intersections');if(diag.sourceBlockers.length<8)diag.sourceBlockers.push({settings:c.settings,clashes:neutral.nonMatingPositiveSurfaceIntersections.slice(0,8)});continue;}diag.sourceNeutral++;
  diag.motionTested++;const motion=Motion.sweep(placements,c.k,[],12);if(!motion.neutral||Math.min(-motion.minDegrees,motion.maxDegrees)<8){no('nominal body movement clearance');if(diag.motionBlockers.length<12)diag.motionBlockers.push({settings:c.settings,bearings,motion:{neutral:motion.neutral,min:motion.minDegrees,max:motion.maxDegrees,negative:motion.negativeBlocker,positive:motion.positiveBlocker}});continue;}diag.motionQualified++;
  if(Math.min(...bearings)<2){no('two separate stationary kingpin bearings required');continue;}
  const candidate={...parent,placements,validation,bom:C.billOfMaterials(placements),mount:makeMount(parent,front,c),researchSteering:{settings:c.settings,kinematics:c.k,removed:[...removed],bearings,motion,physicalFitCertified:false,releaseEligible:false}};
  const sources=exact.compare(parent,candidate);if(!sources.eligible||!sources.foreground?.eligible||!guard.compare(candidate,[...removed]).eligible||!Accuracy.protectExterior(parent,candidate,Skin)||!Shape.preservesRegions(Shape.regionalReview(parent).regions,Shape.regionalReview(candidate).regions)){no('retained original exterior/source roles');continue;}
  const roots=job.base.placements.filter(p=>!removed.has(p.id)).map(p=>p.id),targets=S.graph(full,roots).targets.filter(id=>!removed.has(id)),risk=S.compare(S.graph(full,roots,targets),S.graph(placements,roots,targets));if(!risk.nonRegression){no('retained body support paths');continue;}
  diag.sourceMotionTested++;const source=Boundary.review({records:B.exportModel(placements).records,kinematics:c.k,motion,mates:validation.mates,meshes:mesh});
  if(source.remainingUnclassifiedPairs!==0){no('continuous nonmating source surfaces withheld');if(diag.sourceBlockers.length<8)diag.sourceBlockers.push({settings:c.settings,unclassified:source.rows.filter(r=>!['strict-invariant-plane','exact-shared-invariant-plane'].includes(r.status)).slice(0,12)});continue;}
  const access=await Access.review({id:'finished-source-steering-'+name,placements},console.log);if(access.report.stats.residualParts!==0||!access.chaptersLdr){no('complete neutral provisional assembly');continue;}
  chosen={candidate,access,source:{strict:source.strictSourceSurfacePairs,exactPlane:source.exactSharedInvariantPlanePairs,remaining:source.remainingUnclassifiedPairs,conditionalFacePatches:source.sampledCoplanarFacePatchPairs,exactMates:source.exactMatingPairs},motion,sources,bearings,risk,physicalFitCertified:false};break;
 }
 const holdout=chosen?independent(name,parent,chosen.candidate,mesh):null,eligible=!!chosen&&holdout.eligible,report={name,starting:full.length,ending:chosen?.candidate.placements.length??full.length,selected:!!chosen,eligible,diag,holdout,physicalFitCertified:false,independentCADAccepted:false,sourceRunningFitCertified:false,releaseEligible:false};
 fs.writeFileSync(P.join(out,'steering-study.json'),JSON.stringify(report));
 if(chosen){fs.writeFileSync(P.join(out,'steering-candidate.json'),JSON.stringify(chosen));if(eligible){const s=job.source;fs.writeFileSync(P.join(out,'model.json'),JSON.stringify({profile:name,profiles:{side:s.side.profile,top:s.top.profile,endProfiles:{front:s.uploadedEndRole==='front'?s.front.profile:s.oppositeEnd.profile,rear:s.uploadedEndRole==='front'?s.oppositeEnd.profile:s.front.profile}},result:parent,target:job.target}));fs.writeFileSync(P.join(out,'large-study.json'),JSON.stringify({candidate:chosen.candidate,incumbent:parent}));fs.writeFileSync(P.join(out,'provisional-chapters.ldr'),chosen.access.chaptersLdr);}}
 console.log('OUTBOARD_STEERING_STUDY '+JSON.stringify({name,starting:report.starting,ending:report.ending,selected:report.selected,eligible,diag:{...diag,ports:diag.ports.length},holdout,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});

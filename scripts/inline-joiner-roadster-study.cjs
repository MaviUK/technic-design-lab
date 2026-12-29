'use strict';
/* Research-only inline axle joiners on one unchanged original-photo roadster.
 * Exact source core and central tip clearance; no physical fit or load claim.
 * Temporary source definitions are never installed in release files. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Parts=require('../parts'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256'),Route=require('../car-nominal-wheel-power-routes'),Rotor=require('../car-inline-rear-rotor-research'),Access=require('../car-candidate-access'),FV=require('../car-fascia-visibility');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),...flags};
}

const eps=1e-7,raw=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}),key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),norm=x=>Math.round(x*1e6)/1e6||0;
function seamProof(all,joiners,shafts,mesh,profile){
 const v=C.validateAssembly(all),by=new Map(all.map(p=>[p.id,C.place(p)])),records=new Map(B.exportModel(all).records.map(r=>[r.id,r])),rows=[];
 if(!v.ok||v.components.length!==1||!B.audit(all).complete||!B.verifyRoundTrip(all).unchanged){console.log('INLINE_SEAM_DIAG '+JSON.stringify({reason:'nominal validation or complete CAD identity',issues:v.issues,components:v.components.map(c=>({length:c.length,ids:c.length<=12?c:undefined})),joiners,shafts,mates:v.mates.filter(m=>joiners.some(j=>m.host===j.id||m.shaft===j.id)),audit:{complete:B.audit(all).complete,issues:B.audit(all).issues},roundTrip:B.verifyRoundTrip(all).unchanged}));return null;}
 for(const j of joiners){const p=by.get(j.id),m=v.mates.filter(q=>q.host===j.id);if(m.length!==2||m.some(q=>q.type!=='keyed'||!shafts.some(s=>s.id===q.shaft))||new Set(m.map(q=>q.shaft)).size!==2||new Set(m.map(q=>q.port)).size!==2){console.log('INLINE_SEAM_DIAG '+JSON.stringify({reason:'distinct keyed mate identities',joiner:j,m,shafts}));return null;}
  const source=profile.rows.find(r=>r.id===j.part);if(!source?.eligible)return null;
  const tips=[];
  for(const t of m){const shaft=by.get(t.shaft),port=p.ports[t.port],d=port.center[2]-p.position[2],sg=Math.sign(d),near=shaft.position[2]-sg*shaft.rod.length/2;if(Math.abs(near-p.position[2])>eps||Math.abs(shaft.position[0]-p.position[0])>eps||Math.abs(shaft.position[1]-p.position[1])>eps){console.log('INLINE_SEAM_DIAG '+JSON.stringify({reason:'nominal shaft endpoint',joiner:j,shaft:t.shaft,near,position:shaft.position,port}));return null;}
   const r=records.get(t.shaft),f=mesh.get(r.modelId).faces,min=Infinity,max=-Infinity;let lo=Infinity,hi=-Infinity,rad=0;for(let i=0;i<f.length;i+=12)for(const k of [0,3,6]){const v=r.position.map((x,a)=>x+f.slice(i+k,i+k+3).reduce((n,c,b)=>n+c*r.matrix[a*3+b],0));lo=Math.min(lo,v[2]);hi=Math.max(hi,v[2]);rad=Math.max(rad,Math.hypot(v[0]-r.position[0],v[1]-r.position[1]));}
   const sourceZ=-20*p.position[2],inner=sg>0?hi:lo,tipGap=Math.abs(sourceZ-inner);if(Math.abs(tipGap-.5)>.001||rad<5.99||rad>6.001){console.log('INLINE_SEAM_DIAG '+JSON.stringify({reason:'exact source shaft tip/radius',joiner:j,shaft:t.shaft,part:shaft.part,tipGap,rad,sourceZ,lo,hi}));return null;}
   tips.push({shaft:t.shaft,port:t.port,tipGapLdu:tipGap,radiusLdu:rad,sourceCoreClear:true,physicalFitCertified:false});
  }
  rows.push({joiner:j.id,part:j.part,tips,centralStopCoreObserved:source.centralStop.coreIntersections,physicalFitCertified:false});
 }
 return rows;
}
(async()=>{
 const [dir,origPath,finalPath]=process.argv.slice(2),profile=JSON.parse(fs.readFileSync(P.join(dir,'profile.json'))),job=JSON.parse(fs.readFileSync(origPath)),prior=JSON.parse(fs.readFileSync(finalPath)),parent=prior.candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A.equal(mesh.size,103+profile.definitions.length);A.equal(parent.placements.length,{body:542,full:806}[process.argv[5]]);A(same(parent.placements,prior.access.placements)&&H.hash(JSON.stringify(parent.placements))===prior.access.placementHash&&same(parent.placements.slice(0,job.base.placements.length),job.base.placements));
 const available=[];
 for(const d of profile.definitions){
  const shafts=[raw('coupon-left','3705',0,0,-2),raw('coupon-right','3705',0,0,2)],j=raw('coupon-joiner',d.id,0,0,0),all=shafts.concat(j),proof=seamProof(all,[j],shafts,mesh,profile);
  if(!proof){console.log('INLINE_JOINER_COUPON '+JSON.stringify({part:d.id,eligible:false,reason:'Nominal seat or exact source tip/core gate withheld.',...flags}));continue;}
  const a=await Access.review({id:'inline-joiner-coupon-'+d.id,placements:all},()=>{}),eligible=a.report.status===Access.complete&&a.report.stats.residualParts===0&&!!a.chaptersLdr,report={part:d.id,proof,eligible,chapters:a.report.chapters.length,physicalFitCertified:false};console.log('INLINE_JOINER_COUPON '+JSON.stringify(report));if(eligible)available.push(d.id);
 }
 const v=C.validateAssembly(parent.placements),oldPlaced=new Map(parent.placements.map(p=>[p.id,C.place(p)])),x=Math.max(...parent.mount.mounts.map(q=>q.centre[0])),rear=parent.mount.mounts.filter(q=>q.centre[0]===x).sort((a,b)=>a.centre[2]-b.centre[2]),old=rear.map(q=>oldPlaced.get(q.axleId)),oldIds=old.map(q=>q.id),y=rear[0].centre[1];A.equal(old.length,2);A(rear.every((r,i)=>old[i].rod&&r.centre[1]===y&&Math.abs(old[i].rod.axis[2])===1));
 const limits=old.map((p,i)=>{const mates=v.mates.filter(m=>m.shaft===p.id),ports=mates.map(m=>{const h=oldPlaced.get(m.host),t=h.ports[m.port];return [t.center[2]-t.depth/2,t.center[2]+t.depth/2];});return {mount:rear[i].id,shaft:p.id,part:p.part,z:p.position[2],len:p.rod.length,lo:p.position[2]-p.rod.length/2,hi:p.position[2]+p.rod.length/2,requiredLo:Math.min(...ports.map(q=>q[0])),requiredHi:Math.max(...ports.map(q=>q[1])),mates};});
 console.log('ROADSTER_SEAT_ATLAS '+JSON.stringify(limits.flatMap(l=>l.mates.map(m=>({mount:l.mount,host:oldPlaced.get(m.host),mate:m}))).map(q=>({mount:q.mount,host:{id:q.host.id,part:q.host.part,position:q.host.position,axis:q.host.axis,along:q.host.along,port:q.host.ports[q.mate.port]},type:q.mate.type}))));
 console.log('ROADSTER_SHAFT_GEOMETRY '+JSON.stringify({x,y,limits,stock:available,...flags}));
 // Four stock shaft segments: locate three exact connector seams within
 // the two frame apertures and the centre gap rather than at end bearings.
 const stock=Object.values(Parts.byId).filter(p=>p.kind==='axle'&&p.length>=2&&p.length<=16&&mesh.has(p.id)).sort((a,b)=>a.length-b.length||a.id.localeCompare(b.id)),spanOptions=[],byLength=new Map(stock.map(q=>[q.length,q]));
 const seats=limits.flatMap(q=>q.mates.map(m=>{const port=oldPlaced.get(m.host).ports[m.port];return {m,lo:port.center[2]-port.depth/2,hi:port.center[2]+port.depth/2};}));
 const lo=limits[0].lo,hi=limits[1].hi;
 for(let l=-7;l<=-3;l++)for(let m=-1;m<=1;m++)for(let r=3;r<=7;r++){
  const ends=[lo,l,m,r,hi],ss=ends.slice(0,-1).map((p,i)=>({part:byLength.get(ends[i+1]-p),lo:p,hi:ends[i+1]}));if(ss.some(q=>!q.part))continue;
  if(seats.some(s=>!ss.some(t=>t.lo<=s.lo+eps&&t.hi>=s.hi-eps)))continue;
  spanOptions.push({seams:[l,m,r],segments:ss,score:Math.abs(l+5)+Math.abs(m)+Math.abs(r-5)});
 }
 spanOptions.sort((a,b)=>a.score-b.score||a.seams[0]-b.seams[0]||a.seams[1]-b.seams[1]||a.seams[2]-b.seams[2]);console.log('INLINE_AXLE_SPAN_OPTIONS '+JSON.stringify({count:spanOptions.length,best:spanOptions.slice(0,12).map(q=>({seams:q.seams,segments:q.segments.map(s=>({part:s.part.id,lo:s.lo,hi:s.hi})),score:q.score})),...flags}));
 const retained=parent.placements.filter(p=>!oldIds.includes(p.id)),prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds),guard=FV.create(parent,prep,mesh,{protectEstimated:true}),count={},reject=k=>count[k]=(count[k]??0)+1;let choice=null;
 for(const q of spanOptions.slice(0,160))for(const part of available){
  if(choice)break;
  const shafts=q.segments.map((p,i)=>raw(['inline-rear-left','inline-rear-inner-left','inline-rear-inner-right','inline-rear-right'][i],p.part.id,x,y,norm((p.lo+p.hi)/2))),joiners=q.seams.map((z,i)=>raw('inline-rear-joiner-'+i,part,x,y,z));
  const added=shafts.concat(joiners),placements=retained.concat(added),proof=seamProof(placements,joiners,shafts,mesh,profile);if(!proof){reject('nominal/source seam');continue;}
  const after=C.validateAssembly(placements),expected=v.mates.map(m=>{
   if(!oldIds.includes(m.shaft)&&!oldIds.includes(m.host))return key(m);
   const seat=seats.find(s=>key(s.m)===key(m));if(!seat)return null;const k=q.segments.findIndex(t=>t.lo<=seat.lo+eps&&t.hi>=seat.hi-eps);if(k<0)return null;
   return key({...m,shaft:oldIds.includes(m.shaft)?shafts[k].id:m.shaft,host:oldIds.includes(m.host)?shafts[k].id:m.host});
  }),actual=after.mates.map(key);if(expected.some(k=>!k||!actual.includes(k))||actual.length!==expected.length+2*joiners.length){reject('original bearing/other mate identity');continue;}
  const routes=Route.inspect(placements);if(routes.nominalBearingSupportedWheels!==4||routes.nominalWheelCoupledPairs!==1||routes.gearPitchPairs.length||after.mates.filter(m=>shafts.some(p=>p.id===m.shaft)&&m.type==='free-rotation').length!==4){reject('nominal mechanical route');continue;}
  const rotor=Rotor.audit({schema:'technic-inline-rear-joiner-research-v1',placements,shafts,additions:added,rearWheelIds:rear.map(t=>t.rimId)},mesh);
  if(!rotor.eligible||rotor.added.unresolvedPositiveOrOtherPairs||rotor.added.axialBoundaryPairs){reject('continuous swept source outside localized bearings');if(!count.firstRotor)count.firstRotor=rotor.rows?.filter(r=>r.changed&&r.status!=='continuous-swept-radial-separation'&&r.status!=='conditional-round-bore-local-contact-only').slice(0,10);continue;}
  const mount=structuredClone(parent.mount);mount.architecture='Research-only coaxial four-shaft rear coupling in existing frame apertures';mount.partsAddedNet+=added.length-oldIds.length;mount.mounts=mount.mounts.map(m=>{const i=rear.findIndex(q=>q.id===m.id);if(i<0)return m;const p=shafts[i?shafts.length-1:0];return {...m,axleId:p.id,shaftPart:p.part,shaftLengthStuds:C.place(p).rod.length,roundBearingCount:after.mates.filter(a=>a.shaft===p.id&&a.type==='free-rotation').length,bearingCentresStuds:after.mates.filter(a=>a.shaft===p.id&&a.type==='free-rotation').map(a=>oldPlaced.get(a.host).ports[a.port].center[2]),researchSegmentedBearingShafts:shafts.filter(t=>Math.sign(t.position[2])===Math.sign(m.centre[2])).map(t=>t.id)};});
  const candidate={...parent,placements,mount,validation:after,bom:C.billOfMaterials(placements),mechanicalResearch:{architecture:'inline-joiner-research',removed:oldIds,added,proof,rotor,physicalFitCertified:false}};
  const source=exact.compare(parent,candidate);if(!source.eligible||!source.foreground?.eligible||!guard.compare(candidate,oldIds).eligible){reject('source silhouette/detail protection');continue;}
  const a=await Access.review({id:'inline-roadster-study',placements},()=>{});if(a.report.status!==Access.complete||a.report.stats.residualParts!==0||!a.chaptersLdr){reject('complete provisional sequence');continue;}
  choice={candidate,access:a,source,proof,rotor:rotor.added,parts:placements.length,joiner:part,sourceOnly:true,physicalFitCertified:false};
 }
 let holdout=null;if(choice)holdout=independent('roadster',parent,choice.candidate,mesh);
 const report={available,spanOptions:spanOptions.length,rejections:count,selected:choice?{parts:choice.parts,joiner:choice.joiner,source:choice.source,proof:choice.proof,rotor:choice.rotor,chapters:choice.access.report.chapters.length}:null,holdout,eligible:!!choice&&holdout.eligible,...flags};
 fs.writeFileSync(P.join(dir,'roadster-research.json'),JSON.stringify(report));if(choice){fs.writeFileSync(P.join(dir,'roadster-candidate.json'),JSON.stringify(choice));if(report.eligible){
  const s=job.source;fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify({profile:'roadster-'+process.argv[5],profiles:{side:s.side.profile,top:s.top.profile,endProfiles:{front:s.uploadedEndRole==='front'?s.front.profile:s.oppositeEnd.profile,rear:s.uploadedEndRole==='front'?s.oppositeEnd.profile:s.front.profile}},result:parent,target:job.target}));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:choice.candidate,incumbent:parent}));fs.writeFileSync(P.join(dir,'provisional-chapters.ldr'),choice.access.chaptersLdr);
 }}console.log('INLINE_ROADSTER_RESEARCH '+JSON.stringify(report));A(report.eligible,'No independently non-regressing exact three-seam rotor candidate for this frozen body');
})().catch(e=>{console.error(e);process.exitCode=1;});

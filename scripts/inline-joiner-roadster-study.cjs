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
 if(!v.ok||v.components.length!==1||!B.audit(all).complete||!B.verifyRoundTrip(all).unchanged){console.log('INLINE_SEAM_DIAG '+JSON.stringify({reason:'nominal validation or complete CAD identity',issues:v.issues,components:v.components.map(c=>({length:c.length,ids:c.length<=12?c:undefined})),joiners,shafts,mates:v.mates.filter(m=>joiners.some(j=>m.host===j.id||m.shaft===j.id)),audit:B.audit(all),roundTrip:B.verifyRoundTrip(all).unchanged}));return null;}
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
 A.equal(mesh.size,103+profile.definitions.length);A.equal(parent.placements.length,542);A(same(parent.placements,prior.access.placements)&&H.hash(JSON.stringify(parent.placements))===prior.access.placementHash&&same(parent.placements.slice(0,job.base.placements.length),job.base.placements));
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
 const stock=Object.values(Parts.byId).filter(p=>p.kind==='axle'&&p.length>=2&&p.length<=16&&mesh.has(p.id)).sort((a,b)=>a.length-b.length||a.id.localeCompare(b.id)),spanOptions=[];
 // A single seam or two separated seams with a middle stock shaft.
 for(let z=-8;z<=8;z+=.5)for(const mid of [null,...stock.filter(p=>p.length<=8)]){
  const l=norm(z-(mid?.length??0)/2),r=norm(z+(mid?.length??0)/2);
  for(const a of stock)for(const b of stock){const lo=l-a.length,hi=r+b.length;if(lo<limits[0].lo-eps||hi>limits[1].hi+eps||lo>limits[0].requiredLo+eps||l<limits[0].requiredHi-eps||r>limits[1].requiredLo+eps||hi<limits[1].requiredHi-eps)continue;
   spanOptions.push({a,b,mid,l,r,lo,hi,score:Math.abs(lo-limits[0].lo)+Math.abs(hi-limits[1].hi)});
  }
 }
 spanOptions.sort((a,b)=>Number(!!a.mid)-Number(!!b.mid)||a.score-b.score||Math.abs(a.l+a.r)-Math.abs(b.l+b.r)||a.l-b.l);console.log('INLINE_AXLE_SPAN_OPTIONS '+JSON.stringify({count:spanOptions.length,best:spanOptions.slice(0,12).map(q=>({left:q.a.id,right:q.b.id,middle:q.mid?.id??null,l:q.l,r:q.r,lo:q.lo,hi:q.hi,score:q.score})),...flags}));
 const retained=parent.placements.filter(p=>!oldIds.includes(p.id)),prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds),guard=FV.create(parent,prep,mesh,{protectEstimated:true}),count={},reject=k=>count[k]=(count[k]??0)+1;let choice=null;
 for(const q of spanOptions.slice(0,160))for(const part of available){
  if(choice)break;
  const left=raw('inline-rear-left',q.a.id,x,y,norm(q.l-q.a.length/2)),right=raw('inline-rear-right',q.b.id,x,y,norm(q.r+q.b.length/2)),shafts=[left,right],joiners=[raw('inline-rear-joiner-0',part,x,y,q.l)];if(q.mid){shafts.push(raw('inline-rear-middle',q.mid.id,x,y,norm((q.l+q.r)/2)));joiners.push(raw('inline-rear-joiner-1',part,x,y,q.r));}
  const added=shafts.concat(joiners),placements=retained.concat(added),proof=seamProof(placements,joiners,shafts,mesh,profile);if(!proof){reject('nominal/source seam');continue;}
  const after=C.validateAssembly(placements),replacement=new Map(oldIds.map((id,i)=>[id,shafts[i].id])),expected=v.mates.map(m=>key({...m,shaft:replacement.get(m.shaft)??m.shaft,host:replacement.get(m.host)??m.host})),actual=after.mates.map(key);if(!expected.every(k=>actual.includes(k))||actual.length!==expected.length+2*joiners.length){reject('original bearing/other mate identity');continue;}
  const routes=Route.inspect(placements);if(routes.nominalBearingSupportedWheels!==4||routes.nominalWheelCoupledPairs!==1||routes.gearPitchPairs.length){reject('nominal mechanical route');continue;}
  const rotor=Rotor.audit({schema:'technic-inline-rear-joiner-research-v1',placements,shafts,additions:added,rearWheelIds:rear.map(t=>t.rimId)},mesh);
  if(!rotor.eligible||rotor.added.unresolvedPositiveOrOtherPairs||rotor.added.axialBoundaryPairs){reject('continuous swept source outside localized bearings');if(!count.firstRotor)count.firstRotor=rotor.rows?.filter(r=>r.changed&&r.status!=='continuous-swept-radial-separation'&&r.status!=='conditional-round-bore-local-contact-only').slice(0,10);continue;}
  const mount=structuredClone(parent.mount);mount.architecture='Research-only coaxial two/three-shaft rear coupling';mount.partsAddedNet+=added.length-oldIds.length;mount.mounts=mount.mounts.map(m=>{const i=rear.findIndex(q=>q.id===m.id);return i<0?m:{...m,axleId:shafts[i].id,shaftPart:shafts[i].part,shaftLengthStuds:C.place(shafts[i]).rod.length};});
  const candidate={...parent,placements,mount,validation:after,bom:C.billOfMaterials(placements),mechanicalResearch:{architecture:'inline-joiner-research',removed:oldIds,added,proof,rotor,physicalFitCertified:false}};
  const source=exact.compare(parent,candidate);if(!source.eligible||!source.foreground?.eligible||!guard.compare(candidate,oldIds).eligible){reject('source silhouette/detail protection');continue;}
  const a=await Access.review({id:'inline-roadster-study',placements},()=>{});if(a.report.status!==Access.complete||a.report.stats.residualParts!==0||!a.chaptersLdr){reject('complete provisional sequence');continue;}
  choice={candidate,access:a,source,proof,rotor:rotor.added,parts:placements.length,joiner:part,sourceOnly:true,physicalFitCertified:false};
 }
 let holdout=null;if(choice)holdout=independent('roadster',parent,choice.candidate,mesh);
 const report={available,spanOptions:spanOptions.length,rejections:count,selected:choice?{parts:choice.parts,joiner:choice.joiner,source:choice.source,proof:choice.proof,rotor:choice.rotor,chapters:choice.access.report.chapters.length}:null,holdout,eligible:!!choice&&holdout.eligible,...flags};
 fs.writeFileSync(P.join(dir,'roadster-research.json'),JSON.stringify(report));if(choice){fs.writeFileSync(P.join(dir,'roadster-candidate.json'),JSON.stringify(choice));}console.log('INLINE_ROADSTER_RESEARCH '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});

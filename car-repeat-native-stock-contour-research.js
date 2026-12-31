/* Research-only repeatable native contour refinement. Full mirrored multi-row stock seats and additive source role guard; no physical fit or production claim. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-nine-view-evaluation","car-exact-source-evaluator","cad-native-raster","cad-graft-source-clash","car-candidate-access","car-wheel-mount","car-fascia-visibility","car-shape-review","car-accuracy","car-exterior-skin","car-hull-surface-depth","car-selected-broad-shell","car-access-sha256","car-direct-instruction-evidence","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicCADNativeRaster,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicCarMount,root.TechnicFasciaVisibility,root.TechnicCarShapeReview,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicHullSurfaceDepth,root.TechnicSelectedBroadShell,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicFixedViewVisuals ]));if(l)module.exports=api;else root.TechnicSelectedNativeStockContour=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,R,Clash,Access,Mount,FV,Shape,Accuracy,Skin,Depth,Broad,H,I,V){'use strict';
const schema='technic-repeated-native-stock-contour-research-v1',flags={sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},
same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eps=1e-6,normalKey=(p,n)=>p.map(v=>Math.round(v*1e5)).join('/')+'|'+n.join('/'),mirror=p=>[p[0],p[1],p[2]===0?0:-p[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,gain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
const hash=o=>H.hash(JSON.stringify(o)),four=['front','left','rear','overhead'];
function validIdentity(job,parent){return !!parent?.bodyFirstStudy&&parent.mount?.status==='nominal-mounted'&&Array.isArray(parent.placements)&&!!job?.base?.placements?.length&&!!job.target&&!!job.source&&same(parent.placements.slice(0,job.base.placements.length),job.base.placements);}
function identity(job,p=job.parent??job.incumbent){return {parentHash:hash(p.placements),baseHash:hash(job.base.placements),inputHash:hash({target:job.target,source:job.source})};}
function canAttempt(job,parent=job?.parent??job?.incumbent){try{if(!validIdentity(job,parent)||['side','front','oppositeEnd','top'].some(k=>job.source[k]?.profile?.outlineEvidence?.method?.startsWith('user-traced')))return false;const p=N.prepare(job.target,job.source);return four.every(id=>p.frames.some((f,i)=>f.pose.id===id&&p.refs[i]?.basis==='uploaded-photo'&&p.registered[i]&&!p.registered[i].clipped&&p.foregroundRegistered?.[i]&&!p.foregroundRegistered[i].clipped&&p.foregroundRegistered[i].mask.some(Boolean)));}catch{return false;}}
function merge(prior,o,pass,v){const rows=prior.placements.concat(o.added);return {...prior,placements:rows,validation:v,bom:C.billOfMaterials(rows),nativeStockContour:{groups:[...(prior.nativeStockContour?.groups??[]),{part:o.part,pass,ids:o.added.map(p=>p.id),roots:o.roots}],physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false};}
const stock=Object.freeze({ '54200':[1,1,true], '3710':[4,1,false], '3024':[1,1,false], '3023':[2,1,false], '3021':[3,2,false], '3020':[4,2,false], '3666':[6,1,false], '3040b':[2,1,true], '11477':[2,1,true], '15068':[2,2,true], '3039':[2,2,true], '3298':[3,2,true] });
function groups(parent,pass,route='expanded'){
 const old=C.validateAssembly(parent.placements),used=new Set(old.mates.map(m=>m.stud).filter(Boolean)),appearance={...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance},protectedIds=new Set(parent.researchWindowInsert?.skinIds??[]),free=new Map(),L=parent.dimensions.lengthStuds,g=parent.mount.groundPlaneStuds;
 for(const p of parent.placements){
  if(protectedIds.has(p.id)||['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper'].includes(appearance[p.id]))continue;
  const q=C.place(p);if(!['plate','technic-brick','slope'].includes(q.def.kind))continue;
  for(const t of q.studs){if(used.has(t.id))continue;const [x,y,z]=t.center,n=t.normal;if(x<-eps||x>L+eps||y<g+1||n[1]<0||n[2]&&n[2]*z<0)continue;
   const i=Math.max(0,Math.min(L,Math.round(x))),station=parent.target.stations[i];if(!station||!Number.isFinite(station.top)||!Number.isFinite(station.planWidth))continue;
   if(n[1]===1&&y-g<station.top-2.6||n[2]&&Math.abs(z)<station.planWidth/2-1.6||n[0]&&Math.min(x,L-x)>3)continue;
   const k=normalKey(t.center,n);if(!free.has(k))free.set(k,[]);free.get(k).push({t,owner:p.id,weight:n[1]?Math.abs(y-g-station.top):n[2]?Math.abs(Math.abs(z)-station.planWidth/2):Math.min(x,L-x)});
  }
 }
 const out=[],seen=new Set(),stockIds=route==='repeat'?['54200','3710']:Object.keys(stock);
 function seats(center,normal,along,length,width){
  const axis=cross(along,normal),roots=[];for(let i=0;i<length;i++)for(let k=0;k<width;k++){const pos=center.map((v,j)=>v+i*along[j]+k*axis[j]),a=free.get(normalKey(pos,normal));if(!a||a.length!==1)return null;roots.push(a[0]);}return roots;
 }
 for(const a of free.values()){
  if(a.length!==1)continue;const r=a[0],t=r.t;
  for(const part of stockIds)for(const dir of dirs.filter(d=>Math.abs(dot(d,t.normal))<eps)){
   const [length,width,directional]=stock[part],axis=cross(dir,t.normal),mirroredAxis=mirror(axis),mirroredOrigin=mirror(t.center).map((v,j)=>v+(width-1)*mirroredAxis[j]),first=seats(t.center,t.normal,dir,length,width),second=seats(mirroredOrigin,mirror(t.normal),mirror(dir),length,width);
   if(!first||!second)continue;
   const aa=first.map(q=>q.t.id).sort(),bb=second.map(q=>q.t.id).sort(),central=same(aa,bb);
   if(directional&&central&&!same(dir,mirror(dir)))continue;
   if(!central&&aa.some(id=>bb.includes(id)))continue;
   // Mirror/reversed strip duplicates share their complete stud set. Bevels
   // must retain their directional slope orientation in the identity.
   const key=part+'|'+[aa.join(','),bb.join(',')].sort().join('|')+(directional?'|'+[normalKey(t.center,dir),normalKey(mirroredOrigin,mirror(dir))].sort().join('|'):'');
   if(seen.has(key))continue;seen.add(key);
   const tag='native-contour-'+parent.placements.length+'-'+pass+'-'+out.length,make=(id,group,along)=>{
    const t=group[0].t,normal=t.normal,position=t.center.map((v,j)=>v+(!directional ? .4*normal[j] : 0));
    const canonical=v=>v.map(x=>x===0?0:x);return {id,part,position:canonical(position),axis:canonical(cross(along,normal)),along:canonical(along),colour_key:'unspecified'};
   },added=[make(tag+'-a',first,dir)],roots=first.map(q=>({id:added[0].id,host:q.owner,stud:q.t.id}));
   if(!central){added.push(make(tag+'-b',second,mirror(dir)));roots.push(...second.map(q=>({id:added[1].id,host:q.owner,stud:q.t.id})));}
   out.push({part,added,roots,weight:(first.concat(central?[]:second).reduce((sum,q)=>sum+q.weight,0))/roots.length,region:Math.min(2,Math.floor(3*t.center[0]/L)),axis:t.normal.findIndex(v=>v!==0)});
  }
 }
 // Keep representation across longitudinal regions and face orientations,
 // rather than exhausting the allowance at one high-ranked roof patch.
 const bins=new Map();
 for(const o of out.sort((a,b)=>a.weight-b.weight||a.added[0].id.localeCompare(b.added[0].id))){
  const key=[o.part,o.region,o.axis].join('/');if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o);
 }
 const chosen=[];for(const part of stockIds){const binsFor=[...bins.entries()].filter(([k])=>k.startsWith(part+'/')).sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v);for(let index=0,count=0,limit=route==='repeat'?720:340;count<limit&&binsFor.some(b=>b.length>index);index++)for(const b of binsFor){if(b[index]&&count<limit){chosen.push(b[index]);count++;}}}
 return chosen;
}
async function run(job={},mesh,progress=()=>{},opts={}){
 const parent=job.parent??job.incumbent,base=job.base;if(!validIdentity(job,parent))throw Error('Select an exact mounted body with its retained base.');
 const ids=identity(job,parent),route=opts.route==='repeat'?'repeat':'expanded';let featureGuard;const withheld=(reason,diagnostics=[])=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:parent.placements.length,reason,diagnostics,featureGuardSearch:featureGuard?.diagnostics()??null,...flags},...flags});
 if(!canAttempt(job,parent))return withheld('Four assigned original foreground views and an exact mounted body are required.');
 const p=N.prepare(job.target,job.source),ground=parent.mount.groundPlaneStuds,exact=Exact.create(p,mesh,ground),nominal=N.sourceEvaluator(p),depth=Depth.ranker(p,mesh,ground),roles=FV.create(parent,p,mesh),glass=Broad.makeGlassGuard(parent,p,mesh),clash=Clash.create(mesh),accepted=[],diagnostics=[],start=parent;
 featureGuard=require('./car-additive-perspective-role-guard-research').create(parent,p,mesh);
 if(!C.validateAssembly(parent.placements).ok||!B.audit(parent.placements).complete||!B.verifyRoundTrip(parent.placements).unchanged)throw Error('Original assembly or native mapping is invalid.');let current=parent;
 for(let pass=0;pass<4;pass++){
  const prior=current,old=C.validateAssembly(prior.placements),candidateGroups=groups(prior,pass,route),ranked=[],stats={pass,groups:candidateGroups.length,byStock:Object.fromEntries(Object.keys(stock).map(id=>[id,candidateGroups.filter(o=>o.part===id).length])),ranked:0,rejected:{}};diagnostics.push(stats);const reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;
  progress('Checking '+candidateGroups.length+' connected native contour groups (pass '+(pass+1)+' of 4)…');
  for(const o of candidateGroups){
   if(!Mount.screenCladding(prior,o.added).ok){reject('reserved volume');continue;}
   const proxy=nominal.rankAdditions(prior,o.added);if(!proxy.eligible){reject('nominal envelope');continue;}
   const source=exact.rankAdditions(prior,o.added);if(!gated(source)||gain(source)<=0){reject('raw/outline source');continue;}
   const d=depth.rankAdditions(prior,o.added);if(!d.eligible){reject('estimated depth');continue;}ranked.push({o,source,d,proxy,g:gain(source)});
  }
  ranked.sort((a,b)=>b.g-a.g||b.d.gain-a.d.gain||a.o.added.length-b.o.added.length);stats.ranked=ranked.length;stats.rankedByStock=Object.fromEntries(Object.keys(stock).map(id=>[id,ranked.filter(o=>o.o.part===id).length]));
  const counts=new Map(),full=ranked.filter(q=>{const n=counts.get(q.o.part)??0;counts.set(q.o.part,n+1);return n<(route==='repeat'?48:28);});
  for(const {o} of full){
   const rows=prior.placements.concat(o.added),v=C.validateAssembly(rows),mates=new Set(v.mates.map(m=>JSON.stringify(m)));
   if(!v.ok||v.components.length!==1||!old.mates.every(m=>mates.has(JSON.stringify(m)))||rows.length>C.LEGACY_GENERATION_MAX||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged){reject('nominal/native assembly');continue;}
   if(!o.added.every(p=>{const expected=o.roots.filter(r=>r.id===p.id),m=v.mates.filter(q=>q.host===p.id||q.shaft===p.id);return expected.length===stock[p.part][0]*stock[p.part][1]&&m.length===expected.length&&expected.every(r=>m.some(q=>q.host===p.id&&q.type==='stud-clutch'&&q.shaft===r.host&&q.stud===r.stud));})){reject('exact stock seat roots');continue;}
   const c=merge(prior,o,pass,v),s=exact.compare(prior,c),combined=exact.compare(start,c);
   if(!gated(s)||gain(s)<=0||!gated(combined)){reject('full raw/outline source');continue;}
   if(!nominal.compare(prior,c).eligible||!nominal.compare(start,c).eligible){reject('full nominal envelope');continue;}
   if(!depth.compare(start,c).eligible){reject('full estimated depth');continue;}
   if(!Accuracy.protectExterior(start,c,Skin)){reject('exterior protection');continue;}
   if(!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions)){reject('regional shape');continue;}
   if(!roles.compare(c).eligible||!glass(c).eligible){reject('protected glass/roles');continue;}
   if(!featureGuard.compare(c).eligible){reject('estimated perspective role visibility');continue;}
   const sourceClash=clash.screen(prior.placements,c.placements);if(!sourceClash.eligible){reject('positive nonmating source');continue;}
   accepted.push({pass,parts:rows.length,part:o.part,added:o.added,roots:o.roots,source:s,sourceClash});current=c;break;
  }
  if(current===prior)break;
 }
 if(current===start)return withheld('No source-qualified fully seated native stock contour group.',diagnostics);
 const finalRole=featureGuard.compareExact(current);if(!finalRole.eligible)return withheld('Final source-derived perspective role guard rejected continuation.',diagnostics);
 progress('Replaying retained connections and provisional build sequence…');
 const whole=clash.screen(base.placements,current.placements),a=await Access.review({id:'native-stock-contour-'+ids.parentHash.slice(0,16),placements:current.placements},progress);const summary={...ids,starting:start.placements.length,ending:current.placements.length,diagnostics,accepted,whole,featureGuardSearch:featureGuard.diagnostics(),finalRole,access:{status:a.report.status,residual:a.report.stats.residualParts,chapters:a.report.chapters.length},source:exact.compare(start,current),chapterCount:a.report.chapters.length,...flags};
 if(!whole.eligible||a.report.status!==Access.complete||a.report.stats.residualParts!==0||a.report.stats.removedParts!==current.placements.length||!a.chaptersLdr||!same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory)||a.placementHash!==H.hash(JSON.stringify(current.placements)))return withheld('Whole native source or provisional extraction gate failed.',diagnostics);
 const instructionEvidence=I.build(current,a,p,mesh),parentSourceViews=V.packViews(p.frames,R.createRasters(p,mesh,ground).raster(start.placements));
 return {schema,candidate:current,access:a,summary,instructionEvidence,parentSourceViews,...flags};
}

return Object.freeze({schema,flags,identity,validIdentity,canAttempt,groups,merge,run,gated,gain,stock});
});

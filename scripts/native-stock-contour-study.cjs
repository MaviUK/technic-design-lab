'use strict';
/* Reusable native one-seat bevel groups from free exterior sockets, using
 * only assigned source views. The independent cameras run after selection. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Mount=require('../car-wheel-mount'),FV=require('../car-fascia-visibility'),Shape=require('../car-shape-review'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Depth=require('../car-hull-surface-depth'),Broad=require('../car-selected-broad-shell'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},
same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eps=1e-6,LIMIT=480,normalKey=(p,n)=>p.map(v=>Math.round(v*1e5)).join('/')+'|'+n.join('/'),mirror=p=>[p[0],p[1],p[2]===0?0:-p[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,gain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
function groups(parent,pass){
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
 const out=[],seen=new Set();
 function seats(center,normal,along,count){
  const roots=[];for(let i=0;i<count;i++){const pos=center.map((v,j)=>v+i*along[j]),a=free.get(normalKey(pos,normal));if(!a||a.length!==1)return null;roots.push(a[0]);}return roots;
 }
 for(const a of free.values()){
  if(a.length!==1)continue;const r=a[0],t=r.t;
  for(const part of ['54200','3710'])for(const dir of dirs.filter(d=>Math.abs(dot(d,t.normal))<eps)){
   const count=part==='3710'?4:1,first=seats(t.center,t.normal,dir,count),second=seats(mirror(t.center),mirror(t.normal),mirror(dir),count);
   if(!first||!second)continue;
   const aa=first.map(q=>q.t.id).sort(),bb=second.map(q=>q.t.id).sort(),central=same(aa,bb);
   if(part==='54200'&&central&&!same(dir,mirror(dir)))continue;
   if(!central&&aa.some(id=>bb.includes(id)))continue;
   // Mirror/reversed strip duplicates share their complete stud set. Bevels
   // must retain their directional slope orientation in the identity.
   const key=part+'|'+[aa.join(','),bb.join(',')].sort().join('|')+(part==='54200'?'|'+[normalKey(t.center,dir),normalKey(mirror(t.center),mirror(dir))].sort().join('|'):'');
   if(seen.has(key))continue;seen.add(key);
   const tag='native-contour-'+parent.placements.length+'-'+pass+'-'+out.length,make=(id,group,along)=>{
    const t=group[0].t,normal=t.normal,position=t.center.map((v,j)=>v+(part==='3710'?.4*normal[j]:0));
    return {id,part,position,axis:cross(along,normal),along,colour_key:'unspecified'};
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
 const chosen=[];for(const part of ['54200','3710']){const binsFor=[...bins.entries()].filter(([k])=>k.startsWith(part+'/')).sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v);for(let index=0,count=0;count<720&&binsFor.some(b=>b.length>index);index++)for(const b of binsFor){if(b[index]&&count<720){chosen.push(b[index]);count++;}}}
 return chosen;
}
async function refine(parent,base,job,mesh){
 const p=N.prepare(job.target,job.source),ground=parent.mount.groundPlaneStuds,exact=Exact.create(p,mesh,ground),nominal=N.sourceEvaluator(p),depth=Depth.ranker(p,mesh,ground),roles=FV.create(parent,p,mesh),glass=Broad.makeGlassGuard(parent,p,mesh),clash=Clash.create(mesh),accepted=[],diagnostics=[],start=parent;
 A(C.validateAssembly(parent.placements).ok&&B.audit(parent.placements).complete&&B.verifyRoundTrip(parent.placements).unchanged&&same(parent.placements.slice(0,base.placements.length),base.placements));let current=parent;
 for(let pass=0;pass<4;pass++){
  const prior=current,old=C.validateAssembly(prior.placements),candidateGroups=groups(prior,pass),ranked=[],stats={pass,groups:candidateGroups.length,byStock:Object.fromEntries(['54200','3710'].map(id=>[id,candidateGroups.filter(o=>o.part===id).length])),ranked:0,rejected:{}};diagnostics.push(stats);const reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;
  for(const o of candidateGroups){
   if(!Mount.screenCladding(prior,o.added).ok){reject('reserved volume');continue;}
   const proxy=nominal.rankAdditions(prior,o.added);if(!proxy.eligible){reject('nominal envelope');continue;}
   const source=exact.rankAdditions(prior,o.added);if(!gated(source)||gain(source)<=0){reject('raw/outline source');continue;}
   const d=depth.rankAdditions(prior,o.added);if(!d.eligible){reject('estimated depth');continue;}ranked.push({o,source,d,proxy,g:gain(source)});
  }
  ranked.sort((a,b)=>b.g-a.g||b.d.gain-a.d.gain||a.o.added.length-b.o.added.length);stats.ranked=ranked.length;stats.rankedByStock=Object.fromEntries(['54200','3710'].map(id=>[id,ranked.filter(o=>o.o.part===id).length]));
  const full=ranked.filter(q=>ranked.filter(x=>x.o.part===q.o.part).indexOf(q)<48);
  for(const {o} of full){
   const rows=prior.placements.concat(o.added),v=C.validateAssembly(rows),mates=new Set(v.mates.map(m=>JSON.stringify(m)));
   if(!v.ok||v.components.length!==1||!old.mates.every(m=>mates.has(JSON.stringify(m)))||rows.length>C.MAX||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged){reject('nominal/native assembly');continue;}
   if(!o.added.every(p=>{const expected=o.roots.filter(r=>r.id===p.id),m=v.mates.filter(q=>q.host===p.id||q.shaft===p.id);return expected.length===(p.part==='3710'?4:1)&&m.length===expected.length&&expected.every(r=>m.some(q=>q.host===p.id&&q.type==='stud-clutch'&&q.shaft===r.host&&q.stud===r.stud));})){reject('exact stock seat roots');continue;}
   const c={...prior,placements:rows,validation:v,bom:C.billOfMaterials(rows),stockMicroBevel:{groups:[...(prior.stockMicroBevel?.groups??[]),{ids:o.added.map(p=>p.id),roots:o.roots}],physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false},s=exact.compare(prior,c),combined=exact.compare(start,c);
   if(!gated(s)||gain(s)<=0||!gated(combined)){reject('full raw/outline source');continue;}
   if(!nominal.compare(prior,c).eligible||!nominal.compare(start,c).eligible){reject('full nominal envelope');continue;}
   if(!depth.compare(start,c).eligible){reject('full estimated depth');continue;}
   if(!Accuracy.protectExterior(start,c,Skin)){reject('exterior protection');continue;}
   if(!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions)){reject('regional shape');continue;}
   if(!roles.compare(c).eligible||!glass(c).eligible){reject('protected glass/roles');continue;}
   const sourceClash=clash.screen(prior.placements,c.placements);if(!sourceClash.eligible){reject('positive nonmating source');continue;}
   accepted.push({pass,parts:rows.length,added:o.added,roots:o.roots,source:s,sourceClash});current=c;break;
  }
  if(current===prior)break;
 }
 if(current===start)return {candidate:null,diagnostics,accepted,reason:'No source-qualified native bevel or four-seat strip group',...flags};
 const whole=clash.screen(base.placements,current.placements),a=await Access.review({id:'stock-bevel-'+H.hash(JSON.stringify(parent.placements)).slice(0,16),placements:current.placements});const summary={diagnostics,accepted,whole,access:{status:a.report.status,residual:a.report.stats.residualParts,chapters:a.report.chapters.length},source:exact.compare(start,current),...flags};
 if(!whole.eligible||a.report.status!==Access.complete||a.report.stats.residualParts!==0||a.report.stats.removedParts!==current.placements.length||!a.chaptersLdr||!same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory)||a.placementHash!==H.hash(JSON.stringify(current.placements)))return {candidate:null,summary,reason:'Whole native source or provisional extraction gate',...flags};
 return {candidate:current,access:a,summary,...flags};
}
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}


(async()=>{
 const [roadDir,crestDir,crossDir,out]=process.argv.slice(2),read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A.equal(mesh.size,95);const road=read(roadDir,'foreground-job'),crest=read(crestDir,'selected-result'),crossJob=read(crossDir,'foreground-job'),cross=read(crossDir,'foreground-result');A.equal(crest.candidate.placements.length,625);A.equal(cross.candidate.placements.length,827);
 const reports=[];fs.mkdirSync(out,{recursive:true});
 for(const [name,job,prior] of [['roadster',road,crest],['crossover',crossJob,cross]]){
  const parent=prior.candidate;A(prior.access.report.stats.residualParts===0&&same(prior.access.placements,parent.placements)&&H.hash(JSON.stringify(parent.placements))===prior.access.placementHash);
  const r=await refine(parent,job.base,job,mesh),report={name,starting:parent.placements.length,proposed:r.candidate?.placements.length??null,reason:r.reason??null,diagnostics:r.summary?.diagnostics??r.diagnostics,source:r.summary?.source,access:r.summary?.access,independent:null,accepted:null,...flags};
  if(r.candidate){report.independent=independent(name,parent,r.candidate,mesh);if(report.independent.eligible){
   const dir=P.join(out,name);fs.mkdirSync(dir,{recursive:true});const source=job.source,model={profile:name,profiles:{side:source.side.profile,top:source.top.profile,endProfiles:{front:source.front.profile,rear:source.oppositeEnd.profile}},result:parent,target:job.target};
   fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify(model));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:r.candidate,incumbent:parent}));fs.writeFileSync(P.join(dir,'provisional-chapters.ldr'),r.access.chaptersLdr);fs.writeFileSync(P.join(dir,'result.json'),JSON.stringify(r));report.accepted=r.candidate.placements.length;
  }}
  reports.push(report);console.log('NATIVE_CONTOUR_STRIPS '+JSON.stringify(report));
 }
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify({reports,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});

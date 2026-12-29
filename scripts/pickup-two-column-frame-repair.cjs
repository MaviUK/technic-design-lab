'use strict';
/* Frozen four untraced original pickup photographs. Test alternative upper
 * support architecture without changing the mounted seed or claiming fit. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),root=P.resolve(__dirname,'..'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Support=require('../car-nominal-support-paths'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Fascia=require('../car-fascia'),Figure=require('../car-fascia-replacement'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Shape=require('../car-shape-review'),Repeat=require('../car-large-body-repeat');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,nonRegression:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),gain:rows.reduce((n,x)=>n+x.after-x.before,0)/rows.length,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}


// Replace only the four exact intersecting nominal frame supports. Existing
// exterior, mounted seed, and externally seated pins must remain unchanged.
// Two independent narrow liftarm towers keep their original root points.
const flags2={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,releaseEligible:false};
const pair=(a,b)=>[a,b].sort().join('/'),pt=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7);
const key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b)));
const raw=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});
function courseOptions(frame,placed,required,stationary,max=350){
 const lo=Math.min(...placed.ports.map(p=>p.center[0]))-1,hi=Math.max(...placed.ports.map(p=>p.center[0]))+1,minY=Math.min(...placed.ports.map(p=>p.center[1])),maxY=Math.max(...placed.ports.map(p=>p.center[1])),z=frame.position[2],cx=frame.position[0];
 if(required.some(q=>Math.abs(q.port.axis[1])!==1||q.port.center[2]!==z))return {options:[],atlas:[],reason:'unsupported source port orientation'};
 const requiredAt=y=>required.filter(q=>Math.abs(q.port.center[1]-y)<1e-7).map(q=>q.port.center[0]),outside=stationary.filter(p=>!p.rod).flatMap(p=>p.cells),rows=[],atlas=[];
 for(let y=minY;y<=maxY;y++){
  const must=requiredAt(y),opts=[],blocked={};for(const [part,len] of [['43857',2],['32523',3],['32316',5],['32524',7]])for(let x=lo;x+len-1<=hi;x++){
   const p=raw(frame.id+'-course-'+y,part,x,y,z),q=C.place(p),holes=q.ports.map(t=>t.center[0]);
   if(!must.every(a=>holes.includes(a)))continue;
   const hits=stationary.filter(a=>!a.rod&&q.cells.some(c=>a.cells.some(b=>C.cellOverlap(c,b)))).map(a=>a.id);if(hits.length){for(const h of hits)blocked[h]=(blocked[h]??0)+1;continue;}
   opts.push({p,holes,must});
  }
  opts.sort((a,b)=>a.holes.length-b.holes.length||Math.abs(a.holes.reduce((a,b)=>a+b,0)/a.holes.length-cx)-Math.abs(b.holes.reduce((a,b)=>a+b,0)/b.holes.length-cx));
  atlas.push({y,must,options:opts.map(q=>[q.p.part,q.p.position[0]]),blocked});if(!opts.length)return {options:[],atlas,reason:'no clear course'};rows.push(opts);
 }
 const options=[],visited={count:0},seen=new Set();function go(i,seq,pins,previousPins){
  if(options.length>=max||visited.count>=100000)return;visited.count++;
  if(i===rows.length){const k=JSON.stringify([seq.map(q=>[q.p.part,q.p.position]),pins.map(q=>q.position)]);if(!seen.has(k)){seen.add(k);options.push(seq.map(q=>q.p).concat(pins));}return;}
  for(const q of rows[i]){
   if(!i){go(i+1,[q],[],[]);continue;}
   const prev=seq.at(-1),holes=q.holes.filter(a=>prev.holes.includes(a)&&!q.must.includes(a)&&!prev.must.includes(a)&&!previousPins.includes(a)),pairs=[];
   for(let a=0;a<holes.length;a++)for(let b=a+1;b<holes.length;b++)if(Math.abs(holes[a]-holes[b])>=1)pairs.push([holes[a],holes[b]]);
   pairs.sort((a,b)=>Math.abs(b[0]-b[1])-Math.abs(a[0]-a[1]));
   for(const xs of pairs){const extra=xs.map((x,j)=>raw(frame.id+'-course-pin-'+i+'-'+j,'2780',x,q.p.position[1]-.5,z));go(i+1,seq.concat(q),pins.concat(extra),xs);}
  }
 }
 go(0,[],[],[]);return {options,atlas,visited:visited.count,reason:options.length?null:'no continuous two separated pin courses'};
}
// Preserve the original ten-port upper support. Instead substitute only the
// two unlabelled intersecting transverse shell panels with stock panels
// offering both exact existing pin seats, including position and axis.
const axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),plus=(a,b,k=1)=>a.map((x,i)=>Math.round((x+k*b[i])*1e6)/1e6||0),sameAxis=(a,b)=>Math.abs(dot(a,b))>1-1e-7;
function panelOptions(placements,id,meshes){
 const original=placements.find(p=>p.id===id),p=C.place(original),v=C.validateAssembly(placements),required=v.mates.filter(m=>m.host===id).map(m=>({mate:m,port:p.ports[m.port]})),stationary=placements.filter(p=>p.id!==id),solid=stationary.filter(p=>!C.place(p).rod).map(C.place),out=[],seen=new Set(),parts=['71709','15458','64782','11954'];
 for(const part of parts)for(const axis of axes)for(const along of axes){if(dot(axis,along)!==0||!meshes.has(part))continue;
  const raw={...original,part,position:[0,0,0],axis,along},b=C.place(raw),first=required[0]?.port;if(!first)continue;
  for(const t of b.ports.filter(t=>t.type===first.type&&Math.abs(t.depth-first.depth)<1e-7&&sameAxis(t.axis,first.axis))){
    const pos=plus(first.center,t.center,-1),option={...raw,position:pos},k=JSON.stringify(option);if(seen.has(k)||same(option,original))continue;seen.add(k);const q=C.place(option);
    if(required.some(s=>!q.ports.some(t=>t.type===s.port.type&&Math.abs(t.depth-s.port.depth)<1e-7&&pt(t.center,s.port.center)&&sameAxis(t.axis,s.port.axis))))continue;
    if(q.cells.some(c=>solid.some(a=>a.cells.some(d=>C.cellOverlap(c,d)))))continue;
    const after=C.validateAssembly(stationary.concat(option));if(!after.ok||after.components.length!==1)continue;
    const kept=v.mates.filter(m=>m.host!==id&&m.shaft!==id),now=new Set(after.mates.map(key)),matched=required.every(s=>after.mates.some(m=>m.shaft===s.mate.shaft&&m.host===id&&m.type===s.mate.type&&pt(q.ports[m.port].center,s.port.center)&&sameAxis(q.ports[m.port].axis,s.port.axis)));
    if(!matched||kept.some(m=>!now.has(key(m)))||after.mates.length!==v.mates.length||!B.audit([option]).complete)continue;
    const shape=q.cells.map(c=>[c.box.min,c.box.max]),mirror=q.cells.map(c=>[[c.box.min[0],c.box.min[1],-c.box.max[2]],[c.box.max[0],c.box.max[1],-c.box.min[2]]]);
    out.push({option,shape:shape.map(q=>JSON.stringify(q)).sort().join('|'),mirror:mirror.map(q=>JSON.stringify(q.map(a=>a.map(v=>v||0)))).sort().join('|'),distance:Math.hypot(...plus(pos,original.position,-1))});
  }
 }
 out.sort((a,b)=>a.distance-b.distance||a.option.part.localeCompare(b.option.part));return {required:required.map(s=>({shaft:s.mate.shaft,center:s.port.center,axis:s.port.axis})),options:out};
}
(async()=>{
 const [file,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(file)),original=job.incumbent,base=job.base.placements,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n))));A.equal(original.placements.length,457);A.equal(mesh.size,103);fs.mkdirSync(out,{recursive:true});
 const clash=Clash.create(mesh),fixed=N.prepare(job.target,job.source),exact=Exact.create(fixed,mesh,original.mount.groundPlaneStuds),roleguard=Figure.create(original,fixed,mesh),preview=FV.createEstimatedPreviewGuard(original,fixed,mesh),initial=clash.screen(base,original.placements),rows=[],replaced=[],report={rows,initial:initial.nonMatingPositiveSurfaceIntersections,...flags2};
 const allFrameIds=[...new Set(initial.nonMatingPositiveSurfaceIntersections.flatMap(q=>q.pair.split('/')).filter(id=>original.placements.find(p=>p.id===id)?.part==='64179'))];A.equal(allFrameIds.length,4);const frameIds=allFrameIds.filter(id=>id.includes('support-0-'));A.equal(frameIds.length,2);
 const protectedIds=new Set(base.map(p=>p.id));for(const q of [original.featureBodywork,original.fascia,original.cabinGlazing,original.endGlazing])for(const id of Object.keys(q?.appearance??{}))protectedIds.add(id);A(frameIds.every(id=>!protectedIds.has(id)));
 let current=original.placements.slice(),remaining=initial.nonMatingPositiveSurfaceIntersections;
 for(const id of frameIds){
  const old=C.validateAssembly(current),frame=current.find(p=>p.id===id),placed=C.place(frame),stationary=current.filter(p=>p.id!==id).map(C.place),required=old.mates.filter(m=>m.host===id).map(m=>({mate:m,port:placed.ports[m.port]})),originalPairs=remaining.filter(q=>q.pair.split('/').includes(id)),otherPairs=new Set(remaining.filter(q=>!q.pair.split('/').includes(id)).map(q=>q.pair)),courses=courseOptions(frame,placed,required,stationary),row={id,frame,required:required.map(q=>({shaft:q.mate.shaft,center:q.port.center,axis:q.port.axis})),courses:courses.options.length,atlas:courses.atlas,visited:courses.visited,reason:courses.reason,attempted:0,nominal:0,source:0,issues:{},selected:null};
  rows.push(row);console.log('PICKUP_COURSE_ATLAS '+JSON.stringify(row));let selected=null;
  for(const add of courses.options){
   if(row.attempted>=350||selected)break;row.attempted++;
   const next=current.filter(p=>p.id!==id).concat(add),v=C.validateAssembly(next);
   if(!v.ok){for(const x of v.issues)row.issues[x.code]=(row.issues[x.code]??0)+1;continue;}
   const addMap=new Map(add.map(p=>[p.id,C.place(p)])),oldOther=old.mates.filter(m=>m.host!==id&&m.shaft!==id),afterSet=new Set(v.mates.map(key)),restored=required.every(q=>v.mates.some(m=>m.shaft===q.mate.shaft&&m.type===q.mate.type&&addMap.has(m.host)&&pt(addMap.get(m.host).ports[m.port].center,q.port.center)));
   if(!restored||!oldOther.every(m=>afterSet.has(key(m)))){row.issues.retainedInterface=(row.issues.retainedInterface??0)+1;continue;}
   if(!B.audit(next).complete||!B.verifyRoundTrip(next).unchanged)continue;row.nominal++;
   const cl=clash.screen(base,next);if(cl.nonMatingPositiveSurfaceIntersections.some(q=>!otherPairs.has(q.pair))){row.firstSourceFailures??=cl.nonMatingPositiveSurfaceIntersections.filter(q=>!otherPairs.has(q.pair)).slice(0,8);continue;}
   row.source++;selected={next,add,cl};break;
  }
  if(!selected){console.log('PICKUP_COURSE_WITHHELD '+JSON.stringify(row));break;}
  remaining=selected.cl.nonMatingPositiveSurfaceIntersections;current=selected.next;replaced.push({id,newIds:selected.add.map(p=>p.id)});row.selected={added:selected.add,remaining:remaining.length,originalPairs:originalPairs.length};console.log('PICKUP_COURSE_SOURCE '+JSON.stringify(row));
 }
 const panelIds=[...new Set(remaining.flatMap(q=>q.pair.split('/')).filter(id=>current.find(p=>p.id===id)?.part==='15458'))].sort(),lowerComplete=replaced.length===2&&remaining.length===2;report.replaced=replaced;report.panelAlternatives={checked:0,sourceClean:0,sourceRejected:0,nominalRejected:0,closest:[]};
 if(lowerComplete&&panelIds.length===2&&panelIds.every(id=>!protectedIds.has(id))){
  const [a,b]=panelIds.map(id=>panelOptions(current,id,mesh));report.panelAlternatives.atlas=[{id:panelIds[0],required:a.required,count:a.options.length,options:a.options.slice(0,12).map(x=>x.option)},{id:panelIds[1],required:b.required,count:b.options.length,options:b.options.slice(0,12).map(x=>x.option)}];console.log('PICKUP_PANEL_ATLAS '+JSON.stringify(report.panelAlternatives.atlas));
  const pairs=a.options.flatMap(x=>b.options.filter(y=>x.option.part===y.option.part&&x.mirror===y.shape).map(y=>[x,y])).sort((a,b)=>a.reduce((n,x)=>n+x.distance,0)-b.reduce((n,x)=>n+x.distance,0)),old=C.validateAssembly(current),beforeOthers=old.mates.filter(m=>!panelIds.includes(m.host)&&!panelIds.includes(m.shaft)),ranked=[],oldBy=new Map(current.map(p=>[p.id,C.place(p)])),panelMates=old.mates.filter(m=>panelIds.includes(m.host)).map(m=>({m,port:oldBy.get(m.host).ports[m.port]}));report.panelAlternatives.mirrorPairs=pairs.length;
  for(const [a,b] of pairs.slice(0,160)){report.panelAlternatives.checked++;const next=current.map(p=>p.id===a.option.id?a.option:p.id===b.option.id?b.option:p),v=C.validateAssembly(next),set=new Set(v.mates.map(key));const newBy=new Map([a.option,b.option].map(p=>[p.id,C.place(p)]));if(!v.ok||v.components.length!==1||v.mates.length!==old.mates.length||!beforeOthers.every(m=>set.has(key(m)))||!panelMates.every(q=>v.mates.some(m=>m.host===q.m.host&&m.shaft===q.m.shaft&&m.type===q.m.type&&pt(newBy.get(m.host).ports[m.port].center,q.port.center)&&sameAxis(newBy.get(m.host).ports[m.port].axis,q.port.axis)))){report.panelAlternatives.nominalRejected++;continue;}
   const cl=clash.screen(base,next);if(!cl.eligible){report.panelAlternatives.closest.push({parts:[a.option,b.option],clashes:cl.nonMatingPositiveSurfaceIntersections});continue;}report.panelAlternatives.sourceClean++;
   const c={...original,placements:next,validation:v,bom:C.billOfMaterials(next)},e=exact.compare(original,c);
   if(!e.eligible||!e.foreground?.eligible||!roleguard.compare(c).eligible||!preview.full(c).eligible||!Accuracy.protectExterior(original,c,Skin)||!Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(c).regions)){report.panelAlternatives.sourceRejected++;continue;}
   ranked.push({next,options:[a.option,b.option],gain:e.gain??0});
  }
  ranked.sort((a,b)=>b.gain-a.gain);console.log('PICKUP_PANEL_RANK '+JSON.stringify({checked:report.panelAlternatives.checked,sourceClean:report.panelAlternatives.sourceClean,sourceRejected:report.panelAlternatives.sourceRejected,nominalRejected:report.panelAlternatives.nominalRejected,ranked:ranked.length,closest:report.panelAlternatives.closest.slice(0,3)}));
  for(const r of ranked.slice(0,8)){
   const check=await Access.review({id:'pickup-substituted-two-panel-sequence',placements:r.next},()=>{});if(check.report.stats.residualParts!==0||!check.chaptersLdr)continue;
   current=r.next;remaining=[];report.panelAlternatives.selected=r.options;break;
  }
 }
 const complete=lowerComplete&&!!report.panelAlternatives.selected&&remaining.length===0;report.remaining=remaining;
 if(complete){
  const v=C.validateAssembly(current),candidate={...original,placements:current,validation:v,bom:C.billOfMaterials(current)},sources=exact.compare(original,candidate),roles=roleguard.compare(candidate),front=preview.full(candidate),regions=Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(candidate).regions),exterior=Accuracy.protectExterior(original,candidate,Skin);
  const roots=base.map(p=>p.id),retained=new Set(current.map(p=>p.id)),targets=Support.graph(original.placements,roots).targets.filter(id=>retained.has(id)),support=Support.compare(Support.graph(original.placements,roots,targets),Support.graph(current,roots,targets));
  A(original.placements.filter(p=>!frameIds.includes(p.id)&&!panelIds.includes(p.id)).every(p=>current.some(q=>same(p,q))));A(current.filter(p=>protectedIds.has(p.id)).every(p=>original.placements.some(q=>same(p,q))));A(Accuracy.preservesSeed(job.base,candidate));
  const access=await Access.review({id:'pickup-exact-two-lower-courses-and-shell-substitution',placements:current},()=>{}),accessOK=access.report.status===Access.complete&&access.report.stats.residualParts===0&&!!access.chaptersLdr;
  const sourceEligible=sources.eligible&&sources.foreground?.eligible&&sources.guardedViews===4&&roles.eligible&&front.eligible&&regions&&exterior&&support.nonRegression&&accessOK;
  const holdout=sourceEligible?independent('pickup',original,candidate,mesh):null;
  report.final={parts:current.length,source:sources.views,foreground:sources.foreground?.views,roles:roles.eligible,preview:front.eligible,regions,exterior,support:support.nonRegression,access:{status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length},sourceEligible,holdout,eligible:sourceEligible&&!!holdout?.nonRegression};
  fs.writeFileSync(P.join(out,'candidate.json'),JSON.stringify({candidate,access,report,...flags2}));
 }
 fs.writeFileSync(P.join(out,'study.json'),JSON.stringify(report));console.log('PICKUP_PANEL_REPAIR_RESULT '+JSON.stringify({replaced:replaced.length,remaining:remaining.length,panels:{checked:report.panelAlternatives.checked,sourceClean:report.panelAlternatives.sourceClean,sourceRejected:report.panelAlternatives.sourceRejected,selected:report.panelAlternatives.selected},final:report.final,eligible:!!report.final?.eligible,...flags2}));
})().catch(e=>{console.error(e);process.exitCode=1;});

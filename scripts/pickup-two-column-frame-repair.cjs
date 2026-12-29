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
function towerOptions(frame,placed,required,stationary,side,max=20){
 const minX=Math.min(...placed.ports.map(p=>p.center[0])),maxX=Math.max(...placed.ports.map(p=>p.center[0])),minY=Math.min(...placed.ports.map(p=>p.center[1])),maxY=Math.max(...placed.ports.map(p=>p.center[1])),cx=frame.position[0],z=frame.position[2];
 const lo=side<0?minX:cx+1,hi=side<0?cx-1:maxX,rows=[];
 const requiredAt=y=>required.filter(q=>q.port.center[1]===y&&q.port.center[0]>=lo&&q.port.center[0]<=hi).map(q=>q.port.center[0]);
 const outside=stationary.filter(p=>!p.rod).flatMap(p=>p.cells);
 if(required.some(q=>q.port.center[0]===cx||Math.abs(q.port.axis[1])!==1||q.port.center[2]!==z))return [];
 for(let y=minY;y<=maxY;y++){
  const must=requiredAt(y),opts=[];
  for(const [part,len] of [['32523',3],['43857',2]])for(let start=lo;start+len-1<=hi;start++){
   const p=raw(frame.id+'-tower-'+side+'-'+y,part,start,y,z),q=C.place(p),holes=q.ports.map(t=>t.center[0]);
   if(!must.every(n=>holes.includes(n))||q.cells.some(a=>outside.some(b=>C.cellOverlap(a,b))))continue;
   opts.push({p,holes,must});
  }
  if(!opts.length)return [];rows.push(opts);
 }
 const choices=[],seen=new Set();
 function go(i,sequence,pins,prevX){
  if(choices.length>=max)return;
  if(i===rows.length){const k=JSON.stringify([sequence.map(q=>q.p.part+':'+q.p.position[0]),pins.map(p=>p.position[0])]);if(!seen.has(k)){seen.add(k);choices.push(sequence.map(q=>q.p).concat(pins));}return;}
  for(const q of rows[i]){
   if(!i){go(i+1,[q],[],null);continue;}
   const prev=sequence.at(-1),available=q.holes.filter(a=>prev.holes.includes(a)&&!q.must.includes(a)&&!prev.must.includes(a)&&a!==prevX);
   for(const x of available){const pin=raw(frame.id+'-tower-pin-'+side+'-'+i,'2780',x,q.p.position[1]-.5,z);go(i+1,sequence.concat(q),pins.concat(pin),x);}
  }
 }
 // Each column must preserve a separate existing root at its lower AND
 // upper boundary; no new unattached or one-ended tower is allowed.
 if(!requiredAt(minY).length||!requiredAt(maxY).length)return [];
 go(0,[],[],null);return choices;
}
(async()=>{
 const [file,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(file)),original=job.incumbent,base=job.base.placements,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n))));A.equal(original.placements.length,457);A.equal(mesh.size,103);fs.mkdirSync(out,{recursive:true});
 const clash=Clash.create(mesh),fixed=N.prepare(job.target,job.source),exact=Exact.create(fixed,mesh,original.mount.groundPlaneStuds),roleguard=Figure.create(original,fixed,mesh),preview=FV.createEstimatedPreviewGuard(original,fixed,mesh),initial=clash.screen(base,original.placements),rows=[],replaced=[],report={rows,initial:initial.nonMatingPositiveSurfaceIntersections,...flags2};
 const frameIds=[...new Set(initial.nonMatingPositiveSurfaceIntersections.flatMap(q=>q.pair.split('/')).filter(id=>original.placements.find(p=>p.id===id)?.part==='64179'))];A.equal(frameIds.length,4);
 const protectedIds=new Set(base.map(p=>p.id));for(const q of [original.featureBodywork,original.fascia,original.cabinGlazing,original.endGlazing])for(const id of Object.keys(q?.appearance??{}))protectedIds.add(id);A(frameIds.every(id=>!protectedIds.has(id)));
 let current=original.placements.slice(),remaining=initial.nonMatingPositiveSurfaceIntersections;
 for(const id of frameIds){
  const old=C.validateAssembly(current),frame=current.find(p=>p.id===id),placed=C.place(frame),stationary=current.filter(p=>p.id!==id).map(C.place),required=old.mates.filter(m=>m.host===id).map(m=>({mate:m,port:placed.ports[m.port]})),originalPairs=remaining.filter(q=>q.pair.split('/').includes(id)),otherPairs=new Set(remaining.filter(q=>!q.pair.split('/').includes(id)).map(q=>q.pair)),left=towerOptions(frame,placed,required,stationary,-1),right=towerOptions(frame,placed,required,stationary,1),row={id,frame,required:required.map(q=>({shaft:q.mate.shaft,center:q.port.center,axis:q.port.axis})),left:left.length,right:right.length,attempted:0,nominal:0,source:0,issues:{},selected:null};
  rows.push(row);console.log('PICKUP_TOWER_ATLAS '+JSON.stringify(row));let selected=null;
  for(const a of left){for(const b of right){
   if(row.attempted>=200||selected)break;row.attempted++;
   const add=a.concat(b),next=current.filter(p=>p.id!==id).concat(add),v=C.validateAssembly(next);
   if(!v.ok){for(const x of v.issues)row.issues[x.code]=(row.issues[x.code]??0)+1;continue;}
   const addMap=new Map(add.map(p=>[p.id,C.place(p)])),oldOther=old.mates.filter(m=>m.host!==id&&m.shaft!==id),afterSet=new Set(v.mates.map(key)),restored=required.every(q=>v.mates.some(m=>m.shaft===q.mate.shaft&&m.type===q.mate.type&&addMap.has(m.host)&&pt(addMap.get(m.host).ports[m.port].center,q.port.center)));
   if(!restored||!oldOther.every(m=>afterSet.has(key(m)))){row.issues.retainedInterface=(row.issues.retainedInterface??0)+1;continue;}
   if(!B.audit(next).complete||!B.verifyRoundTrip(next).unchanged)continue;row.nominal++;
   const cl=clash.screen(base,next);if(cl.nonMatingPositiveSurfaceIntersections.some(q=>!otherPairs.has(q.pair))){row.firstSourceFailures??=cl.nonMatingPositiveSurfaceIntersections.filter(q=>!otherPairs.has(q.pair)).slice(0,8);continue;}
   row.source++;selected={next,add,cl};break;
  }if(selected||row.attempted>=200)break;}
  if(!selected){console.log('PICKUP_TOWER_WITHHELD '+JSON.stringify(row));break;}
  remaining=selected.cl.nonMatingPositiveSurfaceIntersections;current=selected.next;replaced.push({id,newIds:selected.add.map(p=>p.id)});row.selected={added:selected.add,remaining:remaining.length,originalPairs:originalPairs.length};console.log('PICKUP_TOWER_SOURCE '+JSON.stringify(row));
 }
 const complete=replaced.length===4&&remaining.length===0;report.replaced=replaced;report.remaining=remaining;
 if(complete){
  const v=C.validateAssembly(current),candidate={...original,placements:current,validation:v,bom:C.billOfMaterials(current)},sources=exact.compare(original,candidate),roles=roleguard.compare(candidate),front=preview.full(candidate),regions=Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(candidate).regions),exterior=Accuracy.protectExterior(original,candidate,Skin);
  const roots=base.map(p=>p.id),retained=new Set(current.map(p=>p.id)),targets=Support.graph(original.placements,roots).targets.filter(id=>retained.has(id)),support=Support.compare(Support.graph(original.placements,roots,targets),Support.graph(current,roots,targets));
  A(original.placements.filter(p=>!frameIds.includes(p.id)).every(p=>current.some(q=>same(p,q))));A(current.filter(p=>protectedIds.has(p.id)).every(p=>original.placements.some(q=>same(p,q))));A(Accuracy.preservesSeed(job.base,candidate));
  const access=await Access.review({id:'pickup-exact-retained-two-column-frame-study',placements:current},()=>{}),accessOK=access.report.status===Access.complete&&access.report.stats.residualParts===0&&!!access.chaptersLdr;
  const sourceEligible=sources.eligible&&sources.foreground?.eligible&&sources.guardedViews===4&&roles.eligible&&front.eligible&&regions&&exterior&&support.nonRegression&&accessOK;
  const holdout=sourceEligible?independent('pickup',original,candidate,mesh):null;
  report.final={parts:current.length,source:sources.views,foreground:sources.foreground?.views,roles:roles.eligible,preview:front.eligible,regions,exterior,support:support.nonRegression,access:{status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length},sourceEligible,holdout,eligible:sourceEligible&&!!holdout?.nonRegression};
  fs.writeFileSync(P.join(out,'candidate.json'),JSON.stringify({candidate,access,report,...flags2}));
 }
 fs.writeFileSync(P.join(out,'study.json'),JSON.stringify(report));console.log('PICKUP_TOWER_RESULT '+JSON.stringify({replaced:replaced.length,remaining:remaining.length,final:report.final,eligible:!!report.final?.eligible,...flags2}));
})().catch(e=>{console.error(e);process.exitCode=1;});

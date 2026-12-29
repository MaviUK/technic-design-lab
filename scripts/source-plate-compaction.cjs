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
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleBefore:p.roles,roleAfter:q.roles,roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,nonRegression:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),gain:rows.reduce((n,x)=>n+x.after-x.before,0)/rows.length,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}



const Parts=require('../parts'),H=require('../car-access-sha256'),D=require('../car-hull-surface-depth');
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),vec=(a,b,k=1)=>a.map((v,i)=>Math.round((v+k*b[i])*1e6)/1e6||0),coord=a=>a.map(v=>Math.round(v*1e6)).join(','),samePoint=(a,b)=>coord(a)===coord(b),neg=a=>a.map(x=>-x||0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],cn=m=>JSON.stringify(m);
const stdKey=(m,ids)=>{const shaft=ids.has(m.shaft)?ids.get(m.shaft):m.shaft,host=ids.has(m.host)?ids.get(m.host):m.host;if(m.type==='stud-clutch')return cn([m.type,shaft,host,m.center]);return cn(Object.entries({...m,shaft,host}).sort(([a],[b])=>a.localeCompare(b)));};
function sameMates(a,b,mapping){const desired=a.map(m=>stdKey(m,mapping)).sort(),actual=b.map(m=>stdKey(m,new Map())).sort();return same(desired,actual);}
function candidates(layout,protectedIds,mesh,serial){
 const stock=Object.values(Parts.byId).filter(p=>p.kind==='plate'&&p.geometryStatus==='nominal'&&mesh.has(p.id)),raw=layout.placements,plates=raw.filter(p=>!protectedIds.has(p.id)&&C.place(p).def.kind==='plate'&&Skin.isBodyPaint(layout,C.place(p))&&role(layout,p)==='paint').map(p=>({raw:p,placed:C.place(p)})),groups=new Map(),rows=[],seen=new Set();
 for(const p of plates){const s=p.placed.sockets[0],n=s.normal,k=coord(n)+'|'+Math.round(dot(s.center,n)*1e6)+'|'+p.raw.colour_key;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}
 for(const g of groups.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
  const a=g[i],b=g[j],sockets=a.placed.sockets.concat(b.placed.sockets),set=new Set(sockets.map(q=>coord(q.center))),n=sockets[0].normal;
  if(set.size!==sockets.length)continue;
  const expectedStuds=new Set(a.placed.studs.concat(b.placed.studs).map(q=>coord(q.center)));
  for(const [along,axis] of [[a.placed.along,a.placed.axis],[a.placed.axis,neg(a.placed.along)]]){
   if(!samePoint(cross(axis,along),n))continue;
   const aa=sockets.map(q=>dot(q.center,along)),bb=sockets.map(q=>dot(q.center,axis)),minA=Math.min(...aa),minB=Math.min(...bb),len=Math.round(Math.max(...aa)-minA)+1,w=Math.round(Math.max(...bb)-minB)+1;if(len*w!==sockets.length)continue;
   const t=sockets.find(q=>Math.abs(dot(q.center,along)-minA)<1e-7&&Math.abs(dot(q.center,axis)-minB)<1e-7);if(!t)continue;
   for(const def of stock.filter(p=>p.length===len&&p.width===w)){
    const id='stock-compaction-'+serial+'-'+rows.length,raw={id,part:def.id,position:vec(t.center,n,.4),axis,along,colour_key:a.raw.colour_key},q=C.place(raw),k=[a.raw.id,b.raw.id,def.id,coord(raw.position),coord(raw.axis),coord(raw.along)].join('|');
    if(seen.has(k)||q.sockets.length!==set.size||q.sockets.some(p=>!set.has(coord(p.center)))||q.studs.length!==expectedStuds.size||q.studs.some(p=>!expectedStuds.has(coord(p.center))))continue;
    seen.add(k);rows.push({removed:[a.raw.id,b.raw.id],oldParts:[a.raw.part,b.raw.part],replacement:raw,samples:set.size,normal:n});
   }
  }
 }
 rows.sort((a,b)=>b.samples-a.samples||a.removed.join('|').localeCompare(b.removed.join('|'))||a.replacement.part.localeCompare(b.replacement.part));
 return {rows,plates:plates.length,planeGroups:groups.size};
}
(async()=>{
 const [dir,out]=process.argv.slice(2),actual=JSON.parse(fs.readFileSync(P.join(dir,'actual-browser-baseline.json'))),prior=JSON.parse(fs.readFileSync(P.join(dir,'result.json'))),original=prior.candidate,base=actual.base.placements,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n))));A.equal(mesh.size,103);A.equal(original.placements.length,1000);A(same(prior.access.placements,original.placements)&&prior.access.report.stats.residualParts===0&&H.hash(JSON.stringify(original.placements))===prior.access.placementHash);A(same(original.placements.slice(0,actual.incumbent.placements.length),actual.incumbent.placements));fs.mkdirSync(out,{recursive:true});
 const protectedIds=new Set(actual.incumbent.placements.map(p=>p.id));for(const q of [original.featureBodywork,original.fascia,original.cabinGlazing,original.endGlazing]){for(const id of Object.keys(q?.appearance??{}))protectedIds.add(id);for(const g of q?.groups??[])for(const id of g.partIds??[])protectedIds.add(id);}
 for(const id of original.researchWindowInsert?.skinIds??[])protectedIds.add(id);
 const originalRoots=base.map(p=>p.id),prep=N.prepare(actual.target,actual.source),exact=Exact.create(prep,mesh,original.mount.groundPlaneStuds),depth=D.ranker(prep,mesh,original.mount.groundPlaneStuds),clash=Clash.create(mesh),rows=[],accepted=[],rejections={};let current=original,access=prior.access;
 const no=k=>rejections[k]=(rejections[k]??0)+1;
 for(let i=0;i<5;i++){
  const v=C.validateAssembly(current.placements),list=candidates(current,protectedIds,mesh,i),r={round:i,eligiblePlates:list.plates,planeGroups:list.planeGroups,geometricOptions:list.rows.length,attempts:0};rows.push(r);console.log('STOCK_COMPACTION_ATLAS '+JSON.stringify({...r,examples:list.rows.slice(0,4)}));let won=false;
  const f=FV.create(current,prep,mesh,{protectEstimated:true});
  for(const o of list.rows.slice(0,70)){
   r.attempts++;const removed=new Set(o.removed),placements=current.placements.filter(p=>!removed.has(p.id)).concat(o.replacement),mapping=new Map(o.removed.map(id=>[id,o.replacement.id])),validation=C.validateAssembly(placements);
   if(!validation.ok||validation.components.length!==1||!sameMates(v.mates,validation.mates,mapping)){no('exact original attachment centres');continue;}
   if(!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged){no('native CAD identity');continue;}
   const neighbours=new Set(validation.mates.filter(m=>m.shaft===o.replacement.id||m.host===o.replacement.id).map(m=>m.shaft===o.replacement.id?m.host:m.shaft));
   if(neighbours.size<2){no('separate retained anchors');continue;}
   // Research-only metadata: no public stage records are rewritten. The
   // candidate remains withheld until full group references are migrated.
   const candidate={...current,placements,validation,bom:C.billOfMaterials(placements),retainedContourPaint:{...current.retainedContourPaint,[o.replacement.id]:'body'},researchCompaction:{changes:accepted.concat([o]),unmigratedHistoricalGroupRecords:true,physicalFitCertified:false,releaseEligible:false}};
   const targets=Support.graph(current.placements,originalRoots).targets.filter(id=>!removed.has(id)),beforeGraph=Support.graph(current.placements,originalRoots,targets),afterGraph=Support.graph(placements,originalRoots,targets),risk=Support.compare(beforeGraph,afterGraph),newTarget=Support.graph(placements,originalRoots,[o.replacement.id]).summary;
   if(!risk.nonRegression||newTarget.vulnerablePartTargets.length||newTarget.vulnerableMateTargets.length){no('retained or replacement support cuts');continue;}
   if(!Accuracy.protectExterior(current,candidate,Skin)||!Shape.preservesRegions(Shape.regionalReview(current).regions,Shape.regionalReview(candidate).regions)||!f.compare(candidate,o.removed).eligible){no('retained exterior and source roles');continue;}
   const src=exact.compare(current,candidate),dep=depth.compare(current,candidate);if(!src.eligible||!src.foreground?.eligible||src.foreground.guardedViews!==4||!dep.eligible){no('observed geometry or estimated depth');continue;}
   if(!clash.screen(base,placements).eligible){no('exact native closed-source intersections');continue;}
   const a=await Access.review({id:'stock-compaction-'+i,placements},()=>{});if(a.report.stats.residualParts!==0||!a.chaptersLdr){no('provisional rigid sequence');continue;}
   accepted.push(o);r.accepted={...o,retainedTargetCount:targets.length,source:src.foreground.views,chapters:a.report.chapters.length};console.log('STOCK_COMPACTION_SOURCE '+JSON.stringify(r.accepted));current=candidate;access=a;won=true;break;
  }
  if(!won)break;
 }
 // Independent geometry and role evidence is scored only after the
 // selected candidates are fixed. A regression withholds the whole study.
 const holdout=independent('crossover',original,current,mesh),eligible=accepted.length>0&&holdout.nonRegression;
 const report={starting:1000,ending:current.placements.length,accepted,rows,rejections,eligible,holdout,physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false};
 fs.writeFileSync(P.join(out,'stock-compaction-report.json'),JSON.stringify(report));if(accepted.length)fs.writeFileSync(P.join(out,'stock-compaction-candidate.json'),JSON.stringify({candidate:current,access,report}));
 console.log('STOCK_COMPACTION_RESULT '+JSON.stringify({starting:report.starting,ending:report.ending,accepted:accepted.length,rejections,eligible,holdout:holdout.rows.map(q=>({...q,roleBefore:q.roleBefore.filter((r,i)=>!same(r,q.roleAfter[i])),roleAfter:q.roleAfter.filter((r,i)=>!same(r,q.roleBefore[i]))})),physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});

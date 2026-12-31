/* Recover one specific generated front crossbar topology using source-selected
 * mirrored stationary relays. Each side uses two distinct retained full-depth
 * root seats, never an unsupported rotating panel. Unseen views are estimates. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-candidate-access","car-nine-view-evaluation","car-exact-source-evaluator","cad-frame-replacement-clash","car-nominal-support-paths","car-fascia-visibility","car-shape-review","car-accuracy","car-exterior-skin","car-provisional-single-photo-native-panels","car-direct-instruction-evidence","car-fixed-view-visuals","cad-native-raster","car-access-sha256"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCandidateAccess,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFrameReplacementClash,root.TechnicNominalSupportPaths,root.TechnicFasciaVisibility,root.TechnicCarShapeReview,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicProvisionalSinglePhotoNativePanels,root.TechnicDirectInstructionEvidence,root.TechnicFixedViewVisuals,root.TechnicCADNativeRaster,root.TechnicAccessSHA256]));if(l)module.exports=api;else root.TechnicOnePhotoFrontRelay=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Access,N,Exact,Clash,S,FV,Shape,Accuracy,Skin,Select,I,V,R,H){'use strict';
const schema='technic-one-photo-front-relay-v1',flags={...Select.flags},hash=x=>H.hash(JSON.stringify(x)),unique=a=>new Set(a).size===a.length;
const key=p=>p.map(x=>Math.round(x*1e6)).join('/'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),raw=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),mir=p=>[p[0],p[1],-p[2]||0],stock=[[2,'43857'],[3,'32523'],[5,'32316'],[7,'32524'],[9,'40490'],[11,'32525'],[13,'41239']];
function identify(job,p=job?.parent??job?.incumbent){
 try{if(!Select.canAttempt(job,p)||p.researchFrontRelay||p.mechanicalResearch?.architecture||p.researchSteering)return null;
 const prior=C.validateAssembly(p.placements),by=new Map(p.placements.map(q=>[q.id,q])),role=p.endBodywork?.roles?.find(r=>r.role==='front'&&r.supportedByCrossbar===true),face=role&&by.get(role.partId),baseIds=new Set(job.base.placements.map(q=>q.id));if(!prior.ok||!face||!B.audit(p.placements).complete||!B.verifyRoundTrip(p.placements).unchanged)return null;
 const faceMates=prior.mates.filter(m=>m.host===face.id);if(faceMates.length!==2||faceMates.some(m=>m.type!=='pin-joint'||by.get(m.shaft)?.part!=='2780'))return null;
 const other=faceMates.map(m=>prior.mates.filter(q=>q.shaft===m.shaft&&q.host!==face.id));if(other.some(a=>a.length!==1)||other[0][0].host!==other[1][0].host)return null;
 const bar=by.get(other[0][0].host);if(!bar||C.place(bar).def.kind!=='beam'||!p.endBodywork.partIds.includes(bar.id))return null;
 const supportMates=prior.mates.filter(m=>m.host===bar.id);
 if(supportMates.length!==4||supportMates.some(m=>m.type!=='pin-joint'||by.get(m.shaft)?.part!=='2780'))return null;
 const pins=supportMates.map(m=>m.shaft),removed=new Set([bar.id,...pins]);
 if(removed.size!==5||[...removed].some(id=>baseIds.has(id)||!p.endBodywork.partIds.includes(id))||pins.some(id=>prior.mates.filter(m=>m.shaft===id).length!==2)||prior.mates.some(m=>removed.has(m.host)&&!removed.has(m.shaft)))return null;
 const retained=p.placements.filter(q=>!removed.has(q.id)),oldMates=prior.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)),used=new Set(oldMates.map(m=>m.host+':'+m.port)),solid=retained.map(C.place).flatMap(q=>q.cells),free=new Map();
 for(const q of retained.map(C.place))for(const t of q.ports)if(t.type==='round'&&t.depth===1&&!used.has(t.id)&&q.id!==face.id){const k=key(t.center)+'|'+t.axis.findIndex(v=>Math.abs(v)===1),l=free.get(k)??[];l.push(t);free.set(k,l);}
 return {face:C.place(face),bar:bar.id,p,prior,removed,retained,oldMates,solid,free};
 }catch{return null;}
}
function options(ctx,route){
 const {p,face,retained,solid,free}=ctx,dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],add=(a,b,n=1)=>a.map((v,i)=>v+n*b[i]),axis=a=>a.findIndex(v=>Math.abs(v)===1),lookup=(center,normal)=>free.get(key(center)+'|'+axis(normal)),options=[];
 if(route==="broad"){
 let serial=0;for(const f of face.ports.filter(t=>t.type==='round'&&t.depth===1&&t.center[2]<0)){
 const f2=face.ports.find(t=>t.type===f.type&&t.depth===f.depth&&key(t.center)===key(mir(f.center))&&axis(t.axis)===axis(mir(f.axis)));if(!f2)continue;
 for(const n of dirs.filter(n=>axis(n)===axis(f.axis)))for(const [len,part] of stock)for(const along of dirs.filter(t=>axis(t)!==axis(n)&&t.some(v=>v===1)))for(let i=0;i<len;i++){
  const target=add(f.center,n),at=add(target,along,-i),a=raw('relay-left-'+serial++,part,at,n,along),g=C.place(a);if(g.cells.some(c=>c.box.max[2]>.000001||solid.some(s=>C.cellOverlap(c,s))))continue;
  const b={...a,id:a.id.replace('left','right'),position:mir(a.position),axis:mir(a.axis),along:mir(a.along)},h=C.place(b);if(h.cells.some(c=>solid.some(s=>C.cellOverlap(c,s)))||g.cells.some(c=>h.cells.some(d=>C.cellOverlap(c,d))))continue;
  const roots=g.ports.flatMap(t=>{if(key(t.center)===key(target))return [];return [-1,1].flatMap(sign=>{const v=add(t.center,n,sign),l=lookup(v,n);if(l?.length!==1||v[2]>0)return [];return [{port:t,root:l[0],pin:raw('research-root','2780',add(t.center,n,sign*.5),n,along)}];});});
  for(let k=0;k<roots.length;k++)for(let l=-1;l<roots.length;l++){if(l>=0&&l<=k)continue;const seats=l<0?[roots[k]]:[roots[k],roots[l]];if(new Set(seats.map(s=>s.root.id)).size!==seats.length||new Set(seats.map(s=>s.port.id)).size!==seats.length)continue;
   const right=seats.map(s=>{const o=lookup(mir(s.root.center),mir(n));return o?.length===1?o[0]:null;});if(right.some(t=>!t))continue;
   const suffix=serial++,pins=seats.flatMap((s,i)=>[{...s.pin,id:'relay-pin-left-'+suffix+'-'+i},{...s.pin,id:'relay-pin-right-'+suffix+'-'+i,position:mir(s.pin.position),axis:mir(s.pin.axis),along:mir(s.pin.along)}]),facePins=[raw('relay-face-left-'+suffix,'2780',add(f.center,n,.5),n,along),raw('relay-face-right-'+suffix,'2780',add(f2.center,mir(n),.5),mir(n),mir(along))],added=[a,b,...pins,...facePins],rows=retained.concat(added);
   options.push({part,len,added,rows,rootCount:seats.length,roots:seats.map(s=>s.root.id).concat(right.map(s=>s.id)),distance:Math.abs(a.position[0]-f.center[0]),left:a.position,along,facePorts:[f.id,f2.id],sourcePins:seats.map(s=>s.pin.position)});
  }
 }}

 options.sort((a,b)=>b.rootCount-a.rootCount||a.len-b.len||a.distance-b.distance);
 }else if(route==="stack"){
 let serial=0;
 const xLimit=p.dimensions.lengthStuds;
 const xs=(start,len)=>Array.from({length:len},(_,i)=>start+i),pairs=a=>a.flatMap((x,i)=>a.slice(i+1).filter(y=>y-x>=2).map(y=>[x,y]));
 for(const f of face.ports.filter(t=>t.type==='round'&&t.depth===1&&t.center[2]<0&&t.axis[1]===1)){
  const [fx,fy,fz]=f.center,f2=face.ports.find(t=>t.type==='round'&&t.depth===1&&key(t.center)===key(mir(f.center))&&t.axis[1]===1);if(!f2)continue;
  for(const sign of [1,-1])for(let depth=2;depth<=3;depth++){
   const ry=fy+sign*(depth+1),rootRows=[...free.values()].filter(l=>l.length===1&&l[0].axis[1]!==0&&l[0].center[1]===ry&&l[0].center[2]===fz&&Math.abs(l[0].center[0]-fx)<=8).map(l=>l[0]).sort((a,b)=>a.center[0]-b.center[0]);
   for(let i=0;i<rootRows.length;i++)for(let j=i+1;j<rootRows.length;j++){
    const roots=[rootRows[i],rootRows[j]],rootXs=roots.map(q=>q.center[0]),rightRoots=roots.map(q=>lookup(mir(q.center),[0,1,0])?.[0]);if(rightRoots.some(q=>!q)||rootXs[1]-rootXs[0]<2)continue;
    for(const [len,part] of stock.filter(q=>q[0]>=5))for(let start=Math.max(0,Math.max(fx,...rootXs)-len+1);start<=Math.min(fx,...rootXs)&&start+len-1<=xLimit;start++){
     const ys=Array.from({length:depth},(_,k)=>fy+sign*(k+1)),positions=xs(start,len),left=ys.map((y,k)=>raw('stack-left-'+serial+'-'+k,part,[start,y,fz],[0,1,0],[1,0,0])),right=left.map(q=>({...q,id:q.id.replace('left','right'),position:mir(q.position)})),all=left.concat(right),geoms=all.map(C.place);if(geoms.some(g=>g.cells.some(c=>solid.some(t=>C.cellOverlap(c,t)))))continue;
     const choices=[];
     function next(level,previous,acc){if(level===0){if(previous.includes(fx))return;choices.push(acc);return;}for(const pair of pairs(positions.filter(x=>!previous.includes(x)))){if(level===1&&pair.includes(fx))continue;next(level-1,pair,acc.concat([pair]));if(choices.length>=24)return;}}
     next(depth-1,rootXs,[]);
     for(const chain of choices){const id=serial++,added=all.map(q=>({...q,id:q.id+'-'+id})),pins=[],makePair=(row,y,label)=>row.forEach((x,i)=>{pins.push(raw('stack-pin-left-'+id+'-'+label+'-'+i,'2780',[x,y,fz]),raw('stack-pin-right-'+id+'-'+label+'-'+i,'2780',[x,y,-fz]));});makePair(rootXs,ry-sign*.5,'root');chain.forEach((row,k)=>makePair(row,ry-sign*(k+1.5),'junction-'+k));makePair([fx],fy+sign*.5,'face');added.push(...pins);const rows=retained.concat(added);options.push({part,len,added,rows,rootCount:2,roots:roots.concat(rightRoots).map(q=>q.id),distance:Math.abs(start-fx),left:left[0].position,along:[1,0,0],facePorts:[f.id,f2.id],sourcePins:chain,depth});}
    }
   }
  }
 }

 options.sort((a,b)=>a.depth-b.depth||a.len-b.len||a.distance-b.distance);
 }else throw Error("Unknown front relay route");
 return options.filter(o=>o.rootCount===2&&unique(o.roots)&&o.roots.length===4).slice(0,route==="broad"?300:480);
}
function build(job,ctx,o,route){
 const {p,face,removed,retained,oldMates}=ctx,rows=retained.concat(o.added),v=C.validateAssembly(rows),mates=new Set(v.mates.map(m=>JSON.stringify(m))),oldIds=new Set(retained.map(q=>q.id)),ids=new Set(o.added.map(q=>q.id));
 if(rows.length>C.MAX||ids.size!==o.added.length||[...ids].some(x=>oldIds.has(x))||!v.ok||v.components.length!==1||!oldMates.every(m=>mates.has(JSON.stringify(m)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)return null;
 const newMates=v.mates.filter(m=>ids.has(m.shaft)||ids.has(m.host)),faceMates=newMates.filter(m=>m.host===face.id),realRoots=newMates.filter(m=>oldIds.has(m.host)&&m.host!==face.id).map(m=>m.host+':'+m.port).sort();
 if(!same(realRoots,[...o.roots].sort())||!same(faceMates.map(m=>m.host+':'+m.port).sort(),[...o.facePorts].sort())||realRoots.length!==4||!unique(realRoots)||faceMates.length!==2||!o.added.filter(q=>q.part==='2780').every(q=>newMates.filter(m=>m.shaft===q.id).length===2)||newMates.some(m=>m.type!=='pin-joint'||!ids.has(m.shaft)))return null;
 const end=structuredClone(p.endBodywork);end.partIds=end.partIds.filter(id=>!removed.has(id)).concat(o.added.map(q=>q.id));for(const id of removed)delete end.appearance[id];for(const q of o.added)end.appearance[q.id]=q.part==='2780'?'pin':'support';end.addedParts=end.partIds.length;for(const t of end.roles)if(t.role==='front'){t.supportedByCrossbar=false;t.supportedByStationaryRelays=true;t.anchorZs=o.facePorts.map(id=>face.ports.find(q=>q.id===id).center[2]);t.addedParts+=o.added.length-removed.size;}
 return {...p,endBodywork:end,placements:rows,validation:v,bom:C.billOfMaterials(rows),researchFrontRelay:{route,removed:[...removed],added:o.added.map(q=>q.id),roots:o.roots,facePorts:o.facePorts,...flags},...flags};
}
const exactRecipe=o=>({added:o.added,roots:o.roots,facePorts:o.facePorts,part:o.part,depth:o.depth??1});
const canAttempt=(job,p=job?.parent??job?.incumbent)=>!!identify(job,p);
const complete=(a,p)=>a?.report?.status===Access.complete&&a.report.stats.residualParts===0&&a.report.stats.removedParts===p.placements.length&&a.placementHash===hash(p.placements)&&same(a.placements,p.placements)&&same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory);
const sourceOK=(a,b,compare)=>Select.gated(compare)&&b.modelPixels-b.overlapPixels<=a.modelPixels-a.overlapPixels;
async function run(j,mesh,progress=()=>{}){
 const p=j.parent??j.incumbent;if(!Select.validIdentity(j,p))throw Error('Select an exact mounted body with its retained base.');
 const identity=Select.identity(j,p),withheld=reason=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...identity,starting:p.placements.length,reason,...flags},...flags}),ctx=identify(j,p);
 if(!ctx)return withheld('No matching original front crossbar and four mounting pins to recover.');
 progress('Checking whether the original front structure blocks the provisional construction sequence…');
 const original=await Access.review({id:'one-photo-relay-baseline-'+identity.parentHash.slice(0,12),placements:p.placements},progress);
 if(original.report.stats.residualParts===0)return withheld('Original sequence is complete; use normal one-photo refinement.');
 if(!original.report.blockedCore?.some(q=>q.partIds.some(id=>ctx.removed.has(id))))return withheld('The observed construction obstruction is not this front crossbar.');
 const prep=N.prepare(j.target,j.source),exact=Exact.create(prep,mesh,p.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),roles=FV.create(p,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),baseIds=j.base.placements.map(q=>q.id),targets=S.graph(p.placements,baseIds).targets.filter(id=>!ctx.removed.has(id)),g0=S.graph(p.placements,baseIds,targets),before=exact.score(p).foreground.views[0],diagnostics=[];
 let repair=null,proof=null;
 for(const route of ['broad','stack']){
  const list=options(ctx,route),stats={route,candidates:list.length,nominal:0,source:0,support:0,access:0};diagnostics.push(stats);progress('Checking '+list.length+' '+route+' mirrored stationary relay routes against the original side and retained mates…');
  for(const o of list){
   const c=build(j,ctx,o,route);if(!c)continue;stats.nominal++;
   const native=clash.screen(c.placements,o.added.map(q=>q.id));if(!native.eligible)continue;
   const source=exact.compare(p,c),after=exact.score(c).foreground.views[0];
   if(!sourceOK(before,after,source)||!nominal.compare(p,c).eligible||!roles.compare(c).eligible||!Shape.preservesRegions(Shape.regionalReview(p).regions,Shape.regionalReview(c).regions)||!Accuracy.protectExterior(p,c,Skin))continue;stats.source++;
   const support=S.compare(g0,S.graph(c.placements,baseIds,targets));if(!support.nonRegression)continue;stats.support++;
   const access=await Access.review({id:'one-photo-front-relay-'+hash(c.placements).slice(0,12),placements:c.placements},progress);if(!complete(access,c))continue;stats.access++;
   repair=c;proof={route,recipe:exactRecipe(o),source,native,support,access,originalResidual:original.report.stats.residualParts,originalBlocked:original.report.blockedCore.map(q=>q.partIds),sourceViews:V.packViews(prep.frames,R.createRasters(prep,mesh,p.mount.groundPlaneStuds).raster(c.placements))};break;
  }
  if(repair)break;
 }
 if(!repair)return withheld('No source-qualified four-root stationary front support restored a complete provisional sequence.');
 const r=await Select.run({...j,parent:repair},mesh,progress);if(!r.candidate)return withheld('Front support recovery passed locally, but no complete source-qualified panel refinement was retained.');
 const c=r.candidate,source=exact.compare(p,c),after=exact.score(c).foreground.views[0],oldIds=new Set(p.placements.map(q=>q.id)),allNew=c.placements.filter(q=>!oldIds.has(q.id)).map(q=>q.id),native=clash.screen(c.placements,allNew),support=S.compare(g0,S.graph(c.placements,baseIds,targets));
 if(!sourceOK(before,after,source)||Select.gain(source)<=0||!native.eligible||!roles.compare(c).eligible||!nominal.compare(p,c).eligible||!Accuracy.protectExterior(p,c,Skin)||!Shape.preservesRegions(Shape.regionalReview(p).regions,Shape.regionalReview(c).regions)||!support.nonRegression||!complete(r.access,c))return withheld('Combined repair and shaping failed original-side, retained support or provisional sequence checks.');
 const summary={...identity,starting:p.placements.length,repaired:repair.placements.length,ending:c.placements.length,chapterCount:r.access.report.chapters.length,source,native,support,diagnostics,...flags};
 return {schema,candidate:c,access:r.access,instructionEvidence:r.instructionEvidence,parentSourceViews:V.packViews(prep.frames,R.createRasters(prep,mesh,p.mount.groundPlaneStuds).raster(p.placements)),repair:{candidate:repair,...proof},refinement:r,summary,...flags};
}
return Object.freeze({schema,flags,identify,options,build,exactRecipe,canAttempt,run,complete});
});

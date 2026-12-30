/* Research: photo-colour-directed upright window inserts on actual mapped
 * free native seats. No distinct-cabin classification, synthetic truth,
 * calibrated camera or held-out image is used for selection.
 * Opaque appearance only; no glass stock/fit or mechanical certification. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","cad-bridge","car-exterior-skin","car-scale-bodywork","car-nine-view-evaluation","cad-native-raster","cad-fixed-projection","car-hull-surface-depth","car-exact-source-evaluator","car-fascia-visibility","cad-graft-source-clash","car-candidate-access","car-accuracy","car-shape-review","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicCADFixedProjection,root.TechnicHullSurfaceDepth,root.TechnicExactSourceEvaluator,root.TechnicFasciaVisibility,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicFixedViewVisuals ]));if(local)module.exports=api;else root.TechnicSourceWindowInsert=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Body,N,R,P,D,E,FV,Clash,Access,Accuracy,Shape,V){'use strict';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=a=>a.map(v=>-v||0),mir=a=>[a[0],a[1],-a[2]||0],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),key=a=>a.map(v=>Math.round(v*1e6)).join(','),same=(a,b)=>key(a)===key(b),add=(a,b,s=1)=>a.map((v,i)=>Math.round((v+b[i]*s)*1e6)/1e6||0),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),specs=[['3023',2,1],['3021',3,2],['3020',4,2],['11212',3,3],['78329',5,1],['3666',6,1]],W=N.WIDTH,H=N.HEIGHT,S=W*H,flags={physicalFitCertified:false,semanticRecognitionCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,calibratedCameraUsedForSelection:false,heldOutUsedForSelection:false,independentCADAccepted:false,releaseEligible:false},sum=x=>x.reduce((n,v)=>n+v,0);
function validateEvidence(prep,evidence){
 const keys=['left','front','rear','overhead'];if(!prep?.target?.grid||evidence?.schema!=='technic-registered-window-colour-v1'||evidence.views?.length!==4)throw Error('Four fixed uploaded window colour sources required.');
 return keys.map((id,i)=>{const v=evidence.views[i],j=v.frameIndex,f=prep.frames[j],fg=prep.foregroundRegistered?.[j];if(v.id!==id||f?.pose.id!==id||prep.refs[j]?.basis!=='uploaded-photo'||v.sourceBasis!=='uploaded-photo'||!fg||fg.clipped||!(v.mask instanceof Uint8Array)||v.mask.length!==S||sum(v.mask)!==v.count||v.mask.some((x,k)=>x!==0&&x!==1||x&&!fg.mask[k]))throw Error('Invalid registered window evidence: '+id);
 const sat=new Int32Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=v.mask[y*W+x];sat[(y+1)*(W+1)+x+1]=sat[y*(W+1)+x+1]+row;}}
 return {...v,frame:f,sat,hull:D.targetMap(prep.target,f)};});
}
function rectangle(s,box,g,reflect=false){
 const f=s.frame,x=[],y=[];for(const a of [box.min[0],box.max[0]])for(const b of [box.min[1],box.max[1]])for(const c of [box.min[2],box.max[2]]){const p=[a,b-g,reflect?-c:c];x.push(f.ox+dot(p,f.u)*f.scale);y.push(f.oy-dot(p,f.v)*f.scale);}
 const x0=Math.max(0,Math.floor(Math.min(...x))),x1=Math.min(W,Math.ceil(Math.max(...x))),y0=Math.max(0,Math.floor(Math.min(...y))),y1=Math.min(H,Math.ceil(Math.max(...y)));if(x1<=x0||y1<=y0)return {area:0,hit:0};
 const get=(x,y)=>s.sat[y*(W+1)+x],area=(x1-x0)*(y1-y0),hit=get(x1,y1)-get(x0,y1)-get(x1,y0)+get(x0,y0);return {area,hit};
}
function proposals(l,views,tag,{limit=500}={}){
 const placed=l.placements.map(C.place),v=C.validateAssembly(l.placements);if(!v.ok)throw Error('Exact connected mounted parent required.');
 const used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),free=placed.flatMap(p=>p.ports.filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id))),studs=placed.flatMap(p=>p.studs.filter(t=>!usedStuds.has(t.id)).map(t=>({...t,owner:p.id}))),ground=l.mount.groundPlaneStuds??0,L=l.dimensions.lengthStuds,found=[],stats={freePorts:free.length,freeStuds:studs.length,seats:0,uniqueFootprints:0,mappedMultiRoot:0,maskAligned:0,mirrored:0},allSeen=new Set();let serial=0;
 for(const [normal,along,axis] of [[Z,X,neg(Y)],[neg(Z),X,Y],[X,Z,Y],[neg(X),Z,neg(Y)]]){
  const isSide=!!normal[2],s=isSide?views.find(v=>v.id==='left'):views.find(v=>v.id!=='overhead'&&v.id!=='left'&&dot(v.frame.n,normal)>.99);if(!s?.count)continue;
  const reflect=isSide&&dot(s.frame.n,normal)<0,roots=new Map(),near=p=>p[0]>=-.5&&p[0]<=L+.5&&p[1]>ground+1&&(!isSide||p[2]*normal[2]>0);
  for(const t of free){if(Math.abs(dot(t.axis,normal))<.99||!near(t.center))continue;const c=add(t.center,normal,.5);if(!roots.has(key(c)))roots.set(key(c),{mode:'pin',t,c});}
  for(const t of studs)if(same(t.normal,normal)&&near(t.center))roots.set(key(t.center),{mode:'stud',t,c:t.center});
  stats.seats+=roots.size;const options=new Set();
  for(const root of roots.values())for(const [part,n,w] of specs)for(let i=0;i<n;i++)for(let j=0;j<w;j++){
   const pos=add(add(add(root.c,normal,.4),along,-i),axis,-j),k=part+'|'+key(pos);if(options.has(k))continue;options.add(k);stats.uniqueFootprints++;
   const base=add(pos,normal,-.4),quick=[];for(let k=0;k<n;k++)for(let u=0;u<w;u++){const a=roots.get(key(add(add(base,along,k),axis,u)));if(a)quick.push(a);}if(quick.length<2)continue;
   const id=tag+'-'+serial++,plate=raw(id+'-skin',part,pos,axis,along);let p;try{p=C.place(plate);}catch{continue;}
   const anchors=p.sockets.map(t=>roots.get(key(t.center))).filter(Boolean);if(anchors.length!==quick.length||anchors.length<2)continue;
   const b=[along,axis].map(a=>p.sockets.map(s=>dot(a,s.center))),a=[along,axis].map(v=>anchors.map(a=>dot(v,a.c)));if(b.some((q,i)=>Math.min(...a[i])-Math.min(...q)>1.01||Math.max(...q)-Math.max(...a[i])>1.01)||Math.max(...a[0])-Math.min(...a[0])<Math.min(1,n-1))continue;
   if(p.cells.some(c=>Skin._solidHit(c,solid)||!Body.reserveFits(l,c.box)))continue;
   const bounds={min:[0,1,2].map(k=>Math.min(...p.cells.map(c=>c.box.min[k]))),max:[0,1,2].map(k=>Math.max(...p.cells.map(c=>c.box.max[k])))},q=rectangle(s,bounds,ground,reflect);stats.mappedMultiRoot++;if(q.hit<8||q.hit/q.area<.45)continue;stats.maskAligned++;
   const pins=anchors.filter(a=>a.mode==='pin'),addPins=pins.map((a,i)=>raw(id+'-pin-'+i,'4274',a.t.center,normal,along)),mates=anchors.filter(a=>a.mode==='stud').map(a=>({type:'stud-clutch',shaft:a.t.owner,host:plate.id,stud:a.t.id})).concat(pins.flatMap((a,i)=>[{type:'stud-pin-joint',shaft:addPins[i].id,host:a.t.owner,port:a.t.index},{type:'stud-clutch',shaft:addPins[i].id,host:plate.id,stud:addPins[i].id+':stud:0'}]));
   if(!B.audit(addPins.concat(plate)).complete)continue;
   const sock=cs=>cs.map(key).sort().join(';');found.push({p,plate,normal,part,added:addPins.concat(plate),roots:mates,ks:sock(p.sockets.map(t=>t.center)),ms:sock(p.sockets.map(t=>mir(t.center))),q,view:s.id});
  }
 }
 const pk=(part,n,s)=>part+'|'+key(n)+'|'+s,map=new Map(found.map(x=>[pk(x.part,x.normal,x.ks),x])),groups=[];
 for(const a of found){const k=pk(a.part,a.normal,a.ks),mk=pk(a.part,mir(a.normal),a.ms);if(allSeen.has(k))continue;const b=map.get(mk);if(!b)continue;allSeen.add(k);allSeen.add(mk);const sym=k===mk,q=sym?[a]:[a,b],added=q.flatMap(x=>x.added),roots=q.flatMap(x=>x.roots),skins=q.map(x=>x.plate.id);if(!sym&&a.p.cells.some(c=>b.p.cells.some(d=>C.cellOverlap(c,d))))continue;if(new Set(added.map(p=>p.id)).size!==added.length||new Set(roots.filter(r=>r.type==='stud-pin-joint').map(r=>r.host+':'+r.port)).size!==roots.filter(r=>r.type==='stud-pin-joint').length)continue;
  groups.push({added,roots,skins,primary:a.view,part:a.part,normal:a.normal,approx:a.q.hit+(sym?0:b.q.hit),precision:Math.min(a.q.hit/a.q.area,b.q.hit/b.q.area),...flags});
 }
 stats.mirrored=groups.length;
 const bins=new Map();for(const r of groups){const k=r.primary+'|'+r.part;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(r);}for(const a of bins.values())a.sort((a,b)=>b.precision-a.precision||b.approx-a.approx||a.added.length-b.added.length);
 const result=[];for(let i=0;result.length<limit;i++){let any=false;for(const a of bins.values())if(a[i]){any=true;result.push(a[i]);if(result.length===limit)break;}if(!any)break;}
 return {groups:result,stats};
}
function sourceRanks(l,views,mesh,{ignoreIncumbent=false}={}){
 const ground=l.mount.groundPlaneStuds??0,base=ignoreIncumbent?[]:B.exportModel(l.placements).records,priorRoles={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance},priorGlass=l.placements.map(p=>['glass','side-window','windscreen','rear-window'].includes(priorRoles[p.id])),states=views.map(v=>{const depth=new Float64Array(S).fill(-Infinity),owner=new Int32Array(S).fill(-1),ambiguous=new Uint8Array(S),data=new Uint8ClampedArray(S*4);for(const [i,r] of base.entries())if(P.project(R.recordMesh(r,mesh.get(r.modelId),ground),v.frame,{depth,owner,ambiguous,ownerId:i,data,colour:[160,170,180]}).clipped)throw Error('Existing source clips.');const protectedPixels=[];for(let k=0;k<S;k++)if(owner[k]>=0&&!ambiguous[k]&&priorGlass[owner[k]])protectedPixels.push(k);return {depth,protectedPixels};});
 return (o,proof=false)=>{
  const proofs=[],rs=B.exportModel(o.added).records,skins=new Set(o.skins),labelled=rs.map((r,i)=>skins.has(o.added[i].id)),rows=[];
  // Use exact native owner buffers. A colour cue counts only when the
  // new skin is demonstrably in front of the old model, not tied.
  for(const [j,v] of views.entries()){
   const depth=states[j].depth.slice(),owner=new Int32Array(S).fill(-1),ambiguous=new Uint8Array(S),data=new Uint8ClampedArray(S*4);let clipped=false;
   for(const [i,r] of rs.entries())clipped||=P.project(R.recordMesh(r,mesh.get(r.modelId),ground),v.frame,{depth,owner,ambiguous,ownerId:i,data,colour:[160,170,180]}).clipped;
   let match=0,spill=0,near=0,uncertain=0,occluded=0;const masks=proof?Object.fromEntries(['match','spill','near','uncertain','occluded','priorLoss'].map(k=>[k,new Uint8Array(S)])):null,mark=(k,i)=>{if(masks)masks[k][i]=1;};
   for(let i=0;i<S;i++){const o=owner[i];if(o<0||!labelled[o])continue;if(depth[i]<states[j].depth[i]-1e-6){occluded++;mark('occluded',i);continue;}if(ambiguous[i]||depth[i]<=states[j].depth[i]+1e-6){uncertain++;mark('uncertain',i);continue;}if(v.mask[i]){match++;mark('match',i);if(Number.isFinite(v.hull[i])&&Math.abs(depth[i]-v.hull[i])<=2.25){near++;mark('near',i);}}else{spill++;mark('spill',i);}}
   const lost=states[j].protectedPixels.filter(i=>owner[i]>=0&&depth[i]>=states[j].depth[i]-1e-6),priorLoss=lost.length;for(const i of lost)mark('priorLoss',i);rows.push({id:v.id,match,spill,near,uncertain,occluded,clipped,visible:match+spill,priorLoss});
   if(masks)proofs.push({id:v.id,...Object.fromEntries(Object.entries(masks).map(([k,m])=>[k,V.packMask(m)]))});
  }
  const primary=rows.find(r=>r.id===o.primary),eligible=primary?.match>=12&&primary.near>=.9*primary.match&&rows.every(r=>!r.clipped&&!r.uncertain&&!r.priorLoss&&r.spill<=Math.floor(r.visible*.05));
  return {eligible,rows,primary:o.primary,depthScope:'Estimated visual-hull proximity guarded for the intended outward-facing view only; secondary projections are colour/owner evidence, not recovered observed surface depth.',match:rows.reduce((n,r)=>n+r.match,0),...(proof?{proofs}:{}),...flags};
 };
}
function merge(l,o){
 const before=C.validateAssembly(l.placements),placements=l.placements.concat(o.added),v=C.validateAssembly(placements),k=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),mates=new Set(v.mates?.map(k)),ids=new Set(l.placements.map(p=>p.id));if(!before.ok||!v.ok||v.components.length!==1||o.added.some(p=>ids.has(p.id))||before.mates.some(m=>!mates.has(k(m)))||o.roots.some(r=>!v.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 const cg=l.cabinGlazing??{},appearance={...cg.appearance,...Object.fromEntries(o.skins.map(id=>[id,'glass']))},rec={partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots,...flags};return {...l,placements,validation:v,bom:C.billOfMaterials(placements),cabinGlazing:{...cg,appearance,actualObservedWindowInserts:[...(cg.actualObservedWindowInserts??[]),rec]},researchWindowInsert:rec};
}
function selectedProof(start,n,prep,evidence,mesh,primary){
 const rec=n?.researchWindowInsert,old=start.placements,added=n?.placements?.slice(old.length);
 if(!rec||!Array.isArray(added)||!added.length||JSON.stringify(n.placements.slice(0,old.length))!==JSON.stringify(old)||JSON.stringify(rec.partIds)!==JSON.stringify(added.map(p=>p.id)))throw Error('Selected original window insert identity changed.');
 const views=validateEvidence(prep,evidence),score=sourceRanks(start,views,mesh)({added,skins:rec.skinIds,roots:rec.roots,primary},true),ground=start.mount.groundPlaneStuds??0,source=E.create(prep,mesh,ground).compare(start,n),nominalSource=N.sourceEvaluator(prep).compare(start,n),estimatedDepth=D.ranker(prep,mesh,ground).compare(start,n),retainedFeatures=FV.create(start,prep,mesh).compare(n),sourceClash=Clash.create(mesh).screen(old,n.placements),nominalExterior=Accuracy.protectExterior(start,n,Skin),nominalRegions=Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions);
 if(!score.eligible||!source.eligible||!source.foreground?.eligible||source.foreground.guardedViews!==4||!nominalSource.eligible||!estimatedDepth.eligible||!retainedFeatures.eligible||!sourceClash.eligible||!nominalExterior||!nominalRegions)throw Error('Exact selected window source or protection proof changed.');
 return {sourceColour:score,source,nominalSource,estimatedDepth,retainedFeatures,sourceClash,nominalExterior,nominalRegions};
}
async function run(start,prep,evidence,mesh,log=()=>{}){
 const views=validateEvidence(prep,evidence),{groups,stats}=proposals(start,views,'source-win'),rank=sourceRanks(start,views,mesh),exact=E.create(prep,mesh,start.mount.groundPlaneStuds??0),depth=D.ranker(prep,mesh,start.mount.groundPlaneStuds??0),nominal=N.sourceEvaluator(prep),fascia=FV.create(start,prep,mesh),clash=Clash.create(mesh),rows=[],reject={},visibilityAudit={proposals:0,legacyEligible:0,correctedEligible:0,confidentlyOccluded:0,actualUncertainty:0,gateFailures:{},primaryViews:{}};
 const no=k=>reject[k]=(reject[k]??0)+1;log('WINDOW_INSERT_PROPOSALS '+JSON.stringify(stats));
 for(const o of groups){if(start.placements.length+o.added.length>C.LEGACY_GENERATION_MAX){no('part capacity');continue;}const score=rank(o),p=score.rows.find(r=>r.id===o.primary);visibilityAudit.proposals++;if(score.eligible){visibilityAudit.correctedEligible++;if(score.rows.every(r=>!r.occluded))visibilityAudit.legacyEligible++;}visibilityAudit.confidentlyOccluded+=score.rows.reduce((n,r)=>n+r.occluded,0);visibilityAudit.actualUncertainty+=score.rows.reduce((n,r)=>n+r.uncertain,0);for(const [name,fail] of Object.entries({primaryColour:p?.match<12,primaryDepth:p?.near<.9*p?.match,clipped:score.rows.some(r=>r.clipped),tieOrAmbiguous:score.rows.some(r=>r.uncertain),priorLoss:score.rows.some(r=>r.priorLoss),visibleSpill:score.rows.some(r=>r.spill>Math.floor(r.visible*.05))}))if(fail)visibilityAudit.gateFailures[name]=(visibilityAudit.gateFailures[name]??0)+1;const v=visibilityAudit.primaryViews[o.primary]??={count:0,topMatch:0,topNear:0,minimumSpillFraction:1};v.count++;v.topMatch=Math.max(v.topMatch,p?.match??0);v.topNear=Math.max(v.topNear,p?.near??0);if(p?.visible)v.minimumSpillFraction=Math.min(v.minimumSpillFraction,p.spill/p.visible);if(!score.eligible){no('native observed colour / estimated depth');continue;}const e=exact.rankAdditions(start,o.added);if(!e.eligible||!e.foreground?.eligible||e.foreground.guardedViews!==4){no('foreground');continue;}rows.push({o,score,e});}
 rows.sort((a,b)=>b.score.match-a.score.match||b.e.gain-a.e.gain||a.o.added.length-b.o.added.length);
 for(const q of rows.slice(0,36)){const n=merge(start,q.o);if(!n||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged||!Accuracy.protectExterior(start,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions)||!fascia.compare(n).eligible||!nominal.compare(start,n).eligible||!depth.compare(start,n).eligible||!exact.compare(start,n).eligible||!clash.screen(start.placements,n.placements).eligible){no('root, body, native source or protection');continue;}
  const access=await Access.review({id:'observed-window-insert',placements:n.placements},log);if(access.report.stats.residualParts!==0||!access.chaptersLdr){no('provisional access');continue;}
  return {candidate:n,access,summary:{stats,ranked:rows.length,reject,visibilityAudit,...selectedProof(start,n,prep,evidence,mesh,q.o.primary),starting:start.placements.length,ending:n.placements.length,...flags},...flags};
 }
 return {candidate:null,access:null,summary:{stats,ranked:rows.length,reject,visibilityAudit,starting:start.placements.length,...flags},...flags};
}
return Object.freeze({validateEvidence,rectangle,proposals,sourceRanks,merge,selectedProof,run});
});

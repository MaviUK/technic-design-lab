/* Reroute exact original utility end-fascia support without moving the
 * visible face or either original bonnet frame. The obstructing old carrier
 * and its two hidden root pins may be replaced; all other mates are frozen. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),N=require('./car-nine-view-evaluation'),Exact=require('./car-exact-source-evaluator'),FR=require('./car-fascia-replacement'),FV=require('./car-fascia-visibility'),Sweep=require('./car-source-role-visibility-sweep'),Clash=require('./cad-research-utility-boundary-clash'),Acc=require('./car-accuracy'),Skin=require('./car-exterior-skin'),Shape=require('./car-shape-review'),Support=require('./car-nominal-support-paths'),Access=require('./car-candidate-access'),Body=require('./car-scale-bodywork'),H=require('./car-access-sha256'),Prior=require('./car-retained-frame-crossbeam');
const flags={physicalFitCertified:false,independentCADAccepted:false,releaseEligible:false,heldOutUsedForSelection:false},dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,r=a=>a.map(round),abs=a=>a.map(Math.abs),mir=a=>[a[0],a[1],-a[2]||0],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=a=>JSON.stringify(a),add=(a,b,s=1)=>a.map((x,i)=>round(x+s*b[i])),raw=(id,part,position,axis,along,colour_key='unspecified')=>({id,part,position,axis,along,colour_key}),portKey=(p,n)=>key([r(p),abs(n)]),overlap=(a,b)=>a.some(c=>b.some(d=>C.cellOverlap(c,d))),match=(a,b)=>Object.entries(a).every(([k,v])=>b[k]===v),stock=['43857','32523','32316','32524','40490','32525','32140','32526','32348','32009','32271','6629','71708','6536','60483'].filter(id=>Native.parts[id]),gated=x=>x?.eligible&&x.guardedViews===4&&x.foreground?.eligible&&x.foreground.guardedViews===4;
function componentMap(placements,mates,base){
 const graph=new Map(placements.map(p=>[p.id,new Set()]));for(const m of mates){graph.get(m.host).add(m.shaft);graph.get(m.shaft).add(m.host);}
 const labels=new Map();let num=0;for(const id of graph.keys()){if(labels.has(id))continue;const q=[id];labels.set(id,num);while(q.length){const v=q.pop();for(const t of graph.get(v))if(!labels.has(t)){labels.set(t,num);q.push(t);}}num++;}
 const roots=new Set(base.map(id=>labels.get(id)));if(roots.size!==1||roots.has(undefined))throw Error('Frozen base must remain a connected component');
 return {labels,root:[...roots][0],components:num};
}
function identify(job,prior){
 const parent=job.incumbent,v=C.validateAssembly(parent.placements),hash=H.hash(JSON.stringify(parent.placements));if(!v.ok||prior.placementHash!==hash||!same(prior.placements,parent.placements)||prior.report.stats.residualParts<=0)throw Error('Exact blocked original required');
 const end=parent.endBodywork,beam=parent.placements.find(p=>p.id==='end-front-support'&&p.part==='41239'),rootIds=new Set(job.base.placements.map(p=>p.id));if(!beam||rootIds.has(beam.id)||end.appearance[beam.id]!=='support')throw Error('Expected original hidden carrier');
 const hv=C.place(beam),req=v.mates.filter(m=>m.host===beam.id),faces=req.filter(m=>m.shaft.startsWith('end-front-face-pin-')).map(m=>({mate:m,port:hv.ports[m.port]})),pins=req.filter(m=>m.shaft.startsWith('end-front-support-pin-')).map(m=>m.shaft);
 if(req.length!==4||faces.length!==2||pins.length!==2||faces.some(m=>m.mate.type!=='pin-joint'||!m.port)||pins.some(id=>{const a=v.mates.filter(m=>m.shaft===id);return rootIds.has(id)||end.appearance[id]!=='pin'||a.length!==2||a.some(m=>m.type!=='pin-joint')||!a.some(m=>m.host.startsWith('upper-bonnet-support-0-'));}))throw Error('Hidden support identity changed');
 const removed=new Set([beam.id,...pins]);if([...removed].some(id=>!end.partIds.includes(id)||end.roles.some(r=>r.partId===id)))throw Error('Visible or nonlocal original part removal attempted');
 const kept=parent.placements.filter(p=>!removed.has(p.id)),oldMates=v.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)),components=componentMap(kept,oldMates,[...rootIds]);
 return {parent,v,hash,beam,faces,removed,kept,oldMates,components};
}
function signature(parts,reflect=false){
 const f=a=>reflect?mir(a):a,box=b=>{const a=f(b.min),c=f(b.max);return [a.map((x,i)=>round(Math.min(x,c[i]))),a.map((x,i)=>round(Math.max(x,c[i])))];};
 return parts.map(p=>{const q=C.place(p);return key([p.part,q.cells.map(c=>box(c.box)).sort((a,b)=>key(a).localeCompare(key(b))),q.ports.map(t=>[r(f(t.center)),abs(f(t.axis)),t.type,t.depth]).sort((a,b)=>key(a).localeCompare(key(b))),q.rod?box(q.rod.box):null]);}).sort().join('|');
}
function routes(info){
 const {parent,beam,kept,oldMates,faces,components}=info,host=C.place(beam),env=Prior.localEnvelope(host.cells,[4,2,2]),placed=kept.map(C.place),cells=placed.filter(p=>!p.rod).flatMap(p=>p.cells),used=new Set(oldMates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),roles={...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance},protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),all=new Map(),free=new Map(),stats={rootComponent:components.root,components:components.components,freePorts:0,poses:0,nominalFree:0,rooted:0,options:0,mirroredGroups:0,pairedRoutes:0,selected:0},seen=new Set(),out=[];let serial=0;
 for(const p of placed)for(const t of p.ports.filter(t=>t.type==='round'&&t.depth===1)){const k=portKey(t.center,t.axis),a=all.get(k)??[];a.push(t);all.set(k,a);}
 for(const [k,a] of all)if(a.length===1&&!used.has(a[0].id)&&components.labels.get(a[0].owner)===components.root&&!protectedRoles.has(roles[a[0].owner]))free.set(k,a[0]);stats.freePorts=free.size;
 for(const part of stock)for(const axis of dirs)for(const along of dirs){if(dot(axis,along)!==0)continue;let t;try{t=C.place(raw('template',part,[0,0,0],axis,along));}catch(error){continue;}
  for(const f of faces)for(const p of t.ports.filter(p=>p.type===f.port.type&&p.depth===f.port.depth&&same(abs(p.axis),abs(f.port.axis)))){
   const pos=add(f.port.center,p.center,-1),sig=key([part,pos,axis,along]);if(seen.has(sig))continue;seen.add(sig);stats.poses++;
   const carrier=raw('reroute-carrier-'+serial++,part,pos,axis,along,beam.colour_key);let x;try{x=C.place(carrier);}catch(error){continue;}
   if(!x.cells.every(c=>Prior.insideEnvelope(c,env)&&Body.reserveFits(parent,c.box))||overlap(x.cells,cells))continue;stats.nominalFree++;
   const cover=faces.flatMap((q,i)=>x.ports.some(p=>Prior.matching(p,q.port))?[i]:[]),seats=x.ports.filter(p=>p.type==='round'&&p.depth===1&&!faces.some(q=>Prior.matching(p,q.port))),roots=[];
   for(const t of seats)for(const sign of [-1,1]){const q=free.get(portKey(add(t.center,t.axis,sign),t.axis));if(!q)continue;const pin=raw('reroute-root-pin-'+serial++,'2780',add(t.center,t.axis,sign*.5),t.axis,dirs.find(d=>dot(d,t.axis)===0));roots.push({pin,port:t,old:q});}
   if(!roots.length)continue;stats.rooted++;
   const choices=roots.map(r=>[r]);for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++)if(roots[i].port.id!==roots[j].port.id&&roots[i].old.id!==roots[j].old.id)choices.push([roots[i],roots[j]]);
   for(const rr of choices){const parts=[carrier,...rr.map(r=>r.pin)];if(!B.audit(parts).complete)continue;const id=signature(parts);out.push({parts,carrier,cover,roots:rr,signature:id,mirror:signature(parts,true),size:x.cells.length});}
  }
 }
 // Deduplicate nominal shape/port geometry; exact root positions are encoded
 // in pin boxes and candidate ports. Pair mirror-complete local routes.
 const map=new Map();for(const o of out)if(!map.has(o.signature))map.set(o.signature,o);stats.options=map.size;const paired=[],seenPair=new Set();
 for(const o of map.values()){const q=map.get(o.mirror);if(!q)continue;const items=o.signature===q.signature?[o]:[o,q],k=items.map(x=>x.signature).sort().join('~');if(seenPair.has(k))continue;seenPair.add(k);stats.mirroredGroups++;
  const cover=items.flatMap(x=>x.cover),rr=items.flatMap(x=>x.roots);if(cover.length!==faces.length||new Set(cover).size!==faces.length||rr.length<2||new Set(rr.map(x=>x.old.id)).size!==rr.length||items.length===2&&overlap(C.place(o.carrier).cells,C.place(q.carrier).cells))continue;
  const parts=items.flatMap(x=>x.parts);if(!same(signature(parts),signature(parts,true)))throw Error('Nominal mirror invariant changed');paired.push({items,parts,roots:rr,size:items.reduce((s,x)=>s+x.size,0)});
 }
 stats.pairedRoutes=paired.length;paired.sort((a,b)=>a.parts.length-b.parts.length||b.size-a.size||key(a.parts).localeCompare(key(b.parts)));stats.selected=Math.min(240,paired.length);return {pairs:paired.slice(0,240),stats};
}
function build(info,plan,check){
 const {parent,removed,kept}=info,old=parent.endBodywork,partIds=old.partIds.filter(id=>!removed.has(id)).concat(plan.parts.map(p=>p.id)),appearance={...old.appearance};for(const id of removed)delete appearance[id];for(const p of plan.parts)appearance[p.id]=p.part==='2780'?'pin':'support';
 const endBodywork={...old,partIds,appearance,addedParts:partIds.length,roles:old.roles.map(r=>r.role==='front'?{...r,addedParts:r.addedParts+plan.parts.length-removed.size}:r)},placements=kept.concat(plan.parts);
 return {...parent,endBodywork,placements,validation:check,bom:C.billOfMaterials(placements),researchReroutedFrontCarrier:{removed:[...removed],added:plan.parts.map(p=>p.id),...flags},...flags};
}
async function run(job,prior,mesh,log=()=>{}){
 const info=identify(job,prior),o=info.parent,base=job.base.placements.map(p=>p.id),beforeSupport=Support.graph(o.placements,base,Support.graph(o.placements,base).targets.filter(id=>!info.removed.has(id))),prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,o.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),roles=FR.create(o,prep,mesh),preview=FV.createEstimatedPreviewGuard(o,prep,mesh),sweep=Sweep.create(o,mesh),clash=Clash.create(mesh),regions=Shape.regionalReview(o).regions,atlas=routes(info),summary={originalHash:info.hash,sourceHash:H.hash(JSON.stringify({target:job.target,source:job.source})),removed:[...info.removed],retainedFacePorts:info.faces.map(q=>({shaft:q.mate.shaft,center:q.port.center,axis:q.port.axis})),atlas:atlas.stats,nominal:0,exact:0,roles:0,region:0,support:0,clash:0,access:0,rejections:{},best:[],...flags},reject=k=>summary.rejections[k]=(summary.rejections[k]??0)+1,rows=[];
 for(const p of atlas.pairs){const placements=info.kept.concat(p.parts),v=C.validateAssembly(placements);if(!v.ok){reject('nominal');continue;}const mates=new Set(v.mates.map(JSON.stringify)),expected=p.roots.flatMap(r=>[{type:'pin-joint',shaft:r.pin.id,host:r.old.owner,port:r.old.index},{type:'pin-joint',shaft:r.pin.id,host:r.port.owner,port:r.port.index}]),mapped=new Map(p.items.map(q=>[q.carrier.id,C.place(q.carrier)]));
  if(!info.oldMates.every(m=>mates.has(JSON.stringify(m)))||v.mates.length!==info.oldMates.length+expected.length+info.faces.length||!expected.every(m=>v.mates.some(q=>match(m,q)))||!info.faces.every(f=>v.mates.some(m=>mapped.has(m.host)&&m.shaft===f.mate.shaft&&m.type===f.mate.type&&m.friction===f.mate.friction&&Prior.matching(mapped.get(m.host).ports[m.port],f.port)))||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged){reject('retainedMates');continue;}summary.nominal++;
  const n=build(info,p,v),source=exact.compare(o,n),role=roles.compare(n),ext=Acc.protectExterior(o,n,Skin),region=Shape.preservesRegions(regions,Shape.regionalReview(n).regions),sourceOK=gated(source)&&nominal.compare(o,n).eligible,support=Support.compare(beforeSupport,Support.graph(placements,base,beforeSupport.targets)),cl=clash.screen(placements,p.parts.map(p=>p.id));summary.exact+=Number(sourceOK);summary.roles+=Number(role.eligible);summary.region+=Number(region&&ext);summary.support+=Number(support.nonRegression);summary.clash+=Number(cl.eligible);summary.boundaryCertificates=(summary.boundaryCertificates??0)+cl.provedBoundaryContacts.length;
  const loss=(source.views??[]).filter(x=>!x.advisory).reduce((s,x)=>s+Math.max(0,x.before-x.after),0);summary.best.push({parts:placements.length,sourceOK,loss,roles:role.eligible,region,ext,support:support.nonRegression,clash:cl.eligible,clashPairs:cl.nonMatingPositiveSurfaceIntersections.slice(0,6),boundaryContacts:cl.provedBoundaryContacts.length,added:p.parts.map(q=>[q.part,q.position,q.axis,q.along])});summary.best.sort((a,b)=>Number(b.clash)-Number(a.clash)||a.loss-b.loss);summary.best=summary.best.slice(0,8);
  if(!sourceOK||!role.eligible||!region||!ext||!support.nonRegression||!cl.eligible||!preview.full(n).eligible||!sweep.compare(n).eligible){reject('sourceSupportClash');continue;}rows.push({n,source,support,clash:cl});
 }
 rows.sort((a,b)=>a.n.placements.length-b.n.placements.length);
 for(const q of rows.slice(0,12)){summary.access++;const access=await Access.review({id:'utility-hidden-fascia-reroute',placements:q.n.placements},log);summary.bestAccess=summary.bestAccess??[];summary.bestAccess.push({parts:q.n.placements.length,residual:access.report.stats.residualParts,boundaryContacts:q.clash.provedBoundaryContacts.length});if(access.report.stats.residualParts!==0||!access.chaptersLdr||access.placementHash!==H.hash(JSON.stringify(q.n.placements))||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory))continue;
  if(!same(q.n.mount,o.mount)||!same(q.n.featureCues,o.featureCues)||H.hash(JSON.stringify(o.placements))!==info.hash)throw Error('Frozen original identity changed');
  return {final:{candidate:q.n,access,source:q.source,support:q.support,clash:q.clash,originalExterior:true,...flags},summary:{...summary,reason:null},...flags};}
 return {final:null,summary:{...summary,reason:'No exact mirrored new root route passed every original source, retained face, support, clash and access gate.'},...flags};
}
module.exports={run,componentMap,signature};

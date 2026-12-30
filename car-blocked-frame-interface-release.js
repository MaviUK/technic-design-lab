/* Original blocked-core frame interface release using only pinned native
 * stock segments. All exact original shaft centres, mates, exterior and
 * provisional access are rechecked before any model is returned. */
'use strict';
const [C,B,Native,N,Exact,FR,FV,Sweep,Acc,Skin,Shape,Clash,Support,Access,H]=['connections','cad-bridge','cad-native-parts','car-nine-view-evaluation','car-exact-source-evaluator','car-fascia-replacement','car-fascia-visibility','car-source-role-visibility-sweep','car-accuracy','car-exterior-skin','car-shape-review','cad-graft-source-clash','car-nominal-support-paths','car-candidate-access','car-access-sha256'].map(n=>require('./'+n));
const flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=a=>H.hash(JSON.stringify(a)),eps=1e-7,eq=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<eps),abs=a=>a.map(Math.abs),mirror=a=>[a[0],a[1],-a[2]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,axis=[[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]],key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),gated=x=>x?.eligible&&x.guardedViews===4&&x.foreground?.eligible&&x.foreground.guardedViews===4,stock=['43857','32523','32316','32524','40490','32525','41239','32278','60483','6536','32526'].filter(id=>Native.parts[id]),raw=(id,part,position,axis,along,colour_key='unspecified')=>({id,part,position,axis,along,colour_key});
const inside=(cell,boxes)=>boxes.some(f=>cell.box.min.every((v,i)=>v>=f.box.min[i]-eps&&cell.box.max[i]<=f.box.max[i]+eps));
const matching=(a,b)=>eq(a.center,b.center)&&eq(abs(a.axis),abs(b.axis))&&a.type===b.type&&Math.abs(a.depth-b.depth)<eps;
function blockedFrames(job,prior,v){
 const o=job.incumbent,base=job.base.placements,ids=new Set(prior.report.blockedCore.flatMap(x=>x.partIds??[])),protectedIds=new Set([...base.map(p=>p.id),...Object.keys({...o.featureBodywork?.appearance,...o.fascia?.appearance,...o.cabinGlazing?.appearance,...o.endGlazing?.appearance,...o.shellBodywork?.appearance,...o.regionalBodywork?.appearance})]),frames=o.placements.filter(p=>ids.has(p.id)&&!protectedIds.has(p.id)&&C.place(p).def.kind==='frame'&&o.upperBodywork?.appearance?.[p.id]==='support'&&Math.abs(p.position[2])>eps&&eq(abs(p.axis),[0,0,1])&&eq(abs(p.along),[1,0,0]));
 return frames.filter(p=>p.position[2]<0).flatMap(p=>{const q=frames.filter(q=>q.part===p.part&&eq(mirror(p.position),q.position)&&eq(abs(p.axis),abs(q.axis))&&eq(abs(p.along),abs(q.along)));return q.length===1?[[p,q[0]]]:[];});
}
function required(frame,v){const fp=C.place(frame),rows=v.mates.filter(m=>m.host===frame.id);if(!rows.length||v.mates.some(m=>m.shaft===frame.id)||rows.some(m=>!Number.isInteger(m.port)||!fp.ports[m.port]||!['pin-joint','stud-pin-joint','keyed','free-rotation'].includes(m.type)))return [];
 return rows.map(m=>({mate:m,port:fp.ports[m.port]}));}
function options(frame,other,req,otherReq,kept){
 const cells=C.place(frame).cells,rightCells=C.place(other).cells,hostCells=kept.map(C.place).filter(p=>!p.rod&&p.def.kind!=='ldraw').flatMap(p=>p.cells),sets=[],seen=new Set(),diag={poses:0,withinOriginalRim:0,mirrored:0,options:0,covered:[],nodes:0,budgetLimited:false,recipes:0};
 const valid=(q,frameCells)=>q.cells.every(c=>inside(c,frameCells))&&!q.cells.some(c=>hostCells.some(d=>C.cellOverlap(c,d))),ports=(piece,targets)=>targets.flatMap((t,i)=>piece.ports.some(p=>matching(p,t.port))?[i]:[]);
 for(const part of stock)for(const along of axis)for(const a of axis){if(dot(a,along)!==0)continue;let t;try{t=C.place(raw('template',part,[0,0,0],a,along));}catch{continue;}
  for(const r of req)for(const p of t.ports){if(p.type!==r.port.type||!eq(abs(p.axis),abs(r.port.axis))||Math.abs(p.depth-r.port.depth)>eps)continue;const pos=r.port.center.map((x,i)=>round(x-p.center[i])),sig=JSON.stringify([part,pos,a,along]);if(seen.has(sig))continue;seen.add(sig);diag.poses++;
   const id=frame.id+'-access-segment-'+diag.poses,q=raw(id,part,pos,a,along,frame.colour_key),r0=raw(other.id+'-access-segment-'+diag.poses,part,mirror(pos),mirror(a),mirror(along),other.colour_key);let l,rgt;try{l=C.place(q);rgt=C.place(r0);}catch{continue;}
   if(!valid(l,cells))continue;diag.withinOriginalRim++;if(!valid(rgt,rightCells))continue;
   const cover=ports(l,req),coverRight=ports(rgt,otherReq);if(!cover.length||cover.length!==coverRight.length||!cover.every(i=>coverRight.some(k=>eq(mirror(req[i].port.center),otherReq[k].port.center)&&eq(abs(req[i].port.axis),abs(otherReq[k].port.axis))&&req[i].mate.type===otherReq[k].mate.type)))continue;diag.mirrored++;
   const canon=JSON.stringify([part,l.cells.map(x=>[x.box.min,x.box.max]).sort(),l.ports.map(x=>[x.center,abs(x.axis),x.type]).sort()]);if(sets.some(x=>x.canon===canon))continue;
   sets.push({q,r:r0,l,rgt,cover,coverRight,canon,size:l.cells.length});
  }
 }
 diag.options=sets.length;diag.covered=req.map((t,i)=>({shaft:t.mate.shaft,center:t.port.center,axis:t.port.axis,choices:sets.filter(x=>x.cover.includes(i)).length}));
 const by=req.map((_,i)=>sets.filter(x=>x.cover.includes(i)).sort((a,b)=>b.cover.length-a.cover.length||a.size-b.size||a.canon.localeCompare(b.canon)).slice(0,90)),recipes=[],seenRecipes=new Set();
 function search(chosen,done,doneR){
   if(++diag.nodes>150000){diag.budgetLimited=true;return;}if(done.size===req.length&&doneR.size===otherReq.length){const k=chosen.map(x=>x.canon).sort().join('|');if(!seenRecipes.has(k)){seenRecipes.add(k);recipes.push({pieces:chosen.slice(),size:chosen.reduce((n,x)=>n+x.size,0)});}return;}
   if(chosen.length>=10||recipes.length>=1200)return;
   const open=req.map((_,i)=>i).filter(i=>!done.has(i));const i=open.sort((a,b)=>by[a].length-by[b].length)[0];
   for(const p of by[i]){if(p.cover.some(k=>done.has(k))||p.coverRight.some(k=>doneR.has(k))||chosen.some(c=>p.l.cells.some(x=>c.l.cells.some(y=>C.cellOverlap(x,y)))||p.rgt.cells.some(x=>c.rgt.cells.some(y=>C.cellOverlap(x,y)))))continue;
    search(chosen.concat(p),new Set([...done,...p.cover]),new Set([...doneR,...p.coverRight]));if(diag.budgetLimited||recipes.length>=1200)return;
   }
 }
 if(by.every(a=>a.length))search([],new Set(),new Set());diag.recipes=recipes.length;
 // Prioritize open access then alternate longer native carrier spans. Preserve
 // a mix of stock counts and coverage rather than a single greedy recipe.
 recipes.sort((a,b)=>a.size-b.size||a.pieces.length-b.pieces.length||a.pieces.map(x=>x.canon).join('|').localeCompare(b.pieces.map(x=>x.canon).join('|')));const ordered=[],counts=new Map();for(const r of recipes){const k=r.size+'/'+r.pieces.length,n=counts.get(k)??0;if(n>=18)continue;counts.set(k,n+1);ordered.push(r);if(ordered.length>=140)break;}
 return {recipes:ordered,diag};
}
function matchesRequired(v,pieces,req){const hosts=new Map(pieces.map(p=>[p.id,C.place(p)]));return req.every(r=>v.mates.some(m=>m.shaft===r.mate.shaft&&m.type===r.mate.type&&m.friction===r.mate.friction&&hosts.has(m.host)&&matching(hosts.get(m.host).ports[m.port],r.port)));}
function update(o,removed,added,v){
 const upper=JSON.parse(JSON.stringify(o.upperBodywork)),gone=new Set(removed),replacements=removed.map(id=>added.filter(q=>q.id.startsWith(id+'-access-segment-')).map(q=>q.id));
 const expand=a=>a.flatMap(id=>gone.has(id)?replacements[removed.indexOf(id)]:[id]);for(const m of upper.modules??[])for(const fld of ['partIds','supportPartIds','skinPartIds','pinIds','panelIds'])if(Array.isArray(m[fld]))m[fld]=expand(m[fld]);for(const id of removed)delete upper.appearance[id];for(const p of added)upper.appearance[p.id]='support';upper.addedParts=Object.keys(upper.appearance).length;
 const placements=o.placements.filter(p=>!gone.has(p.id)).concat(added);return {...o,placements,validation:v,bom:C.billOfMaterials(placements),upperBodywork:upper,researchBlockedFrameInterfaceRelease:{removed,added:added.map(p=>p.id),...flags}};
}
function shellDiagnostic(o,prior,v){const blocked=new Set(prior.report.blockedCore.flatMap(x=>x.partIds??[]));return ['shellBodywork','regionalBodywork'].flatMap(field=>(o[field]?.panels??[]).filter(r=>blocked.has(r.id)).map(r=>{const ids=[r.id,...r.pins],set=new Set(ids);return {field,row:r,appearance:ids.map(id=>[id,o[field].appearance?.[id]]),blocked:ids.map(id=>[id,blocked.has(id)]),incident:v.mates.filter(m=>set.has(m.host)||set.has(m.shaft))};}));}
async function run(job,prior,mesh,progress=()=>{}){
 const o=job.incumbent,base=job.base.placements,oh=hash(o.placements),sh=hash({target:job.target,source:job.source}),old=C.validateAssembly(o.placements),diag={originalHash:oh,sourceHash:sh,pairs:[],nominal:0,disconnected:0,source:0,exterior:0,region:0,roles:0,preview:0,estimatedRoles:0,support:0,clash:0,access:0,residuals:[],rejected:{},...flags};
 if(!old.ok||prior.placementHash!==oh||!same(prior.placements,o.placements)||!base.every((p,i)=>same(p,o.placements[i]))||prior.report.status!=='nominal-rigid-sequence-incomplete'||prior.report.stats.residualParts<=0)throw Error('Invalid frozen original frame access');
 diag.shellDiagnostic=shellDiagnostic(o,prior,old);const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,o.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),roles=FR.create(o,prep,mesh),preview=FV.createEstimatedPreviewGuard(o,prep,mesh),sweep=Sweep.create(o,mesh),clash=Clash.create(mesh),roots=base.map(p=>p.id),regions=Shape.regionalReview(o).regions;
 let hidden=null,final=null;
 for(const [l,r] of blockedFrames(job,prior,old).slice(0,3)){
  const removed=[l.id,r.id],gone=new Set(removed),kept=o.placements.filter(p=>!gone.has(p.id)),lr=required(l,old),rr=required(r,old),oldMates=old.mates.filter(m=>!gone.has(m.host)&&!gone.has(m.shaft)),row={removed,left:lr.map(x=>({shaft:x.mate.shaft,center:x.port.center,axis:x.port.axis,type:x.mate.type})),right:rr.map(x=>({shaft:x.mate.shaft,center:x.port.center,axis:x.port.axis,type:x.mate.type})),counts:{}};diag.pairs.push(row);
  if(!lr.length||lr.length!==rr.length)continue;const search=options(l,r,lr,rr,kept);row.atlas=search.diag;const ranked=[];
  for(const recipe of search.recipes){
   const left=recipe.pieces.map(q=>q.q),right=recipe.pieces.map(q=>q.r),added=left.concat(right),placements=kept.concat(added),v=C.validateAssembly(placements);
   if(!v.ok){if(v.issues.every(q=>q.code==='DISCONNECTED'))diag.disconnected++;for(const issue of v.issues)diag.rejected[issue.code]=(diag.rejected[issue.code]??0)+1;continue;}
   const m=new Set(v.mates.map(key));if(!oldMates.every(x=>m.has(key(x)))||!matchesRequired(v,left,lr)||!matchesRequired(v,right,rr)||v.mates.length!==oldMates.length+lr.length+rr.length||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged){diag.rejected.interfaces=(diag.rejected.interfaces??0)+1;continue;}
   diag.nominal++;const n=update(o,removed,added,v),s=exact.compare(o,n);if(!gated(s)||!nominal.compare(o,n).eligible)continue;diag.source++;
   if(!Shape.preservesRegions(regions,Shape.regionalReview(n).regions))continue;diag.region++;const exterior=Acc.protectExterior(o,n,Skin);diag.exterior+=exterior?1:0;ranked.push({n,removed,source:s,exterior,recipe});
  }
  ranked.sort((a,b)=>Number(b.exterior)-Number(a.exterior)||a.recipe.size-b.recipe.size||a.n.placements.length-b.n.placements.length);
  const targets=Support.graph(o.placements,roots).targets.filter(id=>!gone.has(id)),oldSupport=Support.graph(o.placements,roots,targets);
  for(const t of ranked.slice(0,36)){const n=t.n;if(!roles.compare(n).eligible)continue;diag.roles++;if(!preview.full(n).eligible)continue;diag.preview++;if(!sweep.compare(n).eligible)continue;diag.estimatedRoles++;
   if(!Support.compare(oldSupport,Support.graph(n.placements,roots,targets)).nonRegression)continue;diag.support++;if(!clash.screen(base,n.placements).eligible)continue;diag.clash++;
   progress('Testing exact open native support interface access '+diag.clash+'…');const access=await Access.review({id:'blocked-frame-interface-release-'+diag.clash,placements:n.placements},progress);diag.access++;diag.residuals.push({hash:access.placementHash,residual:access.report.stats.residualParts,parts:n.placements.length,exterior:t.exterior});
   if(access.report.status!==Access.complete||access.report.stats.residualParts!==0||access.placementHash!==hash(n.placements)||!access.chaptersLdr||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory))continue;
   const x={candidate:n,access,originalExterior:t.exterior,removed,originalSource:t.source.foreground.views,chapters:access.report.chapters.length,...flags};if(t.exterior){final=x;break;}if(!hidden)hidden=x;
  }if(final)break;
 }
 if(hash(o.placements)!==oh||hash({target:job.target,source:job.source})!==sh)throw Error('Frozen original source changed');
 return {final,hidden,summary:{...diag,finalAccepted:!!final,hiddenAssemblyOnly:!!hidden,reason:final?null:hidden?'Connected internal access repair needs full original exterior restoration.':'No complete original-source native frame interface release.'},...flags};
}
module.exports=Object.freeze({run,blockedFrames,required,options});

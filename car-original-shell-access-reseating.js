/* Exact original-source paired native shell panel reseating. A source-only
 * intermediate is never presented as an accepted final model. */
'use strict';
const [C,B,Panel,N,Exact,FR,FV,Sweep,Acc,Skin,Shape,Clash,Support,Access,H]=['connections','cad-bridge','car-access-panel-relocation-both-shells','car-nine-view-evaluation','car-exact-source-evaluator','car-fascia-replacement','car-fascia-visibility','car-source-role-visibility-sweep','car-accuracy','car-exterior-skin','car-shape-review','cad-graft-source-clash','car-nominal-support-paths','car-candidate-access','car-access-sha256'].map(n=>require('./'+n));
const flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=a=>H.hash(JSON.stringify(a)),gated=x=>x?.eligible&&x.guardedViews===4&&x.foreground?.eligible&&x.foreground.guardedViews===4,score=x=>x.foreground.views.filter(v=>!v.advisory).reduce((s,v)=>s+v.after,0);
function replacement(parent,row,c){
 const gone=new Set(row.removed),placements=row.kept.concat(c.extra),validation=C.validateAssembly(placements),regional=parent[row.field],appearance=Object.fromEntries(Object.entries(regional.appearance).filter(([id])=>!gone.has(id))),panels=regional.panels.filter(p=>!gone.has(p.id));
 for(let i=0;i<2;i++){
  const panel=c.extra[i*3],pins=c.extra.slice(i*3+1,i*3+3),roots=pins.map(p=>{const pair=c.expected.filter(m=>m.shaft===p.id),h=pair.find(m=>m.host!==panel.id),s=pair.find(m=>m.host===panel.id);return {pinId:p.id,hostPort:h.host+':'+h.port,panelPort:s.host+':'+s.port};});
  appearance[panel.id]='body';for(const p of pins)appearance[p.id]='pin';panels.push({...row.group[i],id:panel.id,pins:pins.map(p=>p.id),roots});
 }
 return {...parent,placements,validation,bom:C.billOfMaterials(placements),[row.field]:{...regional,panels,partIds:regional.partIds.filter(id=>!gone.has(id)).concat(c.extra.map(p=>p.id)),appearance,addedParts:regional.partIds.length-gone.size+c.extra.length},researchAccessPanelRelocation:{removed:row.removed,added:c.extra.map(p=>p.id),...flags}};
}

async function run(job,prior,mesh,progress=()=>{}){
 const original=job.incumbent,base=job.base.placements,originalHash=hash(original.placements),sourceHash=hash({target:job.target,source:job.source}),roots=base.map(p=>p.id),prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,original.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),clash=Clash.create(mesh),roles=FR.create(original,prep,mesh),preview=FV.createEstimatedPreviewGuard(original,prep,mesh),sweep=Sweep.create(original,mesh),originalRegions=Shape.regionalReview(original).regions;
 if(prior.placementHash!==originalHash||!same(prior.placements,original.placements)||!base.every((p,i)=>same(p,original.placements[i]))||!C.validateAssembly(original.placements).ok||!B.audit(original.placements).complete)throw Error('Invalid frozen original body/access');
 const atlas=Panel.atlas(original,prior,base),diagnostic={originalHash,sourceHash,groups:atlas.map(a=>({field:a.field,removed:a.removed,ports:a.stats,pairs:a.pairs.length})),nominal:0,source:0,originalExterior:0,regions:0,role:0,preview:0,estimatedRoles:0,support:0,clash:0,access:0,residuals:[],...flags},ranked=[];
 for(const a of atlas){let count=0;const seen=new Set(),kept=a.validation.mates;
  for(const c of a.pairs.slice(0,2400)){const sign=JSON.stringify(c.extra);if(seen.has(sign))continue;seen.add(sign);
   const n=replacement(original,a,c),v=n.validation;if(!v.ok||v.components.length!==1||kept.some(m=>!v.mates.some(x=>same(x,m)))||c.expected.some(m=>!v.mates.some(x=>same(x,m)))||v.mates.length!==kept.length+c.expected.length||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged)continue;
   if(++count>140)break;diagnostic.nominal++;
   const s=exact.compare(original,n);if(!gated(s)||!nominal.compare(original,n).eligible)continue;diagnostic.source++;
   const region=Shape.preservesRegions(originalRegions,Shape.regionalReview(n).regions);if(!region)continue;diagnostic.regions++;const exterior=Acc.protectExterior(original,n,Skin);if(exterior)diagnostic.originalExterior++;
   ranked.push({n,c,a,source:s,exterior});
  }
 }
 ranked.sort((a,b)=>Number(b.exterior)-Number(a.exterior)||a.c.delta-b.c.delta||b.c.facing-a.c.facing||score(b.source)-score(a.source)||b.c.separation-a.c.separation);
 let hidden=null,final=null;
 for(const t of ranked.slice(0,36)){
  const n=t.n;if(!roles.compare(n).eligible)continue;diagnostic.role++;if(!preview.full(n).eligible)continue;diagnostic.preview++;if(!sweep.compare(n).eligible)continue;diagnostic.estimatedRoles++;
  const targets=Support.graph(original.placements,roots).targets.filter(id=>!t.a.removed.includes(id)),risk=Support.compare(Support.graph(original.placements,roots,targets),Support.graph(n.placements,roots,targets));if(!risk.nonRegression)continue;diagnostic.support++;
  if(!clash.screen(base,n.placements).eligible)continue;diagnostic.clash++;progress('Reviewing exact connected reseated shell '+diagnostic.clash);
  const access=await Access.review({id:'native-shell-reseat-'+diagnostic.clash,placements:n.placements},progress);diagnostic.access++;diagnostic.residuals.push({hash:access.placementHash,residual:access.report.stats.residualParts,blocked:access.report.blockedCore.map(q=>q.partIds),strictExterior:t.exterior,delta:t.c.delta});
  if(access.report.status!==Access.complete||access.report.stats.residualParts||!access.chaptersLdr||access.placementHash!==hash(n.placements)||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory))continue;
  const result={candidate:n,access,originalExterior:t.exterior,originalSource:t.source.foreground.views,removed:t.a.removed,field:t.a.field,delta:t.c.delta,chapters:access.report.chapters.length,...flags};
  if(t.exterior){final=result;break;}if(!hidden)hidden=result;
 }
 if(hash(original.placements)!==originalHash||hash({target:job.target,source:job.source})!==sourceHash)throw Error('Frozen source changed');
 return {final,hidden,summary:{...diagnostic,finalAccepted:!!final,hiddenAssemblyOnly:!!hidden,reason:final?null:hidden?'Complete hidden assembly restores source scores/roles but not original nominal exterior; final withheld.':'No complete source-safe local shell replacement.'},...flags};
}
module.exports=Object.freeze({run});

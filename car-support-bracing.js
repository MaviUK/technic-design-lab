/* Targeted nominal support-path repair: place a real straight liftarm on
 * two already existing free round seats across a verified articulation cut.
 * Source collision, fixed view, role, and provisional sequence gates remain
 * mandatory. This is not a physical strength or working-motion claim. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['connections','cad-bridge','car-support-graph','car-exterior-skin','car-accuracy','car-shape-review','car-exact-source-evaluator','car-hull-surface-depth','car-fascia-visibility','cad-graft-source-clash','car-candidate-access'].map(x=>require('./'+x)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicSupportGraph,root.TechnicCarExteriorSkin,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExactSourceEvaluator,root.TechnicCarHullSurfaceDepth,root.TechnicCarFasciaVisibility,root.TechnicCadGraftSourceClash,root.TechnicCarCandidateAccess]));if(node)module.exports=api;else root.TechnicSupportBracing=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,G,Skin,A,Shape,E,D,V,Clash,Access){
'use strict';
const flags={physicalFitCertified:false,physicalStrengthVerified:false,independentCADAccepted:false},axes=[[1,0,0],[0,1,0],[0,0,1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),abs=a=>a.map(Math.abs),near=(a,b)=>Math.abs(a-b)<1e-6,key=a=>a.map(x=>Math.round(x*10000)/10000).join(','),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),canonical=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),beams=[['43857',2],['32523',3],['32316',5],['32524',7],['40490',9],['32525',11],['41239',13],['32278',15]],kinds=new Set(['beam','frame','connector','panel','curved-panel','technic-brick']);
function directProposals(layout,base,tag,graph){
 const valid=C.validateAssembly(layout.placements),used=new Set(valid.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+'|'+m.port)),ports=layout.placements.map(C.place).filter(p=>kinds.has(p.def.kind)).flatMap(p=>p.ports.filter(t=>t.type==='round'&&near(t.depth,1)&&!used.has(p.id+'|'+t.index)).map(t=>({...t,owner:p.id}))),byFace=new Map(),seen=new Set(),out=[],stats={freeBores:ports.length,cuts:0,coaxialFreePairs:0,directPinGeometries:0};
 for(const p of ports){const k=key(p.center)+'|'+key(abs(p.axis));if(!byFace.has(k))byFace.set(k,[]);byFace.get(k).push(p);}
 for(const cut of graph.cuts.filter(c=>c.detachedStructural>=1).slice(0,32)){
  stats.cuts++;const inside=new Set(cut.allDetachedIds);let count=0;
  for(const h of ports.filter(p=>inside.has(p.owner)))for(const sign of [-1,1]){
   if(count>=48)continue;const axis=abs(h.axis);
   for(const o of byFace.get(key(add(h.center,axis,sign))+'|'+key(axis))??[]){
    if(o.owner===cut.id||o.owner===h.owner||inside.has(o.owner))continue;
    stats.coaxialFreePairs++;const pos=add(h.center,axis,sign/2),sig=key(pos)+'|'+key(axis)+'|'+[h.owner+'|'+h.index,o.owner+'|'+o.index].sort().join(';');
    if(seen.has(sig))continue;seen.add(sig);
    const pin=raw(tag+'-'+out.length+'-direct-pin','2780',pos,axis,axes.find(a=>dot(a,axis)===0));
    try{C.place(pin);}catch(e){continue;}
    out.push({added:[pin],cut:cut.id,cutSize:cut.detachedStructural,part:'2780',distance:0,roots:[{type:'pin-joint',shaft:pin.id,host:h.owner,port:h.index},{type:'pin-joint',shaft:pin.id,host:o.owner,port:o.index}],inside:h.owner,outside:o.owner,method:'direct-pin'});count++;stats.directPinGeometries++;
   }
  }
 }
 out.sort((a,b)=>b.cutSize-a.cutSize||a.added[0].id.localeCompare(b.added[0].id));return {groups:out.slice(0,160),stats};
}
function proposals(layout,base,tag,graph){
 const v=C.validateAssembly(layout.placements),placed=layout.placements.map(C.place),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+'|'+m.port)),occupied=Skin._solidIndex(placed.flatMap(p=>p.cells)),baseIds=new Set(base.placements.map(p=>p.id)),ports=placed.filter(p=>kinds.has(p.def.kind)).flatMap(p=>p.ports.filter(t=>t.type==='round'&&near(t.depth,1)&&!used.has(p.id+'|'+t.index)).map(t=>({...t,owner:p.id,kind:p.def.kind,base:baseIds.has(p.id)}))),byLayer=new Map(),seen=new Set(),out=[],stats={freeBores:ports.length,cuts:0,crossCutPairs:0,nominalBeamClear:0};
 for(const p of ports){const j=abs(p.axis).indexOf(1),k=j+'|'+Math.round(p.center[j]*10000);if(!byLayer.has(k))byLayer.set(k,[]);byLayer.get(k).push(p);}
 for(const cut of graph.cuts.filter(c=>c.detachedStructural>=2).slice(0,8)){stats.cuts++;const inside=new Set(cut.allDetachedIds);let accepted=0;
  for(const h of ports.filter(p=>inside.has(p.owner)))for(const o of byLayer.get(abs(h.axis).indexOf(1)+'|'+Math.round(h.center[abs(h.axis).indexOf(1)]*10000))??[]){
   if(accepted>=120)break;if(o.owner===h.owner||o.owner===cut.id||inside.has(o.owner))continue;
   // Do not put braces through a moving axle, gear or shock, even if it had a nominal seat.
   const delta=add(o.center,h.center,-1),travel=delta.map(Math.abs),j=travel.findIndex(x=>x>1e-6);if(j<0||travel.some((x,i)=>i!==j&&x>1e-6)||travel[j]>14||!near(travel[j],Math.round(travel[j])))continue;
   const d=Math.round(travel[j]),choice=beams.find(([,n])=>n>=d+1&&n<=d+2);if(!choice)continue;stats.crossCutPairs++;
   const axis=abs(h.axis),along=axes[j].map(x=>x*Math.sign(delta[j])),perp=axes.find(a=>dot(a,axis)===0);
   for(const sign of [-1,1])for(let offset=0;offset<=choice[1]-d-1;offset++){
    const pos=add(add(h.center,axis,sign),along,-offset),sig=choice[0]+'|'+key(pos)+'|'+key(axis)+'|'+key(along)+'|'+[h.owner+'|'+h.index,o.owner+'|'+o.index].sort().join(';');if(seen.has(sig))continue;seen.add(sig);
    const id=tag+'-'+out.length,beam=raw(id+'-beam',choice[0],pos,axis,along),pin1=raw(id+'-pin-a','2780',add(h.center,axis,sign/2),axis,perp),pin2=raw(id+'-pin-b','2780',add(o.center,axis,sign/2),axis,perp);
    try{const q=C.place(beam);if(q.cells.some(c=>Skin._solidHit(c,occupied)))continue;C.place(pin1);C.place(pin2);}catch(e){continue;}
    stats.nominalBeamClear++;accepted++;out.push({added:[beam,pin1,pin2],cut:cut.id,cutSize:cut.detachedStructural,part:choice[0],distance:d,roots:[{type:'pin-joint',shaft:pin1.id,host:h.owner,port:h.index},{type:'pin-joint',shaft:pin2.id,host:o.owner,port:o.index},{type:'pin-joint',shaft:pin1.id,host:beam.id,port:offset},{type:'pin-joint',shaft:pin2.id,host:beam.id,port:offset+d}],inside:h.owner,outside:o.owner});
   }
  }
 }
 out.sort((a,b)=>b.cutSize-a.cutSize||a.distance-b.distance||a.part.localeCompare(b.part)||a.added[0].id.localeCompare(b.added[0].id));return {groups:out.slice(0,480),stats};
}
function merge(l,o){const placements=l.placements.concat(o.added),v=C.validateAssembly(placements);if(!v.ok)return null;const previous=C.validateAssembly(l.placements),mat=new Set(v.mates.map(canonical));if(previous.mates.some(m=>!mat.has(canonical(m)))||o.roots.some(r=>!v.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;return {...l,placements,validation:v,bom:C.billOfMaterials(placements),supportBracing:[...(l.supportBracing??[]),{partIds:o.added.map(p=>p.id),acrossCut:o.cut,rootHosts:[o.inside,o.outside],nominalOnly:true}]};}
function improvement(before,after,cut){const oldIds=new Set(before.structuralIds),newVulnerable=after.singlePartVulnerableIds.filter(id=>oldIds.has(id)).length,a=before.cuts.find(c=>c.id===cut),b=after.cuts.find(c=>c.id===cut),cutRemaining=b?.bodyIds.filter(id=>a.bodyIds.includes(id)).length??0,gain=a.bodyIds.length-cutRemaining;
 const beforeBy=new Map(before.cuts.map(c=>[c.id,new Set(c.bodyIds)]));const noOriginalRegress=after.cuts.every(c=>c.bodyIds.filter(id=>oldIds.has(id)).every(id=>beforeBy.get(c.id)?.has(id)));
 return {eligible:gain>0&&noOriginalRegress&&after.largestPartCut<=before.largestPartCut&&after.largestSeatCut<=before.largestSeatCut&&after.criticalPartCuts<=before.criticalPartCuts&&after.unanchored.length<=before.unanchored.length&&after.pinStudUnanchored.length<=before.pinStudUnanchored.length,cut,cutBefore:a.bodyIds.length,cutAfter:cutRemaining,gain,priorVulnerable:before.singlePartVulnerableIds.length,stillVulnerable:newVulnerable,noOriginalRegress};}
async function run(start,base,p,meshes,progress=()=>{}){const ground=start.mount.groundPlaneStuds??0,e=E.create(p,meshes,ground),d=D.ranker(p,meshes,ground),role=V.create(start,p,meshes),clash=Clash.create(meshes),initial=G.inspect(start,base);let current=start,graph=initial,access=null;const accepted=[],diagnostics=[];
 for(let i=0;i<3;i++){if(current.placements.length+3>C.MAX)break;const prior=current,tag='support-bridge-'+start.placements.length+'-'+i,direct=directProposals(prior,base,tag+'-direct',graph),beam=proposals(prior,base,tag,graph),groups=[...direct.groups.slice(0,100),...beam.groups.slice(0,100)],row={...beam.stats,direct:direct.stats,candidates:groups.length,nominal:0,graphEligible:0,sourceEligible:0,fullAccess:0,rejections:{nominal:0,graph:0,sourceRank:0,depthRank:0,roundTrip:0,exterior:0,regions:0,roles:0,clash:0,sourceCompare:0,depthCompare:0,access:0},clashExamples:[]};diagnostics.push(row);for(const o of groups){const n=merge(prior,o);if(!n){row.rejections.nominal++;continue;}row.nominal++;const after=G.inspect(n,base),imp=improvement(graph,after,o.cut);if(!imp.eligible){row.rejections.graph++;continue;}row.graphEligible++;
   const src=e.rankAdditions(prior,o.added),dep=d.rankAdditions(prior,o.added);if(!src.eligible){row.rejections.sourceRank++;continue;}
   if(!dep.eligible){row.rejections.depthRank++;continue;}
   if(!B.verifyRoundTrip(n.placements).unchanged){row.rejections.roundTrip++;continue;}
   if(!A.protectExterior(prior,n,Skin)){row.rejections.exterior++;continue;}
   if(!Shape.preservesRegions(Shape.regionalReview(prior).regions,Shape.regionalReview(n).regions)){row.rejections.regions++;continue;}
   if(!role.compare(n).eligible){row.rejections.roles++;continue;}
   const cl=clash.screen(prior.placements,n.placements);if(!cl.eligible){row.rejections.clash++;if(row.clashExamples.length<5)row.clashExamples.push({method:o.method??'beam',added:o.added.map(p=>({part:p.part,id:p.id,position:p.position,axis:p.axis})),intersections:cl.nonMatingPositiveSurfaceIntersections.slice(0,8)});continue;}
   if(!e.compare(prior,n).eligible){row.rejections.sourceCompare++;continue;}if(!d.compare(prior,n).eligible){row.rejections.depthCompare++;continue;}row.sourceEligible++;row.fullAccess++;const r=await Access.review({id:'support-bridge-'+i,placements:n.placements},progress);if(r.report.stats.residualParts!==0||!r.chaptersLdr||r.report.status!==Access.complete){row.rejections.access++;continue;}current=n;graph=after;access=r;accepted.push({method:o.method??'beam',part:o.part,rootHosts:[o.inside,o.outside],graph:imp,sourceGain:src.gain,depthGain:dep.gain,chapters:r.report.chapters.length});progress('Checked nominal cross-cut brace · '+n.placements.length+' parts');break;
  }if(current===prior)break;
 }
 return {candidate:accepted.length?current:null,access,summary:{start:start.placements.length,end:current.placements.length,accepted,diagnostics,before:G.summary(initial),after:G.summary(graph),source:e.compare(start,current),depth:d.compare(start,current),role:role.compare(current),...flags},...flags};
}
return Object.freeze({directProposals,proposals,merge,improvement,run});});

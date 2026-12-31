/* Exact nominal graph sensitivity only. Removal tests are deliberately
 * hypothetical: no stiffness, load, friction, retention or physical fit is
 * inferred. Gear pitch and tyre contact are not structural fasteners. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicNominalSupportPaths=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Body){'use strict';
const kinds=new Set(['beam','frame','technic-brick','plate','tile','slope','panel','curved-panel','connector']),types=new Set(['pin-joint','stud-pin-joint','stud-clutch','keyed','free-rotation']),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=p=>p.map(x=>Math.round(x*1e6)).join(','),axes=[[1,0,0],[0,1,0],[0,0,1]],axis=p=>p.findIndex(x=>Math.abs(x)>.999999),add=(a,b,n=1)=>a.map((v,i)=>v+n*b[i]),pairKey=(a,b)=>JSON.stringify([a,b].sort()),portKey=(p,d)=>key(p)+'/'+d,sort=a=>[...a].sort(),round=n=>Math.round(n*1e6)/1e6||0,near=(a,b)=>Math.abs(a-b)<1e-7,mirror=p=>[p[0],p[1],-p[2]||0];
const protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']);
const beamIds={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'};
function graph(raw,roots,targets=null){
 const v=C.validateAssembly(raw);if(!v.ok||v.components.length!==1)throw Error('Expected one exactly seated nominal assembly.');
 const placed=raw.map(C.place),ids=new Set(placed.map(p=>p.id)),root=new Set(roots);
 if(!root.size||root.size!==roots.length||roots.some(id=>!ids.has(id)))throw Error('Invalid retained original root IDs.');
 const focus=targets??placed.filter(p=>!root.has(p.id)&&kinds.has(p.def.kind)).map(p=>p.id);
 if(new Set(focus).size!==focus.length||focus.some(id=>!ids.has(id)||root.has(id)))throw Error('Invalid original target IDs.');
 const adj=new Map(placed.map(p=>[p.id,new Map()]));const links=new Map();
 for(const m of v.mates){if(!types.has(m.type))continue;const k=pairKey(m.host,m.shaft),r=links.get(k)??{key:k,a:m.host,b:m.shaft,mates:[]};r.mates.push(m);links.set(k,r);adj.get(m.host).set(m.shaft,k);adj.get(m.shaft).set(m.host,k);}
 const reachable=(skipPart=null,skipLink=null)=>{const seen=new Set(root),q=[...root];while(q.length){const u=q.pop();for(const [n,k] of adj.get(u)){if(n===skipPart||k===skipLink||seen.has(n))continue;seen.add(n);q.push(n);}}return seen;};
 const all=reachable();if(focus.some(id=>!all.has(id)))throw Error('Non-wheel, non-gear target lacks a nominal fastening path to retained chassis roots.');
 const cuts=[],vulnerableParts=new Set(),vulnerableMates=new Set(),membership=new Map(placed.map(p=>[p.id,new Set()]));
 function record(type,id,skipPart,skipLink){
   const seen=reachable(skipPart,skipLink),lost=focus.filter(n=>n!==skipPart&&!seen.has(n));if(!lost.length)return;
   const separated=placed.filter(p=>p.id!==skipPart&&!seen.has(p.id)&&all.has(p.id)).map(p=>p.id);
   const cut={type,id,skipPart,skipLink,lost:sort(lost),separated:sort(separated),count:lost.length};cuts.push(cut);const idx=cuts.length-1;for(const n of separated)membership.get(n).add(idx);
   for(const n of lost)(type==='part'?vulnerableParts:vulnerableMates).add(n);
 }
 for(const p of placed)if(!root.has(p.id)&&all.has(p.id)&&adj.get(p.id).size>1)record('part',p.id,p.id,null);
 for(const l of links.values())if(l.mates.length===1&&(!root.has(l.a)||!root.has(l.b)))record('mate',l.key,null,l.key);
 const rows=t=>cuts.filter(c=>c.type===t),sum=t=>rows(t).reduce((v,c)=>v+c.count,0),max=t=>Math.max(0,...rows(t).map(c=>c.count));
 const summary={rootCount:root.size,targetCount:focus.length,fasteningPairs:links.size,partCutCount:rows('part').length,mateCutCount:rows('mate').length,partLossSum:sum('part'),mateLossSum:sum('mate'),maxPartLoss:max('part'),maxMateLoss:max('mate'),vulnerablePartTargets:sort(vulnerableParts),vulnerableMateTargets:sort(vulnerableMates),scope:'Reachability under exactly one hypothetical nominal mate or non-root part removal. No strength, running fit or actual failure probability.',physicalFitCertified:false};
 return {summary,targets:focus.slice(),cuts,membership,validation:v,placed,roots:root,links};
}
function compare(a,b){
 const as=a.summary,bs=b.summary,sets=['vulnerablePartTargets','vulnerableMateTargets'],metrics=['partLossSum','mateLossSum','maxPartLoss','maxMateLoss'];
 const nonRegression=as.rootCount===bs.rootCount&&as.targetCount===bs.targetCount&&sets.every(k=>bs[k].every(id=>as[k].includes(id)))&&metrics.every(k=>bs[k]<=as[k]);
 const gain=metrics.reduce((n,k)=>n+as[k]-bs[k],0)+sets.reduce((n,k)=>n+as[k].length-bs[k].length,0);
 return {eligible:nonRegression&&gain>0,nonRegression,gain,before:as,after:bs,physicalFitCertified:false};
}
function cross(g,a,b){
 const A=g.membership.get(a),D=g.membership.get(b),q=new Set([...A,...D]);let count=0,part=0,mate=0;
 for(const k of q){if(A.has(k)===D.has(k))continue;const c=g.cuts[k];if(c.skipPart===a||c.skipPart===b)continue;count+=c.count;if(c.type==='part')part+=c.count;else mate+=c.count;}
 return {count,part,mate};
}
function proposals(layout,g,tag,{limit=180}={}){
 if(!Number.isInteger(limit)||limit<1||limit>900)throw Error('Invalid reinforcement search bound.');
 const used=new Set(g.validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),pmap=new Map(),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),solid=Skin._solidIndex(g.placed.flatMap(p=>p.cells)),seen=new Set(),stats={freeBores:0,crossCutPairs:0,mirroredPairs:0,nominalEnvelopeClear:0,groups:0};
 const ground=layout.mount.groundPlaneStuds,L=layout.dimensions.lengthStuds;
 for(const h of g.placed){if(protectedIds.has(h.id)||protectedRoles.has(appearance[h.id])||!kinds.has(h.def.kind))continue;for(const port of h.ports){const d=axis(port.axis);if(d<0||port.type!=='round'||port.depth!==1||used.has(port.id))continue;const k=portKey(port.center,d);if(!pmap.has(k))pmap.set(k,[]);pmap.get(k).push(port);stats.freeBores++;}}
 const unique=(p,d)=>{const a=pmap.get(portKey(p,d));return a?.length===1?a[0]:null;};
 const nearHull=box=>{if(box.min[0]<-.5||box.max[0]>L+.5)return false;return [box.min[0],(box.min[0]+box.max[0])/2,box.max[0]].every(x=>{const s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return s&&[s.top,s.bottom,s.planWidth].every(Number.isFinite)&&box.max[1]<=ground+s.top+.5&&box.min[1]>=ground+s.bottom-.5&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))<=s.planWidth/2+.5;});};
 const raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
 function beam(a,b,d,t,sign,n,offset,id){
   let [u,v]=[a,b].sort((x,y)=>x.center[t]-y.center[t]),distance=v.center[t]-u.center[t],base=add(add(u.center,axes[t],-offset),axes[d],sign),part=raw(id,beamIds[n],base,axes[d],axes[t]),bp=part.position.every(v=>Number.isSafeInteger(v*2))?C.place(part):null;if(!bp)return null;if(!bp.cells.every(c=>nearHull(c.box)&&Body.reserveFits(layout,c.box)&&!Skin._solidHit(c,solid)))return null;
   const added=[part],roots=[],ports=[u,v];
   for(const [i,r] of ports.entries()){const pos=add(r.center,axes[d],sign),seat=bp.ports.find(p=>key(p.center)===key(pos));if(!seat)return null;const pin=raw(id+'-pin-'+i,'2780',add(r.center,axes[d],sign*.5),axes[d],axes[t]);added.push(pin);roots.push({type:'pin-joint',shaft:pin.id,host:r.owner,port:r.index},{type:'pin-joint',shaft:pin.id,host:id,port:seat.index});}
   return {added,roots,hosts:ports.map(x=>x.owner),positions:ports.map(x=>x.center),n,d,t,sign,offset};
 }
 const output=[];
 for(const row of pmap.values()){if(row.length!==1)continue;const a=row[0],d=axis(a.axis);
  for(let t=0;t<3;t++){if(t===d)continue;for(let distance=1;distance<=14;distance++){
   const b=unique(add(a.center,axes[t],distance),d);if(!b||a.owner===b.owner)continue;const risk=cross(g,a.owner,b.owner);if(!risk.count)continue;stats.crossCutPairs++;
   const ma=unique(mirror(a.center),d),mb=unique(mirror(b.center),d);if(!ma||!mb||ma.owner===mb.owner)continue;
   const self=new Set([a.id,b.id]).size===new Set([a.id,b.id,ma.id,mb.id]).size;
   if(!self&&new Set([a.id,b.id,ma.id,mb.id]).size!==4)continue;
   // A centre-line brace is permitted if its exact envelope is mirrored;
   // a transverse single beam must be centred and may not overhang one side.
   const sourceKey=[a.id,b.id].sort().join('|'),mirrorKey=[ma.id,mb.id].sort().join('|');if(!self&&sourceKey>mirrorKey)continue;
   const mirrorRisk=self?{count:0,part:0,mate:0}:cross(g,ma.owner,mb.owner);if(!self&&!mirrorRisk.count)continue;stats.mirroredPairs++;
   for(const n of [distance+1,distance+2].filter(x=>beamIds[x]))for(const offset of n===distance+1?[0]:[0,1])for(const sign of [-1,1]){
     if(self&&t===2&&n!==distance+1)continue;if(self&&d===2)continue;
     const serial=tag+'-'+stats.nominalEnvelopeClear+'-'+d+'-'+t+'-'+sign+'-'+offset+'-'+n,first=beam(a,b,d,t,sign,n,offset,serial+'-a');if(!first)continue;
     const second=self?null:beam(ma,mb,d,t,d===2?-sign:sign,n,t===2?n-distance-1-offset:offset,serial+'-b');if(!self&&!second)continue;
     const group=[first,...(second?[second]:[])],added=group.flatMap(x=>x.added),roots=group.flatMap(x=>x.roots),shape=added.map(p=>[p.part,key(p.position),axis(p.axis),axis(p.along)]).sort().join('|');
     if(seen.has(shape)||!added.every(p=>p.position.every(v=>Number.isSafeInteger(v*2)))||!B.audit(added).complete||layout.placements.length+added.length>C.LEGACY_GENERATION_MAX)continue;seen.add(shape);stats.nominalEnvelopeClear++;
     output.push({added,roots,hosts:group.flatMap(x=>x.hosts),braces:group.map(x=>x.added[0].id),risk:{count:risk.count+mirrorRisk.count,part:risk.part+mirrorRisk.part,mate:risk.mate+mirrorRisk.mate},d,t,n,region:Math.floor(4*(a.center[0]+b.center[0])/2/L)});
   }
  }}
 }
 // First-class alternate fastening: an unused coaxial pair of adjacent
 // old round bores can accept a genuine second pin without any new surface.
 // The exact validator and source clash test still decide acceptance.
 for(const row of pmap.values()){if(row.length!==1)continue;const a=row[0],d=axis(a.axis),b=unique(add(a.center,axes[d]),d);if(!b||a.owner===b.owner)continue;
   const risk=cross(g,a.owner,b.owner);if(!risk.count)continue;const ma=unique(mirror(a.center),d),mb=unique(mirror(b.center),d);if(!ma||!mb||ma.owner===mb.owner)continue;const self=new Set([a.id,b.id,ma.id,mb.id]).size===2;
   if(!self&&(new Set([a.id,b.id,ma.id,mb.id]).size!==4||[a.id,b.id].sort().join('|')>[ma.id,mb.id].sort().join('|')))continue;
   const other=self?{count:0,part:0,mate:0}:cross(g,ma.owner,mb.owner);if(!self&&!other.count)continue;
   const id=tag+'-direct-'+stats.nominalEnvelopeClear,make=(u,v,suffix)=>{const pos=u.center.map((x,i)=>(x+v.center[i])/2),p=raw(id+suffix,'2780',pos,axes[d],axes[(d+1)%3]);return {p,r:[u,v].map(q=>({type:'pin-joint',shaft:p.id,host:q.owner,port:q.index}))};},one=make(a,b,'-a'),two=self?null:make(ma,mb,'-b'),z=[one,...(two?[two]:[])],added=z.map(q=>q.p),roots=z.flatMap(q=>q.r),shape=added.map(p=>[p.part,key(p.position),d].join('/')).sort().join('|');
   if(seen.has(shape)||!B.audit(added).complete||layout.placements.length+added.length>C.LEGACY_GENERATION_MAX)continue;seen.add(shape);stats.nominalEnvelopeClear++;
   output.push({added,roots,hosts:roots.map(r=>r.host),braces:[],risk:{count:risk.count+other.count,part:risk.part+other.part,mate:risk.mate+other.mate},d,t:d,n:0,region:Math.floor(4*(a.center[0]+b.center[0])/2/L)});
 }
 const bins=new Map();for(const o of output){const k=[o.d,o.t,o.region].join('/');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}
 for(const a of bins.values())a.sort((a,b)=>b.risk.part-a.risk.part||b.risk.count-a.risk.count||a.added.length-b.added.length||a.n-b.n||a.added[0].id.localeCompare(b.added[0].id));
 const groups=[];for(let i=0;groups.length<limit;i++){let any=false;for(const a of bins.values())if(a[i]){any=true;groups.push(a[i]);if(groups.length===limit)break;}if(!any)break;}stats.groups=groups.length;
 return {groups,stats};
}
function merge(parent,g,o){
 const rows=parent.placements.concat(o.added),v=C.validateAssembly(rows),old=new Set(v.mates.map(m=>JSON.stringify(m))),newIds=new Set(o.added.map(p=>p.id)),newMates=v.mates.filter(m=>newIds.has(m.host)||newIds.has(m.shaft));
 if(!v.ok||v.components.length!==1||newIds.size!==o.added.length||!g.validation.mates.every(m=>old.has(JSON.stringify(m)))||newMates.length!==o.roots.length||!o.roots.every(r=>newMates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)return null;
 const e=parent.exteriorSkin??{},ids=[...(e.partIds??[]),...o.added.map(p=>p.id)],record={mode:'nominal-support-loop-brace',partIds:o.added.map(p=>p.id),braceIds:o.braces,roots:o.roots,hosts:o.hosts,physicalFitCertified:false};
 return {...parent,placements:rows,validation:v,bom:C.billOfMaterials(rows),exteriorSkin:{...e,partIds:ids,groups:[...(e.groups??[]),record],appearance:{...e.appearance,...Object.fromEntries(o.braces.map(id=>[id,'body']))},addedParts:ids.length},researchSupportLoops:{groups:[...(parent.researchSupportLoops?.groups??[]),record],physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({graph,compare,cross,proposals,merge});
});

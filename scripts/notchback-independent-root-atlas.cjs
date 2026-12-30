'use strict';
const fs=require('node:fs'),C=require('../connections'),B=require('../cad-bridge'),Parts=require('../parts'),Native=require('../cad-native-parts'),Body=require('../car-scale-bodywork'),H=require('../car-access-sha256'),A=require('node:assert/strict'),P=require('node:path'),Support=require('../car-nominal-support-paths');
const Assets=require('../car-browser-native-assets'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-grouped-source-research'),FV=require('../car-fascia-visibility');
(async()=>{
const [dir,out]=process.argv.slice(2),j=JSON.parse(fs.readFileSync(P.join(dir,'frozen-job.json'))),o=j.incumbent,v=C.validateAssembly(o.placements);A(v.ok);A.equal(H.hash(JSON.stringify(o.placements)),'3c7964f0af05e46ff1c4398b6cdc81d31abc5a876d6fcb3376402cf42d370ca6');A.equal(o.placements.length,477);
const targets=['fascia-1','fascia-3'],rem=new Set(v.mates.filter(m=>targets.includes(m.host)).map(m=>m.shaft));A.equal(rem.size,4);const kept=o.placements.filter(p=>!rem.has(p.id)),old=v.mates.filter(m=>!rem.has(m.host)&&!rem.has(m.shaft)),used=new Set(old.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),placed=kept.map(C.place),cells=placed.filter(p=>!p.rod).flatMap(p=>p.cells);
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],round=x=>Math.round(x*1e6)/1e6||0,r=a=>a.map(round),abs=a=>a.map(Math.abs),add=(a,b,s=1)=>a.map((v,i)=>round(v+s*b[i])),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=JSON.stringify,bore=(p,a)=>key([r(p),abs(a)]),mirror=a=>[a[0],a[1],-a[2]||0],raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),orth=n=>dirs.find(d=>dot(d,n)===0),overlap=(a,b)=>a.some(c=>b.some(d=>C.cellOverlap(c,d))),eligible=t=>t.type==='round'&&t.depth===1,protectedRoles=new Set(['glass','headlight','rear-lamp','grille','front-bumper','rear-bumper','side-window','windscreen','rear-window']),roles={...o.fascia?.appearance,...o.featureBodywork?.appearance,...o.cabinGlazing?.appearance,...o.endGlazing?.appearance};
const all=new Map(),free=new Map(),portSig=(q,reflect)=>[r(reflect?mirror(q.center):q.center),abs(reflect?mirror(q.axis):q.axis),q.type,q.depth],boxSig=(q,reflect)=>{const a=reflect?mirror(q.min):q.min,b=reflect?mirror(q.max):q.max;return [r(a.map((x,i)=>Math.min(x,b[i]))),r(a.map((x,i)=>Math.max(x,b[i])))];};
for(const p of placed)for(const t of p.ports.filter(eligible)){const k=bore(t.center,t.axis),a=all.get(k)??[];a.push(t);all.set(k,a);}
for(const [k,a] of all)if(a.length===1&&!used.has(a[0].id)&&!targets.includes(a[0].owner)&&!a[0].owner.startsWith('upper-bonnet-support-0-')&&!protectedRoles.has(roles[a[0].owner]))free.set(k,a[0]);
const sig=(parts,reflect=false)=>parts.map(p=>{const q=C.place(p);return key([p.part,q.cells.map(t=>boxSig(t.box,reflect)).sort((a,b)=>key(a).localeCompare(key(b))),q.ports.map(t=>portSig(t,reflect)).sort((a,b)=>key(a).localeCompare(key(b))),q.rod?boxSig(q.rod.box,reflect):null]);}).sort().join('|');
const stock=Object.values(Parts.byId).filter(p=>Native.parts[p.id]&&['beam','connector','frame','panel','curved-panel','technic-brick'].includes(p.kind)).map(p=>p.id),templates=[];
for(const part of stock)for(const axis of dirs)for(const along of dirs){if(dot(axis,along))continue;try{const p=raw('template',part,[0,0,0],axis,along),q=C.place(p);if(q.ports.filter(eligible).length>=2&&q.cells.length)templates.push({p,q});}catch(e){}}
let serial=0;const reports=[],groups=[];fs.mkdirSync(out,{recursive:true});
 const assets=await Assets.load(async p=>new Response(fs.readFileSync(P.join(P.resolve(__dirname,'..'),p)))),prepared=N.prepare(j.target,j.source),exact=Exact.create(prepared,assets,o.mount.groundPlaneStuds),originalScore=exact.score(o),preview=FV.createEstimatedPreviewGuard(o,prepared,assets),sourceGate=x=>x?.eligible&&x.guardedViews===4&&x.foreground?.eligible&&x.foreground.guardedViews===4;
for(const id of targets){const t=placed.find(p=>p.id===id),seats=t.ports.filter(p=>eligible(p)&&!used.has(p.id)),frontPlane=Math.min(...t.cells.map(c=>c.box.min[0])),seen=new Set(),options=[],firstLinks=new Map(),stats={target:id,frontPlane,seats:seats.length,templateCount:templates.length,poses:0,free:0,rooted:0,pairs:0,firstLinksTested:0,firstLinksVisibleRejected:0,directVisibleRejected:0,relayVisibleRejected:0};
  const targetPins=[...new Set(v.mates.filter(m=>m.host===id).map(m=>m.shaft))],targetRemoved=new Set(targetPins),partial={...o,placements:o.placements.filter(p=>!targetRemoved.has(p.id))},guardCache=new Map();
  const preserves=parts=>{const k=key(parts.map(p=>[p.part,p.position,p.axis,p.along]).sort((a,b)=>key(a).localeCompare(key(b))));if(guardCache.has(k))return guardCache.get(k);let ok=false;try{ok=preview.additive({...partial,placements:partial.placements.concat(parts)},targetPins).eligible;}catch{}guardCache.set(k,ok);return ok;};
 for(const a of seats)for(const sign of [-1,1])for(const {p,q} of templates)for(const b of q.ports.filter(p=>eligible(p)&&same(abs(p.axis),abs(a.axis)))){
  const pos=add(add(a.center,a.axis,sign),b.center,-1),k=key([p.part,pos,p.axis,p.along]);if(seen.has(k))continue;seen.add(k);stats.poses++;const carrier=raw('notch-anchor-'+serial++,p.part,pos,p.axis,p.along);let x;try{x=C.place(carrier)}catch(e){continue;}if(x.cells.some(c=>c.box.min[0]<frontPlane-1e-6||cells.some(d=>C.cellOverlap(c,d))||!Body.reserveFits(o,c.box)))continue;stats.free++;
  const hits=[];for(const target of seats)for(const sign of [-1,1]){const seat=x.ports.find(k=>eligible(k)&&same(k.center,add(target.center,target.axis,sign))&&same(abs(k.axis),abs(target.axis)));if(seat)hits.push({target,seat,sign});}
  for(const h of hits)for(const c of x.ports.filter(p=>eligible(p)&&p.id!==h.seat.id))for(const sign of [-1,1]){
   const root=free.get(bore(add(c.center,c.axis,sign),c.axis)),pinA=raw('notch-target-pin-'+serial++,'2780',add(h.target.center,h.target.axis,h.sign*.5),h.target.axis,orth(h.target.axis)),pinB=raw('notch-bridge-pin-'+serial++,'2780',add(c.center,c.axis,sign*.5),c.axis,orth(c.axis));
   if(root){const parts=[carrier,pinA,{...pinB,id:'notch-root-pin-'+serial++}];if(B.audit(parts).complete&&preserves(parts)){options.push({parts,root:root.id,rootHost:root.owner,target:h.target.id,targetZ:h.target.center[2],carrier:carrier.id,signature:sig(parts),mirror:sig(parts,true),complexity:x.cells.length});stats.rooted++;}else stats.directVisibleRejected++;}
   if(!h.target.center[2]||x.cells.length>20||pinA.position[0]<h.target.center[0])continue;
   // First carrier behind protected grille; record the exact opposite
   // socket centre needed by a second hidden carrier, not guessed holes.
   const first=[carrier,pinA,pinB];stats.firstLinksTested++;if(!preserves(first)){stats.firstLinksVisibleRejected++;continue;}const k=bore(add(c.center,c.axis,sign),c.axis),f={parts:first,target:h.target.id,targetZ:h.target.center[2],carrier:carrier.id,complexity:x.cells.length,cells:x.cells,shape:key([carrier.part,Math.sign(h.target.center[2]),h.target.center])},rows=firstLinks.get(k)||[];
   if(!rows.some(q=>q.shape===f.shape&&same(q.parts[0].position,carrier.position)&&same(q.parts[0].axis,carrier.axis)&&same(q.parts[0].along,carrier.along))){
    rows.push(f);rows.sort((a,b)=>a.complexity-b.complexity||a.shape.localeCompare(b.shape));if(rows.length>36)rows.pop();firstLinks.set(k,rows);
   }
  }
 }
 // Two hidden carriers on each side of the horizontal grille, linked by
 // a real seated 2L pin. A direct single carrier has no rooted route on
 // the backside; search the independently rooted carrier from its other end.
 {
  const rootPorts=[...free.values()].filter(p=>p.center[0]>=frontPlane&&p.center[0]<=17&&p.center[1]>=2&&p.center[1]<=16&&Math.abs(p.center[2])<=8),rootTemplates=templates.filter(q=>q.q.cells.length<=20),seenPos=new Set(),family=new Map(),relayStats={target:id,firstLinkSeats:firstLinks.size,firstLinkOptions:[...firstLinks.values()].reduce((n,a)=>n+a.length,0),rootPorts:rootPorts.length,templates:rootTemplates.length,poses:0,portCompatible:0,free:0,joins:0};
  for(const rootPort of rootPorts)for(const sign of [-1,1])for(const {p,q} of rootTemplates)for(const socket of q.ports.filter(x=>eligible(x)&&same(abs(x.axis),abs(rootPort.axis)))){
   const pos=add(add(rootPort.center,rootPort.axis,sign),socket.center,-1),poseKey=key([p.part,pos,p.axis,p.along]);if(seenPos.has(poseKey))continue;seenPos.add(poseKey);relayStats.poses++;
   // Cheap port arithmetic before instantiating the nominal occupied cells.
   const hits=q.ports.filter(x=>eligible(x)&&x.id!==socket.id&&firstLinks.has(bore(add(pos,x.center),x.axis)));if(!hits.length)continue;relayStats.portCompatible++;
   const relay=raw('notch-anchor-relay-'+serial++,p.part,pos,p.axis,p.along);let rp;try{rp=C.place(relay)}catch(e){continue;}
   if(rp.cells.some(c=>c.box.min[0]<frontPlane-1e-6||cells.some(d=>C.cellOverlap(c,d))||!Body.reserveFits(o,c.box)))continue;relayStats.free++;
   const bridges=rp.ports.filter(x=>eligible(x)&&firstLinks.has(bore(x.center,x.axis)));
   for(const bridge of bridges)for(const rootSocket of rp.ports.filter(x=>eligible(x)&&x.id!==bridge.id))for(const rootSign of [-1,1]){
    const rootPort=free.get(bore(add(rootSocket.center,rootSocket.axis,rootSign),rootSocket.axis));if(!rootPort||rootPort.center[0]<frontPlane||rootPort.center[0]>17)continue;
    for(const f of firstLinks.get(bore(bridge.center,bridge.axis))){
     if(overlap(rp.cells,f.cells)||same(f.parts[2].position,add(rootSocket.center,rootSocket.axis,rootSign*.5)))continue;
     const rootPin=raw('notch-root-pin-'+serial++,'2780',add(rootSocket.center,rootSocket.axis,rootSign*.5),rootSocket.axis,orth(rootSocket.axis)),parts=f.parts.concat(relay,rootPin);
     if(!B.audit(parts).complete)continue;if(!preserves(parts)){stats.relayVisibleRejected++;continue;}
      const k=rootPort.owner+'|'+Math.sign(f.targetZ)+'|'+f.parts[0].part+'|'+relay.part,row={parts,root:rootPort.id,rootHost:rootPort.owner,target:f.target,targetZ:f.targetZ,carrier:f.carrier,signature:sig(parts),mirror:sig(parts,true),complexity:f.complexity+rp.cells.length},rows=family.get(k)||[];
     if(rows.some(x=>x.signature===row.signature))continue;rows.push(row);rows.sort((a,b)=>a.complexity-b.complexity||a.signature.localeCompare(b.signature));if(rows.length>30)rows.pop();family.set(k,rows);relayStats.joins++;
    }
   }
  }
  options.push(...[...family.values()].flat());stats.threeHop=relayStats;stats.threeHopRetained=options.length;console.log('NOTCH_THREE_HOP_JOIN '+JSON.stringify(relayStats));
 }
 const unique=new Map();for(const p of options)if(!unique.has(p.signature))unique.set(p.signature,p);
 const pairs=[],usedPairs=new Set(),paired=(p,q,mirrored)=>{if(!q||p.signature===q.signature||p.target===q.target||p.root===q.root||p.rootHost===q.rootHost||p.targetZ*q.targetZ>=0||p.parts.filter(x=>x.part!=='2780').some(x=>q.parts.filter(y=>y.part!=='2780').some(y=>overlap(C.place(x).cells,C.place(y).cells))))return;const k=[p.signature,q.signature].sort().join('~');if(usedPairs.has(k))return;usedPairs.add(k);pairs.push({parts:p.parts.concat(q.parts),root:[p.root,q.root],rootHosts:[p.rootHost,q.rootHost],target:[p.target,q.target],complexity:p.complexity+q.complexity,mirrored});};
 for(const p of unique.values())paired(p,unique.get(p.mirror),true);
 // If mirrored hidden carriers share one host, also try different hidden
 // supports on opposite sides. Exact visible photo/role and support gates
 // still refuse any asymmetric visible regression.
 const ordered=[...unique.values()].sort((a,b)=>a.complexity-b.complexity||a.signature.localeCompare(b.signature)),families=new Map();for(const p of ordered){const k=p.rootHost+'|'+Math.sign(p.targetZ),a=families.get(k)||[];if(a.length<12)a.push(p);families.set(k,a);}
 const diverse=[...families.values()].flat();for(const p of diverse.filter(x=>x.targetZ<0))for(const q of diverse.filter(x=>x.targetZ>0))paired(p,q,false);
 pairs.sort((a,b)=>Number(b.mirrored)-Number(a.mirrored)||a.complexity-b.complexity||key(a.parts).localeCompare(key(b.parts)));stats.unique=unique.size;stats.pairs=pairs.length;stats.mirrored=pairs.filter(p=>p.mirrored).length;reports.push(stats);groups.push(pairs);console.log('NOTCH_DISTINCT_TARGET '+JSON.stringify(stats));
}

 // Exact pinned native silhouettes, applied to separately modified target
 // pairs before limiting the structural combinations. No held-out cameras
 // are loaded here. All shortlisted combinations still repeat the ordinary
 // full exact source and role checks later.
 
 const sourceRank=(layout,parts)=>{const x=N.compareSourceScores(originalScore,exact.groupedScore(layout,parts)),views=x.views.filter(q=>!q.advisory),foreground=x.foreground?.views.filter(q=>!q.advisory)||[],loss=views.concat(foreground).reduce((n,q)=>n+Math.max(0,q.before-q.after),0),gain=views.reduce((n,q)=>n+q.after-q.before,0);return {ok:!!sourceGate(x),loss,gain,views:views.map(q=>({id:q.id,before:q.before,after:q.after}))};};
 const sourceGroups=[];
 for(let index=0;index<groups.length;index++){
  const id=targets[index],targetPins=new Set(v.mates.filter(m=>m.host===id).map(m=>m.shaft)),partial={...o,placements:o.placements.filter(p=>!targetPins.has(p.id))},rows=[],stats={target:id,proposed:groups[index].length,scored:0,sourceQualified:0,previewTested:0,previewQualified:0,clipped:0};
  // Keep diverse root families before the expensive scoring budget.
  const fam=new Map();for(const p of groups[index]){const k=JSON.stringify(p.rootHosts),a=fam.get(k)||[];a.push(p);fam.set(k,a);}
  const order=[];for(let i=0;i<Math.max(0,...[...fam.values()].map(x=>x.length))&&order.length<2400;i++)for(const a of fam.values())if(a[i]&&order.length<2400)order.push(a[i]);
  for(const p of order){try{const score=sourceRank(partial,[p.parts]);stats.scored++;if(score.ok){stats.sourceQualified++;const candidate={...partial,placements:partial.placements.concat(p.parts)},guard=preview.additive(candidate,[...targetPins]);stats.previewTested++;if(guard.eligible){stats.previewQualified++;rows.push({...p,score,previewOK:true});}}}catch(e){stats.clipped++;}}
  rows.sort((a,b)=>Number(b.score.ok)-Number(a.score.ok)||a.score.loss-b.score.loss||b.score.gain-a.score.gain||Number(b.mirrored)-Number(a.mirrored)||a.complexity-b.complexity);
  stats.best=rows.slice(0,5).map(p=>({rootHosts:p.rootHosts,score:p.score,complexity:p.complexity,mirrored:p.mirrored}));sourceGroups.push(rows);console.log('NOTCH_SOURCE_PAIR_RANK '+JSON.stringify(stats));
 }
 const keptLayout={...o,placements:kept};
const roots=j.base.placements.map(p=>p.id),focus=Support.graph(o.placements,roots).targets.filter(id=>!rem.has(id)),before=Support.graph(o.placements,roots,focus),rows=[];let combinations=0,nominalValid=0,supportReject=0;
function stratified(g){const f=new Map();for(const p of g){const k=JSON.stringify(p.rootHosts),a=f.get(k)||[];if(a.length<12)a.push(p);f.set(k,a);}const rows=[];for(let i=0;i<12;i++)for(const a of f.values())if(a[i])rows.push(a[i]);return rows;}
const [left,right]=sourceGroups.map(stratified);let sourceCombinedTested=0,sourceCombinedRejected=0;outer:for(const p of left.slice(0,140))for(const q of right.slice(0,140)){if(p.root.some(x=>q.root.includes(x))||p.parts.some(x=>q.parts.some(y=>overlap(C.place(x).cells,C.place(y).cells))))continue;combinations++;const parts=p.parts.concat(q.parts);let rank;try{rank=sourceRank(keptLayout,[p.parts,q.parts]);}catch(e){sourceCombinedRejected++;continue;}sourceCombinedTested++;if(!rank.ok){sourceCombinedRejected++;continue;}const raw=kept.concat(parts),a=C.validateAssembly(raw);if(!a.ok||!old.every(m=>a.mates.some(q=>same(m,q)))||a.mates.length!==old.length+parts.filter(x=>x.part==='2780').length*2||!B.verifyRoundTrip(raw).unchanged)continue;nominalValid++;const support=Support.compare(before,Support.graph(raw,roots,focus));if(!support.nonRegression){supportReject++;continue;}rows.push({parts,complexity:p.complexity+q.complexity,rootHosts:[p.rootHosts,q.rootHosts],rank,groupSizes:[p.parts.length,q.parts.length],mirrored:p.mirrored&&q.mirrored});if(rows.length>=80)break outer;}
fs.writeFileSync(P.join(out,'report.json'),JSON.stringify({reports,combinations,sourceCombinedTested,sourceCombinedRejected,nominalValid,supportReject,supportQualified:rows.length,releaseEligible:false,physicalFitCertified:false}));fs.writeFileSync(P.join(out,'plans.json'),JSON.stringify(rows));console.log('NOTCH_INDEPENDENT_ROOT_ATLAS '+JSON.stringify({combinations,sourceCombinedTested,sourceCombinedRejected,nominalValid,supportReject,supportQualified:rows.length,pairs:groups.map(x=>x.length),releaseEligible:false,physicalFitCertified:false}));

})().catch(e=>{console.error(e);process.exitCode=1;});

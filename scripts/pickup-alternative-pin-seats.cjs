/* Original pickup bonnet: exact alternative pin seats without altering the
 * body panels or the nominal host graph. A bounded diagnostic, not a release. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),Visibility=require('../car-fascia-visibility'),D=require('../car-native-long-rear-axle'),Rank=require('../car-calibrated-append-ranker');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(a,b)=>Math.abs(a-b)<1e-7,length=v=>Math.hypot(...v),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),pos=(a,b)=>a.map((x,i)=>(x+b[i])/2),axis=[ [1,0,0],[0,1,0],[0,0,1] ],partsOf=r=>r.report.blockedCore.flatMap(g=>g.partIds).sort(),pinMates=(v,id)=>v.mates.filter(m=>m.shaft===id&&m.type==='pin-joint'),sig=m=>[m.shaft,m.host,m.port,m.type,m.friction??null].join('|'),eq=(a,b)=>same(a.slice().sort(),b.slice().sort()),linked=m=>m.map(x=>x.host).sort();
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),b=read('model'),job=read('refinement-job'),manifest=read('mesh-source-report').manifest,prior=b.result,original=prior.placements,v0=C.validateAssembly(original),all=new Set(original.map(p=>p.id)),originalBy=new Map(original.map(p=>[p.id,p])),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),prep=N.prepare(job.target,job.source),ground=prior.mount.groundPlaneStuds??0,nominal=N.sourceEvaluator(prep),native=E.create(prep,mesh,ground),fixed=Rank.create(job.source,['left','front','rear','top'].map(id=>manifest.find(v=>v.view===id&&v.usedForBuild)),mesh,ground,prior.dimensions.lengthStuds,b.plan.scale.requestedRatio*.008),clash=Clash.create(mesh),visibility=Visibility.create(prior,prep,mesh);
 A.equal(b.profile,'pickup');A(v0.ok);const start=await Access.review({id:'pickup-frozen-pin-seat-origin',placements:original}),oldCore=partsOf(start),oldBlocked=new Set(oldCore);A.equal(oldCore.length,38);
 const stats={generated:0,duplicateOrNoop:0,staticRejected:0,accessReviewed:0,noAccessGain:0,newTrapped:0,observedWithheld:0,sourceClashWithheld:0,acceptedStates:0},trials=[],seen=new Set(),budget={first:24,second:12,beam:2};
 function state(moves){const ids=[...moves.keys()].sort(),retained=original.filter(p=>!moves.has(p.id)),raw=retained.concat(ids.map(k=>moves.get(k)));return {moves,ids,retained,raw};}
 function exactStatic(s){
   const a=C.validateAssembly(s.raw);if(!a.ok||a.components.length!==1||!B.audit(s.raw).complete||!B.verifyRoundTrip(s.raw).unchanged)return false;
   if(!eq(a.mates.filter(m=>!s.moves.has(m.shaft)).map(sig),v0.mates.filter(m=>!s.moves.has(m.shaft)).map(sig)))return false;
   return s.ids.every(id=>{const p=pinMates(a,id),q=pinMates(v0,id);return p.length===2&&q.length===2&&same(linked(p),linked(q));})&&C.validateAssembly(s.retained).ok;
 }
 function options(s,report){
   const v=C.validateAssembly(s.raw),by=new Map(s.raw.map(p=>[p.id,p])),placed=new Map(s.raw.map(p=>[p.id,C.place(p)])),impact=new Map();
   for(const g of report.report.blockedCore)for(const p of g.paths)for(const q of p.blockers)impact.set(q.groupId,(impact.get(q.groupId)||0)+1);
   const occupied=new Map();for(const m of v.mates)if(Number.isInteger(m.port)){const k=m.host+'/'+m.port;if(!occupied.has(k))occupied.set(k,[]);occupied.get(k).push(m.shaft);}
   const out=[];
   for(const id of partsOf(report)){
     const p=by.get(id),mates=pinMates(v,id);if(p?.part!=='2780'||s.moves.has(id)||!oldBlocked.has(id)||mates.length!==2||mates[0].host===mates[1].host)continue;
     const [a,b]=mates.map(m=>placed.get(m.host));if(!a||!b||!a.ports||!b.ports)continue;
     // An alternative must occupy two exact free one-stud round through-holes
     // on the same two original hosts, separated by one stud along their axis.
     for(const u of a.ports)for(const w of b.ports){
       if(u.type!=='round'||w.type!=='round'||!near(u.depth,1)||!near(w.depth,1)||!near(Math.abs(dot(u.axis,w.axis)),1))continue;
       const delta=sub(u.center,w.center);if(!near(length(delta),1)||!near(Math.abs(dot(delta,u.axis)),1))continue;
       if([[a.id,u.index],[b.id,w.index]].some(([host,index])=>(occupied.get(host+'/'+index)||[]).some(k=>k!==id)))continue;
       const at=pos(u.center,w.center),newAxis=near(Math.abs(dot(p.axis,u.axis)),1)?p.axis.slice():u.axis.slice(),along=near(dot(p.along,newAxis),0)?p.along.slice():axis.find(x=>near(dot(x,newAxis),0)).slice();
       const q={...p,position:at,axis:newAxis,along};if(same(q,p))continue;
       const distance=length(sub(p.position,q.position)),key=JSON.stringify([id,q.position,q.axis,q.along]);
       if(out.some(x=>x.key===key))continue;out.push({id,q,hostIds:[mates[0].host,mates[1].host],oldPorts:mates.map(m=>m.port),newPorts:[u.index,w.index],impact:impact.get(id)||0,distance,key});
     }
   }
   return out.sort((a,b)=>b.impact-a.impact||a.distance-b.distance||a.key.localeCompare(b.key));
 }
 function observed(s){
   const q={...prior,placements:s.raw,validation:C.validateAssembly(s.raw),bom:C.billOfMaterials(s.raw)},n=nominal.compare(prior,q),e=native.compare(prior,q),cal=fixed.compare(prior,q),f=visibility.compare(q,s.ids);
   if(!n.eligible||n.guardedViews!==4||!e.eligible||e.guardedViews!==4||!e.foreground?.eligible||e.foreground.guardedViews!==4||!cal.eligible||!f.eligible)return null;
   const sourceClash=clash.screen(s.retained,s.raw);
   if(!sourceClash.eligible)return {sourceClashWithheld:true};
   return {q,n,e,cal,f,sourceClash};
 }
 async function search(s,report,max){
   const rows=options(s,report);stats.generated+=rows.length;const states=[];
   for(const move of rows.slice(0,max)){
     const m=new Map(s.moves);m.set(move.id,move.q);const next=state(m),key=JSON.stringify([...m.entries()].sort(([a],[b])=>a.localeCompare(b)));if(seen.has(key)){stats.duplicateOrNoop++;continue;}seen.add(key);
     if(!exactStatic(next)){stats.staticRejected++;continue;}
     const r=await Access.review({id:'pickup-pin-seat-'+stats.accessReviewed,placements:next.raw});stats.accessReviewed++;const ids=partsOf(r),row={ids:next.ids,move:{id:move.id,from:originalBy.get(move.id),to:move.q,hosts:move.hostIds,oldPorts:move.oldPorts,newPorts:move.newPorts},residual:ids.length};
     trials.push(row);if(ids.some(id=>!oldBlocked.has(id))){stats.newTrapped++;row.status='new trapped retained part';continue;}
     if(ids.length>oldCore.length||ids.length===oldCore.length&&same(ids,partsOf(report))){stats.noAccessGain++;row.status='no access improvement';continue;}
     const checked=observed(next);if(!checked){stats.observedWithheld++;row.status='observed nonregression failed';continue;}if(checked.sourceClashWithheld){stats.sourceClashWithheld++;row.status='new source clash';continue;}
     stats.acceptedStates++;row.status='source-preserved research state';states.push({s:next,r,checked});if(!ids.length)return states;
   }
   return states.sort((a,b)=>a.r.report.stats.residualParts-b.r.report.stats.residualParts||a.s.ids.length-b.s.ids.length||JSON.stringify(a.s.ids).localeCompare(JSON.stringify(b.s.ids)));
 }
 const first=await search(state(new Map()),start,budget.first);let best=first[0]??null;
 if(!best||best.r.report.stats.residualParts)for(const alt of first.slice(0,budget.beam)){const next=await search(alt.s,alt.r,budget.second);if(next[0]&&(!best||next[0].r.report.stats.residualParts<best.r.report.stats.residualParts))best=next[0];if(best?.r.report.stats.residualParts===0)break;}
 const status={schema:'technic-pickup-pin-seat-redesign-v1',beforeResidual:38,afterResidual:best?.r.report.stats.residualParts??38,parts:original.length,moved:best?.s.ids??[],stats,budget,trials,selected:false,physicalFitCertified:false,releaseEligible:false,structuralStrengthAccepted:false};
 if(best){
   status.changed=best.s.ids.map(id=>({before:originalBy.get(id),after:best.s.moves.get(id)}));status.source={nominal:best.checked.n,native:best.checked.e,calibrated:best.checked.cal,visibility:best.checked.f,clash:best.checked.sourceClash};status.remaining=partsOf(best.r);
   if(!best.r.report.stats.residualParts){
      const axle=D.generate(best.checked.q,mesh);if(axle.placements.length){const q={...best.checked.q,placements:axle.placements,validation:axle.validation,bom:axle.bom,mount:axle.mount},access=await Access.review({id:'pickup-pin-seat-direct-axle',placements:q.placements}),n=nominal.compare(prior,q),e=native.compare(prior,q),cal=fixed.compare(prior,q),f=visibility.compare(q,best.s.ids.concat(axle.removedShaftIds)),sourceOK=axle.rotor.eligible&&axle.rotor.added.axialBoundaryPairs===0;
        status.directAxle={parts:q.placements.length,residual:access.report.stats.residualParts,sourceOK,observedOK:n.eligible&&n.guardedViews===4&&e.eligible&&e.foreground?.eligible&&e.foreground.guardedViews===4&&cal.eligible&&f.eligible};if(access.report.stats.residualParts===0&&access.chaptersLdr&&status.directAxle.sourceOK&&status.directAxle.observedOK){status.selected=true;fs.writeFileSync(P.join(dir,'pickup-pin-seat-complete-candidate.json'),JSON.stringify({candidate:q,access,axle,repair:status,physicalFitCertified:false}));}}
   }
 }
 fs.writeFileSync(P.join(dir,'pickup-pin-seat-redesign.json'),JSON.stringify(status,null,2));console.log('PICKUP_PIN_SEAT_REDESIGN '+JSON.stringify({before:38,after:status.afterResidual,moved:status.moved,selected:status.selected,stats,trials,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});

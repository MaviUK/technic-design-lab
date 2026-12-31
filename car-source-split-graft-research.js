'use strict';
/* Source-only donor subdivision. Protected native source geometry is screened
 * first, then the donor's original connection graph is searched for exact
 * retained anchors. No isolated floating panel, weakened role gate, hidden
 * view selection, physical clearance or manufacturing assertion. */
const C=require('./connections'),B=require('./cad-bridge'),Skin=require('./car-exterior-skin'),Acc=require('./car-accuracy'),Shape=require('./car-shape-review'),N=require('./car-nine-view-evaluation'),Exact=require('./car-exact-source-evaluator'),G=require('./car-body-graft'),D=require('./car-large-body-donor'),Clash=require('./cad-graft-source-clash'),RawClash=require('./cad-frame-replacement-clash'),Access=require('./car-candidate-access'),Guard=require('./car-additive-perspective-role-guard-research'),Support=require('./car-nominal-support-paths'),H=require('./car-access-sha256');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),mateKey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),flags={physicalFitCertified:false,releaseEligible:false,heldOutUsedForSelection:false,independentCADAccepted:false};
function safeClosure(d,group,shared,forbidden,maxParts=90){
 const blocked=id=>!shared.has(id)&&forbidden.has(id),ok=id=>shared.has(id)||!blocked(id)&&(!d.connectors.has(id)||[...(d.adj.get(id)||[])].every(x=>!blocked(x)));
 const set=new Set(group.ids.filter(id=>!shared.has(id)));if(!set.size||[...set].some(id=>!ok(id)||!d.adj.has(id)))return null;
 for(const id of [...set]){const queue=[id],prev=new Map([[id,null]]);let found=null;for(let i=0;i<queue.length;i++){const x=queue[i];if(shared.has(x)){found=x;break;}for(const q of d.adj.get(x)||[]){if(prev.has(q)||!ok(q))continue;prev.set(q,x);queue.push(q);}}if(found===null)return null;for(let x=found;x!==null;x=prev.get(x))if(!shared.has(x))set.add(x);}
 // Every introduced connector must retain all original donor mating
 // partners, including partners reached outside the requested subset.
 let changed=true;while(changed){changed=false;for(const id of [...set]){if(!ok(id))return null;if(!d.connectors.has(id))continue;for(const x of d.adj.get(id)||[]){if(shared.has(x)||set.has(x))continue;if(!ok(x))return null;set.add(x);changed=true;}}if(set.size>maxParts)return null;}
 if([...set].every(id=>d.connectors.has(id)))return null;return set;
}
function groupSeeds(d,shared,forbidden){
 const seen=new Set(),out=[],push=(name,ids)=>{ids=[...new Set(ids.filter(id=>!shared.has(id)&&!forbidden.has(id)))].sort();if(!ids.length||ids.every(id=>d.connectors.has(id)))return;const key=ids.join('|');if(seen.has(key))return;seen.add(key);out.push({name,ids});};
 for(const g of d.groups){push(g.name+'-safe-subset',g.ids);for(const id of g.ids)if(!d.connectors.has(id))push(g.name+'-single-'+id,[id]);}
 return out;
}
function materialize(current,d,set,shared){
 const map=new Map(shared),existing=new Set(current.placements.map(p=>p.id));for(const k of set){const name='graft-'+k;if(existing.has(name))return null;map.set(k,name);}
 const added=d.l.placements.filter(p=>set.has(p.id)).map(p=>({...JSON.parse(JSON.stringify(p)),id:map.get(p.id)}));
 if(added.length!==set.size)return null;return {added,map};
}
function attach(current,d,group,set,shared){
 const q=materialize(current,d,set,shared),bad=reason=>({reason});if(!q)return bad('id collision');const {added,map}=q,placements=current.placements.concat(added);if(placements.length>C.LEGACY_GENERATION_MAX)return bad('stock budget');
 const v=C.validateAssembly(placements),old=C.validateAssembly(current.placements);if(!v.ok||v.components.length!==1)return bad(v.issues[0]?.code??'disconnected');
 const keys=new Set(v.mates.map(mateKey));if(old.mates.some(m=>!keys.has(mateKey(m))))return bad('lost incumbent mate');
 for(const m of d.mates){if(!map.has(m.host)||!map.has(m.shaft)||!set.has(m.host)&&!set.has(m.shaft))continue;const h=map.get(m.host),s=map.get(m.shaft);if(!v.mates.some(p=>p.type===m.type&&p.host===h&&p.shaft===s))return bad('lost donor mate');}
 const app={...current.exteriorSkin?.appearance};for(const id of set)if(Skin.isBodyPaint(d.l,C.place(d.by.get(id))))app[map.get(id)]='body';
 return {next:{...current,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...current.exteriorSkin,appearance:app},largeBodyRefinement:{groups:[...(current.largeBodyRefinement?.groups||[]),{source:group.name,ids:added.map(p=>p.id),safeSubset:true}],...flags}},added:added.map(p=>p.id)};
}
// A nominally impossible row cannot exhaust the expensive full-verification allowance.
function* feasibleTrials(ranked,attachCandidate,limit,counters,reject){
 for(const row of ranked){if(counters.fullTrials>=limit)break;counters.nominalExamined++;const t=attachCandidate(row);if(!t.next){reject(t.reason);continue;}counters.fullTrials++;yield {row,t};}
}
const complete=q=>q?.eligible===true&&q.guardedViews===4&&q.foreground?.eligible===true&&q.foreground.guardedViews===4,mean=q=>q.views.filter(v=>!v.advisory).reduce((n,v)=>n+v.after-v.before,0)/q.views.filter(v=>!v.advisory).length;
async function run(job,mesh,progress=()=>{},{route='split-upper',maxRounds=10,rankLimit=300,trialLimit=30}={}){
 const start=job.parent??job.incumbent,base=job.base,prepared=N.prepare(job.target,job.source),exact=Exact.create(prepared,mesh,start.mount.groundPlaneStuds),nom=N.sourceEvaluator(prepared),featureGuard=Guard.create(start,prepared,mesh),continuity=Skin.continuityEvaluator(start),clash=Clash.create(mesh),rawClash=RawClash.create(mesh),roots=base.placements.map(p=>p.id),support=Support.graph(start.placements,roots);
 if(!['split-upper','split-side'].includes(route)||!start.bodyFirstStudy||!C.validateAssembly(start.placements).ok||!Acc.preservesSeed(base,start)||!['front','left','rear','overhead'].every(id=>prepared.frames.some((f,i)=>f.pose.id===id&&prepared.refs[i]?.basis==='uploaded-photo'&&prepared.registered[i]&&!prepared.registered[i].clipped&&prepared.foregroundRegistered[i]&&!prepared.foregroundRegistered[i].clipped)))throw Error('Exact retained four-photo parent required.');
 const donor=D.generate(base,progress,route==='split-side'?nom:undefined);if(!same(start.target,donor.target)||!same(start.mount,donor.mount))throw Error('Donor target/mount differs from exact parent.');
 const d=G.createDonor(donor);for(const p of donor.placements)if(C.place(p).rod)d.connectors.add(p.id);const initialShared=G.mapShared(start,d),extra=donor.placements.filter(p=>!initialShared.has(p.id)),pre=featureGuard.neutralPlacements(extra),forbidden=new Set(pre.filter(x=>!x.eligible).map(x=>x.id)),accepted=[],checkpoints=[],stats={},rounds=[];let current=start;const count=k=>stats[k]=(stats[k]||0)+1;
 progress('Screened '+extra.length+' original donor parts; '+forbidden.size+' obstruct protected source roles. Searching smaller connected subsets.');
 for(let round=0;round<maxRounds;round++){
   const shared=G.mapShared(current,d),seeds=groupSeeds(d,shared,forbidden),seen=new Set(),ranked=[];let examined=0;
   for(const group of seeds){const set=safeClosure(d,group,shared,forbidden);if(!set){count('no allowed connected closure');continue;}const key=[...set].sort().join('|');if(seen.has(key))continue;seen.add(key);if(examined>=rankLimit)break;examined++;
     const m=materialize(current,d,set,shared);if(!m||current.placements.length+m.added.length>C.LEGACY_GENERATION_MAX){count('id or budget');continue;}
     let rank;try{rank=exact.rankAdditions(current,m.added);}catch(e){count('source rank error');continue;}if(!complete(rank)||!(rank.gain>1e-8)){count('no strict four-source gain');continue;}ranked.push({group,set,rank,key});
   }
   ranked.sort((a,b)=>b.rank.gain-a.rank.gain||b.rank.recoveredPixels-a.rank.recoveredPixels||a.set.size-b.set.size||a.key.localeCompare(b.key));let selected=null;
   const feasibility={nominalExamined:0,fullTrials:0};
   for(const {row,t} of feasibleTrials(ranked,row=>attach(current,d,row.group,row.set,shared),trialLimit,feasibility,count)){const n=t.next;
     if(!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){count('native mapping');continue;}
     if(!Acc.preservesSeed(base,n)||!Acc.protectExterior(start,n,Skin)||!Acc.protectExterior(current,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(current).regions,Shape.regionalReview(n).regions)||!continuity.compare(start,n,{exact:false}).eligible){count('protected exterior, region or continuity');continue;}
     const e=exact.compare(current,n),e0=exact.compare(start,n);if(!complete(e)||!complete(e0)||mean(e)<=1e-8||!nom.compare(current,n).eligible||!nom.compare(start,n).eligible){count('exact/nominal source non-regression');continue;}
     if(!featureGuard.compare(n).eligible){count('protected source roles');continue;}
     if(!clash.screen(current.placements,n.placements).eligible||!rawClash.screen(n.placements,t.added).eligible){count('source surface intersection');continue;}
     const retained=Support.compare(support,Support.graph(n.placements,roots,support.targets));if(!retained.nonRegression){count('retained support reduced');continue;}
     selected={layout:n,record:{group:row.group.name,ids:t.added,parts:t.added.length,gain:mean(e),source:e,sourceFromStart:e0,retainedSupport:retained.nonRegression}};break;
   }
   rounds.push({round,seeds:seeds.length,uniqueClosures:seen.size,examined,sourcePositive:ranked.length,...feasibility,accepted:!!selected});
   if(!selected)break;current=selected.layout;accepted.push(selected.record);checkpoints.push({layout:current,accepted:accepted.slice()});progress('Accepted safe donor subset '+selected.record.group+' · '+current.placements.length+' connected parts');
 }
 const evidence={route,starting:start.placements.length,donor:donor.placements.length,shared:initialShared.size,screened:extra.length,forbidden:[...forbidden],forbiddenEvidence:pre.filter(p=>!p.eligible),rounds,stats,accepted,featureGuardSearch:featureGuard.diagnostics(),...flags},accessTrials=[];
 for(const cp of checkpoints.slice(-6).reverse()){const guard=featureGuard.compareExact(cp.layout);if(!guard.eligible){accessTrials.push({parts:cp.layout.placements.length,roles:false});continue;}const access=await Access.review({id:'safe-split-graft-'+hash(cp.layout.placements).slice(0,16),placements:cp.layout.placements},progress);const ok=access.report.status===Access.complete&&!!access.chaptersLdr&&access.report.stats.residualParts===0&&(!job.parentAccess||Access.compareReviewed(job.parentAccess,access).ok);accessTrials.push({parts:cp.layout.placements.length,roles:true,status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length,ok});if(ok)return {candidate:cp.layout,access,summary:{...evidence,accepted:cp.accepted,accessTrials,exactSource:exact.compare(start,cp.layout),selected:cp.layout.placements.length},...flags};}
 return {candidate:null,access:null,summary:{...evidence,accessTrials,reason:'No source-qualified connected donor subset with complete protected role and provisional access checks.'},...flags};
}
module.exports={safeClosure,groupSeeds,feasibleTrials,run};
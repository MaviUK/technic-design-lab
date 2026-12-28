/* Private finite replay around a preassembled exact seven-record source
 * differential. No invented internal steps, no complete assembly or fit. */
'use strict';
const A=require('node:assert/strict'),C=require('../connections'),Access=require('../car-candidate-access'),Finite=require('./cad-direct-axle-hard-stops.cjs'),Geo=require('./cad-differential-source.cjs'),Surface=require('../cad-source-surface'),Ledger=require('./registered-source-ledger.cjs'),Rear=require('../car-direct-rear-axle');
const E=2e-6,spacingLdu=5,dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],pair=(a,b)=>[a,b].sort().join('/'),label=v=>(v.find(x=>x)!==1?'-':'+')+'XYZ'[v.findIndex(x=>x!==0)];
function interval(a,b,dir,travel){const i=dir.findIndex(x=>x),sgn=dir[i];if([0,1,2].some(j=>j!==i&&Math.min(a.max[j],b.max[j])-Math.max(a.min[j],b.min[j])<=E))return null;const lo=Math.max(0,sgn>0?b.min[i]-a.max[i]:a.min[i]-b.max[i]),hi=Math.min(travel,sgn>0?b.max[i]-a.min[i]:a.max[i]-b.min[i]);return hi-lo>E?[lo,hi]:null;}
async function run(ctx,a,folder,records,progress=()=>{}){
 const factory=require('../car-registered-body-local-source').poseFactory(ctx),neutral=factory.poses.find(p=>p.angle===0&&p.axial==='neutral'),parent=factory.records(neutral),ledger=Ledger.build(ctx,parent),raw=ctx.original.concat(a.bodyRaw),design=ctx.base.placements.concat(a.bodyRaw.map(p=>ctx.place(p,ctx.t.toDesign)));A(ledger.compare(design,records));
 const access=await Access.review({id:'registered-raw-only-source-module-study',placements:raw},progress),report=access.report,result={sourceLedger:ledger.summary,rawCount:raw.length,sourceRecords:records.length,rawSequenceStatus:report.status,rawResidual:report.stats?.residualParts??null,physicalFitCertified:false,wholeNativeInstructionsAccepted:false,independentModuleInternalAssemblyAccepted:false,conditionalModuleInstallationAccepted:false};
 if(report.status!==Access.complete||report.stats.residualParts!==0){return {...result,reason:'Nominal surrounding structure lacks a replayed sequence.'};}
 const rawIds=new Set(raw.map(p=>p.id)),extra=records.filter(p=>!rawIds.has(p.id)),all=records.filter(p=>rawIds.has(p.id)),mesh=Finite.meshLoader(folder),geoms=new Map(),indices=new Map(),q=Rear.assess(ctx.r.fixture).alternatives.find(x=>x.id===ctx.row.candidate),d={candidate:{pinionRetained:q.pinionRetained}},memo=new Map(),stats={pathPairs:0,positiveSweptBounds:0,sampledPoses:0,conditionalInterfaces:0,nonMatingObservations:0};
 const geometry=r=>{if(!geoms.has(r.id)){const t=Geo.triangles(mesh(r),r);geoms.set(r.id,{t,b:Geo.bounds(t)});}return geoms.get(r.id);};const index=r=>{if(!indices.has(r.id))indices.set(r.id,Surface.index(geometry(r).t));return indices.get(r.id);};
 function check(moving,fixed,dir,travel){
    const k=JSON.stringify([moving.id,fixed.id,dir,travel]);if(memo.has(k))return memo.get(k);stats.pathPairs++;const a=geometry(moving),b=geometry(fixed),times=interval(a.b,b.b,dir,travel);if(!times){memo.set(k,null);return null;}
    stats.positiveSweptBounds++;const [lo,hi]=times,n=Math.max(1,Math.ceil((hi-lo)/spacingLdu)),samples=[...new Set([lo,hi,(lo+hi)/2,...Array.from({length:n+1},(_,i)=>lo+(hi-lo)*i/n)])].sort((a,b)=>a-b);
    const kind=Finite.classify(moving.id,fixed.id,d,new Map()),axis=dir.findIndex(x=>x);let hit=null;
    for(const t of samples){const spans=a.b.min.map((x,i)=>Math.min(a.b.max[i]+dir[i]*t,b.b.max[i])-Math.max(x+dir[i]*t,b.b.min[i]));if(spans.some(x=>x<=E))continue;stats.sampledPoses++;const moved=a.t.map(tri=>tri.map(v=>v.map((x,i)=>x+dir[i]*t))),x=Surface.examine(index(fixed),moved,{gap:0,stopAfterFirstIntersection:true});if(!x.intersectingPairs)continue;
     // Only retained, already source-classified final interfaces and the
     // coaxial output-socket approach are conditional. Never exempt a
     // body/chassis collision or an off-axis insertion of a keyed shaft.
     const conditional=kind!=='non-mating'&&(t<=E||kind.startsWith('source-output-socket:')&&axis===2);
     if(conditional){stats.conditionalInterfaces++;continue;}stats.nonMatingObservations++;hit={pair:pair(moving.id,fixed.id),kind,travelOffsetLdu:t,direction:label(dir),spansLdu:spans};break;
    }
    memo.set(k,hit);return hit;
 }
 const by=new Map(all.map(x=>[x.id,x])),steps=report.steps,Araw=steps.flatMap(s=>s.placementIds);A(Araw.length===all.length&&new Set(Araw).size===all.length&&Araw.every(id=>by.has(id)));const rawBlockers=[];
 for(const [i,s] of steps.entries()){const dir=s.insertionDirection.map((x,j)=>x*(j===0?-1:1)||0),travel=s.travelStuds*20;for(const id of s.placementIds)for(const p of extra){const witness=check(by.get(id),p,dir,travel);if(witness)rawBlockers.push({step:i+1,part:id,...witness});}}
 const lower=Math.max(0,...rawBlockers.map(x=>x.step)),union=rs=>{const b=rs.map(geometry).map(x=>x.b);return {min:[0,1,2].map(i=>Math.min(...b.map(x=>x.min[i]))),max:[0,1,2].map(i=>Math.max(...b.map(x=>x.max[i])))};},moduleBox=union(extra),structureBox=union(all),routes=[];
 for(const dir of dirs){const axis=dir.findIndex(x=>x),travel=Math.max(20,dir[axis]>0?structureBox.max[axis]-moduleBox.min[axis]+20:moduleBox.max[axis]-structureBox.min[axis]+20);let upper=steps.length,first=null;
   for(const [i,s] of steps.entries()){let blocked=null;for(const id of s.placementIds){for(const p of extra){const o=check(p,by.get(id),dir,travel);if(o){blocked={step:i+1,part:id,...o};break;}}if(blocked)break;}if(blocked){upper=i;first=blocked;break;}}
   routes.push({fromDirectionLdraw:dir,travelLdu:travel,minimumPrefixSteps:lower,maximumPrefixSteps:upper,eligible:lower<=upper,firstModulePathCollision:first});
 }
 const eligible=routes.filter(x=>x.eligible).sort((a,b)=>b.maximumPrefixSteps-a.maximumPrefixSteps||a.travelLdu-b.travelLdu),best=eligible[0]??null;let manifest=null;
 if(best){let prefix=best.maximumPrefixSteps;const groups=steps.slice(0,prefix).map(s=>s.placementIds).concat([extra.map(x=>x.id)],steps.slice(prefix).map(s=>s.placementIds));A(groups.flat().length===records.length&&new Set(groups.flat()).size===records.length&&records.every(p=>groups.flat().includes(p.id)));manifest={sourceRecordIds:groups,preassembledDifferentialModuleChapter:prefix+1,wholeNativeInstructionsAccepted:false,physicalFitCertified:false};}
   // Replan both single and rigid-cluster paths with the exact immutable
  // module present throughout. Every allowed path is checked again on replay.
  const crypto=require('node:crypto'),Rigid=require('../cad-rigid-access'),guardedStats={checked:0,blocked:0,examples:[]},pathGuard=({placementIds,fromDirection,travelStuds})=>{
   guardedStats.checked++;const dir=fromDirection.map((x,i)=>x*(i===0?1:-1)||0),travel=travelStuds*20;
   for(const id of placementIds)for(const p of extra){const hit=check(by.get(id),p,dir,travel);if(hit){guardedStats.blocked++;if(guardedStats.examples.length<24)guardedStats.examples.push({part:id,...hit});return false;}}return true;
  };
  const core=Rigid.create(x=>crypto.createHash('sha256').update(x).digest('hex'),{pathGuard}),guarded=core.analyse(raw);let guardedManifest=null;
  if(guarded.status===Access.complete){const replay=core.verify(raw,guarded);A.equal(replay.stats.residualParts,0);const ids=guarded.steps.flatMap(s=>s.placementIds);A(ids.length===all.length&&new Set(ids).size===all.length);const groups=[extra.map(x=>x.id),...guarded.steps.map(s=>s.placementIds)];A(groups.flat().length===records.length&&new Set(groups.flat()).size===records.length&&records.every(p=>groups.flat().includes(p.id)));guardedManifest={sourceRecordIds:groups,sourceChapterRecordIds:[extra.map(x=>x.id),...guarded.chapters],operations:[{placementIds:extra.map(x=>x.id),preassembledModule:true,internalAssemblyWithheld:true},...guarded.steps],subassemblyWitnesses:guarded.subassemblyWitnesses,preassembledDifferentialModuleChapter:1,wholeNativeInstructionsAccepted:false,physicalFitCertified:false};}
  const replanned={status:guarded.status,residual:guarded.stats?.residualParts??null,chapters:guarded.chapters.length,operations:guarded.steps.length,sourceModuleFirst:!!guardedManifest,replayed:!!guardedManifest,stats:guardedStats,manifest:guardedManifest,blockedCore:guarded.blockedCore?.map(x=>({groupId:x.groupId,partIds:x.partIds})),wholeNativeInstructionsAccepted:false,physicalFitCertified:false};
 return {...result,replanned,nominalOuterChapters:report.chapters.length,nominalOuterOperations:steps.length,rawModuleBlockers:rawBlockers,routes,selected:best,manifest,stats,sampleSpacingLdu:spacingLdu,conditionalModuleInstallationAccepted:!!best||!!guardedManifest,scope:'Finite fixed-orientation source surface samples around a preassembled differential hypothesis only. No internal module steps, actual hand/tool access, continuous swept volume or physical fit; nominal surrounding sequence and preclassified source interfaces remain conditional.'};
}
module.exports={run,interval};
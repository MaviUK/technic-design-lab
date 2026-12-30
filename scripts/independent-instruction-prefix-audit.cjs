'use strict';
/* Independently reconstruct operation membership and graph warnings from the
 * final original placement list, not the planner's removal/replay algorithm.
 * Then render deterministic chapter prefixes in a separate pinned CAD engine.
 * No physical fit, actual insertion, stability or load acceptance. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),H=require('../car-access-sha256'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Assets=require('../car-browser-native-assets'),Frame=require('./cad-fixed-frame.cjs'),W=require('./leocad-worker.cjs');
const hash=x=>H.hash(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags={physicalFitCertified:false,actualInsertionVerified:false,stabilityVerified:false,loadedMechanicalOperationVerified:false};
const sortedMates=a=>a.map(x=>JSON.stringify(x)).sort(),shaftTypes=new Set(['pin-joint','stud-pin-joint','free-rotation','keyed']);
function checkRecord(r,p){return r&&p&&r.id===p.id&&r.modelId===p.modelId&&r.colour===p.colour&&same(r.position,p.position)&&same(r.matrix,p.matrix);}
// Intentionally separate reader: ordinary explicit flat native STEP export;
// do not accept arbitrary LDraw files or research-only part records.
function readChapterRecords(ldr){
 A(typeof ldr==='string'&&ldr.length<4e6);let step=1,id=null,seen=new Set(),records=[],counts=[0];
 for(const raw of ldr.split(/\r?\n/)){const line=raw.trim();if(!line)continue;const t=line.split(/\s+/);
  if(t[0]==='0'){
   if(t[1]==='STEP'){A.equal(t.length,2);A(id===null&&counts.at(-1)>0,'Empty chapter or unmatched placement ID');step++;counts.push(0);}
   else if(t[1]==='!TECHNIC_ID'){A(t.length===3&&id===null&&!seen.has(t[2]),'Duplicate or unpaired placement ID');id=t[2];}
   else A(!['FILE','NOFILE','!COLOUR','BFC','ROTSTEP','!TECHNIC_SOURCE_AXIAL_WHEEL','!TECHNIC_SOURCE_OBLIQUE_PANEL'].includes(t[1]),'Unexpected native metadata');
   continue;
  }
  A(t[0]==='1'&&t.length===15&&id!==null&&/^\d+$/.test(t[1])&&t[14].endsWith('.dat'),'Unexpected or unlabelled native chapter record');
  const n=t.slice(2,14).map(Number);A(n.every(Number.isFinite));records.push({id,colour:t[1],position:n.slice(0,3),matrix:n.slice(3),modelId:t[14].slice(0,-4),step});counts[step-1]++;seen.add(id);id=null;
 }
 A(id===null&&counts.at(-1)>0&&records.length<=C.MAX);return {records,counts};
}
function audit(layout,access){
 const rows=layout.placements,expected=B.audit(rows),final=C.validateAssembly(rows),r=access.report;
 A(expected.complete&&final.ok&&B.verifyRoundTrip(rows).unchanged&&r.status===Access.complete&&r.stats.residualParts===0&&same(access.placements,rows)&&access.placementHash===hash(rows)&&r.designHash===access.placementHash&&access.physicalFitCertified===false&&access.independentCADAccepted===false,'Exact locally completed candidate required');
 const ids=rows.map(p=>p.id),byId=new Map(rows.map(p=>[p.id,p])),byNative=new Map(expected.records.map(p=>[p.id,p])),flat=r.chapters.flat(),parsed=readChapterRecords(access.chaptersLdr);
 A(flat.length===ids.length&&new Set(flat).size===ids.length&&flat.every(id=>byId.has(id))&&same(parsed.counts,r.chapters.map(c=>c.length)),'Chapter inventory or multiplicity changed');
 A.deepEqual(parsed.records.map(p=>p.id),flat);
 for(const p of parsed.records){A(checkRecord(p,byNative.get(p.id))&&r.chapters[p.step-1].includes(p.id),'Native chapter transform or membership changed');}
 A.deepEqual(B.parseLdr(access.chaptersLdr).inventory,expected.inventory);
 const allMates=final.mates,shaftMates=allMates.filter(m=>shaftTypes.has(m.type)),byShaft=new Map();
 for(const m of shaftMates){if(!byShaft.has(m.shaft))byShaft.set(m.shaft,[]);byShaft.get(m.shaft).push(m);}
 const operations=[],topBoundaries=new Map(),normalWarnings=a=>a.map(x=>({...x,missingHosts:[...x.missingHosts].sort()})).sort((a,b)=>a.shaftId.localeCompare(b.shaftId));
 function verifySequence(steps,scope,path=[]){
  A(Array.isArray(steps)&&steps.length>0&&scope.length&&new Set(scope).size===scope.length);const allowed=new Set(scope),present=new Set(),parent=new Map();
  let components=0;
  const root=i=>{let j=i;while(parent.get(j)!==j)j=parent.get(j);while(parent.get(i)!==i){const next=parent.get(i);parent.set(i,j);i=next;}return j;};
  const unite=(a,b)=>{const x=root(a),y=root(b);if(x!==y){parent.set(x,y);components--;}};
  for(const [i,step] of steps.entries()){
   const added=step.placementIds,add=new Set(added),key=[...path,i+1].join('.');
   A(step.number===i+1&&step.physicalFitCertified===false&&added.length&&add.size===added.length&&added.every(id=>allowed.has(id)&&!present.has(id)),'Operation duplicates or leaves its exact scope');
   A(Array.isArray(step.insertionDirection)&&step.insertionDirection.length===3&&step.insertionDirection.every(x=>[-1,0,1].includes(x))&&step.insertionDirection.reduce((n,x)=>n+Math.abs(x),0)===1&&Number.isFinite(step.travelStuds)&&step.travelStuds>0,'Unbounded or unsupported nominal direction');
   // Every reported boundary mate is between an exact new part and a part
   // already in this sequence, not a future chapter or outer subassembly.
   const crossing=allMates.filter(m=>(add.has(m.shaft)&&present.has(m.host))||(add.has(m.host)&&present.has(m.shaft)));
   A.deepEqual(sortedMates(step.finalBoundaryMates),sortedMates(crossing),'Boundary mate set differs at '+key);
   for(const id of added){present.add(id);parent.set(id,id);components++;}
   for(const m of allMates)if(m.type!=='gear-pitch'&&(add.has(m.shaft)||add.has(m.host))&&present.has(m.shaft)&&present.has(m.host))unite(m.shaft,m.host);
   const pending=[];
   for(const [shaftId,mates] of byShaft){if(!present.has(shaftId))continue;const missing=mates.filter(m=>!present.has(m.host));if(missing.length)pending.push({shaftId,seated:mates.length-missing.length,finalSeats:mates.length,missingHosts:missing.map(m=>m.host)});}
   A.equal(step.supportGroups,components,'Support group count differs at '+key);A.deepEqual(normalWarnings(step.incompleteShaftSeats),normalWarnings(pending),'Future shaft-seat warnings differ at '+key);
   A.equal(step.temporarySupportMayBeRequired,components>1||pending.some(x=>x.seated===0)||!!step.internalSteps,'Temporary support warning differs at '+key);
   if(step.internalSteps)verifySequence(step.internalSteps,added,[...path,i+1]);
   operations.push({key,scope:path.length?'subassembly':'vehicle',added:added.length,cumulative:present.size,nominalSupportGroups:components,pendingShafts:pending.length,openShaftSeats:pending.reduce((n,x)=>n+x.finalSeats-x.seated,0),temporarySupportMayBeRequired:step.temporarySupportMayBeRequired});
   if(!path.length)topBoundaries.set(present.size,{operation:key,supportGroups:components,pendingShafts:pending.length,temporarySupportMayBeRequired:step.temporarySupportMayBeRequired});
  }
  A.equal(present.size,scope.length,'Operation scope has unplaced parts');
  const sequence=steps.flatMap(s=>s.placementIds);if(path.length)A(sequence.length===scope.length&&new Set(sequence).size===scope.length&&scope.every(id=>present.has(id)),'Internal membership changed');else A.deepEqual(sequence,scope,'Vehicle operation ordering changed');
 }
 verifySequence(r.steps,flat);
 let count=0;const chapters=r.chapters.map((c,i)=>{count+=c.length;const boundary=topBoundaries.get(count);A(boundary,'Chapter splits an attachment operation');return {chapter:i+1,newParts:c.length,cumulativeParts:count,idsHash:hash(c),...boundary};});
 A.equal(count,rows.length);return {schema:'technic-independent-nominal-instruction-audit-v1',candidateId:access.candidateId,placementHash:access.placementHash,parts:rows.length,chapters,operations,orderedNativeTransformAudit:true,exactBoundaryMateAudit:true,nominalWarningsAudit:true,...flags};
}
function tamperChecks(layout,access){
 const checks=[];
 const reject=(name,change)=>{const q=structuredClone(access);change(q);A.throws(()=>audit(layout,q),undefined,name);checks.push(name);};
 reject('native transform changed',q=>{q.chaptersLdr=q.chaptersLdr.replace(/^1 (\d+) ([-+\d.eE]+) /m,(_,c,x)=>'1 '+c+' '+(Number(x)+20)+' ');});
 reject('chapter member reordered',q=>{A(q.report.chapters.length>1);const a=q.report.chapters[0],b=q.report.chapters[1];[a[0],b[0]]=[b[0],a[0]];});
 reject('wrong support warning',q=>{q.report.steps[0].temporarySupportMayBeRequired=!q.report.steps[0].temporarySupportMayBeRequired;});
 reject('wrong future seats',q=>{q.report.steps[0].incompleteShaftSeats.push({shaftId:'not-in-model',seated:0,finalSeats:1,missingHosts:['not-in-model']});});
 reject('wrong boundary mate',q=>{const step=q.report.steps.find(x=>x.finalBoundaryMates.length);A(step);step.finalBoundaryMates.pop();});
 return checks;
}
function compareMask(local,external){
 A(local.mask.length===external.mask.length&&!local.clipped&&!external.clipped);let a=0,b=0,hit=0,diff=0;
 for(let i=0;i<local.mask.length;i++){const x=local.mask[i]?1:0,y=external.mask[i]?1:0;a+=x;b+=y;hit+=x&y;diff+=x!==y?1:0;}
 const union=a+b-hit,tolerance=Math.max(4,Math.ceil(union*.015));
 return {localPixels:a,externalPixels:b,overlapPixels:hit,maskDifference:diff,maskIoUPercent:union?100*hit/union:null,tolerance,eligible:union>0&&a>0&&b>0&&diff<=tolerance};
}

function auditPrefixStatic(layout,placements,checkpoint,isFinal){
 const final=C.validateAssembly(layout.placements),partial=C.validateAssembly(placements),present=new Set(placements.map(p=>p.id)),byId=new Map(layout.placements.map(p=>[p.id,p])),pending=new Map();
 A(final.ok&&B.audit(placements).complete&&B.verifyRoundTrip(placements).unchanged,'Prefix native interchange changed');
 const expected=final.mates.filter(m=>present.has(m.shaft)&&present.has(m.host));
 const key=m=>['gear-pitch','rim-tyre'].includes(m.type)?JSON.stringify([m.type,...[m.shaft,m.host].sort()]):JSON.stringify(m);
 A.deepEqual(partial.mates.map(key).sort(),expected.map(key).sort(),'Partial assembly changed an actual retained final mate');
 for(const m of final.mates.filter(m=>shaftTypes.has(m.type)&&present.has(m.shaft)&&!present.has(m.host))){if(!pending.has(m.shaft))pending.set(m.shaft,[]);pending.get(m.shaft).push(m);}
 A.equal(pending.size,checkpoint.pendingShafts,'Independent prefix future-seat count changed');
 A(partial.components.length<=checkpoint.supportGroups,'Partial physical graph exceeds independently reported support groups');
 function expectedConditional(issue){
   if(issue.code==='DISCONNECTED')return checkpoint.supportGroups>1&&partial.components.length>1;
   if(['PIN_NOT_SEATED','STUD_PIN_NOT_SEATED','AXLE_UNSUPPORTED'].includes(issue.code)){const id=issue.parts[0],remaining=pending.get(id);if(!remaining?.length)return false;const seated=expected.filter(m=>shaftTypes.has(m.type)&&m.shaft===id).length;return issue.code==='PIN_NOT_SEATED'||seated===0;}
   if(issue.code==='OBLIQUE_PANEL_UNSUPPORTED'){const id=issue.parts[0],panel=byId.get(id);if(!panel?.sourceObliquePanelResearch)return false;const pins=final.mates.filter(m=>m.host===id);return pins.some(m=>!present.has(m.shaft))||pins.some(m=>final.mates.some(q=>q.shaft===m.shaft&&q.host!==id&&!present.has(q.host)));}
   // Collisions, invalid seats, occupied ports, unsupported tyre pairing,
   // unknown native geometry and any other failures are never conditional.
   return false;
 }
 const unexpected=partial.issues.filter(x=>!expectedConditional(x));
 A(!unexpected.length,'Unexpected nominal prefix issues: '+JSON.stringify(unexpected.slice(0,12)));
 A(!isFinal||partial.ok,'Final assembly must still pass every static constraint');
 return {staticComplete:partial.ok,conditionalIssues:partial.issues,nominalComponents:partial.components.length,retainedFinalMates:expected.length,pendingShafts:pending.size,nativeRoundTripVerified:true,...flags};
}
async function cadPrefixes(job,layout,access,proof,out){
 const prep=N.prepare(job.target,job.source),ground=layout.mount.groundPlaneStuds,meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),raster=R.createRasters(prep,meshes,ground),chapters=access.report.chapters,count=chapters.length;
 const selection=[...new Set([1,Math.ceil(count*.25),Math.ceil(count*.5),Math.ceil(count*.75),count])].sort((a,b)=>a-b),byId=new Map(layout.placements.map(p=>[p.id,p])),summaries=[];
 for(const n of selection){const ids=chapters.slice(0,n).flat(),placements=ids.map(id=>byId.get(id)),design={id:'chapter-prefix-'+n,frontEnd:job.target.frontEnd,ground,placements,physicalFitCertified:false},d=P.join(out,'chapter-'+n);fs.mkdirSync(d,{recursive:true});const prefixStatic=auditPrefixStatic(layout,placements,proof.chapters[n-1],n===count);fs.writeFileSync(P.join(d,'prefix-static.json'),JSON.stringify(prefixStatic));fs.writeFileSync(P.join(d,'design.json'),JSON.stringify(design));console.log('INDEPENDENT_INSTRUCTION_PREFIX_STATIC '+JSON.stringify({chapter:n,parts:placements.length,staticComplete:prefixStatic.staticComplete,conditionalIssues:prefixStatic.conditionalIssues.map(x=>x.code),pendingShafts:prefixStatic.pendingShafts}));
  const evidence=W.run(P.join(d,'design.json'),P.join(d,'cad'));A(evidence.status==='external-cad-evidence-verified'&&evidence.artifactEvidence.geometry.matchedPieces===placements.length&&evidence.artifactEvidence.images.length===9);
  const obj=Frame.loadVerified(design,P.join(d,'cad')),independent=Frame.projectAll(obj,prep.frames),local=raster.raster(placements);
  A.equal(independent.length,9);A.equal(local.length,9);const views=prep.frames.map((f,i)=>({id:f.pose.id,...compareMask(local[i],independent[i])})),summary={chapter:n,parts:placements.length,placementHash:hash(placements),externalPartMatch:evidence.artifactEvidence.geometry.matchedPieces,prefixStatic,views,eligible:views.every(x=>x.eligible),...flags};
  summaries.push(summary);fs.writeFileSync(P.join(out,'prefix-cad-summary.json'),JSON.stringify({candidateId:proof.candidateId,placementHash:proof.placementHash,chapters:count,checkpoints:summaries,...flags}));console.log('INDEPENDENT_INSTRUCTION_PREFIX '+JSON.stringify(summary));A(summary.eligible,'Native independent prefix silhouettes diverged at chapter '+n);
 }
 return summaries;
}
(async()=>{const [jobFile,resultFile,out,mode='all']=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),res=JSON.parse(fs.readFileSync(resultFile)),c=res.candidate,a=res.access;fs.mkdirSync(out,{recursive:true});const proof=audit(c,a);proof.rejectedTampering=tamperChecks(c,a);fs.writeFileSync(P.join(out,'operation-audit.json'),JSON.stringify(proof));console.log('INDEPENDENT_INSTRUCTION_OPERATION_AUDIT '+JSON.stringify({parts:proof.parts,chapters:proof.chapters.length,operations:proof.operations.length,subassemblies:proof.operations.filter(x=>x.scope==='subassembly').length,warnings:proof.operations.filter(x=>x.temporarySupportMayBeRequired).length,checks:proof.rejectedTampering,...flags}));if(mode!=='static-only')await cadPrefixes(job,c,a,proof,out);})().catch(e=>{console.error(e);process.exitCode=1});

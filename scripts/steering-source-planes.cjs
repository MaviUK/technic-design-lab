#!/usr/bin/env node
'use strict';
/* Research only. Test exact transformed source vertices against separating
 * planes rather than identifying all rotated AABB/triangle contacts as volume
 * clashes. Boundary/near-zero contacts remain unresolved actual fit. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),Parts=require('../parts'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),Local=require('../car-registered-body-local-source'),SourcePose=require('../car-registered-front-steering'),Motion=require('../car-steering-motion'),Access=require('../car-candidate-access');
const EPS=2e-6,MAX_GAP=1.000002,flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,independentCADAccepted:false,workingVehicleInstalled:false},dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return n>1e-10?a.map(v=>v/n):null;},axes=r=>[0,1,2].map(i=>[r.matrix[i],r.matrix[3+i],r.matrix[6+i]]),pair=(a,b)=>[a,b].sort().join('/'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(x,y,e=EPS)=>Math.abs(x-y)<=e;
function interval(r,mesh,axis){
 const n=unit(axis),m=r.matrix,t=r.position,local=[0,1,2].map(i=>n[0]*m[i]+n[1]*m[3+i]+n[2]*m[6+i]),offset=dot(t,n);let min=Infinity,max=-Infinity;
 A(mesh?.faces?.length&&mesh.faces.length%12===0);for(let i=0;i<mesh.faces.length;i+=12)for(const j of [0,3,6]){const v=offset+mesh.faces[i+j]*local[0]+mesh.faces[i+j+1]*local[1]+mesh.faces[i+j+2]*local[2];min=Math.min(min,v);max=Math.max(max,v);}
 A(Number.isFinite(min)&&Number.isFinite(max));return [min,max];
}
const gap=(a,b)=>Math.max(b[0]-a[1],a[0]-b[1]);
function separating(a,b,meshes){
 const aa=axes(a),bb=axes(b),cand=[...aa,...bb,...aa.flatMap(u=>bb.map(v=>cross(u,v)))],tested=[];
 for(const v of cand){const n=unit(v);if(!n||tested.some(x=>Math.abs(dot(x.axis,n))>1-1e-10))continue;const x=interval(a,meshes.get(a.modelId),n),y=interval(b,meshes.get(b.modelId),n);tested.push({axis:n,gapLdu:gap(x,y),a:x,b:y});}
 A(tested.length>=3);tested.sort((x,y)=>y.gapLdu-x.gapLdu);const best=tested[0];return {...best,axesTested:tested.length,classification:best.gapLdu>EPS?'strict-source-plane-separation':best.gapLdu>=-EPS?'source-plane-boundary-within-numeric-epsilon':'unresolved-positive-source-contact'};
}
function controls(){
 const f=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])f.push([x,y,z]);const mesh={faces:Float64Array.from([0,1,2,1,2,3,4,5,6,5,6,7].flatMap((n,i,a)=>i%3?[]:[...f[a[i]],...f[a[i+1]],...f[a[i+2]],0,0,0]))},ms=new Map([['box',mesh]]),q=Math.PI/7,m=[Math.cos(q),0,-Math.sin(q),0,1,0,Math.sin(q),0,Math.cos(q)],v=axes({matrix:m})[0],a={modelId:'box',matrix:m,position:[0,0,0]},at=d=>({...a,position:v.map(x=>x*d)});
 A.equal(separating(a,at(2),ms).classification,'source-plane-boundary-within-numeric-epsilon');A.equal(separating(a,at(2.1),ms).classification,'strict-source-plane-separation');A.equal(separating(a,at(1.9),ms).classification,'unresolved-positive-source-contact');A(near(separating(a,at(2.1),ms).gapLdu,.1));A(near(separating(at(2),a,ms).gapLdu,0));
 // Exact projected source planes; hit, miss and two surfaces on one ray.
 const planar=z=>[[-10,-10,z],[10,-10,z],[0,10,z]],single=seatRay([planar(4)],0,0),dual=seatRay([planar(4),planar(9)],0,0);
 A(near(single.lo,4)&&near(single.hi,4));A(near(dual.lo,4)&&near(dual.hi,9));A.equal(seatRay([planar(4)],25,0),null);const inclined=seatRay([[[-10,-10,0],[10,-10,20],[0,10,10]]],0,0);A(near(inclined.lo,10)&&near(inclined.hi,10));
}
function scan(c,proof,meshes,angleList){
 const all=B.exportModel(c.placements).records,group=c.kinematics.groups,moving=all.filter(x=>group[x.id]&&group[x.id]!=='fixed'),fixed=all.filter(x=>!moving.includes(x)),ids=new Set(proof.newIds),mates=new Set(proof.mates.map(m=>pair(m.shaft,m.host))),cache=Local.cache(meshes),rows=[];
 for(const angle of angleList){
  const r=fixed.concat(SourcePose.sourcePose({frontSource:moving,motion:c.summary.motion,kinematics:c.kinematics},angle)),g=r.map(q=>({id:q.id,...cache.geometry(q)})),wheelIds=new Set(c.placements.filter(p=>['wheel','tyre'].includes(Parts.byId[p.part]?.kind)).map(p=>p.id)),tyreIds=new Set(c.placements.filter(p=>Parts.byId[p.part]?.kind==='tyre').map(p=>p.id)),floor=Math.max(...g.filter(x=>tyreIds.has(x.id)).map(x=>x.b.max[1])),minimumGroundLdu=Math.min(...g.filter(x=>!wheelIds.has(x.id)).map(x=>floor-x.b.max[1]));let comparisons=0,positive=0,mateContacts=0;const oldHits=[],boundaryAabb=[];
  for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
   const a=g[i],b=g[j];if(!ids.has(a.id)&&!ids.has(b.id))continue;comparisons++;const key=pair(a.id,b.id),span=a.b.min.map((x,k)=>Math.min(a.b.max[k],b.b.max[k])-Math.max(x,b.b.min[k]));if(span.some(x=>x<-EPS))continue;
   if(span.some(x=>x<=EPS)){if(!mates.has(key))boundaryAabb.push(key);continue;}positive++;
   if(!cache.intersects(a,b))continue;if(mates.has(key))mateContacts++;else oldHits.push({pair:key,spans:span,plane:separating(a.r,b.r,meshes)});
  }
  const n=g.length,z=ids.size;A.equal(comparisons,n*(n-1)/2-(n-z)*(n-z-1)/2);rows.push({angle,minimumGroundLdu,comparisons,positive,mateContacts,oldHits,boundaryAabb,strict:oldHits.filter(x=>x.plane.classification==='strict-source-plane-separation'),planeBoundary:oldHits.filter(x=>x.plane.classification==='source-plane-boundary-within-numeric-epsilon'),unresolved:oldHits.filter(x=>x.plane.classification==='unresolved-positive-source-contact')});
 }
 return {rows,finiteNonMatingPositiveContacts:rows.reduce((n,x)=>n+x.unresolved.length,0),finiteSourcePlaneBoundaries:rows.reduce((n,x)=>n+x.planeBoundary.length+x.boundaryAabb.length,0),finiteStrictSeparation:rows.reduce((n,x)=>n+x.strict.length,0),sourceMateContacts:rows.reduce((n,x)=>n+x.mateContacts,0),minimumGroundLdu:Math.min(...rows.map(x=>x.minimumGroundLdu)),stats:cache.stats(),...flags};
}
function pairsFor(c){const by=new Map(c.placements.map(p=>[p.id,p]));const out=c.placements.filter(p=>p.id.startsWith('wheel-stack-')&&p.id.endsWith('-outboard')&&['left','right'].includes(c.kinematics.groups[p.id])).map(stop=>{const prefix=stop.id.slice(0,-9),rim=by.get(prefix+'-rim'),shaft=by.get(prefix+'-axle')??c.placements.find(p=>p.id.startsWith(prefix)&&Parts.byId[p.part]?.kind==='axle');A(rim&&shaft);const s=Math.sign(rim.position[2]);A(s&&stop.position[2]*s>rim.position[2]*s&&Math.abs(shaft.axis[2])===1);return {stop,rim,shaft,s};});A.equal(out.length,2);return out;}
function axialStopGap(raw,entry,meshes){const rec=new Map(B.exportModel(raw).records.map(r=>[r.id,r])),a=rec.get(entry.rim.id),b=rec.get(entry.stop.id),axis=[0,0,-entry.s];return interval(b,meshes.get(b.modelId),axis)[0]-interval(a,meshes.get(a.modelId),axis)[1];}
function seatRay(t,px,py){
  let lo=Infinity,hi=-Infinity;
  for(const [p,q,r] of t){const ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],det=ax*by-ay*bx;if(Math.abs(det)<1e-9)continue;const dx=px-p[0],dy=py-p[1],u=(dx*by-dy*bx)/det,v=(ax*dy-ay*dx)/det;if(u<-EPS||v<-EPS||u+v>1+EPS)continue;const z=p[2]+u*(q[2]-p[2])+v*(r[2]-p[2]);lo=Math.min(lo,z);hi=Math.max(hi,z);}
  return Number.isFinite(lo)?{lo,hi}:null;
 }
function radialSeat(raw,entry,meshes){
 const records=new Map(B.exportModel(raw).records.map(r=>[r.id,r])),a=records.get(entry.rim.id),b=records.get(entry.stop.id),axis=[0,0,-entry.s],centre=[entry.rim.position[0]*20,-entry.rim.position[1]*20];
 function projected(r){const triangles=Local.triangles(meshes.get(r.modelId),r).t;return triangles.map(t=>t.map(v=>[v[0]-centre[0],v[1]-centre[1],dot(v,axis)]));}
 const rim=projected(a),stop=projected(b);

 // The source bush has a bore for the 6-LDU shaft and an approximate
 // 9-LDU outer envelope. Explicit rays beyond the shaft cylinder avoid
 // confusing the axle bore with the actual rim/retainer seating annulus.
 const samples=[];
 for(const radius of [6.5,7.5,8.5])for(let k=0;k<16;k++){const angle=2*Math.PI*(k+.5)/16,x=radius*Math.cos(angle),y=radius*Math.sin(angle),p=seatRay(rim,x,y),q=seatRay(stop,x,y);if(p&&q)samples.push({radius,sector:k,quadrant:Math.floor(k/4),rimOuterLdu:p.hi,bushInnerLdu:q.lo,gapLdu:q.lo-p.hi});}
 const nonpenetrating=samples.filter(q=>q.gapLdu>=-EPS),nearSeat=nonpenetrating.filter(q=>q.gapLdu<=MAX_GAP),quadrants=[...new Set(nearSeat.map(q=>q.quadrant))],minimumGapLdu=samples.length?Math.min(...samples.map(q=>q.gapLdu)):null;
 return {samples,minimumGapLdu,nearSeatCount:nearSeat.length,quadrants,eligible:samples.length>=16&&nearSeat.length>=12&&quadrants.length>=3&&minimumGapLdu>=-EPS,scope:'Discrete concentric source-triangle rays through the retainer annulus only, not the entire hub or contact/mould fit.',...flags};
}
async function repair(c,proof,baseline,meshes){
 const pairs=pairsFor(c),oldMates=C.validateAssembly(c.placements).mates,baselineGaps=pairs.map(q=>axialStopGap(c.placements,q,meshes)),baselineRadial=pairs.map(q=>radialSeat(c.placements,q,meshes)),trials=[];
 const shafts=Parts.catalog.filter(p=>p.kind==='axle'&&p.id!=='50450').sort((a,b)=>a.length-b.length);
 const maxOld=Math.max(...pairs.map(q=>Parts.byId[q.shaft.part].length));
 const angleList=baseline.rows.map(r=>r.angle);let viable=null;
 // Outward travel only; preserve the original inboard shaft tip when
 // replacing with the next exact stock length. No change to wheel centres,
 // other body parts or articulation geometry. Physical handling unresolved.
 for(let step=1;step<=25&&!viable;step++)for(const option of shafts.filter(d=>d.length>=maxOld&&d.length<=maxOld+2)){
   const shift=step*.05,change=new Map();for(const q of pairs){const oldLen=Parts.byId[q.shaft.part].length,shaftShift=(option.length-oldLen)/2;change.set(q.stop.id,{...q.stop,position:q.stop.position.map((v,i)=>i===2?v+q.s*shift:v)});change.set(q.shaft.id,{...q.shaft,part:option.id,position:q.shaft.position.map((v,i)=>i===2?v+q.s*shaftShift:v)});}
   const raw=c.placements.map(p=>change.get(p.id)??p),v=C.validateAssembly(raw),trial={shiftStuds:shift,shaftPart:option.id,shaftLength:option.length,nominal:v.ok&&v.components.length===1};
   trials.push(trial);if(!trial.nominal||!same(v.mates,oldMates)||!B.audit(raw).complete||!B.verifyRoundTrip(raw).unchanged)continue;
   const seatGaps=pairs.map(q=>axialStopGap(raw,q,meshes)),radial=pairs.map(q=>radialSeat(raw,q,meshes));trial.seatGapsLdu=seatGaps;trial.radial=radial.map(x=>({eligible:x.eligible,minimumGapLdu:x.minimumGapLdu,nearSeatCount:x.nearSeatCount,quadrants:x.quadrants,samples:x.samples.length}));if(radial.some(r=>!r.eligible))continue;
   const motion=Motion.sweep(raw,c.kinematics,[],25);trial.nominalMotion=[motion.minDegrees,motion.maxDegrees];if(!motion.neutral||motion.minDegrees>c.summary.motion.minDegrees+EPS||motion.maxDegrees<c.summary.motion.maxDegrees-EPS)continue;
   const candidate={...c,placements:raw,summary:{...c.summary,motion:{...c.summary.motion,...motion}}};const source=scan(candidate,{...proof,mates:v.mates},meshes,angleList);trial.unresolved=source.finiteNonMatingPositiveContacts;trial.planeBoundaries=source.finiteSourcePlaneBoundaries;trial.minGround=source.minimumGroundLdu;if(source.finiteNonMatingPositiveContacts||source.minimumGroundLdu<.5)continue;
   const access=await Access.review({id:c.id+'-source-seat',placements:raw});trial.access={status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length};if(access.report.stats.residualParts!==0||!access.report.chapters.length)continue;
   const changed=raw.filter((p,i)=>!same(p,c.placements[i])).map(p=>p.id);A(changed.every(id=>change.has(id)));for(const q of pairs)A(same(raw.find(p=>p.id===q.rim.id),q.rim));
   viable={candidate,changed,seatGapsLdu:seatGaps,radialSeat:radial,source,access:trial.access,...flags};break;
 }
 return {baselineGapsLdu:baselineGaps,baselineRadial,trials,viable,...flags};
}
(async()=>{controls();const [name,dir,out]=process.argv.slice(2),root=P.resolve(__dirname,'..'),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n)))),files=fs.readdirSync(dir).filter(x=>x.endsWith('-nominal.json')).sort();A(files.length>=1);fs.mkdirSync(out,{recursive:true});
 for(const file of files){const {candidate:c,proof}=JSON.parse(fs.readFileSync(P.join(dir,file))),old=JSON.parse(fs.readFileSync(P.join(dir,file.replace('-nominal.json','.json')))),v=C.validateAssembly(c.placements);A(v.ok&&v.components.length===1&&same(v.mates,proof.mates));const base=scan(c,proof,meshes,old.source.angles);A.equal(base.rows.length,old.source.rows.length);for(const [i,x] of base.rows.entries()){const prev=old.source.rows[i];A.equal(x.angle,prev.angle);A.deepEqual(x.oldHits.map(q=>q.pair),prev.nonMating.map(q=>q.pair));A.equal(x.mateContacts,prev.mateContacts);}
  const repairEvidence=await repair(c,proof,base,meshes),report={name,id:c.id,parts:c.placements.length,base,repair:repairEvidence,...flags};fs.writeFileSync(P.join(out,c.id+'.json'),JSON.stringify(report));
  console.log('STEERING_SOURCE_PLANES '+JSON.stringify({name,id:c.id,oldHits:base.rows.reduce((n,x)=>n+x.oldHits.length,0),strict:base.finiteStrictSeparation,orientedBoundary:base.rows.reduce((n,x)=>n+x.planeBoundary.length,0),unresolved:base.finiteNonMatingPositiveContacts,unresolvedPairs:base.rows.map(x=>({angle:x.angle,pairs:x.unresolved.map(y=>({pair:y.pair,gapLdu:y.plane.gapLdu}))})),mateContacts:base.sourceMateContacts,baselineSeatGapsLdu:repairEvidence.baselineGapsLdu,baselineRadial:repairEvidence.baselineRadial.map(r=>({minimumGapLdu:r.minimumGapLdu,samples:r.samples.length,nearSeatCount:r.nearSeatCount,quadrants:r.quadrants})),trials:repairEvidence.trials,repair:repairEvidence.viable?{parts:repairEvidence.viable.candidate.placements.length,changed:repairEvidence.viable.changed,seatGapsLdu:repairEvidence.viable.seatGapsLdu,radialSeat:repairEvidence.viable.radialSeat.map(r=>({minimumGapLdu:r.minimumGapLdu,nearSeatCount:r.nearSeatCount,quadrants:r.quadrants})),unresolved:repairEvidence.viable.source.finiteNonMatingPositiveContacts,planeBoundaries:repairEvidence.viable.source.finiteSourcePlaneBoundaries,access:repairEvidence.viable.access}:null,...flags}));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});

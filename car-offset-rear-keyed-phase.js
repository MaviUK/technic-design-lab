/* Research-only native phase diagnostic. Do not import these records into
 * the ordinary cardinal connection engine or treat the file as buildable. */
'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),S=require('./cad-source-surface'),Section=require('./gear-mesh-section'),T=require('./gear-profile');
const FLAGS=Object.freeze({physicalFitCertified:false,continuousMotionCertified:false,releaseEligible:false,ordinaryInterchangeAccepted:false});
const E=2e-6,round=x=>+x.toFixed(8)||0,near=(a,b)=>a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<1e-6),key=(a,b)=>[a,b].sort().join('/'),mul=(m,v)=>[0,1,2].map(i=>m.slice(i*3,i*3+3).reduce((a,n,j)=>a+n*v[j],0)),mm=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>[0,1,2].reduce((s,k)=>s+a[i*3+k]*b[k*3+j],0))),sub=(a,b)=>a.map((n,i)=>n-b[i]),add=(a,b)=>a.map((n,i)=>n+b[i]),tr=m=>[0,1,2].flatMap(i=>[0,1,2].map(j=>m[j*3+i]));
function rz(deg){const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [c,-s,0,s,c,0,0,0,1];}
function rotate(r,pivot,deg){const Q=rz(deg);return {...r,position:add(pivot,mul(Q,sub(r.position,pivot))).map(round),matrix:mm(Q,r.matrix).map(round)};}
function records(result,deg){
 A(Number.isFinite(deg)&&Math.abs(deg)<=22.5);const a=B.exportModel(result.placements),pivot=[20*result.station,-20*result.height,0],ids=new Set(['gearbridge-shaft',...result.keys.filter(k=>k.shaft==='gearbridge-shaft').map(k=>k.host)]);
 A.equal(ids.size,5);const rotor=a.records.filter(r=>ids.has(r.id));A.equal(rotor.length,5);A(rotor.every(r=>near(r.position.slice(0,2),pivot.slice(0,2))));
 const moved=a.records.map(r=>ids.has(r.id)?rotate(r,pivot,deg):r),shaft=moved.find(r=>r.id==='gearbridge-shaft'),oldShaft=a.records.find(r=>r.id===shaft.id);
 for(const id of ids){
  const before=a.records.find(r=>r.id===id),after=moved.find(r=>r.id===id);
  // Every keyed part retains its exact transform relative to the shaft.
  A(near(mul(tr(oldShaft.matrix),sub(before.position,oldShaft.position)),mul(tr(shaft.matrix),sub(after.position,shaft.position))));
  A(near(mm(tr(oldShaft.matrix),before.matrix),mm(tr(shaft.matrix),after.matrix)));
 }
 const ldr=['0 ORIGINAL RESEARCH ONLY - continuous phase, no ordinary CAD import or instructions','0 NOT ASSEMBLY VALIDATED; source surface and sampled gear section research only','0 LDraw library release '+a.release,...moved.flatMap(r=>['0 !TECHNIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\r\n')+'\r\n';
 const parsed=B.parseLdr(ldr);A.deepEqual(parsed.inventory,a.inventory);A.deepEqual(parsed.records.map(({step,...r})=>r),moved.map(({part,...r})=>r));if(deg!==0)A.throws(()=>B.importModel(ldr));
 return {records:moved,ldr,phaseDegrees:deg,movingIds:[...ids],keyedRelativeTransformsPreserved:true,sourceLibrary:a.release,...FLAGS};
}
const transform=(r,p)=>add(r.position,mul(r.matrix,p));
function sections(result,model,mesh,steps=128,stride=1){
 const ex=Section.extract('4019',mesh),byId=new Map(model.records.map(r=>[r.id,r])),pairs=[];
 A.equal(ex.teeth,16);
 for(const p of result.gearPairs){
  const a=byId.get(p.lower),b=byId.get(p.upper);A.equal(a.modelId,'4019');A.equal(b.modelId,'4019');A.equal(a.position[2],b.position[2]);A(Math.abs(Math.hypot(...sub(a.position,b.position))-40)<E);
  A(Math.abs(a.matrix[8])===1&&a.matrix[8]===b.matrix[8]);
  const counts=ex.sections.map(()=>0);let frames=0;
  for(let i=0;i<=steps;i++){
   let hit=false;const angle=22.5*i/steps,u=rotate(a,a.position,angle),v=rotate(b,b.position,-angle);
   for(const [j,s] of ex.sections.entries()){
    const pol=(r)=>s.polygon.filter((_,k)=>k%stride===0).map(([x,y])=>{let p=transform(r,[20*x,20*y,20*s.zStuds]);return [(p[0]-a.position[0])/20,(p[1]-a.position[1])/20];});
    if(T.overlaps(pol(u),pol(v))){counts[j]++;hit=true;}
   }if(hit)frames++;
  }
  pairs.push({...p,axisSign:a.matrix[8],frames:steps+1,radialSamples:720/stride,overlapFrames:frames,sliceOverlapFrames:counts});
 }
 return {pairs,allSampledOuterSectionsClear:pairs.every(p=>p.overlapFrames===0),basis:'actual native world transforms; 3 matching axial sections; relative equal and opposite rotation; holes and internal surfaces not tested',...FLAGS};
}
function staticScreen(base,result,model,meshes){
 const records=model.records,old=new Set(base.placements.map(p=>p.id)),moving=new Set(model.movingIds),v=C.validateAssembly(result.placements);A(v.ok);
 const mating=new Map(v.mates.map(m=>[key(m.shaft,m.host),m.type])),local=new Map(),cache=new Map();
 const shape=r=>{if(cache.has(r.id))return cache.get(r.id);const mesh=meshes.get(r.modelId);A(mesh?.faces?.length&&mesh.faces.length%12===0,'Missing pinned source '+r.modelId);
  if(!local.has(r.modelId)){const rows=[],f=mesh.faces;for(let i=0;i<f.length;i+=12)rows.push([0,3,6].map(j=>[f[i+j],f[i+j+1],f[i+j+2]]));local.set(r.modelId,rows);}
  const triangles=local.get(r.modelId).map(t=>t.map(p=>transform(r,p))),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const tri of triangles)for(const p of tri)for(let j=0;j<3;j++){min[j]=Math.min(min[j],p[j]);max[j]=Math.max(max[j],p[j]);}
  const x={triangles,min,max};cache.set(r.id,x);return x;};
 const clashes=[],mates=[],boundaries=[],stats={pairs:0,positive:0,tested:0,trianglesTested:0};
 const byId=new Map(records.map(r=>[r.id,r])), test=(a,b)=>{const x=shape(a),y=shape(b),spans=x.min.map((n,j)=>Math.min(x.max[j],y.max[j])-Math.max(n,y.min[j]));if(spans.some(n=>n<-E))return null;const name=key(a.id,b.id),matingType=mating.get(name)||null;
   if(spans.some(n=>n<=E)){boundaries.push({pair:name,matingType});return null;}stats.positive++;
   x.idx??=S.index(x.triangles);const q=S.examine(x.idx,y.triangles,{gap:0,stopAfterFirstIntersection:true});stats.tested++;stats.trianglesTested+=q.testedPairs;
   return {pair:name,parts:[a.modelId,b.modelId],matingType,surfaceIntersection:!!q.intersectingPairs};};
 // Only pairs involving a phased rotor are compared here; the preceding
 // cardinal branch separately checked unchanged new non-mating pairs.
 for(let i=0;i<records.length;i++)for(let j=0;j<i;j++){
  const a=records[i],b=records[j];if(!moving.has(a.id)&&!moving.has(b.id))continue;stats.pairs++;const r=test(a,b);if(!r)continue;
  if(r.matingType)mates.push(r);else if(r.surfaceIntersection)clashes.push(r);
 }
 const gearPairs=result.gearPairs.map(p=>{const x=mates.find(r=>r.pair===key(p.lower,p.upper));A(x?.matingType==='gear-pitch');return x;});
 A(result.keys.filter(k=>k.shaft==='gearbridge-shaft').every(k=>mates.some(x=>x.pair===key(k.shaft,k.host)&&x.matingType==='keyed')));
 A(result.shaftBearing.every(k=>mates.some(x=>x.pair===key(k.shaft,k.host)&&x.matingType==='free-rotation')));
 return {stats,nonMatingSurfaceIntersections:clashes,gearPairs,intendedMatingSurfaceContacts:mates,boundaries,allPhasedNonMatingSurfacesClear:clashes.length===0,gearPairSurfacesDisjoint:gearPairs.every(x=>!x.surfaceIntersection),basis:'Exact pinned source triangles at one static pose. Intended mates reported, not proof of solid clearance or real fit.',...FLAGS};
}
module.exports={records,sections,staticScreen,FLAGS};

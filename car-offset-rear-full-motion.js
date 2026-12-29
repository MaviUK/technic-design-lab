/* Original stock offset rear coupling: research-only full rotor poses.
 * All motions are sampled native source geometry, not continuous swept
 * solids, dynamics, steering, suspension or physical-running certification. */
'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),S=require('./cad-source-surface'),Ph=require('./car-offset-rear-keyed-phase');
const FLAGS=Object.freeze({physicalFitCertified:false,continuousMotionCertified:false,structuralStrengthCertified:false,ordinaryInterchangeAccepted:false,releaseEligible:false});
const EPS=2e-6,round=x=>+x.toFixed(8)||0,near=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-6),key=(a,b)=>[a,b].sort().join('/'),mul=(m,v)=>[0,1,2].map(i=>m.slice(i*3,i*3+3).reduce((a,n,j)=>a+n*v[j],0)),mm=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>[0,1,2].reduce((s,k)=>s+a[i*3+k]*b[k*3+j],0))),sub=(a,b)=>a.map((n,i)=>n-b[i]),add=(a,b)=>a.map((n,i)=>n+b[i]),tr=m=>[0,1,2].flatMap(i=>[0,1,2].map(j=>m[j*3+i]));
const rz=deg=>{const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [c,-s,0,s,c,0,0,0,1];};
function rotate(r,pivot,deg){const q=rz(deg);return {...r,position:add(pivot,mul(q,sub(r.position,pivot))).map(round),matrix:mm(q,r.matrix).map(round)};}
function prepare(base,result){
 const v=C.validateAssembly(result.placements);A(v.ok&&B.audit(result.placements).complete);const phase=Ph.records(result,11.25),by=new Map(phase.records.map(r=>[r.id,r])),stubs=base.mount.mounts.filter(m=>m.centre[0]===result.station);A.equal(stubs.length,2);
 const groups=stubs.map(m=>{
  const ids=[m.axleId,...v.mates.filter(q=>q.shaft===m.axleId&&q.type==='keyed').map(q=>q.host),m.tyreId],axle=by.get(m.axleId);
  A(ids.includes(m.rimId)&&ids.length===new Set(ids).size&&ids.every(id=>by.has(id)));A(v.mates.some(q=>key(q.host,q.shaft)===key(m.rimId,m.tyreId)));
  const p=[axle.position[0],axle.position[1],0];A(ids.every(id=>near(by.get(id).position.slice(0,2),p.slice(0,2))));return {id:m.id,shaft:m.axleId,pivot:p,moving:ids,direction:1};
 });
 const upper=by.get('gearbridge-shaft');groups.push({id:'upper',shaft:upper.id,pivot:[upper.position[0],upper.position[1],0],moving:phase.movingIds,direction:-1});A.equal(groups.length,3);
 const groupBy=new Map();for(const g of groups)for(const id of g.moving){A(!groupBy.has(id));groupBy.set(id,g);}
 const mates=new Map();for(const m of v.mates){const k=key(m.shaft,m.host);if(!mates.has(k))mates.set(k,new Set());mates.get(k).add(m.type);}
 const geared=result.gearPairs.map(p=>key(p.lower,p.upper)).sort();A(geared.every(k=>mates.get(k)?.has('gear-pitch')));
 // Every component declared keyed to one of the shafts must move as
 // one rigid rotor. Every tyre is carried with its rim even when unkeyed.
 for(const g of groups){const all=v.mates.filter(m=>m.shaft===g.shaft&&m.type==='keyed');A(all.every(m=>groupBy.get(m.host)===g));}
 return {phase,by,groups,groupBy,mates,geared,records:phase.records,...FLAGS};
}
function pose(p,theta){
 A(Number.isFinite(theta)&&theta>=0&&theta<=360);const records=p.records.map(r=>{const g=p.groupBy.get(r.id);return g?rotate(r,g.pivot,theta*g.direction):r;}),by=new Map(records.map(r=>[r.id,r]));
 for(const g of p.groups){const old=p.by.get(g.shaft),next=by.get(g.shaft);for(const id of g.moving){const a=p.by.get(id),b=by.get(id);A(near(mul(tr(old.matrix),sub(a.position,old.position)),mul(tr(next.matrix),sub(b.position,next.position))));A(near(mm(tr(old.matrix),a.matrix),mm(tr(next.matrix),b.matrix)));}}
 return {theta,records,...FLAGS};
}
function source(p,meshes,{frames=73,includeSameRotorAtStart=true}={}){
 A(Number.isInteger(frames)&&frames>=2&&frames<=361);
 const local=new Map(),fixedCache=new Map(),stationary=p.records.filter(r=>!p.groupBy.has(r.id)),moving=p.records.filter(r=>p.groupBy.has(r.id));
 function info(id){if(local.has(id))return local.get(id);const q=meshes.get(id);A(q?.faces?.length&&q.faces.length%12===0,'Missing pinned geometry '+id);let tri=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<q.faces.length;i+=12){const v=[0,3,6].map(j=>[q.faces[i+j],q.faces[i+j+1],q.faces[i+j+2]]);tri.push(v);for(const t of v)for(let a=0;a<3;a++){min[a]=Math.min(min[a],t[a]);max[a]=Math.max(max[a],t[a]);}}let result={tri,min,max};local.set(id,result);return result;}
 function shape(r){const q=info(r.modelId),f=v=>add(r.position,mul(r.matrix,v)),points=[];for(const x of [q.min[0],q.max[0]])for(const y of [q.min[1],q.max[1]])for(const z of [q.min[2],q.max[2]])points.push(f([x,y,z]));return {bounds:{min:[0,1,2].map(k=>Math.min(...points.map(t=>t[k]))),max:[0,1,2].map(k=>Math.max(...points.map(t=>t[k])))},triangles:()=>q.tri.map(t=>t.map(f)),record:r};}
 for(const r of stationary)fixedCache.set(r.id,shape(r));
 const summary=[],nonMating=new Map(),gearContacts=new Map(),bearingContacts=new Map(),matingContacts=new Map(),sameRotorContacts=new Map(),stats={potentialPairs:0,positiveBounds:0,triangleChecks:0,testedTrianglePairs:0,boundaryPairs:0};
 const record=(m,k,theta,types)=>{let x=m.get(k);if(!x)m.set(k,x={pair:k,types,frames:0,angles:[]});x.frames++;x.angles.push(theta);};
 for(let i=0;i<frames;i++){
  const theta=360*i/(frames-1),q=pose(p,theta),dyn=new Map(q.records.filter(r=>p.groupBy.has(r.id)).map(r=>[r.id,shape(r)])),row={theta,nonMating:0,gear:0,bearing:0,otherMating:0,sameRotor:0};
  const test=(a,b,sameRotor)=>{
   stats.potentialPairs++;const spans=a.bounds.min.map((n,k)=>Math.min(a.bounds.max[k],b.bounds.max[k])-Math.max(n,b.bounds.min[k]));if(spans.some(n=>n<-EPS))return;
   if(spans.some(n=>n<=EPS)){stats.boundaryPairs++;return;}stats.positiveBounds++;
   const name=key(a.record.id,b.record.id),types=[...(p.mates.get(name)||[])].sort();
   // Use cached fixed source index; use moving index for moving/moving.
   let u=a,v=b;if(!p.groupBy.has(b.record.id)){u=b;v=a;}u.tri??=u.triangles();u.index??=S.index(u.tri);v.tri??=v.triangles();const x=S.examine(u.index,v.tri,{gap:0,stopAfterFirstIntersection:true});stats.triangleChecks++;stats.testedTrianglePairs+=x.testedPairs;if(!x.intersectingPairs)return;
   if(!types.length){row.nonMating++;record(nonMating,name,theta,types);return;}
   if(types.includes('gear-pitch')){row.gear++;record(gearContacts,name,theta,types);return;}
   if(types.includes('free-rotation')){row.bearing++;record(bearingContacts,name,theta,types);return;}
   if(sameRotor){row.sameRotor++;record(sameRotorContacts,name,theta,types);return;}
   row.otherMating++;record(matingContacts,name,theta,types);
  };
  for(const a of dyn.values()){for(const b of fixedCache.values())test(a,b,false);}
  const all=[...dyn.values()];for(let a=0;a<all.length;a++)for(let b=0;b<a;b++){const sameRotor=p.groupBy.get(all[a].record.id)===p.groupBy.get(all[b].record.id);if(!sameRotor||(includeSameRotorAtStart&&i===0))test(all[a],all[b],sameRotor);}
  summary.push(row);
 }
 return {frames,spanDegrees:360,stepDegrees:360/(frames-1),stats,summary,nonMatingSurfaceIntersections:[...nonMating.values()],gearSurfaceIntersections:[...gearContacts.values()],freeBearingSurfaceIntersections:[...bearingContacts.values()],otherMovingMatingSurfaceIntersections:[...matingContacts.values()],rigidSameRotorMatingSurfaceIntersections:[...sameRotorContacts.values()],sampledNonMatingClear:nonMating.size===0,sampledGearSurfacesDisjoint:gearContacts.size===0,freeBearingSurfaceIntersectionsUnresolved:bearingContacts.size>0,scope:'Full 360 degree sampled rigid rotor source surface diagnostic. Positive surface intersections need separate contact/solid interpretation. Boundary-only or contained-solid interference, manufacturing tolerances, physical motion, loads and continuous clearance are not certified.',...FLAGS};
}
function exportResearch(p,q){const ldr=['0 ORIGINAL RESEARCH ONLY: sampled rear rotor pose; NOT an ordinary engineered assembly','0 LDraw library release '+p.phase.sourceLibrary,...q.records.flatMap(r=>['0 !TECHNIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\r\n')+'\r\n';const parsed=B.parseLdr(ldr);A.deepEqual(parsed.records.map(({step,...r})=>r),q.records.map(({part,...r})=>r));A.throws(()=>B.importModel(ldr));return ldr;}
module.exports={prepare,pose,source,exportResearch,FLAGS};

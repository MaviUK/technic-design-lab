/* Independent sampled radial source-shell check. Neither F.finite mate
 * classification nor the nominal seat model is used to grant radial clearance.
 * Exact section lines at off-vertex stations, then 128 rays per section.
 * Only sampled source geometry; load/physical fit/continuous motion unverified. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),S=require('./wide-through-key-shaft-research.cjs'),D=require('../car-direct-rear-axle'),G=require('./cad-differential-source.cjs'),F=require('./cad-direct-axle-hard-stops.cjs'),L=require('../ldraw-preview');
const [folder,track,out]=process.argv.slice(2),q=S.assess(+track),oldMesh=F.meshLoader(folder),sleeve=L.parse(G.bundle(folder,'6538a'));
const E=1e-7,round=x=>Math.round(x*1e6)/1e6||0,cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
function section(ts,z){
 const rows=[];
 for(const t of ts){
   if(t.every(p=>p[2]<z)||t.every(p=>p[2]>z))continue;
   const p=[];
   for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3];if((a[2]<z)===(b[2]<z))continue;const f=(z-a[2])/(b[2]-a[2]);p.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);}
   if(p.length===2&&Math.hypot(...sub(p[1],p[0]))>E)rows.push(p);
 }
 return rows;
}
function radial(rows,dir){
 let min=Infinity;
 for(const [a,b] of rows){const s=sub(b,a),den=cross(dir,s);if(Math.abs(den)<E)continue;const t=cross(a,s)/den,u=cross(a,dir)/den;if(t>0&&u>=-E&&u<=1+E)min=Math.min(min,t);}
 return min;
}
const angles=Array.from({length:128},(_,i)=>[Math.cos((i+.371)*2*Math.PI/128),Math.sin((i+.371)*2*Math.PI/128)]),memo=new Map(),results=[];
function check(shaft,coupler){
 const relative={...shaft,position:shaft.position.map((v,i)=>v-coupler.position[i])},zero={...coupler,position:[0,0,0]},key=JSON.stringify([shaft.modelId,relative.position,relative.matrix,zero.matrix]);
 if(memo.has(key))return memo.get(key);
 A.deepEqual([shaft.matrix[0],shaft.matrix[3],shaft.matrix[6]],[coupler.matrix[2],coupler.matrix[5],coupler.matrix[8]]);
 A(relative.position.slice(0,2).every(v=>Math.abs(v)<E));
 const inner=G.triangles(oldMesh(shaft),relative),outer=G.triangles(sleeve,zero),a=G.bounds(inner),b=G.bounds(outer),lo=Math.max(a.min[2],b.min[2]),hi=Math.min(a.max[2],b.max[2]);A(hi-lo>=10-E);
 // Sample the full retained length, not merely the favourable full-key middle.
 const n=Math.ceil((hi-lo)*2),step=(hi-lo)/n;let minGap=Infinity,worst=null,rays=0;
 for(let i=0;i<n;i++){
   const z=lo+(i+.371)*step,aa=section(inner,z),bb=section(outer,z);A(aa.length&&bb.length);
   for(let j=0;j<angles.length;j++){const a=radial(aa,angles[j]),b=radial(bb,angles[j]);A(Number.isFinite(a)&&Number.isFinite(b));const gap=b-a;rays++;if(gap<minGap){minGap=gap;worst={z:round(z),angleIndex:j,shaftRadius:round(a),cavityRadius:round(b),gap:round(gap)};}}
 }
 const r={shaft:shaft.modelId,relativePosition:relative.position,axialOverlapLdu:round(hi-lo),sections:n,rays,minGapLdu:round(minGap),worst};memo.set(key,r);return r;
}
const poses=[S.pose(q)];for(const p of D.poses)for(const a of [-.5,.5])for(const b of [-.5,.5])for(const x of ['minimum','maximum'])for(const y of ['minimum','maximum'])poses.push(S.pose(q,p,[a,b],[x,y]));for(let mask=0;mask<16;mask++)poses.push(S.pose(q,'neutral',[0,0],['neutral','neutral'],Array.from({length:4},(_,i)=>mask&(1<<i)?.5:-.5)));A.equal(poses.length,193);
for(const d of poses){for(const name of ['left','right']){const coupler=d.records.find(r=>r.id===name+'-drive-coupler');for(const id of [name+'-input',name+'-input-outer'])results.push({pose:d.pose,id,...check(d.records.find(r=>r.id===id),coupler)});}}
const rows=[...memo.values()],minGap=Math.min(...rows.map(r=>r.minGapLdu)),failed=rows.filter(r=>r.minGapLdu<-.01),summary={track:+track,poses:poses.length,interfaces:results.length,uniqueSections:rows.reduce((s,r)=>s+r.sections,0),uniqueRays:rows.reduce((s,r)=>s+r.rays,0),uniqueRelativePoses:rows.length,minGapLdu:minGap,radialSampleClear:failed.length===0,negativeConfigurations:failed.length,firstFailure:failed[0]??null,physicalFitCertified:false,continuousMotionAccepted:false};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'report.json'),JSON.stringify({summary,unique:rows},null,2));console.log('THROUGH_KEY_RADIAL '+JSON.stringify(summary));
// A discovery of source interference is a valid research outcome, never acceptance.

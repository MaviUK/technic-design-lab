'use strict';
/* Fixed original source-only diagnostic. No candidate selection or fit relaxation. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),S=require('../cad-source-surface'),Assets=require('../car-browser-native-assets'),H=require('../car-access-sha256'),root=P.resolve(__dirname,'..');
const flags={physicalFitCertified:false,releaseEligible:false,heldOutUsedForSelection:false,diagnosticOnly:true};
const cases=[{"sourceOK":false,"frameId":"upper-bonnet-support-0--1","part":"32271","position":[7,7,-8],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":false,"frameId":"upper-bonnet-support-0-1","part":"32271","position":[7,7,8],"axis":[0,-1,0],"along":[0,0,-1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32524","position":[7,7,-7],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32524","position":[7,7,1],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":false,"frameId":"upper-bonnet-support-0--1","part":"32524","position":[7,7,-8],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":false,"frameId":"upper-bonnet-support-0-1","part":"32524","position":[7,7,2],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-3],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,3],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-2],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,2],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,6],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-6],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,7],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-7],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32316","position":[7,7,-6],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32316","position":[7,7,2],"axis":[0,1,0],"along":[0,0,1]}];
const E=1e-5,sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),norm=a=>Math.sqrt(dot(a,a)),cad=p=>[20*p[0],-20*p[1],-20*p[2]],round=p=>p.map(x=>Math.round(x*1e4)/1e4||0);
function bounds(pts){return {min:[0,1,2].map(i=>Math.min(...pts.map(v=>v[i]))),max:[0,1,2].map(i=>Math.max(...pts.map(v=>v[i])))};}
function cells(p){return C.place(p).cells.map(c=>bounds([cad(c.box.min),cad(c.box.max)]));}
function dist(p,c){return Math.sqrt(c.min.reduce((n,v,i)=>n+Math.max(0,v-p[i],p[i]-c.max[i])**2,0));}
function pointDist(p,cc){return Math.min(...cc.map(c=>dist(p,c)));}
function source(p,mesh){const r=B.exportModel([p]).records[0],f=mesh.get(r.modelId)?.faces;A(f?.length&&f.length%12===0);const ts=[];for(let i=0;i<f.length;i+=12)ts.push([0,3,6].map(j=>r.position.map((v,a)=>v+[0,1,2].reduce((n,k)=>n+r.matrix[a*3+k]*f[i+j+k],0))));return {r,ts};}
function boxBounds(bb){return bounds(bb.flatMap(b=>[b.min,b.max]));}
function sourceBounds(ts){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const t of ts)for(const p of t)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}return {min:round(min),max:round(max)};}
function surfaceCoverage(ts,cc){let samples=0,outside=0,max=0,over1=0,over3=0;for(const t of ts){const center=[0,1,2].map(i=>t.reduce((n,p)=>n+p[i],0)/3);for(const p of t.concat([center])){samples++;const d=pointDist(p,cc);if(d>E)outside++;if(d>1)over1++;if(d>3)over3++;max=Math.max(max,d);}}return {samples,outside,over1Ldu:over1,over3Ldu:over3,maxOutsideLdu:Math.round(1e4*max)/1e4};}
/* Partition every exact source triangle by the nominal Cartesian cell grid.
 * A set of sample points is not enough for concave unions. Every nondegenerate
 * convex polygon piece must be wholly contained in one box. The box interiors
 * of the two parts must also be strictly disjoint. This proves only a shared
 * boundary classification for source surfaces, not closed-solid fit. */
function clipProof(ts,cc){
 const planes=[0,1,2].map(i=>[...new Set(cc.flatMap(b=>[b.min[i],b.max[i]]).map(x=>Math.round(x*1e7)/1e7))].sort((a,b)=>a-b));
 const tol=1e-6,inside=(p,c)=>p.every((v,i)=>v>=c.min[i]-tol&&v<=c.max[i]+tol);
 const unique=v=>v.filter((p,i)=>!i||norm(sub(p,v[i-1]))>tol).filter((p,i,a)=>i!==a.length-1||norm(sub(p,a[0]))>tol);
 function partition(poly,axis,v){
   const low=[],high=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],x=a[axis]-v,y=b[axis]-v;
     if(x<=tol)low.push(a);if(x>=-tol)high.push(a);
     if(x<-tol&&y>tol||x>tol&&y<-tol){const f=x/(x-y),q=a.map((n,k)=>n+(b[k]-n)*f);q[axis]=v;low.push(q);high.push(q);}
   }return [unique(low),unique(high)].filter(p=>p.length>=3);
 }
 let pieces=0,uncovered=0,triangles=0,degenerate=0,maxFragments=0,examples=[];
 for(const t of ts){if(!S.triangle(t).valid){degenerate++;continue;}triangles++;let ps=[t];
   for(let i=0;i<3;i++)for(const v of planes[i]){const next=[];for(const p of ps){const q=p.map(x=>x[i]-v);if(Math.min(...q)<-tol&&Math.max(...q)>tol)next.push(...partition(p,i,v));else next.push(p);}if(!next.length)throw Error('Source polygon lost during partition');ps=next;}
   maxFragments=Math.max(maxFragments,ps.length);for(const p of ps){pieces++;if(!cc.some(c=>p.every(v=>inside(v,c)))){uncovered++;if(examples.length<6)examples.push(p.map(round));}}
 }
 return {triangles,degenerate,pieces,uncovered,examples,maxFragments,complete:uncovered===0,scope:'Full source triangle partition by nominal AABB cell planes; epsilon 1e-6 LDU.'};
}
function boxInteriorIntersection(a,b){return a.min.every((x,i)=>Math.min(a.max[i],b.max[i])-Math.max(x,b.min[i])>1e-6);}
function positiveSharedBoxes(a,b){return a.reduce((n,c)=>n+b.filter(d=>boxInteriorIntersection(c,d)).length,0);}

function planeState(t,v){const n=norm(t.normal);A(n>E);const d=v.map(p=>dot(sub(p,t.v[0]),t.normal)/n);return {straddles:Math.min(...d)<-E&&Math.max(...d)>E,coplanar:d.every(x=>Math.abs(x)<=E),min:Math.min(...d),max:Math.max(...d)};}
function overlapWitness(a,b){return {min:[0,1,2].map(i=>Math.max(a.min[i],b.min[i])),max:[0,1,2].map(i=>Math.min(a.max[i],b.max[i]))};}
function classify(ft,bt,fc,bc){
 const idx=S.index(ft),counts={intersections:0,bothStraddle:0,oneStraddles:0,coplanar:0,boundaryOrTangent:0,overlapBoxOutsideBothNominal:0},witnesses=[];
 for(const v of bt){const b=S.triangle(v);if(!b.valid)continue;for(const a of idx.query(b,0)){if(!S.intersects(a,b))continue;counts.intersections++;const l=planeState(a,b.v),r=planeState(b,a.v),kind=l.coplanar&&r.coplanar?'coplanar':l.straddles&&r.straddles?'bothStraddle':l.straddles||r.straddles?'oneStraddles':'boundaryOrTangent';counts[kind]++;
   const w=overlapWitness(a,b),center=w.min.map((x,i)=>(x+w.max[i])/2),fd=pointDist(center,fc),bd=pointDist(center,bc);if(fd>E&&bd>E)counts.overlapBoxOutsideBothNominal++;
   if(witnesses.length<12||kind==='bothStraddle'&&!witnesses.some(w=>w.kind===kind)){witnesses.push({kind,overlapBox:{min:round(w.min),max:round(w.max)},boxCenterNominalDistanceLdu:round([fd,bd]),frameTriangle:a.v.map(round),carrierTriangle:b.v.map(round)});}
 }}
 return {counts,witnesses,warning:'Plane-straddling and coplanar classification of source triangles, not solid penetration depth or physical fit.'};
}
function test(){const left={min:[0,0,0],max:[1,1,1]},right={min:[1,0,0],max:[2,1,1]},gap={min:[2,0,0],max:[3,1,1]},t=[[[0,0,.5],[2,0,.5],[0,1,.5]]];A(clipProof(t,[left,right]).complete);A(!clipProof([[[0,0,.5],[3,0,.5],[0,1,.5]]],[left,gap]).complete);A.equal(positiveSharedBoxes([left],[right]),0);A.equal(positiveSharedBoxes([left],[left]),1);const p=S.triangle([[0,0,0],[4,0,0],[0,4,0]]);A.equal(planeState(p,[[1,1,0],[1,2,0],[2,1,0]]).coplanar,true);A.equal(planeState(p,[[1,1,-1],[1,1,1],[2,1,0]]).straddles,true);A.equal(planeState(p,[[1,1,0],[1,2,1],[2,1,0]]).straddles,false);A.equal(pointDist([2,0,0],[{min:[-1,-1,-1],max:[1,1,1]}]),1);console.log('FRAME_CONTACT_CLASSIFICATION_CONTROLS_PASS');}
(async()=>{test();const [dir,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(P.join(dir,'frozen-job.json'))),original=job.incumbent;
A.equal(H.hash(JSON.stringify(original.placements)),'de9c0ad4388a335e2cf50493ad2c5c53409debe152d50fb9bed42f0e233af146');A.equal(original.placements.length,455);A(C.validateAssembly(original.placements).ok);
const mesh=await Assets.load(async p=>new Response(fs.readFileSync(P.join(root,p)))),frames=new Map(),rows=[];
for(const q of cases){const frame=original.placements.find(p=>p.id===q.frameId);A(frame&&frame.part==='39794');const p={id:'diagnostic-carrier',part:q.part,position:q.position,axis:q.axis,along:q.along,colour_key:'unspecified'};
let f=frames.get(frame.id);if(!f){const x=source(frame,mesh),cc=cells(frame);f={...x,cc,report:{placement:frame,record:x.r,nominalBounds:boxBounds(cc),sourceBounds:sourceBounds(x.ts),coverage:surfaceCoverage(x.ts,cc),partition:clipProof(x.ts,cc)}};frames.set(frame.id,f);}
const b=source(p,mesh),bc=cells(p),nominalOverlap=C.place(frame).cells.some(a=>C.place(p).cells.some(b=>C.cellOverlap(a,b))),contact=classify(f.ts,b.ts,f.cc,bc),partition=clipProof(b.ts,bc),positiveBoxes=positiveSharedBoxes(f.cc,bc),boundaryOnlyProof=f.report.partition.complete&&partition.complete&&positiveBoxes===0;A(contact.counts.intersections>0,'Frozen rejected pair must still intersect');
rows.push({case:q,record:b.r,nominalBounds:boxBounds(bc),sourceBounds:sourceBounds(b.ts),coverage:surfaceCoverage(b.ts,bc),nominalOverlap,contact,partition,positiveBoxes,boundaryOnlyProof});}
fs.mkdirSync(out,{recursive:true});const report={frames:[...frames.values()].map(f=>f.report),rows,...flags};fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('FRAME_SOURCE_BOUNDARY_PROOF '+JSON.stringify({frames:report.frames,rows:rows.map(({case:q,nominalBounds,sourceBounds,coverage,nominalOverlap,contact,partition,positiveBoxes,boundaryOnlyProof})=>({case:q,nominalBounds,sourceBounds,coverage,nominalOverlap,partition,positiveBoxes,boundaryOnlyProof,counts:contact.counts,first:contact.witnesses.find(w=>w.kind==='bothStraddle')??contact.witnesses[0]})),...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});

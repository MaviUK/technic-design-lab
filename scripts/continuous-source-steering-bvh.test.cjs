'use strict';
const A=require('node:assert/strict'),S=require('../car-source-continuous-steering-bvh');
const p=[[-1,-1,-1],[-1,-1,1],[-1,1,-1],[-1,1,1],[1,-1,-1],[1,-1,1],[1,1,-1],[1,1,1]],faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]].flatMap(([a,b,c,d])=>[a,b,c,a,c,d]);
function cube(offset=[0,0,0]){const a=[];for(let i=0;i<faces.length;i+=3){for(const j of [0,1,2])a.push(...p[faces[i+j]].map((x,k)=>x+offset[k]));a.push(0,0,1);}return a;}
const meshes=new Map([['cube',{faces:Float64Array.from(cube())}],['two-pads',{faces:Float64Array.from([...cube([0,0,-10]),...cube([0,0,10])])}]]),r=(id,position,modelId='cube')=>({id,position,matrix:[1,0,0,0,1,0,0,0,1],modelId}),kinematics={groups:{arm:'right',tie:'tie'},pivots:{right:[0,0,0]},lever:2};
const run=(records,min=-10,max=10,mates=[],options={})=>S.review({records,kinematics,motion:{neutral:true,minDegrees:min,maxDegrees:max},mates,meshes,...options});
let q=run([r('arm',[0,0,0]),r('pads',[0,0,0],'two-pads')]);A.equal(q.strictWholePartPlanePairs,0);A.equal(q.additionalStrictSourceSurfacePairs,1);A(q.allRelativeNonMatingSourceSurfacesSeparated&&q.rows[0].minMarginLdu>0&&!q.solidNoncontainmentCertified&&!q.physicalFitCertified);
q=run([r('tie',[0,0,0]),r('pads',[0,0,0],'two-pads')],-5,5);A.equal(q.additionalStrictSourceSurfacePairs,1);A(q.rows[0].nodeChecks>0);
const theta=5*Math.PI/180,mid=[40*Math.cos(theta),0,40*Math.sin(theta)];q=run([r('arm',[40,0,0]),r('hidden',mid)],0,10);A.equal(q.remainingUnresolvedPairs,1);A(!q.allRelativeNonMatingSourceSurfacesSeparated&&q.rows[0].blocker&&q.rows[0].nodeChecks>0);
q=run([r('arm',[40,0,0]),r('contact',[40,2,0])]);A.equal(q.remainingUnresolvedPairs,1);A.equal(q.rows[0].previousStatus,'invariant-near-boundary');
q=run([r('arm',[0,0,0]),r('pads',[0,0,0],'two-pads')],-10,10,[],{maxNodeChecks:1});A.equal(q.rows[0].status,'unresolved-budget');A.equal(q.remainingUnresolvedPairs,1);
q=run([r('arm',[0,0,0]),r('pads',[0,0,0],'two-pads')],-10,10,[{shaft:'arm',host:'pads',type:'nominal-bearing'}]);A.equal(q.exactMatingPairs,1);A.equal(q.rows.length,0);A(!q.sourceRunningFitCertified);
q=run([r('arm',[40,0,0]),r('far',[100,0,0])]);A.equal(q.strictWholePartPlanePairs,1);A.equal(q.rows.length,0);
console.log('PASS continuous concave source surfaces, translating tie, hidden intermediate blocker, contact boundary, bounded work, mate exclusion, prior strict plane.');

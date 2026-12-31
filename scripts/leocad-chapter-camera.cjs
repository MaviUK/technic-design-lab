'use strict';
/* Research-only explicit chapter framing for LeoCAD 26.09. Native source
 * bounds are used for the cumulative subset, not the complete vehicle or a
 * default auto-fit. Images remain subject to the unchanged strict PNG gate. */
const N=require('../cad-native-parts');
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),round=n=>Math.round(n*1e6)/1e6||0;
function sourceBox(r){
 const b=N.parts[r.part]?.boundsLdu;if(!b||b.center.length!==3||b.size.length!==3||b.size.some(x=>!Number.isFinite(x)||x<=0))throw Error('Missing exact source bounds for '+r.id);
 const c=r.position.map((x,i)=>x+dot(b.center,r.matrix.slice(3*i,3*i+3))),d=r.matrix.reduce((a,x,j)=>(a[Math.floor(j/3)]+=Math.abs(x)*b.size[j%3]/2,a),[0,0,0]);
 return {min:c.map((x,i)=>x-d[i]),max:c.map((x,i)=>x+d[i])};
}
function chapterCameras(exported,steps,reference){
 if(!exported.explicitSteps||!Array.isArray(steps)||steps.length!==exported.stepCount||!reference||reference.id!=='front-left')throw Error('Complete explicit chapter framing and a checked oblique reference required');
 const records=new Map(exported.records.map(r=>[r.id,r])),seen=new Set,dir=sub(reference.position,reference.target),norm=Math.hypot(...dir),up=reference.up.slice();
 if(!Number.isFinite(norm)||norm<=0||up.length!==3||up.some(x=>!Number.isFinite(x)))throw Error('Invalid chapter camera direction');const n=dir.map(x=>x/norm);
 if(Math.abs(dot(n,up))>1e-5)throw Error('Reference camera up vector is not orthogonal');
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x),out=[];
 for(const [i,g] of steps.entries()){
  if(!Array.isArray(g)||!g.length)throw Error('An empty explicit chapter cannot be framed');
  for(const id of g){const r=records.get(id);if(!r||seen.has(id))throw Error('Unknown or repeated chapter placement '+id);seen.add(id);const b=sourceBox(r);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],b.min[j]);hi[j]=Math.max(hi[j],b.max[j]);}}
  const target=lo.map((x,j)=>(x+hi[j])/2),diagonal=Math.hypot(...sub(hi,lo)),distance=Math.max(100,diagonal*2.5);
  if(!Number.isFinite(distance)||distance<=0)throw Error('Nonfinite native prefix frame');
  out.push({step:i+1,visiblePlacements:seen.size,position:target.map((x,j)=>round(x+n[j]*distance)),target:target.map(round),up:up.map(round),sourceBoundsLdu:{min:lo.map(round),max:hi.map(round)},diagonalLdu:round(diagonal),distanceLdu:round(distance),orthographic:true,scope:'Exact source-derived cumulative bounds; rendering and visibility still independently checked.',physicalFitCertified:false});
 }
 if(seen.size!==records.size)throw Error('Incomplete cumulative chapter inventory');
 return out;
}
module.exports={sourceBox,chapterCameras};

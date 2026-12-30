/* Fixed exact-source cross-group separation only. Source topology and all
 * prior local contact limitations remain: no whole-mechanism running claim. */
'use strict';
const E=1e-5,rad=Math.PI/180,flags=Object.freeze({physicalFitCertified:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,sourceMatedContactMotionAccepted:false,runningDriveAccepted:false,differentialMotionAccepted:false,loadedMotionCertified:false,simultaneousMotionCertified:false,axialRetentionCertified:false,wholeMechanismAccepted:false,releaseEligible:false});
function trigRange(a,b,lo,hi){
 if(![a,b,lo,hi].every(Number.isFinite)||lo>hi)throw Error('Invalid trigonometric interval');
 const f=x=>a*Math.cos(x)+b*Math.sin(x),p=Math.atan2(b,a),vals=[f(lo),f(hi)];
 for(let k=Math.ceil((lo-p)/Math.PI);k<=Math.floor((hi-p)/Math.PI);k++)vals.push(f(p+k*Math.PI));
 return [Math.min(...vals),Math.max(...vals)];
}
function worldVertices(record,mesh){
 if(!mesh?.faces?.length||mesh.faces.length%12||!Array.isArray(record.position)||record.position.length!==3||!Array.isArray(record.matrix)||record.matrix.length!==9)throw Error('Missing complete native geometry '+record.id);
 const a=mesh.faces,rows=[];for(let i=0;i<a.length;i+=12)for(const j of [0,3,6]){
 const p=[a[i+j],a[i+j+1],a[i+j+2]],v=record.position.map((x,k)=>x+p.reduce((t,y,l)=>t+y*record.matrix[k*3+l],0));if(!v.every(Number.isFinite))throw Error('Nonfinite native geometry');rows.push(v);}
 return rows;
}
function frontEnvelope(record,mesh,k,degrees){
 const g=k.groups[record.id],lo=degrees[0]*rad,hi=degrees[1]*rad,v=worldVertices(record,mesh);let min=Infinity,max=-Infinity;
 if(!['tie','left','right'].includes(g))throw Error('Missing moving steering rigid group');
 const p=g==='tie'?null:k.pivots[g]?.map((x,i)=>x*(i===0?20:-20));if(g!=='tie'&&(!p||!p.every(Number.isFinite)))throw Error('Missing steering source pivot');
 for(const [x,,z] of v){const [a,b]=g==='tie'?trigRange(k.lever*20,0,lo,hi):trigRange(x-p[0],-(z-p[2]),lo,hi),o=g==='tie'?x-k.lever*20:p[0];min=Math.min(min,a+o);max=Math.max(max,b+o);}
 return {id:record.id,modelId:record.modelId,group:g,x:[min-E,max+E],vertices:v.length};
}
function rearEnvelope(record,mesh,pivot){
 if(!pivot||pivot.length!==2||!pivot.every(Number.isFinite))throw Error('Missing rear rotor source pivot');
 const v=worldVertices(record,mesh);let r=0;for(const [x,y] of v)r=Math.max(r,Math.hypot(x-pivot[0],y-pivot[1]));
 return {id:record.id,modelId:record.modelId,group:'equal-rate-rear',x:[pivot[0]-r-E,pivot[0]+r+E],vertices:v.length,radiusLdu:r};
}
function separation(front,rear){
 if(!front.length||!rear.length)throw Error('Both exact moving groups required');let minimum=Infinity,closest=null;const unresolved=[];
 for(const a of front)for(const b of rear){const margin=Math.max(b.x[0]-a.x[1],a.x[0]-b.x[1]);if(margin<minimum){minimum=margin;closest=[a.id,b.id];}if(margin<=0)unresolved.push({front:a.id,rear:b.id,marginLdu:margin});}
 return {strictAllCrossGroupPairs:unresolved.length===0,minimumPairMarginLdu:minimum,closestPair:closest,checkedPairs:front.length*rear.length,unresolved,...flags};
}
module.exports=Object.freeze({trigRange,worldVertices,frontEnvelope,rearEnvelope,separation,flags});

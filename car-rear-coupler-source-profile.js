/* Research only: exact source surface observations for a 2L coaxial axle
 * coupler. Separate central-stop geometry from nominal two-seat modelling. */
'use strict';
const S=require('./cad-source-surface'),Axle=require('./car-source-axle-release'),E=1e-7;
const matrixForAxis=j=>[[0,1,0,0,0,1,1,0,0],[0,0,1,1,0,0,0,1,0],[1,0,0,0,1,0,0,0,1]][j];
const transform=(m,v)=>[0,1,2].map(i=>m[i*3]*v[0]+m[i*3+1]*v[1]+m[i*3+2]*v[2]);
const phase=(v,n)=>n===0?v:n===1?[-v[1],v[0],v[2]]:n===2?[-v[0],-v[1],v[2]]:[v[1],-v[0],v[2]];
function tris(mesh,m,shift=[0,0,0],turn=0){
 if(!mesh?.faces?.length||mesh.faces.length%12)throw Error('Exact source triangles required.');
 const rows=[];for(let i=0;i<mesh.faces.length;i+=12)rows.push([0,3,6].map(j=>phase(transform(m,Array.from(mesh.faces.slice(i+j,i+j+3))),turn).map((v,k)=>v+shift[k])));return rows;
}
function bounds(t){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const q of t)for(const v of q)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[j]);hi[j]=Math.max(hi[j],v[j]);}return {lo,hi,size:lo.map((n,i)=>hi[i]-n),center:lo.map((n,i)=>(n+hi[i])/2)};}
function ray(t,x,y){
 const hits=[];for(const [a,b,c] of t){const u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-a[0],c[1]-a[1]],d=u[0]*v[1]-u[1]*v[0];if(Math.abs(d)<1e-10)continue;
 const px=x-a[0],py=y-a[1],s=(px*v[1]-py*v[0])/d,r=(u[0]*py-u[1]*px)/d;if(s>=-E&&r>=-E&&s+r<=1+E)hits.push(a[2]+s*(b[2]-a[2])+r*(c[2]-a[2]));}
 hits.sort((a,b)=>a-b);return hits.filter((v,i)=>i===0||Math.abs(v-hits[i-1])>1e-5);
}
const rays=()=>{const a=[];for(const x of [-5.6,-3,-1.8,0,1.8,3,5.6])for(const y of [-5.6,-3,-1.8,0,1.8,3,5.6])if(Math.min(Math.abs(x),Math.abs(y))<=1.8&&Math.max(Math.abs(x),Math.abs(y))<=5.6)a.push([x,y]);return a;};
function check(mesh,shafts){
 const axis=mesh.size.indexOf(Math.max(...mesh.size)),m=matrixForAxis(axis),t=tris(mesh,m),b=bounds(t),center=b.center.every(v=>Math.abs(v)<=.001),twoL=Math.abs(b.size[2]-40)<=.001,radialMax=Math.max(...t.flatMap(q=>q.map(v=>Math.hypot(v[0],v[1]))));
 const rows=rays().map(p=>({p,hits:ray(t,...p)})),tipOccupied=rows.flatMap(r=>r.hits).filter(v=>Math.abs(v)>.5001&&Math.abs(v)<19.9999),centreHits=rows.flatMap(r=>r.hits).filter(v=>Math.abs(v)<=.5001);
 // Actual stock axles end 0.5 LDU short of their nominal geometric end.
 // Each source core slab stops at that real tip, not at the coupler seam.
 const core=[-1,1].map(sign=>({sign,...Axle.crossCore(t,[0,0,sign*10.25],2,9.75)}));
 const idx=S.index(t),poseRows=[];
 for(const shaft of shafts){
   const raw=tris(shaft.mesh,matrixForAxis(0)),sb=bounds(raw),expected=shaft.length*20-1,shaftProof=Math.abs(sb.size[2]-expected)<.001&&sb.center.every(v=>Math.abs(v)<.001)&&Math.max(...raw.flatMap(q=>q.map(v=>Math.hypot(v[0],v[1]))))<=6.001;
   for(const sign of [-1,1])for(let turn=0;turn<4;turn++){
     const moving=tris(shaft.mesh,matrixForAxis(0),[0,0,sign*shaft.length*10],turn),q=bounds(moving),tip=sign===1?q.lo[2]:q.hi[2],pairs=S.examine(idx,moving,{gap:0});
     poseRows.push({shaft:shaft.id,sign,turn,shaftProof,tip,nominalSeatLdu:20,sourceAxialSpanLdu:19.5,intersectingSurfacePairs:pairs.intersectingPairs,testedPairs:pairs.testedPairs,strictSourceSurfaceSeparation:pairs.intersectingPairs===0});
   }
 }
 const selected=Array.from({length:4},(_,turn)=>turn).find(turn=>poseRows.filter(r=>r.turn===turn).every(r=>r.shaftProof&&Math.abs(r.tip-r.sign*.5)<.001&&r.strictSourceSurfaceSeparation));
 const proof=centreHits.length?Math.max(...centreHits.map(Math.abs)):null;
 return {axis,matrix:m,bounds:b,radialMaxLdu:radialMax,centreAxialSurfaceExtentLdu:proof,axialRays:rows,unexpectedCavitySurfaceHits:tipOccupied,core,poses:poseRows,selectedQuarterTurn:selected??null,geometryCandidate:center&&twoL&&radialMax<=10.001&&tipOccupied.length===0&&core.every(q=>q.coreIntersections===0)&&selected!==undefined&&(proof===null||proof<.5),physicalFitCertified:false,sourceMatedContactMotionAccepted:false,ordinaryAssemblyAccepted:false};
}
module.exports={matrixForAxis,tris,bounds,ray,check};

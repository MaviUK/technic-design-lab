'use strict';
const A=require('node:assert/strict'),H=require('../car-steering-source-hull-motion');
const sq=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],k={lever:1,groups:{},pivots:{}};
A.equal(H.hull([[0,0],[0,1],[1,0],[1,1],[.5,.5],[0,0]]).length,4);
A.equal(H.projectionGap(sq(0,0,1),sq(3,0,1)),1);
A(H.projectionGap(sq(0,0,1),sq(1,0,1))<0);
const fixed={id:'a',model:'synthetic',points:sq(0,0,1),group:'fixed',y:[-1,1],speed:0},b={id:'b',model:'synthetic',points:sq(5,0,1),group:'left',pivot:[5,0],y:[-1,1],speed:Math.SQRT2};
A(H.proveShapes(fixed,b,k,8).eligible);
A(!H.proveShapes(fixed,{...b,points:sq(1,0,1),pivot:[1,0]},k,8).eligible);
A(H.proveShapes(fixed,{...b,points:sq(1,0,1),pivot:[1,0],y:[2,3]},k,8).eligible);
const tip={id:'c',model:'synthetic',points:sq(3,0,.2),group:'left',pivot:[3,8],y:[-1,1],speed:8.3};
A(H.proveShapes(fixed,tip,k,1).eligible);
A(!H.proveShapes({...fixed,points:sq(0,0,2)},tip,k,8).eligible);
console.log('Continuous source hull checks: strict positive separation, overlap withholding, y separation, rotation bounds');
// Sloped source prisms: whole projections overlap, but two-LDU Y slabs
// independently enclose the actual cross-sections with positive separation.
function prism(dx){
 const v=[[0,0,0],[1,0,0],[1,0,1],[0,0,1],[40,40,0],[41,40,0],[41,40,1],[40,40,1]].map(p=>[p[0]+dx,p[1],p[2]]);
 const faces=[];for(const q of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const tri of [[q[0],q[1],q[2]],[q[0],q[2],q[3]]])faces.push(...tri.flatMap(i=>v[i]),0,0,0);
 return {faces};
}
const rec=id=>({id,modelId:'synthetic',position:[0,0,0],matrix:[1,0,0,0,1,0,0,0,1]});
const ko={groups:{a:'fixed',b:'tie'},pivots:{},lever:.01},a=H.shape(rec('a'),prism(0),ko),s=H.shape(rec('b'),prism(4),ko);
A(!H.proveShapes(a,s,ko,8).eligible,'overlapping whole projected convex hull must not be accepted');
const proof=H.proveSlabs(a,s,ko,8);A(proof.eligible&&proof.slabsChecked===20&&proof.minimumCertifiedMarginLdu>0);
A(!H.proveSlabs(a,H.shape(rec('b'),prism(.5),ko),ko,8).eligible,'overlapping source slab must be withheld');
console.log('All source triangle slabs checked, whole-hull false positive removed, actual overlap withheld');

// Both complete sloping prism volumes remain disjoint at every angle, but
// 2-LDU slice projection overlaps. Finer exact clipped source slabs may
// establish the otherwise-withheld separation; a true overlap cannot pass.
const tight=H.shape(rec('b'),prism(2),ko),coarse=H.proveSlabs(a,tight,ko,8);
A(!coarse.eligible);const fine=H.proveFinerSlabs(a,tight,ko,8,coarse);
A(fine.eligible&&fine.finerSourceSlabs&&fine.slabStepLdu<=.5&&fine.minimumCertifiedMarginLdu>0&&fine.totalSlabs<=160);
const overlap=H.shape(rec('b'),prism(.5),ko),bad=H.proveSlabs(a,overlap,ko,8);A(!H.proveFinerSlabs(a,overlap,ko,8,bad).eligible);
A.equal(H.proveFinerSlabs(a,s,ko,8,proof),proof);
console.log('Fine clipped slabs preserve prior positive proofs; coarse false positive resolved; real overlapping volume withheld');

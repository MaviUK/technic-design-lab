'use strict';const A=require('node:assert/strict'),Q=require('../car-coupled-axial-steering-source-research'),BVH=require('../car-source-continuous-steering-bvh');
const mesh={faces:new Float64Array([0,0,0,1,0,0,0,1,0,0,0,1])},t=BVH.build(mesh),r=(id,x,y,z)=>({id,modelId:'coupon',position:[x,y,z],matrix:[1,0,0,0,1,0,0,0,1]}),a=r('a',0,0,0),b=r('b',0,0,2);
A(Q.pairSweep(a,b,t,t,-.4,.4,()=>true).ok);
A(!Q.pairSweep(a,b,t,t,-3,-1,()=>true).ok,'Endpoint-disjoint sweep crosses the other surface; must withhold');
A(Q.pairSweep(a,r('c',5,0,0),t,t,-20,20,()=>true).ok);
A(!Q.pairSweep(a,b,t,t,-.4,.4,()=>false).ok);
A.deepEqual(Q.coefficients('left-wheel-rim'),[0,0,1,1,0]);A.deepEqual(Q.coefficients('right-wheel-inner-collar'),[0,-1,0,0,0]);A.deepEqual(Q.coefficients('differential-case'),[1,0,0,0,0]);A.deepEqual(Q.coefficients('front-left-wheel-rim'),[0,0,0,0,0]);
const vertices=[[-1,-1,1,-.5,-.5],[1,1,-1,.5,.5]],v=Q.relativeRange(Q.coefficients('left-wheel-rim'),Q.coefficients('right-wheel-rim'),vertices);A(v[0]<-1&&v[1]>1);A(Q.relativeRange([0,0,1,0,0],[0,0,1,0,0],vertices).every(a=>Math.abs(a)<1e-5));console.log('AXIAL_SWEEP_COUPONS_OK');
const X=require('../car-source-invariant-boundary'),closed=Q.closedSweep(a,b,t,t,[X.exact(-2),X.exact(-1)],()=>true);A(closed.ok&&closed.closedPlanes===1,'Exact endpoint is a closed supporting plane, not clearance');A(!Q.closedSweep(a,b,t,t,[X.exact(-3),X.exact(-1)],()=>true).ok,'Swept interior overlap remains unresolved');A(!Q.closedSweep(a,b,t,t,[X.exact(-2),X.exact(-1)],()=>false).ok);console.log('EXACT_CLOSED_AXIAL_COUPONS_OK');

// Two original triangles meet on a vertical non-axis-aligned plane;
// axial translation preserves the plane. No ordinary X/Y/Z separating
// plane covers their full projections.
const left={faces:new Float64Array([-1,1,0,1,-1,1,1,1,0,0,0,1])},right={faces:new Float64Array([-1,1,0,1,-1,1,-1,-1,0,0,0,1])},sameR=r('oblique',0,0,0);
const oblique=Q.closedSweep(sameR,sameR,BVH.build(left),BVH.build(right),[X.exact(-.25),X.exact(.25)],()=>true);
A(oblique.ok&&oblique.closedPlanes>0&&oblique.exactTriangleTests>0,'Exact oblique closed half-space is required');console.log('EXACT_OBLIQUE_AXIAL_COUPON_OK');

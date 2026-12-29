'use strict';
const A=require('node:assert/strict'),C=require('../connections'),P=require('../parts'),B=require('../cad-bridge');
const place=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
A.equal(P.byId['59443'].sourceCentralKeyStop,true);
const j=place('join','59443',[0,0,0]),l=place('left','3705',[0,0,-2]),r=place('right','3705',[0,0,2]);
const v=C.validateAssembly([l,r,j]);A(v.ok);A.equal(v.mates.length,2);A.deepEqual(v.mates.map(m=>m.type),['keyed','keyed']);A(B.verifyRoundTrip([l,r,j]).unchanged);
A(C.validateAssembly([l,j]).ok,'a seated one-sided intermediate is not a false two-sided rotor');
const through=C.validateAssembly([place('through','3705',[0,0,0]),j]);A(!through.ok&&through.issues.some(x=>x.code==='CENTRAL_KEY_STOP'));
for(const z of [-1.75,1.75]){
  const v=C.validateAssembly([place('past','3705',[0,0,z]),j]);A(!v.ok&&v.issues.some(x=>x.code==='CENTRAL_KEY_STOP'));
}
for(const z of [-2.25,2.25]){
 const v=C.validateAssembly([place('short','3705',[0,0,z]),j]);A(!v.ok);
}
const a=[1,0,0],b=[0,1,0],x=C.validateAssembly([place('join','59443',[8,6,4],a,b),place('left','3705',[6,6,4],a,b),place('right','3705',[10,6,4],a,b)]);A(x.ok&&x.mates.length===2);
const reversed=C.validateAssembly([place('join','59443',[0,0,0],[0,0,-1]),l,r]);A(reversed.ok&&reversed.mates.length===2);
const spatial=C.validateAssembly([l,r,j],{spatialIndex:false});A.deepEqual(spatial,v);
console.log('INLINE_CENTRAL_STOP_VALIDATION '+JSON.stringify({twoDistinctSeats:true,oneSided:true,throughRejected:true,overtravelRejected:true,undertravelRejected:true,permutedAxis:true,spatialParity:true,sourceGeometryPhysicalFitCertified:false}));

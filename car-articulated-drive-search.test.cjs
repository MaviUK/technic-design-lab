const assert=require('node:assert/strict'),A=require('./car-articulated-drive-search'),K=require('./car-articulated-joint-kinematics'),P=require('./car-articulated-joint-source-profile'),SP=require('./car-articulated-route-source-profile'),F=require('./scripts/cad-rear-package-fixture.cjs'),N=require('./cad-native-parts'),V=require('./scripts/cad-articulated-route-source.cjs');
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),col=(m,j)=>[m[j],m[3+j],m[6+j]];
for(const family of Object.keys(K.families))for(const bend of [-25,-20,0,20,25])for(let spin=0;spin<360;spin+=15){
 const rs=K.poses(family,bend,spin,P.families[family].selectedOffsetDeg);
 for(const q of rs){const x=col(q.matrix,0),y=col(q.matrix,1),z=col(q.matrix,2);assert(Math.abs(dot(x,y))<1e-6&&Math.abs(dot(x,z))<1e-6&&Math.abs(dot(y,z))<1e-6);assert(Math.abs(dot(K.cross(x,y),z)-1)<1e-6);}
 if(family==='universal-3l'){const [a,b,c]=rs;assert(Math.abs(dot(col(a.matrix,0),col(b.matrix,0)))<1e-6);assert(Math.abs(dot(col(c.matrix,0),col(b.matrix,0))-1)<1e-6);assert(Math.abs(dot(col(c.matrix,1),col(a.matrix,0))+1)<1e-6);}
}
assert.deepEqual(K.poses('universal-3l',0,0).map(q=>q.matrix),[K.F,K.I,K.I]);
assert.throws(()=>K.poses('universal-3l',0,0,5));assert.throws(()=>K.poses('cv-8',46));
assert.equal(P.socketProfiles['62520'].minimumClearAxialDepthLdu,20);assert.equal(P.socketProfiles['32494'].minimumClearAxialDepthLdu,30);assert.equal(P.socketProfiles['52731'].minimumClearAxialDepthLdu,20);
for(const q of Object.values(P.socketProfiles)){assert.equal(q.interiorRayCount,29);assert(q.offKeyAtMouthRays>0);assert.equal(q.fullSocketFitCertified,false);}
assert.deepEqual(P.wheelProfiles[56].keyedBoreSpanLdu,[-20,20]);assert.deepEqual(P.wheelProfiles[81.6].keyedBoreSpanLdu,[-17,23]);assert.equal(P.femaleProfiles['92906'].tipReachLdu,49.5);assert.equal(P.femaleProfiles['52730'].tipReachLdu,69.5);
for(const q of P.shafts){assert.equal(q.sourceLengthLdu,q.nominalLengthStuds*20-1);assert.equal(P.parts[q.id].bundleSha256,N.parts[q.id].sourceBundleSha256);}
assert.deepEqual(Object.values(P.families).map(q=>q.fullSpinPoses),[264,264,264]);assert.equal(Object.values(P.families).reduce((n,q)=>n+q.pairSamples,0),1320);assert(P.families['universal-3l'].bendRows.every(q=>q.nonMateSurfaceIntersectionPoses===0));assert.deepEqual(P.families['cv-8'].zeroSurfaceIntersectionBends,[0]);assert.equal(P.families['cv-4.8'].zeroSurfaceIntersectionBends.length,0);
for(const kind of ['coupe','pickup','estate','wide-utility']){
 const {target,plan}=F(kind),rear=target.frontEnd==='left'?plan.dimensions.axlesStuds[1]:plan.dimensions.axlesStuds[0],centres=plan.wheelProposal.centres.filter(c=>c[0]===rear).sort((a,b)=>a[2]-b[2]),track=centres[1][2]-centres[0][2],a=A.assess({wheelDiameterMm:56,trackStuds:track});assert.equal(a.physicalFitCertified,false);assert.equal(a.vehicleInstalled,false);assert(a.families.every(f=>f.physicalFitCertified===false&&!f.sourceMotionAccepted));if(kind==='wide-utility'){assert.equal(a.status,'geometry-route-options-only');assert.equal(a.families[0].pairedPartCombinations,6);}else assert.equal(a.status,'withheld');
}
for(const [diameter,track] of [[56,14],[81.6,17.75]])assert.equal(A.assess({wheelDiameterMm:diameter,trackStuds:track}).status,'withheld');
for(const [diameter,track] of [[81.6,21.5],[56,25]]){
 const a=A.assess({wheelDiameterMm:diameter,trackStuds:track});assert.equal(a.status,'geometry-route-options-only');assert.equal(a.preferredGeometryFamily,'universal-3l');assert.equal(a.physicalFitCertified,false);
 for(const family of ['universal-3l','cv-4.8']){
   const f=a.families.find(q=>q.family===family);assert(f.selected&&f.pairedPartCombinations>0);assert(!f.differentialSourceSeatAccepted);assert.equal(f.sourceMotionAccepted,false);
   for(const name of ['negative','positive']){
     const q=f.selected[name],g=q.neutralPivotGapLdu,h=15;
     assert.equal(q.plungeFunctionAccepted,false);assert(q.middleBodyGapLdu>=A.policy.minimumSeparateBodyGapLdu);assert(q.maximumBendDeg<=A.policy.maximumBendDeg);assert(q.marginLdu>=0);assert(q.outer.outerSourceBodyMouthLdu<=q.outer.rimCorridorLimitLdu+1e-6);assert(q.outer.shaftTipRangeLdu[0]+A.policy.ordinaryAxleTipChamferReserveLdu<=q.outer.hubSpanLdu[0]+1e-6);
     for(let y=-h;y<=h;y+=.25){const d=Math.hypot(g,y),insertion=q.middleInsertionRangeLdu[1]-(d-g);assert(d>=q.minimumPivotDistanceLdu-1e-6&&d<=q.maximumPivotDistanceLdu+1e-6);assert(Math.atan2(Math.abs(y),g)*180/Math.PI<=q.maximumBendDeg+1e-6);assert(insertion>=q.middleInsertionRangeLdu[0]-2e-6);}
   }
   for(const pose of ['neutral','bump']){const d=A.routeDiagnostic({wheelDiameterMm:diameter,trackStuds:track,familyId:family,pose});assert.equal(d.records.length,family==='universal-3l'?29:21);assert.equal(d.caseSourceRecords,7);assert.equal(d.physicalFitCertified,false);assert(!d.ldr.includes('0 STEP'));assert(d.ldr.includes('NOT FOR ASSEMBLY OR PURCHASE'));const tyres=d.records.filter(r=>r.id.endsWith('-tyre'));assert.equal(tyres.length,2);assert(tyres.every(r=>Math.abs(Math.abs(r.position[2])-10*track)<1e-5&&Math.abs(r.position[1]-(pose==='bump'?-15:0))<1e-5));}
 }
 assert(a.families.filter(f=>f.family!=='universal-3l').every(q=>q.directWheelFemaleStem.status==='withheld-insufficient-actual-full-key-span'));
 a.families[0].pairedPartCombinations=0;assert(A.assess({wheelDiameterMm:diameter,trackStuds:track}).families[0].pairedPartCombinations>0);
}
assert.equal(A.assess({wheelDiameterMm:49.5,trackStuds:20}).status,'unavailable');assert.throws(()=>A.routeDiagnostic({wheelDiameterMm:56,trackStuds:14,familyId:'universal-3l'}));assert.throws(()=>A.travel(0,15));
for(const pose of ['neutral','bent']){const q=A.coupon(pose);assert.equal(q.records.length,7);assert(q.records.every(r=>r.boundsLdu));assert(q.ldr.includes('NOT FOR ASSEMBLY OR PURCHASE'));assert(!q.physicalFitCertified);}
assert.equal(SP.cases.length,8);
for(const q of SP.cases){assert.equal(q.allPairs,Object.values(q.counts).reduce((n,c)=>n+c.pairs,0));assert.equal(q.counts['non-mating'].intersectingSourcePairs,0);assert.equal(q.counts['intended-joint-surface'].intersectingSourcePairs,q.family==='cv-4.8'&&q.pose==='bump'?0:q.family==='cv-4.8'?4:8);assert(q.counts['unverified-differential-input-interface'].intersectingSourcePairs>0);assert.equal(q.sourceRunningClearanceAccepted,false);assert.equal(q.physicalFitCertified,false);assert.equal(q.vehicleInstalled,false);}
assert.equal(V.classify('negative-inner-cross','negative-inner-output-yoke','universal-3l'),'intended-joint-surface');assert.equal(V.classify('negative-inner-input-yoke','negative-inner-output-yoke','universal-3l'),'non-mating');
console.log('Pinned three articulated joint families, 792 finite rotation/bend poses and 1320 source pair checks; actual source socket/shaft/rim dimensions, analytic travel and paired routes, four vehicle types and eight whole-route finite source observations. No running or physical acceptance.');

/* Exact source-checked 32L single rigid rear shaft research. Not differential,
 * driven transmission, running clearance or physical build certification. */
'use strict';
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./connections'):root.TechnicConnections,l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./car-nominal-wheel-power-routes'):root.TechnicNominalWheelPowerRoutes,l?require('./car-direct-rear-rotating-source-review'):root.TechnicDirectRearRotatingSourceReview,l?require('./parts'):root.TechnicParts,l?require('./cad-native-parts'):root.TechnicCadNativeParts,l?require('./car-access-sha256'):root.TechnicAccessSHA256);if(l)module.exports=api;else root.TechnicNativeLongRearAxle=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Route,Rotors,P,N,H){'use strict';
const schema='technic-native-long-rear-axle-study-v1',E=1e-7,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags=Object.freeze({physicalFitCertified:false,buildingInstructionsAccepted:false,sourceMotionAccepted:false,runningDriveAccepted:false,steeringAccepted:false,differentialMotionAccepted:false,releaseEligible:false}),id='rear-direct-long-source-axle',facesSha='112afa9df9a26620ecaa2b19d766b589ff6824cb8c6dd428f66eaf829e3ff28e';
function verifiedSource(mesh){return !!mesh?.faces&&same(mesh.center,[0,0,0])&&same(mesh.size,[639,12,12])&&H.hash(JSON.stringify(Array.from(mesh.faces)))===facesSha&&N.parts['50450']?.sourceRootSha256==='046ad7ba8c920b10205f878a5432996fab97c3fb423a625fe28760673954a9e9'&&N.parts['50450']?.sourceBundleSha256==='5b3d77e7864195bf55d7829591cb9668ef92b1a266cd8cc9f06deaa2dbb5ed73'&&P.byId['50450']?.length===32;}
function identify(layout){const m=layout?.mount?.mounts;if(layout?.mount?.status!=='nominal-mounted'||m?.length!==4||!['left','right'].includes(layout.source?.frontEnd))return null;const x=(layout.source.frontEnd==='left'?Math.max:Math.min)(...m.map(q=>q.centre[0])),rear=m.filter(q=>q.centre[0]===x).sort((a,b)=>a.centre[2]-b.centre[2]);return rear.length===2&&rear[0].centre[2]<0&&rear[1].centre[2]>0&&Math.abs(rear[0].centre[2]+rear[1].centre[2])<E&&rear[0].centre[1]===rear[1].centre[1]?rear:null;}
function mountFor(layout,rear){
 const m=JSON.parse(JSON.stringify(layout.mount)),r=new Set(rear.map(q=>q.id));m.architecture='Independent front stub axles; single coaxial rigid rear shaft (nominal research)';m.partsAddedNet-=1;
 m.mounts=m.mounts.map(q=>{if(!r.has(q.id))return q;const inner=Math.min(...q.bearingCentresStuds.map(Math.abs)),hi=Math.abs(q.centre[2])+q.hubOffsetStuds+q.hubBoreDepthStuds/2+.5;return {...q,axleId:id,shaftPart:'50450',shaftLengthStuds:32,nominalShaftEndProtrusionStuds:[Number((inner-1+16).toFixed(2)),Number((16-hi).toFixed(2))]};});return m;
}
function generate(layout,meshes){
 const fail=(reason,evidence={})=>({schema,status:'withheld',reason,placements:[],...evidence,...flags});
 if(!verifiedSource(meshes?.get('50450')))return fail('Exact 32L source mesh and mapping not verified.');
 const rear=identify(layout);if(!rear||!Array.isArray(layout.placements))return fail('Native mounted symmetric paired rear station required.');
 const raw=layout.placements,v=C.validateAssembly(raw);if(!v.ok||v.components.length!==1)return fail('Original geometry is not connected nominal assembly.');
 const before=Route.inspect(raw);if(before.nominalBearingSupportedWheels!==4||before.nominalWheelCoupledPairs!==0||before.gearPitchPairs.length)return fail('Require independent original wheels.');
 const oldIds=new Set(rear.map(q=>q.axleId)),p=raw.filter(q=>oldIds.has(q.id)),sx=rear[0].centre[0],sy=rear[0].centre[1];
 if(p.length!==2||raw.some(q=>q.id===id)||p.some(q=>P.byId[q.part]?.kind!=='axle'||q.position[0]!==sx||q.position[1]!==sy||Math.abs(q.axis[2])!==1))return fail('Exact two plain original rear shafts required.');
 const ends=p.map(q=>Math.abs(q.position[2])+P.byId[q.part].length/2-.025),oldOuter=Math.min(...ends);
 if(16-.025>oldOuter+E)return fail('32L axle would increase existing source outboard shaft protrusion.',{existingOuterExtentStuds:ends,newOuterExtentStuds:15.975});
 const shaft={id,part:'50450',position:[sx,sy,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},retained=raw.filter(q=>!oldIds.has(q.id)),placements=[...retained,shaft],a=C.validateAssembly(placements);
 if(!a.ok||a.components.length!==1)return fail('Single shaft nominally collides or does not connect original design.',{issues:a.issues});
 const expected=v.mates.map(q=>({...q,shaft:oldIds.has(q.shaft)?id:q.shaft,host:oldIds.has(q.host)?id:q.host}));
 if(expected.length!==a.mates.length||!expected.every(m=>a.mates.some(q=>same(q,m))))return fail('Original mate assignment, apart from exact shaft reassignment, changed.');
 const review=Route.inspect(placements),wheels=review.wheels.filter(w=>rear.some(q=>q.rimId===w.rim)),route=review.wheelPairs.find(q=>q.wheels.every(w=>rear.some(m=>m.rimId===w)));
 if(review.nominalBearingSupportedWheels!==4||review.nominalWheelCoupledPairs!==1||review.gearPitchPairs.length!==0||wheels.length!==2||wheels.some(w=>!same(w.shafts,[id])||w.bearings.length!==4)||!route?.route||route.route.kind!=='same-coaxial-keyed-group'||route.route.nominalParallelAxisRatio!==1||route.route.inconsistentPitchCycle)return fail('Original bearing seats and exact single keyed shaft group not verified.');
 if(!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return fail('Exact native CAD roundtrip not preserved.');
 const candidate={schema,status:'nominal-coupled-rear-study',scope:'Single rigid equal-rate rear wheel axle, no differential, input gear, torque, steering, or physical running acceptance.',placements,additions:[shaft],removedShaftIds:[...oldIds],originalParts:raw.length,shaft,rearWheelIds:rear.map(q=>q.rimId),validation:a,bom:C.billOfMaterials(placements),mount:mountFor(layout,rear),review,powerRoute:route.route,previousSourceOuterExtentStuds:ends,newSourceOuterExtentStuds:15.975,...flags};
 const rotor=Rotors.audit(candidate,meshes);if(!rotor.eligible||rotor.added.axialBoundaryPairs!==0||rotor.added.localizedBearingPairs!==2)return fail('New long shaft source sweep not clear outside individual bearing bores.',{rotor});return {...candidate,rotor};
}
function verifyMount(prior,candidate){const rear=identify(prior);return !!rear&&same(candidate.mount,mountFor(prior,rear));}
return Object.freeze({schema,generate,verifyMount,verifiedSource,flags});
});

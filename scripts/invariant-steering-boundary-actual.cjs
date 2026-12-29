'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),Motion=require('../car-steering-motion'),S=require('../car-source-invariant-boundary'),H=require('../car-access-sha256');
(async()=>{
 const [input,out]=process.argv.slice(2),data=JSON.parse(fs.readFileSync(input,'utf8')),repair=data.repair.viable,c=repair?.candidate;A(c&&repair.source.finiteNonMatingPositiveContacts===0&&repair.access.residual===0);
 const v=C.validateAssembly(c.placements);A(v.ok&&v.components.length===1&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged);
 const fixed=B.exportModel(c.placements).records,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),motion=Motion.sweep(c.placements,c.kinematics,[],25);A(motion.neutral&&motion.minDegrees<=-8&&motion.maxDegrees>=8);
 const q=S.review({records:fixed,kinematics:c.kinematics,motion,mates:v.mates,meshes:mesh});A.equal(q.nonMatingRelativePairs,q.strictSourceSurfacePairs+q.exactSharedInvariantPlanePairs+q.remainingUnclassifiedPairs);A.equal(q.source.remainingUnresolvedPairs,q.rows.length);
 const report={placementHash:H.hash(JSON.stringify(c.placements)),nominalMotion:motion,sourceInvariantBoundaryDiagnostic:q,physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,solidNoncontainmentCertified:false};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'continuous-steering-invariant-boundary-report.json'),JSON.stringify(report));
 console.log('CONTINUOUS_STEERING_INVARIANT_BOUNDARY '+JSON.stringify({range:q.requestedDegrees,relative:q.nonMatingRelativePairs,strictSurface:q.strictSourceSurfacePairs,exactShared:q.exactSharedInvariantPlanePairs,remaining:q.remainingUnclassifiedPairs,facePatchPairs:q.sampledCoplanarFacePatchPairs,mating:q.exactMatingPairs,rows:q.rows,physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});

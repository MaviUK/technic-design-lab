#!/usr/bin/env node
/* Accept one deliberate local browser handoff. Private data stays outside
 * the checkout and CI; only the separate synthetic fixture may use CI. */
const fs=require('node:fs'),path=require('node:path'),{isDeepStrictEqual}=require('node:util'),F=require('./cad-fixed-frame.cjs'),V=require('../car-visual-feedback'),N=require('../car-nine-view-evaluation'),B=require('../cad-bridge'),C=require('../connections'),W=require('./leocad-worker.cjs'),{privateOutput}=require('./cad-private-portfolio.cjs');
const scope='Verified external CAD artifacts and fixed reference silhouette measurements for this exact selected assembly. No claim of a superior design, working mechanism, assembly access, colour availability, or physical buildability.';
const norm=x=>JSON.parse(JSON.stringify(x));
function nominal(reference,design){
 const prepared=F.unpack(reference),solids=N.geometry(design),advisor=V.prepare(prepared);
 return advisor.assessRasters(prepared.frames.map(f=>N.raster(solids,f,true))).summary;
}
function validate(request){
 if(request?.schema!=='technic-private-cad-request-v1'||request.independentCADAccepted!==false||request.physicalFitCertified!==false)throw Error('Expected an unaccepted browser CAD request.');
 const {reference,design}=request;F.unpack(reference);
 if(typeof design?.id!=='string'||!/^[a-z0-9-]{1,100}$/.test(design.id)||design.frontEnd!==reference.frontEnd||(!Number.isFinite(design.ground)||Math.abs(design.ground)>100)||design.physicalFitCertified!==false||design.cadStepGroups!==undefined)throw Error('Invalid unsequenced original candidate.');
 if(!Array.isArray(design.placements)||design.placements.length<1||design.placements.length>C.MAX)throw Error('Expected 1–'+C.MAX+' actual mapped placements.');
 if(!B.verifyRoundTrip(design.placements).unchanged)throw Error('Neutral CAD round trip changed.');
 const staticReport=C.validateAssembly(design.placements);
 if(!staticReport.ok)throw Error('Nominal connection/envelope re-audit failed: '+staticReport.issues[0]?.code);
 const score=nominal(reference,design);
 if(!isDeepStrictEqual(norm(request.nominal),norm(score)))throw Error('Stored nominal silhouette review differs from the exact fixed reference and placements.');
 return {design,reference,score,staticReport};
}
function reviewVerifiedArtifacts(request,folder){
 const {design,reference,score,staticReport}=validate(request),mesh=F.loadVerified(design,folder),comparison=F.evaluate(reference,design,mesh);
 if(!isDeepStrictEqual(norm(score),norm(comparison.nominal)))throw Error('External review changed the nominal fixed-frame baseline.');
 return {schema:'technic-private-cad-review-v1',candidateId:design.id,requestHash:F.hash(JSON.stringify(request)),referenceHash:comparison.referenceHash,designHash:comparison.designHash,modelHash:mesh.modelHash,objHash:mesh.objHash,
   status:comparison.actual.valid?'independent-cad-silhouette-reviewed':'independent-cad-artifacts-reference-incomplete',externalCADArtifactsVerified:true,visualRankAccepted:false,physicalFitCertified:false,
   nominalAudit:{connectedGroups:staticReport.components.length,nominalIssues:staticReport.issues.length,partCount:staticReport.partCount},comparison,scope};
}
function run(input,out){
 const source=privateOutput(input),destination=privateOutput(out);
 if(!fs.existsSync(source)||!fs.statSync(source).isFile()||fs.statSync(source).size>4*1024*1024)throw Error('Use a local private CAD request JSON up to 4 MB outside the repository.');
 if(fs.existsSync(destination))throw Error('Use a fresh private output directory outside the repository.');
 const request=JSON.parse(fs.readFileSync(source,'utf8')),{design}=validate(request);
 fs.mkdirSync(destination,{recursive:true,mode:0o700});
 const designFile=path.join(destination,'design.json'),folder=path.join(destination,'cad');
 fs.writeFileSync(designFile,JSON.stringify(design,null,2)+'\n',{mode:0o600});
 try{
   W.run(designFile,folder);
   const result=reviewVerifiedArtifacts(request,folder);
   fs.writeFileSync(path.join(destination,'review.json'),JSON.stringify(result,null,2)+'\n',{mode:0o600});return result;
 }catch(e){
   fs.writeFileSync(path.join(destination,'failure.json'),JSON.stringify({status:'failed',candidateId:design.id,reason:e.message,externalCADArtifactsVerified:false,physicalFitCertified:false},null,2)+'\n',{mode:0o600});throw e;
 }
}
if(require.main===module){try{const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: node scripts/cad-private-request.cjs private-request.json fresh-private-output-dir (both outside checkout)');const r=run(input,out);console.log(JSON.stringify({status:r.status,candidateId:r.candidateId,weightedCADIoUPercent:r.comparison.actual.weightedIoUPercent,physicalFitCertified:false}));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={validate,nominal,reviewVerifiedArtifacts,run};

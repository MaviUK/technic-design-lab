const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),A=require('./scripts/cad-private-request.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),N=require('./car-nine-view-evaluation'),B=require('./cad-bridge'),API=require('./car-browser-portfolio');
const target={schema:'technic-vehicle-target-v1',dimensions:{lengthStuds:30,widthStuds:12,heightStuds:10},frontEnd:'left'},
 design={id:'synthetic-review',frontEnd:'left',ground:0,physicalFitCertified:false,placements:[{id:'beam',part:'32523',position:[10,4,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}]};
const prepared=N.prepare(target,{}),solid=N.geometry(design);
prepared.registered=prepared.frames.map(f=>N.raster(solid,f,true));prepared.refs=prepared.frames.map(()=>({basis:'synthetic-only'}));
const reference=F.pack(prepared),score=A.nominal(reference,design);
assert(score.valid);assert.equal(score.weightedIoUPercent,100);
const request=API.handoff({schema:'technic-browser-portfolio-v1',reference,candidates:[{design,score,family:{id:'synthetic'}}]},design.id),valid=A.validate(request);
assert(valid.staticReport.ok);
assert.throws(()=>A.validate({...request,physicalFitCertified:true}),/unaccepted/);
assert.throws(()=>A.validate({...request,design:{...design,frontEnd:'right'}}),/Invalid unsequenced/);
const shifted=structuredClone(request);shifted.design.placements[0].position[0]+=2;assert.throws(()=>A.validate(shifted),/differs/);
const wrongGround=structuredClone(request);wrongGround.design.ground=2;assert.throws(()=>A.validate(wrongGround),/differs/);
const finiteGround=structuredClone(request);finiteGround.design.ground=2;finiteGround.nominal=A.nominal(reference,finiteGround.design);assert(A.validate(finiteGround).staticReport.ok);
assert.throws(()=>A.validate({...request,design:{...design,ground:101}}),/Invalid unsequenced/);
assert.throws(()=>A.validate({...request,design:{...design,placements:Array.from({length:1001},()=>({}))}}),/1–1000/);
const fabricated=structuredClone(request);fabricated.nominal.weightedIoUPercent=99;assert.throws(()=>A.validate(fabricated),/differs/);
const invalid=structuredClone(request);invalid.reference.views[0].scale+=1;assert.throws(()=>A.validate(invalid),/refitted/);
const disconnected=structuredClone(request);disconnected.design.placements.push({...design.placements[0],id:'disconnected',position:[25,4,0]});assert.throws(()=>A.validate(disconnected),/re-audit failed/);
const unavailable=structuredClone(request);unavailable.design.placements[0].part='not-a-real-part';assert.throws(()=>A.validate(unavailable));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'private-cad-request-test-'));
try{
 const input=path.join(tmp,'request.json');fs.writeFileSync(input,JSON.stringify(request));const out=path.join(tmp,'results');
 // Empty or unverified folders cannot promote nominal evidence.
 assert.throws(()=>A.reviewVerifiedArtifacts(request,tmp));
 const oldCI=process.env.CI;process.env.CI='true';try{assert.throws(()=>A.run(input,out),/cannot run in CI/);assert(!fs.existsSync(out));}finally{if(oldCI===undefined)delete process.env.CI;else process.env.CI=oldCI;}
 // Unit-only artifact binding using a clearly synthetic prism stub, not a
 // rendered part or a genuine CAD worker report. Real evidence is separately
 // checked by cad-synthetic-request-check.cjs in the isolated workflow.
 const obj='v 160 -10 70\nv 240 -10 70\nv 240 10 90\nv 160 10 90\ng Piece000\nf 1 2 3 4\n',ldr=B.exportModel(design.placements).ldr;
 fs.writeFileSync(path.join(tmp,'model.ldr'),ldr);fs.writeFileSync(path.join(tmp,'model.obj'),obj);
 fs.writeFileSync(path.join(tmp,'report.json'),JSON.stringify({status:'external-cad-evidence-verified',csvComparison:{matches:true},partCount:1,artifactEvidence:{geometry:{matchedPieces:1},images:Array(9).fill({})},artifactHashes:{ldr:F.hash(ldr),obj:F.hash(obj)}}));
 const review=A.reviewVerifiedArtifacts(request,tmp);
 assert(review.externalCADArtifactsVerified);assert.equal(review.visualRankAccepted,false);assert.equal(review.physicalFitCertified,false);assert.equal(review.comparison.nominal.weightedIoUPercent,100);
 assert.equal(review.requestHash,F.hash(JSON.stringify(request)));assert.equal(review.designHash,F.hash(JSON.stringify(design)));
 fs.appendFileSync(path.join(tmp,'model.obj'),'# tampered');assert.throws(()=>A.reviewVerifiedArtifacts(request,tmp),/does not match/);
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log('PASS private CAD request exact reference, placement and nominal review binding, malformed/tampered/disconnected rejection, CI prohibition and artifact review semantics. Real independent CAD tested separately.');

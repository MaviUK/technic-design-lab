/* Independent source geometry review for three real input photographs.
 * All nine CAD rendering artifacts are verified; only the three assigned
 * source masks are scored. No overhead inference or production promotion. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),B=require('../cad-bridge'),C=require('../connections'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Assets=require('../car-browser-native-assets'),E=require('../car-exact-source-evaluator'),W=require('./leocad-worker.cjs'),F=require('./cad-fixed-frame.cjs');
const flags={releaseEligible:false,physicalFitCertified:false,overheadMissing:true,calibrated:false,independentCADAccepted:false};
(async()=>{
 const [dir,out]=process.argv.slice(2),x=JSON.parse(fs.readFileSync(P.join(dir,'real-source-only-refinement.json')));A.equal(x.schema,'technic-real-photo-source-only-refinement-v1');for(const [k,v] of Object.entries(flags))A.equal(x[k],v);A(x.source.referenceProvenance.manualApproximateMasks);
 const prepared=N.prepare(x.target,x.source),ids=prepared.frames.flatMap((f,i)=>prepared.foregroundRegistered[i]?[f.pose.id]:[]);A.deepEqual(ids.sort(),['front','left','rear']);
 const ref=F.pack(prepared),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=x.original.mount.groundPlaneStuds??0,raster=R.createRasters(prepared,mesh,ground),exact=E.create(prepared,mesh,ground);
 const summaries=[],measure=(mask,m)=>{let t=0,n=0,i=0;for(let j=0;j<mask.length;j++){t+=mask[j]?1:0;n+=m[j]?1:0;i+=mask[j]&&m[j]?1:0;}return 100*i/(t+n-i);};
 for(const [id,c] of [['baseline',x.original],...(x.accepted.length?[['refined',x.result]]:[])]){
  A.equal(c.mount.groundPlaneStuds??0,ground);A(C.validateAssembly(c.placements).ok&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged);
  const d={id:'real-photo-'+id,frontEnd:x.target.frontEnd,ground,placements:c.placements,physicalFitCertified:false},folder=P.join(out,id);fs.mkdirSync(folder,{recursive:true});const designFile=P.join(folder,'design.json');fs.writeFileSync(designFile,JSON.stringify(d));
  const rendered=W.run(designFile,P.join(folder,'cad'));A.equal(rendered.status,'external-cad-evidence-verified');A.equal(rendered.artifactEvidence.geometry.matchedPieces,c.placements.length);A.equal(rendered.artifactEvidence.images.length,9);
  const external=F.loadVerified(d,P.join(folder,'cad')),actual=F.projectAll(external,prepared.frames),local=raster.raster(c.placements),source=exact.score(c),views=[];
  for(const [i,f] of prepared.frames.entries()){
   if(!ids.includes(f.pose.id))continue;
   A(prepared.registered[i]&&!prepared.registered[i].clipped&&prepared.foregroundRegistered[i]&&!prepared.foregroundRegistered[i].clipped);A(!actual[i].clipped&&!local[i].clipped);
   const contour=prepared.registered[i].mask,raw=prepared.foregroundRegistered[i].mask,s=source.views.find(v=>v.id===f.pose.id),sRaw=source.foreground.views.find(v=>v.id===f.pose.id);
   const independentContour=measure(contour,actual[i].mask),independentRaw=measure(raw,actual[i].mask),localContour=measure(contour,local[i].mask),localRaw=measure(raw,local[i].mask);A(Math.abs(localContour-s.iouPercent)<.0001&&Math.abs(localRaw-sRaw.iouPercent)<.0001);
   A(Math.abs(independentContour-localContour)<=.3&&Math.abs(independentRaw-localRaw)<=.3,'Pinned source-external geometry disagreement: '+f.pose.id);
   views.push({id:f.pose.id,localContour,localRaw,independentContour,independentRaw});
  }
  A.equal(views.length,3);const record={id,parts:c.placements.length,modelHash:external.modelHash,objHash:external.objHash,externalCADArtifactsVerified:true,renderedViewArtifacts:9,measuredSourceViews:3,views,...flags};summaries.push(record);console.log('REAL_CAD '+JSON.stringify(record));
 }
 const [b,n]=summaries,nonRegression=!n||n.views.every(v=>{const p=b.views.find(q=>q.id===v.id);return v.independentContour+1e-8>=p.independentContour&&v.independentRaw+1e-8>=p.independentRaw;});
 const record={schema:'technic-real-photo-independent-cad-v1',scope:'Exact independent native artifact verification and fixed three-mask comparison; approximate manually interpreted source only, no calibrated camera or overhead.',referenceHash:F.hash(JSON.stringify(ref)),summaries,nonRegression,refinedCandidateReviewed:!!n,refinementWithheld:!!n&&!nonRegression,...flags};fs.writeFileSync(P.join(out,'real-photo-cad-summary.json'),JSON.stringify(record));if(!nonRegression)throw Error('Independent source mask regression; refinement withheld.');
})().catch(e=>{console.error(e);process.exitCode=1});

/* Verify exact source bytes and selected masks using the existing profile
 * intake. Reference overlap is calculated only after candidate selection. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('../car-guided-foreground');
const [dir,out]=process.argv.slice(2),input=JSON.parse(fs.readFileSync(P.join(dir,'box-inputs.json'))),held=JSON.parse(fs.readFileSync(P.join(dir,'box-truth.json'))),study=JSON.parse(fs.readFileSync(P.join(out,'box-proposals.json'))),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[];
A.equal(input.schema,'technic-box-foreground-input-v1');A.equal(held.schema,'technic-box-foreground-truth-v1');A.equal(held.referenceMasksNeverProvidedToAlgorithm,true);A.equal(study.schema,'technic-box-foreground-research-v1');A.equal(study.sourceSelectionUsesTruth,false);
for(const entry of input.inputs){
 const t=held.entries.find(v=>v.id===entry.id),data=new Uint8ClampedArray(fs.readFileSync(P.join(dir,entry.rgba))),im={width:entry.width,height:entry.height,data},rs=study.rows.filter(v=>v.id===entry.id),base=t.mask?fs.readFileSync(P.join(dir,t.mask)):null;
 A(t);A.equal(sha(data),entry.sha256);if(base)A.equal(sha(base),t.maskSha256);
 A.equal(rs.length,entry.box?2:1);
 for(const r of rs){
  A.equal(r.sourceSha256,entry.sha256);A.equal(r.reviewRequired,true);A.equal(r.semanticSegmentationCertified,false);A.equal(r.independentCamera,false);A.equal(r.physicalFitCertified,false);A.equal(r.view,entry.view);
  const q={id:entry.id,kind:t.kind,view:entry.view,mode:r.mode,status:r.status,sourceSha256:r.sourceSha256,profileAccepted:false,reviewRequired:true,geometryEligible:false,physicalFitCertified:false,semanticSegmentationCertified:false,referenceMaskApproximate:!!t.manualApproximate,threshold:t.threshold,benchmarkPassed:false,IoU:null,selection:r.selection??null,reason:r.reason??null,priorAutomaticWithheld:t.priorAutomaticWithheld??null,roughIoU:t.roughIoU??null};
  if(r.status==='proposed-not-reviewed'){
   A.equal(r.mask,entry.id+'-'+r.mode+'.mask');const m=fs.readFileSync(P.join(out,r.mask));A.equal(m.length,entry.width*entry.height);A.equal(sha(m),r.maskSha256);A(m.every(v=>v===0||v===1));A(r.selection?.consensus?.supporters>=1&&r.selection.consensus.bestIoU>=.92);
   if(entry.view==='side'){A(r.selection?.quality?.sideLowerContour?.twoLowerLobes===true);A(r.fullSizeSideLowerContour?.twoLowerLobes===true);A(r.fullSizeSideLowerContour.flatBottomFraction.every(v=>v<=.72));}
   if(base){let a=0,o=0,b=0;for(let i=0;i<m.length;i++){a+=m[i];b+=base[i];o+=m[i]&&base[i];}q.IoU=o/(a+b-o);q.coverage=o/b;q.precision=o/a;q.benchmarkPassed=q.IoU>=t.threshold;}
   try{const a=G.assess(im,m,{view:entry.view==='rear'?'front':entry.view});let n=0;for(let i=0;i<m.length;i++)if(m[i]){n++;A.equal(a.pixels.data[i*4+3],255);for(let c=0;c<3;c++)A.equal(a.pixels.data[i*4+c],im.data[i*4+c]);}A.equal(n,a.profile.foregroundRuns.count);q.profileAccepted=true;q.profile=a.profile;}
   catch(e){q.reason=e.message;q.benchmarkPassed=false;}
   if(entry.view==='side')A(q.profile?.wheels,'Side lower-contour gate disagrees with independent existing full-resolution profile wheel estimate');
  }else A.equal(r.status,'withheld');
  q.falseProposal=!!t.negative&&r.status==='proposed-not-reviewed';
  // All input modes remain proposals. The benchmark never fakes confirmation.
  if(q.kind==='licensed-real-approximate-review')q.improvesRoughOutline=t.roughIoU===null?null:q.IoU!==null&&q.IoU>=t.roughIoU;
  A.equal(sha(im.data),entry.sha256);rows.push(q);console.log('BOX_FOREGROUND_VERIFIED '+JSON.stringify({...q,profile:q.profile?{bounds:q.profile.bounds,wheels:q.profile.wheels}:null}));
 }
}
const by=(kind,mode)=>rows.filter(v=>v.kind===kind&&v.mode===mode),summ=(r)=>({total:r.length,proposed:r.filter(x=>x.status==='proposed-not-reviewed').length,profileAccepted:r.filter(x=>x.profileAccepted).length,benchmarkPassed:r.filter(x=>x.benchmarkPassed).length,minimumIoU:r.filter(x=>x.IoU!==null).length?Math.min(...r.filter(x=>x.IoU!==null).map(x=>x.IoU)):null});
const realA=summ(by('licensed-real-approximate-review','automatic')),realB=summ(by('licensed-real-approximate-review','assisted')),syntheticA=summ(by('synthetic','automatic')),syntheticB=summ(by('synthetic','assisted')),falseProposals=rows.filter(x=>x.falseProposal).map(x=>x.id),report={schema:'technic-box-foreground-research-report-v1',opencvVersion:study.opencvVersion,rows,realAutomatic:realA,realSingleBox:realB,syntheticAutomatic:syntheticA,syntheticSingleBox:syntheticB,falseProposals,allRealAutomaticBenchmarkPass:realA.benchmarkPassed===3,allRealSingleBoxBenchmarkPass:realB.benchmarkPassed===3,referenceMasksApproximateForReal:true,automaticSelectionUsedTruth:false,realSources:3,overheadMissing:true,calibrated:false,releaseEligible:false,actualUserConfirmation:false,physicalFitCertified:false,semanticSegmentationCertified:false};
fs.writeFileSync(P.join(out,'box-foreground-report.json'),JSON.stringify(report));console.log('BOX_FOREGROUND_SUMMARY '+JSON.stringify({...report,rows:undefined}));
A.equal(falseProposals.length,0,'The rectangle proposer accepted a controlled negative example; withhold it from release.');
A.equal(syntheticA.benchmarkPassed,21,'The stricter crop guard must preserve all previous original synthetic masks');A.equal(syntheticB.benchmarkPassed,21,'The stricter crop guard must preserve all previous assisted synthetic masks');

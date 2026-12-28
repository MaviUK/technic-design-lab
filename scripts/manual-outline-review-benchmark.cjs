/* Three original CC-BY-4.0 views from one session, assistant-drawn rough outlines, simulated review only. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('../car-manual-outline-review'),Core=require('../car-photo-model');
const dir=process.argv[2],digest=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[];
for(const role of ['side','front','rear']){
 const read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),meta=read(role),im={width:meta.width,height:meta.height,data:new Uint8ClampedArray(fs.readFileSync(P.join(dir,role+'.rgba')))},points=read(role+'-edge-proposal').priorOutline,view=role==='side'?'side':'front',before=digest(im.data);
 A.equal(before,meta.decodedRgbaSha256);const p=G.propose(im,points,view);A.equal(p.status,'proposed-not-reviewed');A.throws(()=>G.accept(im,p),/explicitly confirm/);
 const a=G.accept(im,p,{confirmed:true});A.deepEqual(a.profile.foregroundRuns,p.profile.foregroundRuns);A.equal(a.profile.foregroundReview.method,'user-traced-and-confirmed');A.equal(a.profile.foregroundReview.independentCamera,false);A.equal(a.profile.foregroundReview.physicalFitCertified,false);A.equal(a.profile.foregroundReview.semanticSegmentationCertified,false);
 const truth=read(role+'-reviewed-profile'),b=truth.bounds,r=Core.foregroundRuns.decode(truth),mask=new Uint8Array(im.width*im.height);
 for(let y=0;y<b.height;y++)mask.set(r.data.subarray(y*b.width,(y+1)*b.width),(b.top+y)*im.width+b.left);
 const candidate=G.maskFor(im,p);let o=0,u=0,n=0;for(let i=0;i<mask.length;i++){o+=candidate[i]&&mask[i]?1:0;u+=candidate[i]||mask[i]?1:0;n+=candidate[i];}A.equal(n,a.profile.foregroundRuns.count);A(o/u>.90);A.equal(digest(im.data),before);
 const altered=JSON.parse(JSON.stringify(p));altered.profile.foregroundRuns.count++;A.throws(()=>G.accept(im,altered,{confirmed:true}),/changed/);const changed={...im,data:Uint8ClampedArray.from(im.data)};changed.data[0]^=1;A.throws(()=>G.accept(changed,p,{confirmed:true}),/original upload changed/);
 const invalid=[points.slice(0,3),[...points,points[0]],[[0,1],...points.slice(1)],[[im.width*.15,im.height*.25],[im.width*.85,im.height*.75],[im.width*.85,im.height*.25],[im.width*.15,im.height*.75],[im.width*.1,im.height*.55],[im.width*.1,im.height*.35]]];
 for(const invalidPoints of invalid)A.throws(()=>G.propose(im,invalidPoints,view));
 const row={role,points:points.length,maskPixels:n,overlapWithApproximateReference:o/u,originalPixelsUnchanged:true,staleSourceRejected:true,explicitReviewRequired:true,reviewSimulated:true,physicalFitCertified:false};rows.push(row);console.log('MANUAL_OUTLINE '+JSON.stringify(row));
}
fs.writeFileSync(P.join(dir,'manual-outline-review-report.json'),JSON.stringify({schema:'technic-manual-outline-review-research-v1',rows,independentCapturedViews:3,overheadAvailable:false,releaseEligible:false},null,2));

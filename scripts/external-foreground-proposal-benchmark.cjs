/* Mock normalized provider responses from rough human outlines of the same
 * licensed real source previews. No provider was called or evaluated. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),A=require('node:assert/strict'),G=require('../car-external-foreground-proposal'),Core=require('../car-photo-model'),Edge=require('../car-outline-edge-refinement');
const dir=process.argv[2],digest=x=>crypto.createHash('sha256').update(x).digest('hex'),file=n=>P.join(dir,n),rows=[];
function raw(role,polygon){return JSON.stringify({status:'single-vehicle-outline',view:role,polygon});}
for(const role of ['side','front','rear']){
 const meta=JSON.parse(fs.readFileSync(file(role+'.json'))),edge=JSON.parse(fs.readFileSync(file(role+'-edge-proposal.json'))),image={width:meta.width,height:meta.height,data:new Uint8ClampedArray(fs.readFileSync(file(role+'.rgba')))},before=digest(image.data);
 A.equal(before,meta.decodedRgbaSha256);
 const p=edge.priorOutline.map(([x,y])=>[Math.round(1000*x/image.width),Math.round(1000*y/image.height)]),input=raw(role,p),proposal=G.propose(image,input,role);A.equal(proposal.status,'proposed-not-reviewed');A.equal(proposal.providerVerified,false);A.throws(()=>G.accept(image,proposal),/Explicit review/);
 const accepted=G.accept(image,proposal,{confirmed:true});A.equal(accepted.independentCamera,false);A.equal(accepted.providerVerified,false);A.equal(accepted.semanticSegmentationCertified,false);A.deepEqual(accepted.profile,proposal.profile);
 const truth=JSON.parse(fs.readFileSync(file(role+'-reviewed-profile.json'))),b=truth.bounds,r=Core.foregroundRuns.decode(truth),mask=new Uint8Array(image.width*image.height);
 for(let y=0;y<b.height;y++)mask.set(r.data.subarray(y*b.width,(y+1)*b.width),(b.top+y)*image.width+b.left);
 let o=0,u=0,retained=0;for(let i=0;i<mask.length;i++){const on=accepted.pixels.data[4*i+3]===255;o+=on&&mask[i]?1:0;u+=on||mask[i]?1:0;if(on){retained++;for(let j=0;j<3;j++)A.equal(accepted.pixels.data[4*i+j],image.data[4*i+j]);}}
 A.equal(retained,proposal.profile.foregroundRuns.count);A.equal(digest(image.data),before);A(o/u>.90);
 const altered=JSON.parse(JSON.stringify(proposal));altered.profile.foregroundRuns.count++;A.throws(()=>G.accept(image,altered,{confirmed:true}),/changed during review/);
 const changed={...image,data:Uint8ClampedArray.from(image.data)};changed.data[0]^=1;A.throws(()=>G.accept(changed,proposal,{confirmed:true}),/Source photo changed/);
 const missing=G.propose(image,JSON.stringify({status:'not-found',view:role}),role);A.equal(missing.status,'withheld');A.throws(()=>G.accept(image,missing,{confirmed:true}),/Explicit review/);
 const invalid=[['code-fence','```json\n'+input+'\n```'],['wrong-view',raw(role==='side'?'front':'side',p)],['multiple',JSON.stringify({status:'single-vehicle-outline',view:role,polygon:p,alternative:p})],['repeated',raw(role,[...p,p[0]])],['outside',raw(role,[[0,20],...p.slice(1)])],['fractional',raw(role,[[99.4,20],...p.slice(1)])],['crossing',raw(role,[[200,200],[800,800],[800,600],[800,200],[200,800],[200,600],[150,400],[150,300]])],['duplicate-key',input.replace('"view":','"view":"other","view":')],['overlong',raw(role,Array.from({length:161},(_,i)=>[i+1,i+1]))],['false-success',JSON.stringify({status:'single-vehicle-outline',view:role})]];
 for(const [name,value] of invalid)A.throws(()=>G.propose(image,value,role),undefined,name);
 const row={role,points:p.length,maskPixels:retained,overlapWithApproximateManualReference:o/u,invalidResponsesRejected:invalid.length,explicitReviewRequired:true,sourceRGBUnchanged:true,liveProviderTested:false,releaseEligible:false};rows.push(row);console.log('EXTERNAL_OUTLINE_MOCK '+JSON.stringify(row));
}
const result={schema:'technic-external-outline-mock-research-v1',rows,providerCalled:false,semanticSegmentationCertified:false,physicalFitCertified:false,releaseEligible:false};fs.writeFileSync(file('external-outline-mock-report.json'),JSON.stringify(result));

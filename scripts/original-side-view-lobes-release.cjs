'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const Fixture=require('./original-mesh-depth-vehicle-fixtures'),Core=require('../car-photo-model'),P=require('node:path'),oldModule={exports:{}};
new Function('require','module',fs.readFileSync(process.argv[2],'utf8'))(require('node:module').createRequire(P.resolve(__dirname,'../car-photo-model.js')),oldModule);
const Before=oldModule.exports;
const names=Object.keys(Fixture.config),rad=Math.PI/180,samples=[];
function testCase(name,settings,phase){
 const {width,height,yaw,pitch,perspective,background}=settings,a=yaw*rad,b=pitch*rad;
 const source=Fixture.render(Fixture.mesh(name),'left',{width,height,background,researchSideCamera:{forward:[Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)],perspective}});
 let p,previous;try{previous=Before.analyse(source,{view:'side',includeMask:true});}catch(error){assert.throws(()=>Core.analyse(source,{view:'side',includeMask:true}));return {name,phase,...settings,withheld:'foreground extraction failed in baseline',reason:error.message};}
 p=Core.analyse(source,{view:'side',includeMask:true});assert.deepEqual(p,previous,'No model/segmentation/landmark input change permitted');
 let intersection=0,union=0;
 for(let i=0;i<source.mask.length;i++){if(source.mask[i]&&p.foregroundMask[i])intersection++;if(source.mask[i]||p.foregroundMask[i])union++;}
 const iou=intersection/union;
 if(iou<.98)return {name,phase,...settings,iou,withheld:'extracted mask differs from original source by more than 2% IoU'};
 const profile=Core.foregroundRuns.attach(p),before=JSON.stringify(profile),old=Before.sideIntakeReview(profile),advice=Core.sideIntakeReview(profile);
 assert.equal(JSON.stringify(profile),before,'Advisory may not alter source/landmarks');
 assert.equal(advice.calibrated,false);assert.equal(advice.advisoryOnly,true);
 if(advice.status!=='review-extra-lower-contour-lobes')assert.deepEqual(advice,old);
 else {assert.equal(old.status,'no-obvious-lower-edge-warning');assert.ok(advice.lowerContourLobeEvidence?.persistentExtraLobes);}
 const missing={...profile};delete missing.foregroundRuns;assert.deepEqual(Core.sideIntakeReview(missing),Before.sideIntakeReview(missing));
 const invalid={...profile,foregroundRuns:{...profile.foregroundRuns,count:profile.foregroundRuns.count+1}};assert.deepEqual(Core.sideIntakeReview(invalid),Before.sideIntakeReview(invalid));
 return {name,phase,...settings,iou,old:old.status,advice:advice.status,evidence:advice.lowerContourLobeEvidence};
}
for(const name of names){
 for(const yaw of [0,12,25,40,-25,-40])for(const perspective of [false,true])samples.push(testCase(name,{width:320,height:180,yaw,pitch:0,perspective,background:'studio'},'development'));
 for(const [width,height,background] of [[240,150,'white'],[480,260,'studio'],[320,180,'garage']]){
   for(const perspective of [false,true])samples.push(testCase(name,{width,height,yaw:0,pitch:0,perspective,background},'holdout'));
   for(const yaw of [-32,32,-47,47])samples.push(testCase(name,{width,height,yaw,pitch:0,perspective:width!==240,background},'holdout'));
   for(const yaw of [-19,19])samples.push(testCase(name,{width,height,yaw,pitch:yaw>0?3:-3,perspective:width!==240,background},'holdout'));
 }
}
function summary(phase){
 const r=samples.filter(x=>x.phase===phase),valid=r.filter(x=>!x.withheld),straight=valid.filter(x=>x.yaw===0&&x.pitch===0),angled=valid.filter(x=>Math.abs(x.yaw)>=25&&x.pitch===0);
 const extra=x=>x.advice==='review-extra-lower-contour-lobes',old=x=>x.old!=='no-obvious-lower-edge-warning',gain=angled.filter(x=>extra(x)&&!old(x));
 return {total:r.length,qualified:valid.length,withheld:r.length-valid.length,straight:straight.length,straightNewWarnings:straight.filter(extra).length,highAngle:angled.length,oldHighAngleWarnings:angled.filter(old).length,combinedHighAngleWarnings:angled.filter(x=>old(x)||extra(x)).length,additionalHighAngleWarnings:gain.length,additionalNegativeYaw:gain.filter(x=>x.yaw<0).length,additionalPositiveYaw:gain.filter(x=>x.yaw>0).length,additionalClasses:[...new Set(gain.map(x=>x.name))],notAssessed:valid.filter(x=>x.advice==='not-assessed').length};
}
const result={schema:'technic-side-view-lobe-research-benchmark-v1',development:summary('development'),holdout:summary('holdout'),samples,realPhotoValidated:false,calibrated:false,physicalFitCertified:false,scope:'Original generated shared meshes, not real photos or camera calibration; extra lobes are advisory, not viewpoint classification.'};
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2));
console.log('SIDE_VIEW_LOBES_SUMMARY='+JSON.stringify({development:result.development,holdout:result.holdout,realPhotoValidated:false,physicalFitCertified:false}));
for(const s of [result.development,result.holdout]){
 assert.ok(s.qualified>=s.total*.85,'Too many source masks withheld');
 assert.equal(s.straightNewWarnings,0,'New warning on a qualified straight-on synthetic control');
 assert.equal(s.notAssessed,0,'Missing exact side diagnostic');
 assert.ok(s.additionalHighAngleWarnings>0,'No additional evidence over existing advisory');
 assert.ok(s.additionalNegativeYaw&&s.additionalPositiveYaw,'Additional evidence must cover both yaw directions');
 assert.ok(s.additionalClasses.length>=2,'Must improve multiple original classes');
}

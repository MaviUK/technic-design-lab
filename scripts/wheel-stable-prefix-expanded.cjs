'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),Fixture=require('./original-mesh-depth-vehicle-fixtures'),Core=require('../car-photo-model'),Wheel=require('../car-wheel-arc-fit');
const names=Object.keys(Fixture.config),rad=Math.PI/180,rows=[],eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function test(name,phase,settings){
 const {width,height,background,yaw=0,pitch=0}=settings,a=yaw*rad,b=pitch*rad;
 const mesh=Fixture.mesh(name),src=Fixture.render(mesh,'left',{width,height,background,researchSideCamera:{forward:[Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)],perspective:false}});
 let p;try{p=Core.analyse(src,{view:'side',includeMask:true})}catch(error){return {name,phase,...settings,withheld:'foreground extraction',reason:error.message};}
 let inter=0,union=0;for(let i=0;i<src.mask.length;i++){if(src.mask[i]&&p.foregroundMask[i])inter++;if(src.mask[i]||p.foregroundMask[i])union++;}
 const iou=inter/union;
 if(iou<.98)return {name,phase,...settings,iou,withheld:'source mask fidelity below .98'};
 const profile=Core.foregroundRuns.attach(p),snapshot=JSON.stringify(profile),before=Wheel.fit(profile),after=Wheel.fitStablePrefix(profile);
 assert.equal(JSON.stringify(profile),snapshot);assert.equal(after.appliedAutomatically,false);assert.equal(after.calibrated,false);assert.equal(after.physicalFitCertified,false);
 assert.ok(!after.estimate||after.semanticTyreRecognition===false);
 if(before.status==='candidate'||!after.researchPrefix)assert.deepEqual(after,before,'Original accepted or withheld result must be unchanged without explicit fallback evidence');
 const missing={...profile};delete missing.foregroundRuns;assert.deepEqual(Wheel.fitStablePrefix(missing),before,'No fallback on approximate or missing exact foreground');
 const gain=before.status!=='candidate'&&after.status==='candidate',truth=phase==='negative'?null:{leftX:width/2+mesh.config.axles[0]*src.camera.scale-.5,rightX:width/2+mesh.config.axles[1]*src.camera.scale-.5,diameter:2*mesh.config.rad*src.camera.scale};
 const err=e=>e&&truth?{diameterPercent:100*Math.abs(e.diameter-truth.diameter)/truth.diameter,centrePixels:Math.max(Math.abs(e.leftX-truth.leftX),Math.abs(e.rightX-truth.rightX))}:null;
 return {name,phase,...settings,iou,gain,base:before.status,after:after.status,baseErr:err(before.estimate),initialErr:err(profile.wheels),fallbackErr:gain?err(after.estimate):null,truth,evidence:after.researchPrefix??null};
}
// A predetermined resolution grid disjoint from both earlier development
// and holdout sizes. The candidate implementation is unchanged, including
// all thresholds. The original failed holdout is retained separately.
for(const name of names){
 for(const [width,height,background] of [[230,140,'white'],[290,165,'garage'],[410,230,'studio'],[470,260,'white'],[590,330,'garage'],[650,360,'studio'],[810,450,'white']])rows.push(test(name,'expanded-holdout',{width,height,background}));
 for(const [width,height,background] of [[290,165,'white'],[470,260,'garage'],[650,360,'studio']]){
  for(const [yaw,pitch] of [[25,0],[-25,0],[40,0],[-40,0],[0,6],[0,-6]])rows.push(test(name,'negative',{width,height,background,yaw,pitch}));
 }
}
function summary(phase){
 const r=rows.filter(x=>x.phase===phase),valid=r.filter(x=>!x.withheld),gains=valid.filter(x=>x.gain);
 return {total:r.length,qualified:valid.length,withheld:r.length-valid.length,baselineCandidates:valid.filter(x=>x.base==='candidate').length,newCandidates:gains.length,newClasses:[...new Set(gains.map(x=>x.name))],newMaxDiameterErrorPercent:phase==='negative'?null:Math.max(0,...gains.map(x=>x.fallbackErr.diameterPercent)),badNewCandidates:phase==='negative'?gains.length:gains.filter(x=>x.fallbackErr.diameterPercent>2||x.fallbackErr.centrePixels>Math.max(1,x.truth.diameter*.01)).length,gains:gains.map(x=>({name:x.name,width:x.width,yaw:x.yaw??0,pitch:x.pitch??0,error:x.fallbackErr,evidence:x.evidence}))};
}
const result={schema:'technic-wheel-stable-prefix-expanded-holdout-v1',holdout:summary('expanded-holdout'),negative:summary('negative'),rows,originalHoldoutGateFailed:true,originalCandidateUnchanged:true,realPhotoValidated:false,appliedAutomatically:false,calibrated:false,physicalFitCertified:false,releaseEligible:false};
fs.mkdirSync('research-output',{recursive:true});fs.writeFileSync('research-output/wheel-prefix-expanded.json',JSON.stringify(result,null,2));console.log('WHEEL_STABLE_PREFIX_EXPANDED_SUMMARY='+JSON.stringify({holdout:result.holdout,negative:result.negative,originalHoldoutGateFailed:true,realPhotoValidated:false,physicalFitCertified:false}));
for(const t of [result.holdout,result.negative]){assert.ok(t.qualified>=t.total*.85,'Too many source masks withheld');assert.equal(t.badNewCandidates,0,'New fallback exceeds source tolerance or admits skewed control');}
assert.ok(result.holdout.newClasses.length>=2&&result.holdout.newCandidates>=3,'Insufficient independent resolution-grid gain across original classes');

/* Independently source-checked parametric mounted swing frontier.
 * The fixture is never widened or substituted for the target vehicle. */
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-compact-swing-mount'):root.TechnicCompactSwingMount,l?require('./car-compact-mount-frontier-source-profile'):root.TechnicCompactMountFrontierSource);if(l)module.exports=p;else root.TechnicCompactMountFrontier=p;})(typeof globalThis!=='undefined'?globalThis:this,function(M,P){
'use strict';
const schema='technic-compact-parametric-mount-frontier-v1',sourceSchema='technic-compact-parametric-mount-source-v1',routes=['parametric-layered','short-direct-moving','inboard-layered'],tracks=[11.5,14,17.75,20,20.5,21.25,21.5,22,22.5,23.5,24],flags={physicalFitCertified:false,sourceMotionAccepted:false,vehicleInstalled:false,pairedSuspensionAccepted:false,groundClearanceAccepted:false,assemblyAccepted:false,pinionInstalled:false,springInstalled:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),count=x=>Number.isInteger(x)&&x>=0,exact=o=>({wheelDiameterMm:o.wheelDiameterMm,trackStuds:o.trackStuds,verticalTravelEachWayStuds:o.verticalTravelEachWayStuds??.75});
function rows(w){const p=P?.fixtures?.[w===56?'56':w===81.6?'81':'unknown'];if(P?.schema!==sourceSchema||P.sourceRelease!=='2026-11'||P.physicalFitCertified!==false||P.sourceMotionAccepted!==false||P.vehicleInstalled!==false||!p||!same(p.map(x=>[x.fixture.trackStuds,x.route]),tracks.flatMap(t=>routes.map(r=>[t,r])))||p.some(x=>x.fixture.wheelDiameterMm!==w||x.fixture.verticalTravelEachWayStuds!==(w===56?.575:.75)))return null;return p;}
function assess(o={},override=null){
 const fixture=exact(o),base={schema,fixture,evidence:null,selected:null,researchExportAvailable:false,...flags},p=rows(fixture.wheelDiameterMm),v=override||p?.filter(x=>same(x.fixture,fixture));
 if(!p||!v||!v.length)return {...base,reason:'No exact same-wheel, same-track, same-travel parametric mount source study; no target widened.'};
 try{
 if(!same(v.map(x=>x.route),routes)||v.some(x=>!same(x.fixture,fixture)))throw Error('fixture');
 const prior=M.assess(fixture),eligible=[];
 for(const x of v){const a=M.assess(fixture,x.route);if(x.prior!==prior.candidates||x.nominal!==a.candidates||x.attempts!==a.attempts.length||x.trials.length!==Math.min(2,x.nominal))throw Error('nominal account');
  for(const [i,t] of x.trials.entries()){const candidate=a.alternatives[i];if(t.id!==candidate.id||t.parts!==candidate.nominal.partCount||t.mates!==candidate.nominal.mateCount||!candidate.nominal.accepted||candidate.nominal.componentCount!==1||!Array.isArray(t.observed)||t.observed.length!==M.poses.length||!t.observed.every(count)||t.finiteClear!==t.observed.every(n=>n===0)||candidate.physicalFitCertified!==false||candidate.vehicleInstalled!==false)throw Error('trial evidence');if(t.finiteClear)eligible.push({route:x.route,trial:t,candidate});}
 }
 const selected=eligible.sort((a,b)=>b.candidate.marginLdu-a.candidate.marginLdu||a.trial.parts-b.trial.parts||routes.indexOf(a.route)-routes.indexOf(b.route)||a.trial.id.localeCompare(b.trial.id))[0]??null;
 return {...base,evidence:copy(v),selected:selected?copy(selected):null,researchExportAvailable:Boolean(selected),reason:v.map(x=>x.route+': '+x.nominal+' / '+x.attempts+' nominal, '+x.trials.filter(t=>t.finiteClear).length+' finite source trials without observed non-mating intersections').join('; ')+'. '+(selected?'Separate connected mount research only.':'No finite source-qualified mounted candidate.')+' No wheel spin, pinion, spring or physical clearance acceptance.'};
 }catch(e){return {...base,reason:'Parametric mounting evidence no longer matches the exact retained source fixture: '+e.message+'.'};}
}
function reference(wheelDiameterMm){const p=rows(wheelDiameterMm);if(!p)return null;for(const x of p)if(x.trials.some(t=>t.finiteClear)){const a=assess(x.fixture);if(a.researchExportAvailable)return a;else return null;}return null;}
function diagnostic(o,pose='neutral'){const a=assess(o);if(!a.researchExportAvailable||!M.poses.includes(pose))throw Error(a.reason);const d=M.diagnostic(a.fixture,pose,a.selected.trial.id,a.selected.route);return {...d,ldr:d.ldr.replace('MOUNTED SWING AXLE SOURCE RESEARCH','MOUNTED SWING AXLE SOURCE RESEARCH ONLY · PARAMETRIC MOUNT FRONTIER'),...flags};}
return Object.freeze({schema,routes,tracks,poses:M.poses,assess,reference,diagnostic});
});

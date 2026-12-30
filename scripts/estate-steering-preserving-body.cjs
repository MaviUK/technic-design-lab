'use strict';
// The exact fixed estate steering result came from the genuine original four
// uploaded photographs and passed all seven independent view checks and CAD.
// All late body decisions below are made without reading held-out images.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),Front=require('../car-finished-front-steering-evidence'),Layered=require('../car-selected-carriers-after-steering'),LE=require('../car-carriers-after-steering-evidence'),Late=require('../car-selected-late-carriers-after-steering'),BE=require('../car-late-carriers-after-steering-evidence');
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v)),flags={physicalFitCertified:false,heldOutUsedForSelection:false,releaseEligible:false,loadedMotionCertified:false,simultaneousMotionCertified:false,independentCADAccepted:false};
(async()=>{
 const [sourceDir,out]=process.argv.slice(2),job=read(P.join(sourceDir,'selected-input.json')),steered=read(P.join(sourceDir,'result.json')),selected=read(P.join(sourceDir,'selection.json'));
 A(Front.verify(job,steered)&&selected.selected.parts===947&&steered.candidate.placements.length===985&&steered.access.report.chapters.length===42);const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));fs.mkdirSync(out,{recursive:true});
 let prior=steered;const stages=[];
 for(const [name,engine,validator] of [['layered',Layered,LE],['late',Late,BE]]){
  const parent=prior.candidate,input={...job,parent,prior};A(engine.canAttempt(input,parent));
  const r=await engine.run(input,mesh,console.log),d=P.join(out,name);fs.mkdirSync(d,{recursive:true});
  if(!r.candidate){A(validator.withheld(input,r));write(P.join(d,'withheld.json'),r);stages.push({name,accepted:false,reason:r.summary.reason});console.log('ESTATE_STEERED_DETAIL_WITHHELD '+JSON.stringify(stages.at(-1)));break;}
  A(validator.verify(input,r));A(same(r.candidate.placements.slice(0,parent.placements.length),parent.placements)&&same(r.candidate.researchSteering,steered.candidate.researchSteering));A(r.summary.boundary.remaining===0&&r.summary.motion.minDegrees<=-8&&r.summary.motion.maxDegrees>=8&&r.access.report.stats.residualParts===0&&C.validateAssembly(r.candidate.placements).ok&&B.audit(r.candidate.placements).complete&&B.verifyRoundTrip(r.candidate.placements).unchanged);
  write(P.join(d,'selected-input.json'),input);write(P.join(d,'parent.json'),{candidate:parent});write(P.join(d,'result.json'),r);stages.push({name,accepted:true,starting:parent.placements.length,ending:r.candidate.placements.length,chapters:r.access.report.chapters.length,motion:[r.summary.motion.minDegrees,r.summary.motion.maxDegrees]});console.log('ESTATE_STEERED_DETAIL_FIXED_SELECTION '+JSON.stringify(stages.at(-1)));prior=r;
 }
 write(P.join(out,'source-selection.json'),{starting:985,stages,...flags});
})().catch(e=>{console.error(e);process.exitCode=1});

/* Native geometry research only, not an accepted design. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Mount=require('../car-wheel-mount'),Scale=require('../car-scale-model'),Core=require('../car-photo-model'),F=require('./original-mesh-vehicle-fixtures'),G=require('../car-offset-stock-rear-gear-coupling'),Ph=require('../car-offset-rear-keyed-phase'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash');
const [name,out]=process.argv.slice(2);A(['hatchback','van','pickup','coupe','estate'].includes(name)&&out);
(async()=>{
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),g=F.mesh(name),p={};
 fs.mkdirSync(out,{recursive:true});
 for(const [view,key,type] of [['left','side','side'],['front','front','front'],['top','top','top']]){const im=F.render(g,view,{background:'studio'});p[key]=Core.analyse({width:im.width,height:im.height,data:im.data},{view:type,includeMask:true});}
 const plan=Scale.plan(p.side,p.side.wheels,{mode:'1:8',frontEnd:'left',realLengthMm:Math.round(g.config.length*1000),realWidthMm:Math.round(g.config.width*1000),topView:p.top,frontView:p.front}),base=Mount.attach(Scale.build(plan)),result=G.build(base);
 A(result&&C.validateAssembly(result.placements).ok&&B.verifyRoundTrip(result.placements).unchanged);
 const nominal=Clash.create(meshes).screen(base.placements,result.placements),rows=[];
 const degrees=[0,11.25,-11.25,9.84375,12.65625];
 // Exact full-resolution 129-frame sections on both meshes, all five
 // original chassis. The cardinal pose is the known interference control.
 for(const deg of degrees){
  const phased=Ph.records(result,deg),section=Ph.sections(result,phased,meshes.get('4019')),surfaces=Ph.staticScreen(base,result,phased,meshes);
  const row={phaseDegrees:deg,section,surfaces,keyedRelativeTransformsPreserved:phased.keyedRelativeTransformsPreserved,...Ph.FLAGS};
  rows.push(row);fs.writeFileSync(P.join(out,'phase-'+deg+'.research.ldr'),phased.ldr);fs.writeFileSync(P.join(out,'phase-'+deg+'.json'),JSON.stringify(row));
  console.log('PHASED_NATIVE_SOURCE '+JSON.stringify({name,phaseDegrees:deg,sectionPairs:section.pairs,nonMating:surfaces.nonMatingSurfaceIntersections,gearPairs:surfaces.gearPairs,explicitMatingPairs:surfaces.intendedMatingSurfaceContacts.length,...Ph.FLAGS}));
 }
 A(rows[0].section.pairs.every(p=>p.overlapFrames===p.frames),'Cardinal positive control unexpectedly differs from earlier exact source diagnostic');
 const passing=rows.filter(r=>r.phaseDegrees!==0&&r.section.allSampledOuterSectionsClear&&r.surfaces.allPhasedNonMatingSurfacesClear&&r.surfaces.gearPairSurfacesDisjoint&&nominal.eligible);
 const report={schema:'technic-offset-rear-keyed-phase-source-diagnostic-v1',name,originalParts:base.placements.length,parts:result.placements.length,nominalNonMatingScreen:nominal,rows,sampledResearchPosesWithNoDetectedInterference:passing.map(r=>r.phaseDegrees),differential:false,lockingBothRearWheels:true,explicitlyNotPhysicalClearance:true,...Ph.FLAGS};
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('PHASED_REAR_REPORT '+JSON.stringify({name,parts:report.parts,nominalNonMatingEligible:nominal.eligible,sampledResearchPosesWithNoDetectedInterference:report.sampledResearchPosesWithNoDetectedInterference,...Ph.FLAGS}));
})().catch(e=>{console.error(e);process.exitCode=1});

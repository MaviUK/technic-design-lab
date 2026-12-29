/* Sample three complete rigid rear rotors over a full turn for the same
 * five original chassis. A detected problem is a withheld research result. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),Mount=require('../car-wheel-mount'),F=require('./original-mesh-vehicle-fixtures'),G=require('../car-offset-stock-rear-gear-coupling'),Motion=require('../car-offset-rear-full-motion'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash');
const [name,out]=process.argv.slice(2);A(['hatchback','van','pickup','coupe','estate'].includes(name)&&out);
(async()=>{
 const g=F.mesh(name),profiles={};for(const [v,k,t] of [['left','side','side'],['front','front','front'],['top','top','top']]){const im=F.render(g,v,{background:'studio'});profiles[k]=Core.analyse(im,{view:t,includeMask:true});}
 const plan=Scale.plan(profiles.side,profiles.side.wheels,{mode:'1:8',frontEnd:'left',realLengthMm:Math.round(g.config.length*1000),realWidthMm:Math.round(g.config.width*1000),topView:profiles.top,frontView:profiles.front}),base=Mount.attach(Scale.build(plan)),result=G.build(base);A(result);
 const prepared=Motion.prepare(base,result),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),nominal=Clash.create(meshes).screen(base.placements,result.placements);
 A(nominal.eligible);const report=Motion.source(prepared,meshes,{frames:73});A.equal(report.summary.length,73);A.equal(report.summary[0].theta,0);A.equal(report.summary.at(-1).theta,360);
 fs.mkdirSync(out,{recursive:true});for(const deg of [0,65,180,360])fs.writeFileSync(P.join(out,'sample-'+deg+'.research.ldr'),Motion.exportResearch(prepared,Motion.pose(prepared,deg)));
 const row={name,originalParts:base.placements.length,parts:result.placements.length,rotors:prepared.groups,nominalSourceEligible:nominal.eligible,sampled:report,...Motion.FLAGS};fs.writeFileSync(P.join(out,'motion-report.json'),JSON.stringify(row));
 console.log('FULL_REAR_MOTION '+JSON.stringify({name,parts:row.parts,rotors:prepared.groups.map(g=>({id:g.id,parts:g.moving.length,direction:g.direction})),frames:report.frames,nonMating:report.nonMatingSurfaceIntersections,gear:report.gearSurfaceIntersections,bearing:report.freeBearingSurfaceIntersections,otherMating:report.otherMovingMatingSurfaceIntersections,stats:report.stats,...Motion.FLAGS}));
})().catch(e=>{console.error(e);process.exitCode=1});

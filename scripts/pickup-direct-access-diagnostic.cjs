/* Diagnose original vs exact same body with shared rear shaft. No solver
 * threshold changes; no incomplete construction steps exposed. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),D=require('../car-native-long-rear-axle'),Assets=require('../car-browser-native-assets'),Access=require('../car-candidate-access');
(async()=>{
 const dir=process.argv[2],b=JSON.parse(fs.readFileSync(P.join(dir,'model.json'))),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),r=D.generate(b.result,meshes);A.equal(b.profile,'pickup');A.equal(r.status,'nominal-coupled-rear-study');
 const a=await Access.review({id:'pickup-original',placements:b.result.placements}),d=await Access.review({id:'pickup-direct-rear',placements:r.placements}),rows=[];
 for(const [id,v] of [['original',a],['direct',d]]){if(v.report.stats.residualParts){A(!v.chaptersLdr&&!v.report.steps.length&&!v.report.chapters.length);}const row={id,parts:v.report.partCount,stats:v.report.stats,groups:v.report.blockedCore.map(g=>({id:g.groupId,parts:g.partIds,types:g.parts,paths:g.paths.map(p=>({direction:p.directionLabel,blockers:p.blockers.map(b=>({groupId:b.groupId,reason:b.reason??b.kind??null}))}))}))};rows.push(row);console.log('PICKUP_ACCESS_DIAGNOSTIC '+JSON.stringify(row));}
 const old=new Set(a.report.blockedCore.flatMap(g=>g.partIds)),after=new Set(d.report.blockedCore.flatMap(g=>g.partIds));const comparison={before:old.size,after:after.size,unchanged:[...old].filter(x=>after.has(x)).sort(),newIds:[...after].filter(x=>!old.has(x)).sort(),released:[...old].filter(x=>!after.has(x)).sort(),physicalFitCertified:false};console.log('PICKUP_ACCESS_COMPARISON '+JSON.stringify(comparison));fs.writeFileSync(P.join(dir,'pickup-access-diagnostic.json'),JSON.stringify({rows,comparison,original:a.report,direct:d.report},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});

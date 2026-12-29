/* Diagnose only. Prior source clashes are never relabelled acceptable. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash');
(async()=>{
const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),r=read('pickup-local-bonnet-report'),parent=read('model').result,base=read('refinement-job').base;
A.equal(r.original,457);A.equal(r.stats.enumerated,72);A.equal(r.stats.rawSourcePassed,72);A.equal(r.stats.allSourcePassed,0);
const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),orig=Clash.create(mesh).screen(base.placements,parent.placements),originalPairs=new Set(orig.nonMatingPositiveSurfaceIntersections.map(x=>x.pair));
const counters={},pairCounts={},patterns={},strictDelta=[];let reviewed=0;
const four=q=>q?.eligible&&q.guardedViews===4&&q.views?.filter(v=>!v.advisory&&v.nonRegression&&v.basis==='uploaded-photo').length===4;
for(const x of r.rows){if(!x.clash)continue;reviewed++;const defects=x.clash.nonMatingPositiveSurfaceIntersections||[],fresh=defects.filter(x=>!originalPairs.has(x.pair)),g={nominal:four(x.nominal),roles:x.roles.eligible,regions:x.regions,exterior:x.exterior,clash:x.clash.eligible,newPairFree:fresh.length===0};for(const [k,v] of Object.entries(g))if(v)counters[k]=(counters[k]||0)+1;
const mask=Object.entries(g).filter(([,v])=>!v).map(([k])=>k).join(',');patterns[mask]=(patterns[mask]||0)+1;
for(const q of fresh){const k=q.pair+' ['+q.sourceParts.join(',')+']';pairCounts[k]=(pairCounts[k]||0)+1;}
if(g.nominal&&g.roles&&g.regions&&g.exterior&&g.newPairFree)strictDelta.push({i:x.i,rows:x.rows,joins:x.joins,originalPairCount:defects.length,fresh:0});
}
const result={schema:'technic-pickup-local-gate-diagnostic-v1',reviewed,counters,patterns,originalClashes:orig.nonMatingPositiveSurfaceIntersections,frequentNewPairs:Object.entries(pairCounts).sort((a,b)=>b[1]-a[1]).slice(0,25),strictDelta,physicalFitCertified:false,releaseEligible:false,notice:'Pair-name diagnostic only; even if unchanged, existing intersections are not clearance certified.'};console.log('PICKUP_LOCAL_GATE_DIAG '+JSON.stringify(result));fs.writeFileSync(P.join(dir,'pickup-local-gate-diagnostic.json'),JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});

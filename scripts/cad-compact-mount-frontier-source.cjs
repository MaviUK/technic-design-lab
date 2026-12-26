// Isolated source research on bounded station offsets; never a released assembly.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),A=require('../car-compact-swing-route'),M=require('../car-compact-swing-mount'),V=require('./cad-compact-swing-mount-source.cjs'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview');
const routes=['inboard-layered'],tracks=[11.5,14,17.75,20,20.5,21.25,21.5,22,22.5,23.5,24],flags={physicalFitCertified:false,vehicleInstalled:false,sourceMotionAccepted:false,pairedSuspensionAccepted:false,groundClearanceAccepted:false,assemblyAccepted:false};
function sweep(folder,wheelDiameterMm,out){assert([56,81.6].includes(wheelDiameterMm));fs.mkdirSync(out,{recursive:true});const verticalTravelEachWayStuds=wheelDiameterMm===56?.575:.75,loaded=new Map(),mesh=id=>{if(!loaded.has(id))loaded.set(id,L.parse(S.bundle(folder,id)));return loaded.get(id);},portProof=V.ports(folder,mesh),rows=[];
 for(const trackStuds of tracks){const fixture={wheelDiameterMm,trackStuds,verticalTravelEachWayStuds},prior=M.assess(fixture),geometry=A.assess(fixture);
  for(const route of routes){const a=M.assess(fixture,route),accepted=a.alternatives.slice(0,2),row={fixture,route,priorMountedCandidates:prior.candidates,unmountedGeometry:geometry.selected?{family:geometry.selected.family,tier:geometry.selected.tier,marginLdu:geometry.selected.marginLdu}:null,seedOptions:a.seeds,attemptCount:a.attempts.length,nominalCandidates:a.candidates,failures:a.attempts.filter(x=>x.status==='withheld'),trials:[],...flags};
   // Only the first two source-bound and nominal connected candidates per lane
   // are rendered as separate source diagnostics for further investigation.
   for(const b of accepted){assert(b.nominal.accepted&&b.nominal.componentCount===1);const trial={candidate:b.id,marginLdu:b.marginLdu,sourceBoundMarginLdu:b.sourceBounds.marginLdu,connectedParts:b.nominal.partCount,verifiedMates:b.nominal.mateCount,unfilledAxialGaps:b.hardware.float,poses:[],...flags};
    for(const pose of M.poses){const d=M.diagnostic(fixture,pose,b.id,route);assert(!d.physicalFitCertified&&!d.vehicleInstalled);assert(d.ldr.includes('NOT FOR ASSEMBLY OR PURCHASE'));const proof=V.analyse(d,mesh);trial.poses.push(proof);fs.writeFileSync(path.join(out,`${trackStuds}-${route}-${row.trials.length}-${pose}.ldr`),d.ldr);}
    trial.finiteNonMatingSamplesClear=trial.poses.every(x=>x.nonMatingIntersections.length===0);row.trials.push(trial);
   }
   rows.push(row);console.log('PARAMETRIC_MOUNT '+JSON.stringify({fixture,route,prior:prior.candidates,nominal:a.candidates,attempts:a.attempts.length,rejections:a.attempts.filter(x=>x.status==='withheld').reduce((m,x)=>(m[x.reason]=(m[x.reason]||0)+1,m),{}),limiting:a.attempts.filter(x=>x.limitingSourceRows).map(x=>x.limitingSourceRows[0]).slice(0,10),trials:row.trials.map(t=>({id:t.candidate,parts:t.connectedParts,mates:t.verifiedMates,finiteClear:t.finiteNonMatingSamplesClear,observed:t.poses.map(p=>p.nonMatingIntersections.length)}))}));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({schema:'technic-parametric-mount-research-v1',sourceRelease:'2026-11',scope:'Finite original real source poses; no physical fit, continuous motion, full vehicle, running drivetrain or assembly acceptance.',wheelDiameterMm,portProof,rows,...flags},null,2));
  }
 }
 return rows;
}
if(require.main===module){const [folder,wheel,out]=process.argv.slice(2);assert(folder&&wheel&&out);sweep(folder,+wheel,out);}
module.exports={sweep,routes,tracks};

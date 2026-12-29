/* Source-only outer tooth section comparison; does not transform the
 * exported nominal cardinal records or certify the bore, fit or motion. */
'use strict';
const S=require('./gear-mesh-section'),T=require('./gear-profile');
function scan(mesh){
 const extracted=S.extract('4019',mesh),pitch=360/extracted.teeth;
 if(extracted.teeth!==16)throw Error('unexpected exact gear source');
 const pose=(poly,deg,offset)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return poly.map(([x,y])=>[x*c-y*s,x*s+y*c+offset]);};
 const evaluate=(delta,steps,stride)=>{
  const sections=extracted.sections.map(s=>s.polygon.filter((_,i)=>i%stride===0)),counts=[0,0,0],angleCount=steps+1;
  let frames=0;
  for(let i=0;i<=steps;i++){
   const a=pitch*i/steps;let hit=false;
   for(const [j,p] of sections.entries()){if(T.overlaps(pose(p,a,0),pose(p,delta-a,2))){counts[j]++;hit=true;}}
   if(hit)frames++;
  }
  return {phaseDegrees:delta,angleCount,overlapFrames:frames,sliceOverlapFrames:counts,radialSamples:720/stride,spanDegrees:pitch};
 };
 const coarse=Array.from({length:17},(_,i)=>evaluate(pitch*i/16,32,2));
 const shortlisted=coarse.slice().sort((a,b)=>a.overlapFrames-b.overlapFrames||a.phaseDegrees-b.phaseDegrees).slice(0,3);
 const phaseSet=[...new Set([0,pitch/2,...shortlisted.map(x=>x.phaseDegrees)])];
 const dense=phaseSet.map(p=>evaluate(p,128,1)),cardinal=dense.find(r=>r.phaseDegrees===0);
 const optimum=dense.slice().sort((a,b)=>a.overlapFrames-b.overlapFrames||a.phaseDegrees-b.phaseDegrees)[0];
 const exactCardinalNoOverlap=cardinal.overlapFrames===0;
 return {schema:'technic-4019-rear-gear-tooth-section-diagnostic-v1',sourceRelease:extracted.release,sourceUrl:extracted.sourceUrl,triangles:extracted.triangles,sectionOffsets:extracted.sections.map(x=>x.zStuds),pitchDegrees:pitch,centreDistanceStuds:2,coarse,dense,cardinal,optimum,exactCardinalNoOverlap,idealPhaseNeedsNonCardinalExport:optimum.phaseDegrees!==0,
 limitations:'Three discrete sections and sampled outer radial polygons. No internal bore, assembly motion, arbitrary shaft phase, calibrated manufactured tooth geometry, force, friction or physical fit certification.',
 physicalFitCertified:false,continuousMotionCertified:false,sourceGeometryAccepted:false,releaseEligible:false};
}
module.exports={scan};

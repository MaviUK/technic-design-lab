// Verify the sampled mesh window around the existing real 12:28 input pair.
// Evidence is finite source geometry, never continuous or physical mesh fit.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),L=require('../ldraw-preview'),Source=require('./cad-differential-source.cjs'),S=require('./cad-differential-pinion.cjs'),M=require('./cad-bevel-mesh.cjs'),Old=require('../car-differential-pinion-profile');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),round=x=>Math.round(x*1e6)/1e6||0,
 policy={caseOffsetsLdu:Array.from({length:15},(_,i)=>i/4),pinionPositionsXLdu:Array.from({length:9},(_,i)=>40+i/4),phaseDeg:15,pitchSamples:12,nearWitnessLdu:1.5,combinedCycleCrownRevolutions:3,cycleSamplesPerPitch:8};
function read(folder,id){
 const b=Source.bundle(folder,id),g=L.parse(b),r={position:[0,0,0],matrix:[1,0,0,0,1,0,0,0,1]};
 assert.equal(hash(b.files[b.root]),Old.parts[id].rootSha256);assert.equal(hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),Old.parts[id].bundleSha256);
 return Source.triangles(g,r);
}
function generate(folder){
 const ring=M.index(read(folder,'65413')),pinion=read(folder,'32270'),cells=[];
 const sample=(h,x,steps,turns=1)=>{
  const rows=[];for(let k=0;k<steps*turns;k++){
    const angle=k*360/(28*steps),phase=policy.phaseDeg-28/12*angle,e=M.examine(ring,S.relativePinion(pinion,x,0,h,angle,phase),{gap:policy.nearWitnessLdu});
    rows.push(e);
  }return S.summarise(rows);
 };
 for(const h of policy.caseOffsetsLdu)for(const x of policy.pinionPositionsXLdu){
   const s=sample(h,x,policy.pitchSamples);cells.push({h,x,...s});
 }
 const profile={schema:'technic-differential-offset-window-source-v1',parts:Old.parts,policy,cells,poseCount:cells.length*policy.pitchSamples,passingCells:cells.filter(c=>c.sampledPolicyPassed).length,physicalFitCertified:false,fullContinuousMeshAccepted:false,scope:'Finite source triangle intersection and vertex-to-surface proximity samples only; no supported assembly or measured backlash, tolerance, torque or physical acceptance.'};
 const selected=require('../car-differential-shifted-search').search(profile).selected;assert(selected);
 const [lo,hi]=selected.proof.caseShiftRangeLdu,[xl,xh]=selected.mesh.pinionXRangeLdu,points=[[lo,xl],[lo,xh],[hi,xl],[hi,xh],[selected.proof.nominalCaseOffsetLdu,selected.pinionCentreXLdu]],
  cases=points.map(([h,x])=>({h,x,...sample(h,x,policy.cycleSamplesPerPitch,28*policy.combinedCycleCrownRevolutions)}));
 profile.cycle={baseIndex:selected.baseIndex,translationLdu:selected.translationLdu,pinionCentreXLdu:selected.pinionCentreXLdu,crownRevolutions:policy.combinedCycleCrownRevolutions,pinionRevolutions:7,cases,poseCount:cases.reduce((n,c)=>n+c.poses,0),passed:cases.every(c=>c.sampledPolicyPassed),fullContinuousMeshAccepted:false,physicalFitCertified:false};
 return profile;
}
if(require.main===module){
 const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);
 if(mode==='--verify'){assert.deepEqual(p,require('../car-differential-offset-profile'));console.log('Verified '+p.cells.length+' source axial/gear offsets and '+p.poseCount+' finite actual geometry samples.');}
 else{fs.writeFileSync(mode,'/* Generated finite source offset window; scripts/cad-differential-offset.cjs. */\n(function(r,f){const p=f();if(typeof module===\'object\'&&module.exports)module.exports=p;else r.TechnicDifferentialOffsetProfile=p;})(typeof globalThis!==\'undefined\'?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(p.cells.length,p.passingCells,p.poseCount);}
}
module.exports={generate,policy};

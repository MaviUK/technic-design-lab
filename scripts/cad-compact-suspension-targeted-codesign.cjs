// Replan both sides of a suspension against actual support topology and exact
// continuous eye geometry. Nominal geometry is only a pre-screen, not acceptance.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),A=require('../car-compact-input-support-search'),V=require('../car-compact-swing-input'),C=require('../car-compact-suspension-curves'),P=require('../car-compact-input-support-source-profile'),S=require('./cad-compact-input-support-source.cjs'),M=require('./cad-compact-shock-mount-source.cjs'),G=require('./cad-compact-shock-mount-ground.cjs'),F=require('./cad-compact-paired-rigid-source.cjs'),D=require('./cad-compact-suspension-codesign.cjs');
const schema='technic-compact-targeted-suspension-source-v1',sides=['negative','positive'],limits=Object.freeze({relativeCompressionLdu:.5,absoluteSpanLdu:1,geometricMotionRatio:.05}),digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),round=x=>Math.round(x*1e6)/1e6||0;
const flags=Object.freeze({physicalFitCertified:false,pairedSuspensionAccepted:false,sourceMotionAccepted:false,groundClearanceAccepted:false,coilDeformationVerified:false,forceMatched:false,vehicleInstalled:false});
function choose(search,proof){
 const accepted=search.candidates.filter(c=>c.kind==='dual-tower'&&c.bearing.part==='32140'&&proof.rows.find(x=>x.id===c.id)?.passed),rows=[];
 const get=(c,id)=>c.records.find(r=>r.id===id);
 for(const side of sides){const sign=side==='negative'?-1:1,options=accepted.filter(c=>Math.sign(get(c,'input-station-b').position[2])===sign).sort((a,b)=>Math.abs(get(a,'input-station-b').position[2])-Math.abs(get(b,'input-station-b').position[2])||Math.abs(get(a,'input-middle-wing').position[2])-Math.abs(get(b,'input-middle-wing').position[2])||a.id.localeCompare(b.id));
  assert(options.length>0);const variant=options[0];rows.push({lane:'compact-bearing-'+side,variant,witness:proof.rows.find(x=>x.id===variant.id)});
 }
 assert.notEqual(rows[0].variant.id,rows[1].variant.id);return rows;
}
function targets(nominal){
 assert.equal(nominal.nominalOnly,true);assert.equal(nominal.physicalFitCertified,false);
 const T=nominal.fixture.verticalTravelEachWayStuds*20,by={negative:new Map(),positive:new Map()},target=new Map(),pairs=[];
 for(const r of nominal.rows){const k=JSON.stringify([r.lowerEye,r.upperEye]);if(!by[r.side].has(k))by[r.side].set(k,r);}
 for(const n of by.negative.values())for(const p of by.positive.values()){
  // A necessary sampled screen skips impossible spans cheaply. The accepted
  // geometric target always requires the full conservative curve calculation.
  const np=C.side(n,nominal.parameters.negative,T),pp=C.side(p,nominal.parameters.positive,T),n0=np.evaluate(0).length,p0=pp.evaluate(0).length;if(Math.abs(n0-p0)>limits.absoluteSpanLdu)continue;
  let possible=true;for(const h of [-T,T]){const a=np.evaluate(h),b=pp.evaluate(h);if(Math.abs(a.length-b.length)>limits.absoluteSpanLdu||Math.abs((a.length-n0)-(b.length-p0))>limits.relativeCompressionLdu||Math.abs(a.derivative-b.derivative)>limits.geometricMotionRatio){possible=false;break;}}if(!possible)continue;
  const c=C.compare(n,p,nominal.parameters,T),score=Math.max(c.continuousCompressionDifferenceUpperLdu/limits.relativeCompressionLdu,c.continuousAbsoluteSpanDifferenceUpperLdu/limits.absoluteSpanLdu,c.continuousMotionRatioDifferenceUpper/limits.geometricMotionRatio);if(score>1)continue;
  const asym=Math.hypot(n.lowerEye[0]-p.lowerEye[0],n.lowerEye[1]-p.lowerEye[1],n.lowerEye[2]+p.lowerEye[2])+Math.hypot(n.upperEye[0]-p.upperEye[0],n.upperEye[1]-p.upperEye[1],n.upperEye[2]+p.upperEye[2]);pairs.push({n,p,score,asym});
 }
 pairs.sort((a,b)=>a.score-b.score||a.asym-b.asym);
 for(const x of pairs)for(const r of [x.n,x.p]){const k=JSON.stringify([r.side,r.lowerEye,r.upperEye]);if(!target.has(k))target.set(k,{side:r.side,lowerEye:r.lowerEye,upperEye:r.upperEye});}
 const targetEyes=[...target.values()],pairRows=pairs.map(x=>({negative:[x.n.lowerEye,x.n.upperEye],positive:[x.p.lowerEye,x.p.upperEye],score:round(x.score),asym:round(x.asym)}));
 return {targetEyes,pairRows,stats:{allOrientations:nominal.eligible,reserveOrientations:nominal.rows.length,eyeGeometries:{negative:by.negative.size,positive:by.positive.size},targetPairGeometries:pairs.length,mirroredPairGeometries:pairs.filter(x=>x.asym===0).length,targetEyeGeometries:target.size,best:pairRows[0]??null,nominalRowsDigest:digest(nominal.rows),targetPairsDigest:digest(pairRows),targetEyesDigest:digest(targetEyes),nominalOnly:true}};
}
function summarize(choice,nominal,report,result){
 const t=nominal.stats;assert.equal(report.supportTopology,choice.variant.id);assert.equal(report.targetedSearch.targetEyeGeometries,t.targetEyeGeometries);
 assert.equal(report.targetedSearch.fullEligible,t.allOrientations);assert.equal(result.considered,result.portReject+result.removedReject+result.curveReject+result.compatible);assert.equal(result.shortlist,result.passing+result.sourceReject.side+result.sourceReject.cross);
 const {passingRows,bestByLane,...stats}=result;assert.equal(result.passing,passingRows.length);assert(passingRows.every(x=>x.curve.combined<=1&&x.minimumStrokeReserveLdu>=1&&x.margin>=5));
 const b=bestByLane.curve,selected=b?{...D.compactBest(b),curve:b.curve}:null;
 return {lane:choice.lane,topology:choice.variant,topologyProof:choice.witness,nominal:t,targeted:report.targetedSearch,neutral:{bySide:report.search.neutralPassBySide,counters:report.search.counters,digest:digest(report.search.neutralPasses)},vertical:{bySide:report.verticalScreen.passesBySide,checked:report.verticalScreen.rows.length,digest:digest(report.verticalScreen.rows)},pairs:{...stats,passingDigest:digest(passingRows)},selected,...flags};
}
function profile(id,proof,lanes){
 const fixture=A.fixtures[id];assert.deepEqual(lanes.map(x=>x.lane),sides.map(s=>'compact-bearing-'+s));const selected=lanes.filter(l=>l.selected).sort((a,b)=>a.selected.curve.combined-b.selected.curve.combined||a.selected.asym-b.selected.asym||b.selected.minimumStrokeReserveLdu-a.selected.minimumStrokeReserveLdu||a.lane.localeCompare(b.lane))[0];
 return {schema,sourceRelease:'2026-11',fixture,supportCandidateDigest:proof.profile.candidateDigest,supportRowsDigest:proof.profile.sourceRowsDigest,limits,lanes,selectedLane:selected?.lane??null,geometryScreenPassed:Boolean(selected),...flags};
}
function run(folder,id,{onPassing=null}={}){const proof=S.run(folder,id);assert.deepEqual(S.canonicalProfile(proof.profile),P.fixtures[id]);const choices=choose(A.search(A.fixtures[id]),proof),original=V.diagnostic(A.fixtures[id],'neutral',null,A.route),lanes=[],details=[];
 for(const choice of choices){const nominal=M.run(null,id,choice.variant,{nominalOnly:true,original}),t=targets(nominal);assert(t.targetEyes.length>0,'Bounded lane contains no geometric target');const report=M.run(folder,id,choice.variant,{targetEyes:t.targetEyes});report.verticalScreen=G.groundScreen(folder,report,choice.variant);const pairs=F.run(folder,report,choice.variant,'pair-first-curves',onPassing?{onPassing:pool=>onPassing(choice.lane,pool)}:undefined);lanes.push(summarize(choice,t,report,pairs));details.push({lane:choice.lane,nominal:t,report,pairs});}
 return {profile:profile(id,proof,lanes),details};
}
if(require.main===module){const [folder,id,mode,artifact]=process.argv.slice(2),r=run(folder,id);if(mode==='--verify'){assert.deepEqual(S.canonicalProfile(r.profile),require('../car-compact-suspension-targeted-source-profile').fixtures[id]);if(artifact)fs.writeFileSync(artifact,JSON.stringify(r,null,2));console.log('Reproduced bounded opposite-side support topology search, actual targeted source checks and conservative geometric limits; no physical or force acceptance.');}else fs.writeFileSync(mode,JSON.stringify(r,null,2));}
module.exports={schema,limits,choose,targets,summarize,profile,run};

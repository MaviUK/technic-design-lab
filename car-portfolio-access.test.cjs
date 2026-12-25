const assert=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),API=require('./car-portfolio-access'),R=require('./scripts/cad-rigid-sequence.cjs'),crypto=require('node:crypto');
(async()=>{
 const fixture=require('./scripts/fixtures/access-projected-coupe-synthetic.json'),removed=new Set(fixture.removedIds),after=[...fixture.parent.filter(p=>!removed.has(p.id)),...fixture.added],other=require('./scripts/fixtures/rigid-access-synthetic.json');
 // Controlled score fixtures exercise the choice policy only; the assembly
 // measurements are derived from original mapped placement fixtures.
 const score=n=>({valid:true,weightedIoUPercent:n,orthogonalMeanIoUPercent:n,views:N.poses.map(p=>({id:p.id,iouPercent:n,rawIoUPercent:n,clipped:false,weight:p.oblique?.5:1}))});
 const make=(id,placements,s,packageId,parentId=null)=>({design:{id,placements,physicalFitCertified:false,parentId},family:{id:packageId+'-test',packageId},score:score(s),sourceScore:score(s),...(parentId?{comparison:{status:'local-source-improvement',parentId}}:{})});
 const parent=make('original-181',fixture.parent,78.8,'front'),candidate=make('redesigned-190',after,79,'front',parent.design.id),competitor=make('independent-52',other,78.9,'rear'),ignored=make('outside-lane-budget',other,79-3,'mid');
 const result={schema:'technic-browser-portfolio-v1',sourceBasis:'checked-ldraw-source-not-leocad',preferredSourceId:candidate.design.id,candidates:[parent,ignored,candidate,competitor]};
 const copy=JSON.stringify(result),lanes=API.shortlist(result);assert.deepEqual(lanes,[{packageId:'front',candidateId:candidate.design.id,parentId:parent.design.id},{packageId:'rear',candidateId:competitor.design.id,parentId:null}]);
 const r=await API.run(result);assert.equal(JSON.stringify(result),copy);assert.equal(r.status,'completed');assert.equal(r.preferredAccessId,candidate.design.id);assert.equal(r.candidates.length,3);assert.equal(r.independentCADAccepted,false);assert.equal(r.physicalFitCertified,false);
 const c=r.candidates.find(x=>x.id===candidate.design.id),p=r.candidates.find(x=>x.id===parent.design.id),o=r.candidates.find(x=>x.id===competitor.design.id);
 assert.equal(c.residualParts,0);assert.equal(c.sequenceComplete,true);assert.equal(p.residualParts,5);assert.equal(o.residualParts,26);assert(c.parentGate.ok);assert.equal(c.parentGate.residualChange,-5);assert.equal(c.parentGate.releasedRetainedIds.length,2);assert.equal(c.parentGate.newTrappedIds.length,0);
 for(const row of r.candidates){const d=result.candidates.find(x=>x.design.id===row.id).design,expected=R.analyse(d.placements);assert.equal(row.residualParts,expected.stats.residualParts);assert.equal(row.placementHash,crypto.createHash('sha256').update(JSON.stringify(d.placements)).digest('hex'));assert(!('chapters' in row)&&!('report' in row));}
 const bad=make('visual-but-blocked',fixture.parent,79,'front','retained-clean'),good=make('retained-clean',after,78.85,'front');
 const back=await API.run({...result,preferredSourceId:bad.design.id,candidates:[bad,good]});assert.equal(back.preferredAccessId,good.design.id);assert(!back.candidates.find(x=>x.id===bad.design.id).parentGate.ok);
 const repairCandidate=make('lower-overlap-repair',after,78.85,'front','blocked-leader'),leader=make('blocked-leader',fixture.parent,79,'front');
 repairCandidate.comparison={status:'local-access-improvement',parentId:leader.design.id,accessGate:c.parentGate};
 const repairResult={...result,candidates:[leader,repairCandidate,competitor],preferredSourceId:leader.design.id,accessRepair:{parentId:leader.design.id,accepted:[repairCandidate.design.id]}};
 const accessRepair=await API.run(repairResult);assert.equal(accessRepair.preferredAccessId,repairCandidate.design.id);assert.equal(accessRepair.lanes.length,3);assert(accessRepair.lanes.at(-1).repair);assert.equal(accessRepair.candidates.find(r=>r.id===repairCandidate.design.id).parentGate.residualChange,-5);
 const refined=make('refined-independent',other,79.3,'refined-front'),second=make('second-independent',other,79.2,'mid');
 const moved={...repairResult,candidates:[refined,second,leader,repairCandidate,competitor],preferredSourceId:refined.design.id};
 assert.deepEqual(API.shortlist(moved),[{packageId:'refined-front',candidateId:refined.design.id,parentId:null},{packageId:'mid',candidateId:second.design.id,parentId:null},{packageId:'front',candidateId:repairCandidate.design.id,parentId:leader.design.id,repair:true}]);
 const directed=make('joint-feature',after,79.1,'front',parent.design.id);directed.comparison={status:'local-feature-surface-improvement',parentId:parent.design.id};assert.equal(API.shortlist({...result,preferredSourceId:directed.design.id,candidates:[directed,parent,competitor]})[0].parentId,parent.design.id);
 const rawLoss=structuredClone(p),candidateView=structuredClone(competitor);candidateView.sourceScore.views[0].rawIoUPercent=70;assert(!API.visualDecision(candidate,candidateView).ok);
 const orthLoss=structuredClone(competitor);orthLoss.score.orthogonalMeanIoUPercent=70;assert(!API.visualDecision(candidate,orthLoss).ok);
 const crossBasis=structuredClone(competitor);crossBasis.score.views[1].weight=0;assert(!API.visualDecision(candidate,crossBasis).ok);
 const missingView=structuredClone(competitor);missingView.sourceScore.views[0].rawIoUPercent=null;assert(!API.visualDecision(candidate,missingView).ok);
 const weaker=make('weaker-but-clean',after,70,'rear');assert(!API.visualDecision(candidate,weaker).ok);
 assert.equal(API.choose(candidate.design.id,[{...c,measured:false},p]),null);
 assert.equal(API.choose(candidate.design.id,[{...c,parentGate:{ok:false}}, {...p,visual:{ok:false}}]),null);
 const unknown=make('unknown',[{...other[0],part:'invalid'}],78.9,'rear');
 const partial=await API.run({...result,candidates:[candidate,parent,unknown]});assert.equal(partial.status,'partial');assert.equal(partial.preferredAccessId,null);
 const missing=await API.run({...result,candidates:[candidate,competitor]});assert.equal(missing.status,'withheld');assert.equal(missing.preferredAccessId,null);
 assert.equal((await API.run({...result,sourceBasis:'unavailable'})).preferredAccessId,null);
 console.log('PASS bounded access competition: original 181→190 coupe, 5→0 unresolved, exact parent retained-release gate, independent 52-piece alternative, visual/nominal/raw limits, reverse regression, partial/invalid evidence withholding, and no instruction or physical promotion.');
})().catch(e=>{console.error(e);process.exitCode=1});

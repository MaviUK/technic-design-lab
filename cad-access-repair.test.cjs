const assert=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),Body=require('./car-coordinated-body'),R=require('./scripts/cad-rigid-sequence.cjs'),A=require('./scripts/cad-access-repair.cjs'),F=require('./scripts/cad-fixed-frame.cjs');
const raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
// Original synthetic coupon: two frames joined by an upper beam. Adding
// another bridge creates a trapped nominal shell around retained frames.
const base=[
 raw('frame-a','64179',[17.5,8.5,4],[0,1,0]),raw('frame-b','64179',[17.5,8.5,-4],[0,1,0]),
 raw('beam','32278',[16.5,9.5,-7],[0,1,0],[0,0,1]),
 raw('join-a','2780',[16.5,9,-6],[0,1,0]),raw('join-b','2780',[16.5,9,6],[0,1,0])],
 panel={id:'panel-module',kind:'bridge',partId:'5427',family:'curved-panel',added:[
 raw('panel','5427',[19.5,8.5,0],[-1,0,0],[0,0,-1]),raw('pin-a','2780',[20,8.5,-4],[1,0,0],[0,1,0]),raw('pin-b','2780',[20,8.5,4],[1,0,0],[0,1,0])],
 expected:[{pin:'pin-a',host:'frame-b',hostPort:17,component:'panel',componentPort:1},{pin:'pin-b',host:'frame-a',hostPort:17,component:'panel',componentPort:0}]},
 locked=[...base,...panel.added],before=R.analyse(locked),after=R.analyse(base);
assert(C.validateAssembly(locked).ok&&C.validateAssembly(base).ok&&B.audit(locked).complete);
assert.equal(before.stats.residualParts,5);assert.equal(after.stats.residualParts,0);
const gain=A.accessDecision(locked,base,before,after);
assert(gain.ok&&gain.releasedRetainedIds.length===2&&gain.gain===5);
const newPart=[raw('unrelated','32524',[10,8,0])];assert(!A.accessDecision(locked,newPart,before,R.analyse(newPart),['unrelated']).ok);
assert.throws(()=>A.accessDecision(locked,base,before,{...after,designHash:'wrong'}),/evidence changed/);
const target={schema:'technic-vehicle-target-v1',frontEnd:'left',dimensions:{lengthStuds:28,widthStuds:24,heightStuds:16},grid:{lo:[0,0,-24],hi:[56,32,24],n:[56,32,48],cells:new Uint8Array(56*32*48).fill(1)},surface:10000,constraints:{side:()=>true,overhead:()=>true,end:()=>true},evidence:{overhead:{constrained:true},end:{constrained:true}}},
 verify=ps=>{const validation=C.validateAssembly(ps);return {ok:validation.ok,validation,bom:C.billOfMaterials(ps)};},ctx={target,base:{placements:base},reserved:{zones:[],wheelReservations:[]},verify},
 hull=(placements,modules)=>Body.hullScore(Body.verifyMounted(target,ctx.base,{placements,modules},verify).review),
 parent={id:'parent',familyId:'f',frontEnd:'left',ground:0,placements:locked,bodyModules:[panel],moduleCount:1,bodyPartIds:['5427'],hullScore:hull(locked,[panel]),physicalFitCertified:false},
 cut=A.cutEvidence(parent,ctx,[panel.id],before);
assert.deepEqual(cut.removed,[panel.id]);assert.deepEqual(cut.freed,['frame-a:17','frame-b:17']);assert(cut.stations.length>1&&cut.stations.length<=A.policy.maxStations);assert.deepEqual(A.witness([panel],cut)[0].reusedSeats,cut.freed);
assert.throws(()=>A.cutEvidence(parent,ctx,['invalid'],before),/Unknown dependency root|core-related/);
const stats=()=>({atlasPoses:0,proposals:0,screenRejected:0,cleared:0}),atlas=(allow,pkg=ctx.reserved)=>Body.accessReplacementAtlas(target,pkg,base.map(C.place),C.validateAssembly(base),cut.stations,new Set(cut.freed),cut.avoid,allow,stats(),'test');
const proposals=atlas(id=>['32523','32316','32524','2780','5427'].includes(id));
assert(proposals.length>0);assert.deepEqual(proposals,atlas(id=>['32523','32316','32524','2780','5427'].includes(id)));
assert.equal(atlas(id=>id==='5427').length,0);
assert.equal(atlas(()=>true,{...ctx.reserved,zones:[{status:'reserved',box:{min:[0,0,-12],max:[28,16,12]}}]}).length,0);
assert(proposals.every(q=>!cut.avoid.has(q.key)));
const ref={frontEnd:'left'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=n=>({valid:true,scoredViews:9,weightedIoUPercent:n,orthogonalMeanIoUPercent:n,views:views.map(id=>({id,weight:1,iouPercent:n,rawIoUPercent:n}))}),
 feat=n=>({specHash:'feature-fixture',regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-n,excessPixels:0,iouPercent:n}))}),
 arch=n=>({specHash:'arch-fixture',sectors:[{id:'front-arch-crown',source:{iou:n,target:100,views:[{id:'left',target:100,iou:n}]},nominal:{iou:n,target:100,views:[{id:'left',target:100,iou:n}]}}]}),
 continuity=n=>({specHash:'continuity-fixture',windows:[{id:'roof',source:{halves:[{target:100,coverage:n},{target:100,coverage:n}],adjacent:n,longestGap:1,tracks:[]},nominal:{halves:[{target:100,coverage:n},{target:100,coverage:n}],adjacent:n,longestGap:1,tracks:[]}}]}),
 v=n=>({actual:sum(n),nominal:sum(n),features:{actual:feat(n),nominal:feat(n)},arch:arch(n),continuity:continuity(n)}),
 ev=(d,n)=>({id:d.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(d)),geometryBasis:'leocad-worker-verified',objHash:'fixture-'+d.id,parts:d.placements.length,actual:sum(n),nominal:sum(n),features:{actual:feat(n),nominal:feat(n)}}),
 metrics=(d,n)=>({id:d.id,basis:'verified-leocad-fixed-arch-continuity',objHash:'fixture-'+d.id,arch:arch(n),continuity:continuity(n)});
assert(A.visualDecision(v(60),v(59.8)).ok);assert(!A.visualDecision(v(60),v(59.69)).ok);
let altered=v(60);altered.actual.views[0].rawIoUPercent=59.64;assert(!A.visualDecision(v(60),altered).ok);
altered=v(60);altered.nominal.orthogonalMeanIoUPercent=59.69;assert(!A.visualDecision(v(60),altered).ok);
altered=v(60);altered.arch=arch(57);assert(!A.visualDecision(v(60),altered).ok);
altered=v(60);altered.continuity=continuity(57);assert(!A.visualDecision(v(60),altered).ok);
altered=v(60);altered.features.actual.regions[0].targetPixels++;assert.throws(()=>A.visualDecision(v(60),altered),/membership changed/);
const trial={...parent,id:'trial',parentId:parent.id,revisionKind:'portfolio-access-repair',placements:base,bodyModules:[],moduleCount:0,bodyPartIds:[],removedModules:[panel.id],replacementModules:[],hullScore:hull(base,[]),accessRepair:{roots:[panel.id],sourceCoreHash:cut.sourceCoreHash,footprintHash:cut.footprintHash,witness:[],mode:'simplified',access:gain}},
 choose=(d,e=ev(d,59.8),m=metrics(d,59.8))=>A.choose(ref,ctx,parent,ev(parent,60),[d],[e],metrics(parent,60),[m]);
const result=choose(trial);assert.equal(result.improved,parent.hullScore-trial.hullScore<=A.policy.maxHullLoss+1e-7);assert.equal(result.selectedReport.physicalFitCertified,false);
// A larger fixed synthetic target makes the same small, validated cut a
// deliberately bounded visual/hull tradeoff; exercise real promotion too.
const largeCtx={...ctx,target:{...target,dimensions:{lengthStuds:64,widthStuds:48,heightStuds:32},grid:{lo:[0,0,-48],hi:[128,64,48],n:[128,64,96],cells:new Uint8Array(128*64*96).fill(1)},surface:50000}};
const scoreLarge=(ps,modules)=>Body.hullScore(Body.verifyMounted(largeCtx.target,largeCtx.base,{placements:ps,modules},verify).review),largeParent={...parent,hullScore:scoreLarge(locked,[panel])},largeTrial={...trial,hullScore:scoreLarge(base,[])};
const promoted=A.choose(ref,largeCtx,largeParent,ev(largeParent,60),[largeTrial],[ev(largeTrial,59.8)],metrics(largeParent,60),[metrics(largeTrial,59.8)]);
assert(promoted.improved&&promoted.preferredId===largeTrial.id&&promoted.selectedReport.stats.residualParts===0);

assert(!choose(trial,ev(trial,59.69)).improved);
assert.throws(()=>choose(trial,{...ev(trial,59.8),geometryBasis:'source-only'}),/independently rendered/);
const tampered={...trial,accessRepair:{...trial.accessRepair,footprintHash:'tampered'}};assert.throws(()=>choose(tampered),/footprint/);
const falseRelease={...trial,accessRepair:{...trial.accessRepair,access:{...gain,gain:4}}};assert.throws(()=>choose(falseRelease),/reduction evidence/);
assert.throws(()=>choose(trial,ev(trial,59.8),{...metrics(trial,59.8),objHash:'different'}),/independently rendered/);
console.log('PASS actual connected trapped coupon, dependency-closed cut, five→zero nominal residual with retained releases, real replacement atlas, independent dual-view and exact footprint/access evidence, no physical certification.');

const assert=require('node:assert/strict'),Cont=require('./scripts/cad-continuity.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),N=require('./car-nine-view-evaluation'),fixture=require('./car-mechanical-fixture.cjs'),{syntheticPrepared}=require('./scripts/cad-feedback-benchmark.cjs'),Body=require('./car-coordinated-body'),C=require('./connections'),B=require('./cad-bridge'),Review=require('./scripts/cad-package-portfolio.cjs');
let before,after,id;
for(const frontEnd of ['left','right']){
 const {pack,plan}=fixture({type:'hatchback',frontEnd}),target=pack.target,prepared=F.unpack(F.pack(syntheticPrepared(target))),metric=Cont.prepare(prepared,plan),reference=prepared.registered.map(r=>({mask:new Uint8Array(r.mask),clipped:false})),empty=reference.map(r=>({mask:new Uint8Array(r.mask.length),clipped:false})),visual=(s,n=s)=>({sourceMasks:s,nominalMasks:n});
 const m=metric.manifest.find(x=>x.tracks.length);id=m.id;
 before=metric.assess(visual(empty));after=metric.assess(visual(reference));
 assert(Cont.decision(before,after,[id]).ok);
 assert(!Cont.decision(before,metric.assess(visual(reference,empty)),[id]).ok);
 const half=reference.map((r,i)=>{const f=prepared.frames[i],mask=new Uint8Array(r.mask);for(let j=0;j<mask.length;j++){const x=(j%N.WIDTH+.5-f.ox)/(f.scale*f.u[0]),u=frontEnd==='left'?x:target.dimensions.lengthStuds-x;if(u>=m.center)mask[j]=0;}return {mask,clipped:false};});
 assert(!Cont.decision(before,metric.assess(visual(half)),[id]).ok);
 const clipped=structuredClone(reference);clipped[prepared.frames.findIndex(f=>f.pose.id===m.tracks[0].view)].clipped=true;
 assert(!Cont.decision(before,metric.assess(visual(clipped,reference)),[id]).ok);
 const modified=structuredClone(after);modified.windows.find(w=>w.id===id).source.tracks[0].bins[0].target++;
 assert.throws(()=>Cont.decision(before,modified,[id]),/bin or coverage/);
 const viewIndex=prepared.frames.findIndex(f=>f.pose.id===m.tracks[0].view),oldOne=empty.map((r,i)=>i===viewIndex?reference[i]:r),newOthers=reference.map((r,i)=>i===viewIndex?empty[i]:r);
 const imbalance=Cont.decision(metric.assess(visual(oldOne)),metric.assess(visual(newOthers)),[id]);
 assert(!imbalance.ok&&imbalance.reasons.some(r=>r.includes('Individual silhouette track lost')));
 const demand=metric.demand(target,visual(empty));assert(demand.report.targets.length>0);
 assert.deepEqual(metric.demand(target,visual(empty)).report,demand.report);
 for(const t of demand.report.targets)assert([0,1].every(h=>t.stations.some(s=>s.half===h&&s.position[2]>0&&(h===0?(frontEnd==='left'?s.position[0]:target.dimensions.lengthStuds-s.position[0])<t.center:(frontEnd==='left'?s.position[0]:target.dimensions.lengthStuds-s.position[0])>=t.center))));
 assert.equal(Cont.prepare(F.unpack(F.pack(prepared)),plan).specHash,metric.specHash);
 console.log('PASS',frontEnd,'fixed longitudinal windows, real half-coverage, source/nominal, clipped/modified evidence, stable reference and mirrored demand.');
}
const dims={lengthStuds:28,widthStuds:24,heightStuds:16},target={frontEnd:'left',dimensions:dims,grid:{lo:[0,0,-24],hi:[56,32,24],n:[56,32,48],cells:new Uint8Array(56*32*48).fill(1)}},pkg={zones:[],wheelReservations:[]},
 raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),
 connected=[],window={id,center:12,stations:[{id:'lead',position:[10,8,5.5],half:0},{id:'trail',position:[14,8,5.5],half:1}]},mapped=id=>['32523','32316','32524','2780'].includes(id),stats=()=>({atlasPoses:0,proposals:0,screenRejected:0,cleared:0});
for(let i=0;i<=9;i++){connected.push(raw('base-'+i,'32524',[9,8,i-4.5]));if(i)connected.push(raw('join-'+i,'2780',[10+i%2,8,i-5]));}
assert(C.validateAssembly(connected).ok);
const atlas=(parts,id,pack=pkg,allow=mapped)=>Body.continuityAtlas(target,pack,parts.map(C.place),C.validateAssembly(parts),window,[1,1],allow,stats(),id);
const first=atlas(connected,'first');assert(first.length>0);assert.deepEqual(first,atlas(connected,'first'));assert(!atlas(connected,'restricted',pkg,id=>id==='32524').length);
assert(!atlas(connected,'reserved',{...pkg,zones:[{status:'reserved',box:{min:[0,0,-12],max:[28,16,12]}}]}).length);
let selected;
for(const q of first.slice(0,15)){const parts=[...connected,...q.m.added],second=atlas(parts,'second'),t=second.find(z=>Body.continuityWitness([q.m,z.m],window).length&&C.validateAssembly([...parts,...z.m.added]).ok);if(t){selected=[q.m,t.m];break;}}
assert(selected);const witness=Body.continuityWitness(selected,window);assert(witness.length>=2);assert(!Body.continuityWitness([selected[0]],window).length);assert(!Body.continuityWitness(selected,window,[selected[1].id]).length);assert(!Body.continuityWitness(selected,{...window,stations:window.stations.map(s=>({...s,position:[100,100,100]}))}).length);
const placements=[...connected,...selected.flatMap(m=>m.added)];assert(C.validateAssembly(placements).ok);assert(B.verifyRoundTrip(placements).unchanged);
const nominalTarget={...target,schema:'technic-vehicle-target-v1',surface:10000,constraints:{side:()=>true,overhead:()=>true,end:()=>true},evidence:{overhead:{constrained:true},end:{constrained:true}}},
 baseRecord={placements:connected},verify=raws=>{const validation=C.validateAssembly(raws);return {ok:validation.ok,validation,bom:C.billOfMaterials(raws)};},ctx={target:nominalTarget,reserved:pkg,base:baseRecord,verify},
 score=(placements,modules)=>Body.hullScore(Body.verifyMounted(nominalTarget,baseRecord,{placements,modules},verify).review),base={id:'base',frontEnd:'left',ground:0,placements:connected,hullScore:score(connected,[])},
 parent={...base,id:'parent',familyId:'f',moduleCount:0,bodyModules:[],physicalFitCertified:false},family={id:'f',designs:[base]},
 trial={...parent,id:'trial',parentId:'parent',revisionKind:'portfolio-continuity',placements,bodyModules:selected,moduleCount:selected.length,removedModules:[],replacementModules:selected.map(m=>m.id),hullScore:score(placements,selected),continuity:{targetId:id,repairHash:"test-plan",witness},bodyPartIds:[...new Set(selected.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort()},
 ref={frontEnd:'left'},features={specHash:'unit-test'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),
 feat=score=>({specHash:features.specHash,regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),
 ev=(q,score)=>({id:q.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(q)),geometryBasis:'leocad-worker-verified',objHash:'fixture-hash-'+q.id,parts:q.placements.length,actual:sum(score),nominal:sum(score),features:{actual:feat(score),nominal:feat(score)}}),
 arch=(front,rear)=>({specHash:'fixture',sectors:[['front-arch-crown',front],['rear-arch-crown',rear]].map(([id,iou])=>({id,source:{iou,target:100,views:[{id:'left',target:100,iou}]},nominal:{iou,target:100,views:[{id:'left',target:100,iou}]}}))}),
 afterEvidence=(front,rear,afterContinuity=after)=>[{id:trial.id,objHash:ev(trial,50).objHash,basis:'verified-leocad-fixed-continuity-arch-and-nominal',report:{arch:arch(front,rear),continuity:afterContinuity}}],
 choose=(d,r,a)=>Review.chooseContinuity(ref,family,parent,ev(parent,40),[d],[r],features,{arch:arch(40,40),continuity:before},a,{report:{schema:"technic-continuity-demand-v1",repairHash:"test-plan",targets:[window]}},ctx);

const browser=require('./car-browser-portfolio'),focusPlan={report:{schema:'technic-continuity-demand-v1',repairHash:'test-plan',targets:[window]}};
browser.verifyContinuityIdentity(parent,trial,family,focusPlan);
assert.throws(()=>browser.verifyContinuityIdentity(parent,{...trial,continuity:{...trial.continuity,witness:[]}},family,focusPlan),/distinct freshly mounted witnesses/);
assert.throws(()=>browser.verifyContinuityIdentity(parent,{...trial,replacementModules:[]},family,focusPlan),/membership/);
assert.throws(()=>browser.verifyContinuityIdentity(parent,{...trial,continuity:{...trial.continuity,repairHash:'other'}},family,focusPlan),/identity/);
assert(choose(trial,ev(trial,50),afterEvidence(40,40)).improved);
assert(!choose(trial,ev(trial,50),afterEvidence(40,40,before)).improved);
assert(!choose(trial,ev(trial,50),afterEvidence(40,39)).improved);
assert.throws(()=>choose(trial,{...ev(trial,50),geometryBasis:'checked-ldraw-source-not-leocad'},afterEvidence(40,40)),/Mismatched revision/);
const changed={...trial,continuity:{...trial.continuity,witness:[]}};
assert.throws(()=>choose(changed,ev(changed,50),afterEvidence(40,40)),/footprint witness changed/);
const bad={...trial,bodyPartIds:[]};assert.throws(()=>choose(bad,ev(bad,50),afterEvidence(40,40)),/inventory changed/);

console.log('PASS exact composed mirrored atlas, fresh distinct module witnesses, real assembly and independent acceptance.');

const assert=require('node:assert/strict'),Body=require('./car-coordinated-body'),C=require('./connections'),B=require('./cad-bridge'),Arch=require('./scripts/cad-wheel-arch.cjs'),Review=require('./scripts/cad-package-portfolio.cjs'),F=require('./scripts/cad-fixed-frame.cjs');
const dims={lengthStuds:28,widthStuds:24,heightStuds:16},target={frontEnd:'left',dimensions:dims,grid:{lo:[0,0,-24],hi:[56,32,24],n:[56,32,48],cells:new Uint8Array(56*32*48).fill(1)}},pkg={zones:[],wheelReservations:[-1,1].map(s=>({id:'installed-'+s,radial:{center:[12,3,s*6],axis:[0,0,1],radius:3,innerRadius:0},box:{min:[9,0,s*6-1.5],max:[15,6,s*6+1.5]}}))};
const arc=Body.installedArcs(target,pkg)[0],stations=[{position:[9,6.5,5.5]},{position:[12,7,5.5]},{position:[15,6.5,5.5]}],mapped=id=>['32523','32316','32524','32140','2780'].includes(id),
 raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),
 hosts=[-1,1].map(s=>raw('host-'+s,'32524',[9,7,s*4.5])),stats=()=>({atlasPoses:0,proposals:0,screenRejected:0,cleared:0}),
 atlas=(seed,id,pack=pkg,allow=mapped)=>Body.segmentMountAtlas(target,pack,seed.map(C.place),C.validateAssembly(seed),arc,stations,allow,stats(),id);
assert.equal(Body.arcSector(arc,[12,7,6]),'crown');assert.equal(Body.arcSector(arc,[8,5,6]),'leading');assert.equal(Body.arcSector(arc,[16,5,6]),'trailing');
assert.equal(Body.arcSector({...arc,frontSign:-1},[8,5,6]),'trailing');
assert.equal(Body.arcSector(arc,[12,5,6]),null);assert.equal(Body.arcSector(arc,[12,7,0]),null);assert.equal(Body.arcSector(arc,[12,0,6]),null);
assert.equal(Body.installedArcs(target,{...pkg,wheelReservations:pkg.wheelReservations.map(w=>({...w,id:'reference-'+w.id}))}).length,0);
const first=atlas(hosts,'first');assert(first.length>0);assert.deepEqual(atlas(hosts,'first'),first);
assert(!atlas(hosts.slice(0,1),'absent').length);
assert(!atlas(hosts,'restricted',pkg,id=>id==='32524').length);
assert(!atlas(hosts,'reserved',{...pkg,zones:[{status:'reserved',box:{min:[0,0,-12],max:[28,16,12]}}]}).length);
let pair;
for(const q of first.slice(0,8)){
 const parts=[...hosts,...q.m.added],two=atlas(parts,'second');
 const t=two.find(z=>Body.segmentedArchEvidence([q.m,z.m],[arc]).length&&C.validateAssembly([...parts,...z.m.added]).issues.every(e=>e.code==='DISCONNECTED'));
 if(t){pair=[q.m,t.m];break;}
}
assert(pair);const out=[...hosts,...pair.flatMap(m=>m.added)],v=C.validateAssembly(out),e=Body.segmentedArchEvidence(pair,[arc]);
assert.equal(v.components.length,C.validateAssembly(hosts).components.length);assert(B.verifyRoundTrip(out).unchanged);
assert(e.length===1&&e[0].segments.length===2&&e[0].sectors.includes('crown')&&e[0].sectors.length>=2);
assert(!Body.segmentedArchEvidence([pair[0]],[arc]).length);
assert(!Body.segmentedArchEvidence(pair,[arc],[]).length);
assert.deepEqual(Body.segmentedArchEvidence(pair,[arc],[pair[1].id])[0].newModuleIds,[pair[1].id]);
assert(!Body.segmentedArchEvidence(pair,[{...arc,center:[100,3,6],axle:100}]).length);
assert(!Body.segmentWitness({...pair[0],kind:'bridge'},[arc]).length);
assert(!Body.segmentWitness({...pair[0],added:pair[0].added.map(p=>({...p,position:p.position.map((v,i)=>i===1?v+100:v)}))},[arc]).length);
for(const m of pair)for(const contact of m.expected){const mates=v.mates.filter(x=>x.shaft===contact.pin);assert(mates.length===2&&mates.some(x=>x.host===contact.host&&x.port===contact.hostPort)&&mates.some(x=>x.host===contact.component&&x.port===contact.componentPort));}
console.log('PASS installed axle role/sector coordinates, compact source-mapped exact mirrored atlas, occupied/reserved/missing anchors, real composed two-module footprint, fresh/retained evidence, native round trip and no cabin/remote false arch.');
// Complete connected calibration for the real independent chooser; the
// visual metrics are deterministic test fixtures, not physical or CAD results.
const connected=[];
for(let i=0;i<=9;i++){connected.push(raw('base-'+i,'32524',[9,7,i-4.5]));if(i)connected.push(raw('join-'+i,'2780',[10+i%2,7,i-5]));}
assert(C.validateAssembly(connected).ok);
const firstConnected=atlas(connected,'connected-first');let selected;
for(const q of firstConnected.slice(0,12)){
 const ps=[...connected,...q.m.added],second=atlas(ps,'connected-second');
 const t=second.find(z=>Body.segmentedArchEvidence([q.m,z.m],[arc]).length&&C.validateAssembly([...ps,...z.m.added]).ok);
 if(t){selected=[q.m,t.m];break;}
}
assert(selected);
const nominalTarget={...target,schema:'technic-vehicle-target-v1',surface:10000,constraints:{side:()=>true,overhead:()=>true,end:()=>true},evidence:{overhead:{constrained:true},end:{constrained:true}}},
 baseRecord={placements:connected},verify=raws=>{const validation=C.validateAssembly(raws);return {ok:validation.ok,validation,bom:C.billOfMaterials(raws)};},placements=[...connected,...selected.flatMap(m=>m.added)],ctx={target:nominalTarget,reserved:pkg,base:baseRecord,verify},
 score=(placements,modules)=>Body.hullScore(Body.verifyMounted(nominalTarget,baseRecord,{placements,modules},verify).review),base={id:'base',frontEnd:'left',ground:0,placements:connected,hullScore:score(connected,[])},
 parent={...base,id:'parent',familyId:'f',moduleCount:0,bodyModules:[],physicalFitCertified:false},family={id:'f',designs:[base]},witness=Body.segmentedArchEvidence(selected,[arc]),
 trial={...parent,id:'trial',parentId:'parent',revisionKind:'portfolio-segmented-arch',placements,bodyModules:selected,moduleCount:selected.length,removedModules:[],replacementModules:selected.map(m=>m.id),hullScore:score(placements,selected),archSegments:{repairHash:'test-plan',targetId:'front-arch-crown',evidence:witness}},
 focusPlan={report:{schema:'technic-arch-segment-demand-v1',repairHash:'test-plan',targets:[{id:'front-arch-crown',role:'front'},{id:'rear-arch-crown',role:'rear'}]}},
 ref={frontEnd:'left'},features={specHash:'unit-test'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),
 feat=score=>({specHash:features.specHash,regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),
 ev=(q,score)=>({id:q.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(q)),geometryBasis:'leocad-worker-verified',objHash:'fixture-hash-'+q.id,parts:q.placements.length,actual:sum(score),nominal:sum(score),features:{actual:feat(score),nominal:feat(score)}}),
 arch=(front,rear)=>({specHash:'fixture',sectors:[['front-arch-crown',front],['rear-arch-crown',rear]].map(([id,iou])=>({id,source:{iou,target:100,views:[{id:'left',target:100,iou}]},nominal:{iou,target:100,views:[{id:'left',target:100,iou}]}}))}),
 after=(front,rear)=>[{id:trial.id,objHash:ev(trial,50).objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch(front,rear)}],
 choose=(d,r,a)=>Review.chooseSegmentedArches(ref,family,parent,ev(parent,40),[d],[r],features,arch(40,40),a,focusPlan,ctx);
assert(choose(trial,ev(trial,50),after(41,40)).improved);
assert(!choose(trial,ev(trial,50),after(40,41)).improved);
assert(!choose(trial,ev(trial,50),after(41,39)).improved);
assert.throws(()=>choose(trial,{...ev(trial,50),geometryBasis:'checked-ldraw-source-not-leocad'},after(41,40)),/Mismatched revision/);
const modified={...trial,archSegments:{...trial.archSegments,evidence:[]}};
assert.throws(()=>choose(modified,ev(modified,50),after(41,40)),/footprint witness changed/);
console.log('PASS independently rederived connected assembly, exact module witness and fixed target evidence; no source-only or off-target promotion.');

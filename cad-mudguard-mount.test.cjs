const assert=require('node:assert/strict'),Body=require('./car-coordinated-body'),C=require('./connections'),B=require('./cad-bridge'),P=require('./car-packaging'),Review=require('./scripts/cad-package-portfolio.cjs');
const target={frontEnd:'left',dimensions:{lengthStuds:28,widthStuds:24,heightStuds:16},grid:{lo:[0,0,-24],hi:[56,32,24],n:[56,32,48],cells:new Uint8Array(56*32*48).fill(1)}},pkg={zones:[],wheelReservations:[-1,1].map(s=>({id:'installed-'+s,radial:{center:[12,3,s*6],axis:[0,0,1],radius:3,innerRadius:0},box:{min:[9,0,s*6-1.5],max:[15,6,s*6+1.5]}}))};
// Thin quarter-stud column contains no centre: legacy behaviour remains,
// while the new fallback checks real occupied intersecting voxels.
const thin={min:[4,4,4],max:[4.5,4.5,4.25]};
assert.equal(P.hullBox(target,thin).inside,false);assert.equal(P.hullBox(target,thin,true).inside,true);
const empty={...target,grid:{...target.grid,cells:target.grid.cells.slice()}};
empty.grid.cells[(8*32+8)*48+32]=0;
assert.equal(P.hullBox(empty,thin,true).inside,false);
assert.equal(P.hullBox(target,{min:[4,4,12],max:[4.5,4.5,12.25]},true).inside,false);
const only=id=>['42531','2780'].includes(id),plan=Body.mudguardPoses(target,pkg,only),pose=plan.poses[0];
assert(plan.rows.length===1&&plan.rows[0].clear>0&&plan.rows[0].rejected.wheel>0&&plan.rows[0].rejected.hull===0);
assert.deepEqual(Body.mudguardPoses(target,pkg,only),plan);
assert.deepEqual(pose.skins[0].position,[12,5,7.5]);assert.equal(pose.contacts.length,4);
assert(pose.contacts.every(q=>q.center[2]*q.side>0));
assert(!Body.mudguardPoses(target,{...pkg,wheelReservations:[]},only).poses.length);
assert(!Body.mudguardPoses(target,pkg,id=>id==='42531').poses.length);
assert(!Body.mudguardPoses(target,{...pkg,zones:[{status:'reserved',box:{min:[0,0,-12],max:[28,16,12]}}]},only).poses.length);
assert(Body.mudguardPoses({...target,grid:{...target.grid,cells:new Uint8Array(target.grid.cells.length)}},pkg,only).rows.every(r=>r.clear===0&&r.rejected.hull===r.tested));
const hosts=z=>[-1,1].map(s=>({id:'host-'+s,part:'32524',position:[9,7,z*s],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}));
const mapped=id=>['32524','42531','2780'].includes(id);
for(const z of [5.5,4.5]){
 const seed=hosts(z),v=C.validateAssembly(seed),direct=Body.mudguardModule(pose,seed.map(C.place),v,'direct');
 assert.equal(!!direct,z===5.5);
 const rows=Body.mudguardMountCoupons(target,pkg,pose,seed,mapped);assert.equal(rows.length,1);
 const row=rows[0];assert.equal(row.modules.length,z===5.5?1:2);assert.equal(row.physicalFitCertified,false);
 assert.deepEqual(row.placements.slice(0,seed.length),seed);
 assert.equal(row.modules.at(-1).partId,'42531');assert.equal(row.modules.at(-1).expected.length,4);
 assert(B.verifyRoundTrip(row.placements).unchanged);
 const a=C.validateAssembly(row.placements);assert(a.issues.every(q=>q.code==='DISCONNECTED'));
 assert.equal(a.components.length,v.components.length);
 for(const e of row.modules.flatMap(m=>m.expected)){
   const mates=a.mates.filter(q=>q.shaft===e.pin);assert.equal(mates.length,2);
   assert(mates.some(q=>q.host===e.host&&q.port===e.hostPort)&&mates.some(q=>q.host===e.component&&q.port===e.componentPort));
 }
 assert(!Body.mudguardMountCoupons(target,pkg,pose,seed.slice(0,1),mapped).length);
}
const used=hosts(5.5),validation=C.validateAssembly(used);validation.mates.push({host:'host-1',port:0});
assert(!Body.mudguardModule(pose,used.map(C.place),validation,'used'));
const arch=(front,rear)=>({specHash:'fixture',sectors:[['front-arch-crown',front],['rear-arch-crown',rear]].map(([id,iou])=>({id,source:{iou,target:100,views:[{id:'left',target:100,iou}]},nominal:{iou,target:100,views:[{id:'left',target:100,iou}]}}))});
assert(Review.mudguardArchDecision(arch(40,40),arch(41,40),'front').ok);
assert(!Review.mudguardArchDecision(arch(40,40),arch(41,40),'rear').ok);
assert(!Review.mudguardArchDecision(arch(40,40),arch(41,39),'front').ok);
assert(!Review.mudguardArchDecision(arch(40,40),arch(40.1,40),'front').ok);
assert.throws(()=>Review.mudguardArchDecision(arch(40,40),arch(41,40),'roof'),/Invalid mounted axle/);
console.log('PASS conservative thin-column hull fallback, exact upright poses, wheel/bay/missing-voxel rejection, four real direct mates, inverse two-pin support adapters, occupied-port and reflection rejection, native round trip and fixed axle visual gates.');
// Full-assembly chooser: a connected original host stack allows a genuine
// mirrored mounting. Scores here are fabricated *test fixtures*, not CAD evidence.
const F=require('./scripts/cad-fixed-frame.cjs'),stack=[],raw=(id,part,position)=>({id,part,position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
for(let i=0;i<=11;i++){
 stack.push(raw('base-'+i,'32524',[9,7,i-5.5]));
 if(i)stack.push(raw('join-'+i,'2780',[10+i%2,7,i-6]));
}
assert(C.validateAssembly(stack).ok);
const m=Body.mudguardModule(pose,stack.map(C.place),C.validateAssembly(stack),'fresh');
assert(m&&C.validateAssembly([...stack,...m.added]).ok);
const base={id:'base',frontEnd:'left',ground:0,placements:stack,hullScore:1},parent={...base,id:'parent',familyId:'f',moduleCount:0,bodyModules:[],physicalFitCertified:false},
 family={id:'f',config:{axles:[12,24]},designs:[base]},trial={...parent,id:'trial',parentId:parent.id,revisionKind:'portfolio-axle-mudguard',placements:[...stack,...m.added],bodyModules:[m],moduleCount:1,removedModules:[],replacementModules:[m.id],mudguard:{part:'42531',role:'front',axle:12,position:pose.skins[0].position,moduleId:m.id},hullScore:2};
const ref={frontEnd:'left'},features={specHash:'unit-test'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),
 feat=score=>({specHash:features.specHash,regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),
 ev=(q,score)=>({id:q.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(q)),geometryBasis:'leocad-worker-verified',objHash:'fixture-hash-'+q.id,parts:q.placements.length,actual:sum(score),nominal:sum(score),features:{actual:feat(score),nominal:feat(score)}}),
 after=(front,rear)=>[{id:trial.id,objHash:ev(trial,50).objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch(front,rear)}],
 choose=(ds,rs,reports)=>Review.chooseMudguards(ref,family,parent,ev(parent,40),ds,rs,features,arch(40,40),reports);
assert(choose([trial],[ev(trial,50)],after(41,40)).improved);
assert(!choose([trial],[ev(trial,50)],after(40,41)).improved);
assert(!choose([trial],[ev(trial,50)],after(41,39)).improved);
assert.throws(()=>choose([trial],[{...ev(trial,50),geometryBasis:'checked-ldraw-source-not-leocad'}],after(41,40)),/Mismatched revision/);
const wrong={...trial,mudguard:{...trial.mudguard,role:'rear'}};
assert.throws(()=>choose([wrong],[ev(wrong,50)],after(41,40)),/axle identity/);
console.log('PASS complete connected fixture, independent membership/axis evidence, actual and nominal target gain, wrong-axle and source-only withholding.');

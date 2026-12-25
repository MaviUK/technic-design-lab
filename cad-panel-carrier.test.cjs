const assert=require('node:assert/strict'),Body=require('./car-coordinated-body'),C=require('./connections'),B=require('./cad-bridge'),P=require('./parts'),R=require('./cad-native-parts'),I=require('./car-part-portfolio'),Source=require('./scripts/cad-handed-source.cjs'),Review=require('./scripts/cad-package-portfolio.cjs'),F=require('./scripts/cad-fixed-frame.cjs');
const dims={lengthStuds:28,widthStuds:24,heightStuds:16},target={frontEnd:'left',dimensions:dims,grid:{lo:[0,0,-24],hi:[56,32,24],n:[56,32,48],cells:new Uint8Array(56*32*48).fill(1)}},pkg={zones:[],wheelReservations:[]},
raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),hosts=[-1,1].map(s=>raw('host-'+s,'32524',[9,8,s*4.5]));

const stations=[{position:[10,9,6.5]},{position:[15,9,6.5]},{position:[18,9,6.5]}],can=id=>['2780','41239','32278','4527','5426','67142','68196'].includes(id);
assert(!Body.handedMirrorCoupons(hosts,target,can).length,'direct long panel should be absent');
const result=Body.carrierSkinCoupons(target,pkg,hosts,stations,can);
assert(result.results.length>0);assert(result.stats.panelPoses>0&&result.stats.carrierOffers>0&&result.stats.supportClear>0);
assert(result.results.length<=Body.panelCarrierPolicy.maxMounts);
assert.deepEqual(Body.carrierSkinCoupons(target,pkg,hosts,stations,can),result);
const compact=Body.carrierSkinCoupons(target,pkg,hosts,stations,id=>['2780','32523','32316','32524','2438','2442','61071','61070'].includes(id));
assert(compact.results.length>0&&compact.results.every(q=>q.witness.spanStuds===2));
assert(result.results.every(q=>q.witness.spanStuds===12));
assert(!Body.carrierSkinCoupons(target,pkg,hosts.slice(0,1),stations,can).results.length);
assert(!Body.carrierSkinCoupons(target,pkg,hosts,stations,id=>id!=='2780'&&can(id)).results.length);
assert(!Body.carrierSkinCoupons(target,pkg,hosts,stations,id=>['2780','41239','4527'].includes(id)).results.length);
assert(!Body.carrierSkinCoupons(target,pkg,hosts,stations,id=>!['41239','32278'].includes(id)&&can(id)).results.length);
assert(!Body.carrierSkinCoupons(target,{...pkg,zones:[{status:'reserved',box:{min:[0,0,-12],max:[28,16,12]}}]},hosts,stations,can).results.length);
for(const q of result.results){
 assert(B.verifyRoundTrip(q.placements).unchanged);
 const v=C.validateAssembly(q.placements);assert(v.issues.every(e=>e.code==='DISCONNECTED'));assert.equal(v.components.length,2);
 assert.deepEqual(Body.carrierSkinWitness(q.modules),[q.witness]);
 assert(q.witness.seats.length>=2&&q.witness.supportModuleIds.length>=1);
 for(const e of q.witness.seats)assert(v.mates.some(m=>m.shaft===e.pin&&m.host===e.host&&m.port===e.hostPort)&&v.mates.some(m=>m.shaft===e.pin&&m.host===e.component&&m.port===e.componentPort));
}
const connected=[];for(let i=0;i<=9;i++){connected.push(raw('base-'+i,'32524',[9,8,i-4.5]));if(i)connected.push(raw('join-'+i,'2780',[10+i%2,8,i-5]));}
assert(C.validateAssembly(connected).ok);

const connectedRecipes=Body.carrierSkinCoupons(target,pkg,connected,stations,can),chosen=connectedRecipes.results.find(x=>x.witness.seats.length===4),selected=chosen.modules;
assert(C.validateAssembly(chosen.placements).ok);
assert.deepEqual(Body.carrierSkinWitness(selected,[selected.at(-1).id]),[]);
const nominalTarget={...target,schema:'technic-vehicle-target-v1',surface:10000,constraints:{side:()=>true,overhead:()=>true,end:()=>true},evidence:{overhead:{constrained:true},end:{constrained:true}}},
 baseRecord={placements:connected},verify=raws=>{const validation=C.validateAssembly(raws);return {ok:validation.ok,validation,bom:C.billOfMaterials(raws)};},placements=[...connected,...selected.flatMap(m=>m.added)],ctx={target:nominalTarget,reserved:pkg,base:baseRecord,verify},
 score=(placements,modules)=>Body.hullScore(Body.verifyMounted(nominalTarget,baseRecord,{placements,modules},verify).review),base={id:'base',frontEnd:'left',ground:0,placements:connected,hullScore:score(connected,[])},
 parent={...base,id:'parent',familyId:'f',moduleCount:0,bodyModules:[],physicalFitCertified:false},family={id:'f',designs:[base]},
 trial={...parent,id:'trial',parentId:'parent',revisionKind:'portfolio-panel-carrier',placements,bodyModules:selected,moduleCount:selected.length,removedModules:[],replacementModules:selected.map(m=>m.id),hullScore:score(placements,selected),carrier:chosen.witness,bodyPartIds:[...new Set(selected.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort()},
 ref={frontEnd:'left'},features={specHash:'unit-test'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),
 feat=score=>({specHash:features.specHash,regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),
 ev=(q,score)=>({id:q.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(q)),geometryBasis:'leocad-worker-verified',objHash:'fixture-hash-'+q.id,parts:q.placements.length,actual:sum(score),nominal:sum(score),features:{actual:feat(score),nominal:feat(score)}}),
 arch=(front,rear)=>({specHash:'fixture',sectors:[['front-arch-crown',front],['rear-arch-crown',rear]].map(([id,iou])=>({id,source:{iou,target:100,views:[{id:'left',target:100,iou}]},nominal:{iou,target:100,views:[{id:'left',target:100,iou}]}}))}),
 after=(front,rear)=>[{id:trial.id,objHash:ev(trial,50).objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch(front,rear)}],
 choose=(d,r,a)=>Review.choosePanelCarriers(ref,family,parent,ev(parent,40),[d],[r],features,arch(40,40),a,ctx);

assert(choose(trial,ev(trial,50),after(40,40)).improved);
assert(!choose(trial,ev(trial,50),after(40,39)).improved);
assert.throws(()=>choose(trial,{...ev(trial,50),geometryBasis:'checked-ldraw-source-not-leocad'},after(40,40)),/Mismatched revision/);
const changed={...trial,carrier:{...trial.carrier,seats:[]}};
assert.throws(()=>choose(changed,ev(changed,50),after(40,40)),/seat witness changed/);
const bad={...trial,bodyPartIds:[]};assert.throws(()=>choose(bad,ev(bad,50),after(40,40)),/inventory changed/);
console.log('PASS exact inverse long- and compact-panel carrier atlas, missing direct span, real two-pin supports, deterministic bounded recipes, blocked/missing hosts/parts, native round trip, independently rederived mirrored carrier-seat witness and external gate.');

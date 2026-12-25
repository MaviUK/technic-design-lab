const assert=require('node:assert/strict'),Body=require('./car-coordinated-body'),C=require('./connections'),B=require('./cad-bridge'),P=require('./parts'),R=require('./cad-native-parts'),I=require('./car-part-portfolio'),Source=require('./scripts/cad-handed-source.cjs'),Review=require('./scripts/cad-package-portfolio.cjs'),F=require('./scripts/cad-fixed-frame.cjs');
const ids=Source.pairs.flatMap(q=>[q.left,q.right]).sort();
assert.deepEqual(I.find('cad-handed-skin-v127').map(q=>q.id).sort(),ids);
for(const q of Source.pairs)for(const [id,mate] of [[q.left,q.right],[q.right,q.left]]){
 const def=P.byId[id];assert.equal(def.cadHandedMate,mate);assert.equal(P.byId[mate].cadHandedMate,id);assert(R.parts[id]);assert.equal(I.describe(id).mirrorMate,mate);
 assert(!I.find('cad-skin-v124').some(e=>e.id===id)&&!I.find('body-support').some(e=>e.id===id));
 for(const pose of I.orientations)assert(B.verifyRoundTrip([{id,part:id,position:[0,0,0],...pose}]).unchanged);
}
assert.deepEqual(Source.pairedRows([[0,0,1,0,2]],[[0,0,1,-3,1]]),[[[0,0,1,-1,3]],[[0,0,1,-3,1]]]);
const dims={lengthStuds:28,widthStuds:24,heightStuds:16},target={frontEnd:'left',dimensions:dims,grid:{lo:[0,0,-24],hi:[56,32,24],n:[56,32,48],cells:new Uint8Array(56*32*48).fill(1)}},pkg={zones:[],wheelReservations:[]},
raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),hosts=[-1,1].map(s=>raw('host-'+s,'32524',[3,8,s*4.5]));
// The 7L beam fixture can host only short panels unless there are further
// anchor stations; use the actual 13L beam for the wide tapers.
const wide=hosts.map(h=>({...h,part:'41239'})),coupons=Body.handedMirrorCoupons(wide,target);
assert.equal(coupons.length,4);
assert.deepEqual(Body.handedMirrorCoupons(wide,target),coupons);
assert(!Body.handedMirrorCoupons(wide,target,id=>id==='2438'||id==='2780').length);
assert(!Body.handedMirrorCoupons(wide.slice(0,1),target).length);
for(const q of coupons){const m=q.module,v=C.validateAssembly(q.placements);
 assert.equal(m.expected.length,4);assert.equal(P.byId[m.partId].cadHandedMate,m.mirrorPartId);
 assert.equal(v.components.length,2);assert(v.issues.every(e=>e.code==='DISCONNECTED'));assert(B.verifyRoundTrip(q.placements).unchanged);
 for(const contact of m.expected){const mates=v.mates.filter(x=>x.shaft===contact.pin);assert(mates.length===2&&mates.some(x=>x.host===contact.host&&x.port===contact.hostPort)&&mates.some(x=>x.host===contact.component&&x.port===contact.componentPort));}
}
const connected=[];for(let i=0;i<=9;i++){connected.push(raw('base-'+i,'32524',[9,8,i-4.5]));if(i)connected.push(raw('join-'+i,'2780',[10+i%2,8,i-5]));}
assert(C.validateAssembly(connected).ok);const selected=[Body.handedMirrorCoupons(connected,target)[0].module];
const nominalTarget={...target,schema:'technic-vehicle-target-v1',surface:10000,constraints:{side:()=>true,overhead:()=>true,end:()=>true},evidence:{overhead:{constrained:true},end:{constrained:true}}},
 baseRecord={placements:connected},verify=raws=>{const validation=C.validateAssembly(raws);return {ok:validation.ok,validation,bom:C.billOfMaterials(raws)};},placements=[...connected,...selected.flatMap(m=>m.added)],ctx={target:nominalTarget,reserved:pkg,base:baseRecord,verify},
 score=(placements,modules)=>Body.hullScore(Body.verifyMounted(nominalTarget,baseRecord,{placements,modules},verify).review),base={id:'base',frontEnd:'left',ground:0,placements:connected,hullScore:score(connected,[])},
 parent={...base,id:'parent',familyId:'f',moduleCount:0,bodyModules:[],physicalFitCertified:false},family={id:'f',designs:[base]},
 trial={...parent,id:'trial',parentId:'parent',revisionKind:'portfolio-handed-skin',placements,bodyModules:selected,moduleCount:selected.length,removedModules:[],replacementModules:selected.map(m=>m.id),hullScore:score(placements,selected),bodyPartIds:[selected[0].partId,selected[0].mirrorPartId].sort()},
 ref={frontEnd:'left'},features={specHash:'unit-test'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),
 feat=score=>({specHash:features.specHash,regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),
 ev=(q,score)=>({id:q.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(q)),geometryBasis:'leocad-worker-verified',objHash:'fixture-hash-'+q.id,parts:q.placements.length,actual:sum(score),nominal:sum(score),features:{actual:feat(score),nominal:feat(score)}}),
 arch=(front,rear)=>({specHash:'fixture',sectors:[['front-arch-crown',front],['rear-arch-crown',rear]].map(([id,iou])=>({id,source:{iou,target:100,views:[{id:'left',target:100,iou}]},nominal:{iou,target:100,views:[{id:'left',target:100,iou}]}}))}),
 after=(front,rear)=>[{id:trial.id,objHash:ev(trial,50).objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch(front,rear)}],
 choose=(d,r,a)=>Review.chooseHandedSkin(ref,family,parent,ev(parent,40),[d],[r],features,arch(40,40),a,ctx);
assert(choose(trial,ev(trial,50),after(40,40)).improved);
assert(!choose(trial,ev(trial,50),after(40,39)).improved);
assert.throws(()=>choose(trial,{...ev(trial,50),geometryBasis:'checked-ldraw-source-not-leocad'},after(40,40)),/Mismatched revision/);
const modified={...trial,bodyPartIds:[selected[0].partId]};
assert.throws(()=>choose(modified,ev(modified,50),after(40,40)),/inventory changed/);
const wrong={...selected[0],mirrorPartId:selected[0].partId};
assert.throws(()=>choose({...trial,bodyModules:[wrong]},ev(trial,50),after(40,40)),/part identities changed/);
const changed={...selected[0],added:selected[0].added.map((p,i)=>i===1?{...p,part:selected[0].partId}:p)},bad={...trial,bodyModules:[changed],placements:[...connected,...changed.added]};
assert.throws(()=>choose(bad,ev(bad,50),after(40,40)),/part identities changed/);
console.log('PASS eight real moulds, 192 native rigid rotations, four actual mirrored four-pin assemblies, no single-sided fallback, complete connected independent acceptance, arch protection, exact inventory and mate identity; no source-only promotion.');

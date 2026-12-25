const assert=require('node:assert/strict'),P=require('./parts'),C=require('./connections'),I=require('./car-part-portfolio'),B=require('./cad-bridge'),R=require('./cad-native-parts'),A=require('./scripts/cad-wheel-arch.cjs'),Review=require('./scripts/cad-package-portfolio.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),{coupons}=require('./scripts/cad-body-coupons.cjs');
const ids=['32009','32140','32348'];
assert.deepEqual(I.find('cad-body-support-v123').map(e=>e.id).sort(),ids);
for(const id of ids){
 const def=P.byId[id];assert(def.cadPalette==='v123'&&R.parts[id]&&def.ports.every(q=>q.center.every(Number.isInteger)&&q.depth===1));
 assert(!I.find('body-support').some(e=>e.id===id)&&!I.find('cad-body-support').some(e=>e.id===id)&&!I.find('steering').some(e=>e.id===id));
 const parts=coupons().find(c=>c.part===id).placements;assert(B.verifyRoundTrip(parts).unchanged&&C.validateAssembly(parts).ok);
 for(const axis of I.orientations){const placement={id,part:id,position:[0,0,0],...axis};assert(B.verifyRoundTrip([placement]).unchanged);}
}
const parts=coupons().find(c=>c.part==='32140').placements,base={id:'base',frontEnd:'left',ground:0,placements:[parts[1]],hullScore:1},
 parent={...base,id:'parent',familyId:'f',moduleCount:0,bodyModules:[],physicalFitCertified:false},
 family={id:'f',designs:[base]},fresh=[parts[0],...parts.slice(2)],d={...parent,id:'trial',parentId:parent.id,revisionKind:'portfolio-expanded-palette',placements:[...base.placements,...fresh],bodyModules:[{id:'fresh',added:fresh}],moduleCount:1,removedModules:[],hullScore:2};
const reference={frontEnd:'left'},features={specHash:'unit-test'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),feat=score=>({specHash:features.specHash,regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),ev=(q,score)=>({id:q.id,referenceHash:F.hash(JSON.stringify(reference)),designHash:F.hash(JSON.stringify(q)),geometryBasis:'leocad-worker-verified',objHash:'fixture-hash-'+q.id,parts:q.placements.length,actual:sum(score),nominal:sum(score),features:{actual:feat(score),nominal:feat(score)}}),arches=score=>({specHash:'arch-fixture',sectors:[{id:'front-crown',source:{iou:score,target:100,views:[{id:'left',target:100,iou:score}]},nominal:{iou:score,target:100,views:[{id:'left',target:100,iou:score}]}}]}),after=(score)=>[{id:d.id,objHash:ev(d,50).objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arches(score)}];
const choose=(ds,rs,reports)=>Review.choosePalette(reference,family,parent,ev(parent,40),ds,rs,features,arches(40),reports);
assert(choose([d],[ev(d,50)],after(40)).improved);
assert(!choose([d],[ev(d,50)],after(39)).improved);
assert(!choose([],[],[]).improved);
assert.throws(()=>choose([d],[{...ev(d,50),geometryBasis:'checked-ldraw-source-not-leocad'}],after(40)),/Mismatched revision/);
assert.throws(()=>choose([d],[ev(d,50)],[{...after(40)[0],objHash:'wrong'}]),/Mismatched independent/);
assert.throws(()=>choose([{...d,placements:base.placements}],[ev(d,50)],after(40)),/identity changed/);
assert(A.preserve(arches(40),arches(40)).ok);
assert.throws(()=>A.decision(arches(40),arches(40),[]),/Invalid fixed/);
console.log('PASS isolated expanded palette roles, 72 rigid transforms, independent evidence binding, unchanged chassis, exact added module membership, and arch preservation.');
const audit=require('./scripts/scan-cad-palette.cjs'),bundle={root:'parts/test.dat',files:{'parts/test.dat':'0 Synthetic own test geometry\n1 16 0 0 0 1 0 0 0 1 0 0 0 1 connhole.dat\n1 16 40 0 0 1 0 0 0 1 0 0 0 1 connhole.dat\n','p/connhole.dat':'0 Synthetic test triangle\n3 16 0 0 0 10 0 0 0 10 0\n'}};
const scan=audit.analyse(bundle,'test');assert.equal(scan.boreHypotheses.length,2);assert.equal(scan.twoPinPairHypotheses.length,1);assert.equal(scan.twoPinPairHypotheses[0].spanStuds,2);assert.equal(scan.executable,false);assert.throws(()=>audit.analyse(bundle,'wrong'),/Bundle root/);
console.log('PASS source candidate native bore and attachment-pair hypotheses remain unmapped.');

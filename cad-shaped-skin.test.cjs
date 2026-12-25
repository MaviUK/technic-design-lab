const assert=require('node:assert/strict'),P=require('./parts'),C=require('./connections'),I=require('./car-part-portfolio'),B=require('./cad-bridge'),R=require('./cad-native-parts'),Body=require('./car-coordinated-body'),Source=require('./scripts/cad-skin-source.cjs'),{coupons}=require('./scripts/cad-body-coupons.cjs'),Review=require('./scripts/cad-package-portfolio.cjs'),F=require('./scripts/cad-fixed-frame.cjs');
const ids=Source.specs.map(c=>c[0]).sort(),raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
assert.deepEqual(I.find('cad-skin-v124').map(e=>e.id).sort(),ids);
for(const id of ids){
 const p=P.byId[id];assert(p.cadSkin==='v124'&&R.parts[id]&&p.ports.length===2&&p.ports.every(q=>q.type==='round'&&q.depth===1&&q.center.every(Number.isInteger)));
 assert(p.skinRows.length&&Object.isFrozen(p.skinRows)&&p.skinRows.every(Object.isFrozen));
 assert(!I.find('body-support').some(e=>e.id===id)&&!I.find('curved-skin').some(e=>e.id===id));
 assert(C.validateAssembly(coupons().find(c=>c.part===id).placements).ok);
 for(const o of I.orientations)assert(B.verifyRoundTrip([raw(id,id,[0,0,0],o.axis,o.along)]).unchanged);
}
for(const id of ['42531','2509','42545']){
 const p=C.place(raw(id,id,[0,0,0])),voidBox={box:{min:[-.1,-.1,-.1],max:[.1,.1,.1]}},upperBox={box:{min:[-.1,2,-.1],max:[.1,5,.1]}};
 assert(!p.cells.some(c=>C.cellOverlap(c,voidBox)),id+' nominal opening was filled');
 assert(p.cells.some(c=>C.cellOverlap(c,upperBox)),id+' no crown');
}
const wheels=[-1,1].map(side=>({id:'installed-'+side,radial:{center:[12,3,side*6],radius:4,axis:[0,0,1]},box:{min:[8,-1,side*6-2],max:[16,7,side*6+2]}})),pkg={wheelReservations:wheels},mod={kind:'mirror',added:[raw('left','2509',[12,3,6]),raw('right','2509',[12,3,-6],[0,0,-1],[-1,0,0])]};
assert(Body.mudguardStation(mod,pkg));
assert(!Body.mudguardStation({...mod,kind:'bridge'},pkg));
assert(!Body.mudguardStation({...mod,added:[mod.added[0],{...mod.added[1],position:[12,3,6]}]},pkg));
assert(!Body.mudguardStation({...mod,added:[{...mod.added[0],position:[15,3,6]},mod.added[1]]},pkg));
assert(!Body.mudguardStation({...mod,added:[{...mod.added[0],along:[-1,0,0]},mod.added[1]]},pkg));
assert(!Body.mudguardStation(mod,{wheelReservations:[]}));
const slab=new Float32Array([-.1*20,0,0,3*20,0,0,0,40,10,16]);const rows=Source.columns(slab,[1,0,0,0,1,0,0,0,1]);assert(rows.length>1&&rows.every(r=>r[2]>r[0]&&r[4]>r[3]));assert.deepEqual(rows,Source.columns(slab,[1,0,0,0,1,0,0,0,1]));
const parts=coupons().find(c=>c.part==='24119').placements,base={id:'base',frontEnd:'left',ground:0,placements:[parts[1]],hullScore:1},
 parent={...base,id:'parent',familyId:'f',moduleCount:0,bodyModules:[],physicalFitCertified:false},
 family={id:'f',designs:[base]},fresh=[parts[0],...parts.slice(2)],d={...parent,id:'trial',parentId:parent.id,revisionKind:'portfolio-shaped-skin',placements:[...base.placements,...fresh],bodyModules:[{id:'fresh',added:fresh}],moduleCount:1,removedModules:[],hullScore:2};
const reference={frontEnd:'left'},features={specHash:'unit-test'},views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),feat=score=>({specHash:features.specHash,regions:['bonnet','roof'].map(id=>({id,status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score}))}),ev=(q,score)=>({id:q.id,referenceHash:F.hash(JSON.stringify(reference)),designHash:F.hash(JSON.stringify(q)),geometryBasis:'leocad-worker-verified',objHash:'fixture-hash-'+q.id,parts:q.placements.length,actual:sum(score),nominal:sum(score),features:{actual:feat(score),nominal:feat(score)}}),arches=score=>({specHash:'arch-fixture',sectors:[{id:'front-crown',source:{iou:score,target:100,views:[{id:'left',target:100,iou:score}]},nominal:{iou:score,target:100,views:[{id:'left',target:100,iou:score}]}}]}),after=(score)=>[{id:d.id,objHash:ev(d,50).objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arches(score)}];
const choose=(ds,rs,reports)=>Review.chooseShapedSkin(reference,family,parent,ev(parent,40),ds,rs,features,arches(40),reports);
assert(choose([d],[ev(d,50)],after(40)).improved);
assert(!choose([d],[ev(d,50)],after(39)).improved);
assert.throws(()=>choose([d],[{...ev(d,50),geometryBasis:'checked-ldraw-source-not-leocad'}],after(40)),/Mismatched revision/);
assert.throws(()=>Review.choosePalette(reference,family,parent,ev(parent,40),[d],[ev(d,50)],features,arches(40),after(40)),/identity changed/);
console.log('PASS six shaped skin identities, 144 native orientations, conserved arch voids, axle/upright placement, independent gates and no source-only promotion.');

const assert=require('node:assert/strict'),ME=require('./car-mechanical-integration'),Pack=require('./car-packaging'),B=require('./cad-bridge'),C=require('./connections'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),Review=require('./scripts/cad-package-portfolio.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),N=require('./car-nine-view-evaluation'),Features=require('./scripts/cad-feature-feedback.cjs'),{syntheticPrepared}=require('./scripts/cad-feedback-benchmark.cjs');
const mapped=id=>!!require('./cad-native-parts').parts[id];
for(const type of ['coupe','pickup']){
 const {pack,plan,target}=fixture(type),study=ME.generate(pack,plan);assert(study.candidates.every(c=>c.summary.status==='withheld'),'Original benchmark should expose the reservation conflict.');
 const result=ME.cadPackagePortfolio(study,mapped);assert.equal(result.families.length,2);assert(result.diagnostics.every(d=>d.repacked===1));
 for(const f of result.families){
  const old=pack.packages.find(p=>p.id===f.packageId),base=f.designs[0];
  assert.equal(f.kind,'coordinated');assert(f.changes.some(z=>z.id==='engine'));assert.equal(f.mechanical.mounts.length,4);assert.equal(f.mechanical.physicalFitCertified,false);
  assert(f.mechanical.mounts.every(m=>m.rimTyreSeated&&m.bearingContacts.length===m.bearings));
  for(const z of old.zones.filter(z=>!Pack.interiorPolicy.movable.includes(z.id)))assert.deepEqual(f.zones.find(q=>q.id===z.id),z);
  for(const z of f.zones){assert.deepEqual(z.dimensionsStuds,old.zones.find(q=>q.id===z.id).dimensionsStuds);assert.equal(z.status,'reserved');assert(Pack.hullBox(target,z.box).inside);}
  assert(f.zones.every((z,i)=>f.zones.slice(i+1).every(q=>!C.cellOverlap({box:z.box},{box:q.box}))));
  const seats=f.zones.filter(z=>z.id.startsWith('seat-'));assert.equal(seats[0].box.min[0],seats[1].box.min[0]);assert.equal(seats[0].box.min[1],seats[1].box.min[1]);
  for(const d of f.designs){
   assert(B.audit(d.placements).complete&&d.physicalFitCertified===false&&d.hullScore>=base.hullScore&&C.validateAssembly(d.placements).ok);
   assert.deepEqual(d.placements.slice(0,base.placements.length),base.placements);
   for(const z of f.zones.filter(z=>Pack.interiorPolicy.movable.includes(z.id)))for(const p of d.placements.map(C.place))assert(!(p.rod?[{box:p.rod.box}]:p.cells).some(c=>C.cellOverlap(c,{box:z.box})),z.id+' invaded by '+p.id);
  }
  const again=Pack.repackInterior(target,plan,old,base.placements);assert(again.ok);assert.deepEqual(again.package.zones,f.zones);
  const tamper=structuredClone(old);tamper.zones.find(z=>z.id==='engine').box.min[0]++;assert.throws(()=>Pack.repackInterior(target,plan,tamper,base.placements),/unchanged/);
 }
 const d=result.families[0],w=structuredClone(d);w.mechanical.bearingContacts--;
 assert(!Review.comparableMechanical(d,w));assert(Review.comparableMechanical(d,d));
 const ref=F.pack(syntheticPrepared(target)),features=Features.prepare(F.unpack(ref),plan);
 assert.throws(()=>Review.select(ref,result,[],features,null),/evidence/);
 const invalid=result.families.flatMap(f=>f.designs).map(d=>({id:d.id,actual:{valid:false},nominal:{valid:false}}));
 assert.throws(()=>Review.select(ref,result,invalid,features,null),/nine-view/);
 const sourceOnly=result.families.flatMap(f=>f.designs).map(d=>({id:d.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(d)),geometryBasis:'checked-ldraw-source-not-leocad',parts:d.placements.length,actual:{valid:true,scoredViews:9},nominal:{valid:true},features:{actual:{specHash:features.specHash},nominal:{specHash:features.specHash}}}));
 assert.throws(()=>Review.select(ref,result,sourceOnly,features,null),/Mismatched checkpoint evidence/);
 console.log('PASS',type,result.families.map(f=>[f.id,f.designs.at(-1).placements.length,f.changes.map(x=>x.id)]));
}
console.log('PASS coordinated full-size package recovery, exact immutable fixed bays, symmetric seats, connected mapped chassis, retained base, engine clearance, tampered package and missing CAD evidence rejection.');

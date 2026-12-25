const assert=require('node:assert/strict'),N=require('./car-nine-view-evaluation'),F=require('./scripts/cad-fixed-frame.cjs'),X=require('./scripts/cad-feature-feedback.cjs'),B=require('./car-coordinated-body'),fixture=require('./car-mechanical-fixture.cjs'),bench=require('./scripts/cad-feedback-benchmark.cjs');
for(const [type,frontEnd] of [['van','left'],['hatchback','right']]){
 const {plan,pack}=fixture({type,frontEnd}),target=pack.target,prepared=bench.syntheticPrepared(target),features=X.prepare(prepared,plan),blank=prepared.registered.map(r=>({...r,mask:new Uint8Array(N.WIDTH*N.HEIGHT)})),
   ids=['bonnet-outline','front-upper-profile','front-arch-shoulder'],demand=features.supportDemand(target,blank,ids);
 assert.equal(demand.specHash,features.specHash);assert(demand.stations.length>0&&demand.stations.length<=15);
 assert.deepEqual(demand,features.supportDemand(target,blank,ids));assert(demand.stations.every(p=>p.position[2]>0&&p.views.length>0));
 const end=demand.stations.filter(p=>p.feature==='front-upper-profile');assert(end.length);assert(end.every(p=>frontEnd==='left'?p.position[0]<=target.dimensions.lengthStuds*.25:p.position[0]>=target.dimensions.lengthStuds*.75));
 const complete=features.supportDemand(target,prepared.registered,ids);assert.equal(complete.stations.length,0);assert(complete.regions.every(r=>r.status==='withheld'));
 const none=blank.map(r=>({...r,clipped:true}));assert.equal(features.supportDemand(target,none,ids).stations.length,0);
 assert.throws(()=>features.supportDemand({...target,frontEnd:frontEnd==='left'?'right':'left'},blank,ids),/Invalid support demand/);
 assert.throws(()=>features.supportDemand(target,blank,['unknown']),/Unknown support region/);
 // Mirrored wheel/bay exclusion: one blocked side excludes the paired site.
 const p=demand.stations[0].position,box={min:[p[0]-1,p[1]-1,-p[2]-1],max:[p[0]+1,p[1]+1,-p[2]+1]},stations=B.supportStations(demand,{wheelReservations:[{box}],zones:[]});
 assert.equal(stations[0].blocked,'wheel-reservation');
 const empty=B.supportReach(stations,[]);assert.equal(empty.near,0);assert.equal(empty.score,empty.eligible?0:null);
 const eligible=stations.filter(x=>!x.blocked),sites=eligible.map(s=>({point:s.position,hosts:['a','b','ma','mb']})),full=B.supportReach(stations,sites);
 assert.equal(full.near,full.eligible);assert.equal(full.allocatedNearby,full.eligible?1:0);assert.equal(empty.allocatedNearby,0);if(full.eligible)assert.equal(full.score,100);assert.equal(full.blocked,empty.blocked);assert(!full.physicalFitCertified);
}
const C=require('./connections'),{base,coupons}=require('./scripts/cad-topology-coupons.cjs'),hosts=base(),sites=B.nominalPanelSites(hosts);
assert(sites.length>0&&sites.every(q=>new Set(q.hosts).size===4));assert.equal(B.nominalPanelSites(hosts.slice(0,1)).length,0);
assert.equal(B.nominalPanelSites(hosts,()=>false).length,0);
const offset=coupons().find(q=>q.type==='offset-panel-or-frame'),used=new Set(C.validateAssembly(offset.placements).mates.map(m=>m.host+':'+m.port));
assert(B.nominalPanelSites(offset.placements).every(q=>q.hosts.every(h=>!used.has(h))));
console.log('PASS measured missing-pixel support demand, reverse-end terminal depth constraint, deterministic bounded 3D stations, source withholding, mirrored wheel reservation and reach scoring.');

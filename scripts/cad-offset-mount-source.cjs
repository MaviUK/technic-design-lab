// Original synthetic crossmember test coupon. No private reference data.
// The original straight route must fail and the actual fallback must restore
// the two-route graph. This is not a full chassis or installed vehicle.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),F=require('./cad-rear-architecture-fixture.cjs'),A=require('../car-rear-architecture-portfolio'),R=require('../car-rear-mount-registration'),D=require('../car-source-rigid-axle'),Local=require('../car-registered-body-local-source'),Finite=require('./cad-direct-axle-hard-stops.cjs'),CAD=require('./cad-compact-staggered-rail.cjs');
const rowId='rigid/direct-frame-4-60485-60485|positive-x-rearward|front-engine|front-engine-ladder',shift=[0,0,0],positions=[18.5,20.5,22.5];
function run(folder,out,{render=true}={}){
 const {target,plan,pack}=F('fastback'),p=A.assess(target,plan,pack),row=p.rows.find(x=>x.id===rowId),q=D.assess(p.fixture).alternatives.find(x=>x.id===row.candidate),mesh=Finite.meshLoader(folder),assets=new Map(),summary=[];
 assert(row&&q);if(render){assert(out&&!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});}
 for(const [i,x] of positions.entries()){
  const fixture={...pack,candidates:pack.candidates.map(f=>f.id===row.frameId?{...f,placements:[{id:'original-crossmember',part:'32316',position:[x,3.5,-2],axis:[0,1,0],along:[0,0,1]}]}:f)};
  const opts={requireClearRetainedFrame:true},original=R.searchRow(target,plan,fixture,row,p,[shift],{...opts,routeMode:'simple'}).registrations[0],reg=R.searchRow(target,plan,fixture,row,p,[shift],opts).registrations[0],m=reg.selected;
  assert.equal(original.connectedTwoRoutes,0);assert.equal(reg.routeSearchMode,'offset-fallback');assert.equal(reg.simpleAttempt.connectedTwoRoutes,0);assert(m&&reg.connectedTwoRoutes>0&&m.added.length===14);assert.equal(m.expected.length,16);assert.deepEqual(reg.retainedFrameTargetPotential,{outsideHullIds:[],wheelOverlapIds:[],protectedBayOverlapIds:[]});assert.equal(reg.retainedFrameParts,1);
  const ids=new Set(m.addedRecords.map(x=>x.id));for(const rec of q.records.concat(m.addedRecords))if(!assets.has(rec.modelId))assets.set(rec.modelId,mesh(rec));const cache=Local.cache(assets),transformed=new Map(),states=[];
  for(const pose of D.poses){const a=D.poseRecords(q,pose),records=a.records.concat(m.addedRecords),d={...a,fixture:p.fixture,records,candidate:{mates:m.allNominalMates,pinionRetained:q.pinionRetained}},s=Finite.finite(d,mesh,transformed),l=Local.frozenBody(records,ids,m.allNominalMates,cache,{wheelCount:2});
   assert.deepEqual(l.nonMating,s.nonMating.filter(x=>x.pair.split('/').some(z=>ids.has(z))));assert.equal(l.minimumGroundLdu,s.minimumActualStaticGroundMarginLdu);assert.equal(s.wheelStopProofs.length,4);assert(s.wheelStopProofs.every(z=>!z.intrusion));states.push(s);
  }
  const clear=states.every(s=>!s.nonMating.length&&s.minimumActualStaticGroundMarginLdu>=.5),records=q.records.concat(m.addedRecords),result={x,records:records.length,mates:m.mates,originalConnected:original.connectedTwoRoutes,doglegConnected:reg.connectedTwoRoutes,addedRecords:m.added.length,states:states.length,finiteClear:clear,ground:Math.min(...states.map(s=>s.minimumActualStaticGroundMarginLdu)),nonMating:[...new Set(states.flatMap(s=>s.nonMating.map(q=>q.pair)))],physicalFitCertified:false};
  if(render){result.cad=CAD.diagnostic(path.join(out,'candidate-'+i),records,mesh,clear,{title:'OFFSET REAR AXLE CROSSMEMBER TEST COUPON ONLY',status:'external-offset-mount-nine-view-verified'});fs.writeFileSync(path.join(out,'candidate-'+i,'finite-source.json'),JSON.stringify({result,states},null,2));}
  console.log('OFFSET_MOUNT '+JSON.stringify(result));summary.push(result);
 }
 assert(summary.some(s=>s.finiteClear),'No original offset coupon passed full finite source checks');
 if(render)fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({scope:'Original axle and crossmember test coupon, not installed vehicle',candidates:summary,physicalFitCertified:false},null,2));return summary;
}
if(require.main===module){const [folder,out]=process.argv.slice(2);assert(folder&&out);run(folder,out);}module.exports={run,positions};

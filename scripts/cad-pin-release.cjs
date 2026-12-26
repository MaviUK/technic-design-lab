// Original mapped direct axle's 24 exact 2780 / bore interfaces. All source
// roots/bundles are verified by the pinned loader. Negative control movement
// remains strict, never a blanket exemption for a nominally connected part.
const fs=require('node:fs'),assert=require('node:assert/strict'),D=require('../car-direct-rear-axle'),P=require('../car-source-pin-release'),Finite=require('./cad-direct-axle-hard-stops.cjs'),G=require('./cad-differential-source.cjs');
const fixture={wheelDiameterMm:56,trackStuds:14};
function run(folder,out){
 const q=D.assess(fixture).alternatives[0],mesh=Finite.meshLoader(folder),assets=new Map(q.records.map(r=>[r.modelId,mesh(r)])),candidates=P.exactMates(q.raw,q.records),rows=[];
 assert.equal(candidates.length,24);
 for(const c of candidates){
  const profile=P.profile(c.pin,c.host,c.placedPin,c.port,assets),ht=G.triangles(mesh(c.host),c.host),pt=G.triangles(mesh(c.pin),c.pin);assert(profile.valid);assert.deepEqual(profile.hostTriangles,ht);assert.deepEqual(profile.pinTriangles,pt);
  const away=P.auditPair(c,assets),toward=P.auditPair(c,assets,{direction:-1});
  assert(away.profileValid&&toward.profileValid);assert.equal(away.status,'conditional-source-surface-contact-only');assert(away.conditionalContacts>0);assert.equal(toward.status,'source-surface-contact');assert.equal(toward.conditionalContacts,0);
  rows.push({pin:away.pinId,host:away.hostId,port:away.port,away,toward});
 }
 const summary=P.inspect(q.raw,q.records,assets);assert.equal(summary.conditionalContactInterfaces,24);assert.equal(summary.examinedInterfaces,24);assert.equal(summary.unexaminedInterfaces,0);assert.equal(summary.conditionalContactPairs,rows.reduce((s,x)=>s+x.away.conditionalContacts,0));assert.equal(summary.trianglePairTests,rows.reduce((s,x)=>s+x.away.testedPairs,0));const report={...summary,separateTransformParity:true,inwardStrictContactInterfaces:rows.length,minCoreRadiusLdu:Math.min(...rows.map(x=>x.away.minimumCoreRadiusLdu)),minCounterboreRadiusLdu:Math.min(...rows.map(x=>x.away.minimumCounterboreRadiusLdu)),rows};if(out)fs.writeFileSync(out,JSON.stringify(report,null,2));const {rows:_,...s}=report;console.log('PIN_RELEASE '+JSON.stringify(s));return report;
}
if(require.main===module){const [folder,out]=process.argv.slice(2);assert(folder);run(folder,out);}module.exports={run};

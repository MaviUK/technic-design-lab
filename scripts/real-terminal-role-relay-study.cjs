/* Fixed three-photo end lamp search after body/window completion. No score
 * changes, role threshold changes, or relaxed mechanical clearance. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),Guard=require('../car-cabin-role-depth-guard'),Role=require('../car-reviewed-role-projection'),Assets=require('../car-browser-native-assets'),E=require('../car-exact-source-evaluator'),Terminal=require('../car-native-terminal-role-pairs'),C=require('../connections'),B=require('../cad-bridge');
const dir=process.argv[2],f=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,colourAvailabilityVerified:false};
function zone(x,a,prepared,view,role){
 const i=prepared.frames.findIndex(f=>f.pose.id===view),frame=prepared.frames[i],reg=N.registration(prepared.refs[i].mask,frame),p=(view===x.source.uploadedEndRole?x.source.front:x.source.oppositeEnd).profile.bounds,ground=x.result.mount.groundPlaneStuds,points=a.views.find(v=>v.view===view).regions.filter(v=>v.role===role).flatMap(r=>r.points);
 A(points.length>=6);const yz=points.map(([px,py])=>[(frame.oy-reg.top-(py-p.top)*reg.scale)/frame.scale+ground,Math.abs((reg.left+(px-p.left)*reg.scale-frame.ox)/frame.scale*frame.u[2])]);
 return {yMin:Math.min(...yz.map(p=>p[0])),yMax:Math.max(...yz.map(p=>p[0])),zMin:Math.min(...yz.map(p=>p[1])),zMax:Math.max(...yz.map(p=>p[1]))};
}
(async()=>{
 const b=f('real-provisional-build'),a=f('real-role-annotations'),x=f('real-combined-cabin-body-study'),l=x.result;
 A.equal(l.placements.length,567);A(x.comparison.eligible&&x.sourceComparison.eligible&&x.access.report.stats.residualParts===0&&C.validateAssembly(l.placements).ok&&B.audit(l.placements).complete);
 for(const v of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(P.join(dir,v.view+'.rgba'))).digest('hex'),v.sourceSha256);
 const prepared=N.prepare(x.target,x.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),depth=Guard.create(b.base,x.source,a,x.guide,prepared),role=Role.create(prepared,x.source,a,mesh,l.mount.groundPlaneStuds,{orientationStrict:true,cabinDepthGuard:depth,narrowVerticalGlazing:true,narrowVerticalTiles:true}),exact=E.create(prepared,mesh,l.mount.groundPlaneStuds);A.deepEqual(role.score(l,x.roleMap),x.finalRole);
 const diagnostics=[];
 for(const [view,name] of [['front','headlight'],['rear','rear-lamp']]){
  const z=zone(x,a,prepared,view,name);
  for(const [mode,g] of [['direct',Terminal.proposals(l,view,'terminal-'+view)],['relay',Terminal.relayProposals(l,view,'relay-'+view,z)]]){
   let hits=0,roleEligible=0,sourceEligible=0,maxHits=0;
   for(const o of g.groups){
    const n={...l,placements:l.placements.concat(o.added)};role.primeAppend(l,n);const evidence=role.partEvidence(n,new Set(o.skins)),a=role.choose(n,{retain:x.roleMap,onlyIds:new Set(o.skins)}),c=role.compare(x.finalRole,a.result),hit=evidence.reduce((s,r)=>s+r.roles[name],0);maxHits=Math.max(maxHits,hit);if(hit)hits++;
    if(!o.skins.every(id=>a.roleMap[id]===name)||!c.eligible||c.gain<=0)continue;roleEligible++;const s=exact.rankAdditions(l,o.added);if(s.eligible&&s.foreground.eligible&&s.guardedViews===3)sourceEligible++;
   }
   diagnostics.push({view,role:name,mode,zone:z,stats:g.stats,matchedCandidates:hits,roleEligible,sourceEligible,maxHits});
  }
 }
 const out={schema:'technic-real-terminal-role-relay-study-v1',sourceIdentity:role.fixedHash,parts:l.placements.length,diagnostics,accepted:0,reason:'No paired terminal geometry passed the fixed source-role and mechanical/geometry preconditions; retained combined model.',...flags};
 // This diagnostic never commits a proposed geometry, even if a future
 // reference produces a promising pair; such a result needs full assembly,
 // native changed-clash, access and independent CAD checks first.
 A(diagnostics.every(r=>r.sourceEligible===0),'A promising pair requires a separate fully gated candidate review');
 fs.writeFileSync(P.join(dir,'terminal-role-relay-study.json'),JSON.stringify(out));console.log('TERMINAL_ROLE_RELAY '+JSON.stringify(out));
})().catch(e=>{console.error(e);process.exitCode=1});

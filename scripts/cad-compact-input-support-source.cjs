// Independent real-source topology competition over both exact retained fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),A=require('../car-compact-input-support-search'),S=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview'),T=require('../car-compact-input-travel-source-profile'),P=require('../car-compact-input-stopped-source-profile'),C=require('../connections'),N=require('../cad-native-parts'),B=require('../cad-bridge'),K=require('../car-articulated-joint-kinematics');
const schema='technic-compact-input-support-source-v1',EPS=1e-6,guard=.001,hash=x=>crypto.createHash('sha256').update(x).digest('hex'),digest=x=>hash(JSON.stringify(x)),pair=(a,b)=>[a,b].sort().join('/'),toLdu=p=>[20*p[0],-20*p[1],-20*p[2]],distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function sourceContext(folder){
 const meshes=new Map(),geometry=new Map(),facts=new Map();
 const mesh=id=>{if(!meshes.has(id)){const b=S.bundle(folder,id),n=N.parts[id];if(n){assert.equal(hash(b.files[b.root]),n.sourceRootSha256,'Root hash mismatch '+id);assert.equal(digest([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))]),n.sourceBundleSha256,'Bundle hash mismatch '+id);}const m=L.parse(b);meshes.set(id,m);facts.set(id,{id,rootSha256:hash(b.files[b.root]),triangles:m.faces.length/12});}return meshes.get(id);};
 const geom=r=>{const k=JSON.stringify([r.modelId,r.position,r.matrix]);if(!geometry.has(k)){const t=S.triangles(mesh(r.modelId),r);geometry.set(k,{t,b:S.bounds(t),index:M.index(t)});}return {r,...geometry.get(k)};};return {mesh,geom,facts};
}
// Longitudinal through-bore samples: use actual triangles, not nominal cells.
// These are sparse clear rays; they do not calibrate pin friction or full wall thickness.
function xRayHit(t,y,z){const [a,b,c]=t,ay=b[1]-a[1],az=b[2]-a[2],by=c[1]-a[1],bz=c[2]-a[2],d=ay*bz-az*by;if(Math.abs(d)<1e-10)return false;const u=((y-a[1])*bz-(z-a[2])*by)/d,v=(ay*(z-a[2])-az*(y-a[1]))/d;return u>=-EPS&&v>=-EPS&&u+v<=1+EPS;}
function portProof(candidate,original,ctx){
 const raw=new Map(candidate.added.map(x=>[x.id,x])),records=new Map(original.records.filter(r=>!A.changed.includes(r.id)).concat(candidate.records).map(r=>[r.id,r])),out=[];
 // Existing station A remains untouched. Reconstruct it independently from its exact native transform.
 const a=records.get('input-station-a');raw.set(a.id,B.importModel(['0 !TECHNIC_ID '+a.id,'1 '+[16,...a.position,...a.matrix,a.modelId+'.dat'].join(' ')].join('\n')).placements[0]);
 const pinIds=new Set(candidate.added.filter(x=>x.part==='2780').map(x=>x.id));
 for(const m of candidate.mates.filter(x=>pinIds.has(x.shaft)||x.shaft==='input-shaft'&&x.host==='input-station-b')){
  const actual=records.get(m.host),h=raw.get(m.host),shaft=records.get(m.shaft);assert(h&&actual&&shaft);const port=C.place(h).ports.find(p=>p.index===m.port);assert(port&&port.type==='round'&&Math.abs(port.axis[0])===1);const c=toLdu(port.center),axis=K.mv(shaft.matrix,[1,0,0]);assert(Math.abs(axis[0])>1-EPS);assert(Math.hypot(c[1]-shaft.position[1],c[2]-shaft.position[2])<EPS);
  if(pinIds.has(m.shaft))assert(Math.abs(Math.abs(c[0]-shaft.position[0])-10)<EPS);
  const t=ctx.geom(actual).t,rays=[];for(const dy of [-3,0,3])for(const dz of [-3,0,3])rays.push(!t.some(q=>xRayHit(q,c[1]+dy,c[2]+dz)));
  out.push({shaft:m.shaft,host:m.host,sourcePort:c,clearRays:rays.filter(Boolean).length,totalRays:rays.length});
 }
 assert.equal(out.length,2*pinIds.size+1);return out;
}
function screen(candidate,base,ctx){
 const added=candidate.records.map(ctx.geom),allowed=new Set(candidate.mates.map(m=>pair(m.shaft,m.host))),all=base.concat(added),seen=new Set(),contactPairs=[];let testedPairs=0,overlapPairs=0;
 for(const a of added)for(const b of all){const k=pair(a.r.id,b.r.id);if(a.r.id===b.r.id||seen.has(k)||allowed.has(k))continue;seen.add(k);testedPairs++;
  const overlap=a.b.min.map((v,i)=>Math.min(a.b.max[i],b.b.max[i])-Math.max(v,b.b.min[i]));if(overlap.some(x=>x<-EPS))continue;
  if(overlap.some(x=>x<=EPS)){contactPairs.push(k);continue;}overlapPairs++;if(M.examine(a.index,b.t,{gap:0,stopAfterFirstIntersection:true}).intersectingPairs>0)return {clear:false,rejectedPair:k,checkedPairs:testedPairs,positiveAabbPairs:overlapPairs,boundaryContactPairs:contactPairs.length};
 }
 return {clear:true,rejectedPair:null,checkedPairs:testedPairs,positiveAabbPairs:overlapPairs,boundaryContactPairs:contactPairs.length};
}
const sideReach=c=>Math.min(...Object.values(c.side).map(a=>a.length?Math.max(...a.map(k=>Math.abs(+k.split('/')[1]))):0)),totalUpper=c=>Object.values(c.side).flat().length;
function rank(a,b){return b.score-a.score||sideReach(b)-sideReach(a)||totalUpper(b)-totalUpper(a)||a.id.localeCompare(b.id);}
function run(folder,fixture){
 assert(Object.hasOwn(A.fixtures,fixture));const o=A.fixtures[fixture],s=A.search(o),ctx=sourceContext(folder),original=require('../car-compact-swing-input').diagnostic(o,'neutral',s.baseCandidate,A.route),parent=fixture==='56'?T.rows.find(r=>r.travelStuds===o.verticalTravelEachWayStuds).bound:P.fixtures.find(x=>x.wheelDiameterMm===o.wheelDiameterMm&&x.trackStuds===o.trackStuds&&x.travelStuds===o.verticalTravelEachWayStuds).continuous;
 assert.equal(parent.candidate,s.baseCandidate);const floor=Math.min(...parent.tyreBounds.map(x=>x.minimumSupportLowerLdu)),baseByPose=A.poses.map(p=>({pose:p,base:require('../car-compact-swing-input').diagnostic(o,p,s.baseCandidate,A.route).records.filter(r=>!A.changed.includes(r.id)).map(ctx.geom)}));
 const rows=[],retained=[];for(const c of s.candidates){
  const rays=portProof(c,original,ctx),parts=c.records.map(ctx.geom),maxY=Math.max(parent.hardwareCeilingLdu,...parts.map(g=>g.b.max[1])),margin=Math.floor((floor-maxY-guard)*1e6)/1e6,poses=baseByPose.map(p=>({pose:p.pose,...screen(c,p.base,ctx)})),r={id:c.id,kind:c.kind,score:c.score,upperSides:c.side,partCount:s.basePartCount-A.changed.length+c.records.length,groupPartCount:s.baseGroupParts-A.changed.length+c.records.length,groupMateCount:c.mates.length,rayPorts:rays,marginLdu:margin,poses};
  r.passed=rays.every(x=>x.clearRays===x.totalRays)&&margin>=5&&poses.every(p=>p.clear);rows.push(r);if(r.passed)retained.push(c);}
 retained.sort(rank);const selected=retained.find(c=>c.kind==='dual-tower')??null,selectedRow=selected&&rows.find(r=>r.id===selected.id);
 const counters={nominal:s.candidates.length,sourceRayRejected:rows.filter(r=>r.rayPorts.some(p=>p.clearRays!==p.totalRays)).length,verticalRejected:rows.filter(r=>r.marginLdu<5).length,finiteRejected:rows.filter(r=>r.poses.some(p=>!p.clear)).length,passed:retained.length,passedDual:retained.filter(r=>r.kind==='dual-tower').length,passedFrame:retained.filter(r=>r.kind==='single-frame').length};
 const search={...s};delete search.candidates;const profile={schema,sourceRelease:'2026-11',fixture:o,baseCandidate:s.baseCandidate,basePartCount:s.basePartCount,search,counters,candidateDigest:digest(s.candidates),sourceRowsDigest:digest(rows),selected,selectedRow,selectionPolicy:'Maximum smaller-side upper port count, then balanced lateral reach, then total upper port count, then lexical exact record signature.',sourceParts:[...ctx.facts.values()].sort((a,b)=>a.id.localeCompare(b.id)),physicalFitCertified:false,vehicleInstalled:false,sourceMotionAccepted:false,groundClearanceAccepted:false,pairedSuspensionAccepted:false,scope:'Five frozen-phase source snapshots of changed stationary hardware against unchanged complete assembly. Sparse actual through-bore rays; positive-overlap AABB and observed non-mating triangle intersection checks; zero-thickness source boundary contacts separately counted. Prior conservative continuous vertical bound retained, not continuous collision or ground acceptance. No load, coil, fit or installation.'};
 console.log('SUPPORT_TOPOLOGY '+JSON.stringify({fixture,counters,selected:selected?.id,margin:selectedRow?.marginLdu,ports:selectedRow?.rayPorts.length}));
 return {profile,rows};
}
// The profile is stored as JSON. Canonicalize signed zero and omitted optional fields
// exactly as the serialized profile, and explicitly reject non-finite values.
function canonicalProfile(p){return JSON.parse(JSON.stringify(p,(k,v)=>{if(typeof v==='number'){assert(Number.isFinite(v),'Non-finite profile evidence '+k);return Object.is(v,-0)?0:v;}return v;}));}
if(require.main===module){const [folder,fixture,mode,artifact]=process.argv.slice(2),r=run(folder,fixture);if(mode==='--verify'){assert.deepEqual(canonicalProfile(r.profile),require('../car-compact-input-support-source-profile').fixtures[fixture]);if(artifact)fs.writeFileSync(artifact,JSON.stringify(r,null,2));console.log('Reproduced exact source support topology competition and retained both input bearings. No physical fit claim.');}else fs.writeFileSync(mode,JSON.stringify(r,null,2));}
module.exports={run,rank,sourceContext,portProof,screen,canonicalProfile};

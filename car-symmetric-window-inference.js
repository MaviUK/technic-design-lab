/* Research-only explicit symmetric-design appearance inference. Never calls
 * a held-out camera or an unseen photograph. Unknown/asymmetric designs
 * require direct evidence instead. Native whole-part surface and root
 * geometry must be mirrored; the inferred side remains unobserved. */
'use strict';
const crypto=require('node:crypto'),C=require('./connections'),B=require('./cad-bridge'),R=require('./cad-native-raster');
const mirror=p=>[p[0],p[1],-p[2]],key=p=>p.map(x=>Math.round(x*1e6)).join(','),pointKey=(p,n)=>key(p)+'|'+key(n),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
// The official native part may triangulate a flat quad along a different
// diagonal on the mirrored side. Compare exact plane boundaries after
// cancelling internal triangle edges, not triangle order or vertex count.
const abs=x=>x<0n?-x:x,gcd=(a,b)=>{a=abs(a);b=abs(b);while(b){const t=a%b;a=b;b=t;}return a;},quant=p=>p.map(x=>BigInt(Math.round(x*1e6))),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0n);
function surface(g,transform){
 const v=g.vertices.map(p=>quant(transform(p))),planes=new Map(),vertices=[...new Set(v.map(p=>p.join(',')))].sort();let degenerate=0;
 for(let i=0;i<g.triangles.length;i+=3){
  const points=Array.from(g.triangles.slice(i,i+3),j=>v[j]);if(points.some(p=>!p))throw Error('Invalid native surface triangle');
  let n=cross(sub(points[1],points[0]),sub(points[2],points[0])),d=gcd(gcd(n[0],n[1]),n[2]);if(d===0n){degenerate++;continue;}
  n=n.map(x=>x/d);if(n.find(x=>x!==0n)<0n)n=n.map(x=>-x);
  const plane=n.concat(dot(n,points[0])).join(','),edges=planes.get(plane)??new Map();planes.set(plane,edges);
  for(let j=0;j<3;j++){const e=[points[j].join(','),points[(j+1)%3].join(',')].sort().join(';');edges.set(e,(edges.get(e)??0)+1);}
 }
 const boundaries=[];for(const [plane,edges] of planes){if([...edges.values()].some(n=>n>2))return null;const boundary=[...edges].filter(([,count])=>count===1).map(([e])=>e).sort();if(!boundary.length)return null;boundaries.push([plane,boundary]);}boundaries.sort((a,b)=>a[0].localeCompare(b[0]));
 return {vertices,boundaries,degenerate,triangles:g.triangles.length/3};
}
function sourceMirror(a,b,meshes,ground){
 if(a.part!==b.part)return null;
 const [x,y]=B.exportModel([a,b]).records;if(!x||!y||x.modelId!==y.modelId||!meshes.has(x.modelId))return null;
 const m=meshes.get(x.modelId),ra=R.recordMesh(x,m,ground),rb=R.recordMesh(y,m,ground),pa=surface(ra,mirror),pb=surface(rb,x=>x);
 return pa&&pb&&same(pa,pb)?{modelId:x.modelId,triangleCount:pa.triangles,planeCount:pa.boundaries.length,vertexCount:pa.vertices.length,reflectedSurfaceIdentity:hash(pa),quantizationStuds:1e-6,basis:'same quantized vertices and coplanar surface boundary edges; internal triangle diagonals ignored'}:null;
}
function infer(l,owner,meshes,{assumeSymmetric=false}={}){
 const original={...l.cabinGlazing?.appearance},flags={physicalFitCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,unobservedSideInference:true,heldOutUsedForSelection:false},withheld=reason=>({eligible:false,reason,appearance:original,pairs:[],...flags});
 if(assumeSymmetric!==true)return withheld('symmetric-design-not-authorized-in-study');
 const v=C.validateAssembly(l.placements);if(!v.ok||!B.audit(l.placements).complete)return withheld('invalid-native-assembly');
 const ids=new Set(Object.keys(original).filter(id=>original[id]==='glass')),start=owner.score(l,{retain:original,onlyIds:ids});
 if(start.unsupportedRetained.length||start.views.some(r=>r.spill||r.uncertain))return withheld('unverified-direct-evidence');
 const placed=new Map(l.placements.map(p=>[p.id,{raw:p,model:C.place(p)}])),candidatePairs=[],used=new Set(ids),sockets=p=>p.sockets.map(s=>pointKey(s.center,s.normal)).sort(),reflected=p=>p.sockets.map(s=>pointKey(mirror(s.center),mirror(s.normal))).sort();
 const attached=(p,reflect)=>v.mates.filter(m=>m.type==='stud-clutch'&&m.host===p.id).map(m=>{const t=placed.get(m.shaft)?.model.studs.find(s=>s.id===m.stud);return t?pointKey(reflect?mirror(t.center):t.center,reflect?mirror(t.normal):t.normal):null;}).sort();
 for(const d of start.accepted){
  if(!ids.has(d.id)||!d.views.left||d.views.left.matched<4)continue;const a=placed.get(d.id);if(!a||!['tile','plate'].includes(a.model.def.kind)||a.model.position[2]>=0||a.model.sockets.length<2)continue;
  const wanted=reflected(a.model),matches=[...placed.values()].filter(b=>b.raw.part===a.raw.part&&b.raw.position[2]>0&&!used.has(b.raw.id)&&!Object.hasOwn(original,b.raw.id)&&same(sockets(b.model),wanted));
  if(matches.length!==1)continue;const b=matches[0],first=attached(a.model,true),second=attached(b.model,false);
  if(first.length!==a.model.sockets.length||first.some(x=>!x)||!same(first,second))continue;
  const proof=sourceMirror(a.raw,b.raw,meshes,l.mount.groundPlaneStuds??0);if(!proof)continue;candidatePairs.push({sourceId:a.raw.id,inferredId:b.raw.id,part:a.raw.part,reflectedContacts:first,sourceProof:proof});used.add(b.raw.id);
 }
 const hidden=owner.score(l,{retain:original,onlyIds:new Set(candidatePairs.map(p=>p.inferredId))}),pairs=candidatePairs.filter(p=>{const s=hidden.partEvidence.find(x=>x.id===p.inferredId);return s&&s.matched===0&&s.spill===0&&s.uncertain===0&&Object.keys(s.views).length===0;});
 const appearance={...original,...Object.fromEntries(pairs.map(p=>[p.inferredId,'glass']))};
 return {eligible:pairs.length>0,reason:pairs.length?null:'no-fully-seated-hidden-native-mirror',appearance,pairs,directRoles:start.views.map(({id,target,match,spill,uncertain})=>({id,target,match,spill,uncertain})),...flags};
}
module.exports=Object.freeze({infer,sourceMirror});

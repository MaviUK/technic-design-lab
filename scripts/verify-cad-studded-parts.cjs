/* Derive neutral CAD placement transforms from audited root primitives,
 * complete source mesh bounds and the original nominal anchor positions.
 * Stud and pin tolerances are NOT physical collision or strength evidence.
 * The pinned source archives are not stored in the repo. */
const assert=require('node:assert/strict'),fs=require('node:fs'),z=require('node:zlib'),path=require('node:path'),crypto=require('node:crypto'),L=require('../ldraw-preview'),C=require('../connections'),{sourcePorts,boreClear}=require('./verify-cad-body-parts.cjs');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),I=[1,0,0,0,1,0,0,0,1],flat=[1,0,0,0,-1,0,0,0,-1],pin=[0,1,0,0,0,1,1,0,0],
 mul=(m,p)=>[0,1,2].map(i=>m.slice(i*3,i*3+3).reduce((s,v,j)=>s+v*p[j],0)),add=(a,b)=>a.map((v,i)=>v+b[i]),compose=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>[0,1,2].reduce((s,k)=>s+a[3*i+k]*b[3*k+j],0))),near=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-5),vecsort=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
const plates={'3023':{length:2,width:1,modelId:'3023b'},'3021':{length:3,width:2},'3020':{length:4,width:2},'3666':{length:6,width:1},'3034':{length:8,width:2},'3832':{length:10,width:2},'2445':{length:12,width:2},'4477':{length:10,width:1},'11212':{length:3,width:3},'78329':{length:5,width:1},'4282':{length:16,width:2},'3031':{length:4,width:4},'3032':{length:6,width:4},'3035':{length:8,width:4},'3036':{length:8,width:6},'3958':{length:6,width:6}};
function primitives(b,names){
 const out=[];
 function walk(file,m,t,depth=0){assert(depth<40);
  for(const line of b.files[file].split(/\r?\n/)){
   const a=line.trim().split(/\s+/);if(a[0]!=='1')continue;const name=a.slice(14).join(' ').replace(/\\/g,'/').toLowerCase(),v=a.slice(2,14).map(Number),p=add(t,mul(m,v.slice(0,3))),q=compose(m,v.slice(3));
   if(names.includes(name)){out.push({name,p,q});continue;}
   const next=[file.slice(0,file.lastIndexOf('/')+1)+name,'parts/'+name,'p/'+name].find(n=>Object.hasOwn(b.files,n));assert(next,'Missing '+name);walk(next,q,p,depth+1);
  }
 }
 walk(b.root,I,[0,0,0]);return out;
}
function bounds(g,r){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<g.faces.length;i+=12)for(const j of [0,3,6]){const p=add(mul(r.matrix,Array.from(g.faces.slice(i+j,i+j+3))),r.offset);for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}}
 return {min,max};
}
function verify(folder){
 const registry={};
 for(const id of [...Object.keys(plates),'32000','4274']){
  const def=plates[id],modelId=def?.modelId||id,b=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(folder,modelId+'.json.gz')))),g=L.parse(b);
  assert.equal(b.root,'parts/'+modelId+'.dat');
  const part=C.place({id,part:id,position:[0,0,0],axis:[0,0,1],along:[1,0,0]});
  const r={modelId,matrix:id==='4274'?pin:flat,offset:def?[10*(def.length-1),0,10*(def.width-1)]:id==='32000'?[10,10,0]:[0,0,10]};
  const mapped=bounds(g,r),anchorPoint=p=>add(mul(r.matrix,p),r.offset),studs=primitives(b,['stud.dat','stud2.dat','stud2a.dat']).map(p=>anchorPoint(p.p)).sort(vecsort),nominalStuds=part.studs.map(p=>p.center.map(x=>x*20)).sort(vecsort);
  assert.equal(studs.length,nominalStuds.length,id+' stud count');assert(studs.every((p,i)=>near(p,nominalStuds[i])),id+' stud base mismatch');
  if(def){
   assert.equal(part.def.length,def.length);assert.equal(part.def.width,def.width);
   assert(near(mapped.min,[-10,-8,-10])&&near(mapped.max,[20*def.length-10,4,20*def.width-10]),id+' source envelope mismatch');
   r.anchor='All '+studs.length+' source top stud bases map to nominal 20 LDU grid; top y=0, underside y=-8; source complete envelope includes 4 LDU studs.';
  }else if(id==='32000'){
   assert(near(mapped.min,[-10,-14,-10])&&near(mapped.max,[30,14,10]),id+' envelope mismatch');
   const ports=sourcePorts(b,r);assert.equal(ports.length,2);for(const p of part.ports){assert(ports.some(q=>q.type===p.type&&near(q.center,p.center)&&Math.abs(q.axis[2])===1));assert(boreClear(g,r,p),'Source bore ray obstructed');}
   r.anchor='Both source bore mouths at z=±10 LDU centre on local x=0,20 y=0; two stud bases y=10, underside y=-14.';
  }else{
   assert(near(mapped.min,[-8,-8,-10])&&near(mapped.max,[8,8,14]),id+' envelope mismatch');
   const shaft=primitives(b,['connect.dat']);assert.equal(shaft.length,1);assert(near(anchorPoint(shaft[0].p),[0,0,10]));
   r.anchor='Source collar/stud base at native X=0 maps to local z=10; pin spans native X=-20..0, stud projects to +4. Source collar radius 8 LDU exceeds nominal rod proxy.';
  }
  registry[id]={...r,source:'https://library.ldraw.org/parts/list?tableSearch='+modelId+'.dat',sourceRootSha256:hash(b.files[b.root]),sourceBundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),boundsLdu:{center:g.center,size:g.size}};
  console.log(id,modelId,'verified source stud bases',studs.length,'and full source bounds');
 }
 return registry;
}
if(require.main===module){
 const registry=verify(process.argv[2]);if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(registry,null,2)+'\n');
 if(process.argv.includes('--verify-registry')){const actual=require('../cad-native-parts').parts;for(const [id,r] of Object.entries(registry))assert.deepEqual(actual[id],r,'Pinned source mapping changed for '+id);}
}
module.exports=verify;

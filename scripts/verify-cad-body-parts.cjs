// Validate hand-authored nominal connector anchors and conservative envelopes
// against the pinned source bundles. No source geometry is stored in the repo.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),L=require('../ldraw-preview'),C=require('../connections'),R=require('../cad-native-parts'),manifest=require('./ldraw-cad-body.json');
const mul=(m,p)=>[0,1,2].map(i=>p.reduce((s,v,j)=>s+m[3*i+j]*v,0)),add=(a,b)=>a.map((v,i)=>v+b[i]),compose=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>[0,1,2].reduce((s,k)=>s+a[3*i+k]*b[3*k+j],0))),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),hash=s=>crypto.createHash('sha256').update(s).digest('hex'),axis=[0,0,1],along=[1,0,0],I=[1,0,0,0,1,0,0,0,1];
function sourcePorts(bundle,r){
 const ports=[],mouths=[];
 function walk(file,m,t,depth=0){
  assert(depth<40);
  for(const line of bundle.files[file].split(/\r?\n/)){
   const a=line.trim().split(/\s+/);if(a[0]!=='1')continue;
   const name=a.slice(14).join(' ').replace(/\\/g,'/').toLowerCase(),b=a.slice(2,14).map(Number),p=add(t,mul(m,b.slice(0,3))),q=compose(m,b.slice(3));
   if(['connhole.dat','connhol3.dat','beamhole.dat','axlehol4.dat'].includes(name)){
    const center=add(p,mul(q,[0,name==='axlehol4.dat'?.5:0,0])),direction=mul(r.matrix,mul(q,[0,1,0]));
    ports.push({center:add(mul(r.matrix,center),r.offset).map(v=>v/20),axis:direction.map(v=>v/Math.hypot(...direction)),type:name==='axlehol4.dat'?'cross':'round'});
   }else if(name==='peghole.dat'){
    // A full thick bore is nominated only when both opposed entrance
    // primitives are present, exactly 20 LDU apart on a common axis.
    const d=mul(q,[0,1,0]);if(Math.abs(Math.hypot(...d)-1)<1e-6)mouths.push({p,d});
   }else{const next=[file.slice(0,file.lastIndexOf('/')+1)+name,'parts/'+name,'p/'+name].find(n=>Object.hasOwn(bundle.files,n));assert(next,'Missing '+name);if(next.startsWith('parts/'))walk(next,q,p,depth+1);}
  }
 }
 walk(bundle.root,I,[0,0,0]);
 for(const a of mouths)for(const b of mouths){
  if(dot(a.d,b.d)>-1+1e-6||!add(a.p,a.d.map(v=>20*v)).every((v,i)=>Math.abs(v-b.p[i])<1e-6))continue;
  const center=add(a.p,a.d.map(v=>10*v)),axis=mul(r.matrix,a.d);
  const port={center:add(mul(r.matrix,center),r.offset).map(v=>v/20),axis,type:'round'};
  if(!ports.some(q=>q.type==='round'&&Math.abs(dot(q.axis,axis))>1-1e-6&&q.center.every((v,i)=>Math.abs(v-port.center[i])<1e-6)))ports.push(port);
 }
 return ports;
}
// Sample the interior of each newly exposed round bore with nine full-depth
// parallel axial rays on a 0.2-stud disk. This checks for a blocking source
// surface, not measured pin tolerances, insertion force or exact collision.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function boreClear(g,r,port){
 const d=port.axis,u=[1,0,0],v=[0,1,0];assert(Math.abs(d[2])===1);
 const offsets=[[0,0],...Array.from({length:8},(_,i)=>[.2*Math.cos(i*Math.PI/4),.2*Math.sin(i*Math.PI/4)])];
 const triangles=[];for(let i=0;i<g.faces.length;i+=12)triangles.push([0,3,6].map(j=>add(mul(r.matrix,Array.from(g.faces.slice(i+j,i+j+3))),r.offset).map(x=>x/20)));
 for(const [x,y] of offsets){
  const o=port.center.map((n,i)=>n+x*u[i]+y*v[i]-.501*d[i]);
  for(const [a,b,c] of triangles){const e=sub(b,a),f=sub(c,a),h=cross(d,f),det=dot(e,h);if(Math.abs(det)<1e-9)continue;
   const s=sub(o,a),s1=dot(s,h)/det;if(s1< -1e-7||s1>1+1e-7)continue;
   const q=cross(s,e),s2=dot(d,q)/det,t=dot(f,q)/det;if(s2>=-1e-7&&s1+s2<=1+1e-7&&t>=0&&t<=1.002) return false;
  }
 }
 return true;
}
function verify(folder){
 for(const id of manifest.models){
  const b=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(folder,id+'.json.gz')))),r=R.parts[id],g=L.parse(b),part=C.place({id,part:id,position:[0,0,0],axis,along});
  assert.equal(hash(b.files[b.root]),r.sourceRootSha256);
  assert.equal(hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),r.sourceBundleSha256);
  assert.deepEqual({center:g.center,size:g.size},r.boundsLdu);
  const ports=sourcePorts(b,r);
  for(const p of part.ports)assert(ports.some(q=>q.type===p.type&&Math.abs(dot(q.axis,p.axis))>1-1e-6&&q.center.every((v,i)=>Math.abs(v-p.center[i])<1e-5)),id+' unmatched nominal port '+JSON.stringify(p));
  if(id==='60483'||part.def.cadPalette||part.def.cadSkin)for(const p of part.ports.filter(p=>p.type==='round'))assert(boreClear(g,r,p),id+' obstructed round bore '+JSON.stringify(p));
  // Sample each triangle on a barycentric lattice; this is evidence of
  // containment, NOT mathematically exhaustive mesh collision validation.
  let samples=0;
  for(let i=0;i<g.faces.length;i+=12){
   const v=[0,3,6].map(j=>add(mul(r.matrix,Array.from(g.faces.slice(i+j,i+j+3))),r.offset).map(x=>x/20));
   for(let a=0;a<=4;a++)for(let b=0;b<=4-a;b++){
    const p=v[0].map((n,j)=>(a*n+b*v[1][j]+(4-a-b)*v[2][j])/4);
    assert(part.cells.some(c=>p.every((n,j)=>n>=c.box.min[j]-1e-5&&n<=c.box.max[j]+1e-5)),id+' envelope miss '+p.join(','));
    samples++;
   }
  }
  console.log(id,part.ports.length+' exact nominal port centres/axes;',samples+' CAD surface samples inside reserved boxes');
 }
}
if(require.main===module)verify(process.argv[2]);module.exports=verify;module.exports.sourcePorts=sourcePorts;module.exports.boreClear=boreClear;

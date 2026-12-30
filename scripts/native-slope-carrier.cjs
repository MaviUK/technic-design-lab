'use strict';
/* Verify exact stock slope and original two-stud carrier, using pinned source
 * meshes and independently retrieved official archive. Samples are rigid
 * geometry diagnostics only, not a clutch-force or tolerance certification. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),Native=require('../cad-native-parts'),Assets=require('../car-browser-native-assets'),C=require('../connections'),B=require('../cad-bridge'),Access=require('../car-candidate-access');
const root=path.resolve(__dirname,'..');
function localTriangles(mesh,info){const f=mesh.faces,r=info.matrix,t=info.offset,tri=[];for(let i=0;i<f.length;i+=12)tri.push([0,3,6].map(j=>t.map((n,k)=>n+r[k*3]*f[i+j]+r[k*3+1]*f[i+j+1]+r[k*3+2]*f[i+j+2])));return tri;}
function heights(tri,x,z){const ys=[];for(const [a,b,c] of tri){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),dx=x-a[0],dz=z-a[2],det=u[0]*v[2]-u[2]*v[0];if(Math.abs(det)<1e-8)continue;const s=(dx*v[2]-dz*v[0])/det,t=(u[0]*dz-u[2]*dx)/det;if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7)ys.push(a[1]+s*u[1]+t*v[1]);}return ys.sort((a,b)=>a-b);}
(async()=>{const archive=process.argv[2],mesh=await Assets.load(async n=>new Response(fs.readFileSync(path.resolve(root,n))));const expectedModels=[...new Set(Object.values(Native.parts).map(p=>p.modelId))].sort();A(expectedModels.length>=93);A.deepEqual([...mesh.keys()].sort(),expectedModels,'Exact mapped native source set changed.');
const source=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(root,'cad-native-bundles','source-15.json.gz'))))['3040b'];A.equal(source.root,'parts/3040b.dat');
if(archive){for(const [name,contents] of Object.entries(source.files)){A(/^(parts|p)\/[a-z0-9_.\/-]+$/.test(name)&&!name.includes('..'));A.equal(fs.readFileSync(path.resolve(archive,name),'utf8'),contents,'Exact official archive dependency changed: '+name);}}
const slope=localTriangles(mesh.get('3040b'),Native.parts['3040b']),carrier=localTriangles(mesh.get('32000'),Native.parts['32000']);const samples=[];
for(const seat of [0,20])for(const [x,z] of [[0,0],[4,0],[-4,0],[0,4],[0,-4],[3,3],[-3,3],[3,-3],[-3,-3]]){const ys=heights(slope,seat+x,z),cs=heights(carrier,seat+x,z),clear=ys[0],stud=cs.at(-1)-10;A.equal(stud,x===0&&z===0?0:4);A(clear>=6&&clear>=stud);samples.push({seat,x,z,firstSourceSurfaceLdu:clear,studLdu:stud,nominalGapLdu:clear-stud});}
A.equal(heights(slope,0,0).at(-1),28);A.equal(heights(slope,20,0).at(-1),14);
for(const dir of [1,-1]){const a={id:'carrier',part:'32000',position:[3,5,7],axis:[0,0,dir],along:[dir,0,0],colour_key:'unspecified'},b={...a,id:'slope',part:'3040b',position:[3,5.5,7]},ps=[a,b],valid=C.validateAssembly(ps);A(valid.ok);A.equal(valid.mates.length,2);A(valid.mates.every(m=>m.type==='stud-clutch'));A(B.audit(ps).complete&&B.verifyRoundTrip(ps).unchanged);
const proof=await Access.review({id:'slope-carrier-'+dir,placements:ps});A.equal(proof.report.status,Access.complete);A.equal(proof.report.stats.residualParts,0);A.deepEqual(B.parseLdr(proof.chaptersLdr).inventory,proof.report.nativeInventory);}
console.log('SLOPE_CARRIER_NATIVE '+JSON.stringify({entries:mesh.size,archiveExact:!!archive,samples,minSampledNominalGapLdu:Math.min(...samples.map(x=>x.nominalGapLdu)),mirrorOrientations:2,physicalFitCertified:false}));})().catch(e=>{console.error(e);process.exitCode=1;});

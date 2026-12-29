'use strict';
/* Source-depth seat coupons for the two new actual stock pieces. All
 * transforms and exact mate sets replay independently from archive meshes. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),z=require('node:zlib'),Native=require('../cad-native-parts'),Assets=require('../car-browser-native-assets'),C=require('../connections'),B=require('../cad-bridge'),Access=require('../car-candidate-access'),Clash=require('../cad-graft-source-clash');
const root=P.resolve(__dirname,'..'),archive=P.resolve(process.argv[2]),out=P.resolve(process.argv[3]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function tri(mesh,info){const f=mesh.faces,r=info.matrix,t=info.offset,out=[];for(let i=0;i<f.length;i+=12)out.push([0,3,6].map(j=>t.map((n,k)=>n+r[k*3]*f[i+j]+r[k*3+1]*f[i+j+1]+r[k*3+2]*f[i+j+2])));return out;}
function heights(tr,x,z){const ys=[];for(const [a,b,c] of tr){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),dx=x-a[0],dz=z-a[2],det=u[0]*v[2]-u[2]*v[0];if(Math.abs(det)<1e-8)continue;const s=(dx*v[2]-dz*v[0])/det,t=(u[0]*dz-u[2]*dx)/det;if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7)ys.push(a[1]+s*u[1]+t*v[1]);}return ys.sort((a,b)=>a-b);}
(async()=>{
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n)))),manifest=require('../cad-native-bundles/manifest.json');A.equal(mesh.size,95);A.deepEqual(manifest.chunks.at(-1).models,['3710','54200']);const data=JSON.parse(z.gunzipSync(fs.readFileSync(P.join(root,'cad-native-bundles',manifest.chunks.at(-1).file))));
 for(const [id,b] of Object.entries(data))for(const [name,content] of Object.entries(b.files)){A(/^(parts|p)\/[a-z0-9_.\/-]+$/.test(name)&&!name.includes('..'));A.equal(fs.readFileSync(P.resolve(archive,name),'utf8'),content,id+' exact archive dependency '+name);}
 const carrier=tri(mesh.get('32000'),Native.parts['32000']),samples=[],coupons=[],clash=Clash.create(mesh);
 for(const id of ['3710','54200']){
  const info=Native.parts[id],form=tri(mesh.get(id),info),plate=id==='3710',seatPositions=plate?[0,20,40,60]:[0],yoff=plate?18:10;
  for(const seat of seatPositions)for(const [x,z] of [[0,0],[4,0],[-4,0],[0,4],[0,-4],[3,3],[-3,3],[3,-3],[-3,-3]]){
   const surface=heights(form,seat+x,z),steel=heights(carrier,(seat%40)+x,z).at(-1)-yoff,first=surface[0];A(Number.isFinite(first)&&Number.isFinite(steel));samples.push({id,seat,x,z,firstSurfaceLdu:first,sourceStudTopLdu:steel,gapLdu:first-steel});
  }
  for(const dir of [1,-1]){
   const raw=(name,part,x,y)=>({id:name,part,position:[3+dir*x,y,7],axis:[0,0,dir],along:[dir,0,0],colour_key:'unspecified'}),hosts=plate?[raw('first','32000',0,5),raw('second','32000',2,5)]:[raw('first','32000',0,5)],parts=plate?[raw('stock','3710',0,5.9)]:[raw('stock-a','54200',0,5.5),raw('stock-b','54200',1,5.5)],rows=hosts.concat(parts),v=C.validateAssembly(rows);
   A(v.ok&&v.components.length===1,JSON.stringify(v.issues));A.equal(v.mates.filter(m=>m.type==='stud-clutch').length,plate?4:2);A(B.audit(rows).complete&&B.verifyRoundTrip(rows).unchanged);// The single original host is connected. The second carrier (for the
   // 1x4 plate) is part of the tested graft; all affected pairs are screened.
   const native=clash.screen(hosts.slice(0,1),rows);A(native.eligible,JSON.stringify(native.nonMatingPositiveSurfaceIntersections));
   const access=await Access.review({id:'stock-shape-'+id+'-'+dir,placements:rows});A.equal(access.report.status,Access.complete);A.equal(access.report.stats.residualParts,0);A(same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory));coupons.push({id,dir,parts:rows.length,studMates:v.mates.length,nonMatingSourceIntersections:native.nonMatingPositiveSurfaceIntersections.length,chapters:access.report.chapters.length});
  }
 }
 const report={models:mesh.size,samples,coupons,minimumSampleGapLdu:Math.min(...samples.map(s=>s.gapLdu)),physicalFitCertified:false,sourceContinuousMotionAccepted:false};fs.writeFileSync(P.join(out,'seat-coupon-evidence.json'),JSON.stringify(report));console.log('ADDED_STOCK_SEAT_COUPONS '+JSON.stringify(report));A(samples.every(s=>s.gapLdu>=-1e-6),'source stud interior crosses sampled stock solid');
})().catch(e=>{console.error(e);process.exitCode=1;});

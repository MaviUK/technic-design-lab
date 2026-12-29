/* Research diagnostic: a confirmed triangle intersection is confined to a
 * given seating plane only when the two triangles occupy opposite closed
 * halfspaces. No source collision gate is relaxed by this script. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),B=require('../cad-bridge'),S=require('../cad-source-surface'),Assets=require('../car-browser-native-assets'),Local=require('../car-pickup-local-support'),Panel=require('../car-pickup-cross-panel-repair');
const E=1e-5,planes=[-210,-270],near=(a,b)=>Math.abs(a-b)<=E,half=(x,y,p)=>{const u=x.v.map(t=>t[1]),v=y.v.map(t=>t[1]);return u.some(t=>near(t,p))&&v.some(t=>near(t,p))&&((u.every(t=>t<=p+E)&&v.every(t=>t>=p-E))||(v.every(t=>t<=p+E)&&u.every(t=>t>=p-E)));};
A(half(S.triangle([[0,0,0],[1,0,0],[0,-1,0]]),S.triangle([[0,0,0],[1,0,0],[0,1,0]]),0));
A(!half(S.triangle([[0,-1,0],[1,1,0],[0,1,0]]),S.triangle([[0,-1,0],[1,1,0],[0,0,1]]),0));
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),model=read('model'),parent=model.result;A.equal(model.profile,'pickup');A.equal(parent.placements.length,457);
 const assets=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),layout=Local.prepare(parent),p=Local.enumerate(layout).results[0],lower=Local.apply(parent,layout,p),g=Panel.prepare(lower),plans=Panel.enumerate(g,{maxPlans:42}).results;A.equal(plans.length,42);
 const matrix=(r,v)=>r.position.map((x,i)=>x+v.reduce((a,k,j)=>a+r.matrix[i*3+j]*k,0)),mesh=r=>{const f=assets.get(r.modelId).faces,out=[];for(let i=0;i<f.length;i+=12)out.push([0,3,6].map(j=>matrix(r,[f[i+j],f[i+j+1],f[i+j+2]])));return out;};
 const rows=[];
 function classify(tag,layout,frame,piece){
  const records=B.exportModel(layout.placements).records,by=new Map(records.map(r=>[r.id,r])),a=by.get(frame),b=by.get(piece);A(a&&b);
  const idx=S.index(mesh(a)),m=mesh(b),planeCounts=[0,0],unknown=[],counts={intersection:0,planeConfined:0,unresolved:0};
  for(const vs of m){const t=S.triangle(vs);for(const q of idx.query(t,0))if(S.intersects(q,t)){counts.intersection++;const p=planes.findIndex(v=>half(q,t,v));if(p>=0){counts.planeConfined++;planeCounts[p]++;}else{counts.unresolved++;if(unknown.length<5)unknown.push({a:q.v,b:t.v});}}}
  A(counts.intersection>0);A.equal(counts.intersection,counts.planeConfined+counts.unresolved);const result={tag,frame,piece,source:[a.modelId,b.modelId],planesLdu:planes,planeCounts,...counts,unknown,physicalFitCertified:false,gateChanged:false,releaseEligible:false};rows.push(result);console.log('PICKUP_NATIVE_CONTACT_PLANE '+JSON.stringify({tag,frame,piece,source:result.source,planeCounts,...counts,unknown:unknown.slice(0,1)}));
 }
 for(const [j,sign] of ['-1','1'].entries()){const frame='upper-bonnet-support-1-'+sign,classId='regional-shell-1-'+(j===0?1:0);classify('original',lower,frame,classId);}
 // Compare several open-panel variants to the exact original frame; all four
 // reported pair IDs are required to reproduce the prior source screen.
 for(const j of [0,1,2,17,41]){const x=Panel.apply(lower,g,plans[j]);A(x);for(const row of [0,2])for(const [k,sign] of ['-1','1'].entries())classify('replacement-'+j,x,'upper-bonnet-support-1-'+sign,'open-cross-panel-row-'+row+'-'+k);}
 fs.writeFileSync(P.join(dir,'contact-plane-report.json'),JSON.stringify({rows,physicalFitCertified:false,gateChanged:false,releaseEligible:false},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});

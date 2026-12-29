/* Original pickup local support diagnosis. An exact source surface overlap
 * investigation, not a candidate release or physical fit proof. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),S=require('../cad-source-surface'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),Local=require('../car-pickup-local-support'),Access=require('../car-candidate-access');
const flags={physicalFitCertified:false,releaseEligible:false},ids=['upper-bonnet-support-1--1','upper-bonnet-support-1-1'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function nativeTriangles(record,mesh){const f=mesh.faces,t=[];for(let i=0;i<f.length;i+=12)t.push([0,3,6].map(j=>record.position.map((n,a)=>n+f[i+j]*record.matrix[a*3]+f[i+j+1]*record.matrix[a*3+1]+f[i+j+2]*record.matrix[a*3+2])));return t;}
function surfacePair(a,b,meshes){const ar=B.exportModel([a]).records[0],br=B.exportModel([b]).records[0],x=S.index(nativeTriangles(ar,meshes.get(ar.modelId))),y=nativeTriangles(br,meshes.get(br.modelId)),rows=[],toEngine=p=>[p[0]/20,-p[1]/20,-p[2]/20];let intersectionPairs=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const v of y){const t=S.triangle(v);if(!t.valid)continue;for(const q of x.query(t,0)){if(!S.intersects(q,t))continue;intersectionPairs++;const min=q.min.map((n,i)=>Math.max(n,t.min[i])),max=q.max.map((n,i)=>Math.min(n,t.max[i])),points=[toEngine(min),toEngine(max)];
 for(const p of points)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);}
 if(rows.length<12)rows.push({frameTriangle:q.v.map(toEngine),otherTriangle:t.v.map(toEngine),intersectionAabb:[min,max]});}}
 return {a:a.id,b:b.id,sourceModels:[ar.modelId,br.modelId],intersectionPairs,possibleWitnessRegionStuds:intersectionPairs?{min:lo,max:hi}:null,examples:rows,...flags};}
function ports(layout,selected){const v=C.validateAssembly(layout.placements),by=new Map(layout.placements.map(p=>[p.id,p]));A(v.ok);return selected.map(id=>{
 const p=by.get(id);A(p);const q=C.place(p),contacts=v.mates.filter(m=>m.host===id||m.shaft===id).map(m=>{const other=by.get(m.host===id?m.shaft:m.host),host=m.host===id?q:C.place(other),port=host.ports.find(r=>r.index===m.port);return {mate:m,other,port:port?{index:port.index,type:port.type,center:port.center,axis:port.axis,depth:port.depth}:null};});return {placement:p,ports:q.ports.map(r=>({index:r.index,type:r.type,center:r.center,axis:r.axis,depth:r.depth})),contacts};});}
(async()=>{
 const [dir,out]=process.argv.slice(2),read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),b=read('model'),job=read('refinement-job'),old=read('pickup-local-bonnet-report'),parent=b.result,base=job.base;
 A.equal(b.profile,'pickup');A.equal(parent.placements.length,457);A.equal(old.stats.enumerated,72);A.equal(old.stats.allSourcePassed,0);
 const g=Local.prepare(parent),plans=Local.enumerate(g);A.equal(plans.results.length,old.rows.length);A.deepEqual(plans.results[0].rows,old.rows[0].rows);A.deepEqual(plans.results[0].joins,old.rows[0].joins);const x=Local.apply(parent,g,plans.results[0]);A(x);
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),clash=Clash.create(meshes).screen(base.placements,x.placements),by=new Map(x.placements.map(p=>[p.id,p]));
 A.equal(clash.nonMatingPositiveSurfaceIntersections.length,2);
 const remaining=clash.nonMatingPositiveSurfaceIntersections.map(r=>{const pair=r.pair.split('/'),id=pair.find(i=>ids.includes(i));A(id,'Unexpected inherited pair: '+r.pair);const panel=pair.find(i=>i!==id);return {pair:r.pair,frame:id,panel,source:surfacePair(by.get(id),by.get(panel),meshes)};});
 const selected=ports(x,ids.concat(remaining.map(r=>r.panel))),frameRequirements=selected.filter(r=>ids.includes(r.placement.id)),layoutMates=C.validateAssembly(x.placements).mates;
 console.log('PICKUP_UPPER_EXACT_CONTACTS '+JSON.stringify(frameRequirements));console.log('PICKUP_UPPER_PANEL_CONTACTS '+JSON.stringify(selected.filter(r=>!ids.includes(r.placement.id))));console.log('PICKUP_UPPER_SOURCE_INTERSECTIONS '+JSON.stringify(remaining.map(r=>({...r,source:{...r.source,examples:undefined}}))));
 let courseOnly;try{const spec=Local.geometry(ids.map(id=>by.get(id)),layoutMates,x.placements.filter(p=>!ids.includes(p.id))),result=Local.enumerate(spec,{maxPlans:40});courseOnly={compatible:true,stats:result.stats,plans:result.results.length,sample:result.results[0]?.rows??null};}catch(e){courseOnly={compatible:false,reason:e.message};}
 const report={schema:'technic-pickup-upper-support-diagnostic-v1',originalParts:parent.placements.length,lowerOnlyParts:x.placements.length,remaining,selected,courseOnly,...flags};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'upper-support-diagnostic.json'),JSON.stringify(report));console.log('PICKUP_UPPER_COURSE_COMPATIBILITY '+JSON.stringify(courseOnly));
 // Access diagnosis of the otherwise source-preserving but clashing lower
 // substitution; never output an instruction file or claim acceptance.
 const access=await Access.review({id:'pickup-lower-only-diagnostic',placements:x.placements},console.log);report.lowerOnlyAccess={status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length,issues:access.report.issues??[]};fs.writeFileSync(P.join(out,'upper-support-diagnostic.json'),JSON.stringify(report));console.log('PICKUP_LOWER_ONLY_ACCESS '+JSON.stringify(report.lowerOnlyAccess));
})().catch(e=>{console.error(e);process.exitCode=1});

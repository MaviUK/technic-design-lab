'use strict';
const A=require('node:assert/strict'),P=require('node:path'),Core=require('../car-photo-model'),F=require('./original-mesh-vehicle-fixtures'),Features=require('../car-feature-reference'),Next=require('../car-observed-window-intake'),H=require('../car-access-sha256'),Old=require(P.resolve(process.argv[2]));
const cases=['crossover','van','roadster','hatchback','pickup','coupe','estate'],roles=['side-window','windscreen','rear-window'];
function create(name,blank=false,override=null){const g=F.mesh(name);if(override)g.config={...g.config,paint:override};if(blank)g.triangles=g.triangles.map(t=>t.role==='glass'?{...t,role:'paint'}:t);const images={},p={};
 for(const [key,v] of Object.entries({side:'left',front:'front',oppositeEnd:'rear',top:'top'})){const im=F.render(g,v);images[key]=im;const raw=Core.analyse(im,{view:key==='side'?'side':key==='top'?'top':'front',includeMask:true});A.deepEqual(raw.foregroundMask,im.mask);p[key]=Core.foregroundRuns.attach(raw);}
 const source={...Object.fromEntries(Object.keys(p).map(k=>[k,{basis:'uploaded-photo',profile:p[k],...(k==='oppositeEnd'?{role:'rear'}:{})}])),uploadedEndRole:'front',frontDirection:'left',topReversed:false},ref=k=>({pixels:images[k],profile:p[k]}),paint=p.side.colour,cues=Features.inspect({side:ref('side'),front:ref('front'),rear:ref('oppositeEnd'),paint});
 return {source,images,paint,cues};
}
function review(job){const report=Next.capture(job),rows=Next.verify(job.source,JSON.parse(JSON.stringify(report)));A(!report.semanticRecognitionCertified&&!report.transparentGlassVerified&&!report.physicalFitCertified);for(const x of rows.filter(v=>v.accepted)){const i=job.images[x.key],truth=i.roleNames.indexOf('glass');A.equal(x.mask.reduce((n,v,k)=>n+(v&&i.roleMap[k]===truth?1:0),0),x.count,x.view+' false colour pixel');}return {report,rows};}
function exact(a,b){for(let i=0;i<a.length;i++){const x=a[i],y=b[i];A.equal(x.accepted,y.accepted);if(x.accepted){A.deepEqual(x.mask,y.mask);A.equal(x.count,y.count);A.deepEqual(x.rgb,y.rgb);}}}
const expected=[9988,8422,9434,14113],summary=[];
for(const name of cases){const job=create(name),prior=Old.verify(job.source,Old.capture(job)),{report,rows}=review(job);
 if(name==='crossover'){
   A(prior.every(x=>!x.accepted));A.deepEqual(rows.map(x=>x.count),expected);A(rows.every(x=>x.contrast));
   for(const role of roles){const r=review({...job,cues:{...job.cues,features:job.cues.features.filter(x=>x.role!==role)}});A(r.rows.every(x=>!x.accepted),'All three unambiguous contrast cues are required');}
   for(const mutate of [r=>r.views[0].contrast.strong=0,r=>delete r.views[1].contrast,r=>delete r.views[3].contrast]){
     const bad=JSON.parse(JSON.stringify(report));mutate(bad);bad.observationIdentity=H.hash(JSON.stringify([bad.schema,bad.sourceIdentity,bad.status,bad.cues,bad.views]));A.throws(()=>Next.verify(job.source,bad));
   }
 }else exact(prior,rows);
 const blank=create(name,true);A(review(blank).rows.every(x=>!x.accepted),name+' no-glass control was not withheld');summary.push({name,before:prior.map(x=>x.count??0),after:rows.map(x=>x.count??0)});
}
const colourVariants=[];for(const [paint,eligible] of [[[64,86,108],false],[[75,112,139],true],[[95,142,174],true],[[48,74,94],false],[[40,60,74],false]]){
 const j=create('crossover',false,paint),d=review(j).rows;A(eligible?d.every(x=>x.accepted):d.every(x=>!x.accepted));if(eligible)A.deepEqual(d.map(x=>x.count),expected);
 A(review(create('crossover',true,paint)).rows.every(x=>!x.accepted));colourVariants.push({paint,accepted:d.map(x=>x.count??0)});
}
console.log('CORROBORATED_PAINT_CONTRAST '+JSON.stringify({summary,colourVariants,threeIndependentCueRequirement:true,tamperRejected:true,allSevenNoGlassControls:true,semanticRecognitionCertified:false,transparentGlassVerified:false,physicalFitCertified:false}));

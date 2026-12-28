/* New, independently authored hatchback, pickup and van silhouette fixtures.
   All four references enter the actual baseline reconstruction and body ranking.
   No real photographs, copied sets, calibrated depth or physical acceptance. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),Target=require('../car-vehicle-target'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),N=require('../car-nine-view-evaluation'),C=require('../connections'),B=require('../cad-bridge');
const shapes={
 hatchback:{length:4250,width:1800,side:[[20,103],[20,78],[74,71],[112,42],[208,39],[249,53],[287,72],[300,86],[300,103]],top:[[20,33],[68,53],[140,57],[240,55],[300,42]],front:[[.00,.28],[.10,.35],[.39,.45],[.57,.50],[.82,.47],[1,.43]],rear:[[.00,.35],[.18,.42],[.49,.48],[.68,.50],[.88,.47],[1,.43]]},
 pickup:{length:5050,width:1940,side:[[20,105],[20,75],[72,68],[100,42],[160,38],[183,48],[199,72],[281,72],[300,78],[300,105]],top:[[20,44],[75,55],[116,58],[174,55],[239,58],[300,50]],front:[[0,.30],[.24,.35],[.44,.43],[.63,.50],[.83,.49],[1,.44]],rear:[[0,.32],[.25,.38],[.43,.45],[.55,.50],[.82,.49],[1,.44]]},
 van:{length:4800,width:1920,side:[[20,105],[20,66],[49,55],[81,24],[249,22],[285,31],[300,49],[300,105]],top:[[20,40],[80,55],[139,58],[254,58],[300,49]],front:[[0,.37],[.12,.44],[.43,.47],[.69,.50],[.85,.47],[1,.43]],rear:[[0,.43],[.12,.48],[.49,.50],[.82,.49],[1,.44]]}
};
const paint=[42,110,178,255],white=[255,255,255,255],tyre=[18,18,18,255];
function polygon(points,x,y){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[c,d]=points[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;}
function interp(points,x){if(x<points[0][0]||x>points.at(-1)[0])return 0;for(let i=1;i<points.length;i++)if(x<=points[i][0]){const [a,b]=points[i-1],[c,d]=points[i];return b+(d-b)*(x-a)/(c-a);}return 0;}
function image(width,height,fn){const data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(fn(x,y),(y*width+x)*4);return {width,height,data};}
const name=process.argv[2],dir=process.argv[3],p=shapes[name];A(p&&dir);fs.mkdirSync(dir,{recursive:true});
const side=Core.analyse(image(320,150,(x,y)=>[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2)?tyre:polygon(p.side,x,y)?paint:white));
const top=Core.analyse(image(320,150,(x,y)=>interp(p.top,x)>0&&Math.abs(y-75)<=interp(p.top,x)?paint:white),{view:'top'});
const h=110,w=Math.round(h*p.width/(p.length*side.bounds.height/side.bounds.width)),endProfiles=Object.fromEntries(['front','rear'].map(role=>[role,Core.analyse(image(w+20,h+20,(x,y)=>{const t=(y-10)/(h-1);return t>=0&&t<=1&&Math.abs(x-(w+20)/2)<=w*interp(p[role],t)?paint:white;}),{view:'front'})]));
const options={mode:'1:8',frontEnd:'left',realLengthMm:p.length,realWidthMm:p.width,topView:top};
const plan=Scale.plan(side,side.wheels,{...options,frontView:endProfiles.front}),swappedPlan=Scale.plan(side,side.wheels,{...options,frontView:endProfiles.rear});A.deepEqual(plan.dimensions,swappedPlan.dimensions);A.deepEqual(plan.target.stations,swappedPlan.target.stations);
const reconstruct=(pl,a,b)=>Target.reconstruct(pl,{primaryEnd:endProfiles[a],secondaryEnd:endProfiles[b],sideBasis:'uploaded-photo',topBasis:'uploaded-photo',endBasis:'uploaded-photo'}),target=reconstruct(plan,'front','rear'),swapped=reconstruct(swappedPlan,'rear','front');A.deepEqual(target.grid.n,swapped.grid.n);
const union=target.grid.cells.map((v,i)=>v|swapped.grid.cells[i]),intersection=target.grid.cells.map((v,i)=>v&swapped.grid.cells[i]),counts={front:target.occupied,rear:swapped.occupied,union:union.reduce((a,v)=>a+v,0),intersection:intersection.reduce((a,v)=>a+v,0)};
const diagnostic={counts,primaryClosure:target.summary.closure,swappedClosure:swapped.summary.closure,unionAgainstPrimary:Target.compareField(target,union),unionAgainstSwapped:Target.compareField(swapped,union),intersectionAgainstPrimary:Target.compareField(target,intersection),intersectionAgainstSwapped:Target.compareField(swapped,intersection),physicalFitCertified:false};
const source={side:{profile:side,basis:'uploaded-photo'},top:{profile:top,basis:'uploaded-photo'},front:{profile:endProfiles.front,basis:'uploaded-photo'},uploadedEndRole:'front',oppositeEnd:{profile:endProfiles.rear,basis:'uploaded-photo',role:'rear'},frontDirection:'left'};
const prepared=N.prepare(target,source),active=N.sourceEvaluator(prepared);A.equal(prepared.registered.filter(r=>r&&!r.clipped&&r.mask.some(Boolean)).length,4);
console.log('ACTUAL_FOUR_TARGET '+JSON.stringify({name,dimensions:plan.dimensions,photographicFixture:false,diagnostic}));

const Shape=require('../car-shape-hypotheses'),Packaging=require('../car-packaging');
const policies=[];
for(const policy of ['primary','agreement','permissive']){
 const opt=(a,b)=>({primaryEnd:endProfiles[a],secondaryEnd:endProfiles[b],sideBasis:'uploaded-photo',topBasis:'uploaded-photo',endBasis:'uploaded-photo',secondaryEndBasis:'uploaded-photo',pairedEndPolicy:policy});
 const x=Target.reconstruct(plan,opt('front','rear')),y=Target.reconstruct(swappedPlan,opt('rear','front'));
 if(policy!=='primary'){A.deepEqual(x.grid.cells,y.grid.cells);A.equal(x.occupied,policy==='agreement'?counts.intersection:counts.union);A(x.summary.pairedEndEvidence.disagreementPercent>=0);}
 const fixed=N.prepare(x,source);
 for(const id of ['left','front','rear','overhead']){const i=fixed.frames.findIndex(k=>k.pose.id===id);A.deepEqual(fixed.frames[i],prepared.frames[i]);A.deepEqual(fixed.registered[i],prepared.registered[i]);}
 try{const shape=Shape.generate(x,plan),pack=Packaging.generate(x,plan,shape),s={policy,occupied:x.occupied,closure:x.summary.closure,pairedEndEvidence:x.summary.pairedEndEvidence??null,shape:shape.summary,pack:pack.summary,physicalFitCertified:false};policies.push(s);console.log('PAIRED_END_POLICY '+JSON.stringify({name,policy,occupied:x.occupied,closure:x.summary.closure,pairedEndEvidence:s.pairedEndEvidence,selectedShape:shape.selectedId,packages:pack.packages.map(p=>({id:p.id,complete:p.complete})),candidates:pack.candidates.map(p=>({id:p.id,parts:p.placements.length,status:p.summary?.status}))}));}
 catch(e){policies.push({policy,occupied:x.occupied,closure:x.summary.closure,reason:e.message,physicalFitCertified:false});console.log('PAIRED_END_POLICY_WITHHELD '+JSON.stringify(policies.at(-1)));}
}
A.throws(()=>Target.reconstruct(plan,{primaryEnd:endProfiles.front,secondaryEnd:endProfiles.rear,secondaryEndBasis:'generated',endBasis:'uploaded-photo',pairedEndPolicy:'agreement'}),/independently assigned/);
fs.writeFileSync(path.join(dir,'paired-end-policies.json'),JSON.stringify({profile:name,policies,diagnostic,physicalFitCertified:false}));

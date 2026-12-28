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
const dark=[28,34,42,255],neutral=[196,196,196,255],red=[220,28,31,255];
const sidePixels=image(320,150,(x,y)=>[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2)?tyre:polygon(p.side,x,y)?(x>112&&x<(name==='pickup'?155:207)&&y>47&&y<62?dark:paint):white),side=Core.analyse(sidePixels);
const top=Core.analyse(image(320,150,(x,y)=>interp(p.top,x)>0&&Math.abs(y-75)<=interp(p.top,x)?paint:white),{view:'top'});
const h=110,w=Math.round(h*p.width/(p.length*side.bounds.height/side.bounds.width)),rect=(x,y,l,t,r,b)=>x>=l&&x<r&&y>=t&&y<b,endPixels=Object.fromEntries(['front','rear'].map(role=>[role,image(w+20,h+20,(x,y)=>{const t=(y-10)/(h-1),u=(x-10)/w,xx=u*80,yy=t*64;if(t<0||t>1||Math.abs(x-(w+20)/2)>w*interp(p[role],t))return white;
 if(rect(xx,yy,20,7,60,22))return dark;
 if(role==='front'&&rect(xx,yy,26,34,54,43))return dark;
 const lamp=rect(xx,yy,12,36,24,43)||rect(xx,yy,56,36,68,43);
 if(role==='front'&&lamp)return neutral;
 if(role==='rear'&&(name==='van'?rect(xx,yy,10,36,70,40):lamp))return red;
 if(rect(xx,yy,9,51,71,55))return neutral;
 return paint;})])),endProfiles=Object.fromEntries(Object.entries(endPixels).map(([role,pixels])=>[role,Core.analyse(pixels,{view:'front'})]));
const options={mode:'1:8',frontEnd:'left',realLengthMm:p.length,realWidthMm:p.width,topView:top};
const plan=Scale.plan(side,side.wheels,{...options,frontView:endProfiles.front}),swappedPlan=Scale.plan(side,side.wheels,{...options,frontView:endProfiles.rear});A.deepEqual(plan.dimensions,swappedPlan.dimensions);A.deepEqual(plan.target.stations,swappedPlan.target.stations);
const reconstruct=(pl,a,b)=>Target.reconstruct(pl,{primaryEnd:endProfiles[a],secondaryEnd:endProfiles[b],sideBasis:'uploaded-photo',topBasis:'uploaded-photo',endBasis:'uploaded-photo'}),target=reconstruct(plan,'front','rear'),swapped=reconstruct(swappedPlan,'rear','front');A.deepEqual(target.grid.n,swapped.grid.n);
const union=target.grid.cells.map((v,i)=>v|swapped.grid.cells[i]),intersection=target.grid.cells.map((v,i)=>v&swapped.grid.cells[i]),counts={front:target.occupied,rear:swapped.occupied,union:union.reduce((a,v)=>a+v,0),intersection:intersection.reduce((a,v)=>a+v,0)};
const diagnostic={counts,primaryClosure:target.summary.closure,swappedClosure:swapped.summary.closure,unionAgainstPrimary:Target.compareField(target,union),unionAgainstSwapped:Target.compareField(swapped,union),intersectionAgainstPrimary:Target.compareField(target,intersection),intersectionAgainstSwapped:Target.compareField(swapped,intersection),physicalFitCertified:false};
const source={side:{profile:side,basis:'uploaded-photo'},top:{profile:top,basis:'uploaded-photo'},front:{profile:endProfiles.front,basis:'uploaded-photo'},uploadedEndRole:'front',oppositeEnd:{profile:endProfiles.rear,basis:'uploaded-photo',role:'rear'},frontDirection:'left'};
const prepared=N.prepare(target,source),active=N.sourceEvaluator(prepared);A.equal(prepared.registered.filter(r=>r&&!r.clipped&&r.mask.some(Boolean)).length,4);
console.log('ACTUAL_FOUR_TARGET '+JSON.stringify({name,dimensions:plan.dimensions,photographicFixture:false,diagnostic}));
const base=Mount.attach(Scale.build(plan));A(C.validateAssembly(base.placements).ok);
const Features=require('../car-feature-reference'),Fascia=require('../car-fascia'),cues=Features.inspect({side:{pixels:sidePixels,profile:side},front:{pixels:endPixels.front,profile:endProfiles.front},rear:{pixels:endPixels.rear,profile:endProfiles.rear},paint:side.colour});A(cues.features.some(f=>f.role==='headlight')&&cues.features.some(f=>f.role==='rear-lamp'),'Original synthetic contrast cues not detected.');
const result=Accuracy.assembleBodyFirst(base,Skin,cues,Fascia,{photoEvaluator:active,regionalRepair:true,continuityRepair:true,endProfiles:{...endProfiles,primary:'front'},archArcRepair:true});
console.log('COLOURED_FEATURE_BASELINE '+JSON.stringify({profile:name,cues:cues.features.map(f=>({role:f.role,view:f.view,pair:f.pair,box:f.box})),accepted:result.fascia?.roles?.map(q=>({role:q.role,status:q.status,matched:q.after.matchedSamples,coverage:q.after.coveragePercent})),appearanceIds:Object.keys(result.fascia?.appearance??{}).length,physicalFitCertified:false}));
A(C.validateAssembly(result.placements).ok);A.deepEqual(result.placements.slice(0,base.placements.length),base.placements);A.deepEqual(result.mount,base.mount);const audit=B.audit(result.placements),roundtrip=audit.complete?B.verifyRoundTrip(result.placements):null;console.log('COLOURED_FEATURE_NATIVE '+JSON.stringify({profile:name,parts:result.placements.length,complete:audit.complete,issues:audit.issues,roundtrip}));A(audit.complete&&roundtrip.unchanged);
const sourceScores=active.score(result),study=result.sourceViewStudy,guard=N.compareSourceScores(study.initial,study.final);A(guard.eligible&&guard.guardedViews===4);A.deepEqual(study.final,sourceScores);
fs.writeFileSync(path.join(dir,'model.json'),JSON.stringify({schema:'original-synthetic-vehicle-four-view-baseline-v1',profile:name,profiles:{side,top,endProfiles},plan,target,prepared,base,result,sourceScores,diagnostic,cues,physicalFitCertified:false}));
console.log('ACTUAL_FOUR_BASELINE '+JSON.stringify({profile:name,parts:result.placements.length,mount:result.mount.status,nominalFromChassis:active.compare(base,result),guard,physicalFitCertified:false}));

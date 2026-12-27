const assert=require('node:assert/strict'),N=require('./car-nine-view-evaluation');
const v=(id,t,m,o,advisory=false)=>({id,basis:'imported-sheet',advisory,referencePixels:t,modelPixels:m,overlapPixels:o,iouPercent:o==null?null:100*o/(t+m-o)});
const before={views:[v('front',100,80,60),v('left',100,90,70),v('front-left',100,90,65,true)]};
const after={views:[v('front',100,85,65),v('left',100,95,72),v('front-left',100,95,50,true)]};
assert(N.compareSourceScores(before,after).eligible);assert.equal(N.compareSourceScores(before,after).guardedViews,2);
assert(!N.compareSourceScores(before,{views:[v('front',100,100,50),v('left',100,100,95),v('front-left',100,100,100,true)]}).eligible);
assert(!N.compareSourceScores(before,{views:[v('front',100,null,null),v('left',100,95,72)]}).eligible);
assert(!N.compareSourceScores(before,{views:[v('front',99,85,65),v('left',100,95,72)]}).eligible);
assert(N.compareSourceScores({views:[v('front-left',100,90,65,true)]},{views:[v('front-left',100,95,50,true)]}).status==='withheld');
console.log('Exact independent straight-on source view comparison: improvement, regression concealed by mean, clipped view, mask mismatch and advisory oblique tested.');
const Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Target=require('./car-vehicle-target'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),Skin=require('./car-exterior-skin'),C=require('./connections');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data}),plan=Scale.plan(profile,profile.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900});
const target=Target.reconstruct(plan,{sideBasis:'uploaded-photo'}),prepared=N.prepare(target,{side:{profile,basis:'uploaded-photo'},frontDirection:'left'}),evaluator=N.sourceEvaluator(prepared),base=Mount.attach(Scale.build(plan));assert(evaluator.sourceViews>=1);
const full=Accuracy.assembleBodyFirst(base,Skin,{features:[]},null,{photoEvaluator:evaluator}),study=full.sourceViewStudy;
assert(study.attempts.length>0);assert.equal(study.physicalFitCertified,false);assert(C.validateAssembly(full.placements).ok);assert.deepEqual(full.placements.slice(0,base.placements.length),base.placements);assert.deepEqual(full.mount,base.mount);assert.deepEqual(study.final,evaluator.score(full));const audit=N.compareSourceScores(study.initial,study.final);assert(audit.eligible);assert(audit.guardedViews>=1);assert(study.attempts.every(a=>Array.isArray(a.views)&&a.physicalFitCertified===false));
console.log('Actual fixed source contour compared throughout body-first strategy:',study.attempts.length,'attempts,',study.attempts.filter(x=>!x.eligible).length,'withheld',study.initial.views.map(v=>[v.id,v.iouPercent]),study.final.views.map(v=>[v.id,v.iouPercent]));

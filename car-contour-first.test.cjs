const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Upper=require('./car-scale-upper'),Accuracy=require('./car-accuracy'),Skin=require('./car-exterior-skin'),C=require('./connections');
// Original synthetic paired silhouettes: low decks, raised cabin and
// a varying-width bonnet shoulder clear of the wheel reservation.
const W=400,H=180,red=[200,24,30,255],black=[20,20,20,255],white=[255,255,255,255];
function raster(fn,view){const data=new Uint8ClampedArray(W*H*4);for(let i=0;i<W*H;i++)data.set(fn(i%W,Math.floor(i/W)),i*4);return Core.analyse({width:W,height:H,data},view?{view}:undefined);}
const side=raster((x,y)=>[75,325].some(cx=>(x-cx)**2+(y-130)**2<=24**2)?black:((x>=20&&x<=380&&y>=105&&y<=130)||(x>=200&&x<=270&&y>=60&&y<=105))?red:white);
const top=raster((x,y)=>{const half=x<80?52:x<110?52-(x-80)*.55:x<195?35+(x-110)*.38:x<290?68:68-(x-290)*.23;return x>=20&&x<=380&&Math.abs(y-90)<=half?red:white;},'top');
const base=Mount.attach(Scale.generate(side,side.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:2000,topView:top})),original=JSON.stringify(base);
assert.equal(base.mount.status,'nominal-mounted');
const seed=Accuracy.prepareContourSeed(base,Skin);
assert(seed);assert.equal(JSON.stringify(base),original);assert.equal(seed.supportedContours.constructionOrder,'before side and upper body construction');assert.equal(seed.upperBodywork,undefined);
assert.equal(seed.supportedContours.groups.length,1);assert.equal(seed.supportedContours.addedParts,15);assert.equal(seed.supportedContours.groups[0].role,'bonnet');assert.equal(seed.supportedContours.physicalFitCertified,false);
assert(Accuracy.preservesSeed(base,seed));assert(Mount.screenCladding(base,seed.placements.slice(base.placements.length)).ok);
assert(seed.supportedContours.after.find(a=>a.view==='bonnet-shoulder').cladSamples>seed.supportedContours.before.find(a=>a.view==='bonnet-shoulder').cladSamples);
const missing=structuredClone(seed);missing.placements.pop();assert.equal(Accuracy.preservesSeed(seed,missing),false);
const fixed=structuredClone(base);fixed.target.stations=fixed.target.stations.map(s=>({...s,planWidth:base.dimensions.overallWidthStuds}));
assert.equal(Accuracy.prepareContourSeed(fixed,Skin),null);
const led=Upper.assemblePanelLed(seed)||Upper.assemble(seed,{preferPanels:true,bodyFirst:true});assert(led);assert(led.upperBodywork);assert(Accuracy.preservesSeed(seed,led));assert(C.validateAssembly(led.placements).ok);assert.deepEqual(led.upperBodywork.plan,Upper.regions(base));
const out=Accuracy.assembleBodyFirst(base,Skin),r=out.contourFirstStudy;assert(r);assert.equal(r.seedParts,15);assert(r.alternatives.length>0);assert(r.alternatives.every(a=>a.seedPreserved));assert.equal(r.physicalFitCertified,false);assert(Accuracy.preservesSeed(base,out));assert.equal(out.bodyFirstStudy.after.parts,out.placements.length);assert(Mount.screenCladding(base,out.placements.slice(base.placements.length)).ok);
if(r.status==='nominal-selected'){assert(Accuracy.preservesSeed(seed,out));assert(r.alternatives.find(a=>a.name===r.selected).eligible);assert(r.finishedComparison.after.some((v,i)=>v.cladSamples>r.finishedComparison.before[i].cladSamples));}
else{assert.equal(r.status,'withheld');assert(r.alternatives.every(a=>!a.eligible));assert(!out.bodyFirstStudy.selected.startsWith('contour-first'));}
console.log('Photo-guided chassis/contour co-design: reserved exact rooted assembly, finished independent comparison and fail-closed selection.',r.status,r.alternatives.map(a=>({name:a.name,eligible:a.eligible,parts:a.parts,meanOverlap:a.meanOverlap})));

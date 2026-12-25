const assert=require('node:assert/strict'),F=require('./car-feature-reference'),B=require('./car-feature-bodywork'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),C=require('./connections'),M=require('./editor-model');
const paint=[210,210,200];
function source(view,patches=[],base=paint){
 const width=160,height=128,data=new Uint8ClampedArray(width*height*4),bounds={left:0,top:0,width,height,bottom:height-1};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const hit=patches.find(p=>x>=p[0]*2&&x<(p[0]+p[2])*2&&y>=p[1]*2&&y<(p[1]+p[3])*2);data.set([...(hit?hit[4]:base),255],(y*width+x)*4);}
 return {pixels:{width,height,data},profile:{view,bounds,top:Array(width).fill(0),bottom:Array(width).fill(height-1),rows:Array.from({length:height},()=>({min:0,max:width-1}))}};
}
const dark=[28,35,40],neutral=[130,130,130],red=[195,20,25];
const side=source('side',[[30,5,23,17,dark]]),front=source('front',[[16,6,48,17,dark],[20,31,40,10,dark],[5,31,12,10,neutral],[63,31,12,10,neutral]]),rear=source('front',[[16,6,48,17,dark],[5,31,12,10,red],[63,31,12,10,red]]);
const cue=F.inspect({side,front,rear,paint});
const trims=F.inspect({front:source("front",[[6,52,68,4,neutral]]),rear:source("front",[[6,52,68,4,neutral]]),paint});assert(trims.features.some(f=>f.role==="front-bumper"));assert(trims.features.some(f=>f.role==="rear-bumper"));
for(const role of ['side-window','windscreen','grille','headlight','rear-window','rear-lamp'])assert(cue.features.some(f=>f.role===role),role+' not extracted');
assert.equal(cue.features.length,8);assert(!JSON.stringify(cue).includes('pixels'));
assert.equal(F.inspect({side:source('side'),front:source('front'),rear:source('front'),paint}).features.length,0);
assert(!F.inspect({rear:source('front',[],red),paint:red}).features.some(f=>f.role==='rear-lamp'));
for(const f of cue.features){assert(f.box.left+f.box.width<=1.001);assert(f.box.top+f.box.height<=1.001);}
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(profile,profile.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900})),layout=Accuracy.assemble(base),before=JSON.stringify(layout),result=B.refine(layout,cue),record=result.featureBodywork;
assert.equal(JSON.stringify(layout),before);assert.deepEqual(result.placements.slice(0,layout.placements.length),layout.placements);assert.equal(result.placements.length,result.bom.reduce((sum,p)=>sum+p.quantity,0));assert(result.placements.length<=M.MAX);assert.equal(record.physicalFitCertified,false);assert.equal(record.roles.length,6);assert.equal(record.roles.find(r=>r.role==="headlight").status,"nominal-connected");assert.equal(record.roles.find(r=>r.role==="rear-lamp").status,"nominal-connected");assert.equal(record.addedParts,16);assert.equal(record.roles.find(r=>r.role==='windscreen').status,'guide-only');
const v=C.validateAssembly(result.placements);assert(v.ok);assert.equal(v.components.length,1);assert(Mount.screenCladding(layout,result.placements.slice(layout.placements.length)).ok);assert.equal(record.addedParts,result.placements.length-layout.placements.length);
for(const p of result.placements.slice(layout.placements.length)){if(p.part==='2780')assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);if(p.part==='3069b')assert.equal(v.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch').length,2);}
const capped=B.refine(layout,cue,{maxParts:layout.placements.length});assert.deepEqual(capped.placements,layout.placements);assert.equal(capped.featureBodywork.addedParts,0);
const blank=B.refine(layout,{features:[]});assert.deepEqual(blank.placements,layout.placements);assert(blank.featureBodywork.roles.every(r=>r.status==='not-extracted'));
console.log('PASS photo-guided features:',record.roles.map(r=>r.role+': '+r.status).join('; '),record.addedParts+' added pieces.');

// Dark body paint may be darker than neutral glass reflections. Keep the
// alternate cue highly neutral and distinct from bright paint alone.
const olive=[76,74,48];
assert(F.inspect({side:source('side',[[32,6,22,13,[133,135,136]]],olive),paint:olive}).features.some(f=>f.role==='side-window'));
assert(!F.inspect({side:source('side',[],olive),paint:olive}).features.some(f=>f.role==='side-window'));
assert(!F.inspect({side:source('side',[[32,6,22,13,[161,157,119]]],olive),paint:olive}).features.some(f=>f.role==='side-window'));

// Only independently labelled end cues in the side-derived transition
// height band can be admitted; a stripe lower on the body is not glass.
const windowLayout={dimensions:{heightStuds:12},mount:{groundPlaneStuds:0},cabinBodywork:{plan:{widthEvidence:{sourceViews:['front','rear']},regions:[
 {role:'windscreen',foot:[4,8],crest:[8,11],cabinWidth:{sourceView:'front'}},
 {role:'rear-window',foot:[14,8],crest:[10,11],cabinWidth:{sourceView:'rear'}}]}}};
const endCues=F.endWindows(windowLayout,{front,rear,paint});
assert.deepEqual(endCues.features.map(f=>f.role),['windscreen','rear-window']);
assert(endCues.features.every(f=>f.box.top+f.box.height<=.35));
assert.equal(F.endWindows(windowLayout,{front:source('front',[[15,30,50,10,dark]]),paint}).features.length,0);
assert.equal(F.endWindows(windowLayout,{front:source('front'),rear:source('front'),paint}).features.length,0);
assert.equal(F.endWindows({...windowLayout,cabinBodywork:{plan:{...windowLayout.cabinBodywork.plan,widthEvidence:{sourceViews:['front']}}}},{front,rear,paint}).features.length,1);
assert(!JSON.stringify(endCues).includes('pixels'));
console.log('PASS cabin-height-constrained end-window cue detection and missing/unlabelled evidence withholding.');

const assert=require('node:assert/strict'),F=require('./car-feature-reference'),B=require('./car-feature-bodywork'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),C=require('./connections'),M=require('./editor-model');
const paint=[210,210,200];
function source(view,patches=[],base=paint){
 const width=160,height=128,data=new Uint8ClampedArray(width*height*4),bounds={left:0,top:0,width,height,bottom:height-1};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const hit=patches.find(p=>x>=p[0]*2&&x<(p[0]+p[2])*2&&y>=p[1]*2&&y<(p[1]+p[3])*2);data.set([...(hit?hit[4]:base),255],(y*width+x)*4);}
 return {pixels:{width,height,data},profile:{view,bounds,top:Array(width).fill(0),bottom:Array(width).fill(height-1),rows:Array.from({length:height},()=>({min:0,max:width-1}))}};
}
const dark=[28,35,40],neutral=[130,130,130],red=[195,20,25];
const side=source('side',[[30,5,23,17,dark]]),front=source('front',[[16,6,48,17,dark],[20,31,40,10,dark],[5,31,12,10,neutral],[63,31,12,10,neutral]]),rear=source('front',[[16,6,48,17,dark],[5,31,12,10,red],[63,31,12,10,red]]);
const Fascia=require('./car-fascia'),Shape=require('./car-shape-review');
const cue=F.inspect({side,front,rear,paint});
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(profile,profile.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900})),layout=Accuracy.assemble(base);

const old=B.refine(layout,cue),snap=JSON.stringify(old),result=Fascia.refine(old,cue),r=result.fascia;
assert.equal(JSON.stringify(old),snap);
const kept=old.placements.filter(p=>!r.removedPartIds.includes(p.id));assert.deepEqual(result.placements.slice(0,kept.length),kept);assert(r.removedPartIds.every(id=>old.placements.find(p=>p.id===id&&p.part==='3069b')));
assert.equal(r.netAddedParts,result.placements.length-old.placements.length);assert.equal(r.addedParts,r.netAddedParts+r.removedPartIds.length);
assert.equal(result.placements.length,result.bom.reduce((s,p)=>s+p.quantity,0));
assert.equal(r.physicalFitCertified,false);assert(C.validateAssembly(result.placements).ok);
assert(Mount.screenCladding(old,result.placements.slice(kept.length)).ok);
assert(r.roles.every(e=>e.after.overlapPercent>=e.before.overlapPercent));
assert.deepEqual(Fascia.review(result,cue),r.roles.map(e=>({role:e.role,...e.after})));
const beforeShape=Shape.review(old),afterShape=Shape.review(result);
assert(afterShape.side.intersectionOverUnionPercent>=beforeShape.side.intersectionOverUnionPercent);
assert(afterShape.top.intersectionOverUnionPercent>=beforeShape.top.intersectionOverUnionPercent);
const capped=Fascia.refine(old,cue,{maxParts:old.placements.length});assert.deepEqual(capped.placements,old.placements);assert.equal(capped.fascia.addedParts,0);
assert.equal(Fascia.refine(old,{features:[]}).fascia.status,'withheld');
const raw=(id,part,position,axis=[0,1,0],along=[0,0,-1])=>({id,part,position,axis,along,colour_key:'unspecified'});
const mount=raw('mount','32000',[5,5,3]);
for(const [part,studs] of [['98138',1],['2412b',2]]){
 const tile=raw('lamp',part,[4.1,5,3]);const v=C.validateAssembly([mount,tile]);assert(v.ok,JSON.stringify(v.issues));assert.equal(v.mates.filter(m=>m.host==='lamp'&&m.type==='stud-clutch').length,studs);
}
const fixture={dimensions:{overallWidthStuds:20,heightStuds:10},mount:{groundPlaneStuds:0},source:{frontEnd:'left'},placements:[raw('a','98138',[4.1,5,3]),raw('b','98138',[4.1,5,-3])],featureBodywork:{appearance:{a:'headlight',b:'headlight'}}};
const lampCue={features:[{role:'headlight',view:'front',pair:'image-left',box:{left:.325,top:.45,width:.05,height:.1}},{role:'headlight',view:'front',pair:'image-right',box:{left:.625,top:.45,width:.05,height:.1}}]};
const visible=Fascia.review(fixture,lampCue)[0];assert(visible.matchedSamples>0);assert(visible.boxHits.every(n=>n>0));
const blocked=Fascia.review({...fixture,placements:fixture.placements.concat(raw('block','32525',[2,5,-5],[0,1,0],[0,0,1]))},lampCue)[0];assert.equal(blocked.matchedSamples,0,'hidden lights must not score');
console.log('PASS final fascia: visibility, concealed lights, paired target samples, nominal tile sockets, exact BOM, safe budget, non-regressing projected shape;',r.addedParts,'new pieces',r.roles.map(e=>e.role+': '+e.after.coveragePercent+'%').join('; '));
const coupon={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:20,heightStuds:10,lengthStuds:20,axlesStuds:[6,14]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[ [6,2,9],[6,2,-9],[14,2,9],[14,2,-9] ].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:21},(_,x)=>({x,top:10,bottom:0,planWidth:20}))},placements:[raw('base','32525',[5,4,-5],[0,1,0],[0,0,1])]};
const smallCue={features:lampCue.features.map(f=>({...f,box:{left:f.box.left+.005,top:f.box.top+.02,width:.04,height:.06}}))};
const lamps=Fascia.refine(coupon,smallCue);
assert(lamps.fascia.addedParts>0,JSON.stringify(lamps.fascia));
assert(C.validateAssembly(lamps.placements).ok);
assert(lamps.fascia.roles[0].after.boxHits.every(n=>n>0));
assert(lamps.fascia.roles[0].status==='nominal-connected');assert(lamps.fascia.groups.some(g=>g.mode==='round-tile-pair'));
console.log('PASS new supported light pair',lamps.fascia.groups.map(g=>g.mode).join(', '));
function targetPair(role,z,y,width=1,height=1){const f=(c,pair)=>({role,view:role==='headlight'?'front':'rear',pair,box:{left:(c-width/2+10)/20,top:1-(y+height/2)/10,width:width/20,height:height/10}});return {features:[f(-z,'image-left'),f(z,'image-right')]};}
const oldPair=[raw('old-support','40490',[4,6.5,-4],[0,1,0],[0,0,1])];
for(const [suffix,z0] of [['a',4],['b',-3]]){
 oldPair.push(raw('old-mount-'+suffix,'32000',[4,5.5,z0]),raw('old-tile-'+suffix,'3069b',[3.1,5.5,z0]),...([z0,z0-1].map((z,i)=>raw('old-pin-'+suffix+i,'2780',[4,6,z]))));
}
const relocation={...coupon,placements:oldPair,featureBodywork:{appearance:{'old-tile-a':'headlight','old-tile-b':'headlight'}}};
assert(C.validateAssembly(oldPair).ok);
const rel=Fascia.refine(relocation,targetPair('headlight',6,6.5));
assert(rel.fascia.roles[0].after.coveragePercent>0);
assert(rel.fascia.groups.some(g=>g.mode.includes('outboard-lamp-relay')),JSON.stringify(rel.fascia.groups));
assert.deepEqual(rel.fascia.removedPartIds.sort(),['old-tile-a','old-tile-b']);
assert.equal(rel.placements.length,oldPair.length+rel.fascia.netAddedParts);
assert(C.validateAssembly(rel.placements).ok);
for(const p of rel.placements.filter(p=>p.id.includes('-wing')))assert.equal(rel.validation.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch').length,2);
assert(rel.placements.some(p=>p.id==='old-mount-a'));assert(!rel.placements.some(p=>p.id==='old-tile-a'));
assert(Mount.screenCladding(relocation,rel.placements.filter(p=>p.id.startsWith('fascia-'))).ok);
const rearCoupon={...coupon,placements:[raw('rear-support','32525',[16,6.5,-5],[0,1,0],[0,0,1])]};
const relRear=Fascia.refine(rearCoupon,targetPair('rear-lamp',7,7.5));
assert(relRear.fascia.roles[0].after.coveragePercent>0);assert(relRear.fascia.groups.some(g=>g.mode.includes('outboard-lamp-relay')),JSON.stringify(relRear.fascia.groups));assert(C.validateAssembly(relRear.placements).ok);
const bumper=Fascia.refine(coupon,{features:[{role:'front-bumper',view:'front',box:{left:.275,top:.35,width:.45,height:.1}}]});
assert(bumper.fascia.roles[0].after.coveragePercent>0,JSON.stringify(bumper.fascia));assert(bumper.fascia.groups.some(g=>g.mode==='two-stage-bumper-course'),JSON.stringify(bumper.fascia.groups));assert(C.validateAssembly(bumper.placements).ok);
console.log('PASS relay extensions: front replacement, pinned rear relay, two-stage bumper and exact stud clutch.');

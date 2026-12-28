/* Original synthetic incumbent plus explicitly authored local taper.
 * This controlled fixture is not measured vehicle data or a physical build. */
const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Skin=require('./car-exterior-skin'),C=require('./connections'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),M=require('./editor-model');
const seed=structuredClone(require('./scripts/fixtures/utility-curved-incumbent.json')),ids=['surface-extension-3-a','surface-extension-3-b'];
seed.surfaceExtension.groups=[{mode:'mirrored-stud-deck-extension',skinIds:ids,partIds:ids}];
const endProfiles=Object.fromEntries(['front','rear'].map((view,i)=>{
 const height=110,width=Math.round(height*seed.dimensions.overallWidthStuds/seed.dimensions.heightStuds),w=width+20,h=height+20,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=(y-10)/(height-1),f=Math.min(1,.62+i*.02+d*.58);data.set(d>=0&&d<=1&&Math.abs(x-(width+20)/2)<=width/2*f?[188,33,42,255]:[255,255,255,255],(y*w+x)*4);}
 return [view,Core.analyse({width:w,height:h,data},{view:'front'})];
}));
const plan=Skin.sectionPlan(seed,endProfiles),initial=JSON.stringify(seed),original=Skin.refineCurvedLeaves(seed,plan);
assert.equal(original.curvedLeafRepair.status,'withheld');assert.deepEqual(original.placements,seed.placements);assert.equal(JSON.stringify(seed),initial);
// Narrow and lower the boot shoulder only. The old 2×4 leaf pair was
// overextended on this deliberately authored target; 1×2 seats remain valid.
const l=structuredClone(seed);l.target.stations=l.target.stations.map(s=>s.x>=31&&s.x<=38?{...s,planWidth:15.5,...(s.x>=34&&s.x<=36?{top:13.6}:{})}:s);
const snapshot=JSON.stringify(l),before=C.validateAssembly(l.placements),out=Skin.refineCurvedLeaves(l,plan),r=out.curvedLeafRepair;
assert.equal(JSON.stringify(l),snapshot);assert(before.ok);assert.equal(r.status,'nominal-selected');assert.equal(r.groups.length,1);assert.equal(r.physicalFitCertified,false);
assert.deepEqual(r.groups[0].partIds,ids);assert.deepEqual(r.groups[0].before,['3020','3020']);assert.equal(r.groups[0].after,'3023');assert.equal(r.groups[0].removedCells,12);assert.equal(r.groups[0].reducedExcess,4);assert.equal(r.groups[0].netLinks,50);
assert.equal(out.placements.length,l.placements.length);assert.deepEqual(out.mount,l.mount);assert.deepEqual(out.bom,M.bom(out.placements));
const v=C.validateAssembly(out.placements),key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(v.mates.map(key));assert(v.ok);assert.equal(keys.size,new Set(before.mates.map(key)).size);assert(before.mates.every(m=>keys.has(key(m))));
const all=new Map(out.placements.map(p=>[p.id,p]));
for(const p of l.placements){const q=all.get(p.id);if(!ids.includes(p.id))assert.deepEqual(q,p);else{const a=C.place(p),b=C.place(q);assert(b.cells.every(c=>a.cells.some(d=>JSON.stringify(c.box)===JSON.stringify(d.box))));assert(before.mates.filter(m=>m.host===p.id).every(m=>v.mates.some(n=>key(m)===key(n)&&JSON.stringify(m.center)===JSON.stringify(n.center))));}}
assert(Mount.screenCladding(l,ids.map(id=>all.get(id))).ok);
const fixed=Skin.sectionEvaluator(l,plan),curve=fixed.compare(l,out,{exact:true}),joined=Skin.continuityEvaluator(l).compare(l,out,{exact:true});
assert(curve.eligible&&curve.reducedExcess===4&&curve.lostNear===0&&curve.addedExcess===0);
assert(joined.eligible&&joined.lostSamples===0&&joined.lostLinks===0&&joined.netLinks===50);
assert.equal(Shape.review(l).meanOverlapPercent,79.02);assert.equal(Shape.review(out).meanOverlapPercent,79.09);
assert(Shape.preservesRegions(Shape.regionalReview(l).regions,Shape.regionalReview(out).regions));
for(const opts of [{maxTrials:0},{maxGroups:0},{protectBody:()=>false},{sourceEvaluator:{compare:()=>({eligible:false})}}]){
 const blocked=Skin.refineCurvedLeaves(l,plan,opts);assert.equal(blocked.curvedLeafRepair.status,'withheld');assert.deepEqual(blocked.placements,l.placements);
}
const dependent=structuredClone(l);dependent.placements.push({id:'fixture-leaf-child',part:'3023',position:[32,15,7],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});assert(C.validateAssembly(dependent.placements).ok);
const withheld=Skin.refineCurvedLeaves(dependent,plan);assert.equal(withheld.curvedLeafRepair.status,'withheld');assert.deepEqual(withheld.placements,dependent.placements);
assert.deepEqual(Skin.refineCurvedLeaves(l,plan).placements,out.placements);
console.log('Controlled narrowed-boot fixture: mirrored 2×4 → 1×2 plate leaves, same 421 parts and exact stud seats; 12 fewer occupied cells, 4 fewer protruding samples, +50 visible links, no regressions. Original-reference, dependent-part, budget and independent source vetoes passed.');

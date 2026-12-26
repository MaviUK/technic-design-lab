const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),Skin=require('./car-exterior-skin'),C=require('./connections');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');


const Upper=require('./car-scale-upper'),Body=require('./car-scale-bodywork');
const led=Upper.assemblePanelLed(base);


const M=require('./editor-model'),Shape=require('./car-shape-review'),early=Skin.refineWiderRoof(led,{features:[]}),snapshot=JSON.stringify(early),out=Skin.refineWiderDecks(early,{features:[]}),r=out.widerDecks,v=C.validateAssembly(out.placements);
assert.equal(JSON.stringify(early),snapshot);assert(v.ok);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.groups.length,2);assert.equal(r.addedParts,12);assert.equal(r.physicalFitCertified,false);assert(r.trials<=90);
assert.deepEqual(out.placements.slice(0,early.placements.length),early.placements);assert.deepEqual(out.mount,early.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(early,out.placements.slice(early.placements.length)).ok);
const mk=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),retained=new Set(v.mates.map(mk));assert(C.validateAssembly(early.placements).mates.every(m=>retained.has(mk(m))));
const by=new Map(out.placements.map(p=>[p.id,p]));assert.deepEqual(r.groups.map(g=>g.role).sort(),['bonnet','boot']);
for(const g of r.groups){
 const [a,b]=g.skinIds.map(id=>by.get(id)),band=early.upperBodywork.plan.bands.find(t=>t.role===g.role);
 assert.equal(a.part,b.part);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);
 for(const p of [a,b]){assert(Skin.isBodyPaint(out,p));const joints=v.mates.filter(m=>m.host===p.id&&m.type==='pin-joint');
 assert.equal(joints.length,2);assert(joints.every(m=>v.mates.filter(n=>n.shaft===m.shaft&&n.type==='pin-joint').length===2));
 const anchors=joints.map(m=>C.place(by.get(m.shaft)).position[0]);assert(Math.abs(anchors[0]-anchors[1])>=2);
 assert(C.place(p).cells.every(c=>Body.boxFits(early,c.box,true)&&Body.reserveFits(early,c.box)&&c.box.min[0]>=band.start-.5&&c.box.max[0]<=band.end+.5));}
}
assert(r.after.every((a,i)=>a.view===r.before[i].view&&a.samples===r.before[i].samples&&a.nearSamples>=r.before[i].nearSamples&&a.cladSamples>=r.before[i].cladSamples));
assert.deepEqual(r.before.slice(0,2),r.after.slice(0,2));assert.deepEqual(Skin.reviewRoof(early),Skin.reviewRoof(out));
const decks=Skin.reviewDecks(out);assert.deepEqual(decks.map(a=>a.cladSamples),[378,378]);assert.deepEqual(Skin.reviewDecks(early).map(a=>a.cladSamples),[126,126]);assert.deepEqual(decks,r.after.filter(a=>['bonnet','boot'].includes(a.view)));
const sb=Shape.review(early),sa=Shape.review(out);assert(sa.side.intersectionOverUnionPercent>=sb.side.intersectionOverUnionPercent&&sa.top.intersectionOverUnionPercent>=sb.top.intersectionOverUnionPercent);
assert.deepEqual(Skin.refineWiderDecks(early,{features:[]}).placements,out.placements);
const cap=Skin.refineWiderDecks(early,{features:[]},{maxParts:early.placements.length+5});assert.equal(cap.widerDecks.status,'withheld');assert.deepEqual(cap.placements,early.placements);
const one=Skin.refineWiderDecks(early,{features:[]},{maxParts:early.placements.length+6});assert.equal(one.widerDecks.groups.length,1);assert(one.widerDecks.after.every((a,i)=>a.cladSamples>=one.widerDecks.before[i].cladSamples));
const flat=structuredClone(early);flat.upperBodywork.plan.distinctCabin=false;const rejected=Skin.refineWiderDecks(flat,{features:[]});assert.equal(rejected.widerDecks.status,'withheld');assert.deepEqual(rejected.placements,flat.placements);
const reversed=structuredClone(early);for(const b of reversed.upperBodywork.plan.bands)if(b.role==='bonnet')b.role='boot';else if(b.role==='boot')b.role='bonnet';
const right=Skin.refineWiderDecks(reversed,{features:[]});assert.equal(right.widerDecks.groups.length,2);for(const g of right.widerDecks.groups){const band=reversed.upperBodywork.plan.bands.find(b=>b.role===g.role);assert(g.skinIds.every(id=>{const p=right.placements.find(p=>p.id===id);return p.position[0]>=band.start&&p.position[0]<=band.end;}));}
console.log('Wider decks: independently matched pinned pairs for bonnet and boot, 126 → 378 near-height clad samples each. Exact mates, unchanged roof and flanks, cap, single-pair, no-band and reversed band labels passed.');

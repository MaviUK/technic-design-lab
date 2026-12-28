const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Skin=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Shape=require('./car-shape-review'),Body=require('./car-scale-bodywork');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');
const raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),X=[1,0,0],Y=[0,1,0],Z=[0,0,1],cues={features:[]};
const key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
function input(start,end,direction,top,minWidth,delta,withFrame=false){
 const c=structuredClone(base);
 if(withFrame){const f=raw('existing-frame','39794',[17,4.5,0],Y,X);c.placements.push(f,...[-1,1].map(z=>raw('existing-root-'+z,'2780',[22,4,z],Y,X)));}
 c.target.stations=c.target.stations.map(s=>({...s,top,bottom:0,planWidth:s.x>=start&&s.x<=end?Math.min(18.5,minWidth+(direction===1?s.x-start:end-s.x)*delta):18.5}));
 c.upperBodywork={plan:{bands:[{role:'bonnet',start:start-1,end:end+1}]}};
 assert(C.validateAssembly(c.placements).ok);return c;
}
function audit(c,expectedSupports,expectedParts,expectedPair){
 const source=JSON.stringify(c),out=Skin.refineSupportedContours(c,cues,{maxGroups:1}),r=out.supportedContours;
 assert.equal(JSON.stringify(c),source);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.groups.length,1);assert.equal(r.addedParts,expectedParts);assert.equal(r.physicalFitCertified,false);assert(r.trials<=90);
 const g=r.groups[0],all=new Map(out.placements.map(p=>[p.id,p])),[a,b]=g.skinIds.map(id=>all.get(id));assert.deepEqual([a.part,b.part],expectedPair);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);
 assert.equal(g.supportIds.length,expectedSupports);assert.deepEqual(g.supportIds,Object.keys(g.supportRoots));
 const old=C.validateAssembly(c.placements),v=C.validateAssembly(out.placements);assert(v.ok);const mates=new Set(v.mates.map(key));assert(old.mates.every(m=>mates.has(key(m))));assert.deepEqual(out.placements.slice(0,c.placements.length),c.placements);assert.deepEqual(out.bom,M.bom(out.placements));assert.deepEqual(out.mount,c.mount);assert(Mount.screenCladding(c,out.placements.slice(c.placements.length)).ok);
 const allPorts=new Set(),oldIds=new Set(c.placements.map(p=>p.id)),visited=new Set(oldIds);
 // The recorded support graph is serially rooted on existing parts; no
 // detached component or repeated bore can be credited as a mount.
 for(const [id,roots] of Object.entries(g.supportRoots)){
   assert.equal(roots.length,2);assert(!oldIds.has(id));
   for(const r of roots){const j=v.mates.filter(m=>m.type==='pin-joint'&&m.shaft===r.pinId);assert.equal(j.length,2);assert(j.some(m=>m.host===id&&m.host+':'+m.port===r.supportPort));const h=j.find(m=>m.host+':'+m.port===r.hostPort);assert(h&&visited.has(h.host));assert(!allPorts.has(r.hostPort)&&!allPorts.has(r.supportPort));allPorts.add(r.hostPort);allPorts.add(r.supportPort);}visited.add(id);
 }
 for(const [id,roots] of Object.entries(g.contourRoots)){
   assert.equal(roots.length,2);assert(Skin.isBodyPaint(out,all.get(id)));let generated=false;
   for(const r of roots){const j=v.mates.filter(m=>m.type==='pin-joint'&&m.shaft===r.pinId);assert.equal(j.length,2);assert(j.some(m=>m.host===id&&m.host+':'+m.port===r.panelPort));const h=j.find(m=>m.host+':'+m.port===r.hostPort);assert(h);generated ||= g.supportIds.includes(h.host);assert(!allPorts.has(r.hostPort)&&!allPorts.has(r.panelPort));allPorts.add(r.hostPort);allPorts.add(r.panelPort);}
   assert(generated);
 }
 for(const p of out.placements.slice(c.placements.length)){assert(C.place(p).cells.every(cell=>Body.boxFits(c,cell.box,true)&&Body.reserveFits(c,cell.box)));if(p.part==='2780')assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);}
 assert(r.after.every((e,i)=>e.samples===r.before[i].samples&&e.nearSamples>=r.before[i].nearSamples&&e.cladSamples>=r.before[i].cladSamples));assert(r.after.at(-1).cladSamples>r.before.at(-1).cladSamples);
 assert.deepEqual(Skin.reviewContours(out),r.after.filter(e=>e.view.endsWith('-shoulder')));
 const before=Shape.review(c),after=Shape.review(out);assert(after.side.intersectionOverUnionPercent>=before.side.intersectionOverUnionPercent&&after.top.intersectionOverUnionPercent>=before.top.intersectionOverUnionPercent);
 assert.deepEqual(Skin.refineSupportedContours(c,cues,{maxGroups:1}).placements,out.placements);
 return out;
}
const direct=input(13,21,1,7,10,.8);assert.equal(Skin.refineTapered(direct,cues).taperedContours.status,'withheld');audit(direct,1,9,['2438','2442']);
const raised=input(15,26,-1,7,10,.6);raised.upperBodywork.plan.bands=[{role:'boot',start:15,end:26}];audit(raised,2,12,['2442','2438']);
const lateral=input(13,21,1,7,13,.65,true);audit(lateral,3,15,['2438','2442']);
for(const [c,options] of [[direct,{maxParts:direct.placements.length+8}],[{...direct,target:{...direct.target,stations:direct.target.stations.map(s=>({...s,planWidth:18.5}))}},{}],[{...direct,target:{...direct.target,stations:direct.target.stations.map(s=>({...s,top:1.0}))}},{}]]){
 const rejected=Skin.refineSupportedContours(c,cues,options);assert.equal(rejected.supportedContours.status,'withheld');assert.deepEqual(rejected.placements,c.placements);
}
console.log('Generated contour supports: original direct frame, raised transverse-root frame and mirrored lateral relay beams; exact serial rooted pins, disjoint panel bores, static wheel envelope, shoulder gain, deterministic and budget/evidence/clearance fallback.');

// A source-curvature-guided generated bonnet mount, not just a flat
// overhead-width match. Direct candidate search cannot reach this pose.
const sculpted=input(13,21,1,7.5,10,.8),sw=Math.round(sculpted.dimensions.overallWidthStuds*6),sh=Math.round(sculpted.dimensions.heightStuds*6);
const profile={schema:'technic-car-orthogonal-photo-v1',view:'front',bounds:{width:sw,height:sh},rows:Array.from({length:sh},(_,i)=>{const y=(1-(i+.5)/sh)*sculpted.dimensions.heightStuds,f=Math.min(1,.55+Math.max(0,6-y)*.13),n=Math.round(sw*f),min=Math.floor((sw-n)/2);return {min,max:min+n-1};})};
const paired={front:profile,rear:structuredClone(profile)},plan=Skin.sectionPlan(sculpted,paired),fixed=Skin.sectionEvaluator(sculpted,plan),before=C.validateAssembly(sculpted.placements);
assert(plan);assert(fixed);assert(before.ok);
const curved=Skin.refineCrossSections(sculpted,cues,{endProfiles:paired,maxGroups:1}),r=curved.crossSectionSkin,g=r.groups[0];
assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.generatedSupportSearches,1);assert.equal(g.mode,'handed-tapered-contour');assert.equal(g.role,'bonnet');assert.equal(g.newSectionSamples,56);assert.equal(g.supportIds.length,1);assert.equal(r.addedParts,9);
const assessment=fixed.compare(sculpted,curved,{exact:true});assert(assessment.eligible);assert.equal(assessment.netClad,56);assert.equal(assessment.addedExcess,0);assert.deepEqual(fixed.rankAdditions(sculpted,curved.placements.slice(sculpted.placements.length),g.skinIds),assessment);
assert.deepEqual(curved.placements.slice(0,sculpted.placements.length),sculpted.placements);assert.deepEqual(curved.mount,sculpted.mount);
const final=C.validateAssembly(curved.placements),mateKeys=new Set(final.mates.map(key));assert(final.ok);assert(before.mates.every(m=>mateKeys.has(key(m))));assert(Mount.screenCladding(sculpted,curved.placements.slice(sculpted.placements.length)).ok);
const allRoots=[...Object.values(g.supportRoots).flat(),...Object.values(g.contourRoots).flat()],allPorts=new Set();
for(const a of allRoots){const j=final.mates.filter(m=>m.shaft===a.pinId&&m.type==='pin-joint'),port=a.supportPort||a.panelPort;assert.equal(j.length,2);for(const id of [a.hostPort,port]){assert(!allPorts.has(id));allPorts.add(id);assert(j.some(m=>m.host+':'+m.port===id));}}
assert.deepEqual(Skin.refineCrossSections(sculpted,cues,{endProfiles:paired,maxGroups:1}).placements,curved.placements);
assert.equal(r.physicalFitCertified,false);
console.log('Generated bonnet curvature: 9-piece handed contour and frame assembly adds 56 fixed curved-envelope samples, no new protrusion, exact original and all six newly rooted joints.');

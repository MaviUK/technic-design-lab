const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Skin=require('./car-exterior-skin'),C=require('./connections'),M=require('./editor-model'),Shape=require('./car-shape-review'),Body=require('./car-scale-bodywork');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');
const raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),X=[1,0,0],Y=[0,1,0],Z=[0,0,1],cues={features:[]};
const fixture=structuredClone(base),frame=raw('test-frame','39794',[17,4.5,0],Y,X),pins=[-1,1].map(z=>raw('root-'+z,'2780',[22,4,z],Y,X));
fixture.placements.push(frame,...pins);assert(C.validateAssembly(fixture.placements).ok);
const key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),canon=box=>JSON.stringify([box.min.map(v=>Math.round(v*100)/100||0),box.max.map(v=>Math.round(v*100)/100||0)]);
function audit(input,expected,role){
 const source=JSON.stringify(input),out=Skin.refineTapered(input,cues,{maxGroups:1}),r=out.taperedContours;
 assert.equal(JSON.stringify(input),source);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.groups.length,1);assert.equal(r.addedParts,6);assert.equal(r.physicalFitCertified,false);
 const g=r.groups[0],by=new Map(out.placements.map(p=>[p.id,p])),[a,b]=g.skinIds.map(id=>by.get(id));assert.equal(g.role,role);assert.deepEqual([a.part,b.part],expected);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);
 assert.deepEqual(a.axis,b.axis);assert.deepEqual(a.along,b.along);assert.equal(C.place(a).def.cadHandedMate,b.part);
 const reflected=C.place(a).cells.map(c=>canon({min:[c.box.min[0],c.box.min[1],-c.box.max[2]],max:[c.box.max[0],c.box.max[1],-c.box.min[2]]})).sort();assert.deepEqual(reflected,C.place(b).cells.map(c=>canon(c.box)).sort());
 const v=C.validateAssembly(out.placements);assert(v.ok);const old=C.validateAssembly(input.placements),mates=new Set(v.mates.map(key));assert(old.mates.every(m=>mates.has(key(m))));
 assert.deepEqual(out.placements.slice(0,input.placements.length),input.placements);assert.deepEqual(out.mount,input.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Mount.screenCladding(input,out.placements.slice(input.placements.length)).ok);
 const roots=Object.values(g.contourRoots).flat();assert.equal(roots.length,4);assert.equal(new Set(roots.map(x=>x.hostPort)).size,4);
 for(const [id,rr] of Object.entries(g.contourRoots)){assert(Skin.isBodyPaint(out,by.get(id)));assert.equal(rr.length,2);for(const root of rr){const j=v.mates.filter(m=>m.shaft===root.pinId&&m.type==='pin-joint');assert.equal(j.length,2);assert(j.some(m=>m.host+':'+m.port===root.hostPort));assert(j.some(m=>m.host===id&&m.host+':'+m.port===root.panelPort));}}
 for(const part of out.placements.slice(input.placements.length))assert(C.place(part).cells.every(c=>Body.boxFits(input,c.box,true)&&Body.reserveFits(input,c.box)));
 const pre=Shape.review(input),post=Shape.review(out);assert(post.side.intersectionOverUnionPercent>=pre.side.intersectionOverUnionPercent&&post.top.intersectionOverUnionPercent>=pre.top.intersectionOverUnionPercent);
 assert(r.after.every((e,i)=>e.samples===r.before[i].samples&&e.nearSamples>=r.before[i].nearSamples&&e.cladSamples>=r.before[i].cladSamples));const shoulder=r.after.find(e=>e.view===role+'-shoulder');assert(shoulder.cladSamples>r.before.find(e=>e.view===shoulder.view).cladSamples);
 assert.deepEqual(Skin.reviewContours(out),r.after.filter(e=>e.view.endsWith('-shoulder')));assert.deepEqual(Skin.refineTapered(input,cues,{maxGroups:1}).placements,out.placements);
 return out;
}
function corner(dir){
 const c=structuredClone(fixture);c.target.stations=c.target.stations.map(s=>({...s,top:7,bottom:0,planWidth:s.x>=13&&s.x<=21?Math.min(16,10+(dir===1?s.x-13:21-s.x)*.8):18.5}));c.upperBodywork={plan:{bands:[{role:'bonnet',start:12,end:22}]}};return c;
}
const c=corner(1),out=audit(c,['2438','2442'],'bonnet');assert.equal(out.taperedContours.after.at(-1).cladSamples,38);audit(corner(-1),['2442','2438'],'bonnet');
const extended=structuredClone(fixture),root=raw('root-cross','32524',[34,3.5,-3],Y,Z),crossPins=[-3,3].map(z=>raw('cross-pin-'+z,'2780',[34,3,z],Y,X)),f2=raw('test-frame-2','39794',[29,4.5,0],Y,X),pins2=[-1,1].map(z=>raw('root2-'+z,'2780',[34,4,z],Y,X));
extended.placements.push(root,...crossPins,f2,...pins2);assert(C.validateAssembly(extended.placements).ok);
extended.target.stations=extended.target.stations.map(s=>({...s,top:7,bottom:0,planWidth:s.x>=15&&s.x<=31?Math.max(9.5,18.5-(s.x-15)*.35):18.5}));extended.upperBodywork={plan:{bands:[{role:'boot',start:14,end:32}]}};
audit(extended,['68196','67142'],'boot');
for(const [input,options] of [[c,{maxParts:c.placements.length+5}],[{...c,target:{...c.target,stations:c.target.stations.map(s=>({...s,planWidth:18.5}))}},{}],[{...c,target:{...c.target,stations:c.target.stations.map(s=>({...s,top:4.75}))}},{}],[{...c,placements:base.placements},{}]]){
 const rejected=Skin.refineTapered(input,cues,options);assert.equal(rejected.taperedContours.status,'withheld');assert.deepEqual(rejected.placements,input.placements);
}
console.log('Handed tapered contour: real corner panels in either orientation and long left/right curved panels; exact mirrored cell reservations and four independent pinned roots, protected original mates, shoulder targets and silhouette. Missing evidence, clearance, mounts and budget withheld.');

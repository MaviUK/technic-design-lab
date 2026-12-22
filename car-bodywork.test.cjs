const assert=require('node:assert/strict'),Core=require('./car-photo-model'),B=require('./car-bodywork'),M=require('./editor-model'),C=require('./connections'),P=require('./parts');
function image(w,h,hit){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)data.set(hit(i%w,Math.floor(i/w))?[170,20,45,255]:[255,255,255,255],i*4);return {width:w,height:h,data};}
const side=Core.analyse(image(320,150,(x,y)=>x>=20&&x<=300&&y>=80&&y<=108||x>=80&&x<=242&&y>=Math.max(43,43+Math.abs(x-161)*.45)&&y<=98||[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2)));
const top=Core.analyse(image(320,165,(x,y)=>x>=20&&x<=300&&Math.abs(y-82)<(x<60?30:x>270?36:64)),{view:'top'});
for(const id of ['3023','3024','3069b','3070b','3040b','54200']){
 const def=P.byId[id];assert(def.geometryStatus==='nominal');const p=C.place(M.create('p',id));assert(p.sockets.length===def.length);assert(M.mesh(def).positions.length>0);
 if(def.kind==='tile'||id==='54200')assert.equal(p.studs.length,0);
 if(id==='3040b'){assert.equal(p.studs.length,1);assert.deepEqual(p.studs[0].center,[0,1.2,0]);}
}
const base=M.create('base','3023',[0,0,0]),slope=M.create('s','3040b',[0,0,0]);assert(C.validateAssembly([base,slope]).ok);
const unsupported=M.create('unsupported','3024',[1,1.6,0]);assert(!C.validateAssembly([base,slope,unsupported]).ok);
const tile=M.create('tile','3069b',[0,.4,0]),stack=M.create('stack','3024',[0,.8,0]);assert(C.validateAssembly([base,tile]).ok);assert(!C.validateAssembly([base,tile,stack]).ok);
const basic=Core.generate(side,side.wheels),snapshot=JSON.stringify(basic),detail=B.refine(basic,side);
assert.equal(JSON.stringify(basic),snapshot);assert(detail.validation.ok);assert(detail.bodywork.applied.refinedStations>0);assert(detail.bodywork.applied.slopes>0);assert(detail.bodywork.applied.smoothTiles>0);assert(detail.bodywork.applied.wheelCrowns>0);assert(detail.bodywork.applied.glazingPieces>0);assert(detail.bodywork.applied.frontLights>0);assert(detail.bodywork.applied.rearLights>0);assert(detail.bodywork.shapedRoofErrorStuds<=detail.bodywork.baselineProfileErrorStuds+.04);
assert(detail.bodywork.refinedProfileErrorStuds<=detail.bodywork.baselineProfileErrorStuds+.12+1e-8);assert(detail.placements.length<=M.MAX);assert.deepEqual(detail.bom,M.bom(detail.placements));assert(!detail.physicalFitCertified);assert(!detail.buildabilityPromoted);
const flip=B.refine(basic,side,{frontEnd:'right'});const getHead=r=>r.placements.filter(p=>r.bodywork.appearance[p.id]==='headlight');assert(getHead(detail).every(p=>p.position[0]===0));assert(getHead(flip).every(p=>p.position[0]===flip.dimensions.lengthStuds-1));
assert.equal(JSON.stringify(B.refine(basic,side)),JSON.stringify(detail));
const rejected={...basic,validation:{ok:false}},withheld=B.refine(rejected,side);assert.equal(withheld.bodywork.status,'withheld');assert.deepEqual(withheld.placements,basic.placements);
for(const bodyWidth of [4,6,8])for(const diam of [70,42,35]){
 const p=Core.generate(side,{...side.wheels,diameter:diam},{bodyWidth,topView:top});assert(p.validation.ok);
 const r=B.refine(p,side);assert(r.validation.ok,JSON.stringify(r.validation.issues));assert(r.placements.length<=M.MAX);assert(r.placements.every(p=>p.colour_key==='unspecified'));assert(r.bodywork.samples.length===r.dimensions.lengthStuds*2);
 for(const id of Object.keys(r.bodywork.appearance))assert(r.placements.some(p=>p.id===id));
}
console.log('PASS v0.58 bodywork: exact nominal part identities, inclined original geometry, socket-only tile/low slope, detailed roof fit, nominal wheel crowns and lamp roles, reversible front, width/length budget, immutable base and no physical promotion.');

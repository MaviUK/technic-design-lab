const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),N=require('./car-nine-view-evaluation'),V=require('./car-visual-feedback'),F=require('./scripts/cad-fixed-frame.cjs'),B=require('./cad-bridge');
const target={schema:'technic-vehicle-target-v1',dimensions:{lengthStuds:30,widthStuds:12,heightStuds:10},frontEnd:'left'};
const p=N.prepare(target,{}),solid={box:{min:[3,1,-3],max:[12,6,3]},radial:null,colour:[0,0,0]};
p.registered=p.frames.map(f=>N.raster([solid],f,true));p.refs=p.frames.map(()=>({basis:'synthetic-only'}));
const pack=F.pack(p),unpacked=F.unpack(pack);assert.deepEqual(unpacked.registered.map(x=>x.mask),p.registered.map(x=>x.mask));
const adviser=V.prepare(unpacked);assert(adviser.ready);assert.equal(adviser.assessRasters(p.registered).summary.weightedIoUPercent,100);
assert.throws(()=>adviser.assessRasters(p.registered.map(r=>({...r,mask:new Uint8Array(1)}))),/Invalid/);
const clipped=structuredClone(pack);clipped.views[0].scale*=1.1;assert.throws(()=>F.unpack(clipped),/refitted/);
const wrong=structuredClone(pack);wrong.views[0].u[2]*=-1;assert.throws(()=>F.unpack(wrong),/orientation/);
const missing=structuredClone(pack);missing.views[2].mask=null;assert(!V.prepare(F.unpack(missing)).ready);
const invalid=structuredClone(pack);invalid.views[0].mask=Buffer.alloc(N.WIDTH*N.HEIGHT,2).toString('base64');assert.throws(()=>F.unpack(invalid),/mask/);
// Rectangular prism in LeoCAD coordinates, independently match a fixed-frame box.
const pts=[];for(const x of [3,12])for(const y of [1,6])for(const z of [-3,3])pts.push([x*20,-z*20,y*20]);
const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
const obj=pts.map(v=>'v '+v.join(' ')).concat(['g Piece000'],faces.map(f=>'f '+f.map(i=>i+1).join(' '))).join('\n'),mesh=F.parseObj(obj);
for(const f of p.frames)assert.deepEqual(F.project(mesh,f).mask,N.raster([solid],f,true).mask);
const moved=F.parseObj(obj.replace(/^v (\d+)/gm,(_,n)=>'v '+(+n+1000)));assert(F.project(moved,p.frames[2]).clipped);
assert.throws(()=>F.parseObj(obj+'\nf 1 2 99'),/index/);
const d={id:'single',frontEnd:'left',ground:0,hullScore:1,placements:[{id:'beam',part:'32525',position:[0,3,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}]},dir=fs.mkdtempSync(path.join(os.tmpdir(),'cad-evidence-test-'));
try{
 const ldr=B.exportModel(d.placements).ldr;fs.writeFileSync(path.join(dir,'model.ldr'),ldr);fs.writeFileSync(path.join(dir,'model.obj'),obj);
 const fake={status:'external-cad-evidence-verified',csvComparison:{matches:true},partCount:1,artifactEvidence:{geometry:{matchedPieces:1},images:Array(9).fill({})},artifactHashes:{ldr:F.hash(ldr),obj:F.hash(obj)}};
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(fake));assert.equal(F.loadVerified(d,dir).basis,'leocad-worker-verified');
 assert.throws(()=>F.loadVerified({...d,placements:[{...d.placements[0],position:[1,3,0]}]},dir),/match/);
 fs.appendFileSync(path.join(dir,'model.obj'),'\n# altered');assert.throws(()=>F.loadVerified(d,dir),/match/);
 // Source-only data cannot be promoted to an externally verified choice.
 const r=F.evaluate(pack,d,mesh);assert.equal(r.geometryBasis,'unverified-mesh');assert.throws(()=>F.choose(pack,[d],[r]),/Mismatched/);
}finally{fs.rmSync(dir,{recursive:true,force:true});}
console.log('PASS fixed-frame OBJ basis, independent prism masks, no fit-to-candidate, clipping, confidence withholding, exact assembly and mesh hash binding.');

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),N=require('./car-nine-view-evaluation'),Core=require('./car-photo-model'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),API=require('./car-browser-portfolio');
(async()=>{
const {plan,reconstruction,target}=fixture('coupe');
// The three independent synthetic reference profiles are original, not photos.
// Use actual raster contours rather than placing a manufactured perfect score.
function profile(view,w,h,hit){
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(hit(x,y)?[50,70,90,255]:[255,255,255,255],4*(y*w+x));
 return Core.analyse({width:w,height:h,data},{view});
}
const side=profile('side',380,120,(x,y)=>x>=10&&x<370&&y>=20+(x<100||x>270?28:0)&&y<110),
 top=profile('top',380,196,(x,y)=>x>=10&&x<370&&y>=10&&y<185);
const source={side:{profile:side,basis:'synthetic-reference'},front:{profile:reconstruction.primaryEnd,basis:'synthetic-reference'},top:{profile:top,basis:'synthetic-reference'},review:{evidence:{selection:{front:0},views:Array(9).fill(null)},profiles:{}},tiles:[],frontDirection:'left'};
const messages=[],fetched=[],fetcher=async url=>{assert(/^cad-native-bundles\/(manifest\.json|source-\d\d\.json\.gz)$/.test(url));fetched.push(url);return new Response(fs.readFileSync(url));};
const ctx=vm.createContext({console,btoa:s=>Buffer.from(s,'binary').toString('base64'),postMessage:m=>messages.push(m),fetch:fetcher,crypto:require('node:crypto').webcrypto,Response,TextEncoder,TextDecoder,DecompressionStream});
ctx.self=ctx;
ctx.importScripts=(...names)=>names.forEach(n=>vm.runInContext(fs.readFileSync(path.join(__dirname,n),'utf8'),ctx,{filename:n}));
vm.runInContext(fs.readFileSync('car-browser-portfolio-worker.js','utf8'),ctx,{filename:'car-browser-portfolio-worker.js'});
// Browser's worker boundary is structured-cloned, not a live object graph.
ctx.job=JSON.stringify({plan,reconstruction,source});
await vm.runInContext('self.onmessage({data:JSON.parse(job)})',ctx);
const result=JSON.parse(JSON.stringify(messages.at(-1)));
assert.equal(result.type,'result',result.message);
const r=result.result;
assert.equal(r.independentCADAccepted,false);assert.equal(r.physicalFitCertified,false);assert(r.candidates.length>1);
assert(new Set(r.candidates.map(c=>c.family.id)).size>1);
assert.deepEqual(r.reference, JSON.parse(JSON.stringify(F.pack(N.prepare(target,source)))));
F.unpack(r.reference);
assert(r.candidates.every(c=>c.design.placements.every(p=>Native.parts[p.part])));
assert(r.candidates.every(c=>B.verifyRoundTrip(c.design.placements).unchanged));
assert(r.candidates.every(c=>c.score.views.length===9));
assert(r.referenceEvidence.some(v=>v.weight===1));
assert.equal(fetched.length,9);assert.equal(r.sourceBasis,'checked-ldraw-source-not-leocad');
assert(r.candidates.every(c=>c.sourceScore?.views.length===9));
assert(r.candidates.some(c=>c.sourceScore.weightedIoUPercent!==c.score.weightedIoUPercent));
const ranked=r.candidates.filter(c=>c.score.valid&&c.sourceScore.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id));
assert.equal(r.preferredSourceId,ranked[0]?.design.id??null);
assert(r.preferredSourceId);
const assets=require('./car-browser-native-assets');
await assert.rejects(assets.load(async url=>{if(url.endsWith('source-00.json.gz')){const b=fs.readFileSync(url);b[10]^=1;return new Response(b);}return new Response(fs.readFileSync(url));}),/Compressed source asset hash changed/);

assert(messages.some(m=>m.type==='progress'&&m.message.includes('fixed-view candidate')));
const candidate=r.candidates[0],handoff=API.handoff(r,candidate.design.id);
assert.deepEqual(handoff.design,candidate.design);assert.deepEqual(handoff.reference,r.reference);
assert(!('source' in handoff));assert.deepEqual(handoff.sourceDiagnostic.summary,candidate.sourceScore);assert(!('pixels' in handoff));assert.equal(handoff.independentCADAccepted,false);
assert.throws(()=>API.handoff(r,'wrong'));
assert.throws(()=>API.run({plan:{},reconstruction:{},source:{}}),/Invalid parametric/);
if(r.preferredNominalId){
 assert.equal(r.preferredNominalId,r.candidates[0].design.id);assert(r.candidates[0].score.valid);
 assert(r.candidates.filter(c=>c.score.valid).every(c=>c.score.weightedIoUPercent<=r.candidates[0].score.weightedIoUPercent));
}
const unsupported=API.run({plan:{...plan,source:{...plan.source,topView:null}},reconstruction:{},source:{}});
assert.equal(unsupported.status,'withheld');assert.equal(unsupported.preferredNominalId,null);
console.log('PASS browser-worker real source package competition, fixed source wire parity, all mapped placements, exact CAD handoff and provisional withholding:',r.candidates.map(c=>[c.design.id,c.design.placements.length,c.score.weightedIoUPercent,c.sourceScore.weightedIoUPercent]),'source rank:',r.preferredSourceId);
})().catch(e=>{console.error(e);process.exitCode=1;});

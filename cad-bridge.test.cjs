const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),B=require('./cad-bridge'),N=require('./cad-native-parts'),C=require('./connections'),P=require('./parts'),Worker=require('./scripts/leocad-check.cjs');
const p=(id,part,position=[0,0,0],axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
const coupon=[p('beam','32525'),p('pin','2780',[3,0,.5]),p('beam2','32316',[3,0,1]),p('bush','4265c',[0,0,3]),p('rim','44772',[10,0,3]),p('tyre','2997',[10,0,3])];
const e=B.exportModel(coupon);assert.equal(e.total,6);assert.equal(e.inventory.find(a=>a.modelId==='32123a').quantity,1);assert(!e.ldr.includes('4265c.dat'));assert(!e.ldr.includes('0 STEP'));assert(B.verifyRoundTrip(coupon).unchanged);assert(B.verifyRoundTrip(coupon).sameMates);assert.equal(e.physicalFitCertified,false);
const rec=e.records.find(r=>r.id==='beam');assert.deepEqual(rec.position,[100,0,0]);assert.deepEqual(rec.matrix,[0,0,1,-1,0,0,0,-1,0]);assert.equal(e.records.find(r=>r.id==='rim').position[2],-63);
const stepped=B.exportModel(coupon,{steps:[coupon.slice(0,2).map(p=>p.id),coupon.slice(2).map(p=>p.id)]});assert.equal(stepped.stepCount,2);assert.equal(B.parseLdr(stepped.ldr).records[2].step,2);assert.throws(()=>B.exportModel(coupon,{steps:[['beam','beam']]}),/exactly once/);
for(const bad of [[p('unknown','missing')],[{...coupon[0],colour_key:'rb:0'}],[{...p('shock','73129'),shockSpanStuds:5}],[coupon[0],coupon[0]]])assert.throws(()=>B.exportModel(bad));
assert.equal(B.audit([coupon[0],p('missing','missing')]).transferable,1);
for(const raw of ['0 FILE fake.ldr\n'+e.ldr,e.ldr.replace('32525.dat','../32525.dat'),e.ldr.replace('1 16','1 4'),e.ldr.replace('0 !TECHNIC_ID beam','0 !TECHNIC_ID pin'),e.ldr.replace('100 0 0 0 0 1','100 0 0 0 0 2'),'3 16 0 0 0 1 0 0 0 1 0'])assert.throws(()=>B.importModel(raw));
const rawNoMarkers=e.ldr.replace(/^0 !TECHNIC_ID .*\r?\n/gm,'');assert.equal(B.importModel(rawNoMarkers).placements.length,6);
const dirs=[[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
for(const id of Object.keys(N.parts)){assert(P.byId[id]);assert.match(N.parts[id].sourceRootSha256,/^[0-9a-f]{64}$/);assert.match(N.parts[id].sourceBundleSha256,/^[0-9a-f]{64}$/);assert(N.parts[id].boundsLdu.size.every(x=>x>0));for(const axis of dirs)for(const along of dirs)if(dot(axis,along)===0){const placement=p('one',id,[2,3,4],axis,along);if(P.byId[id].geometryStatus!=='research')assert(B.verifyRoundTrip([placement]).unchanged,id);else{assert.throws(()=>B.exportModel([placement]),/Research-only/);const research={...placement,sourceBlindKeyResearch:true},a=B.audit([research]);assert(a.complete&&a.researchOnly&&a.diagnosticCountsOnly);assert.equal(a.records[0].modelId,'26287');assert.equal(a.ordinaryInterchangeAccepted,false);assert.throws(()=>B.exportModel([research]),/Research-only/);assert.throws(()=>B.exportModel([research],{steps:[['one']]}),/Research-only/);assert.throws(()=>C.billOfMaterials([research]),/Research-only/);assert.throws(()=>B.importModel('1 16 '+[...a.records[0].position,...a.records[0].matrix,'26287.dat'].join(' ')+'\n'),/Unsupported connection geometry/);}}}
const cameras=B.cameras(coupon);assert.equal(cameras.length,9);assert.equal(new Set(cameras.map(c=>c.position.join())).size,9);assert.equal(cameras[0].position[0]<cameras[0].target[0],true);assert.equal(B.cameras(coupon,'right')[0].position[0]>cameras[0].target[0],true);for(const c of cameras)assert(Math.abs(dot(c.position.map((v,i)=>v-c.target[i]),c.up))<1e-4);
const wanted=e.inventory,csv='Part ID,Description,Colour,Quantity\n'+wanted.map(r=>r.modelId+'.dat,"name, with comma",16,'+r.quantity).join('\n');assert(Worker.compareCsv(csv,wanted).matches);assert(!Worker.compareCsv(csv+'\n99999,Extra,16,1',wanted).matches);assert.throws(()=>Worker.compareCsv('unknown,header\nx,y',wanted));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cad-bridge-test-'));try{const f=path.join(dir,'design.json'),out=path.join(dir,'out');fs.writeFileSync(f,JSON.stringify({placements:coupon}));const m=Worker.run(f,out);assert.equal(m.status,'prepared-not-executed');assert.equal(m.jobs.length,10);assert.equal(m.explicitSteps,false);assert(m.jobs.slice(1).every(j=>j.args.includes('--camera-position-ldraw')));assert.throws(()=>Worker.run(f,out,{execute:true,runner:()=>({error:new Error('missing executable')})}),/missing executable/);assert.equal(JSON.parse(fs.readFileSync(path.join(out,'report.json'))).status,'failed');const withSteps=Worker.plan(coupon,out,{steps:coupon.map(p=>[p.id])});assert.equal(withSteps.jobs.length,16);assert(withSteps.jobs[1].args.includes('6'));}finally{fs.rmSync(dir,{recursive:true,force:true});}
const mechanism=require('./mechanism-generator').generate({kind:'supported-axle'}).proposals[0].placements;
const seq=Worker.deriveSequence(mechanism);assert.equal(seq.length,mechanism.length);assert.deepEqual(seq.flat().sort(),mechanism.map(p=>p.id).sort());assert.throws(()=>Worker.deriveSequence(coupon),/supports nominal/);
const geom=require('./scripts/compare-cad-geometry.cjs');assert.throws(()=>geom.compare([coupon[0]],new Map()),/Missing checked mesh/);
const sample={faces:new Float32Array([0,-10,-100,0,-10,100,9,10,100,100,100,100])};
const result=geom.compare([coupon[0]],new Map([['32525',sample]]));assert.equal(result.views.length,9);assert(result.views.every(v=>Number.isFinite(v.iouPercent)&&v.union>0));assert.equal(result.physicalFitCertified,false);
console.log('PASS native LDraw source mapping, alias, 24 signed placements per part, exact neutral round trip, inventory, step gating, nine camera job plan, malformed input and executable-failure withholding.');
// A source-screened fractional wheel position is an explicit research
// opt-in, not a global relaxation of the native import seating grid.
const wheelMarker='!TECHNIC_WHEEL_AXIAL_RESEARCH';
for(const part of ['41896','41897','44772','2997'])for(const axis of dirs)for(const along of dirs)if(dot(axis,along)===0){
 const position=[2,3,4].map((n,i)=>n+axis[i]*.125),raw={...p('fractional-wheel',part,position,axis,along),sourceAxialWheelResearch:true};
 const native=B.exportModel([raw]),parsed=B.parseLdr(native.ldr),im=B.importModel(native.ldr);
 assert(native.ldr.includes('0 '+wheelMarker+' '+raw.id));assert.equal(parsed.records[0].sourceAxialWheelResearch,true);assert.deepEqual(im.placements[0],raw);assert(B.verifyRoundTrip([raw]).unchanged);
 assert.throws(()=>B.importModel(native.ldr.replace(/^0 !TECHNIC_WHEEL_AXIAL_RESEARCH .*\r?\n/gm,'')),/Invalid position/);
}
const exact={...p('research-rim','44772',[0,0,8.875]),sourceAxialWheelResearch:true},native=B.exportModel([exact]).ldr;
for(const bad of [
 native.replace('0 '+wheelMarker+' research-rim','0 '+wheelMarker+' other-rim'),
 native.replace('0 !TECHNIC_ID research-rim\r\n',''),
 native.replace('0 '+wheelMarker+' research-rim','0 '+wheelMarker+' research-rim\r\n0 '+wheelMarker+' research-rim'),
 native.replace('0 '+wheelMarker+' research-rim','0 '+wheelMarker+' research-rim\r\n0 STEP'),
 native.replace('44772.dat','32525.dat'),
 native.replace(/^1 16 [^ ]+/m,'1 16 2.5')
])assert.throws(()=>B.importModel(bad));
assert.throws(()=>B.exportModel([{...p('beam','32525'),sourceAxialWheelResearch:true}]),/Unsupported axial wheel research marker/);
assert.throws(()=>B.exportModel([{...exact,sourceAxialWheelResearch:false}]),/Unsupported axial wheel research marker/);
const direct=require('./car-direct-rear-axle');
for(const trackStuds of [17.75,21.25]){
 const q=direct.assess({wheelDiameterMm:81.6,trackStuds}).alternatives[0],raw=q.raw,e=B.exportModel(raw);
 assert(B.verifyRoundTrip(raw).unchanged);assert.equal(B.importModel(e.ldr).placements.filter(x=>x.sourceAxialWheelResearch===true).length,4);assert.equal(e.physicalFitCertified,false);
}
console.log('PASS exact signed fractional wheel research round trips, actual large-wheel direct-axle fixtures, strict unmarked import, malformed/foreign marker and transverse-grid rejection.');

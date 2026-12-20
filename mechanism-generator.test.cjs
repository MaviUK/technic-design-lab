const assert=require('node:assert/strict'),
 G=require('./mechanism-generator.js'),
 D=require('./drivetrain-preflight.js'),
 C=require('./connections.js'),
 P=require('./parts.js'),
 M=require('./editor-model.js');
const valid=o=>o.candidates.every(c=>c.status==='nominal-preflight-pass'&&
 c.preflight.status==='nominal-preflight-pass'&&
 c.readyForPublicLearning===false&&c.physicalVerification==='not-tested');
const first=G.generate();
assert.equal(first.schema,'technic-original-mechanism-generator-v1');
assert.equal(first.status,'candidates-found');
assert.equal(first.candidates.length,6);
assert.equal(first.options.targetReduction,3);
assert.equal(first.options.inventoryRestricted,false);
assert(first.strictPreflightsPerformed>=6);
assert(valid(first));
const ids=new Set();
for(const c of first.candidates){
 assert.equal(c.kind,'spur-gear-pair');
 assert.equal(c.reduction,3);
 assert.equal(c.errorPercent,0);
 assert.equal(c.partCount,6);
 assert.equal(c.envelope.heightStuds<=5,true);
 assert.equal(c.envelope.widthStuds<=9,true);
 assert.equal(c.envelope.depthStuds<=6,true);
 assert.equal(c.bom.reduce((acc,row)=>acc+row.quantity,0),6);
 assert.deepEqual(M.validate(c.placements),c.placements);
 assert.equal(C.validateAssembly(c.placements).ok,true);
 assert.equal(D.gearPreflight(c.placements).status,'nominal-preflight-pass');
 assert(c.preflight.support.every(s=>s.bilateral&&s.roundBearingCount>=2));
 const signature=c.placements.map(p=>p.id+':'+p.part+':'+p.position.join(',')).join('|');
 assert(!ids.has(signature));
 ids.add(signature);
 assert(!c.placements.some(p=>p.part==='3648')); // pitch-only geometry must be excluded
 for(const p of c.placements)
   assert.equal(P.byId[p.part].geometryStatus,'nominal');
 // Every nominal part's actual broad bounding envelope must lie within
 // the footprint claimed to fit, including gear discs and shaft protrusion.
 const boxes=c.placements.map(C.place).flatMap(p=>
   p.rod?[p.rod.box]:p.cells.map(x=>x.box));
 for(const [axis,field] of ['widthStuds','depthStuds','heightStuds'].entries()){
   const min=Math.min(...boxes.map(b=>b.min[axis]));
   const max=Math.max(...boxes.map(b=>b.max[axis]));
   assert(Math.abs(c.envelope[field]-(max-min))<1e-6,
     c.id+' incorrect '+field);
 }
}
const ax=G.generate({kind:'supported-axle',limit:5});
assert.equal(ax.status,'candidates-found');
assert.equal(ax.candidates.length,5);
assert(valid(ax));
assert(ax.candidates.every(c=>c.kind==='supported-axle'&&c.bom.some(b=>b.id==='3713')));
assert(ax.candidates.every(c=>D.axlePreflight(c.placements).status==='nominal-preflight-pass'));
assert(ax.candidates.every(c=>c.reduction===null));
const p5=G.generate({targetReduction:5,maxDepthStuds:6});
assert.equal(p5.candidates[0].reduction,5);
assert.equal(p5.candidates[0].driver.teeth,8);
assert.equal(p5.candidates[0].driven.teeth,40);
assert.equal(p5.candidates[0].shaftSpacingStuds,3);
const exact=G.generate({targetReduction:3,maxHeightStuds:3,limit:2});
assert.equal(exact.candidates.length,2);
assert(exact.candidates.every(c=>c.envelope.heightStuds===3));
const constrained=G.generate({
 targetReduction:3,inventoryText:'10928:1, 3648b:1, 32316:2, 4519:2'
});
assert.equal(constrained.candidates.length,1);
assert.equal(constrained.options.inventoryRestricted,true);
assert.equal(constrained.options.inventoryPartTypes,4);
assert.deepEqual(constrained.candidates[0].bom.map(b=>[b.id,b.quantity]),
 [['10928',1],['32316',2],['3648b',1],['4519',2]]);
const scarce=G.generate({
 targetReduction:3,inventoryText:'10928:1, 3648b:1, 32316:1, 4519:2'
});
assert.equal(scarce.status,'no-nominal-candidates');
assert.equal(scarce.candidates.length,0);
const pinOnly=G.generate({kind:'supported-axle',inventoryText:'2780:12'});
assert.equal(pinOnly.status,'no-nominal-candidates');
const axleConstrained=G.generate({
 kind:'supported-axle',inventoryText:'32316:2, 3713:1, 4519:1'
});
assert.equal(axleConstrained.candidates.length,1);
assert.equal(axleConstrained.candidates[0].partCount,4);
assert.equal(G.generate({targetReduction:2,tolerancePercent:0}).status,'no-nominal-candidates');
assert.equal(G.generate({maxWidthStuds:3}).status,'no-nominal-candidates');
assert.equal(G.generate({maxDepthStuds:2}).status,'no-nominal-candidates');
assert.equal(G.generate({kind:'supported-axle',maxWidthStuds:2,maxHeightStuds:3}).status,
 'candidates-found');
assert.equal(G.generate({limit:1}).candidates.length,1);
assert.deepEqual(G.generate({limit:3}).candidates.map(x=>x.bom),
 G.generate({limit:3}).candidates.map(x=>x.bom));
const stock=G.parseInventory('10928:1\n3648b:0;4519:2');
assert.equal(stock['10928'],1);
assert.equal(stock['3648b'],0);
assert.equal(stock['4519'],2);
assert.equal(Object.getPrototypeOf(stock),null);
assert.equal(G.parseInventory(''),null);
assert.throws(()=>G.parseInventory('10928:1,10928:2'),/Duplicate inventory/);
assert.throws(()=>G.parseInventory('32005b:1'),/Only nominal/);
assert.throws(()=>G.parseInventory('3648:1'),/Only nominal/);
assert.throws(()=>G.parseInventory('UNKNOWN:1'),/Only nominal/);
assert.throws(()=>G.parseInventory('10928=-2'),/partID:count/);
assert.throws(()=>G.parseInventory('10928:1000'),/partID:count/);
assert.throws(()=>G.parseInventory('10928:1,garbage'),/partID:count/);
assert.throws(()=>G.generate({kind:'rocket'}),/supported axle/);
assert.throws(()=>G.generate({targetReduction:0}),/Target reduction/);
assert.throws(()=>G.generate({targetReduction:Infinity}),/Target reduction/);
assert.throws(()=>G.generate({maxWidthStuds:100}),/Available width/);
assert.throws(()=>G.generate({maxHeightStuds:2.5}),/Available height/);
assert.throws(()=>G.generate({maxDepthStuds:0}),/Available depth/);
assert.throws(()=>G.generate({limit:2.2}),/whole number/);
const output=G.safeExport({...first,approved:true,verified:true,readyForPublicLearning:true,
 candidates:[{...first.candidates[0],verified:true,approved:true,
   physicalVerification:'certified',readyForPublicLearning:true,
   preflight:{status:'approved physical fit'},envelope:{widthStuds:0}}]});
assert.equal(output.schema,'technic-original-mechanism-generator-v1');
assert.equal(output.physicalVerification,'not-tested');
assert.equal(output.readyForPublicLearning,false);
assert.equal(output.approved,undefined);
assert.equal(output.verified,undefined);
assert.equal(output.candidates[0].physicalVerification,'not-tested');
assert.equal(output.candidates[0].readyForPublicLearning,false);
assert.equal(output.candidates[0].status,'nominal-preflight-pass');
assert(output.candidates[0].nominalEnvelope.widthStuds>0);
assert.equal(output.candidates[0].approved,undefined);
assert.equal(output.candidates[0].verified,undefined);
assert.deepEqual(output.candidates[0].bom,first.candidates[0].bom);
assert(!JSON.stringify(output).includes('sourceFileName'));
assert(!JSON.stringify(output).includes('sourcePage'));
assert(!JSON.stringify(output).includes('bundle_base64'));
const invalid={...first,candidates:[{...first.candidates[0],
 placements:first.candidates[0].placements.filter(p=>p.id!=='support-b')}]};
assert.throws(()=>G.safeExport(invalid),/fails nominal preflight/);
assert.throws(()=>G.safeExport({schema:'fake'}),/Invalid original generator/);
console.log('PASS: constraint-aware original mechanism generator, correct footprints, real nominal preflight, stock limits, impossible targets, deterministic candidates and unverified-only export.');
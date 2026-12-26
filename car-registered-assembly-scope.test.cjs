const assert=require('node:assert/strict'),crypto=require('node:crypto'),D=require('./car-direct-rear-axle'),CAD=require('./cad-bridge'),S=require('./car-registered-assembly-scope');
if(!globalThis.crypto)globalThis.crypto=crypto.webcrypto;
const q=D.assess({wheelDiameterMm:56,trackStuds:14}).alternatives[0];
const make=(records=q.records,raw=q.raw,index=0)=>({schema:'technic-local-registered-body-diagnostic-v1',diagnosticOnly:true,neutralOnly:true,independentCADAccepted:false,physicalFitCertified:false,ordinaryAssemblyAccepted:false,buildingInstructionsAccepted:false,selectedIndex:index,sourceRecords:records.length,nominalAccessInput:raw,ldr:['0 NOT FOR ASSEMBLY OR PURCHASE',...records.flatMap(x=>['0 !TECHNIC_DIAGNOSTIC_ID '+x.id,'1 '+[x.colour,...x.position,...x.matrix,x.modelId+'.dat'].join(' ')])].join('\n')+'\n'});
(async()=>{
const d=make(),r=await S.review(d);
assert.equal(r.nominalStatus,'conditional-nominal-rigid-sequence-found');assert.equal(r.nominalRemovedParts,41);assert.equal(r.nominalResidualParts,0);assert.equal(r.relation.exactCorrespondingRecords,36);assert.equal(r.relation.sourceRecords,48);assert.equal(r.relation.nominalPlacements,41);assert.equal(r.relation.sourceOnlyIds.length,7);assert.equal(r.relation.sourceTransformOrColourChangedIds.length,5);assert.equal(r.unresolvedSourceIds.length,12);assert(!r.relation.completeSourceCorrespondence);assert.deepEqual(r.relation.nominalOnlyIds,[]);assert.deepEqual(r.relation.mappingMismatchIds,[]);assert(r.relation.sourceOnlyIds.every(id=>id.startsWith('differential-')));
for(const k of Object.keys(S.flags))assert.equal(r[k],false);for(const k of ['steps','chapters','removals','bom','nativeInventory'])assert(!Object.hasOwn(r,k));
assert.equal(r.nominalPlacementHash,crypto.createHash('sha256').update(JSON.stringify(q.raw)).digest('hex'));
const nominal=CAD.audit(q.raw).records;assert.equal(S.reconcile(q.raw,S.sourceFromDiagnostic(make(nominal))).completeSourceCorrespondence,true);
await assert.rejects(S.review(make(q.records.filter(x=>x.id!==q.raw[0].id))),/omitted or remapped/);
await assert.rejects(S.review(make(q.records.map(x=>x.id===q.raw[0].id?{...x,modelId:'2780'}:x))),/omitted or remapped/);
await assert.rejects(S.review({...d,ldr:d.ldr+'0 STEP\n'}),/diagnostic/);
await assert.rejects(S.review({...d,sourceRecords:d.sourceRecords-1}),/count changed/);
await assert.rejects(S.review(make([...q.records,q.records[0]])),/duplicate/);
assert.equal(S.reconcile(q.raw,S.sourceFromDiagnostic(make(q.records.map((x,i)=>i===0?{...x,position:x.position.map((n,j)=>j===0?n+0.000001:n)}:x)))).sourceTransformOrColourChangedIds.length,6);
const a={preferredIndex:0,diagnostic:make()},b={preferredIndex:1,diagnostic:make(q.records,q.raw,1)},whole={preferred:{registrationIndex:1},results:[{report:{preferred:{frontIndex:0},body:[{frontIndex:0,report:a}]}},{report:{preferred:{frontIndex:2},body:[{frontIndex:2,report:b}]}}]};
await S.attach(whole);assert(!Object.hasOwn(a.diagnostic,'nominalAccessInput')&&!Object.hasOwn(b.diagnostic,'nominalAccessInput'));assert(!a.nominalAssembly);assert.equal(b.nominalAssembly.selectedIndex,1);assert.equal(b.nominalAssembly.nominalRemovedParts,41);
const missingAssets={preferredIndex:0,diagnostic:make()};await S.attach(missingAssets,()=>{},new Map());assert.equal(missingAssets.nominalAssembly.nominalRemovedParts,41);assert.equal(missingAssets.nominalAssembly.sourceExtraction.status,'withheld');assert.equal(missingAssets.nominalAssembly.sourcePeel.status,'withheld');assert.equal(missingAssets.nominalAssembly.pinMateReview.status,'withheld');assert(!missingAssets.nominalAssembly.sourcePeel.physicalFitCertified);assert(!missingAssets.nominalAssembly.sourceExtraction.sourceAssemblyAccepted&&!Object.hasOwn(missingAssets.diagnostic,'nominalAccessInput'));
const invalid={preferredIndex:0,diagnostic:{...d,nominalAccessInput:null}};await S.attach(invalid);assert.equal(invalid.nominalAssembly.nominalStatus,'withheld');assert(!Object.hasOwn(invalid.diagnostic,'nominalAccessInput'));assert.equal(invalid.diagnostic.ldr,d.ldr);
const noSelection={preferred:null,body:[{frontIndex:0,report:{preferredIndex:0,diagnostic:make()}}]};await S.attach(noSelection);assert(!Object.hasOwn(noSelection.body[0].report.diagnostic,'nominalAccessInput'));assert(!noSelection.body[0].report.nominalAssembly);
// Fractional axial wheel research must survive the strict CAD chapter
// round trip; source diagnostics must not acquire nominal opt-in markers.
for(const trackStuds of [17.75,21.25]){
 const large=D.assess({wheelDiameterMm:81.6,trackStuds}).alternatives[0],d=make(large.records,large.raw),r=await S.review(d);
 assert.equal(r.nominalStatus,'conditional-nominal-rigid-sequence-found');assert.equal(r.nominalRemovedParts,51);assert.equal(r.nominalResidualParts,0);assert.equal(r.relation.sourceRecords,58);assert.equal(r.unresolvedSourceIds.length,12);assert(!r.relation.completeSourceCorrespondence);
 assert(Object.keys(S.flags).every(k=>r[k]===false));
 const marked={...d,ldr:d.ldr.replace('0 !TECHNIC_DIAGNOSTIC_ID left-wheel-rim','0 !TECHNIC_DIAGNOSTIC_ID left-wheel-rim\n0 !TECHNIC_WHEEL_AXIAL_RESEARCH left-wheel-rim')};await assert.rejects(S.review(marked),/source count changed/);
}
console.log('PASS restricted nominal path replay, exact 41 nominal / 48 source axle reconciliation, 12 unresolved source records, rejection and selected-only worker sanitisation; no assembly instructions or physical acceptance.');
})().catch(e=>{console.error(e);process.exitCode=1;});

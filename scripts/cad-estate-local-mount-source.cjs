// Public synthetic estate. Fresh independent source observations are
// compared to the local added-frame screen; no previously pinned result
// may qualify this registration. Render only the best finite source
// candidate in each original architecture group, not a vehicle installation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),F=require('./cad-rear-architecture-fixture.cjs'),A=require('../car-rear-architecture-portfolio'),P=require('../car-rear-mount-source-observations'),Review=require('../car-rear-mount-review'),D=require('../car-direct-rear-axle'),Assets=require('../car-registered-source-assets'),Local=require('../car-registered-rear-local-source'),Finite=require('./cad-direct-axle-hard-stops.cjs'),Diag=require('./cad-rear-mount-registration-diagnostic.cjs');
const cases=[
  {
    "row": "rigid/direct-frame-4-3708-3708|positive-x-rearward|front-engine|front-engine-spine",
    "shift": [
      -0.5,
      0.6,
      0
    ],
    "sourceRecords": 110,
    "mates": 126,
    "connected": 70,
    "retained": 56,
    "removed": 3,
    "parts": [
      "32316",
      "2780",
      "2780",
      "32316",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      27.920612
    ],
    "mirrored": true
  },
  {
    "row": "rigid/direct-frame-4-3708-3708|positive-x-rearward|front-engine|front-engine-spine",
    "shift": [
      0.5,
      0.6,
      0
    ],
    "sourceRecords": 106,
    "mates": 120,
    "connected": 172,
    "retained": 52,
    "removed": 7,
    "parts": [
      "32316",
      "2780",
      "2780",
      "32316",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      27.920612
    ],
    "mirrored": true
  },
  {
    "row": "rigid/direct-frame-4-3708-3708|positive-x-rearward|rear-engine|rear-engine-ladder",
    "shift": [
      -0.5,
      0.6,
      0
    ],
    "sourceRecords": 89,
    "mates": 98,
    "connected": 52,
    "retained": 35,
    "removed": 0,
    "parts": [
      "32316",
      "2780",
      "2780",
      "32316",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      27.920612
    ],
    "mirrored": true
  },
  {
    "row": "rigid/direct-frame-4-3708-3708|positive-x-rearward|rear-engine|rear-engine-ladder",
    "shift": [
      0.5,
      0.6,
      0
    ],
    "sourceRecords": 86,
    "mates": 94,
    "connected": 92,
    "retained": 32,
    "removed": 3,
    "parts": [
      "32316",
      "2780",
      "2780",
      "32316",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      27.920612
    ],
    "mirrored": true
  },
  {
    "row": "rigid/direct-frame-4-5-3708-3708|positive-x-rearward|front-engine|front-engine-spine",
    "shift": [
      -0.5,
      0.6,
      0
    ],
    "sourceRecords": 120,
    "mates": 144,
    "connected": 180,
    "retained": 56,
    "removed": 3,
    "parts": [
      "32523",
      "2780",
      "2780",
      "32523",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      23.920612
    ],
    "mirrored": true
  },
  {
    "row": "rigid/direct-frame-4-5-3708-3708|positive-x-rearward|front-engine|front-engine-spine",
    "shift": [
      0.5,
      0.6,
      0
    ],
    "sourceRecords": 116,
    "mates": 138,
    "connected": 658,
    "retained": 52,
    "removed": 7,
    "parts": [
      "32523",
      "2780",
      "2780",
      "32523",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      23.920612
    ],
    "mirrored": true
  },
  {
    "row": "rigid/direct-frame-4-5-3708-3708|positive-x-rearward|rear-engine|rear-engine-ladder",
    "shift": [
      -0.5,
      0.6,
      0
    ],
    "sourceRecords": 99,
    "mates": 116,
    "connected": 98,
    "retained": 35,
    "removed": 0,
    "parts": [
      "32523",
      "2780",
      "2780",
      "32523",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      23.920612
    ],
    "mirrored": true
  },
  {
    "row": "rigid/direct-frame-4-5-3708-3708|positive-x-rearward|rear-engine|rear-engine-ladder",
    "shift": [
      0.5,
      0.6,
      0
    ],
    "sourceRecords": 96,
    "mates": 112,
    "connected": 399,
    "retained": 32,
    "removed": 3,
    "parts": [
      "32523",
      "2780",
      "2780",
      "32523",
      "2780",
      "2780"
    ],
    "rank": [
      0,
      6,
      23.920612
    ],
    "mirrored": true
  }
];
const root=path.resolve(__dirname,'../cad-native-bundles'),fetcher=async name=>{const file=path.resolve(root,name);assert(file.startsWith(root+path.sep));return fs.existsSync(file)?new Response(fs.readFileSync(file)):new Response('',{status:404});};
async function known(meshes){for(const e of P.cases){const {target,plan,pack}=F(e.reference.kind),r=Local.run(target,plan,pack,e.reference.row,e.exactFrameShift,meshes);assert.equal(r.sourceRecords,e.records);assert.equal(r.sourceRecordKey,e.sourceRecordKey);assert.equal(r.nominalMateKey,e.nominalMateKey);assert.equal(r.sourcePoseCount,e.sourcePoseCount);assert.equal(r.sourceFiniteMountClear,e.finiteClear);assert.deepEqual(r.poses.map(x=>x.minimumGroundLdu),e.sourceGroundLdu);assert.deepEqual(r.poses.map(x=>x.nonMating),e.nonMating);assert(r.poses.every((p,i)=>p.boundaryPairs.length<=e.boundaryCounts[i]));assert(!r.independentCADAccepted&&!r.physicalFitCertified);console.log('LOCAL_MOUNT_PARITY '+JSON.stringify({kind:e.reference.kind,shift:e.exactFrameShift,records:r.sourceRecords,states:r.sourcePoseCount,finiteClear:r.sourceFiniteMountClear}));}}
async function run(folder,out,group){assert(folder&&out&&['front','rear'].includes(group));fs.mkdirSync(out,{recursive:true});const {target,plan,pack}=F('estate'),meshes=await Assets.load(fetcher,''),mesh=Finite.meshLoader(folder),results=[];if(group==='front')await known(meshes);const chosen=cases.filter(e=>e.row.includes('|'+group+'-engine|'));assert.equal(chosen.length,4);
 for(const [i,e] of chosen.entries()){const c=Local.context(target,plan,pack,e.row,e.shift),{q,m,r,row,p}=c,local=Local.evaluate(c,meshes,console.log),source=[];assert.equal(local.sourceRecords,e.sourceRecords);assert.equal(m.mates,e.mates);assert.equal(r.connectedTwoRoutes,e.connected);assert.equal(r.retainedFrameParts,e.retained);assert.equal(r.removedIds.length,e.removed);assert.deepEqual(m.added.map(x=>x.part),e.parts);assert.deepEqual(m.rankingVector,e.rank);assert.equal(m.mirroredSourceBounds,e.mirrored);
 const transformed=new Map();for(const pose of D.poses){const a=D.poseRecords(q,pose),records=a.records.concat(m.addedRecords),d={...a,fixture:p.fixture,records,candidate:{mates:m.allNominalMates,pinionRetained:q.pinionRetained}},s=Finite.finite(d,mesh,transformed);source.push(s);}
 const reference={kind:'estate',row:e.row,shift:e.shift,connected:r.connectedTwoRoutes,records:m.records,mates:m.mates,parts:e.parts,mirrored:e.mirrored,score:e.rank,retained:e.retained,removed:e.removed},report={nominalMateKey:JSON.stringify(m.allNominalMates),sourceGroundLdu:source.map(x=>x.minimumActualStaticGroundMarginLdu),schema:'technic-rear-mount-finite-source-v1',reference,fixture:p.fixture,exactFrameShift:e.shift,nominalMates:m.mates,nominalParts:m.records,records:q.records.length+m.addedRecords.length,sourceRecordKey:Local.key(q.records.concat(m.addedRecords)),sourcePoseCount:source.length,minimumGroundLdu:Math.min(...source.map(x=>x.minimumActualStaticGroundMarginLdu)),nonMating:source.map(x=>x.nonMating),wheelStopGaps:source.map(x=>x.wheelStopProofs.map(y=>y.gapLdu)),boundaryCounts:source.map(x=>x.boundaryPairs.length),finiteClear:source.every(x=>x.nonMating.length===0&&x.wheelStopProofs.length===4&&x.wheelStopProofs.every(z=>!z.intrusion)&&x.minimumActualStaticGroundMarginLdu>=.5),vehicleInstalled:false,physicalFitCertified:false,workingDriveAccepted:false};assert.equal(local.sourceRecordKey,report.sourceRecordKey);assert.equal(local.sourcePoseCount,11);assert.equal(local.sourceFiniteMountClear,report.finiteClear);assert.deepEqual(local.poses.map(p=>p.nonMating),report.nonMating);assert.deepEqual(local.poses.map(p=>p.minimumGroundLdu),report.sourceGroundLdu);assert(local.poses.every((p,i)=>p.boundaryPairs.length<=report.boundaryCounts[i]));const proof=Review.match(p.fixture,row,r,report);assert(proof.valid);assert.equal(proof.finiteClear,report.finiteClear);fs.writeFileSync(path.join(out,'candidate-'+i+'.json'),JSON.stringify({report,local},null,2));const summary={i,reference,sourceRecords:report.records,finiteClear:report.finiteClear,ground:report.minimumGroundLdu,nonMatingPairs:[...new Set(report.nonMating.flat().map(x=>x.pair))],frozenStates:report.sourcePoseCount,targetDemands:local.targetDemands,physicalFitCertified:false};results.push({report,summary});console.log('ESTATE_MOUNT '+JSON.stringify(summary));}
 const best=results.filter(x=>x.report.finiteClear).sort((a,b)=>b.report.reference.retained-a.report.reference.retained||b.report.minimumGroundLdu-a.report.minimumGroundLdu||a.report.records-b.report.records||a.summary.i-b.summary.i)[0];let diagnostic=null;if(best){diagnostic=Diag.run(folder,path.join(out,'nine-view'),best.summary.i,{observation:best.report});assert.equal(diagnostic.states.length,11);assert(diagnostic.states.every(s=>s.images===9));console.log('ESTATE_MOUNT_SELECTED '+JSON.stringify({summary:best.summary,images:diagnostic.states.reduce((n,s)=>n+s.images,0),report:best.report}));}const result={group,results:results.map(x=>x.summary),selected:best?.summary??null,independentCADImages:diagnostic?.states.reduce((n,s)=>n+s.images,0)??0,physicalFitCertified:false};fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(result,null,2));console.log('ESTATE_MOUNT_GROUP '+JSON.stringify(result));return result;}
if(require.main===module)run(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});module.exports={run,cases};
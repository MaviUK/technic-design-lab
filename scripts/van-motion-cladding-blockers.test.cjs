'use strict';const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),z=require('node:zlib'),H=require('../car-access-sha256'),T=require('../car-selected-finished-front-steering');
const raw=fs.readFileSync(P.join(__dirname,'../research/fixtures/van-motion-cladding-blockers.json.gz'));A.equal(require('node:crypto').createHash('sha256').update(raw).digest('hex'),'7dcd6bc236e60c76786010718daead0aae1b990ce11c8b7639af713a141ff672');
const f=JSON.parse(z.gunzipSync(raw)),parent={featureBodywork:{appearance:f.appearance}},run=(p,roots,max)=>T.trimBlockedCladding(p,f.retained,f.extra,f.kinematics,roots,max);
const results=run(parent,f.baseIds);A.equal(results.length,1);const n=results[0];A.deepEqual(n.trim.slice().sort(),f.trim.slice().sort());A.equal(H.hash(JSON.stringify(n.placements)),f.expectedHash);A.deepEqual([n.motion.minDegrees,n.motion.maxDegrees],[-10,10]);A(n.validation.ok&&n.validation.components.length===1);
A.equal(run({...parent,featureBodywork:{appearance:{...f.appearance,[f.trim[0]]:'glass'}}},f.baseIds).length,0,'Protected cladding must not be removed');
A.equal(run(parent,f.baseIds.concat(f.trim[1])).length,0,'Base root must not be removed');
A.equal(run(parent,f.baseIds,1).length,0,'Bounded removal limit must not be exceeded');
A.equal(run(parent,f.baseIds,0).length,0);
console.log('PASS motion-derived unlabelled leaf cladding blocker removal, exact retained nominal graph, protected-role/root/removal-bound withholding. Exterior recovery, source, external CAD and physical fit not accepted by this test.');

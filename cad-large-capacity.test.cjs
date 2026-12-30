/* Original synthetic beam chain and arbitrary undirected graphs.
 * Exact sequence ranking only, no physical assembly approval. */
const assert=require('node:assert/strict'),crypto=require('node:crypto'),C=require('./connections'),M=require('./editor-model'),B=require('./cad-bridge'),A=require('./cad-assembly-access').create(s=>crypto.createHash('sha256').update(s).digest('hex'));
assert.equal(C.MAX,1300);assert.equal(M.CAPACITY,C.MAX);assert.equal(M.MAX,500);
let state=8791;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
for(let k=0;k<150;k++){
 const ids=Array.from({length:1+k%43},(_,i)=>'g'+i),edges=new Map(ids.map(x=>[x,new Set()]));
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)if(rand()<k%4*.07){edges.get(ids[i]).add(ids[j]);edges.get(ids[j]).add(ids[i]);}
 const remaining=new Set(ids.filter(()=>rand()>.15)),counts=A.removalComponentCounts(remaining,edges);
 for(const id of remaining){const r=new Set(remaining);r.delete(id);assert.equal(counts.get(id),A.connectedGroups(r,edges).length);}
}
const raw=(id,part,position)=>({id,part,position,axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'}),chain=n=>Array.from({length:n},(_,i)=>raw('b'+i,'43857',[i,i%2,0])).concat(Array.from({length:n-1},(_,i)=>raw('p'+i,'2780',[i+1,.5,0])));
const input=chain(650),v=C.validateAssembly(input);assert.equal(input.length,1299);assert(v.ok);assert.equal(v.mates.length,1298);
const s=M.snapshot(input);assert.deepEqual(M.restore(s),M.validate(input));assert(s.result.validation.ok);assert(Buffer.byteLength(JSON.stringify(s.result))<2e6);assert(B.verifyRoundTrip(input).unchanged);
const report=A.analyse(input);assert.equal(report.status,'conditional-nominal-cardinal-sequence-found');assert.equal(report.stats.removedParts,1299);assert.equal(report.stats.residualParts,0);assert.equal(report.policy.maxParts,1300);assert.equal(report.physicalFitCertified,false);
assert.deepEqual(A.verify(input,report),report);
const R=require('./cad-rigid-access').create(s=>crypto.createHash('sha256').update(s).digest('hex'));
const hierarchical=R.analyse(input);assert.equal(hierarchical.status,'conditional-nominal-rigid-sequence-found');
assert.equal(hierarchical.stats.removedParts,1299);assert.equal(hierarchical.stats.residualParts,0);assert.equal(hierarchical.stats.rigidOperations,0);
assert.equal(hierarchical.physicalFitCertified,false);assert.deepEqual(R.verify(input,hierarchical),hierarchical);
assert.equal(new Set(hierarchical.chapters.flat()).size,1299);
const small=chain(4);assert.equal(A.analyse(small).policy.maxParts,500);
assert.throws(()=>M.validate([...input,raw('x','43857',[800,0,0]),raw('y','43857',[801,0,0])]),/1300/);
assert.throws(()=>C.validateAssembly([...input,raw('x','43857',[800,0,0]),raw('y','43857',[801,0,0])]),/1300/);
console.log('PASS 150 exact graph removal rankings, 1299-piece nominal mapped chain, snapshot, verified CAD sequence and hard capacity boundary.');

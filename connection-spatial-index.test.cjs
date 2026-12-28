/* Nominal assembly broad-phase parity against the unchanged exhaustive rules.
 * Original synthetic fixture, generated invalid perturbations and an abstract
 * plate chain; none is a real or physically verified vehicle. */
const assert=require('node:assert/strict'),C=require('./connections'),seed=require('./scripts/fixtures/utility-curved-incumbent.json');
let state=0xcafe1234;const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296),choose=a=>a[Math.floor(random()*a.length)];
function parity(raw){const a=C.validateAssembly(raw,{spatialIndex:false}),b=C.validateAssembly(raw);assert.deepEqual(b,a);return b;}
const full=parity(seed.placements);assert(full.ok&&full.mates.length===596);
// Preserve issue ordering and components for intentionally damaged variants.
for(let i=0;i<28;i++){
 const parts=Array.from({length:30+Math.floor(random()*40)},(_,j)=>{const p=choose(seed.placements),d=Array.from({length:3},()=>Math.round((random()-.5)*12)/2);return {...p,id:'fuzz-'+j,position:p.position.map((v,k)=>Math.round((v+d[k])*100000)/100000)};});
 parity(parts);
}
for(const delta of [[-4,-4,-4],[-.5,-.5,-.5],[4,4,4]]){
 const moved=seed.placements.map(p=>({...p,position:p.position.map((v,i)=>Math.round((v+delta[i])*100000)/100000)}));assert(parity(moved).ok);
}
const plate=(id,x,y,z)=>({id,part:'3020',position:[x,y,z],axis:[0,1,0],along:[1,0,0]});
const chain=Array.from({length:500},(_,i)=>plate('plate-'+i,0,0,Number(((250-i)*.4).toFixed(1))));
let t=performance.now();const exhaustive=C.validateAssembly(chain,{spatialIndex:false}),slow=performance.now()-t;t=performance.now();const indexed=C.validateAssembly(chain),fast=performance.now()-t;
assert.deepEqual(indexed,exhaustive);assert(indexed.ok);assert.equal(indexed.mates.length,8*499);assert.equal(indexed.components.length,1);
// Same socket claimed twice, and cells exactly at a negative bin edge.
for(const bad of [[plate('a',-4,-4,-4),plate('b',-4,-4,-4.4),plate('c',-4,-4,-4.4)],[plate('a',-4,-4,-4),plate('b',-3.5,-4,-4.4)]]){assert(!parity(bad).ok);}
assert.deepEqual(C.beamCoupon().validation,C.validateAssembly(C.beamCoupon().placements,{spatialIndex:false}));
assert.deepEqual(C.axleCoupon().validation,C.validateAssembly(C.axleCoupon().placements,{spatialIndex:false}));
console.log('Spatial/exhaustive exact result parity: 421-piece vehicle, 28 mixed invalid scenes, three translations, ordinary coupons, boundary/duplicate contacts and connected 500-part plate chain (3992 stud mates). Timing sample: '+Math.round(slow)+' ms exhaustive → '+Math.round(fast)+' ms indexed; no timing threshold.');

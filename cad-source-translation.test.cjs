const assert=require('node:assert/strict'),T=require('./cad-source-translation'),S=require('./cad-source-surface');
const fixed=[[0,0,0],[1,0,0],[0,1,0]],parallel=fixed.map(p=>[p[0],p[1],p[2]+5]);
const contact=T.sweptTriangle(fixed,parallel,[0,0,-10]);assert(contact.entryT<.5&&contact.exitT>.5);assert(contact.exitT-contact.entryT<1e-7);assert(!S.intersects(S.triangle(fixed),S.triangle(parallel)));assert(!S.intersects(S.triangle(fixed),S.triangle(parallel.map(p=>[p[0],p[1],p[2]-10]))));
assert.equal(T.sweptTriangle(fixed,parallel,[0,0,10]),null);assert.equal(T.sweptTriangle(fixed,parallel.map(p=>[p[0]+2,p[1],p[2]]),[0,0,-10]),null);
const side=fixed.map(p=>[p[0]+2,p[1],p[2]]),hit=T.sweptTriangle(fixed,side,[-4,0,0]);assert(hit.entryT<.25&&hit.exitT>.75);
assert.equal(T.sweptTriangle(fixed,side,[0,3,0]),null);
const tangent=T.sweptTriangle(fixed,fixed,[0,0,5]);assert.equal(tangent.entryT,0);assert(tangent.exitT<1e-7);
const skew=[[.2,.2,2],[.2,.2,3],[.2,.8,2]],c=T.sweptTriangle(fixed,skew,[0,0,-4]);assert(c.entryT<.5&&c.exitT>.75);
const witness=T.examine(T.prepare([fixed]),[parallel],[0,0,-10]);assert.equal(witness.status,'source-surface-contact');assert.deepEqual(witness.contact,contact);assert.equal(witness.testedPairs,1);assert.equal(T.examine(T.prepare([fixed]),[parallel],[0,0,10]).status,'no-continuous-source-surface-contact-observed');
const noHit=fixed,other=[[.8,.8,5],[.9,.8,5],[.8,.9,5]],offset=fixed.map(p=>[p[0],p[1],2]);
const i=T.prepare([noHit,offset]),result=T.examine(i,[other],[0,0,-10],{maxPairTests:1});assert.equal(result.status,'budget-withheld');assert.equal(result.testedPairs,1);assert.equal(T.examine(i,[other],[0,0,-10]).status,'no-continuous-source-surface-contact-observed');
// A deterministic adversarial cross-check: every static source SAT hit in
// 21 samples of a varied translation must be covered by the continuous
// interval, including an entirely between-samples crossing tested above.
let seed=387329;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;
let sampledHits=0;for(let k=0;k<160;k++){const tri=()=>Array.from({length:3},()=>[rnd()*4-2,rnd()*4-2,rnd()*4-2]),a=tri(),b=tri(),delta=[rnd()*8-4,rnd()*8-4,rnd()*8-4],window=T.sweptTriangle(a,b,delta);for(let j=0;j<=20;j++){const t=j/20,m=b.map(p=>p.map((n,l)=>n+delta[l]*t));if(S.intersects(S.triangle(a),S.triangle(m))){sampledHits++;assert(window&&window.entryT<=t+1e-9&&window.exitT>=t-1e-9);}}}assert(sampledHits>30);
for(const k of Object.keys(T.flags))assert.equal(witness[k],false);
assert.throws(()=>T.sweptTriangle(fixed,parallel,[0,0,0]),/translation/);assert.throws(()=>T.prepare([[[0,0,0],[0,0,0],[0,0,0]]]),/nondegenerate/);
console.log('PASS continuous source surface sweep: missed-midpoint crossing, coplanar/skew contact, tangency, separated direction and validated conservative scope.');

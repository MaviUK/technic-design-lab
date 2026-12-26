const assert=require('node:assert/strict'),P=require('./car-registered-source-peel');
const I=[1,0,0,0,1,0,0,0,1],record=(id,modelId,position=[0,0,0])=>({id,modelId,colour:16,position,matrix:I}),mesh=triangles=>({faces:new Float64Array(triangles.flatMap(t=>[...t.flat(),0,0,0]))}),assets=new Map(),records=[record('centre','centre')];
assets.set('centre',mesh([[[0,0,0],[.2,.2,0],[.2,0,.2]]]));
for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const id='panel-'+axis+'-'+sign,others=[0,1,2].filter(i=>i!==axis),point=(x,y)=>{const p=[0,0,0];p[axis]=3*sign;p[others[0]]=x;p[others[1]]=y;return p;},a=point(-1,-1),b=point(1,-1),c=point(1,1),d=point(-1,1);assets.set(id,mesh([[a,b,c],[a,c,d]]));records.push(record(id,id));}
const q=P.analyse(records,['centre'],assets);
assert.equal(q.initiallyRemovable,6);assert.equal(q.removedRecords,7);assert.equal(q.residualRecords,0);assert.equal(q.removedUnresolvedRecords,1);assert.equal(q.status,'surface-peel-complete');assert.equal(q.removals.at(-1).id,'centre');assert.equal(q.removals.at(-1).retainedRecords,0);assert(q.stats.pairCacheHits>=0);
const summary=P.summary(q);for(const k of ['residualIds','removals','residualPaths'])assert(!Object.hasOwn(summary,k));for(const k of Object.keys(P.flags))assert.equal(summary[k],false);
const coincident=[record('a','centre'),record('b','centre')],core=P.analyse(coincident,['b'],assets);assert.equal(core.removedRecords,0);assert.equal(core.residualContactPaths,12);assert.equal(core.status,'surface-peel-contact-core');assert(core.residualPaths.every(r=>r.status==='source-surface-contact'&&r.blockerId!==r.id));
const limited=P.analyse(coincident,['b'],assets,()=>{},{maxPathAudits:1});assert.equal(limited.status,'surface-peel-budget-withheld');assert.equal(limited.residualContactPaths,1);assert.equal(limited.residualWithheldPaths,11);assert(limited.stats.searchLimited);
const sweepLimited=P.analyse(coincident,['b'],assets,()=>{},{maxSweepQueries:1});assert.equal(sweepLimited.status,'surface-peel-budget-withheld');assert(sweepLimited.stats.searchLimited);assert(sweepLimited.stats.sweepQueries<=1);
assert.throws(()=>P.analyse(records,['missing'],assets),/exact source/);assert.throws(()=>P.analyse(records,['centre'],new Map()),/source record/);assert.throws(()=>P.analyse(records,['centre'],assets,()=>{},{maxPathAudits:5000}),/budget/);
assert.throws(()=>P.analyse([record('flat','flat')],[],new Map([['flat',mesh([[[0,0,0],[0,0,0],[0,0,0]]])]])),/nondegenerate/);
console.log('PASS source peel exposure of initially trapped record, monotone multi-pass accounting, exact residual contact core, withheld budgets and research-only summary.');
// A numerical initial contact is classifiable only when the exact cardinal
// triangle extrema move farther apart; positive overlap and later events fail.
const a={min:[0,0,0],max:[1,1,0]},b={min:[1,0,0],max:[2,1,0]},initial={entryT:0,exitT:1e-9};assert(P.separatingBoundary(a,b,[1,0,0],initial));assert(P.separatingBoundary(b,a,[-1,0,0],initial));assert(!P.separatingBoundary(a,b,[-1,0,0],initial));assert(!P.separatingBoundary(a,{...b,min:[.999999,0,0]},[1,0,0],initial));assert(!P.separatingBoundary(a,b,[1,0,0],{entryT:.1,exitT:.2}));assert(!P.separatingBoundary(a,b,[1,1,0],initial));
console.log('PASS exact initial separating-plane guard; no positive-overlap, reverse, diagonal or later-contact exemption.');

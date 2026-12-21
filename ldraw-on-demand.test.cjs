const assert=require('node:assert/strict');
const R=require('./part-suggestions.js'),D=require('./ldraw-on-demand.js');
const model={
 center:[0,0,0],size:[60,30,5],faces:new Float32Array([
   0,0,0,3,0,0,3,1.5,0,1,1,1,
   0,0,0,3,1.5,0,0,1.5,0,1,1,1
 ])
};
const template=R.renderLDrawTemplate(model,'fixture-01',0);
assert(template);
assert.equal(template.kind,'ldraw');
assert.equal(template.source,'LDraw visual geometry');
assert.equal(template.sampled,false);
assert(template.pixels>=6);
const rect=[.1,.1,.4,.4/template.ratio];
const region={mask:template.mask,maskSize:28,rect,pixels:150};
assert.deepEqual(D.ids('fixture-01, 2780  fixture-01'),['fixture-01','2780']);
assert.throws(()=>D.ids(''),/1–6/);
assert.throws(()=>D.ids('../a'),/simple LDraw/);
assert.throws(()=>D.ids('1,2,3,4,5,6,7'),/1–6/);
assert.throws(()=>D.ids('a'.repeat(181)),/six short/);
assert.throws(()=>R.renderLDrawTemplate({},'fixture-01'),/Invalid visual/);
assert.throws(()=>R.renderLDrawTemplate(model,'../escape'),/Invalid visual/);
const many=R.renderLDrawTemplate({
 ...model,faces:new Float32Array(Array.from({length:15000},()=>Array.from(model.faces.slice(0,12))).flat())
},'large-geometry',0);
assert(many);
assert.equal(many.sampled,true);
assert.equal(many.sourceTriangles,15000);
assert.throws(()=>R.rankExtra(region,new Map(Array.from({length:101},(_,i)=>[String(i),[template]]))),/bounded/);
(async()=>{
 let requested=[],progress=[];
 const api={available:async()=>new Set(['fixture-01','broken','duplicate']),
   get:async id=>{requested.push(id);if(id==='broken')throw Error('bad model');return model;}};
 const ranked=await D.compare(region,'fixture-01,unknown,broken,fixture-01',api,{
   imageWidth:100,imageHeight:100,limit:5,onProgress:x=>progress.push(x)});
 assert.equal(ranked.attempted,2);
 assert.equal(requested.length,2);
 assert.equal(ranked.availableCount,3);
 assert.equal(ranked.selected,3);
 assert(ranked.skipped.some(x=>x.id==='unknown'));
 assert(ranked.skipped.some(x=>x.id==='broken'));
 assert.equal(ranked.results.length,1);
 assert.equal(ranked.results[0].id,'fixture-01');
 assert.equal(ranked.results[0].visualOnly,true);
 assert.equal(ranked.results[0].status,'unverified-match');
 assert(ranked.results[0].score>=99.5);
 assert.equal(progress.length,2);
 assert.equal((await D.compare({...region,pixels:3},'fixture-01',api)).attempted,0);
 assert.throws(()=>D.ids('abc,?'),/simple LDraw/);
 await assert.rejects(()=>D.compare(region,'fixture-01',{}),/unavailable/);
 await assert.rejects(()=>D.compare(region,'fixture-01',{
   available:async()=>[],get:async()=>model
 }),/availability list/);
 console.log('PASS bounded LDraw shortlist matching, visual-only ranking, invalid inputs, unavailable IDs, mesh budgets, and progressive reporting.');
})().catch(e=>{console.error(e);process.exitCode=1;});
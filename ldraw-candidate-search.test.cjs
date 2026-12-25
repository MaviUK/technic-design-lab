const assert=require('node:assert/strict'),S=require('./ldraw-candidate-search.js');
const page={rows:[
 {part_id:'2780',name:'Technic friction pin',ldraw_model_id:'2780',ldraw_release:'2026-11',source_category:'Pins'},
 {part_id:'2780_alt',name:'Technic pin duplicate',ldraw_model_id:'2780',ldraw_release:'2026-11'},
 {part_id:'3705',name:'Technic axle 4L',ldraw_model_id:'3705',ldraw_release:'2026-11'},
 {part_id:'ancient',name:'Old model',ldraw_model_id:'ancient',ldraw_release:'2025-01'},
 {part_id:'none',name:'No model',ldraw_model_id:null},
 {part_id:'mal',name:'Invalid',ldraw_model_id:'../invalid'},
 {part_id:'notstored',name:'Not stored',ldraw_model_id:'notstored'}
],total:400,truncated:true};
const available=new Set(['2780','3705','ancient']);
const result=S.shortlist(page,available);
assert.deepEqual(result.items.map(x=>x.id),['2780','3705']);
assert.equal(result.items[0].name,'Technic friction pin');
assert.equal(result.items[0].status,'visual-only');
assert.equal(result.items[0].modelSource,'LDraw Parts Library');
assert.equal(result.availableCount,3);
assert.equal(result.totalMatches,400);
assert.equal(result.truncated,true);
assert.equal(S.shortlist(page,available,{limit:1}).items.length,1);
assert.throws(()=>S.shortlist({},available),/Invalid bounded/);
assert.throws(()=>S.shortlist({rows:Array(101).fill({})},available),/Invalid bounded/);
assert.throws(()=>S.shortlist(page,new Set(),{limit:21}),/Invalid bounded/);
(async()=>{
 let query='',count=0;
 const fetched=await S.search('technic pin',{
   search:async term=>{query=term;count++;return page;},
   available:async()=>available
 });
 assert.equal(query,'technic pin');
 assert.equal(count,1);
 assert.deepEqual(fetched.items.map(x=>x.id),['2780','3705']);
 await assert.rejects(()=>S.search('x',{search:async()=>page,available:async()=>available}),/2–80/);
 await assert.rejects(()=>S.search('technic pin',{}),/unavailable/);
 console.log('PASS LDraw name-to-model lookup: source availability, duplicate suppression, bounded catalogue pages and remote read-only search.');
})().catch(e=>{console.error(e);process.exitCode=1;});
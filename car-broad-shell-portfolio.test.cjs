'use strict';
// The masks and geometry are deliberately not fabricated as verified models.
// This unit exercises comparison routing with a test-double local verifier;
// full worker geometry/evidence is tested separately by the independent gate.
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const ctx={module:{exports:{}},require:p=>p==='./car-broad-shell-evidence'?{verify:(j,r)=>{if(!r.testAccepted||j.strategy!==r.summary.strategy||j.parent!==r.parent)throw Error('not accepted');return true;},withheld:(j,r)=>{if(r.summary.strategy!==j.strategy||r.parent!==j.parent)throw Error('wrong parent');return true;}}:{hash:x=>crypto.createHash('sha256').update(x).digest('hex')}};
vm.runInNewContext(fs.readFileSync(require.resolve('./car-broad-shell-portfolio.js'),'utf8'),ctx);const P=ctx.module.exports;
const ids=['front','left','rear','overhead'],before=[72.9434,62.741,72.9434,72.5369],parent={id:'same synthetic hatch snapshot'},job={parent},frames=[{id:'test parent mask'}],reference={id:'test same reference'};
const example=(strategy,parts,raw,deep,id=strategy)=>({testAccepted:true,parent,candidate:{placements:[{id}]},parentSourceViews:frames,instructionEvidence:{reference},summary:{strategy,starting:770,ending:parts,chapterCount:34,source:{views:ids.map((id,i)=>({id,before:before[i],after:raw[i]})),foreground:{views:ids.map((id,i)=>({id,before:before[i],after:raw[i]}))}},gap:{rows:ids.map((id,i)=>({id,before:{deep:1000},after:{deep:1000-deep[i]}}))}}});
const rail=example('two-rail',806,[73.9276,65.3075,73.9276,72.6709],[106,197,106,16]),direct=example('direct',790,[73.7604,63.4706,73.7604,72.5704],[88,34,88,4]);
const wrap=(r)=>({strategy:r.summary.strategy,result:r}),compare=(...r)=>P.compare(job,r.map(wrap));
// Frozen study score values, not a new measured result.
let q=compare(rail,direct);A.equal(q.status,'local-alternatives-checked');A.equal(q.alternatives.length,2);A.equal(q.alternatives[0].strategy,'two-rail');A.equal(q.fewestPieces,q.alternatives[1].key);A.equal(q.alternatives[0].stats.deepRecovered,425);A.equal(q.alternatives[1].stats.deepRecovered,214);A.equal(q.physicalFitCertified,false);
const inferior=example('portfolio',810,[73.7,63.3,73.7,72.55],[80,20,80,3]);q=compare(inferior,rail,direct);A.equal(q.alternatives.length,2);A.equal(q.dominated.length,1);
const bad={...direct,parentSourceViews:[{id:'different baseline'}]};A.equal(compare(rail,bad).status,'withheld');
const cross={...direct,parent:{id:'other model'}};A.equal(compare(rail,cross).alternatives.length,1);A.equal(compare(rail,cross).rejected.length,1);
const duplicate={...rail,summary:{...rail.summary,strategy:'portfolio'}};A.equal(compare(rail,duplicate).alternatives.length,1);A.equal(compare(rail,duplicate).alternatives[0].strategies.length,2);
const contradictory={...duplicate,summary:{...duplicate.summary,ending:800}};A.equal(compare(rail,contradictory).status,'withheld');
const withheld={candidate:null,parent,summary:{strategy:'portfolio',reason:'no candidate'}};A.equal(compare(withheld).status,'withheld');A.equal(compare(rail,withheld).alternatives.length,1);
A.throws(()=>compare(rail,rail),/duplicate/);A.equal(compare({...rail,testAccepted:false}).status,'withheld');
console.log('PASS same-parent multi-view non-dominated alternatives, weakest-view fidelity, fewest added parts, duplicate geometry, rejected proof and divergent baseline');

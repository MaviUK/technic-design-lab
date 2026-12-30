'use strict';
// Reproduce the real failing Chromium hand-off without repeating the full photo search.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),M=require('node:module'),CP=require('node:child_process');
const C=require('../connections'),B=require('../cad-bridge'),root=P.resolve(__dirname,'..'),frozen=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const job=frozen.input,parent=job.parent??job.prior?.candidate??job.incumbent;
A.equal(frozen.route,'car-three-hole-native-portfolio-worker.js');A.equal(parent.placements.length,938);
A(C.validateAssembly(parent.placements).ok,'Authenticated failed input must itself be valid');A(B.audit(parent.placements).complete);
const sourceBefore=JSON.stringify(parent),owners=parent.placements.map(C.place),offGrid=owners.flatMap(h=>h.ports.filter(p=>p.type==='round'&&p.depth===1&&!p.center.every(v=>Number.isSafeInteger(v*2))).map(p=>({part:h.def.id,id:h.id,port:p.index,center:p.center})));
A(offGrid.length>0,'Frozen valid incumbent must preserve off-grid existing ports');console.log('AUTHENTIC_OFF_GRID_BORES',JSON.stringify(offGrid.slice(0,12)),offGrid.length);
function previous(f){
 const filename=P.join(root,f),m=new M.Module(filename,module);m.filename=filename;m.paths=M.Module._nodeModulePaths(root);m._compile(CP.execFileSync('git',['show','02c6ff6bcf038405b286b4f2cfa2a8d142019ab4:'+f],{cwd:root,encoding:'utf8'}),filename);return m.exports;
}
const paths=['car-compact-native-panels.js','car-expanded-native-portfolio.js','car-three-hole-native-portfolio.js','car-nominal-support-paths.js'];let oldFails=0;
for(const f of paths){
 const old=previous(f),next=require(P.join(root,f)),support=f.includes('support-paths'),invoke=(api)=>support?api.proposals(parent,api.graph(parent.placements,job.base.placements.map(p=>p.id)),'cabover-grid',{limit:180}):api.proposals(parent,'cabover-grid');
 let oldCount=null,oldError=null;
 try{oldCount=invoke(old).groups.length;}catch(e){oldError=e.message;A.match(oldError,/Invalid position \(half-stud grid/);oldFails++;}
 const r=invoke(next);A(Array.isArray(r.groups));for(const o of r.groups){A(o.added.every(q=>{C.place(q);return true;}));A(B.audit(o.added).complete);}
 A.equal(JSON.stringify(parent),sourceBefore,'Never rewrite a valid incumbent to fit a proposed carrier');
 console.log('GRID_REPLAY',JSON.stringify({file:f,oldCount,oldError,newCount:r.groups.length,stats:r.stats}));
}
A(oldFails>=1,'Original failure must be reproduced against exact authenticated input');
console.log('PASS ordinary beam/pin proposals reject incompatible roots instead of invalidating the stage; unchanged incumbent, no position-grid relaxation. Full held-out and assembly gates remain required.');

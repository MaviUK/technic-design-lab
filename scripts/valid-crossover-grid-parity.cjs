'use strict';
// The exact cab-over fix must not alter previously valid native proposal
// portfolios on an already qualified original crossover.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),M=require('node:module'),CP=require('node:child_process'),C=require('../connections'),B=require('../cad-bridge'),root=P.resolve(__dirname,'..');
const [stagesFile,jobFile]=process.argv.slice(2),stages=JSON.parse(fs.readFileSync(stagesFile)),job=JSON.parse(fs.readFileSync(jobFile)),candidate=n=>{const a=stages.filter(s=>s.result?.candidate?.placements.length===n);A.equal(a.length,1);const p=a[0].result.candidate;A(C.validateAssembly(p.placements).ok&&B.audit(p.placements).complete);return p;};
function previous(f){const filename=P.join(root,f),m=new M.Module(filename,module);m.filename=filename;m.paths=M.Module._nodeModulePaths(root);m._compile(CP.execFileSync('git',['show','68317dfed66049d425700a6fca1b350d5dcf12f8:'+f],{cwd:root,encoding:'utf8'}),filename);return m.exports;}
const cases=[['car-compact-native-panels.js',1000],['car-expanded-native-portfolio.js',1015],['car-three-hole-native-portfolio.js',1036],['car-nominal-support-paths.js',978]];
for(const [f,n] of cases){const p=candidate(n),before=JSON.stringify(p),old=previous(f),next=require(P.join(root,f)),support=f.includes('support-paths'),invoke=api=>support?api.proposals(p,api.graph(p.placements,job.base.placements.map(q=>q.id)),'valid-crossover-grid',{limit:180}):api.proposals(p,'valid-crossover-grid');
 const a=invoke(old),b=invoke(next);A.deepEqual(b,a,'Previously valid stock proposal ordering or geometry changed: '+f);A.equal(JSON.stringify(p),before);console.log('VALID_GRID_PORTFOLIO_PARITY',JSON.stringify({file:f,parts:n,groups:b.groups.length,stats:b.stats}));}
console.log('PASS exact prior valid source-independent native proposal parity on all four corrected engines.');

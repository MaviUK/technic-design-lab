// Deterministic disjoint partition of the exact diagnostic registry.
const assert=require('node:assert/strict'),D=require('./cad-articulated-route-diagnostic.cjs');
const count=4;
function shard(i){assert(Number.isInteger(i)&&i>=0&&i<count,'Invalid articulation shard');assert.equal(new Set(D.kinds).size,D.kinds.length);return D.kinds.filter((_,j)=>j%count===i);}
if(require.main===module){assert.equal(process.argv.length,3);const s=shard(Number(process.argv[2]));assert(s.length);console.log(s.join('\n'));}
module.exports={count,shard};

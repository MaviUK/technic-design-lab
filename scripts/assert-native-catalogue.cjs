'use strict';
/* Shared test-only contract. The pinned byte-by-byte 105-model ledger stays
 * in car-browser-native-assets.test.cjs; consumers must also verify exact
 * coverage of the current checked registry, not a stale historical count. */
const A=require('node:assert/strict'),N=require('../cad-native-parts');
const ids=()=>Object.values(N.parts).map(p=>p.modelId).sort();
function manifest(m){
 const expected=ids();A.equal(new Set(expected).size,expected.length);
 A.equal(m.schema,'technic-browser-native-assets-v1');A.equal(m.release,N.release);
 A.equal(m.models,expected.length);A(Array.isArray(m.chunks)&&m.chunks.length>0);
 const seen=m.chunks.flatMap((c,i)=>{A.equal(c.file,'source-'+String(i).padStart(2,'0')+'.json.gz');A(Array.isArray(c.models)&&c.models.length>0);return c.models;}).sort();
 A.deepEqual(seen,expected);return expected.length;
}
function meshes(m){
 const expected=ids();A.equal(m.size,expected.length);A.deepEqual([...m.keys()].sort(),expected);
 for(const id of expected)A(m.get(id)?.faces?.length>0,id+' source triangles missing');return expected.length;
}
module.exports=Object.freeze({manifest,meshes});

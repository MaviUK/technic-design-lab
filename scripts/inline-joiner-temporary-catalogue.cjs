'use strict';
/* Ephemeral research checkout only, never publishes a candidate catalogue.
 * A separate process must verify all advertised bore/side pin profiles. */
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),H=require('node:crypto');
const [folder]=process.argv.slice(2),root=P.resolve(__dirname,'..'),r=require(P.resolve(folder,'profile.json'));
A(r.physicalFitCertified===false&&r.rows.length===2&&r.definitions.length===r.chunk.models.length);
if(!r.definitions.length){console.log('No source profile eligible for nominal coupon.');process.exit(0);}
const parts=P.join(root,'parts.js'),maps=P.join(root,'cad-native-parts.js'),m=P.join(root,'cad-native-bundles','manifest.json'),bytes=fs.readFileSync(P.join(folder,r.chunk.file)),manifest=JSON.parse(fs.readFileSync(m)),original=manifest.chunks.slice(),replace=(file,key,value)=>{const s=fs.readFileSync(file,'utf8');A(s.includes(key)&&s.split(key).length===2);fs.writeFileSync(file,s.replace(key,value));};
A.equal(manifest.models,103);A.equal(manifest.chunks.length,19);A.equal(bytes.length,r.chunk.compressedBytes);A.equal(H.createHash('sha256').update(bytes).digest('hex'),r.chunk.sha256);A(r.definitions.every(d=>d.geometryStatus==='nominal'&&d.kind==='connector'&&d.cadInlineJoinerResearch===true));
replace(parts,'const catalog=[','const catalog=['+r.definitions.map(d=>JSON.stringify(d)).join(',')+',');
replace(maps,'"parts": {','"parts": {\n'+Object.entries(r.mappings).map(([id,v])=>JSON.stringify(id)+':'+JSON.stringify(v)).join(',\n')+',');
manifest.models+=r.definitions.length;manifest.chunks.push(r.chunk);A.deepEqual(manifest.chunks.slice(0,19),original);fs.writeFileSync(m,JSON.stringify(manifest,null,2)+'\n');fs.writeFileSync(P.join(root,'cad-native-bundles',r.chunk.file),bytes);
console.log('INLINE_TEMP_CATALOGUE '+JSON.stringify({models:manifest.models,selected:r.chunk.models,oldChunksUnchanged:true,physicalFitCertified:false}));

// This experimental torque group is never installed in the public app.
const route=P.join(root,'car-nominal-wheel-power-routes.js');
replace(route,'!rotor.has(kind(id))','!(rotor.has(kind(id))||by.get(id).def.cadInlineJoinerResearch===true)');
replace(route,'!rotor.has(p.def.kind)','!(rotor.has(p.def.kind)||p.def.cadInlineJoinerResearch===true)');

#!/usr/bin/env node
/* Reproducible bundle of only official licensed, hash-pinned LDraw source DATs.
 * The source directory is the existing independently checked public library
 * data, NOT the user's photo/vehicle data. Original headers are retained. */
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),Native=require('../cad-native-parts'),G=require('./compare-cad-geometry.cjs'),fallback=require('../cad-axial-half-bushes.json');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function groupsFor(ids,manifest){
 if(manifest.schema!=='technic-browser-native-assets-v1'||manifest.models!==ids.length||!Array.isArray(manifest.chunks)||!manifest.chunks.length)throw Error('Pinned native catalogue layout differs.');
 const groups=manifest.chunks.map((c,i)=>{
  if(c.file!=='source-'+String(i).padStart(2,'0')+'.json.gz'||!Array.isArray(c.models)||!c.models.length||c.models.length>8)throw Error('Pinned native chunk layout differs.');
  return c.models.slice();
 });
 const all=groups.flat(),available=new Set(ids);if(available.size!==ids.length||all.length!==ids.length||new Set(all).size!==all.length||all.some(id=>!available.has(id)))throw Error('Pinned native chunk membership differs.');
 return groups;
}
function build(input,out){
 const meshes=G.loadNative(input),ids=[...meshes.keys()].sort();if(ids.length!==Object.keys(Native.parts).length)throw Error('Native source catalogue coverage differs.');
 // The committed manifest pins the exact public asset grouping and order.
 // Rebuild from independently loaded DATs; never repack historical chunks.
 const groups=groupsFor(ids,require('../cad-native-bundles/manifest.json'));
 const chunks=[];fs.mkdirSync(out,{recursive:true});
 for(const models of groups){
   const bundles=Object.fromEntries(models.map(id=>{
     const file=path.join(input,id+'.json.gz'),bundle=fs.existsSync(file)?JSON.parse(z.gunzipSync(fs.readFileSync(file))):fallback[id];
     // Keep the original DAT headers, authors, license and complete dependencies.
     return [id,{root:bundle.root,files:bundle.files}];
   })),raw=Buffer.from(JSON.stringify(bundles)),bytes=z.gzipSync(raw,{level:9}),name='source-'+String(chunks.length).padStart(2,'0')+'.json.gz';
   fs.writeFileSync(path.join(out,name),bytes);chunks.push({file:name,models,compressedBytes:bytes.length,sha256:hash(bytes)});
 }
 const manifest={schema:'technic-browser-native-assets-v1',release:Native.release,models:ids.length,credit:'The LDraw Parts Library, original DAT author and licence headers retained. See ldraw-licenses/.',chunks};
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');return manifest;
}
if(require.main===module){const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: node scripts/build-browser-native-assets.cjs verified-public-source-dir output-dir');console.log(JSON.stringify(build(input,out),null,2));}
module.exports={build,groupsFor};

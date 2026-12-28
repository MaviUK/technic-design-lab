#!/usr/bin/env node
/* Reproducible bundle of only official licensed, hash-pinned LDraw source DATs.
 * The source directory is the existing independently checked public library
 * data, NOT the user's photo/vehicle data. Original headers are retained. */
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),Native=require('../cad-native-parts'),G=require('./compare-cad-geometry.cjs'),fallback=require('../cad-axial-half-bushes.json');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function build(input,out){
 const meshes=G.loadNative(input),ids=[...meshes.keys()].sort();if(ids.length!==Object.keys(Native.parts).length)throw Error('Native source catalogue coverage differs.');
 // Preserve the already pinned legacy chunk membership; append a separate
 // deterministic studded source group so unchanged public assets stay exact.
 const extension=new Set(require('./ldraw-cad-studded.json').models),fascia=new Set(require('./ldraw-cad-fascia.json').models),legacy=require('../cad-native-bundles/manifest.json'),groups=legacy.chunks.map(c=>c.models.filter(id=>!extension.has(id)&&!fascia.has(id))).filter(g=>g.length);
 const old=groups.flat(),expected=ids.filter(id=>!extension.has(id)&&!fascia.has(id));if(old.length!==expected.length||new Set(old).size!==old.length||expected.some(id=>!old.includes(id)))throw Error('Existing pinned native chunk membership differs.');
 const extra=ids.filter(id=>extension.has(id));for(let i=0;i<extra.length;i+=8)groups.push(extra.slice(i,i+8));
 const trim=ids.filter(id=>fascia.has(id));for(let i=0;i<trim.length;i+=8)groups.push(trim.slice(i,i+8));
 // Preserve historical dependency property order solely as serialization metadata.
 // Every DAT string is re-read from the independently hash-verified source.
 const prior=new Map();for(const c of legacy.chunks){const bytes=fs.readFileSync(path.join(__dirname,'../cad-native-bundles',c.file));if(hash(bytes)!==c.sha256)throw Error('Committed native serialization bytes differ '+c.file);const models=JSON.parse(z.gunzipSync(bytes));for(const [id,bundle] of Object.entries(models))prior.set(id,{root:bundle.root,keys:Object.keys(bundle.files)});}
 const chunks=[];fs.mkdirSync(out,{recursive:true});
 for(const models of groups){
   const bundles=Object.fromEntries(models.map(id=>{
     const file=path.join(input,id+'.json.gz'),bundle=fs.existsSync(file)?JSON.parse(z.gunzipSync(fs.readFileSync(file))):fallback[id];
     // Keep the original DAT headers, authors, license and complete dependencies.
     const previous=prior.get(id);let files=bundle.files;
     if(previous){if(previous.root!==bundle.root||previous.keys.length!==Object.keys(files).length||previous.keys.some(k=>!Object.hasOwn(files,k)))throw Error('Pinned source dependency membership changed '+id);files=Object.fromEntries(previous.keys.map(k=>[k,bundle.files[k]]));}
     return [id,{root:bundle.root,files}];
   })),raw=Buffer.from(JSON.stringify(bundles)),bytes=z.gzipSync(raw,{level:9}),name='source-'+String(chunks.length).padStart(2,'0')+'.json.gz';
   fs.writeFileSync(path.join(out,name),bytes);chunks.push({file:name,models,compressedBytes:bytes.length,sha256:hash(bytes)});
 }
 const manifest={schema:'technic-browser-native-assets-v1',release:Native.release,models:ids.length,credit:'The LDraw Parts Library, original DAT author and licence headers retained. See ldraw-licenses/.',chunks};
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');return manifest;
}
if(require.main===module){const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: node scripts/build-browser-native-assets.cjs verified-public-source-dir output-dir');console.log(JSON.stringify(build(input,out),null,2));}
module.exports={build};

const fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto'),p=require('node:path'),assert=require('node:assert/strict');
const dir='cad-native-bundles',mf=p.join(dir,'manifest.json'),m=JSON.parse(fs.readFileSync(mf)),id='41677';
assert.equal(m.models,64); assert.equal(m.chunks.length,8);
const bundle=JSON.parse(z.gunzipSync(fs.readFileSync(p.join(process.argv[2],id+'.json.gz'))));
const bytes=z.gzipSync(Buffer.from(JSON.stringify({[id]:bundle})),{level:9}),file='source-08.json.gz';
m.models++;m.chunks.push({file,models:[id],compressedBytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
fs.writeFileSync(p.join(dir,file),bytes);fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');
(async()=>{const meshes=await require('../car-browser-native-assets').load(async url=>new Response(fs.readFileSync(url)));assert.equal(meshes.size,65);assert(meshes.has(id));console.log('NATIVE_MANIFEST '+JSON.stringify(m)); const b64=bytes.toString('base64');for(let i=0;i<b64.length;i+=12000)console.log('NATIVE_CHUNK '+(i/12000)+' '+b64.slice(i,i+12000));})().catch(e=>{console.error(e);process.exitCode=1;});

/* Local static official LDraw source bundles with exact native mapping hashes.
 * Fetches fixed public catalogue files only, never a photo or candidate data. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(root,local?require('./cad-native-parts'):root.TechnicCadNativeParts,local?require('./ldraw-preview'):root.LDrawPreview);
 if(local)module.exports=api;else root.TechnicBrowserNativeAssets=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root,Native,L){
 'use strict';
 const info=new Map(Object.values(Native.parts).map(p=>[p.modelId,p])),MAX_BYTES=8*1024*1024;
 const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 async function digest(data){
   if(!root.crypto?.subtle)throw Error('Secure hash verification unavailable.');
   return hex(await root.crypto.subtle.digest('SHA-256',typeof data==='string'?new TextEncoder().encode(data):data));
 }
 async function check(id,bundle){
   const p=info.get(id);if(!p||typeof bundle?.root!=='string'||!bundle.files||typeof bundle.files[bundle.root]!=='string')throw Error('Invalid native source bundle.');
   if(await digest(bundle.files[bundle.root])!==p.sourceRootSha256||await digest(JSON.stringify([bundle.root,Object.entries(bundle.files).sort(([a],[b])=>a.localeCompare(b))]))!==p.sourceBundleSha256)throw Error('Native source hash changed for '+id+'.');
   const mesh=L.parse(bundle),near=(a,b)=>a.every((n,i)=>Math.abs(n-b[i])<.00002);
   if(!near(mesh.center,p.boundsLdu.center)||!near(mesh.size,p.boundsLdu.size))throw Error('Native source bounds changed for '+id+'.');
   return mesh;
 }
 async function load(fetcher=root.fetch?.bind(root),prefix='cad-native-bundles/'){
   if(typeof fetcher!=='function'||typeof DecompressionStream!=='function')throw Error('Static source assets cannot be loaded in this browser.');
   const response=await fetcher(prefix+'manifest.json');if(!response.ok)throw Error('Native source manifest unavailable.');
   const manifest=await response.json();
   if(manifest.schema!=='technic-browser-native-assets-v1'||manifest.release!==Native.release||manifest.models!==info.size||!Array.isArray(manifest.chunks)||manifest.chunks.length<Math.ceil(info.size/8)||manifest.chunks.length>info.size)throw Error('Native source manifest differs from the catalogue.');
   const seen=new Set(),meshes=new Map();
   for(const [i,c] of manifest.chunks.entries()){
     if(c.file!=='source-'+String(i).padStart(2,'0')+'.json.gz'||!Array.isArray(c.models)||!c.models.length||c.models.length>8||!Number.isInteger(c.compressedBytes)||c.compressedBytes<1||c.compressedBytes>MAX_BYTES||!/^[a-f0-9]{64}$/.test(c.sha256))throw Error('Invalid native source asset manifest.');
     for(const id of c.models){if(!info.has(id)||seen.has(id))throw Error('Duplicate or unknown mapped source asset.');seen.add(id);}
     const r=await fetcher(prefix+c.file);if(!r.ok)throw Error('Native source asset unavailable.');
     const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length<1||bytes.length>MAX_BYTES)throw Error('Native source asset exceeds size limit.');
     let raw;
     if(bytes[0]===31&&bytes[1]===139){
       if(bytes.length!==c.compressedBytes||await digest(bytes)!==c.sha256)throw Error('Compressed source asset hash changed.');
       raw=new Uint8Array(await new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
     }else raw=bytes; // A static host may transparently decompress; DAT hashes remain mandatory.
     if(raw.length>MAX_BYTES)throw Error('Unpacked source asset exceeds size limit.');
     const bundles=JSON.parse(new TextDecoder().decode(raw));
     if(!bundles||Object.keys(bundles).length!==c.models.length||!c.models.every(id=>Object.hasOwn(bundles,id)))throw Error('Source asset membership changed.');
     for(const id of c.models)meshes.set(id,await check(id,bundles[id]));
   }
   if(meshes.size!==info.size)throw Error('Incomplete mapped source catalogue.');
   return meshes;
 }
 return Object.freeze({load,check,scope:'Official LDraw source triangles with checked root and dependency hashes and native bounds; not LeoCAD output or physical validation.'});
});

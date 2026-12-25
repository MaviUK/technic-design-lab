/* Recompute diagnostic metadata from independently hash-checked official bundles. */
const fs=require('node:fs'), path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),L=require('../ldraw-preview'),N=require('../cad-native-parts'),S=require('../car-shock-source');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function build(dir){
 const profiles={};
 for(const id of ['73129','76537']){
   const b=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,id+'.json.gz')))),n=N.parts[id];
   if(hash(b.files[b.root])!==n.sourceRootSha256||hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))]))!==n.sourceBundleSha256)throw Error('Unverified source shock bundle '+id);
   profiles[id]={...S.profile(b,L.parse,id),sourceRootSha256:n.sourceRootSha256,sourceBundleSha256:n.sourceBundleSha256};
 }
 return profiles;
}
if(require.main===module){const p=build(process.argv[2]);console.log('/* Generated from pinned official LDraw source; component metadata only. */\n(function(root){const data='+JSON.stringify(p,null,2)+';if(typeof module===\'object\'&&module.exports)module.exports=data;else root.TechnicShockSourceProfiles=data;})(typeof globalThis!==\'undefined\'?globalThis:this);');}
module.exports={build};

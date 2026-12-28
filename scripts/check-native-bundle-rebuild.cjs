/* Exact pinned source payload verification. Compression/JSON layout may differ;
 * both byte sets must match their own manifests and every DAT must be identical. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),Z=require('node:zlib'),A=require('node:assert/strict'),H=require('node:crypto'),hash=b=>H.createHash('sha256').update(b).digest('hex');
function check(committed,rebuilt,{log=console.log}={}){
 const a=JSON.parse(fs.readFileSync(P.join(committed,'manifest.json'))),b=JSON.parse(fs.readFileSync(P.join(rebuilt,'manifest.json'))),seen=new Set(),rows=[];
 A.equal(a.schema,'technic-browser-native-assets-v1');A.equal(a.schema,b.schema);A.equal(a.release,b.release);A.equal(a.credit,b.credit);A.equal(a.models,b.models);A.equal(a.chunks.length,b.chunks.length);
 for(let i=0;i<a.chunks.length;i++){
  const x=a.chunks[i],y=b.chunks[i];A.equal(x.file,'source-'+String(i).padStart(2,'0')+'.json.gz');A.equal(x.file,y.file);A.deepEqual(x.models,y.models);
  const u=fs.readFileSync(P.join(committed,x.file)),v=fs.readFileSync(P.join(rebuilt,y.file));A.equal(hash(u),x.sha256,'committed byte hash '+x.file);A.equal(hash(v),y.sha256,'rebuilt byte hash '+y.file);A.equal(u.length,x.compressedBytes);A.equal(v.length,y.compressedBytes);
  const ur=Z.gunzipSync(u),vr=Z.gunzipSync(v),uj=JSON.parse(ur),vj=JSON.parse(vr);A.deepEqual(Object.keys(uj).sort(),x.models.slice().sort());A.deepEqual(Object.keys(vj).sort(),x.models.slice().sort());
  for(const id of x.models){A(!seen.has(id),'duplicate model '+id);seen.add(id);A.equal(uj[id].root,vj[id].root,'root '+id);const uk=Object.keys(uj[id].files).sort(),vk=Object.keys(vj[id].files).sort();A.deepEqual(uk,vk,'dependency names '+id);for(const p of uk)A.equal(uj[id].files[p],vj[id].files[p],'source DAT '+id+' '+p);}
  A.deepEqual(uj,vj,'full source content '+x.file);const row={file:x.file,models:x.models.length,compressedExact:hash(u)===hash(v),rawExact:ur.equals(vr),datExact:true};rows.push(row);log('SOURCE_PARITY '+JSON.stringify(row));
 }
 A.equal(seen.size,a.models,'complete catalogue count');return {models:seen.size,rows,allDATExact:true};
}
if(require.main===module){const [a,b]=process.argv.slice(2);A(a&&b);console.log(JSON.stringify(check(a,b)));}
module.exports={check};

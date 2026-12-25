/* Independent pinned-source geometry preflight for articulated diagnostics.
 * Catalogue identity and native LDraw filename are different namespaces.
 * Never promote geometry bounds to physical fit or native assembly acceptance. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),z=require('node:zlib'),N=require('../cad-native-parts'),L=require('../ldraw-preview'),D=require('../cad-shock-diagnostic'),manifest=require('../cad-native-bundles/manifest.json');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),chunks=new Map();
function bundle(catalogueId){
 const part=N.parts[catalogueId];if(!part)throw Error('Unmapped catalogue identity: '+catalogueId);
 const id=part.modelId,chunk=manifest.chunks.find(c=>c.models.includes(id));if(!chunk)throw Error('Missing pinned source bundle for '+catalogueId+' / '+id);
 if(!chunks.has(chunk.file)){const bytes=fs.readFileSync(path.join(__dirname,'..','cad-native-bundles',chunk.file));assert.equal(hash(bytes),chunk.sha256);chunks.set(chunk.file,JSON.parse(z.gunzipSync(bytes)));}
 const b=chunks.get(chunk.file)[id];if(!b||!b.files[b.root])throw Error('Missing source root for '+catalogueId+' / '+id);
 assert.equal(hash(b.files[b.root]),part.sourceRootSha256,'Source root digest differs for '+catalogueId);
 assert.equal(hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),part.sourceBundleSha256,'Source bundle digest differs for '+catalogueId);
 return b;
}
function expectedGeometry(placements,diag=D.exportDiagnostic(placements)){
 const byId=new Map(placements.map(p=>[p.id,p])),meshCache=new Map();
 return diag.records.map(r=>{
   const placement=byId.get(r.ownerId),part=N.parts[placement?.part];if(!part)throw Error('Unknown diagnostic placement owner: '+r.ownerId);
   if(r.role==='unchanged-native-part'&&r.modelId!==part.modelId)throw Error('Diagnostic native mapping changed: '+r.ownerId);
   const key=placement.part+'|'+r.modelId;
   if(!meshCache.has(key)){
     const b=bundle(placement.part),root=r.role==='unchanged-native-part'?b.root:'parts/'+r.modelId+'.dat';
     if(!Object.hasOwn(b.files,root))throw Error('Missing pinned diagnostic component '+r.modelId);
     const mesh=L.parse({...b,root});if(!mesh.faces.length)throw Error('Empty diagnostic source geometry '+r.modelId);
     meshCache.set(key,mesh);
   }
   const m=meshCache.get(key),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<m.faces.length;i+=12)for(let j=0;j<9;j+=3){
     const v=Array.from(m.faces.slice(i+j,i+j+3)),q=r.position.map((x,k)=>x+v.reduce((sum,t,l)=>sum+t*r.matrix[k*3+l],0)),p=[q[0],q[2],-q[1]];
     p.forEach((x,k)=>{min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);});
   }
   if([...min,...max].some(n=>!Number.isFinite(n)))throw Error('Invalid transformed source geometry '+r.id);
   return {id:r.id,modelId:r.modelId,box:[...min,...max]};
 });
}
module.exports=Object.freeze({bundle,expectedGeometry});

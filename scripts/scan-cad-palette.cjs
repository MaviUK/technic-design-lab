// Source-native geometry hypotheses only; NO part registrations or model edits.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),L=require('../ldraw-preview'),{sourcePorts}=require('./verify-cad-body-parts.cjs');
const unit=[1,0,0,0,1,0,0,0,1],hash=s=>crypto.createHash('sha256').update(s).digest('hex'),round=n=>Math.round(n*1e6)/1e6||0,dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function analyse(b,id){
 if(b.root!=='parts/'+id+'.dat')throw Error('Bundle root differs from candidate ID.');
 const g=L.parse(b),ports=sourcePorts(b,{matrix:unit,offset:[0,0,0]}).map(q=>({centerStuds:q.center.map(round),axis:q.axis.map(round),type:q.type})),pairs=[];
 for(let i=0;i<ports.length;i++)for(let j=i+1;j<ports.length;j++){
  const a=ports[i],b=ports[j],d=b.centerStuds.map((v,k)=>round(v-a.centerStuds[k])),span=Math.hypot(...d);
  if(a.type==='round'&&b.type==='round'&&Math.abs(dot(a.axis,b.axis))>1-1e-6&&Math.abs(dot(d,a.axis))<1e-6&&d.every(Number.isInteger)&&span>=2&&span<=15)
   pairs.push({indices:[i,j],deltaStuds:d,spanStuds:round(span)});
 }
 return {modelId:id,status:'native-geometry-hypothesis-only',sourceRootSha256:hash(b.files[b.root]),sourceBundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),boundsLdu:{center:g.center,size:g.size},triangles:g.faces.length/12,boreHypotheses:ports,twoPinPairHypotheses:pairs,executable:false,physicalFitCertified:false};
}
function scan(folder){
 const queue=JSON.parse(fs.readFileSync(path.join(folder,'candidates.json'))),seen=new Set(),rows=[];
 if(queue.schema!=='technic-cad-palette-discovery-v1'||queue.automaticMapping!==false||!Array.isArray(queue.candidates)||queue.candidates.length>48)throw Error('Invalid source candidate queue.');
 for(const c of queue.candidates){
  if(!/^[a-z0-9][a-z0-9_-]{0,32}$/.test(c.modelId)||seen.has(c.modelId)||c.status!=='source-candidate-unmapped')throw Error('Invalid source candidate identity.');
  seen.add(c.modelId);
  try{const b=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(folder,'bundles',c.modelId+'.json.gz'))));rows.push({...c,...analyse(b,c.modelId)});}catch(e){rows.push({...c,status:'source-withheld',reason:String(e.message).slice(0,160),executable:false,physicalFitCertified:false});}
 }
 const result={schema:'technic-cad-palette-source-audit-v1',release:queue.release,archive_sha256:queue.archive_sha256,rows,automaticMapping:false,physicalFitCertified:false};
 fs.writeFileSync(path.join(folder,'source-audit.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({analysed:rows.filter(r=>r.status==='native-geometry-hypothesis-only').length,withheld:rows.filter(r=>r.status==='source-withheld').length,candidates:rows.map(r=>({id:r.modelId,category:r.category,ports:r.boreHypotheses?.length??0,pairs:r.twoPinPairHypotheses?.length??0,status:r.status}))}));
 return result;
}
if(require.main===module)scan(process.argv[2]);
module.exports={analyse,scan};

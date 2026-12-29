/* Recheck exact archived source and distinguish contact from positive
 * section overlap. It deliberately never sets the release/fit gate. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),H=require('node:crypto'),Z=require('node:zlib'),L=require('../ldraw-preview'),Assets=require('../car-browser-native-assets'),Source=require('../car-rear-coupler-source-profile'),Section=require('../car-coupler-section-overlap');
const pinned=[{"id":"59443","root":"4c451f31b44a80755de7ed364ddf606a472bdbdf4b36a410646b09b3623911f5","bundle":"8d09a476f8b0ef5f5864b867c072ac3c88434b92fb4986a6d49f021f7c0262f4","faces":"f452aac1e8117ea7957b8f9f8c1cb69a3c23905c943e609780831cb07ae4ece6","chunk":"3e46d2e44fd2ea11b663ca7b4068e46e56e23f10cc9527d0c234fec03998813c"},{"id":"6538a","root":"c21ee0b9cca30230140f0301a6c9553590209beb1266d97fb3ad8e956d68db1b","bundle":"c8ae473afbb306e004ac4690aad2713e52f358343631f0cfabaa63c2c3666f6d","faces":"5fc4428a234e54030e0099bdfbae8e1f2dc12033bd8df1fc6c29ba52d33f97e1","chunk":"32d263ef0b2c5b91d30f05c67787eade5bc9fb7488177da3e5005b13626f7cd3"}],hash=x=>H.createHash('sha256').update(x).digest('hex');
(async()=>{
 const dir=process.argv[2],out=process.argv[3];fs.mkdirSync(out,{recursive:true});const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),shafts=[{id:'3708',length:12,mesh:meshes.get('3708')},{id:'50451',length:16,mesh:meshes.get('50451')}],reported=JSON.parse(fs.readFileSync(P.join(dir,'coupler-source-report.json'))),results=[];
 for(const p of pinned){const data=fs.readFileSync(P.join(dir,p.id+'.json.gz'));A.equal(hash(data),p.chunk);const bundle=JSON.parse(Z.gunzipSync(data))[p.id],root=bundle.files[bundle.root],mesh=L.parse(bundle);
  A.equal(hash(root),p.root);A.equal(hash(JSON.stringify([bundle.root,Object.entries(bundle.files).sort(([a],[b])=>a.localeCompare(b))])),p.bundle);A.equal(hash(JSON.stringify(Array.from(mesh.faces))),p.faces);
  const proof=Source.check(mesh,shafts),old=reported.results.find(r=>r.id===p.id);A.equal(old.sourceRootSha256,p.root);A.deepEqual(proof,old.proof);A.equal(proof.geometryCandidate,false);
  const t=Source.tris(mesh,proof.matrix);
  for(const shaft of shafts)for(const sign of [-1,1])for(let turn=0;turn<4;turn++){
   const m=Source.tris(shaft.mesh,Source.matrixForAxis(0),[0,0,sign*shaft.length*10],turn),bounds=Source.bounds(m),lo=sign===1?bounds.lo[2]:Math.max(bounds.lo[2],-20),hi=sign===1?Math.min(bounds.hi[2],20):bounds.hi[2],strict=proof.poses.find(r=>r.shaft===shaft.id&&r.sign===sign&&r.turn===turn);
   A(strict&&!strict.strictSourceSurfaceSeparation);A(Math.abs(sign===1?lo-.5:hi+.5)<.001);
   const diagnostic=Section.diagnose(t,m,{lo,hi}),row={part:p.id,shaft:shaft.id,sign,turn,strictSourceIntersections:strict.intersectingSurfacePairs,...diagnostic};results.push(row);
   const {rows,...summary}=row;console.log('REAR_COUPLER_SECTION '+JSON.stringify(summary));
  }
 }
 const summary={schema:'technic-rear-coupler-section-diagnostic-v1',results,...Section.flags};fs.writeFileSync(P.join(out,'coupler-section-report.json'),JSON.stringify(summary));
 const byPart=pinned.map(p=>{const rows=results.filter(r=>r.part===p.id);return {part:p.id,poses:rows.length,positiveOverlapPoses:rows.filter(r=>r.classification==='source-material-overlap-observed').length,unresolvedPoses:rows.filter(r=>r.classification==='unresolved-contour-or-sampling').length,maxOverlapAreaLdu2:Math.max(0,...rows.map(r=>r.maxOverlapAreaLdu2??0)),maxOverlapFractionOfShaft:Math.max(0,...rows.map(r=>r.maxOverlapFractionOfShaft??0))};});
 console.log('REAR_COUPLER_SECTION_RESULT '+JSON.stringify({byPart,...Section.flags}));
})().catch(e=>{console.error(e);process.exitCode=1});

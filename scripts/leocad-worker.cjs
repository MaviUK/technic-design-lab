#!/usr/bin/env node
/* Isolated CAD acceptance worker; use a trusted, separately installed binary
   and hash-verified LDraw release. Never called by a public HTTP endpoint. */
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),{spawnSync}=require('node:child_process'),Worker=require('./leocad-check.cjs'),B=require('../cad-bridge'),N=require('../cad-native-parts'),C=require('../connections');
function expectedBounds(placements){
 const {records}=B.exportModel(placements);
 return records.map(r=>{
  const {center,size}=N.parts[r.part].boundsLdu,points=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
   const v=[x,y,z].map((s,i)=>center[i]+s*size[i]/2);
   const q=r.position.map((n,i)=>n+v.reduce((sum,t,j)=>sum+t*r.matrix[i*3+j],0));
   points.push([q[0],q[2],-q[1]]); // lcVector3LDrawToLeoCAD (v26.09)
  }
  return {id:r.id,modelId:r.modelId,box:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))).concat([0,1,2].map(i=>Math.max(...points.map(p=>p[i]))))};
 });
}
function checkedCommand(binary,args,env=process.env){
 const r=spawnSync(binary,args,{env,encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024,windowsHide:true});
 if(r.error||r.status!==0)throw Error(path.basename(binary)+' failed: '+(r.error?.message||r.stderr||r.stdout||'exit '+r.status).slice(0,1600));
 return (r.stdout||'')+'\n'+(r.stderr||'');
}
function run(input,out,{binary=process.env.LEOCAD_BIN||'leocad',libpath=process.env.LEOCAD_LIB,python=process.env.CAD_PYTHON||'python3'}={}){
 if(!libpath||!fs.existsSync(path.join(libpath,'parts'))||!fs.existsSync(path.join(libpath,'p')))throw Error('Supply an extracted, verified LDraw library via LEOCAD_LIB.');
 if(fs.existsSync(out))throw Error('Use a fresh output directory.');
 const source=JSON.parse(fs.readFileSync(input,'utf8'));
 if(!Array.isArray(source.placements)||!source.placements.length||source.placements.length>C.MAX)throw Error('CAD acceptance worker bounded to 1–'+C.MAX+' placements per job.');
 // Validate input before allocating the output; never substitute unavailable parts.
 const expectation=expectedBounds(source.placements);
 fs.mkdirSync(out,{recursive:true});const report=path.resolve(out,'report.json'),expected=path.resolve(out,'expected-geometry.json'),obj=path.resolve(out,'model.obj');
 let m={status:'started',physicalFitCertified:false};
 const save=()=>fs.writeFileSync(report,JSON.stringify(m,null,2)+'\n');
 save();
 try{
  m=Worker.run(input,out,{execute:true,binary,libpath});
  m.status='external-artifacts-pending-deep-verification';save();
  if(!/\b26\.09\b/.test(m.version))throw Error('Deep verifier targets the pinned LeoCAD 26.09 release; received '+m.version);
  fs.writeFileSync(expected,JSON.stringify(expectation));
  checkedCommand(binary,[path.resolve(out,'model.ldr'),'--libpath',path.resolve(libpath),'--export-wavefront',obj]);
  const verified=JSON.parse(checkedCommand(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]).trim());
  m.status='external-cad-evidence-verified';
  m.artifactEvidence=verified;m.artifactHashes={ldr:crypto.createHash('sha256').update(fs.readFileSync(path.resolve(out,'model.ldr'))).digest('hex'),obj:crypto.createHash('sha256').update(fs.readFileSync(obj)).digest('hex')};m.geometryComparison='Per-part exported face bounds matched to source-derived expected bounds; decoded PNG foreground/framing checks. Not a pixel-aligned photo comparison, topology or physical validation.';
  save();return m;
 }catch(e){m=fs.existsSync(report)?JSON.parse(fs.readFileSync(report,'utf8')):m;m.status='failed';m.error=e.message;save();throw e;}
}
if(require.main===module){try{const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: node scripts/leocad-worker.cjs design.json fresh-output-dir');const r=run(input,out);console.log(JSON.stringify({status:r.status,parts:r.partCount,images:r.artifactEvidence.images.length,geometry:r.artifactEvidence.geometry}));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={expectedBounds,run};

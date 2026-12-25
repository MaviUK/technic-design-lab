// Independent exact transformed source bounds, CSV counts and nine cameras.
// Source joint/route research coupons are not vehicle assemblies or BOMs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),A=require('../car-articulated-drive-search'),Camera=require('./cad-differential-pinion-diagnostic.cjs'),CSV=require('./leocad-check.cjs'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview'),B=require('../car-articulated-support-stations');
const kinds=['joint-neutral','joint-bent','universal-neutral','universal-bump','cv-neutral','cv-bump','bearing-wide-neutral','bearing-wide-bump','bearing-premium-neutral','bearing-premium-bump'];
function prepare(sourceDir,out,kind){
 assert(kinds.includes(kind));const d=kind.startsWith('bearing-')?B.diagnostic(kind.startsWith('bearing-wide')?{wheelDiameterMm:56,trackStuds:25}:{wheelDiameterMm:81.6,trackStuds:26},kind.endsWith('bump')?'bump':'neutral'):kind.startsWith('joint-')?A.coupon(kind.slice(6)):A.routeDiagnostic({wheelDiameterMm:81.6,trackStuds:21.5,familyId:kind.startsWith('universal')?'universal-3l':'cv-4.8',pose:kind.endsWith('bump')?'bump':'neutral'}),mesh=new Map();
 assert.equal(d.physicalFitCertified,false);assert(d.ldr.includes('NOT FOR ASSEMBLY OR PURCHASE'));assert(!d.ldr.includes('0 STEP'));
 const records=d.records.map(r=>{if(!mesh.has(r.modelId))mesh.set(r.modelId,L.parse(S.bundle(sourceDir,r.modelId)));const boundsLdu=S.bounds(S.triangles(mesh.get(r.modelId),r));if(r.boundsLdu)assert.deepEqual(boundsLdu,r.boundsLdu);return {...r,boundsLdu};}),
  expected=records.map(r=>({id:r.id,modelId:r.modelId,box:[r.boundsLdu.min[0],r.boundsLdu.min[2],-r.boundsLdu.max[1],r.boundsLdu.max[0],r.boundsLdu.max[2],-r.boundsLdu.min[1]]})),counts=new Map();
 for(const r of records)counts.set(r.modelId,(counts.get(r.modelId)||0)+1);
 const inventory=[...counts].map(([modelId,quantity])=>({modelId,quantity})),file=path.resolve(out,'model.ldr'),jobs=Camera.cameras(records).map(c=>({id:c.id,file:path.resolve(out,c.id+'.png'),args:['--image',path.resolve(out,c.id+'.png'),'--from','1','--to','1','--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]}));
 return {d,records,expected,inventory,file,jobs};
}
function run(sourceDir,out,kind,{binary=process.env.LEOCAD_BIN||'leocad',lib=process.env.LEOCAD_LIB,python=process.env.CAD_PYTHON||'python3'}={}){
 if(!lib||!fs.existsSync(path.join(lib,'parts'))||fs.existsSync(out))throw Error('Use a fresh evidence directory and verified source library.');
 const {d,expected,inventory,file,jobs}=prepare(sourceDir,out,kind),obj=path.resolve(out,'model.obj'),csv=path.resolve(out,'parts.csv'),manifestFile=path.resolve(out,'report.json');
 const manifest={status:'pending-articulated-source-artifacts',kind,partCount:expected.length,diagnosticCountsOnly:true,explicitSteps:false,jobs,physicalFitCertified:false,sourceMotionAccepted:false,vehicleInstalled:false},save=()=>fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2));
 function cmd(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||r.stderr||r.stdout||'command failed').slice(0,1400));return (r.stdout||'')+'\n'+(r.stderr||'');}
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(file,d.ldr);fs.writeFileSync(path.resolve(out,'expected-geometry.json'),JSON.stringify(expected));save();
 try{assert(/\b26\.09\b/.test(cmd(binary,['--version'])));for(const j of jobs)cmd(binary,[file,'--libpath',lib,...j.args]);cmd(binary,[file,'--libpath',lib,'--export-wavefront',obj]);cmd(binary,[file,'--libpath',lib,'--export-csv',csv]);manifest.csvComparison=CSV.compareCsv(fs.readFileSync(csv,'utf8'),inventory);assert(manifest.csvComparison.matches);manifest.diagnosticEvidence=JSON.parse(cmd(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]));manifest.status='external-articulated-source-artifacts-verified';save();console.log('Verified '+kind+' nine source renders, identities and exact transformed source mesh bounds; no physical fit.');return manifest;}catch(e){manifest.status='failed';manifest.error=e.message;save();throw e;}
}
if(require.main===module){const [sourceDir,out,kind]=process.argv.slice(2);assert(sourceDir&&out&&kinds.includes(kind));run(sourceDir,out,kind);}
module.exports={prepare,run,kinds};

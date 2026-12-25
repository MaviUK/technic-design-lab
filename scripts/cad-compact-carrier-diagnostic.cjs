// Independent LeoCAD neutral source evidence, not a vehicle or instructions.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),X=require('../car-compact-rear-carrier'),Camera=require('./cad-differential-pinion-diagnostic.cjs'),CSV=require('./leocad-check.cjs');
function prepare(out,diameter){
 const report=X.search({wheelDiameterMm:diameter});assert.equal(report.status,'nominal-compact-research');assert.equal(report.physicalFitCertified,false);const d=report.diagnostic,expected=d.records.map(r=>({id:r.id,modelId:r.modelId,box:[r.boundsLdu.min[0],r.boundsLdu.min[2],-r.boundsLdu.max[1],r.boundsLdu.max[0],r.boundsLdu.max[2],-r.boundsLdu.min[1]]})),counts=new Map();
 for(const r of d.records)counts.set(r.modelId,(counts.get(r.modelId)||0)+1);
 const inventory=[...counts].map(([modelId,quantity])=>({modelId,quantity})),file=path.resolve(out,'model.ldr'),jobs=Camera.cameras(d.records).map(c=>({id:c.id,file:path.resolve(out,c.id+'.png'),args:['--image',path.resolve(out,c.id+'.png'),'--from','1','--to','1','--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]}));
 return {report,d,expected,inventory,file,jobs};
}
function run(out,diameter,{binary=process.env.LEOCAD_BIN||'leocad',lib=process.env.LEOCAD_LIB,python=process.env.CAD_PYTHON||'python3'}={}){
 if(!lib||!fs.existsSync(path.join(lib,'parts'))||fs.existsSync(out))throw Error('Use fresh evidence directory and pinned verified source library.');
 const {report,d,expected,inventory,file,jobs}=prepare(out,diameter),obj=path.resolve(out,'model.obj'),csv=path.resolve(out,'parts.csv'),manifestFile=path.resolve(out,'report.json');
 const manifest={status:'pending-compact-carrier-source-artifacts',partCount:expected.length,diagnosticCountsOnly:true,explicitSteps:false,jobs,physicalFitCertified:false,vehicleInstalled:false,differentialMotionAccepted:false};
 const save=()=>fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2));
 function cmd(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||r.stderr||r.stdout||'command failed').slice(0,1400));return (r.stdout||'')+'\n'+(r.stderr||'');}
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(file,d.ldr);fs.writeFileSync(path.resolve(out,'expected-geometry.json'),JSON.stringify(expected));fs.writeFileSync(path.resolve(out,'compact-search-evidence.json'),JSON.stringify({selected:report.selected,candidates:report.candidates},null,2));save();
 try{assert(/\b26\.09\b/.test(cmd(binary,['--version'])));for(const j of jobs)cmd(binary,[file,'--libpath',lib,...j.args]);cmd(binary,[file,'--libpath',lib,'--export-wavefront',obj]);cmd(binary,[file,'--libpath',lib,'--export-csv',csv]);manifest.csvComparison=CSV.compareCsv(fs.readFileSync(csv,'utf8'),inventory);assert(manifest.csvComparison.matches);manifest.diagnosticEvidence=JSON.parse(cmd(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]));manifest.status='external-compact-carrier-source-artifacts-verified';save();console.log('Verified compact carrier neutral nine views, source component identity and transformed geometry; no installation or physical acceptance.');return manifest;}catch(e){manifest.status='failed';manifest.error=e.message;save();throw e;}
}
if(require.main===module){const [out,diameter]=process.argv.slice(2);assert(out&&[56,81.6].includes(+diameter));run(out,+diameter);}
module.exports={prepare,run};

// Independent nine-view placement overlay. Intentionally conflicting original
// chassis and separate source module; never a merged vehicle or BOM.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),
 X=require('../car-rear-module-packaging'),F=require('./cad-rear-package-fixture.cjs'),Camera=require('./cad-differential-pinion-diagnostic.cjs'),CSV=require('./leocad-check.cjs');
function prepare(out,kind,orientation){
 const f=F(kind),frame=f.pack.candidates.find(c=>c.placements.length);assert(frame);const d=X.overlay(f.target,f.plan,f.pack,orientation,frame.id);
 assert.equal(d.vehicleInstalled,false);assert.equal(d.modulePartCount,134);assert.equal(d.physicalFitCertified,false);
 const expected=d.records.map(r=>({id:r.id,modelId:r.modelId,box:[r.boundsLdu.min[0],r.boundsLdu.min[2],-r.boundsLdu.max[1],r.boundsLdu.max[0],r.boundsLdu.max[2],-r.boundsLdu.min[1]]})),counts=new Map();
 for(const r of d.records)counts.set(r.modelId,(counts.get(r.modelId)||0)+1);
 const inventory=[...counts].map(([modelId,quantity])=>({modelId,quantity})),file=path.resolve(out,'model.ldr'),
  jobs=Camera.cameras(d.records).map(c=>({id:c.id,file:path.resolve(out,c.id+'.png'),args:['--image',path.resolve(out,c.id+'.png'),'--from','1','--to','1','--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]}));
 return {d,expected,inventory,file,jobs};
}
function run(out,kind,orientation,{binary=process.env.LEOCAD_BIN||'leocad',lib=process.env.LEOCAD_LIB,python=process.env.CAD_PYTHON||'python3'}={}){
 if(!lib||!fs.existsSync(path.join(lib,'parts'))||fs.existsSync(out))throw Error('Use a fresh evidence directory and verified source library.');
 const {d,expected,inventory,file,jobs}=prepare(out,kind,orientation),obj=path.resolve(out,'model.obj'),csv=path.resolve(out,'parts.csv'),report=path.resolve(out,'report.json');
 function cmd(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||r.stderr||r.stdout||'command failed').slice(0,1400));return (r.stdout||'')+'\n'+(r.stderr||'');}
 const m={status:'pending-target-source-overlay-artifacts',partCount:d.records.length,framePartCount:d.framePartCount,modulePartCount:d.modulePartCount,orientation,diagnosticCountsOnly:true,explicitSteps:false,jobs,vehicleInstalled:false,physicalFitCertified:false};
 const save=()=>fs.writeFileSync(report,JSON.stringify(m,null,2));fs.mkdirSync(out,{recursive:true});fs.writeFileSync(file,d.ldr);fs.writeFileSync(path.resolve(out,'expected-geometry.json'),JSON.stringify(expected));fs.writeFileSync(path.resolve(out,'packaging-evidence.json'),JSON.stringify(d.report,null,2));save();
 try{assert(/\b26\.09\b/.test(cmd(binary,['--version'])));for(const j of jobs)cmd(binary,[file,'--libpath',lib,...j.args]);
   cmd(binary,[file,'--libpath',lib,'--export-wavefront',obj]);cmd(binary,[file,'--libpath',lib,'--export-csv',csv]);m.csvComparison=CSV.compareCsv(fs.readFileSync(csv,'utf8'),inventory);assert(m.csvComparison.matches);
   m.diagnosticEvidence=JSON.parse(cmd(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]));m.status='external-target-source-overlay-artifacts-verified';save();console.log('Verified nine source overlay views, separate frame/module component counts and translated source bounds; no vehicle installation acceptance.');return m;
 }catch(e){m.status='failed';m.error=e.message;save();throw e;}
}
if(require.main===module){const [out,kind,orientation]=process.argv.slice(2);assert(out&&['coupe','wide-utility'].includes(kind)&&['toward-front','toward-rear'].includes(orientation));run(out,kind,orientation);}
module.exports={prepare,run};

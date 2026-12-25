// Independent external CAD artifact acceptance of the split neutral source
// assembly. Not a generic native interchange, motion or physical test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),D=require('../car-differential-input'),Native=require('./leocad-worker.cjs'),CSV=require('./leocad-check.cjs');
function prepare(out,wheelDiameterMm){
 const d=D.generate({wheelDiameterMm});assert.equal(d.status,'nominal-supported-source-pinion-diagnostic');assert.equal(d.records.length,134);assert.equal(d.physicalFitCertified,false);
 const rotated=new Map(d.rotatedBounds.map(r=>[r.id,r])),box=r=>[r.boundsLdu.min[0],r.boundsLdu.min[2],-r.boundsLdu.max[1],r.boundsLdu.max[0],r.boundsLdu.max[2],-r.boundsLdu.min[1]],
 expected=Native.expectedBounds(d.regularPlacements).map(r=>rotated.has(r.id)?{...r,box:box(rotated.get(r.id))}:r).concat(d.sourceComponents.map(r=>({id:r.id,modelId:r.modelId,box:box(r)}))),
 inventoryMap=new Map();for(const r of d.records)inventoryMap.set(r.modelId,(inventoryMap.get(r.modelId)||0)+1);
 const inventory=[...inventoryMap].map(([modelId,quantity])=>({modelId,quantity})),file=path.resolve(out,'model.ldr'),jobs=d.cameras.map(c=>({id:c.id,file:path.resolve(out,c.id+'.png'),args:['--image',path.resolve(out,c.id+'.png'),'--from','1','--to','1','--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]}));
 return {d,expected,inventory,file,jobs};
}
function run(out,wheelDiameterMm,{binary=process.env.LEOCAD_BIN||'leocad',lib=process.env.LEOCAD_LIB,python=process.env.CAD_PYTHON||'python3'}={}){
 if(!lib||!fs.existsSync(path.join(lib,'parts'))||fs.existsSync(out))throw Error('Use a fresh output directory with verified source library.');
 const {d,expected,inventory,file,jobs}=prepare(out,wheelDiameterMm),obj=path.resolve(out,'model.obj'),csv=path.resolve(out,'parts.csv'),report=path.resolve(out,'report.json');
 function command(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||r.stderr||r.stdout||'command failed').slice(0,1400));return (r.stdout||'')+'\n'+(r.stderr||'');}
 const m={status:'supported-neutral-diagnostic-pending',partCount:134,explicitSteps:false,jobs,diagnosticCountsOnly:true,physicalFitCertified:false,independentCADAccepted:false,sourceMeshContinuousAccepted:false};
 const save=()=>fs.writeFileSync(report,JSON.stringify(m,null,2));
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(file,d.ldr);fs.writeFileSync(path.resolve(out,'expected-geometry.json'),JSON.stringify(expected));save();
 try{assert(/\b26\.09\b/.test(command(binary,['--version'])));for(const job of jobs)command(binary,[file,'--libpath',lib,...job.args]);
   command(binary,[file,'--libpath',lib,'--export-wavefront',obj]);command(binary,[file,'--libpath',lib,'--export-csv',csv]);m.csvComparison=CSV.compareCsv(fs.readFileSync(csv,'utf8'),inventory);assert(m.csvComparison.matches);
   m.diagnosticEvidence=JSON.parse(command(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]));m.status='external-neutral-supported-source-diagnostic-artifacts-verified';save();
   console.log('Verified all nine neutral supported pinion angles, 134 source component counts and phase-aware OBJ bounds; no running/physical certification.');return m;
 }catch(e){m.status='failed';m.error=e.message;save();throw e;}
}
if(require.main===module){const [out,d]=process.argv.slice(2);assert(out&&[56,81.6].includes(+d));run(out,+d);}
module.exports={prepare,run};

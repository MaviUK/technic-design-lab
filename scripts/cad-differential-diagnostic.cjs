// Independent neutral nine views, split component identity counts and
// source-derived OBJ bounds. This is NOT a complete assembly acceptance.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),D=require('../car-differential-diagnostic'),Native=require('./leocad-worker.cjs'),CSV=require('./leocad-check.cjs'),Source=require('./cad-differential-source.cjs'),Profile=require('../car-differential-source-profile');
function prepare(folder,wheelDiameterMm,retentionMode='original'){
 const design=D.generate({wheelDiameterMm,retentionMode});assert.equal(design.status,retentionMode==='shifted'?'shifted-source-mesh-window-diagnostic':retentionMode==='searched'?'retained-source-key-range-diagnostic':'neutral-source-key-access-diagnostic');
 if(retentionMode!=='original')assert.equal(design.summary.fullOutputInterfaceTravelPassesSampledPolicy,true);
 if(retentionMode==='shifted')assert.equal(design.summary.shiftedMeshWindowEvidence.cycle.passed,true);
 assert.equal(design.records.length,117);assert.equal(design.summary.fullNominalAxialRangeAccepted,false);assert.equal(design.physicalFitCertified,false);
 const expected=Native.expectedBounds(design.regularPlacements).concat(design.sourceComponents.map(r=>({id:r.id,modelId:r.modelId,box:[r.boundsLdu.min[0],r.boundsLdu.min[2],-r.boundsLdu.max[1],r.boundsLdu.max[0],r.boundsLdu.max[2],-r.boundsLdu.min[1]]})));
 const inventoryMap=new Map();for(const r of design.records)inventoryMap.set(r.modelId,(inventoryMap.get(r.modelId)||0)+1);
 const inventory=[...inventoryMap].map(([modelId,quantity])=>({modelId,quantity})),file=path.resolve(folder,'model.ldr');
 const jobs=design.cameras.map(c=>({id:c.id,file:path.resolve(folder,c.id+'.png'),args:['--image',path.resolve(folder,c.id+'.png'),'--from','1','--to','1','--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]}));
 return {design,expected,inventory,file,jobs};
}
function run(sourceDirectory,out,wheelDiameterMm,{retentionMode='original',binary=process.env.LEOCAD_BIN||'leocad',lib=process.env.LEOCAD_LIB,python=process.env.CAD_PYTHON||'python3'}={}){
 assert.deepEqual(Source.generate(sourceDirectory,{verifyShortcut:true}),Profile);
 if(!lib||!fs.existsSync(path.join(lib,'parts'))||fs.existsSync(out))throw Error('Supply a fresh evidence directory and pinned verified LDraw library.');
 const {design,expected,inventory,file,jobs}=prepare(out,wheelDiameterMm,retentionMode),obj=path.resolve(out,'model.obj'),csv=path.resolve(out,'parts.csv'),report=path.resolve(out,'report.json');
 function command(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||r.stderr||r.stdout||'command failed').slice(0,1400));return r.stdout;}
 const manifest={status:'diagnostic-not-verified',schema:design.schema,partCount:expected.length,regularPlacementCount:design.regularPlacements.length,sourceComponentCount:design.sourceComponents.length,retentionMode,fullOutputInterfaceTravelPassesSampledPolicy:design.summary.fullOutputInterfaceTravelPassesSampledPolicy===true,diagnosticCountsOnly:true,explicitSteps:false,jobs,physicalFitCertified:false,independentCADAccepted:false,sourceInternalMeshVerified:false,sourceRunningClearanceVerified:false,fullNominalAxialRangeAccepted:false};
 const save=()=>fs.writeFileSync(report,JSON.stringify(manifest,null,2));
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(file,design.ldr);fs.writeFileSync(path.resolve(out,'expected-geometry.json'),JSON.stringify(expected));save();
 try{
   assert(/\b26\.09\b/.test(command(binary,['--version'])));
   for(const j of jobs)command(binary,[file,'--libpath',lib,...j.args]);
   command(binary,[file,'--libpath',lib,'--export-wavefront',obj]);
   command(binary,[file,'--libpath',lib,'--export-csv',csv]);
   manifest.csvComparison=CSV.compareCsv(fs.readFileSync(csv,'utf8'),inventory);assert(manifest.csvComparison.matches,'Split source component count mismatch.');
   manifest.diagnosticEvidence=JSON.parse(command(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]));manifest.status='external-source-diagnostic-artifacts-verified';save();
   console.log('Verified nine neutral differential diagnostic renderings, 117 explicit native component counts and transformed source bounds; no drive or physical acceptance.');
   return manifest;
 }catch(e){manifest.status='failed';manifest.error=e.message;save();throw e;}
}
if(require.main===module){const [src,out,d,retentionMode='original']=process.argv.slice(2);assert(src&&out&&[56,81.6].includes(+d)&&['original','searched','shifted'].includes(retentionMode));run(src,out,+d,{retentionMode});}
module.exports={prepare,run};

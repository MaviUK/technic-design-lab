// Independent rendered diagnostic only. Native saleable inventory, physical
// clearance and compressed spring deformation must never be promoted.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),crypto=require('node:crypto'),D=require('../cad-shock-diagnostic'),N=require('../cad-native-parts'),P=require('../car-shock-source-profiles'),L=require('../ldraw-preview'),{fixture,bundle}=require('../cad-shock-diagnostic.test.cjs');
const out=process.argv[2],lib=process.env.LEOCAD_LIB,binary=process.env.LEOCAD_BIN||'leocad',python=process.env.CAD_PYTHON||'python3';
if(!out||!lib||fs.existsSync(out)||!fs.existsSync(path.join(lib,'parts')))throw Error('Supply fresh output and verified LDraw library.');
const input=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):null,placements=input?.placements??fixture;
if(input){const e=input.sourceGearEvidence??input.sourceDriveEvidence??input.bodyEvidence;if(!e||!['nominal-source-sprung-motion-body','nominal-source-body-supported-driveline','nominal-source-body-retained-gear-stage'].includes(e.status)||e.physicalFitCertified!==false||e.independentCADAccepted!==false||e.parts!==input.placements.length)throw Error('Only generated original public protected-body, source-drive or source-gear diagnostics are accepted.');}
const diag=D.exportDiagnostic(placements),byId=new Map(placements.map(p=>[p.id,p])),meshCache=new Map();
function geometry(r){
 const placement=byId.get(r.ownerId),root=N.parts[placement.part].modelId,key=root+'|'+r.modelId;if(!meshCache.has(key)){const b=bundle(root);meshCache.set(key,L.parse({...b,root:r.role==='unchanged-native-part'?b.root:'parts/'+r.modelId+'.dat'}));}
 const m=meshCache.get(key),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<m.faces.length;i+=12)for(let j=0;j<9;j+=3){
   const v=Array.from(m.faces.slice(i+j,i+j+3)),q=r.position.map((x,k)=>x+v.reduce((sum,t,l)=>sum+t*r.matrix[k*3+l],0)),p=[q[0],q[2],-q[1]];
   p.forEach((x,k)=>{min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);});
 }
 return {id:r.id,modelId:r.modelId,box:[...min,...max]};
}
function command(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||r.stderr||r.stdout||'command failed').slice(0,1200));return r.stdout;}
fs.mkdirSync(out,{recursive:true});const file=path.resolve(out,'model.ldr'),obj=path.resolve(out,'model.obj'),report=path.resolve(out,'report.json'),expected=diag.records.map(geometry),jobs=diag.cameras.map(c=>({id:c.id,file:path.resolve(out,c.id+'.png'),args:[file,'--libpath',lib,'--image',path.resolve(out,c.id+'.png'),'--from','1','--to','1','--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]})),manifest={status:'diagnostic-not-verified',schema:diag.schema,partCount:expected.length,originalPlacementCount:diag.originalPlacementCount,componentCountNotInventory:true,explicitSteps:false,jobs,shocks:diag.shocks,physicalFitCertified:false,independentCADAccepted:false,actualCompressedWireVerified:false};
const save=()=>fs.writeFileSync(report,JSON.stringify(manifest,null,2));
fs.writeFileSync(file,diag.ldr);fs.writeFileSync(path.resolve(out,'expected-geometry.json'),JSON.stringify(expected));save();
try{
 assert(/\b26\.09\b/.test(command(binary,['--version'])));
 for(const j of jobs)command(binary,j.args);
 command(binary,[file,'--libpath',lib,'--export-wavefront',obj]);
 manifest.diagnosticEvidence=JSON.parse(command(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]));manifest.status='external-diagnostic-artifacts-verified';save();
 console.log('Verified nine independent source-component diagnostic renderings and transformed component bounds; no native assembly acceptance.');
}catch(e){manifest.status='failed';manifest.error=e.message;save();throw e;}

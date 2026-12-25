// Independent LeoCAD evidence for the two real but unsupported research gears.
// CSV counts are diagnostic component counts, not a purchasable assembly.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),
 CSV=require('./leocad-check.cjs'),Profile=require('../car-differential-pinion-profile');
const round=n=>Math.round(n*1e6)/1e6||0,axis=[0,1,2],F=[1,-1,-1],mul=(a,b)=>a.map((n,i)=>n*b[i]);
function cameras(records){
 const lo=axis.map(i=>Math.min(...records.map(r=>r.boundsLdu.min[i]))),hi=axis.map(i=>Math.max(...records.map(r=>r.boundsLdu.max[i]))),
 target=lo.map((n,i)=>(n+hi[i])/2),d=Math.max(100,Math.hypot(...hi.map((n,i)=>n-lo[i]))*2.5),f=-1;
 return [['front',0,1],['front-left',1,1],['left',1,0],['rear-left',1,-1],['rear',0,-1],['rear-right',-1,-1],['right',-1,0],['front-right',-1,1],['overhead',0,0]].map(([id,side,end])=>{
   const oblique=side&&end,ang=oblique?Math.PI/4:end?0:Math.PI/2,e=oblique?Math.PI/12:0,x=f*end*Math.cos(ang),z=-f*side*Math.sin(ang),
    n=id==='overhead'?[0,1,0]:[x*Math.cos(e),Math.sin(e),z*Math.cos(e)],up=id==='overhead'?[0,0,f]:[-x*Math.sin(e),Math.cos(e),-z*Math.sin(e)];
   return {id,position:target.map((n0,i)=>round(n0+F[i]*n[i]*d)),target:target.map(round),up:mul(F,up).map(round)};
 });
}
function prepare(out,profile=Profile){
 assert.equal(profile.physicalFitCertified,false);assert.equal(profile.pinionInstalled,false);
 const records=profile.coupon;assert.deepEqual(records.map(r=>r.modelId),['65413','32270']);
 const ldr=['0 Technic Design Lab - TWO UNSUPPORTED PERPENDICULAR GEAR SOURCE STUDY ONLY','0 No assembly, connection, motion, backlash, load or physical fit acceptance.','0 65413 Philippe Hurbain; 32270 Marc Klein; official LDraw Parts Library CC BY 4.0.','0 The individual source meshes are supplied by the pinned LDraw library.',...records.map(r=>'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' '))].join('\n')+'\n',
 expected=records.map(r=>({id:r.id,modelId:r.modelId,box:[r.boundsLdu.min[0],r.boundsLdu.min[2],-r.boundsLdu.max[1],r.boundsLdu.max[0],r.boundsLdu.max[2],-r.boundsLdu.min[1]]})),
 inventory=records.map(r=>({modelId:r.modelId,quantity:1})),model=path.resolve(out,'model.ldr'),
 jobs=cameras(records).map(c=>({id:c.id,file:path.resolve(out,c.id+'.png'),args:['--image',path.resolve(out,c.id+'.png'),'--from','1','--to','1','--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]}));
 return {ldr,expected,inventory,model,jobs};
}
function run(out,{binary=process.env.LEOCAD_BIN||'leocad',lib=process.env.LEOCAD_LIB,python=process.env.CAD_PYTHON||'python3'}={}){
 if(!lib||!fs.existsSync(path.join(lib,'parts'))||fs.existsSync(out))throw Error('Supply a fresh evidence directory and pinned verified LDraw library.');
 const {ldr,expected,inventory,model,jobs}=prepare(out),obj=path.resolve(out,'model.obj'),csv=path.resolve(out,'parts.csv'),report=path.resolve(out,'report.json');
 function command(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||r.stderr||r.stdout||'command failed').slice(0,1400));return (r.stdout||'')+'\n'+(r.stderr||'');}
 const m={status:'unsupported-gear-coupon-not-verified',partCount:2,diagnosticCountsOnly:true,explicitSteps:false,jobs,physicalFitCertified:false,pinionInstalled:false,independentCADAccepted:false,fullContinuousMeshAccepted:false};
 const save=()=>fs.writeFileSync(report,JSON.stringify(m,null,2));
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(model,ldr);fs.writeFileSync(path.resolve(out,'expected-geometry.json'),JSON.stringify(expected));save();
 try{
   assert(/\b26\.09\b/.test(command(binary,['--version'])));
   for(const j of jobs)command(binary,[model,'--libpath',lib,...j.args]);
   command(binary,[model,'--libpath',lib,'--export-wavefront',obj]);command(binary,[model,'--libpath',lib,'--export-csv',csv]);
   m.csvComparison=CSV.compareCsv(fs.readFileSync(csv,'utf8'),inventory);assert(m.csvComparison.matches);
   m.diagnosticEvidence=JSON.parse(command(python,[path.resolve(__dirname,'verify-cad-artifacts.py'),out]));m.status='external-unsupported-gear-coupon-artifacts-verified';save();
   console.log('Verified nine unsupported crown/pinion coupon views, two source identities and transformed bounds; no meshing or physical-fit acceptance.');
   return m;
 }catch(e){m.status='failed';m.error=e.message;save();throw e;}
}
if(require.main===module){assert(process.argv[2]);run(process.argv[2]);}
module.exports={prepare,run,cameras};

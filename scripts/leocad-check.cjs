#!/usr/bin/env node
/* Optional external LeoCAD worker, never part of Netlify's browser build. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),B=require('../cad-bridge'),N=require('../cad-native-parts');
function splitCsv(s){
 const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'&&s[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}else if(c==='"'&&!cell)quoted=true;else if(c===','){row.push(cell);cell='';}else if(c==='\n'){row.push(cell.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=c;}
 if(quoted)throw Error('Malformed CSV quoting.');row.push(cell.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);return rows;
}
function compareCsv(text,expected){
 const rows=splitCsv(text.replace(/^\uFEFF/,'')),head=rows.shift()?.map(s=>s.trim().toLowerCase().replace(/[^a-z]/g,''))||[];
 // Official v26.09 exports Part Name,Color,Quantity,Part ID,Color Code.
 // Never mistake the human-readable Part Name for the native ID.
 const part=['partid','ldrawid','partnumber','ldraw','pieceid','part','piece','partname','name'].map(k=>head.indexOf(k)).find(i=>i>=0)??-1,qty=head.findIndex(s=>['quantity','count','qty','pieces'].includes(s));
 if(part<0||qty<0||part===qty)throw Error('Unrecognised LeoCAD CSV columns: '+head.join(', '));
 const get=(m,k,n)=>m.set(k,(m.get(k)||0)+n),actual=new Map(),wanted=new Map();
 for(const r of rows){if(r.length!==head.length)throw Error('Invalid exported inventory row width.');const id=r[part]?.trim().toLowerCase().replace(/\.dat$/,''),n=Number(r[qty]);if(!/^[a-z0-9_-]+$/.test(id||'')||!Number.isSafeInteger(n)||n<1)throw Error('Invalid exported inventory row.');get(actual,id,n);}
 for(const r of expected)get(wanted,r.modelId,r.quantity);
 const difference=[...new Set([...actual.keys(),...wanted.keys()])].sort().flatMap(id=>(actual.get(id)||0)===(wanted.get(id)||0)?[]:[{modelId:id,expected:wanted.get(id)||0,actual:actual.get(id)||0}]);
 return {matches:!difference.length,difference,scope:'Part identities and quantities only; unspecified design colours are not validated.'};
}
// Frame each cumulative chapter from original native LDraw bounds, while
// retaining the same front-left direction, orthographic projection and all
// actual step/highlight flags. No cropping or image postprocessing.
function chapterCameras(records,steps,view){
 const byId=new Map(records.map(r=>[r.id,r])),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],direction=view.position.map((n,i)=>n-view.target[i]),length=Math.hypot(...direction);
 if(!Number.isFinite(length)||length<=0)throw Error('Invalid fixed chapter camera direction.');
 const unit=direction.map(n=>n/length),round=n=>Number(n.toFixed(8))||0;
 return steps.map((group,i)=>{
   for(const id of group){const r=byId.get(id),b=N.parts[r?.part]?.boundsLdu;if(!r||!b)throw Error('Missing source bounds for chapter '+(i+1));
     for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
       const v=[x,y,z].map((sign,j)=>b.center[j]+sign*b.size[j]/2),q=r.position.map((n,k)=>n+v.reduce((sum,t,j)=>sum+t*r.matrix[k*3+j],0));
       for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j]);}
     }
   }
   const target=lo.map((x,j)=>(x+hi[j])/2),distance=Math.max(100,2.75*Math.hypot(...hi.map((x,j)=>x-lo[j])));
   if(!Number.isFinite(distance))throw Error('Nonfinite native chapter bounds.');
   return {id:'step-'+(i+1),position:target.map((x,j)=>round(x+unit[j]*distance)),target:target.map(round),up:view.up.slice(),orthographic:true,nativeBounds:{min:lo.slice(),max:hi.slice()},distance:round(distance),scope:'Cumulative source-stock bounds for render framing only.'};
 });
}
function plan(raw,out,{frontEnd='left',steps,libpath}={}){
 const exported=B.exportModel(raw,{steps}),roundTrip=B.verifyRoundTrip(raw);
 if(!roundTrip.unchanged)throw Error('Native round-trip changed geometry.');
 const file=path.resolve(out,'model.ldr'),csv=path.resolve(out,'parts.csv'),prefix=[file,...(libpath?['--libpath',path.resolve(libpath)]:[])];
 const final=['--from',String(exported.stepCount),'--to',String(exported.stepCount)];
 const cameras=B.cameras(raw,frontEnd),jobs=[{id:'inventory',file:csv,args:[...prefix,'--export-csv',csv]},
 ...cameras.map(c=>{const file=path.resolve(out,c.id+'.png');return {id:c.id,file,args:[...prefix,'--image',file,...final,'--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String)]};})];
 const stepCameras=exported.explicitSteps?chapterCameras(exported.records,steps,cameras.find(c=>c.id==='front-left')):[];
 if(exported.explicitSteps)for(let n=1;n<=exported.stepCount;n++){const file=path.resolve(out,'step-'+String(n).padStart(3,'0')+'.png'),c=stepCameras[n-1];jobs.push({id:'step-'+n,file,args:[...prefix,'--image',file,'--from',String(n),'--to',String(n),'--width','800','--height','600','--orthographic','--camera-position-ldraw',...c.position.map(String),...c.target.map(String),...c.up.map(String),'--fade-steps','--highlight']});}
 return {exported,roundTrip,jobs,file,csv,cameras,stepCameras,scope:'External CAD images and inventory checks are not engineering validation.'};
}
function checkPng(file){const b=fs.readFileSync(file);if(b.length<35||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||b.toString('ascii',12,16)!=='IHDR'||b.readUInt32BE(16)!==800||b.readUInt32BE(20)!==600)throw Error('Missing or unexpected PNG: '+path.basename(file));}
function deriveSequence(raw){const r=require('../assembly-sequence').analyse(raw);if(r.status!=='nominal-straight-line-sequence-found')throw Error('Nominal sequence withheld: '+r.status);return r.steps.map(s=>[s.id]);}
function run(input,out,{execute=false,nominalSequence=false,binary='leocad',libpath,runner=spawnSync}={}){
 const source=JSON.parse(fs.readFileSync(input,'utf8')),raw=source.placements;
 if(nominalSequence&&source.cadStepGroups!==undefined)throw Error('Choose supplied step groups or nominal sequence generation, not both.');
 const p=plan(raw,out,{frontEnd:source.frontEnd||source.plan?.source?.frontEnd||'left',steps:nominalSequence?deriveSequence(raw):source.cadStepGroups,libpath});
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(p.file,p.exported.ldr);
 const manifest={release:p.exported.release,partCount:p.exported.total,inventory:p.exported.inventory,nativeRoundTrip:p.roundTrip,explicitSteps:p.exported.explicitSteps,cameras:p.cameras,stepCameras:p.stepCameras,jobs:p.jobs,status:'prepared-not-executed',stepBasis:nominalSequence?'nominal-straight-line-sequence':source.cadStepGroups?'supplied':'unsequenced',physicalFitCertified:false};
 const report=path.resolve(out,'report.json'),save=()=>fs.writeFileSync(report,JSON.stringify(manifest,null,2)+'\n');save();
 if(!execute)return manifest;
 const cli=(args)=>{const r=runner(binary,args,{encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024,windowsHide:true});if(r.error||r.status!==0)throw Error('LeoCAD failed: '+(r.error?.message||r.stderr||r.stdout||'exit '+r.status).slice(0,600));return (r.stdout||'')+'\n'+(r.stderr||'');};
 try{
   manifest.version=cli(['--version']).trim();const help=cli(['--help']);for(const opt of ['--export-csv','--camera-position-ldraw','--orthographic','--from','--to'])if(!help.includes(opt))throw Error('Installed LeoCAD lacks required option '+opt+'. Install a compatible release.');
   for(const j of p.jobs){fs.rmSync(j.file,{force:true});cli(j.args);if(!fs.existsSync(j.file))throw Error('LeoCAD did not produce '+path.basename(j.file));if(j.id==='inventory'){manifest.csvComparison=compareCsv(fs.readFileSync(j.file,'utf8'),p.exported.inventory);if(!manifest.csvComparison.matches)throw Error('Inventory differs from native assembly.');}else checkPng(j.file);}
   manifest.status='cad-artifacts-verified';manifest.geometryComparison='Rendered images produced; no pixel-level comparison or physical validation performed.';
 }catch(e){manifest.status='failed';manifest.error=e.message;save();throw e;}
 save();return manifest;
}
if(require.main===module){
 const [input,out,...args]=process.argv.slice(2);if(!input||!out||args.some(x=>!['--execute','--nominal-sequence'].includes(x))){console.error('Usage: node scripts/leocad-check.cjs <design.json> <output-dir> [--execute] [--nominal-sequence]');process.exitCode=2;}else try{const r=run(input,out,{execute:args.includes('--execute'),nominalSequence:args.includes('--nominal-sequence'),binary:process.env.LEOCAD_BIN||'leocad',libpath:process.env.LEOCAD_LIB});console.log(JSON.stringify({status:r.status,partCount:r.partCount,jobs:r.jobs.length}));}catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={splitCsv,compareCsv,chapterCameras,plan,run,deriveSequence};

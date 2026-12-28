// Actual external OBJ geometry, reprojected into the existing target's fixed
// cameras. LeoCAD screenshots are separately checked; auto-framing is never
// used as a similarity score. No proprietary models or rendering executable.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),N=require('../car-nine-view-evaluation'),F=require('../car-visual-feedback'),B=require('../cad-bridge'),C=require('../connections'),Features=require('./cad-feature-feedback.cjs');
const {WIDTH:W,HEIGHT:H}=N,hash=s=>crypto.createHash('sha256').update(s).digest('hex'),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const scope='Registered external CAD triangle silhouettes, not LeoCAD screenshot pixel matching or calibrated photographic reconstruction. Nominal connections and structure gates are not physical certification.';
function pack(prepared){
 const {target,frames,registered,refs}=prepared;
 return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?Buffer.from(registered[i].mask).toString('base64'):null}))};
}
function unpack(p){
 if(p?.schema!=='technic-cad-reference-pack-v1'||!['left','right'].includes(p.frontEnd)||!p.dimensions||!['lengthStuds','widthStuds','heightStuds'].every(k=>Number.isFinite(p.dimensions[k])&&p.dimensions[k]>0&&p.dimensions[k]<=100)||p.views?.length!==9)throw Error('Invalid fixed reference pack.');
 const target={schema:'technic-vehicle-target-v1',dimensions:p.dimensions,frontEnd:p.frontEnd},frames=[],registered=[],refs=[];
 for(const [i,x] of p.views.entries()){
  const pose=N.poses[i];if(x.id!==pose.id||Math.abs(x.ox)>5000||Math.abs(x.oy)>5000||!Number.isFinite(x.scale)||x.scale<=0||x.scale>1000||![x.ox,x.oy,x.rect?.left,x.rect?.right,x.rect?.top,x.rect?.bottom].every(Number.isFinite)||x.rect.left>=x.rect.right||x.rect.top>=x.rect.bottom)throw Error('Invalid fixed camera frame.');
  if(pose.oblique&&(![30,45,60].includes(x.yaw)||![8,15,23].includes(x.pitch)||!(x.aspectErrorPercent===null||Number.isFinite(x.aspectErrorPercent)&&x.aspectErrorPercent>=0)))throw Error('Invalid oblique camera parameters.');
  const cam=N.camera(target,pose,x.yaw??45,x.pitch??15);
  for(const k of ['u','v','n'])if(!Array.isArray(x[k])||x[k].length!==3||!x[k].every((n,j)=>Number.isFinite(n)&&Math.abs(n-cam[k][j])<1e-7))throw Error('Camera orientation changed.');
  // Frame origin and scale must be target-derived (not fitted to candidate).
  const corners=[];for(const a of [0,target.dimensions.lengthStuds])for(const b of [0,target.dimensions.heightStuds])for(const c of [-target.dimensions.widthStuds/2,target.dimensions.widthStuds/2])corners.push([a,b,c]);
  const us=corners.map(a=>dot(a,cam.u)),vs=corners.map(a=>dot(a,cam.v)),l=Math.min(...us),r=Math.max(...us),b=Math.min(...vs),t=Math.max(...vs),scale=Math.min((W-20)/(r-l),(H-20)/(t-b));
  if(Math.abs(x.scale-scale)>1e-7||Math.abs(x.ox-(W/2-(l+r)*scale/2))>1e-7||Math.abs(x.oy-(H/2+(b+t)*scale/2))>1e-7)throw Error('Candidate-refitted or changed camera frame.');
  frames.push({...x,pose});refs.push({basis:x.basis});
  if(x.mask===null){registered.push(null);continue;}
  if(typeof x.mask!=='string'||x.mask.length!==W*H/3*4)throw Error('Invalid registered reference mask.');
  const m=Buffer.from(x.mask,'base64');if(m.length!==W*H||m.toString('base64')!==x.mask||m.some(v=>v!==0&&v!==1))throw Error('Invalid registered reference mask.');
  registered.push({mask:new Uint8Array(m),clipped:false});
 }
 return {target,frames,registered,refs};
}
// OBJ is in LeoCAD coordinates (LD x,z,-y); engine is LD x,-y,-z.
// Keep world X, Y=-LD y, Z=-LD z, in studs. No candidate normalization.
function parseObj(raw,ground=0){
 if(!Number.isFinite(ground)||Math.abs(ground)>100||typeof raw!=='string'||raw.length>150e6)throw Error('Invalid CAD mesh input.');
 const vertices=[],triangles=[];let group=null;
 for(const line of raw.split(/\r?\n/)){
  const t=line.trim().split(/\s+/);if(t[0]==='v'){if(t.length!==4)throw Error('Invalid OBJ vertex.');const a=t.slice(1).map(Number);if(!a.every(v=>Number.isFinite(v)&&Math.abs(v)<300000))throw Error('Invalid OBJ vertex.');vertices.push([a[0]/20,a[2]/20-ground,-a[1]/20]);}
  else if(t[0]==='g'){if(t.length!==2||!/^Piece\d+$/.test(t[1]))throw Error('Invalid OBJ group.');group=t[1];}
  else if(t[0]==='f'){
   if(!group||t.length<4||t.length>5)throw Error('Invalid OBJ face.');const ids=t.slice(1).map(a=>Number(a.split('/')[0])-1);
   if(ids.some(i=>!Number.isSafeInteger(i)||i<0||i>=vertices.length))throw Error('Invalid OBJ vertex index.');
   for(let i=1;i<ids.length-1;i++)triangles.push(ids[0],ids[i],ids[i+1]);
   if(triangles.length>9e6)throw Error('Mesh exceeds triangle budget.');
  }
 }
 if(!triangles.length)throw Error('Empty OBJ mesh.');
 return {vertices,triangles:Uint32Array.from(triangles)};
}
// A large verified OBJ is processed once per fixed-camera set. Preserve
// every face and world coordinate, but cap bytes, vertices, triangles and
// per-projection batch size. No candidate-driven reframing or decimation.
const largeMeshPolicy=Object.freeze({maxBytes:500e6,maxVertices:8e6,maxTriangles:8e6,readBytes:1024*1024,batchIndices:30000,vertexBlock:16384,maxLine:16384});
function hashFileBounded(file,maxBytes){
 const fd=fs.openSync(file,'r'),h=crypto.createHash('sha256'),buf=Buffer.allocUnsafe(1024*1024);let total=0;
 try{for(let n;(n=fs.readSync(fd,buf,0,buf.length,null));){total+=n;if(total>maxBytes)throw Error('Mesh exceeds bounded feedback input.');h.update(buf.subarray(0,n));}}finally{fs.closeSync(fd);}return h.digest('hex');
}
function streamObjRasters(file,expectedHash,ground,frames,policy=largeMeshPolicy){
 if(!Number.isFinite(ground)||Math.abs(ground)>100||!Array.isArray(frames)||!frames.length||frames.length>9||!/^[a-f0-9]{64}$/.test(expectedHash))throw Error('Invalid fixed streamed mesh input.');
 for(const k of Object.keys(largeMeshPolicy))if(!Number.isInteger(policy[k])||policy[k]<1||policy[k]>largeMeshPolicy[k])throw Error('Invalid streamed mesh budget.');
 if(policy.batchIndices<6)throw Error('Invalid triangle batch budget.');
 const blockSize=policy.vertexBlock,blocks=[],rasters=frames.map(()=>({mask:new Uint8Array(W*H),clipped:false})),h=crypto.createHash('sha256'),decoder=new (require('node:string_decoder').StringDecoder)('utf8'),buf=Buffer.allocUnsafe(policy.readBytes);
 let vertexCount=0,triangleCount=0,bytes=0,group=false,carry='',vertices=[],triangles=[],indices=new Map();
 function vertex(i){const b=blocks[Math.floor(i/blockSize)],j=(i%blockSize)*3;return [b[j],b[j+1],b[j+2]];}
 function local(i){let k=indices.get(i);if(k===undefined){k=vertices.length;indices.set(i,k);vertices.push(vertex(i));}return k;}
 function flush(){if(!triangles.length)return;const mesh={vertices,triangles:Uint32Array.from(triangles)};for(const [i,f] of frames.entries()){const p=projectRaw(mesh,f),a=rasters[i];for(let j=0;j<a.mask.length;j++)a.mask[j]|=p.mask[j];a.clipped||=p.clipped;}vertices=[];triangles=[];indices=new Map();}
 function line(raw){if(raw.length>policy.maxLine)throw Error('OBJ line exceeds bounded input.');const t=raw.trim().split(/\s+/);
  if(t[0]==='v'){
   if(t.length!==4)throw Error('Invalid OBJ vertex.');const a=t.slice(1).map(Number);if(!a.every(v=>Number.isFinite(v)&&Math.abs(v)<300000))throw Error('Invalid OBJ vertex.');
   if(vertexCount>=policy.maxVertices)throw Error('Mesh exceeds vertex budget.');if(vertexCount%blockSize===0)blocks.push(new Float64Array(blockSize*3));const b=blocks.at(-1),j=(vertexCount%blockSize)*3;b[j]=a[0]/20;b[j+1]=a[2]/20-ground;b[j+2]=-a[1]/20;vertexCount++;
  }else if(t[0]==='g'){if(t.length!==2||!/^Piece\d+$/.test(t[1]))throw Error('Invalid OBJ group.');group=true;}
  else if(t[0]==='f'){
   if(!group||t.length<4||t.length>5)throw Error('Invalid OBJ face.');const ids=t.slice(1).map(a=>Number(a.split('/')[0])-1);if(ids.some(i=>!Number.isSafeInteger(i)||i<0||i>=vertexCount))throw Error('Invalid OBJ vertex index.');
   for(let i=1;i<ids.length-1;i++){if(++triangleCount>policy.maxTriangles)throw Error('Mesh exceeds triangle budget.');triangles.push(local(ids[0]),local(ids[i]),local(ids[i+1]));if(triangles.length>=policy.batchIndices)flush();}
  }
 }
 const fd=fs.openSync(file,'r');try{for(let n;(n=fs.readSync(fd,buf,0,buf.length,null));){bytes+=n;if(bytes>policy.maxBytes)throw Error('Mesh exceeds bounded feedback input.');const chunk=buf.subarray(0,n);h.update(chunk);const text=carry+decoder.write(chunk);let first=0,end;while((end=text.indexOf('\n',first))>=0){line(text.slice(first,end));first=end+1;}carry=text.slice(first);if(carry.length>policy.maxLine)throw Error('OBJ line exceeds bounded input.');}carry+=decoder.end();if(carry)line(carry);}finally{fs.closeSync(fd);}
 if(h.digest('hex')!==expectedHash)throw Error('CAD evidence changed during streamed projection.');if(!triangleCount)throw Error('Empty OBJ mesh.');flush();return rasters;
}
const {project:projectRaw}=require('../cad-fixed-projection');
function projectAll(mesh,frames){return mesh.streamedSource?streamObjRasters(mesh.streamedSource.file,mesh.objHash,mesh.streamedSource.ground,frames):frames.map(f=>projectRaw(mesh,f));}
function project(mesh,f,...args){if(mesh?.streamedSource){if(args.length)throw Error('Streamed external mesh supports fixed coverage only.');return projectAll(mesh,[f])[0];}return projectRaw(mesh,f,...args);}
function loadVerified(design,folder){
 if(!Array.isArray(design.placements)||!design.placements.length||design.placements.length>C.MAX)throw Error('Invalid verified assembly capacity.');
 const objFile=path.join(folder,'model.obj'),large=design.placements.length>500,maxBytes=large?largeMeshPolicy.maxBytes:150e6;if(fs.statSync(objFile).size>maxBytes)throw Error('Mesh exceeds bounded feedback input.');
 const report=JSON.parse(fs.readFileSync(path.join(folder,'report.json'),'utf8')),ldr=fs.readFileSync(path.join(folder,'model.ldr')),obj=large?null:fs.readFileSync(objFile),objHash=large?hashFileBounded(objFile,maxBytes):hash(obj),ground=design.ground??0;
 const exact=B.exportModel(design.placements,{steps:design.cadStepGroups}).ldr;
 if(!Number.isFinite(ground)||Math.abs(ground)>100||report.status!=='external-cad-evidence-verified'||!report.csvComparison?.matches||report.partCount!==design.placements.length||report.artifactEvidence?.geometry?.matchedPieces!==design.placements.length||report.artifactEvidence?.images?.length<9||ldr.toString()!==exact||report.artifactHashes?.obj!==objHash||report.artifactHashes?.ldr!==hash(ldr))throw Error('CAD evidence does not match this exact verified assembly.');
 return {...(large?{streamedSource:Object.freeze({file:objFile,ground})}:parseObj(obj.toString('utf8'),ground)),basis:'leocad-worker-verified',modelHash:hash(ldr),objHash};
}
function evaluate(p,design,mesh,features=null){
 if(design.frontEnd!==p.frontEnd||!Number.isFinite(design.ground??0))throw Error('Candidate reference orientation or ground changed.');
 const prepared=unpack(p),advisor=F.prepare(prepared),solids=N.geometry({placements:design.placements,ground:design.ground??0}),nominal=prepared.frames.map(f=>N.raster(solids,f,true)),actual=projectAll(mesh,prepared.frames);
 const a=advisor.assessRasters(actual),n=advisor.assessRasters(nominal);
 const coverage=actual.map((r,i)=>({id:p.views[i].id,actualVsNominal:N.compare(r.mask,nominal[i].mask).metrics.iouPercent,reference:prepared.registered[i]&&!r.clipped?N.compare(prepared.registered[i].mask,r.mask,prepared.frames[i].rect).metrics:null}));
 return {id:design.id,parts:design.placements.length,referenceHash:hash(JSON.stringify(p)),designHash:hash(JSON.stringify(design)),geometryBasis:mesh.basis||'unverified-mesh',objHash:mesh.objHash||null,actual:a.summary,nominal:n.summary,diagnostics:coverage,...(features?{features:{actual:features.assess(actual),nominal:features.assess(nominal)}}:{}),physicalFitCertified:false};
}
// Use the actual parent silhouette as a residual map. Nominal geometry
// changes predict where material would be added/removed; unchanged pixels
// keep the measured CAD mask. This is a search hint, never acceptance evidence.
function proxyGuide(p,design,mesh,features=null,focusOverride=null){
 const prepared=unpack(p),advisor=F.prepare(prepared),ground=design.ground??0;
 if(design.frontEnd!==p.frontEnd||!Number.isFinite(ground))throw Error('Invalid parent orientation.');
 const raster=placements=>{const solids=N.geometry({placements,ground});return prepared.frames.map(f=>N.raster(solids,f,true));};
 const actual=projectAll(mesh,prepared.frames),parentNominal=raster(design.placements),summary=advisor.assessRasters(actual).summary;
 if(!summary.valid)throw Error('Parent CAD silhouettes cannot guide repair.');
 if(focusOverride!==null&&!Array.isArray(focusOverride))throw Error('Invalid fixed panel-search focus.');
 const guidance=summary.regions.map(r=>r.target?Math.min(2,(r.missing+r.excess)/r.target):0),featureSummary=features?features.assess(actual):null,focus=featureSummary?(focusOverride??Features.focus(featureSummary)):[],focusIds=focus.map(q=>q.id);
 if(focusOverride!==null&&(!featureSummary||!Array.isArray(focusOverride)||!focusIds.length||focusIds.length>Features.policy.focusLimit||new Set(focusIds).size!==focusIds.length||focusIds.some(id=>!featureSummary.regions.some(r=>r.id===id&&r.status==='measured-outline-region'))))throw Error('Invalid fixed panel-search focus.');
 function assess(nominal){
  const proxy=nominal.map((r,i)=>{
   const a=actual[i],b=parentNominal[i],mask=new Uint8Array(r.mask.length);
   for(let j=0;j<mask.length;j++)mask[j]=r.mask[j]===b.mask[j]?a.mask[j]:r.mask[j];
   return {mask,clipped:a.clipped||r.clipped};
  });
  return {nominal,summary:advisor.assessRasters(proxy).summary,...(features?{features:features.assess(proxy)}:{})};
 }
 return {basis:mesh.basis||'unverified-mesh',referenceHash:hash(JSON.stringify(p)),designHash:hash(JSON.stringify(design)),summary,guidance,...(features&&focusIds.length?{featureSummary,focus,featureScore:state=>Features.focusScore(state.features,focusIds),featureDecision:state=>Features.decision(featureSummary,state.features,focusIds),supportDemand:target=>{const d=features.supportDemand(target,actual,focusIds);return {...d,parentDesignHash:hash(JSON.stringify(design)),referenceHash:hash(JSON.stringify(p)),demandHash:hash(JSON.stringify(d))};},objective:state=>state.summary.weightedIoUPercent+Features.policy.objectiveWeight*(Features.focusScore(state.features,focusIds)??0)}:{}),
  assess:placements=>assess(raster(placements)),
  addition:(state,placements)=>assess(raster(placements).map((r,i)=>{const a=state.nominal[i],mask=new Uint8Array(r.mask.length);for(let j=0;j<mask.length;j++)mask[j]=a.mask[j]|r.mask[j];return {mask,clipped:a.clipped||r.clipped};}))};
}
function verifiedGuide(p,design,folder,features=null,focusOverride=null){return proxyGuide(p,design,loadVerified(design,folder),features,focusOverride);}
function evidence(p,d,r){
 if(!r||r.id!==d.id||r.referenceHash!==hash(JSON.stringify(p))||r.designHash!==hash(JSON.stringify(d))||r.geometryBasis!=='leocad-worker-verified'||!r.objHash||d.frontEnd!==p.frontEnd||d.placements.length!==r.parts)throw Error('Mismatched revision evidence.');
}
function chassisGate(base,d){
 const original=C.validateAssembly(base.placements),next=C.validateAssembly(d.placements),mates=new Set(original.mates.map(m=>JSON.stringify(m))),now=new Set(next.mates.map(m=>JSON.stringify(m))),ids=new Set(base.placements.map(q=>q.id));
 return original.ok&&original.components.length===1&&d.frontEnd===base.frontEnd&&d.ground===base.ground&&JSON.stringify(d.placements.slice(0,base.placements.length))===JSON.stringify(base.placements)&&next.ok&&next.components.length===1&&[...mates].every(m=>now.has(m))&&!next.mates.some(m=>ids.has(m.shaft)&&!mates.has(JSON.stringify(m)));
}
function chooseRevision(p,base,parent,parentResult,designs,results,minimumGlobalGain=F.policy.minimumWeightedGain){
 if(designs.length!==results.length||designs.length>3||new Set([parent.id,...designs.map(d=>d.id)]).size!==designs.length+1)throw Error('Invalid revision family.');
 evidence(p,parent,parentResult);
 if(!chassisGate(base,parent)||!parentResult.actual.valid||!parentResult.nominal.valid||!Number.isFinite(parent.hullScore))throw Error('Invalid incumbent.');
 const candidates=designs.map((d,i)=>{
  const r=results[i];evidence(p,d,r);
  const a=F.decision(parentResult.actual,r.actual,minimumGlobalGain),n=F.decision(parentResult.nominal,r.nominal,minimumGlobalGain),
    raw=parentResult.actual.views.filter(v=>v.weight===1).every(v=>{const x=r.actual.views.find(q=>q.id===v.id);return Number.isFinite(x?.rawIoUPercent)&&Number.isFinite(v.rawIoUPercent)&&x.rawIoUPercent+F.policy.maxTrustedViewLoss+1e-6>=v.rawIoUPercent;}),
    structure=chassisGate(base,d)&&Number.isFinite(d.hullScore)&&d.hullScore+1e-7>=parent.hullScore&&d.parentId===parent.id;
  const ok=structure&&a.ok&&n.ok&&raw;
  return {...r,status:ok?'external-cad-improved-revision':'withheld',structure,gain:a.gain??null,reason:ok?null:!structure?'Fixed chassis or parent hull gate failed.':!a.ok?a.reason:!n.ok?'Nominal gate: '+n.reason:'Reviewed raw silhouette regressed.'};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-improved-revision').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {schema:'technic-cad-repair-round-v1',parentId:parent.id,preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false,scope};
}
// Feature ranking is additional to the verified global/incumbent gates.
// The focus is derived from the incumbent, never refitted to a trial.
function chooseFeatureRevision(p,base,parent,parentResult,designs,results,features){
 // The feature-specific round requires no global loss, but need not clear the
 // previous global-only 0.15pp threshold. All trusted-view and structure
 // checks remain; local actual AND nominal gains must each clear 0.25pp.
 const selected=chooseRevision(p,base,parent,parentResult,designs,results,0);
 const before=parentResult.features?.actual,nominalBefore=parentResult.features?.nominal;
 if(before?.specHash!==features.specHash||nominalBefore?.specHash!==features.specHash)throw Error('Parent feature reference changed.');
 const focus=Features.focus(before),ids=focus.map(q=>q.id);
 const candidates=selected.candidates.map(r=>{
  if(r.features?.actual?.specHash!==features.specHash||r.features?.nominal?.specHash!==features.specHash)throw Error('Trial feature reference changed.');
  const local=Features.decision(before,r.features.actual,ids),nominal=Features.decision(nominalBefore,r.features.nominal,ids),ok=r.status==='external-cad-improved-revision'&&local.ok&&nominal.ok;
  return {...r,status:ok?'external-cad-feature-improved-revision':'withheld',featureGain:local.gain,nominalFeatureGain:nominal.gain,reason:ok?null:r.reason||local.reason||('Nominal feature gate: '+nominal.reason)};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-feature-improved-revision').sort((a,b)=>b.featureGain-a.featureGain||b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {schema:'technic-cad-feature-repair-v1',specHash:features.specHash,focus,parentId:parent.id,preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false,scope:Features.scope};
}
function choose(p,designs,results){
 if(designs.length!==results.length||!designs.length||designs.length>5||new Set(designs.map(d=>d.id)).size!==designs.length)throw Error('Invalid checkpoint family.');
 const base=designs[0],b=results[0],original=C.validateAssembly(base.placements),mating=new Set(original.mates.map(m=>JSON.stringify(m)));
 if(!original.ok||original.components.length!==1)throw Error('Invalid original baseline.');
 const candidates=designs.map((d,i)=>{
  const r=results[i];if(r.id!==d.id||r.referenceHash!==hash(JSON.stringify(p))||r.designHash!==hash(JSON.stringify(d))||r.geometryBasis!=='leocad-worker-verified'||!r.objHash||d.frontEnd!==base.frontEnd||d.ground!==base.ground||d.placements.length!==r.parts)throw Error('Mismatched checkpoint evidence.');
  const report=C.validateAssembly(d.placements),now=new Set(report.mates.map(m=>JSON.stringify(m))),geometry=JSON.stringify(d.placements.slice(0,base.placements.length))===JSON.stringify(base.placements);
  const originalIds=new Set(base.placements.map(p=>p.id));
  const structure=geometry&&report.ok&&report.components.length===1&&[...mating].every(m=>now.has(m))&&!report.mates.some(m=>originalIds.has(m.shaft)&&!mating.has(JSON.stringify(m)))&&Number.isFinite(d.hullScore)&&d.hullScore+1e-7>=base.hullScore;
  if(i===0)return {...r,status:'baseline',structure};
  const a=F.decision(b.actual,r.actual),n=F.decision(b.nominal,r.nominal);
  // Raw reviewed outlines must also avoid regression, not just repaired obliques.
  const raw=b.actual.views.filter(v=>v.weight===1).every(v=>{const x=r.actual.views.find(q=>q.id===v.id);return Number.isFinite(x?.rawIoUPercent)&&Number.isFinite(v.rawIoUPercent)&&x.rawIoUPercent+F.policy.maxTrustedViewLoss+1e-6>=v.rawIoUPercent;});
  const ok=a.ok&&n.ok&&raw&&structure;
  return {...r,status:ok?'external-cad-improved-checkpoint':'withheld',gain:a.gain??null,structure,reason:ok?null:!structure?'Original connections or mechanical base changed.':!a.ok?a.reason:!n.ok?'Nominal gate: '+n.reason:'Reviewed raw silhouette regressed.'};
 });
 const preferred=candidates.filter(c=>c.status==='external-cad-improved-checkpoint').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {schema:'technic-cad-feedback-v1',referenceHash:hash(JSON.stringify(p)),preferredId:preferred?.id??base.id,improved:!!preferred,candidates,physicalFitCertified:false,scope};
}
module.exports={pack,unpack,parseObj,project,projectAll,streamObjRasters,largeMeshPolicy,loadVerified,evaluate,choose,proxyGuide,verifiedGuide,chooseRevision,chooseFeatureRevision,hash,scope};

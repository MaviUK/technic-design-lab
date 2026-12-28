/* Independent exact native render/artifact verification and external per-piece
 * role-owner depth replay on the assigned real-photo masks. Research only. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),M=require('../car-reviewed-role-projection'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),C=require('../connections'),F=require('./cad-fixed-frame.cjs'),W=require('./leocad-worker.cjs'),E=require('../car-exact-source-evaluator');
const flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,colourAvailabilityVerified:false};
function parse(file,ground){A(fs.statSync(file).size<150e6);const global=[],groups=[];let g=null;
 for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){const t=line.trim().split(/\s+/);if(t[0]==='v'){A.equal(t.length,4);const p=t.slice(1).map(Number);A(p.every(v=>Number.isFinite(v)&&Math.abs(v)<300000));global.push(p);}
  else if(t[0]==='g'){A(/^Piece\d+$/.test(t[1])&&!groups.some(g=>g.name===t[1]));g={name:t[1],box:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],vertices:[],triangles:[],map:new Map()};groups.push(g);}
  else if(t[0]==='f'){A(g&&t.length>=4&&t.length<=5);const ids=t.slice(1).map(x=>Number(x.split('/')[0])-1);A(ids.every(i=>Number.isInteger(i)&&i>=0&&i<global.length));const local=ids.map(i=>{if(g.map.has(i))return g.map.get(i);const p=global[i];for(let k=0;k<3;k++){g.box[k]=Math.min(g.box[k],p[k]);g.box[k+3]=Math.max(g.box[k+3],p[k]);}const j=g.vertices.length;g.vertices.push([p[0]/20,p[2]/20-ground,-p[1]/20]);g.map.set(i,j);return j;});for(let i=1;i<local.length-1;i++)g.triangles.push(local[0],local[i],local[i+1]);}
 }A(groups.length&&groups.every(g=>g.triangles.length));return groups.map(({map,...g})=>({...g,triangles:Uint32Array.from(g.triangles)}));}
function match(external,expected,roles){
 A.equal(external.length,expected.length);const error=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i]))),edges=expected.map(e=>external.map((g,i)=>({i,error:error(e.box,g.box)})).filter(x=>x.error<=2).sort((a,b)=>a.error-b.error||a.i-b.i).map(x=>x.i)),assigned=new Map();
 function augment(e,seen){for(const g of edges[e]){if(seen.has(g))continue;seen.add(g);if(!assigned.has(g)||augment(assigned.get(g),seen)){assigned.set(g,e);return true;}}return false;}
 for(const e of expected.map((_,i)=>i).sort((a,b)=>edges[a].length-edges[b].length))A(augment(e,new Set()),'Independent exact piece match missing: '+expected[e].id);
 const map=new Map(),ambiguities=[];let maxError=0;
 for(const [i,g] of external.entries()){const e=expected[assigned.get(i)],possible=expected.filter((_,j)=>edges[j].includes(i)).map(p=>roles[p.id]??'other');if(new Set(possible).size!==1)ambiguities.push(e.id);map.set(e.id,g);maxError=Math.max(maxError,error(e.box,g.box));}
 return {map,maxError,ambiguous:ambiguities};
}
(async()=>{
 const [dir,out]=process.argv.slice(2),x=JSON.parse(fs.readFileSync(P.join(dir,'real-role-aware-refinement.json')));A.equal(x.schema,'technic-real-photo-role-aware-refinement-v1');for(const [k,v] of Object.entries(flags))A.equal(x[k],v);A(x.roleComparison.eligible&&x.sourceComparison.eligible);
 for(const a of x.annotations.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(P.join(dir,a.view+'.rgba'))).digest('hex'),a.sourceSha256);
 const prepared=N.prepare(x.target,x.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=x.original.mount.groundPlaneStuds??0,role=M.create(prepared,x.source,x.annotations,mesh,ground,{orientationStrict:process.env.STRICT_GLAZING_ORIENTATION==='1'}),exact=E.create(prepared,mesh,ground),summaries=[];A.equal(role.fixedHash,x.initialRole.fixedHash);
 for(const [id,l,roleMap,prior] of [['baseline',x.original,x.initialRoleMap,x.initialRole],['refined',x.result,x.roleMap,x.finalRole]]){
  A(C.validateAssembly(l.placements).ok&&B.audit(l.placements).complete&&B.verifyRoundTrip(l.placements).unchanged);A.deepEqual(role.score(l,roleMap),prior);
  const design={id:'real-role-'+id,frontEnd:x.target.frontEnd,ground,placements:l.placements,physicalFitCertified:false},folder=P.join(out,id);fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(P.join(folder,'design.json'),JSON.stringify(design));
  const cad=P.join(folder,'cad'),verified=W.run(P.join(folder,'design.json'),cad),native=F.loadVerified(design,cad);A.equal(verified.artifactEvidence.geometry.matchedPieces,l.placements.length);A.equal(verified.artifactEvidence.images.length,9);
  const groups=parse(P.join(cad,'model.obj'),ground),mapping=match(groups,W.expectedBounds(l.placements),roleMap);A.equal(mapping.map.size,l.placements.length);
  if(mapping.ambiguous.length){fs.writeFileSync(P.join(folder,'withheld.json'),JSON.stringify({reason:'Independent groups have ambiguous role identity',ids:mapping.ambiguous,...flags}));throw Error('Independent piece-role identity ambiguous.');}
  const external=role.externalScore(l,roleMap,mapping.map),local=role.score(l,roleMap);
  const diffs=local.views.map((r,i)=>({view:r.view,role:r.role,localMatched:r.matchedPixels,independentMatched:external.views[i].matchedPixels,localOutside:r.outsidePixels,independentOutside:external.views[i].outsidePixels,match:r.matchedPixels===external.views[i].matchedPixels&&r.outsidePixels===external.views[i].outsidePixels}));
  const projections=F.projectAll(native,prepared.frames),source=exact.score(l),raw=(m,p)=>{let t=0,o=0,n=0;for(let i=0;i<m.length;i++){t+=m[i];n+=p[i];o+=m[i]&&p[i]?1:0;}return 100*o/(t+n-o);},silhouettes=[];
  for(const [i,f] of prepared.frames.entries()){const mask=prepared.foregroundRegistered[i]?.mask;if(!mask)continue;A(!projections[i].clipped);const x=raw(mask,projections[i].mask),y=source.foreground.views.find(q=>q.id===f.pose.id).iouPercent;silhouettes.push({view:f.pose.id,external:x,source:y,parity:Math.abs(x-y)<=.3});}
  const record={id,parts:l.placements.length,externalCADArtifactsVerified:true,nineRenderedViews:true,scoredRealViews:3,modelHash:native.modelHash,objHash:native.objHash,roleMappingMaxErrorLdu:mapping.maxError,roleParity:diffs.every(r=>r.match),diffs,silhouettes,external,local,...flags};summaries.push(record);fs.writeFileSync(P.join(folder,'role-summary.json'),JSON.stringify(record));console.log('REAL_ROLE_CAD '+JSON.stringify({id,parts:record.parts,roleParity:record.roleParity,diffs,silhouettes}));
 }
 const [a,b]=summaries,comparison=role.compare(a.external,b.external),success=summaries.every(r=>r.roleParity&&r.silhouettes.every(v=>v.parity))&&comparison.eligible;
 fs.writeFileSync(P.join(out,'real-role-cad-summary.json'),JSON.stringify({schema:'technic-real-role-cad-research-v1',summaries,comparison,verifiedResearchParity:success,...flags}));A(success,'Independent role or source mask parity/non-regression withheld.');
})().catch(e=>{console.error(e);process.exitCode=1});

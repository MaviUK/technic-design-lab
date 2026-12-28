/* Research: exact visible native source owners against approximate manually
 * identified regions on assigned photos. No semantic, material, camera or fit certification. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-nine-view-evaluation','cad-native-raster','cad-fixed-projection','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicCADFixedProjection,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicReviewedRoleProjection=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,R,Q,SHA){
'use strict';
const roles=['glass','headlight','rear-lamp','grille'],sourceRole={side:'left',front:'front',rear:'rear'},allowed={side:['glass','headlight','rear-lamp'],front:['glass','headlight','grille'],rear:['glass','rear-lamp']},partKinds=new Set(['panel','plate','curved-panel','beam','technic-brick','tile']),palette={glass:[64,80,96],headlight:[225,227,218],'rear-lamp':[187,26,31],grille:[35,37,39]},W=N.WIDTH,H=N.HEIGHT,size=W*H,round=x=>Math.round(x*10000)/10000,hash=s=>SHA.hash(JSON.stringify(s)),scope='Fixed-camera checked source triangles, visible whole-part colour-role previews against approximate manually marked original photo regions. No transparency, actual colour availability, camera calibration, badge/text recreation, independent CAD, structural strength or physical fit.';
function inside(p,x,y){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;}
function create(prepared,source,annotations,meshes,ground,{orientationStrict=false,cabinDepthGuard=null,narrowVerticalGlazing=false,narrowVerticalTiles=false}={}){
 if(!prepared||!(meshes instanceof Map)||!Number.isFinite(ground)||annotations?.schema!=='technic-source-role-annotations-v1'||annotations.manualApproximate!==true||annotations.calibrated!==false||annotations.overheadMissing!==true||annotations.sourceViews!==3||annotations.views?.length!==3||!source.referenceProvenance?.overheadMissing)throw Error('Only the explicit provisional three-source role study is supported.');
 const specs=[];
 for(const a of annotations.views){
  const view=sourceRole[a.view],i=prepared.frames.findIndex(f=>f.pose.id===view),profile=a.view==='side'?source.side.profile:a.view==='front'?source.front.profile:source.oppositeEnd.profile,frame=prepared.frames[i],r=prepared.refs[i]?.mask,fg=prepared.foregroundRegistered[i],b=profile?.bounds;
  if(!allowed[a.view]||i<0||specs.some(s=>s.view===view)||!r||!fg||fg.clipped||!b||!a.approximateManual||a.calibrated!==false||!/^[a-f0-9]{64}$/.test(a.sourceSha256)||a.size?.length!==2||!a.size.every(n=>Number.isInteger(n)&&n>=30&&n<=900)||b.left<0||b.top<0||b.right>=a.size[0]||b.bottom>=a.size[1]||!Array.isArray(a.regions)||a.regions.length<1||a.regions.length>12)throw Error('Invalid assigned source annotation.');
  const reg=N.registration(r,frame),masks=Object.fromEntries(roles.map(k=>[k,new Uint8Array(size)])),targetPixels=Object.fromEntries(roles.map(k=>[k,0])),omitted={};let count=0;
  for(const region of a.regions){
   if(!allowed[a.view].includes(region.role)||!Array.isArray(region.points)||region.points.length<3||region.points.length>64||!region.points.every(p=>Array.isArray(p)&&p.length===2&&p.every((x,j)=>Number.isInteger(x)&&x>=0&&x<a.size[j])))throw Error('Invalid original photo role region.');
   let raw=0,excluded=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const sx=Math.floor((x+.5-reg.left)/reg.scale),sy=Math.floor((y+.5-reg.top)/reg.scale);if(sx<0||sx>=r.width||sy<0||sy>=r.height)continue;
    const originalX=b.left+(a.view==='side'&&source.frontDirection==='right'?r.width-1-sx:sx)+.5,originalY=b.top+sy+.5;if(!inside(region.points,originalX,originalY))continue;
    raw++;const k=y*W+x;if(!fg.mask[k]){excluded++;continue;}if(roles.some(q=>q!==region.role&&masks[q][k]))throw Error('Source role masks overlap.');
    if(!masks[region.role][k]){masks[region.role][k]=1;targetPixels[region.role]++;count++;}
   }
   if(raw<4||excluded/raw>.12)throw Error('Unusable or cropped source role region '+a.view+' '+region.role);
   omitted[region.role]=(omitted[region.role]??0)+excluded;
  }
  if(!count)throw Error('No fixed role evidence.');
  specs.push({view,index:i,frame,targetPixels,masks,omitted,sourceSha256:a.sourceSha256});
 }
 if(specs.length!==3||specs.some(s=>allowed[Object.keys(sourceRole).find(k=>sourceRole[k]===s.view)].some(r=>!s.targetPixels[r])))throw Error('Required annotated source regions missing.');
 if(cabinDepthGuard&&(!orientationStrict||typeof cabinDepthGuard.validate!=='function'||typeof cabinDepthGuard.accepts!=='function'||!/^[a-f0-9]{64}$/.test(cabinDepthGuard.identity)||cabinDepthGuard.physicalFitCertified!==false))throw Error('A strict exact orientation and bound cabin depth guide are required.');
 if(narrowVerticalGlazing&&(!orientationStrict||!cabinDepthGuard))throw Error('Narrow glazing requires strict native orientation and bound cabin depth.');
 if(narrowVerticalTiles&&!narrowVerticalGlazing)throw Error('Smooth narrow tiles require the same strict vertical glazing guard.');
 const fixedHash=hash(orientationStrict?{orientationStrict:true,...(cabinDepthGuard?{cabinDepthGuard:cabinDepthGuard.identity}:{}),...(narrowVerticalGlazing?{narrowVerticalGlazing:true}:{}),...(narrowVerticalTiles?{narrowVerticalTiles:true}:{}),views:specs.map(s=>({view:s.view,sourceSha256:s.sourceSha256,frame:s.frame,roles:roles.map(k=>[k,Array.from(s.masks[k])])}))}:specs.map(s=>({view:s.view,sourceSha256:s.sourceSha256,frame:s.frame,roles:roles.map(k=>[k,Array.from(s.masks[k])])}))),cache=new WeakMap(),shapeCache=new Map();
 function orientation(p,view,role){if(!orientationStrict||role!=='glass')return true;const k=JSON.stringify([p.part,p.position,p.axis,p.along]);let q=shapeCache.get(k);if(!q){const placed=C.place(p),bs=placed.cells.map(c=>c.box),span=[0,1,2].map(i=>Math.max(...bs.map(b=>b.max[i]))-Math.min(...bs.map(b=>b.min[i])));q={kind:placed.def.kind,span,normal:placed.sockets?.[0]?.normal??null};shapeCache.set(k,q);if(shapeCache.size>5000)shapeCache.delete(shapeCache.keys().next().value);}
 const [x,y,z]=q.span;if(!['panel','plate','curved-panel','tile','technic-brick'].includes(q.kind))return false;
 // A 1-wide studded plate may be a narrow window course even though its
 // height is one stud. Its native stud/socket direction must actually be
 // horizontal and perpendicular to the assigned camera; still enforce depth.
 if(y<1.45){if(!narrowVerticalGlazing||(q.kind!=='plate'&&!(narrowVerticalTiles&&q.kind==='tile'&&p.part==='3069b'))||y<.95||!q.normal||q.normal[1]!==0)return false;return view==='left'?Math.abs(q.normal[2])===1&&z<=y*.82&&x>=1.8:Math.abs(q.normal[0])===1&&x<=y*.82&&z>=1.8;}
 return view==='left'?z<=y*.82&&x>=1.25:x<=y*.82&&z>=1.25;}
 function blank(){return {depth:new Float64Array(size).fill(-Infinity),owner:new Int32Array(size).fill(-1),ambiguous:new Uint8Array(size),data:new Uint8ClampedArray(size*4)};}
 function draw(placements){
  const records=B.exportModel(placements).records,models=records.map(r=>R.recordMesh(r,meshes.get(r.modelId),ground)),map=new Map(records.map((r,i)=>[r.id,i]));
  const views=specs.map(s=>{const d=blank();let clipped=false;for(const [i,m] of models.entries())clipped||=Q.project(m,s.frame,{...d,ownerId:i,colour:[160,170,180]}).clipped;
   if(clipped)throw Error('Native part clips a fixed role source frame.');
   return d;});return {records,views,map};
 }
 function capture(l){if(cabinDepthGuard)cabinDepthGuard.validate(l);if((l.mount?.groundPlaneStuds??0)!==ground||!Array.isArray(l.placements)||l.placements.length>C.MAX)throw Error('Role source geometry changed fixed ground or capacity.');const raw=JSON.stringify(l.placements),old=cache.get(l.placements);if(old?.raw===raw)return old;const x={raw,...draw(l.placements)};cache.set(l.placements,x);return x;}
 function fixedPaint(l){const app={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance},a={};for(const [id,r] of Object.entries(app))if(roles.includes(r))a[id]=r;else if(['side-window','rear-window','windscreen'].includes(r))a[id]='glass';return a;}
 function near(l,s,role,d,i){if(role==='glass'){if(cabinDepthGuard&&!cabinDepthGuard.accepts(s.view,i,d))return false;if(s.view==='left')return d>=l.dimensions.overallWidthStuds*.28;return true;}if(s.view==='left')return d>=l.dimensions.overallWidthStuds*.28;const L=l.dimensions.lengthStuds,front=l.source.frontEnd==='right'?1:-1,sign=s.view==='front'?front:-front;return d>=(sign>0?L:0)-8;}
 function partStats(l,x){
  const a=x.records.map(()=>({visible:0,roles:Object.fromEntries(roles.map(r=>[r,0]))})),eligibility=specs.map(s=>x.records.map(r=>orientation(l.placements[x.map.get(r.id)],s.view,'glass')));
  for(const [j,s] of specs.entries()){const d=x.views[j];for(let i=0;i<size;i++){const k=d.owner[i];if(k<0||d.ambiguous[i])continue;const row=a[k];row.visible++;for(const role of roles)if(s.masks[role][i]&&near(l,s,role,d.depth[i],i)&&(role!=='glass'||eligibility[j][k]))row.roles[role]++;}}
  return a;
 }
 function scoreDraw(l,roleMap,x){
  const out=[];if(!roleMap||Object.keys(roleMap).some(k=>!x.map.has(k)||!roles.includes(roleMap[k])))throw Error('Role map refers to unsupported source placement.');
  const label=x.records.map(r=>roleMap[r.id]),eligible=specs.map(s=>x.records.map(r=>orientation(l.placements[x.map.get(r.id)],s.view,'glass')));
  if(orientationStrict&&label.some((r,i)=>r==='glass'&&!eligible.some(a=>a[i])))throw Error('Horizontal or non-glazing part cannot receive a whole-part glazing appearance.');
  for(const [j,s] of specs.entries()){const d=x.views[j],rows=Object.fromEntries(roles.map(r=>[r,{view:s.view,role:r,targetPixels:s.targetPixels[r],visiblePixels:0,matchedPixels:0,outsidePixels:0,ambiguousPixels:0}]));
   for(let i=0;i<size;i++){const k=d.owner[i];if(k<0)continue;if(d.ambiguous[i]){for(const role of roles)if(s.masks[role][i])rows[role].ambiguousPixels++;continue;}const role=label[k];if(!role)continue;
    const z=rows[role];z.visiblePixels++;if(s.masks[role][i]&&near(l,s,role,d.depth[i],i)&&(role!=='glass'||eligible[j][k]))z.matchedPixels++;else z.outsidePixels++;
   }
   for(const z of Object.values(rows))out.push({...z,coveragePercent:z.targetPixels?round(100*z.matchedPixels/z.targetPixels):null,precisionPercent:z.visiblePixels?round(100*z.matchedPixels/z.visiblePixels):null,iouPercent:z.targetPixels?round(100*z.matchedPixels/(z.targetPixels+z.outsidePixels)):null});
  }
  return {views:out,matchedPixels:out.reduce((n,z)=>n+z.matchedPixels,0),outsidePixels:out.reduce((n,z)=>n+z.outsidePixels,0),fixedHash,physicalFitCertified:false,scope};
 }
 function score(l,roleMap){return scoreDraw(l,roleMap,capture(l));}
 // Research diagnostics only; never alter an acceptance threshold.
 function partEvidence(l,ids){const x=capture(l),stats=partStats(l,x);return [...ids].map(id=>{const i=x.map.get(id);if(!Number.isInteger(i))throw Error('Unknown part evidence id');const r=stats[i];return {id,part:x.records[i].part,visible:r.visible,roles:{...r.roles},glassPrecision:r.visible?round(r.roles.glass/r.visible):0};});}
 function externalScore(l,roleMap,groups){
  if(cabinDepthGuard)cabinDepthGuard.validate(l);
  const records=B.exportModel(l.placements).records,map=new Map(records.map((r,i)=>[r.id,i]));
  if(!(groups instanceof Map)||groups.size!==records.length||!records.every(r=>groups.has(r.id)))throw Error('Exact externally matched piece groups required.');
  const views=specs.map(s=>{const d=blank();for(const [i,r] of records.entries())if(Q.project(groups.get(r.id),s.frame,{...d,ownerId:i,colour:[160,170,180]}).clipped)throw Error('External CAD piece clips fixed source role frame.');return d;});
  return scoreDraw(l,roleMap,{records,map,views});
 }
 function primeAppend(before,after){
  if(!before.placements.every((p,i)=>JSON.stringify(p)===JSON.stringify(after.placements[i]))||before.placements.length>=after.placements.length||(after.mount?.groundPlaneStuds??0)!==ground)throw Error('Only exact append-only geometry may use the projection cache.');
  const old=capture(before),added=B.exportModel(after.placements.slice(before.placements.length)).records,records=old.records.concat(added),models=added.map(r=>R.recordMesh(r,meshes.get(r.modelId),ground)),map=new Map(records.map((r,i)=>[r.id,i]));if(map.size!==records.length)throw Error('Duplicate placement id.');
  const views=specs.map((s,j)=>{const v=old.views[j],d={depth:v.depth.slice(),owner:v.owner.slice(),ambiguous:v.ambiguous.slice(),data:v.data.slice()};for(const [i,m] of models.entries())if(Q.project(m,s.frame,{...d,ownerId:old.records.length+i,colour:[160,170,180]}).clipped)throw Error('Added geometry clips a fixed role source frame.');return d;});cache.set(after.placements,{raw:JSON.stringify(after.placements),records,views,map});
 }
 function choose(l,{retain={},onlyIds=null}={}){
  const x=capture(l),before=fixedPaint(l),roleMap={...before,...retain},stats=partStats(l,x),accepted=[];for(const [id,r] of Object.entries(retain))if(before[id]&&before[id]!==r)throw Error('Cannot overwrite prior appearance.');
  for(const [i,record] of x.records.entries()){
   if(roleMap[record.id]||onlyIds&&!onlyIds.has(record.id))continue;const p=l.placements[x.map.get(record.id)],d=C.place(p).def;if(!partKinds.has(d.kind))continue;const s=stats[i];
   const ranked=roles.map(r=>({role:r,hit:s.roles[r],precision:s.visible?s.roles[r]/s.visible:0})).sort((a,b)=>b.hit-a.hit||a.role.localeCompare(b.role)),q=ranked[0];
   if(q.hit<4||q.precision<.70)continue;roleMap[record.id]=q.role;accepted.push({id:record.id,part:record.part,role:q.role,matched:q.hit,visible:s.visible,precision:round(q.precision)});
  }
  const result=score(l,roleMap);return {roleMap,accepted,baseline:score(l,before),result,physicalFitCertified:false,scope};
 }
 function compare(a,b){if(a.fixedHash!==fixedHash||b.fixedHash!==fixedHash||a.views.length!==b.views.length)throw Error('Fixed role evidence changed.');const rows=a.views.map((p,i)=>{const n=b.views[i];if(p.view!==n.view||p.role!==n.role||p.targetPixels!==n.targetPixels)throw Error('Target role changed.');return {view:p.view,role:p.role,priorMatched:p.matchedPixels,nextMatched:n.matchedPixels,priorOutside:p.outsidePixels,nextOutside:n.outsidePixels,priorIoU:p.iouPercent,nextIoU:n.iouPercent,eligible:n.matchedPixels>=p.matchedPixels&&(p.iouPercent===null?n.outsidePixels<=p.outsidePixels:n.iouPercent>=p.iouPercent)};});return {eligible:rows.every(x=>x.eligible),gain:b.matchedPixels-a.matchedPixels,outsideChange:b.outsidePixels-a.outsidePixels,rows,physicalFitCertified:false};}
 return Object.freeze({choose,score,externalScore,compare,primeAppend,partEvidence,fixedHash,orientationStrict,narrowVerticalGlazing,narrowVerticalTiles,cabinDepthGuardIdentity:cabinDepthGuard?.identity??null,orientation,scope,palette,specs:specs.map(s=>({view:s.view,targetPixels:s.targetPixels,omitted:s.omitted}))});
}
return Object.freeze({create,palette,roles,scope});
});

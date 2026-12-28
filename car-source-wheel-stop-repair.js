/* Native source-surface repair for the standard independent stub-axle mount.
 * Only the outward half-bush stations may change. One LDU source gap is a
 * finite mesh witness; actual axial retention and real rolling are untested. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['parts','connections','cad-bridge','car-exact-source-evaluator','car-fascia-replacement','car-accuracy','car-exterior-skin','car-shape-review','cad-graft-source-clash','car-candidate-access'].map(x=>require('./'+x)):[root.TechnicParts,root.TechnicConnections,root.TechnicCadBridge,root.TechnicExactSourceEvaluator,root.TechnicFasciaReplacement,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicGraftSourceClash,root.TechnicCandidateAccess]));if(node)module.exports=api;else root.TechnicSourceWheelStopRepair=api;})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,B,E,Role,A,Skin,Shape,Clash,Access){
'use strict';const schema='technic-source-wheel-stop-repair-v1',flags={physicalFitCertified:false,physicalRetentionAccepted:false,physicalStrengthVerified:false,independentCADAccepted:false,continuousMotionAccepted:false},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),round=n=>Math.round(n*20)/20,near=(a,b)=>Math.abs(a-b)<1e-7,mateKey=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),pair=(a,b)=>[a,b].sort().join('/');
function propose(start){
 const raw=start?.placements;if(!Array.isArray(raw)||start.mount?.status!=='nominal-mounted'||!Array.isArray(start.mount.mounts)||start.mount.mounts.length!==4)return null;
 const map=new Map(raw.map(p=>[p.id,p])),changes=[];
 for(const m of start.mount.mounts){
  const rim=map.get(m.rimId),p=map.get('mount-outboard-stop-'+m.id),shaft=map.get(m.axleId),def=P.byId[rim?.part],sign=Math.sign(rim?.position?.[2]??0);
  if(!rim||!p||!shaft||!sign||!['41896','44772'].includes(rim.part)||p.part!=='4265c'||!eq(p.axis,[0,0,sign])||!eq(rim.axis,[0,0,sign])||!near(rim.position[0],p.position[0])||!near(rim.position[1],p.position[1])||!near(def.hubOffset,m.hubOffsetStuds)||!near(def.hubDepth,m.hubBoreDepthStuds)||!eq(m.centre,rim.position)||!Number.isFinite(m.nominalShaftEndProtrusionStuds?.[1]))return null;
  const nominal=Math.abs(rim.position[2])+def.hubOffset+def.hubDepth/2+.25,old=round(nominal),target=round(nominal+.05),delta=Math.abs(target)-Math.abs(p.position[2]);
  if(near(Math.abs(p.position[2]),target))continue; // Already source-offset, do not move again.
  if(!near(Math.abs(p.position[2]),old)||delta<=0||delta>.1||m.nominalShaftEndProtrusionStuds[1]+1e-7<delta)return null;
  changes.push({id:p.id,rimId:rim.id,mountId:m.id,before:p.position.slice(),after:[p.position[0],p.position[1],sign*target],outwardShiftStuds:Math.round(delta*100)/100,nominalSourceGapLdu:1});
 }
 if(!changes.length)return null;
 const replacement=new Map(changes.map(c=>[c.id,c])),placements=raw.map(p=>replacement.has(p.id)?{...p,position:replacement.get(p.id).after.slice()}:p),mounts=start.mount.mounts.map(m=>{const c=changes.find(x=>x.mountId===m.id);return c?{...m,nominalShaftEndProtrusionStuds:[m.nominalShaftEndProtrusionStuds[0],Math.round((m.nominalShaftEndProtrusionStuds[1]-c.outwardShiftStuds)*100)/100]}:m;});
 return {changes,placements,mount:{...start.mount,mounts,sourceWheelStopCorrection:{schema,changedStops:changes.length,nominalSourceGapLdu:1,...flags}}};
}
function verifyReplacement(start,candidate,changes){
 if(!Array.isArray(changes)||!changes.length||changes.length>4||!eq(start.featureCues,candidate.featureCues)||candidate.placements.length!==start.placements.length)return false;
 const p=propose(start);return !!p&&eq(changes,p.changes)&&eq(candidate.placements,p.placements)&&eq(candidate.mount,p.mount);
}
async function run({start,original,prepared,meshes,requireForeground=false}={},progress=()=>{}){
 const p=propose(start),summary={starting:start?.placements?.length??0,final:start?.placements?.length??0,changes:p?.changes??[],...flags},none=reason=>({schema,candidate:null,summary:{...summary,reason},...flags});if(!p)return none('No supported uncorrected standard outward wheel stops.');
 if(!original||!prepared||!(meshes instanceof Map)||!eq(start.mount.groundPlaneStuds,original.mount.groundPlaneStuds))throw Error('Exact original and retained source references required.');
 const before=C.validateAssembly(start.placements),after=C.validateAssembly(p.placements);if(!before.ok||!after.ok||before.components.length!==1||after.components.length!==1||!eq(before.mates.map(mateKey).sort(),after.mates.map(mateKey).sort())||!B.verifyRoundTrip(p.placements).unchanged)return none('Nominal axle seats or ordinary native export changed.');
 const ids=new Set(p.changes.map(c=>c.id)),unchanged=start.placements.filter(x=>!ids.has(x.id)),clash=Clash.create(meshes);
 const observed=clash.screen(unchanged,start.placements),corrected=clash.screen(unchanged,p.placements),oldPairs=new Set(observed.nonMatingPositiveSurfaceIntersections.map(x=>x.pair)),expected=p.changes.map(x=>pair(x.id,x.rimId));
 Object.assign(summary,{sourceBefore:observed,sourceClash:corrected,removedRimStopPairs:expected.filter(k=>oldPairs.has(k)),nominalMatesPreserved:true});
 if(!expected.every(k=>oldPairs.has(k))||!corrected.eligible)return none('Source intersection evidence did not establish every proposed correction or another changed-pair crossing remains.');
 const x={...start,placements:p.placements,mount:p.mount,validation:after,bom:C.billOfMaterials(p.placements)},e=E.create(prepared,meshes,start.mount.groundPlaneStuds??0),sourceOK=g=>g.eligible&&g.guardedViews===4&&(!requireForeground||g.foreground?.eligible&&g.foreground.guardedViews===4);
 Object.assign(summary,{exactSource:e.compare(original,x),increment:e.compare(start,x),retainedFeatures:Role.create(original,prepared,meshes).compare(x),priorFeatures:Role.create(start,prepared,meshes).compare(x),nominalExterior:A.protectExterior(original,x,Skin),nominalRegions:Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(x).regions)});
 if(!sourceOK(summary.exactSource)||!sourceOK(summary.increment)||!summary.retainedFeatures.eligible||!summary.priorFeatures.eligible||!summary.nominalExterior||!summary.nominalRegions||!verifyReplacement(start,x,p.changes))return none('Original or intermediate source, visible details or exact replacement identity regressed.');
 progress('Replaying complete provisional assembly after exact outward wheel-stop correction…');const access=await Access.review({id:'source-wheel-stop-'+x.placements.length,placements:x.placements},progress);
 summary.access={status:access.report.status,chapters:access.report.chapters.length,replayed:access.report.status===Access.complete&&access.report.stats.residualParts===0&&!!access.chaptersLdr};
 if(!summary.access.replayed||!eq(access.placements,x.placements))return none('Corrected geometry has no complete exact provisional assembly replay.');
 return {schema,candidate:x,access,summary,...flags};
}
return Object.freeze({schema,propose,verifyReplacement,run});});

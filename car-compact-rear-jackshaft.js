/* Compact single-layer 8-tooth rear jackshaft. Exact paired 5x7 frame
 * geometry retained, four mounting pins per added frame. No load or
 * running-fit claim, not a differential. */
'use strict';
const C=require('./connections'),P=require('./parts'),Mount=require('./car-wheel-mount'),Route=require('./car-nominal-wheel-power-routes'),B=require('./cad-bridge'),Clash=require('./cad-graft-source-clash'),Motion=require('./car-source-gear-pair-motion'),Rotors=require('./car-rear-rotating-source-review');
const E=1e-7,near=(a,b)=>Math.abs(a-b)<E,axisZ=[0,0,1],axisY=[0,1,0],along=[1,0,0],part=(id,p,position,axis=axisZ)=>({id:'compact-rear-jackshaft-'+id,part:p,position,axis:axis.slice(),along:along.slice(),colour_key:'unspecified'}),flags=Object.freeze({physicalFitCertified:false,buildingInstructionsAccepted:false,sourceMotionAccepted:false,runningDriveAccepted:false,steeringAccepted:false,differentialMotionAccepted:false,releaseEligible:false});
function insideStations(layout,add){
 const stations=layout.target?.stations,g=layout.mount?.groundPlaneStuds;
 if(!Array.isArray(stations)||stations.length<2||!Number.isFinite(g)||stations.some((s,i)=>!['top','bottom','planWidth','x'].every(k=>Number.isFinite(s[k]))||(i&&s.x!==stations[i-1].x+1)))return false;
 const interp=x=>{const i=Math.floor(x-stations[0].x+E),a=stations[i],b=stations[Math.min(i+1,stations.length-1)];if(!a||!b||x<a.x-E||x>b.x+E)return null;const t=x-a.x;return {top:a.top+(b.top-a.top)*t+g,bottom:a.bottom+(b.bottom-a.bottom)*t+g,halfWidth:(a.planWidth+(b.planWidth-a.planWidth)*t)/2};};
 return add.every(raw=>{const p=C.place(raw),boxes=p.rod?[p.rod.box]:p.cells.map(c=>c.box);return boxes.every(b=>{
   const xs=[b.min[0],b.max[0],...stations.filter(s=>s.x>b.min[0]&&s.x<b.max[0]).map(s=>s.x)];return xs.every(x=>{const q=interp(x);return !!q&&b.min[1]>=q.bottom-E&&b.max[1]<=q.top+E&&Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))<=q.halfWidth+E;});
 });});
}
function generate(layout){
 const fail=(reason,issues=[])=>({schema:'technic-compact-rear-jackshaft-study-v1',status:'withheld',reason,issues,placements:[],...flags});
 if(layout?.mount?.status!=='nominal-mounted'||layout.mount.mounts.length!==4||!['left','right'].includes(layout.source?.frontEnd)||!Array.isArray(layout.placements))return fail('A valid mounted four-wheel photo chassis is required.');
 const raw=layout.placements,v=C.validateAssembly(raw);if(!v.ok||v.components.length!==1)return fail('Original assembly invalid.');
 if(raw.some(p=>String(p.id).startsWith('compact-rear-jackshaft-')))return fail('Compact jackshaft already present.');
 const prior=Route.inspect(raw);if(prior.nominalBearingSupportedWheels!==4||prior.nominalWheelCoupledPairs||prior.gearPitchPairs.length)return fail('Original wheels must be independent and seated.');
 const by=new Map(raw.map(p=>[p.id,C.place(p)])),original=new Map(raw.map(p=>[p.id,p])),m=layout.mount.mounts,x=layout.source.frontEnd==='left'?Math.max(...m.map(q=>q.centre[0])):Math.min(...m.map(q=>q.centre[0])),rear=m.filter(q=>near(q.centre[0],x)).sort((a,b)=>a.centre[2]-b.centre[2]);
 if(rear.length!==2||rear[0].centre[2]>=0||rear[1].centre[2]<=0||!near(rear[0].centre[2],-rear[1].centre[2])||!near(rear[0].centre[1],rear[1].centre[1]))return fail('Require a symmetric centred rear station.');
 const y=rear[0].centre[1],occupied=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+'/'+m.port)),sides=rear.map((q,i)=>{
   const sign=i?1:-1,mt=v.mates.filter(m=>m.shaft===q.axleId&&m.type==='free-rotation');
   if(mt.length!==2||mt[0].host!==mt[1].host)return null;
   const host=by.get(mt[0].host),f=original.get(mt[0].host);if(!host||f.part!=='64179'||f.axis[1]!==1||f.along[0]!==1||!near(f.position[0],x)||!near(f.position[1],y))return null;
   const bores=mt.map(m=>host.ports.find(p=>p.index===m.port)).sort((a,b)=>Math.abs(a.center[2])-Math.abs(b.center[2]));
   if(!bores.every(p=>p&&p.type==='round'&&near(p.depth,1)&&Math.abs(p.axis[2])===1&&near(p.center[0],x)&&near(p.center[1],y)&&sign*p.center[2]>0))return null;
   const [inner,outer]=bores.map(p=>sign*p.center[2]);if(!near(outer-inner,4)||!near(sign*f.position[2],inner+2))return null;
   const vertical=z=>host.ports.filter(p=>p.type==='round'&&near(p.depth,1)&&Math.abs(p.axis[1])===1&&near(p.center[1],y)&&near(p.center[2],sign*z)).sort((a,b)=>a.center[0]-b.center[0]);
   const lower=vertical(inner),upper=vertical(outer);if(lower.length!==4||upper.length!==4||lower.some(p=>occupied.has(f.id+'/'+p.index)))return null;
   return {sign,host:f.id,frame:f,bores,inner,outer,lower,upper};
 });
 if(sides.some(s=>!s)||!near(sides[0].inner,sides[1].inner)||!near(sides[0].outer,sides[1].outer))return fail('Paired 5x7 frames with four free inboard vertical mounts and four-stud bearing span are required.');
 const {inner,outer}=sides[0],jY=y+1,g=inner+2,stock=P.catalog.find(p=>p.kind==='axle'&&near(p.length,2*outer+2)),tooth={wheelPhaseDegrees:0,jackshaftPhaseDegrees:22.5,periodDegrees:45,meshesUsingIdenticalPhase:2,cardinalExportDoesNotEncodePhase:true,sourcePhaseNotYetVerified:true};
 if(!stock||!tooth)return fail('No exact retained native shaft or common nominal tooth phase.');
 const add=[part('shaft',stock.id,[x,jY,0])],expected=[];
 for(const s of sides){
   const sign=s.sign,upper=part('upper-frame-'+sign,'64179',[x,jY,s.frame.position[2]],axisY);
   add.push(upper);
   for(const [i,p] of s.lower.entries()){const q=part('lower-pin-'+sign+'-'+i,'2780',[p.center[0],y+.5,p.center[2]],axisY);add.push(q);expected.push({pin:q.id,hosts:[s.host,upper.id]});}
   add.push(part('wheel-gear-'+sign,'10928',[x,y,sign*g]),part('jack-gear-'+sign,'10928',[x,jY,sign*g]),part('outer-stop-'+sign,'4265c',[x,jY,sign*(inner-.8)]));
   for(const z of [g-.8,g+.8])add.push(part('wheel-spacer-'+sign+'-'+z,'4265c',[x,y,sign*z]),part('jack-spacer-'+sign+'-'+z,'4265c',[x,jY,sign*z]));
 }
 if(!insideStations(layout,add))return fail('Elevated parts do not fit the conservative photo station envelope.');
 if(!Mount.screenCladding(layout,add).ok)return fail('Elevated parts intersect reserved static tyre envelope.');
 const placements=[...raw,...add],q=C.validateAssembly(placements);
 if(!q.ok||q.components.length!==1)return fail('Raised native frame or gear geometry failed validation.',q.issues);
 if(!v.mates.every(m=>q.mates.some(a=>JSON.stringify(a)===JSON.stringify(m))))return fail('Original wheel or structure mate changed.');
 if(!expected.every(e=>{const a=q.mates.filter(m=>m.shaft===e.pin&&m.type==='pin-joint');return a.length===2&&e.hosts.every(id=>a.some(m=>m.host===id));}))return fail('An exact separated frame mounting pin was not seated.');
 const shaft=q.mates.filter(m=>m.shaft==='compact-rear-jackshaft-shaft'&&m.type==='free-rotation'),mapped=new Map(placements.map(p=>[p.id,C.place(p)]));
 if(shaft.length!==4||!sides.every(s=>[inner,outer].every(z=>shaft.some(m=>m.host==='compact-rear-jackshaft-upper-frame-'+s.sign&&near(mapped.get(m.host).ports.find(p=>p.index===m.port).center[2],s.sign*z)))))return fail('Four exact upper bearings required.');
 const review=Route.inspect(placements),pair=review.wheelPairs.find(p=>p.wheels.every(id=>rear.some(m=>m.rimId===id)));
 if(review.nominalBearingSupportedWheels!==4||review.nominalWheelCoupledPairs!==1||!pair?.route||pair.route.gearPairs.length!==2||!near(pair.route.nominalParallelAxisRatio,1)||pair.route.inconsistentPitchCycle)return fail('Original four mounts and unique two-mesh rear route not verified.');
 return {schema:'technic-compact-rear-jackshaft-study-v1',status:'nominal-coupled-rear-study',scope:'Compact, rigid same-rate rear-wheel coupling only; not a differential, no physical or running acceptance.',originalParts:raw.length,addedParts:add.length,placements,additions:add,validation:q,bom:C.billOfMaterials(placements),rearWheelIds:rear.map(m=>m.rimId),bearingCentres:shaft.map(m=>mapped.get(m.host).ports.find(p=>p.index===m.port).center),gearStations:[-g,g],jackshaft:{part:stock.id,centre:[x,jY,0],shaftLengthStuds:stock.length},frameSeatPins:expected,photoStationEnvelopeScreened:true,powerRoute:pair.route,phaseModel:tooth,review,...flags};
}
function refine(base,study,meshes){
 const reject=(reason,evidence={})=>({schema:'technic-compact-rear-jackshaft-study-v1',status:'withheld',reason,placements:[],...evidence,...flags});
 if(study?.schema!=='technic-compact-rear-jackshaft-study-v1'||study.status!=='nominal-coupled-rear-study'||!base?.placements?.every((p,i)=>JSON.stringify(p)===JSON.stringify(study.placements[i]))||JSON.stringify(study.additions)!==JSON.stringify(study.placements.slice(base.placements.length)))return reject('Exact append-only compact study required.');
 const v=C.validateAssembly(study.placements);if(!v.ok||v.components.length!==1||!B.audit(study.placements).complete||!B.verifyRoundTrip(study.placements).unchanged)return reject('Exact nominal source interchange missing.');
 const clash=Clash.create(meshes).screen(base.placements,study.placements);if(!clash.eligible)return reject('New non-mating source surface intersection',{clash});
 const gearMotion=Motion.auditCandidate(study,meshes.get('10928'));if(!gearMotion.eligible)return reject('Continuous exact 8-tooth source mesh phase not established',{gearMotion});
 const rotorSweep=Rotors.audit(study,meshes);if(!rotorSweep.eligible||rotorSweep.added.axialBoundaryPairs!==0)return reject('Unresolved added nonmating rotating source obstruction or face contact',{rotorSweep});
 return {...study,sourceCorrection:{clash,gearMotion,rotorSweep,nominalAxialPlayUnresolved:true,sourceMatedContactMotionUnresolved:true,staticNonMatingSourceScreened:true},...flags};
}
module.exports=Object.freeze({generate,refine,flags,insideStations});

/* Raised two-frame rear jackshaft fallback. Uses only exact paired 5x7
 * wheel frame geometry, existing free vertical ports and two native stacked
 * layers. All original mounts and mates retained; not a differential. */
'use strict';
const C=require('./connections'),P=require('./parts'),Mount=require('./car-wheel-mount'),Route=require('./car-nominal-wheel-power-routes'),Tooth=require('./gear-profile');
const E=1e-7,near=(a,b)=>Math.abs(a-b)<E,axisZ=[0,0,1],axisY=[0,1,0],along=[1,0,0],part=(id,p,position,axis=axisZ)=>({id:'raised-rear-jackshaft-'+id,part:p,position,axis:axis.slice(),along:along.slice(),colour_key:'unspecified'}),flags=Object.freeze({physicalFitCertified:false,buildingInstructionsAccepted:false,sourceMotionAccepted:false,runningDriveAccepted:false,steeringAccepted:false,differentialMotionAccepted:false,releaseEligible:false});
function insideStations(layout,add){
 const stations=layout.target?.stations,g=layout.mount?.groundPlaneStuds;
 if(!Array.isArray(stations)||stations.length<2||!Number.isFinite(g)||stations.some((s,i)=>!['top','bottom','planWidth','x'].every(k=>Number.isFinite(s[k]))||(i&&s.x!==stations[i-1].x+1)))return false;
 const interp=x=>{const i=Math.floor(x-stations[0].x+E),a=stations[i],b=stations[Math.min(i+1,stations.length-1)];if(!a||!b||x<a.x-E||x>b.x+E)return null;const t=x-a.x;return {top:a.top+(b.top-a.top)*t+g,bottom:a.bottom+(b.bottom-a.bottom)*t+g,halfWidth:(a.planWidth+(b.planWidth-a.planWidth)*t)/2};};
 return add.every(raw=>{const p=C.place(raw),boxes=p.rod?[p.rod.box]:p.cells.map(c=>c.box);return boxes.every(b=>{
   const xs=[b.min[0],b.max[0],...stations.filter(s=>s.x>b.min[0]&&s.x<b.max[0]).map(s=>s.x)];return xs.every(x=>{const q=interp(x);return !!q&&b.min[1]>=q.bottom-E&&b.max[1]<=q.top+E&&Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))<=q.halfWidth+E;});
 });});
}
let phaseMemo;
function phase(){if(phaseMemo)return phaseMemo;const gear=P.byId['4019'],period=360/gear.teeth;for(let i=0;i<16;i++){const jack=period*i/16,t=Tooth.stageTrial(gear,gear,[[0,0],[0,2]],0,jack,1,-1,{frames:49,spanDegrees:period});if(!t.overlapFrames)return phaseMemo={wheelPhaseDegrees:0,jackshaftPhaseDegrees:jack,periodDegrees:period,perMeshTrial:t,meshesUsingIdenticalPhase:2,cardinalExportDoesNotEncodePhase:true,sampledNominalToothProfilesOnly:true};}return null;}
function generate(layout){
 const fail=(reason,issues=[])=>({schema:'technic-raised-rear-jackshaft-study-v1',status:'withheld',reason,issues,placements:[],...flags});
 if(layout?.mount?.status!=='nominal-mounted'||layout.mount.mounts.length!==4||!['left','right'].includes(layout.source?.frontEnd)||!Array.isArray(layout.placements))return fail('A valid mounted four-wheel photo chassis is required.');
 const raw=layout.placements,v=C.validateAssembly(raw);if(!v.ok||v.components.length!==1)return fail('Original assembly invalid.');
 if(raw.some(p=>String(p.id).startsWith('raised-rear-jackshaft-')))return fail('Raised jackshaft already present.');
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
 const {inner,outer}=sides[0],jY=y+2,g=inner+2,stock=P.catalog.find(p=>p.kind==='axle'&&near(p.length,2*outer+2)),tooth=phase();
 if(!stock||!tooth)return fail('No exact retained native shaft or common nominal tooth phase.');
 const add=[part('shaft',stock.id,[x,jY,0])],expected=[];
 for(const s of sides){
   const sign=s.sign,middle=part('middle-frame-'+sign,'64179',[x,y+1,s.frame.position[2]],axisY),upper=part('upper-frame-'+sign,'64179',[x,jY,s.frame.position[2]],axisY);
   add.push(middle,upper);
   for(const [i,p] of s.lower.entries()){const q=part('lower-pin-'+sign+'-'+i,'2780',[p.center[0],y+.5,p.center[2]],axisY);add.push(q);expected.push({pin:q.id,hosts:[s.host,middle.id]});}
   for(const [i,p] of s.upper.entries()){const q=part('upper-pin-'+sign+'-'+i,'2780',[p.center[0],y+1.5,p.center[2]],axisY);add.push(q);expected.push({pin:q.id,hosts:[middle.id,upper.id]});}
   add.push(part('wheel-gear-'+sign,'4019',[x,y,sign*g]),part('jack-gear-'+sign,'4019',[x,jY,sign*g]),part('outer-stop-'+sign,'4265c',[x,jY,sign*(outer+.75)]));
   for(const z of [g-1,g+1])add.push(part('wheel-spacer-'+sign+'-'+z,'3713',[x,y,sign*z]),part('jack-spacer-'+sign+'-'+z,'3713',[x,jY,sign*z]));
 }
 if(!insideStations(layout,add))return fail('Elevated parts do not fit the conservative photo station envelope.');
 if(!Mount.screenCladding(layout,add).ok)return fail('Elevated parts intersect reserved static tyre envelope.');
 const placements=[...raw,...add],q=C.validateAssembly(placements);
 if(!q.ok||q.components.length!==1)return fail('Raised native frame or gear geometry failed validation.',q.issues);
 if(!v.mates.every(m=>q.mates.some(a=>JSON.stringify(a)===JSON.stringify(m))))return fail('Original wheel or structure mate changed.');
 if(!expected.every(e=>{const a=q.mates.filter(m=>m.shaft===e.pin&&m.type==='pin-joint');return a.length===2&&e.hosts.every(id=>a.some(m=>m.host===id));}))return fail('An exact separated frame mounting pin was not seated.');
 const shaft=q.mates.filter(m=>m.shaft==='raised-rear-jackshaft-shaft'&&m.type==='free-rotation'),mapped=new Map(placements.map(p=>[p.id,C.place(p)]));
 if(shaft.length!==4||!sides.every(s=>[inner,outer].every(z=>shaft.some(m=>m.host==='raised-rear-jackshaft-upper-frame-'+s.sign&&near(mapped.get(m.host).ports.find(p=>p.index===m.port).center[2],s.sign*z)))))return fail('Four exact upper bearings required.');
 const review=Route.inspect(placements),pair=review.wheelPairs.find(p=>p.wheels.every(id=>rear.some(m=>m.rimId===id)));
 if(review.nominalBearingSupportedWheels!==4||review.nominalWheelCoupledPairs!==1||!pair?.route||pair.route.gearPairs.length!==2||!near(pair.route.nominalParallelAxisRatio,1)||pair.route.inconsistentPitchCycle)return fail('Original four mounts and unique two-mesh rear route not verified.');
 return {schema:'technic-raised-rear-jackshaft-study-v1',status:'nominal-coupled-rear-study',scope:'Raised, rigid same-rate rear-wheel coupling only; not a differential, no physical or running acceptance.',originalParts:raw.length,addedParts:add.length,placements,additions:add,validation:q,bom:C.billOfMaterials(placements),rearWheelIds:rear.map(m=>m.rimId),bearingCentres:shaft.map(m=>mapped.get(m.host).ports.find(p=>p.index===m.port).center),gearStations:[-g,g],jackshaft:{part:stock.id,centre:[x,jY,0],shaftLengthStuds:stock.length},frameSeatPins:expected,photoStationEnvelopeScreened:true,powerRoute:pair.route,phaseModel:tooth,review,...flags};
}
module.exports=Object.freeze({generate,flags,insideStations});

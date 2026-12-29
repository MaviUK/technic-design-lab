/* Native two-mesh rear jackshaft research. Use only existing paired frame
 * bearings and exposed keyed axle ends; append-only, no invented parts,
 * no source phase/running/differential/physical or instruction acceptance.
 * Equal-rate rigid rear coupling is a first step, not a differential. */
'use strict';
const C=require('./connections'),P=require('./parts'),Mount=require('./car-wheel-mount'),Review=require('./car-nominal-wheel-power-routes'),Tooth=require('./gear-profile');
const E=1e-7,axis=[0,0,1],along=[1,0,0],rawPart=(id,part,position)=>({id:'rear-jackshaft-'+id,part,position,axis:axis.slice(),along:along.slice(),colour_key:'unspecified'}),near=(a,b)=>Math.abs(a-b)<E,round=x=>Math.round(x*1000)/1000||0;
const flags=Object.freeze({physicalFitCertified:false,buildingInstructionsAccepted:false,sourceMotionAccepted:false,runningDriveAccepted:false,steeringAccepted:false,differentialMotionAccepted:false,releaseEligible:false});
function fill(from,to,x,y,prefix){
 const n=Math.round((to-from)*2);if(n<0||!near(n/2,to-from))return null;
 const p=[];for(let i=0;i<n;){const len=n-i>=2?1:.5;p.push(rawPart(prefix+'-'+i,len===1?'3713':'4265c',[x,y,round(from+i*.5+len/2)]));i+=2*len;}return p;
}
const phaseCache=new Map();
function phase(dx){
 if(phaseCache.has(dx))return phaseCache.get(dx);
 const gear=P.byId['4019'],period=360/gear.teeth;let found=null;
 for(let i=0;i<16;i++){const jack=period*i/16,trial=Tooth.stageTrial(gear,gear,[[0,0],[dx,0]],0,jack,1,-1,{frames:49,spanDegrees:period});if(!trial.overlapFrames){found={wheelPhaseDegrees:0,jackshaftPhaseDegrees:jack,periodDegrees:period,perMeshTrial:trial,meshesUsingIdenticalPhase:2,cardinalExportDoesNotEncodePhase:true,sampledNominalToothProfilesOnly:true};break;}}
 phaseCache.set(dx,found);return found;
}
function generate(layout){
 const unavailable=(reason,attempts=0,failures={})=>({schema:'technic-native-rear-jackshaft-study-v1',status:'withheld',reason,attempts,failures,placements:[],...flags});
 if(layout?.mount?.status!=='nominal-mounted'||layout.mount.mounts.length!==4||!['left','right'].includes(layout.source?.frontEnd)||!Array.isArray(layout.placements))return unavailable('A complete native mounted four-wheel photo chassis is required.');
 const raw=layout.placements,v=C.validateAssembly(raw);if(!v.ok||v.components.length!==1)return unavailable('Original placements did not revalidate.');
 if(raw.some(p=>String(p.id).startsWith('rear-jackshaft-')))return unavailable('Rear jackshaft already present.');
 const prior=Review.inspect(raw);if(prior.nominalBearingSupportedWheels!==4||prior.nominalWheelCoupledPairs!==0||prior.gearPitchPairs.length!==0)return unavailable('Require an unmodified four independent wheel baseline.');
 const by=new Map(raw.map(p=>[p.id,C.place(p)])),mounts=layout.mount.mounts.slice(),rearX=layout.source.frontEnd==='left'?Math.max(...mounts.map(m=>m.centre[0])):Math.min(...mounts.map(m=>m.centre[0])),rear=mounts.filter(m=>near(m.centre[0],rearX)).sort((a,b)=>a.centre[2]-b.centre[2]);
 if(rear.length!==2||rear[0].centre[2]>=0||rear[1].centre[2]<=0||!near(rear[0].centre[1],rear[1].centre[1])||!near(rear[0].centre[2],-rear[1].centre[2]))return unavailable('Require a centred paired rear wheel station.');
 const y=rear[0].centre[1],sides=rear.map((m,i)=>{
   const sign=i?1:-1,shaft=by.get(m.axleId),stop=by.get('mount-inboard-stop-'+m.id);
   if(!shaft?.rod||shaft.rod.kind!=='axle'||!stop||stop.def.id!=='4265c'||!near(Math.abs(shaft.rod.axis[2]),1)||!near(shaft.position[0],rearX)||!near(shaft.position[1],y))return null;
   const mates=v.mates.filter(q=>q.shaft===m.axleId),bearing=mates.filter(q=>q.type==='free-rotation').map(q=>({host:q.host,port:by.get(q.host).ports.find(p=>p.index===q.port)})).sort((a,b)=>Math.abs(a.port.center[2])-Math.abs(b.port.center[2]))[0];
   if(!bearing||!bearing.port||bearing.port.type!=='round'||!near(bearing.port.depth,1)||!near(Math.abs(bearing.port.axis[2]),1)||!mates.some(q=>q.type==='keyed'&&q.host===stop.id)||!near(stop.position[0],rearX)||!near(stop.position[1],y))return null;
   const tip=sign*shaft.rod.center[2]-shaft.rod.length/2,stopLo=sign*stop.position[2]-.25,b=sign*bearing.port.center[2];
   if(tip<-E||stopLo<=tip||!near(stopLo,b-1)||b<=0)return null;
   return {sign,shaft:m.axleId,tip,stopLo,b,host:bearing.host};
 });
 if(sides.some(s=>!s)||!near(sides[0].tip,sides[1].tip)||!near(sides[0].stopLo,sides[1].stopLo)||!near(sides[0].b,sides[1].b))return unavailable('Require matching exposed inboard shaft/stop spans and bearing positions.');
 const b=sides[0].b,lo=sides[0].tip,hi=sides[0].stopLo,occupied=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+'/'+m.port)),jack=P.catalog.filter(p=>p.kind==='axle'&&near(p.length,2*b+2))[0];
 if(!jack)return unavailable('No exact native jackshaft with room for two outside half bushes.');
 let attempts=0;const failures={};
 for(const dx of [-2,2]){
   const tooth=phase(dx);if(!tooth)continue;const x=rearX+dx,ports=sides.map(s=>by.get(s.host).ports.filter(q=>q.type==='round'&&near(q.depth,1)&&near(Math.abs(q.axis[2]),1)&&near(q.center[0],x)&&near(q.center[1],y)&&near(q.center[2],s.sign*b)&&!occupied.has(s.host+'/'+q.index)));
   if(ports.some(p=>p.length!==1))continue;
   for(let g=Math.ceil(Math.max(1,lo+1)*2-E)/2;g<=hi-.5+E;g+=.5){
     const middle=fill(-g+.5,g-.5,x,y,'centre-spacer'),negative=fill(-b+.5,-g-.5,x,y,'gap-negative'),positive=fill(g+.5,b-.5,x,y,'gap-positive');if(!middle||!negative||!positive)continue;
     const add=[rawPart('shaft',jack.id,[x,y,0]),...middle,...negative,...positive];
     for(const s of [-1,1]){
       const f=s===1?fill(g+.5,hi,rearX,y,'wheel-gap-positive'):fill(-hi,-g-.5,rearX,y,'wheel-gap-negative');if(!f)throw Error('Expected half-grid inboard gap');
       add.push(rawPart('wheel-gear-'+s,'4019',[rearX,y,s*g]),rawPart('jack-gear-'+s,'4019',[x,y,s*g]),rawPart('wheel-inner-stop-'+s,'4265c',[rearX,y,s*(g-.75)]),rawPart('jack-outer-stop-'+s,'4265c',[x,y,s*(b+.75)]),...f);
     }
     attempts++;
     if(!Mount.screenCladding(layout,add).ok){failures.wheelReservation=(failures.wheelReservation||0)+1;continue;}
     const all=[...raw,...add],q=C.validateAssembly(all);
     if(!q.ok||q.components.length!==1){for(const c of new Set(q.issues.map(i=>i.code)))failures[c]=(failures[c]||0)+1;continue;}
     if(!v.mates.every(m=>q.mates.some(a=>JSON.stringify(a)===JSON.stringify(m)))){failures.originalMate=(failures.originalMate||0)+1;continue;}
     const exact=q.mates.filter(m=>m.shaft==='rear-jackshaft-shaft'&&m.type==='free-rotation');
     if(exact.length!==2||!sides.every((s,i)=>exact.some(m=>m.host===s.host&&m.port===ports[i][0].index))){failures.bearings=(failures.bearings||0)+1;continue;}
     const review=Review.inspect(all),pair=review.wheelPairs.find(p=>p.wheels.every(id=>rear.some(m=>m.rimId===id)));
     if(review.nominalBearingSupportedWheels!==4||review.nominalWheelCoupledPairs!==1||!pair?.route||pair.route.gearPairs.length!==2||!near(pair.route.nominalParallelAxisRatio,1)||pair.route.inconsistentPitchCycle){failures.powerRoute=(failures.powerRoute||0)+1;continue;}
     return {schema:'technic-native-rear-jackshaft-study-v1',status:'nominal-coupled-rear-study',scope:'Equal-rate rigid rear-wheel coupling only. No differential, torque, motion, physical tolerance or build instruction acceptance.',attempts,failures,originalParts:raw.length,addedParts:add.length,placements:all,additions:add,validation:q,bom:C.billOfMaterials(all),rearWheelIds:rear.map(m=>m.rimId),bearingCentres:ports.map(p=>p[0].center.slice()),gearStations:[-g,g],jackshaft:{part:jack.id,centre:[x,y,0],shaftLengthStuds:jack.length},powerRoute:pair.route,phaseModel:tooth,review,...flags};
   }
 }
 return unavailable('No complete append-only two-mesh route within the existing inboard shaft and free frame bearings.',attempts,failures);
}
module.exports=Object.freeze({generate,flags});

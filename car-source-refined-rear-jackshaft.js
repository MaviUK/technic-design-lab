/* Source-screened adaptations of the existing, append-only two-mesh
 * rear-wheel research. Do not waive an actual source surface intersection;
 * exact prior chassis retained. Face contacts and axial play still open. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),P=require('./parts'),Mount=require('./car-wheel-mount'),Raised=require('./car-raised-rear-jackshaft'),Clash=require('./cad-graft-source-clash'),Route=require('./car-nominal-wheel-power-routes'),Motion=require('./car-source-gear-pair-motion'),Rotors=require('./car-rear-rotating-source-review');
const E=1e-7,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags=Object.freeze({physicalFitCertified:false,buildingInstructionsAccepted:false,sourceMotionAccepted:false,runningDriveAccepted:false,steeringAccepted:false,differentialMotionAccepted:false,releaseEligible:false});
function refine(base,study,meshes){
 const fail=(reason,evidence={})=>({schema:'technic-source-refined-rear-jackshaft-v1',status:'withheld',reason,...evidence,placements:[],...flags});
 if(!['technic-native-rear-jackshaft-study-v1','technic-raised-rear-jackshaft-study-v1'].includes(study?.schema)||study.status!=='nominal-coupled-rear-study'||!Array.isArray(base?.placements)||!Array.isArray(study.placements)||!base.placements.every((p,i)=>same(p,study.placements[i]))||!same(study.additions,study.placements.slice(base.placements.length)))return fail('Require original exact append-only nominal study.');
 const raised=study.schema==='technic-raised-rear-jackshaft-study-v1',original=base.placements,nominal=C.validateAssembly(original),before=C.validateAssembly(study.placements);
 if(!nominal.ok||!before.ok||nominal.components.length!==1||before.components.length!==1)return fail('Original and nominal candidate must revalidate.');
 const source=Clash.create(meshes),unrepaired=source.screen(original,study.placements),raw=study.additions;let add,shaft={...study.jackshaft},changed=[];
 if(raised){
   const g=Math.abs(study.gearStations[1]);add=raw.map(p=>{
     if(p.id.startsWith('raised-rear-jackshaft-outer-stop-')){changed.push(p.id);return {...p,position:[p.position[0],p.position[1],Math.sign(p.position[2])*(g-2-.8)]};}
     if(!p.id.startsWith('raised-rear-jackshaft-')||!p.id.includes('-spacer-'))return p;
     if(p.part!=='3713'||![g-1,g+1].includes(Math.abs(p.position[2])))throw Error('Unexpected original full spacer.');
     const sign=Math.sign(p.position[2]),z=Math.abs(p.position[2]);changed.push(p.id);return {...p,part:'4265c',position:[p.position[0],p.position[1],sign*(z+(z<g?.25:-.25))]};
   });if(changed.length!==10)return fail('Eight source-adjusted half collars and two inboard shaft retainers required.',{unrepaired});
 }else{
   const stock=P.catalog.find(p=>p.kind==='axle'&&Math.abs(p.length-(study.jackshaft.shaftLengthStuds+1))<E);
   if(!stock)return fail('No exact 1L longer native shaft available for the outside source stop clearance.',{unrepaired});
   add=raw.map(p=>{if(p.id==='rear-jackshaft-shaft'){changed.push(p.id);return {...p,part:stock.id};}if(p.id.startsWith('rear-jackshaft-jack-outer-stop-')){changed.push(p.id);return {...p,position:[p.position[0],p.position[1],Math.round((p.position[2]+Math.sign(p.position[2])*.05)*100)/100]};}return p;});shaft={...shaft,part:stock.id,shaftLengthStuds:stock.length};if(changed.length!==3)return fail('Exact longer shaft and two adjusted outside stops required.',{unrepaired});
 }
 const all=[...original,...add],v=C.validateAssembly(all);
 if(!v.ok||v.components.length!==1||!nominal.mates.every(m=>v.mates.some(a=>same(a,m)))||!before.mates.every(m=>v.mates.some(a=>same(a,m)))||!Mount.screenCladding(base,add).ok||!Raised.insideStations(base,add)||!B.audit(all).complete||!B.verifyRoundTrip(all).unchanged)return fail('Source collar change regressed native mates, station envelope, or exact native interchange.',{unrepaired,issues:v.issues});
 const cl=source.screen(original,all);if(!cl.eligible)return fail('Source-adjusted candidate still has new non-mating positive source intersections.',{unrepaired,clash:cl});
 const review=Route.inspect(all);if(review.nominalWheelCoupledPairs!==1||review.nominalBearingSupportedWheels!==4||review.gearPitchPairs.length!==2)return fail('Source adjustment broke the nominal wheel power route.',{unrepaired,clash:cl});
 const candidate={...study,placements:all,additions:add,validation:v,bom:C.billOfMaterials(all),jackshaft:shaft,review};
 const gearMotion=Motion.auditCandidate(candidate,meshes.get('4019'));if(!gearMotion.eligible)return fail('Source gear pair counter-rotation not proven.',{unrepaired,clash:cl,gearMotion});
 const rotorSweep=Rotors.audit(candidate,meshes);if(!rotorSweep.eligible)return fail('Relative rear rotor source sweep has an unresolved new positive or unmodelled pair.',{unrepaired,clash:cl,rotorSweep});
 return {...candidate,schema:'technic-source-refined-rear-jackshaft-v1',sourceArchitecture:raised?'raised':'low',status:'nominal-coupled-rear-study',sourceCorrection:{changedIds:changed,unrepaired,clash:cl,gearMotion,rotorSweep,nominalAxialPlayUnresolved:true,sourceBoundaryContactsUnresolved:true,sourceMatedContactMotionUnresolved:true,staticNonMatingSourceScreened:true},...flags};
}
module.exports=Object.freeze({refine,flags});

/* Original coaxial geared-carrier study. The wheel is driven through a
 * constant-centre equal spur pair while the carrier pivots around the input.
 * Neutral nominal occupancy and continuous rigid-carrier clearance only.
 * Not a sprung, differentially driven, source-clearanced or load-tested axle. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./connections'):root.TechnicConnections,
 typeof module==='object'&&module.exports?require('./parts'):root.TechnicParts,
 typeof module==='object'&&module.exports?require('./car-suspension-motion'):root.TechnicSuspensionMotion,
 typeof module==='object'&&module.exports?require('./gear-profile'):root.TechnicToothProfile,
 typeof module==='object'&&module.exports?require('./cad-bridge'):root.TechnicCadBridge);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.TechnicGearedSwing=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,P,M,T,B){
 'use strict';
 const X=[1,0,0], Z=[0,0,1],round=n=>Math.round(n*1e6)/1e6||0;
 function placements(){
   const raw=[],mk=(id,part,x,y,z)=>raw.push({id,part,position:[x,y,z],axis:[...Z],along:[...X],colour_key:'unspecified'});
   for(const z of [0,1])mk('fixed-'+z,'64179',1,2,z);
   for(const x of [-2,4])mk('fixed-pin-'+x,'2780',x,4,.5);
   for(const z of [3.5,7.5])mk('carrier-'+z,'64179',1,2,z);
   for(const z of [4.5,5.5,6.5])mk('carrier-bridge-'+z,'32524',-2,4,z);
   for(const [i,z] of [4,5,6,7].entries())for(const x of i%2?[0,4]:[-2,2])mk('carrier-pin-'+z+'-'+x,'2780',x,4,z);
   mk('input','23948',0,0,3.5);mk('output','23948',2,0,7.5);
   mk('input-gear','4019',0,0,5.5);mk('output-gear','4019',2,0,5.5);
   for(const [i,z] of [-.8,1.8,2.7,4.7,6.3,8.3].entries())mk('input-stop-'+i,'4265c',0,0,z);
   for(const [i,z] of [2.7,4.7,6.3,8.3,12.7].entries())mk('output-stop-'+i,'4265c',2,0,z);
   mk('wheel-spacer','4265c',2,0,10.1);
   mk('wheel-rim','44772',2,0,11.25);mk('wheel-tyre','2997',2,0,11.25);
   return raw;
 }
 // Input rotation in world coordinates minus carrier angle is the relative
 // input rotation. Equal external gears reverse that relative rotation.
 function rotation(inputDegrees,carrierDegrees){
   if(![inputDegrees,carrierDegrees].every(Number.isFinite))throw Error('Finite angles required.');
   return {inputRelativeDegrees:inputDegrees-carrierDegrees,outputRelativeDegrees:11.25-inputDegrees+carrierDegrees,outputWorldDegrees:11.25-inputDegrees+2*carrierDegrees};
 }
 function screen(raw,limit=20){
   const find=id=>raw.find(p=>p.id===id);
   const fail=reason=>({status:'withheld',reason,physicalFitCertified:false});
   // This screen covers this exact design recipe, not arbitrary edited modules.
   const expected=placements();
   if(raw.length!==expected.length||expected.some(p=>{const q=find(p.id);return !q||q.part!==p.part||['position','axis','along'].some(k=>p[k].some((n,i)=>n!==q[k]?.[i]));}))return fail('Placement recipe changed; regenerate rather than reusing the motion proof.');
   const v=C.validateAssembly(raw);
   if(!v.ok||v.components.length!==1)return fail('Neutral connected assembly not retained.');
   if(!B.audit(raw).complete)return fail('Unmapped native component.');
   const pivot=find('input')?.position,wheel=find('output')?.position;
   if(!pivot||!wheel||Math.abs(pivot[0]+2-wheel[0])>1e-8||pivot[1]!==wheel[1])return fail('Missing fixed 2L gear-centre relationship.');
   // The pivot gear and rotating collars have axisymmetric conservative
   // occupancy about the same fixed input axis. The fixed shaft itself is
   // kept stationary for clearance and only exact detected bore mates exempt.
   const fixed=id=>id.startsWith('fixed-')||['input','input-stop-0','input-stop-1'].includes(id);
   const groups=Object.fromEntries(raw.filter(p=>!fixed(p.id)).map(p=>[p.id,'carrier']));
   const joints=v.mates.filter(m=>m.shaft==='input'&&groups[m.host]&&['free-rotation','keyed'].includes(m.type));
   const bearing=(shaft,host)=>v.mates.some(m=>m.shaft===shaft&&m.host===host&&m.type==='free-rotation');
   if(!['fixed-0','fixed-1','carrier-3.5','carrier-7.5'].every(id=>bearing('input',id))||!['carrier-3.5','carrier-7.5'].every(id=>bearing('output',id)))return fail('Required coaxial independent bearings missing.');
   if(!v.mates.some(m=>m.type==='gear-pitch'&&[m.shaft,m.host].includes('input-gear')&&[m.shaft,m.host].includes('output-gear')))return fail('Gear pitch mate absent.');
   const kin={groups,pivots:{carrier:[pivot[0],pivot[1],0]},wheelCentres:{carrier:find('wheel-rim').position},joints};
   const motion=M.sweepSingle(raw,kin,[],limit),range=motion.sides.carrier;
   if(!motion.ok||range.minDegrees!==-limit||range.maxDegrees!==limit)return {...fail('Continuous rigid carrier interval blocked.'),range};
   const gear=P.byId['4019'],phase=T.stageTrial(gear,gear,[[0,0],[2,0]],0,11.25,1,-1,{frames:97,spanDegrees:45});
   if(phase.overlapFrames)return {...fail('Nominal sampled tooth profile overlap.'),phase};
   const radial=C.place(find('wheel-tyre')).def.radius;
   const extent=raw.flatMap(p=>{const q=C.place(p);return q.rod?[q.rod.box]:q.cells.map(c=>c.box);});
   const zmin=Math.min(...extent.map(b=>b.min[2])),zmax=Math.max(...extent.map(b=>b.max[2]));
   return {status:'nominal-coaxial-geared-carrier',partCount:raw.length,range,phase,
     wheelCentreTravelStuds:round(2*Math.sin(limit*Math.PI/180)),wheelRadiusStuds:radial,
     lateralExtentStuds:round(zmax-zmin),minimumDisjointMirroredWidthStuds:round(2*(zmax-zmin)),outerWheelFaceFromInboardPivotBearingStuds:round(zmax),
     fixedBearings:2,carrierBearings:2,wheelBearings:2,physicalFitCertified:false,
     sourceRigidSweepCertified:false,independentAxialFloatCertified:false,
     springInstalled:false,differentialInstalled:false,completeVehicleInstalled:false,
     limitations:['Nominal occupied geometry, not sourced running-clearance evidence.','No physical load, axle friction, gear backlash, tooth phasing, axial float or assembly access certification.','No damper, differential, full vehicle attachment or independent matched wheel pair.']};
 }
 function assessTarget(summary,target){
   const width=target?.dimensions?.widthStuds;if(!Number.isFinite(width)||width<=0||summary?.status!=='nominal-coaxial-geared-carrier')return {status:'unavailable',physicalFitCertified:false};
   const margin=round(width-summary.minimumDisjointMirroredWidthStuds);
   return {status:margin<0?'withheld-width':'width-only-not-integrated',targetWidthStuds:width,minimumDisjointMirroredWidthStuds:summary.minimumDisjointMirroredWidthStuds,marginStuds:margin,physicalFitCertified:false};
 }
 function generate({limit=20}={}){
   const raw=placements(),summary=screen(raw,limit);
   return {schema:'technic-geared-swing-carrier-v1',summary,placements:summary.status==='nominal-coaxial-geared-carrier'?raw:[],physicalFitCertified:false};
 }
 return Object.freeze({generate,screen,rotation,assessTarget});
});

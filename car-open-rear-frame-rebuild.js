'use strict';
// Original rear mount rebuild: rotate 5x7 frames 90deg in the chassis plane,
// preserve the inner wheel bores, transfer the outer bearing two studs out,
// and remove the original bearing-overlap spacer and adjacent inboard collar; all remaining wheel retention mates must be retained.
const C=require('./connections'),B=require('./cad-bridge'),Mount=require('./car-wheel-mount');
const flags={physicalFitCertified:false,runningDriveAccepted:false,loadedMotionCertified:false,sourceClearanceCertified:false,releaseEligible:false};
const copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),raw=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
function rebuild(layout,shaft){
 const base=layout.placements,v0=C.validateAssembly(base),[x,y,z]=shaft.position,oldFrames=base.filter(p=>p.part==='64179'&&p.id.startsWith('mount-frame-')&&p.position[0]===x&&p.position[1]===y&&same(p.axis,[0,1,0])&&same(p.along,[1,0,0]));
 const fail=(reason,extra={})=>({accepted:false,reason,...extra,...flags});
 if(z!==0||shaft.part!=='50450'||!v0.ok||oldFrames.length!==2||!oldFrames.every(p=>Math.abs(p.position[2])===Math.abs(oldFrames[0].position[2])))return fail('Expected paired stock wheel frames with exact central 32L output axle.');
 const remove=new Set(),add=[],bearingPositions=[],changedFrames=[];
 const oldMates=v0.mates.filter(m=>m.shaft===shaft.id&&m.type==='free-rotation');
 if(oldMates.length!==4||!oldFrames.every(p=>oldMates.filter(m=>m.host===p.id).length===2))return fail('Expected two output bearings per original frame.');
 const mounts=layout.mount.mounts.filter(m=>m.axleId===shaft.id||m.centre[0]===x);
 if(mounts.length!==2)return fail('Exact rear wheel identities required.');
 for(const old of oldFrames){
 const sign=Math.sign(old.position[2]),outer=Math.abs(old.position[2])+2,inner=outer-4,newOuter=outer+2,centre=outer-1;
 const expected=oldMates.filter(m=>m.host===old.id).map(m=>C.place(old).ports[m.port].center[2]).sort((a,b)=>a-b);
 if(!same(expected,[sign*inner,sign*outer].sort((a,b)=>a-b)))return fail('Original rear bearing coordinates changed.');
 const pins=base.filter(p=>p.part==='2780'&&p.id.startsWith('mount-frame-pin-')&&Math.abs(p.position[2]-sign*outer)<1e-8&&Math.abs(p.position[0]-x)<=3&&p.position[1]===y-.5);
 const space=base.filter(p=>p.id.startsWith('mount-spacer-')&&p.part==='3713'&&[newOuter-1,newOuter].some(z=>same(p.position,[x,y,sign*z])));
 if(pins.length!==4||space.length!==2)return fail('Exact four frame rail seats and two substitutable full wheel spacers required.',{sign,pins:pins.map(p=>p.id),spacers:space.map(p=>p.id)});
 // Separate the new frame's actual axial faces from the retained output
 // rotor using only a tenth stud from the already recorded axial gap.
 const m=mounts.find(m=>Math.sign(m.centre[2])===sign),gap=m?.nominalUnfilledAxialSpaceStuds;
 if(!Number.isFinite(gap)||gap<.15-1e-8)return fail('Not enough recorded nominal outboard axial space for the source-face separation experiment.',{sign,gap});
 const inside=base.filter(p=>p.id.startsWith('mount-inboard-stop-')&&p.part==='4265c'&&same(p.position,[x,y,sign*(inner-.75)]));
 const outside=base.filter(p=>p.id.startsWith('mount-spacer-')&&same(p.position.slice(0,2),[x,y])&&Math.sign(p.position[2])===sign&&Math.abs(p.position[2])>newOuter);
 if(inside.length!==1||outside.length<1)return fail('Exact original output collars not found.',{sign,inside:inside.map(p=>p.id),outside:outside.map(p=>p.id)});
 const shift=(p,d,id)=>({...p,id,position:[x,y,Math.round((p.position[2]+sign*d)*20)/20]});
 remove.add(inside[0].id);add.push(shift(inside[0],-.1,'rear-open-inboard-stop-'+sign));
 for(const [i,p] of outside.entries()){remove.add(p.id);add.push(shift(p,.1,'rear-open-outboard-collar-'+sign+'-'+i));}
 remove.add(old.id);for(const p of pins.concat(space))remove.add(p.id);
 const id='rear-open-frame-'+sign;add.push(raw(id,'64179',[x,y,sign*centre],[0,1,0],[0,0,1]));for(const dx of [-2,2])add.push(raw('rear-open-pin-'+sign+'-'+dx,'2780',[x+dx,y-.5,sign*outer]));
 bearingPositions.push({sign,inner:sign*inner,outer:sign*newOuter,oldOuter:sign*outer,host:id});changedFrames.push({before:old.id,after:id});
 }
 const placements=base.filter(p=>!remove.has(p.id)).concat(add),v=C.validateAssembly(placements),row={removed:[...remove],added:add.map(x=>x.id),bearingPositions,changedFrames,issues:v.issues,parts:placements.length};
 if(!v.ok||v.components.length!==1)return fail('Full retained vehicle does not accept new rear frame station.',row);
 const retained=new Set(placements.map(p=>p.id)),mates=new Set(v.mates.map(m=>JSON.stringify(m)));if(v0.mates.some(m=>retained.has(m.shaft)&&retained.has(m.host)&&!mates.has(JSON.stringify(m))))return fail('Unmodified mating interface lost.',row);
 const output=v.mates.filter(m=>m.shaft===shaft.id&&m.type==='free-rotation'),by=new Map(placements.map(p=>[p.id,C.place(p)]));
 if(output.length!==4||bearingPositions.some(s=>!same(output.filter(m=>m.host===s.host).map(m=>by.get(m.host).ports[m.port].center[2]).sort((a,b)=>a-b),[s.inner,s.outer].sort((a,b)=>a-b))))return fail('Exact output free-bearing positions not verified.',row);
 if(mounts.some(m=>!v.mates.some(q=>q.shaft===shaft.id&&q.host===m.rimId&&q.type==='keyed')||!v.mates.some(q=>q.type==='rim-tyre'&&[q.shaft,q.host].includes(m.rimId)&&[q.shaft,q.host].includes(m.tyreId))))return fail('Original wheel or tyre seat lost.',row);
 if(add.filter(p=>p.id.includes('inboard-stop')||p.id.includes('outboard-collar')).some(p=>!v.mates.some(m=>m.shaft===shaft.id&&m.host===p.id&&m.type==='keyed')))return fail('Shifted output collars no longer fully keyed.',row);
 if(!Mount.screenCladding(layout,add.filter(p=>p.id.startsWith('rear-open-frame-')||p.id.startsWith('rear-open-pin-'))).ok||!B.verifyRoundTrip(placements).unchanged)return fail('Static tyre reserve or native interchange did not pass.',row);
 const mount=copy(layout.mount);mount.mounts=mount.mounts.map(m=>{if(m.centre[0]!==x)return m;const s=bearingPositions.find(q=>q.sign===Math.sign(m.centre[2]));return {...m,axleId:shaft.id,shaftPart:shaft.part,roundBearingCount:2,bearingCentresStuds:[s.inner,s.outer],nominalUnfilledAxialSpaceStuds:Math.round((m.nominalUnfilledAxialSpaceStuds-.1)*100)/100};});
 const result={...layout,placements,validation:v,bom:C.billOfMaterials(placements),mount,mechanicalResearch:{...layout.mechanicalResearch,architecture:'open-rear-frame-research',rearFrameReplacement:row,...flags}};
 return {accepted:true,result,...row,...flags};
}
module.exports={rebuild,flags};
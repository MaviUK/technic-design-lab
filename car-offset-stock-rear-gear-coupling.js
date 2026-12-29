/* Two equal 16T meshes yield nominal 1:1
 * rear-wheel coupling via an offset shaft. No differential, torque,
 * exact tooth phase, continuous motion, or physical fit certification. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge');
const flags=Object.freeze({physicalFitCertified:false,continuousMotionCertified:false,sourceGeometryAccepted:false,releaseEligible:false});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mateKey=m=>[m.shaft,m.host,m.port,m.type].join('|'),eq=(a,b)=>Math.abs(a-b)<1e-7;
function build(base){
 const raw=base?.placements,mount=base?.mount,side=base?.source?.frontEnd;
 if(!Array.isArray(raw)||!mount||!['left','right'].includes(side)||mount.mounts?.length!==4||!C.validateAssembly(raw).ok)return null;
 const xs=[...new Set(mount.mounts.map(m=>m.centre[0]))].sort((a,b)=>a-b);if(xs.length!==2)return null;
 const x=side==='left'?xs[1]:xs[0],stubs=mount.mounts.filter(m=>eq(m.centre[0],x)).sort((a,b)=>a.centre[2]-b.centre[2]);
 if(stubs.length!==2||stubs[0].centre[2]>=0||stubs[1].centre[2]<=0||stubs.some(m=>m.roundBearingCount!==2||m.bearingCentresStuds.length!==2))return null;
 const y=stubs[0].centre[1];if(!eq(y,stubs[1].centre[1]))return null;
 const bearings=stubs.map(m=>m.bearingCentresStuds.map(Math.abs).sort((a,b)=>a-b)),[inner,outer]=bearings[0];
 if(!same(bearings[0],bearings[1])||inner!==3||outer!==7)return null;
 const byId=new Map(raw.map(p=>[p.id,p])),before=C.validateAssembly(raw),add=[],pinPairs=[],gearPairs=[],keys=[];
 const append=(id,part,position,axis,along=[1,0,0])=>{if(byId.has(id)||add.some(p=>p.id===id))throw Error('generated id collision');add.push({id,part,position,axis,along,colour_key:'unspecified'});return id;};
 for(const [i,m] of stubs.entries()){
  const sign=Math.sign(m.centre[2]),z=sign*(inner+outer)/2,stub=byId.get(m.axleId);
  if(!stub||!same(stub.axis,[0,0,sign])||!eq(stub.position[0],x)||!eq(stub.position[1],y))return null;
  const frames=raw.filter(p=>p.part==='64179'&&same(p.position,[x,y,z])&&same(p.axis,[0,1,0])&&same(p.along,[1,0,0]));
  if(frames.length!==1)return null;const frame=frames[0],ports=C.place(frame).ports;
  for(let layer=1;layer<=2;layer++){
   const host=append('gearbridge-frame-'+i+'-'+layer,'64179',[x,y+layer,z],[0,1,0]),lower=layer===1?frame.id:'gearbridge-frame-'+i+'-1';
   const q=ports.filter(p=>same(p.axis,[0,1,0])&&eq(Math.abs(p.center[2]),layer===1?inner:outer));if(q.length!==4)return null;
   for(const port of q){const id=append('gearbridge-pin-'+i+'-'+layer+'-'+port.index,'2780',[port.center[0],y+layer-.5,port.center[2]],[0,1,0]);pinPairs.push({id,lower,host,port:port.index});}
  }
  const lower=append('gearbridge-gear-'+i+'-0','4019',[x,y,z],[0,0,sign]),upper=append('gearbridge-gear-'+i+'-2','4019',[x,y+2,z],[0,0,sign]);
  gearPairs.push({lower,upper});keys.push({shaft:stub.id,host:lower},{shaft:'gearbridge-shaft',host:upper});
 }
 append('gearbridge-shaft','50451',[x,y+2,0],[0,0,1]);
 for(const sign of [-1,1]){const host=append('gearbridge-stop-'+sign,'4265c',[x,y+2,sign*(outer+.75)],[0,0,sign]);keys.push({shaft:'gearbridge-shaft',host});}
 const placements=raw.concat(add),v=C.validateAssembly(placements);
 if(add.length!==27||!v.ok||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return null;
 const prev=new Set(v.mates.map(mateKey));if(before.mates.some(m=>!prev.has(mateKey(m))))return null;
 const has=(shaft,host,type,port)=>v.mates.some(m=>m.shaft===shaft&&m.host===host&&m.type===type&&(port==null||m.port===port));
 if(pinPairs.some(p=>!has(p.id,p.lower,'pin-joint',p.port)||!has(p.id,p.host,'pin-joint',p.port))||keys.some(p=>!has(p.shaft,p.host,'keyed')))return null;
 const mesh=v.mates.filter(m=>m.type==='gear-pitch'&&m.shaft.startsWith('gearbridge-'));
 if(mesh.length!==2||gearPairs.some(p=>!mesh.some(m=>m.shaft===p.lower&&m.host===p.upper&&m.ratio===1)))return null;
 const shaftBearing=v.mates.filter(m=>m.shaft==='gearbridge-shaft'&&m.type==='free-rotation');
 if(shaftBearing.length!==4||!same([...new Set(shaftBearing.map(m=>m.host))].sort(),['gearbridge-frame-0-2','gearbridge-frame-1-2']))return null;
 return {schema:'technic-offset-stock-rear-gear-coupling-research-v1',placements,added:add,station:x,height:y+2,gearPairs,keys,pinPairs,shaftBearing,gearMates:mesh,originalMatesPreserved:before.mates.length,nominalRatio:1,rotationDirection:'same',differential:false,...flags};
}
module.exports=Object.freeze({build,flags});

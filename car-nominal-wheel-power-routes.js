/* Independent nominal power-route inventory. Rebuild all contacts from the
 * native placements: ordinary connectivity is not a transmission. No
 * differential internals, crossing-axis couplings, steering, rotation,
 * torque, source clearance, mechanical fit or construction claim. */
'use strict';
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./connections'):root.TechnicConnections,l?require('./car-access-sha256'):root.TechnicAccessSHA256);if(l)module.exports=api;else root.TechnicNominalWheelPowerRoutes=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,H){'use strict';
const E=1e-7,rotor=new Set(['wheel','gear','bush']),axle=new Set(['axle','stopped-axle']),sameLine=(a,b)=>{const j=a.axis.findIndex(x=>Math.abs(x)>1-E);return j>=0&&Math.abs(b.axis[j])>1-E&&a.position.every((x,i)=>i===j||Math.abs(x-b.position[i])<E);};
const inline=p=>p.def.id==='59443'&&p.def.sourceCentralKeyStop===true;
function inspect(raw){
 if(!Array.isArray(raw)||!raw.length)throw Error('Native placements required');
 const validation=C.validateAssembly(raw);
 if(!validation.ok||validation.components.length!==1)throw Error('A valid connected nominal assembly is required');
 const by=new Map(raw.map(r=>[r.id,C.place(r)])),parent=new Map([...by.keys()].map(id=>[id,id])),find=id=>{let p=id;while(parent.get(p)!==p)p=parent.get(p);return p;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent.set(a<b?b:a,a<b?a:b);};
 if(by.size!==raw.length)throw Error('Unique native IDs required');
 const mates=validation.mates,kind=id=>by.get(id).def.kind;
 const keyed=mates.filter(m=>m.type==='keyed'&&axle.has(kind(m.shaft))),hostMap=new Map(),unsupported=[];
 for(const m of keyed){if(!hostMap.has(m.host))hostMap.set(m.host,[]);hostMap.get(m.host).push(m.shaft);}
 for(const [id,shafts] of hostMap){
   const p=by.get(id);
   if((!rotor.has(kind(id))&&!inline(p))||!shafts.every(s=>sameLine(by.get(s),p)&&sameLine(by.get(s),by.get(shafts[0])))){
     unsupported.push({host:id,kind:kind(id),shafts:[...new Set(shafts)].sort()});continue;
   }
   for(const s of shafts)join(id,s);
 }
 const wheels=[];
 for(const [id,p] of by)if(p.def.kind==='wheel'){
   const tyres=mates.filter(m=>m.type==='rim-tyre'&&(m.shaft===id||m.host===id)).map(m=>m.shaft===id?m.host:m.shaft);
   if(tyres.length===1)join(id,tyres[0]);
   const shafts=[...new Set(hostMap.get(id)||[])].filter(s=>find(s)===find(id));
   wheels.push({rim:id,tyres,shafts,centre:p.position.slice()});
 }
 const groups=new Map();
 for(const [id,p] of by){if(!axle.has(p.def.kind)&&!rotor.has(p.def.kind)&&!inline(p)&&p.def.kind!=='tyre')continue;const g=find(id);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(id);}
 const pitch=mates.filter(m=>m.type==='gear-pitch').map(m=>{
   const a=find(m.shaft),b=find(m.host),keyedBoth=[m.shaft,m.host].every(id=>(hostMap.get(id)||[]).some(s=>find(s)===find(id)));
   return {gears:[m.shaft,m.host],groups:[a,b],teeth:[by.get(m.shaft).def.teeth,by.get(m.host).def.teeth],keyedBoth,ratio:m.ratio};
 });
 const graph=new Map([...groups.keys()].map(g=>[g,[]]));
 for(const p of pitch)if(p.keyedBoth&&p.groups[0]!==p.groups[1]){
   const [a,b]=p.groups;graph.get(a).push({to:b,gears:p.gears,ratio:-p.teeth[0]/p.teeth[1]});graph.get(b).push({to:a,gears:p.gears.slice().reverse(),ratio:-p.teeth[1]/p.teeth[0]});
 }
 function route(a,b){
   const ratios=new Map([[a,1]]),prev=new Map(),queue=[a];let conflict=false;
   for(let i=0;i<queue.length;i++)for(const edge of graph.get(queue[i])||[]){const from=queue[i],r=ratios.get(from)*edge.ratio;if(ratios.has(edge.to)){const old=ratios.get(edge.to);if(Math.abs(old-r)>E*Math.max(1,Math.abs(old),Math.abs(r)))conflict=true;}else{ratios.set(edge.to,r);prev.set(edge.to,{from,...edge});queue.push(edge.to);}}
   if(!ratios.has(b))return null;
   const path=[];for(let at=b;at!==a;){const e=prev.get(at);path.unshift(e.gears);at=e.from;}
   const internalPitch=pitch.some(p=>p.groups[0]===p.groups[1]&&p.keyedBoth&&ratios.has(p.groups[0]));
   return {kind:a===b?'same-coaxial-keyed-group':'keyed-gear-pitch-route',gearPairs:path,nominalParallelAxisRatio:ratios.get(b),inconsistentPitchCycle:conflict||internalPitch};
 }
 for(const w of wheels){
   w.group=find(w.rim);w.bearings=mates.filter(m=>m.type==='free-rotation'&&w.shafts.includes(m.shaft)&&find(m.host)!==w.group).map(m=>({shaft:m.shaft,host:m.host,port:m.port}));
   w.keyedUnsupportedHosts=unsupported.filter(h=>h.shafts.some(s=>w.shafts.includes(s))).map(h=>h.host);
   w.nominalBearingSupported=w.tyres.length===1&&w.shafts.length>0&&w.bearings.length>0;
 }
 wheels.sort((a,b)=>a.rim.localeCompare(b.rim));
 const pairs=[];for(let i=0;i<wheels.length;i++)for(let j=i+1;j<wheels.length;j++){
   const a=wheels[i],b=wheels[j],r=a.shafts.length&&b.shafts.length?route(a.group,b.group):null;
   pairs.push({wheels:[a.rim,b.rim],route:r});
 }
 return {schema:'technic-nominal-wheel-power-route-inventory-v1',placementSha256:H.hash(JSON.stringify(raw)),partCount:raw.length,assemblyComponents:validation.components.length,wheels,wheelPairs:pairs,rotorGroups:[...groups].map(([id,parts])=>({id,parts:parts.sort()})),gearPitchPairs:pitch,unsupportedKeyedHosts:unsupported,nominalBearingSupportedWheels:wheels.filter(w=>w.nominalBearingSupported).length,nominalWheelCoupledPairs:pairs.filter(p=>p.route&&!p.route.inconsistentPitchCycle).length,physicalFitCertified:false,workingDriveAccepted:false,steeringAccepted:false,differentialMotionAccepted:false,sourceMeshMotionAccepted:false,releaseEligible:false};
}
return Object.freeze({inspect});
});

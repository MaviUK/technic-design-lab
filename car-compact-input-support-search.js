/* Exact discrete support topology replan for a retained compact two-bearing input.
 * The search changes only stationary support records, not the vehicle or spring assembly. */
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-compact-swing-input'):root.TechnicCompactSwingInput,l?require('./car-differential-input'):root.TechnicDifferentialInput,l?require('./connections'):root.TechnicConnections,l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./cad-native-parts'):root.TechnicCadNativeParts);if(l)module.exports=p;else root.TechnicCompactInputSupportSearch=p;})(typeof globalThis!=='undefined'?globalThis:this,function(A,I,C,B,N){
'use strict';
const schema='technic-compact-input-support-topology-v1',scope='Original finite discrete support-topology competition with exact nominal pinned connections and prior input shaft positions. No spring coil, load, retention, vehicle installation or physical buildability acceptance.';
const fixtures=Object.freeze({'56':Object.freeze({wheelDiameterMm:56,trackStuds:24,verticalTravelEachWayStuds:.575}),'81':Object.freeze({wheelDiameterMm:81.6,trackStuds:24,verticalTravelEachWayStuds:.75})}),route='side-local-stopped';
const changed=Object.freeze(['input-middle','input-station-b','middle-pin--1','middle-pin-3','station-b-pin-2','station-b-pin-4']),spinners=new Set(['input-shaft','input-pinion','input-pinion-stop','input-front-stop','input-rear-stop']);
const X=[1,0,0],dirs=[[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],axes=[X,[-1,0,0]],
 key=p=>p.center.slice(1).join('/'),pt=k=>k.split('/').map(Number),xPorts=p=>C.place(p).ports.filter(p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[0])===1),mk=(id,part,position,along=dirs[2],axis=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),pin=(id,x,k)=>mk(id,'2780',[x,...pt(k)]),
 pairs=a=>a.flatMap((x,i)=>a.slice(i+1).map(y=>[x,y])),mateKey=m=>JSON.stringify([m.shaft,m.host,m.type]),mateSet=a=>new Set(a.map(mateKey)),same=(a,b)=>a.size===b.size&&[...a].every(k=>b.has(k)),copy=x=>JSON.parse(JSON.stringify(x)),
 match=o=>Object.values(fixtures).some(x=>Object.keys(x).every(k=>o?.[k]===x[k]));
function parent(o){
 if(!match(o))throw Error('Unsupported exact support topology fixture');
 const d=A.diagnostic(o,'neutral',null,route),g=d.candidate.g2,prior=I.generate({wheelDiameterMm:o.wheelDiameterMm}),ids=new Set(g.mates.flatMap(m=>[m.shaft,m.host])),by=new Map(d.records.map(r=>[r.id,r]));
 if(ids.size!==g.partCount||prior.status!=='nominal-supported-source-pinion-diagnostic')throw Error('Retained two-bearing registration changed.');
 const raw=[...ids].flatMap(id=>{const x=by.get(id);if(!x)throw Error('Missing retained source record '+id);try{return B.importModel(['0 !TECHNIC_ID '+id,'1 '+[16,...x.position,...x.matrix,x.modelId+'.dat'].join(' ')].join('\n')).placements;}catch(e){if(!spinners.has(id))throw e;const p=prior.regularPlacements.find(p=>p.id===id);if(!p)throw e;return [p];}});
 const old=C.validateAssembly(raw),expected=mateSet(g.mates);if(!old.ok||old.components.length!==1||!same(mateSet(old.mates),expected))throw Error('Round-trip retained source registration changed.');
 const clean=raw.filter(x=>!changed.includes(x.id)),frontRaw=raw.find(p=>p.id==='input-station-a'),front=C.place(frontRaw),taken=new Set(old.mates.filter(m=>m.host===front.id&&!changed.includes(m.shaft)).map(m=>key(front.ports.find(p=>p.index===m.port)))),free=xPorts(frontRaw).map(key).filter(k=>!taken.has(k));
 return {d,raw,clean,expected,free,taken:[...taken]};
}
const bearingIds=Object.freeze(['32523','32316','32524','40490','32525','41239','32278','32140','32526','6629','32009','32271','32348']),
 towerIds=Object.freeze(['32140','32526','6629','32009','32271','32348','32523','32316','32524','40490']);
function bearings(){const out=new Map();for(const id of bearingIds){if(!N.parts[id])throw Error('Missing mapped bearing '+id);for(const dir of dirs)for(const axis of axes)for(const p of xPorts(mk('input-station-b',id,[6,0,0],dir,axis))){const pos=[6,-p.center[1],-p.center[2]],b=mk('input-station-b',id,pos,dir,axis),k=[id,...dir,...axis,...pos].join('/');if(!out.has(k))out.set(k,{b,ps:xPorts(b).map(key)});}}return [...out.values()];}
function audit(added){const a=B.audit(added);if(!a.complete)throw Error('Missing source-mapped topology part');return a.records;}
const sidePorts=(ps,side)=>ps.filter(k=>pt(k)[0]>0&&Math.sign(pt(k)[1])===side),candidateId=arr=>arr.map(t=>[t.part,...t.position,...t.axis,...t.along].join('/')).join(':'),counts=()=>({eligiblePrimary:0,primaryValidated:0,bearingPlacements:0,pinPairs:0,primaryGraphPass:0,completeGraphPass:0});
function search(o){
 const p=parent(o),bPositions=bearings(),candidates=[],seen=new Set(),frameCounts={...counts(),framePlacements:0},towerCounts={...counts(),towerPlacements:0},failures={};
 const fail=(lane,v)=>{for(const i of v.issues){const k=lane+':'+i.code;failures[k]=(failures[k]||0)+1;}},hasGraph=v=>v.ok&&same(mateSet(v.mates),p.expected),preOK=(lane,fRaw)=>{const v=C.validateAssembly(p.clean.concat(fRaw));if(v.issues.some(q=>q.code!=='DISCONNECTED')){fail(lane,v);return false;}return true;};
 const frontAdd=(frame,fp)=>[frame,pin('middle-pin--1',4.5,fp[0]),pin('middle-pin-3',4.5,fp[1])],rearAdd=(b,bp)=>[b,pin('station-b-pin-2',5.5,bp[0]),pin('station-b-pin-4',5.5,bp[1])];
 function offer(kind,f,b0,bp,added,v,wing=null){const free=f.ps.filter(k=>!f.fp.includes(k)&&!bp.includes(k)),side={positive:sidePorts(free,-1),negative:sidePorts(free,1)};if(wing){side[wing.side<0?'positive':'negative']=wing.upper.slice();}const score=Math.min(side.positive.length,side.negative.length);if(wing&&score<1)return;const id=candidateId(added);if(seen.has(id))return;seen.add(id);const c={id,kind,frame:f.frame,bearing:b0.b,wing:wing?.frame??null,frontSeats:f.fp,backSeats:bp,wingSeats:wing?.fp??[],score,side,added,records:audit(added),mates:v.mates};candidates.push(c);(wing?towerCounts:frameCounts).completeGraphPass++;}
 // Bounded frame lane: signed-cardinal broad-face normal +X, 35 centres each.
 for(const id of ['64179','39794'])for(const dir of dirs)for(let y=0;y<=4;y++)for(let z=-3;z<=3;z++){const frame=mk('input-middle',id,[5,y,z],dir),ps=xPorts(frame).map(key),frontSeats=ps.filter(k=>p.free.includes(k));frameCounts.framePlacements++;if(frontSeats.length<2)continue;frameCounts.eligiblePrimary++;
  for(const fp of pairs(frontSeats)){const fRaw=frontAdd(frame,fp);if(!preOK('frame-front',fRaw))continue;frameCounts.primaryValidated++;for(const b0 of bPositions){const rp=ps.filter(k=>!fp.includes(k)&&b0.ps.includes(k)&&k!=='0/0');if(rp.length<2)continue;frameCounts.bearingPlacements++;
   for(const bp of pairs(rp)){frameCounts.pinPairs++;const added=fRaw.concat(rearAdd(b0.b,bp)),v=C.validateAssembly(p.clean.concat(added));if(!hasGraph(v)){fail('frame-full',v);continue;}frameCounts.primaryGraphPass++;offer('single-frame',{frame,ps,fp},b0,bp,added,v);}}}}
 // New two-tower lane: both anchor pairs use independent, unoccupied front holes.
 const placements=new Map();for(const id of towerIds)for(const dir of dirs)for(const axis of axes)for(const free of p.free)for(const hole of xPorts(mk('input-middle',id,[5,0,0],dir,axis))){
  const [y,z]=pt(free),pos=[5,y-hole.center[1],z-hole.center[2]],frame=mk('input-middle',id,pos,dir,axis),k=[id,...dir,...axis,...pos].join('/');if(placements.has(k))continue;const ps=xPorts(frame).map(key),available=ps.filter(k=>p.free.includes(k));if(available.length<2)continue;
  for(const side of [-1,1]){const seats=available.filter(k=>Math.sign(pt(k)[1])===side);if(seats.length!==2)continue;const fp=seats.sort(),upper=sidePorts(ps.filter(k=>!fp.includes(k)),side);if(upper.length<2)continue;towerCounts.eligiblePrimary++;const fRaw=frontAdd(frame,fp);if(!preOK('tower-front',fRaw))continue;placements.set(k,{frame,ps,fp,side,upper,fRaw});}}
 const towers=[...placements.values()];towerCounts.towerPlacements=towers.length;for(const f of towers){towerCounts.primaryValidated++;for(const b0 of bPositions){const rp=f.upper.filter(k=>b0.ps.includes(k)&&k!=='0/0');if(rp.length<2)continue;towerCounts.bearingPlacements++;
  for(const bp of pairs(rp)){towerCounts.pinPairs++;const added=f.fRaw.concat(rearAdd(b0.b,bp)),v=C.validateAssembly(p.clean.concat(added));if(!hasGraph(v)){fail('tower-primary',v);continue;}towerCounts.primaryGraphPass++;
   for(const wing of towers.filter(w=>w.side!==f.side)){const wingRaw=[{...wing.frame,id:'input-middle-wing'},pin('input-wing-pin-1',4.5,wing.fp[0]),pin('input-wing-pin-2',4.5,wing.fp[1])],full=added.concat(wingRaw),g=C.validateAssembly(p.clean.concat(full));if(!g.ok){fail('tower-pair',g);continue;}
    const newMates=g.mates.filter(m=>m.host==='input-middle-wing'||m.shaft.startsWith('input-wing-pin-')),rest=g.mates.filter(m=>!newMates.includes(m));if(!same(mateSet(rest),p.expected)||newMates.length!==4)continue;offer('dual-tower',f,b0,bp,full,g,wing);}
  }}}
 candidates.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));return {schema,scope,fixture:copy(o),baseCandidate:p.d.candidate.id,basePartCount:p.d.records.length,baseGroupParts:p.d.candidate.g2.partCount,baseGroupMates:p.d.candidate.g2.mateCount,frontFree:p.free,frontTaken:p.taken,rearBearingPlacements:bPositions.length,frameCounts,towerCounts,failures,candidates,physicalFitCertified:false,vehicleInstalled:false,sourceMotionAccepted:false,pairedSuspensionAccepted:false};
}
function diagnostic(o,variant,pose='neutral'){
 if(!match(o)||!variant||!['dual-tower','single-frame'].includes(variant.kind)||!A.poses.includes(pose))throw Error('Unsupported support topology diagnostic');
 const original=A.diagnostic(o,pose,null,route),base=original.records.filter(r=>!changed.includes(r.id)),ids=new Set(base.map(r=>r.id));
 for(const r of variant.records){if(ids.has(r.id)||!N.parts[r.part])throw Error('Invalid topology replacement record '+r.id);ids.add(r.id);}
 const records=base.concat(copy(variant.records)),ldr=['0 Technic Design Lab - SUPPORT TOPOLOGY SOURCE RESEARCH ONLY','0 NOT FOR ASSEMBLY OR PURCHASE','0 Frozen phase; no springs, no physical fit or vehicle installation.',...records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
 return {...original,records,ldr,supportTopology:variant.id,physicalFitCertified:false,sourceMotionAccepted:false,vehicleInstalled:false,pairedSuspensionAccepted:false};
}
return Object.freeze({schema,scope,fixtures,route,changed,match,search,diagnostic,poses:A.poses});
});

/* Original 1:8 wide-track two-shaft through-key research. A real open sleeve and two independent full-key intervals; not ordinary assembly or torque proof. */
'use strict';
const D=require('../car-direct-rear-axle'),C=require('../connections'),B=require('../cad-bridge'),N=require('../cad-native-parts'),J=require('../car-articulated-joint-source-profile'),K=require('../car-articulated-bearing-source-profile');
const tracks=[23.75,25.25,25.75,26.25,27.25],parameters=track=>{const compact=track===23.75,offset=compact?-20:0,c=150+offset,bearing=190+offset,innerPart=compact?'3706':'44294',innerLength=compact?119:139,ends=[151+offset,148+offset],outerTips=compact?[135,136]:track===25.75?[155,156]:[154,151],outerPart=track<=25.75?'44294':'3707',outerLength=track<=25.75?139:159,supportPart=compact?'44294':'3707',supportLength=compact?139:159,supportCentre=compact?119:129;return {c,bearing,innerPart,innerLength,outerPart,outerLength,supportPart,supportLength,supportCentre,sides:[['left',-1,ends[0],outerTips[0]],['right',1,ends[1],outerTips[1]]]};},flags={...D.flags,throughKeyLoadAccepted:false,independentCADAccepted:false,ordinaryAssemblyAccepted:false,sourceContinuousMotionAccepted:false},r=n=>Math.round(n*1e6)/1e6||0,copy=x=>JSON.parse(JSON.stringify(x)),mk=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),overlap=(a,b)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]));
function assess(track){
 if(!tracks.includes(track))throw Error('Unsupported exact wide-track fixture.');
 const fixture={wheelDiameterMm:81.6,trackStuds:track},parent=D.assess(fixture).alternatives.find(x=>x.id==='direct-frame-4-50451-50451');
 if(!parent?.proof.ok||!parent.pinionRetained)throw Error('Exact source parent or joiner calibration changed.');
 for(const [id,length] of [['3706',119],['44294',139],['3707',159]])if(J.shafts.find(x=>x.id===id)?.sourceLengthLdu!==length||JSON.stringify(K.shaftProfiles.find(x=>x.id===id)?.fullKeySpansLdu)!==JSON.stringify([[-length/2+2,length/2-2]]))throw Error('Pinned full-key shaft source changed.');
 const params=parameters(track),{outerPart,outerLength,innerLength,innerPart,supportPart,supportCentre,sides,c,bearing}=params,raw=parent.raw.filter(x=>!['left-input','right-input'].includes(x.id)).map(copy),extra=[];
 for(const [name,sign,e,outerTip] of sides){const ax=[0,0,sign],pos=z=>[0,0,sign*z/20];
  extra.push(mk(name+'-input',innerPart,pos(e-innerLength/2),ax),mk(name+'-input-outer',outerPart,pos(outerTip+outerLength/2),ax),mk(name+'-coupler-inner-stop','4265c',pos(c-25.5),ax),mk(name+'-outer-bearing','32065',[-3,0,sign*bearing/20],ax,[1,0,0]),mk(name+'-outboard-bearing-in-stop','4265c',pos(bearing-10.5),ax),mk(name+'-outboard-bearing-out-stop','4265c',pos(bearing+10.5),ax));
  for(const x of [-2,2]){const id=name+'-support-'+x,p=z=>[x,0,sign*z/20];extra.push(mk(id,supportPart,p(supportCentre),ax),...[64.5,95.5,bearing-10.5,bearing+10.5].map((z,i)=>mk(id+'-stop-'+i,'4265c',p(z),ax)));}
 }
 raw.push(...extra);const validation=C.validateAssembly(raw),audit=B.audit(raw);if(!validation.ok||validation.components.length!==1||(validation.partialSourceMates?.length??0)||!audit.complete||audit.researchOnly)throw Error('Non-sleeve structural nominal graph invalid; full geometry remains source-only. '+JSON.stringify({validation,audit: {complete:audit.complete,researchOnly:audit.researchOnly,issues:audit.issues}}));
 const old=parent.mates.filter(x=>!sides.some(([name])=>x.shaft===name+'-input'&&x.host.startsWith(name+'-wheel-'))),keys=new Set(validation.mates.map(x=>JSON.stringify(x)));if(old.some(x=>!keys.has(JSON.stringify(x))))throw Error('Original chassis, input shaft cradle or differential mates changed.');
 for(const [name] of sides){const expected=[[name+'-input-outer',name+'-outer-bearing','free-rotation'],[name+'-input-outer',name+'-wheel-rim','keyed'],[name+'-input-outer',name+'-outboard-bearing-in-stop','keyed'],[name+'-input-outer',name+'-outboard-bearing-out-stop','keyed'],[name+'-input',name+'-coupler-inner-stop','keyed']];
  for(const x of [-2,2]){const id=name+'-support-'+x;expected.push([id,name+'-fixed-0','free-rotation'],[id,name+'-outer-bearing','free-rotation'],...[0,1,2,3].map(i=>[id,id+'-stop-'+i,'keyed']));}
  if(expected.some(([s,h,t])=>!validation.mates.some(m=>m.shaft===s&&m.host===h&&m.type===t)))throw Error('Explicit split bearing or stop graph absent.');
 }
 const added=new Set(extra.map(x=>x.id)),records=parent.records.filter(x=>!added.has(x.id)).concat(audit.records.filter(x=>added.has(x.id))),sourceMates=sides.flatMap(([name,sign])=>{const a=records.find(x=>x.id===name+'-input');records.push({id:name+'-drive-coupler',modelId:'6538a',colour:'16',position:[a.position[0],a.position[1],-sign*c],matrix:a.matrix.slice(),sourceOnlyThroughKey:true});return [name+'-input',name+'-input-outer'].map(shaft=>({shaft,host:name+'-drive-coupler',type:'through-key-source-research'}));});
 if(new Set(records.map(x=>x.id)).size!==records.length||records.length!==parent.records.length+extra.length)throw Error('Exact mapped source inventory changed.');
 return {schema:'technic-wide-through-key-shaft-research-v1',fixture,parent,raw,records,mates:validation.mates.concat(sourceMates),sourceOnlyThroughKeyMates:4,nominalParts:raw.length,outerPart,outerLength,params,ordinaryAssemblyAccepted:false,...flags};
}
function pose(q,parentPose='neutral',outer=[0,0],joiner=['neutral','neutral'],support=[0,0,0,0]){
 if(!D.poses.includes(parentPose)||outer.length!==2||outer.some(x=>![-.5,0,.5].includes(x))||joiner.length!==2||joiner.some(x=>!['minimum','neutral','maximum'].includes(x))||support.length!==4||support.some(x=>![-.5,0,.5].includes(x)))throw Error('Invalid finite source sample.');
 const base=D.poseRecords(q.parent,parentPose),parentBy=new Map(q.parent.records.map(x=>[x.id,x])),poseBy=new Map(base.records.map(x=>[x.id,x])),seat=[];
 const {c:neutral,bearing,innerLength,supportLength,supportCentre,sides}=q.params,shifts=sides.map(([name,sign,e,outerStart],i)=>{const ns=-sign,inner=r(ns*(poseBy.get(name+'-input').position[2]-parentBy.get(name+'-input').position[2])),o=outer[i],lower=neutral-.5+inner,upper=bearing-35.5+o,c=joiner[i]==='minimum'?lower:joiner[i]==='maximum'?upper:neutral;
  if(c<lower-1e-7||c>upper+1e-7)throw Error('Coupler axial retention interval changed.');
  const tip=e+inner,outerTip=outerStart+o,innerKey=[tip-innerLength+2,tip-2],outerKey=[outerTip+2,outerTip+q.outerLength-2],innerPocket=[c-20,c-10],outerPocket=[c+10,c+20],bore=[c-20,c+20],wheelFloat=base.wheelFloatLdu,
   sourceTyreOut=q.fixture.trackStuds*10+42+o+wheelFloat,sourceTyreIn=q.fixture.trackStuds*10-42+o+wheelFloat,wheelOuterTip=outerTip+q.outerLength;
  const row={side:name,innerShiftLdu:inner,outerShiftLdu:o,couplerCentreLdu:c,retainedIntervalLdu:[lower,upper],innerKeyOverlapLdu:r(overlap(innerKey,innerPocket)),outerKeyOverlapLdu:r(overlap(outerKey,outerPocket)),innerFullKeyEngagementLdu:r(overlap(innerKey,bore)),outerFullKeyEngagementLdu:r(overlap(outerKey,bore)),shaftTipSeparationLdu:r(outerTip-tip),innerStopGapLdu:r(c-lower),outerStopGapLdu:r(upper-c),tipProtrusionBeyondTyreLdu:r(Math.max(0,wheelOuterTip-sourceTyreOut)),minimumSupportTyreGapLdu:r(Math.min(...support.slice(i*2,i*2+2).map(f=>sourceTyreIn-(supportCentre+supportLength/2+f))))};
  if(row.innerKeyOverlapLdu<10||row.outerKeyOverlapLdu<10||row.shaftTipSeparationLdu<.5||row.tipProtrusionBeyondTyreLdu>10||row.minimumSupportTyreGapLdu<.5)throw Error('Wide through-key source interval guard failed '+JSON.stringify(row));
  seat.push(row);return {name,ns,inner,outer:o,c,si:i};
 });
 const records=q.records.map(p=>{const z=shifts.find(x=>p.id.startsWith(x.name+'-'));if(!z)return copy(poseBy.get(p.id)||p);
  const name=z.name,src=poseBy.get(p.id);let dz=0,original=p;
  if(p.id===name+'-input'||p.id===name+'-coupler-inner-stop')dz=z.ns*z.inner;
  else if(p.id===name+'-drive-coupler')dz=z.ns*(z.c-neutral);
  else if(p.id===name+'-input-outer'||p.id.startsWith(name+'-outboard-bearing-'))dz=z.ns*z.outer;
  else if(p.id.startsWith(name+'-support-')){const i=p.id.startsWith(name+'-support--2')?0:1;dz=z.ns*support[z.si*2+i];}
  else if(p.id.startsWith(name+'-wheel-')){original=src;dz=z.ns*(z.outer-z.inner);}
  else if(src)original=src;
  return {...copy(original),position:original.position.map((v,i)=>r(v+(i===2?dz:0)))};
 });
 return {fixture:q.fixture,records,pose:parentPose+'-o'+outer.join('_')+'-j'+joiner.join('_')+'-s'+support.join('_'),shift:base.shift,wheelFloatLdu:base.wheelFloatLdu,candidate:{mates:q.mates,pinionRetained:q.parent.pinionRetained},seat,...flags};
}
module.exports={assess,pose,tracks,flags};

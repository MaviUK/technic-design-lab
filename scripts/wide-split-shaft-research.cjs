/* Original 1:8 wide-track two-shaft axle research. The blind connector,
 * even with interval source checks, is not ordinary assembly or torque proof. */
'use strict';
const D=require('../car-direct-rear-axle'),C=require('../connections'),B=require('../cad-bridge'),N=require('../cad-native-parts'),J=require('../car-articulated-joint-source-profile'),K=require('../car-articulated-bearing-source-profile'),P=require('../car-split-rail-joiner-source');
const tracks=[25.25,26.25,27.25],sides=[['left',-1,131],['right',1,128]],flags={...D.flags,partialKeyLoadAccepted:false,independentCADAccepted:false,ordinaryAssemblyAccepted:false,sourceContinuousMotionAccepted:false},r=n=>Math.round(n*1e6)/1e6||0,copy=x=>JSON.parse(JSON.stringify(x)),mk=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),overlap=(a,b)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]));
function assess(track){
 if(!tracks.includes(track))throw Error('Unsupported exact wide-track fixture.');
 const fixture={wheelDiameterMm:81.6,trackStuds:track},parent=D.assess(fixture).alternatives.find(x=>x.id==='direct-frame-4-50451-50451');
 if(!parent?.proof.ok||!parent.pinionRetained||N.parts['26287']?.sourceRootSha256!==P.rootSha256||N.parts['26287']?.sourceBundleSha256!==P.bundleSha256||JSON.stringify(P.boundsLdu)!=='{"min":[-8.724,-8.724,-30],"max":[8.724,8.724,30]}')throw Error('Exact source parent or joiner calibration changed.');
 for(const [id,length] of [['3706',119],['44294',139],['3707',159]])if(J.shafts.find(x=>x.id===id)?.sourceLengthLdu!==length||JSON.stringify(K.shaftProfiles.find(x=>x.id===id)?.fullKeySpansLdu)!==JSON.stringify([[-length/2+2,length/2-2]]))throw Error('Pinned full-key shaft source changed.');
 const outerPart=track===25.25?'44294':'3707',outerLength=track===25.25?139:159,raw=parent.raw.filter(x=>!['left-input','right-input'].includes(x.id)).map(copy),extra=[];
 for(const [name,sign,e] of sides){const ax=[0,0,sign],pos=z=>[0,0,sign*z/20];
  extra.push(mk(name+'-input','3706',pos(e-59.5),ax),{...mk(name+'-drive-coupler','26287',pos(142),ax),sourceBlindKeyResearch:true},mk(name+'-input-outer',outerPart,pos(155+outerLength/2),ax),mk(name+'-coupler-inner-stop','4265c',pos(106.5),ax),mk(name+'-outer-bearing','32065',[-3,0,sign*9.5],ax,[1,0,0]),mk(name+'-outboard-bearing-in-stop','4265c',pos(179.5),ax),mk(name+'-outboard-bearing-out-stop','4265c',pos(200.5),ax));
  for(const x of [-2,2]){const id=name+'-support-'+x,p=z=>[x,0,sign*z/20];extra.push(mk(id,'3707',p(129),ax),...[64.5,95.5,179.5,200.5].map((z,i)=>mk(id+'-stop-'+i,'4265c',p(z),ax)));}
 }
 raw.push(...extra);const validation=C.validateAssembly(raw),audit=B.audit(raw);if(validation.ok||!validation.researchOnlyCompatible||validation.components.length!==1||validation.partialSourceMates.length!==4||!audit.complete||!audit.researchOnly)throw Error('Split-shaft research graph not exclusively withheld blind-key seats.');
 const old=parent.mates.filter(x=>!sides.some(([name])=>x.shaft===name+'-input'&&x.host.startsWith(name+'-wheel-'))),keys=new Set(validation.mates.map(x=>JSON.stringify(x)));if(old.some(x=>!keys.has(JSON.stringify(x))))throw Error('Original chassis, input shaft cradle or differential mates changed.');
 for(const [name] of sides){const expected=[[name+'-input',name+'-drive-coupler','partial-keyed-research'],[name+'-input-outer',name+'-drive-coupler','partial-keyed-research'],[name+'-input-outer',name+'-outer-bearing','free-rotation'],[name+'-input-outer',name+'-wheel-rim','keyed'],[name+'-input-outer',name+'-outboard-bearing-in-stop','keyed'],[name+'-input-outer',name+'-outboard-bearing-out-stop','keyed'],[name+'-input',name+'-coupler-inner-stop','keyed']];
  for(const x of [-2,2]){const id=name+'-support-'+x;expected.push([id,name+'-fixed-0','free-rotation'],[id,name+'-outer-bearing','free-rotation'],...[0,1,2,3].map(i=>[id,id+'-stop-'+i,'keyed']));}
  if(expected.some(([s,h,t])=>!validation.mates.some(m=>m.shaft===s&&m.host===h&&m.type===t)))throw Error('Explicit split bearing or stop graph absent.');
 }
 const added=new Set(extra.map(x=>x.id)),records=parent.records.filter(x=>!added.has(x.id)).concat(audit.records.filter(x=>added.has(x.id)));
 if(new Set(records.map(x=>x.id)).size!==records.length||records.length!==parent.records.length+extra.length-2)throw Error('Exact mapped source inventory changed.');
 return {schema:'technic-wide-split-shaft-research-v1',fixture,parent,raw,records,mates:validation.mates,partialKeyMates:4,nominalParts:raw.length,outerPart,outerLength,ordinaryAssemblyAccepted:false,...flags};
}
function pose(q,parentPose='neutral',outer=[0,0],joiner=['neutral','neutral'],support=[0,0,0,0]){
 if(!D.poses.includes(parentPose)||outer.length!==2||outer.some(x=>![-.5,0,.5].includes(x))||joiner.length!==2||joiner.some(x=>!['minimum','neutral','maximum'].includes(x))||support.length!==4||support.some(x=>![-.5,0,.5].includes(x)))throw Error('Invalid finite source sample.');
 const base=D.poseRecords(q.parent,parentPose),parentBy=new Map(q.parent.records.map(x=>[x.id,x])),poseBy=new Map(base.records.map(x=>[x.id,x])),seat=[];
 const shifts=sides.map(([name,sign,e],i)=>{const ns=-sign,inner=r(ns*(poseBy.get(name+'-input').position[2]-parentBy.get(name+'-input').position[2])),o=outer[i],lower=141.5+inner,upper=144.5+o,c=joiner[i]==='minimum'?lower:joiner[i]==='maximum'?upper:142;
  if(c<lower-1e-7||c>upper+1e-7)throw Error('Coupler axial retention interval changed.');
  const tip=e+inner,outerTip=155+o,innerKey=[tip-117,tip-2],outerKey=[outerTip+2,outerTip+q.outerLength-2],innerPocket=[c-30,c-10],outerPocket=[c+10,c+30],wheelFloat=base.wheelFloatLdu,
   sourceTyreOut=q.fixture.trackStuds*10+42+o+wheelFloat,sourceTyreIn=q.fixture.trackStuds*10-42+o+wheelFloat,wheelOuterTip=outerTip+q.outerLength;
  const row={side:name,innerShiftLdu:inner,outerShiftLdu:o,couplerCentreLdu:c,retainedIntervalLdu:[lower,upper],innerKeyOverlapLdu:r(overlap(innerKey,innerPocket)),outerKeyOverlapLdu:r(overlap(outerKey,outerPocket)),innerBlindMarginLdu:r(innerPocket[1]-tip),outerBlindMarginLdu:r(outerTip-outerPocket[0]),innerStopGapLdu:r(c-lower),outerStopGapLdu:r(upper-c),tipProtrusionBeyondTyreLdu:r(Math.max(0,wheelOuterTip-sourceTyreOut)),minimumSupportTyreGapLdu:r(Math.min(...support.slice(i*2,i*2+2).map(f=>sourceTyreIn-(208.5+f))))};
  if(row.innerKeyOverlapLdu<9.5||row.outerKeyOverlapLdu<9.5||row.innerBlindMarginLdu<.5||row.outerBlindMarginLdu<.5||row.tipProtrusionBeyondTyreLdu>10||row.minimumSupportTyreGapLdu<.5)throw Error('Wide split shaft source interval guard failed '+JSON.stringify(row));
  seat.push(row);return {name,ns,inner,outer:o,c,si:i};
 });
 const records=q.records.map(p=>{const z=shifts.find(x=>p.id.startsWith(x.name+'-'));if(!z)return copy(poseBy.get(p.id)||p);
  const name=z.name,src=poseBy.get(p.id);let dz=0,original=p;
  if(p.id===name+'-input'||p.id===name+'-coupler-inner-stop')dz=z.ns*z.inner;
  else if(p.id===name+'-drive-coupler')dz=z.ns*(z.c-142);
  else if(p.id===name+'-input-outer'||p.id.startsWith(name+'-outboard-bearing-'))dz=z.ns*z.outer;
  else if(p.id.startsWith(name+'-support-')){const i=p.id.startsWith(name+'-support--2')?0:1;dz=z.ns*support[z.si*2+i];}
  else if(p.id.startsWith(name+'-wheel-')){original=src;dz=z.ns*(z.outer-z.inner);}
  else if(src)original=src;
  return {...copy(original),position:original.position.map((v,i)=>r(v+(i===2?dz:0)))};
 });
 return {fixture:q.fixture,records,pose:parentPose+'-o'+outer.join('_')+'-j'+joiner.join('_')+'-s'+support.join('_'),shift:base.shift,wheelFloatLdu:base.wheelFloatLdu,candidate:{mates:q.mates,pinionRetained:q.parent.pinionRetained},seat,...flags};
}
module.exports={assess,pose,tracks,flags};

/* v1.04: retained real rear bevel pinion, differential packaging and
 * double-Cardan route feasibility. A gear pitch proposal is not a mesh.
 * Differential and joint inventory are prospective, never installed/exported
 * as vehicle parts until their complete contacts and clearances are modeled. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-sprung-steering'):root.TechnicSprungSteering,local?require('./car-gear-transmission'):root.TechnicGearTransmission);
 if(local)module.exports=api;else root.TechnicRearDrive=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,Pack,SS,G){
 'use strict';
 const E=1e-7,R=Math.PI/180,X=[1,0,0],Z=[0,0,1],g=.05,copy=o=>JSON.parse(JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),round=n=>Math.round(n*1e6)/1e6||0,
 freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;},
 policy=Object.freeze({minimumSweptGapStuds:.025,shaftFloatEachDirectionStuds:.05,gearRelativeFloatStuds:.05,minimumUsableKeyStuds:.85,selectedSocketInsertionStuds:.75,socketMinimumInsertionStuds:.6,socketMaximumInsertionStuds:.9,maximumWheelAxleExtensionsStuds:4,maximumPinionStations:24,maximumShaftVariants:16,maximumJointAngleDegrees:30,constantLengthToleranceStuds:1e-6,jointHalfLengthStuds:1.5,jointRadiusStuds:.5,routePaddingStuds:.05,routeSegments:8,maximumDifferentialStations:12}),
 // LDraw 65414c01 is a shortcut, NOT a purchasable part or part placement.
 // Source identities and conservative original envelopes only; no CAD triangles.
 evidence=freeze({differential:{assemblyReference:'65414c01',carrier:'65414',ring:'65413',ringTeeth:28,internalGear:'6589',internalGearCount:5,prospectiveInventory:[{id:'65414',quantity:1},{id:'65413',quantity:1},{id:'6589',quantity:5}],widthStuds:3,caseRadiusBoundStuds:1.5,ringRadiusBoundStuds:2,source:'https://library.ldraw.org/parts/11789',caseSource:'https://library.ldraw.org/parts/11788',ringSource:'https://library.ldraw.org/parts/11787',sideGearSource:'https://library.ldraw.org/parts/11864',author:'Philippe Hurbain (LDraw assembly/casing/ring); Jeroen Ottens (side gear)',license:'CC BY 4.0',geometryStatus:'conservative packaging only; internal contact and exact external bevel mesh not modeled'},pinion:{id:'32270',teeth:12,source:'https://library.ldraw.org/parts/5668',geometryStatus:'existing nominal keyed double-bevel gear'},universalJoint:{assemblyReference:'61903',catalogueAssembly:'62520c01',lengthStuds:3,source:'https://library.ldraw.org/parts/11177',endSource:'https://library.ldraw.org/parts/11291',author:'Philippe Hurbain',license:'CC BY 4.0',geometryStatus:'nominal centered hinge and conservative socket model; insertion/angle limits are design assumptions, not measured tolerances'}}),
 scope='A real retained 12T double-bevel pinion on the accepted longitudinal axle, with continuous earlier motion and exact joints preserved. Differential packaging uses original conservative bounds of the source-identified 65414/65413/5×6589 assembly; dual universal-joint routes use exact trigonometric span and equal-angle conditions. Proposed differential, socket and half-shaft hardware is NOT installed, does not enter the vehicle BOM, and does not establish perpendicular tooth mesh, support, spin, axle retention, torque, assembly access, load or physical buildability.',
 mk=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:X,along:Z,colour_key:'unspecified'}),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,boxes=p=>cells(C.place(p)).map(c=>c.box),key=m=>JSON.stringify(m),
 gap=(a,b)=>Math.max(...a.min.map((n,i)=>Math.max(n-b.max[i],b.min[i]-a.max[i]))),hit=(a,b)=>gap(a,b)<-E,
 box=(centre,half)=>({min:centre.map((v,i)=>v-half[i]),max:centre.map((v,i)=>v+half[i])}),expandX=(b,f)=>({min:[b.min[0]-f,...b.min.slice(1)],max:[b.max[0]+f,...b.max.slice(1)]}),
 /* Keep the validated longitudinal drivetrain search separate from the dedicated transverse 32L rear-axle solver. */
 axleDefs=P.catalog.filter(p=>p.kind==='axle'&&p.id!=='50450').sort((a,b)=>a.length-b.length),
 finiteVec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),down=n=>Math.floor(n*1e6)/1e6,up=n=>Math.ceil(n*1e6)/1e6;
 function context(c,target,sourceAware=false){
   const validation=C.validateAssembly(c.placements),by=new Map(c.placements.map(p=>[p.id,C.place(p)])),bounds=SS.envelopes(c.placements,c.kinematics,c.pairs,c.summary.motion,sourceAware),d=target.dimensions,limits={min:[0,0,-d.widthStuds/2],max:[d.lengthStuds,d.heightStuds,d.widthStuds/2]},zones=c.summary.remainingZones.filter(z=>z.id!=='rear-drive'&&z.status!=='withheld');
   const inTarget=b=>b.min.every((n,i)=>n>=limits.min[i]-E&&b.max[i]<=limits.max[i]+E)&&(!target.grid||Pack.hullBox(target,b).inside);
   const protectedHits=b=>zones.filter(z=>hit(b,z.box)).map(z=>'reserved:'+z.id);
   return {c,target,validation,by,bounds,zones,inTarget,protectedHits,swept:bounds.filter(q=>q.group!=='fixed')};
 }
 function pinion(ctx){
   const drive=ctx.by.get('drive-shaft'),stop=ctx.by.get('drive-high-stop');if(!drive||!stop||drive.axis[0]!==1||stop.position[0]<=drive.position[0])return {ok:false,reason:'No supported high-X longitudinal output',attempts:0};
   const [x,y,z]=drive.position,tip=x+drive.def.length/2,lowFace=stop.position[0]+P.byId[stop.part].length/2,parentKeys=new Set(ctx.validation.mates.map(key));
   let attempts=0;const rejected=[];
   for(let gx=Math.ceil((lowFace+1.05-E)*2)/2;gx+1.05<=tip+E;gx+=.5){
     if(++attempts>policy.maximumPinionStations)break;
     const added=[mk('rear-pinion','32270',gx,y,z),mk('rear-pinion-low','4265c',gx-.8,y,z),mk('rear-pinion-high','4265c',gx+.8,y,z)],raw=ctx.c.placements.concat(added),v=C.validateAssembly(raw),newMates=v.mates.filter(m=>!parentKeys.has(key(m)));
     if(!v.ok||v.components.length!==1||!ctx.validation.mates.every(m=>v.mates.some(q=>key(q)===key(m)))||newMates.length!==3||!added.every(p=>newMates.some(m=>m.shaft===drive.id&&m.host===p.id&&m.type==='keyed'))){rejected.push({centreX:gx,reason:'Exact seated pinion and two keyed stops fail neutral audit'});continue;}
     const envelopes=added.flatMap(p=>boxes(p).map(b=>expandX(b,p.part==='32270'?2*g:g)));
     if(envelopes.some(b=>!ctx.inTarget(b)||ctx.protectedHits(b).length||ctx.swept.some(q=>gap(b,q.box)<policy.minimumSweptGapStuds-E))){rejected.push({centreX:gx,reason:'Target, reserved bay or prior motion obstructs floating pinion'});continue;}
     // Relative float: the original shaft and keyed stops translate together.
     // Gear alone may slide an additional ±g between its two stop faces.
     const all=new Map(raw.map(p=>[p.id,C.place(p)])),own=new Set(['drive-shaft','drive-low-stop','drive-high-stop','train-main-gear','train-main-gear-low','train-main-gear-high',...added.map(p=>p.id)]),otherFloat=new Set(['train-input-shaft','train-input-low','train-input-high','train-input-gear','train-input-gear-low','train-input-gear-high']);
     let clear=true;
     for(const p of added){
       const part=all.get(p.id),port=part.ports[newMates.find(m=>m.host===p.id).port],rel=p.part==='32270'?g:0;
       if(port.center[0]-port.depth/2-rel<x-drive.def.length/2-E||port.center[0]+port.depth/2+rel>tip+E)clear=false;
       for(const [id,h] of all){if(id===p.id||id===drive.id)continue;const shared=own.has(id),af=rel+(shared?0:g),bf=shared?(id==='train-main-gear'||id==='rear-pinion'?g:0):otherFloat.has(id)?(id==='train-input-gear'?2*g:g):0;
         if(cells(part).some(a=>cells(h).some(b=>hit(expandX(a.box,af),expandX(b.box,bf)))))clear=false;
       }
     }
     if(!clear){rejected.push({centreX:gx,reason:'Independent axial float, retained bore or fixed clearance failed'});continue;}
     return {ok:true,placements:M.validate(raw),validation:v,attempts,rejected,summary:{pinionId:'rear-pinion',pinionPart:'32270',pinionTeeth:12,pinionCentre:[gx,y,z],pinionStops:['rear-pinion-low','rear-pinion-high'],pinionKeyedContacts:newMates,shaftFloatEachDirectionStuds:g,pinionRelativeFloatStuds:g,minimumSweptClearanceStuds:Math.floor(Math.min(...envelopes.flatMap(b=>ctx.swept.map(q=>gap(b,q.box))))*1e6)/1e6,retainedPinionInstalled:true,priorMotionPreserved:true}};
   }
   return {ok:false,attempts,rejected,reason:'No complete retained rear bevel pinion survived neutral and axial-float clearance'};
 }
 // Exact extrema of A*cos(theta)+B*sin(theta) on a bounded interval.
 function trig(A,B,lo,hi){
   const values=[A*Math.cos(lo)+B*Math.sin(lo),A*Math.cos(hi)+B*Math.sin(hi)],a=Math.atan2(B,A);
   for(let k=Math.ceil((lo-a)/Math.PI);k<=Math.floor((hi-a)/Math.PI);k++){const t=a+k*Math.PI;values.push(A*Math.cos(t)+B*Math.sin(t));}return [Math.min(...values),Math.max(...values)];
 }
 // Differential law for an ideal symmetric open carrier. Positive output
 // angles are measured about the SAME global Z direction (not outwards).
 function differentialSpeeds(input,split,orientation=1){
   if(!Number.isFinite(input)||!Number.isFinite(split)||![1,-1].includes(orientation))throw Error('Invalid ideal differential speed request');
   const carrier=input*orientation*12/28;return {input,carrier,left:carrier+split,right:carrier-split,ratioMagnitude:12/28,orientation,model:'ideal symmetric open differential; sign convention only',actualMeshVerified:false};
 }
 function movingPointBounds(wheel,pivot,lo,hi){
   const dx=wheel[0]-pivot[0],dy=wheel[1]-pivot[1],xr=trig(dx,-dy,lo,hi),yr=trig(dy,dx,lo,hi);
   return {min:[pivot[0]+xr[0],pivot[1]+yr[0],wheel[2]],max:[pivot[0]+xr[1],pivot[1]+yr[1],wheel[2]]};
 }
 function route(fixed,wheel,pivot,range,obstacles=[],side=1){
   if(![fixed,wheel,pivot].every(finiteVec)||!range||![range.minDegrees,range.maxDegrees].every(Number.isFinite)||range.minDegrees>range.maxDegrees||range.minDegrees>0||range.maxDegrees<0||range.minDegrees< -90||range.maxDegrees>90||![1,-1].includes(side))throw Error('Invalid articulated route geometry');
   const lo=range.minDegrees*R,hi=range.maxDegrees*R,dx=wheel[0]-pivot[0],dy=wheel[1]-pivot[1],fx=fixed[0]-pivot[0],fy=fixed[1]-pivot[1],dz=side*(wheel[2]-fixed[2]),q=trig(dx*fx+dy*fy,dx*fy-dy*fx,lo,hi),base=dx*dx+dy*dy+fx*fx+fy*fy,
       rmin=Math.sqrt(Math.max(0,base-2*q[1])),rmax=Math.sqrt(Math.max(0,base-2*q[0])),min=Math.hypot(dz,rmin),max=Math.hypot(dz,rmax),neutral=Math.hypot(...wheel.map((n,i)=>n-fixed[i])),angle=Math.atan2(rmax,Math.abs(dz))*180/Math.PI,spanVariation=max-min,rigid=spanVariation<=policy.constantLengthToleranceStuds,
       options=axleDefs.map(p=>({part:p.id,lengthStuds:p.length,insertionEachStuds:(p.length-neutral+2*policy.jointHalfLengthStuds)/2})).filter(p=>p.insertionEachStuds>=policy.socketMinimumInsertionStuds-E&&p.insertionEachStuds<=policy.socketMaximumInsertionStuds+E).map(p=>({...p,insertionEachStuds:round(p.insertionEachStuds)})),
       reasons=[];
   if(dz<=E)reasons.push('Joint centres reversed or have no outward axial separation');
   if(min<2*policy.jointHalfLengthStuds+policy.routePaddingStuds-E)reasons.push('Insufficient space for two 3L joint bodies');
   if(!rigid)reasons.push('Varying centre distance requires a real plunging/sliding coupling, not a rigid axle');
   if(angle>policy.maximumJointAngleDegrees+E)reasons.push('Joint angle exceeds conservative 30° design limit');
   if(!options.length)reasons.push('No catalogue axle length gives the assumed seated insertion at both ends');
   // Overbound every point of each segment for the complete motion interval.
   // This is intentionally conservative; same-side moving collision is not
   // inferred away. Outer yoke/socket and actual endpoints need separate tests.
   const w=movingPointBounds(wheel,pivot,lo,hi),pad=policy.jointRadiusStuds+policy.routePaddingStuds,segments=[];
   for(let i=0;i<policy.routeSegments;i++){const ts=[i/policy.routeSegments,(i+1)/policy.routeSegments],b={min:[],max:[]};
     for(let j=0;j<3;j++){const vals=ts.flatMap(t=>[fixed[j]+t*(w.min[j]-fixed[j]),fixed[j]+t*(w.max[j]-fixed[j])]);b.min.push(Math.min(...vals)-pad);b.max.push(Math.max(...vals)+pad);}segments.push(b);}
   const blockers=[...new Set(obstacles.filter(o=>segments.some(b=>hit(b,o.box))).map(o=>o.id))].sort();
   if(blockers.length)reasons.push('Continuous conservative joint/shaft corridor intersects occupied envelopes');
   return {status:reasons.length?'withheld':'nominal-geometry-route-only',minSpanStuds:round(min),maxSpanStuds:round(max),spanVariationStuds:round(spanVariation),neutralSpanStuds:round(neutral),outwardSeparationStuds:round(dz),maxJointAngleDegrees:round(angle),constantLength:rigid,parallelExternalAxes:true,equalJointAnglesByGeometry:true,phasingRequired:true,axleOptions:options,blockers,reasons,continuousEnvelopeSegments:segments.map(b=>({min:b.min.map(down),max:b.max.map(up)})),physicalFitCertified:false,installed:false};
 }
 function wheelInterface(ctx,side){
   const kin=ctx.c.kinematics.rear,sign=side==='left'?-1:1,entries=ctx.c.placements.filter(p=>kin.groups[p.id]===side&&P.byId[p.part]?.kind==='axle'&&p.axis[2]===sign&&ctx.validation.mates.some(m=>m.shaft===p.id&&m.type==='keyed'&&ctx.by.get(m.host)?.def.kind==='wheel'));
   if(entries.length!==1)return {side,status:'withheld',reason:'No unique signed rear wheel axle with keyed rim',options:[],availableKeyStuds:0,installed:false};
   const original=entries[0],shaft=ctx.by.get(original.id),oldMates=ctx.validation.mates.filter(m=>m.shaft===original.id),oldKeys=new Set(ctx.validation.mates.map(key)),out=sign*shaft.position[2]+shaft.def.length/2,oldTip=out-shaft.def.length;
   const nearest=Math.min(...oldMates.map(m=>{const port=ctx.by.get(m.host).ports[m.port];return sign*port.center[2]-port.depth/2;})),available=nearest-oldTip,range=ctx.c.summary.motion.rear.sides[side],pivot=kin.pivots[side],options=[];
   // Test each real axle substitution with its original outboard end fixed.
   for(const d of axleDefs.filter(p=>p.length>=shaft.def.length&&p.length<=shaft.def.length+policy.maximumWheelAxleExtensionsStuds)){
     const tip=out-d.length,keyLength=nearest-tip,centre=[shaft.position[0],shaft.position[1],sign*(out-d.length/2)],joint=[centre[0],centre[1],sign*(tip+policy.selectedSocketInsertionStuds-policy.jointHalfLengthStuds)],q={part:d.id,lengthStuds:d.length,addedLengthStuds:d.length-shaft.def.length,availableKeyStuds:round(keyLength),shaftCentre:centre,prospectiveJointCentre:joint,installed:false};
     if(keyLength<policy.minimumUsableKeyStuds-E){options.push({...q,status:'withheld',reason:'Insufficient exposed key for assumed socket insertion'});continue;}
     const raw=ctx.c.placements.map(p=>p.id===original.id?{...p,part:d.id,position:centre}:p),audit=C.validateAssembly(raw),added=audit.mates.filter(m=>!oldKeys.has(key(m)));
     if(!audit.ok||audit.components.length!==1||!ctx.validation.mates.every(m=>audit.mates.some(n=>same(n,m)))||added.length){
       options.push({...q,status:'withheld',reason:added.length?'New unintended bore contact would constrain existing motion':'Neutral replacement fails retained mating audit',addedContacts:added.map(m=>({shaft:m.shaft,host:m.host,port:m.port,type:m.type,movingGroup:kin.groups[m.host]??'stationary'})),issues:audit.issues.slice(0,6).map(i=>({code:i.code,parts:i.parts}))});continue;
     }
     // Added inboard shaft + full outward socket yoke; exclude only the
     // selected axle itself, not nearby frame or arm contact.
     const a=Math.min(sign*tip,sign*oldTip),b=Math.max(sign*tip,sign*oldTip),rodBox=box([centre[0],centre[1],(a+b)/2],[.25,.25,(b-a)/2]),outerYoke=box([joint[0],joint[1],joint[2]+sign*.5],[.5,.5,1]),tested=d.length>shaft.def.length?[rodBox,outerYoke]:[outerYoke],swept=tested.map(v=>SS.sweptCell(v,kin,side,range,'rear')),blockers=[];
     for(let i=0;i<tested.length;i++){const b0=tested[i],b1=swept[i];
       if(!ctx.inTarget(b1))blockers.push('estimated-vehicle-envelope');
       blockers.push(...ctx.protectedHits(b1));
       for(const [id,h] of ctx.by){if(id===original.id)continue;const sameSide=kin.groups[id]===side;if(sameSide){if(cells(h).some(c=>hit(b0,c.box)))blockers.push(id);}else if(ctx.bounds.some(c=>c.id===id&&hit(b1,c.box)))blockers.push(id);}
     }
     options.push({...q,status:blockers.length?'withheld':'nominal-socket-pocket-only',reason:blockers.length?'Added shaft or socket envelope obstructs motion':'Exact prior mates and conservative socket pocket retained; not fitted',blockers:[...new Set(blockers)].sort()});
   }
   const viable=options.find(q=>q.status==='nominal-socket-pocket-only');
   return {side,status:viable?'nominal-socket-pocket-only':'withheld',axleId:shaft.id,originalPart:shaft.part,originalLengthStuds:shaft.def.length,availableKeyStuds:round(available),originalTip:[shaft.position[0],shaft.position[1],sign*oldTip],options,selected:viable??null,reason:viable?'Prospective socket pocket only':'No catalogue axle and socket pocket preserve all exact prior contacts and clear the complete moving envelope',installed:false};
 }
 function carrierBoxes(centre,ringSide){
   const [x,y,z]=centre;return [{kind:'case',...box([x,y,z-ringSide*.5],[1.5,1.5,1])},{kind:'ring',...box([x,y,z+ringSide],[2,2,.5])}];
 }
 function differentialReview(ctx,pinionSummary){
   const [gx,y,z]=pinionSummary.pinionCentre,interfaces=['left','right'].map(side=>wheelInterface(ctx,side)),stations=[],occupied=ctx.bounds,used=new Set(ctx.validation.mates.map(m=>m.host+':'+m.port));
   // Candidate offsets only; do not claim a bevel pitch mesh from geometry.
   // Ring-side and longitudinal approach are explicitly competing layouts.
   for(const dx of [2,-2,1.5,-1.5,2.5,-2.5])for(const ringSide of [1,-1]){
     if(stations.length>=policy.maximumDifferentialStations)break;
     const centre=[gx+dx,y,z],footprint=carrierBoxes(centre,ringSide),blockers=[];
     for(const f of footprint){
       if(!ctx.inTarget(f))blockers.push('estimated-vehicle-envelope');
       blockers.push(...ctx.protectedHits(f));
       // Only the intended pinion/ring tooth zone may overlap provisionally.
       // Never exempt the axle, stops or case. Mesh is still unverified.
       for(const o of occupied)if(!(f.kind==='ring'&&o.id===pinionSummary.pinionId)&&hit(f,o.box))blockers.push(o.id);
     }
     const supports=[-1,1].map(s=>{const b=[centre[0],centre[1],centre[2]+s*2],ports=[...ctx.by.values()].filter(p=>!ctx.c.kinematics.front.groups[p.id]&&!ctx.c.kinematics.rear.groups[p.id]&&!ctx.c.pairs.some(q=>q.id===p.id)).flatMap(p=>p.ports).filter(p=>p.type==='round'&&Math.abs(p.axis[2])===1&&Math.abs(p.depth-1)<E&&p.center.every((n,i)=>Math.abs(n-b[i])<E)&&!used.has(p.owner+':'+p.index));return {centre:b,availableFixedPorts:ports.map(p=>({host:p.owner,port:p.index})),installed:false};});
     const routes=interfaces.map(w=>{const sign=w.side==='left'?-1:1,fixed=[centre[0],centre[1],z+sign*(2.5+policy.jointHalfLengthStuds+policy.routePaddingStuds)],wheel=w.selected?.prospectiveJointCentre??(w.originalTip?[w.originalTip[0],w.originalTip[1],w.originalTip[2]+sign*(policy.selectedSocketInsertionStuds-policy.jointHalfLengthStuds)]:null);
       if(!wheel)return {side:w.side,status:'withheld',reasons:['No rear wheel axis identified'],installed:false};
       const r=route(fixed,wheel,ctx.c.kinematics.rear.pivots[w.side],ctx.c.summary.motion.rear.sides[w.side],occupied.filter(o=>o.id!==w.axleId),sign),targetClear=r.continuousEnvelopeSegments.every(ctx.inTarget);
       const reasons=[...r.reasons,...(w.selected?[]:['No validated wheel socket pocket']),...(targetClear?[]:['Continuous route leaves recovered vehicle envelope'])];return {side:w.side,...r,fixedJointCentre:fixed,wheelJointNeutralCentre:wheel,status:reasons.length?'withheld':'nominal-geometry-route-only',reasons};
     });
     const unique=[...new Set(blockers)].sort(),score=unique.length*10+supports.filter(s=>!s.availableFixedPorts.length).length*5+routes.reduce((n,r)=>n+r.reasons.length,0);
     stations.push({centre,ringSide,offsetFromPinionStuds:dx,footprint,blockers:unique,existingSupportPorts:supports,routes,envelopeClear:!unique.length,score,status:'proposal-only',meshVerified:false,installed:false});
   }
   stations.sort((a,b)=>a.score-b.score||Math.abs(a.offsetFromPinionStuds-2)-Math.abs(b.offsetFromPinionStuds-2)||b.ringSide-a.ringSide);
   return {status:'withheld-uninstalled',stationTrials:stations.length,clearFootprints:stations.filter(s=>s.envelopeClear).length,nominalDualRouteOptions:stations.filter(s=>s.envelopeClear&&s.routes.every(r=>r.status==='nominal-geometry-route-only')&&s.existingSupportPorts.every(p=>p.availableFixedPorts.length)).length,reason:'Carrier supports, actual bevel contact, articulated joint seats and both complete rotating output paths must be verified before installation',wheelInterfaces:interfaces,stations,idealRatioMagnitude:12/28,law:'left + right = 2 × carrier (same global axis convention)',prospectiveAssembly:copy(evidence.differential),installedDifferential:false,installedHalfShafts:0,driveToWheelsVerified:false,physicalFitCertified:false};
 }
 // Co-design a longer real longitudinal shaft only when the original stub
 // cannot hold the pinion. Preserve the whole original shaft interval,
 // all exact mates and full bore engagement under independent axial float.
 function shaftVariants(ctx){
   const old=ctx.by.get('drive-shaft'),stop=ctx.by.get('drive-high-stop');if(!old||!stop)return [];
   const [x,y,z]=old.position,lo=x-old.def.length/2,hi=x+old.def.length/2,
     requiredTip=stop.position[0]+P.byId[stop.part].length/2+2.1,oldKeys=new Set(ctx.validation.mates.map(key)),opts=[];
   for(const d of axleDefs.filter(p=>p.length>old.def.length)){
     for(let nx=Math.ceil((Math.max(hi,requiredTip)-d.length/2-E)*2)/2;nx-d.length/2<=lo+E;nx+=.5)opts.push({part:d.id,position:[nx,y,z],length:d.length});
   }
   opts.sort((a,b)=>a.length-b.length||Math.abs(a.position[0]-x)-Math.abs(b.position[0]-x)||a.position[0]-b.position[0]);
   const out=[];
   for(const opt of opts.slice(0,policy.maximumShaftVariants)){
     const raw=ctx.c.placements.map(p=>p.id===old.id?{...p,part:opt.part,position:opt.position}:p),shaft=C.place(raw.find(p=>p.id===old.id)),v=C.validateAssembly(raw);
     if(!v.ok||v.components.length!==1||v.mates.length!==ctx.validation.mates.length||v.mates.some(m=>!oldKeys.has(key(m))))continue;
     const mates=v.mates.filter(m=>m.shaft===old.id),b=expandX(shaft.rod.box,g),ends=[opt.position[0]-opt.length/2,opt.position[0]+opt.length/2];
     if(!ctx.inTarget(b)||ctx.protectedHits(b).length||ctx.swept.some(q=>gap(q.box,b)<policy.minimumSweptGapStuds-E))continue;
     if(mates.some(m=>{const p=ctx.by.get(m.host).ports[m.port],rel=m.type==='free-rotation'||m.host==='train-main-gear'?g:0;return p.center[0]-p.depth/2-rel<ends[0]-E||p.center[0]+p.depth/2+rel>ends[1]+E;}))continue;
     let clear=true;
     for(const [id,h] of ctx.by){if(id===old.id)continue;const otherFloat=id.startsWith('train-input-')&&id!=='train-input-shaft'? (id==='train-input-gear'?2*g:g):id==='train-input-shaft'?g:0;
       if(cells(h).some(c=>!mates.some(m=>m.host===id&&m.port===c.port?.index)&&hit(b,expandX(c.box,otherFloat))))clear=false;
     }
     if(clear)out.push({placements:raw,replan:{before:{part:old.part,position:old.position},after:{part:opt.part,position:opt.position},exactPriorMates:true}});
   }
   return out;
 }
 function solve(c,target){
   if(!c?.placements?.length)return {ok:false,reason:'No accepted retained gear stage',attempts:0};
   const ctx=context(c,target);if(!ctx.validation.ok||ctx.validation.components.length!==1)return {ok:false,reason:'Invalid neutral parent',attempts:0};
   let p=pinion(ctx),replan=null,variantTrials=0;const rejected=p.rejected??[];
   if(!p.ok)for(const a of shaftVariants(ctx)){variantTrials++;const trial=pinion(context({...c,placements:a.placements},target));if(trial.ok){p=trial;replan=a.replan;break;}rejected.push(...(trial.rejected??[]));}
   if(!p.ok)return {...p,variantTrials,rejected};
   const next={...c,placements:p.placements},review=differentialReview(context(next,target),p.summary);
   return {...p,summary:{...p.summary,shaftReplan:replan,shaftVariantTrials:variantTrials,differential:review,remainingZones:copy(c.summary.remainingZones),gearStagePreserved:true,engineCoupled:false,driveToWheelsVerified:false,physicalFitCertified:false,targetEvidence:target.grid?'sampled-envelope':'dimensional-bench-envelope'}};
 }
 // Source-aware rear pinion integration with a coordinated upstream
 // gear/shaft search if the retained output tip is too short.
 function solveSource(drive,gear,target){
   if(!drive?.sourceDriveEvidence||!gear?.sourceGearEvidence?.gear||!gear.placements?.length)return {ok:false,reason:'No accepted source-body gear stage',attempts:0,physicalFitCertified:false};
   const c={...gear,summary:{...gear.summary,...gear.sourceGearEvidence.gear}},ctx=context(c,target,true),stop=ctx.by.get('drive-high-stop');
   if(!ctx.validation.ok||ctx.validation.components.length!==1||!stop)return {ok:false,reason:'Invalid retained source gear parent',attempts:0,physicalFitCertified:false};
   let p=pinion(ctx),replanned=null,gearReplan=null,variantTrials=0,rejected=[...p.rejected??[]];
   if(!p.ok){
     const minTip=Math.ceil((stop.position[0]+stop.def.length/2+1.05-E)*2)/2+1.05;
     for(const option of G.sourceOutputAlternatives(drive,gear,target,minTip)){
       variantTrials++;const candidate={...c,placements:option.placements,summary:{...c.summary,...option.summary}},trial=pinion(context(candidate,target,true));
       if(trial.ok){p=trial;replanned=option;gearReplan=option.outputReplan;break;}
       rejected.push(...trial.rejected??[]);
     }
   }
   if(!p.ok)return {...p,variantTrials,rejected,physicalFitCertified:false};
   const next={...c,placements:p.placements,summary:{...c.summary,...replanned?.summary}},review=differentialReview(context(next,target,true),p.summary);
   return {...p,summary:{...p.summary,gearStage:copy(replanned?.summary??gear.sourceGearEvidence.gear),gearOutputReplan:gearReplan,gearVariantTrials:variantTrials,differential:review,remainingZones:copy(c.summary.remainingZones),gearStagePreserved:true,engineCoupled:false,driveToWheelsVerified:false,physicalFitCertified:false,targetEvidence:target.grid?'sampled-envelope':'dimensional-bench-envelope'}};
 }
 function generate(parent){
   const target=parent.parent.parent.mechanical.study.target,candidates=parent.candidates.map(p=>{
     const id='rear-drive-'+p.summary.packageId,label=p.label+' · retained rear bevel pinion';let r;try{r=solve(p,target);}catch(e){r={ok:false,reason:'Rear-drive study failed: '+e.message,attempts:0};}
     if(!r.ok)return {id,label,placements:[],summary:{id,label,packageId:p.summary.packageId,parentId:p.id,status:'withheld',parts:0,installedRearPinions:0,attempts:r.attempts,rejected:r.rejected??[],reason:r.reason,physicalFitCertified:false}};
     return {id,label,placements:r.placements,kinematics:copy(p.kinematics),pairs:copy(p.pairs),summary:{id,label,packageId:p.summary.packageId,parentId:p.id,status:'nominal-retained-rear-pinion',parts:r.placements.length,installedRearPinions:1,installedGears:3,installedShocks:2,installedWheels:4,attempts:r.attempts,rejected:r.rejected??[],motion:copy(p.summary.motion),response:copy(p.summary.response),phase:copy(p.summary.phase),...r.summary}};
   });return {parent,candidates,summary:{schema:'technic-rear-drive-integration-v1',status:candidates.some(c=>c.placements.length)?'nominal-retained-rear-pinion-candidates':'withheld',candidates:candidates.map(c=>c.summary),policy,evidence:copy(evidence),scope,completedVehicle:false,physicalFitCertified:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(q=>q.id===id),p=study.parent.candidates.find(q=>q.id===c?.summary.parentId);if(!c?.placements.length||!p)throw Error('Choose a generated retained rear pinion.');
   const parent=G.exportStudy(study.parent,p.id),fresh=generate({...study.parent,candidates:[p]}).candidates[0];if(!fresh.placements.length||!same(fresh.placements,c.placements)||!same(fresh.summary,c.summary)||!same(fresh.kinematics,c.kinematics)||!same(fresh.pairs,c.pairs))throw Error('Rear-drive placement or evidence changed.');
   return {schema:'technic-rear-drive-study-v1',candidateId:id,parentId:p.id,placements:fresh.placements,bom:M.bom(fresh.placements),validation:C.validateAssembly(fresh.placements),kinematics:fresh.kinematics,mounts:parent.mounts,shockMounts:parent.shockMounts,motion:fresh.summary.motion,review:fresh.summary,scope,physicalFitCertified:false,completedVehicle:false,buildabilityPromoted:false};
 }
 function pose(c,angles){const raw=G.pose(c,angles);if(angles.input===undefined)return raw;const a=(c.summary.phase.outputPhaseDegrees-angles.input)*R;return raw.map(p=>p.id.startsWith('rear-pinion')?{...p,along:[0,-Math.sin(a),Math.cos(a)]}:p);}
 return Object.freeze({generate,exportStudy,solve,solveSource,pose,route,differentialSpeeds,policy,evidence,scope});
});

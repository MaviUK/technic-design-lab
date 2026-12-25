/* v0.99 source-bounded telescoping shock and retained axle mounting study.
 * Original geometry and kinematics; no measured specimen or physical fit claim.
 * A failed mount never becomes part of a vehicle or its inventory. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,local?require('./car-suspension-integration'):root.TechnicSuspensionIntegration);
 if(local)module.exports=api;else root.TechnicShockIntegration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,Rear,Suspension){
 'use strict';
 const E=1e-7,R=Math.PI/180,Z=[0,0,1],X=[1,0,0],round=n=>Math.round(n*1000000)/1000000||0,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),
   part=(id,part,position)=>({id,part,position,axis:Z,along:X,colour_key:'unspecified'}),
   policy=Object.freeze({maximumPairsPerSide:64,maximumAngleDegrees:20,minimumBumpStuds:.25,minimumDroopStuds:.25,strokeEndMarginStuds:.125,maximumMountGapStuds:2}),
   scope='Original nominal 73129 (731c05) telescoping shock fit search. Published independent overall compression observation and LDraw extended eye spacing give a provisional 4.5–5.5 stud eye range; a 0.125 stud end margin is required. Exact retained axle contacts, conservative full 1L axial eye and capsule envelopes, and nominal continuous clearances are not measured tolerances, preload/load, spring rate, fatigue, damping, assembly access or physical buildability. Only accepted complete two-sided candidates include actual shocks and inventory.',
   evidence=Object.freeze({part:'73129',bricklink:'731c05',extendedEyeSpanStuds:5.5,reportedOverallExtendedStuds:6.5,reportedOverallCompressedStuds:5.5,derivedNominalCompressedEyeSpanStuds:4.5,reportedStrokeStuds:1,acceptedMinEyeSpanStuds:4.625,acceptedMaxEyeSpanStuds:5.375,measurement:'Independent 2020 comparative fixture (Phil B.); overall length difference, not our own calibrated specimen.',cadSource:'https://library.ldraw.org/parts/12250',compressionSource:'https://bricks.stackexchange.com/a/15442',cadAttribution:'Steve Bliss, CC BY 4.0',physicalStrokeVerified:false}),
   cells=p=>p.rod?[{box:p.rod.box}]:p.cells,has=(v,m)=>v.mates.some(q=>q.shaft===m.shaft&&q.host===m.host&&q.port===m.port&&q.type===m.type&&q.friction===m.friction),
   rearZone=z=>z.id.startsWith('rear-suspension-'),zoneList=c=>c.pkg.zones.map(z=>({...z,box:copy(c.summary.reallocatedBays.find(q=>q.id===z.id)?.after??z.box)})).filter(z=>z.status==='reserved'&&!rearZone(z)),
   fitRange=(n)=>n>=evidence.acceptedMinEyeSpanStuds-E&&n<=evidence.acceptedMaxEyeSpanStuds+E;
 function spanAt(a,b,pivot,angle){const q=Rear.point(a,pivot,angle*R);return Math.hypot(q[0]-b[0],q[1]-b[1]);}
 function spanRange(a,b,pivot,lo,hi){
   const dx=a[0]-pivot[0],dy=a[1]-pivot[1],bx=b[0]-pivot[0],by=b[1]-pivot[1],base=(Math.atan2(by,bx)-Math.atan2(dy,dx))/R,ts=[lo,hi];
   for(let k=-2;k<=2;k++){const t=base+k*180;if(t>lo&&t<hi)ts.push(t);}
   const ls=ts.map(t=>spanAt(a,b,pivot,t));return {min:Math.min(...ls),max:Math.max(...ls)};
 }
 // Exact face-to-face host/eye stack. Round holes remain free rotation;
 // real half/full bushes occupy each gap and retain a real axle at both ends.
 function stack(host,eyeZ,prefix,outwardAxle=false){
   const z=host.center[2],parts=[],joints=[],id=prefix+'-axle',h=[z-host.depth/2,z+host.depth/2],e=[eyeZ-.5,eyeZ+.5],ordered=[h,e].sort((a,b)=>a[0]-b[0]),gap=ordered[1][0]-ordered[0][1];
   if(gap<-E||gap>policy.maximumMountGapStuds+E||Math.abs(gap*2-Math.round(gap*2))>E)return null;
   const min=ordered[0][0]-.5,max=ordered[1][1]+.5,def=P.catalog.filter(p=>p.kind==='axle'&&p.length>=max-min-E&&p.length<=max-min+1+E).sort((a,b)=>a.length-b.length);
   let shaft=null;
   for(const d of def){for(const end of outwardAxle&&z<0&&eyeZ<0?[max-d.length,min]:[min,max-d.length]){const centre=end+d.length/2;if(Math.abs(centre*2-Math.round(centre*2))<E&&end<=min+E&&end+d.length>=max-E){shaft=part(id,d.id,[host.center[0],host.center[1],round(centre)]);break;}}if(shaft)break;}
   if(!shaft)return null;
   const add=(name,lo,len)=>{const q=part(prefix+'-'+name,len===1?'3713':'4265c',[host.center[0],host.center[1],round(lo+len/2)]);parts.push(q);joints.push({shaft:id,host:q.id,port:0,type:'keyed'});};
   parts.push(shaft);add('low-stop',min,.5);add('high-stop',max-.5,.5);
   for(let at=ordered[0][1],n=0;at<ordered[1][0]-E;n++){const len=ordered[1][0]-at>=1-E?1:.5;add('spacer-'+n,at,len);at+=len;}
   joints.push({shaft:id,host:host.host,port:host.index,type:'free-rotation'});
   return {parts,joints,shaft:id,eyeZ,gapStuds:round(gap),hostInterval:h,eyeInterval:e};
 }
 function shockPose(id,a,b){
   const d=b.map((n,i)=>n-a[i]),span=Math.hypot(...d);
   if(Math.abs(d[2])>E||span<E)throw Error('Shock eyes require coincident lateral plane');
   return {...part(id,evidence.part,a),along:d.map(n=>n/span),shockSpanStuds:span};
 }
 function mountPair(lower,upper,eyeZ,prefix,options={}){
   if(Math.abs(lower.axis[2])!==1||Math.abs(upper.axis[2])!==1||lower.type!=='round'||upper.type!=='round'||lower.host===upper.host)return null;
   const a=[lower.center[0],lower.center[1],eyeZ],b=[upper.center[0],upper.center[1],eyeZ],span=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(!fitRange(span))return null;
   const low=stack(lower,eyeZ,prefix+'-lower',options.outwardAxle),high=stack(upper,eyeZ,prefix+'-upper',options.outwardAxle);if(!low||!high)return null;
   const id=prefix+'-shock',shock=shockPose(id,a,b),expected=[...low.joints,...high.joints,{shaft:low.shaft,host:id,port:0,type:'free-rotation'},{shaft:high.shaft,host:id,port:1,type:'free-rotation'}];
   return {id,lower:{host:lower.host,port:lower.index,centre:a},upper:{host:upper.host,port:upper.index,centre:b},moving:low.parts,fixed:high.parts,shock,expected,lowerStack:low,upperStack:high};
 }
 const pointBox=(p,b)=>Math.hypot(...[0,1].map(i=>Math.max(b.min[i]-p[i],p[i]-b.max[i],0)));
 function pointSegment(p,a,b){const d=b.map((n,i)=>n-a[i]),vv=d[0]*d[0]+d[1]*d[1],t=vv?Math.min(1,Math.max(0,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/vv)):0;return Math.hypot(p[0]-a[0]-t*d[0],p[1]-a[1]-t*d[1]);}
 function segmentBox(a,b,box){
   let lo=0,hi=1;
   for(let i=0;i<2;i++){const d=b[i]-a[i];if(Math.abs(d)<E){if(a[i]<box.min[i]||a[i]>box.max[i]){lo=1;hi=0;break;}}else{const x=(box.min[i]-a[i])/d,y=(box.max[i]-a[i])/d;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));}}
   if(lo<=hi)return 0;
   return Math.min(pointBox(a,box),pointBox(b,box),...[box.min[0],box.max[0]].flatMap(x=>[box.min[1],box.max[1]].map(y=>pointSegment([x,y],a,b))));
 }
 // Continuous capsule vs conservative XY boxes. The shock axis is the
 // segment joining a rotating lower eye and a stationary upper eye. Every
 // point on that segment moves no faster than its moving endpoint.
 function screen(raw,kin,side,pair,zones,minDegrees,maxDegrees,options={}){
   const radius=options.radialEnvelopeStuds??.5,halfWidth=options.halfWidthStuds??.5,depthLimit=options.relativeFrame?8:3,bushRadius=options.halfBushSourceRadiusStuds,axleRadius=options.fiveAxleSourceRadiusStuds;
   if(!Number.isFinite(radius)||radius<.5||!Number.isFinite(halfWidth)||halfWidth<.5)throw Error('Invalid conservative shock envelope');
   if(bushRadius!==undefined&&(!Number.isFinite(bushRadius)||bushRadius<.45))throw Error('Invalid source half-bush envelope');
   if(axleRadius!==undefined&&(!Number.isFinite(axleRadius)||axleRadius<.3))throw Error('Invalid source 5L axle envelope');
   const pivot=kin.pivots[side],a=pair.lower.centre,b=pair.upper.centre,z=a[2],speed=Math.hypot(a[0]-pivot[0],a[1]-pivot[1]),
     shapes=[...raw.flatMap(p=>cells(C.place(p)).map(c=>{const disk=bushRadius!==undefined&&p.part==='4265c'&&c.bushRadius&&Math.abs(c.port.axis[2])===1?{centre:c.port.center,radius:bushRadius}:axleRadius!==undefined&&p.part==='32073'&&Math.abs(p.axis[2])===1?{centre:p.position,radius:axleRadius}:null;return {id:p.id,box:disk?{min:[disk.centre[0]-disk.radius,disk.centre[1]-disk.radius,c.box.min[2]],max:[disk.centre[0]+disk.radius,disk.centre[1]+disk.radius,c.box.max[2]]}:c.box,g:kin.groups[p.id],disk};})),...zones.map(q=>({id:'reserved:'+q.id,box:q.box}))].filter(s=>Math.min(s.box.max[2],z+halfWidth)-Math.max(s.box.min[2],z-halfWidth)>E&&!([pair.lowerStack.shaft,pair.upperStack.shaft].includes(s.id)));
   // Other-side moving geometry may not be treated as fixed unless its
   // entire invariant Z interval is disjoint from this shock.
   if(shapes.some(s=>s.g&&s.g!==side))return {ok:false,reason:'Opposite moving group not laterally separated from shock'};
   for(const s of shapes){const {min,max}=s.box;s.corners=[min[0],max[0]].flatMap(x=>[min[1],max[1]].map(y=>[x,y,0]));s.speed=s.g?Math.max(...s.corners.map(q=>Math.hypot(q[0]-pivot[0],q[1]-pivot[1]))):0;}
   let checks=0,intervals=0,planeBounds=0,nominalTangency=false;
   // Exact extrema of the rotating lower eye along a fixed axis. A
   // separating plane for both endpoints also bounds the whole capsule,
   // including tangency; do not use this shortcut for moving obstacles.
   function axisRange(i,lo,hi,relative=false){
     const rotating=relative?b:a,fixed=relative?a:b;if(relative)[lo,hi]=[-hi,-lo];
     const dx=rotating[0]-pivot[0],dy=rotating[1]-pivot[1],base=Math.atan2(i===0?-dy:dx,i===0?dx:dy)/R,ts=[lo,hi];
     for(let k=-2;k<=2;k++){const t=base+k*180;if(t>Math.min(lo,hi)&&t<Math.max(lo,hi))ts.push(t);}
     const v=ts.map(t=>Rear.point(rotating,pivot,t*R)[i]);v.push(fixed[i]);return [Math.min(...v),Math.max(...v)];
   }
   function separatingPlane(box,lo,hi,relative=false){
     for(let i=0;i<2;i++){const [min,max]=axisRange(i,lo,hi,relative),gap=Math.max(box.min[i]-max-radius,min-box.max[i]-radius);
       if(gap>=-E){planeBounds++;if(gap<=E)nominalTangency=true;return true;}
     }return false;
   }
   function interval(lo,hi,depth=0){
     const lengths=spanRange(a,b,pivot,Math.min(lo,hi),Math.max(lo,hi));
     const mid=(lo+hi)/2,half=Math.abs(hi-lo)*R/2,q=Rear.point(a,pivot,mid*R);
     let blocker=!fitRange(lengths.min)||!fitRange(lengths.max)?{reason:'Reported stroke end margin',minSpanStuds:round(lengths.min),maxSpanStuds:round(lengths.max)}:null;
     if(!blocker)for(const s of shapes){checks++;
       const relative=!!s.g&&!!options.relativeFrame;
       if(options.analyticPlane&&(!s.g||relative)&&separatingPlane(s.box,lo,hi,relative))continue;
       // For an obstacle moving with the lower eye, transform the whole
       // capsule into that obstacle's original frame. This preserves distances
       // exactly; the lower eye and obstacle are stationary and only the
       // upper endpoint moves. No rotated obstacle AABB inflation is needed.
       if(relative){
         const upper=Rear.point(b,pivot,-mid*R),gap=(s.disk?pointSegment(s.disk.centre,a,upper)-s.disk.radius:segmentBox(a,upper,s.box))-radius,relativeSpeed=Math.hypot(b[0]-pivot[0],b[1]-pivot[1]);
         if(gap+E<relativeSpeed*half){blocker={reason:gap<-E?'Nominal shock envelope overlap':'Unresolved relative shock clearance bound',part:s.id,gapStuds:round(gap)};break;}
         continue;
       }
       const box=s.g?(()=>{const pts=s.corners.map(p=>Rear.point(p,pivot,mid*R));return {min:[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1]))],max:[Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))]};})():s.box;
       const gap=(s.disk&&!s.g?pointSegment(s.disk.centre,q,b)-s.disk.radius:segmentBox(q,b,box))-radius;
       if(gap+E<(speed+s.speed)*half){blocker={reason:gap<-E?'Nominal shock envelope overlap':'Unresolved shock clearance bound',part:s.id,gapStuds:round(gap)};break;}
     }
     if(!blocker){intervals++;return {ok:true,end:hi};}
     if(depth<depthLimit&&Math.abs(hi-lo)>.001){const f=interval(lo,mid,depth+1);return f.ok?interval(mid,hi,depth+1):f;}
     return {ok:false,end:lo,blocker};
   }
   function direction(limit){let end=0;const start=interval(0,0);if(!start.ok)return {end,blocker:start.blocker};while(Math.abs(end)<Math.abs(limit)-E){const v=interval(end,Math.sign(limit)*Math.min(Math.abs(limit),Math.abs(end)+1));end=v.end;if(!v.ok)return v;}return {end,blocker:null};}
   const neg=direction(minDegrees),pos=direction(maxDegrees),w=kin.wheelCentres[side],travel=t=>Rear.point(w,pivot,t*R)[1]-w[1],ds=[travel(neg.end),travel(pos.end)],lengths=spanRange(a,b,pivot,neg.end,pos.end);
   return {ok:Math.min(...ds)<=-policy.minimumDroopStuds+E&&Math.max(...ds)>=policy.minimumBumpStuds-E,minDegrees:neg.end,maxDegrees:pos.end,droopStuds:round(Math.min(0,...ds)),bumpStuds:round(Math.max(0,...ds)),minSpanStuds:round(lengths.min),maxSpanStuds:round(lengths.max),negativeBlocker:neg.blocker,positiveBlocker:pos.blocker,checkedPairs:checks,intervals,...(options.analyticPlane?{analyticPlaneBounds:planeBounds,nominalTangency}:{}),...(options.relativeFrame?{relativeFrame:true,maximumSubdivisionDepth:depthLimit}:{}),...(bushRadius!==undefined?{halfBushSourceRadiusStuds:bushRadius}:{}),...(axleRadius!==undefined?{fiveAxleSourceRadiusStuds:axleRadius}:{}),physicalFitCertified:false};
 }
 const retains=(motion,range)=>!!motion?.ok&&motion.minDegrees<=range.minDegrees+E&&motion.maxDegrees>=range.maxDegrees-E;
 function auditPair(raw,kin,side,pair,zones,range,dimensions,options={}){
   const hardware=[...pair.moving,...pair.fixed],without=[...raw,...hardware],all=[...without,pair.shock],k={...kin,groups:{...kin.groups,...Object.fromEntries(pair.moving.map(p=>[p.id,side]))}},base=C.validateAssembly(raw),v=C.validateAssembly(all);
   if(!v.ok||v.components.length!==1||!base.mates.every(m=>has(v,m))||!pair.expected.every(m=>has(v,m))||[pair.lowerStack.shaft,pair.upperStack.shaft].some(id=>v.mates.filter(m=>m.shaft===id).length!==pair.expected.filter(m=>m.shaft===id).length))return {ok:false,reason:v.issues[0]?.message??'Exact retained shock-link contacts not established'};
   const map=p=>k.groups[p]||'fixed';
   for(const m of v.mates){if(m.host===pair.id||m.shaft===pair.id)continue;if(map(m.host)!==map(m.shaft)&&!k.joints.some(q=>has({mates:[m]},q)))return {ok:false,reason:'New hardware creates undeclared moving dependency'};}
   if(dimensions&&[...hardware,pair.shock].map(C.place).some(p=>cells(p).some(c=>c.box.min[0]<-.5-E||c.box.max[0]>dimensions.lengthStuds+.5+E||c.box.min[1]<-.25-E||c.box.max[1]>dimensions.heightStuds+.5+E||c.box.min[2]<-dimensions.widthStuds/2-.5-E||c.box.max[2]>dimensions.widthStuds/2+.5+E||zones.some(z=>C.cellOverlap(c,{box:z.box})))))return {ok:false,reason:'Shock or hardware exceeds target or protected bay'};
   // Strict searches discard a source-blocked layout before the expensive
   // complete rear mechanism re-sweep; this is a rejection-only prefilter.
   if(options.requireFullRange){
     const pre=screen(without,k,side,pair,zones,range.minDegrees,range.maxDegrees,options);
     if(!retains(pre,range))return {ok:false,reason:'Source envelope does not preserve full input travel',motion:pre};
   }
   // Hardware must remain independently compatible through travel.
   const sweep=Rear.sweep(without,k,zones,policy.maximumAngleDegrees);if(!sweep.ok)return {ok:false,reason:sweep.reason};
   const rr=sweep.sides[side],min=Math.max(rr.minDegrees,range.minDegrees),max=Math.min(rr.maxDegrees,range.maxDegrees),motion=screen(without,k,side,pair,zones,min,max,options);
   if(!motion.ok)return {ok:false,reason:motion.reason??'Insufficient bidirectional shock motion',motion};
   if(options.requireFullRange&&!retains(motion,range))return {ok:false,reason:'Source envelope does not preserve full input travel',motion};
   return {ok:true,placement:pair,kin:k,motion,validation:v};
 }
 function candidatesFor(c,side,validated,options={}){
   const v=validated??C.validateAssembly(c.placements),all=c.placements.map(C.place),free=(p,q)=>q.type==='round'&&Math.abs(q.axis[2])===1&&!v.mates.some(m=>m.host===p.id&&m.port===q.index),low=all.filter(p=>c.kinematics.groups[p.id]===side).flatMap(p=>p.ports.filter(q=>free(p,q)).map(q=>({...q,host:p.id}))),upper=all.filter(p=>!c.kinematics.groups[p.id]).flatMap(p=>p.ports.filter(q=>free(p,q)).map(q=>({...q,host:p.id}))),pairs=[];let geometricPairs=0,axialPlans=0;
   for(const a of low)for(const b of upper){if(b.center[1]<=a.center[1]+.5||Math.abs(a.center[2]-b.center[2])>5)continue;const span=Math.hypot(a.center[0]-b.center[0],a.center[1]-b.center[1]);if(!fitRange(span))continue;geometricPairs++;
     // Anchor the shock plane at all physically stackable quarter-stud
     // offsets from the moving host. Reject mismatched, non-adjacent stacks.
     for(const sign of [-1,1])for(let gap=0;gap<=policy.maximumMountGapStuds+E;gap+=.5){const eyeZ=round(a.center[2]+sign*(a.depth/2+.5+gap)),p=mountPair(a,b,eyeZ,'shock-'+side,options);if(!p)continue;axialPlans++;pairs.push(p);}
   }
   pairs.sort((a,b)=>a.moving.length+a.fixed.length-b.moving.length-b.fixed.length||Math.abs(a.shock.shockSpanStuds-5)-Math.abs(b.shock.shockSpanStuds-5)||a.lower.host.localeCompare(b.lower.host)||a.lower.port-b.lower.port||a.upper.host.localeCompare(b.upper.host)||a.upper.port-b.upper.port);
   return {pairs:pairs.slice(0,policy.maximumPairsPerSide),geometricPairs,axialPlans};
 }
 function response(p,k,side,m){
   const pivot=k.pivots[side],a=p.lower.centre,b=p.upper.centre,w=k.wheelCentres[side],sign=Math.sign(w[0]-pivot[0]),dx=a[0]-pivot[0],dy=a[1]-pivot[1],bx=b[0]-pivot[0],by=b[1]-pivot[1],base=(Math.atan2(by,bx)-Math.atan2(dy,dx))/R;
   const start=m.minDegrees,end=m.maxDegrees;
   // The squared span derivative changes sign only at collinear
   // configurations. Reject any such point within the accepted interval.
   for(let i=-2;i<=2;i++){const t=base+i*180;if(t>=start-E&&t<=end+E)return {ok:false};}
   const bump=spanAt(a,b,pivot,sign>0?end:start),droop=spanAt(a,b,pivot,sign>0?start:end),neutral=spanAt(a,b,pivot,0);
   return {ok:sign!==0&&bump<neutral-.025&&droop>neutral+.025,bumpSpanStuds:round(bump),neutralSpanStuds:round(neutral),droopSpanStuds:round(droop),compressionInBumpStuds:round(neutral-bump),extensionInDroopStuds:round(droop-neutral),physicalFitCertified:false};
 }
 function build(c,source,target,options={}){
   const zones=zoneList(source),kin=c.kinematics,results=[],accepted=[],choices=[];
   for(const side of ['left','right']){
     const proposals=candidatesFor(c,side,null,options),failures={};let best=null,trials=0,valid=[];
     for(const p of proposals.pairs){trials++;let r;try{r=auditPair(c.placements,kin,side,p,zones,c.summary.motion.sides[side],target.dimensions,options);}catch(e){r={ok:false,reason:e.message};}
       if(r.ok&&options.requireResponse&&!response(p,kin,side,r.motion).ok)r={ok:false,reason:'Shock must compress monotonically in bump and extend in droop'};
       if(!r.ok){const reason=r.reason.replace(/^(shock-(?:left|right)-[^ ]+) and .+ have intersecting nominal body envelopes$/,'Shock or mount overlaps existing part');failures[reason]=(failures[reason]||0)+1;continue;}
       valid.push(r);const value=r=>Math.min(r.motion.bumpStuds,-r.motion.droopStuds);if(!best||value(r)>value(best)+E||value(r)===value(best)&&r.placement.moving.length+r.placement.fixed.length<best.placement.moving.length+best.placement.fixed.length)best=r;
     }
     results.push({side,geometricPairs:proposals.geometricPairs,axialPlans:proposals.axialPlans,trials,failures,status:best?'screened-mount':'withheld',acceptedMount:best?{lower:best.placement.lower,upper:best.placement.upper,motion:best.motion}:null});if(best)accepted.push(best);choices.push(valid.sort((a,b)=>Math.min(b.motion.bumpStuds,-b.motion.droopStuds)-Math.min(a.motion.bumpStuds,-a.motion.droopStuds)||(a.placement.moving.length+a.placement.fixed.length)-(b.placement.moving.length+b.placement.fixed.length)));
   }
   if(accepted.length!==2)return {ok:false,reason:'Both rear wheels require a source-bounded, retained, collision-screened shock mount.',results};
   function join(accepted){
   const pairs=accepted.map(p=>p.placement),k={...kin,groups:{...kin.groups,...Object.fromEntries(pairs.flatMap((p,i)=>p.moving.map(q=>[q.id,i===0?'left':'right'])))}},
     without=[...c.placements,...pairs.flatMap(p=>[...p.moving,...p.fixed])],placements=M.validate([...without,...pairs.map(p=>p.shock)]),v=C.validateAssembly(placements),fixed=C.validateAssembly(without.filter(p=>!k.groups[p.id]));
   if(!v.ok||v.components.length!==1||!fixed.ok||fixed.components.length!==1||!C.validateAssembly(c.placements).mates.every(m=>has(v,m))||!pairs.every(p=>p.expected.every(m=>has(v,m))&&[p.lowerStack.shaft,p.upperStack.shaft].every(id=>v.mates.filter(m=>m.shaft===id).length===p.expected.filter(m=>m.shaft===id).length))||v.mates.some(m=>!pairs.some(p=>p.id===m.host||p.id===m.shaft)&&(k.groups[m.host]||'fixed')!==(k.groups[m.shaft]||'fixed')&&!k.joints.some(q=>has({mates:[m]},q))))return {ok:false,reason:'Two sides do not preserve one exact connected stationary and neutral assembly.',results};
   const sweep=Rear.sweep(without,k,zones,policy.maximumAngleDegrees),sides={};if(!sweep.ok)return {ok:false,reason:sweep.reason,results};
   // Each shock and its hardware stays in an invariant Z band; verify
   // separation from the other shock as well as all other moving parts.
   if(Math.abs(pairs[0].lower.centre[2]-pairs[1].lower.centre[2])<1-E)return {ok:false,reason:'Shock swept lateral envelopes overlap.',results};
   for(const [i,side] of ['left','right'].entries()){const prior=accepted[i].motion,range=sweep.sides[side],next=screen(without,k,side,pairs[i],zones,Math.max(prior.minDegrees,range.minDegrees),Math.min(prior.maxDegrees,range.maxDegrees),options);if(!next.ok||options.requireFullRange&&!retains(next,c.summary.motion.sides[side])||options.requireResponse&&!response(pairs[i],k,side,next).ok)return {ok:false,reason:'Combined shock motion fell below travel threshold.',results};sides[side]=next;}
   return {ok:true,results,placements,validation:v,kinematics:k,pairs,motion:{sides,physicalFitCertified:false}};
   }
   if(!options.jointSearch)return join(accepted);
   // Independently best mounts can have conflicting shafts at the centre
   // of the chassis. Search both sides together; retain actual selected
   // mount reports, not the independent greedy choices.
   let jointTrials=0,jointFailures={},best=null;
   for(const left of choices[0].slice(0,8))for(const right of choices[1].slice(0,8)){
     jointTrials++;const r=join([left,right]);if(!r.ok){jointFailures[r.reason]=(jointFailures[r.reason]||0)+1;continue;}
     const score=x=>Math.min(...Object.values(x.motion.sides).flatMap(m=>[m.bumpStuds,-m.droopStuds]));
     if(!best||score(r)>score(best)||score(r)===score(best)&&r.placements.length<best.placements.length)best=r;
   }
   if(!best)return {ok:false,reason:'No jointly compatible pair of independently screened shock mounts.',results,jointTrials,jointFailures};
   return {...best,results:results.map((r,i)=>({...r,acceptedMount:{lower:best.pairs[i].lower,upper:best.pairs[i].upper,motion:best.motion.sides[r.side]}})),jointTrials,jointFailures};
 }
 // Reuse the stationary tower and moving rocker holes; replace only the
 // two audited mounts. No repair may discard any unrelated part or mate.
 function stripMounts(c){
   const pairs=c?.pairs??[],removed=new Set(),map=new Map((c?.placements??[]).map(p=>[p.id,p]));
   if(pairs.length!==2||map.size!==c?.placements?.length )return {ok:false,reason:'Two exact original mounts required'};
   for(const pair of pairs){
     const parts=[...pair.moving,...pair.fixed,pair.shock];
     if(parts.some(p=>removed.has(p.id)||!same(map.get(p.id),p)))return {ok:false,reason:'Original shock mount hardware changed'};
     parts.forEach(p=>removed.add(p.id));
   }
   const before=C.validateAssembly(c.placements),base=c.placements.filter(p=>!removed.has(p.id)),kin=copy(c.kinematics);
   if(!before.ok||before.components.length!==1||kin.joints.some(j=>removed.has(j.host)||removed.has(j.shaft)))return {ok:false,reason:'Original mount depends on non-shock kinematic joint'};
   const allowed=pairs.flatMap(p=>p.expected);
   if(before.mates.some(m=>(removed.has(m.host)||removed.has(m.shaft))&&!allowed.some(q=>has({mates:[m]},q))))return {ok:false,reason:'Original shock hardware carries another structural dependency'};
   for(const id of removed)delete kin.groups[id];
   const baseAudit=C.validateAssembly(base),retained=before.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft));
   if(!baseAudit.ok||baseAudit.components.length!==1||retained.length!==baseAudit.mates.length||retained.some(m=>!has(baseAudit,m)))return {ok:false,reason:'Mount removal changes the retained stationary or moving graph'};
   return {ok:true,base,kin,retained,removed};
 }
 function remount(c,source,target,required,options={}){
   if(!required?.left||!required?.right)return {ok:false,reason:'Complete retained motion required'};
   const stripped=stripMounts(c);if(!stripped.ok)return stripped;const {base,kin,retained,removed}=stripped,pairs=c.pairs;
   const r=build({placements:base,kinematics:kin,summary:{motion:{sides:copy(required)}}},source,target,{...options,requireFullRange:true,requireResponse:true,jointSearch:true,outwardAxle:true});
   if(!r.ok)return r;
   if(base.some(p=>!same(p,r.placements.find(q=>q.id===p.id)))||retained.some(m=>!has(r.validation,m))||!['left','right'].every(side=>retains(r.motion.sides[side],required[side])))return {ok:false,reason:'Source remount non-regression audit failed'};
   return {...r,remount:{originalParts:c.placements.length,retainedParts:base.length,retainedMates:retained.length,removedPartIds:[...removed].sort(),originalEyeCentres:pairs.map(p=>[p.lower.centre,p.upper.centre]),newEyeCentres:r.pairs.map(p=>[p.lower.centre,p.upper.centre]),requiredRange:copy(required),physicalFitCertified:false}};
 }
 function generate(suspension){
   const candidates=[],target=suspension.mechanical.study.target;
   for(const c of suspension.candidates){const id='sprung-'+c.summary.packageId,label=c.label.replace('independent rear arms','source-bounded shock fit'),source=suspension.mechanical.candidates.find(q=>q.id===c.summary.sourceCandidateId);let r={ok:false,reason:'No accepted rear linkage parent.',results:[]};
     if(c.placements.length&&source)try{r=build(c,source,target);}catch(e){r={ok:false,reason:e.message,results:[]};}
     const summary={id,label,packageId:c.summary.packageId,parentId:c.id,status:r.ok?'nominal-shock-mounted-study':'withheld',reason:r.ok?null:r.reason,results:r.results,parts:r.ok?r.placements.length:0,installedShocks:r.ok?2:0,motion:r.ok?r.motion:null,physicalFitCertified:false};
     candidates.push({id,label,placements:r.ok?r.placements:[],kinematics:r.kinematics,pairs:r.pairs,summary});
   }
   return {suspension,candidates,summary:{schema:'technic-shock-integration-v1',status:candidates.some(c=>c.placements.length)?'nominal-shock-mounted-candidates':'withheld',candidates:candidates.map(c=>c.summary),evidence,policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(q=>q.id===id),parent=study.suspension.candidates.find(q=>q.id===c?.summary.parentId),source=study.suspension.mechanical.candidates.find(q=>q.id===parent?.summary.sourceCandidateId);
   if(!c?.placements.length||!parent||!source)throw Error('Choose a generated source-bounded shock candidate.');
   Suspension.exportStudy(study.suspension,parent.id);
   const r=build(parent,source,study.suspension.mechanical.study.target);
   if(!r.ok||!same(c.placements,r.placements)||!same(c.kinematics,r.kinematics)||!same(c.pairs,r.pairs)||!same(c.summary.motion,r.motion)||!same(c.summary.results,r.results)||c.summary.parts!==r.placements.length||c.summary.installedShocks!==2)throw Error('Shock mount or motion evidence changed.');
   return {schema:'technic-source-bounded-shock-study-v1',candidateId:id,parentId:parent.id,placements:r.placements,bom:M.bom(r.placements),validation:r.validation,kinematics:r.kinematics,mounts:r.pairs,motion:r.motion,evidence,review:copy(c.summary),scope,physicalFitCertified:false,completedVehicle:false,buildabilityPromoted:false};
 }
 function pose(c,angles){
   if(!c.placements.length||!angles||Object.keys(angles).some(k=>!['left','right'].includes(k)))throw Error('Invalid shock study pose');
   for(const [side,r] of Object.entries(c.summary.motion.sides)){const t=angles[side]??0;if(!Number.isFinite(t)||t<r.minDegrees-E||t>r.maxDegrees+E)throw Error('Pose outside accepted source-bounded range');}
   const motions=Rear.pose(c.placements,c.kinematics,angles);
   return motions.map(p=>{const i=c.pairs.findIndex(q=>q.id===p.id);if(i<0)return p;const side=i===0?'left':'right',pair=c.pairs[i],q=Rear.point(pair.lower.centre,c.kinematics.pivots[side],(angles[side]??0)*R);return shockPose(pair.id,q,pair.upper.centre);});
 }
 return Object.freeze({generate,exportStudy,pose,mountPair,screen,spanRange,segmentBox,build,candidatesFor,auditPair,response,stripMounts,remount,retains,policy,evidence,scope});
});

/* v1.02: original retained longitudinal shaft on two independently pinned
 * bearing supports. Conservative moved/added envelopes preserve prior
 * articulation. No gear mesh, differential, wheel torque or certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-sprung-steering'):root.TechnicSprungSteering);
 if(local)module.exports=api;else root.TechnicSupportedDriveline=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,Pack,SS){
 'use strict';
 const E=1e-7,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),round=n=>Math.round(n*1e6)/1e6,
   policy=Object.freeze({bearingMarginStuds:4.5,maximumBearingOptions:72,maximumSupportGeometries:1600,maximumBridgeFlips:4,maximumAssemblyTrials:256,minimumBearingSpanStuds:2,axialGapStuds:.05,minimumExposedKeyStuds:.5,interfacePocketLengthStuds:.5,interfacePocketMarginStuds:.125,minimumSweptGapStuds:.025,minimumRemainingTransmissionStuds:3}),
   scope='Original longitudinal driveline input/output shaft, two round bearings on independently two-pin-supported beams, two keyed half bushes and bounded nominal axial float assuming bush grip. A rear transverse pinned bridge may be reflected across its stationary anchor layer; unchanged exact joints and full prior suspension/steering sweep are preserved. Where a full half-stud key-engagement envelope clears actual obstacles, reserve it as an uninstalled coupling pocket. Neither input nor output is coupled to a gearbox, gear mesh, differential or driven wheels. No assembly-access, measured tolerance, friction grip, load or physical fit certification.',
   mk=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'}),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,
   near=(a,b)=>Math.abs(a-b)<E,gap=(a,b)=>Math.max(...a.min.map((v,i)=>Math.max(v-b.max[i],b.min[i]-a.max[i]))),
   boxHit=(a,b)=>gap(a,b)<-E,expandX=(b,g)=>({min:[b.min[0]-g,...b.min.slice(1)],max:[b.max[0]+g,...b.max.slice(1)]}),
   mateKey=m=>JSON.stringify(m),has=(v,m)=>v.mates.some(q=>mateKey(q)===mateKey(m)),
   fixed=(c,id)=>!c.kinematics.front.groups[id]&&!c.kinematics.rear.groups[id]&&!c.pairs.some(p=>p.id===id),
   envelope=p=>cells(C.place(p)).map(c=>c.box);
 function context(c,target,sourceAware=false){
   const zones=c.summary.remainingZones,bay=zones.find(q=>q.id==='rear-drive'),transmission=zones.find(q=>q.id==='transmission'&&q.status==='reserved'),v=C.validateAssembly(c.placements),
     swept=SS.envelopes(c.placements,c.kinematics,c.pairs,c.summary.motion,sourceAware).filter(p=>p.group!=='fixed'),d=target.dimensions,body={min:[0,0,-d.widthStuds/2],max:[d.lengthStuds,d.heightStuds,d.widthStuds/2]},
     prohibited=zones.filter(z=>!['rear-drive','transmission'].includes(z.id)&&z.status!=='withheld'),memo=new Map();
   const inTarget=b=>{
     const key=JSON.stringify(b);if(memo.has(key))return memo.get(key);
     const ok=b.min.every((n,i)=>n>=body.min[i]-E&&b.max[i]<=body.max[i]+E)&&(!target.grid||Pack.hullBox(target,b).inside);memo.set(key,ok);return ok;
   };
   const clear=boxes=>boxes.every(b=>inTarget(b)&&!prohibited.some(z=>boxHit(z.box,b))&&swept.every(q=>gap(q.box,b)>=policy.minimumSweptGapStuds-E));
   return {c,target,zones,bay,transmission,v,swept,clear,inTarget,body};
 }
 // A transverse straight beam with only two (or more) fixed friction-pin
 // attachments can be reflected across their common stationary Y layer.
 // No moving/shock support, part shape, original port or anchor is changed.
 function variants(ctx){
   const {c,bay,v}=ctx,raw=c.placements,out=[{raw,relocation:null}];if(!bay)return out;
   const parts=raw.map(C.place),by=new Map(parts.map(p=>[p.id,p]));
   for(const b of parts){
     if(out.length>policy.maximumBridgeFlips)break;
     if(!fixed(c,b.id)||b.def.kind!=='beam'||Math.abs(b.along[2])!==1||Math.abs(b.axis[1])!==1||b.position[0]<bay.box.min[0]-policy.bearingMarginStuds||b.position[0]>bay.box.max[0]+policy.bearingMarginStuds)continue;
     const bm=v.mates.filter(m=>m.host===b.id||m.shaft===b.id);
     if(bm.length<2||bm.some(m=>m.host!==b.id||m.type!=='pin-joint'||!m.friction))continue;
     const anchors=[];let ok=true;
     for(const m of bm){
       const p=by.get(m.shaft),other=v.mates.filter(q=>q.shaft===m.shaft&&q.host!==b.id);
       if(!p||p.part!=='2780'||Math.abs(p.axis[1])!==1||other.length!==1||other[0].type!=='pin-joint'||!fixed(c,p.id)||!fixed(c,other[0].host)){ok=false;break;}
       const host=by.get(other[0].host),port=host.ports[other[0].port];if(!port||Math.abs(port.axis[1])!==1||!near(Math.abs(port.center[1]-b.position[1]),1)){ok=false;break;}
       anchors.push({pin:p.id,host:host.id,y:port.center[1]});
     }
     if(!ok||new Set(anchors.map(a=>a.host)).size<2||anchors.some(a=>!near(a.y,anchors[0].y)))continue;
     const dy=anchors[0].y-b.position[1];if(dy>=0)continue; // only lower an upper bridge
     const moved=raw.map(p=>p.id===b.id?{...p,position:p.position.map((n,i)=>i===1?n+2*dy:n)}:anchors.some(a=>a.pin===p.id)?{...p,position:p.position.map((n,i)=>i===1?n+dy:n)}:p);
     const ids=[b.id,...anchors.map(a=>a.pin)],boxes=moved.filter(p=>ids.includes(p.id)).flatMap(envelope);
     if(!ctx.clear(boxes))continue;
     const audit=C.validateAssembly(moved),baseKeys=new Set(v.mates.map(mateKey));if(!audit.ok||audit.mates.length!==v.mates.length||!audit.mates.every(m=>baseKeys.has(mateKey(m))))continue;
     out.push({raw:moved,relocation:{bridgeId:b.id,pinIds:anchors.map(a=>a.pin),anchorIds:anchors.map(a=>a.host),from:b.position,to:moved.find(p=>p.id===b.id).position,unchangedMates:true}});
   }return out;
 }
 // Search actual unoccupied X-normal round ports. Each new bearing beam is
 // supported by two distinct seated friction pins, not by the shaft itself.
 function supports(ctx,raw){
   const v=C.validateAssembly(raw),{c,bay}=ctx,ports=raw.filter(p=>fixed(c,p.id)).flatMap(p=>C.place(p).ports).filter(p=>p.type==='round'&&Math.abs(p.axis[0])===1&&p.depth===1&&p.center[0]>=bay.box.min[0]-policy.bearingMarginStuds&&p.center[0]<=bay.box.max[0]+policy.bearingMarginStuds&&!v.mates.some(m=>m.host===p.owner&&m.port===p.index));
   const seen=new Set(),out=[],geometries=[['32523',3],['32316',5],['32524',7],['40490',9]],centreZ=(bay.box.min[2]+bay.box.max[2])/2;
   search: for(const h of ports)for(const dir of [-1,1])for(const along of [Z,Y])for(const [id,n] of geometries)for(let i=0;i<n;i++){
     const pos=h.center.map((v,j)=>v+dir*X[j]-i*along[j]),key=JSON.stringify([id,pos,along,dir]);if(seen.has(key))continue;if(seen.size>=policy.maximumSupportGeometries)break search;seen.add(key);
     const beam=mk('drive-bearing-probe',id,pos,X,along),p=C.place(beam);
     const choices=p.ports.filter(q=>Math.abs(q.center[2]-centreZ)<=.5+E&&q.center[1]>=bay.box.min[1]-1-E&&q.center[1]<=bay.box.max[1]+E);
     if(!choices.length||!ctx.clear(envelope(beam)))continue;
     const attachments=p.ports.flatMap(q=>ports.filter(a=>near(a.center[0]+dir,q.center[0])&&near(a.center[1],q.center[1])&&near(a.center[2],q.center[2])).map(a=>({q,a})));
     for(const bore of choices){
       const pairs=[];for(let a=0;a<attachments.length;a++)for(let b=a+1;b<attachments.length;b++){const f=attachments[a],g=attachments[b];if(f.q.index===g.q.index||[f.q.index,g.q.index].includes(bore.index))continue;pairs.push([f,g]);}
       pairs.sort((a,b)=>Number(b[0].a.owner!==b[1].a.owner)-Number(a[0].a.owner!==a[1].a.owner)||Math.abs(b[0].q.index-b[1].q.index)-Math.abs(a[0].q.index-a[1].q.index));
       for(const pair of pairs.slice(0,4)){
         const pins=pair.map(({q,a},j)=>mk('drive-pin-probe-'+j,'2780',q.center.map((v,k)=>(v+a.center[k])/2)));
         if(!ctx.clear(pins.flatMap(envelope)))continue;
         const audit=C.validateAssembly([...raw,beam,...pins]);if(!audit.ok||pins.some(q=>audit.mates.filter(m=>m.shaft===q.id).length!==2)||!v.mates.every(m=>has(audit,m)))continue;
         out.push({beam,pins,centre:bore.center,port:bore.index,anchors:pair.map(({a})=>({host:a.owner,port:a.index}))});break;
       }
     }
   }
   out.sort((a,b)=>P.byId[a.beam.part].holes-P.byId[b.beam.part].holes||Math.abs(a.centre[2]-centreZ)-Math.abs(b.centre[2]-centreZ)||a.centre[0]-b.centre[0]||JSON.stringify(a).localeCompare(JSON.stringify(b)));
   return out.slice(0,policy.maximumBearingOptions);
 }
 // Alternate real shaped bearing brackets on existing stationary X-normal
 // bores. Do not allow repeated variants at a single station to exhaust the
 // whole candidate budget. Preserve the immutable sprung/body placements.
 const sourcePolicy=Object.freeze({maxGeometries:12000,maxOptionsPerStation:12,maxStationPairs:48,maxTrials:384,shapeIds:['32523','32316','32524','40490','32526','64179','39794','71708','32140','32009']});
 const complexity=p=>P.byId[p.part].holes??P.byId[p.part].ports.length;
 function shapedSupports(ctx,window=null){
   const {c,bay,v}=ctx,raw=c.placements,ports=raw.filter(p=>fixed(c,p.id)).flatMap(p=>C.place(p).ports).filter(q=>q.type==='round'&&Math.abs(q.axis[0])===1&&q.depth===1&&q.center[0]>=(window?.minX??bay.box.min[0])-policy.bearingMarginStuds&&q.center[0]<=(window?.maxX??bay.box.max[0])+policy.bearingMarginStuds&&!v.mates.some(m=>m.host===q.owner&&m.port===q.index));
   const definitions=sourcePolicy.shapeIds.flatMap(id=>[Z,Y,[0,0,-1],[0,-1,0]].map(along=>({id,along,ports:C.place(mk('drive-shape-probe',id,[0,0,0],X,along)).ports.filter(q=>q.type==='round'&&Math.abs(q.axis[0])===1&&q.depth===1)}))),seen=new Set(),stations=new Map(),z0=(bay.box.min[2]+bay.box.max[2])/2;
   search:for(const h of ports)for(const dir of [-1,1])for(const d of definitions)for(const port of d.ports){
     const pos=h.center.map((n,i)=>n+dir*X[i]-port.center[i]),key=JSON.stringify([d.id,pos,d.along,dir]);if(seen.has(key))continue;if(seen.size>=sourcePolicy.maxGeometries)break search;seen.add(key);
     const beam=mk('drive-bearing-probe',d.id,pos,X,d.along),p=C.place(beam),choices=p.ports.filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[0])===1&&(window?q.center[0]>=window.minX-E&&q.center[0]<=window.maxX+E&&window.axes.some(a=>near(a[0],q.center[1])&&near(a[1],q.center[2])):Math.abs(q.center[2]-z0)<=.5+E&&q.center[1]>=bay.box.min[1]+.3-E&&q.center[1]<=bay.box.max[1]-.3+E&&(q.center[0]<=bay.box.min[0]+E||q.center[0]>=bay.box.max[0]-E)));
     if(!choices.length||!ctx.clear(envelope(beam)))continue;
     const attachments=p.ports.filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[0])===1).flatMap(q=>ports.filter(a=>near(a.center[0]+dir,q.center[0])&&near(a.center[1],q.center[1])&&near(a.center[2],q.center[2])).map(a=>({q,a})));
     for(const bore of choices){
       const key=JSON.stringify(bore.center),prior=stations.get(key)??[];
       if(prior.length>=sourcePolicy.maxOptionsPerStation&&prior.every(q=>complexity(q.beam)<=complexity(beam)))continue;
       const pairs=[];for(let i=0;i<attachments.length;i++)for(let j=i+1;j<attachments.length;j++){const a=attachments[i],b=attachments[j];if(a.q.index!==b.q.index&&![a.q.index,b.q.index].includes(bore.index))pairs.push([a,b]);}
       pairs.sort((a,b)=>Number(b[0].a.owner!==b[1].a.owner)-Number(a[0].a.owner!==a[1].a.owner)||Math.abs(b[0].q.index-b[1].q.index)-Math.abs(a[0].q.index-a[1].q.index));
       for(const pair of pairs.slice(0,4)){
         const pins=pair.map(({q,a},i)=>mk('drive-pin-probe-'+i,'2780',q.center.map((n,k)=>(n+a.center[k])/2)));
         if(!ctx.clear(pins.flatMap(envelope)))continue;
         const audit=C.validateAssembly([...raw,beam,...pins]);if(!audit.ok||pins.some(pin=>audit.mates.filter(m=>m.shaft===pin.id&&m.type==='pin-joint'&&m.friction).length!==2)||!v.mates.every(m=>has(audit,m)))continue;
         const option={beam,pins,centre:bore.center,port:bore.index,anchors:pair.map(({a})=>({host:a.owner,port:a.index}))};
         if(!prior.some(q=>same(q,option)))prior.push(option);prior.sort((a,b)=>complexity(a.beam)-complexity(b.beam)||JSON.stringify(a).localeCompare(JSON.stringify(b)));stations.set(key,prior.slice(0,sourcePolicy.maxOptionsPerStation));if(!window)break;
       }
     }
   }
   return {stations:[...stations.values()],geometries:seen.size};
 }
 // Preflight the float envelopes against the complete immovable parent.
 // This is the same conservative intersection predicate used by install;
 // no candidate is accepted here. Reject blocked routes before spending
 // full assembly trials on dozens of equivalent bracket pairs.
 function shaftRoutes(ctx,a,b){
   const [lo,y,z]=a,hi=b[0],g=policy.axialGapStuds,mid=(lo+hi)/2,base=ctx.c.placements.flatMap(envelope),out=[];
   for(const def of P.catalog.filter(p=>p.kind==='axle').sort((a,b)=>a.length-b.length)){
     const low=hi+1+3*g+policy.minimumExposedKeyStuds-def.length/2,high=lo-1-3*g-policy.minimumExposedKeyStuds+def.length/2,xs=[];
     for(let x=Math.ceil(low*2-E)/2;x<=high+E;x+=.5)xs.push(x);
     xs.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)||a-b);
     for(const x of xs){
       const shaft=mk('drive-shaft',def.id,[x,y,z]),stops=[mk('drive-low-stop','4265c',[lo-.75-g,y,z]),mk('drive-high-stop','4265c',[hi+.75+g,y,z])],box=envelope(shaft)[0],boxes=[shaft,...stops].flatMap(p=>envelope(p).map(b=>expandX(b,g)));
       if(![1,2].every(i=>box.min[i]>=ctx.bay.box.min[i]-E&&box.max[i]<=ctx.bay.box.max[i]+E)||!ctx.clear(boxes)||boxes.some(b=>base.some(q=>boxHit(b,q))))continue;
       out.push({def,x,boxes});if(out.length>=3)return out;
     }
   }
   return out;
 }
 function solveSource(c,target){
   const counts={geometries:0,stations:0,collinearStationPairs:0,clearRoutes:0,attempts:0,physicalFitCertified:false};
   const fail=reason=>({ok:false,reason,...counts});
   if(!c?.placements?.length||!c.summary.sourceShockDiagnostic||Object.keys(c.summary.sourceShockDiagnostic).length!==2||!Object.values(c.summary.sourceShockDiagnostic).every(q=>q.rangeRetained))return fail('No source-range-retained sprung parent');
   const ctx=context(c,target,true);if(!ctx.bay||!ctx.v.ok||ctx.v.components.length!==1)return fail('No valid source-ranged rear-drive bay');
   const found=shapedSupports(ctx),stations=found.stations;counts.geometries=found.geometries;counts.stations=stations.length;const layouts=[];
   for(const a of stations)for(const b of stations){const lo=a[0].centre,hi=b[0].centre;if(hi[0]-lo[0]<policy.minimumBearingSpanStuds||lo[0]>ctx.bay.box.min[0]+E||hi[0]<ctx.bay.box.max[0]-E||!near(lo[1],hi[1])||!near(lo[2],hi[2]))continue;counts.collinearStationPairs++;const routes=shaftRoutes(ctx,lo,hi);if(routes.length){counts.clearRoutes+=routes.length;layouts.push({a,b,routes,lo,hi});}}
   layouts.sort((a,b)=>(a.hi[0]-a.lo[0])-(b.hi[0]-b.lo[0])||Math.abs(a.lo[1]-(ctx.bay.box.min[1]+ctx.bay.box.max[1])/2)-Math.abs(b.lo[1]-(ctx.bay.box.min[1]+ctx.bay.box.max[1])/2)||JSON.stringify(a.lo).localeCompare(JSON.stringify(b.lo)));
   const plans=layouts.slice(0,sourcePolicy.maxStationPairs).map(q=>({...q,pairs:q.a.flatMap(a=>q.b.map(b=>[a,b])).sort((a,b)=>complexity(a[0].beam)+complexity(a[1].beam)-complexity(b[0].beam)-complexity(b[1].beam))}));
   // Round-robin station pairs, first reject any bracket material in the
   // floated shaft/collar envelope other than the declared full bearing bore.
   for(let rank=0;rank<Math.max(0,...plans.map(q=>q.pairs.length));rank++)for(const plan of plans){const pair=plan.pairs[rank];if(!pair)continue;const [a,b]=pair;
     for(const route of plan.routes){
       const obstruction=[a,b].some(q=>[...C.place(q.beam).cells.filter(c=>c.port?.index!==q.port).map(c=>c.box),...q.pins.flatMap(envelope)].some(cell=>route.boxes.some(box=>boxHit(cell,box))));
       if(obstruction)continue;
       if(counts.attempts>=sourcePolicy.maxTrials)return fail('Bounded source-aware assembly trials exhausted');counts.attempts++;
       const r=install(ctx,{raw:c.placements,relocation:null},a,b,route.def,route.x);
       if(r&&r.summary.shaftInsideRearBayCrossSection&&same(r.placements.slice(0,c.placements.length),c.placements))return {ok:true,...r,...counts};
     }
   }
   return fail('No exact source-range bearing/float path survived the bounded station search');
 }
 function allocated(ctx,boxes){
   const z=ctx.transmission;if(!z)return {remainingZones:copy(ctx.zones),transmissionReallocated:null};
   const hits=boxes.filter(b=>boxHit(b,z.box));if(!hits.length)return {remainingZones:copy(ctx.zones),transmissionReallocated:null};
   const before=z.box,after=copy(before),rear=(ctx.bay.box.min[0]+ctx.bay.box.max[0])/2>(before.min[0]+before.max[0])/2;
   if(rear)after.max[0]=Math.min(before.max[0],Math.floor((Math.min(...hits.map(b=>b.min[0]))+E)*2)/2);
   else after.min[0]=Math.max(before.min[0],Math.ceil((Math.max(...hits.map(b=>b.max[0]))-E)*2)/2);
   if(after.max[0]-after.min[0]<policy.minimumRemainingTransmissionStuds-E)return null;
   return {remainingZones:ctx.zones.map(q=>q.id===z.id?{...q,box:after,dimensionsStuds:after.max.map((v,i)=>round(v-after.min[i])),...(ctx.target.grid?{sampledHull:Pack.hullBox(ctx.target,after)}:{})}:copy(q)),transmissionReallocated:{before:copy(before),after,removedLengthStuds:round((before.max[0]-before.min[0])-(after.max[0]-after.min[0])),reason:'Shaft/support reservation at rear-facing end only; input coupling remains uninstalled.'}};
 }
 function install(ctx,variant,a,b,def,x){
   const [lo,y,z]=a.centre,hi=b.centre[0],g=policy.axialGapStuds,shaft=mk('drive-shaft',def.id,[x,y,z]),low=mk('drive-low-stop','4265c',[lo-.75-g,y,z]),high=mk('drive-high-stop','4265c',[hi+.75+g,y,z]),
     stops=[low,high],bearing=[a,b].map((q,i)=>({...q.beam,id:'drive-bearing-'+i})),pins=[a,b].flatMap((q,i)=>q.pins.map((p,j)=>({...p,id:'drive-bearing-'+i+'-pin-'+j}))),added=[...bearing,...pins,shaft,...stops],
     ends=[x-def.length/2,x+def.length/2],free=[lo-1-3*g-ends[0],ends[1]-hi-1-3*g];
   if(free.some(n=>n<policy.minimumExposedKeyStuds-E)||ends[0]>ctx.bay.box.min[0]+E||ends[1]<ctx.bay.box.max[0]-E)return null;
   const floating=new Set([shaft.id,...stops.map(p=>p.id)]),boxes=added.flatMap(p=>envelope(p).map(b=>floating.has(p.id)?expandX(b,g):b));
   if(!ctx.clear(boxes))return null;
   const raw=M.validate([...variant.raw,...added]),v=C.validateAssembly(raw);
   if(!v.ok||!ctx.v.mates.every(m=>has(v,m)))return null;
   const driving=v.mates.filter(m=>m.shaft===shaft.id);
   if(driving.length!==4||!bearing.every((p,i)=>driving.some(m=>m.host===p.id&&m.port===[a,b][i].port&&m.type==='free-rotation'))||!stops.every(p=>driving.some(m=>m.host===p.id&&m.type==='keyed')))return null;
   for(const [i,q] of [a,b].entries())for(const [j,anchor] of q.anchors.entries()){
     const mates=v.mates.filter(m=>m.shaft==='drive-bearing-'+i+'-pin-'+j);
     if(mates.length!==2||!mates.some(m=>m.host===anchor.host&&m.port===anchor.port&&m.type==='pin-joint'&&m.friction)||!mates.some(m=>m.host===bearing[i].id&&m.type==='pin-joint'&&m.friction))return null;
   }
   // Float the complete rotating shaft/stop unit by ±0.05. Only its two
   // declared bearing bores are exempt from shaft intersection; the
   // collar faces may touch but cannot penetrate the bearings at the limits.
   const stationary=variant.raw.concat(bearing,pins).map(C.place);
   for(const p of [shaft,...stops])for(const box of envelope(p).map(b=>expandX(b,g)))for(const h of stationary)for(const cell of cells(h)){
     if(p.id===shaft.id&&driving.some(m=>m.type==='free-rotation'&&m.host===h.id&&m.port===cell.port?.index))continue;
     if(boxHit(box,cell.box))return null;
   }
   const moved=variant.relocation?variant.raw.filter(p=>[variant.relocation.bridgeId,...variant.relocation.pinIds].includes(p.id)).flatMap(envelope):[];
   const minGap=Math.min(...[...boxes,...moved].flatMap(b=>ctx.swept.map(q=>gap(b,q.box))));
   const towardsLow=ctx.transmission?(ctx.transmission.box.min[0]+ctx.transmission.box.max[0])<(ctx.bay.box.min[0]+ctx.bay.box.max[0]):(ctx.c.kinematics.front.pivots.left[0]<lo);
   // The common exposed segment is the intersection of both axial-float
   // extremes, not the larger length that moves with the axle itself.
   const ranges=[[ends[0]+g,lo-1-2*g],[hi+1+2*g,ends[1]-g]],pockets=[],obstacles=stationary.flatMap(p=>cells(p).map(c=>c.box));
   for(const p of stops)obstacles.push(...envelope(p).map(b=>expandX(b,g)));
   const interfaces=ranges.map(([l,h],i)=>{
     const centre=(l+h)/2,m=policy.interfacePocketMarginStuds,half=policy.interfacePocketLengthStuds/2,
       pocket={min:[centre-half-m,y-.5-m,z-.5-m],max:[centre+half+m,y+.5+m,z+.5+m]},
       clear=h-l>=2*(half+m)-E&&ctx.clear([pocket])&&obstacles.every(b=>!boxHit(pocket,b));
     if(clear)pockets.push(pocket);
     return {side:i===0?'low-x':'high-x',role:(i===0)===towardsLow?'transmission-facing-input':'rear-facing-output',axis:X.slice(),stationaryExposedKeyRangeStuds:[round(l),round(h)],guaranteedExposedKeyStuds:round(h-l),coupled:false,requiredMatingModule:'not installed',couplingPocket:clear?{status:'nominal-reserved-half-stud-engagement',centre:[round(centre),y,z],protectedBox:pocket,engagementLengthStuds:2*half,marginStuds:m,installed:false,compatibilityVerified:false}:{status:'withheld',installed:false,compatibilityVerified:false}};
   });
   const allocation=allocated(ctx,[...boxes,...moved,...pockets]);if(!allocation)return null;
   const remainingZones=allocation.remainingZones.map(q=>q.id==='rear-drive'?{...q,status:'reserved-for-spring-topology-and-adjacent-shaft'}:q);
   return {placements:raw,validation:v,summary:{shaftPart:def.id,shaftId:shaft.id,shaftCentre:shaft.position,shaftLengthStuds:def.length,bearingSpanStuds:round(hi-lo),bearings:bearing.map((p,i)=>({partId:p.id,port:[a,b][i].port,centre:[a,b][i].centre,anchors:[a,b][i].anchors})),collars:stops.map(p=>p.id),axialGapEachStuds:g,totalNominalFloatStuds:2*g,interfaces,relocation:variant.relocation,sweptClearanceStuds:Math.floor(minGap*1e6)/1e6,remainingZones,transmissionReallocated:allocation.transmissionReallocated,targetEvidence:ctx.target.grid?'sampled-envelope':'dimensional-bench-envelope',shaftCrossesRearBayLongitudinally:true,shaftInsideRearBayCrossSection:[1,2].every(i=>envelope(shaft)[0].min[i]>=ctx.bay.box.min[i]-E&&envelope(shaft)[0].max[i]<=ctx.bay.box.max[i]+E),priorMotionPreserved:true,driveToWheelsVerified:false,physicalFitCertified:false}};
 }
 function solve(c,target){
   if(!c?.placements?.length)return {ok:false,reason:'No accepted coordinated sprung steering parent',attempts:0};
   const ctx=context(c,target);if(!ctx.bay||!ctx.v.ok)return {ok:false,reason:'No valid rear-drive bay or neutral parent',attempts:0};
   let attempts=0,stations=0;
   for(const variant of variants(ctx)){
     const options=supports(ctx,variant.raw);stations+=options.length;const pairs=[];
     for(const a of options)for(const b of options){
       if(b.centre[0]-a.centre[0]<policy.minimumBearingSpanStuds||a.centre[0]>ctx.bay.box.min[0]+E||b.centre[0]<ctx.bay.box.max[0]-E||!near(a.centre[1],b.centre[1])||!near(a.centre[2],b.centre[2]))continue;
       pairs.push([a,b]);
     }
     pairs.sort((a,b)=>Math.abs(a[1].centre[0]-a[0].centre[0])-Math.abs(b[1].centre[0]-b[0].centre[0])||P.byId[a[0].beam.part].holes+P.byId[a[1].beam.part].holes-P.byId[b[0].beam.part].holes-P.byId[b[1].beam.part].holes);
     for(const [a,b] of pairs){
       const mid=(a.centre[0]+b.centre[0])/2;
       for(const def of P.catalog.filter(p=>p.kind==='axle').sort((a,b)=>a.length-b.length)){
         const lo=b.centre[0]+1+3*policy.axialGapStuds+policy.minimumExposedKeyStuds-def.length/2,hi=a.centre[0]-1-3*policy.axialGapStuds-policy.minimumExposedKeyStuds+def.length/2,xs=[];
         for(let x=Math.ceil(lo*2-E)/2;x<=hi+E;x+=.5)xs.push(x);
         xs.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)||a-b);
         for(const x of xs){if(++attempts>policy.maximumAssemblyTrials)return {ok:false,reason:'Bounded bearing/shaft trials exhausted',attempts:policy.maximumAssemblyTrials,stations};const q=install(ctx,variant,a,b,def,x);if(q)return {ok:true,...q,attempts,stations};}
       }
     }
   }
   return {ok:false,reason:'No two independently pinned collinear bearings and retained axle passed the complete collision, envelope and swept-motion audit',attempts,stations};
 }
 function generate(parent){
   const target=parent.mechanical.study.target,candidates=parent.candidates.map(p=>{
     const id='supported-driveline-'+p.summary.packageId,label=p.label+' · supported driveshaft';let r;try{r=solve(p,target);}catch(e){r={ok:false,reason:'Driveline candidate audit failed: '+e.message,attempts:0};}
     if(!r.ok)return {id,label,placements:[],summary:{id,label,packageId:p.summary.packageId,parentId:p.id,status:'withheld',parts:0,installedDriveShafts:0,attempts:r.attempts,stations:r.stations??0,reason:r.reason,physicalFitCertified:false}};
     return {id,label,placements:r.placements,kinematics:copy(p.kinematics),pairs:copy(p.pairs),summary:{id,label,packageId:p.summary.packageId,parentId:p.id,status:'nominal-supported-driveline-study',parts:r.placements.length,installedDriveShafts:1,installedShocks:2,installedWheels:4,attempts:r.attempts,stations:r.stations,motion:copy(p.summary.motion),response:copy(p.summary.response),...r.summary}};
   });
   return {parent,candidates,summary:{schema:'technic-supported-driveline-integration-v1',status:candidates.some(c=>c.placements.length)?'nominal-supported-driveline-candidates':'withheld',candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(q=>q.id===id),p=study.parent.candidates.find(q=>q.id===c?.summary.parentId);if(!c?.placements.length||!p)throw Error('Choose a generated supported driveline candidate.');
   const parent=SS.exportStudy(study.parent,p.id),fresh=generate({...study.parent,candidates:[p]}).candidates[0];if(!fresh.placements.length||!same(fresh.placements,c.placements)||!same(fresh.summary,c.summary)||!same(fresh.kinematics,c.kinematics)||!same(fresh.pairs,c.pairs))throw Error('Supported driveline placement or evidence changed.');
   return {schema:'technic-supported-driveline-study-v1',candidateId:id,parentId:p.id,placements:fresh.placements,bom:M.bom(fresh.placements),validation:C.validateAssembly(fresh.placements),kinematics:fresh.kinematics,mounts:parent.mounts,shockMounts:parent.shockMounts,motion:fresh.summary.motion,review:fresh.summary,scope,physicalFitCertified:false,completedVehicle:false,buildabilityPromoted:false};
 }
 return Object.freeze({generate,exportStudy,pose:SS.pose,solve,solveSource,sourcePolicy,policy,scope,context,shapedSupports});
});

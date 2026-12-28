/* v0.90: package-first original vehicle frame search.
 * Real nominal liftarms/pins; reserved boxes are future mechanism search space,
 * not parts, detected components, motion envelopes or physical verification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-shape-hypotheses'):root.TechnicCarHypotheses,local?require('./car-vehicle-target'):root.TechnicVehicleTarget);
 if(local)module.exports=api;else root.TechnicCarPackaging=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,H,V){
 'use strict';
 const E=1e-7,P=V.PITCH,half=x=>Math.round(2*x)/2,up=x=>Math.ceil(2*x-E)/2,down=x=>Math.floor(2*x+E)/2,round=x=>Math.round(x*100)/100,
   beams={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},Y=[0,1,0],X=[1,0,0],Z=[0,0,1],
   scope='Original bare-frame alternatives around provisional component-space reservations; no installed tyres, steering, suspension, engine, gearbox, seats or bodywork. Nominal connector and sampled-envelope tests only. Axle module boxes start at or above the nominal axle axis; below-axis clearance, linkage travel and axle/differential alignment are unresolved. Empty bounding boxes do not prove a working mechanism, load capacity, assembly access, or physical buildability.',
   policy=Object.freeze({wheelRadialAllowanceStuds:.5,wheelLateralAllowanceStuds:.5,maxFrameSearchAttemptsPerFamily:36,maxAcceptedFramesPerFamily:1,maxAnchorPairsPerAttempt:12,minimumCrossmembers:3,minimumSpineAttachments:2,maxMountDistanceStuds:5,minSpineAttachmentSeparationStuds:3,minimumSeatLengthStuds:3,minimumSeatWidthStuds:2,minimumSeatHeightStuds:3,minimumEngineLengthStuds:3,minimumEngineWidthStuds:3,minimumEngineHeightStuds:2});
 const box=(min,max)=>({min,max}),dims=b=>b.max.map((n,i)=>round(n-b.min[i])),goodBox=b=>b.min.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b.max[i])&&v<b.max[i]-E),
   inside=(a,b)=>a.min.every((v,i)=>v>=b.min[i]-E&&a.max[i]<=b.max[i]+E);
 // Conservative half-stud centre sampling of every cell of a box. Boxes
 // used for reserved components are grid-aligned. Uncertain hull is a gate,
 // not a claim that surfaces or hidden material have been recovered.
 function hullBox(target,b,subcell=false){
   if(!goodBox(b))return {samples:0,outside:0,inside:false};
   const g=target.grid,lo=b.min.map(v=>Math.floor(v/P)),hi=b.max.map(v=>Math.ceil(v/P)),bud=hi.reduce((n,v,i)=>n*(v-lo[i]),1);
   if(bud>2000000)return {samples:0,outside:0,inside:false};
   let total=0,miss=0;
   for(let x=lo[0];x<hi[0];x++)for(let y=lo[1];y<hi[1];y++)for(let z=lo[2];z<hi[2];z++){
     const c=[x,y,z].map(v=>(v+.5)*P);if(c.some((v,i)=>v<b.min[i]-E||v>=b.max[i]-E))continue;
     total++;
     if([x,y,z].some((v,i)=>v<g.lo[i]||v>=g.hi[i])||!g.cells[((x-g.lo[0])*g.n[1]+y-g.lo[1])*g.n[2]+z-g.lo[2]])miss++;
   }
   // Thin source columns may lie entirely between sampled centres. For
   // explicitly opted-in source skins test every positively overlapped voxel
   // instead of passing unsampled geometry or inventing new hull material.
   if(subcell){total=0;miss=0;for(let x=lo[0];x<hi[0];x++)for(let y=lo[1];y<hi[1];y++)for(let z=lo[2];z<hi[2];z++){
     const a=[x,y,z];if(a.some((v,i)=>Math.min((v+1)*P,b.max[i])-Math.max(v*P,b.min[i])<=E))continue;
     total++;if(a.some((v,i)=>v<g.lo[i]||v>=g.hi[i])||!g.cells[((x-g.lo[0])*g.n[1]+y-g.lo[1])*g.n[2]+z-g.lo[2]])miss++;
   }}
   const d=target.dimensions,bounds=box([0,0,-d.widthStuds/2],[d.lengthStuds,d.heightStuds,d.widthStuds/2]);
   return {samples:total,outside:miss,inside:total>0&&miss===0&&inside(b,bounds)};
 }
 function tyres(plan){
   const w=plan.wheelProposal,r=w.radiusStuds+policy.wheelRadialAllowanceStuds,h=w.widthStuds/2+policy.wheelLateralAllowanceStuds;
   return w.centres.map((c,i)=>({id:'wheel-'+i,box:box([c[0]-r,c[1]-r,c[2]-h],[c[0]+r,c[1]+r,c[2]+h]),radial:{center:c.slice(),axis:Z.slice(),radius:r,innerRadius:0}}));
 }
 const tyreHit=(b,wheels)=>wheels.some(w=>C.cellOverlap({box:b},w));
 function makeZone(id,label,b,target,wheels,reason=null){
   const sample=hullBox(target,b),hits=goodBox(b)&&tyreHit(b,wheels);
   return {id,label,box:b,dimensionsStuds:goodBox(b)?dims(b):null,status:!reason&&sample.inside&&!hits?'reserved':'withheld',reason:reason||(!sample.inside?'Outside the estimated vehicle envelope.':hits?'Intersects the nominal wheel reservation.':null),sampledHull:sample};
 }
 function stepRange(from,to){const result=[];for(let v=up(from);v<=to+E;v+=.5)result.push(v);return result;}
 function findBay(id,label,target,wheels,{from,to,length,minY,maxY,height,zMin,zMax,prefer,obstacles=[]}){
   const positions=stepRange(from,to-length).sort((a,b)=>Math.abs(a+length/2-prefer)-Math.abs(b+length/2-prefer)||a-b);
   for(const x of positions)for(const y of stepRange(minY,maxY-height)){
     const b=box([x,y,zMin],[x+length,y+height,zMax]);
     if(obstacles.some(o=>C.cellOverlap({box:b},{box:o})))continue;
     const z=makeZone(id,label,b,target,wheels);if(z.status==='reserved')return z;
   }
   // Preserve requested dimensions and region in a visible failed proposal.
   return makeZone(id,label,box([up(from),up(minY),zMin],[up(from)+length,up(minY)+height,zMax]),target,wheels,'No '+length+' × '+round(zMax-zMin)+' × '+height+' stud clear bay found in the requested region.');
 }
 function packagePlan(target,plan,params,enginePosition){
   const d=plan.dimensions,w=plan.wheelProposal,[a,b]=d.axlesStuds,front=target.frontEnd==='left'?a:b,rear=front===a?b:a,L=d.lengthStuds,r=w.radiusStuds,
     wheels=tyres(plan),inner=down(Math.abs(w.centres[0][2])-w.widthStuds/2-.5),deck=up(Math.max(1.5,(params.sillHeightStuds??r*.5)+1)),railY=deck-.5;
   const zones=[],add=(id,label,b,reason=null)=>{const z=makeZone(id,label,b,target,wheels,reason);zones.push(z);return z;};
   // Separate upper central steering/rear axle search boxes from four inboard
   // suspension boxes. Intentional boundaries touch but do not overlap.
   const low=up(r),high=low+2,axleHalf=1.5,rackHalf=1.5;
   for(const [role,x] of [['front',front],['rear',rear]]){
     add(role==='front'?'steering':'rear-drive',role==='front'?'Front upper steering-module bay':'Rear upper differential-module bay',
       box([down(x-axleHalf),low,-rackHalf],[up(x+axleHalf),high,rackHalf]));
     for(const sign of [-1,1]){
       const zhi=inner,zlo=inner-1.5,zs=sign<0?[-zhi,-zlo]:[zlo,zhi];
       add(role+'-suspension-'+sign,(role==='front'?'Front':'Rear')+' '+(sign<0?'left':'right')+' upper suspension bay',
         box([down(x-axleHalf),low,zs[0]],[up(x+axleHalf),high,zs[1]]),zlo<rackHalf-E?'Insufficient lateral space between the central module and static tyre reservation.':null);
     }
   }
   // Spatial placeholders, not component geometry. The floor and transverse
   // beams must stay below the tunnel and seat/engine boxes.
   const from=up(a+2),to=down(b-2),cabin=params.roof,
     cabinFrom=Math.max(from,up(cabin?.startX??(a+(b-a)*.35))),
     cabinTo=Math.min(to,down(cabin?.endX??(b-(b-a)*.15))),
     tunnelY=deck+1,engineY=deck,seatY=tunnelY;
   if(to-from>=3)add('transmission','Transmission / longitudinal tunnel',box([from,tunnelY,-1.5],[to,tunnelY+1.5,1.5]));
   else add('transmission','Transmission / longitudinal tunnel',box([from,tunnelY,-1.5],[from+3,tunnelY+1.5,1.5]),'Insufficient length between axle modules.');
   // Both seats must share a longitudinal band and height plane; choose a
   // symmetric pair independently of chassis topology.
   let seatPair=null;
   for(const x of stepRange(cabinFrom,cabinTo-3).sort((x,y)=>Math.abs(x+1.5-(cabinFrom+cabinTo)/2)-Math.abs(y+1.5-(cabinFrom+cabinTo)/2)||x-y)){
     const left=makeZone('seat-left','Left seat/interior bay',box([x,seatY,-3.5],[x+3,seatY+3,-1.5]),target,wheels),
       right=makeZone('seat-right','Right seat/interior bay',box([x,seatY,1.5],[x+3,seatY+3,3.5]),target,wheels);
     if(left.status==='reserved'&&right.status==='reserved'){seatPair=[left,right];break;}
   }
   if(seatPair)zones.push(...seatPair);
   else for(const sign of [-1,1]){
     const zs=sign<0?[-3.5,-1.5]:[1.5,3.5];
     add(sign<0?'seat-left':'seat-right',(sign<0?'Left':'Right')+' seat/interior bay',box([up(cabinFrom),seatY,zs[0]],[up(cabinFrom)+3,seatY+3,zs[1]]),'No symmetric 3 × 2 × 3 stud seat pair fits the estimated cabin band.');
   }
   const near=enginePosition==='front'?front:rear,atLeft=near===a,
     engineFrom=atLeft?1:Math.max(cabinTo+.5,from),engineTo=atLeft?Math.min(cabinFrom-.5,b-2):L-1;
   zones.push(findBay('engine',(enginePosition==='front'?'Front':'Rear')+' engine search bay',target,wheels,{from:engineFrom,to:engineTo,length:3,minY:engineY,maxY:d.heightStuds,height:2,zMin:-1.5,zMax:1.5,prefer:near,obstacles:zones.filter(z=>z.status==='reserved').map(z=>z.box)}));
   // Separate boxes are pairwise disjoint. A withheld zone is NOT treated
   // as occupied by a hypothetical part or counted as successfully reserved.
   const overlaps=[];
   for(let i=0;i<zones.length;i++)for(let j=i+1;j<zones.length;j++){
     const a=zones[i],b=zones[j];if(a.status==='reserved'&&b.status==='reserved'&&C.cellOverlap({box:a.box},{box:b.box}))overlaps.push([a.id,b.id]);
   }
   return {id:enginePosition+'-engine',enginePosition,deckTopStuds:deck,railYStuds:railY,cabinBasis:cabin?'estimated raised roof band':'assumed between-axle cabin band (no distinct raised roof)',zones,wheelReservations:wheels,overlaps,complete:zones.every(z=>z.status==='reserved')&&!overlaps.length,physicalFitCertified:false};
 }
 // Experimental coordinated interior reallocation. A provisional chassis
 // can request a different engine/seat bay, never an exemption from one.
 // Return only a complete, independently screened full-size package.
 const interiorPolicy=Object.freeze({movable:Object.freeze(['seat-left','seat-right','engine']),maxSeatTrials:120,maxEngineTrials:1200});
 function repackInterior(target,plan,pkg,raw){
   const params=H.parameters(target,plan).summary,canonical=packagePlan(target,plan,params,pkg.enginePosition),fail=reason=>({ok:false,reason,physicalFitCertified:false});
   if(!canonical.complete||JSON.stringify(canonical)!==JSON.stringify(pkg))throw Error('Repacking requires an unchanged complete original spatial package.');
   const clean=M.validate(raw),audit=C.validateAssembly(clean);
   if(!audit.ok||audit.components.length!==1)return fail('Provisional chassis is not nominally connected.');
   const occupied=clean.flatMap(q=>{const p=C.place(q);return p.rod?[{box:p.rod.box}]:p.cells;}),
     fixed=pkg.zones.filter(z=>!interiorPolicy.movable.includes(z.id)),
     wheels=pkg.wheelReservations,clear=b=>!fixed.some(z=>C.cellOverlap({box:b},{box:z.box}))&&!occupied.some(c=>C.cellOverlap(c,{box:b})),
     d=plan.dimensions,[a,b]=d.axlesStuds,L=d.lengthStuds,from=up(a+2),to=down(b-2),cabin=params.roof,
     cabinFrom=Math.max(from,up(cabin?.startX??(a+(b-a)*.35))),cabinTo=Math.min(to,down(cabin?.endX??(b-(b-a)*.15))),
     seat=pkg.zones.find(z=>z.id==='seat-left'),right=pkg.zones.find(z=>z.id==='seat-right'),engine=pkg.zones.find(z=>z.id==='engine'),
     atLeft=(pkg.enginePosition==='front')===(target.frontEnd==='left'),
     engineFrom=atLeft?1:Math.max(cabinTo+.5,from),engineTo=atLeft?Math.min(cabinFrom-.5,b-2):L-1,
     sx=seat.box.min[0],ex=engine.box.min[0],ey=engine.box.min[1],stats={seatTrials:0,engineTrials:0},
     ordered=(range,origin)=>range.sort((a,b)=>Math.abs(a-origin)-Math.abs(b-origin)||a-b);
   let seats=null;
   for(const x of ordered(stepRange(cabinFrom,cabinTo-3),sx).slice(0,interiorPolicy.maxSeatTrials)){
     stats.seatTrials++;
     const bs=[seat,right].map(z=>box([x,z.box.min[1],z.box.min[2]],[x+3,z.box.max[1],z.box.max[2]]));
     if(!bs.every(clear))continue;
     const zs=bs.map((b,i)=>makeZone([seat,right][i].id,[seat,right][i].label,b,target,wheels));
     if(zs.every(z=>z.status==='reserved')){seats=zs;break;}
   }
   if(!seats)return {...fail('No full-size symmetric seat pair fits the cabin and provisional chassis.'),stats};
   const positions=stepRange(engineFrom,engineTo-3).flatMap(x=>stepRange(pkg.deckTopStuds,d.heightStuds-2).map(y=>[x,y])).sort((a,b)=>Math.abs(a[0]-ex)+Math.abs(a[1]-ey)-Math.abs(b[0]-ex)-Math.abs(b[1]-ey)||a[1]-b[1]||a[0]-b[0]);
   let mountedEngine=null;
   for(const [x,y] of positions.slice(0,interiorPolicy.maxEngineTrials)){
     stats.engineTrials++;const b=box([x,y,-1.5],[x+3,y+2,1.5]);
     if(!clear(b)||seats.some(z=>C.cellOverlap({box:b},{box:z.box})))continue;
     const z=makeZone(engine.id,engine.label,b,target,wheels);if(z.status==='reserved'){mountedEngine=z;break;}
   }
   if(!mountedEngine)return {...fail('No full-size engine bay fits its original end region and provisional chassis.'),stats};
   const replacements=new Map([...seats,mountedEngine].map(z=>[z.id,z])),zones=pkg.zones.map(z=>replacements.get(z.id)??z);
   if(zones.some(z=>z.status!=='reserved')||zones.some((z,i)=>zones.slice(i+1).some(q=>C.cellOverlap({box:z.box},{box:q.box}))))throw Error('Repacked full spatial package is not disjoint.');
   const changes=zones.filter(z=>replacements.has(z.id)&&JSON.stringify(z.box)!==JSON.stringify(pkg.zones.find(q=>q.id===z.id).box)).map(z=>({id:z.id,before:pkg.zones.find(q=>q.id===z.id).box,after:z.box,dimensionsStuds:z.dimensionsStuds}));
   return {ok:true,package:{...pkg,zones,overlaps:[],complete:true,physicalFitCertified:false},changes,stats,physicalFitCertified:false};
 }
 function part(id,part,position,along=X){return {id,part,position,axis:Y,along,colour_key:'unspecified'};}
 function screening(target,pkg){
   const cache=new Map(),zones=pkg.zones.filter(z=>z.status==='reserved');
   const cells=p=>p.rod?[{box:p.rod.box}]:p.cells;
   function inspect(raw){
     const key=[raw.part,raw.position.join('/'),raw.along.join('/'),raw.axis.join('/')].join(':');if(cache.has(key))return cache.get(key);
     const p=C.place(raw),issues=[];
     if(p.def.geometryStatus!=='nominal')issues.push('unsupported-part');
     for(const c of cells(p)){
       if(!hullBox(target,c.box).inside&&!issues.includes('target-envelope'))issues.push('target-envelope');
       for(const w of pkg.wheelReservations)if(C.cellOverlap(c,w)&&!issues.includes(w.id))issues.push(w.id);
       for(const z of zones)if(C.cellOverlap(c,{box:z.box})&&!issues.includes(z.id))issues.push(z.id);
     }
     cache.set(key,issues);return issues;
   }
   return {inspect,clear:p=>inspect(p).length===0};
 }
 // Independently recompute connector graph, exact envelope conflicts and
 // unused real round attachment ports, rather than trusting search flags.
 function audit(target,pkg,placements){
   const clean=M.validate(placements),v=C.validateAssembly(clean),screen=screening(target,pkg),conflicts=clean.flatMap(p=>screen.inspect(p).map(zone=>({partId:p.id,zone}))),
     occupied=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port));
   const ports=clean.filter(p=>p.id.startsWith('rail-')).flatMap(p=>C.place(p).ports.filter(q=>q.type==='round'&&!occupied.has(q.id)).map(q=>({partId:p.id,portId:q.id,center:q.center,axis:q.axis})));
   const anchors=ports.filter(q=>q.center[2]!==0);
   return {ok:v.ok&&v.components.length===1&&!conflicts.length,validation:v,conflicts,bodyMountSites:anchors,bom:M.bom(clean),physicalFitCertified:false};
 }
 // Find a deterministic segmented rail path with legal four-pin splice
 // locations. Every segment, joint and fastener is screened before use.
 function railPath(start,end,y,zs,tag,screen,avoid=[],spliceSide=1){
   const n=end-start+1;if(n<3)return null;const best=Array(n+1).fill(null);best[0]={segments:[],pieces:[],seams:[]};
   for(let j=1;j<=n;j++)for(const len of [15,13,11,9,7,5,3]){
     const i=j-len,prev=best[i];if(i<0||!prev||!beams[len]||(len===3&&i>0&&j<n))continue;
     const x=start+i;if(i>0&&avoid.some(q=>q>=x-2&&q<=x+2))continue;const seg=zs.map((z,k)=>part(tag+'-'+i+'-'+k,beams[len],[x,y,z])),splice=[];
     if(i>0)for(const [k,z] of zs.entries()){
       splice.push(part('splice-'+tag+'-'+i+'-'+k,beams[5],[x-2,y+spliceSide,z]));
       for(let u=-2;u<=1;u++)splice.push(part('splice-pin-'+tag+'-'+i+'-'+k+'-'+u,'2780',[x+u,y+.5*spliceSide,z]));
     }
     if(![...seg,...splice].every(screen.clear))continue;
     if(!best[j]||prev.segments.length+1<best[j].segments.length)best[j]={segments:[...prev.segments,len],pieces:[...prev.pieces,...seg,...splice],seams:i?[...prev.seams,x]:prev.seams.slice()};
   }
   return best[n];
 }
 function frame(target,plan,pkg,type,start,end,width,screen,railCache,mount=null){
   const railY=mount?.railY??pkg.railYStuds,crossSide=mount?.crossSide??1,spliceSide=mount?.spliceSide??1,z=(width-1)/2,[a,b]=mount?.axles??plan.dimensions.axlesStuds,
     get=(s,e,zs,tag,avoid)=>{const key=[s,e,zs.join('/'),tag,avoid.join('/'),spliceSide].join(':');if(!railCache.has(key))railCache.set(key,railPath(s,e,railY,zs,tag,screen,avoid,spliceSide));return railCache.get(key);};
   const spineStart=Math.ceil(a+2.5),spineEnd=Math.floor(b-2.5),
     crossParts=(x,spineHit)=>[part('cross-'+x,beams[width],[x,railY+crossSide,-z],Z),...[-z,z,...(spineHit?[0]:[])].map((v,i)=>part('cross-pin-'+x+'-'+i,'2780',[x,railY+.5*crossSide,v]))];
   // Search crossmember anchors *before* choosing rail segments. Otherwise
   // equally short segments can accidentally block all widely spaced spine
   // attachments. Reserve two real, separated crossmember stations.
   let pairs=[[]];
   if(type==='spine'){
     const anchors=[];for(let x=spineStart;x<=spineEnd;x++)if(x>=start&&x<=end&&crossParts(x,true).every(screen.clear))anchors.push(x);
     pairs=anchors.flatMap(x=>anchors.filter(y=>y-x>=policy.minSpineAttachmentSeparationStuds).map(y=>[x,y])).sort((p,q)=>(q[1]-q[0])-(p[1]-p[0])||p[0]-q[0]).slice(0,policy.maxAnchorPairsPerAttempt);
   }
   let rails=null,spine=null,reservedAnchors=null;
   for(const pair of pairs){
     const r=get(start,end,[-z,z],'rail-outer',[...pair,...(mount?.anchorXs??[])]);if(!r)continue;
     const s=type==='spine'?get(spineStart,spineEnd,[0],'rail-spine',pair):null;if(type==='spine'&&!s)continue;
     rails=r;spine=s;reservedAnchors=pair;break;
   }
   if(!rails)return null;
   const crosses=[];
   for(let x=start;x<=end;x++){
     if(mount&&mount.axles.some(a=>Math.abs(x-a)<=mount.span))continue;
     if(rails.seams.some(s=>x>=s-2&&x<=s+2)||spine?.seams.some(s=>x>=s-2&&x<=s+2))continue;
     const spineHit=!!spine&&x>=spineStart&&x<=spineEnd,parts=crossParts(x,spineHit);
     if(parts.every(screen.clear))crosses.push({x,parts,spineHit});
   }
   const chosen=[];function pick(want,filter=()=>true){const c=crosses.filter(c=>filter(c)&&!chosen.includes(c)).sort((x,y)=>Math.abs(x.x-want)-Math.abs(y.x-want)||x.x-y.x)[0];if(c)chosen.push(c);}
   if(spine){for(const x of reservedAnchors)pick(x,c=>c.spineHit&&c.x===x);}
   for(const x of [a-2.5,a+2.5,b-2.5,b+2.5])if(!chosen.some(c=>Math.abs(c.x-x)<=1))pick(x,c=>Math.abs(c.x-x)<=2.5);
   if(chosen.length<3)pick((a+b)/2);
   if(chosen.length<policy.minimumCrossmembers||spine&&(chosen.filter(c=>c.spineHit).length<policy.minimumSpineAttachments||Math.max(...chosen.filter(c=>c.spineHit).map(c=>c.x))-Math.min(...chosen.filter(c=>c.spineHit).map(c=>c.x))<policy.minSpineAttachmentSeparationStuds)||[a,b].some(x=>!chosen.some(c=>Math.abs(c.x-x)<=policy.maxMountDistanceStuds)))return null;
   const placements=[...rails.pieces,...(spine?.pieces||[]),...chosen.sort((a,b)=>a.x-b.x).flatMap(c=>c.parts)],report=audit(target,pkg,placements);
   if(!report.ok)return null;
   // Axle support sites are unoccupied real holes, not installed suspension.
   const supports=[a,b].map(x=>report.bodyMountSites.filter(q=>Math.abs(q.center[0]-x)<=policy.maxMountDistanceStuds).length);
   if(supports.some(n=>n<4))return null;
   return {placements,report,start,end,width,railY,segments:rails.segments,spineSegments:spine?.segments??[],crossmemberX:chosen.map(c=>c.x),spineAttachments:chosen.filter(c=>c.spineHit).length,axleRegionFreePorts:supports};
 }
 function generate(target,plan,shapeStudy=null){
   // Validate the shared target and use its own geometry landmarks; do not
   // promote an unaccepted shape hypothesis or rely on a legacy rail layout.
   const params=H.parameters(target,plan).summary,d=plan.dimensions,[a,b]=d.axlesStuds,L=d.lengthStuds,
     depthReady=target.summary.status==='three-axis-estimate'&&['side','overhead','end'].every(k=>target.summary.closure[k]?.coveragePercent>=90),
     packages=['front','rear'].map(p=>packagePlan(target,plan,params,p)),candidates=[];
   for(const pkg of packages){
     const screen=screening(target,pkg),cache=new Map(),inner=down(Math.abs(plan.wheelProposal.centres[0][2])-plan.wheelProposal.widthStuds/2-.5),
       widths=[15,13,11,9,7,5,3].filter(w=>w/2<=inner+E);
     for(const type of ['ladder','spine']){
       let chosen=null,attempts=0;
       search:for(const [leftTrim,rightTrim] of [[0,0],[0,1],[1,0],[1,1],[0,2],[2,0],[1,2],[2,1],[2,2],[2,3],[3,2],[3,3]]){
         const start=Math.max(1,Math.ceil(a-3)+leftTrim),end=Math.min(L-2,Math.floor(b+3)-rightTrim);
         if(start>a||end<b)continue;
         for(const width of widths){
           if(++attempts>policy.maxFrameSearchAttemptsPerFamily){attempts--;break search;}
           chosen=frame(target,plan,pkg,type,start,end,width,screen,cache);if(chosen)break search;
         }
       }
       const id=pkg.id+'-'+type,label=(pkg.enginePosition==='front'?'Front':'Rear')+' engine · '+(type==='ladder'?'twin-rail ladder':'three-rail spine');
       if(!chosen){candidates.push({id,label,packageId:pkg.id,placements:[],summary:{id,label,packageId:pkg.id,status:'withheld',reason:'No connected frame passed the target, wheel, reserved-space and attachment gates within the search budget.',attempts,physicalFitCertified:false}});continue;}
       const c=chosen,r=c.report,complete=pkg.complete,selectedShape=shapeStudy?.selectedId??'visual-hull';
       candidates.push({id,label,packageId:pkg.id,placements:c.placements,report:r,summary:{id,label,packageId:pkg.id,status:complete&&depthReady?'nominal-packaged-frame':complete?'nominal-frame-provisional-reference':'nominal-frame-incomplete-package',reason:!complete?'The bare frame passes nominal gates, but one or more requested component bays are unavailable.':!depthReady?'Depth evidence or source closure is insufficient for a preferred package.':null,attempts,parts:c.placements.length,connectedGroups:r.validation.components.length,nominalIssues:r.validation.issues.length,reservationConflicts:r.conflicts.length,railWidthStuds:c.width,railYStuds:c.railY,railRangeStuds:[c.start,c.end],segments:c.segments,spineSegments:c.spineSegments,crossmemberX:c.crossmemberX,spineAttachments:c.spineAttachments,axleRegionFreePorts:c.axleRegionFreePorts,bodyMountSiteCount:r.bodyMountSites.length,bom:r.bom,geometryBasis:'shared visual hull, not conditional exterior',shapeSelection:selectedShape,physicalFitCertified:false}});
     }
   }
   const eligible=candidates.filter(c=>c.summary.status==='nominal-packaged-frame'),preferred=eligible.slice().sort((a,b)=>b.summary.bodyMountSiteCount-a.summary.bodyMountSiteCount||b.summary.spineAttachments-a.summary.spineAttachments||a.summary.parts-b.summary.parts||a.id.localeCompare(b.id))[0];
   return {schema:'technic-vehicle-packaging-v1',target,packages,candidates,preferredId:preferred?.id??null,summary:{schema:'technic-vehicle-packaging-v1',status:preferred?'nominal-package-candidates':'package-withheld',depthEvidenceAdequate:depthReady,preferredId:preferred?.id??null,packages:packages.map(p=>({id:p.id,enginePosition:p.enginePosition,deckTopStuds:p.deckTopStuds,cabinBasis:p.cabinBasis,zones:p.zones,overlaps:p.overlaps,complete:p.complete,physicalFitCertified:false})),candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false}};
 }
 // Wheel-aware alternate frame. Relocate rail plane and reserve the precise
 // four/eight bolt locations before choosing segments and crossmembers.
 // A returned frame is still an unmounted, independently audited bare frame.
 function wheelFrame(study,plan,pkg,mount){
   const {axles,width,railY,span,anchorXs}=mount;
   if(![5,7,11,13,15].includes(width)||!Number.isInteger(railY*2)||axles.length!==2||axles.some(x=>!Number.isInteger(x*2))||!Number.isInteger(axles[1]-axles[0]))return null;
   const target=study.target,L=plan.dimensions.lengthStuds,frac=axles[0]-Math.floor(axles[0]),screen=screening(target,pkg),cache=new Map();
   let tries=0;
   // Keep rails on the same longitudinal pitch as the actual bearing frame.
   for(const [left,right] of [[0,0],[1,0],[0,1],[1,1],[2,0],[0,2],[2,1],[1,2],[2,2],[3,0],[0,3],[3,3]]){
     const start=Math.max(1+frac,axles[0]-span-2+left),end=Math.min(Math.floor(L-2-frac)+frac,axles[1]+span+2-right);
     if(start>axles[0]-span||end<axles[1]+span)continue;
     tries++;
     const f=frame(target,plan,pkg,'ladder',start,end,width,screen,cache,mount);
     if(f)return {...f,tries};
   }
   return null;
 }
 function exportFrame(study,id){
   const c=study.candidates.find(c=>c.id===id),pkg=c&&study.packages.find(p=>p.id===c.packageId);
   if(!pkg||!c.placements.length)throw Error('Choose a generated nominal bare frame.');
   const verified=audit(study.target,pkg,c.placements);if(!verified.ok)throw Error('Frame no longer passes its nominal placement audit.');
   return {schema:'technic-vehicle-frame-study-v1',candidateId:c.id,label:c.label,dimensions:{...study.target.dimensions},package:{id:pkg.id,zones:JSON.parse(JSON.stringify(pkg.zones)),complete:pkg.complete},placements:M.validate(c.placements),bom:verified.bom,validation:verified.validation,unusedOuterRailPorts:verified.bodyMountSites,review:{...c.summary},physicalFitCertified:false,buildabilityPromoted:false,scope};
 }
 function guides(study,id){
   const c=study.candidates.find(c=>c.id===id),pkg=c&&study.packages.find(p=>p.id===c.packageId);if(!pkg)throw Error('Unknown chassis candidate.');
   const lines=b=>{const p=[];for(let m=0;m<8;m++)p.push([0,1,2].map(k=>m&(1<<k)?b.max[k]:b.min[k]));return p.flatMap((a,i)=>[0,1,2].filter(k=>!(i&(1<<k))).map(k=>[a,p[i|(1<<k)]]));};
   const groups=[];
   for(const [colour,zones] of [[[.2,.85,.96],pkg.zones.filter(z=>z.status==='reserved'&&!z.id.includes('seat'))],[[.43,.85,.35],pkg.zones.filter(z=>z.status==='reserved'&&z.id.includes('seat'))],[[.95,.37,.32],pkg.zones.filter(z=>z.status==='withheld')]])if(zones.length)groups.push({colour,lines:zones.filter(z=>goodBox(z.box)).flatMap(z=>lines(z.box))});
   // Static nominal tyre envelope, shown as a reservation, not fitted wheels.
   const wheelLines=[];for(const w of pkg.wheelReservations){
     const [x,y,z]=w.radial.center,r=w.radial.radius;
     for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;for(const zz of [w.box.min[2],w.box.max[2]])wheelLines.push([[x+r*Math.cos(a),y+r*Math.sin(a),zz],[x+r*Math.cos(b),y+r*Math.sin(b),zz]]);if(i%6===0)wheelLines.push([[x+r*Math.cos(a),y+r*Math.sin(a),w.box.min[2]],[x+r*Math.cos(a),y+r*Math.sin(a),w.box.max[2]]]);}
   }
   groups.push({colour:[1,.65,.16],lines:wheelLines});return groups;
 }
 return Object.freeze({generate,audit,guides,exportFrame,hullBox,wheelFrame,repackInterior,interiorPolicy,policy,_frame:frame,_screening:screening});
});

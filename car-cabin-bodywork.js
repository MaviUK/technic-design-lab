/* Image-guided cabin transitions, using sloped bricks on pinned carriers.
 * Cardinal connections only; an opaque contour piece is never glass. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview);if(local)module.exports=api;else root.TechnicCarCabin=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x)),round=n=>Math.round(n*100)/100,X=[1,0,0],Z=[0,0,1],mul=(a,k)=>a.map(v=>v*k),add=(a,b)=>a.map((v,i)=>v+b[i]),key=v=>v.join(','),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
 const scope='Photo-derived cabin transition targets and actual mirrored, nominally pinned raised roof rails and studded slope supports. The roof rail target allows at most 0.05 studs of image-envelope rounding, not a mechanical tolerance. Slopes are opaque body contours; the glass itself remains unbuilt. No transparent glazing, exact moulded windscreen, physical fit, strength or assembly-order certification. Paint is preview-only.';
 // Extract robust centred upper-envelope width from an end silhouette.
 // End images are projections, not cross-sections. Quantities are ratios
 // anchored to the layout width, not calibrated measurements.
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
 function endTrace(profile){
   const b=profile?.bounds,rows=profile?.rows;
   if(profile?.schema!=='technic-car-orthogonal-photo-v1'||profile.view!=='front'||!b||!Number.isInteger(b.width)||!Number.isInteger(b.height)||b.width<32||b.height<20||!Array.isArray(rows)||rows.length!==b.height||rows.some(r=>!r||!Number.isInteger(r.min)||!Number.isInteger(r.max)||r.min<0||r.max>=b.width||r.max<r.min))return null;
   // Skip the topmost roof pixels, which can represent a single curved
   // apex, and use medians over short bands to suppress mirrors/noise.
   const samples=[.075,.125,.175,.225,.275,.325].map(depth=>{
     const a=rows.slice(Math.floor((depth-.025)*b.height),Math.ceil((depth+.025)*b.height));
     return {depth,ratio:round(median(a.map(r=>(r.max-r.min+1)/b.width))),offset:round(median(a.map(r=>Math.abs((r.max+r.min+1)/2/b.width-.5))))};
   });
   if(samples.some(p=>p.offset>.10||p.ratio<.30||p.ratio>1)||samples.slice(1).some((p,i)=>p.ratio<samples[i].ratio-.13)||samples[0].ratio>.93)return null;
   return {aspect:b.width/b.height,samples};
 }
 function atDepth(trace,depth){
   const a=trace.samples;depth=clamp(depth,a[0].depth,a.at(-1).depth);
   for(let i=1;i<a.length;i++)if(depth<=a[i].depth){const q=a[i-1],p=a[i];return q.ratio+(p.ratio-q.ratio)*(depth-q.depth)/(p.depth-q.depth);}
   return a.at(-1).ratio;
 }
 function widthEvidence(layout,regions,endProfiles={}){
   const traces={};for(const k of ['front','rear','unassigned']){const t=endTrace(endProfiles?.[k]);if(t)traces[k]=t;}
   const notes=[];
   // Known front/rear are independent angle labels but may be generated
   // from one image. Disagreeing width/height or upper profiles cannot
   // justify a blend; retain the selected primary end if possible.
   if(traces.front&&traces.rear){
     const a=traces.front,b=traces.rear,aspect=Math.abs(a.aspect-b.aspect)/Math.max(a.aspect,b.aspect),delta=Math.abs(a.samples[0].ratio-b.samples[0].ratio);
     if(aspect>.12||delta>.18){const keep=endProfiles.primary==='rear'?'rear':'front';delete traces[keep==='rear'?'front':'rear'];notes.push('End silhouettes disagree; retained the selected '+keep+' outline only.');}
   }
   const keys=Object.keys(traces),W=layout.dimensions.overallWidthStuds,H=layout.dimensions.heightStuds,g=layout.mount.groundPlaneStuds,station=x=>layout.target.stations[Math.round(x)];
   if(!keys.length)return {status:'rail-width-fallback',sourceViews:[],notes:['No sufficiently centred upper-end silhouette; retain the rail-width proxy.'],physicalFitCertified:false};
   for(const r of regions){
     const key=r.role==='windscreen'?'front':'rear',other=key==='front'?'rear':'front',view=traces[key]?key:traces.unassigned?'unassigned':other,t=traces[view];if(!t)continue;
     const upperDepth=clamp(1-(r.crest[1]-g)/H,.075,.325),lowerDepth=clamp(1-(r.foot[1]-g)/H,upperDepth,.325);
     const upper=round(Math.min(station(r.crest[0]).planWidth,W*atDepth(t,upperDepth))),lower=round(Math.min(station(r.foot[0]).planWidth,W*Math.max(atDepth(t,upperDepth),atDepth(t,lowerDepth))));
     if(upper<2||lower<2)continue;
     r.cabinWidth={sourceView:view,sourceIsOpposite:view===other,upperWidthStuds:upper,lowerWidthStuds:lower,upperDepth:round(upperDepth),lowerDepth:round(lowerDepth),taperStuds:round(lower-upper),basis:'Upper end silhouette bands scaled to selected overall width; symmetric estimates, not measured glass.'};
   }
   if(!regions.some(r=>r.cabinWidth))return {status:'rail-width-fallback',sourceViews:[],notes:['No usable cabin width at the selected transition stations.'],physicalFitCertified:false};
   if(keys.length===1)notes.push('One end outline provides the width proxy for both transitions; front/rear differences are not independently established.');
   return {status:'end-silhouette-estimate',sourceViews:keys,notes,samples:Object.fromEntries(keys.map(k=>[k,traces[k].samples])),physicalFitCertified:false};
 }
 function targetHalf(layout,plan,x){
   const fallback=layout.upperBodywork?.plan?.windscreen?.halfWidthStuds??(layout.dimensions.railWidthStuds-1)/2;
   const a=(plan?.regions||[]).filter(r=>r.cabinWidth).sort((a,b)=>a.crest[0]-b.crest[0]);
   if(!a.length)return fallback;
   const left=a[0],right=a.at(-1),f=left===right?0:clamp((x-left.crest[0])/(right.crest[0]-left.crest[0]),0,1);
   let width=left.cabinWidth.upperWidthStuds*(1-f)+right.cabinWidth.upperWidthStuds*f;
   for(const r of a){const d=(x-r.crest[0])*r.dir,span=Math.abs(r.foot[0]-r.crest[0]);if(d>0&&d<=span)width=r.cabinWidth.upperWidthStuds+(r.cabinWidth.lowerWidthStuds-r.cabinWidth.upperWidthStuds)*d/span;}
   return Math.min(width/2,layout.target.stations[clamp(Math.round(x),0,layout.target.stations.length-1)].planWidth/2);
 }
 function plan(layout,cues,endProfiles){
   const p=layout.upperBodywork?.plan;if(!p?.distinctCabin)return {status:'withheld',reason:'No distinct raised cabin in the sampled silhouette.',regions:[]};
   const s=layout.target.stations,L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,b=p.reference;

   const r=layout.researchCabinReference;
   if(p.researchSourceCue&&r?.status==='estimated-source-corroborated'&&r.transitions?.length===2){
     const regions=r.transitions.map(t=>({...t,foot:[t.foot[0],round(t.foot[1]+g)],crest:[t.crest[0],round(t.crest[1]+g)],angleDegrees:round(Math.atan2(t.crest[1]-t.foot[1],Math.abs(t.crest[0]-t.foot[0]))*180/Math.PI),cabinWidth:{sourceView:t.observedView,upperWidthStuds:round(2*t.halfWidthStuds),lowerWidthStuds:round(2*t.halfWidthStuds),basis:'Four registered image hue masks and estimated hull; not measured glass'},basis:'Actual source window hue cues projected onto estimated hull'}));
     // Existing roof generator indexes stations by integer crest/foot positions.
     for(const t of regions){t.foot[0]=Math.round(t.foot[0]);t.crest[0]=Math.round(t.crest[0]);}
     return {status:'estimated-transitions',regions,widthEvidence:{status:'actual-window-colour-hull-estimate',sourceViews:['left','front','rear','overhead'],physicalFitCertified:false},reason:null,researchSourceCue:true};
   }

   const win=cues?.features?.find(f=>f.role==='side-window'&&f.view==='side'&&f.box&&[f.box.left,f.box.width,f.box.top,f.box.height].every(Number.isFinite)&&f.box.left>=0&&f.box.width>0&&f.box.left+f.box.width<=1.001&&f.box.top>=0&&f.box.height>0&&f.box.top+f.box.height<=1.001);
   // Follow the rising and descending silhouette, rather than copying
   // the front slope to the rear. Fastback and notchback remain distinct.
   const regions=[];
   for(const side of ['left','right']){
     const dir=side==='left'?-1:1,edge=side==='left'?b.cabinStart:b.cabinEnd,deck=side==='left'?b.leftDeckTopStuds:b.rightDeckTopStuds,role=(side===layout.source.frontEnd)?'windscreen':'rear-window';
     const limit=Math.max(3,Math.ceil(L*.25));let foot=edge,top=edge;
     while(foot+dir>=1&&foot+dir<=L-1&&Math.abs(foot-edge)<limit&&s[foot].top>deck+.4)foot+=dir;
     while(top-dir>=1&&top-dir<=L-1&&Math.abs(top-edge)<4&&s[top].top<b.centralPeakStuds-.5)top-=dir;
     if(Math.abs(top-foot)<2||s[top].top-s[foot].top<1)continue;
     const windowEdge=win?L*(side==='left'?win.box.left:win.box.left+win.box.width):null;
     regions.push({role,side,dir,foot:[foot,round(s[foot].top+g)],crest:[top,round(s[top].top+g)],angleDegrees:round(Math.atan2(s[top].top-s[foot].top,Math.abs(top-foot))*180/Math.PI),sideWindowEdgeStuds:windowEdge===null?null:round(windowEdge),basis:'sampled side silhouette'+(win?' and estimated side-window extent':'')});
   }
   return {status:regions.length?'estimated-transitions':'withheld',regions,widthEvidence:widthEvidence(layout,regions,endProfiles),reason:regions.length?null:'No distinct cabin transition passed the silhouette gate.'};
 }
 function refine(layout,cues,{maxParts=M.MAX,maxPairs=8,endProfiles=null}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.cabinBodywork)throw Error('Start with a scale layout without cabin bodywork.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxPairs)||maxPairs<0||maxPairs>12)throw Error('Invalid cabin part budget.');
   const out=copy(layout),record={schema:'technic-car-cabin-v1',status:'withheld',plan:{regions:[]},pairs:[],roofRails:[],partIds:[],appearance:{},addedParts:0,trials:0,scope,physicalFitCertified:false};out.cabinBodywork=record;
   if(layout.mount?.status!=='nominal-mounted'){record.reason='Cabin contour requires mounted wheels.';return out;}
   record.plan=plan(layout,cues,endProfiles);if(!record.plan.regions.length){record.reason=record.plan.reason;return out;}
   let parts=M.validate(layout.placements),valid=C.validateAssembly(parts),metric=Shape.review(layout);
   if(!valid.ok)throw Error('Cabin contour requires a valid nominal assembly.');
   record.before=metric.meanOverlapPercent;record.roofBefore=metric.roof;
   function roofGap(rawParts){
     const band=layout.upperBodywork.plan.bands.find(b=>b.role==='cabin');
     const cells=rawParts.map(C.place).filter(p=>!['wheel','tyre','pin','axle','bush'].includes(p.def.kind)).flatMap(p=>p.cells);
     let sum=0,count=0;
     for(let x=band.start+.5;x<band.end;x++)for(let z=-Math.floor(targetHalf(layout,record.plan,x))+.5;z<Math.floor(targetHalf(layout,record.plan,x));z++){
       const target=(layout.target.stations[Math.floor(x)].top+layout.target.stations[Math.ceil(x)].top)/2+layout.mount.groundPlaneStuds;
       let y=layout.mount.groundPlaneStuds;for(const c of cells)if(x>=c.box.min[0]&&x<=c.box.max[0]&&z>=c.box.min[2]&&z<=c.box.max[2])y=Math.max(y,c.box.max[1]);
       sum+=Math.abs(target-y);count++;
     }
     return count?round(sum/count):null;
   }
   let centralGap=roofGap(parts);record.centralRoofGapBefore=centralGap;
   const s=layout.target.stations,g=layout.mount.groundPlaneStuds,L=layout.dimensions.lengthStuds,fit=p=>C.place(p).cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box));
   // Raise the roof using paired horizontal liftarms. Two distinct
   // existing vertical bores per rail; a second layer can use unused
   // bores of the first. All new pins must be fully seated.
   function roofOptions(){
     const band=layout.upperBodywork.plan.bands.find(b=>b.role==='cabin'),hosts=parts.map(C.place),solid=hosts.flatMap(p=>p.cells),used=new Set(valid.mates.map(m=>m.host+':'+m.port)),free=hosts.flatMap(h=>h.ports).filter(p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[1])===1&&!used.has(p.id)),map=new Map(free.map(p=>[key(p.center),p])),opts=[],Y=[0,1,0],lengths={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525'};
     for(const p of free){
       const [x,y,z]=p.center;if(z<1||y+1.5<g+layout.upperBodywork.plan.reference.centralPeakStuds-3||x<band.start-1||x>band.end)continue;
       for(const n of [3,5,7,9,11]){if(x+n-1>band.end+1)continue;if(record.plan.widthEvidence.status==='end-silhouette-estimate'&&Array.from({length:n},(_,i)=>x+i).some(t=>z+.5>targetHalf(layout,record.plan,t)+.01))continue;
         const match=[];for(let k=0;k<n;k++)if([-z,z].every(zz=>map.has(key([x+k,y,zz]))))match.push(k);
         if(match.length<2||match.at(-1)-match[0]<2||match[0]>1||n-1-match.at(-1)>1)continue;
         const added=[],ids=[],paint={};let good=true;
         for(const sign of [-1,1]){const id='cabin-roof-'+record.roofRails.length+'-'+sign,beam=raw(id,lengths[n],[x,y+1,sign*z],Y,X),cells=C.place(beam).cells;
           if(!cells.every(c=>{const b={min:c.box.min,max:[c.box.max[0],c.box.max[1]-.05,c.box.max[2]]};return Body.boxFits(layout,b,true)&&Body.reserveFits(layout,c.box)&&!solid.some(v=>C.cellOverlap(c,v));})){good=false;break;}
           added.push(beam);ids.push(id);paint[id]='body';for(const k of [match[0],match.at(-1)])added.push(raw(id+'-pin-'+k,'2780',[x+k,y+.5,sign*z],Y,X));
         }
         if(good)opts.push({added,ids,paint,x,y:y+1,z,n,score:(y+1.5)*10+n*.5+z*.15});
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   for(let i=0;i<4&&parts.length+6<=maxParts;i++){
     let best=null;
     for(const o of roofOptions().slice(0,18)){record.trials++;const next=parts.concat(o.added);
       if(!Mount.screenCladding(layout,o.added).ok)continue;const v=C.validateAssembly(next);
       if(!v.ok||!o.added.filter(p=>p.part==='2780').every(p=>v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length===2))continue;
       const after=Shape.review({...layout,placements:next});
       if(after.meanOverlapPercent<metric.meanOverlapPercent||after.side.intersectionOverUnionPercent<metric.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<metric.top.intersectionOverUnionPercent)continue;
       const newGap=roofGap(next),centralGain=(centralGap??0)-(newGap??0);
       if(after.meanOverlapPercent===metric.meanOverlapPercent&&centralGain<=0)continue;
       const heightGain=(metric.roof?.heightGapStuds??0)-(after.roof?.heightGapStuds??0),gain=after.meanOverlapPercent-metric.meanOverlapPercent,score=heightGain*3+gain+centralGain*2;
       if(!best||score>best.score)best={o,next,v,after,score,gain,newGap};
     }
     if(!best)break;
     const {o,next,v,after,gain,newGap}=best;centralGap=newGap;record.roofRails.push({start:o.x,length:o.n,height:o.y,lateralStuds:o.z,partIds:o.added.map(p=>p.id),railIds:o.ids,gain:round(gain)});record.partIds.push(...o.added.map(p=>p.id));Object.assign(record.appearance,o.paint);parts=next;valid=v;metric=after;
   }
   function options(region,prefix=[],anchored=null){
     const hosts=parts.concat(prefix).map(C.place),solid=hosts.flatMap(h=>h.cells),used=new Set(valid.mates.map(m=>m.host+':'+m.port));if(anchored)for(const id of anchored.used)used.add(id);
     const free=hosts.flatMap(h=>h.ports).filter(p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[2])===1&&!used.has(p.id)),map=new Map(free.map(p=>[key(p.center),p])),opts=[];
     // A 2-hole Technic brick pinned from the side is a two-stud
     // carrier for the high/low 45-degree slope, not a fake hinge.
     const along=mul(X,region.dir),axis=mul(Z,region.dir),lo=Math.min(region.foot[0],region.crest[0]),hi=Math.max(region.foot[0],region.crest[0]);
     for(const p of free){const [x,y,z]=p.center,q=map.get(key(add(p.center,along)));if(!q||(anchored&&(!anchored.hosts.includes(p.owner)||!anchored.hosts.includes(q.owner)))||z<0||x<lo-1||x>hi+1||x+region.dir<lo-1||x+region.dir>hi+1)continue;
       const roof=s[Math.max(0,Math.min(L,Math.round(x)))].top+g;
       const windowDistance=region.sideWindowEdgeStuds==null?0:Math.abs(x-region.sideWindowEdgeStuds);
       if(y+1.7<roof-2.6||y+1.7>roof+.01)continue;
       for(const normal of [-1,1]){const zz=z+normal;if(zz<Math.max(2.5,(layout.dimensions.railWidthStuds-1)/2-0.5)||zz+.5>s[Math.round(x)].planWidth/2+.01)continue;
         // Never paint a concealed internal carrier as a body surface.
         const a=[x,y,zz],b=[x,y,-zz],hs=[p.center,q.center].map(v=>[v[0],v[1],-v[2]]);
         if(!hs.every(v=>map.has(key(v))))continue;
         const added=prefix.slice(),paint={},slopeIds=[];let good=true;
         for(const [j,pos] of [a,b].entries()){
           const id='cabin-'+record.pairs.length+'-'+j,brick=raw(id+'-carrier','32000',pos,axis,along),slope=raw(id+'-slope','3040b',add(pos,[0,.5,0]),axis,along),pins=[0,1].map(k=>raw(id+'-pin-'+k,'2780',[pos[0]+k*region.dir,y,pos[2]+(j?normal:-normal)*.5],Z,X));
           if(![brick,slope].every(fit)||[brick,slope].some(t=>C.place(t).cells.some(c=>solid.some(v=>C.cellOverlap(c,v))))){good=false;break;}
           added.push(brick,slope,...pins);paint[brick.id]='body';paint[slope.id]='body';slopeIds.push(slope.id);
         }
         if(!good)continue;
         // Rank by proximity to the upper silhouette, then to the
         // approximate window edge and the outer body plane.
         const desired=targetHalf(layout,record.plan,x);if(region.cabinWidth&&[x,x+region.dir].some(t=>zz+.5>targetHalf(layout,record.plan,t)+.01))continue;const score=5-Math.abs(roof-(y+1.7))*2-windowDistance*.12+(region.cabinWidth?-Math.abs(zz+.5-desired)*.35:Math.abs(zz)*.18);
         opts.push({added,paint,slopeIds,score:score-(prefix.length?1:0),x,y,z:zz,extension:!!prefix.length});
       }
     }
     return opts.sort((a,b)=>b.score-a.score||a.x-b.x||a.z-b.z);
   }
   function extended(region){
     const hosts=parts.map(C.place),solid=hosts.flatMap(p=>p.cells),used=new Set(valid.mates.map(m=>m.host+':'+m.port)),free=hosts.flatMap(h=>h.ports).filter(p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[2])===1&&!used.has(p.id)),map=new Map(free.map(p=>[key(p.center),p])),opts=[],seen=new Set();
     const lo=Math.min(region.foot[0],region.crest[0]),hi=Math.max(region.foot[0],region.crest[0]);
     // A mirrored 5L extension is anchored by two existing round bores.
     // Its two unused holes can put a slope carrier just beyond the old
     // support. No one-pin pivot or extension longer than two studs beyond its support.
     for(const p of free){const [x,y,z]=p.center;if(z<1||x<lo-4||x>hi+4)continue;
       for(const dir of [-1,1]){const span=mul(X,dir),q=map.get(key(add(p.center,span)));if(!q||!map.has(key([x,y,-z]))||!map.has(key([q.center[0],y,-z])))continue;
         for(const offset of [1,2]){const start=x-offset*dir,zz=z+1,k=[start,y,zz,dir].join(',');if(seen.has(k))continue;if(seen.size>=60)return opts.sort((a,b)=>b.score-a.score);seen.add(k);
           const prefix=[],usedIds=[],newHosts=[];let good=true;
           for(const sign of [1,-1]){const id='cabin-ext-'+record.pairs.length+'-'+sign,beam=raw(id,'32316',[start,y,sign*zz],Z,span);
             if(!fit(beam)||C.place(beam).cells.some(c=>solid.some(v=>C.cellOverlap(c,v)))){good=false;break;}
             prefix.push(beam);newHosts.push(id);
             for(const t of [x,q.center[0]]){const h=map.get(key([t,y,sign*z]));usedIds.push(h.id,id+':'+Math.round((t-start)/dir));prefix.push(raw(id+'-pin-'+t,'2780',[t,y,sign*(z+.5)],Z,X));}
           }
           if(good)opts.push(...options(region,prefix,{used:usedIds,hosts:newHosts}));
         }
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   for(let pass=0;pass<maxPairs&&parts.length+8<=maxParts;pass++){
     let accepted=false;
     // Alternate front/rear so one transition cannot monopolise budget.
     const regions=record.plan.regions.slice().sort((a,b)=>record.pairs.filter(p=>p.role===a.role).length-record.pairs.filter(p=>p.role===b.role).length);
     for(const region of regions){
       const direct=options(region);for(const o of direct.concat(parts.length+14<=maxParts&&!direct.length?extended(region).slice(0,12):[]).slice(0,28)){
         if(parts.length+o.added.length>maxParts)continue;
         if(record.trials>=96)break;record.trials++;
         const next=parts.concat(o.added);if(!Mount.screenCladding(layout,o.added).ok)continue;
         const v=C.validateAssembly(next);if(!v.ok||!o.added.filter(p=>p.part==='2780').every(p=>v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length===2)||!o.slopeIds.every(id=>v.mates.filter(m=>m.host===id&&m.type==='stud-clutch').length===2))continue;
         const after=Shape.review({...layout,placements:next});if(after.meanOverlapPercent<=metric.meanOverlapPercent||after.side.intersectionOverUnionPercent<metric.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<metric.top.intersectionOverUnionPercent)continue;
         record.pairs.push({role:region.role,station:o.x,height:o.y,lateralStuds:o.z,extension:o.extension,slopeIds:o.slopeIds,partIds:o.added.map(p=>p.id),gain:round(after.meanOverlapPercent-metric.meanOverlapPercent)});record.partIds.push(...o.added.map(p=>p.id));Object.assign(record.appearance,o.paint);parts=next;valid=v;metric=after;accepted=true;break;
       }
       if(accepted)break;
     }
     if(!accepted)break;
   }
   record.after=metric.meanOverlapPercent;record.roofAfter=metric.roof;record.centralRoofGapAfter=roofGap(parts);
   if(record.pairs.length||record.roofRails.length){record.status='nominal-cabin-contours';record.addedParts=record.partIds.length;out.placements=M.validate(parts);out.validation=valid;out.bom=M.bom(parts);}
   else record.reason='No symmetric two-pin roof rail or slope carrier improved the nominal silhouette inside the prescribed envelope.';
   return out;
 }
 function guides(layout){
   const regions=layout.cabinBodywork?.plan?.regions||[],z0=layout.upperBodywork?.plan?.windscreen?.halfWidthStuds??(layout.dimensions.railWidthStuds-1)/2;
   return regions.map(r=>{const [x,y]=r.foot,[a,b]=r.crest,z=Math.min(z0,layout.target.stations[x].planWidth/2-.5,layout.target.stations[a].planWidth/2-.5),lower=r.cabinWidth?r.cabinWidth.lowerWidthStuds/2:z,upper=r.cabinWidth?r.cabinWidth.upperWidthStuds/2:z;return {colour:[.46,.68,1],lines:[[[x,y,-lower],[a,b,-upper]],[[x,y,lower],[a,b,upper]],[[x,y,-lower],[x,y,lower]],[[a,b,-upper],[a,b,upper]]]};});
 }
 return Object.freeze({plan,refine,guides,targetHalf,endTrace});
});

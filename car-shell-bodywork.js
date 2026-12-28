/* Supported exterior gap filling using existing documented panel ports.
 * Each candidate retains the prior assembly, uses two seated pins per panel, and mirrors off-centre panels. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview);if(local)module.exports=api;else root.TechnicCarShell=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape){
 'use strict';
 const copy=o=>JSON.parse(JSON.stringify(o)),xyz=v=>v.join(','),axisIndex=a=>a.findIndex(v=>v!==0),unit=(i,s=1)=>[0,1,2].map(j=>i===j?s:0),sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
 const orientations=[[1,0],[2,0],[0,2]].map(([a,b])=>({axis:unit(a),along:unit(b)}));
 const templates=['64782','15458','71709'].flatMap(part=>orientations.map(o=>{const p=C.place(raw('template',part,[0,0,0],o.axis,o.along));return {...p,box:{min:[0,1,2].map(i=>Math.min(...p.cells.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...p.cells.map(c=>c.box.max[i])))}};}));
 const scope='Supplemental exterior panels are real modelled placements using original documented round bores, two fully seated pins, sampled body envelope, static tyre reservations and nominal collision/connectivity checks. Unfilled regions remain unbuilt. Not a finished body or verified physical build.';
 function refine(layout,{maxParts=M.MAX,maxPanels=12,largeContours=false,reserveCabin=false,regional=false,protectBody=null,sourceEvaluator=null,continuityEvaluator=null,curveEvaluator=null}={}){
   const field=regional?'regionalBodywork':'shellBodywork';
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout[field])throw Error('Start with a scale concept without supplemental shell panels.');
   if(typeof regional!=='boolean'||protectBody!==null&&typeof protectBody!=='function'||typeof reserveCabin!=='boolean'||!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>(largeContours?M.CAPACITY:M.MAX)||!Number.isInteger(maxPanels)||maxPanels<0||maxPanels>18)throw Error('Invalid shell panel budget.');
   const out=copy(layout),record={status:'withheld',panels:[],partIds:[],appearance:{},addedParts:0,trials:0,scope,reserveCabin,physicalFitCertified:false};
   out[field]=record;if(layout.mount?.status!=='nominal-mounted')return out;
   const sourceSearch=regional&&sourceEvaluator?.rankAdditions?record.sourceSearch={status:'no-scoreable-straight-on-reference',evaluated:0,compared:0,rejectedBySource:0,failedComparison:0,selected:[],physicalFitCertified:false}:null;
   if(sourceSearch&&sourceEvaluator.hardSourceViews){try{const available=sourceEvaluator.score(layout).views.filter(v=>!v.advisory&&v.overlapPixels!==null).length;if(available)sourceSearch.status='fixed-source-guided';}catch(e){sourceSearch.status='source-comparison-unavailable';sourceSearch.reason=e.message;}}
   const continuitySearch=regional&&continuityEvaluator?.rankAdditions?record.continuitySearch={status:'fixed-visible-skin-guided',evaluated:0,rejectedByContinuity:0,failedComparison:0,selected:[],physicalFitCertified:false}:null;
   const curveSearch=curveEvaluator?.rankAdditions?record.curveSearch={evaluated:0,rejected:0,failedComparison:0,selected:[],physicalFitCertified:false}:null;
   const review=regional?Shape.regionalReview:Shape.review,initial=review(layout);
   if(regional){record.scope='Fixed front/rear overhang and three wheelbase zones independently scored from side and plan silhouettes. Search the weakest attainable projection zones first, retain all original pinned joints and previously accepted cladding. Only complete mounted panels that improve a targeted zone and regress no region are accepted. Nominal silhouette proxy, not measured appearance or physical assembly.';record.beforeRegions=initial.regions;record.afterRegions=initial.regions;record.targets=[];if(!initial.regions.length){record.reason='No reliable axle boundaries for regional review.';return out;}}
   let parts=M.validate(layout.placements),valid=C.validateAssembly(parts),metrics=initial;
   const mateKey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
   const regionKey=r=>r.plane+'/'+r.region;
   if(!valid.ok)throw Error('Shell filling requires a valid baseline.');
   const L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,stations=layout.target.stations;
   const station=x=>stations[Math.max(0,Math.min(L,Math.round(x)))];
   function candidates(){
     const used=new Set(valid.mates.map(m=>m.host+':'+m.port)),hosts=parts.map(C.place),solid=hosts.flatMap(p=>p.cells),free=hosts.flatMap(h=>h.ports).filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id));
     const key=(p,a)=>xyz(p)+'|'+axisIndex(a),map=new Map(free.map(p=>[key(p.center,p.axis),p])),seen=new Set(),opts=[];
     // Seed only through compatible existing ports; each subsequent port
     // must mate across exactly one stud to another free round host bore.
     for(const spec of templates)for(const p of free)for(const q of spec.ports){
       const n=axisIndex(q.axis);if(n!==axisIndex(p.axis))continue;
       for(const sign of [-1,1]){
         const normal=unit(n,sign),pos=sub(add(p.center,normal),q.center),k=spec.part+'|'+xyz(spec.axis)+'|'+xyz(pos);
         if(seen.has(k))continue;seen.add(k);
         const plane=axisIndex(spec.axis),st=station(pos[0]),region=layout.upperBodywork?.plan?.bands?.find(b=>pos[0]>=b.start&&pos[0]<=b.end);
         // Only exterior-facing panels: no arbitrary internal bulk fill.
         if(plane===1&&(pos[1]+.5<st.top+g-3.75||pos[1]+.5>st.top+g+.01))continue;
         if(plane===2&&(Math.abs(pos[2])+.5<st.planWidth/2-3||Math.abs(pos[2])+.5>st.planWidth/2+.01))continue;
         if(plane===0&&pos[0]>layout.dimensions.axlesStuds[0]-1&&pos[0]<layout.dimensions.axlesStuds[1]+1)continue;
         // Keep the cabin's window band open rather than pretend a solid
         // opaque body panel is glass. Roof planes remain eligible.
         if(plane===2&&region?.role==='cabin'&&pos[1]+spec.box.max[1]>g+Math.max(layout.upperBodywork.plan.reference.leftDeckTopStuds,layout.upperBodywork.plan.reference.rightDeckTopStuds)+1)continue;
         const placed=raw('shell-panel',spec.part,pos,spec.axis,spec.along),box={min:add(spec.box.min,pos),max:add(spec.box.max,pos)};
         // Alternative only: reserve the estimated side-window corridor
         // from overly broad horizontal panels below the central roof.
         // The completed alternative must still win the final quality audit.
         const plan=layout.upperBodywork?.plan;
         if(reserveCabin&&plane===1&&plan?.distinctCabin&&box.max[0]>plan.reference.cabinStart&&box.min[0]<plan.reference.cabinEnd&&box.max[1]>g+Math.max(plan.reference.leftDeckTopStuds,plan.reference.rightDeckTopStuds)+.05&&box.min[1]<g+plan.reference.centralPeakStuds-1.25&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))>layout.dimensions.overallWidthStuds*.32)continue;
         if(!Body.boxFits(layout,box,true)||!Body.reserveFits(layout,box))continue;
         const matches=[];
         for(const localPort of spec.ports)for(const s of [-1,1]){
           const port={...localPort,center:add(localPort.center,pos)};
           const d=unit(axisIndex(port.axis),s),host=map.get(key(add(port.center,d),port.axis));if(!host)continue;
           matches.push({host,port,d,centre:add(port.center,mul(d,.5))});
         }
         let pair=null,separation=0;
         for(let a=0;a<matches.length;a++)for(let b=a+1;b<matches.length;b++){
           const u=matches[a],v=matches[b],sep=Math.hypot(...sub(u.port.center,v.port.center));if(sep<2||sep<=separation||u.host.id===v.host.id||u.port.id===v.port.id)continue;pair=[u,v];separation=sep;
         }
         if(!pair||solid.some(o=>C.cellOverlap({box},o)))continue;
         // Rank by gaps near the panel, area and proximity to the exterior.
         const lo=box.min[0],hi=box.max[0];
         const missing=metrics[plane===1?'top':'side'].stations.filter(s=>s.x>=lo&&s.x<=hi).reduce((n,s)=>n+s.missingAreaStuds,0);
         if(missing<=0)continue;
         const bias=plane===1?2:plane===2?1:0,area=spec.def.length*spec.def.width;
         const targets=regional?metrics.regions.filter(r=>r.plane===(plane===1?'top':'side')&&r.missingSamples>0&&hi>r.start&&lo<r.end).sort((a,b)=>a.overlapPercent-b.overlapPercent||b.missingSamples-a.missingSamples):[];
         if(regional&&!targets.length)continue;
         opts.push({placed,pair,plane,region:region?.role||'end',score:Math.min(missing,area)*2+area*.12+bias,separation,targets});
       }
     }
     return opts.sort((a,b)=>(regional?a.targets[0].overlapPercent-b.targets[0].overlapPercent:0)||b.score-a.score||b.separation-a.separation);
   }
   for(let i=0;record.panels.length<maxPanels&&parts.length+3<=maxParts;i++){
     let accepted=null;const options=candidates(),lookup=new Map(options.map(c=>[c.placed.part+'|'+xyz(c.placed.position)+'|'+xyz(c.placed.axis),c]));
     const eligible=options.filter(c=>c.placed.position[2]>=0&&!(c.plane===2&&c.placed.position[2]===0));
     // Allow the next weakest zone a chance if the weakest has no feasible
     // mounting solution; reserve at most four first-pass candidates per zone.
     const ranked=regional?(()=>{const kept=[],spare=[],counts=new Map();for(const c of eligible){const k=regionKey(c.targets[0]),n=counts.get(k)||0;counts.set(k,n+1);(n<4?kept:spare).push(c);}return [...kept,...spare].slice(0,36);})():eligible.slice(0,20);
     function proposal(c){
       const mirrored=c.placed.position[2]!==0?lookup.get(c.placed.part+'|'+xyz(c.placed.position.map((v,j)=>j===2?-v:v))+'|'+xyz(c.placed.axis)):null;
       if(c.placed.position[2]!==0&&!mirrored)return null;
       const group=mirrored?[c,mirrored]:[c];if(record.panels.length+group.length>maxPanels||parts.length+group.length*3>maxParts)return null;
       const mounted=group.map((o,j)=>{const id=(regional?'regional-shell-':'shell-')+i+'-'+j,placed={...o.placed,id},pins=o.pair.map((m,k)=>raw(id+'-pin-'+k,'2780',m.centre,m.port.axis,unit((axisIndex(m.port.axis)+1)%3)));return {o,placed,pins};});
       return {c,mounted,pins:mounted.flatMap(m=>m.pins),adds:mounted.flatMap(m=>[m.placed,...m.pins])};
     }
     let queue=ranked;const sourceRanked=sourceSearch?.status==='fixed-source-guided',continuityRanked=!!continuitySearch,curveRanked=!!curveSearch;
     if(sourceRanked||continuityRanked||curveRanked){
       const baseline={...layout,placements:parts,[field]:record};
       queue=ranked.map(proposal).filter(Boolean).map((p,order)=>{
         let rating=null,continuity=null,curve=null;
         if(sourceRanked){sourceSearch.evaluated++;try{rating=sourceEvaluator.rankAdditions(baseline,p.adds);if(rating.guardedViews)sourceSearch.compared++;if(!rating.eligible){sourceSearch.rejectedBySource++;return null;}}catch(e){sourceSearch.failedComparison++;return null;}}
         if(continuityRanked){continuitySearch.evaluated++;try{continuity=continuityEvaluator.rankAdditions(baseline,p.adds,p.mounted.map(x=>x.placed.id));if(!continuity.eligible){continuitySearch.rejectedByContinuity++;return null;}}catch(e){continuitySearch.failedComparison++;return null;}}
         if(curveRanked){curveSearch.evaluated++;try{curve=curveEvaluator.rankAdditions(baseline,p.adds,p.mounted.map(x=>x.placed.id));if(!curve.eligible){curveSearch.rejected++;return null;}}catch(e){curveSearch.failedComparison++;return null;}}
         return {...p,rating,continuity,curve,order};
       }).filter(Boolean).sort((a,b)=>(curveRanked?b.curve.netClad-a.curve.netClad||b.curve.netNear-a.curve.netNear:0)||(continuityRanked?b.continuity.netCrossPanelLinks-a.continuity.netCrossPanelLinks||b.continuity.netLinks-a.continuity.netLinks||b.continuity.netSamples-a.continuity.netSamples:0)||(b.rating?.gain??0)-(a.rating?.gain??0)||a.order-b.order);
     }
     for(const entry of queue){
       if(record.trials>=(regional?72:100))break;record.trials++;
       const candidate=sourceRanked||continuityRanked||curveRanked?entry:proposal(entry);if(!candidate)continue;
       const {c,mounted,pins,adds,rating,continuity,curve}=candidate;
       if(!Mount.screenCladding(layout,adds).ok)continue;
       const next=parts.concat(adds),v=C.validateAssembly(next);if(!v.ok||!pins.every(p=>v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length===2))continue;
       if(regional){const keys=new Set(v.mates.map(mateKey));if(valid.mates.some(m=>!keys.has(mateKey(m)))||mounted.some(m=>m.o.pair.some((root,k)=>{const j=v.mates.filter(x=>x.shaft===m.pins[k].id&&x.type==='pin-joint');return j.length!==2||!j.some(x=>x.host+':'+x.port===root.host.id)||!j.some(x=>x.host+':'+x.port===m.placed.id+':'+root.port.index);})))continue;}
       const trial={...layout,placements:next,[field]:{...record,appearance:{...record.appearance,...Object.fromEntries(adds.map(p=>[p.id,p.part==='2780'?'pin':'body']))}}},after=review(trial);
       if(after.meanOverlapPercent<=metrics.meanOverlapPercent||after.side.intersectionOverUnionPercent<metrics.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<metrics.top.intersectionOverUnionPercent)continue;
       let target=null;
       if(regional){
         if(!Shape.preservesRegions(metrics.regions,after.regions))continue;
         // A bounding box can cross a weak region without covering any
         // of its missing cells. Credit the weakest region actually improved.
         target=c.targets.find(t=>{const a=after.regions.find(v=>regionKey(v)===regionKey(t));return a&&a.coveredSamples>t.coveredSamples&&a.coveredSamples*(t.targetSamples+t.protrudingSamples)>t.coveredSamples*(a.targetSamples+a.protrudingSamples);});
         if(!target||protectBody&&!protectBody({...layout,placements:parts,[field]:record},trial))continue;
       }
       accepted={next,v,after,adds,mounted,target,rating,continuity,curve};break;
     }
     if(!accepted)break;
     const {next,v,after,adds,mounted,target,rating,continuity,curve}=accepted;
     if(curveSearch&&curve)curveSearch.selected.push({group:i,netClad:curve.netClad,netNear:curve.netNear,addedExcess:curve.addedExcess,physicalFitCertified:false});
     if(continuitySearch&&continuity)continuitySearch.selected.push({group:i,addedLinks:continuity.addedLinks,netCrossPanelLinks:continuity.netCrossPanelLinks,addedSamples:continuity.addedSamples,lostLinks:continuity.lostLinks,lostSamples:continuity.lostSamples,views:continuity.views.map(x=>({view:x.view,addedLinks:x.addedLinks,addedSamples:x.addedSamples,after:x.after})),physicalFitCertified:false});
     if(sourceSearch&&rating)sourceSearch.selected.push({group:i,guardedViews:rating.guardedViews,recoveredPixels:rating.recoveredPixels,addedExcessPixels:rating.addedExcessPixels,meanGain:Math.round(rating.gain*1000)/1000,views:rating.views,physicalFitCertified:false});
     if(regional){const a=after.regions.find(v=>regionKey(v)===regionKey(target));record.targets.push({region:target.region,plane:target.plane,before:target.overlapPercent,after:a.overlapPercent,coveredGain:a.coveredSamples-target.coveredSamples,panelIds:mounted.map(m=>m.placed.id)});}
     for(const {o,placed,pins} of mounted)record.panels.push({id:placed.id,part:placed.part,orientation:['end','deck','side'][o.plane],region:o.region,pins:pins.map(p=>p.id),...(regional?{roots:o.pair.map((m,k)=>({pinId:pins[k].id,hostPort:m.host.id,panelPort:placed.id+':'+m.port.index}))}:{}),group:i,groupGain:Math.round((after.meanOverlapPercent-metrics.meanOverlapPercent)*100)/100});
     for(const p of adds){record.partIds.push(p.id);record.appearance[p.id]=p.part==='2780'?'pin':'body';}
     parts=next;valid=v;metrics=after;
   }
   if(record.panels.length){record.status='nominal-shell-panels';record.addedParts=record.partIds.length;out.placements=M.validate(parts);out.validation=valid;out.bom=M.bom(parts);}
   record.before=initial.meanOverlapPercent;record.after=metrics.meanOverlapPercent;record.partBudget=maxParts;if(regional){record.afterRegions=metrics.regions;if(!record.panels.length)record.reason='No complete supported panel group improved a weak region without regression.';}return out;
 }

 // Replay the original pre-detail shell while skipping only a diagnosed
 // mirrored deck pair. Do not remove parts from a completed car or cascade
 // through dependent groups. Every retained joint must seat exactly as before.
 function replayWithoutGroup(layout,original,group){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.shellBodywork||original?.schema!==layout.schema||!Number.isInteger(group))throw Error('Local shell replay requires the original pre-detail shell.');
   const plan=original.shellBodywork,panels=plan?.panels||[],removed=panels.filter(p=>p.group===group),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
   if(removed.length!==2||removed.some(p=>p.orientation!=='deck'||p.pins?.length!==2))throw Error('Only one independently identified mirrored deck group may be omitted.');
   const fixed=M.validate(layout.placements),originalParts=M.validate(original.placements),by=new Map(originalParts.map(p=>[p.id,p])),fixedIds=new Set(fixed.map(p=>p.id)),shellIds=panels.flatMap(p=>[p.id,...p.pins]);
   if(!same(layout.dimensions,original.dimensions)||!same(layout.target,original.target)||!same(layout.mount,original.mount)||!same(layout.source,original.source)||fixed.some(p=>!same(p,by.get(p.id)))||new Set(shellIds).size!==shellIds.length||shellIds.some(id=>fixedIds.has(id)||!by.has(id))||!same(shellIds.slice().sort(),plan.partIds.slice().sort())||fixed.length+shellIds.length!==originalParts.length)throw Error('Shell replay source or inventory differs.');
   const [a,b]=removed.map(p=>by.get(p.id)),mirror=[a.position[0],a.position[1],-a.position[2]||0];
   if(a.part!==b.part||!same(a.axis,b.axis)||!same(a.along,b.along)||a.position[2]===0||!same(mirror,b.position))throw Error('Excluded group is not a mirrored panel pair.');
   const ov=C.validateAssembly(originalParts),old=C.validateAssembly(fixed);if(!ov.ok||!old.ok)throw Error('Shell replay source is not nominally valid.');
   const out=copy(layout),r={...copy(plan),status:'withheld',panels:[],partIds:[],appearance:{},addedParts:0,trials:0,localReplay:{omittedGroup:group,omittedPartCount:removed.length*3,retainedGroups:0,physicalFitCertified:false},scope:scope+' One diagnosed obstructing pair omitted before detail generation; exact retained shell joints replayed.'};
   out.shellBodywork=r;let parts=fixed,v=old,metrics=Shape.review(layout);r.before=metrics.meanOverlapPercent;
   for(const g of [...new Set(panels.map(p=>p.group))]){
     if(g===group)continue;
     const members=panels.filter(p=>p.group===g),ids=members.flatMap(p=>[p.id,...p.pins]),added=ids.map(id=>by.get(id)),next=parts.concat(added),nv=C.validateAssembly(next),nextMates=new Set(nv.mates.map(m=>JSON.stringify(m)));
     r.trials++;
     if(!nv.ok||!Mount.screenCladding(layout,added).ok||v.mates.some(m=>!nextMates.has(JSON.stringify(m))))throw Error('A retained shell group depends on the omitted pair.');
     for(const p of members)for(const id of p.pins){const before=ov.mates.filter(m=>m.shaft===id&&m.type==='pin-joint'),after=nv.mates.filter(m=>m.shaft===id&&m.type==='pin-joint');if(before.length!==2||after.length!==2||!before.every(m=>nextMates.has(JSON.stringify(m))))throw Error('A retained shell pin lost its original seat.');}
     const after=Shape.review({...layout,placements:next});if(after.side.intersectionOverUnionPercent<metrics.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<metrics.top.intersectionOverUnionPercent)throw Error('Retained shell replay regressed a projection.');
     for(const p of members)r.panels.push({...copy(p),groupGain:Math.round((after.meanOverlapPercent-metrics.meanOverlapPercent)*100)/100});
     for(const id of ids){r.partIds.push(id);r.appearance[id]=plan.appearance[id];}
     parts=next;v=nv;metrics=after;r.localReplay.retainedGroups++;
   }
   r.addedParts=r.partIds.length;r.after=metrics.meanOverlapPercent;r.status=r.addedParts?'nominal-shell-panels':'withheld';out.placements=M.validate(parts);out.validation=v;out.bom=M.bom(parts);return out;
 }
 return Object.freeze({refine,refineRegional:(l,opts={})=>refine(l,{maxPanels:6,reserveCabin:true,...opts,regional:true}),replayWithoutGroup});
});


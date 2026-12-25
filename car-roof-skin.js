/* Connected central roof skins, optional window surround and curved panel
 * additions. No unmodelled glass, hinges, meshes or fictional mount points. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-cabin-bodywork'):root.TechnicCarCabin);if(local)module.exports=api;else root.TechnicCarRoofSkin=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape,Cabin){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],copy=x=>JSON.parse(JSON.stringify(x)),round=x=>Math.round(x*100)/100,xyz=v=>v.join(','),axisIndex=a=>a.findIndex(v=>v!==0),key=(v,a)=>xyz(v)+'|'+axisIndex(a),raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'});
 const lengths={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},panels=['71709','15458','64782'];
 const scope='Actual connected central roof panels, two-pin transverse roof courses and supporting liftarms; supported window headers, candidate window pillars and curved panels must also pass nominal fit gates. The estimated central roof band uses accepted end-silhouette widths when available; otherwise it retains the rail-width proxy. Neither is a measured cabin surface. Near-height coverage samples nominal part envelopes within 0.5 studs of the side-profile target. Glazing, exact curves and physical strength/fit remain unverified. Paint is preview-only.';
 const relevant=p=>!['wheel','tyre','pin','stud-pin','axle','bush'].includes(p.def.kind);
 function samples(layout,parts){
   const band=layout.upperBodywork?.plan?.bands?.find(b=>b.role==='cabin'),half=layout.upperBodywork?.plan?.windscreen?.halfWidthStuds??(layout.dimensions.railWidthStuds-1)/2;
   if(!band||half<=0)return [];
   const g=layout.mount.groundPlaneStuds,cells=parts.map(C.place).filter(relevant).flatMap(p=>p.cells),s=[];
   for(let x=band.start+.5;x<band.end;x++)for(let z=-Math.floor(Cabin.targetHalf(layout,layout.cabinBodywork?.plan,x))+.5;z<Math.floor(Cabin.targetHalf(layout,layout.cabinBodywork?.plan,x));z++){
     const target=(layout.target.stations[Math.floor(x)].top+layout.target.stations[Math.ceil(x)].top)/2+g;
     s.push({x,z,target,height:highest(cells,x,z,g)});
   }
   return s;
 }
 function highest(cells,x,z,initial){let y=initial;for(const c of cells)if(x>=c.box.min[0]&&x<=c.box.max[0]&&z>=c.box.min[2]&&z<=c.box.max[2])y=Math.max(y,c.box.max[1]);return y;}
 function summarize(s){if(!s.length)return {samples:0,meanGapStuds:null,nearHeightPercent:null};return {samples:s.length,meanGapStuds:round(s.reduce((n,p)=>n+Math.abs(p.target-p.height),0)/s.length),nearHeightPercent:round(100*s.filter(p=>Math.abs(p.target-p.height)<=.5).length/s.length)};}
 const roofReview=(layout,parts=layout.placements)=>summarize(samples(layout,parts));
 function refine(layout,cues,{maxParts=M.MAX,maxRoofGroups=4,maxRoofCourses=6,maxCurvePairs=2}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.roofSkin)throw Error('Start with a scale layout without roof skin.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxRoofGroups)||maxRoofGroups<0||maxRoofGroups>6||!Number.isInteger(maxRoofCourses)||maxRoofCourses<0||maxRoofCourses>6||!Number.isInteger(maxCurvePairs)||maxCurvePairs<0||maxCurvePairs>3)throw Error('Invalid roof skin budget.');
   const out=copy(layout),r={schema:'technic-car-roof-skin-v1',status:'withheld',roofGroups:[],roofCourses:[],headers:[],pillars:[],curves:[],partIds:[],appearance:{},trials:0,addedParts:0,scope,physicalFitCertified:false};out.roofSkin=r;
   const band=layout.upperBodywork?.plan?.bands?.find(b=>b.role==='cabin');
   if(layout.mount?.status!=='nominal-mounted'||!layout.upperBodywork?.plan?.distinctCabin||!band||!layout.cabinBodywork?.plan?.regions?.length){r.reason='No supported raised cabin target.';return out;}
   let parts=M.validate(layout.placements),v=C.validateAssembly(parts),metric=Shape.review(layout),grid=samples(layout,parts),roof=summarize(grid);
   if(!v.ok)throw Error('Roof skin requires valid nominal geometry.');
   r.before=roof;r.envelopeBefore=metric.meanOverlapPercent;
   const g=layout.mount.groundPlaneStuds,s=layout.target.stations,half=layout.upperBodywork.plan.windscreen?.halfWidthStuds??(layout.dimensions.railWidthStuds-1)/2;
   const endWidths=(cues?.features||[]).filter(f=>['windscreen','rear-window'].includes(f.role)&&f.box&&Number.isFinite(f.box.width)&&f.box.width>0&&f.box.width<=1).map(f=>f.box.width*layout.dimensions.overallWidthStuds/2+.75);
   // Use a conservative width proxy, never assume entire vehicle width is glass.
   const guided=layout.cabinBodywork.plan.widthEvidence?.status==='end-silhouette-estimate',targetHalf=x=>Cabin.targetHalf(layout,layout.cabinBodywork.plan,x);
   const capHalf=guided?Math.max(...Array.from({length:band.end-band.start+1},(_,i)=>targetHalf(band.start+i))):Math.min(layout.dimensions.overallWidthStuds*.40,Math.max(half+.5,...endWidths));
   const panelFitsWidth=p=>!guided||C.place(p).cells.every(c=>[c.box.min[0],(c.box.min[0]+c.box.max[0])/2,c.box.max[0]].every(x=>Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2]))<=targetHalf(x)+.01));
   r.widthBasis=guided?'end-silhouette-estimate':'rail-width-fallback';
   r.roofWidthProxyStuds=round(capHalf*2);
   const station=x=>s[Math.max(0,Math.min(s.length-1,Math.round(x)))];
   function scene(){
     const hosts=parts.map(C.place),solid=hosts.flatMap(p=>p.cells),used=new Set(v.mates.map(m=>m.host+':'+m.port)),free=hosts.flatMap(h=>h.ports).filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id)),map=new Map(free.map(p=>[key(p.center,p.axis),p])),cache=new Map();
     function fit(p){
       const k=[p.part,xyz(p.position),xyz(p.axis),xyz(p.along)].join('|');if(cache.has(k))return cache.get(k);
       const cells=C.place(p).cells,ok=cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box)&&!solid.some(o=>C.cellOverlap(c,o)));cache.set(k,ok);return ok;
     }
     return {hosts,solid,free,map,fit};
   }
   const pin=(id,pos,axis=Y)=>raw(id,'2780',pos,axis,Math.abs(axis[0])===1?Y:X);
   function projectedRoof(added){const cells=added.map(C.place).filter(relevant).flatMap(p=>p.cells);return summarize(grid.map(p=>({...p,height:highest(cells,p.x,p.z,p.height)})));}
   function audit(added,{roofRequired=false,projectionGain=false}={}){
     if(!added.length||parts.length+added.length>maxParts||r.trials>=120)return null;r.trials++;
     if(!Mount.screenCladding(layout,added).ok)return null;
     const next=parts.concat(added),nv=C.validateAssembly(next);if(!nv.ok||!added.filter(p=>p.part==='2780').every(p=>nv.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length===2))return null;
     const after=Shape.review({...layout,placements:next});if(after.meanOverlapPercent<metric.meanOverlapPercent||after.side.intersectionOverUnionPercent<metric.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<metric.top.intersectionOverUnionPercent)return null;
     const newGrid=samples(layout,next),newRoof=summarize(newGrid);if(newRoof.meanGapStuds>roof.meanGapStuds||newRoof.nearHeightPercent<roof.nearHeightPercent)return null;
     if(roofRequired&&newRoof.meanGapStuds>=roof.meanGapStuds&&newRoof.nearHeightPercent<=roof.nearHeightPercent)return null;
     if(projectionGain&&after.meanOverlapPercent<=metric.meanOverlapPercent)return null;
     return {next,nv,after,newGrid,newRoof};
   }
   function commit(added,ok){
     r.partIds.push(...added.map(p=>p.id));for(const p of added)if(p.part!=='2780')r.appearance[p.id]='body';
     parts=ok.next;v=ok.nv;metric=ok.after;grid=ok.newGrid;roof=ok.newRoof;
   }
   function roofOptions(sc,tag){
     const opts=[],seen=new Set(),maxOptions=240;
     function candidate(added,panel,mode){
       if(opts.length>=maxOptions||parts.length+added.length>maxParts)return;
       const k=added.map(p=>[p.part,xyz(p.position),xyz(p.axis),xyz(p.along)].join('|')).sort().join(';');if(seen.has(k))return;seen.add(k);
       if(!panelFitsWidth(panel)||!added.filter(p=>p.part!=='2780').every(sc.fit))return;
       const q=projectedRoof(added);if(q.meanGapStuds>=roof.meanGapStuds&&q.nearHeightPercent<=roof.nearHeightPercent)return;
       opts.push({added,panel,mode,score:(roof.meanGapStuds-q.meanGapStuds)*8+(q.nearHeightPercent-roof.nearHeightPercent)*.06-added.length*.018});
     }
     const ys=[...new Set(sc.free.filter(p=>axisIndex(p.axis)===1).map(p=>p.center[1]))].filter(y=>y+.5>=g+layout.upperBodywork.plan.reference.centralPeakStuds-4);
     // Direct full four-point panel mount (not a one-sided cantilever).
     for(const y of ys)for(let x=band.start;x<=band.end;x++)for(const part of panels)for(const along of [X,Z]){
       const p=raw(tag+'-panel',part,[x,y+1,0],Y,along),placed=C.place(p),ports=placed.ports.filter(t=>axisIndex(t.axis)===1);
       if(ports.length!==4||Math.max(...placed.cells.map(c=>Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2]))))>capHalf+.5)continue;
       if(!ports.every(t=>sc.map.has(key([t.center[0],y,t.center[2]],Y))))continue;
       candidate([p,...ports.map((t,i)=>pin(tag+'-panel-pin-'+i,[t.center[0],y+.5,t.center[2]]))],p,'direct-four-pin-panel');
     }
     // A roof bridge uses two crossbars each anchored at the centre.
     // Four further pins connect the panel; the panel fixes the relative
     // position of both crossbars. Optionally add a centreline spine with
     // two independently seated anchor pins, as a single audited group.
     const spines=[];
     const centerRows=new Map();
     for(const p of sc.free)if(axisIndex(p.axis)===1&&p.center[2]===0&&p.center[0]>=band.start-1&&p.center[0]<=band.end+1&&p.center[1]>=g+layout.upperBodywork.plan.reference.centralPeakStuds-5){
       const [x,y]=p.center;if(!centerRows.has(y))centerRows.set(y,new Set());centerRows.get(y).add(x);
     }
     for(const [y,xs] of centerRows){
       spines.push({y,xs,added:[]});
       for(const x of xs)for(const n of [5,7,9,11]){
         if(x+n-1>band.end+1)continue;
         const anchors=Array.from({length:n},(_,k)=>x+k).filter(t=>xs.has(t));if(anchors.length<2||anchors.at(-1)-anchors[0]<3||anchors[0]!==x||anchors.at(-1)<x+n-2)continue;
         const beam=raw(tag+'-spine',lengths[n],[x,y+1,0]);if(!sc.fit(beam))continue;
         const first=anchors[0],last=anchors.at(-1),free=new Set(Array.from({length:n},(_,k)=>x+k).filter(t=>t!==first&&t!==last));
         spines.push({y:y+1,xs:free,added:[beam,pin(tag+'-spine-pin-a',[first,y+.5,0]),pin(tag+'-spine-pin-b',[last,y+.5,0])]});
       }
     }
     for(const spine of spines.slice(0,80))for(let x=band.start+1;x<band.end;x++)for(const part of panels){
       const p=raw(tag+'-panel',part,[x,spine.y+2,0],Y,Z),placed=C.place(p),ports=placed.ports.filter(t=>axisIndex(t.axis)===1);
       const crossXs=[...new Set(ports.map(t=>t.center[0]))],zs=[...new Set(ports.map(t=>t.center[2]))].sort((a,b)=>a-b);
       if(ports.length!==4||crossXs.length!==2||zs.length!==2||zs[0]!==-zs[1]||!crossXs.every(t=>spine.xs.has(t))||!lengths[zs[1]*2+1]||placed.cells.some(c=>Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2]))>capHalf+.5))continue;
       const crossbars=crossXs.flatMap((xx,j)=>[raw(tag+'-cross-'+j,lengths[zs[1]*2+1],[xx,spine.y+1,zs[0]],Y,Z),pin(tag+'-cross-pin-'+j,[xx,spine.y+.5,0])]);
       candidate([...spine.added,...crossbars,p,...ports.map((t,i)=>pin(tag+'-panel-pin-'+i,[t.center[0],spine.y+1.5,t.center[2]]))],p,spine.added.length?'spine-and-four-pin-bridge':'four-pin-bridge');
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   for(let i=0;i<maxRoofGroups&&parts.length+5<=maxParts;i++){
     const sc=scene(),opts=roofOptions(sc,'roofskin-'+i);let accepted=false;
     for(const o of opts.slice(0,24)){
       const before=roof,ok=audit(o.added,{roofRequired:true});if(!ok)continue;
       r.roofGroups.push({partId:o.panel.id,part:o.panel.part,position:o.panel.position,along:o.panel.along,mode:o.mode,partIds:o.added.map(p=>p.id),gapBefore:before.meanGapStuds,gapAfter:ok.newRoof.meanGapStuds});
       commit(o.added,ok);accepted=true;break;
     }
     if(!accepted)break;
   }
   // Low fastback roofs can have only one stud of vertical headroom;
   // a four-pin panel bridge would be too tall. Independently supported
   // transverse roof courses use existing matched vertical bores instead.
   function transverseOptions(sc,tag){
     const opts=[],seen=new Set();
     for(const p of sc.free){if(axisIndex(p.axis)!==1)continue;const [x,y,z]=p.center;if(z<1||x<band.start||x>band.end||!sc.map.has(key([x,y,-z],Y)))continue;
       for(const n of [3,5,7,9,11]){const h=(n-1)/2;if(h<z||h-z>2)continue;const k=[x,y,n,z].join(',');if(seen.has(k))continue;seen.add(k);
         const beam=raw(tag,lengths[n],[x,y+1,-h],Y,Z);if(!sc.fit(beam)||!panelFitsWidth(beam))continue;
         const added=[beam,...[-z,z].map((zz,i)=>pin(tag+'-pin-'+i,[x,y+.5,zz],Y))],q=projectedRoof(added);
         if(q.meanGapStuds>=roof.meanGapStuds&&q.nearHeightPercent<=roof.nearHeightPercent)continue;
         opts.push({beam,added,score:(roof.meanGapStuds-q.meanGapStuds)*8+(q.nearHeightPercent-roof.nearHeightPercent)*.06});
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   if(!r.roofGroups.length&&maxRoofGroups>0)for(let i=0;i<maxRoofCourses&&parts.length+3<=maxParts;i++){
     let accepted=false;for(const o of transverseOptions(scene(),'roofskin-course-'+i).slice(0,16)){
       const before=roof,ok=audit(o.added,{roofRequired:true});if(!ok)continue;
       r.roofCourses.push({partId:o.beam.id,part:o.beam.part,partIds:o.added.map(p=>p.id),gapBefore:before.meanGapStuds,gapAfter:ok.newRoof.meanGapStuds});commit(o.added,ok);accepted=true;break;
     }if(!accepted)break;
   }
   function headerOptions(sc,region,tag){
     const opts=[],seen=new Set(),panelIds=new Set(r.roofGroups.map(p=>p.partId));
     for(const p of sc.free){if(axisIndex(p.axis)!==0||!panelIds.has(p.owner))continue;
       const [x,y,z]=p.center,xx=x+region.dir;if(z<=0||Math.abs(xx-region.crest[0])>2||y+.5<region.crest[1]-2)continue;
       const q=sc.map.get(key([x,y,-z],X));if(!q||q.owner!==p.owner)continue;
       for(const n of [3,5,7,9]){const half=(n-1)/2;if(half<z||half-z>1||half+.5>capHalf+.5)continue;
         const k=[xx,y,n,z].join(',');if(seen.has(k))continue;seen.add(k);
         const beam=raw(tag,lengths[n],[xx,y,-half],X,Z);if(!sc.fit(beam)||!panelFitsWidth(beam))continue;
         const added=[beam,...[-z,z].map((zz,i)=>pin(tag+'-pin-'+i,[x+region.dir*.5,y,zz],X))],review=projectedRoof(added);
         if(review.meanGapStuds>=roof.meanGapStuds&&review.nearHeightPercent<=roof.nearHeightPercent)continue;
         opts.push({added,beam,score:(roof.meanGapStuds-review.meanGapStuds)*8+(review.nearHeightPercent-roof.nearHeightPercent)*.06});
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   // An actual centreline window header uses two documented panel edge
   // bores. It extends an existing roof surface, not a virtual window.
   for(const [i,region] of layout.cabinBodywork.plan.regions.entries()){
     if(parts.length+3>maxParts)break;
     for(const o of headerOptions(scene(),region,'roofskin-header-'+i).slice(0,8)){
       const ok=audit(o.added,{roofRequired:true});if(!ok)continue;
       r.headers.push({role:region.role,partId:o.beam.id,partIds:o.added.map(p=>p.id)});commit(o.added,ok);break;
     }
   }
   function pillarOptions(sc,region,tag){
     const opts=[],seen=new Set(),crest=region.crest[0],lo=Math.min(region.crest[1],region.foot[1])-1,hi=region.crest[1],desiredHalf=guided?targetHalf(crest):Math.max(half,Math.min(capHalf,layout.dimensions.overallWidthStuds*.38));
     for(const p of sc.free){if(axisIndex(p.axis)!==2)continue;const [x,y,z]=p.center;if(z<=0||Math.abs(x-crest)>2||y<lo-2||y>hi)continue;
       for(const n of [3,5])for(const start of [y,y-1])for(const dir of [-1,1]){
         const zz=z+dir,k=[x,start,zz,n].join(',');if(seen.has(k))continue;seen.add(k);
         if(zz<Math.max(2.5,desiredHalf-1.5)||zz>capHalf+1||(guided&&zz+.5>targetHalf(x)+.01)||start+n-.5<hi-2||start+n-.5>station(x).top+g+.01)continue;
         const matches=Array.from({length:n},(_,i)=>start+i).filter(t=>[-z,z].every(s=>sc.map.has(key([x,t,s],Z))));
         if(matches.length<2||matches.at(-1)-matches[0]<1||matches[0]-start>1||start+n-1-matches.at(-1)>1)continue;
         const added=[],ids=[];for(const sign of [-1,1]){const id=tag+'-'+sign;added.push(raw(id,lengths[n],[x,start,sign*zz],Z,Y));ids.push(id);for(const yy of [matches[0],matches.at(-1)])added.push(pin(id+'-pin-'+yy,[x,yy,sign*(z+dir*.5)],Z));}
         if(added.filter(p=>p.part!=='2780').every(sc.fit))opts.push({added,ids,score:10-Math.abs(x-crest)*2-Math.abs(zz-desiredHalf)-Math.abs(start+n-.5-hi)});
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   // Use only a pair that actually fills projected missing area, not
   // hidden structural duplications inside the cabin.
   for(const [i,region] of layout.cabinBodywork.plan.regions.entries()){
     if(parts.length+6>maxParts)break;let accepted=false;
     for(const o of pillarOptions(scene(),region,'window-pillar-'+i).slice(0,12)){const ok=audit(o.added,{projectionGain:true});if(!ok)continue;r.pillars.push({role:region.role,partIds:o.added.map(p=>p.id),visibleIds:o.ids});commit(o.added,ok);accepted=true;break;}
     if(!accepted)r.pillars.push({role:region.role,partIds:[],visibleIds:[],reason:'No supported mirrored pillar improved the projected shape.'});
   }
   function curveOptions(sc,tag){
     const seen=new Set(),opts=[];
     for(const p of sc.free){if(axisIndex(p.axis)!==2)continue;const [x,y,z]=p.center;if(z<=0)continue;
       for(const offset of [-3,-1,1,3]){const cx=x-offset,cz=z+1,k=[cx,y,cz].join(',');if(seen.has(k))continue;seen.add(k);
         const xs=[-3,-1,1,3].map(d=>cx+d).filter(t=>[-z,z].every(zz=>sc.map.has(key([t,y,zz],Z))));
         if(xs.length<2||xs.at(-1)-xs[0]<4)continue;
         const added=[],ids=[];for(const sign of [-1,1]){const id=tag+'-'+sign,axis=[0,0,-sign],along=[-sign,0,0];added.push(raw(id,'11954',[cx,y,sign*cz],axis,along));ids.push(id);for(const xx of [xs[0],xs.at(-1)])added.push(pin(id+'-pin-'+xx,[xx,y,sign*(cz-.5)],Z));}
         if(added.filter(p=>p.part==='11954').every(sc.fit))opts.push({added,ids,score:cz*2+y*.4});
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   for(let i=0;i<maxCurvePairs&&parts.length+6<=maxParts;i++){
     let accepted=false;for(const o of curveOptions(scene(),'roofskin-curve-'+i).slice(0,16)){const ok=audit(o.added,{projectionGain:true});if(!ok)continue;r.curves.push({partIds:o.added.map(p=>p.id),panelIds:o.ids});commit(o.added,ok);accepted=true;break;}if(!accepted)break;
   }
   r.after=roof;r.envelopeAfter=metric.meanOverlapPercent;r.addedParts=r.partIds.length;
   if(r.addedParts){r.status='nominal-roof-and-bodywork';out.placements=M.validate(parts);out.validation=v;out.bom=M.bom(parts);}
   else r.reason='No supported skin, pillar or curved panel candidate improved the target within the part budget.';
   return out;
 }
 // Low-profile roof caps: one half pin in each independently identified
 // round bore, with an explicit stud/socket joint into an actual plate.
 // A second plate layer may use the free studs of these accepted caps.
 function refineCaps(layout,cues,{maxParts=M.MAX,maxGroups=6,skinReview=null,windowReview=null,fasciaReview=null}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.roofCaps||!layout.roofSkin)throw Error('Start with a scale layout after roof skin.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>8)throw Error('Invalid roof cap budget.');
   const out=copy(layout),r={schema:'technic-car-roof-caps-v1',status:'withheld',scope:'Symmetric low-profile plates seated on two or more actual 4274 half pins in free vertical round bores, or free studs of an accepted roof cap; four supports for plates six studs or longer, at most two studs of edge overhang and one additional cap layer. Roof height and cabin width are estimated. All earlier accepted silhouette, exterior, window and fascia proxy scores must be retained. No physical-fit or strength certification.',physicalFitCertified:false,groups:[],appearance:{},partIds:[],addedParts:0,trials:0};out.roofCaps=r;
   const band=layout.upperBodywork?.plan?.bands?.find(b=>b.role==='cabin');
   if(layout.mount?.status!=='nominal-mounted'||!band||!layout.upperBodywork?.plan?.distinctCabin){r.reason='No supported raised cabin target.';return out;}
   const needSkin=!!(layout.exteriorSkin||layout.sideRelaySkin||layout.surfaceExtension),needWindow=layout.cabinGlazing?.after?.some(a=>a.matchedSamples>0),needFascia=layout.fascia?.roles?.some(a=>a.after.matchedSamples>0);
   if(needSkin&&typeof skinReview!=='function'||needWindow&&typeof windowReview!=='function'||needFascia&&typeof fasciaReview!=='function'){r.reason='Original protected surface review required.';return out;}
   let parts=M.validate(layout.placements),v=C.validateAssembly(parts),roof=roofReview(layout),shape=Shape.review(layout),skin=needSkin?skinReview(layout):[],window=needWindow?windowReview(layout,cues):[],fascia=needFascia?fasciaReview(layout,cues):[];
   if(!v.ok)throw Error('Roof caps require a connected nominal model.');
   if(needWindow&&(window.length!==layout.cabinGlazing.after.length||window.some((a,i)=>a.matchedSamples<layout.cabinGlazing.after[i].matchedSamples))||needFascia&&layout.fascia.roles.some(a=>a.after.matchedSamples>0&&!fascia.some(b=>b.role===a.role&&b.matchedSamples>=a.after.matchedSamples))){r.reason='Original labelled window and fascia cues required.';return out;}
   r.before=roof;r.envelopeBefore=shape.meanOverlapPercent;
   const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),mirror=a=>[a[0],a[1],-a[2]||0],nkey=p=>p.map(v=>Math.round(v*10)).join(','),same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-7),capRaw=(id,part,pos,axis,along)=>raw(id,part,pos.map(v=>Math.round(v*10)/10||0),axis,along),specs=[['3023',2,1],['3021',3,2],['3020',4,2],['78329',5,1],['11212',3,3],['3666',6,1],['3034',8,2],['3832',10,2],['4477',10,1]];
   const layers=new Map(),current=()=>({...layout,placements:parts,roofCaps:r}),reviewOK=(a,b)=>a.length===b.length&&a.every((q,i)=>q.matchedSamples>=b[i].matchedSamples&&q.overlapPercent>=b[i].overlapPercent&&(q.precisionPercent===null||b[i].precisionPercent===null||q.precisionPercent>=b[i].precisionPercent));
   function options(tag){
     const placed=parts.map(C.place),solid=placed.flatMap(p=>p.cells),used=new Set(v.mates.filter(m=>m.port!==undefined).map(m=>m.host+':'+m.port)),usedStud=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),anchors=new Map(),overlay=new Map(),seen=new Set(),out=[];
     for(const p of placed)for(const t of p.ports)if(t.type==='round'&&t.depth===1&&t.axis[1]!==0&&!used.has(t.id)&&t.center[0]>=band.start-1&&t.center[0]<=band.end+1&&t.center[1]+.9>=layout.mount.groundPlaneStuds+layout.upperBodywork.plan.reference.centralPeakStuds-4)anchors.set(nkey(add(t.center,Y,.5)),{center:add(t.center,Y,.5),port:t});
     for(const p of placed)if(layers.get(p.id)===1)for(const t of p.studs)if(t.normal[1]===1&&!usedStud.has(t.id))overlay.set(nkey(t.center),{center:t.center,stud:t});
     const fit=q=>C.place(q).cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box)&&!solid.some(d=>C.cellOverlap(c,d))&&c.box.min[0]>=band.start-.5&&c.box.max[0]<=band.end+.5&&[c.box.min[0],c.box.max[0]].every(x=>Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2]))<=Cabin.targetHalf(layout,layout.cabinBodywork.plan,x)+.01));
     for(const [map,layer] of [[anchors,1],[overlay,2]])for(const a of map.values())for(const [part,n,w] of specs)for(const along of [X,Z]){
       const axis=along===X?Z:[-1,0,0];
       for(let i=0;i<n;i++)for(let j=0;j<w;j++){
         const pos=add(add(add(a.center,Y,.4),along,-i),axis,-j),k=layer+'|'+part+'|'+along+'|'+nkey(pos);if(seen.has(k))continue;seen.add(k);
         const pa=capRaw(tag+'-a',part,pos,axis,along);if(!fit(pa))continue;
         const zmax=along===X?w-1:n-1,mir=mirror(pos);mir[2]-=zmax;
         const pb=capRaw(tag+'-b',part,mir,axis,along);
         if(pos[2]+zmax/2<-.001)continue;
         const plates=same(pa.position,pb.position)?[pa]:[pa,pb];
         if(plates.length===2&&(!fit(pb)||C.place(pa).cells.some(c=>C.place(pb).cells.some(d=>C.cellOverlap(c,d)))))continue;
         const added=[],expected={},pinPorts={},usedAnchors=new Set();let valid=true;
         for(const plate of plates){const qs=C.place(plate).sockets,contacts=[],xs=[],zs=[];
           for(let ii=0;ii<n;ii++)for(let jj=0;jj<w;jj++){
             const socket=qs[ii*w+jj],a=map.get(nkey(socket.center));if(!a||!same(a.center,socket.center))continue;
             const id=a.port?.id??a.stud?.id;if(usedAnchors.has(id)){valid=false;break;}usedAnchors.add(id);xs.push(ii);zs.push(jj);
             if(layer===1){const pinId=plate.id+'-halfpin-'+contacts.length;added.push(capRaw(pinId,'4274',a.port.center,Y,X));pinPorts[pinId]=a.port.id;contacts.push(pinId+':stud:0');}
             else contacts.push(a.stud.id);
           }
           if(!valid||contacts.length<(n>=6?4:2)||Math.min(...xs)>2||n-1-Math.max(...xs)>2||Math.min(...zs)>2||w-1-Math.max(...zs)>2||n>=6&&Math.max(...xs)-Math.min(...xs)<Math.max(2,n-5)){valid=false;break;}
           expected[plate.id]=contacts;added.push(plate);
         }
         if(!valid||parts.length+added.length>maxParts)continue;
         const trial=roofReview(layout,parts.concat(plates));if(trial.meanGapStuds>=roof.meanGapStuds||trial.nearHeightPercent<roof.nearHeightPercent)continue;
         out.push({added,plates,expected,pinPorts,layer,score:(roof.meanGapStuds-trial.meanGapStuds)*8+(trial.nearHeightPercent-roof.nearHeightPercent)*.06-added.length*.015});
       }
     }
     return out.sort((a,b)=>b.score-a.score);
   }
   for(let i=0;i<maxGroups&&parts.length<maxParts&&r.trials<60;i++){
     let won=false;for(const o of options('roofcap-'+i).slice(0,18)){
       if(r.trials>=60)break;r.trials++;if(!Mount.screenCladding(layout,o.added).ok)continue;
       const next=parts.concat(o.added),nv=C.validateAssembly(next);if(!nv.ok)continue;
       if(Object.entries(o.pinPorts).some(([id,key])=>nv.mates.filter(m=>m.shaft===id&&m.type==='stud-pin-joint'&&m.host+':'+m.port===key).length!==1))continue;
       if(Object.entries(o.expected).some(([id,studs])=>{const j=nv.mates.filter(m=>m.host===id&&m.type==='stud-clutch');return j.length!==studs.length||studs.some(s=>!j.some(m=>m.stud===s));}))continue;
       const paint={...r.appearance,...Object.fromEntries(o.plates.map(p=>[p.id,'body']))},nl={...current(),placements:next,roofCaps:{...r,appearance:paint}},a=roofReview(nl),s=Shape.review(nl);
       if(a.meanGapStuds>=roof.meanGapStuds||a.nearHeightPercent<roof.nearHeightPercent||s.side.intersectionOverUnionPercent<shape.side.intersectionOverUnionPercent||s.top.intersectionOverUnionPercent<shape.top.intersectionOverUnionPercent)continue;
       const sk=needSkin?skinReview(nl):[],wi=needWindow?windowReview(nl,cues):[],fa=needFascia?fasciaReview(nl,cues):[];
       if(sk.some((x,i)=>x.cladSamples<skin[i].cladSamples||x.nearSamples<skin[i].nearSamples)||!reviewOK(wi,window)||!reviewOK(fa,fascia))continue;
       parts=next;v=nv;roof=a;shape=s;skin=sk;window=wi;fascia=fa;r.appearance=paint;
       for(const p of o.plates)layers.set(p.id,o.layer);
       r.partIds.push(...o.added.map(p=>p.id));r.groups.push({layer:o.layer,partIds:o.added.map(p=>p.id),plateIds:o.plates.map(p=>p.id),pinPorts:o.pinPorts,studContacts:o.expected});won=true;break;
     }if(!won)break;
   }
   r.after=roof;r.envelopeAfter=shape.meanOverlapPercent;r.addedParts=r.partIds.length;
   if(r.addedParts){out.placements=M.validate(parts);out.validation=v;out.bom=M.bom(parts);r.status='nominal-capped-roof';}else r.reason='No supported symmetric roof cap improved the estimated roof height within the budget.';
   return out;
 }
 return Object.freeze({refine,roofReview,refineCaps});
});

/* Local window-edge and end-face refinement. Only cardinal, nominal geometry;
 * a stepped opaque frame is NOT a continuous angled pillar or glass. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-cabin-bodywork'):root.TechnicCarCabin);if(local)module.exports=api;else root.TechnicCarSurround=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape,Cabin){
 'use strict';
 const AX=[[1,0,0],[0,1,0],[0,0,1]],X=AX[0],Y=AX[1],Z=AX[2],axisIndex=a=>a.findIndex(v=>v!==0),key=(v,a)=>v.join(',')+'|'+axisIndex(a),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),mirror=v=>[v[0],v[1],-v[2]||0],copy=v=>JSON.parse(JSON.stringify(v)),round=v=>Math.round(v*100)/100,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
 const beams={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},body=p=>!['wheel','tyre','pin','axle','bush'].includes(p.def.kind),dist=(p,b)=>Math.hypot(...p.map((v,i)=>Math.max(b.min[i]-v,0,v-b.max[i]))),minDist=(p,cells,initial=8)=>cells.reduce((d,c)=>Math.min(d,dist(p,c.box)),initial),BEAM_LIMIT=160;
 const scope='Local symmetric stepped window-edge members and labelled-end body courses made from actual two-pin-supported liftarms, not continuously angled windscreen pillars or transparent glazing. Edge samples estimate distance to conservative occupied cells. Fascia samples are a mid/lower silhouette band limited to the end overhang; not segmented bumper or grille pixels. An estimated image width allowance of 0.75 studs for stepped frame cells is not mechanical tolerance. Full nominal connectivity, seated pins, static tyre reservations, side/plan non-regression and exact quantities checked. Physical strength, assembly order and fit remain unverified.';
 function edgePoints(layout,r){
   const plan=layout.cabinBodywork.plan,a=r.foot,b=r.crest,steps=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2)),g=layout.mount.groundPlaneStuds;
   const points=[];
   for(let i=0;i<=steps;i++){const t=i/steps,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=Cabin.targetHalf(layout,plan,x);
     // Sample the opaque border just inside the estimated silhouette,
     // leaving the interior window opening unfilled by this objective.
     for(const sign of [-1,1])points.push([x,Math.max(g,y-.25),sign*Math.max(0,z-.25)]);
   }
   return points;
 }
 function edgeResult(points,cells){
   const distances=points.map(p=>minDist(p,cells));
   return {samples:points.length,meanGapStuds:round(distances.reduce((n,d)=>n+d,0)/points.length),nearPercent:round(100*distances.filter(d=>d<=.75).length/points.length)};
 }
 function edgeMetrics(layout,parts=layout.placements){
   const cells=parts.map(C.place).filter(body).flatMap(p=>p.cells);
   return (layout.cabinBodywork?.plan?.regions||[]).map(r=>({role:r.role,...edgeResult(edgePoints(layout,r),cells)}));
 }
 // Sample only trustworthy, centred labelled end silhouettes. Unidentified
 // user replacement views must never be relabelled as both front and rear.
 function endTarget(layout,role,profile){
   if(!Cabin.endTrace(profile))return null;
   const d=layout.dimensions,g=layout.mount.groundPlaneStuds,W=d.overallWidthStuds,H=d.heightStuds,left=role==='front'?layout.source.frontEnd==='left':layout.source.frontEnd==='right';
   const axle=left?d.axlesStuds[0]:d.axlesStuds[1],x0=left?0:axle+1,x1=left?axle-1:d.lengthStuds;
   if(x1-x0<1)return null;
   const rows=profile.rows,b=profile.bounds,points=[];
   // The overhang shell excludes the upper cabin and the lowest tyre band.
   // A small exterior margin allows protruding body cells to be counted.
   const lower=g+H*.23,upper=g+H*.65;
   for(let iy=Math.floor(lower*2);iy<Math.ceil(upper*2);iy++){const y=(iy+.5)/2;if(y<lower||y>upper)continue;
     const row=rows[clamp(Math.floor((1-(y-g)/H)*b.height),0,b.height-1)],half=(row.max-row.min+1)/b.width*W/2;
     for(let iz=Math.floor(-W-2);iz<Math.ceil(W+2);iz++){const z=(iz+.5)/2;points.push({y,z,target:Math.abs(z)<=half});}
   }
   if(!points.some(p=>p.target))return null;
   return {role,x0,x1,lower,upper,points};
 }
 function endCells(cells,t){return cells.filter(c=>c.box.max[0]>t.x0&&c.box.min[0]<t.x1);}
 function endFlags(t,cells){const a=endCells(cells,t);return t.points.map(p=>a.some(c=>p.y>=c.box.min[1]&&p.y<=c.box.max[1]&&p.z>=c.box.min[2]&&p.z<=c.box.max[2]));}
 function endResult(t,flags){
   let target=0,overlap=0,outside=0;for(let i=0;i<t.points.length;i++){if(t.points[i].target){target++;if(flags[i])overlap++;}else if(flags[i])outside++;}
   return {role:t.role,samples:target,coveredAreaStuds:round(overlap*.25),outsideAreaStuds:round(outside*.25),coveragePercent:round(100*overlap/target),overlapPercent:round(100*overlap/(target+outside))};
 }
 function refine(layout,endProfiles={}, {maxParts=M.MAX,maxPairs=4,maxEnds=4}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.windowSurround)throw Error('Start with a scale model without local surround refinement.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxPairs)||maxPairs<0||maxPairs>6||!Number.isInteger(maxEnds)||maxEnds<0||maxEnds>6)throw Error('Invalid surround budget.');
   const out=copy(layout),r={schema:'technic-car-surround-v1',status:'withheld',scope,edges:[],ends:[],pairs:[],endCourses:[],partIds:[],appearance:{},trials:0,addedParts:0,physicalFitCertified:false};
   out.windowSurround=r;if(layout.mount?.status!=='nominal-mounted'){r.reason='Mounted-wheel nominal layout required.';return out;}
   let parts=M.validate(layout.placements),v=C.validateAssembly(parts),shape=Shape.review(layout);if(!v.ok)throw Error('Surround refinement requires a valid nominal model.');
   r.envelopeBefore=shape.meanOverlapPercent;
   const regions=layout.cabinBodywork?.plan?.regions||[],plan=layout.cabinBodywork?.plan,ends=['front','rear'].map(role=>endTarget(layout,role,endProfiles?.[role])).filter(Boolean);
   // Suppress conflicting opposite-end source when cabin evidence rejected it.
   const accepted=plan?.widthEvidence?.sourceViews||[];if(accepted.length===1&&['front','rear'].includes(accepted[0]))for(let i=ends.length-1;i>=0;i--)if(ends[i].role!==accepted[0])ends.splice(i,1);
   const cells=()=>parts.map(C.place).filter(body).flatMap(p=>p.cells);
   const edgeTargets=regions.map(reg=>({reg,points:edgePoints(layout,reg)}));
   const getScene=(rawParts=parts,validation=v)=>{const hosts=rawParts.map(C.place),solid=hosts.flatMap(p=>p.cells),used=new Set(validation.mates.map(m=>m.host+':'+m.port)),free=hosts.flatMap(p=>p.ports).filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id)),map=new Map(free.map(t=>[key(t.center,t.axis),t]));return {solid,free,map};};
   const pin=(id,pos,axis)=>raw(id,'2780',pos,axis,AX.find(a=>axisIndex(a)!==axisIndex(axis)));
   const fit=(p,sc)=>C.place(p).cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box)&&!sc.solid.some(o=>C.cellOverlap(c,o)));
   const edgeFits=(p,sc)=>fit(p,sc)&&C.place(p).cells.every(c=>[c.box.min[0],c.box.max[0]].every(x=>Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2]))<=Cabin.targetHalf(layout,plan,x)+.75));
   function audit(added,accept){
     if(!added.length||parts.length+added.length>maxParts||r.trials>=96)return null;r.trials++;
     if(!Mount.screenCladding(layout,added).ok)return null;const next=parts.concat(added),nv=C.validateAssembly(next);
     if(!nv.ok||!added.filter(p=>p.part==='2780').every(p=>nv.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length===2))return null;
     const after=Shape.review({...layout,placements:next});
     if(after.side.intersectionOverUnionPercent<shape.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<shape.top.intersectionOverUnionPercent||!accept(next))return null;
     return {next,nv,after};
   }
   function commit(added,ok){parts=ok.next;v=ok.nv;shape=ok.after;for(const p of added){r.partIds.push(p.id);if(p.part!=='2780')r.appearance[p.id]='body';}}
   function edgeOptions(sc,t,tag,currentCells){
     const {reg,points}=t,seen=new Set(),opts=[],old=edgeResult(points,currentCells),lo=Math.min(reg.foot[0],reg.crest[0]),hi=Math.max(reg.foot[0],reg.crest[0]);
     for(const port of sc.free){
       const a=AX[axisIndex(port.axis)],pos=port.center;if(pos[2]<=0||pos[0]<lo-2||pos[0]>hi+2||pos[1]<reg.foot[1]-3||pos[1]>reg.crest[1]+.5)continue;
       if(!sc.map.has(key(mirror(pos),mirror(a))))continue;
       for(const along of AX.filter(b=>axisIndex(b)!==axisIndex(a)))for(const n of [2,3,5,7])for(const dir of [-1,1])for(let i=0;i<n;i++){
         const start=add(add(pos,a,dir),along,-i),k=[start.join(','),axisIndex(a),axisIndex(along),n].join('|');if(seen.has(k))continue;seen.add(k);
         if(start[2]<.5||start[0]<lo-1.5||start[0]+(along[0]?n-1:0)>hi+1.5||start[1]<reg.foot[1]-2||start[1]+(along[1]?n-1:0)>reg.crest[1]+.5)continue;
         const matches=Array.from({length:n},(_,i)=>add(start,along,i)).filter(q=>{const h=add(q,a,-dir);return sc.map.has(key(h,a))&&sc.map.has(key(mirror(h),mirror(a)));});
         if(matches.length<2)continue;
         const primary=raw(tag+'-a',beams[n],start,a,along),secondary=raw(tag+'-b',beams[n],mirror(start),mirror(a),mirror(along));
         if(![primary,secondary].every(p=>edgeFits(p,sc)))continue;
         const newCells=[primary,secondary].flatMap(p=>C.place(p).cells),near=points.some(p=>minDist(p,newCells)<=.75);if(!near)continue;
         const projected=edgeResult(points,currentCells.concat(newCells));
         if(projected.meanGapStuds>=old.meanGapStuds||projected.nearPercent<old.nearPercent)continue;
         const added=[primary,secondary];for(const [j,q] of [matches[0],matches.at(-1)].entries()){const p=add(q,a,-dir*.5);added.push(pin(tag+'-a-pin-'+j,p,a),pin(tag+'-b-pin-'+j,mirror(p),mirror(a)));}
         opts.push({added,visibleIds:[primary.id,secondary.id],score:(old.meanGapStuds-projected.meanGapStuds)*15+(projected.nearPercent-old.nearPercent)*.10-n*.025});
         if(opts.length>=BEAM_LIMIT)return opts.sort((a,b)=>b.score-a.score);
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   for(const t of edgeTargets)t.before=edgeResult(t.points,cells());
   for(const t of ends)t.before=endResult(t,endFlags(t,cells()));
   // Round-robin, so both window transitions get a chance.
   for(let pass=0;pass<maxPairs&&parts.length+6<=maxParts;pass++){
     let done=false;
     for(const t of edgeTargets.slice().sort((a,b)=>r.pairs.filter(p=>p.role===a.reg.role).length-r.pairs.filter(p=>p.role===b.reg.role).length)){
       const current=cells(),before=edgeResult(t.points,current);
       for(const o of edgeOptions(getScene(),t,'surround-'+r.pairs.length,current).slice(0,18)){
         const ok=audit(o.added,next=>edgeResult(t.points,next.map(C.place).filter(body).flatMap(p=>p.cells)).meanGapStuds<before.meanGapStuds);
         if(!ok)continue;r.pairs.push({role:t.reg.role,mode:'mirrored-two-pin-step',visibleIds:o.visibleIds,partIds:o.added.map(p=>p.id)});commit(o.added,ok);done=true;break;
       }
       if(done)break;
     }
     if(!done)break;
   }
   function endOptions(sc,t,tag,currentCells){
     const flags=endFlags(t,currentCells),old=endResult(t,flags),opts=[],seen=new Set();
     for(const p of sc.free){
       const [x,y,z]=p.center,a=AX[axisIndex(p.axis)];if(z<=0||axisIndex(a)===2||x<t.x0-1||x>t.x1+1||y<t.lower-2||y>t.upper+1||!sc.map.has(key([x,y,-z],a)))continue;
       for(const dir of [-1,1])for(const n of [3,5,7,9,11,13,15]){
         const half=(n-1)/2;if(half<z||half-z>3)continue;const q=add([x,y,-half],a,dir),k=[q.join(','),axisIndex(a),n,z].join('|');if(seen.has(k))continue;seen.add(k);
         if(q[0]<t.x0||q[0]>t.x1||q[1]<t.lower-.5||q[1]>t.upper+.5)continue;
         const p2=raw(tag,beams[n],q,a,Z);if(!fit(p2,sc))continue;
         const newFlags=endFlags(t,C.place(p2).cells),after=endResult(t,flags.map((f,i)=>f||newFlags[i]));
         if(after.overlapPercent<=old.overlapPercent||after.outsideAreaStuds>old.outsideAreaStuds)continue;
         const pins=[-z,z].map((zz,i)=>pin(tag+'-pin-'+i,add([x,y,zz],a,dir*.5),a));
         opts.push({added:[p2,...pins],visibleId:p2.id,score:(after.overlapPercent-old.overlapPercent)*2-n*.02});
       }
     }
     return opts.sort((a,b)=>b.score-a.score);
   }
   for(let i=0;i<maxEnds&&parts.length+3<=maxParts;i++){
     let done=false;
     for(const t of ends.slice().sort((a,b)=>r.endCourses.filter(p=>p.role===a.role).length-r.endCourses.filter(p=>p.role===b.role).length)){
       const current=cells(),before=endResult(t,endFlags(t,current));
       for(const o of endOptions(getScene(),t,'surround-end-'+r.endCourses.length,current).slice(0,12)){
         const ok=audit(o.added,next=>{const after=endResult(t,endFlags(t,next.map(C.place).filter(body).flatMap(p=>p.cells)));return after.overlapPercent>before.overlapPercent&&after.outsideAreaStuds<=before.outsideAreaStuds;});
         if(!ok)continue;r.endCourses.push({role:t.role,visibleId:o.visibleId,partIds:o.added.map(p=>p.id)});commit(o.added,ok);done=true;break;
       }if(done)break;
     }
     if(!done)break;
   }
   for(const t of edgeTargets)r.edges.push({role:t.reg.role,before:t.before,after:edgeResult(t.points,cells()),status:r.pairs.some(p=>p.role===t.reg.role)?'nominal-stepped-surround':'guide-only'});
   for(const t of ends)r.ends.push({role:t.role,before:t.before,after:endResult(t,endFlags(t,cells())),status:r.endCourses.some(p=>p.role===t.role)?'nominal-end-course':'guide-only'});
   r.endSourceNote=ends.length?'Labelled end silhouettes only; image-derived width targets are estimates.':'No accepted labelled front/rear silhouette; end-course refinement withheld.';
   r.envelopeAfter=shape.meanOverlapPercent;r.addedParts=r.partIds.length;
   if(r.addedParts){r.status='nominal-local-bodywork';out.placements=M.validate(parts);out.validation=v;out.bom=M.bom(parts);}
   else r.reason='No supported local frame or end course improved the corresponding estimated target within the part budget.';
   return out;
 }

 // Reserve a small border-detail budget before cosmetic half-pin cladding.
 // Only add new supported parts; never remove a carrier or its stud joints.
 function refineBorderPlates(layout,cues,{floors=[],roofReview,skinReview,windowReview,fasciaReview,maxParts=M.MAX}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.borderPlates)throw Error('Start with an unrefined scale layout.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX)throw Error('Invalid border budget.');
   const out=copy(layout),before=edgeMetrics(layout),r={schema:'technic-car-border-plates-v1',status:'withheld',before,after:before,partIds:[],appearance:{},groups:[],trials:0,addedParts:0,physicalFitCertified:false,scope:'At most one mirrored short plate group, mounted by independently seated half pins before final cosmetic cladding. Existing placements and joints are retained. Estimated edge distances, nominal geometry and protected surface, roof, glazing and fascia checks only; physical fit and strength remain unverified.'};
   out.borderPlates=r;
   const fail=reason=>{r.reason=reason;return out;};
   if(layout.mount?.status!=='nominal-mounted'||![roofReview,skinReview,windowReview,fasciaReview].every(f=>typeof f==='function'))return fail('Mounted layout and comparable review functions required.');
   const plan=layout.cabinBodywork?.plan,regions=plan?.regions||[],atLeast=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a>=b,better=(a,b)=>atLeast(b.meanGapStuds,a.meanGapStuds)&&atLeast(a.nearPercent,b.nearPercent);
   if(!before.length||floors.length!==before.length||before.some((e,i)=>e.role!==floors[i].role||e.samples!==floors[i].samples||!Number.isFinite(floors[i].meanGapStuds)||!Number.isFinite(floors[i].nearPercent)))return fail('Comparable original border targets required.');
   const deficits=regions.map((reg,i)=>({reg,i})).filter(t=>!better(before[t.i],floors[t.i]));
   if(!deficits.length)return fail('Original border proximity already met.');
   if(layout.placements.length+6>maxParts)return fail('No room for a supported mirrored plate pair.');
   const parts=M.validate(layout.placements),v=C.validateAssembly(parts);
   if(!v.ok)return fail('Original assembly is not nominally valid.');
   const placed=parts.map(C.place),solid=placed.flatMap(p=>p.cells),cells=placed.filter(body).flatMap(p=>p.cells),used=new Set(v.mates.map(m=>m.host+':'+m.port)),free=placed.flatMap(p=>p.ports).filter(t=>t.type==='round'&&t.depth===1&&t.axis[2]!==0&&!used.has(t.id));
   const normal=Z,neg=[0,0,-1],down=[0,-1,0],sk=(p,n)=>p.map(v=>Math.round(v*10)).join(',')+'|'+n.join(','),available=new Map(),opts=[],seen=new Set(),points=regions.map(e=>edgePoints(layout,e));
   for(const t of free)for(const n of [normal,neg]){const pt=add(t.center,n,.5);available.set(sk(pt,n),{port:t,center:pt,normal:n});}
   const rounded=p=>p.map(v=>Math.round(v*10)/10||0);
   function fits(p){return C.place(p).cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box)&&!solid.some(q=>C.cellOverlap(c,q))&&[c.box.min[0],c.box.max[0]].every(x=>Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2]))<=Cabin.targetHalf(layout,plan,x)+.75));}
   function attach(plate,n,w,normal,occupied){
     const sockets=C.place(plate).sockets,added=[],ports={},studs=[],xs=[],ys=[];
     for(let i=0;i<n;i++)for(let j=0;j<w;j++){const s=sockets[i*w+j],t=available.get(sk(s.center,normal));if(!t||t.center.some((x,k)=>Math.abs(x-s.center[k])>1e-7))continue;
       if(occupied.has(t.port.id))return null;occupied.add(t.port.id);const id=plate.id+'-pin-'+studs.length;
       added.push(raw(id,'4274',t.port.center,normal,Y));ports[id]=t.port.id;studs.push(id+':stud:0');xs.push(i);ys.push(j);
     }
     if(studs.length<2||Math.min(...xs)>2||n-1-Math.max(...xs)>2||Math.min(...ys)>2||w-1-Math.max(...ys)>2)return null;
     return {added,ports,studs};
   }
   for(const t of available.values()){
     if(t.normal!==normal||t.center[2]<=0||!deficits.some(({reg})=>t.center[0]>=Math.min(reg.foot[0],reg.crest[0])-3&&t.center[0]<=Math.max(reg.foot[0],reg.crest[0])+3&&t.center[1]>=Math.min(reg.foot[1],reg.crest[1])-3&&t.center[1]<=Math.max(reg.foot[1],reg.crest[1])+3))continue;
     for(const [part,n,w] of [['3023',2,1],['3021',3,2],['3020',4,2],['78329',5,1],['11212',3,3]])for(let i=0;i<n;i++)for(let j=0;j<w;j++){
       const pos=rounded(add(add(add(t.center,normal,.4),X,-i),down,-j)),k=part+'|'+pos;if(seen.has(k))continue;seen.add(k);
       const pa=raw('border-plate-a',part,pos,down,X),pb=raw('border-plate-b',part,[pos[0],pos[1]-(w-1),-pos[2]],Y,X);
       if(!fits(pa)||!fits(pb))continue;
       const pp=C.place(pa),qq=C.place(pb);if(pp.cells.some(c=>qq.cells.some(d=>C.cellOverlap(c,d))))continue;
       const occupied=new Set(),a=attach(pa,n,w,normal,occupied),b=attach(pb,n,w,neg,occupied);if(!a||!b)continue;
       const added=a.added.concat(b.added,pa,pb);if(parts.length+added.length>maxParts)continue;
       const projected=cells.concat(added.map(C.place).filter(body).flatMap(p=>p.cells)),after=points.map((p,i)=>({role:before[i].role,...edgeResult(p,projected)}));
       if(!after.every((e,i)=>better(e,before[i]))||!deficits.some(({i})=>after[i].meanGapStuds<before[i].meanGapStuds&&after[i].nearPercent>=before[i].nearPercent))continue;
       const restored=deficits.filter(({i})=>better(after[i],floors[i])).length,value=after.reduce((n,e,i)=>n+15*(before[i].meanGapStuds-e.meanGapStuds)+.10*(e.nearPercent-before[i].nearPercent),0)-added.length*.025;
       opts.push({added,after,restored,value,plateIds:[pa.id,pb.id],pinPorts:{...a.ports,...b.ports},studContacts:{[pa.id]:a.studs,[pb.id]:b.studs}});
     }
   }
   const shape=Shape.review(layout),roof=roofReview(layout),skin=skinReview(layout),windows=windowReview(layout,cues),fascia=fasciaReview(layout,cues),oldMates=new Set(v.mates.map(m=>JSON.stringify(m)));
   const compares=(next,old,key,count,pass)=>next.length===old.length&&next.every((a,i)=>a[key]===old[i][key]&&a[count]===old[i][count]&&pass(a,old[i]));
   const match=(a,b)=>atLeast(a.matchedSamples,b.matchedSamples)&&atLeast(a.overlapPercent,b.overlapPercent)&&(b.precisionPercent===null||atLeast(a.precisionPercent,b.precisionPercent));
   for(const o of opts.sort((a,b)=>b.restored-a.restored||b.value-a.value).slice(0,24)){
     r.trials++;if(!Mount.screenCladding(layout,o.added).ok)continue;
     const next=parts.concat(o.added),nv=C.validateAssembly(next);if(!nv.ok)continue;
     const mates=new Set(nv.mates.map(m=>JSON.stringify(m)));if([...oldMates].some(m=>!mates.has(m)))continue;
     if(Object.entries(o.pinPorts).some(([id,port])=>nv.mates.filter(m=>m.shaft===id&&m.type==='stud-pin-joint'&&m.host+':'+m.port===port).length!==1))continue;
     if(Object.entries(o.studContacts).some(([id,studs])=>{const joints=nv.mates.filter(m=>m.host===id&&m.type==='stud-clutch');return joints.length!==studs.length||studs.some(s=>!joints.some(m=>m.stud===s));}))continue;
     const appearance=Object.fromEntries(o.plateIds.map(id=>[id,'body'])),candidate={...layout,placements:next,borderPlates:{appearance}},ns=Shape.review(candidate),nr=roofReview(candidate);
     if(!atLeast(ns.side.intersectionOverUnionPercent,shape.side.intersectionOverUnionPercent)||!atLeast(ns.top.intersectionOverUnionPercent,shape.top.intersectionOverUnionPercent)||nr.samples!==roof.samples||!atLeast(roof.meanGapStuds,nr.meanGapStuds)||!atLeast(nr.nearHeightPercent,roof.nearHeightPercent))continue;
     if(!compares(skinReview(candidate),skin,'view','samples',(a,b)=>atLeast(a.cladSamples,b.cladSamples)&&atLeast(a.nearSamples,b.nearSamples))||!compares(windowReview(candidate,cues),windows,'side','samples',match)||!compares(fasciaReview(candidate,cues),fascia,'role','targetSamples',(a,b)=>match(a,b)&&a.boxHits.length===b.boxHits.length&&a.boxHits.every((n,i)=>atLeast(n,b.boxHits[i]))))continue;
     r.status='nominal-border-plates';r.after=o.after;r.partIds=o.added.map(p=>p.id);r.appearance=appearance;r.addedParts=o.added.length;r.groups.push({plateIds:o.plateIds,partIds:r.partIds,pinPorts:o.pinPorts,studContacts:o.studContacts});out.placements=M.validate(next);out.bom=M.bom(next);out.validation=nv;return out;
   }
   return fail('No supported border plate pair improved the deficient edge within the budget and protected checks.');
 }
 return Object.freeze({refine,edgeMetrics,endTarget,refineBorderPlates});
});

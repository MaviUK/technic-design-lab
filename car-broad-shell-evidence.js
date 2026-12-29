/* Independent main-thread acceptance of a broad-body result. Recompute
 * exact nominal supports, original placement/mate identity, source mask
 * arithmetic and native provisional instruction inventory. Does NOT
 * independently rerender source triangles or certify physical assembly. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','car-access-sha256','car-nine-view-evaluation','car-fixed-view-visuals','car-fixed-source-gap-study'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicAccessSHA256,root.TechnicNineViewEvaluation,root.TechnicFixedViewVisuals,root.TechnicFixedSourceGap]));if(l)module.exports=api;else root.TechnicBroadShellEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,H,N,V,G){'use strict';
const schema='technic-selected-broad-shell-v1',views=['front','left','rear','overhead'],flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,calibratedCameraUsedForSelection:false},parts=new Set(['3031','3032','3035','3036','3958']),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),sort=a=>[...a].sort(),unique=a=>new Set(a).size===a.length,finite=x=>typeof x==='number'&&Number.isFinite(x),integer=x=>Number.isInteger(x)&&x>=0,near=(a,b)=>Math.abs(a-b)<1e-6,key=p=>p.map(v=>Math.round(v*1e6)).join(','),mirror=p=>[p[0],p[1],-p[2]||0],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),range=a=>[Math.min(...a),Math.max(...a)],mateKey=m=>JSON.stringify([m.type,m.shaft,m.host,m.port??null,m.stud??null,m.friction??null]),rootKey=m=>JSON.stringify([m.type,m.shaft,m.host,m.port??null,m.stud??null]),properties=['placements','validation','bom','exteriorSkin','researchTwoRailShell','researchDirectBroadShell'];
function ensure(ok,m){if(!ok)throw Error('Broad body alternative withheld: '+m);}
function scope(o){return o&&Object.entries(flags).every(([k,v])=>o[k]===v);}
function fourRows(rows){return Array.isArray(rows)&&rows.length===4&&unique(rows.map(r=>r.id))&&views.every(id=>rows.some(r=>r.id===id));}
function rootProof(roots,after,oldIds,newIds){
 ensure(Array.isArray(roots)&&roots.length&&unique(roots.map(rootKey)),'invalid duplicate support roots.');
 ensure(roots.every(r=>['stud-clutch','stud-pin-joint'].includes(r.type)&&(newIds.has(r.host)||newIds.has(r.shaft))&&after.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))),'declared support root is not an exact actual mate.');
 ensure(roots.every(r=>r.type==='stud-clutch'||newIds.has(r.shaft)&&oldIds.has(r.host)),'half pin must root onto a prior physical host.');
}
function mirroredPlates(plates){
 ensure(plates.length===1||plates.length===2,'symmetric broad plate count invalid.');
 for(const p of plates){const other=plates.find(q=>q.part===p.part&&key(q.studs[0].normal)===key(mirror(p.studs[0].normal))&&same(sort(q.sockets.map(s=>key(s.center))),sort(p.sockets.map(s=>key(mirror(s.center))))));ensure(other,'broad plate does not have exact mirrored seats.');}
}
function contactPositions(roots,id,placed){
 return roots.filter(r=>r.type==='stud-clutch'&&r.host===id).map(r=>{const p=placed.get(r.shaft),s=p?.studs.find(t=>t.id===r.stud);ensure(s,'missing exact source stud contact.');return {shaft:r.shaft,position:s.center,id:r.stud};});
}
function faceBounds(p,contacts){
 const axes=[p.along,p.axis],bounds=axes.map(a=>range(p.sockets.map(s=>dot(a,s.center)))),span=axes.map(a=>range(contacts.map(s=>dot(a,s.position))));ensure(contacts.length>=4&&unique(contacts.map(s=>s.id))&&span.every((v,i)=>v[0]-bounds[i][0]<=1+1e-6&&bounds[i][1]-v[1]<=1+1e-6),'broad surface does not reach four separated support edges.');return {axes,bounds,span};
}
function corners(p,contacts,hosts){
 const {axes,bounds}=faceBounds(p,contacts),corners=[[0,0],[0,1],[1,0],[1,1]],options=corners.map(([a,b])=>contacts.filter(s=>Math.abs(dot(axes[0],s.position)-bounds[0][a])<=1+1e-6&&Math.abs(dot(axes[1],s.position)-bounds[1][b])<=1+1e-6));
 ensure(options.every(v=>v.length),'missing direct corner support.');
 let ok=false;for(const a of options[0])for(const b of options[1])for(const c of options[2])for(const d of options[3]){const four=[a,b,c,d];if(unique(four.map(x=>x.id))&&new Set(four.map(x=>hosts.get(x.shaft)??x.shaft)).size>=2){ok=true;break;}}
 ensure(ok,'direct broad surface lacks four seats across independent prior hosts.');
}
function geometry(parent,candidate,summary){
 ensure(Array.isArray(parent?.placements)&&Array.isArray(candidate?.placements)&&candidate.placements.length>parent.placements.length&&candidate.placements.length<=C.MAX,'invalid selected mapped placement inventory.');
 const old=parent.placements,raw=candidate.placements;ensure(summary.starting===old.length&&summary.ending===raw.length&&same(raw.slice(0,old.length),old)&&summary.parentHash===hash(old),'selected parent identity changed.');
 const meta=Object.fromEntries(Object.entries(parent).filter(([k])=>!properties.includes(k))),nextMeta=Object.fromEntries(Object.entries(candidate).filter(([k])=>!properties.includes(k)));ensure(same(meta,nextMeta),'non-shell parent data changed.');
 const oldExt=parent.exteriorSkin??{},ext=candidate.exteriorSkin??{},priorGroups=oldExt.groups??[],priorIds=oldExt.partIds??[],groups=ext.groups?.slice(priorGroups.length),accepted=summary.accepted;
 ensure(Array.isArray(groups)&&groups.length>0&&groups.length<=2&&Array.isArray(accepted)&&accepted.length===groups.length&&same(ext.groups.slice(0,priorGroups.length),priorGroups)&&same(ext.partIds,[...priorIds,...raw.slice(old.length).map(p=>p.id)])&&ext.addedParts===ext.partIds.length,'unapproved exterior group changes.');
 ensure(same(Object.fromEntries(Object.entries(oldExt).filter(([k])=>!['groups','partIds','addedParts','appearance'].includes(k))),Object.fromEntries(Object.entries(ext).filter(([k])=>!['groups','partIds','addedParts','appearance'].includes(k)))),'unapproved exterior metadata changes.');
 const original=C.validateAssembly(old),final=C.validateAssembly(raw);ensure(original.ok&&final.ok&&final.components.length===1&&same(final,candidate.validation)&&same(candidate.bom,C.billOfMaterials(raw))&&B.audit(raw).complete&&B.verifyRoundTrip(raw).unchanged,'nominal connected assembly, inventory or native transforms changed.');
 let end=old.length,prior=original,appearance={...oldExt.appearance},railRecords=[],directRecords=[];
 for(let i=0;i<groups.length;i++){
   const g=groups[i],s=accepted[i],added=raw.slice(end,end+s.added),priorIds=new Set(raw.slice(0,end).map(p=>p.id)),newIds=new Set(added.map(p=>p.id)),all=raw.slice(0,end+s.added),after=C.validateAssembly(all),placed=new Map(all.map(p=>[p.id,C.place(p)])),mates=new Set(after.mates?.map(mateKey));
   ensure(Number.isInteger(s.added)&&s.added>0&&s.parts===end+s.added&&s.pass===i&&same(g.partIds,added.map(p=>p.id))&&unique(g.partIds)&&g.partIds.every(id=>!priorIds.has(id))&&after.ok&&prior.mates.every(m=>mates.has(mateKey(m))),'an original mate or appended group inventory changed.');
   ensure(g.physicalFitCertified===false&&parts.has(s.part)&&s.sourceClash?.eligible===true&&s.sourceClash.physicalFitCertified===false&&Array.isArray(s.sourceClash.nonMatingPositiveSurfaceIntersections)&&s.sourceClash.nonMatingPositiveSurfaceIntersections.length===0&&finite(s.occupiedGain)&&s.occupiedGain>0&&integer(s.deepRecovered)&&s.deepRecovered>0,'new group source screening missing.');
   rootProof(g.roots,after,priorIds,newIds);ensure(g.roots.length===s.rootMates,'root count changed.');
   ensure(Array.isArray(g.skinIds)&&unique(g.skinIds)&&g.skinIds.every(id=>newIds.has(id)&&placed.get(id)?.part===s.part),'broad skin identities changed.');const skins=g.skinIds.map(id=>placed.get(id));mirroredPlates(skins);
   const carriers=g.carrierIds??[],pinIds=added.filter(p=>!g.skinIds.includes(p.id)&&!carriers.includes(p.id)).map(p=>p.id),pinHosts=new Map();
   ensure(pinIds.every(id=>placed.get(id).part==='4274'),'undeclared non-skin pieces.');
   for(const id of pinIds){const a=g.roots.filter(r=>r.type==='stud-pin-joint'&&r.shaft===id),b=g.roots.filter(r=>r.type==='stud-clutch'&&r.shaft===id);ensure(a.length===1&&b.length===1&&priorIds.has(a[0].host)&&newIds.has(b[0].host),'half pin lacks its exact single prior seat and new plate clutch.');pinHosts.set(id,a[0].host);}
   const oldContacts=id=>contactPositions(g.roots,id,placed).map(t=>({...t,owner:pinHosts.get(t.shaft)??t.shaft}));let contacts=0;
   if(s.route==='direct'){
     ensure(g.mode==='direct-four-zone-broad-shell'&&carriers.length===0&&g.pinCount===pinIds.length&&s.pinCount===pinIds.length,'direct route introduced unapproved carriers.');
     for(const p of skins){const seats=oldContacts(p.id);ensure(seats.every(t=>priorIds.has(t.owner)),'direct body seat is not on a prior host.');corners(p,seats,pinHosts);contacts+=seats.length;}
     ensure(same(sort(g.supportHosts),sort(skins.map(p=>new Set(oldContacts(p.id).map(t=>t.owner)).size))),'direct support-host counts changed.');directRecords.push(g);
   }else if(s.route==='two-rail'){
     ensure(g.mode==='two-independent-rail-broad-shell'&&skins.length===2&&carriers.length===4&&unique(carriers)&&carriers.every(id=>newIds.has(id)&&placed.get(id)?.def.kind==='plate'&&!g.skinIds.includes(id))&&s.pinCount===null,'two-rail inventory or route changed.');
     const carrierObjects=carriers.map(id=>placed.get(id));
     for(const p of carrierObjects){const contacts=oldContacts(p.id);ensure(contacts.length>=(p.def.length>=8?3:2)&&contacts.every(t=>priorIds.has(t.owner)),'a rail is not independently rooted to prior structure.');}
     ensure(new Set(carrierObjects.flatMap(p=>oldContacts(p.id).map(t=>t.owner))).size>=2,'two rails lack independent prior hosts.');
     for(const p of skins){const seats=contactPositions(g.roots,p.id,placed),ids=[...new Set(seats.map(t=>t.shaft))];ensure(ids.length===2&&ids.every(id=>carriers.includes(id))&&ids.every(id=>{const c=placed.get(id),z=seats.filter(t=>t.shaft===id);return z.length>=2&&key(c.studs[0].normal)===key(p.studs[0].normal)&&range(z.map(t=>t.position[0]))[1]-range(z.map(t=>t.position[0]))[0]>=1-1e-6;}),'outer plate is not seated on two real separated rails.');faceBounds(p,seats);contacts+=seats.length;}
     ensure(new Set(skins.flatMap(p=>contactPositions(g.roots,p.id,placed).map(t=>t.shaft))).size===4,'outer plates share or omit a rail.');railRecords.push(g);
   }else throw Error('Unknown broad shell route.');
   ensure(contacts===s.contacts,'outer contact count changed.');
   ensure(g.roots.every(r=>r.type==='stud-pin-joint'||g.skinIds.includes(r.host)||carriers.includes(r.host)),'unapproved extra root metadata.');
   for(const id of g.skinIds.concat(carriers))appearance[id]='body';
   prior=after;end+=s.added;
 }
 ensure(end===raw.length&&same(ext.appearance,appearance),'body appearance or exact append count changed.');
 const checkRecord=(k,recs)=>{const old=parent[k]?.groups??[],q=candidate[k];if(!recs.length)ensure(same(parent[k],q),'unapproved route history change.');else ensure(q?.physicalFitCertified===false&&same(q.groups,[...old,...recs]),'route history does not equal exact appended group records.');};
 checkRecord('researchTwoRailShell',railRecords);checkRecord('researchDirectBroadShell',directRecords);return true;
}
function inputHash(job){return hash({target:job.target,source:job.source});}
function identity(job,r){
 const p=job.parent??job.incumbent;ensure(p?.bodyFirstStudy&&p.mount?.status==='nominal-mounted'&&Array.isArray(p.placements)&&job.target&&job.source,'selected mounted body is missing.');
 ensure(r?.schema===schema&&scope(r)&&r.summary?.parentHash===hash(p.placements)&&r.summary?.starting===p.placements.length&&r.summary?.inputHash===inputHash(job)&&r.summary.strategy===(job.strategy??'portfolio'),'worker result does not belong to the exact selected model and photo set.');return p;
}
function encode(a){return typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));}
function reference(prep){
 const {target,frames,registered,refs}=prep;return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
}
function unpack(rows,prep){ensure(Array.isArray(rows)&&rows.length===9&&rows.every((r,i)=>r.id===prep.frames[i].pose.id&&typeof r.clipped==='boolean'),'fixed source views missing or reordered.');return rows.map(r=>({id:r.id,clipped:r.clipped,mask:V.unpackMask(r.bits)}));}
function scores(prep,models,occupancy,scope){
 const rows=[];for(const [i,f] of prep.frames.entries()){if(f.pose.oblique)continue;const q=occupancy?prep.foregroundRegistered[i]:prep.registered[i],m=models[i];if(!q)continue;if(q.clipped||!q.mask.some(Boolean)||m.clipped)throw Error('Four scoreable fixed raw/nominal views required.');let t=0,n=0,o=0;for(let j=0;j<q.mask.length;j++){t+=q.mask[j]?1:0;n+=m.mask[j]?1:0;o+=q.mask[j]&&m.mask[j]?1:0;}rows.push({id:f.pose.id,basis:prep.refs[i].basis,advisory:false,referencePixels:t,modelPixels:n,overlapPixels:o,iouPercent:Math.round(10000*(100*o/(t+n-o)))/10000});}
 ensure(fourRows(rows)&&rows.every(v=>v.basis==='uploaded-photo'),'source set is not four actual uploaded views.');return {views:rows,scope,physicalFitCertified:false};
}
function verifySource(job,r){
 const prep=N.prepare(job.target,job.source),p=r.summary,e=r.instructionEvidence;ensure(same(e.reference,reference(prep)),'instruction camera or actual reference changed.');
 const a=unpack(r.parentSourceViews,prep),b=unpack(e.visuals.source,prep);ensure(b.every(v=>!v.clipped),'source geometry clipped.');unpack(e.visuals.nominal,prep);
 const before=scores(prep,a,false,p.source.scope),after=scores(prep,b,false,p.source.scope);before.foreground=scores(prep,a,true,p.source.foreground.scope);after.foreground=scores(prep,b,true,p.source.foreground.scope);const exact=N.compareSourceScores(before,after);ensure(exact.eligible&&exact.foreground.eligible&&same(exact,p.source)&&exact.foreground.views.some(v=>v.after>v.before),'source proof does not match fixed mask arithmetic.');
 const specs=prep.frames.flatMap((f,i)=>{const q=prep.foregroundRegistered[i];return !f.pose.oblique&&q&&!q.clipped?[{frame:JSON.parse(JSON.stringify(f)),id:f.pose.id,mask:Uint8Array.from(q.mask),i}]:[];});
 const rows=specs.map(s=>{const d=G._distance(s.mask),u={id:s.id,...G._metrics(s.mask,a[s.i].mask,d)},v={id:s.id,...G._metrics(s.mask,b[s.i].mask,d)};return {id:s.id,before:u,after:v,eligible:v.missed<=u.missed&&v.deep<=u.deep&&v.weighted<=u.weighted&&v.largest<=u.largest};});
 const gap={eligible:rows.every(r=>r.eligible),deepRecovered:rows.reduce((n,r)=>n+r.before.deep-r.after.deep,0),weightedRecovered:rows.reduce((n,r)=>n+r.before.weighted-r.after.weighted,0),rows,fixedHash:hash(specs.map(s=>[s.id,s.frame,Array.from(s.mask)]))};
 ensure(gap.eligible&&gap.deepRecovered>0&&same(gap,p.gap),'deep occupied source openings do not match exact evidence.');
 ensure(p.depth?.eligible===true&&p.depth.clipped===false&&p.depth.physicalFitCertified===false&&fourRows(p.depth.views)&&p.depth.views.every(v=>integer(v.samples)&&v.samples>0&&finite(v.change)&&finite(v.gain)&&v.gain>=-1e-8&&near(v.gain,v.change/v.samples))&&near(p.depth.gain,p.depth.views.reduce((n,v)=>n+v.gain,0)/4),'estimated depth guard is inconsistent.');
 ensure(p.glass?.eligible===true&&p.glass.physicalFitCertified===false&&fourRows(p.glass.views)&&p.glass.views.every(v=>integer(v.protected)&&v.protected<=N.WIDTH*N.HEIGHT&&v.lost===0),'retained visible window claim changed.');
 const parent=job.parent??job.incumbent;if(parent?.researchWindowInsert){const ids=parent.researchWindowInsert.skinIds;ensure(Array.isArray(ids)&&ids.length>0&&same(p.glass.insertIds,ids)&&p.glass.views.every(v=>integer(v.insertProtected)&&v.insertProtected<=v.protected&&v.insertLost===0)&&p.glass.views.some(v=>v.insertProtected>0),'retained observed insert visibility claim changed.');}else ensure(p.glass.insertIds===undefined&&p.glass.views.every(v=>v.insertProtected===undefined&&v.insertLost===undefined),'unexpected observed insert evidence.');
 ensure(p.role?.eligible===true&&p.role.physicalFitCertified===false&&Array.isArray(p.role.cues)&&p.role.cues.every(c=>integer(c.baselinePixels)&&c.occludedPixels===0&&c.retainedPixels===c.baselinePixels),'retained fascia claim changed.');return true;
}
function verify(job,r){
 const parent=identity(job,r),q=r.candidate,a=r.access,s=r.summary;ensure(q&&a&&scope(s),'candidate, scope or sequence missing.');geometry(parent,q,s);
 const h=hash(q.placements);ensure(a.schema==='technic-local-candidate-access-v1'&&a.placementHash===h&&a.report?.designHash===h&&a.report.partCount===s.ending&&a.report.status==='conditional-nominal-rigid-sequence-found'&&a.report.stats.residualParts===0&&a.report.stats.removedParts===s.ending&&same(a.placements,q.placements)&&a.physicalFitCertified===false&&a.independentCADAccepted===false&&typeof a.chaptersLdr==='string','complete exact local provisional sequence is absent.');
 const chapters=a.report.chapters,flat=chapters?.flat(),parsed=B.parseLdr(a.chaptersLdr),records=B.exportModel(q.placements).records,by=new Map(records.map(z=>[z.id,z]));
 ensure(chapters?.length===s.chapterCount&&chapters.every(c=>Array.isArray(c)&&c.length>0&&c.length<=24)&&flat.length===s.ending&&unique(flat)&&flat.every(id=>by.has(id))&&parsed.steps===chapters.length&&same(parsed.inventory,a.report.nativeInventory)&&same(parsed.records.map(z=>z.id),flat)&&parsed.records.every(z=>{const t=by.get(z.id);return t&&z.modelId===t.modelId&&z.colour===t.colour&&same(z.position,t.position)&&same(z.matrix,t.matrix);}), 'chapter inventory or exact source transforms changed.');
 const e=r.instructionEvidence;ensure(e?.schema==='technic-direct-instruction-source-v1'&&e.candidateId===a.candidateId&&e.placementHash===h&&e.physicalFitCertified===false&&e.independentCADAccepted===false&&e.visuals?.schema==='technic-fixed-view-visuals-v1','instruction identity changed.');
 return verifySource(job,r);
}
function withheld(job,r){identity(job,r);ensure(r.candidate===null&&r.access===null&&!r.instructionEvidence&&!r.parentSourceViews&&typeof r.summary.reason==='string'&&r.summary.reason.length>0,'withheld result exposed unverified candidate data.');return true;}
return Object.freeze({schema,verify,withheld,geometry,inputHash,_verifySource:verifySource});
});

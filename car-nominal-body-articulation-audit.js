/* Conservative idealised exact nominal joint geometry only. Detect a possible
 * rigid rotation of a local part or a cut-separated assembly when the
 * remaining original chassis is fixed. No friction, load, actual clearance,
 * axial retention or physical movement is inferred. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','car-nominal-support-paths','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicNominalSupportPaths,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicNominalBodyArticulationAudit=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,S,H){
'use strict';
const schema='technic-nominal-body-articulation-audit-v1',scope='Ideal rigid local or cut-separated part group relative to frozen chassis-side boundary. Circular bores and studs allow axial sliding and ignore friction; keyed mating constrains rotation but not axial sliding. No inference of actual free movement, collision-free path, axial retention, stiffness, load or real fit.',
 flags={physicalFitCertified:false,loadedMotionCertified:false,sourceContinuousMotionAccepted:false,surfaceInterferenceConsidered:false,frictionResistanceInferred:false,axialRetentionInferred:false},
 kinds=new Set(['beam','frame','technic-brick','plate','tile','slope','panel','curved-panel','connector']),types=new Set(['pin-joint','stud-pin-joint','stud-clutch','keyed','free-rotation']),EPS=1e-8,
 dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),norm=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],round=v=>Math.round(v*1e8)/1e8||0,
 hash=x=>H.hash(JSON.stringify(x)),sort=x=>[...x].sort(),assert=(v,m)=>{if(!v)throw Error('Nominal articulation audit withheld: '+m);};
function unit(axis){assert(Array.isArray(axis)&&axis.length===3&&axis.every(Number.isFinite)&&norm(axis)>EPS,'invalid nominal axis');const a=axis.map(v=>v/norm(axis)),i=a.findIndex(v=>Math.abs(v)>EPS);return a.map(v=>(a[i]<0?-v:v)||0);}
function rref(matrix,cols){
 const rows=matrix.map(q=>{assert(q.length===cols&&q.every(Number.isFinite),'invalid nominal constraint row');const scale=Math.max(...q.map(Math.abs));return scale>EPS?q.map(v=>v/scale):q.slice();}),pivots=[];
 let n=0;for(let j=0;j<cols&&n<rows.length;j++){let i=n;for(let k=n+1;k<rows.length;k++)if(Math.abs(rows[k][j])>Math.abs(rows[i][j]))i=k;if(Math.abs(rows[i][j])<EPS)continue;
 [rows[n],rows[i]]=[rows[i],rows[n]];const f=rows[n][j];rows[n]=rows[n].map(v=>v/f);
 for(let k=0;k<rows.length;k++)if(k!==n){const a=rows[k][j];if(Math.abs(a)>EPS)rows[k]=rows[k].map((v,p)=>v-a*rows[n][p]);}pivots.push(j);n++;
 }
 const free=Array.from({length:cols},(_,i)=>i).filter(j=>!pivots.includes(j)),nullspace=free.map(j=>{const v=Array(cols).fill(0);v[j]=1;for(const [k,p] of pivots.entries())v[p]=-rows[k][j];return v.map(x=>Math.abs(x)<EPS?0:x);});
 return {rank:pivots.length,pivots,nullspace};
}
function idealised(seats,origin=[0,0,0]){
 assert(Array.isArray(seats)&&Array.isArray(origin)&&origin.length===3&&origin.every(Number.isFinite),'invalid nominal seat list');
 const matrix=[];for(const seat of seats){
   assert(types.has(seat.type)&&Array.isArray(seat.point)&&seat.point.length===3&&seat.point.every(Number.isFinite),'unmapped nominal seat');
   const a=unit(seat.axis),r=sub(seat.point,origin),p=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>(i===j?1:0)-a[i]*a[j]));
   // Velocity of a coincident seat can slide along the common nominal axis.
   for(const b of p)if(norm(b)>EPS)matrix.push(b.concat(cross(r,b)));
   // A circular mating allows rotation about the common nominal axis.
   // An exact cross-keyed mating instead restrains all relative rotation.
   const angular=seat.type==='keyed'?[[1,0,0],[0,1,0],[0,0,1]]:p;
   for(const b of angular)if(norm(b)>EPS)matrix.push([0,0,0,...b]);
 }
 const all=rref(matrix,6),translations=rref(matrix.map(v=>v.slice(0,3)),3),rotationNullity=3-(all.rank-translations.rank),translationNullity=3-translations.rank,rotations=[];
 for(const q of all.nullspace){const w=q.slice(3),n=norm(w);if(n<EPS)continue;const u=unit(w),sign=dot(w,u)<0?-1:1;if(rref(rotations.map(x=>x.axis).concat([u]),3).rank>rotations.length)rotations.push({axis:u.map(round),translationAtOriginPerUnit: q.slice(0,3).map(v=>round(v*sign/n))});}
 assert(rotationNullity>=0&&rotationNullity<=3&&translationNullity>=0&&translationNullity<=3&&rotations.length===rotationNullity,'inconsistent idealised degrees of freedom');
 return {boundarySeatCount:seats.length,constraintRank:all.rank,translationRank:translations.rank,rotationNullity,translationNullity,possibleIdealisedRotationAxes:rotations,groupOrigin:origin.map(round),...flags};
}
function seatFor(m,by){
 const host=by.get(m.host),shaft=by.get(m.shaft);assert(host&&shaft&&types.has(m.type),'invalid exact nominal boundary mate');
 if(m.type==='stud-clutch'){
   const u=shaft.studs.find(x=>x.id===m.stud),v=host.sockets.find(x=>x.id===m.socket);assert(u&&v&&m.center&&norm(sub(u.center,m.center))<1e-6&&norm(sub(v.center,m.center))<1e-6&&Math.abs(dot(unit(u.normal),unit(v.normal)))>1-EPS,'stud or socket identity changed');
   return {host:m.host,shaft:m.shaft,type:m.type,point:m.center.slice(),axis:unit(v.normal),stud:m.stud,socket:m.socket};
 }
 const p=host.ports.find(x=>x.index===m.port);assert(p&&Array.isArray(p.center)&&p.center.length===3,'missing mating bore');
 return {host:m.host,shaft:m.shaft,type:m.type,port:m.port,point:p.center.slice(),axis:unit(p.axis)};
}
function audit(raw,roots,{movingIds=[],targets=null}={}){
 const g=S.graph(raw,roots,targets),by=new Map(g.placed.map(p=>[p.id,p])),targetSet=new Set(g.targets),rootSet=new Set(roots),intended=new Set(movingIds);
 assert(movingIds.every(id=>by.has(id)),'unknown declared moving placement');
 for(const p of g.placed)if(['wheel','tyre','gear'].includes(p.def.kind))intended.add(p.id);
 const mates=g.validation.mates.filter(m=>types.has(m.type)).map(m=>seatFor(m,by)),adj=new Map(g.placed.map(p=>[p.id,[]]));
 for(const l of g.links.values()){adj.get(l.a).push({id:l.b,key:l.key});adj.get(l.b).push({id:l.a,key:l.key});}
 const connectedBefore=new Set(roots),initial=[...roots];while(initial.length){const x=initial.pop();for(const e of adj.get(x))if(!connectedBefore.has(e.id)){connectedBefore.add(e.id);initial.push(e.id);}}
 const result=[],seen=new Map();
 function group(ids,kind,cutId=null){
   const members=sort(new Set(ids));if(!members.length||members.some(id=>rootSet.has(id)))return;
   const key=JSON.stringify(members);if(seen.has(key)){const existing=seen.get(key);if(!existing.discovery.some(x=>x.kind===kind&&x.cutId===cutId))existing.discovery.push({kind,cutId});return;}
   const set=new Set(members),focus=members.filter(id=>targetSet.has(id)&&kinds.has(by.get(id).def.kind));if(!focus.length)return;
   const boundary=mates.filter(m=>set.has(m.host)!==set.has(m.shaft));assert(boundary.length>0,'connected group lost all exact fastening boundary');
   const origin=Array.from({length:3},(_,i)=>members.reduce((v,id)=>v+by.get(id).position[i],0)/members.length),possibleMotion=members.filter(id=>intended.has(id));
   const r={groupHash:hash(members),members,targets:focus,discovery:[{kind,cutId}],containsDeclaredOrWheelMotion:possibleMotion.length>0,movingMembers:possibleMotion,boundary,idealised:idealised(boundary,origin),...flags};
   seen.set(key,r);result.push(r);
 }
 for(const id of g.targets)if(kinds.has(by.get(id).def.kind))group([id],'local-fixed-neighbours');
 for(const cut of g.cuts)group(cut.separated,cut.type==='part'?'part-cut':'single-mate-cut',cut.id);
 // A pair of components can share multiple coaxial mates, yet still have
 // an ideal rotational freedom. Include those pair cuts too, not just
 // the single-mate edges reported by the existing reachability audit.
 for(const l of g.links.values())if(l.mates.length>1&&(!rootSet.has(l.a)||!rootSet.has(l.b))){
   const hit=new Set(roots),todo=[...roots];while(todo.length){const x=todo.pop();for(const e of adj.get(x))if(e.key!==l.key&&!hit.has(e.id)){hit.add(e.id);todo.push(e.id);}}
   const lost=g.placed.filter(p=>connectedBefore.has(p.id)&&!hit.has(p.id)).map(p=>p.id);if(lost.length)group(lost,'multi-mate-pair-cut',l.key);
 }
 const body=result.filter(r=>!r.containsDeclaredOrWheelMotion),mobile=result.filter(r=>r.containsDeclaredOrWheelMotion),under=body.filter(r=>r.idealised.rotationNullity>0),idsFor=rows=>sort(new Set(rows.flatMap(r=>r.targets))),local=under.filter(r=>r.discovery.some(x=>x.kind==='local-fixed-neighbours')),cut=under.filter(r=>r.discovery.some(x=>x.kind!=='local-fixed-neighbours'));
 const summary={rootCount:roots.length,bodyTargetCount:g.targets.filter(id=>!intended.has(id)&&kinds.has(by.get(id).def.kind)).length,bodyGroups:body.length,mixedOrIntendedMotionGroups:mobile.length,possibleIdealisedRotationGroups:under.length,possibleIdealisedRotationTargets:idsFor(under),localPossibleRotationTargets:idsFor(local),cutGroupPossibleRotationTargets:idsFor(cut),maxPossibleRotationGroupTargets:Math.max(0,...under.map(r=>r.targets.length)),scope,...flags};
 return {schema,placementHash:hash(raw),rootIds:roots.slice(),targetIds:g.targets.slice(),declaredMovingIds:sort(intended),summary,groups:result,scope,...flags};
}
function compare(before,after){
 assert(before?.schema===schema&&after?.schema===schema&&hash(before.rootIds)===hash(after.rootIds),'same retained chassis roots required');
 const old=new Set(before.targetIds),now=new Set(after.targetIds);assert(before.targetIds.every(id=>now.has(id)),'retained target disappeared');
 const a=new Set(before.summary.possibleIdealisedRotationTargets),b=new Set(after.summary.possibleIdealisedRotationTargets),newlyFlagged=sort([...b].filter(id=>old.has(id)&&!a.has(id))),cleared=sort([...a].filter(id=>!b.has(id))),newTargets=sort([...b].filter(id=>!old.has(id)));
 return {nonRegressionOnRetainedTargets:newlyFlagged.length===0,newlyFlaggedRetainedTargets:newlyFlagged,clearedRetainedTargets:cleared,newTargetsWithPossibleIdealisedRotation:newTargets,scope,...flags};
}
return Object.freeze({schema,scope,idealised,seatFor,audit,compare});
});

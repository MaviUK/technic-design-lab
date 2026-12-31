/* Generate real multi-rooted side and upper body skin from available native
 * longitudinal bores. Fixed-image and estimated-hull guards prevent simply
 * hiding original fascia details or filling outside the observed masks. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['connections','cad-bridge','car-accuracy','car-exterior-skin','car-shape-review','car-fascia-visibility','car-exact-source-evaluator','car-hull-surface-depth','cad-graft-source-clash','car-candidate-access','car-balanced-cladding-portfolio','car-balanced-uploaded-coverage'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicFasciaVisibility,root.TechnicExactSourceEvaluator,root.TechnicHullSurfaceDepth,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicBalancedCladdingPortfolio,root.TechnicBalancedUploadedCoverage]));if(node)module.exports=api;else root.TechnicBalancedSourceCladding=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,A,Skin,Shape,FV,E,D,Clash,Access,Portfolio,Goal){
'use strict';
const flags={physicalFitCertified:false,independentCADAccepted:false},eps=1e-7,Y=[0,1,0],X=[1,0,0],Z=[0,0,1],add=(a,b,s=1)=>a.map((x,i)=>Math.round((x+b[i]*s)*1e6)/1e6||0),scale=(a,s)=>a.map(x=>x*s),same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<eps),key=p=>p.map(v=>Math.round(v*1e6)).join(','),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),specs=[['3023',2,1],['3020',4,2],['11212',3,3],['3034',8,2],['3832',10,2],['2445',12,2],['4282',16,2]];

function proposals(l,tag,{diverse=false,cap=950,endOnly=false}={}){
 const placed=l.placements.map(C.place),v=C.validateAssembly(l.placements),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),free=placed.flatMap(p=>p.ports.filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id))),studs=placed.flatMap(p=>p.studs.filter(t=>!usedStuds.has(t.id))),found=[],seen=new Set(),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),mirror=p=>[p[0],p[1],-p[2]],surfaceSpecs=[['3023',2,1],['3021',3,2],['3020',4,2],['11212',3,3],['3034',8,2],['3832',10,2],['2445',12,2],['4282',16,2],['3666',6,1],['4477',10,1],['78329',5,1]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],L=l.dimensions.lengthStuds;let serial=0;
 if(!v.ok)return [];
 function candidateFor(normal,along,axis){
   const roots=new Map(),near=p=>p[0]>=0&&p[0]<=L&&p[1]>=3&&(!normal[2]||p[2]*normal[2]>0)&&(!normal[0]||(normal[0]<0?p[0]<=L*.22:p[0]>=L*.78));
   for(const t of free){if(Math.abs(dot(t.axis,normal))!==1||!near(t.center))continue;const c=add(t.center,normal,.5),q={mode:'pin',t,c};const k=key(c);if(!roots.has(k))roots.set(k,q);}
   for(const t of studs){if(!same(t.normal,normal)||!near(t.center))continue;roots.set(key(t.center),{mode:'stud',t,c:t.center});}
   const options=new Map(),inScene=p=>!p.cells.some(x=>Skin._solidHit(x,solid));
   for(const r of roots.values())for(const [part,n,w] of surfaceSpecs)for(let i=0;i<n;i++)for(let j=0;j<w;j++){
     const pos=add(add(add(r.c,normal,.4),along,-i),axis,-j),k=part+'|'+key(pos);if(options.has(k))continue;options.set(k,null);
     const id=tag+'-'+serial++,plate=raw(id+'-plate',part,pos,axis,along);let p;try{p=C.place(plate);}catch{continue;}if(!inScene(p)||!B.audit([plate]).complete)continue;
     const anchors=p.sockets.map(s=>roots.get(key(s.center))).filter(Boolean);if(anchors.length<(n>=8?3:2))continue;
     const orth=[along,axis],bounds=orth.map(a=>p.sockets.map(s=>dot(a,s.center))),ars=orth.map(a=>anchors.map(r=>dot(a,r.c)));
     if(bounds.some((b,i)=>Math.min(...ars[i])-Math.min(...b)>2.01||Math.max(...b)-Math.max(...ars[i])>2.01)||n>=5&&Math.max(...ars[0])-Math.min(...ars[0])<n-4)continue;
     // Outside the original wheel opening and protected glass ranges are
     // verified again by complete nominal/exact source gates below.
     const pinRoots=anchors.filter(a=>a.mode==='pin'),pins=pinRoots.map((a,i)=>raw(id+'-pin-'+i,'4274',a.t.center,normal,along)),rootMates=anchors.filter(a=>a.mode==='stud').map(a=>({type:'stud-clutch',shaft:a.t.owner,host:plate.id,stud:a.t.id})).concat(pinRoots.flatMap((a,i)=>[{type:'stud-pin-joint',shaft:pins[i].id,host:a.t.owner,port:a.t.index},{type:'stud-clutch',shaft:pins[i].id,host:plate.id,stud:pins[i].id+':stud:0'}]));
     if(!B.audit(pins.concat(plate)).complete)continue;
     const socketKey=cs=>cs.map(key).sort().join(';'),ks=socketKey(p.sockets.map(s=>s.center)),ms=socketKey(p.sockets.map(s=>mirror(s.center)));
     options.set(k,{plate,p,added:pins.concat(plate),rootMates,ks,ms,part,n,w,normal,anchors:anchors.length});
   }
   return [...options.values()].filter(Boolean);
 }
 const sideBases=[[Y,X,Z],[Y,Z,scale(X,-1)],[Z,X,scale(Y,-1)],[scale(Z,-1),X,Y]],endBases=[[X,Y,scale(Z,-1)],[X,Z,Y],[scale(X,-1),Y,Z],[scale(X,-1),Z,scale(Y,-1)]];for(const [normal,along,axis] of (endOnly?endBases:sideBases.concat(endBases))){
   if(!same(cross(axis,along),normal))throw Error('Invalid surface basis');
   found.push(...candidateFor(normal,along,axis));
 }
 const sourceMap=new Map(found.map(x=>[x.part+'|'+key(x.normal)+'|'+x.ks,x])),groups=[];
 for(const a of found){const k=a.part+'|'+key(a.normal)+'|'+a.ks;if(seen.has(k))continue;const b=sourceMap.get(a.part+'|'+key(mirror(a.normal))+'|'+a.ms);if(!b)continue;seen.add(k);seen.add(b.part+'|'+key(b.normal)+'|'+b.ks);const samePlane=a.ks===b.ks;if(!samePlane&&a.p.cells.some(x=>b.p.cells.some(y=>C.cellOverlap(x,y))))continue;
 const q=samePlane?[a]:[a,b],added=q.flatMap(p=>p.added),skins=q.map(p=>p.plate.id),roots=q.flatMap(p=>p.rootMates);if(new Set(added.map(p=>p.id)).size!==added.length)continue;
 groups.push({added,skins,roots,part:a.part,normal:a.normal,sign:a.normal[2]||0,face:a.normal[0]<0?'front':a.normal[0]>0?'rear':a.normal[1]?'upper':'side',span:a.n*a.w*q.length,rootCount:q.reduce((n,p)=>n+p.anchors,0)});
 }
 // Bound exact raster workload deterministically; keep both surface classes
 // and multiple footprint sizes rather than exhausting the budget on one.
 const prioritize=(a,b)=>b.span-a.span||a.added.length-b.added.length||a.skins[0].localeCompare(b.skins[0]);
 const sorted=groups.sort(prioritize),ends=sorted.filter(g=>g.normal[0]),other=sorted.filter(g=>!g.normal[0]),ranked=ends.concat(other);return diverse?Portfolio.select(ranked,{cap,head:Math.min(200,cap,ends.length),identity:Portfolio.groupIdentity,family:g=>g.face+'|'+Portfolio.family(g,l.dimensions)}):ranked.slice(0,cap);
}
function merge(l,o){const placements=l.placements.concat(o.added),validation=C.validateAssembly(placements);if(!validation.ok)return null;const prior=C.validateAssembly(l.placements),k=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),mates=new Set(validation.mates.map(k));if(prior.mates.some(m=>!mates.has(k(m)))||o.roots.some(r=>!validation.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 const old=l.exteriorSkin??{},appearance={...old.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))},partIds=[...(old.partIds??[]),...o.added.map(p=>p.id)],groups=[...(old.groups??[]),{mode:'independently-rooted-directed-surface',partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots}];return {...l,placements,validation,bom:C.billOfMaterials(placements),exteriorSkin:{...old,appearance,partIds,groups,addedParts:partIds.length}};
}
async function run(start,prepared,meshes,progress=()=>{},{diverse=true,proposalCap=950,fullCap=64,roleCap=220,steps=5}={}){
 const exact=E.create(prepared,meshes,start.mount.groundPlaneStuds??0),goal=Goal.create(),depth=D.ranker(prepared,meshes,start.mount.groundPlaneStuds??0),feature=FV.create(start,prepared,meshes,{protectEstimated:true}),clash=Clash.create(meshes),accepted=[],diagnostic=[];let current=start,access=null;
 for(let i=0;i<steps;i++){const previous=current,options=proposals(previous,'directed-surface-'+start.placements.length+'-'+i,{diverse,cap:proposalCap});const ranked=[];let exactChecks=0,depthChecks=0;for(const o of options){if(previous.placements.length+o.added.length>C.MAX)continue;const s=exact.rankAdditions(previous,o.added);exactChecks++;if(!s.eligible)continue;const g=goal(s);if(!g||g.gain<=1e-7)continue;const d=depth.rankAdditions(previous,o.added);depthChecks++;if(!d.eligible||(s.gain<=0&&d.gain<=1e-6))continue;ranked.push({o,s,d,g});}
 ranked.sort((a,b)=>b.g.gain-a.g.gain||(b.s.gain+8*b.d.gain)-(a.s.gain+8*a.d.gain)||a.o.added.length-b.o.added.length);const row={candidates:options.length,endCandidates:options.filter(x=>x.normal[0]).length,eligibleEndCandidates:ranked.filter(x=>x.o.normal[0]).length,exactChecks,depthChecks,eligibleRanked:ranked.length,fullChecks:0,roleChecks:0,roleRejected:0,proposalPortfolio:Portfolio.stats(options,previous.dimensions),rankedPortfolio:Portfolio.stats(ranked.map(x=>x.o),previous.dimensions)};diagnostic.push(row);
 const planned=diverse?Portfolio.select(ranked,{cap:roleCap,head:Math.min(32,roleCap),identity:x=>Portfolio.groupIdentity(x.o),family:x=>x.o.face+'|'+Portfolio.family(x.o,previous.dimensions)}):ranked.slice(0,fullCap);
 for(const {o,s,d,g} of planned){if(row.fullChecks>=fullCap)break;if(diverse){row.roleChecks++;const prefix={...previous,placements:previous.placements.concat(o.added)};if(!feature.compare(prefix).eligible){row.roleRejected++;continue;}}row.fullChecks++;const n=merge(previous,o);if(!n||n.validation.components.length!==1||!B.verifyRoundTrip(n.placements).unchanged||!A.protectExterior(previous,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(previous).regions,Shape.regionalReview(n).regions)||!feature.compare(n).eligible||!feature.compareExact(n).eligible||!exact.compare(previous,n).eligible||!depth.compare(previous,n).eligible||!clash.screen(previous.placements,n.placements).eligible)continue;
 const review=await Access.review({id:'directed-surface-cladding-'+i,placements:n.placements},progress);if(review.report.status!==Access.complete||review.report.stats.residualParts!==0||!review.chaptersLdr)continue;accepted.push({part:o.part,roots:o.rootCount,parts:o.added.length,sign:o.sign,face:o.face,sourceGain:s.gain,depthGain:d.gain,uploadedDeficit:g,chapters:review.report.chapters.length});current=n;access=review;progress('Checked connected directional surface · '+current.placements.length+' parts');break;}
 if(current===previous)break;
 }
 const summary={start:start.placements.length,end:current.placements.length,accepted,diagnostic,uploadedDeficit:goal(exact.compare(start,current)),source:exact.compare(start,current),depth:depth.compare(start,current),role:feature.compareExact(current),...flags};return {candidate:accepted.length?current:null,access,summary,...flags};
}
return Object.freeze({run,proposals,merge});});

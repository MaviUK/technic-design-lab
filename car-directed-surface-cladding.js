/* Generate real multi-rooted side and upper body skin from available native
 * longitudinal bores. Fixed-image and estimated-hull guards prevent simply
 * hiding original fascia details or filling outside the observed masks. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['connections','cad-bridge','car-accuracy','car-exterior-skin','car-shape-review','car-fascia-visibility','car-exact-source-evaluator','car-hull-surface-depth','cad-graft-source-clash','car-candidate-access','car-nine-view-evaluation','cad-native-raster'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicFasciaVisibility,root.TechnicExactSourceEvaluator,root.TechnicHullSurfaceDepth,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster]));if(node)module.exports=api;else root.TechnicDirectedSurfaceCladding=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,A,Skin,Shape,FV,E,D,Clash,Access,N,R){
'use strict';const flags={physicalFitCertified:false,independentCADAccepted:false},eps=1e-7,Y=[0,1,0],X=[1,0,0],Z=[0,0,1],add=(a,b,s=1)=>a.map((x,i)=>Math.round((x+b[i]*s)*1e6)/1e6||0),scale=(a,s)=>a.map(x=>x*s),same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<eps),key=p=>p.map(v=>Math.round(v*1e6)).join(','),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),specs=[['3023',2,1],['3020',4,2],['11212',3,3],['3034',8,2],['3832',10,2],['2445',12,2],['4282',16,2]];

function proposals(l,tag,options=null){
 const placed=l.placements.map(C.place),v=C.validateAssembly(l.placements),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),free=placed.flatMap(p=>p.ports.filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id))),studs=placed.flatMap(p=>p.studs.filter(t=>!usedStuds.has(t.id)).map(t=>({...t,owner:p.id}))),found=[],seen=new Set(),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),mirror=p=>[p[0],p[1],-p[2]],surfaceSpecs=[['3023',2,1],['3021',3,2],['3020',4,2],['11212',3,3],['3034',8,2],['3832',10,2],['2445',12,2],['4282',16,2],['3666',6,1],['4477',10,1],['78329',5,1],['3710',4,1]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],L=l.dimensions.lengthStuds;let serial=0;
 if(!v.ok)return [];
 function candidateFor(normal,along,axis){
   const roots=new Map(),near=p=>p[0]>=0&&p[0]<=L&&p[1]>=3&&(!normal[2]||p[2]*normal[2]>0);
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
 for(const [normal,along,axis] of [[Y,X,Z],[Y,Z,scale(X,-1)],[Z,X,scale(Y,-1)],[scale(Z,-1),X,Y]]){
   if(!same(cross(axis,along),normal))throw Error('Invalid surface basis');
   found.push(...candidateFor(normal,along,axis));
 }
 const sourceMap=new Map(found.map(x=>[x.part+'|'+x.ks,x])),groups=[];
 for(const a of found){const k=a.part+'|'+a.ks;if(seen.has(k))continue;const b=sourceMap.get(a.part+'|'+a.ms);if(!b)continue;seen.add(k);seen.add(b.part+'|'+b.ks);const samePlane=a.ks===b.ks;if(!samePlane&&a.p.cells.some(x=>b.p.cells.some(y=>C.cellOverlap(x,y))))continue;
 const q=samePlane?[a]:[a,b],added=q.flatMap(p=>p.added),skins=q.map(p=>p.plate.id),roots=q.flatMap(p=>p.rootMates);if(new Set(added.map(p=>p.id)).size!==added.length)continue;
 groups.push({added,skins,roots,part:a.part,normal:a.normal,sign:a.normal[2]||0,span:a.n*a.w*q.length,rootCount:q.reduce((n,p)=>n+p.anchors,0)});
 }
 // Bound exact raster workload deterministically; keep both surface classes
 // and multiple footprint sizes rather than exhausting the budget on one.
 const prioritize=(a,b)=>b.span-a.span||a.added.length-b.added.length||a.skins[0].localeCompare(b.skins[0]);
 if(!options)return groups.sort(prioritize).slice(0,750);const {objective,cap}=options,legacy=groups.slice().sort(prioritize).slice(0,300),stats={found:groups.length,safeProxy:0,selected:0},rows=[];for(const g of groups){const surface=g.added.filter(p=>g.skins.includes(p.id)),scores=surface.map(p=>objective(C.place(p)));if(!scores.some(s=>s.hit>0))continue;g.proxy=scores.reduce((n,s)=>n+s.score,0);g.sig=surface.map(p=>[p.part,p.position,p.axis,p.along].join('|')).sort().join(';');g.hosts=[...new Set(g.roots.flatMap(m=>[m.host,m.shaft]).filter(id=>!g.added.some(x=>x.id===id)))];rows.push(g);}stats.safeProxy=rows.length;rows.sort((a,b)=>b.proxy-a.proxy||prioritize(a,b));const bins=new Map();for(const g of rows){const p=g.added.find(x=>g.skins.includes(x.id)),k=[g.part,g.sign,Math.floor(p.position[0]/4),Math.floor(p.position[1]/2),Math.floor(Math.abs(p.position[2])/3)].join('|');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(g);}const portfolioUsed=new Set(),selected=[],take=g=>{if(selected.length<cap&&!portfolioUsed.has(g.sig)){portfolioUsed.add(g.sig);selected.push(g);}};for(const g of legacy){if(!g.sig){const surface=g.added.filter(p=>g.skins.includes(p.id));g.sig=surface.map(p=>[p.part,p.position,p.axis,p.along].join('|')).sort().join(';');}take(g);}for(const g of rows.slice(0,Math.floor(cap*.45)))take(g);for(let i=0;selected.length<cap;i++){let any=false;for(const a of bins.values())if(a[i]){any=true;take(a[i]);}if(!any)break;}stats.selected=selected.length;return {groups:selected,stats};
}
function merge(l,o){const placements=l.placements.concat(o.added),validation=C.validateAssembly(placements);if(!validation.ok)return null;const prior=C.validateAssembly(l.placements),k=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),mates=new Set(validation.mates.map(k));if(prior.mates.some(m=>!mates.has(k(m)))||o.roots.some(r=>!validation.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 const old=l.exteriorSkin??{},appearance={...old.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))},partIds=[...(old.partIds??[]),...o.added.map(p=>p.id)],groups=[...(old.groups??[]),{mode:'independently-rooted-directed-surface',partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots}];return {...l,placements,validation,bom:C.billOfMaterials(placements),exteriorSkin:{...old,appearance,partIds,groups,addedParts:partIds.length}};
}

const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
function objective(prep,meshes,ground,layout){
 const indices=prep.frames.flatMap((f,i)=>prep.registered[i]&&['front','left','rear','overhead'].includes(f.pose.id)?[i]:[]);if(indices.length!==4)throw Error('Four original fixed source views required for diversified portfolio.');const fixed={...prep,frames:indices.map(i=>prep.frames[i]),registered:indices.map(i=>prep.registered[i]),refs:indices.map(i=>prep.refs[i])},W=N.WIDTH,V=N.HEIGHT,rs=R.createRasters(fixed,meshes,ground).raster(layout.placements);
 const maps=fixed.frames.map((f,i)=>{if(rs[i].clipped)throw Error('Original fixed source geometry clipped.');let miss=new Int32Array((W+1)*(V+1)),outside=new Int32Array(miss.length),m=fixed.registered[i].mask,cur=rs[i].mask;for(let y=0;y<V;y++)for(let x=0;x<W;x++){let k=(y+1)*(W+1)+x+1,j=y*W+x;miss[k]=(m[j]&&!cur[j]?1:0)+miss[k-1]+miss[k-W-1]-miss[k-W-2];outside[k]=(!m[j]&&!cur[j]?1:0)+outside[k-1]+outside[k-W-1]-outside[k-W-2];}return {f,miss,outside};});
 return focus=>({cells})=>{let hit=0,outside=0,score=0;const b=cells[0].box,corners=[];for(let i=0;i<8;i++)corners.push([0,1,2].map(j=>b[(i>>j)&1?'max':'min'][j]-(j===1?ground:0)));for(const a of maps){const f=a.f,xx=corners.map(c=>f.ox+dot(c,f.u)*f.scale),yy=corners.map(c=>f.oy-dot(c,f.v)*f.scale),x0=Math.max(0,Math.min(W,Math.floor(Math.min(...xx)))),x1=Math.max(0,Math.min(W,Math.ceil(Math.max(...xx)))),y0=Math.max(0,Math.min(V,Math.floor(Math.min(...yy)))),y1=Math.max(0,Math.min(V,Math.ceil(Math.max(...yy)))),rect=t=>t[y1*(W+1)+x1]-t[y1*(W+1)+x0]-t[y0*(W+1)+x1]+t[y0*(W+1)+x0],h=rect(a.miss),o=rect(a.outside),weight=f.pose.id===focus?3:1;hit+=h;outside+=o;score+=weight*(h-.75*o);}return {hit,score,outside};};
}

async function run(start,prepared,meshes,progress=()=>{}){
 const exact=E.create(prepared,meshes,start.mount.groundPlaneStuds??0),depth=D.ranker(prepared,meshes,start.mount.groundPlaneStuds??0),feature=FV.create(start,prepared,meshes,{protectEstimated:true}),clash=Clash.create(meshes),accepted=[],diagnostic=[];let current=start,access=null;
 for(let i=0;i<7;i++){const previous=current,ground=start.mount.groundPlaneStuds??0,views=exact.score(previous).views,focus=views.slice().sort((a,b)=>a.iouPercent-b.iouPercent||a.id.localeCompare(b.id))[i%2]?.id??'left',obj=objective(prepared,meshes,ground,previous),portfolio=proposals(previous,'directed-surface-'+start.placements.length+'-'+i,{cap:1200,objective:obj(focus)}),options=portfolio.groups;const ranked=[];let exactChecks=0,depthChecks=0,featureRejected=0;for(const o of options){if(previous.placements.length+o.added.length>C.MAX)continue;
 const quick={...previous,placements:previous.placements.concat(o.added)};if(!feature.compare(quick).eligible){featureRejected++;continue;}const s=exact.rankAdditions(previous,o.added);exactChecks++;if(!s.eligible)continue;const d=depth.rankAdditions(previous,o.added);depthChecks++;if(!d.eligible||(s.gain<=0&&d.gain<=1e-6))continue;ranked.push({o,s,d});}
 ranked.sort((a,b)=>(b.s.gain+8*b.d.gain)-(a.s.gain+8*a.d.gain)||a.o.added.length-b.o.added.length);const row={candidates:options.length,focus,portfolio:portfolio.stats,featureRejected,exactChecks,depthChecks,eligibleRanked:ranked.length,fullChecks:0};diagnostic.push(row);
 for(const {o,s,d} of ranked.slice(0,110)){row.fullChecks++;const n=merge(previous,o);if(!n||!B.verifyRoundTrip(n.placements).unchanged||!A.protectExterior(previous,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(previous).regions,Shape.regionalReview(n).regions)||!feature.compare(n).eligible||!feature.compareExact(n).eligible||!exact.compare(previous,n).eligible||!clash.screen(previous.placements,n.placements).eligible)continue;
 const review=await Access.review({id:'directed-surface-cladding-'+i,placements:n.placements},progress);if(review.report.stats.residualParts!==0||!review.chaptersLdr||access&&!Access.compareReviewed(access,review).ok)continue;accepted.push({part:o.part,roots:o.rootCount,parts:o.added.length,sign:o.sign,sourceGain:s.gain,depthGain:d.gain,chapters:review.report.chapters.length});current=n;access=review;progress('Checked connected directional surface · '+current.placements.length+' parts');break;}
 if(current===previous)break;
 }
 const summary={start:start.placements.length,end:current.placements.length,accepted,diagnostic,source:exact.compare(start,current),depth:depth.compare(start,current),role:feature.compare(current),...flags};return {candidate:accepted.length?current:null,access,summary,...flags};
}
return Object.freeze({run,proposals});});

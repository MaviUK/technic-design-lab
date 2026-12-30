/* Exact original-source selected window support search. No model is accepted
 * merely because a free native shape matches an observed colour region. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),N=require('./car-nine-view-evaluation'),I=require('./car-source-window-insert-research'),W=require('./car-registered-window-colour'),G=require('./car-native-sloped-window-research'),Cue=require('./car-cross-view-window-surface-cues'),E=require('./car-exact-source-evaluator'),D=require('./car-hull-surface-depth'),FV=require('./car-fascia-visibility'),Clash=require('./cad-graft-source-clash'),Acc=require('./car-accuracy'),Shape=require('./car-shape-review'),Skin=require('./car-exterior-skin'),Body=require('./car-scale-bodywork'),Access=require('./car-candidate-access'),Support=require('./car-nominal-support-paths'),H=require('./car-access-sha256');
const flags={physicalFitCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,independentCADAccepted:false,semanticRecognitionCertified:false,heldOutUsedForSelection:false,releaseEligible:false},dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),qround=x=>Math.round(x*1e6)/1e6||0,add=(a,b,s=1)=>a.map((v,i)=>qround(v+s*b[i])),neg=a=>a.map(x=>-x||0),mir=a=>[a[0],a[1],-a[2]||0],abs=a=>a.map(Math.abs),key=a=>JSON.stringify(a),same=(a,b)=>key(a)===key(b),pointKey=(p,n)=>key([p.map(qround),n]),boreKey=(p,n)=>pointKey(p,abs(n)),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),orth=n=>dirs.find(d=>dot(d,n)===0),stock=['3023','3021','3020','3710','3666','78329','11212','3031','3032','32000','43857','32523','32316','32524','40490','32525','32140','32526','32348','32009','32271','6629','71708'].filter(id=>Native.parts[id]);
const protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']);
const mStud=(shaft,host,stud,socket)=>({type:'stud-clutch',shaft,host,stud,socket}),mPin=(shaft,host,port,type='pin-joint')=>({type,shaft,host,port}),match=(a,b)=>Object.entries(a).every(([k,v])=>b[k]===v),overlap=(a,b)=>a.some(x=>b.some(y=>C.cellOverlap(x,y)));
function mirroredSkin(p,id){
 const q=C.place(p),r=raw(id,p.part,mir(p.position),p.axis,p.along),s=C.place(r);
 const reflect=q.cells.map(c=>{const a=mir(c.box.min),b=mir(c.box.max);return [a.map((x,i)=>Math.min(x,b[i])),a.map((x,i)=>Math.max(x,b[i]))].map(v=>v.map(qround));}).sort((a,b)=>key(a).localeCompare(key(b))),actual=s.cells.map(c=>[c.box.min.map(qround),c.box.max.map(qround)]).sort((a,b)=>key(a).localeCompare(key(b)));
 if(!same(reflect,actual)||q.sockets.length!==s.sockets.length||!q.sockets.every(t=>s.sockets.some(u=>same(mir(t.center).map(qround),u.center.map(qround))&&same(mir(t.normal),u.normal))))return null;
 return r;
}
function rootInventory(parent,validation){
 const placed=parent.placements.map(C.place),usedPorts=new Set(validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(validation.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),roles={...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance},ports=new Map(),studs=new Map(),allPorts=new Map(),allStuds=new Map(),push=(m,k,x)=>{const r=m.get(k)??[];r.push(x);m.set(k,r);};
 for(const p of placed){for(const t of p.ports.filter(t=>t.type==='round'&&t.depth===1))push(allPorts,boreKey(t.center,t.axis),t);for(const t of p.studs)push(allStuds,pointKey(t.center,t.normal),{...t,owner:p.id});}
 for(const [k,r] of allPorts)if(r.length===1&&!usedPorts.has(r[0].id)&&!protectedRoles.has(roles[r[0].owner]))ports.set(k,r[0]);
 for(const [k,r] of allStuds)if(r.length===1&&!usedStuds.has(r[0].id)&&!protectedRoles.has(roles[r[0].owner]))studs.set(k,r[0]);
 return {placed,ports,studs,cells:placed.filter(p=>!p.rod).flatMap(p=>p.cells)};
}
function studPinFor(socket,id){return raw(id,'4274',add(socket.center,socket.normal,-.5),socket.normal,orth(socket.normal));}
function skinPackages(probes){
 const pairs=[];let n=0;
 for(const p of probes){if(p.scope!=='retained-owner-visibility'||!p.unsupported||p.nominalRetainedOverlap!==false||p.part!=='54200')continue;
   const a=raw('window-shape-'+n+'-a',p.part,p.position,p.axis,p.along),b=mirroredSkin(a,'window-shape-'+n+'-b');n++;
   if(b)pairs.push([a,b]);
 }
 const packages=pairs.map(p=>p.slice());
 if(pairs.length>1)packages.push(pairs.flat());
 return packages;
}
function designChoices(parent,old,skins,stats){
 const inventory=rootInventory(parent,old),sockets=skins.map(p=>{const q=C.place(p);if(q.sockets.length!==1||q.studs.length)throw Error('Expected single-socket native surface');return q.sockets[0];}),skinCells=skins.map(C.place).flatMap(p=>p.cells),choices=[],seen=new Set(),rootKeys=new Set(),newKey=p=>key([p.part,p.position,p.axis,p.along]);let serial=0;
 const oldStudRoots=(s,id)=>{const rows=[],a=inventory.studs.get(pointKey(s.center,s.normal));if(a)rows.push({parts:[],mates:[mStud(a.owner,id,a.id,s.id)],host:a.owner,key:a.id});
   const p=studPinFor(s,'window-support-stud-pin-'+serial++);let q;try{q=C.place(p);}catch(error){stats.offGridStudPin=(stats.offGridStudPin??0)+1;return rows;}const t=inventory.ports.get(boreKey(p.position,p.axis));if(t&&q.studs.length===1&&same(pointKey(q.studs[0].center,q.studs[0].normal),pointKey(s.center,s.normal)))rows.push({parts:[p],mates:[mPin(p.id,t.owner,t.index,'stud-pin-joint'),mStud(p.id,id,q.studs[0].id,s.id)],host:t.owner,key:t.id});return rows;};
 function addChoice(r){if(!r.cover.length)return;const k=key([r.cover.slice().sort(),r.parts.map(newKey).sort(),r.roots.map(x=>x.key).sort()]);if(seen.has(k))return;seen.add(k);choices.push(r);}
 for(const [i,s] of sockets.entries())for(const r of oldStudRoots(s,skins[i].id)){stats.direct++;addChoice({cover:[i],parts:r.parts,mates:r.mates,roots:[r]});}
 const templates=[];
 for(const part of stock)for(const axis of dirs)for(const along of dirs){if(dot(axis,along)!==0)continue;try{const p=raw('carrier-template',part,[0,0,0],axis,along),q=C.place(p);if(q.cells.length&&B.audit([p]).complete)templates.push({part,axis,along,q});}catch(error){}}
 /* Research-only two-stage support atlas. The target must have two
  * distinct seats: one retained root plus one bridge joint, or two bridge
  * joints leading to an independently dual-rooted bridge. Every complete
  * model still undergoes exact mate and geometry checks. */
 const anchorMap=new Map(),portIndex=new Map(),studIndex=new Map(),socketIndex=new Map();
 const skinPoints=sockets.map(s=>s.center),lo=[0,1,2].map(i=>Math.min(...skinPoints.map(p=>p[i]))-5),hi=[0,1,2].map(i=>Math.max(...skinPoints.map(p=>p[i]))+5),local=p=>p.every((v,i)=>v>=lo[i]&&v<=hi[i]),put=(m,k,v)=>{const a=m.get(k)??[];a.push(v);m.set(k,a);};
 const rootOptions=(q,carrier,used=new Set())=>{
   const rows=[];for(const s of q.sockets.filter(s=>!used.has(s.id)))for(const r of oldStudRoots(s,carrier.id))rows.push({...r,carrierSeat:s.id});
   for(const t of q.ports.filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id)))for(const sign of [-1,1]){
     const o=inventory.ports.get(boreKey(add(t.center,t.axis,sign),t.axis));if(!o)continue;const p=raw('window-bridge-root-pin-'+serial++,'2780',add(t.center,t.axis,sign*.5),t.axis,orth(t.axis));try{C.place(p);}catch(error){continue;}
     rows.push({parts:[p],mates:[mPin(p.id,carrier.id,t.index),mPin(p.id,o.owner,o.index)],host:o.owner,key:o.id,carrierSeat:t.id});
   }return rows;
 };
 const anchorPoses=new Map(),addAnchor=(t,pos)=>{if(!local(pos))return;const k=key([t.part,pos,t.axis,t.along]);if(!anchorPoses.has(k))anchorPoses.set(k,raw('window-intermediate-'+serial++,t.part,pos,t.axis,t.along));};
 for(const v of inventory.ports.values()){if(!local(v.center))continue;
   for(const t of templates){
     for(const p of t.q.ports.filter(p=>p.type==='round'&&p.depth===1&&same(abs(p.axis),abs(v.axis))))for(const sign of [-1,1])addAnchor(t,add(add(v.center,v.axis,sign),p.center,-1));
     for(const p of t.q.sockets.filter(p=>same(abs(p.normal),abs(v.axis))))for(const sign of [-1,1]){const n=v.axis.map(x=>x*sign||0);if(same(p.normal,n))addAnchor(t,add(add(v.center,n,.5),p.center,-1));}
   }
 }
 for(const v of inventory.studs.values()){if(!local(v.center))continue;for(const t of templates)for(const p of t.q.sockets.filter(p=>same(p.normal,v.normal)))addAnchor(t,add(v.center,p.center,-1));}
 stats.anchorPoses=anchorPoses.size;stats.anchorFree=0;stats.anchorRooted=0;stats.anchorDualRooted=0;stats.targetRootHistogram={};stats.bridgePairProbes=0;stats.bridgeChoices=0;
 const dual=(a,b)=>a.key!==b.key&&a.host!==b.host&&a.carrierSeat!==b.carrierSeat;
 for(const [sig,p] of anchorPoses){let q;try{q=C.place(p);}catch(error){continue;}if(!q.cells.length||overlap(q.cells,inventory.cells)||overlap(q.cells,skinCells)||!q.cells.every(c=>Body.reserveFits(parent,c.box)))continue;stats.anchorFree++;
   const roots=rootOptions(q,p);if(!roots.length)continue;stats.anchorRooted++;if(roots.some((a,i)=>roots.slice(i+1).some(b=>dual(a,b))))stats.anchorDualRooted++;
   const a={p,q,roots,sig};anchorMap.set(p.id,a);
   for(const s of q.studs)put(studIndex,pointKey(s.center,s.normal),{a,s});
   for(const s of q.sockets)put(socketIndex,pointKey(s.center,s.normal),{a,s});
   for(const s of q.ports.filter(x=>x.type==='round'&&x.depth===1))put(portIndex,boreKey(s.center,s.axis),{a,s});
 }
 const interLinks=(carrier,x,used)=>{
   const found=new Map(),partSig=newKey(carrier),link=(a,first,second,parts,mates)=>{
     if(a.sig===partSig||used.has(first)||overlap(a.q.cells,x.cells))return;
     let q=found.get(a.p.id);if(!q){q={a,links:[]};found.set(a.p.id,q);}if(q.links.some(l=>l.first===first&&l.second===second))return;
     q.links.push({first,second,parts,mates});
   };
   for(const s of x.sockets.filter(s=>!used.has(s.id))){
     for(const {a,s:t} of studIndex.get(pointKey(s.center,s.normal))??[])link(a,s.id,t.id,[],[mStud(a.p.id,carrier.id,t.id,s.id)]);
     const p=studPinFor(s,'window-bridge-inter-pin-'+serial++);let q;try{q=C.place(p);}catch(error){continue;}
     for(const {a,s:t} of portIndex.get(boreKey(p.position,p.axis))??[])link(a,s.id,t.id,[p],[mPin(p.id,a.p.id,t.index,'stud-pin-joint'),mStud(p.id,carrier.id,q.studs[0].id,s.id)]);
   }
   for(const s of x.studs.filter(s=>!used.has(s.id)))for(const {a,s:t} of socketIndex.get(pointKey(s.center,s.normal))??[])link(a,s.id,t.id,[],[mStud(carrier.id,a.p.id,s.id,t.id)]);
   for(const s of x.ports.filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id)))for(const sign of [-1,1]){
     const n=s.axis.map(v=>v*sign||0),neighbor=add(s.center,n);
     for(const {a,s:t} of portIndex.get(boreKey(neighbor,n))??[]){const p=raw('window-bridge-inter-pin-'+serial++,'2780',add(s.center,n,.5),n,orth(n));try{C.place(p);}catch(error){continue;}link(a,s.id,t.id,[p],[mPin(p.id,carrier.id,s.index),mPin(p.id,a.p.id,t.index)]);}
     const tip=add(s.center,n,.5);
     for(const {a,s:t} of socketIndex.get(pointKey(tip,n))??[]){const p=raw('window-bridge-inter-pin-'+serial++,'4274',s.center,n,orth(n));let q;try{q=C.place(p);}catch(error){continue;}link(a,s.id,t.id,[p],[mPin(p.id,carrier.id,s.index,'stud-pin-joint'),mStud(p.id,a.p.id,q.studs[0].id,t.id)]);}
   }
   return found;
 };
 function addBridged(carrier,x,aa,roots,used){
   stats.targetRootHistogram[roots.length]=(stats.targetRootHistogram[roots.length]??0)+1;
   for(const {a,links} of interLinks(carrier,x,used).values()){
     stats.bridgePairProbes++;const addRoute=(ls,rr)=>{
       if(stats.bridgeChoices>=800){stats.bridgeChoiceLimit=true;return;}
       const parts=[carrier,a.p,...aa.flatMap(r=>r.parts),...ls.flatMap(r=>r.parts),...rr.flatMap(r=>r.parts)],mates=[...aa.flatMap(r=>r.mates),...ls.flatMap(r=>r.mates),...rr.flatMap(r=>r.mates)];
       if(!B.audit(parts).complete)return;stats.bridgeChoices++;addChoice({cover:aa.map(q=>q.i),parts,mates,roots:rr});
     };
     for(const l of links)for(const r of roots.filter(r=>r.carrierSeat!==l.first))for(const b of a.roots.filter(r=>r.carrierSeat!==l.second))if(r.key!==b.key&&r.host!==b.host)addRoute([l],[r,b]);
     for(let i=0;i<links.length;i++)for(let j=i+1;j<links.length;j++){const l=links[i],t=links[j];if(l.first===t.first||l.second===t.second)continue;
       const available=a.roots.filter(r=>r.carrierSeat!==l.second&&r.carrierSeat!==t.second);
       for(let k=0;k<available.length;k++)for(let m=k+1;m<available.length;m++)if(dual(available[k],available[m]))addRoute([l,t],[available[k],available[m]]);
     }
   }
 }

 const poses=new Map();
 for(const [i,s] of sockets.entries())for(const t of templates){
   for(const stud of t.q.studs.filter(x=>same(x.normal,s.normal))){const pos=add(s.center,stud.center,-1),k=key([t.part,pos,t.axis,t.along]);if(!poses.has(k))poses.set(k,raw('window-carrier-'+serial++,t.part,pos,t.axis,t.along));}
   const pin=studPinFor(s,'target-template');
   for(const port of t.q.ports.filter(x=>x.type==='round'&&x.depth===1&&same(abs(x.axis),abs(pin.axis)))){const pos=add(pin.position,port.center,-1),k=key([t.part,pos,t.axis,t.along]);if(!poses.has(k))poses.set(k,raw('window-carrier-'+serial++,t.part,pos,t.axis,t.along));}
 }
 stats.carrierPoses=poses.size;
 for(const carrier of poses.values()){
   let x;try{x=C.place(carrier);}catch(error){continue;}if(!x.cells.length||overlap(x.cells,inventory.cells)||overlap(x.cells,skinCells)||!x.cells.every(c=>Body.reserveFits(parent,c.box)))continue;stats.nominalFreeCarriers++;
   const attachments=[];
   for(const [i,s] of sockets.entries()){
     const options=[];
     for(const stud of x.studs.filter(t=>same(pointKey(t.center,t.normal),pointKey(s.center,s.normal))))options.push({i,parts:[],mates:[mStud(carrier.id,skins[i].id,stud.id,s.id)],used:stud.id});
     const p=studPinFor(s,'window-carrier-skin-pin-'+serial++),t=x.ports.find(u=>u.type==='round'&&u.depth===1&&same(boreKey(u.center,u.axis),boreKey(p.position,p.axis)));if(t){let q;try{q=C.place(p);}catch(error){stats.offGridStudPin=(stats.offGridStudPin??0)+1;}if(q)options.push({i,parts:[p],mates:[mPin(p.id,carrier.id,t.index,'stud-pin-joint'),mStud(p.id,skins[i].id,q.studs[0].id,s.id)],used:t.id});}
     if(options.length)attachments.push(options);
   }
   if(!attachments.length)continue;stats.targetCarrierPoses++;
   const attachSets=[];function sets(i,chosen){if(i===attachments.length){if(chosen.length)attachSets.push(chosen);return;}sets(i+1,chosen);for(const a of attachments[i])if(!chosen.some(b=>b.used===a.used))sets(i+1,chosen.concat(a));}sets(0,[]);
   for(const aa of attachSets){const used=new Set(aa.map(q=>q.used)),roots=[];
     for(const s of x.sockets.filter(s=>!used.has(s.id)))for(const r of oldStudRoots(s,carrier.id))roots.push({...r,carrierSeat:s.id});
     for(const t of x.ports.filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id)))for(const sign of [-1,1]){const q=inventory.ports.get(boreKey(add(t.center,t.axis,sign),t.axis));if(!q)continue;const p=raw('window-carrier-root-pin-'+serial++,'2780',add(t.center,t.axis,sign*.5),t.axis,orth(t.axis));try{C.place(p);}catch(error){stats.offGridRootPin=(stats.offGridRootPin??0)+1;continue;}roots.push({parts:[p],mates:[mPin(p.id,carrier.id,t.index),mPin(p.id,q.owner,q.index)],host:q.owner,key:q.id,carrierSeat:t.id});}
     addBridged(carrier,x,aa,roots,used);
     // Every new carrier must have two distinct retained roots; do not rely on
     // one loose decorative stud or a single idealised pivot.
     for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++){
       const a=roots[i],b=roots[j];if(a.host===b.host||a.key===b.key||a.carrierSeat===b.carrierSeat)continue;
       const parts=[carrier,...aa.flatMap(r=>r.parts),...a.parts,...b.parts],mates=[...aa.flatMap(r=>r.mates),...a.mates,...b.mates];if(!B.audit(parts).complete)continue;
       stats.dualRootCarriers++;addChoice({cover:aa.map(q=>q.i),parts,mates,roots:[a,b]});
     }
   }
 }
 stats.choices=choices.length;return choices;
}
function combine(choices,n,limit=450){
 const by=Array.from({length:n},(_,i)=>choices.filter(q=>q.cover.includes(i)).sort((a,b)=>b.cover.length-a.cover.length||a.parts.length-b.parts.length||key(a.parts).localeCompare(key(b.parts))));const results=[],seen=new Set();let nodes=0,limited=false;
 function go(rows,done,used){if(++nodes>90000||results.length>=limit){limited=true;return;}if(done.size===n){const parts=rows.flatMap(r=>r.parts),roots=rows.flatMap(r=>r.roots),mates=rows.flatMap(r=>r.mates);if(new Set(roots.map(r=>r.host)).size<2)return;const sig=key([parts.map(p=>[p.part,p.position,p.axis,p.along]).sort(),roots.map(x=>x.key).sort()]);if(seen.has(sig))return;seen.add(sig);results.push({parts,roots,mates});return;}
   const i=by.map((_,i)=>i).filter(i=>!done.has(i)).sort((a,b)=>by[a].length-by[b].length)[0];for(const q of by[i]){if(q.cover.some(i=>done.has(i))||q.roots.some(r=>used.has(r.key))||rows.some(r=>r.parts.some(p=>q.parts.some(t=>p.id===t.id))))continue;go(rows.concat(q),new Set([...done,...q.cover]),new Set([...used,...q.roots.map(r=>r.key)]));if(limited)return;}
 }
 if(by.every(a=>a.length))go([],new Set(),new Set());return {results,nodes,limited,perTarget:by.map(a=>a.length)};
}
async function run(job,atlas,mesh,log=()=>{}){
 const parent=job.incumbent,old=C.validateAssembly(parent.placements),parentHash=H.hash(JSON.stringify(parent.placements)),cue=Cue.derive(job);if(!old.ok||atlas.parentHash!==parentHash||atlas.sourceHash!==cue.sourceHash||atlas.modelProduced!==false||atlas.releaseEligible!==false)throw Error('Exact source-only atlas identity required');
 const prep=N.prepare(job.target,job.source),evidence=W.fromIntake(job.source,job.observedWindows,prep),views=I.validateEvidence(prep,evidence),rank=I.sourceRanks(parent,views,mesh),ground=parent.mount.groundPlaneStuds??0,exact=E.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),depth=D.ranker(prep,mesh,ground),retained=FV.create(parent,prep,mesh),clash=Clash.create(mesh),roots=job.base?.placements?.map(p=>p.id).filter(id=>parent.placements.some(p=>p.id===id))??[],beforeSupport=roots.length?Support.graph(parent.placements,roots):null,summary={parentHash,starting:parent.placements.length,ending:parent.placements.length,stats:[],reject:{},ranked:0,...flags},rows=[],no=k=>summary.reject[k]=(summary.reject[k]??0)+1;
 for(const skins of skinPackages(atlas.diagnosticSurfaces)){
   const ids=skins.map(p=>p.id),bare=rank({added:skins,skins:ids,primary:'front'}),primary=G.choosePrimary(bare.rows),stats={skins:skins.map(p=>({part:p.part,position:p.position,axis:p.axis,along:p.along})),symmetricSourceEligible:!!primary,direct:0,carrierPoses:0,nominalFreeCarriers:0,targetCarrierPoses:0,dualRootCarriers:0,choices:0,combined:0,nominal:0,sourceRanked:0,exact:0};summary.stats.push(stats);
   if(!primary){no('mirroredSurfaceSource');continue;}
   const cs=designChoices(parent,old,skins,stats),plans=combine(cs,skins.length);stats.combinationNodes=plans.nodes;stats.combinationLimited=plans.limited;stats.perTarget=plans.perTarget;stats.combined=plans.results.length;
   for(const p of plans.results){const added=[...p.parts,...skins],o={added,skins:ids,roots:p.mates,primary};if(parent.placements.length+added.length>C.LEGACY_GENERATION_MAX){no('capacity');continue;}const n=I.merge(parent,o);if(!n){no('nominalOrExactMates');continue;}
     const validation=C.validateAssembly(n.placements);if(validation.mates.length!==old.mates.length+p.mates.length||!p.mates.every(m=>validation.mates.some(q=>match(m,q)))||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){no('additionalOrMissingMates');continue;}stats.nominal++;
     const colour=rank(o),actualPrimary=G.choosePrimary(colour.rows);if(!actualPrimary){no('supportedColourDepth');continue;}stats.sourceRanked++;
     const exactSource=exact.compare(parent,n);if(!exactSource.eligible||!exactSource.foreground?.eligible||exactSource.foreground.guardedViews!==4||!nominal.compare(parent,n).eligible||!depth.compare(parent,n).eligible||!retained.compare(n).eligible||!clash.screen(parent.placements,n.placements).eligible||!Acc.protectExterior(parent,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(parent).regions,Shape.regionalReview(n).regions)||beforeSupport&&!Support.compare(beforeSupport,Support.graph(n.placements,roots,beforeSupport.targets)).nonRegression){no('sourceOrSupportClash');continue;}stats.exact++;rows.push({n,actualPrimary,match:colour.match,parts:added.length});
   }
 }
 rows.sort((a,b)=>b.match-a.match||a.parts-b.parts);summary.ranked=rows.length;
 for(const r of rows.slice(0,6)){const access=await Access.review({id:'source-selected-native-window-carrier',placements:r.n.placements},log);if(access.report.stats.residualParts!==0||!access.chaptersLdr||access.placementHash!==H.hash(JSON.stringify(r.n.placements))||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){no('provisionalAccess');continue;}
   if(H.hash(JSON.stringify(parent.placements))!==parentHash||!same(r.n.mount,parent.mount)||!same(r.n.featureCues,parent.featureCues))throw Error('Frozen original changed');
   const proof=I.selectedProof(parent,r.n,prep,evidence,mesh,r.actualPrimary);return {candidate:r.n,access,summary:{...summary,ending:r.n.placements.length,...proof},...flags};
 }
 return {candidate:null,access:null,summary:{...summary,reason:'No symmetric, dual-root carrier passed all original source, exact mate, nominal support, clash and provisional access gates.'},...flags};
}
module.exports={run,mirroredSkin,studPinFor,skinPackages,combine,designChoices};

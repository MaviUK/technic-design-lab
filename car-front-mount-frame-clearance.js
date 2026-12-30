/* Native static-frame replacement with exact retained 3D seat equivalence.
 * This is a bounded nominal and source-surface research gate. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','cad-frame-replacement-clash'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicFrameReplacementClash]));if(local)module.exports=api;else root.TechnicFrontMountFrameClearance=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Clash){'use strict';
const E=1e-7,eq=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<E),axis=(a,b)=>Math.abs(a.reduce((s,x,i)=>s+x*b[i],0))>1-E,key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),raw=(id,part,position,along=[1,0,0],axis=[0,1,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),pin=(id,position)=>raw(id,'2780',position),pointKey=p=>p.center.join('/')+'|'+p.axis.map(Math.abs).join('/');

/* Search short, staggered native beam courses around obstructed 5L cross-
 * bridges. Every proposed path has exact adjacent pin seats, preserves the
 * original three rail geometry and stays outside the central axle corridor.
 * Final whole-assembly and pinned source checks are still performed below. */
function staggeredCourses(frame,base,requiredKeys,fixed,stationary,inner,outer,sign){
 const [fx,y]=frame.position,r=frame.id+'-clear-',stock=[[2,'43857'],[3,'32523'],[5,'32316']],norm=[0,1,0],samePt=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<E),dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[2]-b[2]),mid=(a,b)=>a.map((x,i)=>(x+b[i])/2),shift=(p,v,n)=>p.map((x,i)=>x+n*v[i]),boxHit=(a,b)=>a.min.every((x,i)=>Math.min(a.max[i],b.max[i])-Math.max(x,b.min[i])>E);
 const nearBox={min:[fx-5,y-3,Math.min(inner,outer)-2],max:[fx+5,y+3,Math.max(inner,outer)+2]},nearCell=c=>boxHit(c.box,nearBox);
 const placed=base.map(C.place),fixedCells=fixed.flatMap(q=>q.cells.filter(nearCell)),baseCells=placed.flatMap(q=>q.cells),common=fixedCells.concat(baseCells),existingRods=stationary.map(C.place).filter(p=>p.rod&&boxHit(p.rod.box,nearBox)).map(p=>p.rod);
 const free=p=>p.type==='round'&&Math.abs(p.axis[1])===1&&Math.abs(p.depth-1)<E&&!requiredKeys.has(pointKey(p));
 const stats={baseCollision:false,sides:[],pairs:0,collisionPairs:0};
 if(baseCells.some((c,i)=>fixedCells.some(x=>C.cellOverlap(c,x)))||placed.some((a,i)=>placed.slice(0,i).some(b=>a.cells.some(c=>b.cells.some(d=>C.cellOverlap(c,d)))))){stats.baseCollision=true;return {rows:[],stats};}
 const relative=p=>[p[0]-fx,p[1]-y,sign*(p[2]-inner)],portSig=p=>relative(p.center).join('/'),poseSig=p=>[p.part,relative(p.position),[p.along[0],p.along[1],sign*p.along[2]]].join('|'),order=(a,b)=>a.added.length-b.added.length||a.signature.localeCompare(b.signature);
 function pinClear(raw,a,b,cells,rods){
   const q=C.place(raw).rod;if(rods.some(x=>boxHit(q.box,x.box)))return false;
   const touched=new Set();for(const c of cells){if(!C.cellOverlap(c,{box:q.box}))continue;if(!c.port||c.port.id!==a.id&&c.port.id!==b.id)return false;touched.add(c.port.id);}
   return touched.size===2&&touched.has(a.id)&&touched.has(b.id);
 }
 function sidePaths(side,idx){
   const lab=side<0?'a':'b',targets=placed[idx].ports.filter(free),roots=placed[0].ports.filter(p=>free(p)&&side*(p.center[0]-fx)>=1),targetMap=new Map(targets.map(p=>[p.center[0]+'/'+p.center[2],p])),statsSide={side,roots:roots.length,targets:targets.length,beamTrials:0,freeBeams:0,pinSeats:0,completions:0,states:[],retained:0};
   stats.sides.push(statsSide);if(!targets.length||!roots.length)return [];
   const within=c=>c.box.min[1]>=y-2.5-E&&c.box.max[1]<=y+2.5+E&&c.box.min[2]>=nearBox.min[2]+.5-E&&c.box.max[2]<=nearBox.max[2]-.5+E&&(side<0?c.box.max[0]<=fx-.5+E&&c.box.min[0]>=fx-4.5-E:c.box.min[0]>=fx+.5-E&&c.box.max[0]<=fx+4.5+E);
   let states=roots.map(root=>({root,tip:root,added:[],solids:[],rods:[],used:new Set([root.id]),poses:[]}));
   const done=new Map();
   for(let depth=0;depth<4;depth++){
     const next=[],seen=new Set();
     for(const st of states)for(const dy of [-1,1])for(const along of [[1,0,0],[0,0,sign]])for(const [len,part] of stock)for(let offset=0;offset<len;offset++){
       const pos=shift(shift(st.tip.center,norm,dy),along,-offset),bar=raw(r+'relay-'+lab+'-bar-'+depth,part,pos,along),sig=poseSig(bar);
       if(st.poses.includes(sig))continue;statsSide.beamTrials++;
       const q=C.place(bar);if(!q.cells.every(within)||q.cells.some(c=>common.some(d=>C.cellOverlap(c,d))||st.solids.some(d=>C.cellOverlap(c,d))||existingRods.concat(st.rods).some(a=>boxHit(c.box,a.box))))continue;statsSide.freeBeams++;
       const seat=q.ports[offset];if(!seat||!samePt(seat.center,shift(st.tip.center,norm,dy)))continue;
       const p=pin(r+'relay-'+lab+'-pin-'+depth,mid(st.tip.center,seat.center)),cells=common.concat(st.solids,q.cells),rods=existingRods.concat(st.rods);
       if(!pinClear(p,st.tip,seat,cells,rods))continue;statsSide.pinSeats++;
       const added=st.added.concat(bar,p),solid=st.solids.concat(q.cells),shaft=st.rods.concat(C.place(p).rod),used=new Set(st.used);used.add(seat.id);const poses=st.poses.concat(sig);
       for(const tip of q.ports){
         if(used.has(tip.id)||!free(tip))continue;
         const t=targetMap.get(tip.center[0]+'/'+tip.center[2]);
         if(t&&Math.abs(t.center[1]-tip.center[1])===1){
           const end=pin(r+'relay-'+lab+'-end',mid(tip.center,t.center)),allRods=existingRods.concat(shaft);
           if(pinClear(end,tip,t,cells,allRods)){
             const signature=[portSig(st.root),poses,portSig(t)].join('>'),route={signature,added:added.concat(end),solids:solid,rods:shaft.concat(C.place(end).rod),rootId:st.root.id,targetId:t.id,root:st.root.center,target:t.center};
             if(!done.has(signature)){done.set(signature,route);statsSide.completions++;}
           }
         }
         if(depth<3){const k=[portSig(st.root),poses,portSig(tip)].join('>');if(seen.has(k))continue;seen.add(k);next.push({root:st.root,tip,added,solids:solid,rods:shaft,used:new Set([...used,tip.id]),poses});}
       }
     }
     // Keep diverse distinct tips and root choices rather than flooding one
     // position. All rankings use original fixed geometry only.
     const bins=new Map();for(const st of next){const k=portSig(st.root)+'|'+portSig(st.tip),a=bins.get(k)??[];a.push(st);bins.set(k,a);}
     const lists=[...bins.values()].sort((a,b)=>Math.min(...targets.map(t=>dist(a[0].tip.center,t.center)))-Math.min(...targets.map(t=>dist(b[0].tip.center,t.center)))||portSig(a[0].tip).localeCompare(portSig(b[0].tip)));
     states=[];for(let i=0;states.length<350&&lists.some(a=>a.length>i);i++)for(const a of lists)if(a[i]&&states.length<350)states.push(a[i]);statsSide.states.push(states.length);
     if(!states.length||done.size>=80)break;
   }
   const choices=[...done.values()].sort(order),groups=new Map();for(const q of choices){const k=q.rootId+'|'+q.targetId,l=groups.get(k)??[];l.push(q);groups.set(k,l);}
   const lists=[...groups.values()].sort((a,b)=>order(a[0],b[0])),out=[];for(let i=0;out.length<80&&lists.some(a=>a.length>i);i++)for(const a of lists)if(a[i]&&out.length<80)out.push(a[i]);statsSide.retained=out.length;return out;
 }
 const left=sidePaths(-1,1),right=sidePaths(1,2),pairs=[];stats.singleRelayCandidates=0;
 for(const a of left)for(const b of right){
   stats.pairs++;
   if(Math.abs(a.root[0]-fx)===1&&Math.abs(b.root[0]-fx)===1||a.rootId===b.rootId||a.targetId===b.targetId||a.solids.some(x=>b.solids.some(y=>C.cellOverlap(x,y)))||a.rods.some(x=>b.rods.some(y=>boxHit(x.box,y.box)))||a.solids.some(c=>b.rods.some(q=>boxHit(c.box,q.box)))||b.solids.some(c=>a.rods.some(q=>boxHit(c.box,q.box)))){stats.collisionPairs++;continue;}
   pairs.push({settings:['staggered-native-beam-relay',a.signature,b.signature],additions:base.concat(a.added,b.added)});
 }
 // A blocked outer half may already be positively pinned into the retained
 // original stationary assembly at two separated seats. Preserve those
 // exact seats; do not invent a new bridge through occupied material.
 // This option still requires a connected whole assembly, all original
 // mates and full downstream retained-support path comparison.
 if(!pairs.length)for(const [routes,other,side] of [[left,2,-1],[right,1,1]]){
   const occupied=placed[other].ports.filter(p=>requiredKeys.has(pointKey(p)));
   if(occupied.length<2||!occupied.some(a=>occupied.some(b=>dist(a.center,b.center)>=2)))continue;
   for(const q of routes){pairs.push({settings:['staggered-native-anchored-single-relay',side,q.signature],additions:base.concat(q.added)});stats.singleRelayCandidates++;}
 }
 pairs.sort((a,b)=>a.additions.length-b.additions.length||JSON.stringify(a.settings).localeCompare(JSON.stringify(b.settings)));
 return {rows:pairs.slice(0,120),stats};
}

/*
 * Recover an isolated original end-seat beam through a native round pin →
 * perpendicular 6536 connector → short keyed axle → adjacent main frame
 * bearing. This is only considered when the normal split-frame option
 * disconnects retained source attachments; no existing placement is moved.
 * The final nominal, exact source, motion, support and build gates decide.
 */
function endSeatRelayOptions(frame,rows,validation,main,additions){
 const [fx,y,cz]=frame.position,sg=Math.sign(cz),prefix=frame.id+'-clear-',by=new Map(rows.map(p=>[p.id,C.place(p)])),mainIds=new Set(main),components=new Map(validation.components.flatMap((ids,i)=>ids.map(id=>[id,i]))),used=new Set(validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),free=p=>p.type==='round'&&p.depth===1&&!used.has(p.id),all=new Map(),out=[],diag={roots:[],targets:0,trials:0,valid:0};
 const push=(m,k,p)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(p);};
 for(const p of by.values())for(const q of p.ports)if(q.type==='round'&&q.depth===1)push(all,pointKey(q),q);
 const targets=new Set(additions.filter(p=>p.id.startsWith(prefix)&&mainIds.has(p.id)).map(p=>p.id));
 const unique=q=>all.get(pointKey(q))?.length===1;
 const roots=additions.filter(p=>p.id.startsWith(prefix+'end-')&&!mainIds.has(p.id)).flatMap(p=>by.get(p.id).ports.filter(q=>free(q)&&unique(q)&&Math.abs(q.axis[0])===1));
 diag.roots=roots.map(q=>({owner:q.owner,port:q.index,center:q.center,axis:q.axis,component:components.get(q.owner)}));
 diag.targets=[...targets].flatMap(id=>by.get(id).ports.filter(q=>free(q)&&unique(q)&&Math.abs(q.axis[1])===1)).length;
 // Test all signed axial and transverse placements around the exact unused
 // native round hole. The adjacent vertical bearing must belong to the
 // connected replacement frame, not arbitrary bodywork.
 for(const root of roots)for(const dx of [-1,1])for(const dz of [-1,1]){
   const r=root.center,round=[r[0]+dx,r[1],r[2]],along=[0,0,dz],normal=[dx,0,0],origin=[round[0],round[1],round[2]-dz];
   if(Math.abs(origin[0]-fx)<.5||Math.abs(origin[0]-fx)>4||Math.abs(origin[1]-y)>1||Math.abs(origin[2]-cz)>3||Math.sign(origin[2])!==sg)continue;
   const id=prefix+'end-relay-'+root.owner.slice(prefix.length)+'-'+root.index+'-'+dx+'-'+dz,turn=raw(id+'-turn','6536',origin,along,normal),placed=C.place(turn),roundPort=placed.ports.find(p=>p.type==='round'),crossPort=placed.ports.find(p=>p.type==='cross');
   if(!roundPort||!crossPort||!eq(roundPort.center,round)||!axis(roundPort.axis,root.axis)||Math.abs(crossPort.axis[1])!==1||crossPort.depth!==1)continue;
   for(const dy of [-1,1]){
     const cc=crossPort.center,centre=[cc[0],cc[1]+dy,cc[2]],ports=all.get(pointKey({center:centre,axis:[0,1,0]}))??[],host=ports.length===1?ports[0]:null;
     if(!host||!targets.has(host.owner)||!free(host))continue;
     diag.trials++;
     const pinId=id+'-pin',keyId=id+'-key-'+dy,pinRow=raw(pinId,'2780',[r[0]+dx/2,r[1],r[2]],[0,1,0],normal),keyRow=raw(keyId,'32062',[cc[0],cc[1]+dy/2,cc[2]],[1,0,0],[0,1,0]),added=[turn,pinRow,keyRow];
     if(rows.length+added.length>C.MAX)continue;
     const v=C.validateAssembly(rows.concat(added)),keys=new Set(v.mates.map(key)),pinMates=v.mates.filter(m=>m.shaft===pinId),keyMates=v.mates.filter(m=>m.shaft===keyId);
     const exact=(list,port,type)=>list.some(m=>m.type===type&&m.host===port.owner&&m.port===port.index);
     if(v.issues.some(x=>x.code!=='DISCONNECTED')||v.components.length!==validation.components.length-1||!validation.mates.every(m=>keys.has(key(m)))||v.mates.length!==validation.mates.length+4||pinMates.length!==2||keyMates.length!==2||!exact(pinMates,root,'pin-joint')||!exact(pinMates,roundPort,'pin-joint')||!exact(keyMates,crossPort,'keyed')||!exact(keyMates,host,'free-rotation'))continue;
     diag.valid++;
     const signature=[root.center[0]-fx,root.center[1]-y,sg*(root.center[2]-cz),dx,dz*sg,dy,host.center[0]-fx,host.center[1]-y,sg*(host.center[2]-cz)].map(n=>n===0?0:n);
     out.push({signature,added,expected:{pin:pinId,key:keyId,turn:turn.id,root:{host:root.owner,port:root.index},roundPort:roundPort.index,crossPort:crossPort.index,target:{host:host.owner,port:host.index}}});
   }
 }
 out.sort((a,b)=>JSON.stringify(a.signature).localeCompare(JSON.stringify(b.signature))||a.expected.pin.localeCompare(b.expected.pin));
 return {rows:out.slice(0,24),diag};
}

function replace(retained,front,meshes){
 const old=C.validateAssembly(retained),ids=front.map(q=>'mount-frame-'+q.id),frames=ids.map(id=>retained.find(p=>p.id===id)),diag={frames:[],attempted:0,nominal:0,sourceClean:0,rejected:{},sourceBlockers:[],nominalBlockers:[]};
 const reject=k=>diag.rejected[k]=(diag.rejected[k]??0)+1;if(!old.ok||frames.some(p=>p?.part!=='64179')||frames.length!==2)return {options:[],diag,reason:'Expected two paired native 5x7 frames.'};
 const stationary=retained.filter(p=>!ids.includes(p.id)),by=new Map(retained.map(p=>[p.id,C.place(p)])),wanted=old.mates.filter(m=>ids.includes(m.host)).map(m=>({mate:m,port:by.get(m.host).ports[m.port]})),kept=old.mates.filter(m=>!ids.includes(m.host)&&!ids.includes(m.shaft));
 if(old.mates.some(m=>ids.includes(m.shaft)))return {options:[],diag,reason:'Unsupported retained frame-as-shaft interface.'};
 const fixed=stationary.filter(p=>!C.place(p).rod).map(C.place),screen=Clash.create(meshes),match=(a,b)=>a.type===b.type&&Math.abs(a.depth-b.depth)<E&&eq(a.center,b.center)&&axis(a.axis,b.axis), templates=[];
 for(const frame of frames){
   const p=by.get(frame.id),[fx,y,cz]=frame.position,sign=Math.sign(cz),outer=sign*Math.max(...p.ports.map(q=>Math.abs(q.center[2]))),inner=sign*Math.min(...p.ports.map(q=>Math.abs(q.center[2]))),required=wanted.filter(q=>q.mate.host===frame.id);
   if(Math.abs(outer-inner)!==4||p.ports.some(q=>q.center[1]!==y)){return {options:[],diag,reason:'Unexpected source frame plane.'};}
   const r=frame.id+'-clear-',long=raw(r+'inner','32524',[fx-3,y,inner]),left=raw(r+'outer-a','32523',[fx-3,y,outer]),right=raw(r+'outer-b','32523',[fx+1,y,outer]),base=[long,left,right],extra=[];
   // Optional original short-edge retained X-axis seats have their own
   // narrow three-hole beam; no replacement beam crosses the wheel axle gap.
   for(const offset of [-3,3]){
     const req=required.filter(q=>q.port.center[0]===fx+offset&&Math.abs(q.port.axis[0])===1);
     if(req.length)extra.push(raw(r+'end-'+offset,'32523',[fx+offset,y,inner+sign],[0,0,sign],[1,0,0]));
   }
   const beams=base.concat(extra),placed=beams.map(C.place),miss=required.filter(s=>!placed.some(h=>h.ports.some(q=>match(q,s.port))));
   diag.frames.push({id:frame.id,position:frame.position,inner,outer,required:required.map(s=>({shaft:s.mate.shaft,port:s.port.center,axis:s.port.axis})),missing:miss.map(s=>({shaft:s.mate.shaft,center:s.port.center,axis:s.port.axis}))});
   if(miss.length)return {options:[],diag,reason:'No stock outer split/inner rail preserves all fixed contact directions.'};
   const requiredKeys=new Set(required.map(s=>pointKey(s.port))),rows=[];
   // A pair of transversely spanning beams in adjacent layers links both
   // outer halves to the continuous inner rail with independent pin paths.
   for(const xa of [-3,-2,-1])for(const xb of [1,2,3])for(const da of [-1,1])for(const db of [-1,1]){
     const additions=beams.slice();let ok=true;
     for(const [i,x,dy] of [[0,xa,da],[1,xb,db]]){
       const px=fx+x,cross=raw(r+'bridge-'+i,'32316',[px,y+dy,inner],[0,0,sign]);additions.push(cross);
       for(const [j,z] of [inner,outer].entries()){
         const k=pointKey({center:[px,y,z],axis:[0,1,0]});if(requiredKeys.has(k)){ok=false;break;}
         additions.push(pin(r+'bridge-pin-'+i+'-'+j,[px,y+dy/2,z]));
       }
       if(!ok)break;
     }
     if(!ok)continue;
     const solids=additions.filter(p=>!C.place(p).rod).map(C.place);
     if(solids.some((q,i)=>[...fixed,...solids.slice(0,i)].some(a=>q.cells.some(c=>a.cells.some(b=>C.cellOverlap(c,b))))))continue;
     rows.push({settings:[xa,xb,da,db],additions});
   }
   // Where one retained side pin is exact and a full bridge would hit an
   // original bonnet support, take that support as a separate relay root.
   // All original body/rail pins remain. The side pin's orthogonal seat is
   // connected by the existing native 6536 round/key connector and a 2L
   // keyed axle to the opposite bridge. No strength or retention claim.
   const side=required.filter(s=>Math.abs(s.port.axis[0])===1);
   if(side.length===1&&Math.abs(side[0].port.center[0]-fx)===3&&side[0].port.center[2]===inner+sign&&required.every(s=>Math.abs(s.port.axis[1])===1||s===side[0])){
     const dx=Math.sign(side[0].port.center[0]-fx),leftX=fx-2*dx,rightX=fx+2*dx,relayZ=outer-sign,rootPorts=stationary.flatMap(p=>C.place(p).ports).filter(p=>p.type==='round'&&Math.abs(p.axis[1])===1&&p.depth===1&&eq(p.center,[leftX,y+1,relayZ])&&!old.mates.some(m=>m.host===p.owner&&m.port===p.index));
     if(rootPorts.length===1){
       const b=(id,part,x,yy,z)=>raw(r+id,part,[x,yy,z],[0,0,sign]),additions=base.slice();
       additions.push(b('bridge-1','32316',rightX,y+1,inner),pin(r+'bridge-pin-1-0',[rightX,y+.5,inner]),pin(r+'bridge-pin-1-1',[rightX,y+.5,outer]),b('left-relay','32523',leftX,y,inner+sign),b('left-bridge','32523',leftX,y+1,inner));
       for(let k=0;k<=3;k++)additions.push(pin(r+'left-pin-'+k,[leftX,y+.5,inner+k*sign]));
       additions.push(raw(r+'side-seat','43857',[fx+3*dx,y,inner+sign],[0,0,sign],[dx,0,0]),raw(r+'side-turn','6536',[rightX,y,inner+sign],[0,0,sign],[dx,0,0]),raw(r+'side-pin','2780',[fx+2.5*dx,y,inner+2*sign],[0,1,0],[dx,0,0]),raw(r+'side-key','32062',[rightX,y+.5,inner+sign],[1,0,0],[0,1,0]));
       const solids=additions.filter(p=>!C.place(p).rod).map(C.place);
       if(!solids.some((q,i)=>[...fixed,...solids.slice(0,i)].some(a=>q.cells.some(c=>a.cells.some(b=>C.cellOverlap(c,b)))))){
         // Restore a braced end course where the native frame's former
         // front edge was omitted. It is a genuine two-root offset bridge,
         // not silhouette-only filler. Two pins link the overlapping 3L
         // courses, and separate pins seat in the inner rail and original
         // bonnet body root. Keep the steering axle's central gap empty.
         const ex=fx-3*dx,rootZ=outer-sign,free=stationary.flatMap(p=>C.place(p).ports).filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[1])===1&&eq(q.center,[ex,y+1,rootZ])&&!old.mates.some(m=>m.host===q.owner&&m.port===q.index));
         if(free.length===1){const plus=additions.concat([b('end-upper-bridge','32523',ex,y+1,inner),b('end-lower-bridge','32523',ex,y,inner+sign),pin(r+'end-brace-inner-pin',[ex,y+.5,inner]),pin(r+'end-brace-overlap-a',[ex,y+.5,inner+sign]),pin(r+'end-brace-overlap-b',[ex,y+.5,inner+2*sign]),pin(r+'end-brace-root-pin',[ex,y+.5,rootZ])]),ps=plus.filter(p=>!C.place(p).rod).map(C.place);if(!ps.some((q,i)=>[...fixed,...ps.slice(0,i)].some(a=>q.cells.some(c=>a.cells.some(b=>C.cellOverlap(c,b))))))rows.push({settings:['side-seat-relay-end-brace',dx],additions:plus});}
         rows.push({settings:['side-seat-relay',dx],additions});
       }
     }
   }
   // Full-body end detailing occupies both front-edge X seats. Preserve
   // every original side pin. Relay the remaining third seat through a
   // perpendicular round/key connector to a separate upper bonnet root.
   // The opposite end retains its separate bridge and round/key seat.
   if(side.length===3&&required.length===7)for(const dx of [-1,1]){
     const lx=fx-2*dx,rx=fx+2*dx,le=fx-3*dx,re=fx+3*dx,iz=inner+sign,mz=inner+2*sign,oz=outer-sign;
     if(![[le,iz],[le,mz],[re,iz]].every(([x,z])=>side.some(q=>eq(q.port.center,[x,y,z]))))continue;
     const free=(pos)=>stationary.flatMap(p=>C.place(p).ports).filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[1])===1&&eq(q.center,pos)&&!old.mates.some(m=>m.host===q.owner&&m.port===q.index));
     if(free([lx,y+1,oz]).length!==1||free([lx,y-1,outer]).length!==1)continue;
     const b=(id,part,x,yy,z)=>raw(r+id,part,[x,yy,z],[0,0,sign]),additions=base.concat([
       b('bridge-1','32316',rx,y+1,inner),pin(r+'bridge-pin-1-0',[rx,y+.5,inner]),pin(r+'bridge-pin-1-1',[rx,y+.5,outer]),
       raw(r+'right-side-seat','43857',[re,y,iz],[0,0,sign],[dx,0,0]),raw(r+'right-side-turn','6536',[rx,y,iz],[0,0,sign],[dx,0,0]),raw(r+'right-side-pin','2780',[fx+2.5*dx,y,mz],[0,1,0],[dx,0,0]),raw(r+'right-side-key','32062',[rx,y+.5,iz],[1,0,0],[0,1,0]),
       raw(r+'left-side-seat','32523',[le,y,iz],[0,0,sign],[-dx,0,0]),raw(r+'left-side-turn','6536',[lx,y,mz],[0,0,sign],[-dx,0,0]),raw(r+'left-side-pin','2780',[fx-2.5*dx,y,oz],[0,1,0],[-dx,0,0]),raw(r+'left-side-key','32062',[lx,y+.5,mz],[1,0,0],[0,1,0]),b('left-key-bridge','32523',lx,y+1,inner),pin(r+'left-root-pin',[lx,y+.5,inner]),
       b('left-over-bridge','32523',lx,y+2,iz),pin(r+'left-over-pin',[lx,y+1.5,iz]),pin(r+'left-bonnet-root',[lx,y+1.5,oz]),pin(r+'left-chassis-root',[lx,y-.5,outer])]);
     const solids=additions.filter(p=>!C.place(p).rod).map(C.place);
     if(!solids.some((q,i)=>[...fixed,...solids.slice(0,i)].some(a=>q.cells.some(c=>a.cells.some(b=>C.cellOverlap(c,b))))))rows.push({settings:['full-double-side-seat-relay',dx],additions});
   }
   if(!rows.length){const relay=staggeredCourses(frame,beams,requiredKeys,fixed,stationary,inner,outer,sign);diag.frames.at(-1).staggered=relay.stats;rows.push(...relay.rows);}
   templates.push(rows);diag.frames.at(-1).variants=rows.length;
 }
 const options=[],disconnected=[];
 function check(additions,settings,relayExpectations=[]){
   diag.attempted++;const raw=stationary.concat(additions),v=C.validateAssembly(raw);
   if(!v.ok||v.components.length!==1){reject(v.issues[0]?.code??'disconnected');if(diag.nominalBlockers.length<4)diag.nominalBlockers.push(v.issues.slice(0,4));
     if(!relayExpectations.length&&disconnected.length<12&&v.components.length===3&&v.issues.length===1&&v.issues[0].code==='DISCONNECTED')disconnected.push({additions,settings,raw,v});return;
   }
   const placed=new Map(additions.map(p=>[p.id,C.place(p)])),actual=new Set(v.mates.map(key));
   if(!kept.every(m=>actual.has(key(m)))||!wanted.every(s=>v.mates.some(m=>m.shaft===s.mate.shaft&&m.type===s.mate.type&&placed.get(m.host)?.ports[m.port]&&match(placed.get(m.host).ports[m.port],s.port)))){reject('original exact retained seat');return;}
   const bridgePins=additions.filter(p=>p.part==='2780').map(p=>p.id),sideKeys=additions.filter(p=>p.part==='32062').map(p=>p.id),expectedKeys=new Map(relayExpectations.map(q=>[q.key,q]));
   const mate=(m,type,host,port)=>m.some(q=>q.type===type&&q.host===host&&q.port===port);
   if(bridgePins.some(id=>v.mates.filter(m=>m.shaft===id&&m.type==='pin-joint').length!==2)||relayExpectations.some(q=>{const m=v.mates.filter(p=>p.shaft===q.pin);return m.length!==2||!mate(m,'pin-joint',q.root.host,q.root.port)||!mate(m,'pin-joint',q.turn,q.roundPort);})||sideKeys.some(id=>{const m=v.mates.filter(q=>q.shaft===id),q=expectedKeys.get(id);return q?m.length!==2||!mate(m,'keyed',q.turn,q.crossPort)||!mate(m,'free-rotation',q.target.host,q.target.port):m.length!==2||!m.some(q=>q.type==='keyed'&&q.host.endsWith('side-turn'))||!m.some(q=>q.type==='free-rotation'&&(q.host.endsWith('bridge-1')||q.host.endsWith('left-key-bridge')));})||v.mates.length!==kept.length+wanted.length+2*(bridgePins.length+sideKeys.length)){reject('unexpected nominal contact');return;}
   if(!B.audit(raw).complete||!B.verifyRoundTrip(raw).unchanged){reject('native geometry');return;}diag.nominal++;
   const source=screen.screen(raw,additions.map(p=>p.id));if(!source.eligible){reject('positive source intersection');if(diag.sourceBlockers.length<5)diag.sourceBlockers.push(source.nonMatingPositiveSurfaceIntersections.slice(0,6));return;}
   diag.sourceClean++;options.push({placements:raw,validation:v,removed:ids,additions,settings,source});
 }
 for(const a of templates[0])for(const b of templates[1]){
   if(JSON.stringify(a.settings)!==JSON.stringify(b.settings))continue;
   check(a.additions.concat(b.additions),a.settings);
 }
 // Do not change the ordinary connected result. Where an exact frame-seat
 // layout disconnects two retained mirrored end assemblies, pair independently
 // verified opposite-side stock relays. Both must connect to the existing
 // single largest stationary group; no retained placements or mates are removed.
 if(!options.length&&disconnected.length){
   diag.endSeatRelays=[];
   for(const {raw,v,additions,settings} of disconnected){
     const main=v.components.slice().sort((a,b)=>b.length-a.length)[0],a=endSeatRelayOptions(frames[0],raw,v,main,additions),b=endSeatRelayOptions(frames[1],raw,v,main,additions),detail={settings,components:v.components.map(x=>x.length),sides:[a.diag,b.diag],pairs:0};diag.endSeatRelays.push(detail);
     const component=id=>v.components.findIndex(q=>q.includes(id));
     for(const l of a.rows)for(const r of b.rows){
       if(detail.pairs>=32||JSON.stringify(l.signature)!==JSON.stringify(r.signature)||component(l.expected.root.host)===component(r.expected.root.host))continue;
       detail.pairs++;
       check(additions.concat(l.added,r.added),['staggered-native-end-seat-relay',settings,l.signature],[l.expected,r.expected]);
     }
   }
 }
 return {options,diag,reason:options.length?null:'No connected source-safe split course preserved the original frame ports.'};
}
return Object.freeze({replace,staggeredCourses,endSeatRelayOptions});
});

/* Original blocked-core frame interface release using only pinned native
 * stock segments. All exact original shaft centres, mates, exterior and
 * provisional access are rechecked before any model is returned. */
'use strict';
const [C,B,Native,N,Exact,FR,FV,Sweep,Acc,Skin,Shape,Clash,Support,Access,H,Steer]=['connections','cad-bridge','cad-native-parts','car-nine-view-evaluation','car-exact-source-evaluator','car-fascia-replacement','car-fascia-visibility','car-source-role-visibility-sweep','car-accuracy','car-exterior-skin','car-shape-review','cad-graft-source-clash','car-nominal-support-paths','car-candidate-access','car-access-sha256','car-registered-front-steering'].map(n=>require('./'+n));
const PlateLoops=require('./car-critical-plate-support-loops');
const flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=a=>H.hash(JSON.stringify(a)),eps=1e-7,eq=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<eps),abs=a=>a.map(Math.abs),mirror=a=>[a[0],a[1],-a[2]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,axis=[[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]],key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),gated=x=>x?.eligible&&x.guardedViews===4&&x.foreground?.eligible&&x.foreground.guardedViews===4,stock=['43857','32523','32316','32524','40490','32525','41239','32278','60483','6536','32526'].filter(id=>Native.parts[id]),raw=(id,part,position,axis,along,colour_key='unspecified')=>({id,part,position,axis,along,colour_key});
const inside=(cell,boxes)=>boxes.some(f=>cell.box.min.every((v,i)=>v>=f.box.min[i]-eps&&cell.box.max[i]<=f.box.max[i]+eps));
const matching=(a,b)=>eq(a.center,b.center)&&eq(abs(a.axis),abs(b.axis))&&a.type===b.type&&Math.abs(a.depth-b.depth)<eps;
function blockedFrames(job,prior,v){
 const o=job.incumbent,base=job.base.placements,ids=new Set(prior.report.blockedCore.flatMap(x=>x.partIds??[])),protectedIds=new Set([...base.map(p=>p.id),...Object.keys({...o.featureBodywork?.appearance,...o.fascia?.appearance,...o.cabinGlazing?.appearance,...o.endGlazing?.appearance,...o.shellBodywork?.appearance,...o.regionalBodywork?.appearance})]),frames=o.placements.filter(p=>ids.has(p.id)&&!protectedIds.has(p.id)&&C.place(p).def.kind==='frame'&&o.upperBodywork?.appearance?.[p.id]==='support'&&Math.abs(p.position[2])>eps&&eq(abs(p.axis),[0,0,1])&&eq(abs(p.along),[1,0,0]));
 return frames.filter(p=>p.position[2]<0).flatMap(p=>{const q=frames.filter(q=>q.part===p.part&&eq(mirror(p.position),q.position)&&eq(abs(p.axis),abs(q.axis))&&eq(abs(p.along),abs(q.along)));return q.length===1?[[p,q[0]]]:[];});
}
function required(frame,v){const fp=C.place(frame),rows=v.mates.filter(m=>m.host===frame.id);if(!rows.length||v.mates.some(m=>m.shaft===frame.id)||rows.some(m=>!Number.isInteger(m.port)||!fp.ports[m.port]||!['pin-joint','stud-pin-joint','keyed','free-rotation'].includes(m.type)))return [];
 return rows.map(m=>({mate:m,port:fp.ports[m.port]}));}
function options(frame,other,req,otherReq,kept){
 const cells=C.place(frame).cells,rightCells=C.place(other).cells,hostCells=kept.map(C.place).filter(p=>!p.rod&&p.def.kind!=='ldraw').flatMap(p=>p.cells),sets=[],seen=new Set(),diag={poses:0,withinOriginalRim:0,mirrored:0,options:0,covered:[],nodes:0,budgetLimited:false,recipes:0};
 const valid=(q,frameCells)=>q.cells.every(c=>inside(c,frameCells))&&!q.cells.some(c=>hostCells.some(d=>C.cellOverlap(c,d))),ports=(piece,targets)=>targets.flatMap((t,i)=>piece.ports.some(p=>matching(p,t.port))?[i]:[]);
 for(const part of stock)for(const along of axis)for(const a of axis){if(dot(a,along)!==0)continue;let t;try{t=C.place(raw('template',part,[0,0,0],a,along));}catch{continue;}
  for(const r of req)for(const p of t.ports){if(p.type!==r.port.type||!eq(abs(p.axis),abs(r.port.axis))||Math.abs(p.depth-r.port.depth)>eps)continue;const pos=r.port.center.map((x,i)=>round(x-p.center[i])),sig=JSON.stringify([part,pos,a,along]);if(seen.has(sig))continue;seen.add(sig);diag.poses++;
   const id=frame.id+'-access-segment-'+diag.poses,q=raw(id,part,pos,a,along,frame.colour_key),r0=raw(other.id+'-access-segment-'+diag.poses,part,mirror(pos),mirror(a),mirror(along),other.colour_key);let l,rgt;try{l=C.place(q);rgt=C.place(r0);}catch{continue;}
   if(!valid(l,cells))continue;diag.withinOriginalRim++;if(!valid(rgt,rightCells))continue;
   const cover=ports(l,req),coverRight=ports(rgt,otherReq);if(!cover.length||cover.length!==coverRight.length||!cover.every(i=>coverRight.some(k=>eq(mirror(req[i].port.center),otherReq[k].port.center)&&eq(abs(req[i].port.axis),abs(otherReq[k].port.axis))&&req[i].mate.type===otherReq[k].mate.type)))continue;diag.mirrored++;
   const canon=JSON.stringify([part,l.cells.map(x=>[x.box.min,x.box.max]).sort(),l.ports.map(x=>[x.center,abs(x.axis),x.type]).sort()]);if(sets.some(x=>x.canon===canon))continue;
   sets.push({q,r:r0,l,rgt,cover,coverRight,canon,size:l.cells.length});
  }
 }
 diag.options=sets.length;diag.covered=req.map((t,i)=>({shaft:t.mate.shaft,center:t.port.center,axis:t.port.axis,choices:sets.filter(x=>x.cover.includes(i)).length}));
 const by=req.map((_,i)=>sets.filter(x=>x.cover.includes(i)).sort((a,b)=>b.cover.length-a.cover.length||a.size-b.size||a.canon.localeCompare(b.canon)).slice(0,90)),recipes=[],seenRecipes=new Set();
 function search(chosen,done,doneR){
   if(++diag.nodes>150000){diag.budgetLimited=true;return;}if(done.size===req.length&&doneR.size===otherReq.length){const k=chosen.map(x=>x.canon).sort().join('|');if(!seenRecipes.has(k)){seenRecipes.add(k);recipes.push({pieces:chosen.slice(),size:chosen.reduce((n,x)=>n+x.size,0)});}return;}
   if(chosen.length>=10||recipes.length>=1200)return;
   const open=req.map((_,i)=>i).filter(i=>!done.has(i));const i=open.sort((a,b)=>by[a].length-by[b].length)[0];
   for(const p of by[i]){if(p.cover.some(k=>done.has(k))||p.coverRight.some(k=>doneR.has(k))||chosen.some(c=>p.l.cells.some(x=>c.l.cells.some(y=>C.cellOverlap(x,y)))||p.rgt.cells.some(x=>c.rgt.cells.some(y=>C.cellOverlap(x,y)))))continue;
    search(chosen.concat(p),new Set([...done,...p.cover]),new Set([...doneR,...p.coverRight]));if(diag.budgetLimited||recipes.length>=1200)return;
   }
 }
 if(by.every(a=>a.length))search([],new Set(),new Set());diag.recipes=recipes.length;
 // Prioritize open access then alternate longer native carrier spans. Preserve
 // a mix of stock counts and coverage rather than a single greedy recipe.
 recipes.sort((a,b)=>a.size-b.size||a.pieces.length-b.pieces.length||a.pieces.map(x=>x.canon).join('|').localeCompare(b.pieces.map(x=>x.canon).join('|')));const ordered=[],counts=new Map();for(const r of recipes){const k=r.size+'/'+r.pieces.length,n=counts.get(k)??0;if(n>=18)continue;counts.set(k,n+1);ordered.push(r);if(ordered.length>=140)break;}
 return {recipes:ordered,diag};
}
function matchesRequired(v,pieces,req){const hosts=new Map(pieces.map(p=>[p.id,C.place(p)]));return req.every(r=>v.mates.some(m=>m.shaft===r.mate.shaft&&m.type===r.mate.type&&m.friction===r.mate.friction&&hosts.has(m.host)&&matching(hosts.get(m.host).ports[m.port],r.port)));}
/* A segmented original frame can only be promoted after its new native
 * interface carriers reconnect. Search exact free collinear through-bore
 * seats; mirror each stock shaft and its two keyed outer retainers. The final
 * original support graph and all actual source geometry gates are unchanged. */
function repairConnectivity(l,r,left,right,retained,v,diag){
 const parts=retained.concat(left,right),all=left.concat(right),oldMateKeys=new Set(v.mates.map(key)),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),component=new Map(v.components.flatMap((a,i)=>a.map(id=>[id,i]))),leftHosts=new Map(left.map(p=>[p.id,C.place(p)])),rightHosts=new Map(right.map(p=>[p.id,C.place(p)])),ports=[...leftHosts.values()].flatMap(p=>p.ports.filter(t=>['round','cross'].includes(t.type)&&Math.abs(t.depth-1)<eps&&!used.has(t.id)).map(t=>({host:p.id,port:t.index,center:t.center,axis:t.axis,type:t.type,depth:t.depth})));
 const findRight=t=>{const host=r.id+t.host.slice(l.id.length),p=rightHosts.get(host),q=p?.ports.find(q=>eq(q.center,mirror(t.center))&&eq(abs(q.axis),abs(t.axis))&&q.type===t.type&&Math.abs(q.depth-1)<eps&&!used.has(q.id));return q?{host,port:q.index,center:q.center,axis:q.axis,type:q.type,depth:q.depth}:null;};
 function span(prefix,a,b){
  const d=a.axis.findIndex(n=>Math.abs(n)===1);if(d<0||!eq(abs(a.axis),abs(b.axis))||a.center.some((x,i)=>i!==d&&Math.abs(x-b.center[i])>eps))return null;
  const lo=Math.min(a.center[d],b.center[d])-.5,hi=Math.max(a.center[d],b.center[d])+.5;if(hi-lo<2-eps||hi-lo>9+eps)return null;const axle=Steer.bestShaft((lo-.525)*20,(hi+.525)*20);if(!axle)return null;
  const dir=axis[d],along=axis[(d+1)%3],at=x=>a.center.map((n,i)=>i===d?x:n),A=raw(prefix+'-axle',axle.part,at(axle.centerLdu/20),dir,along),L=raw(prefix+'-low','4265c',at(lo-.275),dir,along),U=raw(prefix+'-high','4265c',at(hi+.275),dir,along),added=[A,L,U],expected=[{shaft:A.id,host:a.host,port:a.port,type:a.type==='cross'?'keyed':'free-rotation'},{shaft:A.id,host:b.host,port:b.port,type:b.type==='cross'?'keyed':'free-rotation'},{shaft:A.id,host:L.id,port:0,type:'keyed'},{shaft:A.id,host:U.id,port:0,type:'keyed'}];try{added.forEach(C.place);}catch{return null;}return {added,expected,axis:d,line:a.center.map((x,i)=>i===d?0:x),span:hi-lo,margin:axle.minimumKeyMarginLdu};
 }
 const candidates=[],seen=new Set();
 for(let i=0;i<ports.length;i++)for(let j=i+1;j<ports.length;j++){
  const a=ports[i],b=ports[j];if(a.host===b.host||component.get(a.host)===component.get(b.host))continue;const ar=findRight(a),br=findRight(b);if(!ar||!br||component.get(ar.host)===component.get(br.host))continue;
  const k=JSON.stringify([a.host,a.port,b.host,b.port].sort());if(seen.has(k))continue;seen.add(k);
  const tag='-access-segment-bridge-'+candidates.length,x=span(l.id+tag,a,b),y=span(r.id+tag,ar,br);if(!x||!y||x.span!==y.span||x.axis!==y.axis)continue;
  const p={added:x.added.concat(y.added),expected:x.expected.concat(y.expected),x,y,roots:[a.host+':'+a.port,b.host+':'+b.port,ar.host+':'+ar.port,br.host+':'+br.port]};candidates.push(p);
 }
 diag.bridgeOptions+=candidates.length;if(!candidates.length)return [];
 candidates.sort((a,b)=>Number(b.x.axis===1)-Number(a.x.axis===1)||b.x.span-a.x.span||JSON.stringify(a.roots).localeCompare(JSON.stringify(b.roots)));
 const valid=[];for(const c of candidates.slice(0,30)){
  let q;try{q=C.validateAssembly(parts.concat(c.added));}catch{continue;}diag.bridgeTests++;
  if(q.issues.some(e=>e.code!=='DISCONNECTED')||!v.mates.every(m=>q.mates.some(z=>same(z,m)))||!c.expected.every(m=>q.mates.some(z=>Object.entries(m).every(([k,p])=>z[k]===p)))||q.mates.length!==v.mates.length+c.expected.length){diag.bridgeRejected++;continue;}
  if(q.components.length>=v.components.length){diag.bridgeRejected++;continue;}
  valid.push({...c,v:q});
 }
 diag.bridgeValid+=valid.length;const results=[];
 // Two spatially distinct mirrored columns when possible. One symmetric
 // left/right bridge can reconnect the whole rigid module, but is still
 // subject to the exact original per-target support-path gate below.
 for(let i=0;i<valid.length;i++)for(let j=i+1;j<valid.length;j++){
  const a=valid[i],b=valid[j];if(a.x.axis!==b.x.axis||eq(a.x.line,b.x.line)||new Set([...a.roots,...b.roots]).size!==a.roots.length+b.roots.length)continue;
  const added=a.added.concat(b.added),expected=a.expected.concat(b.expected);let q;try{q=C.validateAssembly(parts.concat(added));}catch{continue;}diag.bridgeTests++;
  if(!q.ok||q.components.length!==1||!v.mates.every(m=>q.mates.some(z=>same(z,m)))||!expected.every(m=>q.mates.some(z=>Object.entries(m).every(([k,p])=>z[k]===p)))||q.mates.length!==v.mates.length+expected.length){diag.bridgeRejected++;continue;}results.push({added,expected,v:q,bridge:{nativeAxialColumnsPerSide:2,roots:[...a.roots,...b.roots],margins:[a.x.margin,a.y.margin,b.x.margin,b.y.margin],physicalFitCertified:false}});if(results.length>=4)break;
 }
 for(const a of valid.filter(a=>a.v.ok&&a.v.components.length===1).slice(0,4))results.push({added:a.added,expected:a.expected,v:a.v,bridge:{nativeAxialColumnsPerSide:1,roots:a.roots,margins:[a.x.margin,a.y.margin],physicalFitCertified:false}});
 // When the original segmented replacement has more than two isolated
 // components, a nearby retained bore may be the missing interface. This
 // alternative is bounded to the original frame envelope and requires at
 // least one new native segment per mirrored connection.
 if(!results.length){
  const segmentIds=new Set(all.map(p=>p.id)),frameCells=C.place(l).cells,box={min:[0,1,2].map(i=>Math.min(...frameCells.map(c=>c.box.min[i]))-1),max:[0,1,2].map(i=>Math.max(...frameCells.map(c=>c.box.max[i]))+1)};
  const near=p=>p.every((n,i)=>n>=box.min[i]-eps&&n<=box.max[i]+eps);
  const free=parts.map(C.place).filter(p=>!p.rod).flatMap(p=>p.ports.filter(t=>['round','cross'].includes(t.type)&&Math.abs(t.depth-1)<eps&&!used.has(t.id)).map(t=>({host:p.id,port:t.index,center:t.center,axis:t.axis,type:t.type,depth:t.depth})));
  const nearLeft=free.filter(t=>near(t.center)),partner=t=>{const q=free.filter(x=>eq(x.center,mirror(t.center))&&eq(abs(x.axis),abs(t.axis))&&x.type===t.type&&Math.abs(x.depth-t.depth)<eps);return q.length===1?q[0]:null;};
  const pinSpan=(prefix,a,b)=>{
   const d=a.axis.findIndex(n=>Math.abs(n)===1);if(d<0||a.type!=='round'||b.type!=='round'||!eq(abs(a.axis),abs(b.axis))||a.center.some((x,i)=>i!==d&&Math.abs(x-b.center[i])>eps)||Math.abs(Math.abs(a.center[d]-b.center[d])-1)>eps)return null;
   const p=raw(prefix+'-pin','2780',a.center.map((n,i)=>(n+b.center[i])/2),axis[d],axis[(d+1)%3]);
   try{C.place(p);}catch{return null;}return {added:[p],expected:[a,b].map(q=>({shaft:p.id,host:q.host,port:q.port,type:'pin-joint'})),axis:d,line:a.center.map((x,i)=>i===d?0:x),span:2,margin:null};
  };
  const extras=[],extSeen=new Set(candidates.map(x=>x.roots.slice().sort().join('|')));
  for(let i=0;i<nearLeft.length;i++)for(let j=i+1;j<nearLeft.length;j++){
   const a=nearLeft[i],b=nearLeft[j];if(a.host===b.host||component.get(a.host)===component.get(b.host)||!segmentIds.has(a.host)&&!segmentIds.has(b.host))continue;
   const ar=partner(a),br=partner(b);if(!ar||!br||ar.host===br.host||component.get(ar.host)===component.get(br.host)||!segmentIds.has(ar.host)&&!segmentIds.has(br.host))continue;
   const roots=[a.host+':'+a.port,b.host+':'+b.port,ar.host+':'+ar.port,br.host+':'+br.port];if(new Set(roots).size!==4)continue;
   const key0=roots.slice().sort().join('|'),tag='-access-segment-bridge-ext-'+extras.length;
   const xpin=pinSpan(l.id+tag,a,b),ypin=pinSpan(r.id+tag,ar,br);
   if(xpin&&ypin&&!extSeen.has(key0+'/pin')){extSeen.add(key0+'/pin');extras.push({added:xpin.added.concat(ypin.added),expected:xpin.expected.concat(ypin.expected),x:xpin,y:ypin,roots});}
   if(extSeen.has(key0))continue;const x=span(l.id+tag+'-shaft',a,b),y=span(r.id+tag+'-shaft',ar,br);if(!x||!y||x.span!==y.span||x.axis!==y.axis)continue;extSeen.add(key0);extras.push({added:x.added.concat(y.added),expected:x.expected.concat(y.expected),x,y,roots});
  }
  diag.bridgeExtendedOptions=(diag.bridgeExtendedOptions??0)+extras.length;extras.sort((a,b)=>a.added.length-b.added.length||b.x.span-a.x.span||JSON.stringify(a.roots).localeCompare(JSON.stringify(b.roots)));
  for(const c of extras.slice(0,48)){let q;try{q=C.validateAssembly(parts.concat(c.added));}catch{continue;}diag.bridgeTests++;
   if(q.issues.some(e=>e.code!=='DISCONNECTED')||q.components.length>=v.components.length||!v.mates.every(m=>q.mates.some(z=>same(z,m)))||!c.expected.every(m=>q.mates.some(z=>Object.entries(m).every(([k,p])=>z[k]===p)))||q.mates.length!==v.mates.length+c.expected.length){diag.bridgeRejected++;continue;}
   valid.push({...c,v:q});diag.bridgeValid++;diag.bridgeExtendedValid=(diag.bridgeExtendedValid??0)+1;
   if(q.ok&&q.components.length===1)results.push({added:c.added,expected:c.expected,v:q,bridge:{nativeAxialColumnsPerSide:1,roots:c.roots,margins:[c.x.margin,c.y.margin],retainedCarrier:true,physicalFitCertified:false}});
  }
 }
 // Only open the mixed-axis search after the existing successful one/two
 // column route has no connected result. Preserve established recipes.
 if(!results.length){const states=[],seenCombination=new Set(),maxCombinationTests=90;let combinationTests=0;
 const pack=(a,q,indices)=>({added:a.flatMap(c=>c.added),expected:a.flatMap(c=>c.expected),v:q,bridge:{nativeAxialColumnsPerSide:a.length,roots:a.flatMap(c=>c.roots),margins:a.flatMap(c=>[c.x.margin,c.y.margin]),axes:a.map(c=>c.x.axis),physicalFitCertified:false},indices});
 for(const [i,a] of valid.entries()){if(!a.v.ok)states.push({i:[i],members:[a],v:a.v});}
 const oldKeys=new Set(v.mates.map(key)),knownMates=q=>{const k=new Set(q.mates.map(key));return [...oldKeys].every(x=>k.has(x));};
 for(let depth=2;depth<=4&&states.length&&results.length<8&&combinationTests<maxCombinationTests;depth++){
  const next=[];states.sort((a,b)=>a.v.components.length-b.v.components.length||a.members.length-b.members.length);for(const state of states.slice(0,18)){
   const usedRoots=new Set(state.members.flatMap(x=>x.roots));for(const [j,c] of valid.entries()){
    if(state.i.includes(j)||c.roots.some(r=>usedRoots.has(r))||state.members.some(x=>x.x.axis===c.x.axis&&eq(x.x.line,c.x.line)))continue;
    const idx=state.i.concat(j).sort((a,b)=>a-b),sig=idx.join(',');if(seenCombination.has(sig))continue;seenCombination.add(sig);
    const members=state.members.concat(c),added=members.flatMap(x=>x.added),expected=members.flatMap(x=>x.expected);let q;try{q=C.validateAssembly(parts.concat(added));}catch{continue;}diag.bridgeTests++;combinationTests++;
    if(q.issues.some(e=>e.code!=='DISCONNECTED')||q.components.length>=state.v.components.length||!knownMates(q)||!expected.every(m=>q.mates.some(z=>Object.entries(m).every(([k,p])=>z[k]===p)))||q.mates.length!==v.mates.length+expected.length){diag.bridgeRejected++;}
    else if(q.ok&&q.components.length===1)results.push(pack(members,q,idx));else next.push({i:idx,members,v:q});
    if(results.length>=8||combinationTests>=maxCombinationTests)break;
   }if(results.length>=8||combinationTests>=maxCombinationTests)break;
  }
  states.splice(0,states.length,...next);
 }

 diag.bridgeCombinationTests=(diag.bridgeCombinationTests??0)+combinationTests;}
 diag.bridgeConnected+=results.length;return results.slice(0,6);
}
/* Restore lost observed side contour with a mirrored original-rim
 * native beam, restrained by two separated friction-pin seats. These
 * intermediate designs are never exposed. Rank source-only additions and
 * then require the same full original four-view, structural and access gates. */
function regionGap(a,b){let loss=0;const rows=[];for(let i=0;i<a.length;i++){const v=a[i],n=b[i];if(!n||n.region!==v.region||n.plane!==v.plane||n.targetSamples!==v.targetSamples)return {loss:Infinity,rows:[]};const covered=Math.max(0,v.coveredSamples-n.coveredSamples),ratio=Math.max(0,v.coveredSamples*(v.targetSamples+n.protrudingSamples)-n.coveredSamples*(v.targetSamples+v.protrudingSamples))/Math.max(1,v.targetSamples+v.protrudingSamples),empty=v.targetSamples?0:Math.max(0,n.protrudingSamples-v.protrudingSamples);if(covered||ratio||empty)rows.push({region:v.region,plane:v.plane,coveredLoss:covered,ratioLoss:ratio,extraEmpty:empty,before:{covered:v.coveredSamples,protruding:v.protrudingSamples},after:{covered:n.coveredSamples,protruding:n.protrudingSamples}});loss+=covered+ratio+empty;}return {loss,rows};}
// The nominal regional guard uses a fixed half-stud grid. Locate exact
// source-preserving candidates' remaining covered-sample losses, not just
// an aggregate score. This is a search heuristic; the untouched original
// full regional and exact source comparisons remain the acceptance gates.
const samplePitch=.5;
function sampleCells(parts){return parts.map(C.place).flatMap(p=>p.rod?[{box:p.rod.box}]:p.cells);}
function sampleCovered(cells,plane,x,t){const k=plane==='side'?1:2,j=plane==='side'?2:1;return cells.some(c=>x>=c.box.min[0]-eps&&x<=c.box.max[0]+eps&&t>=c.box.min[k]-eps&&t<=c.box.max[k]+eps&&(!c.radial||Math.abs(c.radial.axis[j])!==1||Math.hypot(x-c.radial.center[0],t-c.radial.center[k])<=c.radial.radius));}
function missingSamples(o,n,l,regions){
 const oc=sampleCells(o.placements),nc=sampleCells(n.placements),orig=sampleCells([l]),rg=regionGap(regions,Shape.regionalReview(n).regions),wanted=new Set(rg.rows.filter(x=>x.coveredLoss>0).map(x=>x.region+':'+x.plane)),st=o.target.stations,L=o.dimensions.lengthStuds,g=o.mount.groundPlaneStuds??0,out=[];
 for(const plane of ['side','top']){const k=plane==='side'?1:2,lo=Math.min(...orig.map(c=>c.box.min[0])),hi=Math.max(...orig.map(c=>c.box.max[0])),tl=plane==='side'?Math.min(...orig.map(c=>c.box.min[1])):-Math.max(...orig.map(c=>Math.max(Math.abs(c.box.min[2]),Math.abs(c.box.max[2])))),th=plane==='side'?Math.max(...orig.map(c=>c.box.max[1])):-tl;
  for(let ix=Math.floor(lo/samplePitch);ix<Math.ceil(hi/samplePitch);ix++){const x=(ix+.5)*samplePitch;if(x<0||x>L)continue;const b=regions.filter(r=>r.plane===plane).find((r,i,a)=>x<r.end||i===a.length-1);if(!b||!wanted.has(b.region+':'+plane))continue;const a0=Math.floor(x),a1=Math.min(st.length-1,a0+1),u=x-a0,lerp=k=>st[a0][k]+u*(st[a1][k]-st[a0][k]);
   for(let it=Math.floor(tl/samplePitch);it<Math.ceil(th/samplePitch);it++){const t=(it+.5)*samplePitch,inTarget=plane==='side'?t>=lerp('bottom')+g&&t<=lerp('top')+g:Math.abs(t)<=lerp('planWidth')/2;if(inTarget&&sampleCovered(oc,plane,x,t)&&!sampleCovered(nc,plane,x,t))out.push({plane,x,t,region:b.region});}
  }
 }
 return out;
}
function contourFills(o,l,r,n,exact,nominal,diag,regions){
 const missing=missingSamples(o,n,l,regions);diag.fills.sampleMasks??=[];const mask=JSON.stringify(missing);if(missing.length&&!diag.fills.sampleMasks.some(x=>JSON.stringify(x)===mask)&&diag.fills.sampleMasks.length<8)diag.fills.sampleMasks.push(missing);const v=n.validation,rows=n.placements,hosts=rows.map(C.place),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),lc=C.place(l).cells,box={min:[0,1,2].map(i=>Math.min(...lc.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...lc.map(c=>c.box.max[i])))},insideNear=(p,side)=>p.cells.every(c=>[0,1,2].every(i=>{const lo=i===2&&side>0?-box.max[i]:box.min[i],hi=i===2&&side>0?-box.min[i]:box.max[i],extra=i===2?1.5:(missing.length>0?.75:0);return c.box.min[i]>=lo-extra-eps&&c.box.max[i]<=hi+extra+eps;})),hostCells=hosts.filter(h=>!h.rod&&h.def.kind!=='ldraw').flatMap(h=>h.cells),free=hosts.flatMap(h=>h.ports.filter(t=>t.type==='round'&&Math.abs(t.depth-1)<eps&&!used.has(t.id)).map(t=>({host:h.id,port:t.index,center:t.center,axis:t.axis,depth:t.depth}))),left=free.filter(t=>t.center[2]<0&&t.center[0]>=box.min[0]-1&&t.center[0]<=box.max[0]+1&&t.center[1]>=box.min[1]-1&&t.center[1]<=box.max[1]+1&&t.center[2]>=box.min[2]-2&&t.center[2]<=box.max[2]+2),right=free.filter(t=>t.center[2]>0),opts=[],seen=new Set(),placed=new Set(),ids=new Set(rows.map(x=>x.id));
 const worldKey=(c,a)=>JSON.stringify([c,abs(a)]),leftAt=new Map(),rightAt=new Map();
 for(const [ports,m] of [[left,leftAt],[right,rightAt]])for(const x of ports){const k=worldKey(x.center,x.axis);if(!m.has(k))m.set(k,[]);m.get(k).push(x);}
 const locate=(p,m)=>[-1,1].flatMap(sign=>{const c=p.center.map((x,i)=>round(x+sign*p.axis[i]));return (m.get(worldKey(c,p.axis))??[]).map(t=>({t,p,mid:p.center.map((x,i)=>round((x+t.center[i])/2))}));});
 const allowed=['43857','32523','32316','32524','40490','32525','32526','32278','32009','32140','32271'].filter(x=>Native.parts[x]);let count=0;
 for(const part of allowed)for(const a of axis)for(const along of axis){if(dot(a,along)!==0)continue;let template;try{template=C.place(raw('contour-template',part,[0,0,0],a,along));}catch{continue;}
  for(const t of left)for(const b of template.ports){if(b.type!=='round'||Math.abs(b.depth-1)>eps||!eq(abs(b.axis),abs(t.axis)))continue;
   for(const sign of [-1,1]){const pos=t.center.map((x,i)=>round(x+sign*t.axis[i]-b.center[i])),pose=JSON.stringify([part,pos,a,along]);if(placed.has(pose))continue;placed.add(pose);
    const prefix=l.id+'-access-segment-contour-'+count++,mirrorPrefix=r.id+prefix.slice(l.id.length);if(ids.has(prefix)||ids.has(mirrorPrefix))continue;const lp=raw(prefix,part,pos,a,along,l.colour_key),rp=raw(mirrorPrefix,part,mirror(pos),mirror(a),mirror(along),r.colour_key);let L,R;try{L=C.place(lp);R=C.place(rp);}catch{continue;}
    if(!insideNear(L,-1)||!insideNear(R,1)||[L,R].some(h=>h.cells.some(c=>hostCells.some(d=>C.cellOverlap(c,d)))))continue;diag.fills.withinRim++;
    const seats=L.ports.flatMap(p=>p.type==='round'&&Math.abs(p.depth-1)<eps?locate(p,leftAt):[]).flatMap(x=>{const pr=R.ports.find(p=>p.type==='round'&&eq(p.center,mirror(x.p.center))&&eq(abs(p.axis),abs(x.p.axis))&&Math.abs(p.depth-1)<eps);if(!pr)return [];return locate(pr,rightAt).filter(z=>eq(z.t.center,mirror(x.t.center))&&eq(abs(z.t.axis),abs(x.t.axis))).map(y=>({x,y}));});
    for(let i=0;i<seats.length;i++)for(let j=i+1;j<seats.length;j++){const [m,k]=[seats[i],seats[j]];if(m.x.p.index===k.x.p.index||m.y.p.index===k.y.p.index||m.x.t.host===k.x.t.host&&m.x.t.port===k.x.t.port||m.y.t.host===k.y.t.host&&m.y.t.port===k.y.t.port||Math.hypot(...m.x.p.center.map((x,i)=>x-k.x.p.center[i]))<2-eps)continue;
     const sig=JSON.stringify([part,L.cells.map(c=>[c.box.min,c.box.max]).sort(),[m.x.mid,k.x.mid].sort()]);if(seen.has(sig))continue;seen.add(sig);const add=[lp,rp],expected=[];for(const [index,seat] of [m,k].entries())for(const [f,beam,tag] of [[seat.x,lp,'l'],[seat.y,rp,'r']]){const dir=f.p.axis,ac=axis.find(z=>dot(z,dir)===0),pin=raw(beam.id+'-pin-'+index,'2780',f.mid,dir,ac);add.push(pin);expected.push({shaft:pin.id,host:f.t.host,port:f.t.port,type:'pin-joint',friction:true},{shaft:pin.id,host:beam.id,port:f.p.index,type:'pin-joint',friction:true});}
     const rec=missing.filter(s=>sampleCovered([L,R].flatMap(p=>p.cells).concat(add.slice(2).map(C.place).flatMap(p=>p.rod?[{box:p.rod.box}]:p.cells)),s.plane,s.x,s.t)).length;opts.push({added:add,expected,sig,recovered:rec});
    }
   }
  }
 }
 diag.fills.options+=opts.length;opts.sort((a,b)=>b.recovered-a.recovered||a.sig.localeCompare(b.sig));const ranked=[];for(const x of opts.slice(0,420)){let e;try{e=exact.rankAdditions(n,x.added);}catch{continue;}diag.fills.ranked++;if((!gated(e)||e.gain< -1e-8)&&!x.recovered)continue;ranked.push({...x,gain:e.gain});}ranked.sort((a,b)=>b.recovered-a.recovered||b.gain-a.gain||a.sig.localeCompare(b.sig));const accepted=[];
 for(const x of ranked.slice(0,54)){let q;const all=rows.concat(x.added);try{q=C.validateAssembly(all);}catch{continue;}diag.fills.nominalTests++;if(!q.ok||!v.mates.every(m=>q.mates.some(z=>same(z,m)))||q.mates.length!==v.mates.length+x.expected.length||!x.expected.every(m=>q.mates.some(z=>Object.entries(m).every(([k,p])=>z[k]===p)))||!B.audit(all).complete||!B.verifyRoundTrip(all).unchanged)continue;diag.fills.nominal++;const model={...n,placements:all,validation:q},full=exact.compare(o,model),ns=nominal.compare(o,model),sourcePass=gated(full)&&ns.eligible,metrics=[...(full.views??[]),...(full.foreground?.views??[]),...(ns.views??[])].filter(y=>!y.advisory&&Number.isFinite(y.before)&&Number.isFinite(y.after)),loss=metrics.reduce((sum,y)=>sum+Math.max(0,y.before-y.after),0);const reg=Shape.regionalReview(model).regions,rg=regionGap(regions,reg),regionsPass=Shape.preservesRegions(regions,reg);if(sourcePass){diag.fills.source++;if(regionsPass)diag.fills.regionPass++;else{diag.fills.regionFailures??=[];diag.fills.regionFailures.push({loss:rg.loss,parts:all.length,rows:rg.rows,missing:missingSamples(o,model,l,regions),added:x.added});diag.fills.regionFailures.sort((a,b)=>a.loss-b.loss);if(diag.fills.regionFailures.length>4)diag.fills.regionFailures.pop();}}else{diag.fills.best??=[];diag.fills.best.push({loss,parts:all.length,exact:full.views,nominal:ns.views,added:x.added});diag.fills.best.sort((a,b)=>a.loss-b.loss);if(diag.fills.best.length>4)diag.fills.best.pop();}accepted.push({...x,v:q,source:full,sourcePass,loss,regionsPass,regionLoss:rg.loss});if(accepted.filter(y=>y.sourcePass&&y.regionsPass).length>=4)break;}
 return accepted.sort((a,b)=>Number(b.sourcePass&&b.regionsPass)-Number(a.sourcePass&&a.regionsPass)||Number(b.sourcePass)-Number(a.sourcePass)||a.loss-b.loss||a.regionLoss-b.regionLoss||b.gain-a.gain).slice(0,4);
}
function update(o,removed,added,v,bridge=null){
 const upper=JSON.parse(JSON.stringify(o.upperBodywork)),gone=new Set(removed),replacements=removed.map(id=>added.filter(q=>q.id.startsWith(id+'-access-segment-')).map(q=>q.id));
 const expand=a=>a.flatMap(id=>gone.has(id)?replacements[removed.indexOf(id)]:[id]);for(const m of upper.modules??[])for(const fld of ['partIds','supportPartIds','skinPartIds','pinIds','panelIds'])if(Array.isArray(m[fld]))m[fld]=expand(m[fld]);for(const id of removed)delete upper.appearance[id];for(const p of added)upper.appearance[p.id]='support';upper.addedParts=Object.keys(upper.appearance).length;
 const placements=o.placements.filter(p=>!gone.has(p.id)).concat(added);return {...o,placements,validation:v,bom:C.billOfMaterials(placements),upperBodywork:upper,researchBlockedFrameInterfaceRelease:{removed,added:added.map(p=>p.id),bridge,...flags}};
}
function shellDiagnostic(o,prior,v){const blocked=new Set(prior.report.blockedCore.flatMap(x=>x.partIds??[]));return ['shellBodywork','regionalBodywork'].flatMap(field=>(o[field]?.panels??[]).filter(r=>blocked.has(r.id)).map(r=>{const ids=[r.id,...r.pins],set=new Set(ids);return {field,row:r,appearance:ids.map(id=>[id,o[field].appearance?.[id]]),blocked:ids.map(id=>[id,blocked.has(id)]),incident:v.mates.filter(m=>set.has(m.host)||set.has(m.shaft))};}));}
// Keep the same retained target IDs and exact original support thresholds.
// A failed intermediate is not a result. Monotonically repair only new
// single-part/mate reachability deficits with genuine native loop proposals.
function supportDeficit(original,current){
 const a=original.summary,b=current.summary,sets=['vulnerablePartTargets','vulnerableMateTargets'],fields=['partLossSum','mateLossSum','maxPartLoss','maxMateLoss'];
 const extra=sets.flatMap(k=>b[k].filter(id=>!a[k].includes(id))),metrics=Object.fromEntries(fields.map(k=>[k,Math.max(0,b[k]-a[k])]));
 return {extra:[...new Set(extra)],cost:extra.length*100+Object.values(metrics).reduce((n,x)=>n+x,0),metrics};
}
function loopRepair(parent,oldSupport,current,roots,targets,check,diag,progress){
 const d=diag.supportRepair??={parents:0,proposals:0,merged:0,improved:0,checked:0,qualified:0,restored:0,rejections:{},best:[]};d.parents++;
 const initial=supportDeficit(oldSupport,current),queue=[{n:parent,g:current,deficit:initial,depth:0}],seen=new Set(),ready=[];let merged=0,checks=0;
 const reject=k=>d.rejections[k]=(d.rejections[k]??0)+1;
 while(queue.length&&merged<160&&checks<24&&ready.length<3){
  const state=queue.shift();if(state.depth>=3)continue;
  const q=Support.proposals(state.n,state.g,'frame-loop-repair-'+d.parents+'-'+state.depth+'-'+merged,{limit:240}),extra=new Set(state.deficit.extra),critical=new Set(state.g.cuts.map((c,i)=>c.lost.some(id=>extra.has(id))||c.count>oldSupport.summary[c.type==='part'?'maxPartLoss':'maxMateLoss']?i:-1).filter(i=>i>=0));
  const relevance=o=>{const host=[...new Set(o.hosts)],cuts=new Set();for(const a of host)for(const b of host){if(a===b)continue;const A=state.g.membership.get(a),B=state.g.membership.get(b);if(!A||!B)continue;for(const k of A)if(critical.has(k)&&!B.has(k))cuts.add(k);}return [...cuts].reduce((n,k)=>n+state.g.cuts[k].count,0);};
  const plates=PlateLoops.proposals(state.n,state.g,'frame-critical-plate-'+d.parents+'-'+state.depth+'-'+merged,critical,{limit:180}),rank=groups=>groups.map(o=>({o,relevance:relevance(o)})).sort((a,b)=>b.relevance-a.relevance||b.o.risk.count-a.o.risk.count||a.o.added.length-b.o.added.length);d.plateStats??={};for(const [k,v] of Object.entries(plates.stats))d.plateStats[k]=(d.plateStats[k]??0)+v;const direct=rank(q.groups),flat=rank(plates.groups),ranked=[...flat.slice(0,40),...direct.slice(0,24),...flat.slice(40),...direct.slice(24)],candidates=[];d.proposals+=ranked.length;
  for(const row of ranked.slice(0,64)){
   if(merged>=160)break;
   const o=row.o,sig=JSON.stringify([...state.n.placements.slice(parent.placements.length),...o.added].map(p=>[p.part,p.position,abs(p.axis),abs(p.along)]).sort());if(seen.has(sig))continue;seen.add(sig);
   const n=Support.merge(state.n,state.g,o);merged++;d.merged++;if(!n){reject('nominal');continue;}
   let g;try{g=Support.graph(n.placements,roots,targets);}catch{reject('support-graph');continue;}
   const cmp=Support.compare(state.g,g),deficit=supportDeficit(oldSupport,g);if(!cmp.nonRegression||deficit.cost>=state.deficit.cost){reject('no-deficit-gain');continue;}
   d.improved++;if(o.plateBridge)d.plateImproved=(d.plateImproved??0)+1;candidates.push({n,g,deficit,depth:state.depth+1,added:o.added.length,originalSupport:Support.compare(oldSupport,g).nonRegression});
  }
  candidates.sort((a,b)=>Number(b.originalSupport)-Number(a.originalSupport)||a.deficit.cost-b.deficit.cost||a.added-b.added);
  for(const c of candidates.slice(0,10)){
   if(checks>=24)break;checks++;d.checked++;const gates=check(c.n),fail=Object.keys(gates).filter(k=>!gates[k]);if(fail.length){for(const k of fail)reject(k);continue;}
   d.qualified++;d.best.push({cost:c.deficit.cost,depth:c.depth,metrics:c.deficit.metrics,extra:c.deficit.extra,parts:c.n.placements.length});d.best.sort((a,b)=>a.cost-b.cost);if(d.best.length>8)d.best.pop();
   if(c.originalSupport){d.restored++;ready.push(c.n);if(ready.length>=3)break;}else if(c.depth<3)queue.push(c);
  }
  queue.sort((a,b)=>a.deficit.cost-b.deficit.cost||a.depth-b.depth||a.n.placements.length-b.n.placements.length);if(queue.length>4)queue.length=4;
 }
 progress('Native loop repair: '+initial.cost+' original relative deficit, '+ready.length+' complete support alternatives, '+merged+' bounded proposals…');return ready;
}
async function run(job,prior,mesh,progress=()=>{}){
 const o=job.incumbent,base=job.base.placements,oh=hash(o.placements),sh=hash({target:job.target,source:job.source}),old=C.validateAssembly(o.placements),diag={originalHash:oh,sourceHash:sh,pairs:[],nominal:0,disconnected:0,bridgeOptions:0,bridgeTests:0,bridgeRejected:0,bridgeValid:0,bridgeConnected:0,componentSizes:{},source:0,exterior:0,region:0,roles:0,preview:0,estimatedRoles:0,support:0,clash:0,access:0,residuals:[],rejected:{},...flags};
 if(!old.ok||prior.placementHash!==oh||!same(prior.placements,o.placements)||!base.every((p,i)=>same(p,o.placements[i]))||prior.report.status!=='nominal-rigid-sequence-incomplete'||prior.report.stats.residualParts<=0)throw Error('Invalid frozen original frame access');
 diag.shellDiagnostic=shellDiagnostic(o,prior,old);const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,o.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),roles=FR.create(o,prep,mesh),preview=FV.createEstimatedPreviewGuard(o,prep,mesh),sweep=Sweep.create(o,mesh),clash=Clash.create(mesh),roots=base.map(p=>p.id),regions=Shape.regionalReview(o).regions;
 let hidden=null,final=null;
 diag.fills={withinRim:0,options:0,ranked:0,nominalTests:0,nominal:0,source:0,parents:0,secondParents:0,regionPass:0,deepParents:0};
 for(const [l,r] of blockedFrames(job,prior,old).slice(0,3)){
  const pendingSource=[];const removed=[l.id,r.id],gone=new Set(removed),kept=o.placements.filter(p=>!gone.has(p.id)),lr=required(l,old),rr=required(r,old),oldMates=old.mates.filter(m=>!gone.has(m.host)&&!gone.has(m.shaft)),row={removed,left:lr.map(x=>({shaft:x.mate.shaft,center:x.port.center,axis:x.port.axis,type:x.mate.type})),right:rr.map(x=>({shaft:x.mate.shaft,center:x.port.center,axis:x.port.axis,type:x.mate.type})),counts:{}};diag.pairs.push(row);
  if(!lr.length||lr.length!==rr.length)continue;const search=options(l,r,lr,rr,kept);row.atlas=search.diag;const ranked=[];
  for(const recipe of search.recipes){
   const left=recipe.pieces.map(q=>q.q),right=recipe.pieces.map(q=>q.r),segments=left.concat(right),placements=kept.concat(segments),v=C.validateAssembly(placements);
   if(v.issues.some(q=>q.code!=='DISCONNECTED')){for(const issue of v.issues)diag.rejected[issue.code]=(diag.rejected[issue.code]??0)+1;continue;}
   const m=new Set(v.mates.map(key));if(!oldMates.every(x=>m.has(key(x)))||!matchesRequired(v,left,lr)||!matchesRequired(v,right,rr)||v.mates.length!==oldMates.length+lr.length+rr.length||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged){diag.rejected.interfaces=(diag.rejected.interfaces??0)+1;continue;}
   let candidates;if(v.ok)candidates=[{added:[],expected:[],v,bridge:null}];else{diag.disconnected++;const k=v.components.map(c=>c.length).sort((a,b)=>b-a).join('/');diag.componentSizes[k]=(diag.componentSizes[k]??0)+1;candidates=repairConnectivity(l,r,left,right,kept,v,diag);}
   for(const c of candidates){const added=segments.concat(c.added),rows=kept.concat(added),v1=c.v;if(!v1.ok||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)continue;
    diag.nominal++;const n=update(o,removed,added,v1,c.bridge),s=exact.compare(o,n),ns=nominal.compare(o,n);if(!gated(s)||!ns.eligible){
      diag.failedSource??={exact:0,foreground:0,nominal:0,viewCounts:{},best:[]};const d=diag.failedSource;if(!s.eligible)d.exact++;if(!s.foreground?.eligible)d.foreground++;if(!ns.eligible)d.nominal++;
      for(const [kind,vv] of [['exact',s.views],['foreground',s.foreground?.views],['nominal',ns.views]])for(const x of vv??[]){if(x.nonRegression===false){const k=kind+':'+x.id;d.viewCounts[k]=(d.viewCounts[k]??0)+1;}}
      const metrics=[...(s.views??[]),...(s.foreground?.views??[]),...(ns.views??[])].filter(x=>!x.advisory&&Number.isFinite(x.before)&&Number.isFinite(x.after)),loss=metrics.reduce((v,x)=>v+Math.max(0,x.before-x.after),0);const record={loss,recipe:recipe.size,parts:n.placements.length,source:s,nominal:ns,added:added.map(x=>({id:x.id,part:x.part,position:x.position,axis:x.axis,along:x.along}))};d.best.push(record);d.best.sort((a,b)=>a.loss-b.loss);if(d.best.length>4)d.best.pop();pendingSource.push({n,added,v:v1,bridge:c.bridge,recipe,loss});continue;}diag.source++;
    if(!Shape.preservesRegions(regions,Shape.regionalReview(n).regions))continue;diag.region++;const exterior=Acc.protectExterior(o,n,Skin);diag.exterior+=exterior?1:0;ranked.push({n,removed,source:s,exterior,recipe});
   }
  }
  pendingSource.sort((a,b)=>a.loss-b.loss||a.n.placements.length-b.n.placements.length);const seenFill=new Set();for(const x of pendingSource){const sig=JSON.stringify(x.added.map(p=>[p.part,p.position,abs(p.axis),abs(p.along)]).sort());if(seenFill.has(sig))continue;seenFill.add(sig);if(diag.fills.parents>=10)break;diag.fills.parents++;progress('Restoring the exact original side contour on connected native frame plan '+diag.fills.parents+'…');const passes=[],queue=[{n:x.n,added:x.added,sourceLoss:x.loss,regionLoss:regionGap(regions,Shape.regionalReview(x.n).regions).loss,depth:0}],visited=new Set();while(queue.length&&passes.length<4){const a=queue.shift();if(a.depth>0){if(diag.fills.deepParents>=36)continue;diag.fills.deepParents++;if(a.depth===1)diag.fills.secondParents++;}for(const y of contourFills(o,l,r,a.n,exact,nominal,diag,regions)){const all=a.added.concat(y.added),n=update(o,removed,all,y.v,{...x.bridge,contourRestored:y.sourcePass,regionRestored:y.regionsPass,restorationPasses:a.depth+1});if(y.sourcePass&&y.regionsPass){passes.push(n);continue;}if(a.depth>=3||y.loss>a.sourceLoss+eps||y.loss>=a.sourceLoss-eps&&y.regionLoss>=a.regionLoss-eps)continue;const key=JSON.stringify(all.map(p=>[p.part,p.position,abs(p.axis),abs(p.along)]).sort());if(visited.has(key))continue;visited.add(key);queue.push({n,added:all,sourceLoss:y.loss,regionLoss:y.regionLoss,depth:a.depth+1});}queue.sort((a,b)=>a.sourceLoss-b.sourceLoss||a.regionLoss-b.regionLoss||a.depth-b.depth);if(queue.length>7)queue.length=7;}for(const n of passes){const source=exact.compare(o,n);if(!gated(source)||!nominal.compare(o,n).eligible)continue;diag.source++;if(!Shape.preservesRegions(regions,Shape.regionalReview(n).regions))continue;diag.region++;const exterior=Acc.protectExterior(o,n,Skin);diag.exterior+=exterior?1:0;ranked.push({n,removed,source,exterior,recipe:x.recipe});}if(ranked.length>=6)break;}
  ranked.sort((a,b)=>Number(b.exterior)-Number(a.exterior)||a.recipe.size-b.recipe.size||a.n.placements.length-b.n.placements.length);
  const targets=Support.graph(o.placements,roots).targets.filter(id=>!gone.has(id)),oldSupport=Support.graph(o.placements,roots,targets);
  for(const t of ranked.slice(0,36)){const originalPlan=t.n;if(!roles.compare(originalPlan).eligible)continue;diag.roles++;if(!preview.full(originalPlan).eligible)continue;diag.preview++;if(!sweep.compare(originalPlan).eligible)continue;diag.estimatedRoles++;
   const current=Support.graph(originalPlan.placements,roots,targets),support=Support.compare(oldSupport,current),sourceClean=clash.screen(base,originalPlan.placements).eligible;diag.preSupportClash=(diag.preSupportClash??0)+Number(sourceClean);
   const check=n=>({originalSource:gated(exact.compare(o,n)),nominalSource:nominal.compare(o,n).eligible,region:Shape.preservesRegions(regions,Shape.regionalReview(n).regions),exterior:!t.exterior||Acc.protectExterior(o,n,Skin),roles:roles.compare(n).eligible,preview:preview.full(n).eligible,estimatedRoles:sweep.compare(n).eligible,clash:clash.screen(base,n.placements).eligible});
   let plans=support.nonRegression?[originalPlan]:[];
   if(!support.nonRegression&&sourceClean&&(diag.supportRepair?.parents??0)<8){diag.supportDeficits??=[];diag.supportDeficits.push(supportDeficit(oldSupport,current));plans=loopRepair(originalPlan,oldSupport,current,roots,targets,check,diag,progress);}
   for(const n of plans){
    if(!Support.compare(oldSupport,Support.graph(n.placements,roots,targets)).nonRegression)continue;diag.support++;if(!clash.screen(base,n.placements).eligible)continue;diag.clash++;
    const lastSource=exact.compare(o,n),lastExterior=Acc.protectExterior(o,n,Skin);if(!gated(lastSource)||!nominal.compare(o,n).eligible||!Shape.preservesRegions(regions,Shape.regionalReview(n).regions))continue;
    progress('Testing exact open native support interface access '+diag.clash+'…');const access=await Access.review({id:'blocked-frame-interface-release-'+diag.clash,placements:n.placements},progress);diag.access++;diag.residuals.push({hash:access.placementHash,residual:access.report.stats.residualParts,parts:n.placements.length,exterior:lastExterior});
    if(access.report.status!==Access.complete||access.report.stats.residualParts!==0||access.placementHash!==hash(n.placements)||!access.chaptersLdr||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory))continue;
    const x={candidate:n,access,originalExterior:lastExterior,removed,originalSource:lastSource.foreground.views,chapters:access.report.chapters.length,...flags};if(lastExterior){final=x;break;}if(!hidden)hidden=x;
   }if(final)break;
  }if(final)break;
 }
 if(hash(o.placements)!==oh||hash({target:job.target,source:job.source})!==sh)throw Error('Frozen original source changed');
 return {final,hidden,summary:{...diag,finalAccepted:!!final,hiddenAssemblyOnly:!!hidden,reason:final?null:hidden?'Connected internal access repair needs full original exterior restoration.':'No complete original-source native frame interface release.'},...flags};
}
module.exports=Object.freeze({run,blockedFrames,required,options,supportDeficit});

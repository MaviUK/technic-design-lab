'use strict';
/* Generalisation benchmark: render independent original fixture images, register
 * four actual foreground views, and replay the real uploaded-photo workers.
 * Source selection ends before any known camera geometry is scored. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),vm=require('node:vm'),root=P.resolve(__dirname,'..'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Support=require('../car-nominal-support-paths'),Obs=require('../car-observed-window-intake');
async function worker(job,script){
 const messages=[],fetched=[],ctx=vm.createContext({console,crypto:require('node:crypto').webcrypto,Response,DecompressionStream,TextDecoder,TextEncoder,URL,btoa,atob,structuredClone,setTimeout,clearTimeout,fetch:async name=>{A.match(name,/^cad-native-bundles\/(?:manifest\.json|source-[0-9]{2}\.json\.gz)$/);fetched.push(name);return new Response(fs.readFileSync(P.resolve(root,name)));}});
 ctx.self=ctx;ctx.postMessage=value=>{messages.push(JSON.parse(JSON.stringify(value)));if(value.type==='progress')console.log(value.message);};ctx.importScripts=(...files)=>{for(const name of files){A.match(name,/^[a-z0-9.-]+\.js$/);vm.runInContext(fs.readFileSync(P.join(root,name),'utf8'),ctx,{filename:name});}};
 vm.runInContext(fs.readFileSync(P.join(root,script),'utf8'),ctx,{filename:script});ctx.jobJson=JSON.stringify(job);await vm.runInContext('self.onmessage({data:JSON.parse(jobJson)})',ctx);const manifest=require('../cad-native-bundles/manifest.json');A.equal(manifest.models,100);A.deepEqual(fetched,['cad-native-bundles/manifest.json',...manifest.chunks.map(c=>'cad-native-bundles/'+c.file)]);return messages.at(-1);
}

const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleDeltas:p.roles.map((x,j)=>({role:x.role,before:x,after:q.roles[j]})),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,nonRegression:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),gain:rows.reduce((n,x)=>n+x.after-x.before,0)/rows.length,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}





const Insert=require('../car-source-window-insert-research'),Window=require('../car-registered-window-colour'),FV=require('../car-fascia-visibility'),Skin=require('../car-exterior-skin'),Body=require('../car-scale-bodywork'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),D=require('../car-hull-surface-depth'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),H=require('../car-access-sha256');
const E=1e-7,key=p=>p.map(v=>Math.round(v*1e6)).join(','),mirror=p=>[p[0],p[1],-p[2]||0],neg=a=>a.map(x=>-x||0),add=(a,b,s=1)=>a.map((x,i)=>Math.round((x+b[i]*s)*1e6)/1e6||0),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],eq=(a,b)=>key(a)===key(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),setkey=rows=>rows.map(key).sort().join(';'),pairkey=p=>setkey(p);
function pairs(p){
 const list=p.studs.map(s=>s.center),map=new Map(list.map(s=>[key(s),s])),out=[];
 for(const t of list)for(const d of [p.along,p.axis]){const q=map.get(key(add(t,d)));if(q)out.push([t,q]);}
 return out;
}
function patterns(p,central){
 const ps=pairs(p),out=[];
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
  const a=ps[i],b=ps[j];if(a.some(x=>b.some(y=>eq(x,y))))continue;
  const k=[pairkey(a),pairkey(b)].sort(),m=[pairkey(a.map(mirror)),pairkey(b.map(mirror))].sort();if(central&&!same(k,m))continue;
  const ca=add(a[0],a[1]).map(v=>v/2),cb=add(b[0],b[1]).map(v=>v/2),distance=Math.hypot(...add(ca,cb,-1));if(distance<1.5)continue;
  out.push({pairs:[a,b],distance});
 }
 return out.sort((a,b)=>b.distance-a.distance||pairkey(a.pairs[0]).localeCompare(pairkey(b.pairs[0])));
}
function exactRoots(prev,next,centres){
 const p=C.place(prev),q=C.place(next);
 return centres.map(c=>{const s=p.studs.find(t=>eq(t.center,c)),t=q.sockets.find(t=>eq(t.center,c));if(!s||!t||!eq(s.normal,t.normal))return null;return {type:'stud-clutch',shaft:prev.id,host:next.id,stud:s.id,socket:t.id};}).filter(Boolean);
}
function relayOptions(start,seed,tag,solid){
 const bases=seed.skins.map(id=>seed.added.find(p=>p.id===id)),ps=bases.map(C.place);if(!bases.length||bases.length>2||ps.some(p=>p.def.kind!=='plate'))return [];
 const normal=ps[0].studs[0].normal;
 if(Math.abs(normal[1])>E)return [];
 if(bases.length===2&&!same(setkey(ps[0].studs.map(s=>mirror(s.center))),setkey(ps[1].studs.map(s=>s.center))))return [];
 const rootsByCarrier=bases.map(b=>seed.roots.filter(r=>r.type==='stud-clutch'&&r.host===b.id).map(r=>seed.roots.find(q=>q.type==='stud-pin-joint'&&q.shaft===r.shaft)?.host??r.shaft));
 if(rootsByCarrier.some(r=>new Set(r).size<2))return [];
 const result=[],fits=p=>C.place(p).cells.every(c=>Body.reserveFits(start,c.box)&&!Skin._solidHit(c,solid));
 for(const [k,pattern] of patterns(ps[0],bases.length===1).slice(0,4).entries())for(const tiers of [1,2,3]){
  const added=seed.added.slice(),roots=seed.roots.slice(),skins=[],relays=[],ok={value:true};
  for(const [j,base] of bases.entries()){
   const p=ps[j],n=p.studs[0].normal,anchorPairs=j===0?pattern.pairs:pattern.pairs.map(a=>a.map(mirror)),allStuds=new Set(p.studs.map(s=>key(s.center))),chains=[];
   if(anchorPairs.some(a=>a.some(c=>!allStuds.has(key(c))))){ok.value=false;break;}
   for(const [q,a] of anchorPairs.entries()){
    let d=add(a[1],a[0],-1),origin=a[0];if(!d.some(x=>Math.abs(x)===1)||d.reduce((s,x)=>s+Math.abs(x),0)!==1||Math.abs(dot(d,n))>E){ok.value=false;break;}
    // Use a deterministic positive along axis. Keep the original pair
    // of world stud centres; the other cardinal axis preserves outward normal.
    if(d.some(x=>x<0)){origin=a[1];d=neg(d);}
    const axis=cross(d,n),chain=[];let prev=base;
    for(let t=0;t<tiers;t++){
      const brick=raw(tag+'-'+k+'-'+tiers+'-'+j+'-brick-'+q+'-'+t,'32000',add(origin,n,t*1.2+.7),axis,d),points=a.map(c=>add(c,n,t*1.2)),mates=exactRoots(prev,brick,points);
      if(mates.length!==2||!fits(brick)){ok.value=false;break;}added.push(brick);roots.push(...mates);chain.push(brick.id);prev=brick;
    }
    if(!ok.value)break;chains.push({ids:chain,ultimate:prev,points:a.map(c=>add(c,n,tiers*1.2))});
   }
   if(!ok.value)break;
   const cap=raw(tag+'-'+k+'-'+tiers+'-'+j+'-glass',base.part,add(base.position,n,tiers*1.2+.4),base.axis,base.along);
   if(!fits(cap)||chains.some(c=>exactRoots(c.ultimate,cap,c.points).length!==2)){ok.value=false;break;}
   added.push(cap);skins.push(cap.id);for(const c of chains)roots.push(...exactRoots(c.ultimate,cap,c.points));
   relays.push({carrier:base.id,cap:cap.id,chains:chains.map(c=>c.ids),tiers,originalHosts:[...new Set(rootsByCarrier[j])].sort(),nominalOutwardStuds:tiers*1.2+.4});
  }
  if(ok.value&&added.length+start.placements.length<=C.MAX&&B.audit(added).complete)result.push({...seed,added,roots,skins,relays,tiers,part:seed.part+'+32000',relay:true});
 }
 return result;
}
function verifyRelay(start,o,c){
 const placement=c.placements,old=C.validateAssembly(start.placements),v=C.validateAssembly(placement),by=new Map(placement.map(p=>[p.id,p])),added=new Set(o.added.map(p=>p.id));
 A(same(start.placements,placement.slice(0,start.placements.length))&&v.ok&&v.components.length===1&&B.audit(placement).complete&&B.verifyRoundTrip(placement).unchanged);
 const a=new Set(v.mates.map(m=>JSON.stringify(m)));A(old.mates.every(m=>a.has(JSON.stringify(m))));
 const actual=v.mates.filter(m=>added.has(m.shaft)||added.has(m.host));A.equal(actual.length,o.roots.length);A(o.roots.every(r=>actual.some(m=>Object.entries(r).every(([k,x])=>m[k]===x))));
 for(const q of o.relays){
  A(q.originalHosts.length>=2&&q.chains.length===2&&q.chains.every(a=>a.length===q.tiers));const cap=by.get(q.cap),carrier=by.get(q.carrier);A(cap.part===carrier.part&&same(cap.axis,carrier.axis)&&same(cap.along,carrier.along));
  const oldIds=new Set(start.placements.map(p=>p.id)),anchors=actual.filter(m=>m.host===carrier.id&&m.type==='stud-clutch').map(m=>actual.find(t=>t.type==='stud-pin-joint'&&t.shaft===m.shaft)?.host??m.shaft);A(anchors.every(id=>oldIds.has(id))&&same([...new Set(anchors)].sort(),q.originalHosts));
  for(const chain of q.chains){let prev=q.carrier;for(const id of chain){A.equal(by.get(id).part,'32000');A.equal(actual.filter(m=>m.type==='stud-clutch'&&m.shaft===prev&&m.host===id).length,2);prev=id;}A.equal(actual.filter(m=>m.type==='stud-clutch'&&m.shaft===prev&&m.host===q.cap).length,2);}
  A.equal(c.cabinGlazing.appearance[q.cap],'glass');A(!['glass','side-window','windscreen','rear-window'].includes(c.cabinGlazing.appearance[q.carrier]));
 }
 if(o.relays.length===2){const x=o.relays[0],y=o.relays[1],roleCells=q=>[q.carrier,q.cap,...q.chains.flat()].flatMap(id=>C.place(by.get(id)).cells.map(c=>key(c.box.min)+'|'+key(c.box.max))).sort(),mirCells=q=>[q.carrier,q.cap,...q.chains.flat()].flatMap(id=>C.place(by.get(id)).cells.map(c=>key([c.box.min[0],c.box.min[1],-c.box.max[2]])+'|'+key([c.box.max[0],c.box.max[1],-c.box.min[2]]))).sort();A(same(roleCells(x),mirCells(y)));}
 return true;
}
// Source-derived repair targets: only visible material spill in the actual
// assigned end foreground, never an independent truth image or hidden camera.
const Masks=require('../car-fixed-view-visuals');
function paintViews(prep,views,proof){
 const stride=N.WIDTH+1,out=[];
 for(const v of views){
  const pixels=new Uint8Array(N.WIDTH*N.HEIGHT),p=proof.proofs.find(q=>q.id===v.id),raw=prep.foregroundRegistered[v.frameIndex];
  if(['front','rear'].includes(v.id)&&p&&raw?.mask){const spill=Masks.unpackMask(p.spill);for(let i=0;i<pixels.length;i++)pixels[i]=Number(spill[i]&&raw.mask[i]&&!v.mask[i]);}
  const sat=new Int32Array(stride*(N.HEIGHT+1));let count=0;
  for(let y=0;y<N.HEIGHT;y++){let row=0;for(let x=0;x<N.WIDTH;x++){row+=pixels[y*N.WIDTH+x];sat[(y+1)*stride+x+1]=sat[y*stride+x+1]+row;}count+=row;}
  out.push({...v,mask:pixels,sat,count});
 }
 return out;
}
function withCaps(o,caps){
 const added=o.added.concat(caps.flatMap(q=>q.added)),roots=o.roots.concat(caps.flatMap(q=>q.roots));
 if(new Set(added.map(p=>p.id)).size!==added.length||new Set(roots.filter(p=>p.type==='stud-pin-joint').map(p=>p.host+':'+p.port)).size!==roots.filter(p=>p.type==='stud-pin-joint').length)return null;
 return {...o,added,roots,paintCaps:caps.flatMap(q=>q.skins),capParts:caps.map(q=>q.part),part:o.part+'+paint-jambs'};
}
function repairCandidates(start,o,rank,prep,views,diagnostic,serial){
 const proof=rank(o,true),source=proof.rows;
 if(!source.every(q=>!q.clipped&&!q.uncertain&&!q.priorLoss&&q.near===q.match&&(['front','rear'].includes(q.id)||!q.spill))||!source.some(q=>q.spill>0))return [];
 const base=Insert.merge(start,o);if(!base){diagnostic.nominalRelayRejected++;return [];}try{verifyRelay(start,o,base);}catch(e){diagnostic.nominalRelayRejected++;return [];}
 diagnostic.nominalRelays++;const target=paintViews(prep,views,proof);if(!target.some(v=>v.count>=8))return [];
 const p=Insert.proposals(base,target,'paint-jamb-'+serial,{limit:120}),sol={front:[],rear:[]};diagnostic.paintProposals+=p.groups.length;
 for(const cap of p.groups){
  const combined=withCaps(o,[cap]);if(!combined||start.placements.length+combined.added.length>C.MAX)continue;const q=rank(combined),a=source.find(v=>v.id===cap.primary),b=q.rows.find(v=>v.id===cap.primary);
  if(!a||!b||a.spill<=b.spill||!q.rows.every(v=>!v.clipped&&!v.uncertain&&!v.priorLoss&&v.near===v.match&&v.spill<=source.find(x=>x.id===v.id).spill)||q.rows.find(x=>x.id===o.primary).match<12)continue;
  sol[cap.primary].push({cap,q,reduction:a.spill-b.spill});diagnostic.paintReduced++;
 }
 for(const id of ['front','rear'])sol[id].sort((a,b)=>b.reduction-a.reduction||b.q.match-a.q.match||a.cap.added.length-b.cap.added.length);
 const out=[];const f=source.find(x=>x.id==='front').spill?sol.front.slice(0,12).map(q=>q.cap):[null],r=source.find(x=>x.id==='rear').spill?sol.rear.slice(0,12).map(q=>q.cap):[null];
 for(const a of f)for(const b of r){const x=withCaps(o,[a,b].filter(Boolean));if(!x||x.added.length+start.placements.length>C.MAX)continue;diagnostic.paintPairs++;const s=rank(x);if(s.eligible){diagnostic.paintSourcePass++;out.push({o:x,s});}else{const spill=s.rows.reduce((n,q)=>n+q.spill,0);diagnostic.bestPairSpill=Math.min(diagnostic.bestPairSpill??Infinity,spill);}}
 return out;
}
(async()=>{
 const [jobFile,priorFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),prior=JSON.parse(fs.readFileSync(priorFile)),start=prior.candidate;A.equal(start.placements.length,701);A(prior.access.report.stats.residualParts===0&&H.hash(JSON.stringify(start.placements))===prior.access.placementHash);fs.mkdirSync(out,{recursive:true});
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n))));A.equal(mesh.size,100);A(mesh.has('32000'));
 const prep=N.prepare(job.target,job.source),obs=Window.fromIntake(job.source,job.observedWindows,prep),views=Insert.validateEvidence(prep,obs),rank=Insert.sourceRanks(start,views,mesh),solid=Skin._solidIndex(start.placements.map(C.place).flatMap(p=>p.cells)),portfolio=Insert.proposals(start,views,'relay-direct',{limit:700});
 const seeds=portfolio.groups.flatMap(o=>{const s=rank(o),p=s.rows.find(q=>q.id===o.primary);return p&&p.match>=12&&p.spill===0&&p.depthBehind>0&&p.depthOutside===0&&!p.unmappedDepth&&s.rows.every(q=>!q.clipped&&!q.uncertain&&!q.priorLoss)?[{o,s}]:[];}).sort((a,b)=>b.s.match-a.s.match||a.o.added.length-b.o.added.length),opts=[],diagnostic={initial:portfolio.stats,seeds:seeds.length,relayProposals:0,byTier:{},sourceRanked:0,rejected:{},closest:[]},no=k=>diagnostic.rejected[k]=(diagnostic.rejected[k]??0)+1;
 const capStats={nominalRelays:0,nominalRelayRejected:0,paintProposals:0,paintReduced:0,paintPairs:0,paintSourcePass:0,bestPairSpill:null},capSeeds=[];const exact=Exact.create(prep,mesh,start.mount.groundPlaneStuds),depth=D.ranker(prep,mesh,start.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),guard=FV.create(start,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),rows=[];
 for(const [i,q] of seeds.slice(0,40).entries())opts.push(...relayOptions(start,q.o,'window-relay-'+i,solid));
 diagnostic.relayProposals=opts.length;
 for(const o of opts){diagnostic.byTier[o.tiers]=(diagnostic.byTier[o.tiers]??0)+1;const s=rank(o);if(!s.eligible){no('strict all-view visible colour/depth');diagnostic.closest.push({part:o.part,tiers:o.tiers,match:s.match,rows:s.rows});if(s.rows.every(q=>!q.clipped&&!q.uncertain&&!q.priorLoss&&q.near===q.match&&(['front','rear'].includes(q.id)||!q.spill))&&s.rows.find(q=>q.id===o.primary)?.match>=12)capSeeds.push({o,s});continue;}const e=exact.rankAdditions(start,o.added);if(!e.eligible||!e.foreground?.eligible){no('actual foreground');continue;}rows.push({o,s,e});}
 capSeeds.sort((a,b)=>b.s.match-a.s.match||a.s.rows.reduce((n,q)=>n+q.spill,0)-b.s.rows.reduce((n,q)=>n+q.spill,0));const seenCaps=new Set();let capSerial=0;for(const {o} of capSeeds){const token=JSON.stringify(o.skins.map(id=>{const p=o.added.find(q=>q.id===id);return [p.part,p.position,p.axis,p.along];}));if(seenCaps.has(token))continue;seenCaps.add(token);if(capSerial>=10)break;for(const x of repairCandidates(start,o,rank,prep,views,capStats,capSerial++)){const e=exact.rankAdditions(start,x.o.added);if(e.eligible&&e.foreground?.eligible)rows.push({...x,e});else no('paint jamb exact actual foreground');}}
 diagnostic.paintJambs={eligibleRelaySeeds:capSeeds.length,distinctAttempts:capSerial,...capStats};console.log('WINDOW_PAINT_JAMB_DIAGNOSTIC '+JSON.stringify(diagnostic.paintJambs));diagnostic.sourceRanked=rows.length;diagnostic.closest.sort((a,b)=>b.rows.reduce((n,x)=>n+x.near,0)-a.rows.reduce((n,x)=>n+x.near,0)||a.rows.reduce((n,x)=>n+x.spill,0)-b.rows.reduce((n,x)=>n+x.spill,0));diagnostic.closest=diagnostic.closest.slice(0,5);
 console.log('WINDOW_RELAY_SOURCE_DIAGNOSTIC '+JSON.stringify(diagnostic));rows.sort((a,b)=>b.s.match-a.s.match||b.e.gain-a.e.gain||a.o.added.length-b.o.added.length);
 let chosen=null;
 for(const {o,s} of rows.slice(0,36)){
  const c=Insert.merge(start,o);if(!c||!B.audit(c.placements).complete||!B.verifyRoundTrip(c.placements).unchanged||!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions)||!guard.compare(c).eligible||!nominal.compare(start,c).eligible||!depth.compare(start,c).eligible||!exact.compare(start,c).eligible||!clash.screen(start.placements,c.placements).eligible){no('full source/nominal/roles');continue;}
  try{verifyRelay(start,o,c);}catch(e){no('exact relay attachment replay');continue;}
  const access=await Access.review({id:'window-brick-relay-paint-jamb',placements:c.placements},console.log);if(access.report.stats.residualParts!==0||!access.chaptersLdr){no('provisional access');continue;}
  const proof=Insert.selectedProof(start,c,prep,obs,mesh,o.primary);chosen={candidate:c,access,proof,relay:o.relays,paintJambs:o.paintCaps??[],physicalFitCertified:false,independentCADAccepted:false};break;
 }
 const final=chosen?.candidate??start,holdout=independent('hatchback',start,final,mesh),eligible=!!chosen&&holdout.nonRegression,report={starting:start.placements.length,ending:final.placements.length,selected:!!chosen,eligible,diagnostic,holdout,physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,transparentGlassVerified:false,releaseEligible:false};
 fs.writeFileSync(P.join(out,'window-relay-report.json'),JSON.stringify(report));if(chosen)fs.writeFileSync(P.join(out,'window-relay-candidate.json'),JSON.stringify({...chosen,report}));
 console.log('WINDOW_RELAY_RESULT '+JSON.stringify({starting:report.starting,ending:report.ending,selected:report.selected,eligible,diagnostic:{...diagnostic,closest:diagnostic.closest.slice(0,2)},holdout:holdout.rows.map(x=>({...x,roleDeltas:x.roleDeltas.filter(q=>!same(q.before,q.after))})),physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});

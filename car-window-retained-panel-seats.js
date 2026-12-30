/* Original lowwedge: exact supported small source-window detail on the
 * independently identified blocking panel. No free unsupported pose is accepted. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),N=require('./car-nine-view-evaluation'),I=require('./car-source-window-insert-research'),W=require('./car-registered-window-colour'),G=require('./car-native-sloped-window-research'),E=require('./car-exact-source-evaluator'),D=require('./car-hull-surface-depth'),FV=require('./car-fascia-visibility'),Clash=require('./cad-graft-source-clash'),Acc=require('./car-accuracy'),Shape=require('./car-shape-review'),Skin=require('./car-exterior-skin'),Body=require('./car-scale-bodywork'),Access=require('./car-candidate-access'),Support=require('./car-nominal-support-paths'),H=require('./car-access-sha256'),Previous=require('./car-source-selected-window-carrier');
const flags={physicalFitCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,independentCADAccepted:false,semanticRecognitionCertified:false,heldOutUsedForSelection:false,releaseEligible:false},dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,r=a=>a.map(round),add=(a,b,s=1)=>a.map((x,i)=>round(x+s*b[i])),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),mirror=p=>[p[0],p[1],-p[2]||0],overlap=(a,b)=>a.some(c=>b.some(d=>C.cellOverlap(c,d))),k=p=>JSON.stringify([p.part,r(p.position),p.axis,p.along]),match=(a,b)=>Object.entries(a).every(([k,v])=>b[k]===v);
function verifyBlocker(job,diagnostic){
 const parent=job.incumbent,hash=H.hash(JSON.stringify(parent.placements));
 if(diagnostic.summary?.parentHash!==hash||diagnostic.candidate!==null||diagnostic.releaseEligible!==false)throw Error('Exact blocker diagnostic required');
 const lists=diagnostic.summary.stats.map(s=>s.blockerSets?.[0]?.blockers);if(lists.length!==3||lists.some(x=>x?.length!==1||x[0].base||x[0].role!=='body'))throw Error('No unique body blocker');
 const id=lists[0][0].id;if(!lists.every(x=>x[0].id===id))throw Error('Blocker identity changed');
 const p=parent.placements.find(p=>p.id===id);if(!p||p.part!=='15458'||job.base.placements.some(r=>r.id===id))throw Error('Exact removable body panel required');
 return p;
}
function options(parent,old,panel){
 const host=C.place(panel),used=new Set(old.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),cells=parent.placements.map(C.place).filter(p=>!p.rod).flatMap(p=>p.cells),stats={freeBores:0,poses:0,nominalFree:0,mirrored:0},rows=[],seen=new Set();let n=0;
 const roots=old.mates.filter(m=>m.host===panel.id);
 if(roots.length!==2||roots.some(m=>m.type!=='pin-joint')||new Set(roots.map(m=>m.port)).size!==2)throw Error('Retained body panel not independently dual-seated');
 for(const t of host.ports.filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id))){
  if(Math.abs(t.axis[0])!==1)continue;stats.freeBores++;
  for(const normal of dirs.filter(a=>Math.abs(dot(a,t.axis))===1&&a[0]===-1)){
   const pos=add(t.center,normal,.5);
   for(const axis of dirs)for(const along of dirs){
    if(dot(axis,along)!==0)continue;
    const skin=raw('window-detail-skin-'+n,'54200',pos,axis,along),q=C.place(skin);if(q.sockets.length!==1||!same(q.sockets[0].normal,normal)||!same(r(q.sockets[0].center),pos))continue;
    const sig=k(skin);if(seen.has(sig))continue;seen.add(sig);stats.poses++;
    if(overlap(q.cells,cells)||!q.cells.every(c=>Body.reserveFits(parent,c.box)))continue;
    const pin=Previous.studPinFor(q.sockets[0],'window-detail-pin-'+n++),s=C.place(pin).studs[0];if(!same(r(pin.position),r(t.center))||!same(r(s.center),pos))continue;
    rows.push({skin,pin,port:t,added:[pin,skin],roots:[{type:'stud-pin-joint',shaft:pin.id,host:panel.id,port:t.index},{type:'stud-clutch',shaft:pin.id,host:skin.id,stud:s.id,socket:q.sockets[0].id}]});stats.nominalFree++;
   }
  }
 }
 const map=new Map(rows.map(x=>[k(x.skin),x])),groups=[],pairSeen=new Set();
 for(const a of rows){if(a.skin.position[2]===0)continue;const q=Previous.mirroredSkin(a.skin,'mirror-test');if(!q)continue;const b=map.get(k(q));if(!b||a.port.id===b.port.id)continue;const sig=[k(a.skin),k(b.skin)].sort().join('|');if(pairSeen.has(sig))continue;pairSeen.add(sig);
   if(overlap(C.place(a.skin).cells,C.place(b.skin).cells))continue;groups.push({added:[...a.added,...b.added],skins:[a.skin.id,b.skin.id],roots:[...a.roots,...b.roots],portIds:[a.port.id,b.port.id],partKeys:[k(a.skin),k(b.skin)]});
 }
 stats.mirrored=groups.length;return {groups,stats};
}
async function run(job,diagnostic,mesh,log=()=>{}){
 const parent=job.incumbent,old=C.validateAssembly(parent.placements),panel=verifyBlocker(job,diagnostic),hash=H.hash(JSON.stringify(parent.placements));if(!old.ok)throw Error('Exact connected native original required');
 const prep=N.prepare(job.target,job.source),evidence=W.fromIntake(job.source,job.observedWindows,prep),views=I.validateEvidence(prep,evidence),rank=I.sourceRanks(parent,views,mesh),ground=parent.mount.groundPlaneStuds??0,exact=E.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),depth=D.ranker(prep,mesh,ground),retained=FV.create(parent,prep,mesh),clash=Clash.create(mesh),baseRoots=job.base.placements.map(p=>p.id).filter(id=>parent.placements.some(p=>p.id===id)),support=Support.graph(parent.placements,baseRoots),a=options(parent,old,panel),summary={starting:parent.placements.length,ending:parent.placements.length,panel:{id:panel.id,part:panel.part,position:panel.position,axis:panel.axis,along:panel.along,originalMates:old.mates.filter(m=>m.host===panel.id)},stats:{...a.stats,sourceRanked:0,nominal:0,exact:0},reject:{},best:[],ranked:0,...flags},no=k=>summary.reject[k]=(summary.reject[k]??0)+1,ranked=[];
 for(const o of a.groups){const score=rank({...o,primary:'front'}),primary=G.choosePrimary(score.rows);summary.best.push({parts:o.added.map(p=>[p.part,p.position,p.axis,p.along]),primary,match:score.match,rows:score.rows});if(primary){summary.stats.sourceRanked++;ranked.push({...o,primary,match:score.match});}else no('sourceColourDepth');}
 summary.best.sort((a,b)=>Number(!!b.primary)-Number(!!a.primary)||b.match-a.match);summary.best=summary.best.slice(0,8);
 const candidates=ranked.slice(),valid=[];
 for(let i=0;i<ranked.length;i++)for(let j=i+1;j<ranked.length;j++){const a=ranked[i],b=ranked[j];if(a.portIds.some(x=>b.portIds.includes(x))||a.added.some(p=>b.added.some(q=>p.id===q.id)))continue;const o={added:[...a.added,...b.added],skins:[...a.skins,...b.skins],roots:[...a.roots,...b.roots],primary:'front'},score=rank(o);const p=G.choosePrimary(score.rows);if(p)candidates.push({...o,primary:p,match:score.match});if(candidates.length>=240)break;}
 candidates.sort((a,b)=>b.match-a.match||a.added.length-b.added.length);
 for(const o of candidates.slice(0,100)){
   if(parent.placements.length+o.added.length>C.LEGACY_GENERATION_MAX){no('capacity');continue;}const n=I.merge(parent,o);if(!n){no('nominal');continue;}const v=C.validateAssembly(n.placements);
   if(v.mates.length!==old.mates.length+o.roots.length||!o.roots.every(m=>v.mates.some(q=>match(m,q)))||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){no('exactMates');continue;}summary.stats.nominal++;
   const q=exact.compare(parent,n);if(!q.eligible||!q.foreground?.eligible||q.foreground.guardedViews!==4||!nominal.compare(parent,n).eligible||!depth.compare(parent,n).eligible||!retained.compare(n).eligible||!clash.screen(parent.placements,n.placements).eligible||!Acc.protectExterior(parent,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(parent).regions,Shape.regionalReview(n).regions)||!Support.compare(support,Support.graph(n.placements,baseRoots,support.targets)).nonRegression){no('sourceSupportClash');continue;}summary.stats.exact++;valid.push({n,o});
 }
 summary.ranked=valid.length;
 for(const q of valid.slice(0,6)){const access=await Access.review({id:'native-small-window-on-retained-panel',placements:q.n.placements},log);if(access.report.stats.residualParts!==0||!access.chaptersLdr||access.placementHash!==H.hash(JSON.stringify(q.n.placements))||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){no('provisionalAccess');continue;}if(H.hash(JSON.stringify(parent.placements))!==hash||!same(q.n.mount,parent.mount)||!same(q.n.featureCues,parent.featureCues))throw Error('Frozen original changed');
   const proof=I.selectedProof(parent,q.n,prep,evidence,mesh,q.o.primary);return {candidate:q.n,access,summary:{...summary,ending:q.n.placements.length,...proof},...flags};}
 return {candidate:null,access:null,summary:{...summary,reason:'No exact native small window on retained free panel seats passed every gate.'},...flags};
}
module.exports={run,verifyBlocker,options};

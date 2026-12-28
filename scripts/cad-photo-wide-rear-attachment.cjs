/* Original photo-derived rigid rear drive mounting feasibility. Source-only;
 * no body, assembly, continuous motion, steering, strength or physical claim. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),H=require('node:crypto'),S=require('./wide-through-key-shaft-research.cjs'),D=require('../car-direct-rear-axle'),R=require('../car-rear-mount-registration'),C=require('../connections'),B=require('../cad-bridge'),Pack=require('../car-packaging'),V=require('../car-vehicle-target'),F=require('./cad-direct-axle-hard-stops.cjs'),G=require('./cad-differential-source.cjs'),L=require('../ldraw-preview');
const [folder,input,out]=process.argv.slice(2),photo=JSON.parse(fs.readFileSync(input)),{plan,target,base}=photo,track=plan.dimensions.trackStuds,flags={physicalFitCertified:false,ordinaryAssemblyAccepted:false,workingDriveAccepted:false,steeringAccepted:false,bodyIntegrated:false,continuousMotionAccepted:false},r=n=>Math.round(n*1e6)/1e6||0,E=2e-6,hit=(a,b)=>a.min.every((x,i)=>Math.min(a.max[i],b.max[i])-Math.max(x,b.min[i])>E),copy=x=>JSON.parse(JSON.stringify(x)),hash=x=>H.createHash('sha256').update(x).digest('hex');
const report={profile:photo.profile,targetTrackStuds:track,requestedRearAxleStuds:plan.dimensions.axlesStuds[1],wheelDiameterMm:base.wheelProposal.diameterMm,attempts:[],selected:null,...flags};
fs.mkdirSync(out,{recursive:true});function save(){fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PHOTO_REAR_REGISTRATION '+JSON.stringify(report));}
function free(raw,v,owners){const used=new Set(v.mates.filter(m=>Number.isInteger(m.port)&&['pin-joint','free-rotation','keyed','stud-pin-joint'].includes(m.type)).map(m=>m.host+'/'+m.port));return raw.filter(x=>!owners||owners.has(x.id)).flatMap(p=>C.place(p).ports.filter(x=>x.type==='round'&&Math.abs(x.depth-1)<E&&!used.has(p.id+'/'+x.index)).map(x=>({id:p.id,index:x.index,center:x.center,axis:x.axis}))); }

function run(){
 if(base.wheelProposal.diameterMm!==81.6||!S.tracks.includes(track)){report.reason='Source wheel/track not supported';return;}
 let q;try{q=S.assess(track);}catch(e){report.reason='Source axle withheld: '+e.message;return;}
 const oldMesh=F.meshLoader(folder),b=G.bundle(folder,'6538a');A.equal(hash(b.files[b.root]),'c21ee0b9cca30230140f0301a6c9553590209beb1266d97fb3ad8e956d68db1b');A.equal(hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),'c8ae473afbb306e004ac4690aad2713e52f358343631f0cfabaa63c2c3666f6d');const sleeve=L.parse(b),mesh=x=>x.modelId==='6538a'&&x.sourceOnlyThroughKey===true?sleeve:oldMesh(x);
 const neutral=S.pose(q),poses=[neutral];for(const p of D.poses)for(const a of [-.5,.5])for(const b of [-.5,.5])for(const x of ['minimum','maximum'])for(const y of ['minimum','maximum'])poses.push(S.pose(q,p,[a,b],[x,y]));for(let mask=0;mask<16;mask++)poses.push(S.pose(q,'neutral',[0,0],['neutral','neutral'],Array.from({length:4},(_,i)=>mask&(1<<i)?.5:-.5)));A.equal(poses.length,193);
 const native=x=>G.bounds(G.triangles(mesh(x),x)),units=b=>({min:[b.min[0]/20,-b.max[1]/20,-b.max[2]/20],max:[b.max[0]/20,-b.min[1]/20,-b.min[2]/20]}),shapes=raw=>{const a=B.audit(raw);A(a.complete&&!a.researchOnly);return a.records.map(x=>({id:x.id,box:units(native(x))}));};
 const moving=new Set(),ms=neutral.records.map((p,i)=>{const n=native(p),lo=n.min.slice(),hi=n.max.slice();for(const d of poses){const x=d.records[i];A.equal(p.id,x.id);A.deepEqual(p.matrix,x.matrix);const delta=x.position.map((v,j)=>v-p.position[j]);if(delta.some(v=>Math.abs(v)>E))moving.add(p.id);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],n.min[j]+delta[j]);hi[j]=Math.max(hi[j],n.max[j]+delta[j]);}}return {id:p.id,box:units({min:lo,max:hi}),neutral:units(n),moving:moving.has(p.id)};});
 const vq=C.validateAssembly(q.raw);A(vq.ok);const hostIds=new Set(q.raw.filter(p=>!moving.has(p.id)&&!C.place(p).rod&&/^(?:common-cross-|(?:left|right)-(?:fixed-|outer-bearing)|input-(?:root|station|middle))/.test(p.id)).map(p=>p.id)),a=free(q.raw,vq,hostIds);
 const staticMount=base.mount,axisY=staticMount.wheelAxisHeightStuds,actualRear=staticMount.actualAxlesStuds?.[1]??base.placements.find(x=>x.id==='rim-1-1').position[0],frontIds=base.placements.filter(p=>/^(?:mount-frame-0(?:-|$)|mount-frame-pin-0-|mount-axle-0-|rim-0-|tyre-0-|mount-(?:inboard|outboard)-stop-0-|mount-spacer-0-)/.test(p.id)).map(x=>'frame-'+x.id),frontWheelIds=frontIds.filter(x=>/frame-(rim|tyre)-/.test(x));A.equal(frontWheelIds.length,4);
 const rearIds=new Set(base.placements.filter(p=>/^(?:mount-frame-1(?:-|$)|mount-frame-pin-1-|mount-axle-1-|rim-1-|tyre-1-|mount-(?:inboard|outboard)-stop-1-|mount-spacer-1-)/.test(p.id)).map(x=>x.id));const stripped=base.placements.filter(p=>!rearIds.has(p.id));A(stripped.length<base.placements.length);A(C.validateAssembly(stripped).ok,'Removing old rear mounts unexpectedly splits chassis');
 report.originalStaticParts=base.placements.length;report.removedRearModuleParts=[...rearIds];report.sourceModuleParts=q.records.length;report.moduleStationaryPortCount=a.length;report.moduleMovingSourceParts=moving.size;report.originalFrontWheelCentres=base.placements.filter(x=>/^tyre-0-/.test(x.id)).map(x=>x.position);report.originalRearAxleStuds=actualRear;
 // Body hull is a visible-surface estimate and does not include undercarriage.
 // A separately recorded conservative corridor is derived from the *original*
 // axle positions and rail width. Only behind the front axle, before the rear
 // axle, above 1.5 studs ground, below the wheel axis, and within original rail
 // width. Every positively overlapped grid cell is checked against either
 // original body voxels or the exact clipped corridor; no body score is changed.
 const corridor={min:[staticMount.actualAxlesStuds[0]+1,1.5,-base.dimensions.railWidthStuds/2],max:[actualRear-1,axisY-staticMount.groundPlaneStuds,base.dimensions.railWidthStuds/2]};
 report.underfloorCorridor={...corridor,basis:'separate engineering research assumption, original axle span and rail width, 1.5 stud minimum static clearance; not observed photo body'};
 function unionScreen(b){
   const g=target.grid,p=V.PITCH,lo=b.min.map(x=>Math.floor(x/p)),hi=b.max.map(x=>Math.ceil(x/p)),inside=c=>c.min.every((x,i)=>x>=corridor.min[i]-E&&c.max[i]<=corridor.max[i]+E);
   let samples=0,body=0,underfloor=0,outside=0;
   for(let x=lo[0];x<hi[0];x++)for(let y=lo[1];y<hi[1];y++)for(let z=lo[2];z<hi[2];z++){
     const a=[x,y,z],cell={min:a.map((v,i)=>Math.max(v*p,b.min[i])),max:a.map((v,i)=>Math.min((v+1)*p,b.max[i]))};
     if(cell.min.some((v,i)=>cell.max[i]-v<=E))continue;samples++;
     if(a.every((v,i)=>v>=g.lo[i]&&v<g.hi[i])&&g.cells[((x-g.lo[0])*g.n[1]+y-g.lo[1])*g.n[2]+z-g.lo[2]])body++;
     else if(inside(cell))underfloor++;else outside++;
   }
   return {samples,body,underfloor,outside,inside:samples>0&&outside===0};
 }
 A(unionScreen({min:[corridor.min[0],1.6,-.2],max:[corridor.min[0]+.1,1.7,.2]}).inside);
 A(!unionScreen({min:[corridor.min[0],-.7,-.2],max:[corridor.min[0]+.1,-.6,.2]}).inside);
 function screen(route,rs,t){let ss;try{ss=shapes(route.pieces);}catch(e){return null;}const expected=new Set(route.expected.map(m=>m.shaft+'/'+m.host));if(ss.some(p=>ms.concat(rs).some(z=>!expected.has(p.id+'/'+z.id)&&hit(p.box,z.box))))return null;const world=p=>{const x=p.box.min.map((v,i)=>v*t.signs[i]+t.mid[i]),y=p.box.max.map((v,i)=>v*t.signs[i]+t.mid[i]);return {min:x.map((v,i)=>Math.min(v,y[i])-(i===1?staticMount.groundPlaneStuds:0)),max:x.map((v,i)=>Math.max(v,y[i])-(i===1?staticMount.groundPlaneStuds:0))};};const hull=ss.map(p=>({id:p.id,bounds:world(p),...unionScreen(world(p)),bodyOnly:Pack.hullBox(target,world(p),true)}));return {shapes:ss,hull,insideTarget:hull.every(p=>p.inside)};}
 const key=m=>JSON.stringify(m),preserve=(v,keep)=>{const set=new Set(v.mates.map(key));return keep.every(m=>set.has(key(m)));},expected=(v,rows)=>rows.every(m=>v.mates.some(x=>x.shaft===m.shaft&&x.host===m.host&&x.port===m.port&&x.type==='pin-joint'));
 function rename(route,n){const ids=new Set(route.pieces.map(x=>x.id)),id=x=>ids.has(x)?'mount-link-'+n+'-'+x:x;return {pieces:route.pieces.map(x=>({...x,id:id(x.id)})),expected:route.expected.map(x=>({...x,shaft:id(x.shaft),host:id(x.host)})),hosts:route.hosts};}
 const xs=[...new Set([plan.dimensions.axlesStuds[1],actualRear])];for(const rearX of xs){
  const t={mid:[rearX,axisY,0],signs:[-1,1,-1]},row={rearX,offsetFromRequestedStuds:r(rearX-plan.dimensions.axlesStuds[1]),routeCount:0,sourceClear:0,insideTarget:0,nominalRoutes:0,connectedPairs:0};report.attempts.push(row);
  let reg;try{reg=R.registerFrame({placements:stripped},t,[0,0,0]);}catch(e){row.reason=e.message;continue;}
  const rr=R.retain(reg,ms);row.sourceRemoved=rr.removed;row.validRemainder=rr.validRemainder;row.components=rr.validation?.components.map(x=>x.length)??[];if(!rr.validRemainder){row.reason='Retained nominal chassis invalid';continue;}
  const component=rr.validation.components.find(c=>frontIds.every(id=>c.includes(id)));if(!component){row.reason='All original front wheel and mounting parts cannot remain in one connected frame';continue;}
  const kept=new Set(component),raw=rr.raw.filter(x=>kept.has(x.id)),rs=rr.source.filter(x=>kept.has(x.id)),v=C.validateAssembly(raw);A(v.ok);row.retained=raw.length;row.detachedDiscarded=rr.raw.filter(x=>!kept.has(x.id)).map(x=>x.id);
  const baseRaw=q.raw.concat(raw),keep=vq.mates.concat(v.mates),ports=free(raw,v).filter(p=>p.center[0]>=-12&&p.center[0]<=20),simple=R.proposals(a,ports,6000),dogleg=R.doglegProposals(a,ports,6000),options={routes:simple.routes.concat(dogleg.routes),truncated:simple.truncated||dogleg.truncated};row.freeFramePorts=ports.length;row.truncated=options.truncated;row.routeCount=options.routes.length;row.simpleRoutes=simple.routes.length;row.doglegRoutes=dogleg.routes.length;
  const good=[],groups=new Set();for(const route of options.routes){const s=screen(route,rs,t);if(!s)continue;row.sourceClear++;if(!s.insideTarget){const outside=s.hull.reduce((n,x)=>n+x.outside,0),item={outside,host:route.hosts,hull:s.hull,parts:route.pieces.map(p=>[p.part,p.position])};if(!row.bestOutside||outside<row.bestOutside.outside)row.bestOutside=item;continue;}row.insideTarget++;const n=C.validateAssembly(baseRaw.concat(route.pieces));if(n.issues.some(x=>x.code!=='DISCONNECTED')||!preserve(n,keep)||!expected(n,route.expected))continue;row.nominalRoutes++;const key=JSON.stringify(route.hosts);if(!groups.has(key)){groups.add(key);good.push({...route,ss:s.shapes});}if(good.length>=48)break;}
  if(good.length<2){row.reason='No two unique source-clear body-or-underfloor-corridor nominal bridges';continue;}
  const pairs=[];pairSearch:for(let i=0;i<good.length;i++)for(let j=i+1;j<good.length;j++){const u=good[i],w=good[j];if(u.hosts[0]===w.hosts[0]&&u.hosts[1]===w.hosts[1]||u.hosts[2]===w.hosts[2]&&u.hosts[3]===w.hosts[3]||u.ss.some(p=>w.ss.some(z=>hit(p.box,z.box))))continue;
   const x=rename(u,0),y=rename(w,1),routes=x.pieces.concat(y.pieces),rawAll=baseRaw.concat(routes),valid=C.validateAssembly(rawAll);if(!valid.ok||valid.components.length!==1||!preserve(valid,keep)||!expected(valid,x.expected.concat(y.expected)))continue;row.connectedPairs++;pairs.push({rawAll,valid,routes,hostPorts:[u.hosts,w.hosts]});if(pairs.length>=8)break pairSearch;} 
  if(!pairs.length){row.reason='No independently seated two-bridge pair';continue;}
  for(const p of pairs){const frame=B.audit(raw.concat(p.routes));A(frame.complete&&!frame.researchOnly);const mates=p.valid.mates.concat(q.mates.filter(x=>x.type==='through-key-source-research')),partSet=new Set(frame.records.map(x=>x.id)),cache=new Map(),states=[];
   const full=d=>({...d,records:d.records.concat(frame.records),candidate:{mates,pinionRetained:q.parent.pinionRetained}});
   // The untouched front rim has an intended half-bush at its exact axial
   // stop plane. Classify only explicit source-proven boundary contacts.
   // A legacy baseline intersection is not a blanket exemption.
   const frontProofs=[];for(const sign of [-1,1]){
     const rimId='frame-rim-0-'+sign,rim=frame.records.find(x=>x.id===rimId);A(rim&&rim.modelId==='44772');
     for(const collar of frame.records.filter(x=>x.id===('frame-mount-outboard-stop-0-'+sign)||x.id===('frame-mount-inboard-stop-0-'+sign)||x.id.startsWith('frame-mount-spacer-0-'+sign+'-'))){
       A((collar.part==='4265c'&&collar.modelId==='32123a')||(collar.part==='3713'&&collar.modelId==='3713'),'Unexpected static front collar: '+JSON.stringify([collar.part,collar.modelId]));
       const axisSign=rim.matrix[8],kind=(collar.position[2]-rim.position[2])*axisSign>0?'outer':'inner',aliasRim={...rim,id:'left-wheel-rim'},aliasCollar={...collar,id:'left-wheel-'+kind+'-collar'},a={id:aliasRim.id,t:G.triangles(mesh(rim),rim)},b={id:aliasCollar.id,b:native(collar)};
       const proof=F.wheelStopProof(a,b,{fixture:q.fixture,records:[aliasRim,aliasCollar]});
       if(proof)frontProofs.push({...proof,pair:[rimId,collar.id].sort().join('/'),originalFrontPlacement:true});
     }
   }
   const boundaries=new Set(frontProofs.filter(p=>p.boundary&&!p.intrusion).map(p=>p.pair));
   if(frontProofs.some(p=>p.intrusion)||frontProofs.filter(x=>x.pair.includes('outboard-stop')).length!==2){(row.failedSourcePairs??=[]).push({hostPorts:p.hostPorts,frontProofs,reason:'Original front axial source stop intrusion or missing exact proof'});continue;}
   let failed=false;for(let i=0;i<poses.length;i++){const d=full(poses[i]),f=F.finite(d,mesh,cache,i?partSet:null),newNonmate=f.nonMating.filter(x=>!boundaries.has(x.pair)&&(i===0||x.pair.split('/').some(id=>partSet.has(id))));const row={pose:d.pose,nonMating:newNonmate,wheelStops:f.wheelStopProofs.length,retentionIntrusion:f.wheelStopProofs.some(x=>x.intrusion)};states.push(row);if(newNonmate.length||row.wheelStops!==4||row.retentionIntrusion){failed=true;break;}}
   if(failed){(row.failedSourcePairs??=[]).push({hostPorts:p.hostPorts,witness:states.at(-1),frontProofs});continue;}
   const d=full(neutral),ground=staticMount.groundPlaneStuds,worldRecords=d.records.map(x=>({...x,position:x.position.map((v,i)=>r(v*t.signs[i]+[t.mid[0]*20,-t.mid[1]*20,-t.mid[2]*20][i])),matrix:x.matrix.map((v,i)=>r(v*t.signs[Math.floor(i/3)]))}));const sourceMin=worldRecords.map(x=>({id:x.id,b:native(x)})),nonWheel=sourceMin.filter(x=>!/(?:-wheel-(?:rim|tyre)$|^frame-(?:rim|tyre)-0-)/.test(x.id)),tyres=sourceMin.filter(x=>/(?:-wheel-tyre$|^frame-tyre-0-)/.test(x.id));A.equal(tyres.length,4);const floor=Math.max(...tyres.map(x=>x.b.max[1])),minimumGround=Math.min(...nonWheel.map(x=>floor-x.b.max[1]));if(minimumGround<.5){row.reason='Merged chassis source ground clearance failed';continue;}
   const excluded=sourceMin.filter(x=>/(?:-wheel-(?:rim|tyre)$|^frame-(?:rim|tyre)-0-)/.test(x.id)),excludedIds=new Set(excluded.map(x=>x.id)),outside=sourceMin.filter(x=>!excludedIds.has(x.id)).filter(x=>{const b=units(x.b);b.min[1]-=ground;b.max[1]-=ground;return !Pack.hullBox(target,b,true).inside;}).map(x=>x.id);
   report.selected={rearX,originalFrontMountPreserved:true,frontTrackStuds:Math.abs(report.originalFrontWheelCentres[0][2]-report.originalFrontWheelCentres[1][2]),rearTrackStuds:track,sourceRecords:d.records.length,nominalRecords:p.rawAll.length,exactFiniteCrossSamples:states.length,minimumStaticGroundMarginLdu:minimumGround,routePorts:p.hostPorts,addedBridgeParts:p.routes,nonWheelSourceBoundsOutsideTarget:outside,allSourceCrossPairsClear:true,frontSourceAxialStopProofs:frontProofs,frontSourceBoundaryContacts:[...boundaries],underfloorCorridorAssumed:true,visibleBodyNonRegressionAccepted:false,...flags};
   fs.writeFileSync(P.join(out,'records.json'),JSON.stringify({records:worldRecords,mates,selected:report.selected},null,2));fs.writeFileSync(P.join(out,'neutral.ldr'),['0 PHOTO-DERIVED REGISTERED RIGID REAR DRIVE SOURCE RESEARCH ONLY - NOT FOR ASSEMBLY',...worldRecords.map(p=>'1 '+[p.colour,...p.position,...p.matrix,p.modelId+'.dat'].join(' '))].join('\n')+'\n');return;
  }
 }
 report.reason='No eligible attachment in bounded search; source and target constraints retained.';
}
try{run();}catch(e){report.reason=e.message;report.diagnosticStack=e.stack;save();throw e;}save();

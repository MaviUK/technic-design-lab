// Hash-pinned real-source neutral mounting search; compressed coil geometry is intentionally withheld.
const assert=require('node:assert/strict'),Q=require('../car-compact-shock-mount-search'),A=require('../car-compact-swing-input'),P=require('../parts'),N=require('../cad-native-parts'),C=require('../connections'),K=require('../car-articulated-joint-kinematics'),B=require('./cad-compact-input-continuous-source.cjs'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview'),M=require('./cad-bevel-mesh.cjs'),fs=require('fs'),crypto=require('crypto');
const E=1e-5,sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),scale=(a,s)=>a.map(x=>x*s),tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,parallelX=a=>Math.abs(a[0])>1-E&&Math.abs(a[1])+Math.abs(a[2])<E,cols=(x,y,z)=>[0,1,2].flatMap(i=>[x[i],y[i],z[i]]),near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<E),norm=a=>scale(a,1/Math.hypot(...a)),key=a=>a.map(round).join(',');
const fixtures=Object.freeze({'56':{wheelDiameterMm:56,trackStuds:24,verticalTravelEachWayStuds:.575},'81':{wheelDiameterMm:81.6,trackStuds:24,verticalTravelEachWayStuds:.75}});
function run(folder,fixture,variant=null,options={}){
assert(Object.hasOwn(fixtures,fixture),'Unknown exact synthetic shock mount fixture');
const o=fixtures[fixture],route='side-local-stopped',d=options.nominalOnly&&options.original&&variant?{...options.original,records:options.original.records.filter(r=>!require('../car-compact-input-support-search').changed.includes(r.id)).concat(variant.records)}:variant?require('../car-compact-input-support-search').diagnostic(o,variant,'neutral'):A.diagnostic(o,'neutral',null,route),q=d.candidate,by=new Map(d.records.map(r=>[r.id,r]));
function portData(r){const n=N.parts[r.part];if(!n||!P.byId[r.part])return null;let c;try{c=C.place({id:r.id,part:r.part,position:[0,0,0],axis:[0,0,1],along:[1,0,0]});}catch(e){return null;}const R=K.mm(r.matrix,tr(n.matrix)),transform=(v,axis=false)=>(axis?K.mv(R,v):add(r.position,K.mv(R,sub(scale(v,20),n.offset)))).map(round);return {c,n,R,transform};}
const ports=[],rods=[];
for(const r of d.records){const t=portData(r);if(!t)continue;const {c,transform}=t;if(c.rod){const p=transform(c.rod.center),a=transform(c.rod.axis,true);rods.push({id:r.id,p,a,length:c.rod.length*20});}if(!['beam','connector','bent-beam','frame'].includes(c.def.kind))continue;for(const p of c.ports){const a=transform(p.localAxis,true);if(!parallelX(a)||p.type!=='round'||p.depth!==1)continue;ports.push({id:r.id+':'+p.index,host:r.id,part:r.part,p:transform(p.localCenter),axis:a,moving:B.motionSide(r),occupied:[]});}}
for(const p of ports)for(const r of rods){if(!parallelX(r.a))continue;if(Math.hypot(p.p[1]-r.p[1],p.p[2]-r.p[2])>E)continue;if(Math.abs(p.p[0]-r.p[0])<r.length/2+10-E)p.occupied.push(r.id);}
const free=ports.filter(p=>!p.occupied.length),fixed=free.filter(x=>!x.moving),lower=[];
function rmake(id,modelId,position,matrix,movingSide=null){return {id,part:modelId,modelId,position:position.map(round),matrix:matrix.map(round),colour:'7',movingSide};}
function pin(id,modelId,position,direction=1,movingSide=null){return rmake(id,modelId,position,direction===1?K.I:[-1,0,0,0,1,0,0,0,-1],movingSide);}
for(const m of free.filter(x=>x.moving))for(const s of [-1,1]){const eye=add(m.p,[s*20,0,0]);lower.push({id:m.id+':'+s,side:m.moving,eye,hosts:[m.host],record:pin('lower-pin','3673',add(m.p,[s*10,0,0]),s,m.moving),replace:null,method:'unused-round-port'});}
const groups=new Map();for(const p of ports.filter(x=>x.moving))for(const id of p.occupied){if(!/moving-mount-pin-/.test(id))continue;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(p);}
for(const [id,ps] of groups){if(ps.length!==2||ps[0].moving!==ps[1].moving)continue;ps.sort((a,b)=>a.p[0]-b.p[0]);if(ps[1].p[0]-ps[0].p[0]!==20)continue;const old=by.get(id);for(const s of [-1,1]){const out=ps[s===1?1:0],eye=add(out.p,[s*20,0,0]);lower.push({id:id+':'+s,side:out.moving,eye,hosts:ps.map(p=>p.host),record:pin(id,'6558',add(old.position,[s*10,0,0]),s,out.moving),replace:id,method:'three-layer-pin'});}}
function bracketPlacements(hosts=fixed,ids=['32523','32316','32524','40490','32525','41239','32278','32140','32526'],restrictFace=null){const out=new Map();for(const id of ids){const n=N.parts[id],c=C.place({id:'b',part:id,position:[0,0,0],axis:[0,0,1],along:[1,0,0]}),ps=c.ports.filter(p=>p.type==='round'&&p.depth===1&&near(p.localAxis,[0,0,1]));for(const z of [[1,0,0],[-1,0,0]])for(const x of [[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const R=cols(x,K.cross(z,x),z),matrix=K.mm(R,n.matrix),rel=ps.map(p=>({i:p.index,p:K.mv(R,scale(p.localCenter,20)).map(round)}));for(const host of hosts)for(const rp of rel)for(const s of (restrictFace===null?[-1,1]:[restrictFace])){const origin=sub(add(host.p,[s*20,0,0]),rp.p),pos=add(origin,K.mv(R,n.offset)),r=rmake('upper-bracket',id,pos,matrix),matches=[],open=[];for(const p of rel){const world=add(origin,p.p),hs=hosts.filter(h=>near(h.p,add(world,[-s*20,0,0])));if(hs.length===1)matches.push({host:hs[0],p:world,i:p.i});else open.push({p:world,i:p.i});}if(matches.length<2)continue;const k=[id,key(pos),key(matrix),s].join(':');if(out.has(k))continue;out.set(k,{id:k,r,matches,open,face:s});}}}return [...out.values()];}
const pars=Object.fromEntries(['negative','positive'].map(s=>[s,Q.parameters(s,q.base.parent,o.verticalTravelEachWayStuds)]));
function motion(side,point,t){return Q.moved(point,pars[side],t);}
const spanCache=new Map();
function span(lower,upper){const neutral=Math.hypot(lower.eye[1]-upper[1],lower.eye[2]-upper[2]);if(neutral<Q.policy.minimumSpanLdu||neutral>Q.policy.maximumSpanLdu)return null;
 const id=lower.side+':'+key(lower.eye)+':'+key(upper);
 if(!spanCache.has(id)){const p=Q.range(lower.eye,upper,pars[lower.side]);spanCache.set(id,p.ok?p:null);}return spanCache.get(id);
}
const cache=new Map(),bundleCache=new Map(),hash=x=>crypto.createHash('sha256').update(x).digest('hex'),bundle=id=>{if(!bundleCache.has(id))bundleCache.set(id,S.bundle(folder,id));return bundleCache.get(id);},mesh=id=>{if(!cache.has(id))cache.set(id,L.parse(['4254','4255'].includes(id)?{...bundle('73129'),root:'parts/'+id+'.dat'}:bundle(id)));return cache.get(id);};
function geom(r,idx=false){const t=S.triangles(mesh(r.modelId),r),b=S.bounds(t);return {r,t,b,index:idx?M.index(t):null};}

const overlaps=(a,b)=>a.min.every((x,i)=>x<=b.max[i]+E&&b.min[i]<=a.max[i]+E);
function faceOnly(a,b){return Math.min(a.max[0],b.max[0])-Math.max(a.min[0],b.min[0])<=E;}
function hit(g,h,{face=false}={}){if(!overlaps(g.b,h.b))return false;if(face&&faceOnly(g.b,h.b))return false;if(!h.index)h.index=M.index(h.t);return M.examine(h.index,g.t,{gap:0,stopAfterFirstIntersection:true}).intersectingPairs>0;}
function stationary(c){const b=c.b,br=geom(b.r),pins=b.matches.map((m,i)=>({m,g:geom(pin('bracket-pin-'+i,'2780',scale(add(m.p,m.host.p),.5),b.face))}));for(const h of base){if(hit(br,h,{face:true}))return {failure:'bracket/'+h.r.id};for(const p of pins){if(h.r.id===p.m.host.host)continue;if(hit(p.g,h))return {failure:'bracket-pin/'+h.r.id};}}for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++)if(hit(pins[i].g,pins[j].g))return {failure:'bracket-pin/pin'};return {br,pins,add:[br,...pins.map(p=>p.g)]};}
function shockModel(c,theta=0){const lower=motion(c.l.side,c.l.eye,theta),upper=c.eye,y=norm(sub(lower,upper)),z=[1,0,0],matrix=cols(K.cross(y,z),y,z);return [geom(rmake('shock-cylinder','4255',upper,matrix)),geom(rmake('shock-piston','4254',lower,matrix))];}
const compactIds=['32523','32316','32524','32140','32526'],allIds=['32523','32316','32524','40490','32525','41239','32278','32140','32526'];
const upperBrackets=bracketPlacements(fixed,allIds),directUpper=[];
for(const h of fixed)for(const f of [-1,1])directUpper.push({id:h.id+':'+f,eye:add(h.p,[20*f,0,0]),upperPin:pin('upper-shock-pin','3673',add(h.p,[10*f,0,0]),f),host:h.host,bracket:null});
const upperOptions=directUpper.slice();
for(const b of upperBrackets)for(const u of b.open)for(const f of [-1,1])upperOptions.push({id:b.id+':'+u.i+':'+f,eye:add(u.p,[20*f,0,0]),upperPin:pin('upper-shock-pin','3673',add(u.p,[10*f,0,0]),f),host:'upper-bracket',bracket:b});
for(const l of lower){l.bracket=null;l.replaceIds=l.replace?[l.replace]:[];}
function movingGroups(){
 const out=[],brackets=[];
 for(const side of ['negative','positive'])for(const end of ['front','rear'])for(const sign of [-1,1]){
   const hs=[];for(const [id,orig] of groups){if(!id.startsWith(side+'-'+end+'-moving-mount-pin-'))continue;const pair=orig.slice().sort((a,b)=>a.p[0]-b.p[0]);assert.equal(pair.length,2);assert.equal(pair[1].p[0]-pair[0].p[0],20);const host=pair[sign===1?1:0];hs.push({...host,pair,oldPin:id});}assert.equal(hs.length,2);
   for(const b0 of bracketPlacements(hs,compactIds,sign)){
     const b={...b0,id:b0.id+':'+side+'-'+end,r:{...b0.r,id:'moving-bracket',movingSide:side},sign,side};assert.equal(b.matches.length,2);brackets.push(b);
     const replaceIds=b.matches.map(m=>m.host.oldPin);
     for(const u of b.open)for(const f of [-1,1])out.push({id:b.id+':'+u.i+':'+f,side,eye:add(u.p,[20*f,0,0]),record:pin('lower-pin','3673',add(u.p,[10*f,0,0]),f,side),hosts:['moving-bracket'],replace:null,method:'moving-two-pin-bracket',replaceIds,bracket:b});
   }
 }return {out,brackets};
}
const moving=movingGroups(),upperCache=new Map(),lowerCache=new Map();
function movingState(b){
 const pins=b.matches.map(m=>({m,g:geom(pin(m.host.oldPin,'6558',add(by.get(m.host.oldPin).position,[b.sign*10,0,0]),b.sign,b.side))})),br=geom(b.r),replace=pins.map(p=>p.m.host.oldPin);
 for(const h of base){if(replace.includes(h.r.id))continue;if(hit(br,h,{face:true}))return {failure:'moving-bracket/'+h.r.id};for(const p of pins){if(p.m.host.pair.some(z=>z.host===h.r.id))continue;if(hit(p.g,h))return {failure:'moving-pin/'+h.r.id};}}
 if(hit(pins[0].g,pins[1].g))return {failure:'moving-pin/pin'};return {br,pins,add:[br,...pins.map(p=>p.g)]};
}
function state(c,isMoving){const b=c.bracket;if(!b)return {add:[]};const m=isMoving?lowerCache:upperCache;if(!m.has(b.id))m.set(b.id,isMoving?movingState(b):stationary({b}));return m.get(b.id);}
function rejectPair(c,loState,upState){
 const l=c.l,u=c.u,lo=geom(l.record),up=geom(u.upperPin),sh=shockModel(c),loH=new Set(l.hosts),group=[lo,up,...sh],extras=[...loState.add,...upState.add];
 for(const h of base){if(l.replaceIds.includes(h.r.id))continue;for(const g of group){if(g===lo&&loH.has(h.r.id)||g===up&&u.host===h.r.id)continue;if(hit(g,h,{face:g!==lo&&g!==up}))return g.r.id+'/'+h.r.id;}}
 for(const g of group)for(const h of extras){if(g===lo&&loH.has(h.r.id)||g===up&&h.r.id===u.host)continue;if(hit(g,h,{face:g!==lo&&g!==up}))return g.r.id+'/'+h.r.id;}
 for(const a of loState.add)for(const b of upState.add)if(hit(a,b,{face:true}))return a.r.id+'/'+b.r.id;
 if(hit(lo,up))return 'lower/upper-pin';
 for(const [i,g] of sh.entries())if(hit(g,i===0?lo:up))return g.r.id+'/opposite-pin';
 return null;
}
const eligible=[];const upperByX=new Map();for(const u of upperOptions){if(!upperByX.has(u.eye[0]))upperByX.set(u.eye[0],[]);upperByX.get(u.eye[0]).push(u);}
for(const l of [...lower,...moving.out])for(const u of upperByX.get(l.eye[0])||[]){
 if((l.side==='positive'?1:-1)*u.eye[2]<-20)continue;
 // Extended moving mounts are bounded to conventional upper-eye placement
 // and compact stationary supports. The one-bracket lane also tests
 // horizontal and under-mounted source stroke alternatives.
 if(l.bracket&&(u.eye[1]>=l.eye[1]||u.bracket&&!compactIds.includes(u.bracket.r.part)))continue;
 const sp=span(l,u.eye);if(sp)eligible.push({l,u,eye:u.eye,sp});
}
if(options.nominalOnly){
 const rows=eligible.filter(c=>c.sp.strokeReserveLdu>=1).map(c=>({side:c.l.side,lower:c.l.id,upper:c.u.id,lowerEye:c.l.eye,upperEye:c.eye,span:c.sp,upperHosts:c.u.bracket?c.u.bracket.matches.map(m=>m.host.id).sort():[c.u.host+':'+key(c.u.eye)],lowerHosts:c.l.hosts.slice().sort(),replacedPinIds:c.l.replaceIds}));
 return {fixture:o,topology:variant?.id??null,eligible:eligible.length,rows,parameters:pars,ports:free.filter(p=>!p.moving).map(p=>[p.host,p.p]),nominalOnly:true,sourceMotionAccepted:false,physicalFitCertified:false};
}
const fullEligible=eligible.length;
if(options.targetEyes){assert(Array.isArray(options.targetEyes)&&options.targetEyes.length>0);const keys=new Set(options.targetEyes.map(x=>JSON.stringify([x.side,x.lowerEye,x.upperEye])));for(let i=eligible.length-1;i>=0;i--){const c=eligible[i];if(!keys.has(JSON.stringify([c.l.side,c.l.eye,c.eye])))eligible.splice(i,1);}}
const pinSource=bundle('6558'),pinMesh=mesh('6558'),pinProfile={id:'6558',rootSha256:hash(pinSource.files[pinSource.root]),bundleSha256:hash(JSON.stringify([pinSource.root,Object.entries(pinSource.files).sort(([a],[b])=>a.localeCompare(b))])),bounds:S.bounds(S.triangles(pinMesh,{position:[0,0,0],matrix:K.I})),triangles:pinMesh.faces.length/12};
assert.deepEqual(pinProfile.bounds.min[0],-30);assert.deepEqual(pinProfile.bounds.max[0],30);
assert(pinSource.files[pinSource.root].includes('confric8.dat'),'Three-layer pin middle source missing');
const base=d.records.map(r=>geom(r,true));
eligible.sort((a,b)=>b.sp.strokeReserveLdu-a.sp.strokeReserveLdu||b.sp.strokeLdu-a.sp.strokeLdu||a.l.id.localeCompare(b.l.id)||a.u.id.localeCompare(b.u.id));
console.log('SHOCK_MOUNT_SEARCH '+JSON.stringify({fixture,sourceParts:d.records.length,ports:ports.length,free:free.length,directLower:lower.length,upperBrackets:upperBrackets.length,movingBrackets:moving.brackets.length,options:eligible.length,lanes:{direct:eligible.filter(c=>!c.l.bracket).length,compound:eligible.filter(c=>c.l.bracket).length}}));
const counters={direct:{eligible:0,stationaryRejected:0,movingRejected:0,rigidRejected:0,neutralPass:0},compound:{eligible:0,stationaryRejected:0,movingRejected:0,rigidRejected:0,neutralPass:0}},failures={},passed=[],witness={};
function failure(lane,gate,reason,c){counters[lane][gate]++;const k=gate+':'+reason;failures[k]=(failures[k]||0)+1;if(!witness[k])witness[k]={lower:c.l.id,upper:c.u.id,lowerEye:c.l.eye,upperEye:c.eye,span:c.sp};}
let done=0;
for(const c of eligible){
 const lane=c.l.bracket?'compound':'direct';counters[lane].eligible++;
 // Source check only demanded stationary/ moving brackets, never the blanket
 // false claim that a nominally unused hole is an available attachment.
 const up=state(c.u,false);if(up.failure){failure(lane,'stationaryRejected',up.failure,c);continue;}
 const lo=state(c.l,true);if(lo.failure){failure(lane,'movingRejected',lo.failure,c);continue;}
 const reason=rejectPair(c,lo,up);if(reason){failure(lane,'rigidRejected',reason,c);continue;}
 counters[lane].neutralPass++;passed.push({side:c.l.side,lower:c.l.id,upper:c.u.id,lowerEye:c.l.eye,upperEye:c.eye,span:c.sp,lowerPin:c.l.record,upperPin:c.u.upperPin,added:[...lo.add,...up.add].map(g=>g.r),replacedPinIds:c.l.replaceIds,physicalFitCertified:false});if(++done<=4)console.log('NEUTRAL_ONLY '+JSON.stringify(passed.at(-1)));
}
const bySide={negative:passed.filter(p=>p.side==='negative').length,positive:passed.filter(p=>p.side==='positive').length};
const report={schema:'technic-compact-shock-mount-source-v1',sourceRelease:'2026-11',fixture:o,baseCandidate:d.candidate.id,baseSourcePartCount:d.records.length,ports:{roundLongitudinal:ports.length,nominalUnused:free.length,fixedUnused:fixed.length,movingUnused:free.length-fixed.length,frameUnused:free.filter(x=>P.byId[x.part].kind==='frame').length},pinSource:pinProfile,search:{upperBrackets:upperBrackets.length,movingBrackets:moving.brackets.length,directLower:lower.length,movingEyeOptions:moving.out.length,upperEyeOptions:upperOptions.length,counters,stationarySourceBracketsChecked:upperCache.size,movingSourceBracketsChecked:lowerCache.size,observedFirstRejections:Object.entries(failures).sort(([a],[b])=>a.localeCompare(b)).map(([reason,count])=>({reason,count,witness:witness[reason]})),neutralPassBySide:bySide,neutralPasses:passed},physicalFitCertified:false,coilDeformationVerified:false,groundClearanceAccepted:false,sourceMotionAccepted:false,pairedSuspensionAccepted:false,vehicleInstalled:false,scope:Q.scope+' Neutral checks only; a passing single side is not a paired or moving assembly.'};
if(variant)report.supportTopology=variant.id;if(options.targetEyes)report.targetedSearch={fullEligible,targetEyeGeometries:options.targetEyes.length,targetedEligible:eligible.length,nominalTargetOnly:true};
console.log('SHOCK_MOUNT_RESULT '+JSON.stringify({fixture,counters,bySide,stationarySourceBracketsChecked:upperCache.size,movingSourceBracketsChecked:lowerCache.size,failures}));return report;
}
// Browser profile contains bounded evidence and full-array hashes, not the
// multi-megabyte source exploration. Independent CI must recompute ALL rows.
function compactReport(report){
 const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),{neutralPasses,...search}=report.search,{rows,...vertical}=report.verticalScreen;
 const bySide=['negative','positive'],neutralWitnesses=bySide.flatMap(side=>neutralPasses.filter(x=>x.side===side).slice(0,2));
 const verticalWitnesses=bySide.flatMap(side=>rows.filter(x=>x.side===side).sort((a,b)=>b.continuousRigidVerticalMarginLowerLdu-a.continuousRigidVerticalMarginLowerLdu||a.lower.localeCompare(b.lower)||a.upper.localeCompare(b.upper)).slice(0,2));
 const eyePairs=new Set(neutralPasses.map(x=>JSON.stringify([x.side,x.lowerEye,x.upperEye])));
 const byId=new Map(neutralPasses.map(x=>[x.lower+'|'+x.upper,x])),passingEyes=new Set(rows.filter(x=>x.passesVerticalDesignScreen).map(x=>{const p=byId.get(x.lower+'|'+x.upper);assert(p);return JSON.stringify([p.side,p.lowerEye,p.upperEye]);}));
 return {...report,scope:report.scope+' Counts are orientation-resolved candidates; rotationally equivalent part placements may share an eye pair.',search:{...search,neutralPassesTotal:neutralPasses.length,distinctNeutralEyePairs:eyePairs.size,neutralPassDigest:digest(neutralPasses),neutralWitnesses},verticalScreen:{...vertical,screenedCount:rows.length,distinctPassingEyePairs:passingEyes.size,screenDigest:digest(rows),verticalWitnesses}};
}
if(require.main===module){const [folder,fixture,mode,artifact]=process.argv.slice(2);assert(folder&&fixture&&mode);const q=run(folder,fixture);if(mode==='--verify'){q.verticalScreen=require('./cad-compact-shock-mount-ground.cjs').groundScreen(folder,q);const profile=require('../car-compact-shock-mount-source-profile');assert.deepEqual(compactReport(q),profile.fixtures[fixture]);if(artifact)fs.writeFileSync(artifact,JSON.stringify(q,null,2));console.log('Verified exact source mount search and all conservative ground rows '+fixture+'; no physical claims.');}else fs.writeFileSync(mode,JSON.stringify(q,null,2));}
module.exports={fixtures,run,compactReport};

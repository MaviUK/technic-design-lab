const fs=require('fs'),assert=require('node:assert/strict'),A=require('../car-compact-input-support-search'),Q=require('../car-compact-shock-mount-search'),V=require('../car-compact-swing-input'),N=require('../cad-native-parts'),C=require('../connections'),P=require('../parts'),K=require('../car-articulated-joint-kinematics'),S=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview');
// Finite rigid source qualification of a bounded, diversified two-sided candidate shortlist.
// Coil/spring forces, physical fit, retention and continuous collisions remain unverified.
function run(folder,report,variant,policy="baseline",{onPassing=null}={}){
const o=report.fixture,E=1e-5,fixture=Object.keys(A.fixtures).find(k=>JSON.stringify(A.fixtures[k])===JSON.stringify(o));assert(fixture);assert.equal(report.supportTopology,variant.id);assert(report.verticalScreen);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),scale=(a,s)=>a.map(v=>v*s),tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]],norm=a=>scale(a,1/Math.hypot(...a)),cols=(x,y,z)=>[0,1,2].flatMap(i=>[x[i],y[i],z[i]]),near=(a,b)=>Math.hypot(...sub(a,b))<E,round=x=>Math.round(x*1e6)/1e6||0,pair=(a,b)=>[a,b].sort().join('/'),sig=r=>JSON.stringify([r.modelId,r.position,r.matrix]);
const r0=V.diagnostic(o,'neutral',null,'side-local-stopped'),pars=Object.fromEntries(['negative','positive'].map(s=>[s,Q.parameters(s,r0.candidate.base.parent,o.verticalTravelEachWayStuds)])),poseMap=Object.fromEntries(A.poses.map(pose=>{const d=A.diagnostic(o,variant,pose);return [pose,{base:d.records,angles:Object.fromEntries(Object.keys(pars).map(s=>[s,Math.asin(d.base.heightsLdu[s]/pars[s].lever)]))}];}));
const shockBundle=S.bundle(folder,'73129'),meshes=new Map(),mesh=id=>{if(!meshes.has(id))meshes.set(id,L.parse(['4254','4255'].includes(id)?{...shockBundle,root:'parts/'+id+'.dat'}:S.bundle(folder,id)));return meshes.get(id);};
const poseCache=new Map(),collisionCache=new Map();
function geom(r){const k=sig(r);if(!poseCache.has(k)){const t=S.triangles(mesh(r.modelId),r);poseCache.set(k,{t,b:S.bounds(t),index:null,k});}return poseCache.get(k);}
function hit(a,b){const g=geom(a),h=geom(b),overlap=g.b.min.map((v,i)=>Math.min(g.b.max[i],h.b.max[i])-Math.max(v,h.b.min[i]));if(overlap.some(x=>x<=E))return false;const k=pair(g.k,h.k);if(!collisionCache.has(k)){if(!h.index)h.index=M.index(h.t);collisionCache.set(k,M.examine(h.index,g.t,{gap:0,stopAfterFirstIntersection:true}).intersectingPairs>0);}return collisionCache.get(k);}
function xRayHit(t,y,z){const [a,b,c]=t,ay=b[1]-a[1],az=b[2]-a[2],by=c[1]-a[1],bz=c[2]-a[2],d=ay*bz-az*by;if(Math.abs(d)<1e-10)return false;const u=((y-a[1])*bz-(z-a[2])*by)/d,v=(ay*(z-a[2])-az*(y-a[1]))/d;return u>=-E&&v>=-E&&u+v<=1+E;}
const portCache=new Map(),raysCache=new Map();
function ports(r){const k=sig(r);if(!portCache.has(k)){const n=N.parts[r.part],def=P.byId[r.part];if(!n||!def||!['beam','connector','bent-beam','frame'].includes(def.kind)){portCache.set(k,[]);return [];}const c=C.place({id:'port',part:r.part,position:[0,0,0],axis:[0,0,1],along:[1,0,0]}),R=K.mm(r.matrix,tr(n.matrix)),transform=(v,a=false)=>(a?K.mv(R,v):add(r.position,K.mv(R,sub(scale(v,20),n.offset)))).map(round);const out=c.ports.filter(p=>p.type==='round'&&p.depth===1&&Math.abs(transform(p.localAxis,true)[0])>1-E).map(p=>({p:transform(p.localCenter),index:p.index}));portCache.set(k,out);}return portCache.get(k).map(p=>({...p,host:r.id}));}
function move(r,side,theta){if(!side)return r;const p=pars[side],s=Math.sin(theta),c=Math.cos(theta),rot=[1,0,0,0,c,-p.sign*s,0,p.sign*s,c];return {...r,position:Q.moved(r.position,p,theta),matrix:K.mm(rot,r.matrix)};}
function shock(n,theta){const lower=Q.moved(n.lowerEye,pars[n.side],theta),upper=n.upperEye,y=norm(sub(lower,upper)),z=[1,0,0],matrix=cols(K.cross(y,z),y,z);return [{id:'shock-cylinder',part:'4255',modelId:'4255',position:upper,matrix,colour:'7'},{id:'shock-piston',part:'4254',modelId:'4254',position:lower,matrix,colour:'7'}];}
function at(n,pose){const q=poseMap[pose],theta=q.angles[n.side],base=q.base.filter(r=>!n.replacedPinIds.includes(r.id)),added=[...n.added,n.lowerPin,n.upperPin].map(r=>move(r,r.movingSide,theta)).concat(shock(n,theta));assert.equal(new Set(added.map(r=>r.id)).size,added.length);return {base,added};}
const neutralBasePorts=poseMap.neutral.base.flatMap(ports);
function links(n){
 const {base,added}=at(n,'neutral'),portRows=neutralBasePorts.filter(x=>!n.replacedPinIds.includes(x.host)).concat(added.flatMap(ports),[{host:'shock-cylinder',index:0,p:n.upperEye},{host:'shock-piston',index:0,p:n.lowerEye}]),out=[];
 for(const r of added.filter(r=>['2780','3673','6558'].includes(r.modelId))){const offsets=r.modelId==='6558'?[-20,0,20]:[-10,10],ax=K.mv(r.matrix,[1,0,0]);if(Math.abs(ax[0])<1-E)return {ok:false,reason:'non-longitudinal-pin'};const seats=portRows.filter(p=>Math.hypot(p.p[1]-r.position[1],p.p[2]-r.position[2])<E&&offsets.some(x=>Math.abs(p.p[0]-r.position[0]-x)<E));if(seats.length!==offsets.length||new Set(seats.map(s=>s.host)).size!==offsets.length||offsets.some(x=>seats.filter(s=>Math.abs(s.p[0]-r.position[0]-x)<E).length!==1))return {ok:false,reason:'pin-stack/'+r.id+'/'+seats.map(s=>s.host).join(',')};
 out.push(...seats.map(s=>({pin:r.id,host:s.host,index:s.index,p:s.p})));
 }
 if(new Set(out.map(x=>x.host+':'+x.index)).size!==out.length)return {ok:false,reason:'double-occupied-port'};
 return {ok:true,rows:out};
}
function allPortsForHost(r,n,pose){if(r.id==='shock-cylinder'||r.id==='shock-piston')return [{host:r.id,index:0,p:r.position}];return ports(r);}
function check(n){
 const l=links(n);if(!l.ok)return {ok:false,reason:l.reason};const mates=new Set(l.rows.map(x=>pair(x.pin,x.host)));mates.add(pair('shock-cylinder','shock-piston'));const poses={};
 for(const pose of A.poses){const {base,added}=at(n,pose),by=new Map(base.concat(added).map(r=>[r.id,r])),portsBy=new Map(),actualLinks=[];
 for(const m of l.rows){const pin=by.get(m.pin),host=by.get(m.host);if(!pin||!host)return {ok:false,reason:'missing-pin-interface'};if(!portsBy.has(host.id))portsBy.set(host.id,allPortsForHost(host,n,pose));const target=portsBy.get(host.id).find(p=>p.index===m.index);if(!target)return {ok:false,reason:'missing-bore/'+host.id};const p=target.p,delta=Math.abs(p[0]-pin.position[0]),expected=pin.modelId==='6558'?[0,20]:[10];if(Math.hypot(p[1]-pin.position[1],p[2]-pin.position[2])>E||!expected.some(x=>Math.abs(delta-x)<E))return {ok:false,reason:'misaligned/'+m.pin+'/'+m.host+'/'+pose};
 const k=sig(host)+':'+p.map(round).join('/');if(!raysCache.has(k)){const t=geom(host).t;let count=0;for(const dy of [-3,0,3])for(const dz of [-3,0,3])if(!t.some(q=>xRayHit(q,p[1]+dy,p[2]+dz)))count++;raysCache.set(k,count);}if(raysCache.get(k)!==9)return {ok:false,reason:'blocked-source-bore/'+m.host+'/'+pose};actualLinks.push({pin:m.pin,host:m.host,port:m.index,clearRays:9});}
 for(let i=0;i<added.length;i++){const a=added[i];for(const b of base.concat(added.slice(i+1))){if(mates.has(pair(a.id,b.id)))continue;if(hit(a,b))return {ok:false,reason:'source/'+pose+'/'+pair(a.id,b.id)};}}
 poses[pose]={added,links:actualLinks};}
 return {ok:true,poses,links:l.rows};
}
const good=new Map(report.verticalScreen.rows.filter(x=>x.passesVerticalDesignScreen).map(x=>[x.lower+'|'+x.upper,x])),sideRows=Object.fromEntries(['negative','positive'].map(s=>[s,report.search.neutralPasses.filter(n=>n.side===s&&good.has(n.lower+'|'+n.upper)).map(n=>({...n,margin:good.get(n.lower+'|'+n.upper).continuousRigidVerticalMarginLowerLdu}))]));
const eligibleCounts=Object.fromEntries(Object.entries(sideRows).map(([k,v])=>[k,v.length]));
if((!eligibleCounts.negative||!eligibleCounts.positive)&&policy==='baseline')return {eligibleCounts,selectedCounts:{negative:0,positive:0},passedCounts:{negative:0,positive:0},pairs:0,portReject:0,collisionReject:0,passing:0,minimumResearchStrokeReserveLdu:1,strokeReservePassCount:0,failures:{},finiteRows:[],passingRows:[],best:null};
const asym=(n,p)=>Math.hypot(n.lowerEye[0]-p.lowerEye[0],n.lowerEye[1]-p.lowerEye[1],n.lowerEye[2]+p.lowerEye[2])+Math.hypot(n.upperEye[0]-p.upperEye[0],n.upperEye[1]-p.upperEye[1],n.upperEye[2]+p.upperEye[2]);
const minAsym=(n,s)=>Math.min(...sideRows[s].map(p=>n.side==='negative'?asym(n,p):asym(p,n))),rank=(n,p)=>n.minAsym-p.minAsym||p.margin-n.margin||p.span.strokeReserveLdu-n.span.strokeReserveLdu||n.added.length-p.added.length||n.lower.localeCompare(p.lower)||n.upper.localeCompare(p.upper);
// Experimental pair-first competition: retain every vertical candidate with
// reserve >=1, exact nominal pin seats, then reject shared host seats before
// expensive five-pose source checks. Three bounded deterministic ranking lanes.
if(policy==='pair-first-reserve'||policy==='pair-first-curves'){
 const sides=['negative','positive'],baseIds=new Set(poseMap.neutral.base.map(r=>r.id)),bySide={},linkReject={};
 const counts={};
 for(const side of sides){
  const eligible=sideRows[side].filter(n=>n.span.strokeReserveLdu>=1);
  bySide[side]=[];for(const n of eligible){const l=links(n);if(!l.ok){linkReject[l.reason]=(linkReject[l.reason]||0)+1;continue;}
   const hostRows=l.rows.filter(m=>baseIds.has(m.host)),keys=new Set(hostRows.map(m=>m.host+':'+m.index)),hosts=new Set(hostRows.map(m=>m.host));
   bySide[side].push({n,keys,hosts,removed:new Set(n.replacedPinIds),eyeKey:JSON.stringify([n.lowerEye,n.upperEye])});
  }counts[side]={vertical:sideRows[side].length,reserve:eligible.length,linked:bySide[side].length};
 }
 const all=[];let considered=0,portReject=0,removedReject=0,curveReject=0;const curveCache=new Map(),portConflicts={},CV=policy==='pair-first-curves'?require('../car-compact-suspension-curves'):null,T=o.verticalTravelEachWayStuds*20;
 function curve(n,p){const key=JSON.stringify([n.lowerEye,n.upperEye,p.lowerEye,p.upperEye]);if(!curveCache.has(key)){const x=CV.compare(n,p,pars,T);curveCache.set(key,{relative:x.continuousCompressionDifferenceUpperLdu,absolute:x.continuousAbsoluteSpanDifferenceUpperLdu,ratio:x.continuousMotionRatioDifferenceUpper,combined:Math.max(x.continuousCompressionDifferenceUpperLdu/.5,x.continuousAbsoluteSpanDifferenceUpperLdu,x.continuousMotionRatioDifferenceUpper/.05)});}return curveCache.get(key);}

 for(const neg of bySide.negative)for(const pos of bySide.positive){considered++;
  const shared=[...pos.keys].filter(k=>neg.keys.has(k));if(shared.length){portReject++;if(CV)for(const k of shared)portConflicts[k]=(portConflicts[k]||0)+1;continue;}
  if([...neg.removed].some(k=>pos.removed.has(k)||pos.hosts.has(k))||[...pos.removed].some(k=>neg.hosts.has(k))){removedReject++;continue;}
  const candidateCurve=CV?curve(neg.n,pos.n):null;if(candidateCurve&&candidateCurve.combined>1){curveReject++;continue;}
  all.push({neg,pos,...(candidateCurve?{curve:candidateCurve}:{}),asym:asym(neg.n,pos.n),margin:Math.min(neg.n.margin,pos.n.margin),reserve:Math.min(neg.n.span.strokeReserveLdu,pos.n.span.strokeReserveLdu),mismatch:Math.abs(neg.n.span.strokeLdu-pos.n.span.strokeLdu),parts:neg.n.added.length+pos.n.added.length});
 }
 const tie=(a,b)=>a.parts-b.parts||a.neg.n.lower.localeCompare(b.neg.n.lower)||a.pos.n.lower.localeCompare(b.pos.n.lower)||a.neg.n.upper.localeCompare(b.neg.n.upper)||a.pos.n.upper.localeCompare(b.pos.n.upper);
 const orders={stroke:(a,b)=>a.mismatch-b.mismatch||b.reserve-a.reserve||a.asym-b.asym||tie(a,b),geometry:(a,b)=>a.asym-b.asym||a.mismatch-b.mismatch||b.reserve-a.reserve||tie(a,b),reserve:(a,b)=>b.reserve-a.reserve||a.mismatch-b.mismatch||a.asym-b.asym||tie(a,b)};
 if(CV){orders.curve=(a,b)=>a.curve.combined-b.curve.combined||a.asym-b.asym||b.reserve-a.reserve||tie(a,b);}
 const shortlist=new Map(),lanes={};for(const [label,rank] of Object.entries(orders)){const groups=new Map(),ranked=all.slice().sort(rank);let retained=0;for(const x of ranked){const eye=x.neg.eyeKey+'|'+x.pos.eyeKey,c=groups.get(eye)||0;if(c>=6||(!groups.has(eye)&&groups.size>=24))continue;groups.set(eye,c+1);
  const key=[x.neg.n.lower,x.neg.n.upper,x.pos.n.lower,x.pos.n.upper].join('|');if(!shortlist.has(key))shortlist.set(key,{...x,lanes:[]});shortlist.get(key).lanes.push(label);retained++;
 }lanes[label]={retained,distinctEyes:groups.size};}
 console.log('PAIR_FIRST_COUNTS',JSON.stringify({counts,considered,portReject,removedReject,compatible:all.length,shortlist:shortlist.size,lanes,linkReject}));
 const fin=new Map(),failure={},passing=[],sourceReject={side:0,cross:0};
 function get(n){const k=n.lower+'|'+n.upper;if(!fin.has(k)){const f=check(n);fin.set(k,{n,f});if(!f.ok)failure[f.reason]=(failure[f.reason]||0)+1;}return fin.get(k);}
 for(const x of shortlist.values()){const negative=get({...x.neg.n,minAsym:minAsym(x.neg.n,"positive")}),positive=get({...x.pos.n,minAsym:minAsym(x.pos.n,"negative")});if(!negative.f.ok||!positive.f.ok){sourceReject.side++;continue;}
 let fail=null;for(const pose of A.poses){for(const a of negative.f.poses[pose].added){for(const b of positive.f.poses[pose].added){if(hit(a,b)){fail=pose+'/'+a.id+'/'+b.id;break;}}if(fail)break;}if(fail)break;}
 if(fail){sourceReject.cross++;failure['pair/'+fail]=(failure['pair/'+fail]||0)+1;continue;}
 passing.push({negative,positive,asym:x.asym,margin:x.margin,parts:x.parts,reserve:x.reserve,mismatch:x.mismatch,lanes:x.lanes,...(x.curve?{curve:x.curve}:{})});
 }
 const compact=x=>({negative:[x.negative.n.lower,x.negative.n.upper],positive:[x.positive.n.lower,x.positive.n.upper],asym:round(x.asym),margin:x.margin,parts:x.parts,minimumStrokeReserveLdu:x.reserve,strokeMismatchLdu:round(x.mismatch),lanes:x.lanes,...(x.curve?{curve:x.curve}:{})});
 if(onPassing)onPassing(passing);
 const bestByLane=Object.fromEntries(Object.keys(orders).map(label=>{const best=passing.filter(x=>x.lanes.includes(label)).sort((a,b)=>orders[label]({ ...a,neg:a.negative,pos:a.positive},{...b,neg:b.negative,pos:b.positive}))[0];return [label,best||null];}));
 console.log('PAIR_FIRST_RESULT',JSON.stringify({passing:passing.length,sourceReject,finite:fin.size,failures:failure,best:Object.fromEntries(Object.entries(bestByLane).map(([k,v])=>[k,v?compact(v):null]))}));
 return {policy,minimumResearchStrokeReserveLdu:1,counts,considered,portReject,removedReject,...(CV?{curveReject,portConflicts:Object.fromEntries(Object.entries(portConflicts).sort(([a],[b])=>a.localeCompare(b)))}:{}),compatible:all.length,shortlist:shortlist.size,lanes,linkReject,sourceReject,finite:fin.size,failures:failure,passing:passing.length,passingRows:passing.map(compact),bestByLane};
}
const selected={};for(const side of ['negative','positive']){const other=side==='negative'?'positive':'negative';let arr=sideRows[side].map(n=>({...n,minAsym:minAsym(n,other)})).sort(rank),count=new Map();selected[side]=[];for(const n of arr){const k=JSON.stringify([n.lowerEye,n.upperEye]),c=count.get(k)||0;if(c>=4||(!count.has(k)&&count.size>=24))continue;count.set(k,c+1);selected[side].push(n);}console.log('SELECT',side,arr.length,selected[side].length,count.size);}
const passed={},failures={};for(const side of ['negative','positive']){passed[side]=[];for(const n of selected[side]){const f=check(n);if(f.ok)passed[side].push({n,f});else failures[f.reason]=(failures[f.reason]||0)+1;}console.log('FINITE',side,passed[side].length, 'failures',JSON.stringify(failures));}
let pairs=0,portReject=0,collisionReject=0,ok=[];for(const neg of passed.negative)for(const pos of passed.positive){pairs++;const negativeLinks=new Set(neg.f.links.filter(m=>poseMap.neutral.base.some(r=>r.id===m.host)).map(m=>m.host+':'+m.index)),positiveLinks=pos.f.links.filter(m=>poseMap.neutral.base.some(r=>r.id===m.host)).map(m=>m.host+':'+m.index);if(positiveLinks.some(k=>negativeLinks.has(k))){portReject++;continue;}let fail=null;for(const pose of A.poses){for(const a of neg.f.poses[pose].added){for(const b of pos.f.poses[pose].added){if(hit(a,b)){fail=pose+'/'+a.id+'/'+b.id;break;}}if(fail)break;}if(fail)break;}if(fail){collisionReject++;failures['pair/'+fail]=(failures['pair/'+fail]||0)+1;continue;}ok.push({negative:neg,positive:pos,asym:asym(neg.n,pos.n),margin:Math.min(neg.n.margin,pos.n.margin),parts:neg.n.added.length+pos.n.added.length});}
ok.sort((a,b)=>a.asym-b.asym||b.margin-a.margin||a.parts-b.parts||a.negative.n.lower.localeCompare(b.negative.n.lower)||a.positive.n.lower.localeCompare(b.positive.n.lower)||a.negative.n.upper.localeCompare(b.negative.n.upper)||a.positive.n.upper.localeCompare(b.positive.n.upper));
console.log('PAIR',JSON.stringify({pairs,portReject,collisionReject,passed:ok.length,failures,best:ok.slice(0,3).map(q=>({asym:q.asym,margin:q.margin,eyes:[q.negative.n.lowerEye,q.negative.n.upperEye,q.positive.n.lowerEye,q.positive.n.upperEye]}))}));
const finiteRows=Object.entries(passed).flatMap(([side,v])=>v.map(({n,f})=>({side,lower:n.lower,upper:n.upper,neutralLinkCount:f.links.length,poses:Object.entries(f.poses).map(([pose,p])=>({pose,links:p.links.length,added:p.added.length}))})));
const passingRows=ok.map(q=>({negative:[q.negative.n.lower,q.negative.n.upper],positive:[q.positive.n.lower,q.positive.n.upper],asym:round(q.asym),margin:q.margin,parts:q.parts,minimumStrokeReserveLdu:Math.min(q.negative.n.span.strokeReserveLdu,q.positive.n.span.strokeReserveLdu),strokeMismatchLdu:round(Math.abs(q.negative.n.span.strokeLdu-q.positive.n.span.strokeLdu))}));
return {eligibleCounts,selectedCounts:Object.fromEntries(Object.entries(selected).map(([k,v])=>[k,v.length])),passedCounts:Object.fromEntries(Object.entries(passed).map(([k,v])=>[k,v.length])),pairs,portReject,collisionReject,passing:ok.length,minimumResearchStrokeReserveLdu:1,strokeReservePassCount:passingRows.filter(q=>q.minimumStrokeReserveLdu>=1).length,failures,finiteRows,passingRows,best:ok[0]??null};
}
module.exports={run};

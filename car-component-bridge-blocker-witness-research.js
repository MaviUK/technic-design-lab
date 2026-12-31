/* Bounded original component reconnection proposals using actual native
 * round-hole centres, exact stock orientations and ordinary pins. Not model
 * selection, material fit, source or physical certification. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Skin=require('./car-exterior-skin'),Native=require('./cad-native-parts'),A=require('node:assert/strict');
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],stock=['43857','32523','32316','32524','40490','32140','32526','32348','32009','32271','6629','6536','71708'],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),round=x=>Math.round(x*1e6)/1e6||0,add=(a,b,n=1)=>a.map((x,i)=>round(x+n*b[i])),axis=a=>a.findIndex(x=>Math.abs(x)>.999999),pkey=(p,d)=>p.map(round).join(',')+'/'+d,ortho=a=>dirs.find(b=>dot(a,b)===0),mirror=v=>[v[0],v[1],-v[2]||0],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),part=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),isRound=q=>q.type==='round'&&q.depth===1&&axis(q.axis)>=0,flags={physicalFitCertified:false,independentCADAccepted:false,sourceRoleAccepted:false,releaseEligible:false};
function signature(raw,hosts,mir=false){
 const t=mir?mirror:x=>x,body=raw.map(p=>{const q=C.place(p);if(q.rod)return JSON.stringify([p.part,t(p.position).map(round),axis(p.axis)]);const cells=q.cells.map(c=>{const a=t(c.box.min),b=t(c.box.max);return a.map((x,i)=>round(Math.min(x,b[i]))).concat(a.map((x,i)=>round(Math.max(x,b[i])))).join(',')}).sort(),ports=q.ports.map(p=>pkey(t(p.center),axis(p.axis))).sort();return JSON.stringify([p.part,cells,ports])}).sort();
 return JSON.stringify([body,hosts.map(q=>pkey(t(q.center),axis(q.axis))).sort()]);
}
function enumerate(raw,{near=()=>true,reserveFits=()=>true,maxPoses=30000,maxOptions=12000,requiredHosts=null,localBraces=false,tag='component-bridge'}={}){
 A(Array.isArray(raw)&&raw.length>1&&raw.length<=C.MAX&&typeof near==='function'&&typeof reserveFits==='function'&&/^[a-zA-Z0-9.-]{1,60}$/.test(tag)&&Number.isInteger(maxPoses)&&maxPoses>=1&&maxPoses<=200000&&Number.isInteger(maxOptions)&&maxOptions>=1&&maxOptions<=100000);
 A(!localBraces||Array.isArray(requiredHosts)&&requiredHosts.length>0);const v=C.validateAssembly(raw);A(v.components.length>1&&v.issues.every(x=>x.code==='DISCONNECTED'),'Only a static-valid disconnected partial assembly may enter bridge enumeration');A(B.verifyRoundTrip(raw).unchanged);
 const component=new Map(v.components.flatMap((a,i)=>a.map(id=>[id,i]))),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),placed=raw.map(C.place),solid=Skin._solidIndex(placed.filter(p=>!p.rod).flatMap(p=>p.cells)),allFree=placed.flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id)).map(q=>({...q,component:component.get(p.id)}))),required=requiredHosts===null?null:new Set(requiredHosts),focus=new Set(required??[]);
 if(required){A(requiredHosts instanceof Array&&required.size===requiredHosts.length&&required.size>0&&requiredHosts.every(x=>typeof x==='string'));const byId=new Map(allFree.map(q=>[q.id,q]));for(const k of required){const q=byId.get(k);if(!q)continue;const mir=allFree.filter(r=>pkey(r.center,axis(r.axis))===pkey(mirror(q.center),axis(q.axis)));if(mir.length===1)focus.add(mir[0].id);}}
 const free=allFree.filter(q=>near(q.center)||focus.has(q.id)).sort((a,b)=>Number(focus.has(b.id))-Number(focus.has(a.id))),need=new Map(),at=new Map();
 for(const q of free){const k=pkey(q.center,axis(q.axis)),z=at.get(k)||[];z.push(q);at.set(k,z);for(const d of dirs.filter(d=>Math.abs(dot(d,q.axis))===1)){const seat=add(q.center,d),k=pkey(seat,axis(q.axis)),a=need.get(k)||[];a.push({host:q,dir:d,seat});need.set(k,a);}}
 const templates=[];for(const id of stock.filter(x=>Native.parts[x]))for(const a of dirs)for(const l of dirs){if(dot(a,l))continue;const p=part('template',id,[0,0,0],a,l);try{const q=C.place(p),ports=q.ports.filter(isRound);if(ports.length>=2)templates.push({p,ports})}catch{}}
 const options=new Map(),poses=new Set(),stats={components:v.components.length,freeBores:free.length,templates:templates.length,poses:0,matched:0,envelopeClear:0,direct:0,stock:0,poseLimited:false,optionLimited:false,requiredHosts:required?.size??0,availableRequiredHosts:required?[...required].filter(k=>allFree.some(q=>q.id===k)).length:0,focusedHosts:focus.size,focusedNeedKeys:0,skippedUnfocusedOptions:0,localBraceOptions:0,crossOptions:0,solidBlocked:0,reserveBlocked:0};
 let serial=0;const blocked=[];
 const emitted=new Set(raw.map(p=>p.id)),newId=()=>{let id;do{id=tag+'-'+serial++}while(emitted.has(id));emitted.add(id);return id};
 function store(pieces,hosts,roots,kind){
   if(required&&!hosts.some(q=>focus.has(q.id))){stats.skippedUnfocusedOptions++;return}if(options.size>=maxOptions){stats.optionLimited=true;return}
   const sig=signature(pieces,hosts);if(options.has(sig))return;const mir=signature(pieces,hosts,true),pair=[hosts[0].component,hosts[1].component].sort((a,b)=>a-b);
   A(hosts[0].owner!==hosts[1].owner&&(localBraces||pair[0]!==pair[1]));if(pair[0]===pair[1])stats.localBraceOptions++;else stats.crossOptions++;
   options.set(sig,{added:pieces,roots,hosts:hosts.map(q=>({id:q.id,owner:q.owner,index:q.index,center:q.center,axis:q.axis,component:q.component})),pair,kind,sig,mirror:mir});stats[kind]++;
 }
 // Direct adjacent free through-bores on different components.
 for(const a of free){for(const d of dirs.filter(d=>Math.abs(dot(d,a.axis))===1)){const bs=at.get(pkey(add(a.center,d),axis(a.axis)))||[];for(const b of bs){if((!localBraces&&a.component===b.component)||a.owner===b.owner)continue;const id=newId(),p=part(id,'2780',add(a.center,d,.5),d,ortho(d));if(!B.audit([p]).complete)continue;store([p],[a,b],[a,b].map(q=>({shaft:id,host:q.owner,port:q.index})),'direct')}}}
 // A supported two-port stock beam can create two distinct exact pin joints.
 outer:for(const [k,list]of need){if(required&&!list.some(x=>focus.has(x.host.id)))continue;stats.focusedNeedKeys++;const a=required?list.find(x=>focus.has(x.host.id)):list[0],d=axis(a.host.axis);for(const t of templates)for(const anchor of t.ports.filter(q=>axis(q.axis)===d)){
   if(stats.optionLimited)break outer;
   const position=add(a.seat,anchor.center,-1),pose=JSON.stringify([t.p.part,position,t.p.axis,t.p.along]);if(poses.has(pose))continue;if(stats.poses>=maxPoses){stats.poseLimited=true;break outer}poses.add(pose);stats.poses++;
   const matches=t.ports.map(q=>({port:q,rows:need.get(pkey(add(position,q.center),axis(q.axis)))||[]})).filter(x=>x.rows.length);if(matches.length<2||(!localBraces&&new Set(matches.flatMap(x=>x.rows.map(y=>y.host.component))).size<2))continue;stats.matched++;
   const id=newId(),beam=part(id,t.p.part,position,t.p.axis,t.p.along);let q;try{q=C.place(beam)}catch{continue}if(q.cells.some(c=>Skin._solidHit(c,solid))){stats.solidBlocked++;const ids=placed.filter(p=>!p.rod&&p.cells.some(c=>q.cells.some(z=>C.cellOverlap(c,z)))).map(p=>p.id).sort();const relevant=matches.flatMap(m=>m.rows).filter(m=>focus.has(m.host.id)).map(m=>m.host.id);if(relevant.length)blocked.push({beam,blockers:ids,required:[...new Set(relevant)].sort(),matched:matches.map(m=>({port:m.port.index,hosts:m.rows.map(r=>r.host.id)}))});continue;}if(q.cells.some(c=>!reserveFits(c.box))){stats.reserveBlocked++;continue;}stats.envelopeClear++;
   for(let i=0;i<matches.length;i++)for(let j=i+1;j<matches.length;j++)for(const a of matches[i].rows)for(const b of matches[j].rows){if((!localBraces&&a.host.component===b.host.component)||a.host.owner===b.host.owner)continue;
      const pinIds=[newId(),newId()],pins=[a,b].map((x,k)=>part(pinIds[k],'2780',add(x.host.center,x.dir,.5),x.dir,ortho(x.dir))),roots=[a,b].flatMap((x,k)=>[{shaft:pinIds[k],host:x.host.owner,port:x.host.index},{shaft:pinIds[k],host:id,port:(k?matches[j]:matches[i]).port.index}]);if(!B.audit([beam,...pins]).complete)continue;
      store([beam,...pins],[a.host,b.host],roots,'stock');
   }
 }}
 const groups=[],seen=new Set();for(const a of options.values()){if(seen.has(a.sig))continue;const b=options.get(a.mirror);if(!b)continue;const self=a.sig===a.mirror;
   if(!self&&(new Set(a.hosts.concat(b.hosts).map(q=>q.id)).size!==4||new Set(a.added.concat(b.added).map(p=>p.id)).size!==a.added.length+b.added.length))continue;
   const optionsForGroup=self?[a]:[a,b],added=optionsForGroup.flatMap(x=>x.added),roots=optionsForGroup.flatMap(x=>x.roots),hosts=optionsForGroup.flatMap(x=>x.hosts),parents=Array.from({length:v.components.length},(_,i)=>i),find=i=>parents[i]===i?i:find(parents[i]);for(const o of optionsForGroup){parents[find(o.pair[0])]=find(o.pair[1])}
   seen.add(a.sig);seen.add(b.sig);const predictedComponents=new Set(parents.map((_,i)=>find(i))).size,localBrace=predictedComponents===v.components.length;groups.push({added,roots,hosts,pairs:optionsForGroup.map(x=>x.pair),predictedComponents,localBrace,selfSymmetric:self,signature:a.sig});
 }
 return {schema:'component-bridge-enumeration-v1',options:[...options.values()],groups,blocked:blocked.sort((a,b)=>a.blockers.length-b.blockers.length||a.beam.part.localeCompare(b.beam.part)||a.beam.id.localeCompare(b.beam.id)),stats:{...stats,groups:groups.length},...flags};
}
function validate(raw,option,{allowDisconnected=false}={}){
 const base=C.validateAssembly(raw);A(base.components.length>1&&base.issues.every(x=>x.code==='DISCONNECTED'));const added=option.added,ids=new Set(added.map(p=>p.id));
 if(ids.size!==added.length||raw.some(p=>ids.has(p.id))||raw.length+added.length>C.MAX)return null;
 const rows=raw.concat(added),v=C.validateAssembly(rows),retained=new Set(v.mates.map(m=>JSON.stringify(m)));
 if((!v.ok&&(!allowDisconnected||!v.issues.every(x=>x.code==='DISCONNECTED')))||v.components.length>=base.components.length||!base.mates.every(m=>retained.has(JSON.stringify(m))))return null;
 const expected=option.roots,actual=v.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft));if(actual.length!==expected.length||!expected.every(r=>actual.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 if(!B.verifyRoundTrip(rows).unchanged)return null;return {placements:rows,validation:v,newMates:actual,retainedMates:base.mates.length,components:v.components.length,...flags};
}
module.exports=Object.freeze({enumerate,validate,signature,stock});

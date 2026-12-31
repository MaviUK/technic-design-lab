'use strict';
const C=require('./connections'),Parts=require('./parts'),Native=require('./cad-native-parts');
const beamIds=['32523','32316','32524','32526','32140','32009','64179','39794'];
const dirs=[[1,0,0],[0,1,0],[-1,0,0],[0,-1,0]], eq=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-8),key=p=>p.join(','),raw=(id,part,pos,axis=[0,0,1],along=[1,0,0])=>({id,part,position:pos,axis,along,colour_key:'unspecified'}),zport=p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[2])===1;
function atlas(placements,centre,{maxZ=6,minZ=1.5,maxPairs=24,rootIds=null}={}){
 const old=C.validateAssembly(placements);if(!old.ok||old.components.length!==1)return {status:'invalid-seed',pairs:[],counts:{}};
 const placed=placements.map(C.place),used=new Set(old.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),by=new Map(),root=rootIds?new Set(rootIds):null;
 for(const p of placed)if(!root||root.has(p.id))for(const q of p.ports)if(zport(q)&&!used.has(q.id)){const k=key(q.center),v=by.get(k)??[];v.push(q);by.set(k,v);}
 const available=[...by.values()].filter(v=>v.length===1).map(v=>v[0]),free=new Map(available.map(p=>[key(p.center),p])),planes=[...new Set(available.flatMap(p=>[p.center[2]-1,p.center[2]+1]))].filter(z=>Math.abs(z)>=minZ&&Math.abs(z)<=maxZ),counts={free:available.length,planes:planes.length,templates:0,rooted:0,clear:0,paired:0,nominal:0},sides=[[],[]],cells=placed.flatMap(p=>p.cells);
 const [x,y]=centre;
 for(const part of beamIds)if(Parts.byId[part]&&Native.parts[part])for(const axis of [[0,0,1],[0,0,-1]])for(const along of dirs){
 const template=C.place(raw('bearing-template',part,[0,0,0],axis,along)),holes=template.ports.filter(zport);counts.templates++;
 for(const bearing of holes)for(const z of planes)for(const dz of [-1,1]){
 if(Math.sign(z)!==Math.sign(z+dz))continue;
 const pos=[x-bearing.center[0],y-bearing.center[1],z-bearing.center[2]],tag=z<0?'negative':'positive',p=raw('drive-bearing-'+tag,part,pos,axis,along),a=C.place(p),port=a.ports[bearing.index];if(!eq(port.center,[x,y,z]))continue;
 const anchors=a.ports.filter(q=>zport(q)&&q.index!==port.index).flatMap(q=>{const h=free.get(key([q.center[0],q.center[1],q.center[2]+dz]));return h?[{q,h}]:[];});
 if(anchors.length<2)continue;counts.rooted++;
 if(a.cells.some(c=>cells.some(d=>C.cellOverlap(c,d))))continue;counts.clear++;
 for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){
 const one=anchors[i],two=anchors[j];if(one.h.id===two.h.id)continue;
 const pins=[one,two].map(({q,h},k)=>raw('drive-bearing-pin-'+tag+'-'+k,'2780',q.center.map((v,k)=>(v+h.center[k])/2),[0,0,1]));
 const signature=JSON.stringify([part,a.ports.map(q=>[q.center[0],q.center[1],Math.abs(q.center[2]),q.type,q.axis.map(Math.abs)]).sort(),[one,two].map(e=>[e.h.center[0],e.h.center[1],Math.abs(e.h.center[2])]).sort()]);
 const item={part,placements:[p,...pins],port:port.id,z,rootHosts:[...new Set([one.h.owner,two.h.owner])],rootPorts:[one.h.id,two.h.id],signature};
 if(!sides[z>0?1:0].some(s=>s.signature===signature))sides[z>0?1:0].push(item);
 }}
 }
 const right=new Map(sides[1].map(p=>[p.signature,p])),matched=sides[0].flatMap(l=>{const r=right.get(l.signature);return r&&!l.rootHosts.some(h=>r.rootHosts.includes(h))?[{l,r}]:[];}).sort((a,b)=>Math.abs(a.l.z)-Math.abs(b.l.z)||a.l.part.localeCompare(b.l.part)||a.l.signature.localeCompare(b.l.signature));counts.paired=matched.length;
 const pairs=[];for(const {l,r} of matched){
 const additions=l.placements.concat(r.placements),all=placements.concat(additions),v=C.validateAssembly(all);
 if(!v.ok||v.components.length!==1)continue;
 const pinMates=additions.filter(p=>p.part==='2780').map(p=>v.mates.filter(m=>m.shaft===p.id));
 if(pinMates.some(m=>m.length!==2))continue;
 if(v.mates.some(m=>(m.host+':'+m.port===l.port||m.host+':'+m.port===r.port)))continue;
 counts.nominal++;pairs.push({centre,additions,positions:[l.z,r.z],bearingPorts:[l.port,r.port],rootHosts:[l.rootHosts,r.rootHosts],rootPorts:[l.rootPorts,r.rootPorts]});if(pairs.length>=maxPairs)break;
 }
 return {status:'nominal-bearing-atlas-only',counts,pairs,physicalFitCertified:false,sourceClashCertified:false,runningDriveAccepted:false};
}
module.exports={atlas};
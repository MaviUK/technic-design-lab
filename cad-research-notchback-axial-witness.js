'use strict';
const C=require('./connections'),B=require('./cad-bridge'),S=require('./cad-source-surface'),T=require('./cad-source-translation');
function source(p,mesh){const r=B.exportModel([p]).records[0],f=mesh.get(r.modelId)?.faces;if(!f?.length||f.length%12)throw Error('Missing source mesh');const ts=[];for(let i=0;i<f.length;i+=12)ts.push([0,3,6].map(j=>r.position.map((v,a)=>v+[0,1,2].reduce((n,k)=>n+r.matrix[a*3+k]*f[i+j+k],0))));return ts;}
function witness(mesh,raw){
 const valid=C.validateAssembly(raw),by=new Map(raw.map(p=>[p.id,p])),rows=[];
 if(!valid.ok)throw Error('Nominal assembly invalid');
 function check(shaft,movingIds,fixedIds,axis,sign){
  const rod=C.place(by.get(shaft)).rod;if(!rod||!movingIds.every(k=>by.has(k))||!fixedIds.every(k=>by.has(k)))throw Error('Missing scope member');
  const moving=movingIds.flatMap(k=>source(by.get(k),mesh)),fixed=fixedIds.flatMap(k=>source(by.get(k),mesh)),d=[0,0,0];d[axis]=20*sign*(axis===0?1:-1);
  let earliest=null,positive=null,contactCount=0,startContacts=0,winning;
  const result=T.examine(T.prepare(fixed),moving,d,{classifyContact:(a,b,d,c)=>{contactCount++;if(c.entryT<1e-7)startContacts++;if(!earliest||earliest.entryT>c.entryT)earliest=c;const t=Math.max(c.entryT+Math.min(.01,(c.exitT-c.entryT)/2),1e-5);if(t<=c.exitT&&t>0&&(!positive||t<positive.t)&&S.intersects(a,S.triangle(b.v.map(v=>v.map((n,i)=>n+d[i]*t))))){positive={t,entryT:c.entryT,exitT:c.exitT};winning={fixedTriangle:a.v,movingTriangle:b.v};}return true;}});
  const seats=valid.mates.filter(m=>m.shaft===shaft&&m.type==='free-rotation').map(m=>{const p=C.place(by.get(m.host)).ports.find(p=>p.index===m.port),c=rod.center[axis],t=(positive?.t||0)*sign,overlap=x=>Math.max(0,Math.min(x+rod.length/2,p.center[axis]+p.depth/2)-Math.max(x-rod.length/2,p.center[axis]-p.depth/2));return {host:m.host,port:m.port,initialOverlap:overlap(c),witnessOverlap:overlap(c+t)};});
  const keyed=valid.mates.filter(m=>m.shaft===shaft&&m.type==='keyed').map(m=>m.host);
  const retainedSeatWitness=!!positive&&positive.t<=.25&&seats.length===2&&seats.every(s=>s.initialOverlap>=.75&&s.witnessOverlap>=.5)&&movingIds.filter(k=>k!==shaft).every(k=>keyed.includes(k));
  rows.push({shaft,movingIds,fixedIds,axis,sign,earliest,positive,winning,contactCount,startContacts,seats,keyed,retainedSeatWitness,status:result.status,physicalFitCertified:false});
 }
 for(let side=0;side<2;side++){
  const f='fascia-1-pin-'+side,t='fascia-3-pin-'+side,frame='upper-bonnet-support-0-'+(side?'1':'-1'),shell='regional-shell-0-'+(side?'0':'1'),caps=raw.filter(p=>p.id.startsWith(t+'-')&&p.part==='4265c'&&!/spacer/.test(p.id)).sort((a,b)=>a.position[1]-b.position[1]);if(caps.length!==2)throw Error('Two top bushes required');
  check(t,[caps[0].id],['fascia-3'],1,1);check(t,[caps[1].id],[frame],1,-1);
  const fmove=[f,...raw.filter(p=>p.id.startsWith(f+'-')&&/retention/.test(p.id)).map(p=>p.id)];
  check(f,fmove,[t,...caps.map(p=>p.id)],0,1);check(f,fmove,[shell],0,-1);
 }
 return {rows,eightBoundedAxialWitnesses:rows.length===8&&rows.every(x=>x.retainedSeatWitness),scope:'Prescribed fixed-orientation source surface translations of selected keyed groups versus fixed specific blockers; no proof of forces, deformation, all degrees of freedom, global insertion, or physical fit.',physicalFitCertified:false,independentCADAccepted:false};
}
module.exports={witness};
'use strict';
/* Exact stock 2L pin re-seating on the SAME two original hosts.
 * No snapping, new nominal interface, or unseated pin is permitted. */
const C=require('./connections'),B=require('./cad-bridge');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eq=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-8),axis=p=>p.axis.findIndex(v=>Math.abs(v)>.999999),delta=(a,b)=>a.map((v,i)=>v-b[i]),len=a=>Math.hypot(...a),uniq=a=>[...new Set(a)],sort=a=>a.slice().sort(),round=v=>Math.round(v*1e8)/1e8||0;
const flags={physicalFitCertified:false,releaseEligible:false};
function alternatives(raw,id){
 const v=C.validateAssembly(raw),placed=new Map(raw.map(p=>[p.id,C.place(p)])),original=raw.find(p=>p.id===id),mates=v.mates.filter(m=>m.shaft===id);
 if(!v.ok||!original||original.part!=='2780'||mates.length!==2||mates.some(m=>m.type!=='pin-joint')||mates[0].host===mates[1].host)return {id,options:[],reason:'Not an exact two-seated stock friction pin.',...flags};
 const hosts=sort(mates.map(m=>m.host)),used=new Set(v.mates.filter(m=>m.shaft!==id&&Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),ports=hosts.map(h=>placed.get(h).ports.filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id)&&axis(p)>=0)),seen=new Set(),options=[];
 for(const a of ports[0])for(const b of ports[1]){
 const d=axis(a),sep=delta(b.center,a.center);
 if(d!==axis(b)||Math.abs(Math.abs(sep[d])-1)>1e-8||sep.some((x,i)=>i!==d&&Math.abs(x)>1e-8))continue;
 const p=a.center.map((v,i)=>round((v+b.center[i])/2));if(p.some(v=>Math.abs(v*2-Math.round(v*2))>1e-8)||eq(p,original.position))continue;
 const dir=[0,0,0];dir[d]=Math.sign(original.axis[d])||1;const along=original.along&&Math.abs(original.along[d]??0)<1e-8?original.along:[0,1,2].map(i=>i===(d+1)%3?1:0);
 const next={...original,position:p,axis:dir,along},k=JSON.stringify([p,dir]);if(seen.has(k))continue;seen.add(k);
 const expected=[{host:a.owner,port:a.index},{host:b.owner,port:b.index}];options.push({id,next,hosts,expected,distance:len(delta(p,original.position)),...flags});
 }
 options.sort((a,b)=>a.distance-b.distance||JSON.stringify(a.next.position).localeCompare(JSON.stringify(b.next.position)));
 return {id,hosts,oldMates:mates,options,...flags};
}
function check(original,changes,removed=[]){
 const old=C.validateAssembly(original),ids=new Set(removed),override=new Map(changes.map(x=>[x.id,x.next]));
 if(!old.ok||ids.size!==removed.length||override.size!==changes.length||changes.some(c=>ids.has(c.id))||removed.some(id=>!original.some(p=>p.id===id&&p.part==='2780')))return null;
 const placements=original.filter(p=>!ids.has(p.id)).map(p=>override.get(p.id)??p),v=C.validateAssembly(placements);
 if(!v.ok||v.components.length!==1||!B.verifyRoundTrip(placements).unchanged)return null;
 const retained=new Set(placements.map(p=>p.id)),m=new Set(v.mates.map(q=>JSON.stringify(q)));
 if(old.mates.some(q=>retained.has(q.host)&&retained.has(q.shaft)&&!override.has(q.shaft)&&!m.has(JSON.stringify(q))))return null;
 for(const c of changes){const q=v.mates.filter(m=>m.shaft===c.id);if(q.length!==2||q.some(m=>m.type!=='pin-joint')||!same(sort(q.map(m=>m.host)),c.hosts)||!c.expected.every(a=>q.some(m=>m.host===a.host&&m.port===a.port)))return null;}
 return {placements,validation:v,changes:changes.map(c=>({id:c.id,from:original.find(p=>p.id===c.id).position,to:c.next.position,expected:c.expected})),removed,...flags};
}
module.exports={alternatives,check,flags};
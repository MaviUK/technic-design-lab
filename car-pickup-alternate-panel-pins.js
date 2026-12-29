/* Enumerate exact alternate round-hole joints on the retained original
 * pickup body panels; no panel geometry, fit or physical strength promotion. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),E=require('./editor-model');
const flags={physicalFitCertified:false,structuralStrengthAccepted:false,independentCADAccepted:false,releaseEligible:false};
const targets=['regional-shell-1-0','regional-shell-1-1','regional-shell-3-0'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),axis=(a,b)=>Math.abs(a.reduce((n,v,i)=>n+v*b[i],0))===1,dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])),mid=(a,b)=>a.map((x,i)=>(x+b[i])/2),key=(m)=>[m.shaft,m.host,m.port,m.type,m.friction].join('|'),portkey=p=>p.owner+':'+p.index,rawkey=p=>JSON.stringify([p.position,p.axis.map(Math.abs)]),round=p=>p.type==='round'&&p.depth===1;
function prepare(layout){
 const v=C.validateAssembly(layout.placements);if(!v.ok||v.components.length!==1)throw Error('Original lower support assembly required.');const by=new Map(layout.placements.map(q=>[q.id,q])),placed=layout.placements.map(C.place),pBy=new Map(placed.map(q=>[q.id,q])),remove=new Set(targets.flatMap(id=>v.mates.filter(m=>m.host===id&&m.type==='pin-joint').map(m=>m.shaft)));if(remove.size!==6||[...remove].some(id=>by.get(id)?.part!=='2780'))throw Error('Expected exact six original 2L panel pins.');
 const retained=layout.placements.filter(q=>!remove.has(q.id)),old=targets.map(id=>({id,pins:v.mates.filter(m=>m.host===id&&remove.has(m.shaft)).map(m=>by.get(m.shaft))})),occupied=new Set(v.mates.filter(m=>!remove.has(m.shaft)).map(m=>m.host+':'+m.port));
 const ports=placed.flatMap(p=>p.ports).filter(p=>round(p)&&!occupied.has(portkey(p))),options=[];
 for(const {id,pins} of old){
  const found=[];for(const p of pBy.get(id).ports.filter(p=>round(p)&&!occupied.has(portkey(p))))for(const q of ports){if(q.owner===id||!axis(p.axis,q.axis)||Math.abs(dist(p.center,q.center)-1)>1e-7)continue;const delta=q.center.map((x,i)=>x-p.center[i]);if(!axis(delta,p.axis))continue;const direction=p.axis.map(Math.abs),position=mid(p.center,q.center),candidate={position,axis:direction,along:[[1,0,0],[0,1,0],[0,0,1]].find(x=>!axis(x,direction))};const original=pins.some(r=>rawkey(r)===rawkey(candidate));found.push({hostA:p.owner,hostB:q.owner,portA:p.index,portB:q.index,centreA:p.center,centreB:q.center,...candidate,original});}
  const unique=[...new Map(found.map(x=>[JSON.stringify([x.hostB,x.portA,x.portB,x.position,x.axis]),x])).values()],pairs=[];
  for(let i=0;i<unique.length;i++)for(let j=i+1;j<unique.length;j++){const a=unique[i],b=unique[j];if(a.portA===b.portA||a.hostB===b.hostB&&a.portB===b.portB||dist(a.centreA,b.centreA)<1.5||same(a.position,b.position))continue;const changes=+!a.original + +!b.original;pairs.push({joints:[a,b],changes,parallel:axis(a.axis,b.axis),separation:dist(a.centreA,b.centreA)});}
  pairs.sort((a,b)=>b.changes-a.changes||Number(b.parallel)-Number(a.parallel)||b.separation-a.separation||JSON.stringify(a).localeCompare(JSON.stringify(b)));options.push({id,pins,choices:unique,pairs});
 }
 return {layout,v,remove,retained,options};
}
function combinations(g,max=240){
 const o=g.options,all=[];if(o.some(x=>!x.pairs.length))return all;
 // Generate bounded diverse alternatives by changed joint count, then
 // parallel and separated pairs; avoid a Cartesian explosion.
 const bounded=o.map(x=>{const by=new Map();for(const p of x.pairs){const k=JSON.stringify(p.joints.map(j=>[j.hostB,j.axis,j.portA]));if(!by.has(k))by.set(k,p);if(by.size>=35)break;}const orig=x.pairs.find(p=>p.changes===0);return [...by.values(),...(orig&&!Array.from(by.values()).includes(orig)?[orig]:[])];});
 for(const a of bounded[0])for(const b of bounded[1])for(const c of bounded[2]){const q=[a,b,c],changes=q.reduce((n,p)=>n+p.changes,0);if(!changes)continue;all.push({q,changes,parallel:q.filter(p=>p.parallel).length,spread:q.reduce((n,p)=>n+p.separation,0)});}
 all.sort((a,b)=>b.changes-a.changes||b.parallel-a.parallel||b.spread-a.spread);const diverse=[],rest=[],seen=new Set();for(const p of all){const k=JSON.stringify(p.q.map(x=>x.joints.map(j=>[j.axis,j.hostB])));if(!seen.has(k)){seen.add(k);diverse.push(p);}else rest.push(p);}return diverse.concat(rest).slice(0,max);
}
function apply(g,p){
 const joints=p.q.flatMap((r,i)=>r.joints.map((j,k)=>({...j,id:g.options[i].pins[k].id}))),added=joints.map(j=>({id:j.id,part:'2780',position:j.position,axis:j.axis,along:j.along,colour_key:'unspecified'})),placements=g.retained.concat(added),v=C.validateAssembly(placements);
 if(!v.ok||v.components.length!==1)return null;
 const keys=new Set(v.mates.map(key));if(g.v.mates.some(m=>!g.remove.has(m.shaft)&&!keys.has(key(m))))return null;
 for(const j of joints){const m=v.mates.filter(x=>x.shaft===j.id);if(m.length!==2||!m.some(x=>x.host===j.hostA&&x.port===j.portA&&x.type==='pin-joint')||!m.some(x=>x.host===j.hostB&&x.port===j.portB&&x.type==='pin-joint'))return null;}
 if(!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return null;
 return {...g.layout,placements,validation:v,bom:E.bom(placements),pickupAlternatePanelPins:{joints,retainedBodies:true,...flags},physicalFitCertified:false};
}
module.exports={prepare,combinations,apply,flags};

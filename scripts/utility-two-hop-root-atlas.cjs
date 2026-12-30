'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Native=require('../cad-native-parts'),Body=require('../car-scale-bodywork'),H=require('../car-access-sha256');
const [dir,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(P.join(dir,'frozen-job.json'))),o=job.incumbent;A.equal(H.hash(JSON.stringify(o.placements)),'de9c0ad4388a335e2cf50493ad2c5c53409debe152d50fb9bed42f0e233af146');A.equal(o.placements.length,455);A(C.validateAssembly(o.placements).ok);
const partIds={2:'43857',3:'32523',5:'32316'},dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),abs=a=>a.map(Math.abs),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),delta=(a,b)=>a.map((v,i)=>v-b[i]),mirror=a=>[a[0],a[1],-a[2]||0],round=x=>Math.round(x*1e6)/1e6||0,place=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),match=(t,c)=>t.type==='round'&&t.depth===1&&same(t.center,c)&&same(abs(t.axis),[0,1,0]),fits=parts=>parts.filter(p=>p.part!=='2780').every(p=>C.place(p).cells.every(c=>Body.reserveFits(o,c.box))),source=parts=>B.audit(parts).complete;
const keptFascia=o.placements.filter(p=>p.id!=='end-front-support'&&!p.id.startsWith('end-front-support-pin-')),keptBeam=o.placements.filter(p=>!p.id.startsWith('end-front-support-pin-')),twoHop=[],seen=new Set();
for(const seat of [8,9])for(const upper of [2,3,5])for(const lower of [2,3,5])for(const ux of [7,8-upper+1])for(const lx of [seat,10-lower+1]){
 if(ux>7||ux+upper-1<seat||lx>seat||lx+lower-1<10||seat===10)continue;
 const parts=[];for(const z of [-3,3]){const tag='-'+z;parts.push(place('upper-bridge'+tag,partIds[upper],[ux,7,z]),place('lower-bridge'+tag,partIds[lower],[lx,6,z]),place('bridge-upper-pin'+tag,'2780',[seat,6.5,z]),place('bridge-root-pin'+tag,'2780',[10,5.5,z]));}
 const sig=JSON.stringify(parts);if(seen.has(sig))continue;seen.add(sig);const v=C.validateAssembly(keptFascia.concat(parts)),reserve=fits(parts);twoHop.push({seat,upper,lower,ux,lx,ok:v.ok,reserve,sourceMapped:source(parts),parts});
}
const cells=keptBeam.map(C.place).filter(p=>!p.rod).flatMap(p=>p.cells),stock=['32140','32526','32348','32009','32271','6629','71708','6536','43857','32523','32316','32524','40490','32525','64179'].filter(x=>Native.parts[x]),templates=[],retained=[],seenRetained=new Set();
for(const part of stock)for(const axis of dirs)for(const along of dirs){if(dot(axis,along))continue;try{templates.push({part,axis,along,q:C.place(place('template',part,[0,0,0],axis,along))});}catch(e){}}
const free=q=>q.cells.every(c=>!cells.some(d=>C.cellOverlap(c,d))&&Body.reserveFits(o,c.box)),cellSig=(q,reflect=false)=>JSON.stringify(q.cells.map(c=>{const a=reflect?mirror(c.box.min):c.box.min,b=reflect?mirror(c.box.max):c.box.max;return [a.map((v,i)=>round(Math.min(v,b[i]))),a.map((v,i)=>round(Math.max(v,b[i])))];}).sort());
for(const t of templates)for(const port of t.q.ports.filter(t=>t.type==='round'&&t.depth===1&&same(abs(t.axis),[0,1,0]))){
 const p=place('lower-crossbeam-anchor-left',t.part,delta([10,6,-3],port.center),t.axis,t.along);let x;try{x=C.place(p);}catch(e){continue;}if(!free(x))continue;
 for(const z of [-5,-4,-2,-1]){if(!x.ports.some(q=>match(q,[7,6,z])))continue;
  for(const w of templates.filter(w=>w.part===t.part))for(const u of w.q.ports.filter(q=>q.type==='round'&&q.depth===1&&same(abs(q.axis),[0,1,0]))){
   const y=place('lower-crossbeam-anchor-right',t.part,delta([10,6,3],u.center),w.axis,w.along);let k;try{k=C.place(y);}catch(e){continue;}if(!k.ports.some(q=>match(q,[7,6,-z]))||cellSig(x,true)!==cellSig(k)||!free(k)||k.cells.some(c=>x.cells.some(d=>C.cellOverlap(c,d))))continue;
   const parts=[p,y,place('crossbeam-bridge-pin-left','2780',[7,6.5,z]),place('crossbeam-bridge-pin-right','2780',[7,6.5,-z]),place('crossbeam-root-pin-left','2780',[10,5.5,-3]),place('crossbeam-root-pin-right','2780',[10,5.5,3])],sig=JSON.stringify(parts.map(q=>[q.part,q.position,q.axis,q.along]));if(seenRetained.has(sig))continue;seenRetained.add(sig);
   if(C.validateAssembly(keptBeam.concat(parts)).ok&&source(parts))retained.push({part:t.part,z,parts});
  }
 }
}
fs.mkdirSync(out,{recursive:true});const ok=twoHop.filter(x=>x.ok&&x.reserve&&x.sourceMapped);fs.writeFileSync(P.join(out,'utility-two-hop-nominal.json'),JSON.stringify({rows:twoHop,ok}));fs.writeFileSync(P.join(out,'utility-retained-crossbeam-lower-anchor.json'),JSON.stringify(retained));console.log('UTILITY_TWO_HOP_ATLAS '+JSON.stringify({twoHop:twoHop.length,nominalValid:ok.length,retained:retained.length,physicalFitCertified:false,releaseEligible:false}));

#!/usr/bin/env node
/* Research replay only. Use the exact original split-frame diagnostics, actual
 * nominal port provider and retained-mate checks. No source or physical acceptance. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),C=require('../connections'),P=require('../car-open-frame-seat-portfolio-research');
const root=path.resolve(__dirname,'..'),read=(file,sha)=>{const b=fs.readFileSync(path.join(root,'research/split-frame-checkpoint',file));A.equal(crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex'),sha,'frozen diagnostic identity');return JSON.parse(b);};
const min=read('local-minivan-split-frame-candidate.json','f9f46b6e840496b6bc848e9b4e787d242e82ede2'),notch=read('notchback-split-rails-diagnostic.json','7abf86875bede3ba8f6c923c42957bccbe580a32');
const stock=['43857','32523','32316','32524','40490','32525'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),place=(p,id='seat-probe')=>C.place({...p,id,colour_key:'unspecified'}),ports=(part,axis,along)=>place({part,position:[0,0,0],axis,along}).ports.map(({center,axis,type,depth})=>({center,axis,type,depth})),exact=(a,b)=>a.center.every((x,i)=>x===b.center[i])&&a.axis.every((x,i)=>x===b.axis[i])&&a.type===b.type&&a.depth===b.depth;
const notchParts=notch.placements.filter(x=>x.id.startsWith('split-')&&stock.includes(x.part)),minSeats=min.seats.map(s=>({id:s.shaft,center:s.old,axis:s.axis,type:'round',depth:1,mate:s.new[0].m}));
const notchSeats=notch.validation.mates.filter(m=>notchParts.some(p=>p.id===m.host)).map(m=>{const p=notchParts.find(q=>q.id===m.host),q=place(p,p.id).ports.find(t=>t.index===m.port);A(q);return {id:m.shaft,center:q.center,axis:q.axis,type:q.type,depth:q.depth,mate:m};});
const cases=[['minivan',min,minSeats,min.added],['notchback',notch,notchSeats,notchParts]],report=[];
for(const [name,layout,seats,known] of cases)for(const z of [-6,6]){
  const required=seats.filter(s=>s.center[2]===z),old=known.filter(p=>p.position[2]===z),drop=new Set(old.map(p=>p.id)),kept=layout.placements.filter(p=>!drop.has(p.id)),baseline=C.validateAssembly(layout.placements),fixedMates=baseline.mates.filter(m=>!drop.has(m.host)&&!drop.has(m.shaft)),lo=[5,6,z],hi=name==='minivan'?[15,12,z]:[11,10,z];
  const fits=(p,qs)=>qs.every(q=>q.center.every((x,i)=>x>=lo[i]&&x<=hi[i]));
  const po=P.enumerate({seats:required,stock,providePorts:ports,fits});
  const hist=old.map(p=>po.options.find(o=>same(o.placement,{part:p.part,position:p.position,axis:p.axis,along:p.along})));
  A(hist.every(Boolean),'original rails missing from exact engine port enumeration');
  A.equal(hist.flatMap(x=>x.matches).length,required.length);
  A.equal(new Set(hist.flatMap(x=>x.matches.map(m=>m.id))).size,required.length);
  const solidCache=new Map(),geometry=p=>{const k=JSON.stringify(p);if(!solidCache.has(k))solidCache.set(k,place(p).cells);return solidCache.get(k);},pairAllowed=(a,b)=>!geometry(a).some(c=>geometry(b).some(d=>C.cellOverlap(c,d)));
  const s=P.search(po,{pairAllowed,maxRails:3,maxNodes:16000,maxResults:32}),results=[];
  for(const [idx,r]of s.results.entries()){
    A.equal(new Set(r.coverage).size,required.length);A.equal(r.coverage.length,required.length);
    const added=r.placements.map((p,i)=>({...p,id:'seat-cover-'+name+'-'+z+'-'+idx+'-'+i,colour_key:'unspecified'})),newBy=new Map(added.map(p=>[p.id,place(p,p.id)])),v=C.validateAssembly(kept.concat(added));
    const retained=fixedMates.every(m=>v.mates.some(q=>same(m,q))),seatExact=required.every(req=>{
      const matched=v.mates.filter(m=>m.shaft===req.id&&newBy.has(m.host)).filter(m=>{const port=newBy.get(m.host).ports.find(p=>p.index===m.port);return port&&exact(req,port)&&m.type===req.mate.type&&m.friction===req.mate.friction;});return matched.length===1;});
    const diagnosticNominal=retained&&seatExact&&v.issues.every(q=>q.code==='DISCONNECTED')&&v.components.length<=baseline.components.length;
    results.push({index:idx,diagnosticNominal,retained,seatExact,components:v.components.length,issues:v.issues.map(q=>q.code),placements:added});
  }
  const row={name,z,requiredSeats:required.length,historicalOptions:hist.length,optionCount:po.options.length,proposals:results.length,searchComplete:s.searchComplete,nominalDiagnostics:results.filter(q=>q.diagnosticNominal).length,results};
  report.push(row);console.log('EXACT_SEAT_COVER_ENGINE_RESEARCH',JSON.stringify({...row,results:undefined}));
}
const result={schema:'exact-open-frame-seat-cover-engine-research-v1',report,physicalFitCertified:false,sourceRoleAccepted:false,connectedAssemblyAccepted:false,releaseEligible:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');

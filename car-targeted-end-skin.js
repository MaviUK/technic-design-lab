(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-exterior-skin","car-scale-bodywork"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicTargetedEndSkin=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Body){'use strict';
/* Research: broad outer shell directly rooted on real, available native
 * studs or pin-to-stud seats. Four separated corner-support zones on a
 * common plane; no floated panels and no unnecessary pin at every socket.
 * Independent mirrored mates, source and provisional access gates follow. */
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=a=>a.map(x=>-x||0),mir=a=>[a[0],a[1],-a[2]||0],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),key=a=>a.map(v=>Math.round(v*1e6)).join(','),same=(a,b)=>key(a)===key(b),add=(a,b,s=1)=>a.map((v,i)=>Math.round((v+b[i]*s)*1e6)/1e6||0),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),specs=[['3023',2,1],['3710',4,1],['78329',5,1],['3666',6,1],['3021',3,2],['3020',4,2],['11212',3,3]],flags={physicalFitCertified:false,independentCADAccepted:false};
function footprint(roots,n,w){
 // Short end skin only. Two separated exact contact seats on different
 // existing hosts; across both axes for plates wider than one stud.
 // Larger plates additionally require a third contact. Not a load test.
 const ordered=roots.slice().sort((a,b)=>(a.mode==='pin')-(b.mode==='pin')||a.i-b.i||a.j-b.j||String(a.id).localeCompare(String(b.id))),plans=[];
 for(const a of ordered)for(const b of ordered){
  if(a.id===b.id||a.host===b.host||a.i>b.i||b.i-a.i<Math.max(1,n-2)||a.i>Math.min(1,n-2)||b.i<Math.max(1,n-2)||w>1&&a.j===b.j)continue;
  if(n*w<=6)plans.push([a,b]);else for(const c of ordered){
   if(c.id===a.id||c.id===b.id||c.i===a.i&&c.j===a.j||c.i===b.i&&c.j===b.j)continue;
   if(w>1&&(b.i-a.i)*(c.j-a.j)===(b.j-a.j)*(c.i-a.i))continue;
   plans.push([a,b,c]);}
 }
 plans.sort((a,b)=>a.filter(x=>x.mode==='pin').length-b.filter(x=>x.mode==='pin').length||b.length-a.length||String(a.map(x=>x.id)).localeCompare(String(b.map(x=>x.id))));
 return plans.length?{selected:plans[0]}:null;
}
function proposals(layout,tag,{limit=750}={}){
 const v=C.validateAssembly(layout.placements);if(!v.ok)throw Error('Connected mapped parent required.');
 const placed=layout.placements.map(C.place),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),free=placed.flatMap(p=>p.ports.filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id))),studs=placed.flatMap(p=>p.studs.filter(t=>!usedStuds.has(t.id)).map(t=>({...t,owner:p.id}))),L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds??0,found=[],stats={freePorts:free.length,freeStuds:studs.length,seats:0,offGridPin:0,footprints:0,cornerSupported:0,nominalFree:0,mirrored:0};let serial=0;
 for(const [normal,along,axis] of [[X,Z,Y],[neg(X),Z,neg(Y)],[X,Y,neg(Z)],[neg(X),Y,Z]]){
  const roots=new Map(),near=p=>p[0]>=-.5&&p[0]<=L+.5&&p[1]>=g+2&&(normal[0]<0?p[0]<=L*.30:p[0]>=L*.70);
  for(const t of free){if(Math.abs(dot(t.axis,normal))<.99||!near(t.center))continue;const c=add(t.center,normal,.5),k=key(c);if(!roots.has(k))roots.set(k,{id:t.id,host:t.owner,t,c,mode:'pin'});}
  for(const t of studs)if(same(t.normal,normal)&&near(t.center))roots.set(key(t.center),{id:t.id,host:t.owner,t,c:t.center,mode:'stud'});
  stats.seats+=roots.size;const seen=new Set();
  for(const origin of roots.values())for(const [part,n,w] of specs)for(let i=0;i<n;i++)for(let j=0;j<w;j++){
   const base=add(add(origin.c,along,-i),axis,-j),pos=add(base,normal,.4),k=part+'|'+key(pos);if(seen.has(k))continue;seen.add(k);stats.footprints++;
   // Fail early if even one corner zone has no actual contact.
   const q=[];for(let a=0;a<n;a++)for(let b=0;b<w;b++){const r=roots.get(key(add(add(base,along,a),axis,b)));if(r)q.push({...r,i:a,j:b});}
   if(q.length<2)continue;const support=footprint(q,n,w);if(!support)continue;stats.cornerSupported++;
   const id=tag+'-'+serial++,plate=raw(id+'-skin',part,pos,axis,along);let p;try{p=C.place(plate);}catch{continue;}
   const sockets=new Set(p.sockets.map(t=>key(t.center)));if(support.selected.some(a=>!sockets.has(key(a.c)))||p.cells.some(c=>Skin._solidHit(c,solid)||!Body.reserveFits(layout,c.box)))continue;stats.nominalFree++;
   const pins=support.selected.filter(a=>a.mode==='pin'),newPins=pins.map((a,i)=>raw(id+'-pin-'+i,'4274',a.t.center,normal,along)),mates=support.selected.filter(a=>a.mode==='stud').map(a=>({type:'stud-clutch',shaft:a.host,host:plate.id,stud:a.id})).concat(pins.flatMap((a,i)=>[{type:'stud-pin-joint',shaft:newPins[i].id,host:a.host,port:a.t.index},{type:'stud-clutch',shaft:newPins[i].id,host:plate.id,stud:newPins[i].id+':stud:0'}]));
   if(newPins.some(p=>!p.position.every(v=>Math.abs(v*2-Math.round(v*2))<1e-8))){stats.offGridPin++;continue;}if(!B.audit(newPins.concat(plate)).complete)continue;
   const sock=cs=>cs.map(key).sort().join(';');found.push({p,plate,normal,part,n,w,added:newPins.concat(plate),roots:mates,supportHosts:new Set(support.selected.map(a=>a.host)).size,contacts:support.selected.length,pins:newPins.length,ks:sock(p.sockets.map(t=>t.center)),ms:sock(p.sockets.map(t=>mir(t.center)))});
  }
 }
 const pk=(part,n,s)=>part+'|'+key(n)+'|'+s,map=new Map();for(const p of found){const k=pk(p.part,p.normal,p.ks),old=map.get(k);if(!old||p.pins<old.pins||p.pins===old.pins&&p.contacts>old.contacts)map.set(k,p);}
 const groups=[],seen=new Set();
 for(const a of map.values()){const k=pk(a.part,a.normal,a.ks),mk=pk(a.part,mir(a.normal),a.ms);if(seen.has(k))continue;const b=map.get(mk);if(!b)continue;seen.add(k);seen.add(mk);const sym=k===mk,q=sym?[a]:[a,b],added=q.flatMap(p=>p.added),roots=q.flatMap(p=>p.roots),skins=q.map(p=>p.plate.id);if(!sym&&a.p.cells.some(c=>b.p.cells.some(d=>C.cellOverlap(c,d))))continue;
  const bor=roots.filter(r=>r.type==='stud-pin-joint').map(r=>r.host+':'+r.port),st=roots.filter(r=>r.type==='stud-clutch').map(r=>r.stud);if(new Set(added.map(p=>p.id)).size!==added.length||new Set(bor).size!==bor.length||new Set(st).size!==st.length||layout.placements.length+added.length>C.LEGACY_GENERATION_MAX)continue;
  groups.push({added,roots,skins,carrierIds:[],normal:a.normal,part:a.part,span:q.length*a.n*a.w,contacts:q.reduce((n,p)=>n+p.contacts,0),pinCount:q.reduce((n,p)=>n+p.pins,0),supportHosts:q.map(p=>p.supportHosts),...flags});
 }
 stats.mirrored=groups.length;const bins=new Map();for(const g of groups){const p=g.added.find(p=>g.skins.includes(p.id)),band=Math.floor(4*p.position[0]/Math.max(1,L)),k=[g.part,key(g.normal).replace(/^-/,''),band].join('|');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(g);}for(const a of bins.values())a.sort((a,b)=>b.span-a.span||a.pinCount-b.pinCount||b.contacts-a.contacts||a.skins[0].localeCompare(b.skins[0]));const out=[];for(let i=0;out.length<limit;i++){let more=false;for(const a of bins.values())if(a[i]){more=true;out.push(a[i]);if(out.length===limit)break;}if(!more)break;}
 return {groups:out,stats};
}
function merge(l,o){
 const prior=C.validateAssembly(l.placements),placements=l.placements.concat(o.added),v=C.validateAssembly(placements),mk=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),mates=new Set(v.mates?.map(mk)),ids=new Set(l.placements.map(p=>p.id));if(!prior.ok||!v.ok||v.components.length!==1||o.added.some(p=>ids.has(p.id))||prior.mates.some(m=>!mates.has(mk(m)))||o.roots.some(r=>!v.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 const e=l.exteriorSkin??{},added=o.added.map(p=>p.id),partIds=[...(e.partIds??[]),...added],rec={mode:'direct-separated-root-end-skin',partIds:added,skinIds:o.skins,roots:o.roots,supportHosts:o.supportHosts,pinCount:o.pinCount,...flags},appearance={...e.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))};return {...l,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...e,partIds,groups:[...(e.groups??[]),rec],appearance,addedParts:partIds.length},researchTargetedEndSkin:{groups:[...(l.researchTargetedEndSkin?.groups??[]),rec],...flags}};
}
return Object.freeze({footprint,proposals,merge});
});

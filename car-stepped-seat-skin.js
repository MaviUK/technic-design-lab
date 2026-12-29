/* Source-only research: support a broad native stock skin from several
 * original seat levels through short, exactly seated 1x1 stock plate
 * risers. Four separated support zones, mirrored support patterns, no
 * invented connectors or physical load certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','parts','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicSteppedSeatSkin=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,Skin,Body){'use strict';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=v=>v.map(x=>-x||0),mirror=v=>[v[0],v[1],-v[2]||0],round=x=>Math.round(x*1e6)/1e6||0,add=(a,b,k=1)=>a.map((x,i)=>round(x+k*b[i])),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),key=v=>v.map(v=>Math.round(v*1e5)).join('/'),same=(a,b)=>key(a)===key(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),stock=[['3031',4,4],['3032',6,4],['3035',8,4],['3958',6,6],['3036',8,6]],protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),flags={physicalFitCertified:false,independentCADAccepted:false};
const eq=(a,b)=>Object.entries(a).every(([k,v])=>b[k]===v),kMate=m=>JSON.stringify(m),contactsKey=rows=>rows.map(q=>key(q.center)+'|'+q.steps+'|'+q.mode).sort().join(';'),socketsKey=rows=>rows.map(q=>key(q.center)).sort().join(';'),planes=[[Y,X,Z],[Y,Z,neg(X)],[Z,X,neg(Y)],[neg(Z),X,Y]];
function supportOptions(rows,n,w){
 // Every exact old outward stud at the cap plane must be accounted for.
 // Other contact points can use a half pin and/or at most two 0.4-stud
 // native plate spacers. At least two support levels are represented.
 const direct=rows.flatMap(r=>r.direct?[{...r.direct,i:r.i,j:r.j}]:[]),corners=[[0,0],[n-1,0],[0,w-1],[n-1,w-1]],choices=corners.map(([i,j])=>rows.filter(r=>Math.abs(r.i-i)<=1&&Math.abs(r.j-j)<=1).flatMap(r=>(r.direct?[r.direct]:r.options).map(q=>({...q,i:r.i,j:r.j}))).sort((a,b)=>a.steps-b.steps||(a.mode==='pin')-(b.mode==='pin')||Math.abs(a.i-i)+Math.abs(a.j-j)-Math.abs(b.i-i)-Math.abs(b.j-j)||a.id.localeCompare(b.id)).slice(0,5));if(choices.some(q=>!q.length))return null;
 let best=null;
 for(const a of choices[0])for(const b of choices[1])for(const c of choices[2])for(const d of choices[3]){
  const four=[a,b,c,d];if(new Set(four.map(q=>q.id)).size!==4||new Set(four.map(q=>q.host)).size<2||new Set(four.map(q=>q.steps)).size<2||!four.some(q=>q.steps>0))continue;
  const selected=[...direct,...four.filter(q=>!direct.some(v=>v.id===q.id))];if(selected.length<4||new Set(selected.map(q=>q.id)).size!==selected.length||new Set(selected.map(q=>key(q.center))).size!==selected.length||selected.length>12)continue;
  const x=selected.map(q=>q.i),z=selected.map(q=>q.j);if(Math.min(...x)>1||n-1-Math.max(...x)>1||Math.min(...z)>1||w-1-Math.max(...z)>1||Math.max(...x)-Math.min(...x)<n-3||Math.max(...z)-Math.min(...z)<w-3)continue;
  const cost=selected.reduce((s,q)=>s+q.steps+(q.mode==='pin'?1:0),0);if(!best||cost<best.cost||cost===best.cost&&selected.length>best.selected.length)best={selected,four,cost};
 }return best;
}
function proposals(layout,tag,{limit=420}={}){
 if(!Number.isInteger(limit)||limit<1||limit>1000)throw Error('Invalid stepped skin proposal budget.');const v=C.validateAssembly(layout.placements);if(!v.ok||v.components.length!==1)throw Error('Connected nominal incumbent required.');
 const old=layout.placements.map(C.place),solid=Skin._solidIndex(old.flatMap(p=>p.cells)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),usedPorts=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,stats={planeSeeds:0,footprints:0,cornerSupported:0,nominalFree:0,mirrored:0},found=[];let serial=0;
 const near=(c,n)=>{const [x,y,z]=c,s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return x>=-.5&&x<=L+.5&&s&&Number.isFinite(s.top)&&Number.isFinite(s.planWidth)&&Number.isFinite(s.bottom)&&y>=g+s.bottom-.5&&y+.4*n[1]<=g+s.top+.55&&Math.abs(z+.4*n[2])<=s.planWidth/2+.55&&(n[1]?y>=g+s.top-3.5:y>=g+2&&z*n[2]>0&&Math.abs(z)>=s.planWidth/2-3);};
 const fits=p=>C.place(p).cells.every(c=>Body.reserveFits(layout,c.box)&&!Skin._solidHit(c,solid));
 for(const [normal,along,axis] of planes){
  const all=new Map(),free=new Map(),seats=new Map();
  function push(map,k,q){if(!map.has(k))map.set(k,[]);map.get(k).push(q);}
  for(const h of old){const protect=protectedIds.has(h.id)||protectedRoles.has(appearance[h.id])||['wheel','tyre','gear','pin','axle','bush','stud-pin'].includes(h.def.kind);
   for(const t of h.studs){if(!same(t.normal,normal))continue;const c=t.center,k=key(c),q={id:t.id,host:h.id,t,root:c,mode:'stud'};push(all,k,q);if(!protect&&!usedStuds.has(t.id))push(free,k,q);}
  }
  const roots=[];for(const [k,a] of free){if(a.length===1&&all.get(k)?.length===1)roots.push(a[0]);}
  for(const h of old){if(protectedIds.has(h.id)||protectedRoles.has(appearance[h.id])||['wheel','tyre','gear','pin','axle','bush','stud-pin'].includes(h.def.kind))continue;
   for(const t of h.ports){if(t.type!=='round'||t.depth!==1||Math.abs(dot(t.axis,normal))<.9999||usedPorts.has(t.id))continue;const c=add(t.center,normal,.5);if(all.has(key(c)))continue;roots.push({id:t.id,host:h.id,t,root:c,mode:'pin'});}
  }
  // Map each actual root to the reachable cap-plane seats, not arbitrary
  // target voxels. All source-supported positions use exact stock increments.
  for(const q of roots)for(let steps=0;steps<=2;steps++){const center=add(q.root,normal,.4*steps);if(!near(center,normal))continue;push(seats,key(center),{...q,center,steps});}
  stats.planeSeeds+=seats.size;const visited=new Set();
  const entries=[...seats.values()].map(q=>q[0]).sort((a,b)=>a.center[0]-b.center[0]||a.center[1]-b.center[1]||a.center[2]-b.center[2]);
  for(const seed of entries)for(const [part,n,w] of stock)for(let u=0;u<n;u++)for(let j=0;j<w;j++){
   const base=add(add(seed.center,along,-u),axis,-j),pos=add(base,normal,.4),k=part+'|'+key(pos);if(visited.has(k))continue;visited.add(k);stats.footprints++;
   const cells=[];let blocked=false;for(let i=0;i<n&&!blocked;i++)for(let a=0;a<w;a++){const center=add(add(base,along,i),axis,a),k=key(center),under=all.get(k),options=seats.get(k)??[];let direct=null;
    if(under){if(under.length!==1||free.get(k)?.length!==1||free.get(k)[0].id!==under[0].id){blocked=true;break;}direct=options.find(q=>q.mode==='stud'&&q.steps===0&&q.id===under[0].id);if(!direct){blocked=true;break;}}
    if(direct||options.length)cells.push({i,j:a,center,options,direct});
   }if(blocked||cells.length<4)continue;
   const support=supportOptions(cells,n,w);if(!support)continue;stats.cornerSupported++;
   const id=tag+'-'+serial++,plate=raw(id+'-skin',part,pos,axis,along),p=C.place(plate);if(!fits(plate)||p.sockets.some(t=>!near(t.center,normal)))continue;
   const added=[],mates=[],allTop=new Set();let good=true;
   for(const [i,root] of support.selected.entries()){
    let owner=root.host,stud=root.id,center=root.root;
    if(root.mode==='pin'){
     const pin=raw(id+'-pin-'+i,'4274',root.t.center,normal,along),placed=C.place(pin),t=placed.studs.find(s=>same(s.center,center)&&same(s.normal,normal));if(!t){good=false;break;}
     added.push(pin);mates.push({type:'stud-pin-joint',shaft:pin.id,host:root.host,port:root.t.index});owner=pin.id;stud=t.id;
    }
    for(let step=0;step<root.steps;step++){
     const r=raw(id+'-riser-'+i+'-'+step,'3024',add(center,normal,.4),axis,along),q=C.place(r);if(!fits(r)||!q.sockets.some(t=>same(t.center,center)&&same(t.normal,normal))){good=false;break;}
     mates.push({type:'stud-clutch',shaft:owner,host:r.id,stud});added.push(r);const t=q.studs.find(t=>same(t.normal,normal));if(!t){good=false;break;}owner=r.id;stud=t.id;center=t.center;
    }
    if(!good||!same(center,root.center)||allTop.has(stud)||!p.sockets.some(t=>same(t.center,root.center)&&same(t.normal,normal))){good=false;break;}
    allTop.add(stud);mates.push({type:'stud-clutch',shaft:owner,host:plate.id,stud});
   }
   if(!good)continue;
   added.push(plate);if(!B.audit(added).complete)continue;stats.nominalFree++;
   const selected=support.selected.map(q=>({center:q.center,root:q.root,host:q.host,id:q.id,steps:q.steps,mode:q.mode})),signature=[part,key(normal),socketsKey(p.sockets),contactsKey(selected)].join('|'),reflected=[part,key(mirror(normal)),socketsKey(p.sockets.map(t=>({...t,center:mirror(t.center)}))),contactsKey(selected.map(t=>({...t,center:mirror(t.center)})))].join('|');
   found.push({p,plate,normal,part,n,w,added,roots:mates,seats:selected,signature,reflected,span:n*w,cost:support.cost});
  }
 }
 const by=new Map();for(const q of found){const old=by.get(q.signature);if(!old||q.cost<old.cost)by.set(q.signature,q);}const selected=[],seen=new Set();
 for(const a of by.values()){if(seen.has(a.signature))continue;const b=by.get(a.reflected);if(!b)continue;seen.add(a.signature);seen.add(b.signature);const q=a.signature===b.signature?[a]:[a,b],added=q.flatMap(o=>o.added),roots=q.flatMap(o=>o.roots),seatIds=q.flatMap(o=>o.seats.map(t=>t.id));if(new Set(seatIds).size!==seatIds.length||new Set(added.map(t=>t.id)).size!==added.length||layout.placements.length+added.length>C.LEGACY_GENERATION_MAX)continue;
  if(q.length>1&&a.added.flatMap(p=>C.place(p).cells).some(c=>b.added.flatMap(p=>C.place(p).cells).some(t=>C.cellOverlap(c,t))))continue;
  selected.push({part:a.part,added,roots,skins:q.map(o=>o.plate.id),seats:q.flatMap(o=>o.seats),span:q.length*a.span,cost:q.reduce((n,o)=>n+o.cost,0),supportLevels:q.map(o=>[...new Set(o.seats.map(t=>t.steps))].sort()),normal:a.normal,...flags});
 }
 stats.mirrored=selected.length;const bins=new Map();for(const q of selected){const p=q.added.find(t=>q.skins.includes(t.id)),k=[q.part,Math.abs(q.normal[2]),Math.floor(4*p.position[0]/L)].join('/');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(q);}for(const q of bins.values())q.sort((a,b)=>b.span-a.span||a.cost-b.cost||b.seats.length-a.seats.length||a.skins[0].localeCompare(b.skins[0]));const out=[];for(let i=0;out.length<limit;i++){let more=false;for(const q of bins.values())if(q[i]){out.push(q[i]);more=true;if(out.length===limit)break;}if(!more)break;}return {groups:out,stats};
}
function merge(parent,o,pass){
 const old=C.validateAssembly(parent.placements),placements=parent.placements.concat(o.added),v=C.validateAssembly(placements),m=new Set(v.mates.map(kMate)),ids=new Set(o.added.map(p=>p.id)),actual=v.mates.filter(q=>ids.has(q.host)||ids.has(q.shaft));if(!old.ok||!v.ok||v.components.length!==1||ids.size!==o.added.length||new Set(o.roots.map(kMate)).size!==o.roots.length||actual.length!==o.roots.length||old.mates.some(x=>!m.has(kMate(x)))||o.roots.some(r=>!actual.some(q=>eq(r,q))))return null;
 const e=parent.exteriorSkin??{},partIds=[...(e.partIds??[]),...o.added.map(p=>p.id)],record={mode:'mixed-level-four-zone-stock-skin',pass,partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots,seats:o.seats,supportLevels:o.supportLevels,...flags},appearance={...e.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))};
 return {...parent,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...e,partIds,groups:[...(e.groups??[]),record],appearance,addedParts:partIds.length},researchSteppedSeatSkin:{groups:[...(parent.researchSteppedSeatSkin?.groups??[]),record],...flags},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({supportOptions,proposals,merge});
});

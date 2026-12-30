/* Original photo bodywork: fully supported native stock slopes, exact mirrored
 * footprints and directional orientation. No physical fit or load claim. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','parts','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicWideNativeSlopes=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,Skin,Body){'use strict';
const stock=[['3039',2,2],['3298',3,2],['3037',2,4],['15068',2,2],['11477',2,1]],protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],flags={physicalFitCertified:false,independentCADAccepted:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=v=>v.map(x=>Math.round(x*1e5)).join('/'),seatKey=(c,n)=>key(c)+'|'+key(n),mirror=v=>[v[0],v[1],-v[2]||0],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1]||0,a[2]*b[0]-a[0]*b[2]||0,a[0]*b[1]-a[1]*b[0]||0],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),add=(a,b,k=1)=>a.map((x,i)=>Math.round((x+k*b[i])*1e6)/1e6||0),mateKey=m=>JSON.stringify(m);
function proposals(parent,tag,{limit=240}={}){
 if(!Number.isInteger(limit)||limit<1||limit>720)throw Error('Invalid slope proposal budget');
 const old=C.validateAssembly(parent.placements);if(!old.ok||old.components.length!==1)throw Error('Connected incumbent required');
 const placed=parent.placements.map(C.place),used=new Set(old.mates.map(m=>m.stud).filter(Boolean)),appearance={...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance},protectedIds=new Set(parent.researchWindowInsert?.skinIds??[]),all=new Map(),free=new Map(),L=parent.dimensions.lengthStuds,g=parent.mount.groundPlaneStuds,solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),stats={freeSeats:0,footprints:0,mirrored:0,nominalFree:0,selected:0};
 const push=(m,k,q)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(q);};
 for(const p of placed)for(const t of p.studs){const k=seatKey(t.center,t.normal),[x,y,z]=t.center,n=t.normal,i=Math.max(0,Math.min(L,Math.round(x))),s=parent.target.stations[i],q={owner:p.id,t};push(all,k,q);
  if(protectedIds.has(p.id)||protectedRoles.has(appearance[p.id])||!['plate','technic-brick','slope','stud-pin'].includes(p.def.kind)||used.has(t.id)||x<-.01||x>L+.01||y<g+1||n[1]<0||n[2]*z<0||!s||!Number.isFinite(s.top)||!Number.isFinite(s.planWidth))continue;
  if(n[1]===1&&y-g<s.top-3.3||n[2]&&Math.abs(z)<s.planWidth/2-2.1||n[0]&&Math.min(x,L-x)>3.5)continue;
  push(free,k,{...q,weight:n[1]?Math.abs(y-g-s.top):n[2]?Math.abs(Math.abs(z)-s.planWidth/2):Math.min(x,L-x)});
 }
 stats.freeSeats=free.size;
 function seats(center,normal,along,n,w){const axis=cross(along,normal),roots=[];for(let i=0;i<n;i++)for(let j=0;j<w;j++){const pos=add(add(center,along,i),axis,j),k=seatKey(pos,normal),q=free.get(k);if(q?.length!==1||all.get(k)?.length!==1)return null;roots.push(q[0]);}return roots;}
 function piece(id,part,center,normal,along,roots){const p={id,part,position:center,axis:cross(along,normal),along,colour_key:'unspecified'},q=C.place(p);if(q.sockets.length!==roots.length||!roots.every(r=>q.sockets.some(s=>seatKey(s.center,s.normal)===seatKey(r.t.center,r.t.normal))))return null;
  if(!q.cells.every(c=>Body.reserveFits(parent,c.box)&&!Skin._solidHit(c,solid)))return null;return {p,q};}
 const out=[],seen=new Set();
 for(const a of free.values()){if(a.length!==1)continue;const t=a[0].t,normal=t.normal;
  for(const [part,n,w] of stock)for(const along of dirs.filter(d=>dot(d,normal)===0)){
   const first=seats(t.center,normal,along,n,w);if(!first)continue;stats.footprints++;
   const axis=cross(along,normal),mc=mirror(add(t.center,axis,w-1)),mn=mirror(normal),md=mirror(along),second=seats(mc,mn,md,n,w);if(!second)continue;
   const aa=first.map(r=>r.t.id).sort(),bb=second.map(r=>r.t.id).sort(),central=same(aa,bb);
   if(central&&(!same(normal,mn)||!same(along,md))||!central&&aa.some(id=>bb.includes(id)))continue;
   const identity=part+'|'+[key(t.center)+'|'+key(normal)+'|'+key(along),key(mc)+'|'+key(mn)+'|'+key(md)].sort().join('|');if(seen.has(identity))continue;seen.add(identity);stats.mirrored++;
   const id=tag+'-'+out.length,a=piece(id+'-a',part,t.center,normal,along,first);if(!a)continue;const items=[a],rootGroups=[first];
   if(!central){const b=piece(id+'-b',part,mc,mn,md,second);if(!b||a.q.cells.some(c=>b.q.cells.some(d=>C.cellOverlap(c,d))))continue;items.push(b);rootGroups.push(second);}
   const added=items.map(q=>q.p),roots=items.flatMap((q,j)=>rootGroups[j].map(r=>({id:q.p.id,host:r.owner,stud:r.t.id}))),seatRows=items.flatMap((q,j)=>rootGroups[j].map(r=>({partId:q.p.id,host:r.owner,stud:r.t.id,center:r.t.center,normal:r.t.normal})));
   stats.nominalFree++;out.push({part,added,roots,seats:seatRows,central,normal,weight:rootGroups.flat().reduce((s,q)=>s+q.weight,0)/roots.length,region:Math.min(3,Math.max(0,Math.floor(4*t.center[0]/L))),axis:normal.findIndex(x=>x)});
  }
 }
 const bins=new Map();for(const o of out.sort((a,b)=>a.weight-b.weight||a.added[0].id.localeCompare(b.added[0].id))){const k=[o.part,o.region,o.axis].join('/');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}
 const chosen=[];for(const [part] of stock){const rows=[...bins.entries()].filter(([k])=>k.startsWith(part+'/')).sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v);for(let i=0,count=0;count<limit&&rows.some(r=>r.length>i);i++)for(const row of rows)if(row[i]&&count<limit){chosen.push(row[i]);count++;}}
 stats.selected=chosen.length;return {groups:chosen,stats};
}
function merge(parent,o,pass){
 const old=C.validateAssembly(parent.placements),placements=parent.placements.concat(o.added),v=C.validateAssembly(placements),m=new Set(v.mates.map(mateKey)),ids=new Set(o.added.map(p=>p.id)),actual=v.mates.filter(q=>ids.has(q.host)||ids.has(q.shaft)),def=stock.find(q=>q[0]===o.part);
 if(!def||!old.ok||!v.ok||v.components.length!==1||ids.size!==o.added.length||old.mates.some(q=>!m.has(mateKey(q)))||actual.length!==o.roots.length||o.roots.length!==def[1]*def[2]*o.added.length||new Set(o.roots.map(r=>r.stud)).size!==o.roots.length||o.roots.some(r=>!actual.some(q=>q.type==='stud-clutch'&&q.host===r.id&&q.shaft===r.host&&q.stud===r.stud)))return null;
 const e=parent.exteriorSkin??{},partIds=[...(e.partIds??[]),...ids],record={mode:'fully-seated-native-wide-or-curved-slope',part:o.part,pass,partIds:[...ids],roots:o.roots,seats:o.seats,...flags},appearance={...e.appearance,...Object.fromEntries([...ids].map(id=>[id,'body']))};
 return {...parent,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...e,partIds,groups:[...(e.groups??[]),record],appearance,addedParts:partIds.length},researchWideNativeSlopes:{groups:[...(parent.researchWideNativeSlopes?.groups??[]),record],...flags},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({stock,proposals,merge});
});

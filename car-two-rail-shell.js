(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-exterior-skin","car-scale-bodywork","car-directed-surface-cladding-precise"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork,root.TechnicDirectedSurfaceCladding]));if(l)module.exports=api;else root.TechnicTwoRailShell=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Body,Directed){'use strict';
/* Research: two independently rooted rails carry a broad mirrored outer
 * body plate. The outer face is seated on actual studs, never floated from
 * a photo mask. Full mapped mates, source clash and fixed-view checks follow. */
const E=1e-7,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=v=>v.map(x=>-x||0),key=v=>v.map(x=>Math.round(x*1e6)).join(','),same=(a,b)=>key(a)===key(b),mirror=v=>[v[0],v[1],-v[2]||0],add=(a,b,k=1)=>a.map((x,i)=>Math.round((x+b[i]*k)*1e6)/1e6||0),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),specs=[['3031',4,4],['3032',6,4],['3035',8,4],['3958',6,6],['3036',8,6]],extent=(a,k)=>[Math.min(...a.map(p=>p.center[k])),Math.max(...a.map(p=>p.center[k]))],overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0]),sort=a=>[...a].sort(),socketKey=a=>a.map(s=>key(s.center)).sort().join(';'),boxOverlap=(a,b)=>a.some(x=>b.some(y=>C.cellOverlap(x,y)));
function rail(o){
 if(!o||o.skins?.length!==2||!o.sign)return null;
 const plates=o.skins.map(id=>C.place(o.added.find(p=>p.id===id))),a=plates.find(p=>same(p.studs[0]?.normal??[0,0,0],Z)),b=plates.find(p=>same(p.studs[0]?.normal??[0,0,0],neg(Z)));
 if(!a||!b||!a.studs.length||a.studs.length!==b.studs.length||a.studs.some(s=>!same(s.normal,Z))||b.studs.some(s=>!same(s.normal,neg(Z)))||socketKey(a.studs.map(s=>({center:mirror(s.center)})))!==socketKey(b.studs))return null;
 const x=extent(a.studs,0),y=extent(a.studs,1),z=extent(a.studs,2);
 if(x[1]-x[0]<3-E||y[1]-y[0]>1+E||z[1]-z[0]>E||z[0]<=0)return null;
 return {o,a,b,x,y,z:z[0]};
}
function rootsKey(r){return r.type==='stud-pin-joint'?'port:'+r.host+':'+r.port:r.type==='stud-clutch'?'stud:'+r.stud:null;}
function pairRoots(a,b){
 const k=a.o.roots.map(rootsKey),q=b.o.roots.map(rootsKey);return k.every(Boolean)&&q.every(Boolean)&&!k.some(x=>q.includes(x))&&new Set(a.o.added.map(p=>p.id).concat(b.o.added.map(p=>p.id))).size===a.o.added.length+b.o.added.length;
}
function outerPairs(a,b,tag,limit=80){
 if(!a||!b||Math.abs(a.z-b.z)>E||Math.abs(a.x[0]-b.x[0]-Math.round(a.x[0]-b.x[0]))>E||Math.abs(a.y[0]-b.y[0]-Math.round(a.y[0]-b.y[0]))>E||overlap(a.y,b.y)>=-E||overlap(a.x,b.x)<2-E||Math.max(a.y[0],b.y[0])-Math.min(a.y[1],b.y[1])>5+E||!pairRoots(a,b))return [];
 const roots=(p,r)=>p.studs.map(t=>({...t,owner:p.id,rail:r})),plus=roots(a.a,0).concat(roots(b.a,1)),minus=roots(a.b,0).concat(roots(b.b,1)),mp=new Map(plus.map(t=>[key(t.center),t])),mn=new Map(minus.map(t=>[key(t.center),t])),out=[],seen=new Set();let serial=0;
 function seats(p,map,n,w){
  const contacts=p.sockets.map(s=>map.get(key(s.center))).filter(Boolean),groups=[0,1].map(k=>contacts.filter(a=>a.rail===k));
  if(contacts.length<4||groups.some(a=>a.length<2||extent(a,0)[1]-extent(a,0)[0]<1-E))return null;
  const ext=[extent(p.sockets,0),extent(p.sockets,1)],bound=[extent(contacts,0),extent(contacts,1)];
  if(bound[0][1]-bound[0][0]<n-3-E||bound[1][1]-bound[1][0]<w-3-E||ext.some((v,i)=>bound[i][0]-v[0]>1+E||v[1]-bound[i][1]>1+E))return null;
  return contacts.map(t=>({type:'stud-clutch',shaft:t.owner,host:p.id,stud:t.id}));
 }
 for(const t of plus)for(const [part,n,w] of specs)for(let i=0;i<n;i++)for(let j=0;j<w;j++){
   const pos=add(add(add(t.center,Z,.4),X,-i),neg(Y),-j),k=part+'|'+key(pos);if(seen.has(k))continue;seen.add(k);
   const base=add(pos,Z,-.4),quick=[];for(let k=0;k<n;k++)for(let l=0;l<w;l++){const centre=add(add(base,X,k),Y,-l),m=mp.get(key(centre));if(m)quick.push(m);}
   const u0=quick.filter(t=>t.rail===0),u1=quick.filter(t=>t.rail===1);if(u0.length<2||u1.length<2||quick.length<4||extent(quick,0)[1]-extent(quick,0)[0]<n-3-E||extent(quick,1)[1]-extent(quick,1)[0]<w-3-E)continue;
   const id=tag+'-'+serial++,p=raw(id+'-plus',part,pos,neg(Y),X),q=raw(id+'-minus',part,add(mirror(pos),Y,-(w-1)),Y,X);let pp,qq;
   try{pp=C.place(p);qq=C.place(q);}catch{continue;}
   if(socketKey(pp.sockets.map(t=>({center:mirror(t.center)})))!==socketKey(qq.sockets))throw Error('Reflected broad surface sockets differ.');
   const u=seats(pp,mp,n,w),v=seats(qq,mn,n,w);if(!u||!v||u.length!==v.length)continue;
   out.push({outer:[p,q],outerRoots:u.concat(v),outerCells:pp.cells.concat(qq.cells),span:2*n*w,part,contacts:u.length+v.length,outerPosition:p.position});
 }
 out.sort((a,b)=>b.span-a.span||b.contacts-a.contacts||key(a.outerPosition).localeCompare(key(b.outerPosition)));return out.slice(0,limit);
}
function proposals(layout,tag,{limit=900,pairLimit=360}={}){
 const v=C.validateAssembly(layout.placements);if(!v.ok)throw Error('Connected mapped starting geometry required.');
 const old=new Set(layout.placements.map(p=>p.id)),solid=Skin._solidIndex(layout.placements.flatMap(p=>C.place(p).cells)),all=Directed.proposals(layout,tag+'-rail'),regions=layout.bodyFirstCabin?.plan?.regions??[],ceil=regions.length?Math.min(...regions.map(r=>r.foot[1]))+.5:layout.dimensions.heightStuds*.65+(layout.mount?.groundPlaneStuds??0),rails=all.map(rail).filter(r=>r&&r.y[1]<=ceil),pairs=[],found=[],stats={directGroups:all.length,eligibleRailRows:rails.length,compatiblePairs:0,pairedTrials:0,outerTrials:0,sourceReady:0};
 for(let i=0;i<rails.length;i++)for(let j=i+1;j<rails.length;j++){const a=rails[i],b=rails[j];if(Math.abs(a.z-b.z)>E||overlap(a.y,b.y)>=-E||overlap(a.x,b.x)<2-E||!pairRoots(a,b))continue;
   const owners=new Set(a.o.roots.concat(b.o.roots).flatMap(r=>[r.host,r.shaft]).filter(id=>old.has(id)));if(owners.size<2)continue;const gap=Math.max(a.y[0],b.y[0])-Math.min(a.y[1],b.y[1]);if(gap>5+E)continue;
   pairs.push({a,b,area:overlap(a.x,b.x)*(Math.max(a.y[1],b.y[1])-Math.min(a.y[0],b.y[0])+1),owners:owners.size});}
 stats.compatiblePairs=pairs.length;pairs.sort((a,b)=>b.area-a.area||b.owners-a.owners||a.a.o.skins[0].localeCompare(b.a.o.skins[0]));
 let serial=0;
 for(const {a,b} of pairs.slice(0,pairLimit)){
   stats.pairedTrials++;const carriers=a.o.added.concat(b.o.added),ac=a.o.added.flatMap(p=>C.place(p).cells),bc=b.o.added.flatMap(p=>C.place(p).cells);if(boxOverlap(ac,bc))continue;
   const carrierSolid=Skin._solidIndex(ac.concat(bc)),options=outerPairs(a,b,tag+'-face-'+serial++,24);stats.outerTrials+=options.length;
   for(const o of options){if(o.outerCells.some(c=>Skin._solidHit(c,solid)||Skin._solidHit(c,carrierSolid)||!Body.reserveFits(layout,c.box))||carriers.some(p=>C.place(p).cells.some(c=>!Body.reserveFits(layout,c.box))))continue;
     const added=carriers.concat(o.outer),roots=a.o.roots.concat(b.o.roots,o.outerRoots);if(layout.placements.length+added.length>C.LEGACY_GENERATION_MAX||!B.audit(added).complete)continue;
     found.push({added,roots,skins:o.outer.map(p=>p.id),carrierIds:a.o.skins.concat(b.o.skins),span:o.span,part:o.part,contacts:o.contacts,physicalFitCertified:false});
   }
 }
 stats.sourceReady=found.length;found.sort((a,b)=>b.span-a.span||b.contacts-a.contacts||a.added.length-b.added.length||a.skins[0].localeCompare(b.skins[0]));return {groups:found.slice(0,limit),stats};
}
function merge(layout,o){
 const ids=new Set(layout.placements.map(p=>p.id));if(o.added.some(p=>ids.has(p.id)))return null;
 const placements=layout.placements.concat(o.added),v=C.validateAssembly(placements),prior=C.validateAssembly(layout.placements),k=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),mates=new Set(v.mates?.map(k));
 if(!prior.ok||!v.ok||v.components.length!==1||prior.mates.some(m=>!mates.has(k(m)))||o.roots.some(r=>!v.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 const ext=layout.exteriorSkin??{},idsNew=o.added.map(p=>p.id),partIds=[...(ext.partIds??[]),...idsNew],record={mode:'two-independent-rail-broad-shell',partIds:idsNew,skinIds:o.skins,carrierIds:o.carrierIds,roots:o.roots,physicalFitCertified:false},groups=[...(ext.groups??[]),record],appearance={...ext.appearance,...Object.fromEntries(o.skins.concat(o.carrierIds).map(id=>[id,'body']))};
 return {...layout,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...ext,partIds,groups,appearance,addedParts:partIds.length},researchTwoRailShell:{groups:[...(layout.researchTwoRailShell?.groups??[]),record],physicalFitCertified:false}};
}
return Object.freeze({rail,outerPairs,proposals,merge});
});

/* End-face transverse rails independently rooted on the left/right original
 * structure. Two separated rows carry exact stock plates via half-pin studs.
 * Geometry-only research; no physical fit or strength certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=api;else root.TechnicEndCrossSpanSkin=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Body){'use strict';
const Y=[0,1,0],Z=[0,0,1],key=p=>p.map(x=>Math.round(x*1e6)).join('/'),round=x=>Math.round(x*1e6)/1e6||0,near=(a,b)=>Math.abs(a-b)<1e-7,same=(a,b)=>key(a)===key(b),mateKey=m=>JSON.stringify(m),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),beams={2:'32316',3:'32524',4:'40490',5:'32525',6:'41239',7:'32278'},stock=[['3021',3,2],['11212',3,3],['3020',4,2],['3031',4,4],['3032',6,4],['3035',8,4],['3958',6,6],['3036',8,6],['3034',8,2],['3832',10,2],['2445',12,2]],centre={2:'3023',4:'3710',6:'3666'},protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),flags={physicalFitCertified:false,independentCADAccepted:false};
function proposals(layout,tag,{limit=360,barLimit=160,pairLimit=480}={}){
 if(![limit,barLimit,pairLimit].every(x=>Number.isInteger(x)&&x>0)||limit>1200||barLimit>400||pairLimit>1800)throw Error('Invalid end-cross-span budget.');
 const old=C.validateAssembly(layout.placements);if(!old.ok||old.components.length!==1)throw Error('Connected incumbent required.');
 const placed=layout.placements.map(C.place),used=new Set(old.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,neighbors=new Map(placed.map(p=>[p.id,new Set()])),stats={freeEndBores:0,mirroredRootPairs:0,newBars:0,existingBars:0,barPairs:0,stockTrials:0,nominalFree:0,groups:0};
 for(const m of old.mates){neighbors.get(m.host).add(m.shaft);neighbors.get(m.shaft).add(m.host);}
 const protect=h=>protectedIds.has(h.id)||protectedRoles.has(appearance[h.id]),nearEnd=(x,sign)=>Math.abs(x-(sign>0?L:0))<=Math.min(10,L*.25+1),envelope=box=>{const [lo,hi]=[box.min[0],box.max[0]];if(lo<-.5||hi>L+.5||box.min[1]<g+.5)return false;return [lo,(lo+hi)/2,hi].every(x=>{const s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return s&&box.max[1]<=g+s.top+.5&&box.min[1]>=g+s.bottom-.5&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))<=s.planWidth/2+.5;});};
 const fits=p=>C.place(p).cells.every(c=>Body.reserveFits(layout,c.box)&&envelope(c.box)&&!Skin._solidHit(c,solid));let serial=0;
 const out=[];
 for(const sign of [-1,1]){
  const normal=[sign,0,0],roots=new Map(),bars=[];
  for(const h of placed){if(protect(h))continue;for(const p of h.ports){const [x,y,z]=p.center;if(p.type!=='round'||p.depth!==1||Math.abs(p.axis[0])!==1||used.has(p.id)||!nearEnd(x,sign)||!Number.isInteger(z)||Math.abs(z)<2||Math.abs(z)>7||y<g+1)continue;const k=key(p.center);if(!roots.has(k))roots.set(k,[]);roots.get(k).push(p);stats.freeEndBores++;}}
  for(const a of roots.values()){if(a.length!==1)continue;const p=a[0],[x,y,z]=p.center;if(z<2)continue;const b=roots.get(key([x,y,-z]));if(b?.length!==1||b[0].owner===p.owner)continue;stats.mirroredRootPairs++;
   const id=tag+'-bar-'+serial++,bar=raw(id,beams[z],[round(x+sign),y,-z],normal,Z);if(!fits(bar))continue;const ports=C.place(bar).ports;if(ports.length!==2*z+1)continue;
   const pins=[raw(id+'-root-a','2780',[round(x+sign*.5),y,-z],normal,Y),raw(id+'-root-b','2780',[round(x+sign*.5),y,z],normal,Y)],original=[b[0],p],mates=pins.flatMap((pin,i)=>[{type:'pin-joint',shaft:pin.id,host:original[i].owner,port:original[i].index},{type:'pin-joint',shaft:pin.id,host:bar.id,port:i?2*z:0}]);
   if(!B.audit(pins.concat(bar)).complete)continue;bars.push({bar,newParts:pins.concat(bar),roots:mates,originalHosts:original.map(q=>q.owner),rootIds:original.map(t=>t.id),x:round(x+sign),y,ports:new Map(ports.slice(1,-1).map(p=>[p.center[2],p]))});stats.newBars++;
  }
  for(const h of placed){if(protect(h)||h.def.kind!=='beam'||Math.abs(h.axis[0])!==1||Math.abs(h.along[2])!==1||neighbors.get(h.id).size<2||!nearEnd(h.position[0],sign)||h.position[1]<g+1)continue;
   const avail=h.ports.filter(p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[0])===1&&!used.has(p.id));if(avail.length<2)continue;
   const ports=new Map(avail.map(p=>[p.center[2],p]));if(![...ports.keys()].some(v=>v>0&&ports.has(-v)))continue;
   bars.push({bar:layout.placements.find(p=>p.id===h.id),newParts:[],roots:[],originalHosts:[...neighbors.get(h.id)],rootIds:['retained:'+h.id],x:h.position[0],y:h.position[1],ports});stats.existingBars++;
  }
  bars.sort((a,b)=>sign*(b.x-a.x)||b.ports.size-a.ports.size||b.y-a.y||a.bar.id.localeCompare(b.bar.id));const pairs=[];
  for(let i=0;i<Math.min(bars.length,barLimit);i++)for(let j=i+1;j<Math.min(bars.length,barLimit);j++){let a=bars[i],b=bars[j];if(a.y>b.y)[a,b]=[b,a];const d=b.y-a.y;if(!near(a.x,b.x)||!Number.isInteger(d)||d<1||d>5||a.bar.id===b.bar.id||new Set(a.rootIds.concat(b.rootIds)).size!==a.rootIds.length+b.rootIds.length||new Set(a.originalHosts.concat(b.originalHosts)).size<2)continue;pairs.push({a,b,d});}
  stats.barPairs+=pairs.length;pairs.sort((u,v)=>sign*(v.a.x-u.a.x)||v.d-u.d||Math.min(v.a.ports.size,v.b.ports.size)-Math.min(u.a.ports.size,u.b.ports.size)||u.a.y-v.a.y);
  for(const {a,b,d} of pairs.slice(0,pairLimit)){
   const zkeys=[...new Set([...a.ports.keys(),...b.ports.keys()])],reach=Math.floor(Math.max(...zkeys.map(Math.abs)));if(reach<1)continue;
   function cap(id,part,n,w,ylo,zlo,isCentre=false){
    const zhi=zlo+n-1,axis=isCentre?[0,0,-sign]:Y,along=isCentre?Y:[0,0,sign],p=raw(id,part,[round(a.x+sign*.9),ylo,isCentre?0:(sign>0?zlo:zhi)],axis,along);if(!fits(p))return null;
    const sockets=new Set(C.place(p).sockets.map(s=>key(s.center))),pins=[],mates=[],seatRows=[];
    for(const row of [a,b]){const seats=[];for(let z=zlo;z<=zhi;z++){const t=row.ports.get(z);if(t&&sockets.has(key([round(a.x+sign*.5),row.y,z])))seats.push({z,t});}
     if(isCentre?seats.length!==1:seats.length<2||seats[0].z-zlo>1||zhi-seats.at(-1).z>1||seats.at(-1).z-seats[0].z<Math.max(1,n-3))return null;
     const selected=isCentre?seats:[seats[0],seats.at(-1)];seatRows.push(selected.map(s=>s.z));
     for(const {t} of selected){const pin=raw(id+'-pin-'+pins.length,'4274',t.center,normal,Y);pins.push(pin);mates.push({type:'stud-pin-joint',shaft:pin.id,host:t.owner,port:t.index},{type:'stud-clutch',shaft:pin.id,host:p.id,stud:pin.id+':stud:0'});}
    }
    return {p,pins,mates,seatRows};
   }
   for(const [part,n,w] of stock){if(d>w-1||d<w-3)continue;for(let j=0;j<=w-1-d;j++){if(j>1||w-1-(j+d)>1)continue;const ylo=a.y-j;
    const modes=[];if(n%2===1&&Math.floor(n/2)<=reach)modes.push({single:true,zlo:-Math.floor(n/2)});for(let zlo=1;zlo<=reach;zlo++)if(zlo+n-1<=reach+1)modes.push({single:false,zlo});
    for(const mode of modes){stats.stockTrials++;const id=tag+'-skin-'+serial++,p=cap(id+'-a',part,n,w,ylo,mode.zlo);if(!p)continue;const q=mode.single?null:cap(id+'-b',part,n,w,ylo,-mode.zlo-n+1);if(!mode.single&&!q)continue;
     const center=!mode.single&&mode.zlo===1&&centre[w]?cap(id+'-centre',centre[w],1,w,ylo,0,true):null,caps=[p,...(q?[q]:[]),...(center?[center]:[])],cells=caps.map(c=>C.place(c.p).cells);if(cells.some((cs,i)=>cells.slice(0,i).some(ds=>cs.some(c=>ds.some(d=>C.cellOverlap(c,d))))))continue;
     const added=a.newParts.concat(b.newParts,caps.flatMap(c=>c.pins.concat(c.p))),roots=a.roots.concat(b.roots,caps.flatMap(c=>c.mates)),skins=caps.map(c=>c.p.id);if(added.length>24||!B.audit(added).complete||new Set(added.map(p=>p.id)).size!==added.length)continue;
     stats.nominalFree++;out.push({part,sign,added,roots,skins,barIds:[a.bar.id,b.bar.id],originalHosts:[...new Set(a.originalHosts.concat(b.originalHosts))].sort(),seatRows:caps.map(c=>c.seatRows),centreFilled:!!center||mode.single,area:n*w*(q?2:1)+(center?w:0),x:a.x,y:ylo});
    }
   }}
  }
 }
 const unique=new Map();for(const q of out){const k=q.part+'|'+q.sign+'|'+q.added.filter(p=>q.skins.includes(p.id)).map(p=>key(p.position)+'|'+key(p.axis)+'|'+key(p.along)).sort().join(';');if(!unique.has(k)||q.added.length<unique.get(k).added.length)unique.set(k,q);}
 const bins=new Map();for(const q of [...unique.values()].sort((a,b)=>b.area-a.area||a.added.length-b.added.length||Number(b.centreFilled)-Number(a.centreFilled)||a.x-b.x||a.y-b.y)){const k=q.sign+'/'+q.part;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(q);}
 const lists=[...bins.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v),groups=[];for(let i=0;groups.length<limit&&lists.some(l=>l.length>i);i++)for(const list of lists)if(list[i]&&groups.length<limit)groups.push(list[i]);stats.groups=groups.length;return {groups,stats};
}
function merge(parent,o,pass){
 const rows=parent.placements.concat(o.added),v=C.validateAssembly(rows),old=C.validateAssembly(parent.placements),ids=new Set(o.added.map(p=>p.id)),actual=v.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft)),m=new Set(v.mates.map(mateKey));
 if(!v.ok||v.components.length!==1||!old.ok||ids.size!==o.added.length||old.mates.some(q=>!m.has(mateKey(q)))||actual.length!==o.roots.length||new Set(o.roots.map(mateKey)).size!==o.roots.length||o.roots.some(q=>!actual.some(m=>Object.entries(q).every(([k,v])=>m[k]===v)))||o.originalHosts.length<2||o.barIds.length!==2||o.skins.length<1)return null;
 const oldIds=new Set(parent.placements.map(p=>p.id)),by=new Map(rows.map(p=>[p.id,p])),original=new Set();
 for(const id of o.barIds){const bar=by.get(id);if(!bar||C.place(bar).def.kind!=='beam'||Math.abs(bar.axis[0])!==1||Math.abs(bar.along[2])!==1)return null;if(oldIds.has(id)){const n=new Set(old.mates.filter(x=>x.host===id||x.shaft===id).map(x=>x.host===id?x.shaft:x.host));if(n.size<2)return null;for(const x of n)original.add(x);}else{const pins=o.roots.filter(m=>m.host===id&&m.type==='pin-joint').map(m=>m.shaft);if(pins.length!==2)return null;const hosts=pins.map(pid=>o.roots.find(m=>m.shaft===pid&&m.type==='pin-joint'&&oldIds.has(m.host))?.host);if(hosts.some(x=>!x)||new Set(hosts).size!==2)return null;for(const h of hosts)original.add(h);}}
 if(JSON.stringify([...original].sort())!==JSON.stringify(o.originalHosts))return null;
 const bs=o.barIds.map(id=>C.place(by.get(id)));if(!near(bs[0].position[0],bs[1].position[0])||bs[0].position[1]>=bs[1].position[1])return null;
 const actualRows=o.skins.map(id=>{const ps=o.roots.filter(m=>m.host===id&&m.type==='stud-clutch').map(m=>m.shaft);return o.barIds.map(bar=>ps.filter(pid=>o.roots.some(m=>m.shaft===pid&&m.host===bar&&m.type==='stud-pin-joint')).map(pid=>by.get(pid).position[2]).sort((a,b)=>a-b));});if(JSON.stringify(actualRows)!==JSON.stringify(o.seatRows)||actualRows.some((r,i)=>r.some(s=>s.length!==(o.skins[i].endsWith('-centre')?1:2))))return null;
 const ext=parent.exteriorSkin??{},partIds=[...(ext.partIds??[]),...ids],record={mode:'independent-end-crossspan-rails',part:o.part,pass,partIds:[...ids],skinIds:o.skins,barIds:o.barIds,originalHosts:o.originalHosts,roots:o.roots,seatRows:o.seatRows,centreFilled:o.centreFilled,...flags},appearance={...ext.appearance,...Object.fromEntries(o.skins.concat(o.barIds.filter(id=>ids.has(id))).map(id=>[id,'body']))};
 return {...parent,placements:rows,validation:v,bom:C.billOfMaterials(rows),exteriorSkin:{...ext,partIds,groups:[...(ext.groups??[]),record],appearance,addedParts:partIds.length},researchEndCrossSpanSkin:{groups:[...(parent.researchEndCrossSpanSkin?.groups??[]),record],...flags},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({proposals,merge});
});
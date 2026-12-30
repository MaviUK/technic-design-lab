/* Research only: two transverse beams rooted in distinct left/right
 * vertical round bores, carrying mirrored broad roof/deck plates through
 * four real half-pin seats each. Nominal geometry; no load certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(...(l?['connections','cad-bridge','parts','car-exterior-skin','car-scale-bodywork'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCarExteriorSkin,root.TechnicCarScaleBodywork]));if(l)module.exports=p;else root.TechnicCrossSpanDeck=p;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,Skin,Body){'use strict';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],key=v=>v.map(x=>Math.round(x*1e6)).join(','),same=(a,b)=>key(a)===key(b),raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),round=x=>Math.round(x*1e6)/1e6||0,near=(a,b)=>Math.abs(a-b)<1e-7,beams={2:'32316',3:'32524',4:'40490',5:'32525',6:'41239',7:'32278'},plates=[['3031',4,4],['3032',6,4],['3035',8,4],['3958',6,6],['3036',8,6],['3832',10,2],['2445',12,2]],centre={4:'3710',6:'3666',10:'4477'},protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']);
const mateEq=(a,b)=>Object.entries(a).every(([k,v])=>b[k]===v),mateKey=m=>JSON.stringify(m);
function proposals(layout,tag,{limit=360,barLimit=160,pairLimit=300,focus=null}={}){
 if(!Number.isInteger(limit)||limit<1||limit>2400||!Number.isInteger(barLimit)||barLimit<1||barLimit>1000||!Number.isInteger(pairLimit)||pairLimit<1||pairLimit>1500)throw Error('Invalid bounded cross-span portfolio.');
 if(focus&&typeof focus.boxes!=='function')throw Error('Invalid fixed-source deck focus.');
 const placed=layout.placements.map(C.place),v=C.validateAssembly(layout.placements);if(!v.ok||v.components.length!==1)throw Error('Connected native incumbent required.');
 const used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),g=layout.mount.groundPlaneStuds,L=layout.dimensions.lengthStuds,roots=new Map(),diagnostics={freeVerticalBores:0,mirroredRoots:0,freeCrossbars:0,barPairs:0,existingCrossbars:0,plateTrials:0,nominalFree:0,supportedGroups:0,longitudinalGroups:0};
 const nearEnvelope=box=>{const lo=box.min[0],hi=box.max[0];if(lo<-.5||hi>L+.5)return false;return [lo,(lo+hi)/2,hi].every(x=>{const s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];return box.max[1]<=g+s.top+.5&&box.min[1]>=g+s.bottom-.5&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))<=s.planWidth/2+.5;});};
 const fits=p=>C.place(p).cells.every(c=>Body.reserveFits(layout,c.box)&&nearEnvelope(c.box)&&!Skin._solidHit(c,solid));
 for(const h of placed){if(protectedIds.has(h.id)||protectedRoles.has(appearance[h.id]))continue;for(const t of h.ports){if(t.type!=='round'||t.depth!==1||Math.abs(t.axis[1])!==1||used.has(t.id))continue;const [x,y,z]=t.center;if(!Number.isInteger(z)||Math.abs(z)<2||Math.abs(z)>7||x<0||x>L||!Number.isFinite(y))continue;
  const s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];if(!s||!Number.isFinite(s.top)||!Number.isFinite(s.planWidth)||y<g+s.top-5||y+1.9>g+s.top+.55||Math.abs(z)>s.planWidth/2+.25)continue;
  const k=key(t.center);if(!roots.has(k))roots.set(k,[]);roots.get(k).push(t);diagnostics.freeVerticalBores++;
 }}
 const bars=[];let serial=0;
 for(const ts of roots.values()){if(ts.length!==1)continue;const t=ts[0],[x,y,z]=t.center;if(z<2)continue;const other=roots.get(key([x,y,-z]));if(other?.length!==1||other[0].owner===t.owner)continue;diagnostics.mirroredRoots++;
  const id=tag+'-bar-'+serial++,bar=raw(id,beams[z],[x,y+1,-z],Y,Z);if(!fits(bar))continue;const bp=C.place(bar),pins=[raw(id+'-root-minus','2780',[x,y+.5,-z],Y,X),raw(id+'-root-plus','2780',[x,y+.5,z],Y,X)],r=[other[0],t],mates=pins.flatMap((p,i)=>[{type:'pin-joint',shaft:p.id,host:r[i].owner,port:r[i].index},{type:'pin-joint',shaft:p.id,host:bar.id,port:i?2*z:0}]);
  if(bp.ports.length!==2*z+1||!B.audit([bar,...pins]).complete)continue;bars.push({x,y:y+1,r:z,bar,pins,roots:mates,hostIds:r.map(q=>q.owner),rootIds:r.map(q=>q.id),ports:new Map(bp.ports.slice(1,-1).map(p=>[p.center[2],p])),priority:g+layout.target.stations[Math.round(x)].top-y});diagnostics.freeCrossbars++;
 }
 // Existing transverse beams are legitimate carrier rows, not reconstructed
 // photo surfaces. They must already have at least two distinct connected
 // neighbours and expose only currently unoccupied vertical round bores.
 const mateNeighbours=new Map(placed.map(p=>[p.id,new Set()]));for(const m of v.mates){mateNeighbours.get(m.host).add(m.shaft);mateNeighbours.get(m.shaft).add(m.host);}
 for(const h of placed){if(h.def.kind!=='beam'||Math.abs(h.axis[1])!==1||Math.abs(h.along[2])!==1||mateNeighbours.get(h.id).size<2||protectedIds.has(h.id)||protectedRoles.has(appearance[h.id]))continue;
  const [x,y]=h.position,s=layout.target.stations[Math.max(0,Math.min(L,Math.round(x)))];if(!s||y<g+s.top-4||y+.9>g+s.top+.55)continue;const all=h.ports.filter(t=>t.type==='round'&&t.depth===1&&Math.abs(t.axis[1])===1),z=all.map(t=>t.center[2]),r=Math.min(-Math.min(...z),Math.max(...z));if(r<2||r>7)continue;
  const free=all.filter(t=>!used.has(t.id)&&Math.abs(t.center[2])<=r),portMap=new Map(free.map(t=>[t.center[2],t]));if(free.length<2||![...portMap].some(([z])=>z>0&&portMap.has(-z)))continue;
  bars.push({x,y,r,bar:layout.placements.find(p=>p.id===h.id),pins:[],roots:[],existing:true,hostIds:[...mateNeighbours.get(h.id)].sort(),rootIds:['retained:'+h.id],ports:portMap,priority:g+s.top-y+1});diagnostics.existingCrossbars++;
 }
 const barParts=b=>b.existing?[]:b.pins.concat(b.bar);
 bars.sort((a,b)=>a.priority-b.priority||b.r-a.r||a.x-b.x||a.bar.id.localeCompare(b.bar.id));const pairs=[];
 for(let i=0;i<Math.min(bars.length,barLimit);i++)for(let j=i+1;j<Math.min(bars.length,barLimit);j++){let a=bars[i],b=bars[j];if(a.x>b.x)[a,b]=[b,a];const d=b.x-a.x;if(!near(a.y,b.y)||!Number.isInteger(d)||d<2||d>11||a.bar.id===b.bar.id||new Set(a.rootIds.concat(b.rootIds)).size!==a.rootIds.length+b.rootIds.length||new Set(a.hostIds.concat(b.hostIds)).size<2)continue;
  pairs.push({a,b,d,r:Math.min(a.r,b.r),priority:(a.priority+b.priority)/2});}
 diagnostics.barPairs=pairs.length;
 if(focus){for(const p of pairs){p.focus=focus.boxes([{min:[p.a.x-1.5,p.a.y-.5,-p.r-.5],max:[p.b.x+1.5,p.a.y+1.8,p.r+.5]}]);}diagnostics.focusedPairs=pairs.filter(p=>p.focus.hits).length;}
 pairs.sort((a,b)=>(focus?(b.focus.hits-a.focus.hits||a.focus.distance-b.focus.distance):0)||b.r-a.r||a.priority-b.priority||b.d-a.d||a.a.x-b.a.x);
 const groups=[],seen=new Set();let groupId=0;
 const portSeat=(b,z)=>b.ports.get(z);
 function addCap(id,part,origin,n,w,a,b){
  const p=raw(id,part,[origin[0],a.y+.9,origin[1]],Z,X);if(!fits(p))return null;
  const x0=origin[0],x1=x0+n-1,z0=origin[1],z1=z0+w-1,seatRows=[a,b].map(bar=>{const options=[];for(let z=z0;z<=z1;z++)if(portSeat(bar,z))options.push(z);if(w===1)return options.length===1?options:null;if(options.length<2||options[0]-z0>1||z1-options.at(-1)>1||options.at(-1)-options[0]<Math.max(1,w-3))return null;return [options[0],options.at(-1)];});
  if(seatRows.some(q=>!q)||a.x-x0<0||a.x-x0>1||x1-b.x<0||x1-b.x>1)return null;const placed=C.place(p),sockets=new Set(placed.sockets.map(t=>key(t.center))),pins=[],roots=[];
  for(const [i,bar] of [a,b].entries())for(const z of seatRows[i]){const t=portSeat(bar,z),pid=id+'-pin-'+i+'-'+z,pin=raw(pid,'4274',t.center,Y,X);if(!sockets.has(key([bar.x,bar.y+.5,z])))throw Error('Cap socket geometry not reproduced.');pins.push(pin);roots.push({type:'stud-pin-joint',shaft:pid,host:bar.bar.id,port:t.index},{type:'stud-clutch',shaft:pid,host:p.id,stud:pid+':stud:0'});}
  return {plate:p,pins,roots,seats:seatRows.flatMap((zs,i)=>zs.map(z=>[i,z])),cells:placed.cells};
 }
 for(const {a,b,d,r} of pairs.slice(0,pairLimit))for(const [part,n,w] of plates){
  if(!P.byId[part]||n-3>d||d>n-1||r<w||w<2)continue;
  for(const x0 of [a.x,a.x-1]){if(b.x>x0+n-1||x0+n-1-b.x>1)continue;for(let z0=1;z0<=Math.min(3,r-w+1);z0++){diagnostics.plateTrials++;const k=[a.x,b.x,a.y,a.r,b.r,part,x0,z0].join('/');if(seen.has(k))continue;seen.add(k);
   const id=tag+'-deck-'+groupId++,plus=addCap(id+'-plus',part,[x0,z0],n,w,a,b),minus=addCap(id+'-minus',part,[x0,-z0-w+1],n,w,a,b);if(!plus||!minus)continue;
   const caps=[plus,minus];if(z0===1&&centre[n]&&P.byId[centre[n]]){const mid=addCap(id+'-centre',centre[n],[x0,0],n,1,a,b);if(mid)caps.push(mid);}
   // Plate outlines may meet at zero-width seams; volume overlaps forbidden.
   if(caps.some((q,i)=>caps.slice(i+1).some(p=>q.cells.some(c=>p.cells.some(e=>C.cellOverlap(c,e))))))continue;
   const seatKeys=caps.flatMap(c=>c.seats.map(x=>x.join('/')));if(new Set(seatKeys).size!==seatKeys.length)continue;
   const added=[...barParts(a),...barParts(b),...caps.flatMap(c=>[...c.pins,c.plate])],roots=a.roots.concat(b.roots,...caps.map(c=>c.roots)),skins=caps.map(q=>q.plate.id),carrierIds=[a,b].filter(q=>!q.existing).map(q=>q.bar.id);diagnostics.nominalFree++;
   if(layout.placements.length+added.length>C.LEGACY_GENERATION_MAX||!B.audit(added).complete)continue;
   groups.push({part,added,roots,skins,carrierIds,span:2*n*w+(caps.length===3?n:0),support:{x:[a.x,b.x],y:a.y,mountWidths:[a.r,b.r],originalHosts:a.hostIds.concat(b.hostIds),centreFilled:caps.length===3},physicalFitCertified:false});diagnostics.supportedGroups++;
  }}
 }
 // A longitudinal liftarm can span a wider unsupported bay than a
 // single-layer decorative plate. Each rail has two genuine vertical
 // pin joints at separated transverse rows; maximum one-hole overhang.
 // This is a nominal connection proof, not a beam strength claim.
 const lengths={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'};
 for(const {a,b,d} of pairs.slice(0,pairLimit)){
  const options=[];for(const n of [d+1,d+2,d+3].filter(n=>lengths[n]))for(const x0 of [a.x,a.x-1]){if(b.x>x0+n-1||x0+n-1-b.x>1)continue;
   const candidates=[],usedZ=new Set();for(const [z] of a.ports){if(z<0||!b.ports.has(z)||z>0&&(!a.ports.has(-z)||!b.ports.has(-z))||usedZ.has(z))continue;const zs=z?[z,-z]:[0],rails=[],pins=[],roots=[];
    for(const zz of zs){const id=tag+'-long-'+groupId+++'-'+zz,p=raw(id,lengths[n],[x0,a.y+1,zz],Y,X);if(!fits(p)){rails.length=0;break;}const pp=C.place(p);rails.push(p);
     for(const [i,row] of [a,b].entries()){const t=row.ports.get(zz),seat=pp.ports.find(q=>same(q.center,[row.x,row.y+1,zz]));if(!seat)throw Error('Longitudinal beam seat missing.');const pin=raw(id+'-pin-'+i,'2780',[row.x,row.y+.5,zz],Y,X);pins.push(pin);roots.push({type:'pin-joint',shaft:pin.id,host:row.bar.id,port:t.index},{type:'pin-joint',shaft:pin.id,host:id,port:seat.index});}
    }if(!rails.length)continue;usedZ.add(z);candidates.push({z,rails,pins,roots});
   }
   const addOptions=sets=>{const rails=sets.flatMap(q=>q.rails),pins=sets.flatMap(q=>q.pins),extra=barParts(a).concat(barParts(b),pins,rails),rootMates=a.roots.concat(b.roots,...sets.map(q=>q.roots));if(!sets.length||extra.length+layout.placements.length>C.LEGACY_GENERATION_MAX||!B.audit(extra).complete)return;const k=['long',a.bar.id,b.bar.id,n,x0,...sets.map(q=>q.z).sort((x,y)=>x-y)].join('/');if(seen.has(k))return;seen.add(k);groups.push({part:'longitudinal-'+lengths[n],added:extra,roots:rootMates,skins:rails.map(p=>p.id),carrierIds:[a,b].filter(q=>!q.existing).map(q=>q.bar.id),span:n*rails.length,support:{x:[a.x,b.x],y:a.y,mountWidths:[a.r,b.r],originalHosts:a.hostIds.concat(b.hostIds),centreFilled:sets.some(q=>q.z===0),longitudinalZ:sets.map(q=>q.z)},physicalFitCertified:false});diagnostics.longitudinalGroups++;};
   candidates.sort((a,b)=>a.z-b.z);for(const q of candidates)addOptions([q]);if(candidates.length>1)addOptions(candidates.slice(0,4));
  }
 }
 // Include two crossbars without a skin as a separate bounded research
 // candidate, never as an unvalidated staging step or a floating surface.
 for(const {a,b,d} of pairs.slice(0,Math.min(64,pairLimit))){const added=barParts(a).concat(barParts(b)),roots=a.roots.concat(b.roots);if(!added.length)continue;groups.push({part:'crossbars',added,roots,skins:[],carrierIds:[a,b].filter(q=>!q.existing).map(q=>q.bar.id),span:2*(a.r+b.r+1),support:{x:[a.x,b.x],y:a.y,mountWidths:[a.r,b.r],originalHosts:a.hostIds.concat(b.hostIds),centreFilled:false},physicalFitCertified:false});}
 if(focus){for(const o of groups)o.focus=focus.boxes(o.added.flatMap(p=>C.place(p).cells.map(c=>c.box)));diagnostics.focusedGroups=groups.length;diagnostics.focusedOverlapGroups=groups.filter(o=>o.focus.hits>0).length;}
 const bins=new Map();for(const o of groups){const k=[o.part,Math.floor(4*(o.support.x[0]+o.support.x[1])/2/L)].join('/');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}
 for(const a of bins.values())a.sort((a,b)=>(focus?(b.focus.hits-a.focus.hits||a.focus.distance-b.focus.distance):0)||b.span-a.span||a.added.length-b.added.length||a.added[0].id.localeCompare(b.added[0].id));const selected=[];for(let i=0;selected.length<limit;i++){let found=false;for(const a of bins.values())if(a[i]){found=true;selected.push(a[i]);if(selected.length===limit)break;}if(!found)break;}
 return {groups:selected,diagnostics};
}
function merge(parent,o,pass){
 const old=C.validateAssembly(parent.placements),rows=parent.placements.concat(o.added),v=C.validateAssembly(rows),m=new Set(v.mates.map(mateKey)),newIds=new Set(o.added.map(p=>p.id)),newMates=v.mates.filter(q=>newIds.has(q.host)||newIds.has(q.shaft));if(new Set(o.roots.map(q=>JSON.stringify(q))).size!==o.roots.length||newIds.size!==o.added.length||!old.ok||!v.ok||v.components.length!==1||old.mates.some(x=>!m.has(mateKey(x)))||newMates.length!==o.roots.length||o.roots.some(r=>!newMates.some(q=>mateEq(r,q))))return null;
 const e=parent.exteriorSkin??{},partIds=[...(e.partIds??[]),...o.added.map(p=>p.id)],record={mode:'opposite-side-rooted-cross-span-deck',pass,partIds:o.added.map(p=>p.id),skinIds:o.skins,carrierIds:o.carrierIds,roots:o.roots,support:o.support,physicalFitCertified:false},appearance={...e.appearance,...Object.fromEntries(o.skins.concat(o.carrierIds).map(id=>[id,'body']))};
 return {...parent,placements:rows,validation:v,bom:C.billOfMaterials(rows),exteriorSkin:{...e,partIds,groups:[...(e.groups??[]),record],appearance,addedParts:partIds.length},researchCrossSpanDeck:{groups:[...(parent.researchCrossSpanDeck?.groups??[]),record],physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false};
}
return Object.freeze({proposals,merge});
});

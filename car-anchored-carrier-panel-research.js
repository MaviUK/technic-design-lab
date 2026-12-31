/* Stock pin-seated Technic panel and fairing search. Original native
 * geometry only: each panel has separated roots on at least two distinct
 * retained parts, with exact pin mates and no moved or floated stock. */
'use strict';
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","cad-bridge","parts","cad-native-parts","car-exterior-skin","car-wheel-mount","car-access-sha256","car-native-panel-mirror-portfolio"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicParts,root.TechnicCadNativeParts,root.TechnicCarExteriorSkin,root.TechnicCarMount,root.TechnicAccessSHA256,root.TechnicNativePanelMirrorPortfolio ]));if(local)module.exports=api;else root.TechnicAnchoredCarrierPanelResearch=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,P,Native,Skin,Mount,H,Mirror){'use strict';
const axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],round=x=>Math.round(x*1e6)/1e6||0,key=v=>v.map(round).join(','),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),same=(a,b)=>key(a)===key(b),add=(a,b,k=1)=>a.map((x,i)=>round(x+k*b[i])),sub=(a,b)=>add(a,b,-1),dist=(a,b)=>Math.hypot(...sub(a,b)),direction=a=>axes.findIndex(x=>same(x,a)),axisKey=a=>Math.floor(direction(a)/2),canon=a=>axes[axisKey(a)*2],raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false};
const roles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']);
function stock(kinds=['panel','curved-panel']){return P.catalog.filter(d=>Native.parts[d.id]&&d.geometryStatus==='nominal'&&kinds.includes(d.kind));}
function roots(layout,placed,validation,excludedHosts=new Set()){
 const used=new Set(validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),appearance={...layout.exteriorSkin?.appearance,...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set([...(layout.researchWindowInsert?.skinIds??[]),...Object.keys(appearance).filter(id=>roles.has(appearance[id]))]),by=new Map(),all=[];
 for(const p of placed)if(!protectedIds.has(p.id)&&!excludedHosts.has(p.id))for(const t of p.ports){if(t.type!=='round'||t.depth!==1||used.has(t.id)||axisKey(t.axis)<0)continue;const q={...t,owner:p.id},k=key(t.center)+'|'+axisKey(t.axis),a=by.get(k)??[];a.push(q);by.set(k,a);all.push(q);}
 return {all,by};
}
function anchorPairs(panel,by,requiredHosts=new Set()){
 const options=[];
 for(const t of panel.ports){if(t.type!=='round'||t.depth!==1)continue;const a=canon(t.axis),candidates=[1,-1].flatMap(s=>by.get(key(add(t.center,a,s))+'|'+axisKey(a))??[]);
   if(candidates.length!==1)continue;const r=candidates[0];options.push({panel:t,root:r});}
 const pairs=[];for(let i=0;i<options.length;i++)for(let j=i+1;j<options.length;j++){const a=options[i],b=options[j];if(a.root.owner===b.root.owner||a.root.id===b.root.id||dist(a.panel.center,b.panel.center)<1.99||requiredHosts.size&&!requiredHosts.has(a.root.owner)&&!requiredHosts.has(b.root.owner))continue;pairs.push({a,b,spread:dist(a.panel.center,b.panel.center)});}
 pairs.sort((a,b)=>b.spread-a.spread||a.a.root.id.localeCompare(b.a.root.id)||a.b.root.id.localeCompare(b.b.root.id));return pairs.slice(0,3);
}
function bbox(p){return {min:[0,1,2].map(i=>Math.min(...p.cells.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...p.cells.map(c=>c.box.max[i])))};}
function proposals(layout,tag,objective=()=>({hit:1,score:1,outside:0}),{cap=750,maxPoses=320000,stockKinds=['panel','curved-panel'],parts=stock(stockKinds).map(d=>d.id),normalSet=axes,mirrorPairCap=180,requiredHosts=new Set(),excludedHosts=new Set()}={}){
 if(!Number.isInteger(cap)||cap<1||cap>2500||!Number.isInteger(maxPoses)||maxPoses<1||maxPoses>1000000)throw Error('Bounded panel stock search required.');
 const validation=C.validateAssembly(layout.placements);if(!validation.ok||validation.components.length!==1)throw Error('Connected nominal model required.');const placed=layout.placements.map(C.place),free=roots(layout,placed,validation,excludedHosts),seedRoots=requiredHosts.size?free.all.filter(t=>requiredHosts.has(t.owner)):free.all,solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),seen=new Set(),groups=[],stats={stock:0,freePorts:free.all.length,poses:0,proxyRejected:0,overlapRejected:0,rootRejected:0,groups:0,selected:0,limited:false};let serial=0;
 const catalog=stock(stockKinds).filter(d=>parts.includes(d.id));stats.stock=catalog.length;const perOrientation=Math.max(1,Math.floor(maxPoses/Math.max(1,catalog.length*normalSet.length*4)));
 for(const d of catalog)for(const axis of normalSet)for(const along of axes.filter(a=>dot(a,axis)===0)){const t=C.place(raw('template',d.id,[0,0,0],axis,along)),bb=bbox(t);let count=0;
  orient:for(const seat of t.ports){if(seat.type!=='round'||seat.depth!==1)continue;const a=canon(seat.axis);
   for(const root of seedRoots){if(axisKey(root.axis)!==axisKey(a))continue;for(const sign of [-1,1]){
    const location=sub(add(root.center,a,sign),seat.center),sig=d.id+'|'+key(location)+'|'+key(axis)+'|'+key(along);if(seen.has(sig))continue;seen.add(sig);if(count>=perOrientation){stats.limited=true;break orient;}count++;stats.poses++;
    const shifted={ports:t.ports.map(q=>({...q,center:add(q.center,location)}))},pair=anchorPairs(shifted,free.by,requiredHosts);if(!pair.length){stats.rootRejected++;continue;}
    const box={min:add(bb.min,location),max:add(bb.max,location)},metric=objective({cells:[{box}]});if(!metric.hit){stats.proxyRejected++;continue;}
    const id=tag+'-'+serial++,part=raw(id+'-panel',d.id,location,axis,along),p=C.place(part);if(p.cells.some(c=>Skin._solidHit(c,solid))){stats.overlapRejected++;continue;}
    for(const [i,q] of pair.entries()){
     const mates=[],pins=[],rs=[q.a,q.b];for(const [j,r] of rs.entries()){const dir=canon(r.panel.axis),pin=raw(id+'-pin-'+i+'-'+j,'2780',add(r.root.center,sub(r.panel.center,r.root.center),.5),dir,axes.find(a=>dot(a,dir)===0));pins.push(pin);mates.push({type:'pin-joint',shaft:pin.id,host:r.root.owner,port:r.root.index},{type:'pin-joint',shaft:pin.id,host:part.id,port:r.panel.index});}
     const added=pins.concat(part);if(!B.audit(added).complete)continue;groups.push({part:d.id,added,roots:mates,skins:[part.id],normal:axis,face:axis[1]?'upper':axis[2]?'side':'end',metric,sig:sig+'|'+i,rootCount:rs.length,hosts:rs.map(s=>s.root.owner),spread:q.spread,span:Math.max(...box.max.map((v,i)=>v-box.min[i])),...flags});
    }
   }}
  }
 }
 stats.singleGroups=groups.length;const order=(a,b)=>b.metric.score-a.metric.score||b.spread-a.spread||b.span-a.span||a.sig.localeCompare(b.sig);groups.sort(order);
 const pool=[],seenPool=new Set(),takePool=g=>{if(pool.length<3200&&!seenPool.has(g.sig)){seenPool.add(g.sig);pool.push(g);}},mirrorBins=new Map();
 for(const g of groups){const p=g.added.find(p=>g.skins.includes(p.id)),k=[g.part,g.face,Math.floor(p.position[0]/4),Math.floor(p.position[1]/3),Math.sign(p.position[2]),Math.floor(Math.abs(p.position[2])/3)].join('|');if(!mirrorBins.has(k))mirrorBins.set(k,[]);mirrorBins.get(k).push(g);}
 for(const g of groups.slice(0,1600))takePool(g);for(let i=0;pool.length<3200;i++){let any=false;for(const a of mirrorBins.values())if(a[i]){any=true;takePool(a[i]);}if(!any)break;}// Only the existing independently checked panel reflection rules are admitted. Carrier stock uses exact single dual-root seats until its reflection parity is proved.
 const paired=stockKinds.every(k=>['panel','curved-panel'].includes(k))?Mirror.portfolio(pool,{cap:mirrorPairCap}):[];groups.push(...paired);stats.mirrorPool=pool.length;stats.mirrored=paired.length;stats.groups=groups.length;groups.sort(order);const picked=[],used=new Set(),families=new Map(),take=o=>{if(picked.length<cap&&!used.has(o.sig)){used.add(o.sig);picked.push(o);}};for(const g of groups){const p=g.added.at(-1),k=[g.face,g.part,Math.floor(p.position[0]/4),Math.floor(p.position[2]/3),Math.floor(p.position[1]/2)].join('|');if(!families.has(k))families.set(k,[]);families.get(k).push(g);}for(const g of groups.slice(0,Math.floor(cap*.65)))take(g);for(let n=0;picked.length<cap;n++){let any=false;for(const a of families.values())if(a[n]){any=true;take(a[n]);}if(!any)break;}stats.selected=picked.length;stats.seedRoots=seedRoots.length;stats.requiredHosts=requiredHosts.size;stats.kinds=stockKinds;
 return {groups:picked,stats};
}
function merge(l,o){
 const old=C.validateAssembly(l.placements),placements=l.placements.concat(o.added),v=C.validateAssembly(placements),ids=new Set(o.added.map(p=>p.id)),mates=new Set(v.mates.map(m=>JSON.stringify(m))),actual=v.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft));if(!old.ok||!v.ok||v.components.length!==1||ids.size!==o.added.length||l.placements.some(p=>ids.has(p.id))||old.mates.some(m=>!mates.has(JSON.stringify(m)))||new Set(o.hosts).size<2||actual.length!==o.roots.length||o.roots.some(r=>!actual.some(m=>Object.entries(r).every(([k,v])=>m[k]===v)))||!B.verifyRoundTrip(placements).unchanged)return null;
 const seenHosts=new Set(actual.filter(m=>!ids.has(m.host)&&ids.has(m.shaft)).map(m=>m.host));if(seenHosts.size<2||o.hosts.some(id=>!seenHosts.has(id)))return null;
 const isCarrier=o.carrier===true,oldSkin=l.exteriorSkin??{},partIds=[...(oldSkin.partIds??[]),...o.added.map(p=>p.id)],record={mode:isCarrier?'independently-rooted-native-carrier':'independently-rooted-native-technic-panel' ,partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots,hosts:o.hosts,spread:o.spread,mirrored:o.mirrored===true,...flags};
 return {...l,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...oldSkin,appearance:{...oldSkin.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))},partIds,groups:[...(oldSkin.groups??[]),record],addedParts:partIds.length},researchNativePanel:{groups:[...(l.researchNativePanel?.groups??[]),record],...flags}};
}
return Object.freeze({stock,roots,anchorPairs,bbox,proposals,merge});
});

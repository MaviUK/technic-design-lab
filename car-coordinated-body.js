/* v0.92 — original connected body-module search, using the same fixed
 * estimated vehicle envelope, nominal catalogue and mechanical package. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-part-portfolio'):root.TechnicCarPortfolio,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-vehicle-target'):root.TechnicVehicleTarget);
 if(local)module.exports=api;else root.TechnicCoordinatedBody=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(I,P,C,M,V){
 'use strict';
 const schema='technic-coordinated-body-v1',PITCH=V.PITCH,E=1e-7,AXES=[[1,0,0],[0,1,0],[0,0,1]],neighbours=[[0,0,0],...AXES,...AXES.map(v=>v.map(n=>-n||0))],
   policy=Object.freeze({maxModulesPerCandidate:12,maxProposalsPerStep:280,maxAuditsPerStep:3,maxRepairModules:3,maxRepairBranches:2,minimumModules:3,minimumCoveredThirds:2}),
   scope='Original multi-module skeletal body alternatives, not a completed exterior. Fixed nominal frame, proper cardinal rotations, exact two-pin connections per support/bridge or braced multi-member module, sampled hull and static wheel/space gates. Whole-assembly silhouette and surface scores measure estimated envelope coverage, not photograph likeness. No fitted wheels, working mechanisms, moving doors, glazing, lights, assembly access, strength, colour availability or physical buildability is certified.',
   modes=[{id:'surface',label:'Surface-led body structure',surface:1.4,side:1.1,top:1.0,end:.9,region:1.1,reach:.25,types:['panel','curved-panel','frame','beam']},
     {id:'balanced',label:'Balanced rib and panel structure',surface:1.05,side:1.3,top:1.1,end:1.2,region:1.7,reach:.42,types:['frame','panel','beam','curved-panel']}],
   round=n=>Math.round(n*1000000)/1000000||0,add=(a,b)=>a.map((v,i)=>round(v+b[i])),sub=(a,b)=>a.map((v,i)=>round(v-b[i])),mul=(a,n)=>a.map(v=>round(v*n)),reflect=v=>[v[0],v[1],-v[2]||0],axisOf=v=>v.findIndex(Boolean),eq=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<E),
   raw=(id,part,position,axis,along)=>({id,part,position,axis:axis.slice(),along:along.slice(),colour_key:'unspecified'}),
   signature=p=>[p.part,p.position.join(','),p.axis.join(','),p.along.join(',')].join('/'),
   portKey=(center,axis)=>center.join(',')+'|'+axisOf(axis),
   pairKey=(axis,delta)=>axis+'|'+delta.join(','),
   cellBounds=(p)=>I.bounds(p),
   isRound=q=>q.type==='round'&&q.depth===1;
 // Real transformed body cells and every bore define the reflection; merely
 // negating a part's coordinates is not a permissible mirrored mould.
 function shapeKey(p,mirrored=false){
   const b=cellBounds(p),min=mirrored?[b.min[0],b.min[1],-b.max[2]||0]:b.min,
     r=v=>sub(mirrored?reflect(v):v,min);
   const cells=p.cells.map(c=>{let lo=r(c.box.min),hi=r(c.box.max);if(mirrored)[lo[2],hi[2]]=[hi[2],lo[2]];return JSON.stringify([lo,hi]);}).sort(),
     ports=p.ports.map(q=>JSON.stringify([r(q.center),axisOf(q.axis),q.type,q.depth])).sort();
   return JSON.stringify([mirrored?(p.def.cadHandedMate??p.part):p.part,cells,ports]);
 }
 function templateCatalog(expanded=false,offset=false,paletteOnly=false){
   const shapes=new Map(),templates=new Map();
   for(const e of (paletteOnly==='handed'?I.find('cad-handed-skin-v127'):paletteOnly==='skin'?I.find('cad-skin-v124'):paletteOnly?I.find('cad-body-support-v123'):I.find('body-support').concat(expanded?I.find('cad-body-support'):[])))for(const o of I.orientations){
     const p=C.place(raw('template',e.id,[0,0,0],o.axis,o.along)),key=shapeKey(p);
     if(!shapes.has(key))shapes.set(key,{p,key,mirror:shapeKey(p,true),kind:e.roles.some(r=>r.startsWith('cad-body-support'))?'angled-beam':e.kind,b:cellBounds(p)});
   }
   for(const s of shapes.values()){
     const {p,b}=s,m=shapes.get(s.mirror);if(!m)continue;
     // Match corresponding actual bores in the proper mirrored orientation.
     const mirroredPort=q=>m.p.ports.find(r=>r.type===q.type&&r.depth===q.depth&&axisOf(r.axis)===axisOf(q.axis)&&eq(r.center,add(m.b.min,sub(reflect(q.center),[b.min[0],b.min[1],-b.max[2]||0]))));
     const ports=p.ports.filter(isRound);
     for(const a of ports)for(const z of ports){
       const d=sub(z.center,a.center),k=d.findIndex(n=>n>0),j=axisOf(a.axis);
       // The experimental offset catalogue uses genuine non-collinear bore pairs.
       if(offset?d[j]!==0||d.filter(Boolean).length!==2||d.find(Boolean)<0||!d.every(Number.isInteger)||axisOf(z.axis)!==j:k<0||k===j||d[k]<2||d.some((n,i)=>i!==k&&n!==0)||axisOf(z.axis)!==j)continue;
       const ma=mirroredPort(a),mz=mirroredPort(z);if(!ma||!mz)continue;
       const key=pairKey(j,d),t={part:p.part,kind:s.kind,axis:p.axis,along:p.along,a:a.center,port:[a.index,z.index],mirror:{...(m.p.part!==p.part?{part:m.p.part}:{}),axis:m.p.axis,along:m.p.along,a:ma.center,port:[ma.index,mz.index]},extent:b.max.map((n,i)=>n-b.min[i]),sym:s.key===s.mirror};
       if(!templates.has(key))templates.set(key,[]);templates.get(key).push(t);
     }
   }
   return templates;
 }
 let cachedTemplates,cachedCadTemplates,cachedOffsetTemplates,cachedPaletteTemplates,cachedShapeTemplates,cachedHandedTemplates;
 // Occupied round holes are not attachment opportunities. Port lookup uses
 // exact center and normal, including the reflected partner on the other side.
 function anchorPairs(placed,validation,target,templates){
   const used=new Set(validation.mates.filter(m=>m.type==='pin-joint'||m.type==='free-rotation'||m.type==='keyed'||m.type==='stud-pin-joint').map(m=>m.host+':'+m.port)),
     ports=placed.flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id))),lookup=new Map(ports.map(q=>[portKey(q.center,q.axis),q])),
     positive=ports.filter(q=>q.center[2]>0),pairs=[];
   const mir=q=>lookup.get(portKey(reflect(q.center),q.axis));
   for(const a of positive){
     const ma=mir(a);if(!ma)continue;
     const j=axisOf(a.axis);
     // Rather than quadratic all-port combinations, use exact grid
     // lookup along perpendicular straight lines, up to the longest liftarm.
     for(let k=0;k<3;k++)if(k!==j)for(let gap=2;gap<=14;gap++){
       const b=lookup.get(portKey(add(a.center,mul(AXES[k],gap)),a.axis)),mb=b&&mir(b);
       if(!b||b.center[2]<=0||!mb||new Set([a.id,b.id,ma.id,mb.id]).size!==4)continue;
       const key=pairKey(j,sub(b.center,a.center));if(!templates.has(key))continue;
       for(const sign of j===2?[1]:j===1?[1,-1]:[1,-1]){
         const anchor={kind:'mirror',hosts:[a,b,ma,mb],direction:mul(AXES[j],sign),key,center:mul(add(a.center,b.center),.5)};
         pairs.push(anchor);
         if(j===1&&k===0&&gap<=10)pairs.push({...anchor,kind:'outrigger',gap});
       }
     }
     // One shared transverse piece can link both actual mirrored hosts.
     // The two host axes must both accept identical-direction seated pins.
     if(j!==2){
       const key=pairKey(j,sub(a.center,ma.center));
       if(templates.has(key))for(const sign of j===1?[1]:[1,-1])pairs.push({kind:'bridge',hosts:[ma,a],direction:mul(AXES[j],sign),key,center:mul(add(ma.center,a.center),.5)});
     }
   }
   const region=p=>Math.min(2,Math.max(0,Math.floor(p.center[0]/target.dimensions.lengthStuds*3)));
   return pairs.map(p=>({...p,region:region(p)}));
 }
 const beams={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'};
 // v1.11: paired attachment stations in any cardinal normal plane. Unlike
 // the original collinear search, keep diagonal host pairs and search offset
 // two-leg carriers. Each mirrored side retains two separate seated anchors.
 const carrierPolicy=Object.freeze({maxDelta:6,maxProposalsPerStep:840,shortlistPerFamily:4});
 function topologyPairs(placed,validation,target,templates){
   const used=new Set(validation.mates.map(m=>m.host+':'+m.port)),ports=placed.flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id))),
     lookup=new Map(ports.map(q=>[portKey(q.center,q.axis),q])),pairs=[];
   for(const a of ports.filter(q=>q.center[2]>0)){
     const j=axisOf(a.axis),ma=lookup.get(portKey(reflect(a.center),a.axis));if(!ma)continue;
     const [k,l]=[0,1,2].filter(i=>i!==j);
     for(let u=0;u<=carrierPolicy.maxDelta;u++)for(let v=-carrierPolicy.maxDelta;v<=carrierPolicy.maxDelta;v++){
       if(u===0&&v<2||Math.abs(u)+Math.abs(v)<2)continue;
       const delta=add(mul(AXES[k],u),mul(AXES[l],v)),b=lookup.get(portKey(add(a.center,delta),a.axis)),mb=b&&lookup.get(portKey(reflect(b.center),b.axis));
       if(!b||b.center[2]<=0||!mb||new Set([a.id,b.id,ma.id,mb.id]).size!==4)continue;
       const key=pairKey(j,delta),center=mul(add(a.center,b.center),.5),region=Math.min(2,Math.max(0,Math.floor(center[0]/target.dimensions.lengthStuds*3)));
       for(const sign of j===2?[1]:[1,-1]){
         const pair={hosts:[a,b,ma,mb],direction:mul(AXES[j],sign),key,center,region,delta};
         if(delta.filter(Boolean).length===2&&templates.has(key))pairs.push({...pair,kind:'offset-mirror'});
         pairs.push({...pair,kind:'carrier'});
       }
     }
   }
   return pairs;
 }
 // Two independently seated straight legs plus one transverse/longitudinal
 // tie in the adjacent layer. Offsets, unequal lengths and orthogonal return
 // legs are permitted only if the distal bores are exactly grid aligned.
 // This is a closed connection path, NOT a proof of torsional rigidity.
 function carrierChoices(pair){
   const j=axisOf(pair.direction),dirs=AXES.filter((_,i)=>i!==j).flatMap(a=>[a,mul(a,-1)]),out=[];
   for(const a of dirs)for(const b of dirs)for(const la of [3,5,7])for(const lb of [3,5,7]){
     const delta=add(pair.delta,sub(mul(b,lb-1),mul(a,la-1))),k=axisOf(delta),gap=Math.abs(delta[k]);
     if(k<0||k===j||gap<2||gap>8||delta.filter(Boolean).length!==1)continue;
     // Exclude the already available two equal transverse legs on top of a
     // longitudinal pair. Retain truly different mounting topologies.
     if(j===1&&pair.delta[0]&&pair.delta.filter(Boolean).length===1&&eq(a,b)&&a[2]&&la===lb)continue;
     const tieLen=Object.keys(beams).map(Number).find(n=>n>gap);if(!tieLen)continue;
     for(const layer of [1,-1])out.push({a,b,la,lb,tieLen,gap,along:mul(AXES[k],Math.sign(delta[k])),layer});
   }
   // Interleave compact layouts and different reach directions; don't spend
   // the bounded search solely on one long arm or one direction.
   const strata=new Map();for(const t of out){const k=[t.a.join(','),t.b.join(','),t.layer].join('|');if(!strata.has(k))strata.set(k,[]);strata.get(k).push(t);}
   for(const g of strata.values())g.sort((a,b)=>a.la+a.lb+a.tieLen-b.la-b.lb-b.tieLen||a.la-b.la||a.lb-b.lb);
   const list=[...strata.values()],ordered=[];for(let i=0;i<Math.max(0,...list.map(g=>g.length));i++)for(const g of list)if(g[i])ordered.push(g[i]);return ordered;
 }
 function carrier(t,pair,id){
   const j=axisOf(pair.direction),added=[],expected=[];
   for(let side=0;side<2;side++){
     const mirror=v=>side?reflect(v):v,dir=mirror(pair.direction),hosts=pair.hosts.slice(side*2,side*2+2),along=[mirror(t.a),mirror(t.b)],len=[t.la,t.lb],
       feet=hosts.map((q,i)=>raw(id+'-leg-'+side+'-'+i,beams[len[i]],add(q.center,dir),dir,along[i])),
       tips=feet.map((p,i)=>add(p.position,mul(along[i],len[i]-1))),tieDir=mul(dir,t.layer),
       tie=raw(id+'-tie-'+side,beams[t.tieLen],add(tips[0],tieDir),dir,mirror(t.along));
     added.push(...feet,tie);
     for(const [i,q] of hosts.entries()){
       const pin=raw(id+'-anchor-'+side+'-'+i,'2780',add(q.center,mul(dir,.5)),AXES[j],AXES[j===0?1:0]),
         brace=raw(id+'-tie-pin-'+side+'-'+i,'2780',add(tips[i],mul(tieDir,.5)),AXES[j],AXES[j===0?1:0]);
       added.push(pin,brace);expected.push({pin:pin.id,host:q.owner,hostPort:q.index,component:feet[i].id,componentPort:0},{pin:brace.id,host:feet[i].id,hostPort:len[i]-1,component:tie.id,componentPort:i?t.gap:0});
     }
   }
   return {id,kind:'carrier',partId:beams[t.la],family:'offset-closed-carrier',added,expected};
 }

 // A pair of transverse liftarms is braced by a longitudinal tie, giving
 // each real member two nominal pin joints (a connected closed load path,
 // not a validated load capacity). Generate both reflected sides together.
 function outrigger(t,pair,id){
   const h=pair.hosts,d=pair.direction[1],len=t.length,tieLen=Object.keys(beams).map(Number).find(n=>n>pair.gap),added=[],expected=[];
   if(!tieLen)return null;
   for(let side=0;side<2;side++){
     const sign=side===0?1:-1,hosts=h.slice(side*2,side*2+2),feet=hosts.map((q,i)=>raw(id+'-foot-'+side+'-'+i,beams[len],add(q.center,[0,d,0]),AXES[1],[0,0,sign])),
       tie=raw(id+'-tie-'+side,beams[tieLen],add(feet[0].position,[0,t.tie*d,sign*(len-1)]),AXES[1],AXES[0]);
     added.push(...feet,tie);
     for(const [i,q] of hosts.entries()){
       const pin=raw(id+'-anchor-'+side+'-'+i,'2780',add(q.center,[0,d*.5,0]),AXES[1],AXES[0]),
         brace=raw(id+'-brace-'+side+'-'+i,'2780',add(feet[i].position,[0,t.tie*d*.5,sign*(len-1)]),AXES[1],AXES[0]);
       added.push(pin,brace);expected.push({pin:pin.id,host:q.owner,hostPort:q.index,component:feet[i].id,componentPort:0},{pin:brace.id,host:feet[i].id,hostPort:len-1,component:tie.id,componentPort:i===0?0:pair.gap});
     }
   }
   return {id,kind:'outrigger',partId:beams[len],family:'braced-outrigger',added,expected};
 }
 function propose(t,pair,id){
   if(pair.kind==='outrigger')return outrigger(t,pair,id);
   if(pair.kind==='carrier')return carrier(t,pair,id);
   const {direction:d,hosts:h}=pair,isMirror=pair.kind==='mirror'||pair.kind==='offset-mirror';
   const first=raw(id+'-body-0',t.part,sub(add(h[0].center,d),t.a),t.axis,t.along),parts=[first];
   if(isMirror)parts.push(raw(id+'-body-1',t.mirror.part??t.part,sub(add(h[2].center,reflect(d)),t.mirror.a),t.mirror.axis,t.mirror.along));
   else{
     // Shared bridge must actually be centered and symmetric after placement.
     const p=C.place(first),b=cellBounds(p);if(!t.sym||Math.abs(b.min[2]+b.max[2])>E)return null;
   }
   const pins=h.map((q,i)=>{const dir=i>=2?reflect(d):d,j=axisOf(dir);return raw(id+'-pin-'+i,'2780',add(q.center,mul(dir,.5)),AXES[j],AXES[j===0?1:0]);}),
     expected=h.map((q,i)=>({pin:pins[i].id,host:q.owner,hostPort:q.index,component:parts[i>=2?1:0].id,componentPort:(i>=2?t.mirror.port:t.port)[i%2]}));
   return {id,kind:pair.kind,partId:t.part,...(t.mirror.part?{mirrorPartId:t.mirror.part}:{}),family:pair.kind==='offset-mirror'?'offset-'+t.kind:t.kind,added:[...parts,...pins],expected};
 }
 // Spatial buckets are only a broad-phase accelerator. Every prospective
 // overlap is checked using the connection kernel's nominal envelopes.
 function spatial(cells){
   const map=new Map();
   function buckets(c,fn){const lo=c.box.min.map(Math.floor),hi=c.box.max.map(Math.ceil);for(let x=lo[0];x<hi[0];x++)for(let y=lo[1];y<hi[1];y++)for(let z=lo[2];z<hi[2];z++)fn(x+','+y+','+z);}
   for(const c of cells)buckets(c,k=>{if(!map.has(k))map.set(k,[]);map.get(k).push(c);});
   return {hits(c){const out=new Set();buckets(c,k=>{for(const q of map.get(k)||[])if(C.cellOverlap(c,q))out.add(q);});return [...out];}};
 }
 function exact(validation,expected){
   return expected.every(e=>{const m=validation.mates.filter(q=>q.shaft===e.pin);return m.length===2&&m.every(q=>q.type==='pin-joint')&&m.some(q=>q.host===e.host&&q.port===e.hostPort)&&m.some(q=>q.host===e.component&&q.port===e.componentPort);});
 }
 function screening(target,pkg,thinMudguards=false){
   const cache=new Map(),zones=pkg.zones.filter(z=>z.status==='reserved');
   return p=>{
     const key=signature(p);if(cache.has(key))return cache.get(key);
     const cells=I.cells(p),ok=cells.every(c=>P.hullBox(target,c.box,!!p.def.cadHandedMate||thinMudguards&&mudguards.has(p.part)).inside&&!pkg.wheelReservations.some(w=>C.cellOverlap(c,w))&&!zones.some(z=>C.cellOverlap(c,{box:z.box})));
     if(cache.size<15000)cache.set(key,ok);return ok;
   };
 }
 function candidateGeometry(module,index,clear){
   if(!module)return null;
   const parts=module.added.map(C.place);
   // Actual static hull/space gates also apply to every fastener.
   if(!parts.every(clear))return null;
   const body=parts.filter(p=>!p.rod),pins=parts.filter(p=>p.rod);
   if(body.some((p,i)=>p.cells.some(c=>index.hits(c).length||body.slice(0,i).some(q=>q.cells.some(r=>C.cellOverlap(c,r))))))return null;
   // A shaft may intersect exactly its two intended bores, never another
   // body, existing shaft or a third bore. Full audit still follows.
   for(const p of pins){
     const e=module.expected.find(e=>e.pin===p.id),cell={box:p.rod.box},hits=[...index.hits(cell),...body.flatMap(q=>q.cells.filter(c=>C.cellOverlap(c,cell)))];
     if(hits.length!==2||!hits.some(c=>c.port?.owner===e.host&&c.port.index===e.hostPort)||!hits.some(c=>c.port?.owner===e.component&&c.port.index===e.componentPort)||pins.some(q=>q!==p&&C.cellOverlap(cell,{box:q.rod.box})))return null;
   }
   return parts;
 }
 // Search uses actual envelope centre samples and the union of three masks,
 // not a sum of part scores (overlapping projected coverage counts once).
 // Upper/side/end boundary samples, excluding ground underside and the
 // padded wheel reservation, are the separate sparse guiding objective.
 function sampler(target,pkg){
   const g=target.grid,[nx,ny,nz]=g.n,L=target.dimensions.lengthStuds,
     index=(x,y,z)=>(x*ny+y)*nz+z,inside=(x,y,z)=>x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz,
     at=(x,y,z)=>inside(x,y,z)&&g.cells[index(x,y,z)],surface=new Uint8Array(g.cells.length),totals=[0,0,0],
     world=(x,y,z)=>[x+g.lo[0],y+g.lo[1],z+g.lo[2]].map(v=>(v+.5)*PITCH),third=x=>Math.min(2,Math.floor((x+.5)*PITCH/L*3));
   for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)if(at(x,y,z)&&neighbours.slice(1).some(([a,b,c])=>b!==-1&&!at(x+a,y+b,z+c))){
     const q=world(x,y,z),box={min:q.map(n=>n-.249),max:q.map(n=>n+.249)};
     if(pkg.wheelReservations.some(w=>C.cellOverlap({box},w)))continue;
     surface[index(x,y,z)]=1;totals[third(x)]++;
   }
   function samples(placed){
     const sets=[new Set(),new Set(),new Set(),new Set()];
     for(const p of placed)for(const c of I.cells(p)){
       const lo=c.box.min.map((v,i)=>Math.max(0,Math.floor(v/PITCH)-g.lo[i])),hi=c.box.max.map((v,i)=>Math.min(g.n[i],Math.ceil(v/PITCH)-g.lo[i]));
       for(let x=lo[0];x<hi[0];x++)for(let y=lo[1];y<hi[1];y++)for(let z=lo[2];z<hi[2];z++){
         const q=world(x,y,z);if(q.some((v,i)=>v<c.box.min[i]-E||v>=c.box.max[i]-E))continue;
         sets[1].add(x*ny+y);sets[2].add(x*nz+z);sets[3].add(y*nz+z);
         for(const [a,b,d] of neighbours){const i=index(x+a,y+b,z+d);if(inside(x+a,y+b,z+d)&&surface[i])sets[0].add(i);}
       }
     }
     return sets;
   }
   function coverage(sets){const counts=[0,0,0];for(const n of sets[0])counts[third(Math.floor(n/(ny*nz)))]++;return counts.map((n,i)=>totals[i]?round(100*n/totals[i]):0);}
   function gain(sets,prev,mode,parts){
     const count=[0,0,0,0],zones=[0,0,0],baseZones=coverage(prev);
     for(let i=0;i<4;i++)for(const n of sets[i])if(!prev[i].has(n)){count[i]++;if(i===0)zones[third(Math.floor(n/(ny*nz)))]++;}
     // Growth is deliberately secondary: favor a real outward/upward free
     // port only as a way of reaching future weak regions, not fictitious skin.
     const ports=parts.filter(p=>!p.rod).flatMap(p=>p.ports.filter(isRound)),h=target.dimensions.heightStuds,w=target.dimensions.widthStuds;
     const reach=ports.length?Math.max(...ports.map(q=>q.center[1]/h+Math.abs(q.center[2])/w*2)):0;
     const weak=zones.reduce((sum,n,i)=>sum+n*(1-baseZones[i]/100),0);
     return mode.surface*count[0]+mode.side*count[1]*2+mode.top*count[2]*2+mode.end*count[3]*2+mode.region*weak+mode.reach*reach*20;
   }
   return {samples,coverage,gain,totals};
 }
 const merge=(a,b)=>a.map((s,i)=>new Set([...s,...b[i]]));
 const regionLabel=(i,front)=>i===1?'middle':(i===0)===(front==='left')?'front-third':'rear-third';
 function metric(target,placements){
   return V.evaluate(target,{schema:'technic-car-scale-layout-v1',dimensions:{lengthStuds:target.dimensions.lengthStuds,overallWidthStuds:target.dimensions.widthStuds,heightStuds:target.dimensions.heightStuds},placements});
 }
 const score=m=>{
   const views=Object.values(m.projections).filter(p=>p.intersectionOverUnionPercent!==null).map(p=>p.intersectionOverUnionPercent);
   return round((views.reduce((s,n)=>s+n,0)/Math.max(1,views.length))*.65+(m.nearSurfacePercent||0)*.25+Math.min(...m.zones.map(z=>z.nearSurfacePercent||0))*.1);
 };
 function dependencies(modules,base){
   const owner=new Map(base.map(p=>[p.id,null])),seen=new Set();
   return modules.map(m=>{
     if(seen.has(m.id))throw Error('Duplicate module id.');seen.add(m.id);
     const deps=new Set(),local=new Set(m.added.map(p=>p.id));
     for(const e of m.expected){if(local.has(e.host))continue;if(!owner.has(e.host))throw Error('Module host must belong to an earlier dependency.');const d=owner.get(e.host);if(d)deps.add(d);}
     for(const p of m.added){if(owner.has(p.id))throw Error('Duplicate module piece.');owner.set(p.id,m.id);}
     return {id:m.id,dependsOn:[...deps].sort()};
   });
 }
 // Reuse exactly the same nominal proposal generator for the baseline
 // search and independent visual optimisation; the default order is unchanged.
 function proposer(target,sample,clear,stats,{prefix='body-',maxProposals=policy.maxProposalsPerStep,canUse=()=>true,templates=cachedTemplates,topology=false,mixedTopology=false,panelOnly=false,excludedHosts=null}={}){
   let counter=0;const choicesCache=new Map();
   return function proposalPool(current,mode,avoid=new Set(),feedback=null,stationBias=null){
     const regionCoverage=sample.coverage(current.coverage),anchors=excludedHosts?current.placed.filter(p=>!excludedHosts.has(p.id)):current.placed,pairs=mixedTopology?[...anchorPairs(anchors,current.audit.validation,target,templates),...topologyPairs(anchors,current.audit.validation,target,templates)]:topology?topologyPairs(anchors,current.audit.validation,target,templates):anchorPairs(anchors,current.audit.validation,target,templates);
     // Spread the bounded search over real attachable regions and directions,
     // favoring uncovered thirds and new, higher/outboard hosts.
     const groups=[[],[],[]];
     for(const p of pairs){
       if(panelOnly&&['outrigger','carrier'].includes(p.kind))continue;
       const key=p.key+'|'+p.kind+'|'+mode.id;
       if(!choicesCache.has(key)){
         if(p.kind==='carrier')choicesCache.set(key,carrierChoices(p));
         else if(p.kind==='outrigger')choicesCache.set(key,[5,3,7,9,11].flatMap(length=>[1,-1].map(tie=>({length,tie}))));
         else{
           const list=(templates.get(p.key)||[]).filter(t=>(p.kind!=='bridge'||t.sym)&&canUse(t.part));
           // First try compact geometries across every family, not a large
           // panel at every anchor while short fitting parts remain untried.
           const types=mixedTopology||topology||templates===cachedCadTemplates?[...mode.types.slice(0,2),'angled-beam',...mode.types.slice(2)]:mode.types;
           const byFamily=types.map(kind=>list.filter(t=>t.kind===kind).sort((a,b)=>a.extent.reduce((n,v)=>n*v,1)-b.extent.reduce((n,v)=>n*v,1)||a.part.localeCompare(b.part)));
           const merged=[];for(let i=0;i<Math.max(0,...byFamily.map(g=>g.length));i++)for(const group of byFamily)if(group[i])merged.push(group[i]);
           choicesCache.set(key,merged);
         }
       }
       const list=choicesCache.get(key);if(list.length)groups[p.region].push({p,list});
     }
     // Stratify by recipe and direction; sample a few anchor stations in
     // each stratum so each search budget explores alternatives and regions.
     const shortlist=groups.map(group=>{
       const strata=new Map();
       for(const entry of group){
         const p=entry.p,key=p.kind+'|'+p.direction.join(',')+(topology?'|'+p.delta.filter(Boolean).length:'');if(!strata.has(key))strata.set(key,[]);strata.get(key).push(entry);
       }
       const lists=[...strata.values()].map(g=>{
         g.sort((a,b)=>(stationBias?stationBias(b.p.center)-stationBias(a.p.center):0)||Number(b.p.hosts.some(h=>h.owner.startsWith('body-')))-Number(a.p.hosts.some(h=>h.owner.startsWith('body-')))||((b.p.center[1]+Math.abs(b.p.center[2]))-(a.p.center[1]+Math.abs(a.p.center[2])))||Math.abs(a.p.center[0]-target.dimensions.lengthStuds*(a.p.region+.5)/3)-Math.abs(b.p.center[0]-target.dimensions.lengthStuds*(b.p.region+.5)/3)||Math.abs((a.p.gap||4)-4)-Math.abs((b.p.gap||4)-4));
         const selected=[],seen=new Set();
         for(const e of g){const key=e.p.center.map(n=>Math.floor(n/2)).join(',');if(seen.has(key))continue;seen.add(key);selected.push(e);if(selected.length>=5)break;}
         return selected;
       }),out=[];
       for(let i=0;i<5;i++)for(const g of lists)if(g[i])out.push(g[i]);
       return out.slice(0,26);
     });
     const order=[0,1,2].sort((a,b)=>(feedback?(feedback[b]-feedback[a]):regionCoverage[a]-regionCoverage[b])||a-b),interleaved=[],length=Math.max(...shortlist.map(g=>g.length));
     for(let i=0;i<length;i++)for(const r of order)if(shortlist[r][i])interleaved.push(shortlist[r][i]);
     const index=spatial(current.placed.flatMap(I.cells)),quick=[],duplicate=new Set(),id=prefix+counter++;let checked=0;
     const rounds=interleaved.reduce((n,g)=>Math.max(n,g.list.length),0);
     loop:for(let v=0;v<rounds;v++)for(const group of interleaved){
       const t=group.list[v];if(!t)continue;
       if(checked>=maxProposals)break loop;checked++;stats.proposals++;if(topology)stats.topologies[group.p.kind].attempted++;
       const m=propose(t,group.p,id);if(!m){stats.screenRejected++;continue;}
       if(!m.added.every(q=>canUse(q.part)))continue;
       const key=m.added.map(signature).sort().join(';');if(duplicate.has(key)||avoid.has(key))continue;duplicate.add(key);
       const parts=candidateGeometry(m,index,clear);if(!parts){stats.screenRejected++;continue;}
       const samples=sample.samples(parts),gain=sample.gain(samples,current.coverage,mode,parts)/Math.sqrt(m.added.length);
       if(topology)stats.topologies[group.p.kind].cleared++;
       quick.push({m,parts,samples,gain,region:group.p.region,...(stationBias?{stationBias:Math.max(0,...parts.flatMap(p=>p.ports.filter(isRound).map(q=>stationBias(q.center))))}:{})});
     }
     quick.sort((a,b)=>(stationBias?b.stationBias-a.stationBias:0)||b.gain-a.gain||a.m.partId.localeCompare(b.m.partId));
     return quick;
   };
 }
 function search(target,pkg,base,modespec,seed=null,options={}){
   const verify=options.verify??(p=>P.audit(target,pkg,p)),measure=options.measure??(p=>metric(target,p)),
     sample=sampler(target,pkg),clear=screening(target,pkg),stats={proposals:0,fullAudits:0,screenRejected:0,repair:null},initial=measure(base.placements),
     max=options.maxModules??policy.maxModulesPerCandidate,excludedHosts=options.excludeProtectedAnchors?new Set(base.metricExcludedIds??[]):null;
   function state(modules){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)],audit=verify(placements),placed=placements.map(C.place);
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('Body search state failed its independent nominal audit.');
     return {modules,placements,audit,placed,coverage:sample.samples(excludedHosts?placed.filter(p=>!excludedHosts.has(p.id)):placed)};
   }
   const pool=proposer(target,sample,clear,stats,{excludedHosts,canUse:options.canUse,templates:options.templates,...(options.prefix?{prefix:options.prefix}:{})});
   function step(current,mode,avoid=new Set()){
     const quick=pool(current,mode,avoid);
     for(const q of quick.slice(0,policy.maxAuditsPerStep)){
       stats.fullAudits++;const placements=[...current.placements,...q.m.added],audit=verify(placements);
       if(!audit.ok||!exact(audit.validation,q.m.expected))continue;
       return {placements,audit,modules:[...current.modules,q.m],placed:[...current.placed,...q.parts],coverage:merge(current.coverage,q.samples)};
     }
     return null;
   }
   let current=state(seed?[seed]:[]);
   for(let i=current.modules.length;i<max;i++){const next=step(current,modespec);if(!next)break;current=next;}
   let review=measure(current.placements),beforeRepair=score(review);
   // Bounded dependency-aware removal and replacement. A branch and all
   // descendants are removed together. Rebuild from the remaining assembly;
   // accept only a strict global score improvement, never an appended patch.
   if(current.modules.length>=policy.minimumModules){
     const graph=dependencies(current.modules,base.placements),options=[];
     for(const m of current.modules){
       const remove=new Set([m.id]);for(const d of graph)if(d.dependsOn.some(x=>remove.has(x)))remove.add(d.id);
       if(remove.size>policy.maxRepairModules)continue;
       const retained=current.modules.filter(q=>!remove.has(q.id)),p=retained.flatMap(q=>q.added),coverage=sample.samples([...base.placements,...p].map(C.place)),
         loss=current.coverage.reduce((n,s,i)=>n+s.size-coverage[i].size,0);
       options.push({remove,retained,loss});
     }
     options.sort((a,b)=>a.loss/a.remove.size-b.loss/b.remove.size||b.remove.size-a.remove.size);
     if(options.length){
       const other=modes.find(x=>x.id!==modespec.id),attempts=[];let winner=null;
       for(const choice of options.slice(0,policy.maxRepairBranches)){
         const avoid=new Set(current.modules.filter(m=>choice.remove.has(m.id)).map(m=>m.added.map(signature).sort().join(';')));
         let trial=state(choice.retained);
         for(let i=0;i<choice.remove.size;i++){const next=step(trial,other,avoid);if(!next)break;trial=next;}
         const r=measure(trial.placements),after=score(r),accepted=trial.modules.length>=policy.minimumModules&&after>beforeRepair+.05&&Object.keys(review.projections).every(k=>r.projections[k].intersectionOverUnionPercent+0.5>=review.projections[k].intersectionOverUnionPercent);
         const attempt={removedModules:[...choice.remove],replacementModules:trial.modules.filter(m=>!choice.retained.includes(m)).map(m=>m.id),beforeScore:beforeRepair,trialScore:after,accepted:false};
         attempts.push(attempt);
         if(accepted&&(!winner||after>winner.attempt.trialScore))winner={trial,r,attempt};
       }
       if(winner){winner.attempt.accepted=true;current=winner.trial;review=winner.r;}
       stats.repair=winner?.attempt||attempts.slice().sort((a,b)=>b.trialScore-a.trialScore)[0];stats.repairAttempts=attempts;
     }
   }
   const graph=dependencies(current.modules,base.placements),coverage=sample.coverage(current.coverage),baseCoverage=sample.coverage(sample.samples(base.placements.map(C.place))),
     exteriorThirds=coverage.filter((n,i)=>n>=baseCoverage[i]+.1).length;
   return {...current,baseMetric:initial,metric:review,score:score(review),baselineScore:score(initial),graph,stats,coverage,exteriorThirds};
 }
 // Independent v0.94 feedback search; preserve both original candidates.
 const optimisationPolicy=Object.freeze({growthSteps:4,repairBranches:2,repairModules:2,maxExtraParts:42,maxExtraModules:4,proposalsPerStep:280,visualShortlist:16,auditsPerStep:4,maxHullProjectionLoss:.5});
 function optimisationHullGate(before,after){
   return after.outsideHullVoxels===0&&score(after)+1e-7>=score(before)&&after.nearSurfacePercent+1e-7>=before.nearSurfacePercent&&Object.keys(before.projections).every(k=>after.projections[k]?.intersectionOverUnionPercent+optimisationPolicy.maxHullProjectionLoss+1e-7>=before.projections[k].intersectionOverUnionPercent);
 }
 function refine(study,id,advisor,decide){
   const baseChoice=study.candidates.find(c=>c.id===id),target=study.packageStudy.target,policy=optimisationPolicy;
   if(!baseChoice||baseChoice.summary.status!=='nominal-multi-module-study'||!advisor.ready)return null;
   // Independent export audit also detects corrupt baseline dependency graphs.
   exportStudy(study,id);
   const {base,pkg}=baseChoice,sample=sampler(target,pkg),clear=screening(target,pkg),stats={proposals:0,screenRejected:0,visualTrials:0,fullAudits:0,growth:[],repairAttempts:[]},
     pool=proposer(target,sample,clear,stats,{prefix:'body-opt-',maxProposals:policy.proposalsPerStep}),partsLimit=baseChoice.placements.length+policy.maxExtraParts,modulesLimit=baseChoice.modules.length+policy.maxExtraModules,
     mode=modes.find(m=>m.id===id)||modes[1],alternative=modes.find(m=>m.id!==mode.id);
   function state(modules){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)],audit=P.audit(target,pkg,placements),placed=placements.map(C.place);
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('Optimisation state failed nominal connections or reservations.');
     return {modules,placements,audit,placed,coverage:sample.samples(placed),metric:metric(target,placements),visual:advisor.assess(placements)};
   }
   const initial=state(baseChoice.modules.slice());
   const hullGate=optimisationHullGate;
   function step(current,spec,avoid=new Set()){
     if(current.modules.length>=modulesLimit)return null;
     const quick=pool(current,spec,avoid,current.visual.guidance).filter(q=>current.placements.length+q.m.added.length<=partsLimit);
     const picked=new Set();for(const q of quick.slice(0,4))picked.add(q);
     // Allocate a real bounded visual shortlist across all three longitudinal
     // thirds; regional gaps change ordering but do not bypass geometry gates.
     for(const r of [0,1,2])for(const q of quick.filter(q=>q.region===r).slice(0,4))picked.add(q);
     const ranked=[];
     for(const q of picked){
       stats.visualTrials++;const v=advisor.addition(current.visual,q.m.added),d=decide(current.visual.summary,v.summary);
       if(d.ok)ranked.push({q,v,gain:d.gain});
     }
     ranked.sort((a,b)=>b.gain-a.gain||b.q.gain-a.q.gain||a.q.m.partId.localeCompare(b.q.m.partId));
     for(const {q,v} of ranked.slice(0,policy.auditsPerStep)){
       stats.fullAudits++;
       const placements=[...current.placements,...q.m.added],audit=P.audit(target,pkg,placements),modules=[...current.modules,q.m];
       if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))continue;
       const r=metric(target,placements),visual=advisor.assess(placements);
       if(!hullGate(current.metric,r)||!decide(current.visual.summary,visual.summary).ok||JSON.stringify(visual.summary)!==JSON.stringify(v.summary))continue;
       return {placements,audit,modules,placed:[...current.placed,...q.parts],coverage:merge(current.coverage,q.samples),metric:r,visual};
     }
     return null;
   }
   let current=initial,best=initial;
   const qualifies=q=>decide(initial.visual.summary,q.visual.summary).ok&&hullGate(initial.metric,q.metric);
   const checkpoint=q=>{if(qualifies(q)&&q.visual.summary.weightedIoUPercent>best.visual.summary.weightedIoUPercent)best=q;};
   for(let i=0;i<policy.growthSteps;i++){
     const next=step(current,i%2?alternative:mode);if(!next)break;
     stats.growth.push({moduleId:next.modules.at(-1).id,partId:next.modules.at(-1).partId,addedParts:next.placements.length-current.placements.length,before:current.visual.summary.weightedIoUPercent,after:next.visual.summary.weightedIoUPercent,hullBefore:score(current.metric),hullAfter:score(next.metric)});
     current=next;checkpoint(current);
   }
   // Remove complete dependency branches (never a retained child's host).
   // Trial repairs must beat the pre-removal state, not just the reduced state.
   const beforeRepair=current,graph=dependencies(current.modules,base.placements),options=[];
   for(const m of current.modules){
     const remove=new Set([m.id]);for(const d of graph)if(d.dependsOn.some(x=>remove.has(x)))remove.add(d.id);
     if(remove.size>policy.repairModules)continue;
     const retained=current.modules.filter(q=>!remove.has(q.id)),placed=[...base.placements,...retained.flatMap(q=>q.added)].map(C.place),coverage=sample.samples(placed),
       loss=current.coverage.reduce((n,s,i)=>n+s.size-coverage[i].size,0);
     options.push({remove,retained,loss});
   }
   options.sort((a,b)=>a.loss/a.remove.size-b.loss/b.remove.size||b.remove.size-a.remove.size);
   let winner=null;
   for(const choice of options.slice(0,policy.repairBranches)){
     const avoid=new Set(current.modules.filter(m=>choice.remove.has(m.id)).map(m=>m.added.map(signature).sort().join(';')));
     let trial=state(choice.retained);
     for(let n=0;n<choice.remove.size;n++){const next=step(trial,alternative,avoid);if(!next)break;trial=next;}
     const d=decide(beforeRepair.visual.summary,trial.visual.summary),valid=d.ok&&hullGate(beforeRepair.metric,trial.metric)&&trial.modules.length>=baseChoice.modules.length,
       attempt={removedModules:[...choice.remove],replacementModules:trial.modules.filter(m=>!choice.retained.includes(m)).map(m=>m.id),before:beforeRepair.visual.summary.weightedIoUPercent,after:trial.visual.summary.weightedIoUPercent,hullBefore:score(beforeRepair.metric),hullAfter:score(trial.metric),accepted:false,reason:valid?null:d.reason||'Independent hull/structure/size gate rejected trial.'};
     stats.repairAttempts.push(attempt);if(valid&&(!winner||trial.visual.summary.weightedIoUPercent>winner.trial.visual.summary.weightedIoUPercent))winner={trial,attempt};
   }
   if(winner&&qualifies(winner.trial)){winner.attempt.accepted=true;current=winner.trial;checkpoint(current);}
   const accepted=best!==initial,out=best;
   for(const attempt of stats.repairAttempts)if(!attempt.accepted&&!attempt.reason)attempt.reason='Qualifying trial not retained over the best original-relative checkpoint.';
   stats.retainedCheckpoint=out.visual.summary.weightedIoUPercent;
   const finalGraph=dependencies(out.modules,base.placements),summary={id:'optimised-'+id,sourceId:id,label:'Optimised '+baseChoice.label.toLowerCase(),status:accepted?'nominal-optimised-study':'retained-original',baseFrameId:base.id,packageId:pkg.id,parts:out.placements.length,modules:out.modules.length,pins:out.modules.reduce((n,m)=>n+m.expected.length,0),
     beforeParts:initial.placements.length,beforeHull:score(initial.metric),afterHull:score(out.metric),before:initial.visual.summary,after:out.visual.summary,review:out.metric,nominalIssues:out.audit.validation.issues.length,reservationConflicts:out.audit.conflicts.length,connectedGroups:out.audit.validation.components.length,search:stats,physicalFitCertified:false,completedBody:false};
   return {id:summary.id,label:summary.label,base,pkg,modules:out.modules,graph:finalGraph,placements:accepted?out.placements:[],summary};
 }
 function seedModule(partStudy,base){
   const c=partStudy?.base?.id===base.id&&partStudy.candidates.find(p=>p.id===partStudy.preferredId&&p.added?.length===6);
   if(!c)return null;
   const rename=id=>'body-seed-'+id;
   return {id:'body-seed',kind:'mirror',partId:c.summary.partId,family:c.id,added:c.added.map(p=>({...p,id:rename(p.id)})),expected:c.expected.map(e=>({...e,pin:rename(e.pin),component:rename(e.component)}))};
 }
 function generate(study,partStudy=null){
   const target=study.target,candidates=[],complete=study.candidates.filter(c=>c.placements.length&&c.summary.status==='nominal-packaged-frame'&&study.packages.find(p=>p.id===c.packageId)?.complete),
     first=complete.find(c=>c.id===study.preferredId),other=complete.find(c=>c.id!==first?.id&&c.id.split('-').at(-1)!==first?.id.split('-').at(-1))||first;
   // Incomplete bays or missing source depth must not become preferred
   // bodies merely because a sparse assembly happens to fit.
   if(first&&target.summary?.status==='three-axis-estimate'&&study.summary?.depthEvidenceAdequate)cachedTemplates??=templateCatalog();
   for(const [i,mode] of modes.entries()){
     const base=i===0?first:other,pkg=base&&study.packages.find(p=>p.id===base.packageId);
     if(!base||target.summary?.status!=='three-axis-estimate'||!study.summary?.depthEvidenceAdequate){
       candidates.push({id:mode.id,label:mode.label,placements:[],summary:{id:mode.id,label:mode.label,status:'withheld',reason:'Complete nominal package and adequate three-axis source evidence are required.',physicalFitCertified:false}});continue;
     }
     const s=search(target,pkg,base,mode,i===0?seedModule(partStudy,base):null),enough=s.modules.length>=policy.minimumModules&&s.exteriorThirds>=policy.minimumCoveredThirds&&s.score>s.baselineScore+.1&&s.metric.outsideHullVoxels===0,
       summary={id:mode.id,label:mode.label,status:enough?'nominal-multi-module-study':s.modules.length?'partial-study':'withheld',reason:enough?null:'Search did not reach the minimum connected-module, region-coverage and improvement gate.',
         baseFrameId:base.id,packageId:pkg.id,baseParts:base.placements.length,parts:s.placements.length,modules:s.modules.length,dependentModules:s.graph.filter(d=>d.dependsOn.length).length,mirroredModules:s.modules.filter(m=>m.kind==='mirror').length,bridges:s.modules.filter(m=>m.kind==='bridge').length,bracedOutriggers:s.modules.filter(m=>m.kind==='outrigger').length,
         families:[...new Set(s.modules.map(m=>m.family))].sort(),pins:s.modules.reduce((n,m)=>n+m.expected.length,0),nominalIssues:s.audit.validation.issues.length,reservationConflicts:s.audit.conflicts.length,connectedGroups:s.audit.validation.components.length,
         baseline:s.baseMetric,review:s.metric,score:s.score,baselineScore:s.baselineScore,exteriorCoverageByThird:s.coverage.map((n,i)=>({region:regionLabel(i,target.frontEnd),percent:n})),improvedThirds:s.exteriorThirds,search:s.stats,
         physicalFitCertified:false,completedBody:false};
     candidates.push({id:mode.id,label:mode.label,base,pkg,modules:s.modules,graph:s.graph,placements:s.modules.length?s.placements:[],summary});
   }
   const best=candidates.filter(c=>c.summary.status==='nominal-multi-module-study').sort((a,b)=>b.summary.score-a.summary.score||a.summary.parts-b.summary.parts||a.id.localeCompare(b.id))[0];
   return {schema,packageStudy:study,candidates,preferredId:best?.id??null,summary:{schema,status:best?'nominal-body-studies':'body-preference-withheld',preferredId:best?.id??null,candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedBody:false}};
 }
 // Reconstruct topology from actual contacts, not member labels. A carrier
 // has two disjoint three-member paths, each with different original hosts,
 // four exact mirrored external seats and two pin links to one common tie.
 function verifyTopologyModule(m,placed){
   const p=m.added.filter(q=>q.part!=='2780').map(C.place),local=new Set(p.map(q=>q.id)),byId=new Map([...placed,...p].map(q=>[q.id,q])),ext=m.expected.filter(e=>!local.has(e.host)),inner=m.expected.filter(e=>local.has(e.host));
   const port=(e,which)=>byId.get(e[which])?.ports[e[which==='host'?'hostPort':'componentPort']];
   const fail=()=>{throw Error('Offset topology contact or path changed.');};
   if(new Set(m.expected.map(e=>e.pin)).size!==m.expected.length||new Set(m.expected.flatMap(e=>[e.host+':'+e.hostPort,e.component+':'+e.componentPort])).size!==m.expected.length*2||ext.length!==4||ext.some(e=>!port(e,'host')||!port(e,'component')||!isRound(port(e,'host'))||!isRound(port(e,'component'))))fail();
   const pairs=ext.map(e=>[port(e,'host'),port(e,'component')]);
   // Every external pair must be mirrored about the actual vehicle center.
   if(!pairs.every(([a,b])=>pairs.some(([c,d])=>a.id!==c.id&&axisOf(a.axis)===axisOf(c.axis)&&axisOf(b.axis)===axisOf(d.axis)&&eq(reflect(a.center),c.center)&&eq(reflect(b.center),d.center)&&a.center[2]*c.center[2]<0)))fail();
   if(m.kind==='offset-mirror'){
     if(inner.length||p.length!==2||m.family!==('offset-'+(p[0].def.cadBodySupport?'angled-beam':p[0].def.kind)))fail();
     for(const part of p){const q=ext.filter(e=>e.component===part.id).map(e=>port(e,'host'));if(q.length!==2||sub(q[1].center,q[0].center).filter(Boolean).length!==2||axisOf(q[0].axis)!==axisOf(q[1].axis)||q[0].center[axisOf(q[0].axis)]!==q[1].center[axisOf(q[0].axis)])fail();}
   }else if(m.kind==='carrier'){
     if(m.family!=='offset-closed-carrier'||inner.length!==4||p.length!==6||p.some(q=>q.def.kind!=='beam'||q.def.cadBodySupport))fail();
     const legs=new Set(ext.map(e=>e.component)),ties=p.filter(q=>!legs.has(q.id));
     if(legs.size!==4||ties.length!==2||[...legs].some(id=>inner.filter(e=>e.host===id).length!==1)||inner.some(e=>!legs.has(e.host)||!ties.some(t=>t.id===e.component)))fail();
     for(const tie of ties){const es=inner.filter(e=>e.component===tie.id),hs=es.map(e=>ext.find(x=>x.component===e.host));if(es.length!==2||new Set(es.map(e=>e.host)).size!==2||hs.some(e=>!e)||Math.sign(port(hs[0],'host').center[2])!==Math.sign(port(hs[1],'host').center[2]))fail();
       // Both legs and the tie must use parallel normal planes. A missing
       // link, cross-car tie or non-straight part is not this recipe.
       const b=es.map(e=>port(e,'host')),a=hs.map(e=>port(e,'host')),t=es.map(e=>port(e,'component'));
       if([...a,...b,...t].some(q=>!q||axisOf(q.axis)!==axisOf(a[0].axis))||Math.abs(a[0].center[axisOf(a[0].axis)]-a[1].center[axisOf(a[0].axis)])>E)fail();
     }
   }else fail();
 }
 // Shared exact module identity, mirror, pin and dependency audit used by
 // the original body export and the independently mounted wheel study.
 function verifyModules(baseRecord,c){
   const base=baseRecord.placements,all=M.validate(c.placements),modules=c.modules,graph=dependencies(modules,base),expected=modules.flatMap(m=>m.expected);
   if(JSON.stringify(all)!==JSON.stringify(M.validate([...base,...modules.flatMap(m=>m.added)])))throw Error('Body study placements changed.');
   const supportIds=new Set(I.find('body-support').concat(I.find('cad-body-support'),I.find('cad-body-support-v123'),I.find('cad-skin-v124'),I.find('cad-handed-skin-v127')).map(e=>e.id)),pinIds=new Set(),hostPorts=new Set(),componentPorts=new Set();
   for(const m of modules){
     const p=m.added.filter(q=>q.part!=='2780').map(C.place),pins=m.added.filter(q=>q.part==='2780'),mirror=m.kind==='mirror'||m.kind==='offset-mirror',outrigger=m.kind==='outrigger'||m.kind==='carrier';
     const mirrorPair=(a,b)=>{const x=cellBounds(a),y=cellBounds(b);return shapeKey(a,true)===shapeKey(b)&&eq([x.min[0],x.min[1],-x.max[2]||0],y.min)&&eq([x.max[0],x.max[1],-x.min[2]||0],y.max);};
     const handed=m.mirrorPartId!==undefined,paired=handed&&mirror&&p.length===2&&p[0].part===m.partId&&p[1].part===m.mirrorPartId&&p[0].part!==p[1].part&&p[0].def.cadHandedMate===p[1].part&&p[1].def.cadHandedMate===p[0].part;
     if(!['mirror','bridge','outrigger','offset-mirror','carrier'].includes(m.kind)||p.length!==(mirror?2:outrigger?6:1)||pins.length!==(outrigger?8:2*p.length)||m.expected.length!==pins.length||handed&&!paired||p.some(q=>!supportIds.has(q.part)||(!outrigger&&!paired&&q.part!==m.partId)||(outrigger&&q.def.kind!=='beam')||q.def.cadHandedMate&&!paired)||!p.some(q=>q.part===m.partId))throw Error('Module part identities changed.');
     if(mirror||outrigger){
       if(!p.every(a=>p.some(b=>a.id!==b.id&&mirrorPair(a,b))))throw Error('Module mirror geometry changed.');
     }else{const b=cellBounds(p[0]);if(shapeKey(p[0],true)!==shapeKey(p[0])||Math.abs(b.min[2]+b.max[2])>E)throw Error('Bridge symmetry changed.');}
     if(['carrier','offset-mirror'].includes(m.kind))verifyTopologyModule(m,all.map(C.place));
     const local=new Set(p.map(q=>q.id)),internal=m.expected.filter(e=>local.has(e.host));
     if(internal.length!==(outrigger?4:0)||p.some(q=>m.expected.filter(e=>e.component===q.id||e.host===q.id).length!==2)||m.expected.some(e=>!pins.some(q=>q.id===e.pin)||!local.has(e.component)||e.host===e.component))throw Error('Module contact identities changed.');
     for(const e of m.expected){
       const h=e.host+':'+e.hostPort,q=e.component+':'+e.componentPort;
       if(pinIds.has(e.pin)||hostPorts.has(h)||componentPorts.has(q)||componentPorts.has(h)||hostPorts.has(q))throw Error('Duplicate or reused exact contact.');
       pinIds.add(e.pin);hostPorts.add(h);componentPorts.add(q);
     }
   }
   return {all,modules,graph,expected};
 }
 // Grow new body structure around an already-audited mechanical base.
 // The caller supplies the strict full-assembly check; the normal package
 // audit and the normal v0.92/v0.94 result paths remain unchanged.
 function growMounted(target,pkg,base,verify,modeId,maxModules,canUse,expanded=false){
   if(!Number.isInteger(maxModules)||maxModules<1||maxModules>policy.maxModulesPerCandidate)throw Error('Invalid mounted body budget.');
   cachedTemplates??=templateCatalog();
   if(expanded)cachedCadTemplates??=templateCatalog(true);
   const mode=modes.find(m=>m.id===modeId)||modes[1],measure=p=>metric(target,p.filter(q=>!q.id.startsWith('wheel-stack-')&&!base.metricExcludedIds?.includes(q.id))),
     s=search(target,pkg,base,mode,null,{verify,measure,maxModules,canUse,templates:expanded?cachedCadTemplates:cachedTemplates,prefix:base.idPrefix,excludeProtectedAnchors:base.excludeProtectedAnchors===true});
   return {base,placements:s.placements,modules:s.modules,graph:s.graph,review:s.metric,baseline:s.baseMetric,score:s.score,baselineScore:s.baselineScore,improvedThirds:s.exteriorThirds,search:s.stats};
 }
 // Bounded regional attachment frontier for source-protected registered chassis.
 // Keep the baseline search untouched. Reach targets are actual still-free
 // round-hole sites, not invented panel connections or complete body claims.
 function growMountedRegional(target,pkg,base,verify,maxModules,canUse){
   if(!Number.isInteger(maxModules)||maxModules<3||maxModules>12)throw Error('Invalid regional mounted body budget.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const sample=sampler(target,pkg),clear=screening(target,pkg),templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),excluded=new Set(base.metricExcludedIds??[]),measure=p=>metric(target,p.filter(q=>!q.id.startsWith('wheel-stack-')&&!excluded.has(q.id))),baseline=measure(base.placements),mode=modes[1],stats={proposals:0,screenRejected:0,fullAudits:0,regionalSteps:[],repair:null},pool=proposer(target,sample,clear,stats,{prefix:(base.idPrefix??'body-')+'regional-',maxProposals:420,canUse,templates,mixedTopology:true,excludedHosts:base.excludeProtectedAnchors?excluded:null});
   const goals=[0,1,2].map(i=>{const x=target.dimensions.lengthStuds*(i+.5)/3,s=target.sections.filter(s=>Number.isFinite(s.topStuds)&&s.samples>0).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];if(!s)throw Error('Missing estimated section');return {region:i,point:[s.x,Math.max(s.bottomStuds+.5,s.topStuds-1),Math.max(0,s.widthStuds/2-1)]};});
   const distance=(p,g)=>Math.hypot(p[0]-g.point[0],p[1]-g.point[1],Math.abs(p[2])-g.point[2]);
   function reach(placed,validation){const used=new Set(validation.mates.map(m=>m.host+':'+m.port));return goals.map(g=>{const ports=placed.filter(p=>!excluded.has(p.id)).flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id)));return Math.min(1000,...ports.map(q=>distance(q.center,g)));});}
   function state(modules){const placements=[...base.placements,...modules.flatMap(m=>m.added)],audit=verify(placements),placed=placements.map(C.place);if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('Regional mounted body audit failed');return {modules,placements,audit,placed,coverage:sample.samples(base.excludeProtectedAnchors?placed.filter(p=>!excluded.has(p.id)):placed),reach:reach(placed,audit.validation)};}
   let current=state([]),initial=current.reach.slice();for(let step=0;step<maxModules;step++){let next=null;const order=[0,2,1].sort((a,b)=>current.reach[b]-current.reach[a]||a-b);for(const region of order){const g=goals[region],bias=p=>Math.max(0,1-distance(p,g)/(target.dimensions.lengthStuds*.7)),feedback=[0,0,0];feedback[region]=2;const quick=pool(current,mode,new Set(),feedback,bias),shortlist=new Set(quick.slice(0,10));for(let i=0;i<3;i++)for(const q of quick.filter(q=>q.region===i).slice(0,3))shortlist.add(q);let best=null;const before=sample.coverage(current.coverage);for(const q of shortlist){stats.fullAudits++;const placements=[...current.placements,...q.m.added],audit=verify(placements);if(!audit.ok||!exact(audit.validation,q.m.expected))continue;const placed=current.placed.concat(q.parts),reachNow=reach(placed,audit.validation),coverage=merge(current.coverage,q.samples),after=sample.coverage(coverage),reachGain=current.reach[region]-reachNow[region],surfaceGain=after[region]-before[region];if(reachGain<=.05&&surfaceGain<=.05)continue;const value=3*reachGain+surfaceGain+Math.max(0,q.gain)*.001;if(!best||value>best.value)best={value,reachGain,surfaceGain,placements,audit,modules:[...current.modules,q.m],placed,coverage,reach:reachNow};}if(best){next=best;stats.regionalSteps.push({region,reachGain:round(best.reachGain),surfaceGain:round(best.surfaceGain),module:best.modules.at(-1).id});break;}}
   if(!next)break;current=next;}
   const review=measure(current.placements),gain=review.zones.map((q,i)=>q.nearSurfacePercent-baseline.zones[i].nearSurfacePercent);return {base,placements:current.placements,modules:current.modules,graph:dependencies(current.modules,base.placements),review,baseline,score:score(review),baselineScore:score(baseline),improvedThirds:gain.filter(x=>x>0).length,regionalGoals:goals.map((g,i)=>({...g,beforeDistanceStuds:round(initial[i]),afterDistanceStuds:round(current.reach[i]),nearSurfaceGainPercent:round(gain[i])})),search:stats};}

 // Bounded diversity-preserving whole-structure frontier. Keep the best
 // coverage union and a geometrically distinct near-quality state instead of
 // irrevocably committing to a single first module or local greedy trajectory.
 const mountedFrontierPolicy=Object.freeze({width:2,maxProposalsPerParent:280,maxAuditsPerParent:4,minimumAlternativeRatio:.9,maxModules:12});
 function growMountedFrontier(target,pkg,base,verify,maxModules,canUse){
   const p=mountedFrontierPolicy;if(!Number.isInteger(maxModules)||maxModules<3||maxModules>p.maxModules||typeof verify!=='function'||typeof canUse!=='function')throw Error('Invalid coordinated frontier budget.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const sample=sampler(target,pkg),clear=screening(target,pkg),templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),excluded=new Set(base.metricExcludedIds??[]),
     measure=rows=>metric(target,rows.filter(x=>!excluded.has(x.id)&&!x.id.startsWith('wheel-stack-'))),baseline=measure(base.placements),
     stats={proposals:0,screenRejected:0,fullAudits:0,steps:[],width:p.width},pool=proposer(target,sample,clear,stats,{prefix:(base.idPrefix??'body-')+'frontier-',maxProposals:p.maxProposalsPerParent,canUse,templates,mixedTopology:true,excludedHosts:base.excludeProtectedAnchors?excluded:null}),
     [nx,ny,nz]=target.grid.n;
   function quality(coverage){const region=sample.coverage(coverage),projections=[coverage[1].size/(nx*ny),coverage[2].size/(nx*nz),coverage[3].size/(ny*nz)];return .65*projections.reduce((a,b)=>a+b,0)/3+.25*region.reduce((a,b)=>a+b,0)/300+.1*Math.min(...region)/100;}
   function decorate(state){const keys=new Set(state.modules.flatMap(m=>m.added.map(signature)));return {...state,keys,key:[...keys].sort().join(';'),value:quality(state.coverage)};}
   function novelty(a,b){const common=[...a.keys].filter(k=>b.keys.has(k)).length;return 1-common/Math.max(1,a.keys.size+b.keys.size-common);}
   function choose(states){const seen=new Set(),ranked=states.sort((a,b)=>b.value-a.value||a.placements.length-b.placements.length||a.key.localeCompare(b.key)).filter(a=>!seen.has(a.key)&&seen.add(a.key));if(!ranked.length)return [];const best=ranked[0],alternate=ranked.slice(1).filter(x=>x.value>=p.minimumAlternativeRatio*best.value&&novelty(x,best)>0).sort((a,b)=>b.value*novelty(b,best)-a.value*novelty(a,best)||b.value-a.value||a.key.localeCompare(b.key))[0];return alternate?[best,alternate]:[best];}
   const audit=verify(base.placements),placed=base.placements.map(C.place);if(!audit.ok)throw Error('Original mounted frontier parent failed its exact graph audit.');
   let frontier=[decorate({modules:[],placements:base.placements,audit,placed,coverage:sample.samples(placed.filter(x=>!excluded.has(x.id)&&!x.id.startsWith('wheel-stack-')))})],finished=[];
   for(let depth=0;depth<maxModules;depth++){const proposed=[],before=stats.proposals,audits=stats.fullAudits;
     for(const [i,current] of frontier.entries()){const mode=modes[(depth+i)%modes.length],quick=pool(current,mode),shortlist=new Set(quick.slice(0,2));
       for(const region of [0,1,2].sort((a,b)=>sample.coverage(current.coverage)[a]-sample.coverage(current.coverage)[b]||a-b)){if(shortlist.size>=p.maxAuditsPerParent)break;const q=quick.find(x=>x.region===region&&!shortlist.has(x));if(q)shortlist.add(q);}
       let count=0;for(const q of shortlist){stats.fullAudits++;const placements=current.placements.concat(q.m.added),a=verify(placements);if(!a.ok||!exact(a.validation,q.m.expected))continue;const next=decorate({modules:current.modules.concat(q.m),placements,audit:a,placed:current.placed.concat(q.parts),coverage:merge(current.coverage,q.samples)});if(next.value+E<current.value)continue;proposed.push(next);count++;}
       if(!count&&current.modules.length>=3)finished.push(current);
     }
     const next=choose(proposed);stats.steps.push({depth:depth+1,parents:frontier.length,proposals:stats.proposals-before,audits:stats.fullAudits-audits,admitted:proposed.length,retained:next.length,distinctness:next.length===2?round(novelty(next[0],next[1])):0});if(!next.length)break;frontier=next;
   }
   const end=choose(frontier.concat(finished).filter(x=>x.modules.length>=3));
   if(!end.length)return {base,placements:base.placements,modules:[],graph:[],review:baseline,baseline,score:score(baseline),baselineScore:score(baseline),improvedThirds:0,search:stats};
   // Final global hull metric, not a surrogate incremental rank, chooses the
   // nominal candidate to send through independent finite-source review.
   const final=end.map(x=>({...x,review:measure(x.placements)})).sort((a,b)=>score(b.review)-score(a.review)||a.placements.length-b.placements.length||a.key.localeCompare(b.key))[0],gain=final.review.zones.map((q,i)=>q.nearSurfacePercent-baseline.zones[i].nearSurfacePercent);
   return {base,placements:final.placements,modules:final.modules,graph:dependencies(final.modules,base.placements),review:final.review,baseline,score:score(final.review),baselineScore:score(baseline),improvedThirds:gain.filter(x=>x>0).length,search:stats};
 }
 // Registered end-overhang ladder: symmetric longitudinal liftarms plus
 // transverse tie and four exact seated pins. Attaches to two free mirrored
 // round holes on an end crossmember; reserves all moving source geometry.
 function growMountedEndLadders(target,pkg,base,seed,verify,canUse,maxExtra=4){
   if(!Array.isArray(seed)||!Number.isInteger(maxExtra)||maxExtra<1||maxExtra>4)throw Error('Invalid end ladder budget');
   const excluded=new Set(base.metricExcludedIds??[]),sample=sampler(target,pkg),clear=screening(target,pkg),measure=p=>metric(target,p.filter(x=>!excluded.has(x.id))),L=target.dimensions.lengthStuds,stats={proposals:0,screenRejected:0,fullAudits:0,steps:[]};
   function state(modules){const placements=base.placements.concat(modules.flatMap(m=>m.added)),audit=verify(placements),placed=placements.map(C.place);if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('End ladder seed failed exact audit');return {modules,placements,audit,placed,review:measure(placements),coverage:sample.samples(placed)};}
   function proposals(s,side,step){
     const used=new Set(s.audit.validation.mates.map(m=>m.host+':'+m.port)),ports=s.placed.filter(p=>!excluded.has(p.id)).flatMap(p=>p.ports.filter(q=>isRound(q)&&q.axis[1]&&!used.has(q.id))),lookup=new Map(ports.map(q=>[portKey(q.center,q.axis),q])),index=spatial(s.placed.flatMap(I.cells)),direction=side===0?-1:1,rows=[],seen=new Set();
     for(const pos of ports.filter(q=>q.center[2]>0&&(side===0?q.center[0]<L/3+1:q.center[0]>L*2/3-1))){
       const neg=lookup.get(portKey(reflect(pos.center),pos.axis)),gap=round(pos.center[2]*2),tieLen=Object.keys(beams).map(Number).find(n=>n>gap&&(n-gap)%2===1);if(!neg||!Number.isInteger(gap)||gap<2||!tieLen)continue;
       for(const len of [3,5,7,9,11])for(const d of [1,-1])for(const layer of [1,-1]){
         const x=pos.center[0]+direction*(len-1);if(x<.5||x>L-.5||side===0&&x>=L/3||side===2&&x<=L*2/3)continue;
         const id=(base.idPrefix??'body-')+'end-ladder-'+step+'-'+side+'-'+stats.proposals,dir=[0,d,0],tip=[x,pos.center[1]+d,0],arms=[neg,pos].map((q,i)=>raw(id+'-arm-'+i,beams[len],add(q.center,dir),AXES[1],[direction,0,0])),tie=raw(id+'-tie',beams[tieLen],[tip[0],tip[1]+layer,neg.center[2]-(tieLen-1-gap)/2],AXES[1],AXES[2]),added=[...arms,tie],expected=[];
         for(const [i,q] of [neg,pos].entries()){
           const pin=raw(id+'-anchor-'+i,'2780',add(q.center,mul(dir,.5)),AXES[1],AXES[0]),tiePin=raw(id+'-tie-pin-'+i,'2780',[tip[0],tip[1]+layer*.5,q.center[2]],AXES[1],AXES[0]);added.push(pin,tiePin);expected.push({pin:pin.id,host:q.owner,hostPort:q.index,component:arms[i].id,componentPort:0},{pin:tiePin.id,host:arms[i].id,hostPort:len-1,component:tie.id,componentPort:(tieLen-1-gap)/2+(i?gap:0)});
         }
         stats.proposals++;if(!added.every(q=>canUse(q.part)))continue;const k=added.map(signature).sort().join(';');if(seen.has(k))continue;seen.add(k);
         const m={id,kind:'end-ladder',partId:beams[len],family:'registered-longitudinal-overhang',added,expected},parts=candidateGeometry(m,index,clear);if(!parts){stats.screenRejected++;continue;}const samples=sample.samples(parts),coverage=merge(s.coverage,samples),gain=sample.coverage(coverage)[side]-sample.coverage(s.coverage)[side],projectionGain=samples[1].size-[...samples[1]].filter(x=>s.coverage[1].has(x)).length;
         rows.push({m,parts,samples,gain,projectionGain,x,reach:side===0?L-x:x,coverage});
       }
     }
     return rows.sort((a,b)=>b.gain-a.gain||b.projectionGain-a.projectionGain||b.reach-a.reach||a.m.id.localeCompare(b.m.id));
   }
   let current=state(seed),baseline=current.review;
   for(let step=0;step<maxExtra;step++){let best=null;for(const side of [0,2]){const quick=proposals(current,side,step);for(const q of quick.slice(0,12)){stats.fullAudits++;const placements=current.placements.concat(q.m.added),audit=verify(placements);if(!audit.ok||!exact(audit.validation,q.m.expected))continue;const review=measure(placements),gain=review.zones[side].nearSurfacePercent-current.review.zones[side].nearSurfacePercent,delta=score(review)-score(current.review);if(delta<=.025||gain<=.025&&q.projectionGain===0)continue;const value=delta+2*gain+q.projectionGain*.002;if(!best||value>best.value)best={value,side,gain,delta,modules:current.modules.concat(q.m),placements,audit,placed:current.placed.concat(q.parts),review,coverage:q.coverage};}}
    if(!best)break;stats.steps.push({side:best.side,nearSurfaceGain:round(best.gain),scoreGain:round(best.delta),module:best.modules.at(-1).id});current=best;
   }
   return {base,placements:current.placements,modules:current.modules,graph:dependencies(current.modules,base.placements),review:current.review,baseline,score:score(current.review),baselineScore:score(baseline),extraModules:current.modules.length-seed.length,search:stats};
 }

 // Source-protected end surface: mapped real panels only, on the new end
 // ladders or on their subsequent panel attachment stations. Two seated
 // pins per side or shared bridge. Never replace the exact source seed.
 function growMountedEndSkins(target,pkg,base,seed,verify,canUse,maxExtra=4){
   if(!Array.isArray(seed)||!Number.isInteger(maxExtra)||maxExtra<1||maxExtra>5)throw Error('Invalid end skin budget.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const templates=panelTemplates(new Map([...cachedCadTemplates,...cachedOffsetTemplates]),canUse),panelIds=new Set([...templates.values()].flat().flatMap(t=>[t.part,t.mirror.part??t.part])),legal=id=>canUse(id)&&(id==='2780'||panelIds.has(id)),excluded=new Set(base.metricExcludedIds??[]),sample=sampler(target,pkg),clear=screening(target,pkg),mode=modes[0],measure=p=>metric(target,p.filter(x=>!excluded.has(x.id))),stats={proposals:0,screenRejected:0,fullAudits:0,steps:[]},pool=proposer(target,sample,clear,stats,{prefix:(base.idPrefix??'body-')+'end-skin-',maxProposals:840,canUse:legal,templates,mixedTopology:true,panelOnly:true}),L=target.dimensions.lengthStuds;
   function state(modules){const placements=base.placements.concat(modules.flatMap(m=>m.added)),audit=verify(placements),placed=placements.map(C.place);if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('End skin seed failed exact audit');return {modules,placements,audit,placed,review:measure(placements),coverage:sample.samples(placed)};}
   let current=state(seed),baseline=current.review;for(let step=0;step<maxExtra;step++){let best=null;for(const side of [0,2]){const station=p=>side===0?Math.max(0,1-p[0]/(L*.4)):Math.max(0,1-(L-p[0])/(L*.4)),feedback=[0,0,0];feedback[side]=2;const eligible=pool(current,mode,new Set(),feedback,station).filter(q=>q.region===side&&q.m.expected.some(e=>/-end-(ladder|skin)-/.test(e.host))&&q.m.added.every(a=>legal(a.part))),quick=eligible.slice(0,18);for(const q of quick){stats.fullAudits++;const placements=current.placements.concat(q.m.added),audit=verify(placements);if(!audit.ok||!exact(audit.validation,q.m.expected))continue;const review=measure(placements),gain=review.zones[side].nearSurfacePercent-current.review.zones[side].nearSurfacePercent,delta=score(review)-score(current.review);if(delta<=.025||gain<0)continue;const value=delta+2*gain;if(!best||value>best.value)best={value,side,gain,delta,modules:current.modules.concat(q.m),placements,audit,placed:current.placed.concat(q.parts),review,coverage:merge(current.coverage,q.samples)};}}
    if(!best)break;stats.steps.push({side:best.side,nearSurfaceGain:round(best.gain),scoreGain:round(best.delta),module:best.modules.at(-1).id});current=best;
   }return {base,placements:current.placements,modules:current.modules,graph:dependencies(current.modules,base.placements),review:current.review,baseline,score:score(current.review),baselineScore:score(baseline),extraModules:current.modules.length-seed.length,search:stats};
 }
 // Refine the complete exterior, rather than restricting skin to end ladders.
 // All added panels and support members still have exact seated-pin routes, and every
 // candidate must pass the supplied full graph and registered reservations.
 const exteriorGrowthPolicy=Object.freeze({maxSteps:4,proposalsPerStep:1000,auditsPerStep:12,perRegion:4,maxAddedRecords:56});
 function growMountedExterior(target,pkg,base,seed,verify,canUse,maxExtra=exteriorGrowthPolicy.maxSteps,maxAdded=exteriorGrowthPolicy.maxAddedRecords){
   const p=exteriorGrowthPolicy;if(!Array.isArray(seed)||!seed.length||!Number.isInteger(maxExtra)||maxExtra<1||maxExtra>p.maxSteps||!Number.isInteger(maxAdded)||maxAdded<0||maxAdded>p.maxAddedRecords)throw Error('Invalid complete exterior growth budget.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   cachedShapeTemplates??=new Map([...templateCatalog(true,false,'skin'),...templateCatalog(true,true,'skin')]);
   cachedHandedTemplates??=new Map([...templateCatalog(true,false,'handed'),...templateCatalog(true,true,'handed')]);
   // Do not overwrite compatible straight-/offset-bore alternatives when
   // different mould families share the same real port delta.
   const catalog=new Map();
   for(const atlas of [cachedCadTemplates,cachedOffsetTemplates,cachedShapeTemplates,cachedHandedTemplates])for(const [k,list] of atlas)catalog.set(k,[...(catalog.get(k)??[]),...list]);
   const templates=catalog,legal=canUse,
     excluded=new Set(base.metricExcludedIds??[]),sample=sampler(target,pkg),mode=modes[0],measure=rows=>metric(target,rows.filter(x=>!excluded.has(x.id)&&!x.id.startsWith('wheel-stack-'))),
     stats={proposals:0,screenRejected:0,fullAudits:0,steps:[]},pool=proposer(target,sample,screening(target,pkg),stats,{prefix:(base.idPrefix??'body-')+'exterior-',maxProposals:p.proposalsPerStep,canUse:legal,templates,mixedTopology:true});
   const original=base.placements.concat(seed.flatMap(m=>m.added)),audit=verify(original),placed=original.map(C.place);
   if(!audit.ok||!exact(audit.validation,seed.flatMap(m=>m.expected)))throw Error('Whole exterior seed failed exact audit.');
   const L=target.dimensions.lengthStuds,goals=[0,1,2].map(i=>{const x=L*(i+.5)/3,s=target.sections.filter(s=>Number.isFinite(s.topStuds)&&s.samples>0).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];return [s.x,s.topStuds-1,Math.max(0,s.widthStuds/2-1)];});
   const distance=(v,g)=>Math.hypot(v[0]-g[0],v[1]-g[1],Math.abs(v[2])-g[2]);
   function reach(rows,validation){const used=new Set(validation.mates.map(m=>m.host+':'+m.port));const sites=rows.filter(p=>!excluded.has(p.id)).flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id)));return goals.map(g=>Math.min(1000,...sites.map(q=>distance(q.center,g))));}
   const baseline=measure(original);let current={modules:seed,placements:original,audit,placed,review:baseline,reach:reach(placed,audit.validation),coverage:sample.samples(placed.filter(x=>!excluded.has(x.id)))};
   for(let step=0;step<maxExtra;step++){
     const prior=current.review,remaining=maxAdded-(current.placements.length-original.length),feedback=prior.zones.map(z=>1-z.nearSurfacePercent/100),before=stats.proposals;
     if(remaining<3)break;
     const wanted=[0,1,2].sort((a,b)=>feedback[b]-feedback[a]||a-b)[0],goal=goals[wanted],bias=v=>Math.max(0,1-distance(v,goal)/L);
     const quick=pool(current,mode,new Set(),feedback,bias).filter(q=>q.m.added.length<=remaining&&q.m.added.every(a=>legal(a.part))),shortlist=[];
     // Interleave the three longitudinal regions in order of missing exterior
     // rather than allowing the easiest already-dense region to monopolise
     // every expensive graph audit.
     const order=[0,1,2].sort((a,b)=>feedback[b]-feedback[a]||a-b),groups=order.map(r=>quick.filter(q=>q.region===r).slice(0,p.perRegion));
     for(let i=0;i<p.perRegion;i++)for(const g of groups)if(g[i])shortlist.push(g[i]);
     for(const q of quick)if(shortlist.length<p.auditsPerStep&&!shortlist.includes(q))shortlist.push(q);
     let best=null,checked=0;
     for(const q of shortlist.slice(0,p.auditsPerStep)){
       stats.fullAudits++;checked++;
       const next=current.placements.concat(q.m.added),a=verify(next);if(!a.ok||!exact(a.validation,q.m.expected))continue;
       const review=measure(next),delta=score(review)-score(prior),gains=review.zones.map((z,i)=>z.nearSurfacePercent-prior.zones[i].nearSurfacePercent);
       if(delta<=.025||gains.some(x=>x<0)||review.outsideHullVoxels>prior.outsideHullVoxels)continue;
       const nextPlaced=current.placed.concat(q.parts),nextReach=reach(nextPlaced,a.validation),reachGain=current.reach[wanted]-nextReach[wanted];
       const value=delta+gains.reduce((sum,x,i)=>sum+x*feedback[i],0)/3+Math.max(0,reachGain)*2;
       if(!best||value>best.value)best={value,modules:current.modules.concat(q.m),placements:next,audit:a,placed:nextPlaced,reach:nextReach,reachGain,review,coverage:merge(current.coverage,q.samples),gains,delta,module:q.m.id,region:q.region};
     }
     if(!best)break;
     stats.steps.push({region:best.region,module:best.module,scoreGain:round(best.delta),targetRegion:wanted,reachGain:round(best.reachGain),regionalSurfaceGain:best.gains.map(round),proposals:stats.proposals-before,audits:checked});current=best;
   }
   return {base,placements:current.placements,modules:current.modules,graph:dependencies(current.modules,base.placements),review:current.review,baseline,score:score(current.review),baselineScore:score(baseline),extraModules:current.modules.length-seed.length,search:stats};
 }
 // v1.09 experimental repair proposals, independently reconstructed from the
 // mounted chassis and exact dependency graph. The supplied silhouette proxy
 // ranks alternatives only; it does not certify or select external CAD.
 const cadRevisionPolicy=Object.freeze({growthSteps:2,repairBranches:2,repairModules:2,maxExtraParts:28,maxExtraModules:2,shortlistPerRegion:3,fullAuditsPerStep:5,maxRounds:2,maxFeatureRounds:1,maxTopologyRounds:1,featureRepairBranches:4,featureAuditAlternatives:8});
 function reviseMounted(target,pkg,base,verify,source,advisor,roundIndex,canUse){
   const policy=cadRevisionPolicy,topology=roundIndex===policy.maxRounds+policy.maxFeatureRounds+1,featureMode=typeof advisor.objective==='function'&&typeof advisor.featureScore==='function',objective=v=>featureMode?advisor.objective(v):v.summary.weightedIoUPercent;
   if(!Number.isInteger(roundIndex)||roundIndex<1||roundIndex>policy.maxRounds+(featureMode?policy.maxFeatureRounds+policy.maxTopologyRounds:0)||featureMode!== (roundIndex>policy.maxRounds)||(topology&&typeof advisor.featureDecision!=='function')||!Array.isArray(advisor.guidance)||advisor.guidance.length!==3||advisor.guidance.some(v=>!Number.isFinite(v)||v<0||v>2)||!source.modules.length||source.modules.length>12)throw Error('Invalid mounted repair input.');
   const first=verifyMounted(target,base,source,verify);
   if(first.review.outsideHullVoxels!==0||!source.placements.every(p=>canUse(p.part)))throw Error('Invalid mapped repair parent.');
   cachedCadTemplates??=templateCatalog(true);if(topology)cachedOffsetTemplates??=templateCatalog(true,true);
   const sample=sampler(target,pkg),clear=screening(target,pkg),stats={proposals:0,screenRejected:0,fullAudits:0,proxyTrials:0,branches:[],...(topology?{topologies:{'offset-mirror':{attempted:0,cleared:0},carrier:{attempted:0,cleared:0}}}:{})},
     pool=proposer(target,sample,clear,stats,{prefix:'body-cad-r'+roundIndex+'-',canUse,templates:topology?cachedOffsetTemplates:cachedCadTemplates,topology,maxProposals:topology?carrierPolicy.maxProposalsPerStep:policy.maxProposalsPerStep}),
     partsLimit=source.placements.length+policy.maxExtraParts,moduleLimit=Math.min(12,source.modules.length+policy.maxExtraModules);
   function state(modules){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)],audit=verify(placements);
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('CAD revision failed exact mounted audit.');
     const placed=placements.map(C.place);
     return {modules,placements,audit,placed,coverage:sample.samples(placed),metric:metric(target,placements.filter(q=>!q.id.startsWith('wheel-stack-'))),visual:advisor.assess(placements)};
   }
   const initial=state(source.modules);
   if(!initial.visual.summary.valid)throw Error('Repair parent lacks valid registered view evidence.');
   function step(current,mode,avoid=new Set(),finalStep=false){
     if(current.modules.length>=moduleLimit)return null;
     const quick=pool(current,mode,avoid,advisor.guidance).filter(q=>current.placements.length+q.m.added.length<=partsLimit),
       chosen=new Set(quick.slice(0,4));
     for(let r=0;r<3;r++)for(const q of quick.filter(q=>q.region===r).slice(0,policy.shortlistPerRegion))chosen.add(q);
     if(topology)for(const kind of ['offset-mirror','carrier'])for(const q of quick.filter(q=>q.m.kind===kind).slice(0,carrierPolicy.shortlistPerFamily))chosen.add(q);
     const ranked=[...chosen].map(q=>{stats.proxyTrials++;const visual=advisor.addition(current.visual,q.m.added);return {q,visual};})
       .filter(x=>x.visual.summary.valid&&objective(x.visual)>objective(current.visual)+.02)
       .sort((a,b)=>(topology&&finalStep?Number(advisor.featureDecision(b.visual).ok)-Number(advisor.featureDecision(a.visual).ok):0)||objective(b.visual)-objective(a.visual)||(b.q.gain*(1+advisor.guidance[b.q.region]))-(a.q.gain*(1+advisor.guidance[a.q.region])));
     for(const {q,visual} of ranked.slice(0,featureMode?policy.featureAuditAlternatives:policy.fullAuditsPerStep)){
       stats.fullAudits++;const placements=[...current.placements,...q.m.added],audit=verify(placements),modules=[...current.modules,q.m];
       if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))continue;
       const next=state(modules);
       if(JSON.stringify(next.visual.summary)!==JSON.stringify(visual.summary)||(featureMode&&JSON.stringify(next.visual.features)!==JSON.stringify(visual.features)))continue;
       if(next.metric.outsideHullVoxels===0&&(!finalStep||finalGate(next)))return next;
     }
     return null;
   }
   const candidates=[],fingerprints=new Set();
   function finalGate(candidate){
     return candidate.modules.length>=source.modules.length-(featureMode?1:0)&&candidate.placements.length<=partsLimit&&candidate.modules.length<=moduleLimit&&optimisationHullGate(initial.metric,candidate.metric)&&round(candidate.visual.summary.weightedIoUPercent-initial.visual.summary.weightedIoUPercent)>.02&&(!featureMode||advisor.featureScore(candidate.visual)>advisor.featureScore(initial.visual)+.05);
   }
   function option(candidate,kind,removed){
     const proxyGain=round(candidate.visual.summary.weightedIoUPercent-initial.visual.summary.weightedIoUPercent),key=candidate.placements.map(signature).sort().join(';');
     const ok=finalGate(candidate)&&!fingerprints.has(key)&&(!topology||candidate.modules.some(m=>['carrier','offset-mirror'].includes(m.kind)&&!source.modules.some(s=>s.id===m.id)));
     stats.branches.push({kind,removed:[...removed],proxyGain,...(topology?{featureProxyDecision:advisor.featureDecision(candidate.visual)}:{}),...(featureMode?{featureProxyGain:round(advisor.featureScore(candidate.visual)-advisor.featureScore(initial.visual)),moduleCount:candidate.modules.length,hullBefore:score(initial.metric),hullAfter:score(candidate.metric),hullGate:optimisationHullGate(initial.metric,candidate.metric)}:{}),proposed:ok});
     if(!ok)return;
     const checked=verifyMounted(target,base,{placements:candidate.placements,modules:candidate.modules},verify);
     fingerprints.add(key);
     candidates.push({kind,removedModules:[...removed],replacementModules:candidate.modules.filter(m=>!source.modules.some(s=>s.id===m.id)).map(m=>m.id),placements:checked.placements,modules:candidate.modules,hullScore:score(checked.review),predictedIoUPercent:candidate.visual.summary.weightedIoUPercent,...(featureMode?{predictedFeatureIoUPercent:advisor.featureScore(candidate.visual)}:{}),physicalFitCertified:false});
   }
   let growth=initial;
   for(let i=0;i<policy.growthSteps;i++){const next=step(growth,modes[(roundIndex+i)%2]);if(!next)break;growth=next;}
   if(growth!==initial)option(growth,'growth',[]);
   // Remove complete branches, including all children. Use actual parent's
   // residual mask to estimate which removal loses least projected coverage.
   const graph=dependencies(initial.modules,base.placements),branches=[];
   for(const m of initial.modules){
     const remove=new Set([m.id]);for(const d of graph)if(d.dependsOn.some(x=>remove.has(x)))remove.add(d.id);
     if(remove.size>policy.repairModules)continue;
     const retained=state(initial.modules.filter(q=>!remove.has(q.id)));
     if(!retained.visual.summary.valid)continue;
     branches.push({remove,retained,loss:(objective(initial.visual)-objective(retained.visual))/remove.size});
   }
   branches.sort((a,b)=>a.loss-b.loss||b.remove.size-a.remove.size||[...a.remove][0].localeCompare([...b.remove][0]));
   for(const {remove,retained} of branches.slice(0,featureMode?policy.featureRepairBranches:policy.repairBranches)){
     const avoid=new Set(initial.modules.filter(m=>remove.has(m.id)).map(m=>m.added.map(signature).sort().join(';')));
     let trial=retained;
     // Replace removed modules and optionally grow by one more in the
     // underserved region; the previous design remains an independent choice.
     for(let i=0;i<remove.size+1;i++){const next=step(trial,modes[(roundIndex+i+1)%2],avoid,featureMode&&(trial.modules.length+1>=moduleLimit||i===remove.size));if(!next)break;trial=next;}
     option(trial,'branch-rebuild',remove);
   }
   return {candidates:featureMode?candidates.sort((a,b)=>b.predictedFeatureIoUPercent-a.predictedFeatureIoUPercent||b.predictedIoUPercent-a.predictedIoUPercent).slice(0,3):candidates,stats,policy,physicalFitCertified:false};
 }
 // v1.12: support-first co-design. Source-derived desired points are
 // hypotheses on the visual hull; a measured nearby compatible pair is a
 // mounting opportunity, not a collision-approved panel or physical joint.
 const skeletonPolicy=Object.freeze({maxStations:15,nearStuds:3,remoteStuds:12,supportSteps:4,retainedSupportSteps:3,maxModules:12,maxExtraParts:28,proposalsPerStep:560,shortlist:12,auditsPerStep:6,maxDesigns:3});
 function panelTemplates(templates,canUse){return new Map([...templates].map(([k,list])=>[k,list.filter(t=>canUse(t.part)&&['panel','curved-panel'].includes(t.kind))]).filter(([,list])=>list.length));}
 function supportStations(demand,pkg){
   if(demand?.schema!=='technic-support-demand-v1'||!Array.isArray(demand.stations)||demand.stations.length>skeletonPolicy.maxStations||new Set(demand.stations.map(q=>q.id)).size!==demand.stations.length||demand.stations.some(q=>typeof q.id!=='string'||!Array.isArray(q.position)||q.position.length!==3||!q.position.every(Number.isFinite)||q.position[2]<=0))throw Error('Invalid support station request.');
   const block=p=>{const cell={box:{min:p.map(n=>n-.2),max:p.map(n=>n+.2)}};
     return pkg.wheelReservations.some(w=>C.cellOverlap(cell,w))?'wheel-reservation':pkg.zones.some(z=>z.status==='reserved'&&C.cellOverlap(cell,{box:z.box}))?'reserved-bay':null;};
   return demand.stations.map(q=>({...q,blocked:block(q.position)||block(reflect(q.position))}));
 }
 function panelFrontier(placed,validation,templates){
   const used=new Set(validation.mates.map(m=>m.host+':'+m.port)),ports=placed.flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id))),lookup=new Map(ports.map(q=>[portKey(q.center,q.axis),q])),
     keys=[...templates.keys()].map(k=>{const [axis,delta]=k.split('|');return {axis:+axis,delta:delta.split(',').map(Number)};}),sites=[],seen=new Set();
   for(const a of ports.filter(q=>q.center[2]>0)){
     const j=axisOf(a.axis),ma=lookup.get(portKey(reflect(a.center),a.axis));if(!ma)continue;
     for(const k of keys.filter(k=>k.axis===j)){
       const b=lookup.get(portKey(add(a.center,k.delta),a.axis)),mb=b&&lookup.get(portKey(reflect(b.center),b.axis));
       if(!b||b.center[2]<=0||!mb||new Set([a.id,b.id,ma.id,mb.id]).size!==4)continue;
       for(const sign of j===2?[1]:[1,-1]){
         const point=add(mul(add(a.center,b.center),.5),mul(AXES[j],sign)),key=point.join(',');
         if(!seen.has(key)){seen.add(key);sites.push({point,hosts:[a.id,b.id,ma.id,mb.id]});}
       }
     }
   }
   return sites;
 }
 function nominalPanelSites(raw,canUse=()=>true){
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const placed=raw.map(C.place),validation=C.validateAssembly(raw);
   if(validation.issues.some(q=>q.code!=='DISCONNECTED'))throw Error('Invalid nominal support fixture.');
   return panelFrontier(placed,validation,panelTemplates(new Map([...cachedCadTemplates,...cachedOffsetTemplates]),canUse));
 }
 function supportReach(stations,sites){
   const measured=stations.map(q=>{
     if(q.blocked)return {id:q.id,feature:q.feature,position:q.position,status:'blocked',reason:q.blocked,distanceStuds:null};
     let best=null,d=Infinity;for(const s of sites){const n=Math.hypot(...sub(s.point,q.position));if(n<d){d=n;best=s;}}
     return {id:q.id,feature:q.feature,position:q.position,status:d<=skeletonPolicy.nearStuds?'near-compatible-pair':'unreached',distanceStuds:best?round(d):null,nearestHosts:best?.hosts??[],nearestPoint:best?.point??null};
   }),eligible=measured.filter(q=>q.status!=='blocked'),near=eligible.filter(q=>q.status==='near-compatible-pair').length,
     score=eligible.length?round(100*eligible.reduce((sum,q)=>sum+(q.distanceStuds===null?0:Math.max(0,1-q.distanceStuds/skeletonPolicy.remoteStuds)),0)/eligible.length):null;
   // Greedy lower bound on mutually distinct nearby anchor allocations.
   // Two demand stations may be near the same pair, but cannot both consume
   // those four bores. This count is still not a panel-fit certificate.
   const choices=[];for(const q of eligible)for(const s of sites){const d=Math.hypot(...sub(s.point,q.position));if(d<=skeletonPolicy.nearStuds)choices.push({stationId:q.id,hosts:s.hosts,point:s.point,distanceStuds:round(d)});}
   choices.sort((a,b)=>a.distanceStuds-b.distanceStuds||a.stationId.localeCompare(b.stationId)||a.point.join(',').localeCompare(b.point.join(',')));
   const taken=new Set(),used=new Set(),allocations=[];for(const a of choices){if(taken.has(a.stationId)||a.hosts.some(h=>used.has(h)))continue;allocations.push(a);taken.add(a.stationId);a.hosts.forEach(h=>used.add(h));}
   return {score,stationCount:measured.length,eligible:eligible.length,near,unreached:eligible.length-near,blocked:measured.length-eligible,compatiblePairLocations:sites.length,allocatedNearby:allocations.length,allocations,stations:measured,physicalFitCertified:false};
 }
 function planMounted(target,pkg,base,verify,source,advisor,canUse){
   if(typeof advisor.supportDemand!=='function'||typeof advisor.featureScore!=='function'||!source.modules.length)throw Error('Measured support demand required.');
   const first=verifyMounted(target,base,source,verify);if(first.review.outsideHullVoxels!==0||!source.placements.every(p=>canUse(p.part)))throw Error('Invalid support planner parent.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),panels=panelTemplates(templates,canUse),demand=advisor.supportDemand(target),stations=supportStations(demand,pkg),sample=sampler(target,pkg),clear=screening(target,pkg),
     reach=(placed,validation)=>supportReach(stations,panelFrontier(placed,validation,panels)),supportIds=new Set(I.find('body-support').concat(I.find('cad-body-support')).filter(e=>['beam','frame','connector'].includes(e.kind)).map(e=>e.id)),panelIds=new Set([...panels.values()].flat().map(t=>t.part)),
     supportKind=m=>m.added.every(p=>p.part==='2780'||supportIds.has(p.part)),partsLimit=source.placements.length+skeletonPolicy.maxExtraParts,
     stats={schema:'technic-support-skeleton-plan-v1',demand,attempts:[],physicalFitCertified:false};
   function state(modules,wantReach=true){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)],audit=verify(placements),placed=placements.map(C.place);
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('Support plan state failed exact mounted audit.');
     return {modules,placements,audit,placed,coverage:sample.samples(placed),visual:advisor.assess(placements),...(wantReach?{reach:reach(placed,audit.validation)}:{})};
   }
   const initial=state(source.modules),bare=state([]),candidates=[],seen=new Set(),sourceIds=new Set(source.modules.map(m=>m.id));
   stats.bare=bare.reach;stats.incumbent=initial.reach;
   if(!bare.reach.eligible)return {candidates,stats,policy:skeletonPolicy,physicalFitCertified:false};
   const graph=dependencies(source.modules,base.placements),retained=new Set();
   for(const m of source.modules)if(supportKind(m)&&graph.find(d=>d.id===m.id).dependsOn.every(id=>retained.has(id)))retained.add(m.id);
   // Two independent support skeletons: fresh chassis and a reusable
   // support-only dependency closure. No panel survives into either phase.
   for(const variant of ['fresh','retained','retained-balanced']){
     let current=variant==='fresh'?bare:state(source.modules.filter(m=>retained.has(m.id)));
     if(variant!=='fresh'&&!current.modules.length)continue;
     const start=current,run={variant,start:current.reach,supportSteps:[],panelSteps:[],supportSearch:{proposals:0,screenRejected:0},panelSearch:{proposals:0,screenRejected:0},audits:0};
     const legal=ids=>id=>canUse(id)&&(id==='2780'||ids.has(id)),supportPool=proposer(target,sample,clear,run.supportSearch,{prefix:'body-skeleton-'+variant+'-',maxProposals:skeletonPolicy.proposalsPerStep,canUse:legal(supportIds),templates,mixedTopology:true}),
       panelPool=proposer(target,sample,clear,run.panelSearch,{prefix:'body-skin-'+variant+'-',maxProposals:skeletonPolicy.proposalsPerStep,canUse:legal(panelIds),templates:panels,mixedTopology:true,panelOnly:true});
     const mode=modes[variant==='fresh'?0:1],hasRoom=q=>current.placements.length+q.m.added.length<=partsLimit,
       bias=p=>Math.max(0,...current.reach.stations.filter(q=>q.status!=='blocked').map(q=>Math.max(0,1-Math.hypot(...sub(p.map((v,i)=>i===2?Math.abs(v):v),q.position))/skeletonPolicy.remoteStuds)*(q.status==='unreached'?2:1)));
     function shortlist(pool,guided=true){const quick=pool(current,mode,new Set(),advisor.guidance,guided?bias:null).filter(hasRoom),chosen=new Set(quick.slice(0,6));
       for(let r=0;r<3;r++)for(const q of quick.filter(q=>q.region===r).sort((a,b)=>b.gain-a.gain).slice(0,2))chosen.add(q);
       return [...chosen].slice(0,skeletonPolicy.shortlist);}
     for(let i=0;i<(variant==='fresh'?skeletonPolicy.supportSteps:skeletonPolicy.retainedSupportSteps)&&current.modules.length<skeletonPolicy.maxModules-2;i++){
       const ranked=shortlist(supportPool).map(q=>{
         // Advisory use of the precisely screened contact list; the full
         // independent audit below must reconstruct the same free sites.
         const mates=[...current.audit.validation.mates,...q.m.expected.flatMap(e=>[{host:e.host,port:e.hostPort},{host:e.component,port:e.componentPort}])],pred=reach([...current.placed,...q.parts],{mates});
         return {q,pred};
       }).filter(x=>x.pred.score>current.reach.score+.01).sort((a,b)=>b.pred.score-a.pred.score||b.pred.near-a.pred.near||b.q.gain-a.q.gain);
       let next=null;
       for(const {q,pred} of ranked.slice(0,skeletonPolicy.auditsPerStep)){
         run.audits++;const placed=[...current.placed,...q.parts],placements=[...current.placements,...q.m.added],audit=verify(placements),modules=[...current.modules,q.m];
         if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))continue;
         const actual=reach(placed,audit.validation);if(JSON.stringify(actual)!==JSON.stringify(pred)||!supportKind(q.m))continue;
         next={modules,placements,audit,placed,coverage:merge(current.coverage,q.samples),visual:advisor.assess(placements),reach:actual};break;
       }
       if(!next)break;
       run.supportSteps.push({module:next.modules.at(-1).id,kind:next.modules.at(-1).kind,parts:next.placements.length-current.placements.length,before:current.reach.score,after:next.reach.score,near:next.reach.near,allocatedNearby:next.reach.allocatedNearby});current=next;
     }
     run.skeleton=current.reach;run.skeletonModules=current.modules.map(m=>m.id);
     if(!run.supportSteps.length){run.reason='No independently audited attachment-reach improvement.';stats.attempts.push(run);continue;}
     // Freeze the support graph; only genuine skin modules may be placed
     // now. No need to show silhouette gain while engineering the skeleton.
     // An extra panel completion competes from the retained-support study,
     // putting additional weight on previously covered views and regions.
     // These are search penalties, NOT relaxed independent acceptance gates.
     const panelObjective=v=>{
       if(variant!=='retained-balanced')return advisor.objective(v);
       const losses=initial.visual.summary.views.filter(q=>q.weight&&Number.isFinite(q.iouPercent)).map(q=>Math.max(0,q.iouPercent-(v.summary.views.find(x=>x.id===q.id)?.iouPercent??0))),
         local=initial.visual.features.regions.filter(q=>Number.isFinite(q.iouPercent)).map(q=>Math.max(0,q.iouPercent-(v.features.regions.find(x=>x.id===q.id)?.iouPercent??0))),
         mean=a=>a.reduce((n,v)=>n+v,0)/Math.max(1,a.length);
       return v.summary.weightedIoUPercent+.45*(advisor.featureScore(v)??0)-1.6*mean(losses)-.8*Math.max(0,...losses)-.5*mean(local);
     };
     for(let i=current.modules.length;i<skeletonPolicy.maxModules;i++){
       const ranked=shortlist(panelPool,variant!=='retained-balanced'||i%2===0).map(q=>({q,visual:advisor.addition(current.visual,q.m.added)})).filter(x=>x.visual.summary.valid&&panelObjective(x.visual)>panelObjective(current.visual)+.02).sort((a,b)=>panelObjective(b.visual)-panelObjective(a.visual)||b.q.gain-a.q.gain);
       let next=null;
       for(const {q,visual} of ranked.slice(0,skeletonPolicy.auditsPerStep)){
         run.audits++;const placements=[...current.placements,...q.m.added],audit=verify(placements),modules=[...current.modules,q.m],placed=[...current.placed,...q.parts];
         if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected))||q.m.added.some(p=>p.part!=='2780'&&!panelIds.has(p.part)))continue;
         const exactVisual=advisor.assess(placements);if(JSON.stringify(exactVisual.summary)!==JSON.stringify(visual.summary)||JSON.stringify(exactVisual.features)!==JSON.stringify(visual.features))continue;
         next={modules,placements,audit,placed,coverage:merge(current.coverage,q.samples),visual:exactVisual,reach:reach(placed,audit.validation)};break;
       }
       if(!next)break;
       run.panelSteps.push({module:next.modules.at(-1).id,partId:next.modules.at(-1).partId,parts:next.placements.length-current.placements.length,score:next.visual.summary.weightedIoUPercent});current=next;
     }
     run.after=current.reach;run.predictedIoUPercent=current.visual.summary.weightedIoUPercent;run.predictedFeatureIoUPercent=advisor.featureScore(current.visual);
     const fingerprint=current.placements.map(signature).sort().join(';');
     if(!run.panelSteps.length||seen.has(fingerprint)){run.reason='No distinct panel-fitted support graph.';stats.attempts.push(run);continue;}
     const checked=verifyMounted(target,base,current,verify);if(checked.review.outsideHullVoxels!==0)throw Error('Support skeleton escaped the hull.');
     seen.add(fingerprint);stats.attempts.push(run);
     candidates.push({kind:'support-first-'+variant,removedModules:source.modules.filter(m=>!current.modules.some(n=>n.id===m.id)).map(m=>m.id),replacementModules:current.modules.filter(m=>!sourceIds.has(m.id)).map(m=>m.id),placements:checked.placements,modules:current.modules,hullScore:score(checked.review),predictedIoUPercent:run.predictedIoUPercent,predictedFeatureIoUPercent:run.predictedFeatureIoUPercent,physicalFitCertified:false});
   }
   return {candidates,stats,policy:skeletonPolicy,physicalFitCertified:false};
 }
 // Competing skin designs: hard acceptance remains in the independent CAD
 // verifier. These deficits only rank bounded nominal-delta search states.
 const panelSearchPolicy=Object.freeze({width:3,steps:6,repairBranches:2,repairSteps:2,proposalsPerStep:300,shortlist:12,auditLimit:5,maxModules:12,maxExtraParts:28,maxDesigns:3,trustedLoss:.35,obliqueLoss:.75,focusLoss:1.5,otherLoss:2.5});
 function panelDeficits(parent,visual){
   const p=panelSearchPolicy,a=parent.summary,b=visual.summary,f=parent.featureSummary,g=visual.features,ids=(parent.focus||[]).map(x=>x.id),losses=[];
   const known=n=>Number.isFinite(n)&&n>=0&&n<=100;
   if(!a?.valid||!b?.valid||!f||!g||f.specHash!==g.specHash||!ids.length||!known(a.weightedIoUPercent)||!known(b.weightedIoUPercent))return {valid:false};
   function measure(id,old,next,limit){if(!known(old)||!known(next))return false;losses.push({id,excess:round(Math.max(0,old-next-limit))});return true;}
   for(const v of a.views.filter(x=>x.weight)){
     const w=b.views.find(x=>x.id===v.id);
     if(!w||w.weight!==v.weight||!measure('view:'+v.id,v.iouPercent,w.iouPercent,v.weight===1?p.trustedLoss:p.obliqueLoss)||(v.weight===1&&!measure('raw:'+v.id,v.rawIoUPercent,w.rawIoUPercent,p.trustedLoss)))return {valid:false};
   }
   const focusGain=[];
   for(const r of f.regions.filter(x=>x.status==='measured-outline-region')){
     const s=g.regions.find(x=>x.id===r.id),focused=ids.includes(r.id);
     if(s?.status!=='measured-outline-region'||!measure('feature:'+r.id,r.iouPercent,s.iouPercent,focused?p.focusLoss:p.otherLoss))return {valid:false};
     if(focused)focusGain.push(s.iouPercent-r.iouPercent);
   }
   if(focusGain.length!==ids.length||!losses.length)return {valid:false};
   return {valid:true,worst:round(Math.max(...losses.map(x=>x.excess))),total:round(losses.reduce((n,x)=>n+x.excess,0)),violations:losses.filter(x=>x.excess>0),globalGain:round(b.weightedIoUPercent-a.weightedIoUPercent),focusGain:round(focusGain.reduce((n,x)=>n+x,0)/focusGain.length)};
 }
 // Source-shape search ranks two independent renderings: library triangle
 // union and nominal geometry. It never treats the source prediction as CAD
 // acceptance. Include the global/orthogonal and focused gain gates in both.
 function dualPanelDeficits(parent,visual){
   const a=panelDeficits(parent,visual),b=panelDeficits({summary:parent.nominalSummary,featureSummary:parent.nominalFeatureSummary,focus:parent.focus},{summary:visual.nominalSummary,features:visual.nominalFeatures});
   if(!a.valid||!b.valid||![parent.summary.orthogonalMeanIoUPercent,parent.nominalSummary.orthogonalMeanIoUPercent,visual.summary.orthogonalMeanIoUPercent,visual.nominalSummary.orthogonalMeanIoUPercent].every(Number.isFinite))return {valid:false};
   const violations=[...a.violations.map(v=>({...v,id:'source:'+v.id})),...b.violations.map(v=>({...v,id:'nominal:'+v.id}))];
   for(const [id,d,old,next] of [['source',a,parent.summary,visual.summary],['nominal',b,parent.nominalSummary,visual.nominalSummary]]){
     for(const [key,excess] of [['global',-d.globalGain],['orthogonal',old.orthogonalMeanIoUPercent-next.orthogonalMeanIoUPercent],['focus-gain',.25-d.focusGain]])if(excess>1e-6)violations.push({id:id+':'+key,excess:round(excess)});
   }
   return {valid:true,worst:round(Math.max(0,...violations.map(x=>x.excess))),total:round(violations.reduce((n,x)=>n+x.excess,0)),violations,globalGain:a.globalGain,focusGain:a.focusGain,nominalGlobalGain:b.globalGain,nominalFocusGain:b.focusGain,gateReady:violations.length===0};
 }
 function selectPanelFrontier(rows,width=panelSearchPolicy.width){
   const d=r=>r.deficit,stable=(a,b)=>a.key.localeCompare(b.key),safe=(a,b)=>d(a).worst-d(b).worst||d(a).total-d(b).total||d(b).focusGain-d(a).focusGain||d(b).globalGain-d(a).globalGain||stable(a,b),
     global=(a,b)=>d(b).globalGain-d(a).globalGain||safe(a,b),local=(a,b)=>d(b).focusGain-d(a).focusGain||safe(a,b),valid=rows.filter(r=>r.deficit?.valid),chosen=[],seen=new Set();
   for(const rank of [safe,global,local])for(const row of valid.slice().sort(rank)){if(seen.has(row.key))continue;seen.add(row.key);chosen.push(row);break;}
   for(const row of valid.slice().sort(safe)){if(chosen.length>=width)break;if(!seen.has(row.key)){seen.add(row.key);chosen.push(row);}}
   return chosen.slice(0,width);
 }
 function searchMountedPanels(target,pkg,base,verify,source,seed,prefixIds,parentAdvisor,seedAdvisor,canUse){
   const sourceMode=seedAdvisor.geometryMode==='source-triangle-union-v1';
   if(sourceMode&&(parentAdvisor.geometryMode!==seedAdvisor.geometryMode||parentAdvisor.referenceHash!==seedAdvisor.referenceHash||JSON.stringify(parentAdvisor.focus)!==JSON.stringify(seedAdvisor.focus)))throw Error('Source guides must share the incumbent focus and fixed reference.');
   const p=sourceMode?Object.freeze({...panelSearchPolicy,shortlist:20}):panelSearchPolicy,deficitOf=visual=>sourceMode?dualPanelDeficits(parentAdvisor,visual):panelDeficits(parentAdvisor,visual),modulePrefix=sourceMode?'body-source-frontier-':'body-panel-frontier-',stats={schema:sourceMode?'technic-source-panel-frontier-v1':'technic-panel-frontier-v1',prefixIds,proposals:0,screenRejected:0,fullAudits:0,proxyTrials:0,frontiers:[],repairs:[],physicalFitCertified:false},candidates=[];
   for(const d of [source,seed])if(verifyMounted(target,base,d,verify).review.outsideHullVoxels!==0||!d.placements.every(q=>canUse(q.part)))throw Error('Unmapped or outside-hull panel search input.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const panels=panelTemplates(new Map([...cachedCadTemplates,...cachedOffsetTemplates]),canUse),panelIds=new Set([...panels.values()].flat().map(t=>t.part)),skin=m=>m.added.some(q=>panelIds.has(q.part))&&m.added.every(q=>q.part==='2780'||panelIds.has(q.part)),
     prefix=seed.modules.slice(0,prefixIds.length),suffix=seed.modules.slice(prefixIds.length);
   if(!prefix.length||!suffix.length||JSON.stringify(prefix.map(m=>m.id))!==JSON.stringify(prefixIds)||prefix.some(m=>m.added.some(q=>panelIds.has(q.part)))||!suffix.every(skin))throw Error('Invalid frozen support and mapped skin split.');
   const sample=sampler(target,pkg),clear=screening(target,pkg),legal=id=>canUse(id)&&(id==='2780'||panelIds.has(id)),partsLimit=source.placements.length+p.maxExtraParts,
     pool=proposer(target,sample,clear,stats,{prefix:modulePrefix,maxProposals:p.proposalsPerStep,canUse:legal,templates:panels,mixedTopology:true,panelOnly:true}),fingerprint=placements=>placements.map(signature).sort().join(';');
   function state(modules,kind){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)],audit=verify(placements),placed=placements.map(C.place);
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('Panel frontier state failed exact audit.');
     const visual=seedAdvisor.assess(placements);
     return {modules,placements,audit,placed,coverage:sample.samples(placed),visual,deficit:deficitOf(visual),key:fingerprint(placements),kind};
   }
   const seedState=state(seed.modules,'panel-branch-repair'),originalKey=fingerprint(source.placements),found=[];
   function advance(initial,steps,kind,avoid=new Set()){
     let beam=initial;
     for(let depth=0;depth<steps&&beam.length;depth++){
       const children=[];
       for(const current of beam){
         if(current.modules.length>=p.maxModules)continue;
         const quick=pool(current,modes[depth%2],avoid,parentAdvisor.guidance).filter(q=>current.placements.length+q.m.added.length<=partsLimit&&skin(q.m)),chosen=new Set(quick.slice(0,sourceMode?8:6));
         for(let r=0;r<3;r++)for(const q of quick.filter(q=>q.region===r).slice(0,sourceMode?4:2))chosen.add(q);
         const trial=[...chosen].slice(0,p.shortlist).map(q=>{stats.proxyTrials++;const visual=seedAdvisor.addition(current.visual,q.m.added);return {q,visual,deficit:deficitOf(visual),key:fingerprint([...current.placements,...q.m.added])};});
         for(const t of selectPanelFrontier(trial,p.auditLimit)){
           stats.fullAudits++;const placements=[...current.placements,...t.q.m.added],modules=[...current.modules,t.q.m],audit=verify(placements);
           if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))continue;
           const next=state(modules,kind);
           if(JSON.stringify(next.visual.summary)!==JSON.stringify(t.visual.summary)||JSON.stringify(next.visual.features)!==JSON.stringify(t.visual.features)||(sourceMode&&(JSON.stringify(next.visual.nominalSummary)!==JSON.stringify(t.visual.nominalSummary)||JSON.stringify(next.visual.nominalFeatures)!==JSON.stringify(t.visual.nominalFeatures))))continue;
           if(metric(target,placements.filter(q=>!q.id.startsWith('wheel-stack-'))).outsideHullVoxels===0)children.push(next);
         }
       }
       beam=selectPanelFrontier(children,p.width);
       stats.frontiers.push({kind,depth:depth+1,generated:children.length,survivors:beam.map(x=>({modules:x.modules.map(m=>m.id),parts:x.placements.length,deficit:x.deficit}))});
       found.push(...beam.filter(x=>x.modules.length>=prefix.length+Math.max(1,suffix.length-2)));
     }
   }
   advance([state(prefix,'panel-beam')],Math.min(p.steps,p.maxModules-prefix.length),'panel-beam');
   const graph=dependencies(seed.modules,base.placements),branches=[];
   for(const m of suffix){
     const remove=new Set([m.id]);for(const d of graph)if(d.dependsOn.some(x=>remove.has(x)))remove.add(d.id);
     if(remove.size>2||prefix.some(x=>remove.has(x.id)))continue;
     const retained=state(seed.modules.filter(q=>!remove.has(q.id)),'panel-branch-repair');
     branches.push({...retained,remove});
   }
   for(const branch of selectPanelFrontier(branches,p.repairBranches)){
     stats.repairs.push({removed:[...branch.remove],start:branch.deficit});
     advance([branch],p.repairSteps,'panel-branch-repair',new Set(seed.modules.filter(m=>branch.remove.has(m.id)).map(m=>m.added.map(signature).sort().join(';'))));
   }
   let viable=found.filter(x=>x.key!==originalKey&&x.key!==seedState.key&&x.modules.some(m=>m.id.startsWith(modulePrefix)));
   if(sourceMode){
     // Do not consume independent CAD render slots on known hull regressions.
     // This is only an early exact nominal hull gate, not a geometry proof.
     const hull=placements=>score(metric(target,placements.filter(q=>!q.id.startsWith('wheel-stack-')))),minimum=hull(source.placements),n=viable.length;
     viable=viable.filter(x=>hull(x.placements)+1e-7>=minimum);stats.hullFiltered=n-viable.length;stats.minimumHullScore=minimum;
   }
   for(const x of selectPanelFrontier(viable,p.maxDesigns)){
     const checked=verifyMounted(target,base,x,verify);
     if(JSON.stringify(x.modules.slice(0,prefix.length))!==JSON.stringify(prefix)||checked.review.outsideHullVoxels!==0)throw Error('Frozen support changed.');
     candidates.push({kind:x.kind,removedModules:source.modules.filter(m=>!x.modules.some(n=>n.id===m.id)).map(m=>m.id),replacementModules:x.modules.filter(m=>!source.modules.some(n=>n.id===m.id)).map(m=>m.id),placements:checked.placements,modules:x.modules,hullScore:score(checked.review),predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:seedAdvisor.featureScore(x.visual),deficit:x.deficit,physicalFitCertified:false});
   }
   if(sourceMode)stats.sourceRasterCache=seedAdvisor.cacheStats();
   return {candidates,stats,policy:p,physicalFitCertified:false};
 }
 // v1.15: local residual-driven dependency repair. The exact chassis and
 // every module outside the selected descendant closure are immutable.
 const localCorrectionPolicy=Object.freeze({maxBranches:3,maxRemoved:4,supportSteps:2,panelSteps:3,maxModules:13,maxExtraParts:28,proposalsPerStep:420,shortlist:16,auditLimit:6,maxDesigns:3,radius:8,minimumLocalGain:.05});
 function descendantClosure(graph,root){
   if(!graph.some(q=>q.id===root))throw Error('Unknown dependency root.');
   const removed=new Set([root]);for(const row of graph)if(row.dependsOn.some(id=>removed.has(id)))removed.add(row.id);
   return [...removed];
 }
 function repairMountedLocal(target,pkg,base,verify,source,seed,parentAdvisor,seedAdvisor,canUse){
   const p=localCorrectionPolicy,stats={schema:'technic-local-support-repair-v1',proposals:0,screenRejected:0,fullAudits:0,sourceTrials:0,branches:[],physicalFitCertified:false},candidates=[];
   if(parentAdvisor.geometryMode!=='source-triangle-union-v1'||seedAdvisor.geometryMode!==parentAdvisor.geometryMode||seedAdvisor.referenceHash!==parentAdvisor.referenceHash||JSON.stringify(parentAdvisor.focus)!==JSON.stringify(seedAdvisor.focus)||typeof seedAdvisor.localDemand!=='function')throw Error('Local repair requires fixed common source guidance.');
   for(const d of [source,seed])if(verifyMounted(target,base,d,verify).review.outsideHullVoxels!==0||!d.placements.every(q=>canUse(q.part)))throw Error('Unmapped or outside-hull local repair input.');
   const parentVisual=parentAdvisor.assess(source.placements),seedVisual=seedAdvisor.assess(seed.placements),local=seedAdvisor.localDemand(target,parentVisual,seedVisual),stations=supportStations(local.report,pkg);
   stats.demand=local.report;stats.blocked=stations.filter(s=>s.blocked);
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),panels=panelTemplates(templates,canUse),panelIds=new Set([...panels.values()].flat().map(t=>t.part)),supportIds=new Set(I.find('body-support').concat(I.find('cad-body-support')).filter(e=>['beam','frame','connector'].includes(e.kind)).map(e=>e.id)),
    isSupport=m=>m.added.every(q=>q.part==='2780'||supportIds.has(q.part))&&m.added.some(q=>supportIds.has(q.part)),isSkin=m=>m.added.every(q=>q.part==='2780'||panelIds.has(q.part))&&m.added.some(q=>panelIds.has(q.part)),
    sample=sampler(target,pkg),clear=screening(target,pkg),legal=ids=>id=>canUse(id)&&(id==='2780'||ids.has(id)),partsLimit=source.placements.length+p.maxExtraParts,
    key=placements=>placements.map(signature).sort().join(';'),originalKey=key(source.placements),seedKey=key(seed.placements),
    hull=placements=>score(metric(target,placements.filter(q=>!q.id.startsWith('wheel-stack-')))),minimumHull=hull(source.placements),
    graph=dependencies(seed.modules,base.placements),seen=new Set(),rows=[];
   const supportPool=proposer(target,sample,clear,stats,{prefix:'body-local-support-',maxProposals:p.proposalsPerStep,canUse:legal(supportIds),templates,mixedTopology:true}),skinPool=proposer(target,sample,clear,stats,{prefix:'body-local-skin-',maxProposals:p.proposalsPerStep,canUse:legal(panelIds),templates:panels,mixedTopology:true,panelOnly:true});
   function state(modules,measure){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)],audit=verify(placements),placed=placements.map(C.place);
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))throw Error('Local repair state failed exact audit.');
     const visual=seedAdvisor.assess(placements);
     return {modules,placements,audit,placed,coverage:sample.samples(placed),visual,local:measure(visual),deficit:dualPanelDeficits(parentAdvisor,visual)};
   }
   const available=stations.filter(s=>!s.blocked),regions=[0,1,2].map(region=>{
     const subset=available.filter(s=>s.region===region);return {region,stations:subset,strength:subset.reduce((n,s)=>n+s.strength,0)};
   }).filter(r=>r.stations.length).sort((a,b)=>b.strength-a.strength||a.region-b.region);
   const distance=(point,subset)=>Math.min(...subset.map(s=>Math.hypot(...sub(point.map((v,i)=>i===2?Math.abs(v):v),s.position))));
   for(const region of regions.slice(0,p.maxBranches)){
     const selected=region.stations,measure=local.window(selected.map(s=>s.id)),baseline=measure(seedVisual),reach=(placed,validation)=>supportReach(selected,panelFrontier(placed,validation,panels)),
       bias=point=>Math.max(0,1-distance(point,selected)/p.radius),ranked=[];
     for(const m of seed.modules){
       const removed=descendantClosure(graph,m.id),dist=Math.min(...m.added.map(q=>distance(q.position,selected)));
       if(removed.length>p.maxRemoved||dist>p.radius||seed.modules.length-removed.length>p.maxModules-2)continue;
       ranked.push({root:m.id,removed,dist,rootSupport:isSupport(m)});
     }
     ranked.sort((a,b)=>a.dist-b.dist||Number(b.rootSupport)-Number(a.rootSupport)||a.removed.length-b.removed.length||a.root.localeCompare(b.root));
     // Prefer an actual support-root repair if a similarly local bounded
     // closure exists; otherwise replace a nearby skin branch with a new
     // genuine support and skin. Never remove a dependency without children.
     const nearest=ranked[0],chosen=ranked.find(r=>r.rootSupport&&r.dist<=(nearest?.dist??Infinity)+2)??nearest;
     const removed=new Set(chosen?.removed??[]),retained=seed.modules.filter(m=>!removed.has(m.id)),record={region:region.region,stations:selected.map(s=>s.id),root:chosen?.root??null,removed:[...removed],retained:retained.map(m=>m.id),baseline,supportSteps:[],panelSteps:[]};
     stats.branches.push(record);
     if(!chosen&&retained.length>p.maxModules-2){record.reason='No bounded local dependency closure or free module budget.';continue;}
     if(!Number.isFinite(baseline.source)||!Number.isFinite(baseline.nominal)){record.reason='Unscorable local window.';continue;}
     let current=state(retained,measure);record.retainedLocal=current.local;record.retainedReach=reach(current.placed,current.audit.validation);
     const avoid=new Set(seed.modules.filter(m=>removed.has(m.id)).map(m=>m.added.map(signature).sort().join(';'))),
      shortlist=(pool,mode,kind)=>pool(current,mode,avoid,seedAdvisor.guidance,bias).filter(q=>q.stationBias>0&&current.placements.length+q.m.added.length<=partsLimit&&kind(q.m)).slice(0,p.shortlist),
      room=()=>current.modules.length<p.maxModules,
      nearScore=r=>r.score??0,
      value=(v,d)=>Number.isFinite(v.source)&&Number.isFinite(v.nominal)&&d.valid?(v.source+v.nominal)*.5-.18*d.worst-.015*d.total:-Infinity;
     function verifyTrial(q,predicted,estimatedReach=null){
       stats.fullAudits++;const placements=[...current.placements,...q.m.added],modules=[...current.modules,q.m],audit=verify(placements);
       if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected))||metric(target,placements.filter(q=>!q.id.startsWith('wheel-stack-'))).outsideHullVoxels!==0)return null;
       const next=state(modules,measure);
       if(JSON.stringify(next.visual.summary)!==JSON.stringify(predicted.summary)||JSON.stringify(next.visual.features)!==JSON.stringify(predicted.features)||JSON.stringify(next.visual.nominalSummary)!==JSON.stringify(predicted.nominalSummary)||JSON.stringify(next.visual.nominalFeatures)!==JSON.stringify(predicted.nominalFeatures))return null;
       if(estimatedReach&&JSON.stringify(reach(next.placed,next.audit.validation))!==JSON.stringify(estimatedReach))return null;
       return next;
     }
     for(let step=0;step<p.supportSteps&&current.modules.length<p.maxModules-1;step++){
       const before=reach(current.placed,current.audit.validation),options=shortlist(supportPool,modes[step%2],isSupport).map(q=>{
         const mates=[...current.audit.validation.mates,...q.m.expected.flatMap(e=>[{host:e.host,port:e.hostPort},{host:e.component,port:e.componentPort}])],pred=reach([...current.placed,...q.parts],{mates});
         return {q,pred};
       }).filter(x=>nearScore(x.pred)>nearScore(before)+.01||x.pred.allocatedNearby>before.allocatedNearby).sort((a,b)=>nearScore(b.pred)-nearScore(a.pred)||b.pred.allocatedNearby-a.pred.allocatedNearby||b.q.stationBias-a.q.stationBias||b.q.gain-a.q.gain);
       let next=null;
       for(const {q,pred} of options.slice(0,p.auditLimit)){stats.sourceTrials++;const visual=seedAdvisor.addition(current.visual,q.m.added);next=verifyTrial(q,visual,pred);if(next){record.supportSteps.push({id:q.m.id,part:q.m.partId,local:next.local,before:nearScore(before),after:nearScore(pred),near:pred.near,allocatedNearby:pred.allocatedNearby});break;}}
       if(!next)break;current=next;
     }
     if(!record.supportSteps.length){record.reason='No audited local support-reach improvement.';continue;}
     for(let step=0;step<p.panelSteps&&room();step++){
       const options=shortlist(skinPool,modes[step%2],isSkin).map(q=>{stats.sourceTrials++;const visual=seedAdvisor.addition(current.visual,q.m.added),v=measure(visual),d=dualPanelDeficits(parentAdvisor,visual);return {q,visual,v,d,score:value(v,d)};}).filter(x=>x.score>value(current.local,current.deficit)+.01).sort((a,b)=>b.score-a.score||b.q.stationBias-a.q.stationBias||b.q.gain-a.q.gain);
       let next=null;
       for(const x of options.slice(0,p.auditLimit)){next=verifyTrial(x.q,x.visual);if(next){record.panelSteps.push({id:x.q.m.id,part:x.q.m.partId,local:next.local,source:next.visual.summary.weightedIoUPercent,nominal:next.visual.nominalSummary.weightedIoUPercent});break;}}
       if(!next)break;current=next;
       const fingerprint=key(current.placements),hs=hull(current.placements),localGain={source:round(current.local.source-baseline.source),nominal:round(current.local.nominal-baseline.nominal)};
       if(current.deficit.valid&&Object.values(localGain).every(n=>n>=p.minimumLocalGain)&&hs+1e-7>=minimumHull&&fingerprint!==originalKey&&fingerprint!==seedKey&&!seen.has(fingerprint)){
         seen.add(fingerprint);rows.push({...current,key:fingerprint,hullScore:hs,localGain,record});
       }
     }
     record.finalLocal=current.local;record.finalDeficit=current.deficit;record.finalHullScore=hull(current.placements);
     if(!record.panelSteps.length)record.reason='No connected local panel improvement on the new support.';
     else if(!rows.some(x=>x.record===record))record.reason='Local dual gain or incumbent hull threshold not met.';
   }
   for(const x of selectPanelFrontier(rows,p.maxDesigns)){
     const v=verifyMounted(target,base,x,verify),retained=seed.modules.filter(m=>x.record.retained.includes(m.id));
     if(v.review.outsideHullVoxels!==0||score(v.review)+1e-7<minimumHull||JSON.stringify(x.modules.slice(0,retained.length))!==JSON.stringify(retained))throw Error('Unrelated local repair modules changed.');
     candidates.push({kind:'local-support-correction',placements:v.placements,modules:x.modules,removedModules:source.modules.filter(m=>!x.modules.some(n=>n.id===m.id)).map(m=>m.id),replacementModules:x.modules.filter(m=>!source.modules.some(n=>n.id===m.id)).map(m=>m.id),hullScore:score(v.review),predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:seedAdvisor.featureScore(x.visual),deficit:x.deficit,localGain:x.localGain,repair:{region:x.record.region,stations:x.record.stations,removed:x.record.removed,retained:x.record.retained,newSupport:x.modules.filter(m=>m.id.startsWith('body-local-support-')).map(m=>m.id),newSkin:x.modules.filter(m=>m.id.startsWith('body-local-skin-')).map(m=>m.id)},physicalFitCertified:false});
   }
   stats.sourceRasterCache=seedAdvisor.cacheStats();stats.minimumHullScore=minimumHull;
   return {candidates,stats,policy:p,physicalFitCertified:false};
 }
 // Compose only disjoint, seed-relative patches; ordering is deterministic,
 // and no region may reuse a host removed by another region.
 const coordinatedRepairPolicy=Object.freeze({maxBranches:3,maxRegions:3,maxModules:15,maxExtraParts:28,maxDesigns:3,minimumLocalGain:.05});
 function composeLocalPatches(base,seed,patches){
   const fail=reason=>({ok:false,reason}),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
   if(patches.length<2||patches.length>coordinatedRepairPolicy.maxRegions)return fail('Invalid patch count.');
   const graph=dependencies(seed,base),seedIds=new Set(seed.map(m=>m.id)),removed=new Set(),regions=new Set(),added=[];
   for(const patch of patches.slice().sort((a,b)=>a.repair.region-b.repair.region||a.id.localeCompare(b.id))){
     const r=patch.repair;
     if(![0,1,2].includes(r.region)||regions.has(r.region)||!Array.isArray(r.stations)||!r.stations.length||new Set(r.stations).size!==r.stations.length)return fail('Duplicate or invalid repair region.');
     regions.add(r.region);
     if(!Array.isArray(r.removed)||new Set(r.removed).size!==r.removed.length||r.removed.some(id=>!seedIds.has(id)||removed.has(id)))return fail('Overlapping or unknown removal.');
     const cut=new Set(r.removed),retained=seed.filter(m=>!cut.has(m.id));
     if(r.removed.some(id=>descendantClosure(graph,id).some(x=>!cut.has(x)))||!eq(retained.map(m=>m.id),r.retained)||!eq(patch.modules.slice(0,retained.length),retained))return fail('Incomplete dependency closure or changed retained module.');
     const fresh=patch.modules.slice(retained.length);
     if(!fresh.length||fresh.some(m=>seedIds.has(m.id))||!Array.isArray(r.newSupport)||!r.newSupport.length||!Array.isArray(r.newSkin)||!r.newSkin.length||!eq(fresh.map(m=>m.id),[...r.newSupport,...r.newSkin]))return fail('Invalid new module membership.');
     for(const id of cut)removed.add(id);added.push(...fresh);
   }
   const modules=[...seed.filter(m=>!removed.has(m.id)),...added];
   try{dependencies(modules,base);}catch(e){return fail('Combined module dependency conflict: '+e.message);}
   return {ok:true,modules,removed:[...removed],added:added.map(m=>m.id)};
 }
 function combineMountedRepairs(target,base,verify,source,seed,patches,parentAdvisor,seedAdvisor,demand,canUse){
   const p=coordinatedRepairPolicy,stats={schema:'technic-coordinated-repair-search-v1',attempts:[],physicalFitCertified:false},rows=[];
   if(parentAdvisor.geometryMode!=='source-triangle-union-v1'||seedAdvisor.geometryMode!==parentAdvisor.geometryMode||seedAdvisor.referenceHash!==parentAdvisor.referenceHash||JSON.stringify(seedAdvisor.focus)!==JSON.stringify(parentAdvisor.focus))throw Error('Coordinated repair requires common reference guidance.');
   if(patches.length>p.maxBranches||new Set(patches.map(x=>x.id)).size!==patches.length)throw Error('Invalid coordinated repair family.');
   for(const d of [source,seed,...patches])if(verifyMounted(target,base,d,verify).review.outsideHullVoxels!==0||!d.placements.every(q=>canUse(q.part)))throw Error('Unmapped or outside-hull coordinated repair input.');
   const baseline=seedAdvisor.assess(seed.placements),minimumHull=score(metric(target,source.placements.filter(q=>!q.id.startsWith('wheel-stack-')))),seen=new Set();
   const subsets=[];for(let mask=1;mask<(1<<patches.length);mask++){const group=patches.filter((_,i)=>mask&(1<<i));if(group.length>=2)subsets.push(group);}
   for(const group of subsets){
     const record={ids:group.map(x=>x.id),regions:group.map(x=>x.repair.region),status:'withheld'};stats.attempts.push(record);
     if(group.some(x=>x.repair.stations.some(id=>!demand.report.stations.some(s=>s.id===id&&s.region===x.repair.region)))){record.reason='Repair station does not belong to its declared region.';continue;}
     const merged=composeLocalPatches(base.placements,seed.modules,group);
     if(!merged.ok){record.reason=merged.reason;continue;}
     const modules=merged.modules,placements=[...base.placements,...modules.flatMap(m=>m.added)];
     if(modules.length>p.maxModules||placements.length>source.placements.length+p.maxExtraParts){record.reason='Combined module or piece budget exceeded.';continue;}
     // Record actual conflict evidence for the next support-routing stage.
     // Verification is still the same full mounted audit, not a permissive
     // pairwise collision heuristic.
     let verified,combinedAudit;
     try{verified=verifyMounted(target,base,{modules,placements},raw=>(combinedAudit=verify(raw)));}catch(e){
       record.reason='Combined exact joint/clearance audit failed: '+e.message;
       if(combinedAudit)record.conflictEvidence={issues:combinedAudit.validation.issues,conflicts:combinedAudit.conflicts??[],componentCount:combinedAudit.validation.components.length};
       continue;
     }
     const hullScore=score(verified.review);
     if(verified.review.outsideHullVoxels!==0||hullScore+1e-7<minimumHull){record.reason='Combined hull threshold failed.';continue;}
     const key=placements.map(signature).sort().join(';');if(seen.has(key)){record.reason='Duplicate combined geometry.';continue;}seen.add(key);
     const visual=seedAdvisor.assess(placements),deficit=dualPanelDeficits(parentAdvisor,visual),windows=group.map(x=>{
       const measure=demand.window(x.repair.stations),a=measure(baseline),b=measure(visual),gain=(u,v)=>Number.isFinite(u)&&Number.isFinite(v)?round(v-u):null;
       return {patchId:x.id,region:x.repair.region,stations:x.repair.stations,before:a,after:b,sourceGain:gain(a.source,b.source),nominalGain:gain(a.nominal,b.nominal)};
     });
     record.windows=windows;record.deficit=deficit;record.hullScore=hullScore;record.parts=placements.length;
     if(!deficit.valid||windows.some(w=>!Number.isFinite(w.sourceGain)||!Number.isFinite(w.nominalGain)||w.sourceGain<p.minimumLocalGain||w.nominalGain<p.minimumLocalGain)){record.reason='At least one fixed repair region lost its dual local gain.';continue;}
     record.status='audited-candidate';
     rows.push({key,modules,placements:verified.placements,hullScore,visual,deficit,windows,group,record});
   }
   const candidates=selectPanelFrontier(rows,p.maxDesigns).map(x=>{
     x.record.status='render-finalist';
     return {kind:'coordinated-local-repair',placements:x.placements,modules:x.modules,removedModules:source.modules.filter(m=>!x.modules.some(n=>n.id===m.id)).map(m=>m.id),replacementModules:x.modules.filter(m=>!source.modules.some(n=>n.id===m.id)).map(m=>m.id),hullScore:x.hullScore,predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:seedAdvisor.featureScore(x.visual),deficit:x.deficit,repairs:x.group.map(q=>({patchId:q.id,...q.repair})),windows:x.windows,physicalFitCertified:false};
   });
   return {candidates,stats,policy:p,physicalFitCertified:false};
 }
 // The conflict-directed round does NOT mutate rejected geometry in place.
 // Attribute actual audit issues to fresh module owners, remove complete
 // descendant closures, then build new real modules on the retained hosts.
 const replanPolicy=Object.freeze({maxGroups:2,maxCuts:2,maxRemoved:3,maxModules:15,maxExtraParts:28,maxDesigns:3,steps:2,width:2,proposalsPerStep:520,shortlist:24,auditLimit:4,radius:8,minimumLocalGain:.05});
 function conflictCuts(modules,base,allowed,issues){
   const graph=dependencies(modules,base),permitted=new Set(allowed),owner=new Map(modules.flatMap(m=>m.added.map(q=>[q.id,m.id]))),rows=[];
   const attributable=new Set(['BODY_OVERLAP','SHAFT_OVERLAP','PORT_OCCUPIED','INCOMPATIBLE_INTERSECTION','PIN_NOT_SEATED','STATIC_CLEARANCE']);
   if(!issues.length||issues.some(i=>!attributable.has(i.code)||!Array.isArray(i.parts)||!i.parts.some(id=>permitted.has(owner.get(id)))))return rows;
   const roots=modules.filter(m=>permitted.has(m.id)).map(m=>({id:m.id,closure:descendantClosure(graph,m.id)})).filter(r=>r.closure.length<=replanPolicy.maxRemoved&&r.closure.every(id=>permitted.has(id)));
   const options=roots.map(r=>[r]);for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++)options.push([roots[i],roots[j]]);
   const seen=new Set();
   for(const rs of options){
     const cut=[...new Set(rs.flatMap(r=>r.closure))].sort(),key=cut.join('|');
     if(cut.length>replanPolicy.maxRemoved||seen.has(key)||!issues.every(i=>i.parts.some(id=>cut.includes(owner.get(id)))))continue;
     seen.add(key);rows.push({roots:rs.map(r=>r.id),removed:cut});
   }
   return rows.sort((a,b)=>a.removed.length-b.removed.length||a.roots.length-b.roots.length||a.removed.join('|').localeCompare(b.removed.join('|')));
 }
 function replanQuality(deficit,windows,minimum=replanPolicy.minimumLocalGain){
   if(!deficit?.valid||![deficit.worst,deficit.total,minimum].every(n=>Number.isFinite(n)&&n>=0)||!Array.isArray(windows)||!windows.length||windows.some(w=>!Number.isFinite(w.sourceGain)||!Number.isFinite(w.nominalGain)))return {valid:false,worst:Infinity,total:Infinity,localWorst:Infinity};
   const short=windows.flatMap(w=>[Math.max(0,minimum-w.sourceGain),Math.max(0,minimum-w.nominalGain)]),localWorst=Math.max(0,...short);
   return {valid:true,worst:round(Math.max(deficit.worst,localWorst)),total:round(deficit.total+short.reduce((a,b)=>a+b,0)),localWorst:round(localWorst)};
 }
 const compareReplan=(a,b)=>a.quality.worst-b.quality.worst||a.quality.total-b.quality.total||a.quality.localWorst-b.quality.localWorst||b.deficit.globalGain-a.deficit.globalGain||b.deficit.focusGain-a.deficit.focusGain||a.key.localeCompare(b.key);
 function replanMountedConflicts(target,pkg,base,verify,source,seed,patches,parentAdvisor,seedAdvisor,demand,canUse){
   const p=replanPolicy,stats={schema:'technic-conflict-replan-v1',proposals:0,screenRejected:0,fullAudits:0,sourceTrials:0,groups:[],physicalFitCertified:false},rows=[],groups=[];
   if(parentAdvisor.geometryMode!=='source-triangle-union-v1'||seedAdvisor.geometryMode!==parentAdvisor.geometryMode||parentAdvisor.referenceHash!==seedAdvisor.referenceHash||JSON.stringify(seedAdvisor.focus)!==JSON.stringify(parentAdvisor.focus))throw Error('Conflict replan requires common reference guidance.');
   if(patches.length>coordinatedRepairPolicy.maxBranches||new Set(patches.map(x=>x.id)).size!==patches.length)throw Error('Invalid conflict replan family.');
   for(const d of [source,seed,...patches])if(verifyMounted(target,base,d,verify).review.outsideHullVoxels!==0||!d.placements.every(q=>canUse(q.part)))throw Error('Unmapped or outside-hull conflict replan input.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),panels=panelTemplates(templates,canUse),panelIds=new Set([...panels.values()].flat().map(t=>t.part)),
    supportIds=new Set(I.find('body-support').concat(I.find('cad-body-support')).filter(e=>['beam','frame','connector'].includes(e.kind)).map(e=>e.id)),
    isSkin=m=>m.added.some(q=>panelIds.has(q.part))&&m.added.every(q=>q.part==='2780'||panelIds.has(q.part)),
    isSupport=m=>m.added.some(q=>supportIds.has(q.part))&&m.added.every(q=>q.part==='2780'||supportIds.has(q.part)),
    sample=sampler(target,pkg),clear=screening(target,pkg),legal=ids=>id=>canUse(id)&&(id==='2780'||ids.has(id)),
    skinPool=proposer(target,sample,clear,stats,{prefix:'body-replan-skin-',maxProposals:p.proposalsPerStep,canUse:legal(panelIds),templates:panels,mixedTopology:true,panelOnly:true}),
    supportPool=proposer(target,sample,clear,stats,{prefix:'body-replan-support-',maxProposals:p.proposalsPerStep,canUse:legal(supportIds),templates,mixedTopology:true}),
    seedVisual=seedAdvisor.assess(seed.placements),seedIds=new Set(seed.modules.map(m=>m.id)),minimumHull=score(metric(target,source.placements.filter(q=>!q.id.startsWith('wheel-stack-')))),
    partsLimit=Math.min(500,source.placements.length+p.maxExtraParts),fingerprint=placements=>placements.map(signature).sort().join(';'),seen=new Set(),existing=new Set([source,seed,...patches].map(d=>fingerprint(d.placements)));
   // Plan from each exact seed-relative subset, including auditable conflicts
   // that the earlier stage could not render. Never read a saved issue claim.
   function audit(modules){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)];stats.fullAudits++;
     let a;try{
       a=verify(placements);
       if(!a.ok||!exact(a.validation,modules.flatMap(m=>m.expected)))return {ok:false,reason:'Exact mounted audit failed.',audit:a};
       const verified=verifyMounted(target,base,{placements,modules},()=>a);
       if(verified.review.outsideHullVoxels!==0)return {ok:false,reason:'Hull escaped.'};
       return {ok:true,modules,placements:verified.placements,audit:a,hullScore:score(verified.review)};
     }catch(e){return {ok:false,reason:e.message,audit:a};}
   }
   function assess(group,visual){
     const windows=group.map(x=>{
       const measure=demand.window(x.repair.stations),a=measure(seedVisual),b=measure(visual),diff=(u,v)=>Number.isFinite(u)&&Number.isFinite(v)?round(v-u):null;
       return {patchId:x.id,region:x.repair.region,stations:x.repair.stations,before:a,after:b,sourceGain:diff(a.source,b.source),nominalGain:diff(a.nominal,b.nominal)};
     }),deficit=dualPanelDeficits(parentAdvisor,visual),quality=replanQuality(deficit,windows);
     return {visual,deficit,windows,quality};
   }
   function state(group,checked,visual=null){
     if(!checked.ok)return null;
     const placed=checked.placements.map(C.place),measured=assess(group,visual??seedAdvisor.assess(checked.placements));
     return {...checked,...measured,placed,coverage:sample.samples(placed),key:fingerprint(checked.placements)};
   }
   for(let mask=1;mask<(1<<patches.length);mask++){
     const group=patches.filter((_,i)=>mask&(1<<i));if(group.length<2)continue;
     const record={ids:group.map(x=>x.id),regions:group.map(x=>x.repair.region),cuts:[],status:'withheld'};stats.groups.push(record);
     if(group.some(x=>x.repair.stations.some(id=>!demand.report.stations.some(s=>s.id===id&&s.region===x.repair.region)))){record.reason='Station-region mismatch.';continue;}
     const merged=composeLocalPatches(base.placements,seed.modules,group);if(!merged.ok){record.reason=merged.reason;continue;}
     const checked=audit(merged.modules),initial=state(group,checked),graph=dependencies(merged.modules,base.placements),allowed=merged.added;
     if(checked.ok){
       existing.add(initial.key);record.before={deficit:initial.deficit,quality:initial.quality,windows:initial.windows};
       if(initial.quality.valid&&initial.quality.worst===0){record.reason='No predicted deficit requiring replan.';continue;}
     }else{
       const a=checked.audit,conflicts=(a?.conflicts??[]).map(c=>({code:'STATIC_CLEARANCE',parts:c.partId?[c.partId]:[],message:c.reason})),issues=[...(a?.validation.issues??[]),...conflicts];
       record.conflictEvidence={issues,reason:checked.reason};
       if(!issues.length){record.reason='No attributable exact conflict.';continue;}
       const cuts=conflictCuts(merged.modules,base.placements,allowed,issues);
       if(!cuts.length){record.reason='No bounded fresh-module cut resolves all attributable conflicts.';continue;}
       groups.push({group,record,merged,initial,cuts,kind:'collision'});continue;
     }
     if(!initial.quality.valid){record.reason='Unscorable combined geometry.';continue;}
     const cuts=allowed.map(id=>({roots:[id],removed:descendantClosure(graph,id)})).filter(x=>x.removed.length<=p.maxRemoved&&x.removed.every(id=>allowed.includes(id)));
     groups.push({group,record,merged,initial,cuts,kind:'protected-view'});
   }
   // Try collision groups first; for valid groups preserve both the least
   // deficit and highest source-overlap lane instead of a single greedy seed.
   const collisions=groups.filter(x=>x.kind==='collision'),valid=groups.filter(x=>x.initial).sort((a,b)=>compareReplan(a.initial,b.initial)),global=valid.slice().sort((a,b)=>b.initial.deficit.globalGain-a.initial.deficit.globalGain||compareReplan(a.initial,b.initial)),queue=[...collisions,...new Set([valid[0],global[0],...valid].filter(Boolean))].slice(0,p.maxGroups);
   for(const g of groups.filter(x=>!queue.includes(x)))g.record.reason='Outside bounded replan group budget.';
   for(const g of queue){
     const {group,record,merged,initial,kind}=g;record.kind=kind;record.status='searched';
     const owner=new Map(group.flatMap(x=>[...x.repair.newSupport,...x.repair.newSkin].map(id=>[id,x]))),starts=[];
     for(const cut of g.cuts){
       const removed=merged.modules.filter(m=>cut.removed.includes(m.id)),retained=merged.modules.filter(m=>!cut.removed.includes(m.id)),impacted=[...new Set(removed.map(m=>owner.get(m.id)))].filter(Boolean);
       const bare=state(group,audit(retained));if(!bare?.quality.valid)continue;
       const restorationIds=new Set(impacted.flatMap(x=>x.repair.removed)),restored=[];
       let restoredState=bare;
       // Reintroduce exact seed modules only if the FULL assembly independently
       // audits at each step. The unaffected retained modules never move.
       for(const m of seed.modules.filter(m=>restorationIds.has(m.id))){
         const restoredId=new Set([...restored,m.id]),ids=new Set(retained.map(q=>q.id)),modules=[...seed.modules.filter(q=>ids.has(q.id)||restoredId.has(q.id)),...retained.filter(q=>!seedIds.has(q.id))],next=state(group,audit(modules));
         if(next?.quality.valid){restored.push(m.id);restoredState=next;}
       }
       const origins=removed.flatMap(m=>m.added.filter(q=>q.part!=='2780').map(q=>q.position)).concat(impacted.flatMap(x=>demand.report.stations.filter(s=>x.repair.stations.includes(s.id)).map(s=>s.position))),
        distance=point=>Math.min(...origins.map(o=>Math.hypot(point[0]-o[0],point[1]-o[1],Math.abs(point[2])-Math.abs(o[2])))),bias=point=>Math.max(0,1-distance(point)/p.radius);
       const options=[{current:bare,restored:[]}];if(restored.length)options.push({current:restoredState,restored});
       options.sort((a,b)=>compareReplan(a.current,b.current));
       starts.push({cut,retained,removed,impacted,bias,options,rank:options[0].current});
     }
     starts.sort((a,b)=>compareReplan(a.rank,b.rank)||a.cut.removed.length-b.cut.removed.length);
     for(const branch of starts.slice(0,p.maxCuts)){
       const {cut,retained,removed,impacted,bias,options}=branch,entry={...cut,regions:impacted.map(x=>x.repair.region),retained:retained.map(m=>m.id),starting:options.map(o=>({restored:o.restored,quality:o.current.quality})),steps:[],finalists:0};record.cuts.push(entry);
       const avoid=new Set(removed.map(m=>m.added.map(signature).sort().join(';'))),needsSupport=removed.some(isSupport),retainedById=new Map(retained.map(m=>[m.id,m]));
       let frontier=options.map(o=>({...o.current,restored:o.restored,replacements:[]}));
       function consider(x){
         if(!x.quality.valid||x.modules.length>p.maxModules||x.placements.length>partsLimit||x.quality.localWorst>0||x.hullScore+1e-7<minimumHull||existing.has(x.key)||seen.has(x.key)||!x.replacements.some(m=>isSkin(m))&&!x.restored.some(id=>isSkin(seed.modules.find(m=>m.id===id))))return;
         if(needsSupport&&!x.replacements.some(isSupport)&&!x.restored.some(id=>isSupport(seed.modules.find(m=>m.id===id))))return;
         if(initial&&!(x.quality.worst<initial.quality.worst-1e-6||(Math.abs(x.quality.worst-initial.quality.worst)<=1e-6&&x.quality.total<initial.quality.total-1e-6)))return;
         if(!retained.every(m=>JSON.stringify(x.modules.find(q=>q.id===m.id))===JSON.stringify(retainedById.get(m.id))))throw Error('Replan changed an unaffected module.');
         seen.add(x.key);entry.finalists++;rows.push({...x,group,cut,entry,record,kind,retainedIds:retained.map(m=>m.id),targetBefore:initial?.quality??null});
       }
       for(const x of frontier)consider(x);
       for(let step=0;step<p.steps;step++){
         const children=[];
         for(const current of frontier){
           if(current.modules.length>=p.maxModules||current.placements.length>=partsLimit)continue;
           const missingSupport=needsSupport&&!current.replacements.some(isSupport)&&!current.restored.some(id=>isSupport(seed.modules.find(m=>m.id===id))),
            pools=missingSupport?[supportPool]:[skinPool,...(step===0?[supportPool]:[])],short=[];
           for(const pool of pools)for(const q of pool(current,modes[step%2],avoid,seedAdvisor.guidance,bias).filter(q=>q.stationBias>0&&current.placements.length+q.m.added.length<=partsLimit&&(pool===skinPool?isSkin(q.m):isSupport(q.m))).slice(0,p.shortlist)){
             stats.sourceTrials++;const v=seedAdvisor.addition(current.visual,q.m.added),a=assess(group,v);
             if(!a.quality.valid)continue;
             short.push({...a,q,key:q.m.added.map(signature).sort().join(';')});
           }
           short.sort(compareReplan);
           // Distinct real-part alternatives retain a second lane where
           // possible; an awkward support need not improve the mask yet.
           const chosen=[],keys=new Set();
           for(const q of short){if(keys.has(q.key))continue;keys.add(q.key);chosen.push(q);if(chosen.length>=p.auditLimit)break;}
           for(const x of chosen){
             const next=state(group,audit([...current.modules,x.q.m]));if(!next)continue;
             if(JSON.stringify(next.visual.summary)!==JSON.stringify(x.visual.summary)||JSON.stringify(next.visual.features)!==JSON.stringify(x.visual.features)||JSON.stringify(next.visual.nominalSummary)!==JSON.stringify(x.visual.nominalSummary)||JSON.stringify(next.visual.nominalFeatures)!==JSON.stringify(x.visual.nominalFeatures))throw Error('Conflict replan incremental source parity failed.');
             const child={...next,restored:current.restored,replacements:[...current.replacements,x.q.m]};children.push(child);consider(child);
           }
         }
         const uniq=new Map(children.sort(compareReplan).map(x=>[x.key,x]));frontier=[...uniq.values()].sort(compareReplan).slice(0,p.width);
         entry.steps.push({step,children:children.length,best:frontier[0]?.quality??null});if(!frontier.length)break;
       }
     }
     if(!record.cuts.length)record.reason='No complete audited cut survived.';
     else if(!record.cuts.some(c=>c.finalists))record.reason='No bounded replan retained every local gate and incumbent hull.';
   }
   const candidates=rows.sort(compareReplan).slice(0,p.maxDesigns).map(x=>{
     x.entry.selected=(x.entry.selected??0)+1;
     return {kind:'conflict-directed-replan',placements:x.placements,modules:x.modules,removedModules:source.modules.filter(m=>!x.modules.some(n=>n.id===m.id)).map(m=>m.id),replacementModules:x.modules.filter(m=>!source.modules.some(n=>n.id===m.id)).map(m=>m.id),hullScore:x.hullScore,predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:seedAdvisor.featureScore(x.visual),deficit:x.deficit,repairs:x.group.map(q=>({patchId:q.id,...q.repair})),windows:x.windows,replan:{kind:x.kind,removed:x.cut.removed,retained:x.retainedIds,restored:x.restored,replacements:x.replacements.map(m=>m.id),before:x.targetBefore,after:x.quality},physicalFitCertified:false};
   });
   stats.sourceRasterCache=seedAdvisor.cacheStats();return {candidates,stats,policy:p,physicalFitCertified:false};
 }
 // Direct feature compensation has no dependency on a qualifying local
 // patch family; accepted and independently rendered diagnostic seeds compete.
 const featureCompensationPolicy=Object.freeze({maxTargets:2,maxCuts:5,maxRemoved:3,maxModules:16,maxExtraParts:28,maxDesigns:3,steps:2,width:2,proposalsPerStep:480,shortlist:18,auditLimit:4,radius:8,minimumGain:.25});
 function featureCompensationQuality(deficit,before,after,minimum=featureCompensationPolicy.minimumGain){
   const gain=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?round(b-a):null,gains={sourceGain:gain(before?.source,after?.source),nominalGain:gain(before?.nominal,after?.nominal)};
   return {...replanQuality(deficit,[gains],minimum),...gains};
 }
 function compensateMountedFeatures(target,pkg,base,verify,source,seed,parentAdvisor,seedAdvisor,focusPlan,canUse){
   const p=featureCompensationPolicy,stats={schema:'technic-feature-compensation-search-v1',proposals:0,screenRejected:0,fullAudits:0,sourceTrials:0,targets:[],physicalFitCertified:false},rows=[],seen=new Set();
   if(parentAdvisor.geometryMode!=='source-triangle-union-v1'||seedAdvisor.geometryMode!==parentAdvisor.geometryMode||parentAdvisor.referenceHash!==seedAdvisor.referenceHash||JSON.stringify(parentAdvisor.focus)!==JSON.stringify(seedAdvisor.focus)||focusPlan.report.targets.length>p.maxTargets)throw Error('Invalid feature compensation guidance.');
   for(const d of [source,seed])if(verifyMounted(target,base,d,verify).review.outsideHullVoxels!==0||!d.placements.every(q=>canUse(q.part)))throw Error('Unmapped or outside-hull feature compensation input.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),panels=panelTemplates(templates,canUse),panelIds=new Set([...panels.values()].flat().map(t=>t.part)),supportIds=new Set(I.find('body-support').concat(I.find('cad-body-support')).filter(e=>['beam','frame','connector'].includes(e.kind)).map(e=>e.id)),
    isSkin=m=>m.added.some(q=>panelIds.has(q.part))&&m.added.every(q=>q.part==='2780'||panelIds.has(q.part)),isSupport=m=>m.added.some(q=>supportIds.has(q.part))&&m.added.every(q=>q.part==='2780'||supportIds.has(q.part)),
    sample=sampler(target,pkg),clear=screening(target,pkg),legal=ids=>id=>canUse(id)&&(id==='2780'||ids.has(id)),
    skinPool=proposer(target,sample,clear,stats,{prefix:'body-feature-comp-skin-',maxProposals:p.proposalsPerStep,canUse:legal(panelIds),templates:panels,mixedTopology:true,panelOnly:true}),
    supportPool=proposer(target,sample,clear,stats,{prefix:'body-feature-comp-support-',maxProposals:p.proposalsPerStep,canUse:legal(supportIds),templates,mixedTopology:true}),
    seedVisual=seedAdvisor.assess(seed.placements),graph=dependencies(seed.modules,base.placements),partsLimit=Math.min(500,source.placements.length+p.maxExtraParts),
    minimumHull=score(metric(target,source.placements.filter(q=>!q.id.startsWith('wheel-stack-')))),fingerprint=placements=>placements.map(signature).sort().join(';'),existing=new Set([source,seed].map(d=>fingerprint(d.placements)));
   function checked(modules){
     stats.fullAudits++;const placements=[...base.placements,...modules.flatMap(m=>m.added)];
     if(modules.length>p.maxModules||placements.length>partsLimit)return null;
     try{const audit=verify(placements);if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))return null;
       const v=verifyMounted(target,base,{placements,modules},()=>audit);if(v.review.outsideHullVoxels!==0)return null;
       const placed=v.placements.map(C.place);return {modules,placements:v.placements,audit,placed,coverage:sample.samples(placed),hullScore:score(v.review),key:fingerprint(v.placements)};
     }catch{return null;}
   }
   for(const region of focusPlan.report.targets){
     const log={id:region.id,loss:region.loss,residual:region.residual,cuts:[],steps:[],finalists:0};stats.targets.push(log);
     const measure=v=>focusPlan.measure(region.id,v),baseline=measure(seedVisual),stations=supportStations({schema:'technic-support-demand-v1',stations:region.stations},pkg).filter(s=>!s.blocked),dist=point=>stations.length?Math.min(...stations.map(s=>Math.hypot(point[0]-s.position[0],point[1]-s.position[1],Math.abs(point[2])-s.position[2]))):0,
      bias=point=>stations.length?Math.max(0,1-dist(point)/p.radius):0;
     log.baseline=baseline;log.stations=stations;
     function evaluate(visual,key){
       const deficit=dualPanelDeficits(parentAdvisor,visual),targetScore=measure(visual),quality=featureCompensationQuality(deficit,baseline,targetScore,p.minimumGain);
       return {visual,deficit,targetScore,quality,key};
     }
     function state(c,visual=null,removed=[],retained=null,replacements=[]){
       if(!c)return null;return {...c,...evaluate(visual??seedAdvisor.assess(c.placements),c.key),removed,retained:retained??c.modules.map(m=>m.id),replacements};
     }
     const safe=(a,b)=>compareReplan(a,b)||Math.min(b.quality.sourceGain,b.quality.nominalGain)-Math.min(a.quality.sourceGain,a.quality.nominalGain),
       local=(a,b)=>Math.min(b.quality.sourceGain,b.quality.nominalGain)-Math.min(a.quality.sourceGain,a.quality.nominalGain)||safe(a,b);
     function frontier(entries,width){
       const valid=entries.filter(x=>x.quality.valid),out=[],keys=new Set();
       for(const order of [safe,local])for(const x of valid.slice().sort(order)){if(keys.has(x.key))continue;keys.add(x.key);out.push(x);break;}
       for(const x of valid.slice().sort(safe)){if(out.length>=width)break;if(!keys.has(x.key)){out.push(x);keys.add(x.key);}}
       return out.slice(0,width);
     }
     function consider(x){
       if(!x?.quality.valid||x.quality.sourceGain<p.minimumGain||x.quality.nominalGain<p.minimumGain||x.hullScore+1e-7<minimumHull||existing.has(x.key)||seen.has(x.key))return;
       const retained=seed.modules.filter(m=>x.retained.includes(m.id));if(retained.some(m=>JSON.stringify(x.modules.find(q=>q.id===m.id))!==JSON.stringify(m)))throw Error('Feature compensation changed retained geometry.');
       seen.add(x.key);log.finalists++;rows.push({...x,targetId:region.id,region,log});
     }
     // Ablate complete closures, favor those that recover measured pixels
     // or are close to missing projected surface opportunities.
     const cuts=seed.modules.map(m=>({root:m.id,removed:descendantClosure(graph,m.id),distance:Math.min(...m.added.map(q=>dist(q.position))),skin:isSkin(m)})).filter(c=>c.removed.length<=p.maxRemoved);
     const near=cuts.slice().sort((a,b)=>a.distance-b.distance||Number(b.skin)-Number(a.skin)||a.removed.length-b.removed.length||a.root.localeCompare(b.root));
     const initial=[],original=state(checked(seed.modules),seedVisual);if(original)initial.push(original);
     const nominated=near.slice(0,p.maxCuts);
     // Also assess a spatially distinct skin cut; abundance of nearby support
     // roots should not prevent removal of a panel creating target excess.
     if(stations.length&&!nominated.some(c=>c.skin)){const skin=near.find(c=>c.skin);if(skin)nominated[nominated.length-1]=skin;}
     for(const cut of nominated){
       const retained=seed.modules.filter(m=>!cut.removed.includes(m.id)),x=state(checked(retained),null,cut.removed,retained.map(m=>m.id));
       log.cuts.push({...cut,quality:x?.quality??null});if(x?.quality.valid){initial.push(x);consider(x);}
     }
     let beam=frontier(initial,p.width);
     if(!beam.length){log.reason='No audited feature compensation seed.';continue;}
     for(let step=0;step<p.steps;step++){
       const children=[];
       for(const current of beam){
         if(current.modules.length>=p.maxModules||current.placements.length>=partsLimit)continue;
         const avoid=new Set(seed.modules.filter(m=>current.removed.includes(m.id)).map(m=>m.added.map(signature).sort().join(';'))),options=[];
         function proposal(m,origin){
           if(current.placements.length+m.added.length>partsLimit||current.modules.some(q=>q.id===m.id))return;
           const v=seedAdvisor.addition(current.visual,m.added),x=evaluate(v,m.added.map(signature).sort().join(';'));stats.sourceTrials++;
           if(x.quality.valid)options.push({...x,m,origin});
         }
         // Transplant only intact original incumbent modules, and only if
         // exact host dependencies and clearance survive in the new assembly.
         const ownerIds=new Set(current.placements.map(q=>q.id)),index=spatial(current.placed.flatMap(I.cells)),currentIds=new Set(current.modules.map(m=>m.id));
         for(const m of source.modules.filter(m=>!currentIds.has(m.id)&&(!stations.length||m.added.some(q=>bias(q.position)>0)))){
           const localIds=new Set(m.added.map(q=>q.id));if(m.added.some(q=>ownerIds.has(q.id))||m.expected.some(e=>!ownerIds.has(e.host)&&!localIds.has(e.host))||!candidateGeometry(m,index,clear))continue;
           proposal(m,'incumbent-module');
         }
         if(stations.length)for(const pool of [skinPool,...(step===0?[supportPool]:[])]){
           for(const q of pool(current,modes[step%2],avoid,seedAdvisor.guidance,bias).filter(q=>q.stationBias>0&&(pool===skinPool?isSkin(q.m):isSupport(q.m))).slice(0,p.shortlist))proposal(q.m,'generated');
         }
         for(const x of frontier(options,p.auditLimit)){
           const next=state(checked([...current.modules,x.m]),null,current.removed,current.retained,[...current.replacements,{id:x.m.id,origin:x.origin}]);if(!next)continue;
           if(JSON.stringify(next.visual.summary)!==JSON.stringify(x.visual.summary)||JSON.stringify(next.visual.features)!==JSON.stringify(x.visual.features)||JSON.stringify(next.visual.nominalSummary)!==JSON.stringify(x.visual.nominalSummary)||JSON.stringify(next.visual.nominalFeatures)!==JSON.stringify(x.visual.nominalFeatures)||JSON.stringify(next.targetScore)!==JSON.stringify(x.targetScore))throw Error('Feature compensation incremental/full parity failed.');
           children.push(next);consider(next);
         }
       }
       beam=frontier(children,p.width);log.steps.push({step,children:children.length,frontier:beam.map(x=>({quality:x.quality,parts:x.placements.length,replacements:x.replacements}))});if(!beam.length)break;
     }
     if(!log.finalists)log.reason='No audited design improved the fixed feature on both geometry bases while retaining the incumbent hull.';
   }
   const shortlist=[],chosen=new Set();for(const region of focusPlan.report.targets){const x=rows.filter(r=>r.targetId===region.id).sort(compareReplan)[0];if(x){shortlist.push(x);chosen.add(x.key);}}
   for(const x of selectPanelFrontier(rows,p.maxDesigns)){if(!chosen.has(x.key)){shortlist.push(x);chosen.add(x.key);}if(shortlist.length>=p.maxDesigns)break;}
   const candidates=shortlist.sort(compareReplan).slice(0,p.maxDesigns).map(x=>({kind:'feature-compensation',placements:x.placements,modules:x.modules,hullScore:x.hullScore,predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:seedAdvisor.featureScore(x.visual),deficit:x.deficit,compensation:{id:x.targetId,repairHash:focusPlan.report.repairHash,removed:x.removed,retained:x.retained,replacements:x.replacements,before:focusPlan.measure(x.targetId,seedVisual),after:x.targetScore,sourceGain:x.quality.sourceGain,nominalGain:x.quality.nominalGain},physicalFitCertified:false}));
   stats.sourceRasterCache=seedAdvisor.cacheStats();return {candidates,stats,policy:p,physicalFitCertified:false};
 }
 // Feature patches share a frozen seed and target plan. A second target
 // can never silently overwrite the geometry or dependency of the first.
 const jointFeaturePolicy=Object.freeze({maxPatches:3,maxTargets:2,maxModules:17,maxExtraParts:28,maxDesigns:3,maxCut:3,steps:2,width:2,proposalsPerStep:480,shortlist:18,auditLimit:4,radius:8,minimumGain:.25});
 function featurePatch(base,seed,patch,report){
   const c=patch.compensation,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=reason=>({ok:false,reason}),ids=new Set(seed.map(m=>m.id)),graph=dependencies(seed,base);
   if(!c||c.repairHash!==report.repairHash||!report.targets.some(t=>t.id===c.id)||!Array.isArray(c.removed)||c.removed.length>featureCompensationPolicy.maxRemoved||new Set(c.removed).size!==c.removed.length||c.removed.some(id=>!ids.has(id)))return fail('Invalid feature patch identity or cut.');
   const cut=new Set(c.removed),retained=seed.filter(m=>!cut.has(m.id));
   if(c.removed.some(id=>descendantClosure(graph,id).some(x=>!cut.has(x)))||!eq(retained.map(m=>m.id),c.retained)||!eq(patch.modules.slice(0,retained.length),retained))return fail('Incomplete feature closure or changed retained module.');
   const fresh=patch.modules.slice(retained.length);
   if(!Array.isArray(c.replacements)||!eq(fresh.map(m=>m.id),c.replacements.map(m=>m.id))||c.replacements.some(x=>!['generated','incumbent-module'].includes(x.origin))||fresh.some(m=>ids.has(m.id)&&!cut.has(m.id)))return fail('Invalid feature replacement membership.');
   try{dependencies(patch.modules,base);}catch(e){return fail('Invalid patch dependency: '+e.message);}
   return {ok:true,cut:c.removed,retained:retained.map(m=>m.id),fresh,targetId:c.id};
 }
 function composeFeaturePatches(base,seed,patches,report){
   const fail=reason=>({ok:false,reason});
   if(patches.length!==2||report.targets.length!==2||new Set(patches.map(x=>x.compensation?.id)).size!==2)return fail('Two distinct fixed feature targets are required.');
   const removed=new Set(),fresh=[],newIds=new Set();
   for(const patch of patches.slice().sort((a,b)=>a.compensation.id.localeCompare(b.compensation.id)||a.id.localeCompare(b.id))){
     const q=featurePatch(base,seed,patch,report);if(!q.ok)return q;
     if(q.cut.some(id=>removed.has(id)))return fail('Overlapping feature cuts.');
     if(q.fresh.some(m=>newIds.has(m.id)))return fail('Duplicate feature replacement module.');
     q.cut.forEach(id=>removed.add(id));q.fresh.forEach(m=>{newIds.add(m.id);fresh.push(m);});
   }
   const retained=seed.filter(m=>!removed.has(m.id)),modules=[...retained,...fresh];
   try{dependencies(modules,base);}catch(e){return fail('Cross-feature dependency conflict: '+e.message);}
   return {ok:true,modules,removed:[...removed],retained:retained.map(m=>m.id),fresh:fresh.map(m=>m.id)};
 }
 function jointFeatureQuality(deficit,targets,minimum=jointFeaturePolicy.minimumGain){
   const gain=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?round(b-a):null;
   const windows=targets.map(t=>({...t,sourceGain:gain(t.before?.source,t.after?.source),nominalGain:gain(t.before?.nominal,t.after?.nominal)}));
   return {quality:replanQuality(deficit,windows,minimum),windows};
 }
 function jointMountedFeatures(target,pkg,base,verify,source,seed,patches,parentAdvisor,seedAdvisor,focusPlan,canUse){
   const p=jointFeaturePolicy,stats={schema:'technic-joint-feature-search-v1',proposals:0,screenRejected:0,fullAudits:0,sourceTrials:0,pairs:[],rejectedPatches:[],steps:[],physicalFitCertified:false},rows=[],starts=[],seen=new Set();
   if(parentAdvisor.geometryMode!=='source-triangle-union-v1'||seedAdvisor.geometryMode!==parentAdvisor.geometryMode||parentAdvisor.referenceHash!==seedAdvisor.referenceHash||JSON.stringify(parentAdvisor.focus)!==JSON.stringify(seedAdvisor.focus)||patches.length>p.maxPatches||new Set(patches.map(x=>x.id)).size!==patches.length)throw Error('Invalid joint feature guidance.');
   const report=focusPlan.report;
   if(report.targets.length!==p.maxTargets||new Set(report.targets.map(t=>t.id)).size!==p.maxTargets)return {candidates:[],stats:{...stats,reason:'Two fixed measurable feature targets are required.'},policy:p,physicalFitCertified:false};
   for(const d of [source,seed,...patches])if(verifyMounted(target,base,d,verify).review.outsideHullVoxels!==0||!d.placements.every(q=>canUse(q.part)))throw Error('Unmapped or outside-hull joint feature input.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),panels=panelTemplates(templates,canUse),panelIds=new Set([...panels.values()].flat().map(t=>t.part)),supportIds=new Set(I.find('body-support').concat(I.find('cad-body-support')).filter(e=>['beam','frame','connector'].includes(e.kind)).map(e=>e.id)),
    isSkin=m=>m.added.some(q=>panelIds.has(q.part))&&m.added.every(q=>q.part==='2780'||panelIds.has(q.part)),isSupport=m=>m.added.some(q=>supportIds.has(q.part))&&m.added.every(q=>q.part==='2780'||supportIds.has(q.part)),
    sample=sampler(target,pkg),clear=screening(target,pkg),legal=ids=>id=>canUse(id)&&(id==='2780'||ids.has(id)),
    skinPool=proposer(target,sample,clear,stats,{prefix:'body-joint-feature-skin-',maxProposals:p.proposalsPerStep,canUse:legal(panelIds),templates:panels,mixedTopology:true,panelOnly:true}),
    supportPool=proposer(target,sample,clear,stats,{prefix:'body-joint-feature-support-',maxProposals:p.proposalsPerStep,canUse:legal(supportIds),templates,mixedTopology:true}),
    seedVisual=seedAdvisor.assess(seed.placements),seedIds=new Set(seed.modules.map(m=>m.id)),minimumHull=score(metric(target,source.placements.filter(q=>!q.id.startsWith('wheel-stack-')))),partsLimit=Math.min(500,source.placements.length+p.maxExtraParts),
    fingerprint=placements=>placements.map(signature).sort().join(';'),existing=new Set([source,seed,...patches].map(d=>fingerprint(d.placements))),
    stations=new Map(report.targets.map(t=>[t.id,supportStations({schema:'technic-support-demand-v1',stations:t.stations},pkg).filter(s=>!s.blocked)])),
    baseline=new Map(report.targets.map(t=>[t.id,focusPlan.measure(t.id,seedVisual)]));
   function assess(visual,key){
     const deficit=dualPanelDeficits(parentAdvisor,visual),{quality,windows}=jointFeatureQuality(deficit,report.targets.map(t=>({id:t.id,before:baseline.get(t.id),after:focusPlan.measure(t.id,visual)})),p.minimumGain);
     return {visual,deficit,quality,windows,key};
   }
   function audit(modules){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)];stats.fullAudits++;
     if(modules.length>p.maxModules||placements.length>partsLimit)return {ok:false,reason:'Joint module or piece budget exceeded.'};
     let a;try{
       a=verify(placements);
       if(!a.ok||!exact(a.validation,modules.flatMap(m=>m.expected)))return {ok:false,reason:'Exact joint audit failed.',audit:a};
       const v=verifyMounted(target,base,{placements,modules},()=>a);if(v.review.outsideHullVoxels!==0)return {ok:false,reason:'Joint hull escaped.'};
       const placed=v.placements.map(C.place);return {ok:true,modules,placements:v.placements,audit:a,placed,coverage:sample.samples(placed),hullScore:score(v.review),key:fingerprint(v.placements)};
     }catch(e){return {ok:false,reason:e.message,audit:a};}
   }
   function state(checked,meta,visual=null){
     return checked.ok?{...checked,...assess(visual??seedAdvisor.assess(checked.placements),checked.key),...meta}:null;
   }
   const local=(a,b)=>Math.min(...b.windows.flatMap(w=>[w.sourceGain,w.nominalGain]))-Math.min(...a.windows.flatMap(w=>[w.sourceGain,w.nominalGain]))||compareReplan(a,b);
   function frontier(entries,width){
     const valid=entries.filter(x=>x?.quality?.valid),out=[],keys=new Set();
     for(const rank of [compareReplan,local])for(const x of valid.slice().sort(rank)){if(keys.has(x.key))continue;keys.add(x.key);out.push(x);break;}
     for(const x of valid.slice().sort(compareReplan)){if(out.length>=width)break;if(!keys.has(x.key)){out.push(x);keys.add(x.key);}}
     return out.slice(0,width);
   }
   function consider(x){
     if(!x?.quality.valid||x.quality.localWorst>0||x.hullScore+1e-7<minimumHull||existing.has(x.key)||seen.has(x.key))return;
     for(const id of x.retained){const m=seed.modules.find(q=>q.id===id);if(!m||JSON.stringify(x.modules.find(q=>q.id===id))!==JSON.stringify(m))throw Error('Joint feature repair changed unaffected seed geometry.');}
     seen.add(x.key);rows.push(x);
   }
   // Every patch itself is reaudited, including unpublished source-only
   // proposals. Only the final compound vehicle is eligible for promotion.
   const checkedPatches=patches.map(d=>({d,q:featurePatch(base.placements,seed.modules,d,report)})),validPatches=checkedPatches.filter(x=>x.q.ok);
   stats.rejectedPatches=checkedPatches.filter(x=>!x.q.ok).map(x=>({id:x.d.id,reason:x.q.reason}));
   for(const {d,q} of validPatches){
     const a=state(audit(d.modules),{patchIds:[d.id],cuts:q.cut,retained:q.retained,adjustments:[],kind:'sequential'});if(a?.quality.valid)starts.push(a);
   }
   for(let i=0;i<validPatches.length;i++)for(let j=i+1;j<validPatches.length;j++){
     const pair=[validPatches[i].d,validPatches[j].d];if(pair[0].compensation.id===pair[1].compensation.id)continue;
     const entry={ids:pair.map(d=>d.id),targets:pair.map(d=>d.compensation.id),status:'withheld'};stats.pairs.push(entry);
     const joined=composeFeaturePatches(base.placements,seed.modules,pair,report);if(!joined.ok){entry.reason=joined.reason;continue;}
     const a=audit(joined.modules),meta={patchIds:entry.ids,cuts:joined.removed,retained:joined.retained,adjustments:[],kind:'composed'};
     if(a.ok){
       const x=state(a,meta);entry.quality=x.quality;entry.windows=x.windows;entry.status='audited';
       if(x.quality.valid){starts.push(x);consider(x);}continue;
     }
     entry.reason=a.reason;const issues=[...(a.audit?.validation.issues??[]),...(a.audit?.conflicts??[]).map(c=>({code:'STATIC_CLEARANCE',parts:c.partId?[c.partId]:[],message:c.reason}))];entry.issues=issues;
     // Only actual attributed fresh-module conflicts may be removed here.
     const cuts=issues.length?conflictCuts(joined.modules,base.placements,joined.fresh,issues).slice(0,2):[];
     for(const c of cuts){const x=state(audit(joined.modules.filter(m=>!c.removed.includes(m.id))),{...meta,adjustments:[{kind:'collision-cut',removed:c.removed}],kind:'rerouted'});if(x?.quality.valid){starts.push(x);consider(x);}}
   }
   // When pairs are impossible or only one target has a single finalist,
   // the joint beam still searches from that exact audited repair.
   let beam=frontier(starts,p.width);
   for(let step=0;step<p.steps;step++){
     const children=[];
     for(const initial of beam){
       let states=[initial];
       // When the module budget is full, or a composed state has unresolved
       // loss, allow one bounded fresh dependency closure to free a route.
       const graph=dependencies(initial.modules,base.placements),fresh=initial.modules.filter(m=>!initial.retained.includes(m.id));
       if(initial.modules.length>=p.maxModules||initial.quality.worst>0){
         const cuts=fresh.map(m=>descendantClosure(graph,m.id)).filter(ids=>ids.length<=p.maxCut&&ids.every(id=>!initial.retained.includes(id))),alternatives=[];
         for(const ids of cuts.slice(0,4)){
           const x=state(audit(initial.modules.filter(m=>!ids.includes(m.id))),{patchIds:initial.patchIds,cuts:initial.cuts,retained:initial.retained,adjustments:[...initial.adjustments,{kind:'route-cut',removed:ids}],kind:'rerouted'});if(x?.quality.valid){alternatives.push(x);consider(x);}
         }
         states=frontier([...states,...alternatives],p.width);
       }
       for(const current of states){
         if(current.modules.length>=p.maxModules||current.placements.length>=partsLimit)continue;
         // Allocate proposals to whichever fixed target still has a
         // shortfall, but rank every placement on BOTH target gains.
         const needs=current.windows.map(w=>{const t=report.targets.find(t=>t.id===w.id);return {id:w.id,weight:1+Math.max(0,p.minimumGain-w.sourceGain,p.minimumGain-w.nominalGain,t.incumbent.source-w.after.source,t.incumbent.nominal-w.after.nominal)};}),
          maxNeed=Math.max(...needs.map(n=>n.weight)),bias=point=>Math.max(0,...needs.flatMap(n=>stations.get(n.id).map(s=>n.weight/maxNeed*Math.max(0,1-Math.hypot(point[0]-s.position[0],point[1]-s.position[1],Math.abs(point[2])-s.position[2])/p.radius)))),
          avoid=new Set(seed.modules.filter(m=>current.cuts.includes(m.id)).map(m=>m.added.map(signature).sort().join(';'))),options=[];
         if(![...stations.values()].some(s=>s.length))continue;
         for(const pool of [skinPool,...(step===0?[supportPool]:[])])for(const q of pool(current,modes[step%2],avoid,seedAdvisor.guidance,bias).filter(q=>q.stationBias>0&&current.placements.length+q.m.added.length<=partsLimit&&(pool===skinPool?isSkin(q.m):isSupport(q.m))).slice(0,p.shortlist)){
           const v=seedAdvisor.addition(current.visual,q.m.added),x=assess(v,q.m.added.map(signature).sort().join(';'));stats.sourceTrials++;if(x.quality.valid)options.push({...x,m:q.m});
         }
         for(const x of frontier(options,p.auditLimit)){
           const next=state(audit([...current.modules,x.m]),{patchIds:current.patchIds,cuts:current.cuts,retained:current.retained,adjustments:[...current.adjustments,{kind:'addition',id:x.m.id}],kind:'joint-search'});if(!next)continue;
           if(JSON.stringify(next.visual.summary)!==JSON.stringify(x.visual.summary)||JSON.stringify(next.visual.nominalSummary)!==JSON.stringify(x.visual.nominalSummary)||JSON.stringify(next.visual.features)!==JSON.stringify(x.visual.features)||JSON.stringify(next.visual.nominalFeatures)!==JSON.stringify(x.visual.nominalFeatures)||JSON.stringify(next.windows)!==JSON.stringify(x.windows))throw Error('Joint feature incremental/full parity failed.');
           children.push(next);consider(next);
         }
       }
     }
     beam=frontier(children,p.width);stats.steps.push({step,children:children.length,frontier:beam.map(x=>({quality:x.quality,windows:x.windows,parts:x.placements.length}))});if(!beam.length)break;
   }
   const candidates=frontier(rows,p.maxDesigns).map(x=>({kind:'joint-feature-compensation',placements:x.placements,modules:x.modules,hullScore:x.hullScore,predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:seedAdvisor.featureScore(x.visual),deficit:x.deficit,quality:x.quality,joint:{repairHash:report.repairHash,targetIds:report.targets.map(t=>t.id),patchIds:x.patchIds,cuts:x.cuts,retained:x.retained,adjustments:x.adjustments,kind:x.kind,windows:x.windows},physicalFitCertified:false}));
   stats.sourceRasterCache=seedAdvisor.cacheStats();if(!candidates.length)stats.reason='No bounded joint design preserved both fixed target gains and the incumbent hull.';return {candidates,stats,policy:p,physicalFitCertified:false};
 }
 // Whole-vehicle beam across mixed skin/support branches on a fixed
 // independently rederived mechanical package. Each branch has a complete
 // exact dependency cut, and the two geometry bases protect all measured
 // views/features rather than optimizing one longitudinal panel at a time.
 const portfolioSearchPolicy=Object.freeze({maxModules:13,maxExtraParts:28,maxCut:3,maxCutSeeds:2,steps:3,width:3,proposalsPerPool:420,shortlistPerPool:14,auditsPerPool:3,maxDesigns:3,minimumGlobalGain:.15});
 // A dedicated mudguard may only be oriented as an upright side panel
 // beside an actual mounted tyre; no upside-down roof/fascia use and no
 // generic "arch-shaped" reward unrelated to the true axle station.
 const mudguards=new Set(['42531','2509','42545']);
 function mudguardStation(module,pkg){
   const parts=module.added.filter(p=>mudguards.has(p.part));if(!parts.length)return true;
   if(module.kind!=='mirror'||parts.length!==2||parts[0].part!==parts[1].part||!eq(parts[0].position,reflect(parts[1].position)))return false;
   const wheels=pkg.wheelReservations.filter(w=>w.id.startsWith('installed-')&&w.radial);
   return parts.every(raw=>{
     const p=C.place(raw);if(Math.abs(p.axis[2])!==1||Math.abs(p.along[0])!==1||p.axis[2]*p.along[0]!==1)return false;
     return wheels.some(w=>{const c=w.radial.center,r=w.radial.radius,half=(w.box.max[2]-w.box.min[2])/2;
       return p.position[2]*c[2]>0&&Math.abs(p.position[0]-c[0])<=.75&&Math.abs(p.position[2]-c[2])<=half+2&&p.position[1]>=c[1]-1&&p.position[1]<=c[1]+r+1;
     });
   });
 }
 // Search backwards from the real tyre and genuine skin bores, not forwards
 // from arbitrary available panel stations. Each hypothesis is deliberately
 // separate from a mounted module until all four contacts have been audited.
 const mudguardMountPolicy=Object.freeze({maxPosesPerAxlePart:4,maxExtraParts:22,maxModules:23,maxCut:3,maxSupportSteps:2,maxSupportChoices:3,maxAudits:124,maxDesigns:3,minimumGlobalGain:.15});
 function mudguardPoses(target,pkg,canUse=()=>true){
   const clear=screening(target,pkg,true),wheels=pkg.wheelReservations.filter(w=>w.id.startsWith('installed-')&&w.radial&&w.radial.center[2]>0).sort((a,b)=>a.radial.center[0]-b.radial.center[0]),rows=[],poses=[];
   for(const [i,w] of wheels.entries())for(const part of mudguards){
     if(!canUse(part)||!canUse('2780'))continue;
     const c=w.radial.center,r=w.radial.radius,half=(w.box.max[2]-w.box.min[2])/2,shape=C.place(raw('arch-template',part,[0,0,0],AXES[2],AXES[0])),opening=Math.min(...shape.def.skinRows.filter(q=>q[0]<=0&&q[2]>0).map(q=>q[1]/2)),
       role=(target.frontEnd==='left'?i===0:i===wheels.length-1)?'front':'rear',stats={role,part,tested:0,clear:0,rejected:{hull:0,wheel:0,bay:0,hostPlane:0},nearMiss:null},options=[],centerX=Math.round(c[0]*2)/2;
     if(!Number.isFinite(opening)||shape.ports.length!==2||!shape.ports.every(q=>isRound(q)&&axisOf(q.axis)===2))throw Error('Invalid mudguard geometry.');
     // Multiple offsets test both the wheel crown and the projected shoulder.
     // The whole concave solid (not a bounding rectangular block) must clear
     // both the reference and installed wheel reservations and every bay.
     for(const dx of [-.5,0,.5])for(let y=Math.ceil((c[1]+r-opening-1.5)*2)/2;y<=c[1]+r-opening+1.5+E;y+=.5)for(let z=Math.ceil((c[2]+half-1.5)*2)/2;z<=c[2]+half+2+E;z+=.5){
       if(z<=0)continue;
       const p=raw('planned-positive',part,[centerX+dx,y,z],AXES[2],AXES[0]),m=raw('planned-negative',part,reflect(p.position),mul(AXES[2],-1),mul(AXES[0],-1)),module={kind:'mirror',added:[p,m]};
       if(!mudguardStation(module,pkg))continue;
       stats.tested++;
       const placed=module.added.map(C.place),cells=placed.flatMap(I.cells),failed={hull:0,wheel:0,bay:0};
       for(const b of cells){
         if(!P.hullBox(target,b.box,true).inside)failed.hull++;
         if(pkg.wheelReservations.some(w=>C.cellOverlap(b,w)))failed.wheel++;
         if(pkg.zones.some(z=>z.status==='reserved'&&C.cellOverlap(b,{box:z.box})))failed.bay++;
       }
       const cost=Object.values(failed).reduce((a,b)=>a+b,0);
       if(cost){
         for(const k of Object.keys(failed))if(failed[k])stats.rejected[k]++;
         if(!stats.nearMiss||cost<stats.nearMiss.violations)stats.nearMiss={position:p.position,violations:cost,cells:failed};
         continue;
       }
       if(!placed.every(clear))throw Error('Mudguard screening disagrees with rejection attribution.');
       const contacts=module.added.flatMap(q=>C.place(q).ports.map(b=>({side:Math.sign(q.position[2]),index:b.index,center:sub(b.center,q.axis),axis:q.axis.slice()})));
       // All four desired host centres are exact depth-one bore locations.
       if(contacts.some(b=>b.center[2]*b.side<=0)){stats.rejected.hostPlane++;continue;}
       stats.clear++;options.push({role,part,axle:c[0],wheelId:w.id,skins:module.added,contacts,opening,cost:round(Math.abs(dx)*2+Math.abs(y+opening-c[1]-r)+Math.abs(z-c[2]-half))});
     }
     options.sort((a,b)=>a.cost-b.cost||signature(a.skins[0]).localeCompare(signature(b.skins[0])));
     rows.push(stats);poses.push(...options.slice(0,mudguardMountPolicy.maxPosesPerAxlePart));
   }
   return {poses,rows,physicalFitCertified:false};
 }
 function mudguardContacts(pose,placed,validation){
   const used=new Set(validation.mates.map(m=>m.host+':'+m.port)),ports=placed.flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id)));
   return pose.contacts.map(b=>({desired:b,host:ports.find(q=>eq(q.center,b.center)&&axisOf(q.axis)===axisOf(b.axis))??null}));
 }
 function mudguardModule(pose,placed,validation,id){
   const matches=mudguardContacts(pose,placed,validation);
   if(matches.some(x=>!x.host)||new Set(matches.map(x=>x.host.id)).size!==4)return null;
   const skins=pose.skins.map((p,i)=>({...p,id:id+'-body-'+i})),expected=[],pins=[];
   for(const [i,x] of matches.entries()){
     const side=x.desired.side>0?0:1,pin=raw(id+'-pin-'+i,'2780',add(x.host.center,mul(x.desired.axis,.5)),AXES[2],AXES[0]);
     pins.push(pin);expected.push({pin:pin.id,host:x.host.owner,hostPort:x.host.index,component:skins[side].id,componentPort:x.desired.index});
   }
   return {id,kind:'mirror',partId:pose.part,family:'curved-panel',added:[...skins,...pins],expected};
 }
 // Find an outgoing bore on an independently two-pin mounted support
 // BEFORE constructing it. No blind surface-score search or invented port.
 let cachedMountTemplates,cachedMountOffsets,cachedMountPalette,cachedMountPaletteOffsets;
 const mountExitPorts=new WeakMap();
 function mudguardSupportProposals(target,pose,placed,validation,canUse=()=>true){
   cachedMountTemplates??=templateCatalog(true);
   // Source-expanded angled supports have their own deliberately isolated lane.
   cachedMountPalette??=templateCatalog(true,false,true);cachedMountPaletteOffsets??=templateCatalog(true,true,true);
   cachedMountOffsets??=templateCatalog(true,true);
   const missing=mudguardContacts(pose,placed,validation).filter(x=>!x.host&&x.desired.side>0).map(x=>x.desired.center);
   if(!missing.length)return [];
   const pairs=[...anchorPairs(placed,validation,target,cachedMountTemplates).filter(q=>q.kind==='mirror').map(q=>[q,cachedMountTemplates]),...topologyPairs(placed,validation,target,cachedMountOffsets).filter(q=>q.kind==='offset-mirror').map(q=>[q,cachedMountOffsets]),...anchorPairs(placed,validation,target,cachedMountPalette).filter(q=>q.kind==='mirror').map(q=>[q,cachedMountPalette]),...topologyPairs(placed,validation,target,cachedMountPaletteOffsets).filter(q=>q.kind==='offset-mirror').map(q=>[q,cachedMountPaletteOffsets])],
    allowed=new Set(I.find('body-support').concat(I.find('cad-body-support'),I.find('cad-body-support-v123')).filter(q=>['beam','frame','connector'].includes(q.kind)||q.roles.some(r=>r.startsWith('cad-body-support'))).map(q=>q.id)),
    seen=new Set(),options=[];
   for(const [pair,templates] of pairs)for(const t of templates.get(pair.key)??[]){
     if(!allowed.has(t.part)||!canUse(t.part)||!canUse('2780'))continue;
     // Translation is known from the two anchors; derive unused exit holes.
     let exits=mountExitPorts.get(t);if(!exits){const p=C.place(raw('mount-template',t.part,[0,0,0],t.axis,t.along));exits=p.ports.filter(q=>isRound(q)&&axisOf(q.axis)===2&&!t.port.includes(q.index)).map(q=>q.center);mountExitPorts.set(t,exits);}
     const translation=sub(add(pair.hosts[0].center,pair.direction),t.a),
       count=missing.filter(x=>exits.some(q=>eq(add(q,translation),x))).length;
     if(!count)continue;
     const key=[t.part,translation.join(','),t.axis.join(','),t.along.join(','),pair.hosts.map(q=>q.id).join(',')].join('/');
     if(!seen.has(key)){seen.add(key);options.push({t,pair,count,key});}
   }
   return options.sort((a,b)=>b.count-a.count||a.t.extent.reduce((x,y)=>x*y,1)-b.t.extent.reduce((x,y)=>x*y,1)||a.key.localeCompare(b.key));
 }
 // Isolated inverse-mount calibration with the same exact prospective
 // geometry and contact validation as the mounted portfolio search.
 function mudguardMountCoupons(target,pkg,pose,rawParts,canUse=()=>true){
   const placed=rawParts.map(C.place),v=C.validateAssembly(rawParts),clear=screening(target,pkg,true),index=spatial(placed.flatMap(I.cells)),skins=pose.skins.map(C.place).flatMap(I.cells),out=[];
   function attempt(raw,parents,validation){
     const m=mudguardModule(pose,raw.map(C.place),validation,'arch-coupon-skin');if(!m||!candidateGeometry(m,spatial(raw.map(C.place).flatMap(I.cells)),clear))return;
     const placements=[...raw,...m.added],final=C.validateAssembly(placements),modules=[...parents,m];
     if(final.issues.some(q=>q.code!=='DISCONNECTED')||final.components.length!==v.components.length||!exact(final,modules.flatMap(q=>q.expected)))return;
     out.push({modules,placements,physicalFitCertified:false});
   }
   if(canUse('2780')&&mudguardStation({kind:'mirror',added:pose.skins},pkg)&&pose.skins.map(C.place).every(clear)){
     attempt(rawParts,[],v);
     if(!out.length)for(const [i,t] of mudguardSupportProposals(target,pose,placed,v,canUse).entries()){
       const m=propose(t.t,t.pair,'arch-coupon-support-'+i),ps=candidateGeometry(m,index,clear);if(!ps||ps.flatMap(I.cells).some(c=>skins.some(s=>C.cellOverlap(c,s))))continue;
       const all=[...rawParts,...m.added],a=C.validateAssembly(all);
       if(a.issues.some(q=>q.code!=='DISCONNECTED')||!exact(a,m.expected))continue;
       attempt(all,[m],a);if(out.length)break;
     }
   }
   return out;
 }
 function mountMudguards(target,pkg,base,verify,source,advisor,canUse){
   const policy=mudguardMountPolicy,initial=verifyMounted(target,base,source,verify),initialScore=score(initial.review),
    plan=mudguardPoses(target,pkg,canUse),stats={schema:'technic-mudguard-inverse-mount-v1',...plan,attempted:0,baseConflicts:0,cutBudgetRejected:0,missingHosts:0,fullAudits:0,supportProposals:0,supportAccepted:0,attached:0,gateReady:0,physicalFitCertified:false},
    clear=screening(target,pkg,true),graph=dependencies(source.modules,base.placements),owner=new Map(source.modules.flatMap(m=>m.added.map(p=>[p.id,m.id]))),
    initialPlaced=initial.placements.map(C.place),sourceIds=new Set(source.modules.map(m=>m.id)),partsLimit=source.placements.length+policy.maxExtraParts,rows=[],seen=new Set();
   if(initial.review.outsideHullVoxels!==0||advisor.geometryMode!=='source-triangle-union-v1'||!initial.placements.every(q=>canUse(q.part)))throw Error('Invalid mudguard incumbent.');
   const visual=advisor.assess(initial.placements);
   if(JSON.stringify(visual.summary)!==JSON.stringify(advisor.summary)||JSON.stringify(visual.nominalSummary)!==JSON.stringify(advisor.nominalSummary)||JSON.stringify(visual.features)!==JSON.stringify(advisor.featureSummary)||JSON.stringify(visual.nominalFeatures)!==JSON.stringify(advisor.nominalFeatureSummary))throw Error('Mudguard source guide not bound to incumbent.');
   function state(modules){
     if(stats.fullAudits>=policy.maxAudits||modules.length>policy.maxModules)return null;
     const placements=[...base.placements,...modules.flatMap(m=>m.added)];if(placements.length>partsLimit)return null;
     stats.fullAudits++;const audit=verify(placements);
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))return null;
     return {modules,placements,placed:placements.map(C.place),audit};
   }
   function attach(current,pose,cuts,id){
     const m=mudguardModule(pose,current.placed,current.audit.validation,id);
     if(!m||!candidateGeometry(m,spatial(current.placed.flatMap(I.cells)),clear))return false;
     const x=state([...current.modules,m]);if(!x)return false;
     const v=verifyMounted(target,base,x,()=>x.audit),hullScore=score(v.review);
     stats.attached++;
     const result=advisor.assess(x.placements),deficit=dualPanelDeficits(advisor,result),key=x.placements.map(signature).sort().join(';');
     if(v.review.outsideHullVoxels!==0||hullScore+E<initialScore||!deficit.valid||!deficit.gateReady||deficit.globalGain<policy.minimumGlobalGain||deficit.nominalGlobalGain<policy.minimumGlobalGain||seen.has(key))return true;
     seen.add(key);const retained=source.modules.filter(m=>!cuts.includes(m.id));
     if(JSON.stringify(x.modules.slice(0,retained.length))!==JSON.stringify(retained)||x.modules.slice(retained.length).some(m=>sourceIds.has(m.id)))throw Error('Mudguard search changed retained modules.');
     rows.push({...x,key,deficit,hullScore,removedModules:cuts,replacementModules:x.modules.slice(retained.length).map(m=>m.id),mudguard:{role:pose.role,part:pose.part,axle:pose.axle,wheelId:pose.wheelId,moduleId:m.id,position:pose.skins[0].position,contacts:pose.contacts},predictedIoUPercent:result.summary.weightedIoUPercent,predictedFeatureIoUPercent:advisor.featureScore(result),gateReady:true});return true;
   }
   for(const [i,pose] of plan.poses.entries()){
     if(stats.fullAudits>=policy.maxAudits)break;
     stats.attempted++;
     const skins=pose.skins.map(C.place).flatMap(I.cells),colliders=initialPlaced.filter(p=>I.cells(p).some(c=>skins.some(s=>C.cellOverlap(c,s))));
     if(colliders.some(p=>!owner.has(p.id))){stats.baseConflicts++;continue;}
     const cuts=[...new Set(colliders.flatMap(p=>descendantClosure(graph,owner.get(p.id))))].sort();
     if(cuts.length>policy.maxCut){stats.cutBudgetRejected++;continue;}
     const seed=state(source.modules.filter(m=>!cuts.includes(m.id)));if(!seed)continue;
     let current=[seed];
     for(let step=0;step<=policy.maxSupportSteps&&current.length;step++){
       const next=[];
       for(const [j,x] of current.entries()){
         const prefix='body-mudguard-mount-'+i+'-'+step+'-'+j;
         if(attach(x,pose,cuts,prefix+'-skin'))continue;
         stats.missingHosts++;
         if(step===policy.maxSupportSteps)continue;
         const missing=mudguardContacts(pose,x.placed,x.audit.validation).filter(q=>!q.host).length,
          offers=mudguardSupportProposals(target,pose,x.placed,x.audit.validation,canUse),index=spatial(x.placed.flatMap(I.cells));
         stats.supportProposals+=offers.length;
         for(const [k,t] of offers.entries()){
           if(next.length>=policy.maxSupportChoices||stats.fullAudits>=policy.maxAudits)break;
           const m=propose(t.t,t.pair,prefix+'-support-'+k),parts=candidateGeometry(m,index,clear);
           if(!parts||parts.flatMap(I.cells).some(c=>skins.some(s=>C.cellOverlap(c,s))))continue;
           const n=state([...x.modules,m]);if(!n||mudguardContacts(pose,n.placed,n.audit.validation).filter(q=>!q.host).length>=missing)continue;
           stats.supportAccepted++;next.push(n);
         }
       }
       current=next;
     }
   }
   stats.gateReady=rows.length;stats.sourceRasterCache=advisor.cacheStats();delete stats.poses;
   if(!rows.length)stats.reason=!plan.poses.length?'No genuine upright mudguard pose satisfies the fixed hull, wheel and bay reservations.':'No exact mounted mudguard revision passed the bounded dual-geometry improvement gate.';
   return {candidates:selectPanelFrontier(rows,policy.maxDesigns).map(x=>({kind:'portfolio-axle-mudguard',placements:x.placements,modules:x.modules,hullScore:x.hullScore,removedModules:x.removedModules,replacementModules:x.replacementModules,mudguard:x.mudguard,predictedIoUPercent:x.predictedIoUPercent,predictedFeatureIoUPercent:x.predictedFeatureIoUPercent,deficit:x.deficit,gateReady:true,physicalFitCertified:false})),stats,policy,physicalFitCertified:false};
 }
 // v1.26: an axle-local atlas of exact compact component poses. Unlike
 // a generic panel-gain search, every segment must occupy sampled volume
 // in the installed tyre's upper shoulder ring and stay inside the hull.
 const segmentedArchPolicy=Object.freeze({maxModules:25,maxExtraParts:30,maxCut:3,cutSeeds:1,steps:3,width:3,maxCoarse:240,sourceTrialsPerState:16,auditsPerState:4,maxDesigns:3,minimumGlobalGain:.15,minimumArchGain:.25,minimumWitnessCells:2});
 function installedArcs(target,pkg){
   const wheels=pkg.wheelReservations.filter(w=>w.id.startsWith('installed-')&&w.radial&&w.radial.center[2]>0).sort((a,b)=>a.radial.center[0]-b.radial.center[0]);
   return wheels.map((w,i)=>({role:(target.frontEnd==='left'?i===0:i===wheels.length-1)?'front':'rear',axle:w.radial.center[0],wheelId:w.id,center:w.radial.center.slice(),radius:w.radial.radius,half:(w.box.max[2]-w.box.min[2])/2,frontSign:target.frontEnd==='left'?1:-1}));
 }
 function arcSector(arc,p){
   const dx=(p[0]-arc.center[0])*arc.frontSign,dy=p[1]-arc.center[1],r=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
   if(r<arc.radius+.1||r>arc.radius+3.5||angle<15||angle>165||p[2]<Math.max(.5,arc.center[2]-arc.half-.25)||p[2]>arc.center[2]+arc.half+.75)return null;
   return angle>120?'leading':angle>=60?'crown':'trailing';
 }
 function segmentModuleAllowed(module){
   return ['mirror','offset-mirror'].includes(module.kind)&&!module.added.some(q=>mudguards.has(q.part))&&module.added.filter(q=>q.part!=='2780').every(q=>{const b=cellBounds(C.place(q));return b.max.every((n,i)=>n-b.min[i]<=9.1);});
 }
 function segmentWitness(module,arcs){
   if(!['mirror','offset-mirror'].includes(module.kind)||module.added.some(q=>mudguards.has(q.part)))return [];
   const parts=module.added.filter(q=>q.part!=='2780').map(C.place),out=[];
   if(parts.length!==2)return [];
   for(const arc of arcs){
     const sets={leading:new Set(),crown:new Set(),trailing:new Set()};
     for(const p of parts)for(const {box} of p.cells){
       const lo=box.min.map(v=>Math.floor(v*2)),hi=box.max.map(v=>Math.ceil(v*2));
       for(let x=lo[0];x<hi[0];x++)for(let y=lo[1];y<hi[1];y++)for(let z=Math.max(0,lo[2]);z<hi[2];z++){
         const q=[x,y,z].map(v=>(v+.5)*.5);
         if(q.some((v,i)=>v<box.min[i]-E||v>=box.max[i]-E))continue;
         const sector=arcSector(arc,q);if(sector)sets[sector].add(x+','+y+','+z);
       }
     }
     const sectors=Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,v.size]).filter(([,n])=>n>=segmentedArchPolicy.minimumWitnessCells));
     if(Object.keys(sectors).length)out.push({role:arc.role,axle:arc.axle,wheelId:arc.wheelId,moduleId:module.id,partId:module.partId,sectors});
   }
   return out;
 }
 function segmentedArchEvidence(modules,arcs,newIds=modules.map(m=>m.id)){
   return arcs.map(arc=>{
     const segments=modules.flatMap(m=>segmentWitness(m,[arc])),sectors=[...new Set(segments.flatMap(s=>Object.keys(s.sectors)))].sort(),newSegments=segments.filter(s=>newIds.includes(s.moduleId)),newSectors=[...new Set(newSegments.flatMap(s=>Object.keys(s.sectors)))].sort(),
       span=sectors.length>=2&&sectors.includes('crown'),shared=newSectors.filter(k=>newSegments.filter(s=>s.sectors[k]).length>=2),
       // A low bonnet/deck may have no measurable crown. A pair of fresh
       // segments in a single shoulder is still a coordinated partial
       // repair, but is never advertised as an entire completed arch.
       targetSectors=span?newSectors:shared;
     return {role:arc.role,axle:arc.axle,wheelId:arc.wheelId,segments,sectors,newModuleIds:newSegments.map(s=>s.moduleId),newSectors,targetSectors,coverageKind:span?'crown-and-shoulder-span':'partial-multi-piece-shoulder',completeArch:false};
   }).filter(a=>a.newModuleIds.length>=1&&a.segments.length>=2&&a.targetSectors.length>0);
 }
 let segmentMaps;
 const segmentBounds=new WeakMap();
 function segmentTemplates(){
   if(segmentMaps)return segmentMaps;
   const merge=(...maps)=>{const m=new Map();for(const map of maps)for(const [k,v] of map){if(!m.has(k))m.set(k,[]);m.get(k).push(...v.filter(t=>!mudguards.has(t.part)&&Math.max(...t.extent)<=9.1));}return m;};
   return segmentMaps={straight:merge(templateCatalog(true),templateCatalog(true,false,true),templateCatalog(true,false,'skin')),offset:merge(templateCatalog(true,true),templateCatalog(true,true,true),templateCatalog(true,true,'skin'))};
 }
 function segmentMountAtlas(target,pkg,placed,validation,arc,stations,canUse,stats,id){
   const maps=segmentTemplates(),pairs=[...anchorPairs(placed,validation,target,maps.straight).filter(q=>q.kind==='mirror').map(q=>[q,maps.straight]),...topologyPairs(placed,validation,target,maps.offset).filter(q=>q.kind==='offset-mirror').map(q=>[q,maps.offset])],
    points=stations.map(s=>s.position),seen=new Set(),coarse=[],clear=screening(target,pkg),index=spatial(placed.flatMap(I.cells));
   // Arc geometry contributes a deterministic backup for sparse observed
   // stations, not additional photographic evidence. Candidates still
   // need measured-sector gain on both independent visual bases.
   for(const angle of [35,60,90,120,145])for(const offset of [.75,1.75,2.75]){
     const a=angle*Math.PI/180,r=arc.radius+offset,p=[arc.center[0]+Math.cos(a)*r*arc.frontSign,arc.center[1]+Math.sin(a)*r,arc.center[2]-.75];
     if(P.hullBox(target,{min:p.map(n=>n-.25),max:p.map(n=>n+.25)},true).inside)points.push(p);
   }
   if(!points.length||!canUse('2780'))return [];
   const distance=(p,lo,hi)=>Math.hypot(...p.map((v,i)=>Math.max(lo[i]-v,0,v-hi[i])));
   for(const [pair,map] of pairs)for(const t of map.get(pair.key)||[]){
     if(!canUse(t.part))continue;
     let b=segmentBounds.get(t);if(!b){b=cellBounds(C.place(raw('segment-template',t.part,[0,0,0],t.axis,t.along)));segmentBounds.set(t,b);}
     const at=sub(add(pair.hosts[0].center,pair.direction),t.a),lo=add(b.min,at),hi=add(b.max,at);
     if(hi[2]<arc.center[2]-2.5||lo[0]>arc.axle+arc.radius+4||hi[0]<arc.axle-arc.radius-4||hi[1]<arc.center[1]+.5)continue;
     const ds=points.map(p=>distance(p,lo,hi)),near=Math.min(...ds),hits=ds.filter(d=>d<=.65).length;
     if(near>3.0)continue;
     const key=[t.part,at.join(','),t.axis.join(','),t.along.join(','),pair.hosts.map(h=>h.id).join(',')].join('|');
     if(seen.has(key))continue;seen.add(key);coarse.push({t,pair,key,near,hits,kind:t.kind});stats.atlasPoses++;
   }
   const rank=(a,b)=>b.hits-a.hits||a.near-b.near||a.t.extent.reduce((n,x)=>n*x,1)-b.t.extent.reduce((n,x)=>n*x,1)||a.key.localeCompare(b.key),
    lanes=new Map(),chosen=[],keys=new Set();
   for(const q of coarse.sort(rank)){const k=q.kind+'-'+q.t.part;if(!lanes.has(k))lanes.set(k,[]);lanes.get(k).push(q);}
   // Reserve trial capacity for curved skins, angled rails and straight
   // supports rather than allowing a long beam to dominate the atlas.
   const addChoice=q=>{if(q&&!keys.has(q.key)&&chosen.length<segmentedArchPolicy.maxCoarse){chosen.push(q);keys.add(q.key);}};
   for(let i=0;i<8;i++)for(const lane of lanes.values())addChoice(lane[i]);
   for(const q of coarse)addChoice(q);
   const result=[],geometryKeys=new Set();
   for(const [i,q] of chosen.entries()){
     stats.proposals++;
     const m=propose(q.t,q.pair,id+'-'+i),parts=candidateGeometry(m,index,clear);
     if(!parts){stats.screenRejected++;continue;}
     const key=m.added.map(signature).sort().join(';');if(geometryKeys.has(key))continue;
     const witness=segmentWitness(m,[arc]),reachable=parts.filter(p=>!p.rod).flatMap(p=>p.ports.filter(isRound)).filter(b=>b.center[2]>0).some(b=>points.some(p=>Math.hypot(...sub(b.center,p))<=3));
     if(!witness.length&&!reachable)continue;
     geometryKeys.add(key);result.push({m,witness,key,reach:reachable,near:q.near,hits:q.hits});
   }
   stats.cleared+=result.length;return result.sort((a,b)=>Number(!!b.witness.length)-Number(!!a.witness.length)||b.hits-a.hits||a.near-b.near||a.key.localeCompare(b.key));
 }
 function segmentedArches(target,pkg,base,verify,source,advisor,focusPlan,canUse){
   const p=segmentedArchPolicy,initial=verifyMounted(target,base,source,verify),minimumHull=score(initial.review),arcs=installedArcs(target,pkg),stats={schema:'technic-segmented-arch-v1',atlasPoses:0,proposals:0,screenRejected:0,cleared:0,sourceTrials:0,fullAudits:0,composed:0,gateReady:0,lanes:[],physicalFitCertified:false},
    original=advisor.assess(initial.placements),graph=dependencies(source.modules,base.placements),sourceIds=new Set(source.modules.map(m=>m.id)),partsLimit=source.placements.length+p.maxExtraParts,rows=[],seen=new Set(),fingerprint=r=>r.map(signature).sort().join(';');
   if(initial.review.outsideHullVoxels!==0||advisor.geometryMode!=='source-triangle-union-v1'||!initial.placements.every(q=>canUse(q.part))||focusPlan.report.schema!=='technic-arch-segment-demand-v1'||focusPlan.report.targets.length>6||typeof focusPlan.check!=='function'||JSON.stringify(original.summary)!==JSON.stringify(advisor.summary)||JSON.stringify(original.nominalSummary)!==JSON.stringify(advisor.nominalSummary)||JSON.stringify(original.features)!==JSON.stringify(advisor.featureSummary)||JSON.stringify(original.nominalFeatures)!==JSON.stringify(advisor.nominalFeatureSummary))throw Error('Invalid segmented arch parent evidence.');
   function audited(modules,removed){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)];
     if(modules.length>p.maxModules||placements.length>partsLimit)return null;
     const audit=verify(placements);stats.fullAudits++;
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))return null;
     const v=verifyMounted(target,base,{placements,modules},()=>audit);
     if(v.review.outsideHullVoxels!==0)return null;
     return {modules,placements:v.placements,placed:v.placements.map(C.place),audit,removed,hullScore:score(v.review),key:fingerprint(v.placements),visual:advisor.assess(v.placements)};
   }
   for(const arc of arcs){
     const targets=focusPlan.report.targets.filter(t=>t.role===arc.role),stations=targets.flatMap(t=>supportStations({schema:'technic-support-demand-v1',stations:t.stations},pkg).filter(q=>!q.blocked)),log={role:arc.role,axle:arc.axle,targetIds:targets.map(t=>t.id),stations:stations.length,steps:[]};stats.lanes.push(log);
     if(!targets.length)continue;
     const before=new Map(targets.map(t=>[t.id,focusPlan.measure(t.id,original)]));
     function quality(visual){
       const deficit=dualPanelDeficits(advisor,visual),wins=targets.map(t=>{const a=before.get(t.id),b=focusPlan.measure(t.id,visual);return {id:t.id,source:round(b.source-a.source),nominal:round(b.nominal-a.nominal),valid:[a.source,a.nominal,b.source,b.nominal].every(Number.isFinite)};}).filter(q=>q.valid).sort((a,b)=>Math.min(b.source,b.nominal)-Math.min(a.source,a.nominal)||a.id.localeCompare(b.id)),gain=wins.length?Math.min(wins[0].source,wins[0].nominal):-100;
       return {deficit,wins,gain};
     }
     const rank=(a,b)=>Number(!a.deficit.valid)-Number(!b.deficit.valid)||(a.deficit.worst??1e6)-(b.deficit.worst??1e6)||b.gain-a.gain||b.deficit.globalGain-a.deficit.globalGain||a.key.localeCompare(b.key),local=(a,b)=>b.gain-a.gain||rank(a,b),fresh=x=>x.modules.filter(m=>!sourceIds.has(m.id)),progress=x=>{const ws=fresh(x).flatMap(m=>segmentWitness(m,[arc]));return ws.length*3+new Set(ws.flatMap(w=>Object.keys(w.sectors))).size;},composeRank=(a,b)=>b.progress-a.progress||rank(a,b);
     function consider(x){
       const q=quality(x.visual),evidence=segmentedArchEvidence(x.modules,[arc],fresh(x).map(m=>m.id));if(!evidence.length)return;
       stats.composed++;const witnessed=q.wins.filter(w=>evidence[0].targetSectors.includes(w.id.split('-').at(-1))),goal=witnessed.find(w=>Math.min(w.source,w.nominal)>=p.minimumArchGain&&focusPlan.check(original,x.visual,[w.id]).ok);if(!goal||!q.deficit.gateReady||q.deficit.globalGain<p.minimumGlobalGain||q.deficit.nominalGlobalGain<p.minimumGlobalGain||x.hullScore+E<minimumHull||seen.has(x.key))return;
       const retained=source.modules.filter(m=>!x.removed.includes(m.id));
       if(JSON.stringify(x.modules.slice(0,retained.length))!==JSON.stringify(retained))throw Error('Segmented arch changed retained modules.');
       seen.add(x.key);rows.push({...x,...q,evidence,targetId:goal.id});
     }
     let beam=[audited(source.modules,[])].filter(Boolean);
     const cuts=source.modules.map(m=>({id:m.id,ids:descendantClosure(graph,m.id),w:segmentWitness(m,[arc]).reduce((n,s)=>n+Object.values(s.sectors).reduce((a,b)=>a+b,0),0)})).filter(c=>c.w>0&&c.ids.length<=p.maxCut).sort((a,b)=>b.w-a.w||a.ids.length-b.ids.length||a.id.localeCompare(b.id));
     for(const c of cuts.slice(0,p.cutSeeds)){const x=audited(source.modules.filter(m=>!c.ids.includes(m.id)),c.ids);if(x)beam.push(x);}
     for(let step=0;step<p.steps&&beam.length;step++){
       const children=[];
       for(const [j,current] of beam.entries()){
         const atlas=segmentMountAtlas(target,pkg,current.placed,current.audit.validation,arc,stations,canUse,stats,'body-arc-'+arc.role+'-'+step+'-'+j),front=[];
         const diverse=new Map();for(const q of atlas){const key=q.m.partId+'|'+q.witness.flatMap(w=>Object.keys(w.sectors)).join(',');if(!diverse.has(key))diverse.set(key,q);}
         const short=[];for(const q of [...diverse.values(),...atlas])if(!short.includes(q)&&short.length<p.sourceTrialsPerState&&current.placements.length+q.m.added.length<=partsLimit)short.push(q);
         for(const q of short){const v=advisor.addition(current.visual,q.m.added),z=quality(v);stats.sourceTrials++;if(z.deficit.valid)front.push({...q,...z,visual:v,progress:progress({...current,modules:[...current.modules,q.m]})});}
         const picks=[],keys=new Set(),add=x=>{if(x&&!keys.has(x.key)&&picks.length<p.auditsPerState){keys.add(x.key);picks.push(x);}};
         add(front.slice().sort(rank)[0]);add(front.slice().sort(local)[0]);add(front.slice().sort(composeRank)[0]);add(front.filter(q=>!q.witness.length&&q.reach).sort(rank)[0]);for(const q of front.slice().sort(rank))add(q);
         for(const q of picks){
           const x=audited([...current.modules,q.m],current.removed);if(!x)continue;
           if(JSON.stringify(x.visual.summary)!==JSON.stringify(q.visual.summary)||JSON.stringify(x.visual.nominalSummary)!==JSON.stringify(q.visual.nominalSummary)||JSON.stringify(x.visual.features)!==JSON.stringify(q.visual.features)||JSON.stringify(x.visual.nominalFeatures)!==JSON.stringify(q.visual.nominalFeatures))throw Error('Segmented arc incremental/full parity failed.');
           const z=quality(x.visual);children.push({...x,...z,progress:progress(x)});consider(x);
         }
       }
       const selected=[],keys=new Set(),push=x=>{if(x&&!keys.has(x.key)&&selected.length<p.width){selected.push(x);keys.add(x.key);}};
       push(children.slice().sort(rank)[0]);push(children.slice().sort(local)[0]);push(children.slice().sort(composeRank)[0]);for(const x of children.slice().sort(rank))push(x);
       beam=selected;log.steps.push({step:step+1,children:children.length,frontier:beam.map(x=>({gain:x.gain,wins:x.wins,deficit:x.deficit,modules:fresh(x).length,freshWitness:fresh(x).flatMap(m=>segmentWitness(m,[arc])),witness:segmentedArchEvidence(x.modules,[arc],fresh(x).map(m=>m.id))}))});
     }
   }
   const finalists=selectPanelFrontier(rows,p.maxDesigns);stats.gateReady=rows.length;stats.sourceRasterCache=advisor.cacheStats();
   if(!finalists.length)stats.reason='No mounted multi-segment revision passed the bounded dual-geometry and local axle gain gates.';
   return {candidates:finalists.map(x=>({kind:'portfolio-segmented-arch',placements:x.placements,modules:x.modules,hullScore:x.hullScore,removedModules:x.removed,replacementModules:x.modules.filter(m=>!sourceIds.has(m.id)).map(m=>m.id),archSegments:{evidence:x.evidence,targetId:x.targetId,repairHash:focusPlan.report.repairHash},predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:advisor.featureScore(x.visual),deficit:x.deficit,physicalFitCertified:false})),stats,policy:p,physicalFitCertified:false};
 }
 // A dedicated atlas for the paired moulds: the ordinary bounded station
 // sampler may never visit the long bore spans or the recessed side faces
 // needed by handed components. Rank every compatible mirrored pair pose
 // against fixed-view residual hypotheses, then reserve capacity by mould
 // and longitudinal region before the exact collision/port audit.
 function handedAtlasPool(target,sample,clear,stats,canUse,templates,advisor){
   let counter=0;const poseBounds=new WeakMap();
   return (current,mode,avoid)=>{
     const points=advisor.localDemand(target,current.visual,current.visual).report.stations,coarse=[],keys=new Set();
     if(!points.length||!canUse('2780'))return [];
     const pairs=anchorPairs(current.placed,current.audit.validation,target,templates).filter(p=>p.kind==='mirror'),length=target.dimensions.lengthStuds,width=target.dimensions.widthStuds,height=target.dimensions.heightStuds;
     for(const pair of pairs)for(const t of templates.get(pair.key)||[]){
       if(!t.mirror.part||!canUse(t.part)||!canUse(t.mirror.part))continue;
       let b=poseBounds.get(t);if(!b){b=cellBounds(C.place(raw('handed-template',t.part,[0,0,0],t.axis,t.along)));poseBounds.set(t,b);}
       const at=sub(add(pair.hosts[0].center,pair.direction),t.a),lo=add(at,b.min),hi=add(at,b.max);
       if(lo[0]<-.25||hi[0]>length+.25||lo[1]<-.25||hi[1]>height+.25||lo[2]<-width/2-.25||hi[2]>width/2+.25)continue;
       const key=[t.part,at.join(','),t.axis.join(','),t.along.join(','),pair.hosts.map(h=>h.id).join(',')].join('|');
       if(keys.has(key))continue;keys.add(key);
       let near=Infinity,hits=0;for(const q of points){const d=Math.hypot(...q.position.map((v,i)=>Math.max(lo[i]-v,0,v-hi[i])));near=Math.min(near,d);if(d<=.75)hits+=q.strength;}
       coarse.push({pair,t,key,near,hits});stats.handedAtlasPoses++;
     }
     const rank=(a,b)=>b.hits-a.hits||a.near-b.near||a.key.localeCompare(b.key),lanes=new Map(),selected=[],chosen=new Set();
     for(const q of coarse.sort(rank)){const k=q.t.part+'|'+q.pair.region;if(!lanes.has(k))lanes.set(k,[]);lanes.get(k).push(q);}
     const take=q=>{if(q&&!chosen.has(q.key)&&selected.length<480){selected.push(q);chosen.add(q.key);}};
     for(let i=0;i<12;i++)for(const lane of lanes.values())take(lane[i]);
     for(const q of coarse)take(q);
     const index=spatial(current.placed.flatMap(I.cells)),out=[],seen=new Set(),id='body-handed-atlas-'+counter++;
     for(const q of selected){
       stats.proposals++;stats.handedAtlasScreened++;
       const m=propose(q.t,q.pair,id),key=m.added.map(signature).sort().join(';');if(avoid.has(key)||seen.has(key))continue;seen.add(key);
       const parts=candidateGeometry(m,index,clear);if(!parts){stats.screenRejected++;continue;}
       const samples=sample.samples(parts),gain=sample.gain(samples,current.coverage,mode,parts)/Math.sqrt(m.added.length);
       out.push({m,parts,samples,gain,region:q.pair.region});stats.handedAtlasCleared++;
     }
     return out;
   };
 }
 // v1.28: target-first long tapered and compact handed skin mounting. An exit station is
 // only a hypothesis from an actual two-pin mirrored beam recipe until
 // that recipe passes the same exact full-volume and contact checks.
 const panelCarrierPolicy=Object.freeze({maxModules:32,maxExtraParts:24,maxCut:3,cutSeeds:2,maxPoses:1600,maxSupportChoices:16,maxMounts:44,maxAudits:32,maxDesigns:3,minimumGlobalGain:.15});
 const carrierSkinIds=new Set(['2438','2442','61071','61070','4527','5426','67142','68196']),carrierBeamIds=new Set(Object.values(beams));
 let carrierSkinTemplates,carrierBeamTemplates;
 const carrierTemplatePorts=new WeakMap(),carrierSkinBounds=new WeakMap();
 function carrierSkinWitness(modules,newIds=modules.map(m=>m.id)){
   const newSet=new Set(newIds),fresh=modules.filter(m=>newSet.has(m.id)),skins=fresh.filter(m=>carrierSkinIds.has(m.partId)&&carrierSkinIds.has(m.mirrorPartId)),w=[];
   for(const skin of skins){
     const support=fresh.filter(m=>m.id!==skin.id&&m.kind==='mirror'&&carrierBeamIds.has(m.partId)),byPiece=new Map(support.flatMap(m=>m.added.filter(p=>p.part!=='2780').map(p=>[p.id,m.id]))),
      seats=skin.expected.filter(e=>byPiece.has(e.host)).map(e=>({supportId:byPiece.get(e.host),host:e.host,hostPort:e.hostPort,component:e.component,componentPort:e.componentPort,pin:e.pin})),
      ids=[...new Set(seats.map(e=>e.supportId))].sort(),placed=new Map([...support,skin].flatMap(m=>m.added.filter(p=>p.part!=='2780').map(p=>[p.id,C.place(p)]))),host=e=>placed.get(e.host)?.ports[e.hostPort],component=e=>placed.get(e.component)?.ports[e.componentPort],mirrored=seats.every(e=>{const a=host(e),b=component(e);return a&&b&&seats.some(f=>e.pin!==f.pin&&e.supportId===f.supportId&&host(f)&&component(f)&&eq(reflect(a.center),host(f).center)&&eq(reflect(b.center),component(f).center)&&axisOf(a.axis)===axisOf(host(f).axis)&&axisOf(b.axis)===axisOf(component(f).axis)&&a.center[2]*host(f).center[2]<0);});
     if(!mirrored||ids.length<1||ids.length>2||ids.length!==support.length||fresh.length!==support.length+1||seats.length<2||skin.added.filter(p=>p.part!=='2780').some(p=>!seats.some(e=>e.component===p.id)))continue;
     const pc=skin.added.filter(p=>p.part!=='2780')[0],points=skin.expected.filter(e=>e.component===pc.id).map(e=>placed.get(pc.id).ports[e.componentPort]?.center);
     if(points.length!==2||points.some(p=>!p))continue;const spanStuds=Math.hypot(...sub(points[0],points[1]));if(![2,12].includes(spanStuds))continue;
     w.push({skinModuleId:skin.id,partIds:[skin.partId,skin.mirrorPartId],spanStuds,supportModuleIds:ids,seats,physicalFitCertified:false});
   }
   return w;
 }
 function mirroredFree(placed,validation){
   const used=new Set(validation.mates.map(m=>m.host+':'+m.port)),all=placed.flatMap(p=>p.ports.filter(q=>isRound(q)&&!used.has(q.id))),lookup=new Map(all.map(q=>[portKey(q.center,q.axis),q]));
   return {lookup,positive:all.filter(q=>q.center[2]>0&&lookup.has(portKey(reflect(q.center),q.axis)))};
 }
 function panelCarrierAtlas(target,pkg,placed,validation,stations,canUse,stats,id){
   carrierBeamTemplates??=new Map([...templateCatalog(true)].map(([k,v])=>[k,v.filter(t=>carrierBeamIds.has(t.part))]).filter(([,v])=>v.length));
   carrierSkinTemplates??=new Map([...templateCatalog(true,false,'handed')].map(([k,v])=>[k,v.filter(t=>carrierSkinIds.has(t.part))]).filter(([,v])=>v.length));
   if(!stations.length||!canUse('2780'))return [];
   const free=mirroredFree(placed,validation),sites=new Map(free.positive.map(q=>[portKey(q.center,q.axis),{center:q.center,axis:q.axis,real:true,offers:[]}])) ,offers=[],offerKeys=new Set(),
    clear=screening(target,pkg),occupied=spatial(placed.flatMap(I.cells)),cache=new Map(),dims=target.dimensions,inside=q=>q[0]>=-.25&&q[0]<=dims.lengthStuds+.25&&q[1]>=-.25&&q[1]<=dims.heightStuds+.25&&q[2]>0&&q[2]<=dims.widthStuds/2+.25;
   // Enumerate actual two-pin support recipes once; index their unoccupied
   // outgoing holes. Never create a free-floating support or infer a bore.
   for(const pair of anchorPairs(placed,validation,target,carrierBeamTemplates).filter(p=>p.kind==='mirror'))for(const t of carrierBeamTemplates.get(pair.key)||[]){
     if(!canUse(t.part))continue;
     const at=sub(add(pair.hosts[0].center,pair.direction),t.a),k=[t.part,at.join(','),t.axis.join(','),t.along.join(','),pair.hosts.map(h=>h.id).join(',')].join('|');
     if(offerKeys.has(k))continue;offerKeys.add(k);
     let ports=carrierTemplatePorts.get(t);if(!ports){ports=C.place(raw('carrier-template',t.part,[0,0,0],t.axis,t.along)).ports.filter(q=>isRound(q)&&!t.port.includes(q.index));carrierTemplatePorts.set(t,ports);}
     const exits=ports.map(q=>({center:add(at,q.center),axis:q.axis})).filter(q=>inside(q.center)&&!free.lookup.has(portKey(q.center,q.axis)));
     if(!exits.length)continue;
     // Geometry is certified only as a nominal prospective mount. Build
     // the exit atlas from screen-cleared supports, not virtual free holes.
     stats.carrierOffers++;const index=stats.carrierOffers,m=propose(t,pair,id+'-carrier-'+index),parts=candidateGeometry(m,occupied,clear);stats.supportScreened++;
     if(!parts)continue;stats.supportClear++;
     const offer={t,pair,key:k,index,exitKeys:exits.map(q=>portKey(q.center,q.axis))};offers.push(offer);cache.set(index,{m,parts});
     for(const q of exits){const k=portKey(q.center,q.axis);if(!sites.has(k))sites.set(k,{...q,real:false,offers:[]});sites.get(k).offers.push(offer);}
   }
   stats.exitStations+=sites.size;
   const points=stations.map(s=>s.position),coarse=[],keys=new Set();
   for(const a of sites.values())for(let k=0;k<3;k++){
     const j=axisOf(a.axis);if(k===j)continue;
     for(const span of [12,2]){const delta=mul(AXES[k],span),other=sites.get(portKey(add(a.center,delta),a.axis));if(!other||a.real&&other.real)continue;
     const key=pairKey(j,delta);
     for(const sign of j===2?[1]:[1,-1])for(const t of carrierSkinTemplates.get(key)||[]){
       if(!canUse(t.part)||!canUse(t.mirror.part))continue;
       const direction=mul(AXES[j],sign),origin=sub(add(a.center,direction),t.a);
       let bounds=carrierSkinBounds.get(t);if(!bounds){bounds=cellBounds(C.place(raw('carrier-skin-template',t.part,[0,0,0],t.axis,t.along)));carrierSkinBounds.set(t,bounds);}
       const lo=add(origin,bounds.min),hi=add(origin,bounds.max);
       if(lo[0]<-.25||hi[0]>dims.lengthStuds+.25||lo[1]<-.25||hi[1]>dims.heightStuds+.25||lo[2]<-.25||hi[2]>dims.widthStuds/2+.25)continue;
       const poseKey=[t.part,origin.join(','),t.axis.join(','),t.along.join(','),a.center.join(','),other.center.join(',')].join('|');
       if(keys.has(poseKey))continue;keys.add(poseKey);
       let near=Infinity,hits=0;for(const q of points){const d=Math.hypot(...q.map((v,i)=>Math.max(lo[i]-v,0,v-hi[i])));near=Math.min(near,d);if(d<=.75)hits++;}
       // Only near measured residuals. A prospective pose is not evidence.
       if(near>4)continue;
       const common=!a.real&&!other.real?a.offers.filter(o=>o.exitKeys.includes(portKey(other.center,other.axis))):[],missing=[a,other].filter(q=>!q.real).length,
         minSupports=missing===1||common.length?1:2,region=Math.min(2,Math.max(0,Math.floor((lo[0]+hi[0])/2/dims.lengthStuds*3)));
       coarse.push({a,b:other,t,key:poseKey,direction,origin,near,hits,minSupports,common,region,span});stats.panelPoses++;
     }
     }
   }
   const rank=(a,b)=>b.hits-a.hits||a.near-b.near||b.span-a.span||a.minSupports-b.minSupports||a.key.localeCompare(b.key),lanes=new Map(),selected=[],selectedKeys=new Set();
   for(const q of coarse.sort(rank)){const k=q.t.part+'|'+q.region+'|'+axisOf(q.direction)+'|'+q.minSupports;if(!lanes.has(k))lanes.set(k,[]);lanes.get(k).push(q);}
   const take=q=>{if(q&&!selectedKeys.has(q.key)&&selected.length<panelCarrierPolicy.maxPoses){selected.push(q);selectedKeys.add(q.key);}};
   for(let i=0;i<4;i++)for(const lane of lanes.values())take(lane[i]);
   for(const q of coarse)take(q);
   const out=[],fingerprints=new Set();
   const support=o=>cache.get(o.index);
   const offerRank=(a,b)=>a.t.extent.reduce((s,n)=>s*n,1)-b.t.extent.reduce((s,n)=>s*n,1)||a.key.localeCompare(b.key);
   function actualSkin(q,all,allValidation,prefix){
     const ports=mirroredFree(all,allValidation).lookup,hosts=[q.a.center,q.b.center,reflect(q.a.center),reflect(q.b.center)].map(c=>ports.get(portKey(c,q.a.axis)));
     if(hosts.some(h=>!h)||new Set(hosts.map(h=>h.id)).size!==4)return null;
     return propose(q.t,{kind:'mirror',direction:q.direction,hosts},prefix);
   }
   for(const [i,q] of selected.entries()){
     if(out.length>=panelCarrierPolicy.maxMounts)break;
     if(q.span===2&&out.filter(x=>x.witness.spanStuds===2).length>=panelCarrierPolicy.maxMounts*3/4&&selected.slice(i+1).some(t=>t.span===12))continue;
     stats.posesScreened++;
     const first=raw('planned-skin-a',q.t.part,q.origin,q.t.axis,q.t.along),negative=raw('planned-skin-b',q.t.mirror.part,sub(add(reflect(q.a.center),reflect(q.direction)),q.t.mirror.a),q.t.mirror.axis,q.t.mirror.along),
       skins=[first,negative].map(C.place),skinCells=skins.flatMap(I.cells);
     if(!skins.every(clear)){stats.skinRejected++;stats.skinEnvelopeRejected++;continue;}if(skinCells.some(c=>occupied.hits(c).length)){stats.skinRejected++;stats.skinCollisionRejected++;continue;}
     // Prefer one common carrier providing both seats, not two redundant
     // beams. Keep separate options for shared and two-carrier recipes.
     const missing=[q.a,q.b].filter(s=>!s.real),one=missing.length===1?missing[0].offers:q.common,valid=o=>{const r=support(o);return r&&!r.parts.flatMap(I.cells).some(c=>skinCells.some(s=>C.cellOverlap(c,s)));},
       choose=(rows,max)=>{const picks=[];for(const o of rows.slice().sort(offerRank)){if(valid(o))picks.push(o);if(picks.length>=max)break;}return picks;},candidates=choose(one,panelCarrierPolicy.maxSupportChoices).map(o=>[o]);
     if(missing.length===2){
       const groups=missing.map(s=>choose(s.offers,6));
       for(const a of groups[0])for(const b of groups[1])if(a.index!==b.index&&!a.exitKeys.includes(portKey(missing[1].center,missing[1].axis))&&!b.exitKeys.includes(portKey(missing[0].center,missing[0].axis)))candidates.push([a,b]);
     }
     let accepted=0;
     for(const os of candidates){
       if(accepted>=2||out.length>=panelCarrierPolicy.maxMounts)break;
       let parts=placed.slice(),ms=[],v=validation,ok=true;
       for(const o of os){
         const r=support(o),ps=candidateGeometry(r.m,spatial(parts.flatMap(I.cells)),clear);if(!ps){ok=false;break;}
         ms.push(r.m);parts.push(...ps);
       }
       if(!ok)continue;
       // Provisional exact contact audit consumes the actual new seats.
       // IDs and ports are rederived from placed supports, not hypotheses.
       v=C.validateAssembly(parts);
       // The validator reconstructs each real normalized placement from its
       // own source definition, independent of the hypothetical exit atlas.
       if(v.issues.some(x=>x.code!=='DISCONNECTED'))continue;
       const skin=actualSkin(q,parts,v,id+'-skin-'+i+'-'+accepted);if(!skin||!candidateGeometry(skin,spatial(parts.flatMap(I.cells)),clear))continue;
       const modules=[...ms,skin],witness=carrierSkinWitness(modules);
       if(witness.length!==1)continue;
       const key=modules.flatMap(m=>m.added).map(signature).sort().join(';');if(fingerprints.has(key))continue;fingerprints.add(key);
       accepted++;out.push({modules,witness:witness[0],key,near:q.near,hits:q.hits,partId:q.t.part,region:q.region});stats.mounted++;if(q.span===12)stats.longMounted++;else stats.shortMounted++;
     }
   }
   return out;
 }
 function panelCarrierStats(){return {carrierOffers:0,exitStations:0,panelPoses:0,posesScreened:0,skinRejected:0,skinEnvelopeRejected:0,skinCollisionRejected:0,supportScreened:0,supportClear:0,mounted:0,longMounted:0,shortMounted:0};}
 function carrierSkinCoupons(target,pkg,rawParts,stations,canUse=()=>true){
   const v=C.validateAssembly(rawParts),stats=panelCarrierStats(),entries=panelCarrierAtlas(target,pkg,rawParts.map(C.place),v,stations,canUse,stats,'carrier-coupon');
   const results=entries.map(q=>{const placements=[...rawParts,...q.modules.flatMap(m=>m.added)],a=C.validateAssembly(placements);if(a.issues.some(x=>x.code!=='DISCONNECTED')||a.components.length!==v.components.length||!exact(a,q.modules.flatMap(m=>m.expected)))return null;verifyModules({placements:rawParts},{placements,modules:q.modules});return {...q,placements};}).filter(Boolean);
   return {results,stats,physicalFitCertified:false};
 }
 function mountCarrierSkins(target,pkg,base,verify,source,advisor,canUse){
   const p=panelCarrierPolicy,initial=verifyMounted(target,base,source,verify),minimumHull=score(initial.review),original=advisor.assess(initial.placements),stats={schema:'technic-panel-carrier-v1',...panelCarrierStats(),fullAudits:0,sourceTrials:0,gateReady:0,seeds:[],physicalFitCertified:false},graph=dependencies(source.modules,base.placements),rows=[],seen=new Set(),sourceIds=new Set(source.modules.map(m=>m.id));
   if(initial.review.outsideHullVoxels!==0||advisor.geometryMode!=='source-triangle-union-v1'||!initial.placements.every(q=>canUse(q.part))||JSON.stringify(original.summary)!==JSON.stringify(advisor.summary)||JSON.stringify(original.nominalSummary)!==JSON.stringify(advisor.nominalSummary)||JSON.stringify(original.features)!==JSON.stringify(advisor.featureSummary)||JSON.stringify(original.nominalFeatures)!==JSON.stringify(advisor.nominalFeatureSummary))throw Error('Invalid panel carrier incumbent.');
   function state(modules,removed){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)];if(modules.length>p.maxModules||placements.length>source.placements.length+p.maxExtraParts)return null;
     const audit=verify(placements);stats.fullAudits++;if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))return null;
     const v=verifyMounted(target,base,{placements,modules},()=>audit);if(v.review.outsideHullVoxels!==0)return null;
     return {modules,placements:v.placements,placed:v.placements.map(C.place),audit,removed,hullScore:score(v.review),visual:advisor.assess(v.placements)};
   }
   const start=state(source.modules,[]);if(!start)throw Error('Panel carrier source failed re-audit.');
   const stations=advisor.localDemand(target,original,original).report.stations,pointScore=m=>Math.min(...m.added.filter(q=>q.part!=='2780').flatMap(q=>stations.map(s=>Math.hypot(...sub(q.position,s.position))))),
     cuts=source.modules.map(m=>({ids:descendantClosure(graph,m.id),distance:pointScore(m),id:m.id})).filter(c=>c.ids.length<=p.maxCut).sort((a,b)=>a.distance-b.distance||a.ids.length-b.ids.length||a.id.localeCompare(b.id)),seeds=[start];
   for(const c of cuts.slice(0,p.cutSeeds)){const x=state(source.modules.filter(m=>!c.ids.includes(m.id)),c.ids);if(x)seeds.push(x);}
   for(const [i,x] of seeds.entries()){
     const demand=advisor.localDemand(target,original,x.visual).report.stations,atlas=panelCarrierAtlas(target,pkg,x.placed,x.audit.validation,demand,canUse,stats,'body-panel-carrier-'+i),log={removed:x.removed,stations:demand.length,completeRecipes:atlas.length};stats.seeds.push(log);
     const trials=[];
     for(const q of atlas){
       const added=q.modules.flatMap(m=>m.added);if(x.placements.length+added.length>source.placements.length+p.maxExtraParts||x.modules.length+q.modules.length>p.maxModules)continue;
       const visual=advisor.addition(x.visual,added),deficit=dualPanelDeficits(advisor,visual);stats.sourceTrials++;
       if(deficit.valid&&deficit.gateReady&&deficit.globalGain>=p.minimumGlobalGain&&deficit.nominalGlobalGain>=p.minimumGlobalGain)trials.push({...q,visual,deficit});
     }
     for(const q of selectPanelFrontier(trials,8)){
       if(stats.fullAudits>=p.maxAudits)break;
       const final=state([...x.modules,...q.modules],x.removed);if(!final||final.hullScore+E<minimumHull)continue;
       if(JSON.stringify(final.visual.summary)!==JSON.stringify(q.visual.summary)||JSON.stringify(final.visual.nominalSummary)!==JSON.stringify(q.visual.nominalSummary)||JSON.stringify(final.visual.features)!==JSON.stringify(q.visual.features)||JSON.stringify(final.visual.nominalFeatures)!==JSON.stringify(q.visual.nominalFeatures))throw Error('Panel carrier incremental/full source parity failed.');
       const retained=source.modules.filter(m=>!x.removed.includes(m.id)),fresh=final.modules.slice(retained.length);
       if(JSON.stringify(final.modules.slice(0,retained.length))!==JSON.stringify(retained)||fresh.some(m=>sourceIds.has(m.id)))throw Error('Panel carrier retained identity changed.');
       const witness=carrierSkinWitness(final.modules,fresh.map(m=>m.id)),key=final.placements.map(signature).sort().join(';');if(witness.length!==1||seen.has(key))continue;
       seen.add(key);rows.push({...final,key,deficit:q.deficit,carrier:witness[0],replacementModules:fresh.map(m=>m.id)});
     }
   }
   stats.gateReady=rows.length;stats.sourceRasterCache=advisor.cacheStats();
   const finalists=selectPanelFrontier(rows,p.maxDesigns);if(!finalists.length)stats.reason='No complete handed-skin carrier recipe passed the bounded dual-geometry improvement gates.';
   return {candidates:finalists.map(x=>({kind:'portfolio-panel-carrier',placements:x.placements,modules:x.modules,hullScore:x.hullScore,removedModules:x.removed,replacementModules:x.replacementModules,carrier:x.carrier,predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:advisor.featureScore(x.visual),deficit:x.deficit,gateReady:true,physicalFitCertified:false})),stats,policy:p,physicalFitCertified:false};
 }
 // v1.29: jointly repair opposite sides of a fixed longitudinal silhouette
 // join. A projected gap is not a reconstructed physical exterior seam.
 const continuityPolicy=Object.freeze({maxModules:36,maxExtraParts:30,maxCut:3,cutSeeds:1,steps:3,width:3,maxCoarse:320,sourceTrialsPerState:18,auditsPerState:3,maxDesigns:3,minimumGlobalGain:.15,witnessRadius:1.25});
 let continuityMaps;
 const continuityBounds=new WeakMap();
 function continuityTemplates(){
   if(continuityMaps)return continuityMaps;
   const merge=(...maps)=>{const m=new Map();for(const map of maps)for(const [k,list] of map){if(!m.has(k))m.set(k,[]);m.get(k).push(...list.filter(t=>!mudguards.has(t.part)));}return m;};
   return continuityMaps={straight:merge(templateCatalog(true),templateCatalog(true,false,true),templateCatalog(true,false,'skin'),templateCatalog(true,false,'handed')),offset:merge(templateCatalog(true,true),templateCatalog(true,true,true),templateCatalog(true,true,'skin'),templateCatalog(true,true,'handed'))};
 }
 const boxDistance=(p,box)=>Math.hypot(...p.map((v,i)=>Math.max(box.min[i]-v,0,v-box.max[i])));
 function continuityModuleWitness(m,window){
   const placed=m.added.filter(p=>p.part!=='2780').map(C.place),cells=placed.flatMap(I.cells),hits=window.stations.filter(s=>cells.some(c=>boxDistance(s.position,c.box)<=continuityPolicy.witnessRadius));
   return {moduleId:m.id,partIds:[...new Set(placed.map(p=>p.part))].sort(),halves:[...new Set(hits.map(s=>s.half))].sort(),stationIds:hits.map(s=>s.id).sort()};
 }
 function continuityWitness(modules,window,freshIds=modules.map(m=>m.id)){
   const witnesses=modules.filter(m=>freshIds.includes(m.id)).map(m=>continuityModuleWitness(m,window)).filter(w=>w.halves.length);
   // Distinct freshly mounted modules must witness opposite halves. A
   // single large part or unrelated support-only gain cannot certify a join.
   if(!witnesses.some(a=>a.halves.includes(0)&&witnesses.some(b=>b.moduleId!==a.moduleId&&b.halves.includes(1))))return [];
   return witnesses;
 }
 function continuityAtlas(target,pkg,placed,validation,window,weights,canUse,stats,id){
   const maps=continuityTemplates(),pairs=[...anchorPairs(placed,validation,target,maps.straight).filter(p=>p.kind==='mirror').map(p=>[p,maps.straight]),...topologyPairs(placed,validation,target,maps.offset).filter(p=>p.kind==='offset-mirror').map(p=>[p,maps.offset])],seen=new Set(),coarse=[],clear=screening(target,pkg),index=spatial(placed.flatMap(I.cells));
   if(!window.stations.length||!canUse('2780'))return [];
   for(const [pair,map] of pairs)for(const t of map.get(pair.key)||[]){
     if(!canUse(t.part)||t.mirror.part&&!canUse(t.mirror.part))continue;
     let b=continuityBounds.get(t);if(!b){b=cellBounds(C.place(raw('continuity-template',t.part,[0,0,0],t.axis,t.along)));continuityBounds.set(t,b);}
     const at=sub(add(pair.hosts[0].center,pair.direction),t.a),bounds={min:add(b.min,at),max:add(b.max,at)},ds=window.stations.map(s=>({half:s.half,d:boxDistance(s.position,bounds)})),near=Math.min(...ds.map(x=>x.d));
     if(near>3.2)continue;
     const key=[t.part,at.join(','),t.axis.join(','),t.along.join(','),pair.hosts.map(h=>h.id).join(',')].join('|');if(seen.has(key))continue;seen.add(key);
     const local=[0,1].map(i=>ds.filter(d=>d.half===i&&d.d<=.8).length),hits=local.reduce((n,g,i)=>n+g*weights[i],0),half=local[0]===local[1]?'both':local[0]>local[1]?'0':'1';
     coarse.push({t,pair,key,near,hits,half,kind:t.kind});stats.atlasPoses++;
   }
   const rank=(a,b)=>b.hits-a.hits||a.near-b.near||a.t.extent.reduce((n,x)=>n*x,1)-b.t.extent.reduce((n,x)=>n*x,1)||a.key.localeCompare(b.key),lanes=new Map(),chosen=[],keys=new Set();
   for(const q of coarse.sort(rank)){const k=q.t.part+'|'+q.half;if(!lanes.has(k))lanes.set(k,[]);lanes.get(k).push(q);}
   const take=q=>{if(q&&!keys.has(q.key)&&chosen.length<continuityPolicy.maxCoarse){chosen.push(q);keys.add(q.key);}};
   for(let i=0;i<4;i++)for(const lane of lanes.values())take(lane[i]);for(const q of coarse)take(q);
   const out=[],geometryKeys=new Set();
   for(const [i,q] of chosen.entries()){
     stats.proposals++;const m=propose(q.t,q.pair,id+'-'+i),parts=candidateGeometry(m,index,clear);if(!parts){stats.screenRejected++;continue;}
     const key=m.added.map(signature).sort().join(';');if(geometryKeys.has(key))continue;geometryKeys.add(key);
     const witness=continuityModuleWitness(m,window),reach=parts.filter(p=>!p.rod).flatMap(p=>p.ports.filter(isRound)).filter(b=>b.center[2]>0).some(b=>window.stations.some(s=>Math.hypot(...sub(b.center,s.position))<=3));
     if(!witness.halves.length&&!reach)continue;
     out.push({m,witness,reach,key,hits:q.hits,near:q.near,half:q.half});stats.cleared++;
   }
   return out.sort((a,b)=>Number(!!b.witness.halves.length)-Number(!!a.witness.halves.length)||b.hits-a.hits||a.near-b.near||a.key.localeCompare(b.key));
 }
 // v1.32: repair the actual lost cell footprint and released anchor
 // neighbourhood of a dependency-closed access cut. Same mapped templates
 // and exact two-pin/static reservation screen; this does not decide access.
 function accessReplacementAtlas(target,pkg,placed,validation,stations,freed,avoid,canUse,stats,id,projection=null){
   const maps=continuityTemplates(),pairs=[...anchorPairs(placed,validation,target,maps.straight).filter(p=>['mirror','bridge'].includes(p.kind)).map(p=>[p,maps.straight]),...topologyPairs(placed,validation,target,maps.offset).filter(p=>p.kind==='offset-mirror').map(p=>[p,maps.offset])],seen=new Set(),coarse=[],clear=screening(target,pkg),index=spatial(placed.flatMap(I.cells));
   if(!stations.length||!canUse('2780'))return [];
   for(const [pair,map] of pairs)for(const t of map.get(pair.key)||[]){
     if(!canUse(t.part)||t.mirror.part&&!canUse(t.mirror.part)||pair.kind==='bridge'&&!t.sym)continue;
     let b=continuityBounds.get(t);if(!b){b=cellBounds(C.place(raw('access-template',t.part,[0,0,0],t.axis,t.along)));continuityBounds.set(t,b);}
     const at=sub(add(pair.hosts[0].center,pair.direction),t.a),box={min:add(b.min,at),max:add(b.max,at)},boxes=[box];
     if(pair.kind!=='bridge')boxes.push({min:[box.min[0],box.min[1],-box.max[2]],max:[box.max[0],box.max[1],-box.min[2]]});
     const ds=stations.map(s=>Math.min(...boxes.map(q=>boxDistance(s,q)))),near=Math.min(...ds),hits=ds.filter(d=>d<=.8).length,reuse=pair.hosts.filter(h=>freed.has(h.id)).length;
     if(near>2.5&&!reuse)continue;
     const key=[t.part,at.join(','),t.axis.join(','),t.along.join(','),pair.hosts.map(h=>h.id).join(',')].join('|');if(seen.has(key))continue;seen.add(key);
     const projected=projection?.active?projection.rank(boxes):0;coarse.push({t,pair,key,near,hits,reuse,projected});stats.atlasPoses++;
   }
   const rank=(a,b)=>b.hits-a.hits||b.reuse-a.reuse||a.near-b.near||a.t.extent.reduce((n,x)=>n*x,1)-b.t.extent.reduce((n,x)=>n*x,1)||a.key.localeCompare(b.key),projectedRank=(a,b)=>b.projected-a.projected||rank(a,b),lanes=new Map(),chosen=[],keys=new Set(),cap=projection?.active?640:360;
   for(const q of coarse.sort(projection?.active?projectedRank:rank)){const k=q.t.part+'|'+q.pair.kind+'|'+axisOf(q.pair.direction);if(!lanes.has(k))lanes.set(k,[]);lanes.get(k).push(q);}
   const take=q=>{if(q&&!keys.has(q.key)&&chosen.length<cap){chosen.push(q);keys.add(q.key);}};
   for(let i=0;i<(projection?.active?4:3);i++)for(const q of lanes.values())take(q[i]);
   if(projection?.active){const shape=coarse.slice().sort(rank);for(let i=0;i<coarse.length&&chosen.length<cap;i++){take(coarse[i]);take(shape[i]);}}else for(const q of coarse)take(q);
   const out=[],geometries=new Set();
   for(const [i,q] of chosen.entries()){
     stats.proposals++;const m=propose(q.t,q.pair,id+'-'+i),parts=candidateGeometry(m,index,clear);if(!parts){stats.screenRejected++;continue;}
     const key=m.added.map(signature).sort().join(';');if(avoid.has(key)||geometries.has(key))continue;geometries.add(key);
     const actual=parts.filter(p=>!p.rod).flatMap(I.cells),covered=stations.filter(s=>actual.some(c=>boxDistance(s,c.box)<=1.25)).length;
     if(!covered&&!q.reuse)continue;
     out.push({m,key,hits:q.hits,covered,reuse:q.reuse,near:q.near,axis:axisOf(q.pair.direction),...(projection?.active?{projected:q.projected}:{})});stats.cleared++;
   }
   return out.sort((a,b)=>(projection?.active?b.projected-a.projected:0)||b.covered-a.covered||b.reuse-a.reuse||b.hits-a.hits||a.near-b.near||a.key.localeCompare(b.key));
 }
 function continuityRepair(target,pkg,base,verify,source,advisor,focusPlan,canUse){
   const p=continuityPolicy,initial=verifyMounted(target,base,source,verify),minimumHull=score(initial.review),original=advisor.assess(initial.placements),graph=dependencies(source.modules,base.placements),sourceIds=new Set(source.modules.map(m=>m.id)),stats={schema:'technic-body-continuity-v1',atlasPoses:0,proposals:0,screenRejected:0,cleared:0,sourceTrials:0,fullAudits:0,composed:0,gateReady:0,lanes:[],physicalFitCertified:false},rows=[],seen=new Set(),fingerprint=r=>r.map(signature).sort().join(';');
   if(initial.review.outsideHullVoxels!==0||advisor.geometryMode!=='source-triangle-union-v1'||!initial.placements.every(q=>canUse(q.part))||focusPlan.report.schema!=='technic-continuity-demand-v1'||focusPlan.report.targets.length>2||typeof focusPlan.check!=='function'||JSON.stringify(original.summary)!==JSON.stringify(advisor.summary)||JSON.stringify(original.nominalSummary)!==JSON.stringify(advisor.nominalSummary)||JSON.stringify(original.features)!==JSON.stringify(advisor.featureSummary)||JSON.stringify(original.nominalFeatures)!==JSON.stringify(advisor.nominalFeatureSummary)||JSON.stringify(focusPlan.assess(original))!==JSON.stringify(focusPlan.baseline))throw Error('Invalid fixed continuity incumbent.');
   function state(modules,removed){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)];if(modules.length>p.maxModules||placements.length>source.placements.length+p.maxExtraParts)return null;
     const audit=verify(placements);stats.fullAudits++;if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))return null;
     const v=verifyMounted(target,base,{placements,modules},()=>audit);if(v.review.outsideHullVoxels!==0)return null;
     return {modules,placements:v.placements,placed:v.placements.map(C.place),audit,removed,hullScore:score(v.review),key:fingerprint(v.placements),visual:advisor.assess(v.placements)};
   }
   const start=state(source.modules,[]);if(!start)throw Error('Continuity source failed re-audit.');
   for(const window of focusPlan.report.targets){
     const log={id:window.id,stations:window.stations.length,steps:[]};stats.lanes.push(log);
     const old=focusPlan.baseline.windows.find(w=>w.id===window.id);
     function quality(visual){
       const deficit=dualPanelDeficits(advisor,visual),assessment=focusPlan.assess(visual),after=assessment.windows.find(w=>w.id===window.id);
       if(!after?.source||!after.nominal||!old?.source||!old.nominal)return {deficit:{valid:false},gains:[-100,-100],join:-100,min:-100};
       const gains=[0,1].map(i=>Math.min(...['source','nominal'].map(k=>after[k].halves[i].coverage-old[k].halves[i].coverage))),join=Math.min(...['source','nominal'].map(k=>after[k].adjacent-old[k].adjacent)),min=Math.min(...gains);
       return {deficit,assessment,gains,join,min,decision:focusPlan.check(assessment,window.id)};
     }
     const fresh=x=>x.modules.filter(m=>!sourceIds.has(m.id)),progress=x=>{const h=fresh(x).map(m=>continuityModuleWitness(m,window));return new Set(h.flatMap(w=>w.halves)).size*4+h.filter(w=>w.halves.length).length;},
       safe=(a,b)=>(a.deficit.worst??1e6)-(b.deficit.worst??1e6)||b.min-a.min||b.join-a.join||b.deficit.globalGain-a.deficit.globalGain||a.key.localeCompare(b.key),
       local=(a,b)=>b.min-a.min||b.join-a.join||safe(a,b),half=i=>(a,b)=>b.gains[i]-a.gains[i]||safe(a,b),struct=(a,b)=>b.progress-a.progress||local(a,b);
     function frontier(list,width,ranks=[safe,local,struct]){
       const out=[],seen=new Set(),valid=list.filter(x=>x?.deficit?.valid);for(const rank of [...ranks,safe])for(const x of valid.slice().sort(rank)){if(seen.has(x.key))continue;seen.add(x.key);out.push(x);break;}
       for(const x of valid.slice().sort(safe)){if(out.length>=width)break;if(!seen.has(x.key)){seen.add(x.key);out.push(x);}}return out.slice(0,width);
     }
     function consider(x){
       const w=continuityWitness(x.modules,window,fresh(x).map(m=>m.id));if(!w.length)return;stats.composed++;
       if(!x.decision?.ok||!x.deficit.gateReady||x.deficit.globalGain<p.minimumGlobalGain||x.deficit.nominalGlobalGain<p.minimumGlobalGain||x.hullScore+E<minimumHull||seen.has(x.key))return;
       const retained=source.modules.filter(m=>!x.removed.includes(m.id));if(JSON.stringify(x.modules.slice(0,retained.length))!==JSON.stringify(retained))throw Error('Continuity retained module identity changed.');
       seen.add(x.key);rows.push({...x,witness:w,targetId:window.id});
     }
     let beam=[{...start,...quality(start.visual),progress:0}],cuts=source.modules.map(m=>({ids:descendantClosure(graph,m.id),id:m.id,distance:Math.min(...m.added.filter(p=>p.part!=='2780').flatMap(p=>window.stations.map(s=>Math.hypot(...sub(p.position,s.position)))))})).filter(c=>c.ids.length<=p.maxCut).sort((a,b)=>a.distance-b.distance||a.ids.length-b.ids.length||a.id.localeCompare(b.id));
     for(const c of cuts.slice(0,p.cutSeeds)){const x=state(source.modules.filter(m=>!c.ids.includes(m.id)),c.ids);if(x)beam.push({...x,...quality(x.visual),progress:0});}
     for(let step=0;step<p.steps&&beam.length;step++){
       const children=[];
       for(const [j,current] of beam.entries()){
         const weights=current.gains.map(v=>1+Math.max(0,.25-v)),max=Math.max(...weights),atlas=continuityAtlas(target,pkg,current.placed,current.audit.validation,window,weights.map(v=>v/max),canUse,stats,'body-continuity-'+window.id+'-'+step+'-'+j),diverse=new Map();
         for(const q of atlas){const key=q.m.partId+'|'+q.witness.halves.join(',');if(!diverse.has(key))diverse.set(key,q);}
         const short=[];for(const q of [...diverse.values(),...atlas])if(!short.includes(q)&&short.length<p.sourceTrialsPerState&&current.placements.length+q.m.added.length<=source.placements.length+p.maxExtraParts)short.push(q);
         const trials=[];for(const q of short){const visual=advisor.addition(current.visual,q.m.added),z=quality(visual);stats.sourceTrials++;if(z.deficit.valid)trials.push({...q,...z,visual,progress:progress({...current,modules:[...current.modules,q.m]})});}
         for(const q of frontier(trials,p.auditsPerState,[half(step%2),local,safe])){
           const x=state([...current.modules,q.m],current.removed);if(!x)continue;
           if(JSON.stringify(x.visual.summary)!==JSON.stringify(q.visual.summary)||JSON.stringify(x.visual.nominalSummary)!==JSON.stringify(q.visual.nominalSummary)||JSON.stringify(x.visual.features)!==JSON.stringify(q.visual.features)||JSON.stringify(x.visual.nominalFeatures)!==JSON.stringify(q.visual.nominalFeatures))throw Error('Continuity incremental/full source parity failed.');
           const z={...x,...quality(x.visual),progress:progress(x)};children.push(z);consider(z);
         }
       }
       beam=frontier(children,p.width,[local,safe,half((step+1)%2),struct]);log.steps.push({step:step+1,children:children.length,survivors:beam.map(x=>({gains:x.gains,join:x.join,progress:x.progress,deficit:x.deficit}))});
     }
   }
   stats.gateReady=rows.length;stats.sourceRasterCache=advisor.cacheStats();const finalists=selectPanelFrontier(rows,p.maxDesigns);
   if(!finalists.length)stats.reason='No jointly improved measured longitudinal join passed full source and nominal gates.';
   return {candidates:finalists.map(x=>({kind:'portfolio-continuity',placements:x.placements,modules:x.modules,hullScore:x.hullScore,removedModules:x.removed,replacementModules:freshIds(x),continuity:{targetId:x.targetId,repairHash:focusPlan.report.repairHash,witness:x.witness},predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:advisor.featureScore(x.visual),deficit:x.deficit,gateReady:true,physicalFitCertified:false})),stats,policy:p,physicalFitCertified:false};
   function freshIds(x){return x.modules.filter(m=>!sourceIds.has(m.id)).map(m=>m.id);}
 }
 function optimiseMountedPortfolio(target,pkg,base,verify,source,advisor,canUse,palette=false){
   const handed=palette==='handed',skin=palette==='skin',shell=handed||skin,p=handed?Object.freeze({...portfolioSearchPolicy,maxModules:28,maxExtraParts:20}):skin?Object.freeze({...portfolioSearchPolicy,maxModules:20,maxExtraParts:20}):palette?Object.freeze({...portfolioSearchPolicy,maxModules:18,maxExtraParts:20}):portfolioSearchPolicy,
    paletteIds=new Set(I.find(handed?'cad-handed-skin-v127':skin?'cad-skin-v124':'cad-body-support-v123').filter(e=>canUse(e.id)).map(e=>e.id)),
    stats={schema:handed?'technic-portfolio-handed-skin-v1':skin?'technic-portfolio-shaped-skin-v1':palette?'technic-portfolio-expanded-palette-v1':'technic-portfolio-mixed-search-v1',...(palette?{palettePartIds:[...paletteIds].sort(),paletteMode:true}:{}),...(handed?{handedAtlasPoses:0,handedAtlasScreened:0,handedAtlasCleared:0}:{}),proposals:0,screenRejected:0,fullAudits:0,sourceTrials:0,cuts:[],steps:[],physicalFitCertified:false};
   if(advisor.geometryMode!=='source-triangle-union-v1'||!source.modules.length||source.modules.length>p.maxModules||!source.placements.every(q=>canUse(q.part)))throw Error('Invalid mapped portfolio optimisation input.');
   const initialAudit=verifyMounted(target,base,source,verify);if(initialAudit.review.outsideHullVoxels!==0)throw Error('Portfolio source outside hull.');
   cachedCadTemplates??=templateCatalog(true);cachedOffsetTemplates??=templateCatalog(true,true);
   const templates=new Map([...cachedCadTemplates,...cachedOffsetTemplates]),panels=panelTemplates(templates,canUse);
   if(palette)cachedPaletteTemplates??=new Map([...templateCatalog(true,false,true),...templateCatalog(true,true,true)]);
   if(handed)cachedHandedTemplates??=new Map([...templateCatalog(true,false,'handed'),...templateCatalog(true,true,'handed')]);
   if(skin)cachedShapeTemplates??=new Map([...templateCatalog(true,false,'skin'),...templateCatalog(true,true,'skin')]);
   const
    panelIds=shell?paletteIds:new Set([...panels.values()].flat().map(t=>t.part)),supportIds=palette&&!shell?paletteIds:new Set(I.find('body-support').concat(I.find('cad-body-support')).filter(e=>['beam','frame','connector'].includes(e.kind)).map(e=>e.id)),
    legal=ids=>id=>canUse(id)&&(id==='2780'||ids.has(id)),kind=(m,ids)=>m.added.some(q=>ids.has(q.part))&&m.added.every(q=>q.part==='2780'||ids.has(q.part)),
    sample=sampler(target,pkg),clear=screening(target,pkg),partsLimit=source.placements.length+p.maxExtraParts,minimumHull=score(initialAudit.review),
    fingerprint=raw=>raw.map(signature).sort().join(';'),sourceKey=fingerprint(source.placements),sourceIds=new Set(source.modules.map(m=>m.id)),rows=[],seen=new Set(),
    skinPool=proposer(target,sample,clear,stats,{prefix:handed?'body-handed-skin-':skin?'body-shaped-skin-':palette?'body-palette-skin-':'body-portfolio-skin-',maxProposals:p.proposalsPerPool,canUse:legal(panelIds),templates:handed?cachedHandedTemplates:skin?cachedShapeTemplates:panels,mixedTopology:true,panelOnly:true}),
    supportPool=proposer(target,sample,clear,stats,{prefix:handed?'body-handed-support-':skin?'body-shaped-support-':palette?'body-palette-support-':'body-portfolio-support-',maxProposals:p.proposalsPerPool,canUse:legal(supportIds),templates:palette&&!shell?cachedPaletteTemplates:templates,mixedTopology:true,panelOnly:palette&&!shell}),
    atlas=handed?handedAtlasPool(target,sample,clear,stats,legal(panelIds),cachedHandedTemplates,advisor):null;
   function state(modules,removed,added){
     const placements=[...base.placements,...modules.flatMap(m=>m.added)];
     if(modules.length>p.maxModules||placements.length>partsLimit)return null;
     const audit=verify(placements);stats.fullAudits++;
     if(!audit.ok||!exact(audit.validation,modules.flatMap(m=>m.expected)))return null;
     const v=verifyMounted(target,base,{placements,modules},()=>audit);if(v.review.outsideHullVoxels!==0)return null;
     const placed=v.placements.map(C.place),visual=advisor.assess(v.placements),deficit=dualPanelDeficits(advisor,visual);
     if(!deficit.valid)return null;
     return {modules,placements:v.placements,removed,added,audit,placed,coverage:sample.samples(placed),visual,deficit,key:fingerprint(v.placements),hullScore:score(v.review)};
   }
   function ready(x){return x.deficit.gateReady&&x.deficit.globalGain>=p.minimumGlobalGain&&x.deficit.nominalGlobalGain>=p.minimumGlobalGain;}
   const initial=state(source.modules,[],[]);
   if(!initial||JSON.stringify(initial.visual.summary)!==JSON.stringify(advisor.summary)||JSON.stringify(initial.visual.nominalSummary)!==JSON.stringify(advisor.nominalSummary)||JSON.stringify(initial.visual.features)!==JSON.stringify(advisor.featureSummary)||JSON.stringify(initial.visual.nominalFeatures)!==JSON.stringify(advisor.nominalFeatureSummary))throw Error('Portfolio source guide is not bound to its incumbent.');
   function consider(x){
     if(!x||!x.added.length||palette&&!x.placements.some(q=>paletteIds.has(q.part))||x.key===sourceKey||seen.has(x.key)||x.hullScore+1e-7<minimumHull||x.deficit.globalGain<p.minimumGlobalGain||x.deficit.nominalGlobalGain<p.minimumGlobalGain)return;
     const retained=source.modules.filter(m=>!x.removed.includes(m.id));
     if(JSON.stringify(x.modules.slice(0,retained.length))!==JSON.stringify(retained)||x.added.some(m=>sourceIds.has(m.id)))throw Error('Portfolio search altered retained seed dependency.');
     if(handed&&!x.modules.slice(retained.length).some(m=>m.mirrorPartId&&paletteIds.has(m.partId)&&paletteIds.has(m.mirrorPartId)))return;
     seen.add(x.key);rows.push({...x,gateReady:ready(x)});
   }
   const graph=dependencies(source.modules,base.placements),cutRows=[];
   for(const m of source.modules){
     const cut=descendantClosure(graph,m.id);if(cut.length>p.maxCut)continue;
     const x=state(source.modules.filter(q=>!cut.includes(q.id)),cut,[]);
     if(x)cutRows.push(x);
   }
   const seeds=selectPanelFrontier(cutRows,p.maxCutSeeds);
   stats.cuts=seeds.map(x=>({removed:x.removed,deficit:x.deficit,hullScore:x.hullScore}));
   let beam=[initial,...seeds];
   for(let step=0;step<p.steps&&beam.length;step++){
     const children=[];
     for(const current of beam){
       if(current.modules.length>=p.maxModules||current.placements.length>=partsLimit)continue;
       const avoid=new Set(source.modules.filter(m=>current.removed.includes(m.id)).map(m=>m.added.map(signature).sort().join(';')));
       for(const [pool,ids,role] of [[supportPool,supportIds,'support'],[skinPool,panelIds,'skin']]){
         const quick=[...pool(current,modes[step%2],avoid,advisor.guidance),...(handed&&role==='skin'?atlas(current,modes[step%2],avoid):[])].filter(q=>kind(q.m,ids)&&(!skin||mudguardStation(q.m,pkg))&&current.placements.length+q.m.added.length<=partsLimit),
          chosen=new Set(quick.slice(0,8));
         if(handed&&role==='skin'){const seen=new Set();quick.sort((a,b)=>b.gain-a.gain||a.m.partId.localeCompare(b.m.partId));for(let i=0;i<quick.length;){const k=quick[i].m.added.map(signature).sort().join(';');if(seen.has(k))quick.splice(i,1);else{seen.add(k);i++;}}chosen.clear();for(const q of quick.slice(0,8))chosen.add(q);}
         for(let r=0;r<3;r++)for(const q of quick.filter(q=>q.region===r).slice(0,2))chosen.add(q);
         if(shell&&role==='skin')for(const id of paletteIds){const q=quick.find(q=>q.m.partId===id);if(q)chosen.add(q);}
         const options=[...chosen].slice(0,shell?p.shortlistPerPool+6:p.shortlistPerPool).map(q=>{
           const visual=advisor.addition(current.visual,q.m.added);stats.sourceTrials++;
           return {q,visual,deficit:dualPanelDeficits(advisor,visual),key:fingerprint([...current.placements,...q.m.added])};
         });
         for(const t of selectPanelFrontier(options,p.auditsPerPool)){
           const next=state([...current.modules,t.q.m],current.removed,[...current.added,{id:t.q.m.id,role}]);if(!next)continue;
           if(JSON.stringify(next.visual.summary)!==JSON.stringify(t.visual.summary)||JSON.stringify(next.visual.nominalSummary)!==JSON.stringify(t.visual.nominalSummary)||JSON.stringify(next.visual.features)!==JSON.stringify(t.visual.features)||JSON.stringify(next.visual.nominalFeatures)!==JSON.stringify(t.visual.nominalFeatures))throw Error('Portfolio incremental/full source parity failed.');
           children.push(next);consider(next);
         }
       }
     }
     // Keep distinct role lanes alongside the least-deficit/global/focus
     // frontier; a support-only early step can unlock a later skin.
     const frontier=selectPanelFrontier(children,p.width),support=selectPanelFrontier(children.filter(x=>x.added.at(-1)?.role==='support'),1)[0],skinLane=selectPanelFrontier(children.filter(x=>x.added.at(-1)?.role==='skin'),1)[0];
     beam=[];for(const x of [frontier[0],support,skinLane,...frontier])if(x&&!beam.some(q=>q.key===x.key)&&beam.length<p.width)beam.push(x);
     stats.steps.push({step:step+1,generated:children.length,survivors:beam.map(x=>({removed:x.removed,added:x.added,parts:x.placements.length,deficit:x.deficit}))});
   }
   const valid=rows.filter(x=>x.gateReady),finalists=selectPanelFrontier(valid,p.maxDesigns);
   // Keep one explicitly diagnostic positive-gain design if no ready state
   // survives; only the independent CAD gate can ever choose a winner.
   if(!finalists.length)finalists.push(...selectPanelFrontier(rows,1));
   if(palette)stats.partsUsed=[...new Set(finalists.flatMap(x=>x.placements.filter(p=>paletteIds.has(p.part)).map(q=>q.part)))].sort();stats.gateReady=valid.length;stats.viable=rows.length;stats.sourceRasterCache=advisor.cacheStats();
   return {candidates:finalists.map(x=>({kind:handed?'portfolio-handed-skin':skin?'portfolio-shaped-skin':palette?'portfolio-expanded-palette':'portfolio-mixed-support-skin',placements:x.placements,modules:x.modules,hullScore:x.hullScore,removedModules:x.removed,replacementModules:x.added.map(m=>m.id),branches:x.added,predictedIoUPercent:x.visual.summary.weightedIoUPercent,predictedFeatureIoUPercent:advisor.featureScore(x.visual),deficit:x.deficit,gateReady:x.gateReady,physicalFitCertified:false})),stats,policy:p,physicalFitCertified:false};
 }
 function verifyMounted(target,base,c,verify){
   const {all,modules,graph,expected}=verifyModules(base,c),a=verify(all);
   if(!a.ok||!exact(a.validation,expected))throw Error('Mounted body failed its exact attachment and clearance audit.');
   return {placements:all,validation:a.validation,bom:a.bom,modules:modules.map(m=>({id:m.id,kind:m.kind,partId:m.partId,...(m.mirrorPartId?{mirrorPartId:m.mirrorPartId}:{}),family:m.family,partIds:m.added.map(p=>p.id),attachments:m.expected})),dependencies:graph,review:metric(target,all.filter(q=>!q.id.startsWith('wheel-stack-')&&!base.metricExcludedIds?.includes(q.id)))};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(c=>c.id===id);if(!c?.placements.length)throw Error('Choose a generated body study.');
   const {target}=study.packageStudy,baseRecord=study.packageStudy.candidates.find(b=>b.id===c.summary.baseFrameId),pkg=baseRecord&&study.packageStudy.packages.find(p=>p.id===baseRecord.packageId);
   if(!baseRecord||!pkg||c.base?.id!==baseRecord.id||c.pkg?.id!==pkg.id||!pkg.complete||JSON.stringify(M.validate(c.base.placements))!==JSON.stringify(M.validate(baseRecord.placements)))throw Error('Body study base or package changed.');
   const {all,modules,graph,expected}=verifyModules(baseRecord,c);
   const audit=P.audit(target,pkg,all);
   if(!audit.ok||!exact(audit.validation,expected))throw Error('Body study no longer passes nominal attachment and clearance audit.');
   return {schema:'technic-coordinated-body-study-v1',candidateId:id,baseFrameId:baseRecord.id,packageId:pkg.id,dimensions:target.dimensions,placements:all,bom:audit.bom,moduleBom:M.bom(modules.flatMap(m=>m.added)),modules:modules.map(m=>({id:m.id,kind:m.kind,partId:m.partId,...(m.mirrorPartId?{mirrorPartId:m.mirrorPartId}:{}),family:m.family,partIds:m.added.map(p=>p.id),attachments:m.expected})),dependencies:graph,validation:audit.validation,review:metric(target,all),physicalFitCertified:false,buildabilityPromoted:false,completedBody:false,scope};
 }
 // Isolated calibration: exercise the exact new generator and nominal screen,
 // not a separate hard-coded CAD assembly. Never promote a free coupon.
 function handedMirrorCoupons(rawParts,target,canUse=()=>true){
   cachedHandedTemplates??=new Map([...templateCatalog(true,false,'handed'),...templateCatalog(true,true,'handed')]);
   const placed=rawParts.map(C.place),validation=C.validateAssembly(rawParts),index=spatial(placed.flatMap(I.cells)),out=[],seen=new Set();
   for(const pair of [...anchorPairs(placed,validation,target,cachedHandedTemplates).filter(p=>p.kind==='mirror'),...topologyPairs(placed,validation,target,cachedHandedTemplates).filter(p=>p.kind==='offset-mirror')])for(const t of cachedHandedTemplates.get(pair.key)??[]){
     if(!t.mirror.part||!canUse(t.part)||!canUse(t.mirror.part)||!canUse('2780'))continue;
     const key=[t.part,t.mirror.part].sort().join('/');if(seen.has(key))continue;
     const m=propose(t,pair,'handed-coupon-'+t.part),parts=candidateGeometry(m,index,()=>true);if(!parts)continue;
     const p=[...rawParts,...m.added],v=C.validateAssembly(p);
     if(v.issues.some(i=>i.code!=='DISCONNECTED')||v.components.length!==validation.components.length||!exact(v,m.expected))continue;
     verifyModules({placements:rawParts},{placements:p,modules:[m]});
     seen.add(key);out.push({module:m,placements:p,physicalFitCertified:false});
   }
   return out;
 }
 function topologyCoupons(rawParts,target){
   cachedOffsetTemplates??=templateCatalog(true,true);
   const placed=rawParts.map(C.place),validation=C.validateAssembly(rawParts),index=spatial(placed.flatMap(I.cells)),out=[],seen=new Set();
   for(const pair of topologyPairs(placed,validation,target,cachedOffsetTemplates)){
     for(const t of pair.kind==='carrier'?carrierChoices(pair):cachedOffsetTemplates.get(pair.key)){
       const type=pair.kind!=='carrier'?'offset-panel-or-frame':eq(t.a,t.b)?(t.la===t.lb?'parallel-carrier':'staggered-carrier'):axisOf(t.a)===axisOf(t.b)?'return-carrier':'orthogonal-carrier';
       if(type==='staggered-carrier'&&pair.delta.filter(Boolean).length!==2)continue;
       if(seen.has(type))continue;
       const m=propose(t,pair,'coupon-'+type);
       if(!candidateGeometry(m,index,()=>true))continue;
       const p=[...rawParts,...m.added],v=C.validateAssembly(p);
       if(v.issues.some(i=>i.code!=='DISCONNECTED')||v.components.length!==validation.components.length||!exact(v,m.expected))continue;
       verifyTopologyModule(m,placed);
       out.push({type,module:m,placements:p,physicalFitCertified:false});seen.add(type);
     }
     if(seen.size===5)break;
   }
   return out;
 }
 return Object.freeze({accessReplacementAtlas,continuityPolicy,continuityAtlas,continuityModuleWitness,continuityWitness,continuityRepair,panelCarrierPolicy,carrierSkinWitness,carrierSkinCoupons,mountCarrierSkins,handedMirrorCoupons,topologyCoupons,verifyTopologyModule,carrierPolicy,skeletonPolicy,panelSearchPolicy,panelDeficits,dualPanelDeficits,selectPanelFrontier,searchMountedPanels,localCorrectionPolicy,descendantClosure,repairMountedLocal,coordinatedRepairPolicy,composeLocalPatches,combineMountedRepairs,replanPolicy,conflictCuts,replanQuality,replanMountedConflicts,featureCompensationPolicy,featureCompensationQuality,compensateMountedFeatures,jointFeaturePolicy,featurePatch,composeFeaturePatches,jointFeatureQuality,jointMountedFeatures,optimiseMountedPortfolio,mudguardStation,mudguardMountPolicy,mudguardPoses,mudguardContacts,mudguardModule,mudguardSupportProposals,mudguardMountCoupons,mountMudguards,installedArcs,arcSector,segmentModuleAllowed,segmentWitness,segmentedArchEvidence,segmentMountAtlas,segmentedArches,segmentedArchPolicy,portfolioSearchPolicy,supportReach,supportStations,nominalPanelSites,planMounted,generate,exportStudy,refine,growMounted,growMountedRegional,mountedFrontierPolicy,growMountedFrontier,growMountedEndLadders,growMountedEndSkins,growMountedExterior,exteriorGrowthPolicy,reviseMounted,cadRevisionPolicy,verifyMounted,optimisationPolicy,optimisationHullGate,hullScore:score,policy,scope});
});

/* Side window appearance proxies using real supported opaque parts.
 * No transparent glass, diagonal hinge, or certified physical fit implied. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-cabin-bodywork'):root.TechnicCarCabin,local?require('./car-fascia'):root.TechnicCarFascia,local?require('./car-exterior-skin'):root.TechnicCarExteriorSkin);if(local)module.exports=api;else root.TechnicCarGlazing=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape,Cabin,Fascia,Skin){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],axes=[X,Y,Z],idx=a=>a.findIndex(v=>v!==0),mul=(a,k)=>a.map(v=>v*k||0),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),mirror=a=>[a[0],a[1],-a[2]||0],key=(p,a)=>p.map(v=>Math.round(v*10)).join(',')+'|'+idx(a),round=v=>Math.round(v*100)/100,copy=x=>JSON.parse(JSON.stringify(x)),pitch=.5,raw=(id,part,position,axis,along)=>({id,part,position:position.map(v=>Math.round(v*10)/10||0),axis,along,colour_key:'unspecified'});
 const scope='Visible side-window appearance estimated from a side-view contrast cue and independently inferred cabin shape. Half-stud lateral rays count only outermost dark-painted nominal cells near the estimated cabin width; opaque preview pieces are not transparent window moulds. Mirrored added parts require two fully seated pins or two seated stud sockets, static tyre and target envelope screening, and non-regressing silhouette, broad body cladding and accepted fascia metrics. The local cabin search may use low-profile plate pairs with at least two independent, fully seated 4274 adapters per plate and exact clutch sets. Short mirrored window plate extensions may use at least two exact existing free stud sockets with at most two studs of edge overhang and two additional layers. No physical fit, window transparency, colour availability or measured reconstruction.';
 const beams={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490'};
 function target(l,cues){
   const L=l.dimensions.lengthStuds,H=l.dimensions.heightStuds,g=l.mount.groundPlaneStuds,rs=(l.cabinBodywork?.plan?.regions||[]).slice().sort((a,b)=>a.foot[0]-b.foot[0]),f=cues?.features?.find(f=>f.role==='side-window'&&f.view==='side'),b=f?.box;
   if(!Number.isInteger(L)||L<1||!Number.isFinite(H)||H<=0||!Number.isFinite(g)||!Array.isArray(l.target?.stations)||l.target.stations.length!==L+1||rs.length!==2||rs.some(r=>!r.foot?.every(Number.isFinite)||!r.crest?.every(Number.isFinite)||r.foot.length!==2||r.crest.length!==2)||!b||![b.left,b.top,b.width,b.height].every(Number.isFinite)||b.left<0||b.top<0||b.width<=0||b.height<=0||b.left+b.width>1.001||b.top+b.height>1.001)return null;
   const a=rs[0],d=rs[1],x0=Math.max(a.foot[0]+.4,b.left*L-.5),x1=Math.min(d.foot[0]-.4,(b.left+b.width)*L+.5),y0=g+(1-b.top-b.height)*H-.5,y1=g+(1-b.top)*H+.5;
   if(x1-x0<2||y1-y0<1)return null;
   const nx=Math.ceil(L/pitch),j0=Math.floor(g/pitch),j1=Math.ceil((g+H)/pitch),depth=new Float64Array(nx*(j1-j0));depth.fill(NaN);let samples=0;
   for(let i=0;i<nx;i++){const x=(i+.5)*pitch;if(x<x0||x>x1)continue;const aa=l.target.stations[Math.floor(x)],bb=l.target.stations[Math.ceil(x)],top=aa.top+(bb.top-aa.top)*(x-Math.floor(x))+g,low=a.foot[1]+(d.foot[1]-a.foot[1])*(x-a.foot[0])/(d.foot[0]-a.foot[0]);
     for(let j=j0;j<j1;j++){const y=(j+.5)*pitch;if(y<Math.max(y0,low+.35)||y>Math.min(y1,top-.35))continue;depth[(j-j0)*nx+i]=Cabin.targetHalf(l,l.cabinBodywork.plan,x);samples++;}
   }
   return samples>=8?{nx,j0,j1,depth,samples,x0,x1,y0,y1}:null;
 }
 function blank(t){let depth=new Float64Array(t.depth.length);depth.fill(-Infinity);return {depth,owners:Array(t.depth.length).fill(null)};}
 function draw(t,r,parts,sign){
   for(const p of parts)for(const c of p.rod?[{box:p.rod.box}]:p.cells){const b=c.box,z=sign===1?b.max[2]:-b.min[2];for(let i=Math.max(0,Math.floor(b.min[0]/pitch));i<Math.min(t.nx,Math.ceil(b.max[0]/pitch));i++)for(let j=Math.max(t.j0,Math.floor(b.min[1]/pitch));j<Math.min(t.j1,Math.ceil(b.max[1]/pitch));j++){
     const x=(i+.5)*pitch,y=(j+.5)*pitch,k=(j-t.j0)*t.nx+i;if(x<b.min[0]||x>b.max[0]||y<b.min[1]||y>b.max[1])continue;if(c.radial&&Math.abs(c.radial.axis[2])===1&&Math.hypot(x-c.radial.center[0],y-c.radial.center[1])>c.radial.radius)continue;
     if(z>r.depth[k]+1e-8){r.depth[k]=z;r.owners[k]=p.id;}
   }}return r;
 }
 function grade(t,r,paint){let hit=0,outside=0;for(let i=0;i<t.depth.length;i++)if(paint(r.owners[i])){if(Number.isFinite(t.depth[i])&&r.depth[i]>=t.depth[i]-2&&r.depth[i]<=t.depth[i]+.75)hit++;else outside++;}
   return {samples:t.samples,matchedSamples:hit,outsideSamples:outside,coveragePercent:round(100*hit/t.samples),precisionPercent:hit+outside?round(100*hit/(hit+outside)):null,overlapPercent:round(100*hit/(t.samples+outside))};
 }
 const dark=(l,id,extra)=>!!id&&(extra?.has(id)||l.cabinGlazing?.appearance?.[id]==='side-window'||(l.fascia?.appearance?.[id]??l.featureBodywork?.appearance?.[id])==='side-window');
 function review(l,cues){const t=target(l,cues);if(!t)return [];const p=l.placements.map(C.place);return [-1,1].map(sign=>({side:sign<0?'left':'right',...grade(t,draw(t,blank(t),p,sign),id=>dark(l,id))}));}
 function refine(l,cues,{maxParts=M.MAX,maxGroups=6,halfPinWindows=false}={}){
   if(l?.schema!=='technic-car-scale-layout-v1'||l.cabinGlazing)throw Error('Start with a scale layout before window appearance refinement.');
   if(typeof halfPinWindows!=='boolean'||!Number.isInteger(maxParts)||maxParts<l.placements.length||maxParts>M.MAX||!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>8)throw Error('Invalid window appearance budget.');
   const out=copy(l),r={schema:'technic-car-cabin-glazing-v1',status:'withheld',scope,physicalFitCertified:false,groups:[],partIds:[],appearance:{},extensionDepths:{},addedParts:0,trials:0,before:[],after:[]};out.cabinGlazing=r;
   if(l.mount?.status!=='nominal-mounted'){r.reason='Mounted nominal wheels required.';return out;}
   const t=target(l,cues);if(!t){r.reason='Usable side-window evidence and a distinct raised cabin are required.';return out;}
   let parts=M.validate(l.placements),v=C.validateAssembly(parts),shape=Shape.review(l);if(!v.ok)throw Error('Window appearance requires a connected nominal assembly.');
   const fascia=Fascia.review(l,cues),skin=Skin.review(l),paint=id=>dark(out,id);
   function scene(){const placed=parts.map(C.place),solid=placed.flatMap(p=>p.cells),used=new Set(v.mates.filter(m=>m.port!==undefined).map(m=>m.host+':'+m.port)),free=placed.flatMap(p=>p.ports.filter(q=>q.type==='round'&&q.depth===1&&!used.has(q.id))),map=new Map(free.map(q=>[key(q.center,q.axis),q])),rasters=[-1,1].map(sign=>draw(t,blank(t),placed,sign));return {placed,solid,free,map,rasters,scores:rasters.map(q=>grade(t,q,paint))};}
   const pin=(id,p,a)=>raw(id,'2780',p,a,axes.find(b=>idx(a)!==idx(b))),near=p=>p[0]>=t.x0-3&&p[0]<=t.x1+3&&p[1]>=t.y0-3&&p[1]<=t.y1+2&&p[2]>=0;
   function fits(p,sc){return C.place(p).cells.every(c=>Body.boxFits(l,c.box,true)&&Body.reserveFits(l,c.box)&&!sc.solid.some(q=>C.cellOverlap(c,q)));}
   function narrow(p){const q=C.place(p),zmin=Math.min(...q.cells.map(c=>c.box.min[2])),zmax=Math.max(...q.cells.map(c=>c.box.max[2]));return zmax-zmin<=1.25;}
   function options(sc,tag){
     const opts=[],seen=new Set(),sym=(p,a)=>sc.map.has(key(mirror(p),mirror(a)));
     // Two-pin beams with a side-facing silhouette; length may be vertical.
     for(const h of sc.free){const a=axes[idx(h.axis)];if(!near(h.center)||h.center[2]<.5||!sym(h.center,a))continue;
       for(const along of [X,Y].filter(b=>idx(b)!==idx(a)))for(const n of [2,3,5,7,9])for(const dir of [-1,1])for(let i=0;i<n;i++){
         const pos=add(add(h.center,a,dir),along,-i),k=[pos,a,along,n].join('|');if(seen.has(k)||!near(pos)||pos[2]<.5)continue;seen.add(k);
         const matches=Array.from({length:n},(_,j)=>add(pos,along,j)).filter(p=>{const q=add(p,a,-dir);return sc.map.has(key(q,a))&&sym(q,a);});if(matches.length<2)continue;
         const p=raw(tag+'-a',beams[n],pos,a,along),q=raw(tag+'-b',beams[n],mirror(pos),mirror(a),mirror(along));if(!fits(p,sc)||!fits(q,sc))continue;
         const added=[p,q];for(const [j,m] of [matches[0],matches.at(-1)].entries()){const at=add(m,a,-dir*.5);added.push(pin(tag+'-pin-a-'+j,at,a),pin(tag+'-pin-b-'+j,mirror(at),mirror(a)));}
         opts.push({added,ids:[p.id,q.id],mode:'two-pin-window-beams'});
       }
     }
     // Side-facing 3×7/3×11 flat panel attached through two compatible
     // bores in its documented nominal port map.
     for(const part of ['71709','15458']){
       const template=C.place(raw('template',part,[0,0,0],Z,X));
       for(const h of sc.free){if(!near(h.center)||h.center[2]<.5||!sym(h.center,h.axis))continue;
         for(const local of template.ports){const a=axes[idx(h.axis)];if(idx(local.axis)!==idx(a))continue;for(const dir of [-1,1]){
           const pos=add(add(h.center,a,dir),local.center,-1),k=part+'|'+pos;if(seen.has(k)||pos[2]<.5||!near(pos))continue;seen.add(k);
           const p=raw(tag+'-a',part,pos,Z,X),q=raw(tag+'-b',part,mirror(pos),Z,X),matches=[];
           for(const loc of template.ports){const center=add(loc.center,pos),a=axes[idx(loc.axis)];for(const dir of [-1,1]){const at=add(center,a,dir);if(sc.map.has(key(at,a))&&sym(at,a))matches.push({center,a,at:add(center,a,dir*.5)});}}
           let pair=null,d=1.9;for(const a of matches)for(const b of matches){const dx=Math.hypot(...add(a.center,b.center,-1));if(dx>d){pair=[a,b];d=dx;}}if(!pair||!fits(p,sc)||!fits(q,sc))continue;
           opts.push({added:[p,q,...pair.flatMap((m,j)=>[pin(tag+'-pin-a-'+j,m.at,m.a),pin(tag+'-pin-b-'+j,mirror(m.at),mirror(m.a))])],ids:[p.id,q.id],mode:'two-pin-window-panels'});
         }}
       }
     }
     // Outboard vertical plates on mirrored two-pin studded bricks.
     for(const h of sc.free){const [x,y,z]=h.center;if(idx(h.axis)!==1||z<.5||!near(h.center)||!sym(h.center,Y))continue;const k=add(h.center,X,-1);if(!sc.map.has(key(k,Y))||!sym(k,Y))continue;
       for(const dir of [-1,1]){
         const pos=add(h.center,Y,dir),a=raw(tag+'-a-mount','32000',pos,Y,mul(X,-1)),b=raw(tag+'-b-mount','32000',add(mirror(pos),X,-1),Y,X),skey='carrier|'+pos;if(seen.has(skey))continue;seen.add(skey);if(!fits(a,sc)||!fits(b,sc))continue;
         const A=C.place(a),B=C.place(b);if(!A.studs.every(s=>s.normal[2]===1)||!B.studs.every(s=>s.normal[2]===-1))continue;
         const mounts=[a,b],pins=[h.center,k].flatMap((p,i)=>[pin(tag+'-pin-a-'+i,add(p,Y,dir*.5),Y),pin(tag+'-pin-b-'+i,mirror(add(p,Y,dir*.5)),Y)]),sc2={...sc,solid:sc.solid.concat(A.cells,B.cells)},lo=x-1,hi=x;
         for(const [part,n,w] of [['3023',2,1],['3021',3,2],['3020',4,2],['3666',6,1]])for(let start=hi-n+1;start<=lo;start++){if(lo-start>2||start+n-1-hi>2)continue;for(const off of w===2?[0,-1]:[0]){
           const aa=raw(tag+'-a',part,[start+n-1,A.studs[0].center[1]+off,A.studs[0].center[2]+.4],Y,mul(X,-1)),bb=raw(tag+'-b',part,[start,B.studs[0].center[1]+off,B.studs[0].center[2]-.4],Y,X);
           if(!fits(aa,sc2)||!fits(bb,sc2))continue;
           opts.push({added:mounts.concat(pins,aa,bb),ids:[aa.id,bb.id],mode:'two-stud-window-plates'});
         }}
       }
     }
     // Existing thin, symmetric body members may represent an opaque dark
     // window edge, but never recolour a wide roof, axle, or hidden member.
     const indexed=new Map(sc.placed.map(p=>[p.part+'|'+p.position.join(',')+'|'+idx(p.axis)+'|'+idx(p.along),p]));
     for(const p of sc.placed){if(p.position[2]<.5||!near(p.position)||!Skin.isBodyPaint(l,p)||!['beam','panel','plate','tile'].includes(p.def.kind)||!narrow(p))continue;const q=indexed.get(p.part+'|'+mirror(p.position).join(',')+'|'+idx(p.axis)+'|'+idx(p.along));if(q&&Skin.isBodyPaint(l,q)&&!paint(p.id)&&!paint(q.id))opts.push({added:[],ids:[p.id,q.id],mode:'existing-visible-window-paint'});}
     return opts;
   }
   // A short plate may extend an already supported glazing/side carrier.
   // Both mirrored plates must seat on independently available real studs.
   function studOptions(sc,tag){
     const available=new Map(),used=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),opts=[],seen=new Set(),sk=(p,n)=>p.map(v=>Math.round(v*10)).join(',')+'|'+n.join(',');
     for(const p of sc.placed)if(['technic-brick','plate'].includes(p.def.kind))for(const t of p.studs)if(t.normal[2]!==0&&!used.has(t.id)&&(r.extensionDepths[p.id]||0)<2)available.set(sk(t.center,t.normal),{...t,depth:r.extensionDepths[p.id]||0});
     for(const t of available.values()){
       if(t.normal[2]!==1||!near(t.center))continue;
       for(const [part,n,w] of [['3023',2,1],['3021',3,2],['3020',4,2],['78329',5,1],['11212',3,3]])for(let i=0;i<n;i++)for(let j=0;j<w;j++){
         const pos=add(add(add(t.center,Z,.4),X,-i),Y,j),k=part+'|'+pos.map(v=>Math.round(v*10)).join(',');if(seen.has(k))continue;seen.add(k);
         const a=raw(tag+'-a',part,pos,mul(Y,-1),X),b=raw(tag+'-b',part,[pos[0],pos[1]-(w-1),-pos[2]],Y,X);
         const contacts=p=>{const ids=[],xs=[],ys=[],depths=[];for(const [i,s] of C.place(p).sockets.entries()){
           const h=available.get(sk(s.center,s.normal));if(!h||h.center.some((v,k)=>Math.abs(v-s.center[k])>1e-7))continue;ids.push(h.id);depths.push(h.depth);xs.push(Math.floor(i/w));ys.push(i%w);
         }return ids.length>=2&&Math.min(...xs)<=2&&n-1-Math.max(...xs)<=2&&Math.min(...ys)<=2&&w-1-Math.max(...ys)<=2?{ids,depth:1+Math.max(...depths)}:null;};
         const aa=contacts(a),bb=contacts(b);if(!aa||!bb||!fits(a,sc)||!fits(b,sc))continue;
         opts.push({added:[a,b],ids:[a.id,b.id],studContacts:{[a.id]:aa.ids,[b.id]:bb.ids},extensionDepths:{[a.id]:aa.depth,[b.id]:bb.depth},mode:'mirrored-stud-window-extension'});
       }
     }return opts;
   }

   // Short, side-facing opaque glazing plates on fully seated pin-to-stud
   // adapters. Both actual socket sets and host bores are audited.
   function halfPinOptions(sc,tag){
     const available=new Map(),seen=new Set(),opts=[],sk=(p,n)=>p.map(v=>Math.round(v*10)).join(',')+'|'+n.join(',');
     for(const t of sc.free)if(t.axis[2]!==0)for(const n of [Z,mul(Z,-1)]){
       const center=add(t.center,n,.5);available.set(sk(center,n),{...t,studCenter:center,normal:n});
     }
     function contacts(p,n,w,normal,used){
       const added=[],studs=[],pinPorts={},xs=[],ys=[];
       for(const [i,s] of C.place(p).sockets.entries()){
         const h=available.get(sk(s.center,normal));if(!h||h.studCenter.some((v,k)=>Math.abs(v-s.center[k])>1e-7))continue;
         if(used.has(h.id))return null;used.add(h.id);const id=p.id+'-halfpin-'+studs.length;
         added.push(raw(id,'4274',h.center,normal,Y));studs.push(id+':stud:0');pinPorts[id]=h.id;xs.push(Math.floor(i/w));ys.push(i%w);
       }
       if(studs.length<2||Math.min(...xs)>2||n-1-Math.max(...xs)>2||Math.min(...ys)>2||w-1-Math.max(...ys)>2)return null;
       return {added,studs,pinPorts};
     }
     for(const h of available.values()){
       if(h.normal[2]!==1||h.studCenter[2]<.5||!near(h.studCenter))continue;
       for(const [part,n,w] of [['3023',2,1],['3021',3,2],['3020',4,2],['78329',5,1],['11212',3,3]])for(let i=0;i<n;i++)for(let j=0;j<w;j++){
         const pos=add(add(add(h.studCenter,Z,.4),X,-i),Y,j),k=part+'|'+pos.map(v=>Math.round(v*10)).join(',');if(seen.has(k))continue;seen.add(k);
         const a=raw(tag+'-a',part,pos,mul(Y,-1),X),b=raw(tag+'-b',part,[pos[0],pos[1]-(w-1),-pos[2]],Y,X);
         if(!fits(a,sc)||!fits(b,sc)||C.place(a).cells.some(c=>C.place(b).cells.some(d=>C.cellOverlap(c,d))))continue;
         const used=new Set(),aa=contacts(a,n,w,Z,used),bb=contacts(b,n,w,mul(Z,-1),used);if(!aa||!bb)continue;
         opts.push({added:aa.added.concat(bb.added,a,b),ids:[a.id,b.id],studContacts:{[a.id]:aa.studs,[b.id]:bb.studs},pinPorts:{...aa.pinPorts,...bb.pinPorts},mode:'mirrored-halfpin-window-plates'});
       }
     }return opts;
   }
   function ranked(sc,tag){const a=[];for(const o of options(sc,tag).concat(studOptions(sc,tag),halfPinWindows?halfPinOptions(sc,tag):[])){if(parts.length+o.added.length>maxParts)continue;const ids=new Set(o.ids),added=o.added.map(C.place),scores=sc.rasters.map((v,i)=>grade(t,draw(t,{depth:v.depth.slice(),owners:v.owners.slice()},added,i?1:-1),id=>paint(id)||ids.has(id)));
     const newScores=sc.rasters.map((v,i)=>grade(t,draw(t,{depth:v.depth.slice(),owners:v.owners.slice()},added,i?1:-1),id=>ids.has(id)));
     if(newScores.some(v=>v.matchedSamples<4||v.precisionPercent<66.66)||scores.some((a,i)=>a.matchedSamples<=sc.scores[i].matchedSamples||a.overlapPercent<=sc.scores[i].overlapPercent))continue;
     const gain=scores.reduce((s,x,i)=>s+x.matchedSamples-sc.scores[i].matchedSamples,0);a.push({o,scores,gain,value:gain-o.added.length*.30});
   }return a.sort((a,b)=>b.value-a.value);}
   const first=scene();r.before=first.scores.map((s,i)=>({side:i?'right':'left',...s}));
   r.envelopeBefore=shape.meanOverlapPercent;
   for(let i=0;i<maxGroups;i++){const sc=scene();let accepted=false;for(const a of ranked(sc,'window-'+i).slice(0,16)){if(r.trials>=72)break;r.trials++;const o=a.o,next=parts.concat(o.added);if(!Mount.screenCladding(l,o.added).ok)continue;const nv=C.validateAssembly(next);if(!nv.ok)continue;
       if(o.pinPorts){const seats=new Set(nv.mates.map(m=>JSON.stringify(m)));if(v.mates.some(m=>!seats.has(JSON.stringify(m))))continue;}
       if(o.added.some(p=>{const d=C.place(p).def;return d.kind==='stud-pin'?nv.mates.filter(m=>m.shaft===p.id&&m.type==='stud-pin-joint'&&m.host+':'+m.port===o.pinPorts?.[p.id]).length!==1:d.kind==='pin'?nv.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length!==2:d.kind==='plate'?(()=>{const joints=nv.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch'),exact=o.studContacts?.[p.id];return exact?joints.length!==exact.length||exact.some(id=>!joints.some(m=>m.stud===id)):joints.length!==2;})():nv.mates.filter(m=>m.host===p.id&&m.type==='pin-joint').length!==2;}))continue;
       const candidate={...out,placements:next,cabinGlazing:{...r,appearance:{...r.appearance,...Object.fromEntries(o.ids.map(id=>[id,'side-window']))}}},after=Shape.review(candidate);
       if(after.side.intersectionOverUnionPercent<shape.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<shape.top.intersectionOverUnionPercent)continue;
       const f=Fascia.review(candidate,cues);if(f.some((x,i)=>x.matchedSamples<fascia[i].matchedSamples||x.overlapPercent<fascia[i].overlapPercent))continue;
       const body=Skin.review(candidate);if(body.some((x,i)=>x.cladSamples<skin[i].cladSamples||x.nearSamples<skin[i].nearSamples))continue;
       parts=next;v=nv;shape=after;r.groups.push({mode:o.mode,partIds:o.added.map(p=>p.id),windowIds:o.ids,...(o.studContacts?{studContacts:o.studContacts,extensionDepths:o.extensionDepths}:{}),...(o.pinPorts?{pinPorts:o.pinPorts}:{}),newMatchedSamples:a.gain});r.partIds.push(...o.added.map(p=>p.id));Object.assign(r.appearance,candidate.cabinGlazing.appearance);Object.assign(r.extensionDepths,o.extensionDepths||{});accepted=true;break;
     }if(!accepted)break;
   }
   out.placements=parts;out.validation=v;out.bom=M.bom(parts);r.after=review(out,cues);r.addedParts=r.partIds.length;r.envelopeAfter=shape.meanOverlapPercent;r.status=r.groups.length?'opaque-window-preview':'guide-only';if(!r.groups.length)r.reason='No supported mirrored window-shaped parts or visible paint pair improved the estimate without compromising existing geometry.';
   return out;
 }
 // Diagnose only outboard occlusion owned by horizontal supplemental
 // shell panels. Empty/inboard window samples alone do not justify a
 // second full body search.
 function obstruction(l,cues){
   const t=target(l,cues);if(!t)return [];
   const parts=l.placements.map(C.place),ids=new Set((l.shellBodywork?.panels||[]).filter(p=>p.orientation==='deck').map(p=>p.id));
   return [-1,1].map(sign=>{const r=draw(t,blank(t),parts,sign);let blocked=0;
     for(let i=0;i<t.depth.length;i++)if(Number.isFinite(t.depth[i])&&r.depth[i]>t.depth[i]+.75&&ids.has(r.owners[i]))blocked++;
     return {side:sign<0?'left':'right',samples:t.samples,blockedSamples:blocked,blockedPercent:round(100*blocked/t.samples),...grade(t,r,id=>dark(l,id))};
   });
 }

 // Find one dominant, truly outboard deck group, independently owned by
 // each side's window rays. Non-shell occluders and missing material do not
 // qualify. The original shell must later pass exact replay checks.
 function localObstruction(l,cues){
   const t=target(l,cues),panels=(l.shellBodywork?.panels||[]).filter(p=>p.orientation==='deck');if(!t||!panels.length)return null;
   const placed=l.placements.map(C.place),by=new Map(panels.map(p=>[p.id,p])),sides=[-1,1].map(sign=>{
     const raster=draw(t,blank(t),placed,sign),counts=new Map();let total=0;
     for(let i=0;i<t.depth.length;i++){if(!Number.isFinite(t.depth[i])||raster.depth[i]<=t.depth[i]+.75)continue;const p=by.get(raster.owners[i]);if(!p||!Number.isInteger(p.group))continue;counts.set(p.group,(counts.get(p.group)||0)+1);total++;}
     return {sign,total,counts};
   });
   const candidates=[...sides[0].counts.keys()].filter(group=>{
     const pair=panels.filter(p=>p.group===group);if(pair.length!==2)return false;
     return sides.every(s=>{const n=s.counts.get(group)||0;return n/t.samples>=.20&&n/s.total>=.80;});
   });
   if(candidates.length!==1)return null;const group=candidates[0];
   return {group,blockedSamples:sides.map(s=>s.counts.get(group)),samples:t.samples,physicalFitCertified:false};
 }
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function compare(fixed,base,alternative,cues,{roofReview,edgeReview}={}){
   const result={eligible:false,borderTradeoffs:[],reason:'',baseline:null,alternative:null,physicalFitCertified:false};
   const reject=reason=>({...result,reason});
   if(typeof roofReview!=='function')return reject('Roof evidence unavailable.');
   if(typeof edgeReview!=='function')return reject('Window-border evidence unavailable.');
   try{
     const fixedParts=M.validate(fixed.placements),fixedIds=new Set(fixedParts.map(p=>p.id)),check=l=>{
       if(l?.schema!=='technic-car-scale-layout-v1'||l.mount?.status!=='nominal-mounted'||!same(l.mount,fixed.mount)||!same(l.dimensions,fixed.dimensions)||!same(l.target,fixed.target)||!same(l.wheelProposal,fixed.wheelProposal)||!same(l.source,fixed.source))return false;
       const p=M.validate(l.placements),by=new Map(p.map(q=>[q.id,q]));
       return fixedParts.every(q=>same(q,by.get(q.id)))&&C.validateAssembly(p).ok&&Mount.screenCladding(fixed,p.filter(q=>!fixedIds.has(q.id))).ok&&same(M.bom(p),l.bom);
     };
     if(!check(base)||!check(alternative))return reject('Fixed chassis, exact inventory, tyre or nominal assembly audit failed.');
     if(!same(base.upperBodywork?.plan,alternative.upperBodywork?.plan)||!same(base.cabinBodywork?.plan,alternative.cabinBodywork?.plan))return reject('Cabin target plan differs.');
     const t=target(base,cues),u=target(alternative,cues);
     if(!t||!u||t.nx!==u.nx||t.j0!==u.j0||t.j1!==u.j1||t.depth.length!==u.depth.length||t.depth.some((v,i)=>!Object.is(v,u.depth[i])))return reject('Window target samples differ.');
     const summarize=l=>{const shape=Shape.review(l),roof=roofReview(l);return {parts:l.placements.length,sideOverlapPercent:shape.side.intersectionOverUnionPercent,topOverlapPercent:shape.top.intersectionOverUnionPercent,roof:{samples:roof.samples,meanGapStuds:roof.meanGapStuds,nearHeightPercent:roof.nearHeightPercent},skin:Skin.review(l),windows:review(l,cues),fascia:Fascia.review(l,cues).map(({visibleIds,...v})=>v)};};
     const b=result.baseline=summarize(base),a=result.alternative=summarize(alternative);
     // Border proximity is an independent protected design check.
     if(typeof edgeReview==='function'){
       b.borders=edgeReview(base);a.borders=edgeReview(alternative);
       if(!b.borders.length||b.borders.length!==a.borders.length||b.borders.some((v,i)=>!v.role||v.role!==a.borders[i].role||!v.samples||v.samples!==a.borders[i].samples||![v.meanGapStuds,v.nearPercent,a.borders[i].meanGapStuds,a.borders[i].nearPercent].every(Number.isFinite)))return reject('Window-border targets are not comparable.');
       result.borderTradeoffs=a.borders.filter((v,i)=>v.meanGapStuds>b.borders[i].meanGapStuds||v.nearPercent<b.borders[i].nearPercent).map(v=>v.role);
     }
     const atLeast=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=y,
       notWorse=(x,y)=>atLeast(x.matchedSamples,y.matchedSamples)&&atLeast(x.overlapPercent,y.overlapPercent)&&(y.precisionPercent===null||atLeast(x.precisionPercent,y.precisionPercent)),
       comparable=(x,y,key,n)=>x.length===y.length&&x.every((v,i)=>v[key]===y[i][key]&&v[n]===y[i][n]);
     if(!atLeast(a.sideOverlapPercent,b.sideOverlapPercent)||!atLeast(a.topOverlapPercent,b.topOverlapPercent))return reject('A projected silhouette regressed.');
     if(!b.roof.samples||b.roof.samples!==a.roof.samples||!atLeast(b.roof.meanGapStuds,a.roof.meanGapStuds)||!atLeast(a.roof.nearHeightPercent,b.roof.nearHeightPercent))return reject('Roof height regressed or is not comparable.');
     if(!comparable(a.skin,b.skin,'view','samples')||!a.skin.every((x,i)=>atLeast(x.cladSamples,b.skin[i].cladSamples)&&atLeast(x.nearSamples,b.skin[i].nearSamples)))return reject('Exterior surface coverage regressed.');
     if(!comparable(a.fascia,b.fascia,'role','targetSamples')||!a.fascia.every((x,i)=>notWorse(x,b.fascia[i])&&x.boxHits.length===b.fascia[i].boxHits.length&&x.boxHits.every((n,j)=>atLeast(n,b.fascia[i].boxHits[j]))))return reject('End detail coverage regressed.');
     if(a.windows.length!==2||!comparable(a.windows,b.windows,'side','samples')||!a.windows.every((x,i)=>notWorse(x,b.windows[i])&&x.matchedSamples>=b.windows[i].matchedSamples+4&&x.precisionPercent>=66.66&&x.overlapPercent>b.windows[i].overlapPercent))return reject('No substantial improvement on both windows.');
     if(result.borderTradeoffs.length)return reject('Window-border proximity regressed.');
     return {...result,eligible:true,reason:'Both windows improve without reducing the protected final design checks.'};
   }catch(e){return reject('Alternative validation or comparable geometry review unavailable.');}
 }
 function selectAlternative(fixed,base,cues,makeAlternative,{roofReview,edgeReview,makeLocalAlternative}={}){
   const blocked=obstruction(base,cues),r={schema:'technic-car-cabin-alternative-v1',status:'not-needed',selected:'original',attempts:0,obstruction:blocked,reason:'No substantial horizontal shell obstruction on both estimated windows.',physicalFitCertified:false};
   // At most one extra search; do not rerun the full strategy on good
   // windows or on images with missing cabin evidence.
   if(blocked.length===2&&blocked.every(x=>x.blockedPercent>=20&&x.coveragePercent<35)&&typeof makeAlternative==='function'&&typeof roofReview==='function'){
     r.attempts=1;let candidate=null;
     try{candidate=makeAlternative();}catch(e){r.status='withheld';r.reason='The cabin-aware alternative could not be generated; original retained.';}
     if(!candidate){r.status='withheld';r.reason='The cabin-aware alternative could not be generated; original retained.';}
     if(candidate){const audit=compare(fixed,base,candidate,cues,{roofReview,edgeReview});r.audit=audit;r.reason=audit.reason;r.status=audit.eligible?'selected':'withheld';if(audit.eligible){r.selected='cabin-aware';return {...candidate,cabinAlternative:r};}}
   }
   // Only after the original broad search was rejected, try one exact
   // pre-detail replay. Keep both audits; never loosen final thresholds.
   if(r.status==='withheld'&&typeof makeLocalAlternative==='function'){
     const local=localObstruction(base,cues);
     if(local){r.attempts++;r.local={...local,replayCompleted:false};r.broadAudit=r.audit||null;r.broadReason=r.reason;r.audit=null;let candidate=null;
       try{candidate=makeLocalAlternative(local);}catch(e){candidate=null;}
       if(candidate?.shellBodywork?.localReplay?.omittedGroup!==local.group){r.reason='Local shell replay or detail search failed; original retained.';candidate=null;}
       if(candidate){r.local.replayCompleted=true;const audit=compare(fixed,base,candidate,cues,{roofReview,edgeReview});r.audit=audit;r.reason=audit.reason;r.status=audit.eligible?'selected':'withheld';if(audit.eligible){r.selected='local-cabin-aware';return {...candidate,cabinAlternative:r};}}
     }
   }
   return {...base,cabinAlternative:r};
 }
 return Object.freeze({review,refine,obstruction,localObstruction,compare,selectAlternative});
});

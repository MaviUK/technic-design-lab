/* Final, visibility-aware fascia scoring and supported detail search.
 * Conservative nominal geometry, not a photometric likeness or physical fit test. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?()=>require('./car-local-fascia-access'):()=>root.TechnicLocalFasciaAccess);if(local)module.exports=api;else root.TechnicCarFascia=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape,getAccess){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],axes=[X,Y,Z],idx=a=>a.findIndex(v=>v!==0),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),mul=(a,k)=>a.map(v=>v*k||0),mirror=p=>[p[0],p[1],-p[2]||0],key=(p,a)=>p.join(',')+'|'+idx(a),copy=x=>JSON.parse(JSON.stringify(x)),round=x=>Math.round(x*100)/100;
 const beams={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},raw=(id,part,position,axis,along)=>({id,part,position:position.map(v=>Math.round(v*10)/10||0),axis,along,colour_key:'unspecified'}),pitch=.25;
 const roles=['headlight','rear-lamp','grille','front-bumper','rear-bumper'],roleView=r=>r==='rear-lamp'||r==='rear-bumper'?'rear':'front',isLamp=r=>r==='headlight'||r==='rear-lamp';
 const scope='Final end-view ray samples of visible nominal cell envelopes, not rendered-photo similarity. Only the foremost sampled piece receives feature credit; round tile faces use a circular preview mask, other envelopes are conservative filled boxes. Photo boxes and colours are estimated cues; hidden or misaligned features can be shown as neutral supports. New detail pieces require seated pins and actual tile sockets, static wheel/envelope checks, and non-decreasing side/plan overlap. Existing beam recolouring is preview-only. Outboard lamp relays use two-stud-attached plates and optional two-stud spacers, with at most two studs of lateral overhang and one of height offset. Only a wholly mislocated old opaque lamp tile may be replaced; its pinned carrier remains. Body-first search can add two mirrored liftarm rails with independently checked two-pin roots and two separate lamp-carrier joints per rail. Protected body-first mode can extend a visible paired lamp cluster with additional mirrored tiles on unused studs of its existing connected carriers; both target boxes must gain visible samples while every previous tile and mate is retained. Continuous rear-band cues additionally search a course of separately pinned two-stud lamp carriers on a free support row and rank uninterrupted visible runs in a single sample row, not emitted light. No actual colour availability, optical transparency, vehicle segmentation, exact moulds or physical fit certification.';
 function targets(layout,cues){
   const W=layout.dimensions.overallWidthStuds,H=layout.dimensions.heightStuds,g=layout.mount.groundPlaneStuds;
   if(!Number.isFinite(W)||!Number.isFinite(H)||W<1||W>60||H<1||H>100)throw Error('Invalid fascia dimensions.');
   const features=cues?.features||[];if(!Array.isArray(features)||features.length>20)throw Error('Invalid fascia cues.');
   const valid=f=>f&&roles.includes(f.role)&&f.view===roleView(f.role)&&f.box&&['left','top','width','height'].every(k=>Number.isFinite(f.box[k])&&f.box[k]>=0&&f.box[k]<=1)&&f.box.width>0&&f.box.height>0&&f.box.left+f.box.width<=1.001&&f.box.top+f.box.height<=1.001;
   return roles.flatMap(role=>{
     const fs=features.filter(f=>valid(f)&&f.role===role).sort((a,b)=>a.box.left-b.box.left);
     if(isLamp(role)?fs.length!==2||fs[0].pair!=='image-left'||fs[1].pair!=='image-right'||Math.abs(fs[0].box.left+fs[0].box.width+fs[1].box.left-1)>.025:fs.length!==1)return [];
     const boxes=fs.map(f=>({z0:(f.box.left-.5)*W,z1:(f.box.left+f.box.width-.5)*W,y0:g+(1-f.box.top-f.box.height)*H,y1:g+(1-f.box.top)*H}));
     const lightBar=role==='rear-lamp'&&fs.every(f=>f.signature==='continuous-rear-light-bar')&&Math.abs(fs[0].box.left+fs[0].box.width-.5)<=.002&&Math.abs(fs[1].box.left-.5)<=.002&&Math.abs(fs[0].box.top-fs[1].box.top)<=.002&&Math.abs(fs[0].box.height-fs[1].box.height)<=.002&&fs[0].box.width+fs[1].box.width>=.49;
     return [{role,view:roleView(role),boxes,lightBar,sign:((roleView(role)==='front')===(layout.source.frontEnd==='left'))?-1:1}];
   });
 }
 function grid(layout){
   const d=layout.dimensions,g=layout.mount.groundPlaneStuds,z0=Math.floor((-d.overallWidthStuds/2-1)/pitch),z1=Math.ceil((d.overallWidthStuds/2+1)/pitch),y0=Math.floor((g-1)/pitch),y1=Math.ceil((g+d.heightStuds+1)/pitch),size=(z1-z0)*(y1-y0);
   if(size>120000||size<1)throw Error('Fascia grid exceeds bounded design range.');
   return {z0,z1,y0,y1,cols:z1-z0,size};
 }
 function blank(g){const depth=new Float64Array(g.size);depth.fill(-Infinity);return {owner:Array(g.size).fill(null),depth};}
 function draw(g,raster,placed,sign){
   for(const p of placed){
     const cells=p.rod?[{box:p.rod.box}]:p.cells;
     for(const c of cells){
       const b=c.box,depth=sign===1?b.max[0]:-b.min[0];
       for(let iy=Math.max(g.y0,Math.floor(b.min[1]/pitch));iy<Math.min(g.y1,Math.ceil(b.max[1]/pitch));iy++)for(let iz=Math.max(g.z0,Math.floor(b.min[2]/pitch));iz<Math.min(g.z1,Math.ceil(b.max[2]/pitch));iz++){
         const y=(iy+.5)*pitch,z=(iz+.5)*pitch;if(y<b.min[1]||y>b.max[1]||z<b.min[2]||z>b.max[2])continue;
         if(p.def.roundFace&&Math.abs(p.axis[0])===0&&Math.abs(p.along[0])===0&&Math.hypot(y-(b.min[1]+b.max[1])/2,z-(b.min[2]+b.max[2])/2)>.5)continue;
         const i=(iy-g.y0)*g.cols+iz-g.z0;
         // Equal-depth ties retain the original surface; do not credit a
         // feature that only overlaps its support's projected boundary.
         if(depth>raster.depth[i]+1e-8){raster.depth[i]=depth;raster.owner[i]=p.id;}
       }
     }
   }
   return raster;
 }
 function prepare(layout,cues){
   const ts=targets(layout,cues),g=grid(layout);
   for(const t of ts){t.cols=g.cols;t.flags=new Uint8Array(g.size);t.samples=t.boxes.map(()=>0);for(let iy=g.y0;iy<g.y1;iy++)for(let iz=g.z0;iz<g.z1;iz++){
     const y=(iy+.5)*pitch,z=(iz+.5)*pitch,k=t.boxes.findIndex(b=>y>=b.y0&&y<=b.y1&&z>=b.z0&&z<=b.z1);
     if(k>=0){t.flags[(iy-g.y0)*g.cols+iz-g.z0]=k+1;t.samples[k]++;}
   }}
   return {g,ts:ts.filter(t=>t.samples.every(n=>n>0))};
 }
 function score(t,raster,paint){
   let seen=0,hit=0;const boxHits=t.samples.map(()=>0),visible=new Set();
   for(let i=0;i<raster.owner.length;i++){const id=raster.owner[i];if(!id||paint[id]!==t.role)continue;seen++;visible.add(id);if(t.flags[i]){hit++;boxHits[t.flags[i]-1]++;}}
   const total=t.samples.reduce((a,b)=>a+b,0);
   let bar={};
   if(t.lightBar){
     const targetCols=new Set(),visibleCols=new Set();let run=0,longest=0;
     for(let i=0;i<t.flags.length;i++){
       if(i%t.cols===0)run=0;
       if(t.flags[i])targetCols.add(i%t.cols);
       if(t.flags[i]&&paint[raster.owner[i]]===t.role){visibleCols.add(i%t.cols);longest=Math.max(longest,++run);}else run=0;
     }
     bar={lightBar:{targetColumns:targetCols.size,visibleColumns:visibleCols.size,longestUninterruptedColumns:longest,uninterruptedPercent:round(100*longest/targetCols.size)}};
   }
   return {...bar,targetSamples:total,visibleSamples:seen,matchedSamples:hit,coveragePercent:round(100*hit/total),precisionPercent:seen?round(100*hit/seen):null,overlapPercent:round(100*hit/(total+seen-hit)),boxHits,visibleIds:[...visible].sort()};
 }
 function review(layout,cues){
   const {g,ts}=prepare(layout,cues),p=layout.placements.map(C.place),paint={...layout.featureBodywork?.appearance,...layout.fascia?.appearance};
   const views={front:draw(g,blank(g),p,layout.source.frontEnd==='left'?-1:1),rear:draw(g,blank(g),p,layout.source.frontEnd==='left'?1:-1)};
   return ts.map(t=>({role:t.role,...score(t,views[t.view],paint)}));
 }
 // Lower end surface depth derived from the *same* side-height and
 // overhead width trace, not a claimed reconstruction of a bumper.
 // At each y/z sample, find the first silhouette station in the
 // front/rear overhang that can contain it. Keep the three lateral
 // regions independent so a prominent centre cannot mask weak corners.
 function endContourTargets(l,transition=false){
   const g=grid(l),L=l.dimensions.lengthStuds,stations=l.target.stations,ground=l.mount.groundPlaneStuds,W=l.dimensions.overallWidthStuds,front=l.source.frontEnd==='right'?1:-1,targets=[];
   for(const [role,sign] of [['front',front],['rear',-front]]){
     const end=sign<0?0:L,axle=sign<0?l.dimensions.axlesStuds[0]:l.dimensions.axlesStuds[1],span=Math.abs(axle-end)-1;if(span<3)continue;
     const ref=stations[sign<0?Math.min(2,L):Math.max(0,L-2)],bottom=ground+ref.bottom,low=transition?bottom+Math.max(0,(ref.top-ref.bottom)*.15):bottom,high=transition?ground+Math.max(...stations.filter(s=>Math.abs(s.x-end)<=span).map(s=>s.top)):Math.min(ground+ref.top,low+Math.max(2,(ref.top-ref.bottom)*.62));
     const depth=new Float64Array(g.size);depth.fill(NaN);const flags=new Uint8Array(g.size),count=[0,0,0];let varying=false,minDepth=Infinity,maxDepth=-Infinity;
     const sample=x=>{const a=stations[Math.floor(x)],b=stations[Math.ceil(x)],f=x-Math.floor(x);return {top:ground+a.top+(b.top-a.top)*f,bottom:ground+a.bottom+(b.bottom-a.bottom)*f,width:a.planWidth+(b.planWidth-a.planWidth)*f};};
     for(let iy=g.y0;iy<g.y1;iy++){const y=(iy+.5)*pitch;if(y<low||y>high)continue;const row=[];
       for(let iz=g.z0;iz<g.z1;iz++){const z=(iz+.5)*pitch;if(Math.abs(z)>W/2)continue;
         for(let dist=.25;dist<=span;dist+=.5){const x=end-sign*dist,p=sample(x);if(y<p.bottom||y>p.top||Math.abs(z)>p.width/2)continue;
           const q=(iy-g.y0)*g.cols+iz-g.z0,zone=z<-W*.22?0:z>W*.22?2:1;depth[q]=sign*x;flags[q]=zone+1;count[zone]++;row.push(dist);minDepth=Math.min(minDepth,dist);maxDepth=Math.max(maxDepth,dist);break;}
       }
       if(row.length&&Math.max(...row)-Math.min(...row)>=.75)varying=true;
     }
     if((varying||transition&&maxDepth-minDepth>=.75)&&count.every(n=>n>0)){const x0=Math.floor(Math.min(end,axle)/pitch),x1=Math.ceil(Math.max(end,axle)/pitch);targets.push({role,sign,end,axle,depth,flags,count,...(transition?{transition:true,x0,x1,cols:g.cols,ground,stations}: {})});}
   }
   return {g,targets};
 }
 // Visibility-aware overhead raster limited to the same end overhang.
 // This measures nominal cells, not an exact outer mould or hinge seam.
 function topRaster(g,t,placed,r=null){
   if(!r){const size=(t.x1-t.x0)*g.cols,depth=new Float64Array(size);depth.fill(-Infinity);r={depth,owner:Array(size).fill(null)};}
   for(const p of placed)for(const c of p.rod?[{box:p.rod.box}]:p.cells){const b=c.box;
     for(let ix=Math.max(t.x0,Math.floor(b.min[0]/pitch));ix<Math.min(t.x1,Math.ceil(b.max[0]/pitch));ix++)for(let iz=Math.max(g.z0,Math.floor(b.min[2]/pitch));iz<Math.min(g.z1,Math.ceil(b.max[2]/pitch));iz++){
       const x=(ix+.5)*pitch,z=(iz+.5)*pitch,q=(ix-t.x0)*g.cols+iz-g.z0;if(x<b.min[0]||x>b.max[0]||z<b.min[2]||z>b.max[2])continue;
       if(c.radial&&Math.abs(c.radial.axis[1])===1&&Math.hypot(x-c.radial.center[0],z-c.radial.center[2])>c.radial.radius)continue;
       if(b.max[1]>r.depth[q]+1e-8){r.depth[q]=b.max[1];r.owner[q]=p.id;}
     }
   }return r;
 }
 const nearEnd=(t,r,i)=>t.flags[i]>0&&r.depth[i]>=t.depth[i]-1.5&&r.depth[i]<=t.depth[i]+.5;
 const visibleEnd=(t,r,paint,i)=>nearEnd(t,r,i)&&paint.has(r.owner[i]);
 function endLinks(t,g,r,paint,old=null,oldPaint=null,newIds=null){
   const links=[0,0,0],joins=[0,0,0];
   for(let i=0;i<t.depth.length-g.cols;i++){
     const j=i+g.cols,f=t.flags[i]-1;if(f<0||t.flags[j]-1!==f||!visibleEnd(t,r,paint,i)||!visibleEnd(t,r,paint,j)||Math.abs(r.depth[i]-r.depth[j])>.7500001)continue;
     links[f]++;
     if(old&&[i,j].some((a,k)=>{const b=k===0?j:i;return visibleEnd(t,old,oldPaint,a)&&old.owner[a]===r.owner[a]&&!visibleEnd(t,old,oldPaint,b)&&newIds.has(r.owner[b]);}))joins[f]++;
   }return {links,joins};
 }
 function contourScore(t,r,paint,g,top=null){
   const suffix=t.transition?'-end-deck':'-lower-end',out=t.count.map((samples,i)=>({view:t.role+'-'+['left','centre','right'][i]+suffix,samples,nearSamples:0,cladSamples:0}));
   const decks=top?[new Set(),new Set(),new Set()]:null;
   for(let i=0;i<t.depth.length;i++){const f=t.flags[i]-1;if(!nearEnd(t,r,i))continue;out[f].nearSamples++;if(!paint.has(r.owner[i]))continue;out[f].cladSamples++;
     if(top){
       // Find an overhead ray just inside the same visible end cell,
       // at the same lateral sample. Credit only the SAME body piece,
       // near the local side-trace deck height and upper edge.
       const x=t.sign*r.depth[i]-t.sign*pitch*.5,ix=Math.floor(x/pitch),sx=(ix+.5)*pitch;if(ix<t.x0||ix>=t.x1)continue;
       const a=t.stations[Math.floor(sx)],b=t.stations[Math.ceil(sx)],u=sx-Math.floor(sx);if(!a||!b)continue;
       const expected=t.ground+a.top+(b.top-a.top)*u,z=i%g.cols,q=(ix-t.x0)*g.cols+z,y=(Math.floor(i/g.cols)+g.y0+.5)*pitch;
       if(top.owner[q]===r.owner[i]&&top.depth[q]>=expected-1&&top.depth[q]<=expected+.5&&y>=top.depth[q]-1.5&&y<=top.depth[q]+.01)decks[f].add(q);
     }
   }
   if(top){const edges=endLinks(t,g,r,paint).links;out.forEach((v,i)=>{v.continuousEdges=edges[i];v.deckContacts=decks[i].size;});}
   return out;
 }
 function reviewEndContours(layout,skin,transition=false){
   const {g,targets}=endContourTargets(layout,transition),p=layout.placements.map(C.place),paint=new Set(p.filter(q=>['panel','curved-panel','plate','tile','slope'].includes(q.def.kind)&&skin.isBodyPaint(layout,q)).map(q=>q.id));
   return targets.flatMap(t=>contourScore(t,draw(g,blank(g),p,t.sign),paint,g,transition?topRaster(g,t,p):null));
 }
 function refineEndContours(layout,skin,{maxParts=M.MAX,maxGroups=2,protectBody=null,allowSupports=true,transition=false}={}){
   const field=transition?'endDeckTransitions':'endContours';
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout[field])throw Error('Start with a scale model before the requested end contour stage.');
   if(protectBody!==null&&typeof protectBody!=='function'||typeof allowSupports!=='boolean'||typeof transition!=='boolean')throw Error('Invalid lower end preservation gate.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>4)throw Error('Invalid lower end contour budget.');
   const out=copy(layout),r={schema:transition?'technic-car-end-deck-transition-v1':'technic-car-lower-end-contours-v1',status:'withheld',groups:[],appearance:{},partIds:[],trials:0,addedParts:0,physicalFitCertified:false,scope:transition?'Independent end-to-deck samples from varying side and plan silhouettes. Require a visible old/new vertical seam with a maximum three-quarter-stud nominal depth step on both corners, plus more overhead contacts on the same body pieces near the estimated deck height. Actual handed pinned moulds and optional generated supports; protect original parts and every existing surface score. No exact bumper seam, opening bonnet or boot, measured shape, moving clearance or physical fit.':'Independent lower front/rear end rays follow the first side-height/overhead-width station capable of containing each sample; only evidenced varying end depths are scored. Mirror real handed corner moulds with two independently seated pins per panel. Optionally generate a transverse pinned support beam on two distinct original bores, with separate free bores for all four corner-panel pin seats. Protect all original joints and end/body scores. Static nominal silhouette proxy only, not measured bumper shape, moving clearance, exact mould or physical fit.'};out[field]=r;
   if(layout.mount?.status!=='nominal-mounted'){r.reason='Mounted nominal geometry required.';return out;}
   const {g,targets}=endContourTargets(layout,transition);if(!targets.length){r.reason=transition?'No varying end profile evidenced by the side and overhead traces.':'No independently varying lower end depth in the silhouette/width trace.';return out;}
   let parts=M.validate(layout.placements),valid=C.validateAssembly(parts),shape=Shape.review(layout);if(!valid.ok)throw Error('Connected nominal end contour baseline required.');
   const pkey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),pin=(id,pos)=>raw(id,'2780',pos,X,Y);
   const scene=()=>{const pp=parts.map(C.place),solid=pp.flatMap(p=>p.cells),used=new Set(valid.mates.map(m=>m.host+':'+m.port)),free=pp.flatMap(p=>p.ports).filter(p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[0])===1&&!used.has(p.id)),map=new Map(free.map(p=>[key(p.center,X),p])),paint=new Set(pp.filter(q=>['panel','curved-panel','plate','tile','slope'].includes(q.def.kind)&&(r.appearance[q.id]==='body'||skin.isBodyPaint(layout,q))).map(p=>p.id)),rasters=targets.map(t=>draw(g,blank(g),pp,t.sign)),tops=transition?targets.map(t=>topRaster(g,t,pp)):[];return {solid,free,map,paint,rasters,tops,scores:targets.flatMap((t,i)=>contourScore(t,rasters[i],paint,g,tops[i]))};};
   function opts(sc,t,tag,supportId=null){
     const out=[],seen=new Set(),fit=p=>C.place(p).cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box)&&!sc.solid.some(q=>C.cellOverlap(c,q))&&(t.sign<0?c.box.max[0]<t.axle:c.box.min[0]>t.axle));
     function seats(p){const P=C.place(p),all=[];for(const port of P.ports.filter(t=>t.type==='round'&&t.depth===1&&Math.abs(t.axis[0])===1))for(const d of [-1,1]){const h=sc.map.get(key(add(port.center,X,d),X));if(h&&(!supportId||h.owner===supportId))all.push({port,h,at:add(port.center,X,d*.5)});}
       let best=null;for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j],d=Math.hypot(...add(a.port.center,b.port.center,-1));if(a.port.id!==b.port.id&&a.h.id!==b.h.id&&d>=1&&(!best||d>best.d))best={a,b,d};}return best?[best.a,best.b]:null;}
     // Local handed moulds reflect their local port axis. Reverse both
     // cardinal axes for the opposite lateral half to keep body-up and
     // longitudinal depth unchanged in world coordinates.
     for(const pair of [['2438','2442'],['61071','61070'],['4527','5426']])for(const dir of [-1,1])for(const swap of [false,true]){
       const ids=swap?pair.slice().reverse():pair,axis=mul(X,dir),along=mul(Z,dir),template=C.place(raw('template',ids[0],[0,0,0],axis,along));
       for(const h of sc.free){if(supportId&&h.owner!==supportId)continue;if(h.center[2]<=0||(t.sign<0?h.center[0]>=t.axle-1:h.center[0]<=t.axle+1))continue;
         for(const q of template.ports)for(const d of [-1,1]){const pos=add(add(h.center,X,d),q.center,-1);if(pos[2]<.5)continue;const k=ids[0]+'|'+axis+'|'+pos;if(seen.has(k))continue;seen.add(k);
           const a=raw(tag+'-a',ids[0],pos,axis,along),b=raw(tag+'-b',ids[1],mirror(pos),mul(axis,-1),mul(along,-1)),A=C.place(a),B=C.place(b);
           if(A.cells.some(c=>c.box.min[2]<0)||B.cells.some(c=>c.box.max[2]>0)||!fit(a)||!fit(b)||A.cells.some(c=>B.cells.some(d=>C.cellOverlap(c,d))))continue;
           const aa=seats(a),bb=seats(b);if(!aa||!bb||new Set(aa.concat(bb).map(q=>q.h.id)).size!==4)continue;
           const added=[a,b],roots={};for(const [part,ss] of [[a,aa],[b,bb]])roots[part.id]=ss.map((v,i)=>{const id=part.id+'-pin-'+i;added.push(pin(id,v.at));return {pinId:id,panelPort:v.port.id,hostPort:v.h.id};});
           out.push({added,skinIds:[a.id,b.id],roots,role:t.role});if(out.length>=160)return out;
         }
       }
     }
     return out;
   }
   // Add a transverse liftarm only as part of a complete mirrored
   // contour module. Use two original, symmetric unused X-axis bores
   // for the beam roots and four DIFFERENT holes for the panel pins.
   // Never claim that two stacked 2L pins can occupy the same bore.
   function supportOpts(sc,t,tag){
     const result=[],seen=new Set(),seeds=[];
     const original=sc.free.filter(h=>h.center[2]>0&&(t.sign<0?h.center[0]<t.axle-1:h.center[0]>t.axle+1));
     for(const h of original){
       const m=sc.map.get(key(mirror(h.center),X));if(!m||h.id===m.id)continue;
       for(const [len,id] of [[7,'32524'],[9,'40490'],[11,'32525'],[13,'41239'],[15,'32278']]){
         const half=(len-1)/2;if(h.center[2]>half||!Number.isInteger(half-h.center[2]))continue;
         // The two symmetric root holes must be internal, leaving
         // enough distinct outboard seats for each handed mould.
         if(half-h.center[2]<2)continue;
         const pos=add([h.center[0],h.center[1],-half],X,t.sign),k=id+'|'+pos+'|'+h.center[2];if(seen.has(k))continue;seen.add(k);
         const beam=raw(tag+'-support-'+seeds.length,id,pos,X,Z),placed=C.place(beam);
         if(!placed.cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box)&&!sc.solid.some(q=>C.cellOverlap(c,q))&&(t.sign<0?c.box.max[0]<t.axle:c.box.min[0]>t.axle)))continue;
         const roots=[];
         for(const host of [h,m]){
           const q=placed.ports.find(p=>p.center.every((v,i)=>v===add(host.center,X,t.sign)[i]));if(!q)break;
           roots.push({pinId:beam.id+'-pin-'+roots.length,hostPort:host.id,supportPort:q.id,position:add(host.center,X,t.sign*.5)});
         }
         if(roots.length!==2)continue;
         const added=[beam,...roots.map(v=>pin(v.pinId,v.position))];
         if(!Mount.screenCladding(layout,added).ok)continue;
         const used=new Set(roots.flatMap(v=>[v.hostPort,v.supportPort])),free=sc.free.filter(p=>!used.has(p.id)).concat(placed.ports.filter(p=>p.type==='round'&&p.depth===1&&!used.has(p.id)));
         const next={...sc,solid:sc.solid.concat(placed.cells),free,map:new Map(free.map(p=>[key(p.center,X),p]))};
         seeds.push({beam,roots,added,next});
         if(seeds.length>=32)break;
       }if(seeds.length>=32)break;
     }
     for(const seed of seeds){
       for(const o of opts(seed.next,t,tag,seed.beam.id)){
         result.push({...o,added:seed.added.concat(o.added),supportIds:[seed.beam.id],supportRoots:Object.fromEntries([[seed.beam.id,seed.roots.map(({position,...v})=>v)]])});
         if(result.length>=160)return result;
       }
     }
     return result;
   }
   const first=scene();r.before=first.scores;
   if(transition&&!targets.some((t,i)=>first.scores[i*3].cladSamples>0&&first.scores[i*3+2].cladSamples>0)){r.after=copy(r.before);r.reason='No mirrored existing end skin to join to the deck.';return out;}
   // The public transition routine is conservative even outside
   // body-first orchestration; retain all already visible surface
   // counts, including the previous lower end targets.
   const surfaceReview=l=>[reviewEndContours(l,skin),...['review','reviewDecks','reviewContours','reviewQuarters','reviewTransitions'].map(k=>skin[k](l)),[skin.reviewRoof(l)].filter(Boolean)];
   const preserve=(a,b)=>a.length===b.length&&a.every((set,i)=>set.length===b[i].length&&set.every((v,j)=>{const n=b[i][j];return v.view===n.view&&v.samples===n.samples&&n.cladSamples>=v.cladSamples&&n.nearSamples>=v.nearSamples&&(n.continuousEdges??0)>=(v.continuousEdges??0);}));
   let priorSurfaces=transition?surfaceReview(layout):null;

   for(let i=0;i<maxGroups&&parts.length+6<=maxParts;i++){
     const sc=scene();let won=false;
     // Preserve the entire direct search as the first choice. Only
     // generate extra mounting hardware if no direct candidate passes.
     for(const generated of [false,true]){
       if(generated&&(!allowSupports||parts.length+9>maxParts))break;
       const rank=[];for(const t of targets){const zone=targets.indexOf(t)*3;if(transition&&(!sc.scores[zone].cladSamples||!sc.scores[zone+2].cladSamples))continue;const tag=(transition?'end-deck-':'lower-end-')+i+'-'+t.role,options=generated?supportOpts(sc,t,tag):opts(sc,t,tag);for(const o of options){
       const pp=o.added.map(C.place),paint=new Set([...sc.paint,...o.skinIds]),nextRasters=targets.map((v,j)=>draw(g,{owner:sc.rasters[j].owner.slice(),depth:sc.rasters[j].depth.slice()},pp,v.sign)),tops=transition?targets.map((v,j)=>topRaster(g,v,pp,{owner:sc.tops[j].owner.slice(),depth:sc.tops[j].depth.slice()})):[],scores=targets.flatMap((v,j)=>contourScore(v,nextRasters[j],paint,g,tops[j]));
       if(scores.some((v,j)=>v.cladSamples<sc.scores[j].cladSamples||v.nearSamples<sc.scores[j].nearSamples||(v.continuousEdges??0)<(sc.scores[j].continuousEdges??0)||(v.deckContacts??0)<(sc.scores[j].deckContacts??0)))continue;
       const k=targets.indexOf(t)*3,d=scores.map((v,j)=>v.cladSamples-sc.scores[j].cladSamples);if(d[k]<=0||d[k+2]<=0)continue;
       const joins=transition?endLinks(t,g,nextRasters[k/3],paint,sc.rasters[k/3],sc.paint,new Set(o.skinIds)).joins:null;
       if(transition&&![k,k+2].every((j,i)=>joins[i*2]>0&&scores[j].continuousEdges>sc.scores[j].continuousEdges&&scores[j].deckContacts>sc.scores[j].deckContacts))continue;
       rank.push({o,scores,joins,value:2*(d[k]+d[k+2])+d.reduce((a,b)=>a+b,0)+(joins?10*(joins[0]+joins[2])+5*(scores[k].deckContacts-sc.scores[k].deckContacts+scores[k+2].deckContacts-sc.scores[k+2].deckContacts):0)});
     }}
     rank.sort((a,b)=>b.value-a.value||a.o.added.length-b.o.added.length);
     for(const item of rank.slice(0,18)){if(r.trials>=72)break;r.trials++;const o=item.o,next=parts.concat(o.added);if(!Mount.screenCladding(layout,o.added).ok)continue;
       const v=C.validateAssembly(next),keys=new Set(v.mates.map(pkey));if(!v.ok||valid.mates.some(m=>!keys.has(pkey(m))))continue;
       if(Object.values(o.roots).flat().some(root=>{const j=v.mates.filter(m=>m.type==='pin-joint'&&m.shaft===root.pinId);return j.length!==2||!j.some(m=>m.host+':'+m.port===root.hostPort)||!j.some(m=>m.host+':'+m.port===root.panelPort);}))continue;
       if(Object.values(o.supportRoots||{}).flat().some(root=>{const j=v.mates.filter(m=>m.type==='pin-joint'&&m.shaft===root.pinId);return j.length!==2||!j.some(m=>m.host+':'+m.port===root.hostPort)||!j.some(m=>m.host+':'+m.port===root.supportPort);}))continue;
       const paint={...r.appearance,...Object.fromEntries(o.skinIds.map(id=>[id,'body']))},trial={...layout,placements:next,[field]:{...r,appearance:paint,groups:r.groups.concat([{role:o.role}])}},metric=Shape.review(trial);
       if(metric.side.intersectionOverUnionPercent<shape.side.intersectionOverUnionPercent||metric.top.intersectionOverUnionPercent<shape.top.intersectionOverUnionPercent||protectBody&&!protectBody({...layout,placements:parts,[field]:r},trial))continue;
       const newSurfaces=transition?surfaceReview(trial):null;if(transition&&!preserve(priorSurfaces,newSurfaces))continue;if(transition)priorSurfaces=newSurfaces;
       parts=next;valid=v;shape=metric;r.appearance=paint;r.partIds.push(...o.added.map(p=>p.id));r.groups.push({role:o.role,skinIds:o.skinIds,partIds:o.added.map(p=>p.id),roots:o.roots,...(item.joins?{seamContacts:item.joins}:{}),...(o.supportIds?{supportIds:o.supportIds,supportRoots:o.supportRoots}:{})});won=true;break;
     }if(won)break;
     }if(!won)break;
   }
   r.after=scene().scores;r.addedParts=r.partIds.length;if(r.addedParts){r.status='nominal-selected';out.placements=M.validate(parts);out.validation=valid;out.bom=M.bom(parts);}else r.reason=transition?'No mirrored supported join improved both end corners and their deck contacts without regression.':'No connected mirrored corner pair improved both outer lower-end targets without regression.';return out;
 }
 // Join the centre of an end face to existing outboard skin using
 // one symmetrical, actually pinned, broad panel. Horizontal ray
 // adjacency is independent of the vertical bumper-to-deck evidence.
 function centreSeams(t,g,r,paint,old=null,oldPaint=null,newId=null){
   const n=[0,0];
   for(let i=0;i<r.owner.length;i++){
     if(i%g.cols===g.cols-1)continue;
     const j=i+1,z=(i%g.cols+g.z0+1)*pitch;
     if(z===0||!(t.flags[i]===2||t.flags[j]===2)||!visibleEnd(t,r,paint,i)||!visibleEnd(t,r,paint,j)||r.owner[i]===r.owner[j]||Math.abs(r.depth[i]-r.depth[j])>.7500001)continue;
     if(old){
       const inner=z<0?j:i,outer=z<0?i:j;
       if(r.owner[inner]!==newId||r.owner[outer]!==old.owner[outer]||!visibleEnd(t,old,oldPaint,outer)||visibleEnd(t,old,oldPaint,inner))continue;
     }
     n[z<0?0:1]++;
   }return n;
 }
 function centreScores(t,g,r,paint){
   const c=contourScore(t,r,paint,g)[1],seams=centreSeams(t,g,r,paint);
   return {...c,view:t.role+'-centre-join',leftSeams:seams[0],rightSeams:seams[1]};
 }
 const endPaint=(l,skin,p)=>new Set(p.filter(q=>['panel','curved-panel','plate','tile','slope'].includes(q.def.kind)&&skin.isBodyPaint(l,q)).map(q=>q.id));
 function reviewEndCentre(l,skin){
   const {g,targets}=endContourTargets(l,true),p=l.placements.map(C.place),paint=endPaint(l,skin,p);
   return targets.map(t=>centreScores(t,g,draw(g,blank(g),p,t.sign),paint));
 }
 function refineEndCentre(layout,skin,{maxParts=M.MAX,maxGroups=2,protectBody=null,allowSupports=true,allowSplitSupports=true}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.endCentreSkin)throw Error('Start with a scale model before end centre skin.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>2||typeof allowSupports!=='boolean'||typeof allowSplitSupports!=='boolean'||protectBody!==null&&typeof protectBody!=='function')throw Error('Invalid end centre budget or preservation gate.');
   const out=copy(layout),r={schema:'technic-car-end-centre-skin-v1',status:'withheld',groups:[],appearance:{},partIds:[],trials:0,addedParts:0,physicalFitCertified:false,scope:'Static nominal centre end skin. A centred symmetric real panel requires two independently seated symmetric pins on original unused bores, or one complete transverse carrier on two original mirrored bores with two different free carrier seats and four exact pin joints. When a continuous beam is obstructed, two separately rooted mirrored carriers can supply the two panel seats, with six exact pin joints and distinct bores. Direct mounting, then a single transverse beam, then separate carriers are tried in that order. Requires gains on the centre target, and new horizontal near-depth seams to existing skin on BOTH sides. Retains the original body, joints, all accepted surface counts and static wheel reservations. No exact mould, real-photo similarity, ventilation, moving clearance or physical fit certification.'};out.endCentreSkin=r;
   if(layout.mount?.status!=='nominal-mounted'){r.reason='Mounted nominal geometry required.';return out;}
   const {g,targets}=endContourTargets(layout,true);
   if(!targets.length){r.reason='No varying end profile evidenced by the side and overhead traces.';return out;}
   let parts=M.validate(layout.placements),valid=C.validateAssembly(parts),shape=Shape.review(layout);
   if(!valid.ok)throw Error('Connected nominal end centre baseline required.');
   const asLayout=()=>({...layout,placements:parts,endCentreSkin:r});
   const scorePass=(a,b)=>a.length===b.length&&a.every((v,i)=>v.view===b[i].view&&v.samples===b[i].samples&&['nearSamples','cladSamples','continuousEdges','deckContacts','leftSeams','rightSeams'].every(k=>(b[i][k]??0)>=(v[k]??0)));
   const surfaceReview=l=>[reviewEndContours(l,skin),reviewEndContours(l,skin,true),reviewEndCentre(l,skin),...['review','reviewDecks','reviewContours','reviewQuarters','reviewTransitions'].map(k=>skin[k](l)),[skin.reviewRoof(l)].filter(Boolean)];
   const pkey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
   let surfaces=surfaceReview(layout);r.before=surfaces[2];
   for(let step=0;step<maxGroups&&parts.length+3<=maxParts;step++){
     const placed=parts.map(C.place),solid=placed.flatMap(p=>p.cells),paint=endPaint(asLayout(),skin,placed),used=new Set(valid.mates.map(m=>m.host+':'+m.port)),free=placed.flatMap(p=>p.ports).filter(p=>p.type==='round'&&p.depth===1&&Math.abs(p.axis[0])===1&&!used.has(p.id)),map=new Map(free.map(p=>[key(p.center,X),p])),rasters=targets.map(t=>draw(g,blank(g),placed,t.sign));
     const pin=p=>raw(p.pinId,'2780',p.position,X,Y);
     let won=false;
     // Prefer the smallest complete attachment route across both ends;
     // a split carrier pair is an atomic fallback after the single beam.
     for(const mode of ['direct','beam','split']){
       if(mode!=='direct'&&(!allowSupports||parts.length+6>maxParts))break;
       if(mode==='split'&&(!allowSplitSupports||parts.length+9>maxParts))break;
       const rank=[];
       for(const [ti,t] of targets.entries()){
         if(r.groups.some(q=>q.role===t.role))continue;
         const previous=contourScore(t,rasters[ti],paint,g);if(!previous[0].cladSamples||!previous[2].cladSamples)continue;
         const before=centreScores(t,g,rasters[ti],paint),seen=new Set(),tag='end-centre-'+t.role;
         const fits=(p,occupied,visible)=>C.place(p).cells.every(c=>Body.boxFits(layout,c.box,visible)&&Body.reserveFits(layout,c.box)&&!occupied.some(b=>C.cellOverlap(c,b))&&(t.sign<0?c.box.max[0]<t.axle:c.box.min[0]>t.axle));
         function search(hosts,hostMap,occupied,support=null){
           panels: for(const part of ['71709','15458','64782','11954'])for(const dir of [-1,1]){
             const axis=mul(X,dir),along=mul(Z,dir),proto=C.place(raw('centre-template',part,[0,0,0],axis,along)),ports=proto.ports.filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[0])===1&&q.center[2]>0);
             for(const h of hosts){
               if(h.center[2]<=0||(t.sign<0?h.center[0]>=t.axle-1:h.center[0]<=t.axle+1))continue;
               const mh=hostMap.get(key(mirror(h.center),X));if(!mh||mh.id===h.id)continue;
               for(const q of ports){
                 if(q.center[2]!==h.center[2])continue;
                 const pos=add(add(h.center,X,t.sign),q.center,-1);if(pos[2]!==0)continue;
                 const k=part+'|'+dir+'|'+pos+(support?'|'+support.beams.map(p=>p.id).join(','):'');if(seen.has(k))continue;if(seen.size>=120)break panels;seen.add(k);
                 const panel=raw(tag+'-panel',part,pos,axis,along),P=C.place(panel);
                 if(!fits(panel,occupied,true))continue;
                 const a=P.ports.find(v=>v.type==='round'&&v.depth===1&&Math.abs(v.axis[0])===1&&v.center.every((x,i)=>x===add(h.center,X,t.sign)[i])),b=P.ports.find(v=>v.type==='round'&&v.depth===1&&Math.abs(v.axis[0])===1&&v.center.every((x,i)=>x===add(mh.center,X,t.sign)[i]));if(!a||!b||a.id===b.id)continue;
                 const roots=[[h,a],[mh,b]].map(([host,port],i)=>({pinId:tag+'-pin-'+i,hostPort:host.id,panelPort:port.id,position:add(host.center,X,t.sign*.5)})),added=[...(support?.added||[]),panel,...roots.map(pin)],nextR=draw(g,{depth:rasters[ti].depth.slice(),owner:rasters[ti].owner.slice()},added.map(C.place),t.sign),newPaint=new Set([...paint,panel.id]),after=centreScores(t,g,nextR,newPaint),joins=centreSeams(t,g,nextR,newPaint,rasters[ti],paint,panel.id);
                 if(after.cladSamples<=before.cladSamples||!scorePass([before],[after])||!joins.every(n=>n>0)||after.leftSeams<=before.leftSeams||after.rightSeams<=before.rightSeams)continue;
                 rank.push({added,panel,roots,role:t.role,joins,value:after.cladSamples-before.cladSamples+4*(joins[0]+joins[1]),support});
               }
             }
           }
         }
         if(mode==='direct'){search(free,map,solid);continue;}
         if(mode==='split'){
           // A centre blocker can make every continuous transverse
           // beam invalid. Search two separate mirrored short carriers,
           // each with two real original roots and a third free seat.
           const stations=new Map();
           for(const h of free){
             const [x,y,z]=h.center;if(z<=0||(t.sign<0?x>=t.axle-2:x<=t.axle+2))continue;
             const mh=map.get(key(mirror(h.center),X));if(!mh||h.id===mh.id)continue;
             const k=x+'|'+y;if(!stations.has(k))stations.set(k,{x,y,zs:[]});
             stations.get(k).zs.push(z);
           }
           let seeds=0,examined=0;
           splitSearch: for(const {x,y,zs} of stations.values())for(const len of [3,5,7])for(const start of [1,2,3,4]){
             const hi=start+len-1,anchors=[...new Set(zs)].filter(z=>z>=start&&z<=hi&&Number.isInteger(z-start)).sort((a,b)=>a-b);
             for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){
               const a=anchors[i],b=anchors[j];
               if(![1,2,3,4].some(z=>z>=start&&z<=hi&&z!==a&&z!==b))continue;
               if(++examined>120||seeds>=24||seen.size>=120)break splitSearch;
               const plus=raw(tag+'-split-'+seeds+'-a',beams[len],[x+t.sign,y,start],X,Z),minus=raw(tag+'-split-'+seeds+'-b',beams[len],[x+t.sign,y,-hi],X,Z),P=C.place(plus),N=C.place(minus);
               // The two carriers stay entirely outside the centreline.
               if(P.cells.some(q=>q.box.min[2]<=0)||N.cells.some(q=>q.box.max[2]>=0)||!fits(plus,solid,false)||!fits(minus,solid.concat(P.cells),false))continue;
               const rooted=[[P,a],[P,b],[N,-a],[N,-b]].map(([carrier,z],k)=>{
                 const h=map.get(key([x,y,z],X)),q=carrier.ports.find(v=>v.type==='round'&&v.depth===1&&Math.abs(v.axis[0])===1&&v.center.every((v,i)=>v===[x+t.sign,y,z][i]));
                 return h&&q?{pinId:carrier.id+'-pin-'+k,hostPort:h.id,supportPort:q.id,position:add(h.center,X,t.sign*.5)}:null;
               });
               if(rooted.some(q=>!q)||new Set(rooted.map(q=>q.hostPort)).size!==4||new Set(rooted.map(q=>q.supportPort)).size!==4)continue;
               const claimed=new Set(rooted.map(q=>q.supportPort)),hosts=[...P.ports,...N.ports].filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[0])===1&&!claimed.has(q.id)),added=[plus,minus,...rooted.map(pin)];
               if(!Mount.screenCladding(layout,added).ok)continue;
               seeds++;search(hosts,new Map(hosts.map(q=>[key(q.center,X),q])),solid.concat(P.cells,N.cells),{beams:[plus,minus],added,roots:rooted});
             }
           }
           continue;
         }
         // Each candidate carrier consumes two existing mirrored bores.
         // All prospective panel seats are other, unused carrier holes.
         const seedKeys=new Set();let seeds=0,examined=0;
         supportSearch: for(const h of free){
           if(h.center[2]<=0||(t.sign<0?h.center[0]>=t.axle-2:h.center[0]<=t.axle+2))continue;
           const mh=map.get(key(mirror(h.center),X));if(!mh||h.id===mh.id)continue;
           for(const len of [5,7,9,11,13,15]){
             const half=(len-1)/2,z=h.center[2];
             if(z>half||!Number.isInteger(half-z)||![1,2,3,4].some(a=>a<=half&&a!==z))continue;
             const pos=[h.center[0]+t.sign,h.center[1],-half],k=len+'|'+pos+'|'+z;if(seedKeys.has(k))continue;seedKeys.add(k);
             if(++examined>120||seeds>=24||seen.size>=120)break supportSearch;
             const beam=raw(tag+'-support-'+seeds,beams[len],pos,X,Z),B=C.place(beam);
             if(!fits(beam,solid,false))continue;
             const supportRoots=[h,mh].map((host,i)=>{
               const q=B.ports.find(v=>v.type==='round'&&v.depth===1&&Math.abs(v.axis[0])===1&&v.center.every((x,j)=>x===add(host.center,X,t.sign)[j]));
               return q?{pinId:beam.id+'-pin-'+i,hostPort:host.id,supportPort:q.id,position:add(host.center,X,t.sign*.5)}:null;
             });
             if(supportRoots.some(q=>!q)||supportRoots[0].supportPort===supportRoots[1].supportPort)continue;
             const claimed=new Set(supportRoots.map(q=>q.supportPort)),hosts=B.ports.filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[0])===1&&!claimed.has(q.id)),added=[beam,...supportRoots.map(pin)];
             if(!Mount.screenCladding(layout,added).ok)continue;
             seeds++;search(hosts,new Map(hosts.map(q=>[key(q.center,X),q])),solid.concat(B.cells),{beams:[beam],added,roots:supportRoots});
           }
         }
       }
       rank.sort((a,b)=>b.value-a.value||a.panel.part.localeCompare(b.panel.part)||a.panel.position.join(',').localeCompare(b.panel.position.join(',')));
       for(const c of rank.slice(0,18)){
         r.trials++;if(!Mount.screenCladding(layout,c.added).ok)continue;
         const next=parts.concat(c.added),v=C.validateAssembly(next),mates=new Set(v.mates.map(pkey));if(!v.ok||valid.mates.some(m=>!mates.has(pkey(m))))continue;
         const exact=(a,port)=>{const j=v.mates.filter(m=>m.type==='pin-joint'&&m.shaft===a.pinId);return j.length===2&&j.some(m=>m.host+':'+m.port===a.hostPort)&&j.some(m=>m.host+':'+m.port===port);};
         if(c.roots.some(a=>!exact(a,a.panelPort))||c.support?.roots.some(a=>!exact(a,a.supportPort)))continue;
         if(c.support){
           if(new Set(c.roots.map(q=>q.hostPort).concat(c.support.roots.map(q=>q.supportPort))).size!==c.support.roots.length+2)continue;
           if(new Set(c.support.roots.map(q=>q.hostPort)).size!==c.support.roots.length)continue;
           if(c.support.beams.length===2&&!c.support.beams.every(b=>{const ports=new Set(C.place(b).ports.map(q=>q.id));return c.roots.filter(q=>ports.has(q.hostPort)).length===1&&c.support.roots.filter(q=>ports.has(q.supportPort)).length===2;}))continue;
         }
         const appearance={...r.appearance,[c.panel.id]:'body'},trial={...layout,placements:next,endCentreSkin:{...r,appearance,groups:r.groups.concat([{role:c.role}])}},metric=Shape.review(trial);
         if(metric.side.intersectionOverUnionPercent<shape.side.intersectionOverUnionPercent||metric.top.intersectionOverUnionPercent<shape.top.intersectionOverUnionPercent||protectBody&&!protectBody(asLayout(),trial))continue;
         const checks=surfaceReview(trial);if(!surfaces.every((v,i)=>scorePass(v,checks[i])))continue;
         parts=next;valid=v;shape=metric;surfaces=checks;r.appearance=appearance;r.partIds.push(...c.added.map(p=>p.id));r.groups.push({role:c.role,panelId:c.panel.id,partIds:c.added.map(p=>p.id),roots:c.roots.map(({position,...p})=>p),seamContacts:c.joins,...(c.support?{...(c.support.beams.length===1?{supportId:c.support.beams[0].id}:{supportIds:c.support.beams.map(p=>p.id)}),supportRoots:c.support.roots.map(({position,...p})=>p)}:{})});won=true;break;
       }
       if(won)break;
     }
     if(!won)break;
   }
   r.after=surfaces[2];r.addedParts=r.partIds.length;
   if(r.addedParts){r.status='nominal-selected';out.placements=M.validate(parts);out.validation=valid;out.bom=M.bom(parts);}else r.reason='No direct or enabled generated symmetric centre module joins both existing sides and improves depth without regression.';
   return out;
 }
 function refine(layout,cues,{maxParts=M.MAX,maxPasses=10,protectBody=null,exactSourceRank=null}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.fascia)throw Error('Start with a scale model without final fascia refinement.');
   if(protectBody!==null&&typeof protectBody!=='function')throw Error('Invalid body preservation gate.');if(exactSourceRank!==null&&typeof exactSourceRank!=='function')throw Error('Invalid research source rank.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxPasses)||maxPasses<0||maxPasses>12)throw Error('Invalid fascia budget.');
   const out=copy(layout),r={schema:'technic-car-fascia-v1',status:'withheld',scope,roles:[],groups:[],partIds:[],removedPartIds:[],appearance:{},trials:0,addedParts:0,netAddedParts:0,physicalFitCertified:false};out.fascia=r;
   if(layout.mount?.status!=='nominal-mounted'){r.reason='Mounted-wheel nominal layout required.';return out;}
   const {g,ts}=prepare(layout,cues);if(!ts.length){r.reason='No usable labelled end-feature cue.';return out;}
   let parts=M.validate(layout.placements),v=C.validateAssembly(parts),shape=Shape.review(layout),paint={...layout.featureBodywork?.appearance};
   // Research early-access features are genuine retained painted placements.
   // Later replacement searches may extend them, but may not silently repaint
   // them neutral or another role. The normal final visibility score remains
   // mandatory, so metadata alone cannot certify a surviving cue.
   const earlyRoles=new Map((layout.researchEarlyFascia?.details??[]).flatMap(g=>(g.visibleIds??[]).map(id=>[id,g.role])));
   if([...earlyRoles].some(([id,role])=>!parts.some(p=>p.id===id)||paint[id]!==role))throw Error('Reserved early detail identity changed before late fascia search.');
   if(!v.ok)throw Error('Fascia detail requires valid nominal connections.');
   r.overlapBefore=shape.meanOverlapPercent;
   const L=layout.dimensions.lengthStuds,axles=layout.dimensions.axlesStuds,visual=(t,x)=>t.sign<0?x<=axles[0]-1:x>=axles[1]+1,nearEnd=(t,x)=>visual(t,x)&&Math.abs(x-(t.sign<0?0:L))<=Math.max(6,t.sign<0?axles[0]:L-axles[1]);
   const pin=(id,p,a)=>raw(id,'2780',p,a,axes.find(x=>idx(x)!==idx(a)));
   function scene(){
     const placed=parts.map(C.place),solid=placed.flatMap(p=>p.cells),used=new Set(v.mates.map(m=>m.host+':'+m.port)),free=placed.flatMap(p=>p.ports).filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id)),map=new Map(free.map(t=>[key(t.center,t.axis),t]));
     const views={front:draw(g,blank(g),placed,layout.source.frontEnd==='left'?-1:1),rear:draw(g,blank(g),placed,layout.source.frontEnd==='left'?1:-1)};
     return {placed,solid,free,map,views};
   }
   const fit=(p,sc)=>C.place(p).cells.every(c=>Body.boxFits(layout,c.box,true)&&Body.reserveFits(layout,c.box)&&!sc.solid.some(x=>C.cellOverlap(c,x)));
   function audit(added,removed=[]){
     if(!added.length&&!removed.length)return {next:parts,nv:v,after:shape};
     if(protectBody&&removed.length||parts.length+added.length-removed.length>maxParts||r.trials>=(exactSourceRank?240:85))return null;r.trials++;
     if(!Mount.screenCladding(layout,added).ok)return null;const next=parts.filter(p=>!removed.includes(p.id)).concat(added),nv=C.validateAssembly(next);if(!nv.ok)return null;
     for(const p of added){const d=C.place(p).def;if(p.part==='2780'&&nv.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length!==2)return null;if(d.kind==='plate'&&nv.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch').length<2)return null;if(d.kind==='tile'&&nv.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch').length!==d.length*d.width)return null;if(p.part==='32000'&&nv.mates.filter(m=>m.host===p.id&&m.type==='pin-joint').length!==2)return null;}
     if(protectBody){const key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),nextMates=new Set(nv.mates.map(key));if(v.mates.some(m=>!nextMates.has(key(m))))return null;}
     const after=Shape.review({...layout,placements:next});if(after.side.intersectionOverUnionPercent<shape.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<shape.top.intersectionOverUnionPercent)return null;
     if(layout.constructionRecovery?.localFasciaAccess===true&&(!getAccess()?.check(next,nv,new Set(r.partIds.concat(added.map(p=>p.id))),added.map(p=>p.id))))return null;
     return {next,nv,after};
   }
   function apply(o,ok,t){parts=ok.next;v=ok.nv;shape=ok.after;for(const [id,role] of Object.entries(o.patch)){paint[id]=role;r.appearance[id]=role;}r.partIds.push(...o.added.map(p=>p.id));r.removedPartIds.push(...(o.removed||[]));r.groups.push({role:t.role,mode:o.mode,visibleIds:o.ids,partIds:o.added.map(p=>p.id),removedPartIds:o.removed||[],...(o.railRoots?{railRoots:o.railRoots}:{}),...(o.extensionRoots?{extensionRoots:o.extensionRoots}:{}),...(o.halfPinRoots?{halfPinRoots:o.halfPinRoots}:{})});}
   function barPreserved(now,old){return !old.lightBar||!!now.lightBar&&now.lightBar.visibleColumns>=old.lightBar.visibleColumns&&now.lightBar.longestUninterruptedColumns>=old.lightBar.longestUninterruptedColumns;}
   function candidateScore(t,sc,o,baseline){
     const removed=o.removed||[];if(parts.length+o.added.length-removed.length>maxParts)return null;
     if(removed.some(id=>earlyRoles.has(id))||Object.entries(o.patch).some(([id,role])=>earlyRoles.has(id)&&earlyRoles.get(id)!==role))return null;
     const newPaint={...paint,...o.patch},added=o.added.map(C.place),kept=removed.length?sc.placed.filter(p=>!removed.includes(p.id)):null;
     const raster=(name,sign)=>kept?draw(g,blank(g),kept.concat(added),sign):added.length?draw(g,{owner:sc.views[name].owner.slice(),depth:sc.views[name].depth.slice()},added,sign):sc.views[name];
     const rr=raster(t.view,t.sign);
     const now=score(t,rr,newPaint);
     if(now.overlapPercent<=baseline.overlapPercent||now.matchedSamples<=baseline.matchedSamples||now.precisionPercent<55||!barPreserved(now,baseline))return null;
     if(isLamp(t.role)&&now.boxHits.some((n,i)=>n===0||protectBody&&n<baseline.boxHits[i]||o.extensionRoots&&n<=baseline.boxHits[i]))return null;
     if(protectBody&&baseline.precisionPercent!==null&&now.precisionPercent<baseline.precisionPercent)return null;
     if(o.extensionRoots&&(!baseline.visibleIds.every(id=>now.visibleIds.includes(id))||!o.ids.every(id=>now.visibleIds.includes(id))))return null;
     // Don't hide, recolour or diminish another accepted end detail.
     for(const other of ts.filter(x=>x!==t)){
       const old=score(other,sc.views[other.view],paint);
       const vv=other.view===t.view?rr:raster(other.view,other.sign),review=score(other,vv,newPaint);if(!barPreserved(review,old)||review.overlapPercent<old.overlapPercent||protectBody&&(review.matchedSamples<old.matchedSamples||old.precisionPercent!==null&&(review.precisionPercent===null||review.precisionPercent<old.precisionPercent)||review.boxHits.some((n,i)=>n<old.boxHits[i])))return null;
     }
     return {score:now.overlapPercent-baseline.overlapPercent+now.coveragePercent*.03-o.added.length*.012+(now.lightBar?(now.lightBar.uninterruptedPercent-baseline.lightBar.uninterruptedPercent)*.4:0),now};
   }
   function patchFor(role,ids,{replace=false}={}){const patch={};if(replace)for(const [id,k] of Object.entries(paint))if(k===role&&!ids.includes(id)&&!earlyRoles.has(id))patch[id]='neutral';for(const id of ids)patch[id]=role;return patch;}
   function existingOptions(t,sc){if(isLamp(t.role))return [];const opts=[],counts=new Map();
     for(let i=0;i<g.size;i++){const id=sc.views[t.view].owner[i];if(!id)continue;const n=counts.get(id)||[0,0];n[0]++;if(t.flags[i])n[1]++;counts.set(id,n);}
     for(const p of sc.placed){
       const n=counts.get(p.id);if(!n||n[1]<3||n[1]/n[0]<.60||!['beam','tile'].includes(p.def.kind)||!nearEnd(t,p.position[0])||roles.includes(paint[p.id])||paint[p.id]==='side-window')continue;
       const minX=Math.min(...p.cells.map(c=>c.box.min[0])),maxX=Math.max(...p.cells.map(c=>c.box.max[0]));
       if(maxX-minX>1.01)continue;const ids=[p.id];opts.push({added:[],patch:patchFor(t.role,ids),ids,mode:'existing-exposed-part-paint'});
     }
     return opts;
   }
   function beamOptions(t,sc,tag,asSupport=false){
     const b=t.boxes[0],opts=[],seen=new Set(),targetY=isLamp(t.role)?(b.y0+b.y1)/2:(b.y0+b.y1)/2;
     for(const p of sc.free){const a=axes[idx(p.axis)],[x,y,z]=p.center;if(z<=0||idx(a)===2||!nearEnd(t,x)||Math.abs(y-targetY)>3||!sc.map.has(key([x,y,-z],a))||asSupport&&idx(a)!==1)continue;
       for(const dir of [-1,1])for(const n of [3,5,7,9,11,13,15]){
         const half=(n-1)/2;if(half<z||half-z>4||asSupport&&n<7)continue;const pos=add([x,y,-half],a,dir),k=[pos.join(','),idx(a),n,z].join('|');if(seen.has(k))continue;seen.add(k);
         if(!nearEnd(t,pos[0])||Math.abs(pos[1]-targetY)>(asSupport?2.6:1.3))continue;
         const beam=raw(tag,beams[n],pos,a,Z);if(!fit(beam,sc))continue;
         const pins=[-z,z].map((zz,i)=>pin(tag+'-pin-'+i,add([x,y,zz],a,dir*.5),a));
         if(asSupport){opts.push({added:[beam,...pins],beam,anchors:[-z,z],score:Math.abs(pos[1]-targetY)*2+(Math.abs(pos[0]-(t.sign<0?0:L))*.1)-n*.08});}
         else opts.push({added:[beam,...pins],ids:[beam.id],patch:patchFor(t.role,[beam.id]),mode:'new-two-pin-end-course'});
       }
     }
     return asSupport?opts.sort((a,b)=>a.score-b.score).slice(0,12):opts.slice(0,100);
   }
   // A continuous band may be built as an entire pinned tile course on
   // one actual transverse support row, instead of two isolated lamp tiles.
   // Each two-stud carrier consumes separate free round ports and each
   // visible tile has two individually validated stud clutches.
   function lightBarCourseOptions(t,sc,tag){
     if(!t.lightBar)return [];
     const {y0,y1}=t.boxes[0],lo=t.boxes[0].z0,hi=t.boxes[1].z1,ty=(y0+y1)/2,along=mul(Z,t.sign),opts=[];
     const ports=sc.free.filter(p=>idx(p.axis)===1&&nearEnd(t,p.center[0])&&Math.abs(p.center[1]-ty)<=2.5).sort((a,b)=>Math.abs(a.center[1]-ty)-Math.abs(b.center[1]-ty)||a.center[2]-b.center[2]);
     for(const p of ports)for(const n of [12,10,8,6,4]){
       const start=p.center[2],end=start+(n-1)*t.sign,zmin=Math.min(start,end),zmax=Math.max(start,end);
       if(zmin>-.5||zmax<.5||zmin<lo-.25||zmax>hi+.25||Math.abs((zmin+zmax)/2)>1)continue;
       const row=Array.from({length:n},(_,i)=>add(p.center,along,i));
       if(!row.every(q=>sc.map.has(key(q,Y))))continue;
       for(const dir of [-1,1]){
         if(Math.abs(p.center[1]+dir-ty)>1.1)continue;
         const added=[],ids=[],solid=sc.solid.slice();let ok=true;
         for(let j=0;j<n;j+=2){
           const pos=add(row[j],Y,dir),id=tag+'-bar-'+j,brick=raw(id+'-mount','32000',pos,Y,along),tile=raw(id+'-tile','3069b',add(pos,X,t.sign*.9),Y,along);
           if(!fit(brick,{...sc,solid})){ok=false;break;}solid.push(...C.place(brick).cells);
           if(!fit(tile,{...sc,solid})){ok=false;break;}solid.push(...C.place(tile).cells);
           added.push(brick,tile,pin(id+'-pin-a',add(row[j],Y,dir*.5),Y),pin(id+'-pin-b',add(row[j+1],Y,dir*.5),Y));ids.push(tile.id);
         }
         if(ok)opts.push({added,ids,patch:patchFor(t.role,ids),mode:'continuous-pinned-lamp-course',distance:Math.abs(p.center[1]+dir-ty)+Math.abs((zmin+zmax)/2)});
       }
       if(opts.length>=48)return opts;
     }
     return opts;
   }
   function tileOptions(t,sc,tag,extra=[],relay=false){
     const opts=[],seen=new Set(),b=t.boxes.at(-1),targetY=(b.y0+b.y1)/2,targetZ=(b.z0+b.z1)/2,sign=t.sign,types=t.role==='grille'?['2412b']:isLamp(t.role)?['98138','3069b','3070b']:['3069b'];
     for(const p of sc.free){const ai=idx(p.axis),[x,y,z]=p.center;if(ai===0||z<.5||!nearEnd(t,x)||Math.abs(y-targetY)>2.8||isLamp(t.role)&&Math.abs(z-targetZ)>3.6)continue;
       const a=axes[ai],along=ai===1?mul(Z,sign):mul(Y,-sign);
       const q=sc.map.get(key(add(p.center,along),a));if(!q||!sc.map.has(key(mirror(p.center),a))||!sc.map.has(key(mirror(q.center),a)))continue;
       for(const dir of [-1,1]){
         const pos=add(p.center,a,dir),pos2=along[2]?mirror(add(pos,along)):mirror(pos),k=[pos.join(','),idx(a),along.join(',')].join('|');if(seen.has(k))continue;seen.add(k);
         const brick=raw(tag+'-a-mount','32000',pos,a,along),brick2=raw(tag+'-b-mount','32000',pos2,a,along);if(!fit(brick,sc)||!fit(brick2,sc))continue;
         const pins=[p.center,q.center].flatMap((h,i)=>[pin(tag+'-a-pin-'+i,add(h,a,dir*.5),a),pin(tag+'-b-pin-'+i,mirror(add(h,a,dir*.5)),a)]);
         if(relay){if(ai===1)opts.push(...relayOptions(t,sc,tag,brick,brick2,extra.concat([brick,brick2,...pins]),[]));continue;}
         for(const part of types)for(const slot of part==='98138'||part==='3070b'?[0,1]:[0]){
           const posA=add(add(pos,X,sign*.9),along,slot),posB=add(add(pos2,X,sign*.9),along,along[2]&&(part==='98138'||part==='3070b')?1-slot:slot);
           const tile=raw(tag+'-a-tile',part,posA,a,along),tile2=raw(tag+'-b-tile',part,posB,a,along);
           if(!fit(tile,sc)||!fit(tile2,sc))continue;
           const ids=[tile.id,tile2.id],core=[brick,brick2,...pins,tile,tile2];opts.push({added:extra.concat(core),ids,patch:patchFor(t.role,ids,{replace:isLamp(t.role)}),mode:part==='98138'?'round-tile-pair':part==='2412b'?'grille-tile-pair':'flat-tile-pair'});
         }
       }
     }
     return relay?opts.sort((a,b)=>a.distance-b.distance||a.added.length-b.added.length).slice(0,140):opts.slice(0,220);
   }
   // Two aligned, outward-facing studs on a pinned brick make a real
   // socket plane. Offset a two-wide plate by at most two lateral studs
   // and one vertical stud; optionally attach a 1x2 spacer first.
   function relayOptions(t,sc,tag,brick,brick2,core,removed){
     if(!isLamp(t.role))return [];
     const a=C.place(brick),b=C.place(brick2),sign=t.sign,along=mul(Z,sign),sa=a.studs.map(s=>s.center).sort((p,q)=>p[2]-q[2]),sb=b.studs.map(s=>s.center).sort((p,q)=>p[2]-q[2]);
     if(sa.length!==2||sb.length!==2||a.studs.some(s=>s.normal[0]!==sign)||b.studs.some(s=>s.normal[0]!==sign))return [];
     const [sx,y,z0]=sa[0],z1=sa[1][2];if(z0<.5||z1-z0!==1||sa[1][1]!==y||sa[1][0]!==sx||sb.some((p,i)=>p[0]!==sx||p[1]!==y||p[2]!==-sa[1-i][2]))return [];
     const tbox=t.boxes.at(-1),ty=(tbox.y0+tbox.y1)/2,tz=(tbox.z0+tbox.z1)/2;if(Math.abs(y-ty)>1.8||tz<z0-1.5||tz>z1+2.8)return [];
     const orig=(lo,hi)=>sign===1?lo:hi,opts=[],baseSolid=sc.solid.concat(core.filter(p=>p.part!=='2780').flatMap(p=>C.place(p).cells)),baseScene={...sc,solid:baseSolid};
     for(const spacer of [0,1]){
       const pX=sx+sign*.4*(spacer+1),sp=spacer?[raw(tag+'-a-spacer','3023',[sx+sign*.4,y,orig(z0,z1)],Y,along),raw(tag+'-b-spacer','3023',[sx+sign*.4,y,orig(-z1,-z0)],Y,along)]:[];
       if(!sp.every(p=>fit(p,baseScene)))continue;
       const spScene={...baseScene,solid:baseSolid.concat(sp.flatMap(p=>C.place(p).cells))};
       for(const [part,n] of [['3021',3],['3020',4]])for(let lo=z1-n+1;lo<=z0;lo++){
         const hi=lo+n-1;if(lo<.5||hi-z1>2||z0-lo>2)continue;
         for(const py of [y-1,y]){
           const plate=[raw(tag+'-a-wing',part,[pX,py,orig(lo,hi)],Y,along),raw(tag+'-b-wing',part,[pX,py,orig(-hi,-lo)],Y,along)];
           if(!plate.every(p=>fit(p,spScene)))continue;
           const wingScene={...spScene,solid:spScene.solid.concat(plate.flatMap(p=>C.place(p).cells))};
           for(const tt of ['98138','3070b','3069b'])for(let z=lo;z<=hi-(tt==='3069b'?1:0);z++)for(const yy of [py,py+1]){
             const nz=z+(tt==='3069b'?1:0),dist=Math.abs((z+nz)/2-tz)+Math.abs(yy-ty);if(dist>1.4)continue;
             const tiles=[raw(tag+'-a-tile',tt,[pX+sign*.4,yy,orig(z,nz)],Y,along),raw(tag+'-b-tile',tt,[pX+sign*.4,yy,orig(-nz,-z)],Y,along)];
             if(!tiles.every(p=>fit(p,wingScene)))continue;
             const ids=tiles.map(p=>p.id),patch={...Object.fromEntries(sp.concat(plate).map(p=>[p.id,'body'])),...patchFor(t.role,ids,{replace:true})};opts.push({added:core.concat(sp,plate,tiles),removed,ids,patch,mode:spacer?'spaced-outboard-lamp-relay':'outboard-lamp-relay',distance:dist});
           }
         }
       }
     }
     return opts;
   }
   function replaceOldLamps(t,sc,tag,baseline){
     if(!isLamp(t.role)||baseline.matchedSamples!==0)return [];
     // A terminal tile has no top studs; never remove a structural carrier
     // or an accepted other detail. Require exactly its two seated sockets.
     const tiles=sc.placed.filter(p=>layout.featureBodywork?.appearance?.[p.id]===t.role&&p.def.kind==='tile'&&!r.removedPartIds.includes(p.id)&&(!roles.includes(paint[p.id])||paint[p.id]===t.role));
     if(tiles.length!==2)return [];
     const hosts=tiles.map(p=>{const mates=v.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch');if(mates.length!==2||mates[0].shaft!==mates[1].shaft||v.mates.some(m=>m.shaft===p.id))return null;return sc.placed.find(x=>x.id===mates[0].shaft&&x.part==='32000'&&v.mates.filter(m=>m.host===x.id&&m.type==='pin-joint').length===2);});
     if(hosts.some(h=>!h))return [];hosts.sort((a,b)=>b.position[2]-a.position[2]);
     const removed=tiles.map(p=>p.id),kept=sc.placed.filter(p=>!removed.includes(p.id)),ss={...sc,solid:kept.flatMap(p=>p.cells)};
     return relayOptions(t,ss,tag,parts.find(p=>p.id===hosts[0].id),parts.find(p=>p.id===hosts[1].id),[],removed);
   }
   // Reuse exposed outward studs on the new relay plates for discrete
   // grille/trim tiles. Never label a whole lamp carrier as a grille.
   function studTrimOptions(t,sc,tag){
     if(t.role!=='grille'&&!t.role.endsWith('bumper'))return [];
     const sign=t.sign,along=mul(Z,sign),used=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),studs=sc.placed.filter(p=>['plate','technic-brick'].includes(p.def.kind)).flatMap(p=>p.studs.filter(s=>s.normal[0]===sign&&!used.has(s.id)&&nearEnd(t,s.center[0])));
     const map=new Map(studs.map(s=>[s.center.map(v=>Math.round(v*10)).join(','),s])),has=p=>map.has(p.map(v=>Math.round(v*10)).join(',')),opts=[];
     for(const s of studs){const [x,y,z]=s.center;if(z<.5||!has([x,y,-z]))continue;
       for(const part of t.role==='grille'?['2412b','3070b']:['3069b','3070b']){
         const length=part==='3070b'?1:2,z2=z+length-1;if(!has([x,y,z2])||!has([x,y,-z2]))continue;
         const orig=(lo,hi)=>sign===1?lo:hi,px=x+sign*.4,a=raw(tag+'-a-trim',part,[px,y,orig(z,z2)],Y,along),b=raw(tag+'-b-trim',part,[px,y,orig(-z2,-z)],Y,along);
         if(!fit(a,sc)||!fit(b,sc))continue;
         const ids=[a.id,b.id];opts.push({added:[a,b],ids,patch:patchFor(t.role,ids),mode:'relay-stud-trim-pair'});
       }
     }
     return opts.slice(0,100);
   }
   // Direct source-mapped half-pin adapters on existing longitudinal
   // round bores. Independent pin seat and every tile socket are checked.
   function wideStuddedFasciaOptions(t,sc,tag){
     if(t.role!=='grille'&&!t.lightBar)return [];
     const sign=t.sign,normal=mul(X,sign),along=mul(Z,sign),opts=[],seen=new Set(),bounds={lo:Math.min(...t.boxes.map(b=>b.z0)),hi:Math.max(...t.boxes.map(b=>b.z1)),y0:Math.min(...t.boxes.map(b=>b.y0)),y1:Math.max(...t.boxes.map(b=>b.y1))},same=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7);
     const span=(z0,z1)=>Math.max(0,Math.min(bounds.hi,z1+.5)-Math.max(bounds.lo,z0-.5));
     for(const p of sc.free){
       const [x,y,z]=p.center;if(idx(p.axis)!==0||z<1||!nearEnd(t,x)||y<bounds.y0-2.5||y>bounds.y1+2.5)continue;
       const other=sc.map.get(key([x,y,-z],X));if(!other||other.id===p.id)continue;
       for(const [part,length] of [['3034',8],['3832',10],['2445',12],['4282',16]]){
         if(length-1<2*z||length-1>2*z+4)continue;
         for(let extra=0;extra<=Math.min(2,length-1-2*z)+1e-7;extra++){
           const lo=-z-extra,hi=lo+length-1;if(hi<z||hi-z>2)continue;
           for(const py of [y-1,y,y+1]){
             const px=x+sign*.9,plate=raw(tag+'-wide-plate',part,[px,py,sign===1?lo:hi],Y,along),placed=C.place(plate),pins=[p,other].map((port,i)=>({port,pin:raw(plate.id+'-pin-'+i,'4274',port.center,normal,Y)}));
             if(!fit(plate,sc)||pins.some(({pin})=>!placed.sockets.some(q=>same(q.center,C.place(pin).studs[0].center)&&same(q.normal,normal))))continue;
             const rows=[...new Set(placed.studs.map(s=>s.center[1]))];
             for(const row of rows){
               if(row<bounds.y0-.35||row>bounds.y1+.35)continue;
               const studs=placed.studs.filter(s=>Math.abs(s.center[1]-row)<1e-7&&s.center[2]>=bounds.lo-.35&&s.center[2]<=bounds.hi+.35).sort((a,b)=>a.center[2]-b.center[2]);if(studs.length<4||span(studs[0].center[2],studs.at(-1).center[2])<3)continue;
               const tiles=[],extensionRoots=[];let skipped=false;
               for(let i=0;i<studs.length;){
                 const pair=i+1<studs.length&&Math.abs(studs[i+1].center[2]-studs[i].center[2]-1)<1e-7,ss=studs.slice(i,i+(pair?2:1)),part=pair?(t.role==='grille'?'2412b':'3069b'):'3070b',s=sign===1?ss[0]:ss.at(-1),tile=raw(tag+'-wide-tile-'+tiles.length,part,add(s.center,normal,.4),Y,along),sockets=C.place(tile).sockets;
                 if(!fit(tile,sc)||ss.some(q=>!sockets.some(k=>same(k.center,q.center)&&same(k.normal,q.normal)))){skipped=true;break;}
                 tiles.push(tile);extensionRoots.push({tileId:tile.id,supportId:plate.id,studIds:ss.map(s=>s.id)});i+=ss.length;
               }
               if(skipped||tiles.length<2)continue;
               const k=JSON.stringify([part,plate.position,row]);if(seen.has(k))continue;seen.add(k);
               const ids=tiles.map(p=>p.id),halfPinRoots=pins.map(({pin,port})=>({pinId:pin.id,hostPort:port.id,tileId:plate.id,studId:pin.id+':stud:0'}));
               opts.push({added:pins.map(x=>x.pin).concat(plate,tiles),ids,patch:patchFor(t.role,ids),mode:'wide-dual-halfpin-studded-course',halfPinRoots,extensionRoots,distance:Math.abs(row-(bounds.y0+bounds.y1)/2)+Math.abs(x-(t.sign<0?0:L))*.1,span:span(studs[0].center[2],studs.at(-1).center[2])});
             }
           }
         }
       }
     }
     return opts.sort((a,b)=>b.span-a.span||a.distance-b.distance||a.added.length-b.added.length).slice(0,60);
   }
   function halfPinLampOptions(t,sc,tag){
     if(!isLamp(t.role))return [];const sign=t.sign,normal=mul(X,sign),along=mul(Z,sign),b=t.boxes.at(-1),ty=(b.y0+b.y1)/2,tz=(b.z0+b.z1)/2,opts=[],seen=new Set();
     for(const p of sc.free){const [x,y,z]=p.center;if(idx(p.axis)!==0||z<.5||!nearEnd(t,x)||Math.abs(y-ty)>2.5||Math.abs(z-tz)>3.6)continue;
       for(const part of ['3070b','98138','3069b']){
         const z2=z+(part==='3069b'?1:0),zs=[...new Set([z,z2])],pair=[1,-1].map(s=>zs.map(q=>sc.map.get(key([x,y,s*q],X))));if(pair.flat().some(p=>!p)||new Set(pair.flat().map(p=>p.id)).size!==zs.length*2)continue;
         const px=x+sign*.9,orig=(lo,hi)=>sign===1?lo:hi,tiles=[raw(tag+'-a-halfpin-lamp',part,[px,y,orig(z,z2)],Y,along),raw(tag+'-b-halfpin-lamp',part,[px,y,orig(-z2,-z)],Y,along)];if(!tiles.every(p=>fit(p,sc)))continue;
         const k=part+'|'+[x,y,z].join(',');if(seen.has(k))continue;seen.add(k);const added=[],halfPinRoots=[];
         for(const [i,ports] of pair.entries()){
           const tile=tiles[i],pins=ports.map((port,j)=>{const id=tile.id+'-pin-'+j,pin=raw(id,'4274',port.center,normal,Y);return {pin,port};});const sockets=C.place(tile).sockets,studs=pins.map(x=>C.place(x.pin).studs[0]);
           if(studs.some(s=>!sockets.some(q=>s.center.every((v,k)=>Math.abs(v-q.center[k])<1e-7)&&s.normal.every((v,k)=>v===q.normal[k]))))continue;
           added.push(...pins.map(x=>x.pin),tile);for(const {pin,port} of pins)halfPinRoots.push({pinId:pin.id,hostPort:port.id,tileId:tile.id,studId:pin.id+':stud:0'});
         }
         if(added.length!==2*(zs.length+1))continue;const ids=tiles.map(p=>p.id);opts.push({added,ids,patch:patchFor(t.role,ids),mode:'direct-longitudinal-halfpin-lamp-pair',halfPinRoots,distance:Math.abs(y-ty)+Math.abs((z+z2)/2-tz)});
       }
     }return opts.sort((a,b)=>a.distance-b.distance).slice(0,100);
   }
   // A wider or taller lamp cue can use remaining real sockets on its
   // already connected carriers. Keep the existing visible lamp tiles,
   // require a mirrored pair on independently retained carriers, and
   // leave unused body/stud surfaces neutral. No support is invented.
   function lampExtensionOptions(t,sc,tag,baseline){
     if(!protectBody||!isLamp(t.role)||baseline.coveragePercent>=100||baseline.boxHits.some(n=>n===0))return [];
     const visible=new Set(baseline.visibleIds),lampHosts=new Set(v.mates.filter(m=>m.type==='stud-clutch'&&visible.has(m.host)).map(m=>m.shaft));
     const used=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),sign=t.sign,along=mul(Z,sign);
     const studs=sc.placed.filter(p=>lampHosts.has(p.id)&&['plate','technic-brick'].includes(p.def.kind)).flatMap(p=>p.studs.filter(s=>s.normal[0]===sign&&!used.has(s.id)&&nearEnd(t,s.center[0])).map(s=>({s,host:p.id})));
     const k=p=>p.map(v=>Math.round(v*10)).join(','),map=new Map(studs.map(e=>[k(e.s.center),e])),opts=[],target=t.boxes.at(-1),ty=(target.y0+target.y1)/2,tz=(target.z0+target.z1)/2;
     for(const {s,host} of studs){
       const [x,y,z]=s.center;if(z<.5||Math.abs(y-ty)>3||Math.abs(z-tz)>4)continue;
       for(const part of ['3070b','98138','3069b']){
         const z2=z+(part==='3069b'?1:0),ap=map.get(k([x,y,z2])),b=map.get(k([x,y,-z])),bp=map.get(k([x,y,-z2]));
         if(!ap||!b||!bp||ap.host!==host||bp.host!==b.host||b.host===host)continue;
         const orig=(lo,hi)=>sign===1?lo:hi,px=x+sign*.4;
         const tiles=[raw(tag+'-a-extension',part,[px,y,orig(z,z2)],Y,along),raw(tag+'-b-extension',part,[px,y,orig(-z2,-z)],Y,along)];
         if(!tiles.every(p=>fit(p,sc)))continue;
         const ids=tiles.map(p=>p.id),extensionRoots=[{tileId:ids[0],supportId:host,studIds:[...new Set([s.id,ap.s.id])]},{tileId:ids[1],supportId:b.host,studIds:[...new Set([b.s.id,bp.s.id])]}];
         opts.push({added:tiles,ids,patch:patchFor(t.role,ids),mode:'retained-carrier-lamp-extension',extensionRoots,distance:Math.abs(y-ty)+Math.abs((z+z2)/2-tz)});
       }
     }
     return opts.sort((a,b)=>a.distance-b.distance).slice(0,100);
   }
   // Two independently pinned outboard rails provide a new attachment
   // line for headlights when the ordinary end crossbar is too narrow.
   // Root holes and lamp-carrier holes are disjoint on each real beam;
   // a two-length pin is never used through three layers.
   function lampRailOptions(t,sc,tag){
     if(!isLamp(t.role))return [];
     const b=t.boxes.at(-1),ty=(b.y0+b.y1)/2,tz=(b.z0+b.z1)/2,rails=[],seen=new Set();
     for(const p of sc.free){
       const [x,y,z]=p.center;if(idx(p.axis)!==1||z<1||!nearEnd(t,x)||Math.abs(z-tz)>4||Math.abs(y-ty)>3.5)continue;
       for(const span of [1,2,3]){
         const zs=[z,z+span];if(!zs.every(zz=>[-1,1].every(s=>sc.map.has(key([x,y,s*zz],Y)))))continue;
         for(const dir of [-1,1])for(const n of [5,7])for(let lo=z+span-n+1;lo<=z;lo++){
           const hi=lo+n-1;if(lo<.5||z-lo>2||hi-z-span>2||Math.abs(y+dir*2-ty)>1.4)continue;
           const freeZ=Array.from({length:n},(_,i)=>lo+i).filter(zz=>!zs.includes(zz));
           if(!freeZ.some(zz=>freeZ.includes(zz+1)&&Math.abs(zz+.5-tz)<=2.5))continue;
           const k=[x,y,z,span,dir,n,lo].join(',');if(seen.has(k))continue;seen.add(k);
           const a=raw(tag+'-rail-a',beams[n],[x,y+dir,lo],Y,Z),d=raw(tag+'-rail-b',beams[n],[x,y+dir,-hi],Y,Z);
           if(!fit(a,sc)||!fit(d,sc))continue;
           const pins=zs.flatMap((zz,j)=>[-1,1].map(s=>pin(tag+'-rail-pin-'+j+'-'+s,[x,y+dir*.5,s*zz],Y)));
           const aa=C.place(a),dd=C.place(d),free=[aa,dd].flatMap(r=>r.ports.filter(q=>!zs.includes(Math.abs(q.center[2]))));
           const next={...sc,solid:sc.solid.concat(aa.cells,dd.cells),free,map:new Map(free.map(q=>[key(q.center,q.axis),q]))};
           const railRoots=[[-1,d],[1,a]].map(([sgn,rail])=>({railId:rail.id,roots:zs.map((zz,j)=>({pinId:tag+'-rail-pin-'+j+'-'+sgn,hostPort:sc.map.get(key([x,y,sgn*zz],Y)).id}))}));
           rails.push({next,added:[a,d,...pins],railRoots,score:Math.abs(y+dir*2-ty)*2+Math.min(...freeZ.map(zz=>Math.abs(zz-tz)))+Math.abs(x-(t.sign<0?0:L))*.2+n*.02});
         }
       }
     }
     const opts=[];
     for(const r of rails.sort((a,b)=>a.score-b.score).slice(0,24)){
       for(const o of tileOptions(t,r.next,tag,r.added).concat(tileOptions(t,r.next,tag,r.added,true)))opts.push({...o,mode:'two-pin-lamp-rail-'+o.mode,railRoots:r.railRoots});
     }
     return opts;
   }
   function withSupport(sc,o){
     const placed=C.place(o.beam),free=placed.ports.filter(p=>!o.anchors.includes(p.center[2]));
     // Only add a carrier on the crossbar's remaining bores; final audit
     // catches every inadvertent reused port or collision.
     return {...sc,solid:sc.solid.concat(placed.cells),free,map:new Map(free.map(p=>[key(p.center,p.axis),p]))};
   }
   const initial=scene(),initialPaint={...paint},before=Object.fromEntries(ts.map(t=>[t.role,score(t,initial.views[t.view],initialPaint)]));
   // Suppress a wholly mislocated old lamp preview without deleting its
   // connected geometry. It remains a neutral part, not a credited light.
   for(const t of ts){const b=before[t.role];if(!protectBody&&isLamp(t.role)&&b.matchedSamples===0&&b.visibleSamples>0)for(const [id,role] of Object.entries(paint))if(role===t.role&&!earlyRoles.has(id)){paint[id]='neutral';r.appearance[id]='neutral';}}
   for(let pass=0;pass<maxPasses;pass++){
     let won=false;const sc=scene();
     // Round-robin roles so grille and bumper cannot exhaust all trials.
     for(const t of ts.slice().sort((a,b)=>r.groups.filter(p=>p.role===a.role).length-r.groups.filter(p=>p.role===b.role).length)){
       const tag='fascia-'+r.groups.length,baseline=score(t,sc.views[t.view],paint);let opts=existingOptions(t,sc);
       if(!isLamp(t.role))opts.push(...beamOptions(t,sc,tag),...studTrimOptions(t,sc,tag));
       if(isLamp(t.role)||t.role==='grille')opts.push(...tileOptions(t,sc,tag));
       if(layout.constructionRecovery?.localFasciaAccess===true&&protectBody&&isLamp(t.role))opts.push(...halfPinLampOptions(t,sc,tag));
       if(layout.constructionRecovery?.wideFascia===true&&protectBody&&(t.role==='grille'||t.lightBar))opts.push(...wideStuddedFasciaOptions(t,sc,tag));
       if(t.lightBar)opts.push(...lightBarCourseOptions(t,sc,tag));
       if(protectBody&&isLamp(t.role))opts.push(...lampExtensionOptions(t,sc,tag,baseline));
       if(isLamp(t.role)&&baseline.coveragePercent<90){opts.push(...replaceOldLamps(t,sc,tag,baseline),...tileOptions(t,sc,tag,[],true));}
       let rank=opts.map(o=>({o,judgement:candidateScore(t,sc,o,baseline)})).filter(a=>a.judgement).sort((a,b)=>b.judgement.score-a.judgement.score);
       if((!rank.length||exactSourceRank)&&protectBody&&isLamp(t.role)){
         rank=rank.concat(lampRailOptions(t,sc,tag).map(o=>({o,judgement:candidateScore(t,sc,o,baseline)})).filter(a=>a.judgement).sort((a,b)=>b.judgement.score-a.judgement.score));
       }
       if((!rank.length||exactSourceRank)&&(isLamp(t.role)||t.role==='grille')){
         const support=beamOptions(t,sc,tag+'-cross',true),extra=(exactSourceRank?support.slice(0,8):support).flatMap(o=>tileOptions(t,withSupport(sc,o),tag,o.added).concat(isLamp(t.role)?tileOptions(t,withSupport(sc,o),tag,o.added,true):[]));
         rank=rank.concat(extra.map(o=>({o,judgement:candidateScore(t,sc,o,baseline)})).filter(a=>a.judgement).sort((a,b)=>b.judgement.score-a.judgement.score));
       }
       if((!rank.length||exactSourceRank)&&t.role.endsWith('bumper')){
         const support=beamOptions(t,sc,tag+'-cross',true),extra=support.flatMap(o=>beamOptions(t,withSupport(sc,o),tag).map(b=>({...b,added:o.added.concat(b.added),mode:'two-stage-bumper-course'})));
         rank=extra.map(o=>({o,judgement:candidateScore(t,sc,o,baseline)})).filter(a=>a.judgement).sort((a,b)=>b.judgement.score-a.judgement.score);
       }
       const attempt=rank=>{rank.sort((a,b)=>b.judgement.score-a.judgement.score);let shortlist=rank.slice(0,16),best=null;if(exactSourceRank){const families=new Map();for(const r of rank){const v=families.get(r.o.mode)||[];if(v.length<5)v.push(r);families.set(r.o.mode,v);}shortlist=[...new Set([...rank.slice(0,10),...Array.from(families.values()).flat()])].slice(0,30);}const prior={...layout,featureCues:cues,placements:parts,fascia:{appearance:{...r.appearance}}};for(const {o,judgement} of shortlist){const ok=audit(o.added,o.removed);if(!ok)continue;if(o.railRoots&&!o.railRoots.every(r=>r.roots.every(p=>ok.nv.mates.some(m=>m.type==='pin-joint'&&m.shaft===p.pinId&&m.host===r.railId)&&ok.nv.mates.some(m=>m.type==='pin-joint'&&m.shaft===p.pinId&&m.host+':'+m.port===p.hostPort))&&ok.nv.mates.filter(m=>m.type==='pin-joint'&&m.host===r.railId&&!r.roots.some(p=>p.pinId===m.shaft)).length===2))continue;if(o.halfPinRoots&&!o.halfPinRoots.every(root=>ok.nv.mates.filter(m=>m.shaft===root.pinId&&m.type==='stud-pin-joint').length===1&&ok.nv.mates.some(m=>m.shaft===root.pinId&&m.type==='stud-pin-joint'&&m.host+':'+m.port===root.hostPort)&&ok.nv.mates.some(m=>m.type==='stud-clutch'&&m.host===root.tileId&&m.shaft===root.pinId&&m.stud===root.studId)))continue;if(o.extensionRoots&&!o.extensionRoots.every(root=>root.studIds.every(stud=>ok.nv.mates.some(m=>m.type==='stud-clutch'&&m.host===root.tileId&&m.shaft===root.supportId&&m.stud===stud))))continue;if(protectBody&&!protectBody({...layout,placements:parts,fascia:{appearance:{...r.appearance}}},{...layout,placements:ok.next,fascia:{appearance:{...r.appearance,...o.patch}}}))continue;if(exactSourceRank){const candidate={...layout,featureCues:cues,placements:ok.next,fascia:{appearance:{...r.appearance,...o.patch}}},n=exactSourceRank(prior,candidate,t);if(Number.isFinite(n)&&n>0&&(!best||n>best.score||n===best.score&&judgement.score>best.nominal))best={o,ok,score:n,nominal:judgement.score};continue;}apply(o,ok,t);return true;}if(best){apply(best.o,best.ok,t);return true;}return false;};
       won=attempt(rank);
       if(!won&&protectBody&&isLamp(t.role)&&rank.length&&!rank.some(e=>e.o.mode.startsWith('two-pin-lamp-rail-')))won=attempt(lampRailOptions(t,sc,tag).map(o=>({o,judgement:candidateScore(t,sc,o,baseline)})).filter(a=>a.judgement).sort((a,b)=>b.judgement.score-a.judgement.score));
       if(won)break;
     }
     if(!won)break;
   }
   const final=scene();for(const t of ts){const b=before[t.role],a=score(t,final.views[t.view],paint),groups=r.groups.filter(p=>p.role===t.role);r.roles.push({role:t.role,before:b,after:a,status:groups.some(p=>p.partIds.length)?'nominal-connected':groups.length?'existing-part-preview':b.visibleSamples>0&&a.visibleSamples===0?'mislocated-preview-withheld':a.matchedSamples>0?'retained-preview':'guide-only'});}
   for(const id of r.removedPartIds)delete r.appearance[id];r.overlapAfter=shape.meanOverlapPercent;r.addedParts=r.partIds.length;r.netAddedParts=r.addedParts-r.removedPartIds.length;
   if(r.addedParts){out.placements=M.validate(parts);out.validation=v;out.bom=M.bom(parts);r.status='nominal-fascia';}
   else if(Object.keys(r.appearance).length)r.status='preview-paint-refined';else r.reason='No visible, supported part or paint change improved the extracted target.';
   return out;
 }
 return Object.freeze({reviewEndCentre,refineEndCentre,reviewEndContours,refineEndContours,reviewEndTransitions:(l,skin)=>reviewEndContours(l,skin,true),refineEndTransitions:(l,skin,opts={})=>refineEndContours(l,skin,{...opts,transition:true}),refine,review});
});


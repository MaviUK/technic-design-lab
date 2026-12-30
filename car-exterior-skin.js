/* Outermost nominal skin review and bounded supported cladding search.
 * Broad cladding is not exact mould geometry or physical surface reconstruction. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-scale-bodywork'):root.TechnicCarScaleBodywork,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-fascia'):root.TechnicCarFascia);if(local)module.exports=api;else root.TechnicCarExteriorSkin=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount,Body,Shape,Fascia){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],axes=[X,Y,Z],idx=a=>a.findIndex(v=>v!==0),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),mul=(a,k)=>a.map(v=>v*k||0),mirror=a=>[a[0],a[1],-a[2]||0],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],key=(p,a)=>p.map(v=>Math.round(v*10)).join(',')+'|'+idx(a),round=n=>Math.round(n*100)/100,copy=x=>JSON.parse(JSON.stringify(x)),pitch=.5;
 // Broad phase only: every surviving cell still passes the exact original
 // conservative radial/cavity overlap predicate. Bucket boundaries are
 // inclusive so neither exact touch nor negative coordinates are lost.
 const bucketSize=4,bucketRange=b=>[b.min.map(v=>Math.floor(v/bucketSize)),b.max.map(v=>Math.floor(v/bucketSize))];
 function solidIndex(cells){const bins=new Map(),wide=[];for(const c of cells){const [lo,hi]=bucketRange(c.box),volume=hi.reduce((n,v,i)=>n*(v-lo[i]+1),1);if(volume>4096){wide.push(c);continue;}for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const k=x+','+y+','+z,a=bins.get(k);if(a)a.push(c);else bins.set(k,[c]);}}return {bins,wide,cells};}
 function solidHit(c,index){const [lo,hi]=bucketRange(c.box),volume=hi.reduce((n,v,i)=>n*(v-lo[i]+1),1);if(volume>4096)return index.cells.some(q=>C.cellOverlap(c,q));if(index.wide.some(q=>C.cellOverlap(c,q)))return true;for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const rows=index.bins.get(x+','+y+','+z);if(rows&&rows.some(q=>C.cellOverlap(c,q)))return true;}return false;}
 const raw=(id,part,position,axis,along)=>({id,part,position:position.map(v=>Math.round(v*10)/10||0),axis,along,colour_key:'unspecified'});
 const scope='Half-stud ray samples of outermost occupied nominal cells within 1.5 studs inward (and no more than 0.5 studs outward) of the estimated side width or upper deck height. Broad skin credit requires visible body-preview-painted panel, plate, slope or tile; exposed beams and hidden panels do not count. Exclude static tyre side circles and, when estimated glazing evidence exists, the side-window and sloped glazing bands from the targets rather than model opaque glass. Width and height are silhouette proxies, not a measured 3D surface. New pieces require compatible full pin seating or at least two seated stud sockets per short plate (four distributed sockets for long plates, across two carriers for a new dual-carrier assembly), static tyre/target envelope checks, connected assembly and non-regressing silhouette and accepted fascia scores. Not physical fit, strength, colour availability or a finished car.';
 const broad=p=>['panel','curved-panel','plate','tile','slope'].includes(p.def.kind);
 function bodyPaint(l,p){const id=p.id,d=l.endGlazing?.appearance?.[id]??l.cabinGlazing?.appearance?.[id]??l.fascia?.appearance?.[id]??l.featureBodywork?.appearance?.[id];if(['headlight','rear-lamp','grille','side-window','windscreen','rear-window','front-bumper','rear-bumper','neutral'].includes(d))return false;
   return d==='body'||l.retainedContourPaint?.[id]==='body'||l.exteriorSkin?.appearance?.[id]==='body'||l.sideRelaySkin?.appearance?.[id]==='body'||l.surfaceExtension?.appearance?.[id]==='body'||l.halfPinSkin?.appearance?.[id]==='body'||l.flankSkin?.appearance?.[id]==='body'||l.panelLed?.appearance?.[id]==='body'||l.shapedSkin?.appearance?.[id]==='body'||l.supportedArches?.appearance?.[id]==='body'||l.quarterSkin?.appearance?.[id]==='body'||l.transitionSkin?.appearance?.[id]==='body'||l.crossSectionSkin?.appearance?.[id]==='body'||l.archArcSkin?.appearance?.[id]==='body'||l.bodyFirstCabin?.appearance?.[id]==='body'||l.endContours?.appearance?.[id]==='body'||l.endDeckTransitions?.appearance?.[id]==='body'||l.endCentreSkin?.appearance?.[id]==='body'||l.regionalBodywork?.appearance?.[id]==='body'||l.widerRoof?.appearance?.[id]==='body'||l.widerDecks?.appearance?.[id]==='body'||l.taperedContours?.appearance?.[id]==='body'||l.supportedContours?.appearance?.[id]==='body'||[l.windowSurround,l.borderPlates,l.roofSkin,l.roofCaps,l.cabinBodywork,l.shellBodywork,l.endBodywork].some(r=>r?.appearance?.[id]==='body')||l.panelBodywork?.panelIds?.includes(id)||l.scaleBodywork?.appearance?.[id]==='skin'||['bonnet','boot','cabin'].includes(l.upperBodywork?.appearance?.[id]);}
 function station(l,x){const s=l.target.stations,a=s[Math.floor(x)],b=s[Math.ceil(x)],t=x-Math.floor(x);return {top:a.top+(b.top-a.top)*t+l.mount.groundPlaneStuds,bottom:a.bottom+(b.bottom-a.bottom)*t+l.mount.groundPlaneStuds,width:a.planWidth+(b.planWidth-a.planWidth)*t};}
 function glass(l){const rs=l.cabinBodywork?.plan?.regions||[],r=rs.filter(r=>r.foot?.length===2&&r.crest?.length===2);if(r.length===2){r.sort((a,b)=>a.foot[0]-b.foot[0]);return {left:r[0],right:r[1],lo:r[0].foot[0],hi:r[1].foot[0],lowY:Math.min(r[0].foot[1],r[1].foot[1]),roofLo:r[0].crest[0],roofHi:r[1].crest[0]};}const ref=l.upperBodywork?.plan?.reference,g=l.mount.groundPlaneStuds;if(ref&&[ref.cabinStart,ref.cabinEnd,ref.leftDeckTopStuds,ref.rightDeckTopStuds,ref.centralPeakStuds].every(Number.isFinite)&&ref.cabinStart<ref.cabinEnd)return {left:{crest:[ref.cabinStart,ref.centralPeakStuds+g]},right:{crest:[ref.cabinEnd,ref.centralPeakStuds+g]},lo:ref.cabinStart,hi:ref.cabinEnd,lowY:Math.min(ref.leftDeckTopStuds,ref.rightDeckTopStuds)+g,roofLo:ref.cabinStart,roofHi:ref.cabinEnd};return null;}
 function glassHit(l,box,q=glass(l)){if(!q)return false;
   // Reserve the estimated glazing transition bands conservatively, and
   // side-window height above the lower deck. The central roof may be clad.
   const [lo,y]=box.min,[hi,y1]=box.max;
   if(hi>q.lo&&lo<q.hi&&y1>q.lowY+.15&&y<Math.max(q.left.crest[1],q.right.crest[1])-.7)return true;
   return (hi>q.lo&&lo<q.roofLo||hi>q.roofHi&&lo<q.hi)&&y1>q.lowY+.15;
 }
 function grids(l){
   const d=l.dimensions,L=d.lengthStuds,g=l.mount.groundPlaneStuds,H=d.heightStuds,W=d.overallWidthStuds;if(!Number.isInteger(L)||L<1||L>200||!Number.isFinite(H)||H<=0||H>100||!Number.isFinite(W)||W<=0||W>60||!Number.isFinite(g))throw Error('Invalid exterior skin dimensions.');
   if(!Array.isArray(l.target?.stations)||l.target.stations.length!==L+1)throw Error('Invalid exterior profile.');
   const q=glass(l),nx=Math.ceil(L/pitch);
   return [{name:'left',axis:2,sign:-1,t0:Math.floor(g/pitch),t1:Math.ceil((g+H)/pitch)},{name:'right',axis:2,sign:1,t0:Math.floor(g/pitch),t1:Math.ceil((g+H)/pitch)},{name:'deck',axis:1,sign:1,t0:Math.floor(-W/2/pitch),t1:Math.ceil(W/2/pitch)}].map(v=>{
     const n=nx*(v.t1-v.t0),target=new Float64Array(n);target.fill(NaN);let samples=0;
     for(let ix=0;ix<nx;ix++){const x=(ix+.5)*pitch,s=station(l,x);for(let j=v.t0;j<v.t1;j++){const u=(j+.5)*pitch,i=(j-v.t0)*nx+ix;
       if(v.axis===2){if(u<s.bottom||u>s.top||q&&x>q.lo&&x<q.hi&&u>q.lowY+.15||l.mount.staticArchReservations.some(a=>Math.hypot(x-a.centre[0],u-a.centre[1])<=a.radiusStuds))continue;target[i]=s.width/2;}
       else {if(Math.abs(u)>s.width/2||q&&x>q.lo&&x<q.hi)continue;target[i]=s.top;}
       samples++;
     }}return {...v,nx,target,samples};
   });
 }
 // Separate roof target: the ordinary deck raster intentionally omits
 // the glazing/cabin band. Never broaden the regular deck score.
 function roofGrid(l){
   const band=l.upperBodywork?.plan?.bands?.find(b=>b.role==='cabin'),guide=l.upperBodywork?.plan?.windscreen;
   if(!l.upperBodywork?.plan?.distinctCabin||!band||!guide||!Number.isFinite(guide.halfWidthStuds)||guide.halfWidthStuds<=0)return null;
   const q=glass(l);if(!q)return null;
   const lo=Math.max(band.start,q.roofLo),hi=Math.min(band.end,q.roofHi),width=l.dimensions.overallWidthStuds;
   if(hi-lo<3)return null;
   const evidenced=(l.cabinBodywork?.plan?.regions||[]).filter(r=>Number.isFinite(r.cabinWidth?.upperWidthStuds));
   const half=evidenced.length?Math.min(...evidenced.map(r=>r.cabinWidth.upperWidthStuds/2)):Math.min(width/2,Math.max(guide.halfWidthStuds+.5,width*.25));
   if(!Number.isFinite(half)||half<1)return null;
   const t0=Math.floor(-half/pitch),t1=Math.ceil(half/pitch),nx=Math.ceil(l.dimensions.lengthStuds/pitch),target=new Float64Array(nx*(t1-t0));target.fill(NaN);let samples=0;
   for(let i=0;i<nx;i++){const x=(i+.5)*pitch;if(x<lo||x>hi)continue;const st=station(l,x);for(let j=t0;j<t1;j++){const z=(j+.5)*pitch;if(Math.abs(z)>Math.min(half,st.width/2))continue;target[(j-t0)*nx+i]=st.top;samples++;}}
   return {name:'roof',axis:1,sign:1,nx,t0,t1,target,samples,lo,hi,half,nearTolerance:.5,widthBasis:evidenced.length?'conservative end silhouette':'half overall width or rail proxy'};
 }
 // Separate bonnet and boot targets, excluding cabin/glazing and
 // allowing only surfaces near the estimated top. Neither role may
 // borrow improvement from the other. No measured deck height claim.
 function deckGrids(l){
   const bands=l.upperBodywork?.plan?.bands||[],q=glass(l);
   if(!l.upperBodywork?.plan?.distinctCabin||!q)return [];
   const nx=Math.ceil(l.dimensions.lengthStuds/pitch),half=l.dimensions.overallWidthStuds/2,t0=Math.floor(-half/pitch),t1=Math.ceil(half/pitch);
   return bands.filter(b=>['bonnet','boot'].includes(b.role)&&Number.isFinite(b.start)&&Number.isFinite(b.end)&&b.end-b.start>=3&&b.start>=0&&b.end<=l.dimensions.lengthStuds&&(b.end<=q.lo||b.start>=q.hi)).map(b=>{
     const target=new Float64Array(nx*(t1-t0));target.fill(NaN);let samples=0;
     for(let i=0;i<nx;i++){const x=(i+.5)*pitch;if(x<b.start||x>b.end)continue;const st=station(l,x);for(let j=t0;j<t1;j++){if(Math.abs((j+.5)*pitch)>Math.min(half,st.width/2))continue;target[(j-t0)*nx+i]=st.top;samples++;}}
     return {name:b.role,axis:1,sign:1,nx,t0,t1,target,samples,lo:b.start,hi:b.end,half,nearTolerance:1};
   }).filter(v=>v.samples>0);
 }
 // The overhead silhouette supplies only a width trace, not a measured
 // surface. Score the outer two studs of each tapered end band separately.
 function contourGrids(l){
   const d=grids(l)[2],bands=(l.upperBodywork?.plan?.bands||[]).filter(b=>['bonnet','boot'].includes(b.role)&&b.start>=0&&b.end<=l.dimensions.lengthStuds&&b.end-b.start>=4);
   return bands.flatMap(b=>{
     const widths=l.target.stations.filter(s=>s.x>=b.start&&s.x<=b.end).map(s=>s.planWidth);
     if(!widths.length||Math.max(...widths)-Math.min(...widths)<1.5)return [];
     const target=d.target.slice();let samples=0;
     for(let i=0;i<target.length;i++){const x=(i%d.nx+.5)*pitch,z=(Math.floor(i/d.nx)+d.t0+.5)*pitch,w=station(l,x).width/2;
       if(!Number.isFinite(target[i])||x<b.start||x>b.end||Math.abs(z)<Math.max(0,w-2))target[i]=NaN;else samples++;
     }
     return samples?[{...d,name:b.role+'-shoulder',role:b.role,lo:b.start,hi:b.end,target,samples,nearTolerance:1.5}]:[];
   });
 }
 // Separate all four wheel surroundings. Only actual photo-derived
 // side target samples outside the static tyre reservation are eligible.
 function quarterGrids(l){
   const side=grids(l).slice(0,2),wheels=l.mount.staticArchReservations,axles=[...new Set(wheels.map(w=>w.centre[0]))].sort((a,b)=>a-b);
   if(axles.length!==2||wheels.length!==4)return [];
   return axles.flatMap((cx,i)=>side.flatMap(v=>{
     const w=wheels.find(w=>w.centre[0]===cx&&Math.sign(w.centre[2])===v.sign);if(!w)return [];
     const target=v.target.slice(),cy=w.centre[1],rad=w.radiusStuds,role=(l.source.frontEnd==='right'?i===1:i===0)?'front':'rear';let samples=0;
     for(let j=0;j<target.length;j++){
       const x=(j%v.nx+.5)*pitch,y=(Math.floor(j/v.nx)+v.t0+.5)*pitch,d=Math.hypot(x-cx,y-cy);
       // Top and both quarter shoulders, never inside the wheel well.
       if(!Number.isFinite(target[j])||d<=rad||d>rad+3||y<cy-1.5||Math.abs(x-cx)>Math.abs(x-axles[1-i]))target[j]=NaN;else samples++;
     }
     return samples?[{...v,name:role+'-'+v.name+'-quarter',role,axle:cx,cy,rad,target,samples}]:[];
   }));
 }
 // Measure the visible innermost body border around each mounted tyre
 // separately. Quarter area alone can reward a rectangular panel far
 // from the tyre crown. Sample the same fixed upper radial sectors on
 // every candidate, outside the static reservation and within the side
 // outline; distances are discretised proxy samples, not real clearance.
 const archArcScope='Independent upper wheel-arc sectors at 15-degree intervals. Score the first visible body-painted target-depth broad skin along each fixed outward ray outside the mounted tyre reservation. Prefer nearer, contiguous sector coverage; preserve every supported sector and all old areas and mates. Nominal static envelope only, not exact mould contours, tyre motion or physical clearance.';
 function archRays(v){
   return Array.from({length:11},(_,n)=>{
     const angle=(n+1)*15,theta=angle*Math.PI/180,indices=[],seen=new Set();
     for(let k=1;k<=12;k++){
       const d=v.rad+k*.25,x=v.axle+d*Math.cos(theta),y=v.cy+d*Math.sin(theta),ix=Math.floor(x/pitch),j=Math.floor(y/pitch)-v.t0,i=j*v.nx+ix;
       if(ix<0||ix>=v.nx||j<0||i>=v.target.length||!Number.isFinite(v.target[i])||seen.has(i))continue;
       // Quantised cell centre must also lie outside the actual static
       // tyre circle. Do not give credit for samples inside the well.
       if(Math.hypot((ix+.5)*pitch-v.axle,(j+v.t0+.5)*pitch-v.cy)<=v.rad)continue;
       seen.add(i);indices.push({i,step:k});
     }
     return {angle,indices};
   });
 }
 function archArc(v,r,rays=archRays(v)){
   const sectors=rays.map(a=>({angle:a.angle,targetSamples:a.indices.length,firstStep:a.indices.find(q=>visible(v,r,q.i))?.step??null}));
   let run=0,longestNearRun=0,nearSectors=0,coveredSectors=0,score=0;
   for(const a of sectors){if(a.firstStep!==null){coveredSectors++;score+=13-a.firstStep;}if(a.firstStep!==null&&a.firstStep<=5){nearSectors++;longestNearRun=Math.max(longestNearRun,++run);}else run=0;}
   return {view:v.name,eligibleSectors:sectors.filter(a=>a.targetSamples>0).length,coveredSectors,nearSectors,longestNearRun,score,sectors};
 }
 function reviewArchArcs(l){
   const p=l.placements.map(C.place);return quarterGrids(l).map(v=>archArc(v,draw(v,blank(v),p,q=>bodyPaint(l,q))));
 }
 function compareArchArcs(a,b){
   let gain=0,eligible=a.length===b.length;const views=a.map((old,i)=>{
     const next=b[i],same=!!next&&old.view===next.view&&old.sectors.length===next.sectors.length&&old.sectors.every((v,j)=>v.angle===next.sectors[j].angle&&v.targetSamples===next.sectors[j].targetSamples&&(v.firstStep===null||next.sectors[j].firstStep!==null&&next.sectors[j].firstStep<=v.firstStep));
     if(!same)eligible=false;const delta=next?next.score-old.score:0;gain+=delta;return {view:old.view,gain:delta,before:old,after:next??null,eligible:same};
   });return {eligible,gain,views,physicalFitCertified:false,scope:archArcScope};
 }
 function reviewQuarters(l){const p=l.placements.map(C.place);return quarterGrids(l).map(t=>({view:t.name,...score(t,draw(t,blank(t),p,q=>bodyPaint(l,q)))}));}
 // Longitudinal inboard wheel-to-door bands. This is a fixed side
 // silhouette proxy, not recognition of a door seam or a moving joint.
 function transitionGrids(l){
   const sides=grids(l).slice(0,2),wheels=l.mount.staticArchReservations,axles=[...new Set(wheels.map(w=>w.centre[0]))].sort((a,b)=>a-b);
   if(axles.length!==2||wheels.length!==4)return [];
   return axles.flatMap((cx,i)=>sides.flatMap(v=>{
     const w=wheels.find(w=>w.centre[0]===cx&&Math.sign(w.centre[2])===v.sign);if(!w)return [];
     const cy=w.centre[1],rad=w.radiusStuds,dir=i===0?1:-1,role=(l.source.frontEnd==='right'?i===1:i===0)?'front':'rear',target=v.target.slice();let samples=0;
     for(let j=0;j<target.length;j++){
       const x=(j%v.nx+.5)*pitch,y=(Math.floor(j/v.nx)+v.t0+.5)*pitch,d=(x-cx)*dir;
       if(!Number.isFinite(target[j])||d<Math.max(0,rad-1.5)||d>rad+5||d>Math.abs(axles[1-i]-cx)/2||y<cy-1.5||y>cy+rad+2.5)target[j]=NaN;else samples++;
     }
     return samples?[{...v,name:role+'-'+v.name+'-transition',transition:true,role,axle:cx,cy,rad,dir,target,samples}]:[];
   }));
 }
 // An edge counts only when both half-stud samples show outermost body
 // cladding at the target depth and their depth step is <= 0.5 stud.
 // Track contacts between NEW and OLD visible samples separately, so a
 // disconnected island cannot score for continuity within itself.
 const visible=(v,r,i)=>Number.isFinite(v.target[i])&&r.body[i]===1&&r.depth[i]>=v.target[i]-(v.nearTolerance??1.5)&&r.depth[i]<=v.target[i]+.5;
 function seamEdges(v,r,prior=null){
   let links=0,joins=0;
   for(let i=0;i<v.target.length;i++){
     if(i%v.nx===v.nx-1||!visible(v,r,i)||!visible(v,r,i+1)||Math.abs(r.depth[i]-r.depth[i+1])>.5000001)continue;
     links++;if(prior&&visible(v,prior,i)!==visible(v,prior,i+1))joins++;
   }
   return {links,joins};
 }
 function reviewTransitions(l){const p=l.placements.map(C.place);return transitionGrids(l).map(t=>({view:t.name,...score(t,draw(t,blank(t),p,q=>bodyPaint(l,q)))}));}
 // Front and rear outlines constrain the maximum breadth at a given
 // height, not the depth or curvature of the real surface at a station.
 // Use their broader corroborated symmetric bound and intersect it with
 // side/overhead proxies; never invent a section from a single end.
 const sectionScope='Paired straight-on end-outline breadth by height, intersected with fixed side height and overhead breadth. Only the outer upper-body samples affected by a corroborated narrowing are scored. This is a conservative orthogonal visual-envelope proxy, not reconstructed cross-sections, exact mould surfaces or physical fit.';
 function sectionPlan(l,endProfiles){
   const W=l.dimensions.overallWidthStuds,H=l.dimensions.heightStuds,profiles=['front','rear'].map(v=>endProfiles?.[v]);
   if(!profiles.every(p=>p?.schema==='technic-car-orthogonal-photo-v1'&&p.view==='front'&&Number.isInteger(p.bounds?.width)&&Number.isInteger(p.bounds?.height)&&p.bounds.width>=32&&p.bounds.height>=20&&Array.isArray(p.rows)&&p.rows.length===p.bounds.height&&p.rows.every(r=>Number.isInteger(r.min)&&Number.isInteger(r.max)&&r.min>=0&&r.max>=r.min&&r.max<p.bounds.width)))return null;
   const aspect=profiles.map(p=>p.bounds.width/p.bounds.height);
   if(Math.abs(aspect[0]-aspect[1])/Math.max(...aspect)>.15||aspect.some(a=>Math.abs(a-W/H)/Math.max(a,W/H)>.25))return null;
   const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)],N=48,ratios=[];
   for(let i=0;i<N;i++){
     const depth=(i+.5)/N,a=profiles.map(p=>{
       const {width,height}=p.bounds,k=Math.floor(depth*height),rs=p.rows.slice(Math.max(0,k-1),Math.min(height,k+2)),centre=median(rs.map(r=>(r.min+r.max+1)/(2*width)));
       return {width:median(rs.map(r=>(r.max-r.min+1)/width)),offset:Math.abs(centre-.5)};
     });
     ratios.push(a.some(r=>r.offset>.075||r.width<.3)||Math.abs(a[0].width-a[1].width)>.10?null:Math.min(1,Math.max(a[0].width,a[1].width)+.025));
   }
   // Require a run of real, corroborated breadth variation, not one
   // noisy row or the top/bottom boundary of a rectangular image.
   if(!ratios.some((v,i)=>i>=2&&i<N-3&&[v,ratios[i+1],ratios[i+2]].every(q=>q!==null&&q<=.92))||ratios.filter(v=>v!==null).length<N*.7)return null;
   return {schema:'technic-end-envelope-v1',widthStuds:W,heightStuds:H,ratios,sourceViews:['front','rear'],physicalFitCertified:false,scope:sectionScope};
 }
 function sectionGrids(l,plan){
   const d=l.dimensions,g=l.mount.groundPlaneStuds;
   if(plan?.schema!=='technic-end-envelope-v1'||plan.widthStuds!==d.overallWidthStuds||plan.heightStuds!==d.heightStuds||plan.ratios?.length!==48||plan.ratios.some(v=>v!==null&&(!Number.isFinite(v)||v<.3||v>1)))return [];
   const halfAt=y=>{const k=(1-(y-g)/d.heightStuds)*48-.5,i=Math.floor(k),j=Math.ceil(k);if(i<0||j>=48||plan.ratios[i]==null||plan.ratios[j]==null)return null;return (plan.ratios[i]+(plan.ratios[j]-plan.ratios[i])*(k-i))*d.overallWidthStuds/2;};
   return grids(l).flatMap(v=>{
     const target=v.target.slice();let samples=0;
     for(let i=0;i<target.length;i++){
       const old=target[i];target[i]=NaN;if(!Number.isFinite(old))continue;
       const x=(i%v.nx+.5)*pitch,u=(Math.floor(i/v.nx)+v.t0+.5)*pitch,st=station(l,x);
       if(v.axis===2){
         const w=halfAt(u);if(w==null||u<st.top-3||u<g+d.heightStuds*.32||old-w<.75||old-w>3)continue;
         target[i]=w;samples++;
       }else{
         const at=halfAt(old-.25);if(at==null||Math.abs(u)<=at+.25||old<g+d.heightStuds*.32)continue;
         let depth=null;
         for(let delta=.5;delta<=3;delta+=.25){const y=old-delta,w=halfAt(y);if(w==null||y<st.bottom+.5)break;if(Math.abs(u)<=w+.1){depth=y;break;}}
         if(depth!==null&&!l.mount.staticArchReservations.some(a=>Math.abs(u-a.centre[2])<=a.halfWidthStuds&&Math.abs(x-a.centre[0])<=a.radiusStuds&&depth<=a.centre[1]+Math.sqrt(Math.max(0,a.radiusStuds**2-(x-a.centre[0])**2))+.5)){target[i]=depth;samples++;}
       }
     }
     return samples>=8?[{...v,name:'section-'+v.name,target,samples,nearTolerance:.75,section:true}]:[];
   });
 }
 function reviewCrossSections(l,plan){
   const p=l.placements.map(C.place);return sectionGrids(l,plan).map(v=>({view:v.name,...score(v,draw(v,blank(v),p,q=>bodyPaint(l,q)))}));
 }
 // Keep the exact same projected target arrays even if a different
 // construction strategy later changes its cabin or body metadata.
 function sectionEvaluator(reference,plan){
   const vs=sectionGrids(reference,plan),key=l=>JSON.stringify([l.dimensions,l.mount?.groundPlaneStuds,l.mount?.staticArchReservations,l.target?.stations]),fixed=key(reference),cache=new WeakMap();
   if(!vs.length)return null;
   function capture(l){
     if(key(l)!==fixed)throw Error('Section comparison requires the fixed dimensions, stations and wheel reservations.');
     if(cache.has(l))return cache.get(l);
     const p=l.placements.map(C.place),rays=vs.map(v=>draw(v,blank(v),p,q=>bodyPaint(l,q))),summary=vs.map((v,i)=>({view:v.name,...score(v,rays[i])})),out={rays,summary};cache.set(l,out);return out;
   }
   function compare(a,b,exact){
     let eligible=sectionPass(a.summary,b.summary),netClad=0,netNear=0,reducedExcess=0,lostClad=0,lostNear=0,addedExcess=0;
     const rows=vs.map((v,i)=>{
       const x=a.summary[i],y=b.summary[i];let lost=0,lostOccupied=0,extra=0;
       for(let j=0;j<v.target.length;j++){
         const d=v.target[j];if(!Number.isFinite(d))continue;
         const prior=a.rays[i],next=b.rays[i],inRange=r=>r.depth[j]>=d-v.nearTolerance&&r.depth[j]<=d+.5;
         if(inRange(prior)&&!inRange(next))lostOccupied++;
         if(inRange(prior)&&prior.body[j]&&(!inRange(next)||!next.body[j]))lost++;
         if(prior.depth[j]<=d+.5&&next.depth[j]>d+.5)extra++;
       }
       if(exact&&(lost||lostOccupied||extra))eligible=false;
       lostClad+=lost;lostNear+=lostOccupied;addedExcess+=extra;netClad+=y.cladSamples-x.cladSamples;netNear+=y.nearSamples-x.nearSamples;reducedExcess+=x.excessSamples-y.excessSamples;
       return {view:v.name,before:x,after:y,lostClad:lost,lostNear:lostOccupied,addedExcess:extra};
     });
     return {eligible,netClad,netNear,reducedExcess,lostClad,lostNear,addedExcess,views:rows,physicalFitCertified:false,scope:sectionScope};
   }
   function rankAdditions(l,added,skinIds){
     const a=capture(l),ids=new Set(skinIds),parts=added.map(C.place),rays=vs.map((v,i)=>draw(v,{depth:a.rays[i].depth.slice(),body:a.rays[i].body.slice()},parts,p=>ids.has(p.id))),summary=vs.map((v,i)=>({view:v.name,...score(v,rays[i])}));return compare(a,{rays,summary},true);
   }
   return Object.freeze({scope:sectionScope,plan,samples:vs.reduce((n,v)=>n+v.samples,0),score:l=>capture(l).summary,rankAdditions,compare:(a,b,{exact=false}={})=>compare(capture(a),capture(b),exact)});
 }
 function sectionRaysPreserved(v,prior,next){
   for(let i=0;i<v.target.length;i++){
     const d=v.target[i];if(!Number.isFinite(d))continue;
     const near=r=>r.depth[i]>=d-v.nearTolerance&&r.depth[i]<=d+.5;
     if(near(prior)&&(!near(next)||prior.body[i]&&!next.body[i])||prior.depth[i]<=d+.5&&next.depth[i]>d+.5)return false;
   }
   return true;
 }
 function sectionPass(a,b){return a.length===b.length&&a.every((v,i)=>v.view===b[i].view&&v.samples===b[i].samples&&b[i].cladSamples>=v.cladSamples&&b[i].nearSamples>=v.nearSamples&&b[i].excessSamples<=v.excessSamples);}
 function blank(v){const depth=new Float64Array(v.target.length);depth.fill(-Infinity);return {depth,body:new Uint8Array(v.target.length)};}
 function draw(v,r,pp,isBody){
   const k=v.axis===1?2:1;for(const p of pp){const skin=broad(p)&&isBody(p);for(const c of p.rod?[{box:p.rod.box}]:p.cells){
     const b=c.box,dep=v.sign===1?b.max[v.axis]:-b.min[v.axis];
     for(let x=Math.max(0,Math.floor(b.min[0]/pitch));x<Math.min(v.nx,Math.ceil(b.max[0]/pitch));x++)for(let j=Math.max(v.t0,Math.floor(b.min[k]/pitch));j<Math.min(v.t1,Math.ceil(b.max[k]/pitch));j++){
       const xx=(x+.5)*pitch,u=(j+.5)*pitch,i=(j-v.t0)*v.nx+x;if(!Number.isFinite(v.target[i])||xx<b.min[0]||xx>b.max[0]||u<b.min[k]||u>b.max[k])continue;
       if(c.radial&&Math.abs(c.radial.axis[v.axis])===1&&Math.hypot(xx-c.radial.center[0],u-c.radial.center[k])>c.radial.radius)continue;
       if(dep>r.depth[i]+1e-8){r.depth[i]=dep;r.body[i]=skin?1:0;if(r.owner)r.owner[i]=skin?p.id:null;if(r.partOwner)r.partOwner[i]=p.id;}
     }
   }}return r;
 }
 function score(v,r){let near=0,skin=0,excess=0;for(let i=0;i<v.target.length;i++){const d=v.target[i];if(!Number.isFinite(d))continue;if(r.depth[i]>d+.5){excess++;continue;}if(r.depth[i]<d-(v.nearTolerance??1.5))continue;near++;skin+=r.body[i];}return {samples:v.samples,nearSamples:near,cladSamples:skin,nearPercent:v.samples?round(100*near/v.samples):0,cladPercent:v.samples?round(100*skin/v.samples):0,...(v.transition?{continuousEdges:seamEdges(v,r).links}:{}),...(v.section?{excessSamples:excess}:{})};}

 /* Strict diagnostic for a separately observed lower-deck colour region.
  * Preserve each previous near/exterior ray; a loss of body-painted skin
  * is permitted ONLY where a new neutral stock plate is the actual outer
  * owner and the entire half-stud sample is inside the registered photo
  * cue. Counts are never re-labelled as body-painted. This is not colour
  * availability, semantic material, measured depth or physical fit. */
 function observedInteriorDeckGuard(a,b,cue,skinIds){
   const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),scope='Per-ray retained side and deck geometry. A visible neutral plate may replace a previously painted near sample only if its entire half-stud footprint is within the actual registered overhead tone cue. Original paint counts retained in evidence; no colour/semantic/fit certification.',flags={physicalFitCertified:false,releaseEligible:false,semanticRecognitionCertified:false,depthEstimated:false,heldOutUsedForSelection:false},fail=reason=>({schema:'technic-observed-interior-deck-rays-v1',eligible:false,reason,views:[],scope,...flags});
   if(!Array.isArray(a?.placements)||!Array.isArray(b?.placements)||!same(a.dimensions,b.dimensions)||a.mount?.groundPlaneStuds!==b.mount?.groundPlaneStuds||b.placements.length<=a.placements.length||!a.placements.every((p,i)=>same(p,b.placements[i])))return fail('strictly additive original geometry required');
   const f=cue?.frame,mask=cue?.mask;if(cue?.schema!=='technic-registered-interior-tone-v1'||mask?.length!==192*128||cue.count!==mask.reduce((n,v)=>n+(v===1?1:0),0)||!cue.count||!/^([a-f0-9]{64})$/.test(cue.sourceIdentity??'')||!/^([a-f0-9]{64})$/.test(cue.observationIdentity??'')||mask.some(v=>v!==0&&v!==1)||f?.pose?.id!=='overhead'||!f.n||f.n[1]!==1||!f.u||!f.v||f.u[1]!==0||f.v[1]!==0||![f.scale,f.ox,f.oy].every(Number.isFinite)||f.scale<=0)return fail('bounded registered overhead cue required');
   const added=b.placements.slice(a.placements.length),ids=new Set(skinIds??[]),extra=new Map(added.map(p=>[p.id,C.place(p)])),pa=a.placements.map(C.place),pb=b.placements.map(C.place);
   if(!Array.isArray(skinIds)||!ids.size||ids.size!==skinIds.length||[...ids].some(id=>!extra.has(id)||extra.get(id).def.kind!=='plate'||bodyPaint(b,extra.get(id)))||pa.some((p,i)=>bodyPaint(a,p)!==bodyPaint(b,pb[i])))return fail('actual new neutral plate ownership and retained paint identity required');
   const dot=(x,y)=>x.reduce((n,v,i)=>n+v*y[i],0),project=(x,z)=>[f.ox+f.scale*dot([x,0,z],f.u),f.oy-f.scale*dot([x,0,z],f.v)],allObserved=(x,z)=>{const pts=[project(x-pitch/2,z-pitch/2),project(x-pitch/2,z+pitch/2),project(x+pitch/2,z-pitch/2),project(x+pitch/2,z+pitch/2)],loX=Math.floor(Math.min(...pts.map(q=>q[0]))+1e-8),hiX=Math.ceil(Math.max(...pts.map(q=>q[0]))-1e-8)-1,loY=Math.floor(Math.min(...pts.map(q=>q[1]))+1e-8),hiY=Math.ceil(Math.max(...pts.map(q=>q[1]))-1e-8)-1;if(loX<0||loY<0||hiX>=192||hiY>=128||hiX<loX||hiY<loY)return false;for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++)if(mask[y*192+x]!==1)return false;return true;};
   const va=grids(a).concat(deckGrids(a)),vb=grids(b).concat(deckGrids(b)),views=[];
   if(va.length!==vb.length)return fail('fixed exterior grid count changed');
   for(const [j,v] of va.entries()){
     const w=vb[j];if(!w||!['name','axis','sign','nx','t0','t1','samples','nearTolerance'].every(k=>v[k]===w[k])||v.target.length!==w.target.length||v.target.some((d,i)=>Number.isNaN(d)?!Number.isNaN(w.target[i]):d!==w.target[i]))return fail('fixed exterior grid definition changed');
     const before=draw(v,blank(v),pa,p=>bodyPaint(a,p)),nextRaster=blank(v);nextRaster.partOwner=new Array(v.target.length).fill(null);
     const after=draw(v,nextRaster,pb,p=>bodyPaint(b,p)),prevScore=score(v,before),newScore=score(v,after),near=(r,i)=>r.depth[i]>=v.target[i]-(v.nearTolerance??1.5)&&r.depth[i]<=v.target[i]+.5;
     let protectedNearLost=0,newExcess=0,unapprovedPaintLost=0,observedNeutralReplacement=0;const failures=[];
     for(let i=0;i<v.target.length;i++){
       const d=v.target[i];if(!Number.isFinite(d))continue;
       const oldNear=near(before,i),newNear=near(after,i),x=(i%v.nx+.5)*pitch,z=(Math.floor(i/v.nx)+v.t0+.5)*pitch,owner=after.partOwner[i];
       const record=k=>{if(failures.length<20)failures.push({kind:k,index:i,x,coordinate:z,owner,oldDepth:before.depth[i],newDepth:after.depth[i],target:d});};
       if(oldNear&&!newNear){protectedNearLost++;record('previous near sample lost');}
       if(before.depth[i]<=d+.5&&after.depth[i]>d+.5){newExcess++;record('new excessive sample');}
       if(oldNear&&before.body[i]&&!(newNear&&after.body[i])){
         if(newNear&&v.axis===1&&['deck','bonnet','boot'].includes(v.name)&&ids.has(owner)&&allObserved(x,z))observedNeutralReplacement++;
         else {unapprovedPaintLost++;record('unapproved retained paint loss');}
       }
     }
     const eligible=!protectedNearLost&&!newExcess&&!unapprovedPaintLost&&newScore.nearSamples>=prevScore.nearSamples&&newScore.cladSamples+observedNeutralReplacement>=prevScore.cladSamples;
     views.push({view:v.name,eligible,previousNear:prevScore.nearSamples,newNear:newScore.nearSamples,previousPaint:prevScore.cladSamples,newPaint:newScore.cladSamples,protectedNearLost,newExcess,unapprovedPaintLost,observedNeutralReplacement,failures});
   }
   return {schema:'technic-observed-interior-deck-rays-v1',eligible:views.every(v=>v.eligible),reason:null,views,cueIdentity:cue.observationIdentity,skinIds:[...ids],scope,...flags};
 }
 function reviewRoof(l){const t=roofGrid(l);if(!t)return null;return {view:'roof',...score(t,draw(t,blank(t),l.placements.map(C.place),p=>bodyPaint(l,p)))};}
 function reviewDecks(l){const p=l.placements.map(C.place);return deckGrids(l).map(t=>({view:t.name,...score(t,draw(t,blank(t),p,q=>bodyPaint(l,q)))}));}
 function reviewContours(l){const p=l.placements.map(C.place);return contourGrids(l).map(t=>({view:t.name,...score(t,draw(t,blank(t),p,q=>bodyPaint(l,q)))}));}
 function review(l){const p=l.placements.map(C.place);return grids(l).map(v=>({view:v.name,...score(v,draw(v,blank(v),p,q=>bodyPaint(l,q)))}));}
 // Global visible-skin continuity. Use the exact same half-stud rays,
 // target depths, wheel/window exclusions and body-paint classification as
 // the existing exterior audit. A link means adjacent visible clad samples
 // have a residual depth step <= .75 stud relative to the fixed target
 // slope. It is NOT evidence of a real seam, mould contact or strength.
 const continuityScope='Fixed target-depth ray samples on both flanks, deck and available estimated roof. Connected visible body-painted broad skin excludes the wheel/window reservations. Links permit at most a 0.75 stud residual depth step relative to target slope; cross-panel links specifically join adjacent visible samples owned by different nominal parts. Nominal surface continuity only, not exact seam geometry, mould clearance or a physical build.';
 function continuityRaster(v,r){
   const n=v.target.length,clad=new Uint8Array(n),links=new Uint8Array(n*2),parent=new Int32Array(n);parent.fill(-1);
   let cladSamples=0,targetEdges=0,linkedEdges=0,crossPanelLinks=0,stepEdges=0,gapEdges=0;
   function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
   function join(a,b){a=find(a);b=find(b);if(a!==b)parent[b]=a;}
   for(let i=0;i<n;i++)if(Number.isFinite(v.target[i])&&r.body[i]&&r.depth[i]>=v.target[i]-(v.nearTolerance??1.5)&&r.depth[i]<=v.target[i]+.5){clad[i]=1;parent[i]=i;cladSamples++;}
   function edge(i,j,k){
     if(!Number.isFinite(v.target[i])||!Number.isFinite(v.target[j]))return;
     targetEdges++;
     if(clad[i]!==clad[j]){gapEdges++;return;}if(!clad[i])return;
     const residual=(r.depth[j]-v.target[j])-(r.depth[i]-v.target[i]);
     if(Math.abs(residual)>.75000001){stepEdges++;return;}links[i*2+k]=1;linkedEdges++;if(r.owner?.[i]&&r.owner[j]&&r.owner[i]!==r.owner[j])crossPanelLinks++;join(i,j);
   }
   for(let i=0;i<n;i++){if(i%v.nx+1<v.nx)edge(i,i+1,0);if(i+v.nx<n)edge(i,i+v.nx,1);}
   const counts=new Map();for(let i=0;i<n;i++)if(clad[i]){const k=find(i);counts.set(k,(counts.get(k)||0)+1);}
   let largestPatchSamples=0;for(const z of counts.values())largestPatchSamples=Math.max(largestPatchSamples,z);
   return {clad,links,summary:{view:v.name,samples:v.samples,targetEdges,cladSamples,linkedEdges,crossPanelLinks,stepEdges,gapEdges,patches:counts.size,largestPatchSamples,cladPercent:v.samples?round(100*cladSamples/v.samples):0,linkedPercent:targetEdges?round(100*linkedEdges/targetEdges):0}};
 }
 function continuityEvaluator(reference){
   const vs=grids(reference).concat([roofGrid(reference)].filter(Boolean)),cache=new WeakMap(),fixed=JSON.stringify([reference.dimensions,reference.mount.groundPlaneStuds,reference.mount.staticArchReservations,reference.target.stations]);
   function capture(layout){
     const old=cache.get(layout);if(old)return old;
     if(JSON.stringify([layout.dimensions,layout.mount?.groundPlaneStuds,layout.mount?.staticArchReservations,layout.target?.stations])!==fixed)throw Error('Candidate differs from the fixed continuity target or wheel reservations.');
     const parts=layout.placements.map(C.place),rays=vs.map(v=>draw(v,{...blank(v),owner:Array(v.target.length).fill(null)},parts,p=>bodyPaint(layout,p))),data=vs.map((v,i)=>continuityRaster(v,rays[i])),result={rays,data,summary:{views:data.map(v=>v.summary),physicalFitCertified:false,scope:continuityScope}};
     cache.set(layout,result);return result;
   }
   function compareData(a,b,{exact=true}={}){
     let addedLinks=0,addedSamples=0,lostLinks=0,lostSamples=0,netCrossPanelLinks=0,eligible=true;
     const views=a.data.map((old,i)=>{
       const next=b.data[i],u=old.summary,v=next.summary;let found=0,lost=0,foundClad=0,lostClad=0;
       for(let j=0;j<old.links.length;j++){if(old.links[j]&&!next.links[j])lost++;if(!old.links[j]&&next.links[j])found++;}
       for(let j=0;j<old.clad.length;j++){if(old.clad[j]&&!next.clad[j])lostClad++;if(!old.clad[j]&&next.clad[j])foundClad++;}
       addedLinks+=found;lostLinks+=lost;addedSamples+=foundClad;lostSamples+=lostClad;netCrossPanelLinks+=v.crossPanelLinks-u.crossPanelLinks;
       if((exact&&(lost||lostClad))||v.cladSamples<u.cladSamples||v.linkedEdges<u.linkedEdges||v.largestPatchSamples<u.largestPatchSamples)eligible=false;
       return {view:u.view,before:u,after:v,addedLinks:found,lostLinks:lost,addedSamples:foundClad,lostSamples:lostClad};
     });
     return {eligible,exact,addedLinks,lostLinks,addedSamples,lostSamples,netLinks:addedLinks-lostLinks,netSamples:addedSamples-lostSamples,netCrossPanelLinks,views,physicalFitCertified:false,scope:continuityScope};
   }
   function rankAdditions(layout,additions,skinIds){
     if(!Array.isArray(additions)||!Array.isArray(skinIds)||!additions.length||layout.placements.length+additions.length>M.CAPACITY)throw Error('Invalid continuity additions.');
     const before=capture(layout),parts=additions.map(C.place),ids=new Set(skinIds),rays=vs.map((v,i)=>draw(v,{depth:before.rays[i].depth.slice(),body:before.rays[i].body.slice(),owner:before.rays[i].owner.slice()},parts,p=>ids.has(p.id))),data=vs.map((v,i)=>continuityRaster(v,rays[i]));
     return compareData(before,{data});
   }
   return Object.freeze({score:l=>capture(l).summary,compare:(a,b,opts)=>compareData(capture(a),capture(b),opts),rankAdditions,scope:continuityScope});
 }
 // Replace only unused, symmetric painted plate leaves. Every new occupied
 // cell is a subset of the former plate, and all original stud contacts
 // remain seated at their exact world positions. No holes in the established
 // surface, shifted connections, novel occupied volume or detached parts.
 const leafRepairScope='Paired-end fixed envelope, exact visible surface links, preserved original stud seats and unchanged nominal occupied cell subsets. Only mirrored exterior plate leaves without dependent parts may be resized; all original mates and the existing wheel reservation remain fixed. Nominal static geometry only; not physical fit or strength certification.';
 function refineCurvedLeaves(l,plan,{maxGroups=2,maxTrials=96,protectBody=null,sourceEvaluator=null}={}){
   if(l?.schema!=='technic-car-scale-layout-v1'||l.curvedLeafRepair)throw Error('Use the original completed scale layout for curved leaf repair.');
   if(!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>2||!Number.isInteger(maxTrials)||maxTrials<0||maxTrials>128)throw Error('Invalid curved leaf repair budget.');
   const record={schema:'technic-curved-leaf-repair-v1',status:'withheld',groups:[],examinedGroups:0,trials:0,physicalFitCertified:false,scope:leafRepairScope};
   const unchanged=()=>({...l,curvedLeafRepair:record});
   if(l.mount?.status!=='nominal-mounted'){record.reason='Mounted nominal wheels required.';return unchanged();}
   const fixed=sectionEvaluator(l,plan),continuity=continuityEvaluator(l);
   if(!fixed){record.reason='Corroborated paired-end surface evidence required.';return unchanged();}
   let current=l,checked=new Set();
   const stages=['exteriorSkin','sideRelaySkin','surfaceExtension','halfPinSkin','transitionSkin','quarterSkin','crossSectionSkin','archArcSkin'];
   const specs=['3023','3021','3020','78329','11212','3666','3034','3832','2445','4477'];
   const q=n=>Math.round(n*100000)/100000||0,boxKey=b=>b.min.concat(b.max).map(q).join(','),reflect=b=>({min:[b.min[0],b.min[1],-b.max[2]],max:[b.max[0],b.max[1],-b.min[2]]});
   const same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-7);
   const mirrored=(a,b)=>a.cells.length===b.cells.length&&a.cells.every(c=>b.cells.some(d=>boxKey(reflect(c.box))===boxKey(d.box)));
   const mateKey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|');
   function plateOptions(old,contacts){
     const result=[],solid=new Set(old.cells.map(c=>boxKey(c.box))),seen=new Set(),rawOld=old.raw;
     for(const part of specs){
       const tpl=C.place({...rawOld,id:old.id,part,position:[0,0,0]});
       if(tpl.def.kind!=='plate'||tpl.cells.length>=old.cells.length)continue;
       for(const socket of tpl.sockets){
         const pos=contacts[0].center.map((v,i)=>Math.round((v-socket.center[i])*10)/10||0),key=part+'|'+pos;
         if(seen.has(key))continue;seen.add(key);
         const raw={...rawOld,id:old.id,part,position:pos},p=C.place(raw);
         if(!p.cells.every(c=>solid.has(boxKey(c.box)))||!contacts.every(m=>p.sockets.some(s=>same(s.center,m.center))))continue;
         // Same full set of original, independently seated stud roots.
         const sockets=contacts.map(m=>p.sockets.findIndex(s=>same(s.center,m.center))),xs=sockets.map(i=>Math.floor(i/p.def.width)),zs=sockets.map(i=>i%p.def.width);
         if(Math.min(...xs)>2||p.def.length-1-Math.max(...xs)>2||Math.min(...zs)>2||p.def.width-1-Math.max(...zs)>2||p.def.length>=6&&(contacts.length<4||Math.max(...xs)-Math.min(...xs)<Math.max(2,p.def.length-5)))continue;
         result.push({raw,placed:p});
       }
     }
     return result;
   }
   for(let roundNo=0;roundNo<maxGroups&&record.trials<maxTrials;roundNo++){
     const placed=current.placements.map(p=>({...C.place(p),raw:p})),byId=new Map(placed.map(p=>[p.id,p])),audit=C.validateAssembly(current.placements);
     if(!audit.ok)throw Error('Curved leaf repair requires a valid nominal assembly.');
     const oldShape=Shape.review(current),oldRegions=Shape.regionalReview(current).regions,skin=review(current),oldKeys=new Set(audit.mates.map(mateKey)),blockers=new Map();
     // Attribute over-envelope samples only to the actually visible part.
     for(const v of sectionGrids(current,plan)){
       const r=draw(v,{...blank(v),owner:Array(v.target.length).fill(null)},placed,p=>bodyPaint(current,p));
       for(let i=0;i<v.target.length;i++)if(Number.isFinite(v.target[i])&&r.depth[i]>v.target[i]+.5&&r.owner[i])blockers.set(r.owner[i],(blockers.get(r.owner[i])||0)+1);
     }
     const groups=[];
     for(const stage of stages)for(const g of current[stage]?.groups||[]){
       if(g.skinIds?.length!==2)continue;
       const ids=g.skinIds.slice().sort(),key=ids.join('|');if(checked.has(key)||groups.some(x=>x.key===key))continue;
       const parts=ids.map(id=>byId.get(id));if(!parts.every(p=>p&&p.def.kind==='plate'&&bodyPaint(current,p))||!mirrored(...parts))continue;
       if(parts.some(p=>audit.mates.some(m=>m.shaft===p.id)))continue; // no dependent pieces
       const contacts=ids.map(id=>audit.mates.filter(m=>m.host===id));if(contacts.some(rows=>rows.length<2||rows.some(m=>m.type!=='stud-clutch'||!Array.isArray(m.center))))continue;
       const excess=ids.reduce((n,id)=>n+(blockers.get(id)||0),0);if(excess>0)groups.push({key,stage,ids,parts,contacts,excess});
     }
     groups.sort((a,b)=>b.excess-a.excess||a.key.localeCompare(b.key));
     const winners=[];
     for(const g of groups.slice(0,8)){
       if(record.trials>=maxTrials)break;record.examinedGroups++;
       const [a,b]=g.parts.map((p,i)=>plateOptions(p,g.contacts[i]));
       for(const x of a)for(const y of b){
         if(record.trials>=maxTrials)break;
         if(x.raw.part!==y.raw.part||!mirrored(x.placed,y.placed))continue;
         record.trials++;
         const replacements=new Map([[x.raw.id,x.raw],[y.raw.id,y.raw]]),trial={...current,placements:current.placements.map(p=>replacements.get(p.id)||p)};
         const curve=fixed.compare(current,trial,{exact:true});
         if(!curve.eligible||curve.reducedExcess<=0)continue;
         const links=continuity.compare(current,trial,{exact:true});if(!links.eligible)continue;
         const sh=Shape.review(trial),newSkin=review(trial);
         if(sh.side.intersectionOverUnionPercent<oldShape.side.intersectionOverUnionPercent||sh.top.intersectionOverUnionPercent<oldShape.top.intersectionOverUnionPercent||!Shape.preservesRegions(oldRegions,Shape.regionalReview(trial).regions)||newSkin.some((v,i)=>v.samples!==skin[i].samples||v.cladSamples<skin[i].cladSamples||v.nearSamples<skin[i].nearSamples))continue;
         if(!Mount.screenCladding(current,[x.raw,y.raw]).ok)continue;
         const v=C.validateAssembly(trial.placements),keys=new Set(v.mates.map(mateKey));
         if(!v.ok||keys.size!==oldKeys.size||[...oldKeys].some(k=>!keys.has(k)))continue;
         if(g.contacts.some(rows=>rows.some(m=>!v.mates.some(n=>mateKey(n)===mateKey(m)&&same(m.center,n.center)))))continue;
         if(protectBody&&!protectBody(current,trial))continue;
         if(sourceEvaluator){try{if(!sourceEvaluator.compare(current,trial).eligible)continue;}catch(e){continue;}}
         winners.push({trial,v,g,curve,links,sh,newPart:x.raw.part,cellsRemoved:g.parts.reduce((n,p)=>n+p.cells.length,0)-x.placed.cells.length-y.placed.cells.length});
       }
     }
     winners.sort((a,b)=>b.curve.reducedExcess-a.curve.reducedExcess||b.curve.netClad-a.curve.netClad||b.links.netLinks-a.links.netLinks||b.sh.meanOverlapPercent-a.sh.meanOverlapPercent||b.cellsRemoved-a.cellsRemoved||a.g.key.localeCompare(b.g.key));
     const best=winners[0];if(!best)break;checked.add(best.g.key);
     record.groups.push({stage:best.g.stage,partIds:best.g.ids,before:best.g.parts.map(p=>p.raw.part),after:best.newPart,removedCells:best.cellsRemoved,reducedExcess:best.curve.reducedExcess,netClad:best.curve.netClad,netLinks:best.links.netLinks,sourceStuds:best.g.contacts.map(rows=>rows.map(m=>m.stud))});
     current={...best.trial,placements:M.validate(best.trial.placements),validation:best.v,bom:M.bom(best.trial.placements)};
   }
   if(!record.groups.length){record.reason='No smaller mirrored leaf plate preserved every original mate and fixed surface target.';return unchanged();}
   record.status='nominal-selected';record.before=fixed.score(l);record.after=fixed.score(current);
   return {...current,curvedLeafRepair:record};
 }
 function refine(l,cues,{maxParts=M.MAX,maxGroups=12,largeContours=false,relayOnly=false,overlayOnly=false,halfPinOnly=false,flankOnly=false,shapedOnly=false,archSupportOnly=false,roofOnly=false,deckOnly=false,taperOnly=false,supportOnly=false,quarterOnly=false,transitionOnly=false,crossSectionOnly=false,archArcOnly=false,endProfiles=null,curveEvaluator=null,continuityGuard=null,windowReview=null,roofReview=null,sourceEvaluator=null,candidateGuard=null,allStagesSource=false,depthEvaluator=null,allowNeutralSourceRecovery=false,protectedDeckRecovery=null,repeatContourPrefix=''}={}){
   if(archArcOnly)quarterOnly=true;
   const late=relayOnly||overlayOnly||halfPinOnly||flankOnly||shapedOnly||archSupportOnly||roofOnly||deckOnly||taperOnly||quarterOnly||transitionOnly||crossSectionOnly,field=archArcOnly?'archArcSkin':crossSectionOnly?'crossSectionSkin':transitionOnly?'transitionSkin':quarterOnly?'quarterSkin':supportOnly?'supportedContours':taperOnly?'taperedContours':deckOnly?'widerDecks':roofOnly?'widerRoof':archSupportOnly?'supportedArches':shapedOnly?'shapedSkin':flankOnly?'flankSkin':halfPinOnly?'halfPinSkin':overlayOnly?'surfaceExtension':relayOnly?'sideRelaySkin':'exteriorSkin';
   if(l?.schema!=='technic-car-scale-layout-v1'||l[field]||late&&!flankOnly&&!shapedOnly&&!archSupportOnly&&!roofOnly&&!deckOnly&&!taperOnly&&!quarterOnly&&!transitionOnly&&!crossSectionOnly&&!l.exteriorSkin||overlayOnly&&!l.sideRelaySkin&&!(protectedDeckRecovery&&allowNeutralSourceRecovery&&typeof candidateGuard==='function')||halfPinOnly&&!l.surfaceExtension&&!(protectedDeckRecovery&&allowNeutralSourceRecovery&&typeof candidateGuard==='function'))throw Error('Start with a scale layout before the requested exterior skin stage.');
   if(!Number.isInteger(maxParts)||maxParts<l.placements.length||maxParts>(largeContours?M.CAPACITY:M.MAX)||!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>12)throw Error('Invalid exterior budget.');
   const out=copy(l),r={schema:archArcOnly?'technic-wheel-arc-skin-v1':crossSectionOnly?'technic-cross-section-skin-v1':transitionOnly?'technic-car-side-transition-v1':quarterOnly?'technic-car-wheel-quarter-v1':supportOnly?'technic-car-supported-contours-v1':taperOnly?'technic-car-tapered-contours-v1':deckOnly?'technic-car-wider-decks-v1':roofOnly?'technic-car-wider-roof-v1':archSupportOnly?'technic-car-arch-support-v1':shapedOnly?'technic-car-shaped-skin-v1':flankOnly?'technic-car-outboard-flank-v1':halfPinOnly?'technic-car-halfpin-skin-v1':overlayOnly?'technic-car-surface-extension-v1':relayOnly?'technic-car-side-relay-skin-v1':'technic-car-exterior-skin-v1',status:'withheld',scope:archArcOnly?archArcScope+' '+scope:crossSectionOnly?sectionScope+' Direct moulds are preferred; when no direct candidate passes, independently pinned generated arch or handed contour mounts may compete as complete modules. Low-profile half-pin and stud-clutch plate finishing is attempted only if neither direct nor generated moulds pass. Fine finish preserves exact visible continuity samples and links. The three-layer extension limit is shared with earlier surface stages. Each curved ray must preserve established near-depth skin and forbid new protrusions. '+scope:transitionOnly?'Inboard wheel-to-door longitudinal side bands, derived from the mounted tyre centres and silhouette. Mirrored real short skin panels or plates must add visible cladding joined to pre-existing target-depth body skin on both flanks of the same axle, with a nominal depth step no greater than half a stud. Retains every original mate and body, roof, deck, shoulder and wheel-quarter target; no door movement or physical fit certification. '+scope:quarterOnly?'Independent front and rear, left and right wheel-quarter samples outside static tyre reservations. Actual mirrored mudguard moulds, compact two-pin support routes, or low-profile side plates may add skin only when the same axle gains visible clad samples on both sides and every pre-existing body, roof, deck and shoulder target and original joint is preserved. Nominal geometry only. '+scope:supportOnly?'Generated symmetric centreline frames, pinned transverse root beams and mirrored lateral rails provide new real contour mounting ports. Every frame/beam uses two independently checked original or new host bores and exactly seated 2L pins; panel roots use separate bores. Only complete connected mirrored panel pairs are accepted, and prior body/shoulder/roof/deck/feature/shape samples are retained. Nominal static geometry, not physical fit. '+scope:taperOnly?'Handed curved corner and tapered panel pairs, oriented against the actual longitudinal width trace. The outer two-stud bonnet and boot shoulder bands are scored independently. Each mirrored mould uses two exact distinct free host ports with fully seated pins; every original mate, body, near-height roof and deck, and accepted silhouette score is retained. Nominal geometry only. '+scope:deckOnly?'Mirrored bonnet and boot panel wings on actual unused paired edge bores of painted horizontal body panels. Fixed bonnet and boot bands, one-stud inward near-height targets, silhouette and static tyre reserve; no cabin infill. Independently seated pins, original mates retained, both deck targets and all existing skin protected. No hinges, moving or physical certification. '+scope:roofOnly?'Symmetric horizontal roof panels extending from actual free edge bores on existing painted roof panels, with two fully seated separated pins per piece. Cabin band and a conservative width proxy bound the new roof; no measured glass geometry or physical stiffness certification. '+scope:archSupportOnly?'Wheel-centred real mudguards with mirrored two-to-three layer pinned support arms, optionally rooted on two independent two-pin transverse frame towers. Each root, frame and arm uses two seated fasteners. Only retain complete visible arch modules that pass the static wheel reservation, geometry and non-regression checks. '+scope:shapedOnly?'Mirrored nominal arched mudguards and curved deck pieces, matched to independent unused full round bores. Wheel arches must align with both mounted wheel centres; deck pieces stay in their estimated bonnet or boot band. '+scope:flankOnly?'Independent mirrored flank modules use two exact seated pin anchors per carrier and one or two clutch-connected outboard spacers. Broad long side plates seat on four studs across two independent carriers. Static body-first design only, not moving doors or physical fit. '+scope:halfPinOnly?'Low-profile mirrored body plates on independent 4274 half pins seated into unused full round bores, two exact stud joints per short plate or four for long plates, at most two studs of edge overhang. Preserve all previous surface checks. '+scope:overlayOnly?'Side and deck plate extensions on existing free studs; at least two exact supported sockets per plate, four for longer plates, and at most two studs of unseated overhang on any edge, and at most three added plate layers. Preserve accepted window, roof, fascia and silhouette proxies. '+scope:relayOnly?'Mirrored side cladding mounted to longitudinally oriented free bores using paired pins and at most two outward studded-brick spacers. Each spacer and final plate requires two independent seated studs; preserve earlier roof, side-window, fascia, body and silhouette proxies. '+scope:scope,groups:[],partIds:[],appearance:{},addedParts:0,trials:0,physicalFitCertified:false};out[field]=r;
   if(curveEvaluator?.rankAdditions)r.curveSearch={evaluated:0,rejected:0,failedComparison:0,selected:[],physicalFitCertified:false};
   const sourceSearch=(crossSectionOnly||allStagesSource)&&sourceEvaluator?{status:'no-scoreable-straight-on-reference',evaluated:0,rejectedBySource:0,failedComparison:0,exactChecks:0,exactRejected:0,selected:[],physicalFitCertified:false}:null;
   const guardSearch=(crossSectionOnly||allStagesSource)&&typeof candidateGuard==='function'?{checked:0,rejected:0,failed:0}:null;
   if(sourceSearch){r.sourceSearch=sourceSearch;if(typeof sourceEvaluator.score==='function')try{if(sourceEvaluator.score(l).views.some(v=>!v.advisory&&v.overlapPixels!==null))sourceSearch.status='source-ready-no-candidates';}catch(e){sourceSearch.status='source-comparison-unavailable';}}if(guardSearch)r.candidateGuard=guardSearch;
   if(l.mount?.status!=='nominal-mounted'){r.reason='Mounted nominal wheels required.';return out;}
   let parts=M.validate(l.placements),v=C.validateAssembly(parts),shape=Shape.review(l);if(!v.ok)throw Error('Exterior skin requires a connected nominal baseline.');
   const roofTarget=roofOnly||deckOnly||taperOnly||quarterOnly||transitionOnly||crossSectionOnly?roofGrid(l):null,deckTargets=deckOnly||taperOnly||quarterOnly||transitionOnly||crossSectionOnly?deckGrids(l):[],contours=taperOnly||quarterOnly||transitionOnly||crossSectionOnly?contourGrids(l):[],quarters=quarterOnly||transitionOnly||crossSectionOnly?quarterGrids(l):[],transitions=transitionOnly||crossSectionOnly?transitionGrids(l):[],plan=crossSectionOnly?sectionPlan(l,endProfiles):null,sections=plan?sectionGrids(l,plan):[];
   if(crossSectionOnly){r.plan=plan;if(!sections.length){r.reason='No corroborated rounded upper-body envelope from both labelled end views.';return out;}}
   if(transitionOnly&&transitions.length!==4){r.reason='Four independent visible wheel-to-door targets required.';return out;}
   if(archArcOnly&&quarters.length===4&&quarters.some(v=>!archRays(v).some(a=>a.indices.length))){r.reason='No scoreable outward sector at one or more wheel surrounds.';return out;}
   if(quarterOnly&&quarters.length!==4){r.reason='Four independent visible wheel-quarter targets required.';return out;}
   if(supportOnly&&maxParts-l.placements.length<9){r.reason='At least nine pieces are needed for a complete generated support and mirrored panel pair.';return out;}
   if(taperOnly&&!contours.length){r.reason='No varying bonnet or boot width trace large enough to support a tapered contour decision.';return out;}
   if(deckOnly&&deckTargets.length!==2){r.reason='Distinct supported bonnet and boot bands required.';return out;}
   if(roofOnly&&!roofTarget){r.reason='No supported raised roof band and width proxy.';return out;}
   if(roofOnly&&roofTarget){r.roofWidthProxyStuds=round(roofTarget.half*2);r.widthBasis=roofTarget.widthBasis;}
   const arcTraces=archArcOnly?quarters.map(archRays):[],fineGuard=crossSectionOnly?(continuityGuard||continuityEvaluator(l)):null;
   const vs=grids(l).concat(roofTarget?[roofTarget]:[],deckTargets,contours,quarters,transitions,sections),glassReserve=glass(l),source=cues||l.featureCues,fascia=source?Fascia.review(l,source):[],paint=p=>r.appearance[p.id]==='body'||bodyPaint(l,p);
   const hasRoof=late&&l.roofSkin?.after?.samples>0,hasWindow=late&&l.cabinGlazing?.after?.some(a=>a.matchedSamples>0);
   if(hasRoof&&typeof roofReview!=='function'||hasWindow&&typeof windowReview!=='function'){r.reason='Original roof and side window review required to protect accepted surfaces.';return out;}
   const roof=hasRoof?roofReview(l):null,windows=hasWindow?windowReview(l,source):[];
   if(hasWindow&&(windows.length!==l.cabinGlazing.after.length||windows.some((a,i)=>a.matchedSamples<l.cabinGlazing.after[i].matchedSamples))){r.reason='Original window cues required to protect accepted details.';return out;}
   const protectedRoles=l.fascia?.roles?.filter(e=>e.after.matchedSamples>0)||[];if(protectedRoles.some(e=>!fascia.some(a=>a.role===e.role))){r.reason='Original labelled fascia cues required to protect accepted details.';return out;}r.protectedFascia=fascia.map(e=>({role:e.role,matchedSamples:e.matchedSamples,overlapPercent:e.overlapPercent}));
   const indexBySolid=new WeakMap(),staticFit=new Map();
   function rootSolid(cells){indexBySolid.set(cells,{index:solidIndex(cells),rootLength:cells.length});return cells;}
   function appendSolid(cells,...more){const next=cells.concat(...more),old=indexBySolid.get(cells);if(old)indexBySolid.set(next,old);return next;}
   function collides(c,cells){const meta=indexBySolid.get(cells);if(!meta)return cells.some(q=>C.cellOverlap(c,q));if(solidHit(c,meta.index))return true;for(let i=meta.rootLength;i<cells.length;i++)if(C.cellOverlap(c,cells[i]))return true;return false;}
   function staticCellFits(c){const b=c.box,k=JSON.stringify([b.min,b.max]);if(staticFit.has(k))return staticFit.get(k);const ok=Body.boxFits(l,b,true)&&Body.reserveFits(l,b)&&!glassHit(l,b,glassReserve);if(staticFit.size>=16384)staticFit.delete(staticFit.keys().next().value);staticFit.set(k,ok);return ok;}
   function scene(){const placed=parts.map(C.place),solid=rootSolid(placed.flatMap(p=>p.cells)),used=new Set(v.mates.filter(m=>m.port!==undefined).map(m=>m.host+':'+m.port)),free=placed.flatMap(p=>p.ports.filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id)&&t.center.every(n=>Math.abs(n*2-Math.round(n*2))<1e-7))),map=new Map(free.map(t=>[key(t.center,t.axis),t])),rasters=vs.map(a=>draw(a,blank(a),placed,paint));return {placed,solid,free,map,rasters,scores:vs.map((a,i)=>score(a,rasters[i])),...(r.curveSearch||fineGuard||sourceSearch||guardSearch?{curveBaseline:{...l,placements:parts,[field]:{...r,appearance:{...r.appearance}}}}:{})};}
   const pin=(id,p,a)=>raw(id,'2780',p,a,axes.find(x=>idx(x)!==idx(a)));
   function fits(p,sc){return C.place(p).cells.every(c=>staticCellFits(c)&&!collides(c,sc.solid));}
   function grade(sc,opt){if(parts.length+opt.added.length>maxParts)return null;const p=opt.added.map(C.place),ids=new Set(opt.skinIds),rasters=vs.map((a,i)=>draw(a,{depth:sc.rasters[i].depth.slice(),body:sc.rasters[i].body.slice()},p,q=>ids.has(q.id))),scores=vs.map((a,i)=>score(a,rasters[i]));if(scores.some((x,i)=>x.cladSamples<sc.scores[i].cladSamples||x.nearSamples<sc.scores[i].nearSamples||(x.continuousEdges??0)<(sc.scores[i].continuousEdges??0)||(x.excessSamples??0)>(sc.scores[i].excessSamples??0)))return null;
     const gain=scores.reduce((s,x,i)=>s+x.cladSamples-sc.scores[i].cladSamples,0);if(gain<4||(relayOnly||flankOnly||['mirrored-mudguard','supported-mudguard'].includes(opt.mode))&&scores.slice(0,2).some((x,i)=>x.cladSamples<=sc.scores[i].cladSamples)||opt.mode==='mirrored-curved-deck'&&scores[2].cladSamples<=sc.scores[2].cladSamples||opt.mode==='mirrored-roof-wing'&&scores[3].cladSamples<=sc.scores[3].cladSamples||opt.mode==='handed-tapered-contour'&&scores[vs.findIndex(v=>v.name===opt.role+'-shoulder')].cladSamples<=sc.scores[vs.findIndex(v=>v.name===opt.role+'-shoulder')].cladSamples||opt.mode==='mirrored-deck-wing'&&scores[vs.findIndex(v=>v.name===opt.role)].cladSamples<=sc.scores[vs.findIndex(v=>v.name===opt.role)].cladSamples)return null;
     if(crossSectionOnly){
       const offsets=vs.length-sections.length,curveGain=scores.slice(offsets).reduce((a,v,i)=>a+v.cladSamples-sc.scores[offsets+i].cladSamples,0);
       // Keep every established curved-envelope ray, not merely total
       // coverage. A newly protruding support or loss of a near-depth
       // painted sample cannot be offset by somewhere else's improvement.
       if(curveGain<4||sections.some((t,i)=>!sectionRaysPreserved(t,sc.rasters[offsets+i],rasters[offsets+i])))return null;
       if(opt.fineFinish&&fineGuard){
         r.fineFinishContinuityTrials=(r.fineFinishContinuityTrials||0)+1;
         try{const cmp=fineGuard.rankAdditions(sc.curveBaseline,opt.added,opt.skinIds);if(!cmp.eligible){r.fineFinishContinuityRejected=(r.fineFinishContinuityRejected||0)+1;return null;}}catch(e){r.fineFinishContinuityFailed=(r.fineFinishContinuityFailed||0)+1;return null;}
       }
       return {opt,scores,gain,curveGain,value:curveGain*6+gain-opt.added.length*.75};
     }
     if(transitionOnly){
       const start=vs.length-4,joined=transitions.map((t,i)=>seamEdges(t,rasters[start+i],sc.rasters[start+i]).joins),
         change=scores.slice(-4).map((x,i)=>x.cladSamples-sc.scores[start+i].cladSamples),
         addedEdges=scores.slice(-4).map((x,i)=>x.continuousEdges-sc.scores[start+i].continuousEdges);
       if(![0,2].some(i=>[i,i+1].every(j=>joined[j]>0&&change[j]>0&&addedEdges[j]>0)))return null;
       return {opt,scores,gain,joined,addedEdges,value:joined.reduce((a,b)=>a+b,0)*12+addedEdges.reduce((a,b)=>a+b,0)*2+gain-opt.added.length*.75};
     }
     if(archArcOnly){
       const start=vs.length-4,prior=quarters.map((t,i)=>archArc(t,sc.rasters[start+i],arcTraces[i])),next=quarters.map((t,i)=>archArc(t,rasters[start+i],arcTraces[i])),arc=compareArchArcs(prior,next);
       if(!arc.eligible||![0,2].some(i=>arc.views[i].gain>0&&arc.views[i+1].gain>0))return null;
       const quarterGain=scores.slice(-4).reduce((n,v,i)=>n+v.cladSamples-sc.scores[start+i].cladSamples,0);
       return {opt,scores,gain,quarterGain,arcGain:arc.gain,value:arc.gain*20+quarterGain+gain-opt.added.length*.75};
     }
     if(quarterOnly){
       const delta=scores.slice(-4).map((v,i)=>v.cladSamples-sc.scores[vs.length-4+i].cladSamples);
       if(!(delta[0]>0&&delta[1]>0||delta[2]>0&&delta[3]>0))return null;
       const quarterGain=delta.reduce((a,b)=>a+b,0);
       return {opt,scores,gain,quarterGain,value:quarterGain*4+gain-opt.added.length*.75};
     }
     let curve=null;if(r.curveSearch){r.curveSearch.evaluated++;try{curve=curveEvaluator.rankAdditions(sc.curveBaseline,opt.added,opt.skinIds);if(!curve.eligible){r.curveSearch.rejected++;return null;}}catch(e){r.curveSearch.failedComparison++;return null;}}
     return {opt,scores,gain,curve,value:gain-opt.added.length*.75+(curve?curve.netClad*6+curve.netNear*2:0)};
   }
   function accept(opt){r.trials++;const next=parts.concat(opt.added);if(!Mount.screenCladding(l,opt.added).ok)return null;const nv=C.validateAssembly(next);if(!nv.ok)return null;
     if(archSupportOnly||roofOnly||deckOnly||taperOnly||quarterOnly||transitionOnly||crossSectionOnly){const mateKey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(nv.mates.map(mateKey));if(v.mates.some(m=>!keys.has(mateKey(m))))return null;
       for(const [id,pins] of Object.entries(opt.supportPins||{}))if(pins.length!==2||pins.some(p=>nv.mates.filter(m=>m.type==='pin-joint'&&m.shaft===p&&m.host===id).length!==1))return null;
     }
          if(supportOnly||crossSectionOnly&&opt.supportRoots){
       if(!opt.supportRoots||!Object.keys(opt.supportRoots).length)return null;
       const all=Object.values(opt.supportRoots).flat();
       if(new Set(all.flatMap(a=>[a.hostPort,a.supportPort])).size!==2*all.length)return null;
       for(const [id,roots] of Object.entries(opt.supportRoots)){
         if(roots.length!==2)return null;
         for(const a of roots){const joints=nv.mates.filter(m=>m.type==='pin-joint'&&m.shaft===a.pinId);if(joints.length!==2||!joints.some(m=>m.host+':'+m.port===a.hostPort)||!joints.some(m=>m.host===id&&m.host+':'+m.port===a.supportPort))return null;}
       }
     }
     if(taperOnly||crossSectionOnly)for(const [panel,roots] of Object.entries(opt.contourRoots||{})){
       if(roots.length!==2||new Set(roots.map(a=>a.hostPort)).size!==2)return null;
       for(const a of roots){const joints=nv.mates.filter(m=>m.type==='pin-joint'&&m.shaft===a.pinId);if(joints.length!==2||!joints.some(m=>m.host+':'+m.port===a.hostPort)||!joints.some(m=>m.host===panel&&m.host+':'+m.port===a.panelPort))return null;}
     }
     for(const p of opt.added){const d=C.place(p).def;if(d.kind==='stud-pin'){const pinPort=opt.pinPorts?.[p.id];if(!pinPort||nv.mates.filter(m=>m.shaft===p.id&&m.type==='stud-pin-joint'&&m.host+':'+m.port===pinPort).length!==1)return null;}if(d.kind==='pin'&&nv.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length!==2)return null;if(opt.spacerIds?.includes(p.id)){if(nv.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch'&&m.shaft===opt.studParents[p.id]).length!==2)return null;}else if(['panel','curved-panel','technic-brick'].includes(d.kind)&&nv.mates.filter(m=>m.host===p.id&&m.type==='pin-joint').length!==2)return null;if(d.kind==='plate'){const joints=nv.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch');const exact=opt.studContacts?.[p.id];if(exact&&(joints.length!==exact.length||exact.some(id=>!joints.some(m=>m.stud===id))))return null;if(joints.length<(opt.longPlate?4:2)||opt.longPlate&&new Set(joints.map(m=>m.shaft)).size<2||opt.studParents?.[p.id]&&(joints.length!==2||joints.some(m=>m.shaft!==opt.studParents[p.id])))return null;}}
     const nl={...l,placements:next},after=Shape.review(nl);if(after.side.intersectionOverUnionPercent<shape.side.intersectionOverUnionPercent||after.top.intersectionOverUnionPercent<shape.top.intersectionOverUnionPercent)return null;
     if(fascia.length){const check=Fascia.review(nl,source);if(check.some((a,i)=>a.matchedSamples<fascia[i].matchedSamples||a.overlapPercent<fascia[i].overlapPercent||a.precisionPercent!==null&&fascia[i].precisionPercent!==null&&a.precisionPercent<fascia[i].precisionPercent))return null;}
     if(roof){const a=roofReview(nl);if(a.meanGapStuds>roof.meanGapStuds||a.nearHeightPercent<roof.nearHeightPercent)return null;}
     if(windows.length){const check=windowReview(nl,source);if(check.length!==windows.length||check.some((a,i)=>a.matchedSamples<windows[i].matchedSamples||a.overlapPercent<windows[i].overlapPercent||a.precisionPercent!==null&&windows[i].precisionPercent!==null&&a.precisionPercent<windows[i].precisionPercent))return null;}
     return {next,nv,after};
   }
   // Direct two-pin panel options seeded from actual bores, including
   // transverse deck orientations. Mirrored counterparts are looked up
   // independently rather than guessed.
   const localSide=quarterOnly||transitionOnly,nearTransition=(x,y)=>transitions.some(t=>{const d=(x-t.axle)*t.dir;return d>=Math.max(0,t.rad-3.5)&&d<=t.rad+7&&y>=t.cy-3&&y<=t.cy+t.rad+4;}),nearQuarter=(x,y)=>transitionOnly?nearTransition(x,y):quarters.some(t=>Math.abs(x-t.axle)<=t.rad+4&&y>=t.cy-2&&y<=t.cy+t.rad+4);
   const specs=['71709','15458','64782'].flatMap(part=>(localSide?[[Z,X]]:[[Y,X],[Y,Z],[Z,X]]).map(([axis,along])=>C.place(raw('template',part,[0,0,0],axis,along))));
   function panelOptions(sc,tag){
     const opts=[],seen=new Set(),lookup=new Map();
     for(const spec of specs)for(const p of sc.free){if(localSide&&(idx(p.axis)!==2||!nearQuarter(p.center[0],p.center[1])))continue;const near=station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,p.center[0])));if(spec.axis[1]&&p.center[1]<near.top-5||spec.axis[2]&&Math.abs(p.center[2])<Math.max(0,near.width/2-4.5))continue;for(const q of spec.ports){if(idx(p.axis)!==idx(q.axis))continue;for(const dir of [-1,1]){const axis=axes[idx(p.axis)],pos=add(add(p.center,axis,dir),q.center,-1),k=spec.part+'|'+spec.axis+'|'+spec.along+'|'+pos;if(seen.has(k))continue;seen.add(k);
       const s=station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,pos[0])));if(spec.axis[1]&&pos[1]+.5<s.top-2||spec.axis[2]&&Math.abs(pos[2])+.5<s.width/2-2)continue;
       const panel=raw(tag+'-p',spec.part,pos,spec.axis,spec.along),matches=[];for(const local of spec.ports)for(const d of [-1,1]){const t={...local,center:add(local.center,pos)},ax=axes[idx(t.axis)],host=sc.map.get(key(add(t.center,ax,d),ax));if(host)matches.push({t,host,ax,at:add(t.center,ax,d*.5)});}
       let best=null,sep=1.99;for(let i=0;i<matches.length;i++)for(let j=i+1;j<matches.length;j++){const a=matches[i],b=matches[j],d=Math.hypot(...add(a.t.center,b.t.center,-1));if(a.t.id!==b.t.id&&a.host.id!==b.host.id&&d>sep){sep=d;best=[a,b];}}if(!best||!fits(panel,sc))continue;lookup.set(k,{panel,best});
     }}}
     for(const [k,o] of lookup){const p=o.panel;if(p.position[2]<0||p.axis[2]&&p.position[2]===0)continue;let group=[o];if(p.position[2]!==0){const b=lookup.get(p.part+'|'+p.axis+'|'+p.along+'|'+mirror(p.position));if(!b)continue;group.push(b);}
       const added=[],ids=[];group.forEach((o,i)=>{const id=tag+'-panel-'+i;added.push({...o.panel,id},...o.best.map((a,j)=>pin(id+'-pin-'+j,a.at,a.ax)));ids.push(id);});opts.push({added,skinIds:ids,mode:'pinned-panel'});
     }return opts;
   }
   // Source-modelled shaped pieces. Only propose a pose from existing
   // full-depth ports: a mirrored matching pair is mandatory. The shape
   // can never displace existing pieces or encroach on reserved tyres.
   function shapedOptions(sc,tag){
     const pairs=[],seen=new Set(),roles=l.upperBodywork?.plan?.bands||[],axles=l.dimensions.axlesStuds;
     const specs=[];
     for(const part of ['42531','2509','42545'])for(const dir of [-1,1])specs.push({part,axis:mul(Z,dir),along:mul(X,dir),mode:'mirrored-mudguard'});
     for(const part of quarterOnly?[]:['24119','4500','5427','11954'])for(const dir of [-1,1])specs.push({part,axis:mul(Y,dir),along:X,mode:'mirrored-curved-deck'});
     const make=(p,sc)=>{
       const a=C.place(p),matches=[];
       for(const t of a.ports)if(t.type==='round'&&t.depth===1){const ax=axes[idx(t.axis)];for(const d of [-1,1]){
         const h=sc.map.get(key(add(t.center,ax,d),ax));if(h)matches.push({t,h,ax,at:add(t.center,ax,d*.5)});
       }}
       let best=null;
       for(let i=0;i<matches.length;i++)for(let j=i+1;j<matches.length;j++){
         const a=matches[i],b=matches[j],sep=Math.hypot(...add(a.t.center,b.t.center,-1));
         if(a.t.id!==b.t.id&&a.h.id!==b.h.id&&sep>=2&&(!best||sep>best.sep))best={a,b,sep};
       }
       if(!best||!fits(p,sc))return null;
       return [best.a,best.b];
     };
     for(const sp of specs){
       const template=C.place(raw('shape-template',sp.part,[0,0,0],sp.axis,sp.along)),arch=sp.mode==='mirrored-mudguard';
       for(const h of sc.free){
         if(idx(h.axis)!==idx(sp.axis)||h.center[2]<0)continue;
         for(const t of template.ports)if(t.type==='round'&&t.depth===1)for(const dir of [-1,1]){
           const ax=axes[idx(t.axis)],pos=add(add(h.center,ax,dir),t.center,-1);
           if(pos[2]<.5||pos.some(x=>Math.abs(x*2-Math.round(x*2))>1e-7))continue;
           const k=sp.part+'|'+sp.axis+'|'+sp.along+'|'+pos;if(seen.has(k))continue;seen.add(k);
           if(arch&&!axles.some(x=>Math.abs(x-pos[0])<=.5))continue;
           const a=raw(tag+'-shape-a',sp.part,pos,sp.axis,sp.along),
             b=raw(tag+'-shape-b',sp.part,mirror(pos),arch?mul(sp.axis,-1):sp.axis,mul(sp.along,-1));
           const A=C.place(a),B=C.place(b);
           if(arch){
             const w=l.mount.staticArchReservations.find(w=>w.centre[2]>0&&Math.abs(w.centre[0]-pos[0])<=.5);
             if(!w||pos[1]<w.centre[1]-.5||pos[1]>w.centre[1]+2.5||pos[2]<w.centre[2]-1.5)continue;
           }else{
             const lo=Math.min(...A.cells.map(c=>c.box.min[0])),hi=Math.max(...A.cells.map(c=>c.box.max[0]));
             if(!roles.some(r=>r.role!=='cabin'&&lo>=r.start-.5&&hi<=r.end+.5))continue;
           }
           if(A.cells.some(c=>B.cells.some(q=>C.cellOverlap(c,q))))continue;
           const ca=make(a,sc),cb=ca&&make(b,sc);if(!ca||!cb)continue;
           if(new Set(ca.concat(cb).map(x=>x.h.id)).size!==4)continue;
           const added=[a,b,...[ca,cb].flatMap((m,i)=>m.map((v,j)=>pin(tag+'-shape-pin-'+i+'-'+j,v.at,v.ax)))];
           pairs.push({added,skinIds:[a.id,b.id],mode:sp.mode});
           if(pairs.length>=300)return pairs;
         }
       }
     }
     return pairs;
   }
   // Real handed moulds reflect their local Z coordinate. Keeping the
   // same cardinal frame on both sides therefore creates a true mirror
   // when the port axis is longitudinally perpendicular (world Z).
   function contourOptions(sc,tag,generatedHosts=null){
     const opts=[],seen=new Set(),specs=[['2438','2442'],['5426','4527'],['68196','67142']];
     const seats=p=>{
       const P=C.place(p),matches=[];
       for(const port of P.ports)for(const sign of [-1,1]){
         const h=sc.map.get(key(add(port.center,Z,sign),Z));
         if(h)matches.push({port,h,at:add(port.center,Z,sign*.5)});
       }
       let best=null;
       for(let i=0;i<matches.length;i++)for(let j=i+1;j<matches.length;j++){
         const a=matches[i],b=matches[j],sep=Math.abs(a.port.center[0]-b.port.center[0]);
         if(a.port.id!==b.port.id&&a.h.id!==b.h.id&&sep>=2&&(!best||sep>best.sep))best={a,b,sep};
       }
       return best?[best.a,best.b]:null;
     };
     for(const pair of specs)for(const dir of [1,-1]){
       const axis=mul(Z,dir),along=mul(X,dir),parts=dir===1?pair:pair.slice().reverse(),template=C.place(raw('template',parts[0],[0,0,0],axis,along));
       for(const h of sc.free){if(idx(h.axis)!==2||h.center[2]<=0||generatedHosts&&!generatedHosts.has(h.owner))continue;
         for(const t of template.ports)for(const sign of [-1,1]){
           const pos=add(add(h.center,Z,sign),t.center,-1);if(pos[2]<.5)continue;
           const k=parts[0]+'|'+dir+'|'+pos;if(seen.has(k))continue;seen.add(k);
           const a=raw(tag+'-right',parts[0],pos,axis,along),b=raw(tag+'-left',parts[1],mirror(pos),axis,along),A=C.place(a),B=C.place(b);
           const lo=Math.min(...A.cells.map(c=>c.box.min[0])),hi=Math.max(...A.cells.map(c=>c.box.max[0])),band=contours.find(c=>lo>=c.lo&&hi<=c.hi);
           if(!band||A.cells.some(c=>c.box.min[2]<0)||B.cells.some(c=>c.box.max[2]>0)||!fits(a,sc)||!fits(b,sc)||A.cells.some(c=>B.cells.some(d=>C.cellOverlap(c,d))))continue;
           const ca=seats(a),cb=seats(b);if(!ca||!cb||new Set(ca.concat(cb).map(q=>q.h.id)).size!==4||generatedHosts&&[ca,cb].some(seats=>!seats.some(q=>generatedHosts.has(q.h.owner))))continue;
           // Require two separated covered cross-sections whose *actual*
           // outer edges and target half-width taper in the same direction.
           // Ignore the narrow pin ears and avoid extrapolating a taper
           // from the part number alone.
           const points=[];
           for(let x=lo+.25;x<hi;x+=.5){
             const edge=Math.max(...A.cells.filter(c=>x>=c.box.min[0]&&x<=c.box.max[0]).map(c=>c.box.max[2])),w=station(l,x).width/2;
             if(edge>=pos[2]+.75&&w-edge>=-1e-7&&w-edge<=1.5)points.push({x,edge,w});
           }
           const consistent=points.some((u,i)=>points.slice(i+1).some(v=>v.x-u.x>=1.5&&Math.abs(v.edge-u.edge)>=.75&&Math.abs(v.w-u.w)>=.75&&(v.edge-u.edge)*(v.w-u.w)>0));
           if(!consistent)continue;
           const added=[a,b],contourRoots={};
           for(const [panel,seating] of [[a,ca],[b,cb]]){
             contourRoots[panel.id]=seating.map((q,i)=>{const pinId=panel.id+'-pin-'+i;added.push(pin(pinId,q.at,Z));return {pinId,hostPort:q.h.id,panelPort:q.port.id};});
           }
           opts.push({added,skinIds:[a.id,b.id],mode:'handed-tapered-contour',role:band.role,contourRoots});if(opts.length>=240)return opts;
         }
       }
     }
     return opts;
   }
   // Generate a flat, pinned frame from real paired vertical hosts.
   // For a bare rail, first construct a transverse beam rooted on the
   // two rails, then seat the frame on disjoint interior beam holes.
   // Do not add a scaffold without the complete visible curved pair.
   function contourSupportOptions(sc,tag){
     const options=[],seeds=[],seen=new Set(),width=(l.dimensions.railWidthStuds-1)/2,rail=l.dimensions.railYStuds,beamId={5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'}[l.dimensions.railWidthStuds];
     const placedSolid=pp=>pp.flatMap(p=>p.cells),nearBand=(x,y)=>contours.some(c=>x>=c.lo-2&&x<=c.hi+2&&y>=station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,x))).top-5);
     const rootHosts=sc.free.filter(h=>idx(h.axis)===1&&h.center[2]>0&&nearBand(h.center[0],h.center[1])&&sc.map.has(key(mirror(h.center),Y)));
     const templateFrames=['64179','39794'].map(part=>C.place(raw('template',part,[0,0,0],Y,X)));
     const freeAfter=(scene,additions,roots)=>{
       const portsUsed=new Set(Object.values(roots).flatMap(rr=>rr.flatMap(r=>[r.hostPort,r.supportPort]))),newParts=additions.filter(p=>p.part!=='2780').map(C.place),free=scene.free.filter(h=>!portsUsed.has(h.id)).concat(newParts.flatMap(p=>p.ports.filter(h=>h.type==='round'&&h.depth===1&&!portsUsed.has(h.id))));
       return {...scene,placed:scene.placed.concat(newParts),solid:appendSolid(scene.solid,placedSolid(newParts)),free,map:new Map(free.map(h=>[key(h.center,h.axis),h]))};
     };
     const attach=(h,g,part,roots,scene,id)=>{
       const P=C.place(part),q=P.ports.find(t=>idx(t.axis)===1&&Math.abs(t.center[1]-h.center[1])===1&&t.center[0]===h.center[0]&&t.center[2]===h.center[2]),z=q&&P.ports.find(t=>idx(t.axis)===1&&t.center.every((v,i)=>v===mirror(q.center)[i]));
       if(!q||!z||!fits(part,scene))return null;
       const records=[[h,q],[g,z]].map(([a,b],i)=>({pinId:id+'-pin-'+i,hostPort:a.id,supportPort:b.id,position:a.center.map((v,j)=>(v+b.center[j])/2)}));
       const pins=records.map(r=>pin(r.pinId,r.position,Y));
       if(!pins.every(p=>fits(p,scene)))return null;
       return {added:[part,...pins],roots:{...roots,[part.id]:records.map(({position,...r})=>r)}};
     };
     function frameFrom(h,g,scene,added=[],roots={}){
       for(const t of templateFrames)for(const q of t.ports.filter(p=>idx(p.axis)===1&&p.center[2]===h.center[2]))for(const dir of [1,-1]){
         const pos=[h.center[0]-q.center[0],h.center[1]+dir,0];
         if(!Number.isInteger(pos[0]*2)||!contours.some(c=>pos[0]>=c.lo-1&&pos[0]<=c.hi+1)||!nearBand(pos[0],pos[1]))continue;
         const k=t.part+'|'+pos+'|'+added.map(p=>p.id).join(',');if(seen.has(k))continue;seen.add(k);
         const id=tag+'-frame-'+seeds.length,frame=raw(id,t.part,pos,Y,X),r=attach(h,g,frame,roots,scene,id);
         if(!r)continue;
         const next=freeAfter(scene,r.added,r.roots);
         seeds.push({scene:next,added:added.concat(r.added),roots:r.roots,generated:new Set([frame.id]),score:Math.abs(station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,pos[0]))).top-(pos[1]+1.5))});
         if(seeds.length>=100)return;
       }
     }
     for(const h of rootHosts){
       const g=sc.map.get(key(mirror(h.center),Y));frameFrom(h,g,sc);if(seeds.length>=100)break;
       // New transverse root beam on a real unused rail pair.
       if(!beamId||h.center[1]!==rail||h.center[2]!==width)continue;
       const id=tag+'-beam-'+h.center[0],beam=raw(id,beamId,[h.center[0],rail+1,-width],Y,Z);
       const r=attach(h,g,beam,{},sc,id);if(!r)continue;
       const next=freeAfter(sc,r.added,r.roots);
       for(const q of next.free.filter(p=>p.owner===id&&idx(p.axis)===1&&p.center[2]>0&&p.center[2]<width)){
         const z=next.map.get(key(mirror(q.center),Y));if(z)frameFrom(q,z,next,r.added,r.roots);
       }
       if(seeds.length>=100)break;
     }
     // A compact alternative uses two independently pinned lateral
     // beams on the actual side bores. The panel's two pins must seat in
     // DIFFERENT, unused beam holes from those holding the beam itself.
     const sideSeeds=[],sideSeen=new Set();
     function sideRelays(scene,prior=[],roots={}){
       const hosts=scene.free.filter(p=>idx(p.axis)===2&&p.center[2]>0&&nearBand(p.center[0],p.center[1]));
       const has=(center)=>scene.map.get(key(center,Z));
       for(const h of hosts)for(const span of [2,4]){
         const q=has(add(h.center,X,span)),m=has(mirror(h.center)),n=q&&has(mirror(q.center));if(!q||!m||!n)continue;
         for(const [part,len] of [['32316',5],['32524',7]])for(let left=0;left+span<len;left++){
           const pos=[h.center[0]-left,h.center[1],h.center[2]+1],k=pos+'|'+part+'|'+prior.map(p=>p.id).join(',');
           if(sideSeen.has(k))continue;sideSeen.add(k);
           const a=raw(tag+'-rail-a-'+sideSeeds.length,part,pos,Z,X),b=raw(tag+'-rail-b-'+sideSeeds.length,part,mirror(pos),Z,X);
           if(!fits(a,scene)||!fits(b,scene))continue;
           const added=[],rootMap={...roots};
           for(const [beam,hh] of [[a,[h,q]],[b,[m,n]]]){
             const pp=C.place(beam),rec=hh.map((host,i)=>{const t=pp.ports.find(t=>t.center[0]===host.center[0]&&t.center[1]===host.center[1]&&Math.abs(t.center[2]-host.center[2])===1);if(!t)return null;const pinId=beam.id+'-pin-'+i,at=host.center.map((v,j)=>(v+t.center[j])/2);return {pinId,hostPort:host.id,supportPort:t.id,at};});
             if(rec.some(r=>!r))break;
             added.push(beam,...rec.map(r=>pin(r.pinId,r.at,Z)));rootMap[beam.id]=rec.map(({at,...r})=>r);
           }
           if(added.length!==6||!added.every(p=>fits(p,scene)))continue;
           const next=freeAfter(scene,added,rootMap);
           sideSeeds.push({scene:next,added:prior.concat(added),roots:rootMap,generated:new Set([a.id,b.id]),score:Math.abs(station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,h.center[0]))).top-(h.center[1]+1.5))});
           if(sideSeeds.length>=56)return;
         }
       }
     }
     sideRelays(sc);
     seeds.sort((a,b)=>a.score-b.score||a.added.length-b.added.length);
     for(const seed of seeds.slice(0,12)){if(sideSeeds.length>=56)break;sideRelays(seed.scene,seed.added,seed.roots);}
     sideSeeds.sort((a,b)=>a.score-b.score||a.added.length-b.added.length);

     for(const seed of seeds.slice(0,48).concat(sideSeeds.slice(0,40))){
       for(const o of contourOptions(seed.scene,tag,seed.generated)){
         const added=seed.added.concat(o.added);
         if(parts.length+added.length>maxParts)continue;
         options.push({...o,added,supportRoots:seed.roots,supportIds:Object.keys(seed.roots),mode:'handed-tapered-contour'});
         if(options.length>=160)return options;
       }
     }
     return options;
   }
   // Construct an arch's missing attachment line rather than searching
   // only for pre-existing outer bores. Every layer is attached at two
   // separated stations; use different holes at the next layer so a
   // 2L pin is never silently treated as a through-three-layer fastener.
   function archSupportOptions(sc,tag,compact=false){
     const opts=[],beams={5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},layerLimit=3;
     const half=(l.dimensions.railWidthStuds-1)/2,railY=l.dimensions.railYStuds;
     const frames=[];
     for(const part of ['64179','39794'])for(const along of [Y,Z]){
       const t=C.place(raw('frame-template',part,[0,0,0],X,along)),vertical=t.ports.filter(q=>idx(q.axis)===1&&q.type==='round'&&q.depth===1),floor=Math.min(...vertical.map(q=>q.center[1]));
       const bottom=vertical.filter(q=>q.center[1]===floor&&Math.abs(q.center[2])<half).map(q=>q.center[2]).sort((a,b)=>a-b);
       const roots=bottom.filter(z=>z>0&&bottom.includes(-z));
       if(!roots.length)continue;
       const cy=railY+2-floor;
       for(const h of t.ports.filter(q=>idx(q.axis)===2&&q.type==='round'&&q.depth===1&&q.center[2]>0)){
         const portY=h.center[1]+cy,portZ=h.center[2];
         if(t.ports.some(q=>idx(q.axis)===2&&q.type==='round'&&q.depth===1&&q.center[1]===h.center[1]&&q.center[2]===-portZ))frames.push({part,along,cy,portY,portZ,rootZ:roots[roots.length-1]});
       }
     }
     const has=(x,y,z,axis)=>sc.map.has(key([x,y,z],axis));
     const fitAll=(arr)=>arr.every(p=>fits(p,sc));
     // For narrow/occupied bodies the towers may not fit. The existing
     // side ports are independently checked on both sides before trying
     // a frame rooted onto the exact available rail bores.
     function scaffold(xs,y,z,id){
       if(xs.every(x=>[-1,1].every(sign=>has(x,y,sign*z,Z))))return {parts:[],supportPins:{},root:'existing-bores'};
       const beam=beams[l.dimensions.railWidthStuds];if(!beam||!Number.isFinite(railY)||!xs.every(x=>[-1,1].every(sign=>has(x,railY,sign*half,Y))))return null;
       for(const f of frames.filter(f=>f.portY===y&&f.portZ===z)){
         const a=[],supportPins={};
         for(const x of xs){
           const root=id+'-root-'+x,frame=id+'-frame-'+x;
           a.push(raw(root,beam,[x,railY+1,-half],Y,Z),raw(frame,f.part,[x,f.cy,0],X,f.along));
           supportPins[root]=[];supportPins[frame]=[];
           for(const sign of [-1,1]){
             const p=root+'-pin-'+sign,q=frame+'-pin-'+sign;
             a.push(pin(p,[x,railY+.5,sign*half],Y),pin(q,[x,railY+1.5,sign*f.rootZ],Y));supportPins[root].push(p);supportPins[frame].push(q);
           }
         }
         if(fitAll(a))return {parts:a,supportPins,root:'two-frame-towers'};
       }
       return null;
     }
     const wheels=l.mount.staticArchReservations.filter(w=>w.centre[2]>0);
     for(const w of wheels)for(const part of ['42531','2509','42545']){
       // Two bores on the actual nominal mudguard geometry, not an
       // invented anchor. Both parts share an exact mirrored pose.
       for(const dir of [1,-1]){
         const t=C.place(raw('arch-template',part,[0,0,0],mul(Z,dir),mul(X,dir))),ports=t.ports.filter(q=>idx(q.axis)===2&&q.type==='round'&&q.depth===1).sort((a,b)=>a.center[0]-b.center[0]);
         if(ports.length!==2||ports[0].center[1]!==ports[1].center[1]||ports[0].center[2]!==ports[1].center[2])continue;
         const xs=ports.map(p=>p.center[0]+w.centre[0]),span=xs[1]-xs[0],beam=beams[span+1];if(!beam||span<6)continue;
         const [cx,wy,wz]=w.centre;
         for(let cy=Math.ceil((wy-.5)*2)/2;cy<=wy+2.5+1e-7;cy+=.5)
           for(let cz=Math.ceil((wz-1.5)*2)/2;cz<=wz+2+1e-7;cz+=.5){
             if(cz<=0)continue;
             const right=raw(tag+'-shape-a',part,[cx,cy,cz],mul(Z,dir),mul(X,dir)),left=raw(tag+'-shape-b',part,[cx,cy,-cz],mul(Z,-dir),mul(X,-dir));
             if(!fits(right,sc)||!fits(left,sc)||C.place(right).cells.some(c=>C.place(left).cells.some(d=>C.cellOverlap(c,d))))continue;
             const y=cy+ports[0].center[1],endZ=cz+ports[0].center[2];
             for(let layers=quarterOnly||compact?1:2;layers<=layerLimit;layers++)for(const rootInset of layers===1?[1,2]:[0]){
               const baseZ=endZ-layers-1;if(baseZ<=0)continue;
               const rootXs=layers===1?[xs[0]+rootInset,xs[1]-rootInset]:xs,root=scaffold(rootXs,y,baseZ,tag+'-base');if(!root)continue;
               const a=root.parts.slice(),supportPins={...root.supportPins},armIds=[];
               for(const sign of [-1,1])for(let i=0;i<layers;i++){
                 const z=sign*(baseZ+i+1),id=tag+'-arm-'+sign+'-'+i;
                 const inset=layers===1?rootInset:i,start=xs[0]+inset,end=xs[1]-inset,anchors=[start,end];
                 // The next layer uses different holes; the final
                 // panel can recover the outer two holes of the end arm.
                 a.push(raw(id,beam,[xs[0],y,z],Z,X));armIds.push(id);supportPins[id]=[];
                 for(const x of anchors){const p=id+'-pin-'+x;a.push(pin(p,[x,y,z-sign*.5],Z));supportPins[id].push(p);}
               }
               for(const sign of [-1,1])for(const x of xs)a.push(pin(tag+'-arch-pin-'+sign+'-'+x,[x,y,sign*(endZ-.5)],Z));
               a.push(right,left);
               if(parts.length+a.length>maxParts||!fitAll(a))continue;
               // Early reject nominal solid collisions among new non-pin
               // parts; the full validator checks all seated pins too.
               const solids=a.filter(p=>p.part!=='2780').map(C.place);if(solids.some((p,i)=>solids.slice(i+1).some(q=>p.cells.some(c=>q.cells.some(d=>C.cellOverlap(c,d))))))continue;
               opts.push({added:a,skinIds:[right.id,left.id],mode:'supported-mudguard',supportPins,armIds,root:root.root,layers,axle:cx});
               if(opts.length>=80)return opts;
             }
           }
       }
     }
     return opts;
   }
   function wingOptions(sc,tag,t,deck=false){
     const result=[],seen=new Set(),hosts=new Map(sc.placed.map(p=>[p.id,p]));
     const fit=p=>C.place(p).cells.every(c=>{
       const b=c.box;
       // Keep the whole new skin in the roof band, near the roof height,
       // and outside the pre-existing body. No window-band infill.
       return b.min[0]>=t.lo-(deck?.5:0)-1e-7&&b.max[0]<=t.hi+(deck?.5:0)+1e-7&&Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))<=t.half+1e-7&&
         [b.min[0],(b.min[0]+b.max[0])/2,b.max[0]].every(x=>b.max[1]>=station(l,x).top-t.nearTolerance-1e-7&&(!deck||b.max[1]<=station(l,x).top+.5+1e-7&&Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))<=station(l,x).width/2+1e-7))&&
         Body.boxFits(l,b,true)&&Body.reserveFits(l,b)&&!collides(c,sc.solid);
     });
     const eligible=h=>{const p=hosts.get(h.owner);return p?.def.kind==='panel'&&Math.abs(p.axis[1])===1&&paint(p)&&(!deck||h.center[0]>=t.lo&&h.center[0]<=t.hi&&h.center[1]+.5>=station(l,h.center[0]).top-t.nearTolerance-1e-7&&h.center[1]+.5<=station(l,h.center[0]).top+.5+1e-7);};
     for(const part of ['15458','71709','64782']){
       const template=C.place(raw('roof-wing-template',part,[0,0,0],Y,X)),edge=template.ports.filter(p=>idx(p.axis)===2&&p.type==='round'&&p.depth===1&&p.center[2]<0);
       for(const h of sc.free.filter(p=>idx(p.axis)===2&&p.center[2]>0&&eligible(p)))for(const p of edge){
         const pos=add(add(h.center,Z),p.center,-1),k=part+'|'+pos;if(seen.has(k))continue;seen.add(k);
         const label=deck?'deck':'roof',a=raw(tag+'-'+label+'-a',part,pos,Y,X),b=raw(tag+'-'+label+'-b',part,mirror(pos),Y,X);
         if(!fit(a)||!fit(b)||C.place(a).cells.some(c=>C.place(b).cells.some(q=>C.cellOverlap(c,q))))continue;
         const attach=(panel,sign)=>{
           const matches=C.place(panel).ports.filter(p=>idx(p.axis)===2&&p.type==='round'&&p.depth===1&&Math.sign(p.center[2]-panel.position[2])===-sign).map(p=>({p,h:sc.map.get(key(add(p.center,Z,-sign),Z))})).filter(m=>m.h&&eligible(m.h)).sort((a,b)=>a.p.center[0]-b.p.center[0]);
           if(matches.length<2||matches.at(-1).p.center[0]-matches[0].p.center[0]<2)return null;
           return [matches[0],matches.at(-1)];
         };
         const aa=attach(a,1),bb=attach(b,-1);if(!aa||!bb||new Set(aa.concat(bb).map(m=>m.h.id)).size!==4)continue;
         result.push({added:[a,b,...[aa,bb].flatMap((list,i)=>list.map((m,j)=>pin(tag+'-'+label+'-pin-'+i+'-'+j,add(m.p.center,Z,i===0?-.5:.5),Z)))],skinIds:[a.id,b.id],mode:deck?'mirrored-deck-wing':'mirrored-roof-wing',...(deck?{role:t.name}: {})});
         if(result.length>=120)return result;
       }
     }
     return result;
   }
   // Body panels from System plates, mounted on two fully pinned
   // studded bricks. Side pair or deck pair; short unsupported overhang.
   function plateOptions(sc,tag){
     const opts=[],seen=new Set(),carriers=[];for(const p of sc.free){const ai=idx(p.axis),[x,y,z]=p.center;if(ai!==1&&ai!==2||z<.5)continue;
       const side=ai===1,ax=axes[ai],along=side?mul(X,-1):X,q=sc.map.get(key(add(p.center,along),ax));if(!q||!sc.map.has(key(mirror(p.center),ax))||!sc.map.has(key(mirror(q.center),ax)))continue;
       // Side: studs face outboard. Deck: studs face up, sideways pin
       // seating offsets the two mirrored carriers in opposite directions.
       for(const dir of [-1,1]){const pos=add(p.center,ax,dir),pos2=mirror(pos),a=raw(tag+'-a-mount','32000',pos,ax,along),b=raw(tag+'-b-mount','32000',pos2,ax,side?X:along);
         // Reverse the longitudinal origin of the reflected side carrier.
         if(side)b.position=add(pos2,along);else if(pos[2]<=.5)continue;
         const kk=a.position+'|'+a.axis+'|'+a.along;if(seen.has(kk))continue;seen.add(kk);if(!fits(a,sc)||!fits(b,sc))continue;
         const A=C.place(a),B=C.place(b);if(!A.studs.every(s=>s.normal[side?2:1]===1)||!B.studs.every(s=>s.normal[side?2:1]===(side?-1:1)))continue;
         const mounts=[a,b],pins=[p,q].flatMap((h,i)=>[pin(tag+'-a-pin-'+i,add(h.center,ax,dir*.5),ax),pin(tag+'-b-pin-'+i,mirror(add(h.center,ax,dir*.5)),ax)]),scene2={...sc,solid:appendSolid(sc.solid,A.cells,B.cells)};
         const loX=Math.min(...A.studs.map(s=>s.center[0])),hiX=loX+1;
         carriers.push({side,ax,along,A,B,mounts,pins,loX,hiX});
         for(const [part,n,w] of [['3023',2,1],['3021',3,2],['3020',4,2],['3666',6,1]])for(let lo=hiX-n+1;lo<=loX;lo++){const hi=lo+n-1;if(loX-lo>2||hi-hiX>2)continue;for(const offset of w===2?[0,-1]:[0]){
           const origin=(studs,sgn)=>{const st=studs[0].center;if(side)return [sgn===1?hi:lo,st[1]+offset,st[2]+sgn*.4];return [lo,st[1]+.4,st[2]+(sgn===1?offset:-offset-(w-1))];};
           const aa=raw(tag+'-a-skin',part,origin(A.studs,1),ax,along),bb=raw(tag+'-b-skin',part,origin(B.studs,-1),ax,side?X:along);
           if(!fits(aa,scene2)||!fits(bb,scene2))continue;
           const ar=C.place(aa),br=C.place(bb);if(ar.cells.some(c=>br.cells.some(d=>C.cellOverlap(c,d))))continue;
           // Preflight exact attachment plane for at least two sockets.
           const seated=(plate,host)=>plate.sockets.filter(s=>host.studs.some(t=>s.center.every((v,i)=>Math.abs(v-t.center[i])<1e-6)&&s.normal.every((v,i)=>v===t.normal[i]))).length>=2;
           if(!seated(ar,A)||!seated(br,B))continue;
           opts.push({added:mounts.concat(pins,aa,bb),skinIds:[aa.id,bb.id],mode:side?'studded-side-cladding':'studded-deck-cladding'});
         }}
       }
     }
     // A long plate bridges two independent mirrored two-pin carriers.
     // Both carrier pairs must share a stud plane and row; leave at most
     // two studs beyond either outer anchor, and at most six between the
     // inner anchors. This is a geometric support rule, not a strength test.
     const rows=new Map(),samePoint=(s,t)=>s.center.every((v,i)=>Math.abs(v-t.center[i])<1e-6)&&s.normal.every((v,i)=>v===t.normal[i]);
     for(const a of carriers){const st=a.A.studs[0],k=[a.side,st.center[1],st.center[2],a.ax.join(',')].join('|');if(!rows.has(k))rows.set(k,[]);rows.get(k).push(a);}
     for(const row of rows.values()){
       row.sort((a,b)=>a.loX-b.loX);
       for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++){
         const a=row[i],b=row[j],span=b.loX-a.hiX;if(span<1)continue;if(span>6)break;
         const left=a.A.cells.concat(a.B.cells),right=b.A.cells.concat(b.B.cells);
         if(left.some(c=>right.some(d=>C.cellOverlap(c,d))))continue;
         const mounts=a.mounts.concat(b.mounts.map(p=>({...p,id:p.id+'-2'}))),pins=a.pins.concat(b.pins.map(p=>({...p,id:p.id+'-2'}))),
           scene2={...sc,solid:appendSolid(sc.solid,left,right)},side=a.side,ax=a.ax,along=a.along;
         const positive=a.A.studs.concat(b.A.studs),negative=a.B.studs.concat(b.B.studs);
         for(const [part,n,w] of [['3034',8,2],['3832',10,2],['2445',12,2],['4477',10,1]])for(let lo=b.hiX-n+1;lo<=a.loX;lo++){
           const hi=lo+n-1;if(a.loX-lo>2||hi-b.hiX>2)continue;
           for(const offset of w===2?[0,-1]:[0]){
             const origin=(studs,sgn)=>{const st=studs[0].center;if(side)return [sgn===1?hi:lo,st[1]+offset,st[2]+sgn*.4];return [lo,st[1]+.4,st[2]+(sgn===1?offset:-offset-(w-1))];};
             const aa=raw(tag+'-a-long-skin',part,origin(positive,1),ax,along),bb=raw(tag+'-b-long-skin',part,origin(negative,-1),ax,side?X:along);
             if(!fits(aa,scene2)||!fits(bb,scene2))continue;
             const ar=C.place(aa),br=C.place(bb);
             if(ar.cells.some(c=>br.cells.some(d=>C.cellOverlap(c,d))))continue;
             if(ar.sockets.filter(s=>positive.some(t=>samePoint(s,t))).length!==4||br.sockets.filter(s=>negative.some(t=>samePoint(s,t))).length!==4)continue;
             opts.push({added:mounts.concat(pins,aa,bb),skinIds:[aa.id,bb.id],mode:side?'dual-carrier-side-cladding':'dual-carrier-deck-cladding',longPlate:true});
           }
         }
       }
     }
     return opts;
   }
   // A wide flank need not wait for a longitudinal-facing frame bore.
   // Start at a pair of existing vertical round holes on each side, then
   // move the actual stud plane outwards in 1.2-stud brick-height steps.
   // Long independent carrier pairs fill doors/sills as continuous plates
   // rather than isolated, inward-facing skeletal liftarms.
   function flankOptions(sc,tag){
     const carriers=[],seen=new Set(),opts=[],sameStud=(a,b)=>a.center.every((x,i)=>Math.abs(x-b.center[i])<1e-7)&&a.normal.every((x,i)=>x===b.normal[i]),limit=4000;
     const short=[['3023',2,1],['3021',3,2],['3020',4,2],['3666',6,1],['11212',3,3]],long=[['3034',8,2],['3832',10,2],['2445',12,2],['4477',10,1]];
     // Examine the highest/outermost real host pairs first, with a stable
     // scan over stations. Geometry, not an invented connection, determines
     // whether the carrier and any depth of spacer are available.
     const hosts=sc.free.filter(p=>idx(p.axis)===1&&p.center[2]>=1).sort((a,b)=>b.center[2]-a.center[2]||a.center[0]-b.center[0]||a.center[1]-b.center[1]);
     for(const p of hosts){
       const q=sc.map.get(key(add(p.center,X,-1),Y)),m0=sc.map.get(key(mirror(p.center),Y)),m1=q&&sc.map.get(key(mirror(q.center),Y));if(!q||!m0||!m1)continue;
       const s=station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,p.center[0])));if(p.center[2]+3.3<s.width/2-1.5)continue;
       for(const dir of [1,-1]){
         const pos=add(p.center,Y,dir),k=pos.join(',');if(seen.has(k))continue;seen.add(k);
         const a=raw(tag+'-a-carrier','32000',pos,Y,mul(X,-1)),b=raw(tag+'-b-carrier','32000',add(mirror(pos),X,-1),Y,X);
         if(!fits(a,sc)||!fits(b,sc))continue;
         let A=C.place(a),B=C.place(b);if(!A.studs.every(t=>t.normal[2]===1)||!B.studs.every(t=>t.normal[2]===-1))continue;
         const pins=[p,q].flatMap((h,i)=>[pin(tag+'-a-pin-'+i,add(h.center,Y,dir*.5),Y),pin(tag+'-b-pin-'+i,mirror(add(h.center,Y,dir*.5)),Y)]);
         let mounts=[a,b],spacerIds=[],studParents={},solid=appendSolid(sc.solid,A.cells,B.cells);
         for(let depth=1;depth<=2;depth++){
           const aa=raw(tag+'-a-spacer-'+depth,'32000',add(a.position,Z,1.2*depth),a.axis,a.along),bb=raw(tag+'-b-spacer-'+depth,'32000',add(b.position,Z,-1.2*depth),b.axis,b.along),scene2={...sc,solid};
           if(!fits(aa,scene2)||!fits(bb,scene2))break;
           const U=C.place(aa),V=C.place(bb);
           if(U.sockets.filter(t=>A.studs.some(s=>sameStud(s,t))).length!==2||V.sockets.filter(t=>B.studs.some(s=>sameStud(s,t))).length!==2)break;
           mounts=mounts.concat(aa,bb);spacerIds=spacerIds.concat(aa.id,bb.id);studParents={...studParents,[aa.id]:A.id,[bb.id]:B.id};solid=appendSolid(solid,U.cells,V.cells);A=U;B=V;
           const x=A.studs.map(t=>t.center[0]),outDepth=A.studs[0].center[2]+.4;
           if(outDepth>=s.width/2-1.5&&outDepth<=s.width/2+1e-7&&carriers.length<160)carriers.push({mounts,pins,spacerIds,studParents,A,B,loX:Math.min(...x),hiX:Math.max(...x),depth});
         }
       }
     }
     function option(carrier,part,n,w,lo,offset,second=null){
       const C1=carrier,rename=id=>id+'-second',newParts=second?second.mounts.map(p=>({...p,id:rename(p.id)})):[],newPins=second?second.pins.map(p=>({...p,id:rename(p.id)})):[],newStudParents=second?Object.fromEntries(Object.entries(second.studParents).map(([id,parent])=>[rename(id),rename(parent)])):{},newSpacerIds=second?second.spacerIds.map(rename):[];
       const mounts=C1.mounts.concat(newParts),pins=C1.pins.concat(newPins),spacerIds=C1.spacerIds.concat(newSpacerIds),studParents={...C1.studParents,...newStudParents},pp=mounts.map(C.place),solid=pp.flatMap(x=>x.cells);
       if(second&&C1.mounts.map(C.place).flatMap(x=>x.cells).some(c=>newParts.map(C.place).flatMap(x=>x.cells).some(d=>C.cellOverlap(c,d))))return;
       const scene2={...sc,solid:appendSolid(sc.solid,solid)},hi=lo+n-1,y=C1.A.studs[0].center[1]+offset,z=C1.A.studs[0].center[2]+.4;
       const a=raw(tag+'-a-flank',part,[hi,y,z],Y,mul(X,-1)),b=raw(tag+'-b-flank',part,[lo,y,-z],Y,X);
       if(!fits(a,scene2)||!fits(b,scene2))return;
       const u=C.place(a),v=C.place(b),A=second?[C1.A,C.place({...second.mounts.find(x=>x.id===second.A.id),id:rename(second.A.id)})]:[C1.A],B=second?[C1.B,C.place({...second.mounts.find(x=>x.id===second.B.id),id:rename(second.B.id)})]:[C1.B];
       const exact=(plate,hosts)=>hosts.flatMap(h=>h.studs).filter(t=>plate.sockets.some(s=>sameStud(s,t))).map(t=>t.id);
       const ca=exact(u,A),cb=exact(v,B),expected=second?4:2;if(ca.length!==expected||cb.length!==expected)return;
       opts.push({added:mounts.concat(pins,a,b),skinIds:[a.id,b.id],spacerIds,studParents,studContacts:{[a.id]:ca,[b.id]:cb},mode:second?'dual-carrier-outboard-flank':'single-carrier-outboard-flank',longPlate:!!second});
     }
     for(const c of carriers){
       for(const [part,n,w] of short)for(let lo=c.hiX-n+1;lo<=c.loX;lo++){const hi=lo+n-1;if(c.loX-lo>2||hi-c.hiX>2)continue;for(let b=1-w;b<=0;b++){if(opts.length>=limit)return opts;option(c,part,n,w,lo,b);}}
     }
     const rows=new Map();for(const c of carriers){const k=c.A.studs[0].center.slice(1).join(',');if(!rows.has(k))rows.set(k,[]);rows.get(k).push(c);}
     for(const row of rows.values()){row.sort((a,b)=>a.loX-b.loX);for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++){const a=row[i],b=row[j],gap=b.loX-a.hiX;if(gap<1)continue;if(gap>6)break;
       for(const [part,n,w] of long)for(let lo=b.hiX-n+1;lo<=a.loX;lo++){const hi=lo+n-1;if(a.loX-lo>2||hi-b.hiX>2)continue;for(let offset=1-w;offset<=0;offset++){if(opts.length>=limit)return opts;option(a,part,n,w,lo,offset,b);}}
     }}
     return opts;
   }
   // Longitudinal through-bores on the ends of upright frames can support
   // a 32000 brick with its two studs facing outboard. Add at most two
   // 1.2-stud deep studded bricks as spacers, then a short vertical plate.
   // No unsupported offset, imaginary stud or occupied bore is introduced.
   function relayOptions(sc,tag){
     const opts=[],seen=new Set(),specs=[['3023',2,1],['3021',3,2],['3020',4,2],['3666',6,1]];
     for(const h of sc.free){const [x,y,z]=h.center;if(transitionOnly&&!nearTransition(x,y))continue;if(idx(h.axis)!==0||z<.5||h.center.some(v=>Math.abs(v*2-Math.round(v*2))>1e-7))continue;
       const q=add(h.center,Y),s=station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,x)));
       if(z+.5>s.width/2||z+3.7<s.width/2-1.5||!sc.map.has(key(q,X))||!sc.map.has(key(mirror(h.center),X))||!sc.map.has(key(mirror(q),X)))continue;
       for(const dir of [-1,1]){
         const xx=x+dir,k=[xx,y,z].join(',');if(seen.has(k))continue;seen.add(k);
         const a=raw(tag+'-a-anchor','32000',[xx,y,z],X,Y),b=raw(tag+'-b-anchor','32000',[xx,y,-z],mul(X,-1),Y);
         if(!fits(a,sc)||!fits(b,sc))continue;
         const anchors=[a,b],pins=[h.center,q].flatMap((p,i)=>[-1,1].map(sign=>pin(tag+'-pin-'+sign+'-'+i,[p[0]+dir*.5,p[1],sign*p[2]],X)));
         let left=C.place(a),right=C.place(b);if(!left.studs.every(s=>s.normal[2]===1)||!right.studs.every(s=>s.normal[2]===-1))continue;
         let mounts=anchors.slice(),spacerIds=[],studParents={},solid=appendSolid(sc.solid,left.cells,right.cells);
         for(let depth=0;depth<=2;depth++){
           if(depth){
             const aa=raw(tag+'-a-spacer-'+depth,'32000',[xx,y,z+depth*1.2],X,Y),bb=raw(tag+'-b-spacer-'+depth,'32000',[xx,y,-z-depth*1.2],mul(X,-1),Y);
             const sr={...sc,solid};if(!fits(aa,sr)||!fits(bb,sr))break;
             const ll=C.place(aa),rr=C.place(bb);if(ll.cells.some(c=>rr.cells.some(d=>C.cellOverlap(c,d))))break;
             studParents={...studParents,[aa.id]:left.id,[bb.id]:right.id};mounts=mounts.concat(aa,bb);spacerIds=spacerIds.concat(aa.id,bb.id);solid=appendSolid(solid,ll.cells,rr.cells);left=ll;right=rr;
           }
           for(const [part,n,w] of specs)for(let offset=1-n;offset<=0;offset++){if(offset>0||offset+n-1<1||-offset>2||offset+n-2>2)continue;
             for(const off of w===2?[0,1]:[0]){
               const aa=raw(tag+'-a-skin',part,[xx-off,y+offset,left.studs[0].center[2]+.4],X,Y),bb=raw(tag+'-b-skin',part,[xx+w-1-off,y+offset,right.studs[0].center[2]-.4],mul(X,-1),Y);
               const sr={...sc,solid};if(!fits(aa,sr)||!fits(bb,sr))continue;
               const ll=C.place(aa),rr=C.place(bb);if(ll.cells.some(c=>rr.cells.some(d=>C.cellOverlap(c,d))))continue;
               opts.push({added:mounts.concat(pins,aa,bb),skinIds:[aa.id,bb.id],spacerIds:spacerIds.slice(),studParents:{...studParents,[aa.id]:left.id,[bb.id]:right.id},mode:'mirrored-stud-relay-side-cladding'});
             }
           }
         }
       }
     }
     return opts;
   }
   // Fill exterior gaps by a real next-layer plate seated onto existing
   // exposed stud interfaces, not imaginary support or floating geometry.
   // The maximum unsupported edge overhang is two studs. Long plates
   // must seat at least four studs with support distributed along their
   // length; the same exact contact set must be present after validation.
   function extensionOptions(sc,tag){
     const available=new Map(),usedStud=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),opts=[],seen=new Set(),depthByStud=new Map();
     const sk=(p,n)=>p.map(v=>Math.round(v*10)).join(',')+'|'+n.join(',');
     const depthFor=id=>Math.max(l.retainedContourExtensionDepths?.[id]||0,r.extensionDepths?.[id]||0,(transitionOnly||crossSectionOnly)?l.surfaceExtension?.extensionDepths?.[id]||0:0,crossSectionOnly?l.transitionSkin?.extensionDepths?.[id]||0:0);
     for(const p of sc.placed)if(p.def.kind==='technic-brick'||p.def.kind==='plate'&&paint(p))for(const t of p.studs){
       if(depthFor(p.id)>=3||usedStud.has(t.id)||t.normal[0]!==0||t.normal[1]!==1&&t.normal[2]===0)continue;
       available.set(sk(t.center,t.normal),t);depthByStud.set(t.id,depthFor(p.id));
     }
     const specs=[['3023',2,1],['3021',3,2],['3020',4,2],['3666',6,1],['3034',8,2],['3832',10,2],['2445',12,2],['4477',10,1]];
     function contacts(pos,axis,along,n,w,normal){
       const acrossWidth=axis,items=[],xs=[],zs=[],ids=new Set(),k0=add(pos,normal,-.4);
       for(let i=0;i<n;i++)for(let j=0;j<w;j++){const o=add(add(k0,along,i),acrossWidth,j),t=available.get(sk(o,normal));if(!t||ids.has(t.id)||t.center.some((v,k)=>Math.abs(v-o[k])>1e-7))continue;items.push(t.id);ids.add(t.id);xs.push(i);zs.push(j);}
       if(items.length<(n>=6?4:2)||Math.min(...xs)>2||n-1-Math.max(...xs)>2||Math.min(...zs)>2||w-1-Math.max(...zs)>2)return null;
       if(n>=6&&Math.max(...xs)-Math.min(...xs)<Math.max(2,n-5))return null;
       return items;
     }
     for(const t of available.values()){
       const normal=t.normal;if(normal[2]===-1||normal[1]===1&&t.center[2]<-.01)continue;
       const side=normal[2]===1;if(transitionOnly&&(!side||!nearTransition(t.center[0],t.center[1])))continue;const axis=side?mul(Y,-1):Z,along=X;
       const s=station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,t.center[0])));
       if(side&&t.center[2]+.4<s.width/2-1.5||!side&&t.center[1]+.4<s.top-1.5)continue;
       for(const [part,n,w] of specs)for(let i=0;i<n;i++)for(let j=0;j<w;j++){
         const pos=add(add(add(t.center,normal,.4),along,-i),axis,-j),k=part+'|'+axis.join(',')+'|'+pos.map(v=>Math.round(v*10)).join(',');if(seen.has(k))continue;seen.add(k);
         const p=raw(tag+'-a',part,pos,axis,along),a=contacts(p.position,axis,along,n,w,normal);if(!a||!fits(p,sc))continue;
         let oppositePos,oppositeAxis,oppositeNormal;
         if(side){oppositePos=[pos[0],pos[1]-(w-1),-pos[2]];oppositeAxis=Y;oppositeNormal=mul(Z,-1);}
         else {oppositePos=[pos[0],pos[1],-pos[2]-(w-1)];oppositeAxis=Z;oppositeNormal=Y;}
         const q=raw(tag+'-b',part,oppositePos,oppositeAxis,along);
         if(!side&&q.position.every((v,i)=>Math.abs(v-p.position[i])<1e-7)){opts.push({added:[p],skinIds:[p.id],studContacts:{[p.id]:a},extensionDepths:{[p.id]:1+Math.max(...a.map(id=>depthByStud.get(id)))},mode:'centreline-stud-deck-extension'});continue;}
         const b=contacts(q.position,oppositeAxis,along,n,w,oppositeNormal);if(!b||!fits(q,sc))continue;const pp=C.place(p),qq=C.place(q);if(pp.cells.some(c=>qq.cells.some(d=>C.cellOverlap(c,d))))continue;
         opts.push({added:[p,q],skinIds:[p.id,q.id],studContacts:{[p.id]:a,[q.id]:b},extensionDepths:{[p.id]:1+Math.max(...a.map(id=>depthByStud.get(id))),[q.id]:1+Math.max(...b.map(id=>depthByStud.get(id)))},mode:side?'mirrored-stud-side-extension':'mirrored-stud-deck-extension'});
       }
     }
     return opts;
   }
   // Direct skin with one fully seated pin-to-stud adapter per free bore.
   // Each plate's exact clutch set is independently checked after mirrored
   // placement. No carrier is invented or added solely as a visual anchor.
   function halfPinOptions(sc,tag){
     const avail=new Map(),opts=[],seen=new Set(),sk=(p,n)=>p.map(v=>Math.round(v*10)).join(',')+'|'+n.join(',');
     for(const t of sc.free)if(t.axis[0]===0){
       const normal=t.axis[1]!==0?Y:[0,0,1],dirs=t.axis[1]!==0?[1]:[-1,1];
       for(const dir of dirs){const n=mul(normal,dir),pt=add(t.center,n,.5);avail.set(sk(pt,n),{center:pt,normal:n,port:t});}
     }
     const specs=[['3023',2,1],['3021',3,2],['3020',4,2],['78329',5,1],['11212',3,3],['3666',6,1],['3034',8,2],['3832',10,2],['2445',12,2],['4477',10,1]];
     function attach(plate,n,w,normal,used){
       const sockets=C.place(plate).sockets,parts=[],ports={},studs=[],xs=[],zs=[];
       for(let i=0;i<n;i++)for(let j=0;j<w;j++){const s=sockets[i*w+j],t=avail.get(sk(s.center,normal));if(!t||t.center.some((x,k)=>Math.abs(x-s.center[k])>1e-7))continue;
         if(used.has(t.port.id))return null;used.add(t.port.id);const id=plate.id+'-pin-'+studs.length;
         parts.push(raw(id,'4274',t.port.center,normal,normal[1]!==0?X:Y));ports[id]=t.port.id;studs.push(id+':stud:0');xs.push(i);zs.push(j);
       }
       if(studs.length<(n>=6?4:2)||Math.min(...xs)>2||n-1-Math.max(...xs)>2||Math.min(...zs)>2||w-1-Math.max(...zs)>2||n>=6&&Math.max(...xs)-Math.min(...xs)<Math.max(2,n-5))return null;
       return {parts,ports,studs};
     }
     for(const t of avail.values()){
       const normal=t.normal,side=normal[2]===1;if(localSide&&(!side||!nearQuarter(t.center[0],t.center[1])))continue;if(normal[2]===-1||normal[1]===1&&t.center[2]<-.01)continue;
       const s=station(l,Math.max(0,Math.min(l.dimensions.lengthStuds,t.center[0])));
       if(side&&t.center[2]+.4<s.width/2-1.5||!side&&t.center[1]+.4<s.top-1.5)continue;
       for(const along of side?[X]:[X,Z])for(const [part,n,w] of (localSide?specs.filter(s=>s[1]<=5):specs))for(let i=0;i<n;i++)for(let j=0;j<w;j++){
         const axis=side?mul(Y,-1):along===X?Z:mul(X,-1),pos=add(add(add(t.center,normal,.4),along,-i),axis,-j),k=part+'|'+along+'|'+axis+'|'+pos.map(v=>Math.round(v*10)).join(',');if(seen.has(k))continue;seen.add(k);
         const pa=raw(tag+'-a',part,pos,axis,along);if(!fits(pa,sc))continue;
         const width=along===X?w-1:n-1,other=side?[pos[0],pos[1]-(w-1),-pos[2]]:[pos[0],pos[1],-pos[2]-width];
         if(!side&&pos[2]+width/2<-.001)continue;
         const pb=raw(tag+'-b',part,other,side?Y:axis,along),single=!side&&pb.position.every((v,i)=>Math.abs(v-pa.position[i])<1e-7),used=new Set(),a=attach(pa,n,w,normal,used);if(!a)continue;
         if(single){opts.push({added:a.parts.concat(pa),skinIds:[pa.id],studContacts:{[pa.id]:a.studs},pinPorts:a.ports,mode:'centreline-halfpin-deck'});continue;}
         if(!fits(pb,sc)||C.place(pa).cells.some(c=>C.place(pb).cells.some(d=>C.cellOverlap(c,d))))continue;
         const b=attach(pb,n,w,side?mul(Z,-1):Y,used);if(!b)continue;
         opts.push({added:a.parts.concat(b.parts,pa,pb),skinIds:[pa.id,pb.id],studContacts:{[pa.id]:a.studs,[pb.id]:b.studs},pinPorts:{...a.ports,...b.ports},mode:side?'mirrored-halfpin-side':'mirrored-halfpin-deck'});
       }
     }
     return opts;
   }
   const initial=scene();if(archArcOnly)r.arcBefore=quarters.map((t,i)=>archArc(t,initial.rasters[vs.length-4+i],arcTraces[i]));r.before=vs.map((a,i)=>({view:a.name,...initial.scores[i]}));r.envelopeBefore=shape.meanOverlapPercent;
   if(transitionOnly&&![0,2].some(i=>[i,i+1].every(j=>initial.scores[vs.length-4+j].cladSamples>0))){r.after=copy(r.before);r.envelopeAfter=r.envelopeBefore;r.reason='No mirrored existing body skin in a wheel-to-door band to join.';return out;}
   for(let i=0;i<maxGroups&&parts.length+(overlayOnly?1:3)<=maxParts;i++){
     const sc=scene(),tag=repeatContourPrefix+(archArcOnly?'wheel-arc-':crossSectionOnly?'section-skin-':transitionOnly?'side-transition-':quarterOnly?'wheel-quarter-':supportOnly?'supported-contour-':taperOnly?'tapered-contour-':deckOnly?'wider-deck-':roofOnly?'wider-roof-':archSupportOnly?'supported-arch-':shapedOnly?'shaped-skin-':flankOnly?'outboard-flank-':halfPinOnly?'halfpin-skin-':overlayOnly?'surface-extension-':relayOnly?'side-relay-':'ext-')+i,candidates=crossSectionOnly?shapedOptions(sc,tag).concat(contourOptions(sc,tag),panelOptions(sc,tag)):transitionOnly?panelOptions(sc,tag).concat(halfPinOptions(sc,tag),extensionOptions(sc,tag),relayOptions(sc,tag)):quarterOnly?shapedOptions(sc,tag).concat(archSupportOptions(sc,tag),panelOptions(sc,tag),halfPinOptions(sc,tag)):supportOnly?contourSupportOptions(sc,tag):taperOnly?contourOptions(sc,tag):deckOnly?deckTargets.flatMap(t=>wingOptions(sc,tag+'-'+t.name,t,true)):roofOnly?wingOptions(sc,tag,roofTarget):archSupportOnly?archSupportOptions(sc,tag):shapedOnly?shapedOptions(sc,tag):flankOnly?flankOptions(sc,tag):halfPinOnly?halfPinOptions(sc,tag):overlayOnly?extensionOptions(sc,tag):relayOnly?relayOptions(sc,tag):panelOptions(sc,tag).concat(plateOptions(sc,tag));let won=false;
     const candidateStages=[()=>candidates];
     if(crossSectionOnly&&parts.length+9<=maxParts)candidateStages.push(()=>{
       r.generatedSupportSearches=(r.generatedSupportSearches||0)+1;
       return archSupportOptions(sc,tag+'-mounted-arch',true).concat(contourSupportOptions(sc,tag+'-mounted-contour'));
     });
     // Last-resort fine finishing: real low-profile stud plates can reach
     // narrow residual curved-envelope samples after full moulds fail.
     // Both half-pin seats and exact clutch contacts are audited by accept().
     if(crossSectionOnly)candidateStages.push(()=>{
       r.fineFinishSearches=(r.fineFinishSearches||0)+1;
       return halfPinOptions(sc,tag).concat(extensionOptions(sc,tag)).map(o=>({...o,fineFinish:true}));
     });
     for(const produce of candidateStages){
       let ranked=produce().map(o=>grade(sc,o)).filter(Boolean).sort((a,b)=>b.value-a.value);
       if(protectedDeckRecovery&&allowNeutralSourceRecovery&&typeof candidateGuard==='function'){
         const t=deckGrids(l).find(x=>x.name===protectedDeckRecovery);if(!t)throw Error('Missing fixed protected deck objective');
         const base=draw(t,blank(t),sc.placed,paint),before=score(t,base);ranked=ranked.flatMap(item=>{const ids=new Set(item.opt.skinIds),next=score(t,draw(t,{depth:base.depth.slice(),body:base.body.slice()},item.opt.added.map(C.place),p=>ids.has(p.id)));const gain=next.cladSamples-before.cladSamples;if(gain<=0||next.nearSamples<before.nearSamples)return [];return [{...item,protectedDeckGain:gain}];}).sort((a,b)=>b.protectedDeckGain-a.protectedDeckGain||b.value-a.value);r.protectedDeckObjective={role:protectedDeckRecovery,eligibleNominalProposals:ranked.length,bestPredictedGain:ranked[0]?.protectedDeckGain??0};
       }
       if(sourceSearch&&typeof sourceEvaluator.rankAdditions==='function'){
         // Source guards act before the tight assembly-validation budget.
         // A rejected best geometric candidate must not hide an eligible alternative.
         ranked=ranked.slice(0,allStagesSource?120:60).flatMap(item=>{
           sourceSearch.evaluated++;
           try{const rating=sourceEvaluator.rankAdditions(sc.curveBaseline,item.opt.added);if(rating.guardedViews>0)sourceSearch.status='fixed-source-guarded';if(!rating.eligible||allStagesSource&&!depthEvaluator&&!(rating.gain>0)&&!(allowNeutralSourceRecovery&&typeof candidateGuard==='function'&&Number.isFinite(rating.gain)&&rating.gain>=-1e-8)){sourceSearch.rejectedBySource++;return [];}return [{...item,sourceRating:rating}];}
           catch(e){sourceSearch.failedComparison++;return [];}
         });
         ranked.sort((a,b)=>(b.protectedDeckGain??0)-(a.protectedDeckGain??0)||(allStagesSource?(b.sourceRating.gain??0)-(a.sourceRating.gain??0)||b.value-a.value:b.value-a.value||(b.sourceRating.gain??0)-(a.sourceRating.gain??0)));
         if(depthEvaluator){
           // Finite shortlist: exact silhouette guard is never weakened.
           // Only positive, four-view non-regressive envelope-depth options survive.
           ranked=ranked.slice(0,24).flatMap(item=>{try{const d=depthEvaluator.rankAdditions(sc.curveBaseline,item.opt.added);if(d.eligible&&d.gain>1e-6)return [{...item,depthRating:d}];}catch(e){sourceSearch.failedComparison++;}return [];});
           ranked.sort((a,b)=>b.depthRating.gain-a.depthRating.gain||(b.sourceRating.gain??0)-(a.sourceRating.gain??0)||b.value-a.value);
         }
       }
       for(const item of ranked.slice(0,sourceSearch||guardSearch?36:18)){if(r.trials>=90)break;const audit=accept(item.opt);if(!audit)continue;const o=item.opt;
         if(sourceSearch||guardSearch){
           const nextAppearance={...r.appearance};for(const id of o.skinIds)nextAppearance[id]='body';
           const actual={...sc.curveBaseline,placements:audit.next,[field]:{...r,appearance:nextAppearance}};
           if(sourceSearch){sourceSearch.exactChecks++;let rating;try{rating=sourceEvaluator.compare(sc.curveBaseline,actual);}catch(e){sourceSearch.failedComparison++;continue;}if(rating.guardedViews>0)sourceSearch.status='fixed-source-guarded';if(!rating.eligible){sourceSearch.exactRejected++;continue;}if(depthEvaluator){const d=depthEvaluator.compare(sc.curveBaseline,actual);if(!d.eligible||d.gain<=1e-6||Math.abs(d.gain-item.depthRating.gain)>1e-7){sourceSearch.exactRejected++;continue;}}item.exactSource=rating;}
           if(guardSearch){guardSearch.checked++;try{if(!candidateGuard(sc.curveBaseline,actual)){guardSearch.rejected++;continue;}}catch(e){guardSearch.failed++;continue;}}
           if(sourceSearch)sourceSearch.selected.push({group:i,guardedViews:item.exactSource.guardedViews??0,views:item.exactSource.views??[],recoveredPixels:item.sourceRating?.recoveredPixels??null,addedExcessPixels:item.sourceRating?.addedExcessPixels??null,physicalFitCertified:false});
         }
         parts=audit.next;v=audit.nv;shape=audit.after;if(item.curve)r.curveSearch.selected.push({netClad:item.curve.netClad,netNear:item.curve.netNear,addedExcess:item.curve.addedExcess,physicalFitCertified:false});r.partIds.push(...o.added.map(p=>p.id));for(const id of o.skinIds)r.appearance[id]='body';if(o.extensionDepths)r.extensionDepths={...r.extensionDepths,...o.extensionDepths};r.groups.push({mode:o.mode,...(o.fineFinish?{fineFinish:true}:{}),...(o.role?{role:o.role}:{}),partIds:o.added.map(p=>p.id),skinIds:o.skinIds,...(o.spacerIds?{spacerIds:o.spacerIds,studParents:o.studParents}:{}),...(o.studContacts?{studContacts:o.studContacts}:{}),...(o.pinPorts?{pinPorts:o.pinPorts}:{}),...(o.contourRoots?{contourRoots:o.contourRoots}:{}),...(o.supportRoots?{supportRoots:o.supportRoots,supportIds:o.supportIds}:{}),...(o.supportPins?{supportPins:o.supportPins,armIds:o.armIds,root:o.root,layers:o.layers,axle:o.axle}:{}),newCladSamples:item.gain,...(crossSectionOnly?{newSectionSamples:item.curveGain}:{}),...(archArcOnly?{newArcScore:item.arcGain}:{}),...(quarterOnly?{newQuarterSamples:item.quarterGain}:{}),...(transitionOnly?{seamContacts:item.joined,addedContinuousEdges:item.addedEdges}:{})});won=true;break;}
       if(won)break;
     }
     if(!won)break;
   }
   const final=scene();if(archArcOnly)r.arcAfter=quarters.map((t,i)=>archArc(t,final.rasters[vs.length-4+i],arcTraces[i]));r.after=vs.map((a,i)=>({view:a.name,...final.scores[i]}));r.envelopeAfter=shape.meanOverlapPercent;r.addedParts=r.partIds.length;
   if(r.addedParts){r.status='nominal-exterior-skin';out.placements=M.validate(parts);out.validation=v;out.bom=M.bom(parts);}else r.reason='No additional supported skin group improved the sampled outer body target within the part budget.';
   return out;
 }
 function recoveredDeckDeficit(original,candidate,role='bonnet'){
 const t=deckGrids(original).find(v=>v.name===role);if(!t)throw Error('Missing fixed deck');const drawOne=l=>draw(t,{...blank(t),owner:new Array(t.target.length).fill(null)},l.placements.map(C.place),p=>bodyPaint(l,p)),a=drawOne(original),b=drawOne(candidate),is=(r,i)=>Number.isFinite(t.target[i])&&r.body[i]&&r.depth[i]>=t.target[i]-t.nearTolerance&&r.depth[i]<=t.target[i]+.5,rows=[];
 for(let i=0;i<t.target.length;i++)if(is(a,i)&&!is(b,i))rows.push({x:(i%t.nx+.5)*pitch,z:(Math.floor(i/t.nx)+t.t0+.5)*pitch,target:t.target[i],oldDepth:a.depth[i],newDepth:Number.isFinite(b.depth[i])?b.depth[i]:null,oldOwner:a.owner[i],newOwner:b.owner[i]});return rows;
 }
 return Object.freeze({recoveredDeckDeficit,review,reviewArchArcs,compareArchArcs,refineArchArcs:(l,cues,options={})=>refine(l,cues,{maxGroups:1,...options,archArcOnly:true}),sectionPlan,reviewCrossSections,sectionPass,sectionEvaluator,refineCurvedLeaves,refineCrossSections:(l,cues,options={})=>refine(l,cues,{maxGroups:2,...options,crossSectionOnly:true}),continuityEvaluator,continuityRaster,reviewRoof,reviewDecks,reviewContours,reviewQuarters,reviewTransitions,refine,refineTransitions:(l,cues,options={})=>refine(l,cues,{maxGroups:2,...options,transitionOnly:true}),refineQuarters:(l,cues,options={})=>refine(l,cues,{maxGroups:2,...options,quarterOnly:true}),refineSupportedContours:(l,cues,options={})=>refine(l,cues,{maxGroups:2,...options,taperOnly:true,supportOnly:true}),refineTapered:(l,cues,options={})=>refine(l,cues,{maxGroups:3,...options,taperOnly:true}),refineWiderDecks:(l,cues,options={})=>refine(l,cues,{maxGroups:4,...options,deckOnly:true}),refineWiderRoof:(l,cues,options={})=>refine(l,cues,{maxGroups:2,...options,roofOnly:true}),refineArchSupports:(l,cues,options={})=>refine(l,cues,{maxGroups:2,...options,archSupportOnly:true}),refineShaped:(l,cues,options={})=>refine(l,cues,{maxGroups:4,...options,shapedOnly:true}),refineRelays:(l,cues,options={})=>refine(l,cues,{maxGroups:6,...options,relayOnly:true}),refineExtensions:(l,cues,options={})=>refine(l,cues,{maxGroups:12,...options,overlayOnly:true}),refineHalfPins:(l,cues,options={})=>refine(l,cues,{maxGroups:8,...options,halfPinOnly:true}),refineFlanks:(l,cues,options={})=>refine(l,cues,{maxGroups:6,...options,flankOnly:true}),observedInteriorDeckGuard,isBodyPaint:bodyPaint,_solidIndex:solidIndex,_solidHit:solidHit});
});


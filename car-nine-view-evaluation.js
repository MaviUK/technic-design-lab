/* v0.93: deterministic, fixed-frame raster review of actual nominal parts.
 * No image generation, guide rendering, guessed missing parts, or physical gate. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./car-reference-sheet'):root.TechnicCarReferenceSheet,local?require('./car-photo-model'):root.TechnicCarPhoto);
 if(local)module.exports=api;else root.TechnicNineViewEvaluation=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,Sheet,Core){
 'use strict';
 const WIDTH=192,HEIGHT=128,PAD=10,rad=Math.PI/180,round=n=>Math.round(n*100)/100,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const scope='Nominal envelope raster and extracted source silhouette overlap only. Shared orthographic cameras; oblique poses are approximate, not calibrated perspective. Shadows, reflections, contour recovery and AI-generated views can distort the comparison. No colour, feature identity, material, exact CAD, mechanism, collision or physical buildability certification. Unmounted wheels and guide geometry are not rendered.';
 const poses=[
   {id:'front',side:0,end:1},{id:'front-left',side:1,end:1},{id:'left',side:1,end:0},{id:'rear-left',side:1,end:-1},{id:'rear',side:0,end:-1},{id:'rear-right',side:-1,end:-1},{id:'right',side:-1,end:0},{id:'front-right',side:-1,end:1},{id:'overhead',side:0,end:0}
 ].map((p,i)=>({...p,index:i,label:Sheet.views[i],oblique:!!(p.side&&p.end)}));
 function camera(target,pose,yaw=45,pitch=15){
   const front=target.frontEnd==='right'?1:-1,side=pose.side,over=pose.id==='overhead',e=pose.oblique?pitch*rad:0,a=pose.oblique?yaw*rad:pose.end?0:Math.PI/2;
   // Right-handed screen basis. Canonical left-side image always has the nose left.
   const x=front*pose.end*Math.cos(a),z=-front*side*Math.sin(a),n=over?[0,1,0]:[x*Math.cos(e),Math.sin(e),z*Math.cos(e)];
   const u=over?[-front,0,0]:[z,0,-x],v=over?[0,0,front]:[-x*Math.sin(e),Math.cos(e),-z*Math.sin(e)];
   return {u,v,n,yaw:pose.oblique?yaw:null,pitch:pose.oblique?pitch:null};
 }
 function corners(d){const out=[];for(const x of [0,d.lengthStuds])for(const y of [0,d.heightStuds])for(const z of [-d.widthStuds/2,d.widthStuds/2])out.push([x,y,z]);return out;}
 function extrema(points,cam){
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
   for(const p of points){const u=dot(p,cam.u),v=dot(p,cam.v);l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,v);t=Math.max(t,v);}
   return {l,r,b,t};
 }
 // Oblique camera selection uses the shared hull, never a competing assembly.
 // Sampling the two transverse extremes of each occupied (x,y) column is
 // sufficient for the extrema of any linear projection.
 function hullPoints(target){
   const g=target.grid,pts=[];
   if(g?.cells&&g.n&&g.lo)for(let x=0;x<g.n[0];x++)for(let y=0;y<g.n[1];y++){
     let first=-1,last=-1;for(let z=0;z<g.n[2];z++)if(g.cells[(x*g.n[1]+y)*g.n[2]+z]){if(first<0)first=z;last=z;}
     if(first>=0){pts.push([(x+g.lo[0]+.5)*.5,(y+g.lo[1]+.5)*.5,(first+g.lo[2]+.5)*.5],[(x+g.lo[0]+.5)*.5,(y+g.lo[1]+.5)*.5,(last+g.lo[2]+.5)*.5]);}
   }
   return pts.length?pts:corners(target.dimensions);
 }
 function frame(target,pose,ref,points){
   let cam=camera(target,pose),error=null;
   if(pose.oblique&&ref){
     const observed=ref.width/ref.height;let best=null;
     for(const yaw of [30,45,60])for(const pitch of [8,15,23]){
       const c=camera(target,pose,yaw,pitch),b=extrema(points,c),w=b.r-b.l+.5,h=b.t-b.b+.5;
       const delta=Math.abs(Math.log(w/h/observed)),cost=delta+.015*(Math.abs(yaw-45)/15+Math.abs(pitch-15)/8);
       if(!best||cost<best.cost)best={c,delta,cost};
     }
     cam=best.c;error=round(100*(Math.exp(best.delta)-1));
   }
   const b=extrema(corners(target.dimensions),cam),extent=pose.oblique?extrema(points,cam):b;
   if(pose.oblique){const pu=.25*cam.u.reduce((n,v)=>n+Math.abs(v),0),pv=.25*cam.v.reduce((n,v)=>n+Math.abs(v),0);extent.l-=pu;extent.r+=pu;extent.b-=pv;extent.t+=pv;}
   const scale=Math.min((WIDTH-2*PAD)/(b.r-b.l),(HEIGHT-2*PAD)/(b.t-b.b)),ox=WIDTH/2-(b.l+b.r)*scale/2,oy=HEIGHT/2+(b.t+b.b)*scale/2;
   const rect={left:extent.l*scale+ox,right:extent.r*scale+ox,top:oy-extent.t*scale,bottom:oy-extent.b*scale};
   return {...cam,scale,ox,oy,rect,pose,aspectErrorPercent:error};
 }
 function contour(p){
   const b=p?.bounds;if(!b||!Number.isInteger(b.width)||!Number.isInteger(b.height)||b.width<1||b.height<1||b.width*b.height>810000)throw Error('No usable extracted outline.');
   const data=new Uint8Array(b.width*b.height);
   for(let x=0;x<b.width;x++){
     const lo=p.view==='front'||p.view==='top'?p.columns[x].min:p.top[x]-b.top,hi=p.view==='front'||p.view==='top'?p.columns[x].max:p.bottom[x]-b.top;
     for(let y=Math.max(0,lo);y<=Math.min(b.height-1,hi);y++){
       const row=p.rows?.[y];if(!row||x>=row.min&&x<=row.max)data[y*b.width+x]=1;
     }
   }
   return {width:b.width,height:b.height,data,method:'reviewed source contour; interior gaps may be filled'};
 }
 function flip(mask){const data=new Uint8Array(mask.data.length);for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++)data[y*mask.width+x]=mask.data[y*mask.width+mask.width-1-x];return {...mask,data};}
 // References are assigned by reviewed role, never by arbitrary tile index.
 // An uploaded end only receives a fixed camera after the user explicitly
 // labels it front or rear. An unassigned end withholds both. Replaced sides
 // likewise disable the old opposite/oblique sheet references.
 function references({side,front,top,oppositeEnd=null,review=null,tiles=null,frontDirection='left',topReversed=false,tolerance=55,uploadedEndRole=null}={},occupancy=false){
   const out=Array.from({length:9},()=>({reason:'No assigned source view.'})),sel=review?.evidence.selection;
   function assign(i,p,basis,mirror=false){if(occupancy&&(basis!=='uploaded-photo'||!p?.foregroundRuns))return;try{const m=occupancy?Core.foregroundRuns.decode(p):contour(p);out[i]={mask:mirror?flip(m):m,basis,reason:null};}catch(e){if(occupancy)throw e;out[i]={reason:e.message};}}
   if(side?.profile)assign(2,side.profile,side.basis,frontDirection==='right');
   if(top?.profile)assign(8,top.profile,top.basis,(frontDirection==='right')!==!!topReversed);
   const sameSheet=!!(sel&&tiles&&side?.basis!=='uploaded-photo');
   if(sameSheet&&!occupancy){
     if(review.profiles.otherSide)assign(6,review.profiles.otherSide,side.basis,sel.otherSideDirection!=='right');
     // If the user selected a rear photograph as the primary end, score that
     // source against the rear camera, not the front camera.
     if(front?.profile&&front.basis!=='uploaded-photo'){
       if([0,4].includes(sel.front))assign(sel.front,front.profile,front.basis);
       if([0,4].includes(sel.otherEnd)&&review.profiles.otherEnd)assign(sel.otherEnd,review.profiles.otherEnd,front.basis);
     }
     for(const i of [1,3,5,7]){
       if(review.evidence.views[i]?.role!=='perspective'||!review.evidence.views[i]?.usable){out[i]={reason:'Cell reassigned or perspective foreground uncertain.'};continue;}
       try{out[i]={mask:Sheet.silhouette(tiles[i].pixels||tiles[i],Core,tolerance),basis:side.basis,reason:null};}
       catch(e){out[i]={reason:e.message};}
     }
   }
   if(front?.basis==='uploaded-photo'){
     if(front.profile&&['front','rear'].includes(uploadedEndRole)){
       const selected=uploadedEndRole==='front'?0:4,opposite=selected===0?4:0;assign(selected,front.profile,front.basis);
       out[opposite]={reason:'No uploaded '+(opposite===0?'front':'rear')+' reference; comparison withheld.'};
       if(oppositeEnd?.basis==='uploaded-photo'&&oppositeEnd.profile&&oppositeEnd.role===(opposite===0?'front':'rear'))assign(opposite,oppositeEnd.profile,oppositeEnd.basis);
     }else for(const i of [0,4])out[i]={reason:'Uploaded end is not labelled front or rear; comparison withheld.'};
   }
   return out;
 }
 function registration(ref,f){
   const r=f.rect,w=r.right-r.left,h=r.bottom-r.top;
   // One uniform scale: side/top/oblique width or front/rear height.
   const scale=f.pose.id==='front'||f.pose.id==='rear'?h/ref.height:w/ref.width;
   const left=(r.left+r.right-ref.width*scale)/2,top=f.pose.id==='overhead'?(r.top+r.bottom-ref.height*scale)/2:r.bottom-ref.height*scale;
   return {left,top,scale,clipped:left<0||top<0||left+ref.width*scale>WIDTH||top+ref.height*scale>HEIGHT};
 }
 function register(ref,f){
   const {left,top,scale,clipped}=registration(ref,f),mask=new Uint8Array(WIDTH*HEIGHT);
   if(!clipped)for(let y=Math.max(0,Math.floor(top));y<Math.min(HEIGHT,Math.ceil(top+ref.height*scale));y++)for(let x=Math.max(0,Math.floor(left));x<Math.min(WIDTH,Math.ceil(left+ref.width*scale));x++){
     const sx=Math.floor((x+.5-left)/scale),sy=Math.floor((y+.5-top)/scale);if(sx>=0&&sx<ref.width&&sy>=0&&sy<ref.height)mask[y*WIDTH+x]=ref.data[sy*ref.width+sx];
   }
   return {mask,clipped};
 }
 const boxFaces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
 function geometry(candidate){
   if(!Array.isArray(candidate.placements)||candidate.placements.length>C.MAX||!Number.isFinite(candidate.ground??0))throw Error('Invalid nominal candidate.');
   const ground=candidate.ground??0,solid=[];
   for(const raw of candidate.placements){
     const p=C.place(raw);if(p.def.geometryStatus!=='nominal')throw Error('Preview-only part cannot be scored.');
     for(const c of p.rod?[{box:p.rod.box,radial:{axis:p.rod.axis,center:p.rod.center,radius:.375,innerRadius:0}}]:p.cells){
       const shift=v=>[v[0],v[1]-ground,v[2]],box={min:shift(c.box.min),max:shift(c.box.max)},colour=p.def.kind==='tyre'?[54,61,70]:p.rod?[110,139,165]:['wheel','gear'].includes(p.def.kind)?[150,163,176]:[108,143,157];
       solid.push({box,radial:c.radial?{...c.radial,center:shift(c.radial.center)}:null,colour});
     }
   }
   return solid;
 }
 function raster(solid,f,maskOnly=false){
   const n=WIDTH*HEIGHT,mask=new Uint8Array(n),depth=maskOnly?null:new Float32Array(n).fill(-Infinity),data=maskOnly?null:new Uint8ClampedArray(n*4);let clipped=false;
   if(!maskOnly)for(let i=0;i<n;i++)data.set([237,240,243,255],i*4);
   const project=p=>{const x=dot(p,f.u)*f.scale+f.ox,y=f.oy-dot(p,f.v)*f.scale;if(x<0||y<0||x>WIDTH||y>HEIGHT)clipped=true;return [x,y,dot(p,f.n)];};
   function tri(a,b,c,colour){
     const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx;if(Math.abs(det)<1e-8)return;
     const l=clamp(Math.floor(Math.min(a[0],b[0],c[0])),0,WIDTH-1),r=clamp(Math.ceil(Math.max(a[0],b[0],c[0])),0,WIDTH-1),t=clamp(Math.floor(Math.min(a[1],b[1],c[1])),0,HEIGHT-1),bottom=clamp(Math.ceil(Math.max(a[1],b[1],c[1])),0,HEIGHT-1);
     const dz1=b[2]-a[2],dz2=c[2]-a[2],shade=.72+.28*Math.min(1,Math.abs(det)/Math.max(1e-6,Math.hypot(det,f.scale*(ay*dz2-dz1*by),f.scale*(dz1*bx-ax*dz2))));
     for(let y=t;y<=bottom;y++)for(let x=l;x<=r;x++){
       const dx=x+.5-a[0],dy=y+.5-a[1],u=(dx*by-dy*bx)/det,v=(ax*dy-ay*dx)/det;if(u< -1e-7||v< -1e-7||u+v>1+1e-7)continue;
       const i=y*WIDTH+x;if(maskOnly){mask[i]=1;continue;}const z=a[2]+u*dz1+v*dz2;if(z<=depth[i]+1e-5)continue;depth[i]=z;mask[i]=1;
       data[i*4]=Math.round(colour[0]*shade);data[i*4+1]=Math.round(colour[1]*shade);data[i*4+2]=Math.round(colour[2]*shade);
     }
   }
   function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col);}
   for(const s of solid){
     const {box,radial:q,colour:c}=s;
     if(!q){const p=[];for(const x of [box.min[0],box.max[0]])for(const y of [box.min[1],box.max[1]])for(const z of [box.min[2],box.max[2]])p.push(project([x,y,z]));for(const face of boxFaces)quad(...face.map(i=>p[i]),c);}
     else{
       const axis=q.axis.findIndex(v=>v!==0),[j,k]=[0,1,2].filter(i=>i!==axis),rings=(r,end)=>Array.from({length:32},(_,i)=>{const p=q.center.slice(),a=i*Math.PI/16;p[axis]=end;p[j]+=r*Math.cos(a);p[k]+=r*Math.sin(a);return project(p);}),
         outer=[rings(q.radius,box.min[axis]),rings(q.radius,box.max[axis])],inner=[rings(q.innerRadius||0,box.min[axis]),rings(q.innerRadius||0,box.max[axis])];
       for(let i=0;i<32;i++){const j=(i+1)%32;quad(outer[0][i],outer[0][j],outer[1][j],outer[1][i],c);for(let e=0;e<2;e++)quad(outer[e][i],outer[e][j],inner[e][j],inner[e][i],c);if(q.innerRadius)quad(inner[0][i],inner[0][j],inner[1][j],inner[1][i],c);}
     }
   }
   return {mask,data,width:WIDTH,height:HEIGHT,clipped};
 }
 function compare(reference,model,rect={left:0,right:WIDTH,top:0,bottom:HEIGHT}){
   let t=0,m=0,o=0;const areas=Array.from({length:9},(_,i)=>({row:Math.floor(i/3),column:i%3,target:0,built:0,overlap:0,missing:0,excess:0})),data=new Uint8ClampedArray(WIDTH*HEIGHT*4);
   for(let i=0;i<reference.length;i++){
     const a=!!reference[i],b=!!model[i];if(a)t++;if(b)m++;if(a&&b)o++;
     const x=i%WIDTH,y=Math.floor(i/WIDTH),col=clamp(Math.floor((x+.5-rect.left)/(rect.right-rect.left)*3),0,2),row=clamp(Math.floor((y+.5-rect.top)/(rect.bottom-rect.top)*3),0,2),z=areas[row*3+col];
     if(a)z.target++;if(b)z.built++;if(a&&b)z.overlap++;if(a&&!b)z.missing++;if(!a&&b)z.excess++;
     data.set(a?(b?[32,145,113,255]:[231,145,52,255]):b?[55,114,216,255]:[237,240,243,255],i*4);
   }
   const percent=(n,d)=>d?round(n/d*100):null;
   return {metrics:{referencePixels:t,modelPixels:m,overlapPixels:o,missingPixels:t-o,excessPixels:m-o,iouPercent:percent(o,t+m-o),coveragePercent:percent(o,t),precisionPercent:percent(o,m),areas},overlay:{width:WIDTH,height:HEIGHT,data}};
 }
 function prepare(target,source){
   if(target?.schema!=='technic-vehicle-target-v1')throw Error('Invalid target for fixed camera preparation.');
   const points=hullPoints(target),refs=references(source),frames=poses.map((p,i)=>frame(target,p,refs[i].mask,points)),registered=refs.map((r,i)=>r.mask?register(r.mask,frames[i]):null);
   const rawRefs=references(source,true),foregroundRegistered=rawRefs.map((r,i)=>{if(!r.mask||frames[i].pose.oblique)return null;const q=register(r.mask,frames[i]),prior=registered[i];if(!prior||prior.clipped||q.clipped||!q.mask.some(Boolean)||q.mask.some((v,j)=>v&&!prior.mask[j]))throw Error('Uploaded foreground evidence does not match its fixed reviewed contour.');return q;});
   return {target,refs,frames,registered,...(foregroundRegistered.some(Boolean)?{foregroundRegistered}: {})};
 }
 function evaluate(target,candidates,source,prepared=null){
   if(target?.schema!=='technic-vehicle-target-v1'||!Array.isArray(candidates)||!candidates.length||candidates.length>5||new Set(candidates.map(c=>c.id)).size!==candidates.length)throw Error('Invalid nine-angle review candidates.');
   if(prepared&&prepared.target!==target)throw Error('Prepared cameras do not belong to this target.');
   const {refs,frames,registered}=prepared||prepare(target,source);
   const all=candidates.map(c=>{
     const solid=geometry(c),views=frames.map((f,i)=>{
       const model=raster(solid,f),r=registered[i],scored=r&&!r.clipped&&!model.clipped&&r.mask.some(Boolean),comparison=scored?compare(r.mask,model.mask,f.rect):null;
       return {model,overlay:comparison?.overlay||null,summary:{id:f.pose.id,label:f.pose.label,sourceBasis:refs[i].basis||null,method:refs[i].mask?.method||null,estimatedYawDegrees:f.yaw,estimatedPitchDegrees:f.pitch,poseAspectErrorPercent:f.aspectErrorPercent,reason:scored?null:refs[i].reason||(model.clipped?'Model envelope exceeds fixed camera frame.':'Source registration exceeds fixed camera frame or is empty.'),metrics:comparison?.metrics||null}};
     }),valid=views.filter(v=>v.summary.metrics),orth=valid.filter(v=>!poses.find(p=>p.id===v.summary.id).oblique),oblique=valid.filter(v=>poses.find(p=>p.id===v.summary.id).oblique),mean=a=>a.length?round(a.reduce((n,v)=>n+v.summary.metrics.iouPercent,0)/a.length):null;
     const longitudinal=[{region:'front-third',missing:0,target:0,excess:0},{region:'middle',missing:0,target:0,excess:0},{region:'rear-third',missing:0,target:0,excess:0}];
     for(const v of valid.filter(v=>['left','right','overhead'].includes(v.summary.id)))for(const a of v.summary.metrics.areas){const z=longitudinal[v.summary.id==='right'?2-a.column:a.column];z.missing+=a.missing;z.target+=a.target;z.excess+=a.excess;}
     const summary={id:c.id,label:c.label,parts:c.placements.length,scoredViews:valid.length,meanIoUPercent:mean(valid),orthogonalMeanIoUPercent:mean(orth),obliqueMeanIoUPercent:mean(oblique),weakestViews:valid.slice().sort((a,b)=>a.summary.metrics.iouPercent-b.summary.metrics.iouPercent).slice(0,3).map(v=>v.summary.id),longitudinal:longitudinal.map(z=>({...z,missingPercent:z.target?round(100*z.missing/z.target):null})),views:views.map(v=>v.summary),physicalFitCertified:false};
     return {id:c.id,views,summary};
   });
   const common=poses.filter(p=>all.every(c=>c.views[p.index].summary.metrics)).map(p=>p.id);
   for(const c of all){c.summary.commonMeanIoUPercent=common.length?round(c.summary.views.filter(v=>common.includes(v.id)).reduce((n,v)=>n+v.metrics.iouPercent,0)/common.length):null;}
   return {candidates:all,summary:{commonScoredViews:common,schema:'technic-nine-view-evaluation-v1',renderSize:[WIDTH,HEIGHT],sourceViews:registered.filter(r=>r&&!r.clipped&&r.mask.some(Boolean)).length,candidates:all.map(c=>c.summary),sharedFrame:true,calibrated:false,physicalFitCertified:false,scope}};
 }
 // Lightweight score cache for the real body generator. It uses only
 // fixed reviewed source masks, never candidate-dependent registration.
 function sourceEvaluator(prepared){
   if(!prepared||prepared.frames?.length!==9||prepared.refs?.length!==9||prepared.registered?.length!==9)throw Error('Fixed source frames required.');
   const cache=new WeakMap(),viewSpecs=prepared.frames.map((f,i)=>({f,ref:prepared.refs[i],r:prepared.registered[i]})).filter(x=>x.r&&!x.r.clipped&&x.r.mask.some(Boolean));
   const hardSpecs=viewSpecs.filter(x=>!x.f.pose.oblique);
   const scope='Fixed approximate source silhouettes, not photorealistic or measured surface agreement. Straight-on reviewed views are guarded independently; oblique views remain advisory because their poses are estimates. Generated views are not independent measurements.';
   function measure(f,ref,r,model){
     const base={id:f.pose.id,basis:ref.basis??null,advisory:f.pose.oblique,referencePixels:0,overlapPixels:null,modelPixels:null,iouPercent:null,reason:null};
     let t=0,m=0,o=0;for(let i=0;i<r.mask.length;i++){if(r.mask[i])t++;if(model.mask[i])m++;if(r.mask[i]&&model.mask[i])o++;}base.referencePixels=t;
     if(model.clipped){base.reason='Model exceeds the fixed camera frame.';return base;}
     return {...base,overlapPixels:o,modelPixels:m,iouPercent:round(100*o/(t+m-o))};
   }
   function capture(layout){
     const ground=layout.mount?.groundPlaneStuds??0,parts=layout.placements,old=cache.get(parts);if(old&&old.ground===ground)return old;
     const solid=geometry({placements:parts,ground}),models=new Map(),views=viewSpecs.map(({f,ref,r})=>{
       const model=raster(solid,f,true);models.set(f.pose.id,model);return measure(f,ref,r,model);
     });
     const result={ground,models,score:{views,physicalFitCertified:false,scope}};cache.set(parts,result);return result;
   }
   function score(layout){return capture(layout).score;}
   function compareLayouts(a,b){return compareSourceScores(score(a),score(b));}
   // For additive candidates the silhouette is exactly the union of the
   // incumbent mask and projected additions. Rank these inexpensive local
   // proposals without rerasterizing hundreds of incumbent parts each time.
   // This is an image objective only: the generator still validates mounts,
   // existing joints, tyres, collision, regional shape and final full scores.
   function rankAdditions(layout,additions){
     if(!Array.isArray(additions)||!additions.length||layout.placements.length+additions.length>C.MAX)throw Error('Invalid source panel additions.');
     const before=capture(layout),solid=geometry({placements:additions,ground:before.ground}),hardBefore={...before.score,views:before.score.views.filter(v=>!v.advisory)};
     const views=hardSpecs.map(({f,ref,r})=>{
       const prev=before.models.get(f.pose.id),extra=raster(solid,f,true),union=new Uint8Array(r.mask.length);
       for(let i=0;i<union.length;i++)union[i]=prev.mask[i]|extra.mask[i];
       return measure(f,ref,r,{mask:union,clipped:prev.clipped||extra.clipped});
     });
     const check=compareSourceScores(hardBefore,{views}),pairs=hardBefore.views.map((a,i)=>[a,views[i]]).filter(([a,b])=>a.overlapPixels!==null&&b.overlapPixels!==null);
     let recoveredPixels=0,addedExcessPixels=0,gain=0;
     for(const [a,b] of pairs){recoveredPixels+=b.overlapPixels-a.overlapPixels;addedExcessPixels+=(b.modelPixels-b.overlapPixels)-(a.modelPixels-a.overlapPixels);gain+=100*(b.overlapPixels/(b.referencePixels+b.modelPixels-b.overlapPixels)-a.overlapPixels/(a.referencePixels+a.modelPixels-a.overlapPixels));}
     return {...check,gain:pairs.length?gain/pairs.length:0,recoveredPixels,addedExcessPixels,after:views,physicalFitCertified:false};
   }
   return Object.freeze({score,compare:compareLayouts,rankAdditions,sourceViews:viewSpecs.length,hardSourceViews:hardSpecs.length,scope});
 }
 function compareSourceScores(before,after){
   const views=[],hard=before.views.filter(v=>!v.advisory),reasons=[];
   for(const a of before.views){const b=after.views.find(v=>v.id===a.id),matched=!!b&&a.referencePixels===b.referencePixels&&a.basis===b.basis&&a.advisory===b.advisory,valid=matched&&a.overlapPixels!==null&&b.overlapPixels!==null,nonRegression=valid&&b.overlapPixels*(a.referencePixels+a.modelPixels-a.overlapPixels)>=a.overlapPixels*(b.referencePixels+b.modelPixels-b.overlapPixels);
     views.push({id:a.id,basis:a.basis,advisory:a.advisory,before:a.iouPercent,after:b?.iouPercent??null,nonRegression:valid?nonRegression:null});
     // A previously scoreable view must never be hidden by clipping or
     // incompatible registration. Already unscoreable views are reported.
     if(!a.advisory&&a.overlapPixels!==null&&(!valid||!nonRegression))reasons.push(a.id+' straight-on view regressed or became unavailable');
   }
   const comparable=hard.filter(v=>v.overlapPixels!==null).length,missing=hard.filter(v=>v.overlapPixels===null).length;
   let foreground;
   if(before.foreground||after.foreground){if(!before.foreground||!after.foreground)reasons.push('Exact uploaded foreground evidence became unavailable or changed.');else{foreground=compareSourceScores(before.foreground,after.foreground);if(!foreground.eligible)reasons.push(...foreground.reasons.map(x=>'Preserved foreground: '+x));}}
   // A roll-corrected side constraint is derived from the SAME uploaded
   // photo, so preserve its independently scored original-camera evidence
   // separately. Do not increase the independent view count.
   let originalCamera;
   if(before.originalCamera||after.originalCamera){
     const a=before.originalCamera,b=after.originalCamera,
       valid=x=>x?.id==='left-original-camera'&&x.basis==='original-side-foreground-in-original-camera'&&x.advisory===false&&/^[0-9a-f]{64}$/.test(x.cameraIdentity||'')&&Number.isSafeInteger(x.referencePixels)&&x.referencePixels>0&&Number.isSafeInteger(x.modelPixels)&&x.modelPixels>=0&&Number.isSafeInteger(x.overlapPixels)&&x.overlapPixels>=0&&x.overlapPixels<=Math.min(x.referencePixels,x.modelPixels),
       same=valid(a)&&valid(b)&&a.cameraIdentity===b.cameraIdentity&&a.referencePixels===b.referencePixels,
       eligible=!!same&&b.overlapPixels*(a.referencePixels+a.modelPixels-a.overlapPixels)>=a.overlapPixels*(b.referencePixels+b.modelPixels-b.overlapPixels);
     originalCamera={eligible,before:a??null,after:b??null,physicalFitCertified:false};
     if(!eligible)reasons.push('Preserved original side-camera evidence regressed, clipped or changed registration.');
   }
   return {status:comparable?'compared':'withheld',eligible:reasons.length===0,guardedViews:comparable,unscoreableStraightOnViews:missing,views,reasons,physicalFitCertified:false,scope:before.scope,...(foreground?{foreground}: {}),...(originalCamera?{originalCamera}: {})};
 }
 return Object.freeze({evaluate,prepare,references,contour,registration,register,camera,frame,geometry,raster,compare,poses,WIDTH,HEIGHT,sourceEvaluator,compareSourceScores});
});

/* Original photo-to-brick concept: local side and optional orthogonal silhouettes. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicCarPhoto=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C){
 'use strict';
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),median=a=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)];},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),round=n=>Math.round(n*100)/100;
 const scope='Original compact brick concept. Orthogonal silhouettes constrain visible proportions only; they do not recover unseen surfaces, exact dimensions, panel geometry, colour availability, steering, suspension, drive, axle retention or real buildability.';
 // Fit only low-order, smooth studio backdrops from the OUTER border.
 // Never estimate an arbitrary foreground mask from a cluttered scene.
 // The old constant-background/transparent path is unchanged.
 function smoothBackground(w,h,d,border,tolerance,quadratic=false){
   const rgb=i=>[d[i*4],d[i*4+1],d[i*4+2]],basis=i=>{const x=2*(i%w)/(w-1)-1,y=2*Math.floor(i/w)/(h-1)-1;return quadratic?[1,x,y,x*y,x*x,y*y]:[1,x,y,x*y];},terms=quadratic?6:4;
   const opaque=border.filter(i=>d[i*4+3]>=32);if(opaque.length<border.length*.96)return null;
   function fit(rows){const a=Array.from({length:terms},()=>Array(terms+3).fill(0));for(const i of rows){const k=basis(i),r=rgb(i);for(let x=0;x<terms;x++){for(let y=0;y<terms;y++)a[x][y]+=k[x]*k[y];for(let j=0;j<3;j++)a[x][terms+j]+=k[x]*r[j];}}
     for(let x=0;x<terms;x++){let m=x;for(let y=x+1;y<terms;y++)if(Math.abs(a[y][x])>Math.abs(a[m][x]))m=y;if(Math.abs(a[m][x])<1e-8)return null;[a[m],a[x]]=[a[x],a[m]];const t=a[x][x];for(let j=x;j<terms+3;j++)a[x][j]/=t;for(let y=0;y<terms;y++){if(y===x)continue;const k=a[y][x];for(let j=x;j<terms+3;j++)a[y][j]-=k*a[x][j];}}
     return a.map(r=>r.slice(terms));}
   const rawPrediction=(c,i)=>{const k=basis(i);return [0,1,2].map(j=>c.reduce((sum,t,x)=>sum+t[j]*k[x],0));},predict=(c,i)=>{const k=basis(i);return [0,1,2].map(j=>clamp(c.reduce((sum,t,x)=>sum+t[j]*k[x],0),0,255));};
   let rows=opaque,c=fit(rows);if(!c)return null;
   for(let n=0;n<2;n++){const ranked=opaque.map(i=>({i,e:dist(rgb(i),predict(c,i))})).sort((a,b)=>a.e-b.e);rows=ranked.slice(0,Math.floor(ranked.length*.88)).map(x=>x.i);c=fit(rows);if(!c)return null;}
   const cutoff=Math.min(26,tolerance*.55),errors=opaque.map(i=>dist(rgb(i),predict(c,i))),inlier=errors.filter(e=>e<=cutoff).length/opaque.length;
   if(inlier<.94||median(errors)>Math.min(12,tolerance*.25))return null;
   // Each outer edge must be supported; a single cluttered strip or wall/floor
   // transition cannot sneak through a high pooled inlier fraction.
   const edges=[i=>Math.floor(i/w)===0,i=>Math.floor(i/w)===h-1,i=>i%w===0,i=>i%w===w-1];
   if(edges.some(edge=>{const ids=opaque.filter(edge);return ids.filter(i=>dist(rgb(i),predict(c,i))<=cutoff).length/ids.length<.90;}))return null;
   const residual=errors.slice().sort((a,b)=>a-b)[Math.floor((errors.length-1)*.995)];
   const adaptiveThreshold=Math.max(7,Math.ceil(residual+5)),medianBorderResidual=round(median(errors));
   if(quadratic){
     // A curved illumination fit is optional and deliberately narrow.
     // Require significant smooth curvature in both axes, tight all-edge
     // residuals, and no implausible extrapolation beyond recorded RGB.
     const curvature=[Math.hypot(...c[4]),Math.hypot(...c[5])],sameCurve=c[4].every((v,j)=>Math.sign(v)===Math.sign(c[5][j])||Math.abs(v)<3||Math.abs(c[5][j])<3);
     if(inlier<.98||adaptiveThreshold>17||medianBorderResidual>4||Math.min(...curvature)<16||!sameCurve)return null;
     for(let y=0;y<5;y++)for(let x=0;x<5;x++){const i=Math.round(y*(h-1)/4)*w+Math.round(x*(w-1)/4);if(rawPrediction(c,i).some(v=>v< -3||v>258))return null;}
   }
   return {predict:i=>predict(c,i),inlierFraction:round(inlier),medianBorderResidual,adaptiveThreshold,...(quadratic?{method:'smooth-border-quadratic'}:{})};
 }
 // Isolate only thin, nearly chromatically neutral attenuation below an
 // otherwise strong connected vehicle. Never remove interior gray panels or
 // guess a floor in an arbitrary scene. The extracted outline is still an
 // estimate, and the full original photo remains visible to the user.
 function groundShadow(w,h,d,mask,predict,adaptive=false,view='side'){
   const attenuation=new Uint8Array(w*h),strong=new Uint8Array(w*h),queue=new Int32Array(w*h);let count=0,risk=0;
   for(let i=0;i<mask.length;i++)if(mask[i]){count++;const b=predict(i),p=[d[i*4],d[i*4+1],d[i*4+2]],den=b.reduce((n,x)=>n+x*x,0),scale=den?p.reduce((n,x,j)=>n+x*b[j],0)/den:0,err=dist(p,b.map(x=>x*scale));if(den>=14000&&scale>=.52&&scale<=(adaptive?.985:.91)&&err<=7.5){attenuation[i]=1;risk++;}else strong[i]=1;}
   function unresolvedGround(){
     if(view!=='side'||!adaptive||risk<24)return null;
     let l=w,r=-1,t=h,b=-1;
     for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%w,y=Math.floor(i/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
     const width=r-l+1,height=b-t+1;if(width<40||height<24)return null;
     let broadRows=0,maxFraction=0,maxSpan=0;
     for(let y=Math.max(t,b-Math.max(5,Math.floor(height*.20)));y<=b;y++){
       let n=0,first=w,last=-1,run=0,longest=0;
       for(let x=l;x<=r;x++){const i=y*w+x,yes=mask[i]&&attenuation[i]>0;if(yes){n++;first=Math.min(first,x);last=x;longest=Math.max(longest,++run);}else run=0;}
       const fraction=n/width,span=(last-first+1)/width;maxFraction=Math.max(maxFraction,fraction);maxSpan=Math.max(maxSpan,span);
       if(fraction>=.52&&span>=.70&&longest>=width*.28)broadRows++;
     }
     return broadRows>=5?{method:'unresolved-ground-attenuation',removedPixels:0,components:0,requiresOutlineReview:true,broadLowerRows:broadRows,maximumLowerRowFraction:round(maxFraction),maximumLowerRowSpan:round(maxSpan),notSemanticSegmentation:true}:null;
   }
   if(!risk)return null;if(risk>count*.35)return unresolvedGround();
   const flood=(arr,seed)=>{let a=0,b=1,l=w,r=0,t=h,bottom=0;queue[0]=seed;arr[seed]=2;while(a<b){const i=queue[a++],x=i%w,y=Math.floor(i/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bottom=Math.max(bottom,y);for(const n of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(n>=0&&arr[n]===1){arr[n]=2;queue[b++]=n;}}return {l,r,t,b:bottom,n:b,indices:queue.subarray(0,b)};};
   let core=null,solid=0;for(let i=0;i<mask.length;i++)if(strong[i]===1){const c=flood(strong,i);solid+=c.n;if(!core||c.n>core.n)core={l:c.l,r:c.r,t:c.t,b:c.b,n:c.n,indices:view==='side'&&adaptive?Array.from(c.indices):null};}
   if(!core||core.n<count*.60||core.n<solid*.78||core.l<1||core.r>=w-1||core.t<1||core.b>=h-2)return unresolvedGround();
   const cw=core.r-core.l+1,ch=core.b-core.t+1;if(cw/ch<.85||cw/ch>6||ch<25)return unresolvedGround();
   // A low vehicle's diffuse ground shadow can be wider than the
   // original conservative thin-strip limit. Expand only with a dominant
   // connected strong-colour core and two separated lower wheel-like caps.
   // Never remove attenuation inside that core's column extent.
   const coreLower=new Int32Array(w).fill(-1);
   if(core.indices)for(const i of core.indices){const x=i%w,y=Math.floor(i/w);coreLower[x]=Math.max(coreLower[x],y);}
   const deep=Math.max(2,ch*.12),caps=[];let capStart=-1;
   for(let x=core.l;x<=core.r+1;x++){
     const yes=x<=core.r&&coreLower[x]>=core.b-deep;
     if(yes&&capStart<0)capStart=x;
     if(!yes&&capStart>=0){const width=x-capStart;if(width>=cw*.035&&width<cw*.33)caps.push({x:(capStart+x-1)/2,width});capStart=-1;}
   }
   caps.sort((a,b)=>b.width-a.width);const pair=caps.slice(0,2).sort((a,b)=>a.x-b.x),wheelBracket=core.indices&&core.n>=count*.72&&pair.length===2&&pair[1].x-pair[0].x>cw*.37&&pair[1].x-pair[0].x<cw*.88&&pair[0].x>core.l+cw*.04&&pair[1].x<core.r-cw*.04&&Math.max(...pair.map(x=>x.width))/Math.min(...pair.map(x=>x.width))<1.8;
   let removed=0,components=0,wide=0;
   for(let i=0;i<mask.length;i++)if(attenuation[i]===1){
     const c=flood(attenuation,i),width=c.r-c.l+1,height=c.b-c.t+1,overlap=Math.max(0,Math.min(c.r,core.r)-Math.max(c.l,core.l)+1);
     const thin=c.t>=core.b-Math.max(2,Math.floor(ch*.09))&&c.b>=core.b+2&&c.b<h-1&&width>=Math.max(24,cw*.55)&&height<=Math.max(5,ch*.15)&&width/height>=5&&overlap>=cw*.5&&c.n<=count*.22;
     if(thin){for(const j of c.indices)mask[j]=0;removed+=c.n;components++;continue;}
     if(!wheelBracket||c.t<core.b-Math.max(3,Math.floor(ch*.22))||c.b<core.b+2||c.b>=h-1||width<Math.max(30,cw*.80)||height>Math.max(8,ch*.28)||width/height<7||overlap<cw*.75||c.n>count*.30||c.l>pair[0].x||c.r<pair[1].x)continue;
     let below=0;for(const j of c.indices){const x=j%w,y=Math.floor(j/w);if(y>coreLower[x])below++;}
     if(below<c.n*.97)continue;
     for(const j of c.indices){const x=j%w,y=Math.floor(j/w);if(y>coreLower[x])mask[j]=0;}
     removed+=below;components++;wide++;
   }
   return removed?{method:wide?'wheel-bracketed-ground-attenuation-estimate':'thin-ground-attenuation-estimate',removedPixels:removed,components,...(wide?{wideComponents:wide,strongWheelBracket:true}:{}),notSemanticSegmentation:true}:unresolvedGround();
 }
 function analyse(image,{tolerance=55,view='side',includeMask=false}={}){
   if(!['side','front','top'].includes(view))throw Error('Choose a supported reference view.');
   const {width:w,height:h,data:d}=image||{};
   if(!Number.isInteger(w)||!Number.isInteger(h)||w<40||h<30||w>900||h>900||!d||d.length!==w*h*4)throw Error('Use a valid image with at least 40 × 30 pixels.');
   if(!Number.isFinite(tolerance)||tolerance<20||tolerance>120)throw Error('Background sensitivity must be 20–120.');
   const pix=i=>[d[i*4],d[i*4+1],d[i*4+2]],border=[];
   for(let x=0;x<w;x+=Math.max(1,Math.floor(w/150)))border.push(x,(h-1)*w+x);
   for(let y=1;y<h-1;y+=Math.max(1,Math.floor(h/150)))border.push(y*w,y*w+w-1);
   const transparent=border.filter(i=>d[i*4+3]<32).length/border.length>.8;
   const bg=[0,1,2].map(c=>median(border.map(i=>d[i*4+c])));
   let smooth=null,model=null,adaptiveTolerance=tolerance,adaptive=false;
   if(!transparent){
     const plain=border.filter(i=>d[i*4+3]>=32&&dist(pix(i),bg)<tolerance).length/border.length>=.85;
     model=smoothBackground(w,h,d,border,tolerance);
     const curved=model?.adaptiveThreshold<=10?null:smoothBackground(w,h,d,border,tolerance,true);
     // Keep the established path unless a genuinely curved low-residual
     // border model has a clear advantage over its bilinear predecessor.
     if(curved&&(!model||(curved.medianBorderResidual<=model.medianBorderResidual*.5&&curved.adaptiveThreshold<=model.adaptiveThreshold*.65)))model=curved;
     if(!plain&&!model)throw Error('The background is too varied. Use an entire orthogonal car view on a plain or smoothly lit studio background, or a transparent cutout.');
     smooth=plain&&!model?.method?null:model;
   }
   // A reliable, low-residual border fit permits a lower local contrast
   // threshold. Keep the original classification when the difference is
   // insignificant. Neither comparison establishes semantic segmentation.
   const candidate=model&&model.adaptiveThreshold<=Math.min(28,tolerance)?new Uint8Array(w*h):null,mask=new Uint8Array(w*h);
   let changed=0;
   for(let i=0;i<mask.length;i++)if(d[i*4+3]>=32){
     if(transparent){mask[i]=1;continue;}
     const p=pix(i),old=dist(p,smooth?smooth.predict(i):bg);mask[i]=old>=tolerance?1:0;
     if(candidate){const local=smooth===model?old:dist(p,model.predict(i));candidate[i]=local>=model.adaptiveThreshold?1:0;if(mask[i]!==candidate[i])changed++;}
   }
   if(candidate&&changed>Math.max(4,w*h*.00003)){mask.set(candidate);smooth=model;adaptiveTolerance=model.adaptiveThreshold;adaptive=true;}
   const shadow=!transparent&&view!=='top'?groundShadow(w,h,d,mask,smooth?smooth.predict:()=>bg,adaptive,view):null;
   // Largest 4-connected foreground object. Do not mistake a cluttered or clipped scene for a confident car.
   const queue=new Int32Array(w*h);let best=[],foreground=0;
   for(let i=0;i<mask.length;i++)if(mask[i]===1){
     let start=0,end=1;queue[0]=i;mask[i]=2;
     while(start<end){
       const j=queue[start++],x=j%w,y=Math.floor(j/w);
       for(const n of [x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1])if(n>=0&&mask[n]===1){mask[n]=2;queue[end++]=n;}
     }
     foreground+=end;if(end>best.length)best=Array.from(queue.subarray(0,end));
   }
   if(best.length<w*h*.025||best.length> w*h*.85||best.length<foreground*.72)throw Error('A single clear foreground silhouette could not be isolated. Try a plain-background reference.');
   if(smooth){
     // Interior near-background paint can occur under a studio gradient.
     // Fill only small fully enclosed holes; border-connected wheel arches
     // and gaps stay empty. Reject large ambiguous holes instead of guessing.
     const occupied=new Uint8Array(w*h);for(const i of best)occupied[i]=1;
     function flood(seed,mark){let a=0,b=1;queue[0]=seed;occupied[seed]=mark;while(a<b){const i=queue[a++],x=i%w,y=Math.floor(i/w);for(const n of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(n>=0&&!occupied[n]){occupied[n]=mark;queue[b++]=n;}}return b;}
     for(let x=0;x<w;x++)for(const i of [x,(h-1)*w+x])if(!occupied[i])flood(i,2);
     for(let y=1;y<h-1;y++)for(const i of [y*w,y*w+w-1])if(!occupied[i])flood(i,2);
     const size=best.length,holes=[];let filled=0;for(let i=0;i<occupied.length;i++)if(!occupied[i]){const n=flood(i,3);if(n>size*.08||filled+n>size*.15)throw Error('The studio backdrop leaves a large ambiguous interior region. Use a transparent cutout.');filled+=n;holes.push(...queue.subarray(0,n));}
     best=best.concat(holes);
   }
   let l=w,r=0,t=h,b=0;const upper=Array(w).fill(h),lower=Array(w).fill(-1);
   for(const i of best){const x=i%w,y=Math.floor(i/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);upper[x]=Math.min(upper[x],y);lower[x]=Math.max(lower[x],y);}
   const bw=r-l+1,bh=b-t+1;
   const ratio=bw/bh,range=view==='front'?[.85,3.4]:view==='top'?[1.35,6]:[1.6,6];
   if(l<1||r>w-2||t<1||b>h-2||ratio<range[0]||ratio>range[1]||bw<32)throw Error('The silhouette is clipped or has unsuitable '+view+'-view proportions. Leave a margin around the whole car.');
   const backdrop=smooth?{backgroundEvidence:{method:smooth.method??'smooth-border-bilinear',inlierFraction:smooth.inlierFraction,medianBorderResidual:smooth.medianBorderResidual,...(adaptive?{foregroundThreshold:adaptiveTolerance,adaptiveContrast:true}:{}),notSemanticSegmentation:true}}:{},silhouette=includeMask?{foregroundMask:new Uint8Array(mask.length)}:{};if(includeMask)for(const i of best)silhouette.foregroundMask[i]=1;
   if(view!=='side'){
     const columns=upper.slice(l,r+1).map((y,i)=>({min:y-t,max:lower[l+i]-t})),
       rows=Array.from({length:bh},()=>({min:bw,max:-1}));
     for(const i of best){const x=i%w-l,y=Math.floor(i/w)-t;rows[y].min=Math.min(rows[y].min,x);rows[y].max=Math.max(rows[y].max,x);}
     if(columns.some(c=>c.min<0||c.max<c.min||c.max>=bh)||rows.some(c=>c.max<c.min))throw Error('This reference has incomplete silhouette slices.');
     return {schema:'technic-car-orthogonal-photo-v1',view,imageSize:[w,h],bounds:{left:l,right:r,top:t,bottom:b,width:bw,height:bh},columns,rows,scope,...backdrop,...(shadow?{shadowEvidence:shadow}:{}),...silhouette};
   }
   const top=upper.slice(l,r+1),bottom=lower.slice(l,r+1),deep=Math.max(2,bh*.12),runs=[];
   let start=-1;
   for(let j=0;j<=bw;j++){
     if(j<bw&&bottom[j]>=b-deep){if(start<0)start=j;}
     else if(start>=0){if(j-start>=bw*.035)runs.push({start,end:j-1,width:j-start});start=-1;}
   }
   const choices=runs.filter(z=>z.width<bw*.33).sort((a,b)=>b.width-a.width);
   let wheels=null;
   if(choices.length>=2){
     const [a,c]=choices.slice(0,2).sort((a,b)=>a.start-b.start),ax=(a.start+a.end)/2,cx=(c.start+c.end)/2;
     const radius=z=>(z.width*z.width/4+deep*deep)/(2*deep),rad=(radius(a)+radius(c))/2;
     if(cx-ax>bw*.37&&cx-ax<bw*.88&&ax>bw*.04&&cx<bw*.96&&rad>=bw*.045&&rad<=bw*.18&&Math.max(a.width,c.width)/Math.min(a.width,c.width)<1.8)
       wheels={leftX:round(l+ax),rightX:round(l+cx),diameter:round(rad*2),method:'bottom-contour estimate'};
   }
   // Approximate body swatch from foreground pixels above the lower tyre band.
   const bins=new Map();for(const i of best){const y=Math.floor(i/w);if(y>b-bh*.32||y<t+bh*.06)continue;const c=pix(i),k=c.map(x=>Math.floor(x/32)).join(',');let v=bins.get(k)||{n:0,s:[0,0,0]};v.n++;v.s=v.s.map((x,j)=>x+c[j]);bins.set(k,v);}
   const ranked=[...bins.values()].sort((a,b)=>b.n-a.n),colour=ranked.length?ranked[0].s.map(x=>Math.round(x/ranked[0].n)):[150,150,150];
   return {schema:'technic-car-side-photo-v1',imageSize:[w,h],bounds:{left:l,right:r,top:t,bottom:b,width:bw,height:bh},top,bottom,colour,wheels,scope,...backdrop,...(shadow&&(!shadow.requiresOutlineReview||!wheels)?{shadowEvidence:shadow}:{}),...silhouette};
 }
 /* A user traced edge is an explicit annotation of an actual image, not
  * detected/semantic foreground or perspective calibration. Pixel centres
  * are sampled with a deterministic even-odd scanline rule. */
 function tracedMask(width,height,vertices){
   if(!Number.isInteger(width)||!Number.isInteger(height)||width<40||height<30||width>900||height>900||!Array.isArray(vertices)||vertices.length<3||vertices.length>256||vertices.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||p[0]<0||p[0]>width||p[1]<0||p[1]>height))throw Error('Trace a simple outline using 3–256 points inside the photo.');
   const key=p=>p.join(','),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),between=(x,a,b)=>x>=Math.min(a,b)&&x<=Math.max(a,b),on=(a,b,c)=>!cross(a,b,c)&&between(c[0],a[0],b[0])&&between(c[1],a[1],b[1]);
   if(new Set(vertices.map(key)).size!==vertices.length)throw Error('The outline contains a duplicate point. Undo the duplicate before applying.');
   const n=vertices.length,edges=vertices.map((a,i)=>[a,vertices[(i+1)%n]]),area=Math.abs(edges.reduce((v,[a,b])=>v+a[0]*b[1]-a[1]*b[0],0))/2;
   if(area<width*height*.02)throw Error('Trace the complete vehicle outline, not a tiny region.');
   function intersects(a,b,c,d){const x=cross(a,b,c),y=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);return (x*y<0&&u*v<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
   for(let i=0;i<n;i++){const [a,b]=edges[i],prev=vertices[(i+n-1)%n];if(!cross(prev,a,b)&&((a[0]-prev[0])*(b[0]-a[0])+(a[1]-prev[1])*(b[1]-a[1]))<0)throw Error('Do not reverse over an existing outline edge.');for(let j=i+1;j<n;j++){if(j===i+1||(i===0&&j===n-1))continue;if(intersects(a,b,...edges[j]))throw Error('The outline crosses or touches itself. Trace around the exterior in order.');}}
   const mask=new Uint8Array(width*height);for(let y=0;y<height;y++){
     const scan=y+.5,xs=[];for(const [a,b] of edges){if((a[1]>scan)===(b[1]>scan))continue;xs.push(a[0]+(scan-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
     xs.sort((a,b)=>a-b);if(xs.length%2)throw Error('The outline cannot be rasterised as a simple closed polygon.');for(let k=0;k<xs.length;k+=2){const a=Math.max(0,Math.ceil(xs[k]-.5)),b=Math.min(width,Math.ceil(xs[k+1]-.5));if(b>a)mask.fill(1,y*width+a,y*width+b);}
   }
   return mask;
 }
 function analyseWithOutline(image,vertices,{tolerance=55,view='side',includeMask=false}={}){
   const {width,height,data}=image||{};if(!data||data.length!==width*height*4)throw Error('Use a valid original raster photo.');
   const mask=tracedMask(width,height,vertices),pixels=new Uint8ClampedArray(data);
   for(let i=0;i<mask.length;i++){if(mask[i]&&pixels[i*4+3]<32)throw Error('The outline includes transparent pixels. Trace the opaque car or use the automatic cutout.');pixels[i*4+3]=mask[i]?255:0;}
   const p=analyse({width,height,data:pixels},{tolerance,view,includeMask:true});
   if(p.foregroundMask.length!==mask.length||p.foregroundMask.some((v,i)=>v!==mask[i]))throw Error('The traced outline is not one connected complete vehicle silhouette.');
   const outlineEvidence={schema:'technic-user-traced-outline-v1',method:'user-traced-uploaded-photo-polygon',imageSize:[width,height],vertices:vertices.map(p=>p.slice()),notSemanticSegmentation:true,calibrated:false};
   const {foregroundMask,...profile}=p;return {...profile,outlineEvidence,...(includeMask?{foregroundMask}:{} )};
 }
 const validWheels=(p,w)=>{
   if(!w||![w.leftX,w.rightX,w.diameter].every(Number.isFinite))throw Error('Mark both visible wheel centres and set their estimated diameter.');
   const b=p.bounds,span=w.rightX-w.leftX;
   if(w.leftX<b.left||w.rightX>b.right||span<b.width*.35||span>b.width*.92||w.diameter<b.width*.085||w.diameter>b.width*.36||w.leftX-w.diameter/2<b.left-3||w.rightX+w.diameter/2>b.right+3)throw Error('Wheel centres or diameter are inconsistent with the extracted silhouette.');
 };
 const plates={8:'3034',10:'3832',12:'2445',16:'4282'},lengths=[12,16,18,20,22,24];
 // Each additional reference is independently scaled to the side view. No perspective
 // correction or feature correspondence is inferred; disagreement remains explicit.
 function proportions(profile,wheels,{frontView=null,topView=null,topReverse=false,endWidthRatio=null}={}){
   validWheels(profile,wheels);
   for(const [view,ref] of [['front',frontView],['top',topView]])if(ref&&(ref.schema!=='technic-car-orthogonal-photo-v1'||ref.view!==view||!ref.bounds||!Number.isFinite(ref.bounds.width)||!Number.isFinite(ref.bounds.height)||ref.bounds.width<1||ref.bounds.height<1||!Array.isArray(ref.columns)||ref.columns.length!==ref.bounds.width||!Array.isArray(ref.rows)||ref.rows.length!==ref.bounds.height))throw Error('Invalid '+view+' reference.');
   if(endWidthRatio!==null&&(!frontView||!Number.isFinite(endWidthRatio)||Math.abs(endWidthRatio-frontView.bounds.width/frontView.bounds.height)/(frontView.bounds.width/frontView.bounds.height)>.08))throw Error('Invalid corroborated end width ratio.');
   const box=profile.bounds,ideal=box.width/wheels.diameter*3,length=lengths.reduce((a,b)=>Math.abs(b-ideal)<Math.abs(a-ideal)?b:a);
   const sideHeight=box.height/box.width*length,frontWidth=frontView?(endWidthRatio??frontView.bounds.width/frontView.bounds.height)*sideHeight:null,
     topWidth=topView?topView.bounds.height/topView.bounds.width*length:null,
     disagreement=frontWidth!==null&&topWidth!==null?Math.abs(frontWidth-topWidth)/Math.max(frontWidth,topWidth):null,
     agree=disagreement===null||disagreement<=.22;
   const candidates=[4,6,8],overallTarget=topWidth!==null&&frontWidth!==null?(topWidth+frontWidth)/2:topWidth??frontWidth;
   let sourceWidths=null;
   if(topView){
     const {columns,bounds:b}=topView,ordered=topReverse?columns.slice().reverse():columns;
     sourceWidths=Array.from({length:length/2},(_,j)=>{
       const a=Math.floor(j*2*b.width/length),end=Math.min(b.width,Math.ceil((j*2+2)*b.width/length));
       return round(median(ordered.slice(a,end).map(r=>r.max-r.min+1))*length/b.width);
     });
   }
   // Use the overall wheel envelope (body width plus 3.75 studs on this
   // compact chassis). Body/tyre distinction cannot be inferred from silhouettes.
   const chosen=overallTarget===null?6:candidates.reduce((a,b)=>Math.abs(b+3.75-overallTarget)<Math.abs(a+3.75-overallTarget)?b:a);
   return {length,sideHeightStuds:round(sideHeight),frontOverallWidthStuds:frontWidth===null?null:round(frontWidth),topOverallWidthStuds:topWidth===null?null:round(topWidth),
     disagreementFraction:disagreement===null?null:round(disagreement),consistent:agree,automaticWidth:agree?chosen:null,
     sourceWidths,topReverse:!!topView&&!!topReverse,method:'dimensionless orthogonal silhouette ratios, not calibrated 3D reconstruction'};
 }
 function generate(profile,wheels,{bodyWidth=6,colour=profile?.colour,frontView=null,topView=null,topReverse=false,endWidthRatio=null}={}){
   if(profile?.schema!=='technic-car-side-photo-v1'||!profile.bounds||!Array.isArray(profile.top)||profile.top.length!==profile.bounds.width)throw Error('Analyse a car photo first.');
   validWheels(profile,wheels);
   const multi=!!(frontView||topView),prop=proportions(profile,wheels,{frontView,topView,topReverse,endWidthRatio}),automatic=bodyWidth==='auto';
   if(automatic&&!prop.consistent)throw Error('Front and top reference widths disagree by more than 22%. Check the view angles or select a manual width.');
   bodyWidth=automatic?prop.automaticWidth:bodyWidth;
   if(![4,6,8].includes(bodyWidth))throw Error('Select a 4-, 6- or 8-stud body width.');
   if(!Array.isArray(colour)||colour.length!==3||colour.some(n=>!Number.isInteger(n)||n<0||n>255))throw Error('Invalid colour swatch.');
   const box=profile.bounds,ideal=box.width/wheels.diameter*3,length=lengths.reduce((a,b)=>Math.abs(b-ideal)<Math.abs(a-ideal)?b:a),
     pxPerStud=box.width/length,front=clamp(Math.round((wheels.leftX-box.left)/pxPerStud-.5),2,length-4),rear=clamp(Math.round((wheels.rightX-box.left)/pxPerStud-.5),front+4,length-3);
   if(ideal<10||ideal>28)throw Error('This photo needs a different wheel scale than the compact prototype supports.');
   const placements=[],add=(id,part,position,axis=[0,0,1],along=[1,0,0])=>placements.push({id,part,position,axis,along,colour_key:'unspecified'}),
    z=i=>i-(bodyWidth-1)/2;
   // 24 × 14 mm tyre/rim pair already represented in the existing nominal catalogue.
   // A narrower continuous deck lets the end body courses taper in top view.
   const deckWidth=topView?bodyWidth-2:bodyWidth,deckOffset=(bodyWidth-deckWidth)/2;
   const shaft={4:'3707',6:'3737',8:'3708'}[bodyWidth],rimZ=bodyWidth/2+1;
   for(const [i,x] of [front,rear].entries()){
     add('axle-'+i,shaft,[x,1.5,0]);
     for(const side of [-1,1]){
       add('bearing-'+i+'-'+side,'32000',[x,1.5,side*(deckWidth-1)/2]);
       add('rim-'+i+'-'+side,'55982',[x,1.5,side*rimZ]);add('tyre-'+i+'-'+side,'30648',[x,1.5,side*rimZ]);
     }
   }
   // Continuous nominal deck, with staggered plate joints where multiple plates are needed.
   const splits={12:[12],16:[16],18:[8,10],20:[8,12],22:[10,12],24:[8,16]}[length];
   for(let k=deckOffset;k<deckOffset+deckWidth;k+=2){
     let pos=0;const spans=(k-deckOffset)%4?splits.slice().reverse():splits;
     for(const n of spans){add('deck-'+k+'-'+pos,plates[n],[pos,2.4,z(k)]);pos+=n;}
     if(topView&&spans.length>1){
       const seam=spans[0],row=k===deckOffset?k+1:k,zz=z(row);
       // Stitch the two plate sections underneath rather than flattening the
       // visible roof. If the very narrow deck already has an adjacent bearing,
       // reuse or move it around the seam without moving the axle centre.
       const bearing=placements.find(p=>p.id.startsWith('bearing-')&&p.position[2]===zz&&[seam-2,seam-1,seam].includes(p.position[0]));
       if(bearing){
         const axleX=bearing.position[0];
         if(axleX>=seam-1)bearing.position[0]=seam-1;
         else{bearing.position[0]=seam-3;add('deck-stitch-'+k,'32000',[seam-1,1.5,zz]);}
       }else add('deck-stitch-'+k,'32000',[seam-1,1.5,zz]);
     }
   }
   // Quantise the top contour into paired stud columns. Roof tiers narrow symmetrically.
   // Every added brick is an existing Technic 1×2 nominal part; no custom voxels.
   const tiers=[];
   for(let x=0;x<length;x+=2){
     const a=Math.floor(x*pxPerStud),b=Math.min(box.width,Math.ceil((x+2)*pxPerStud)),
       valid=profile.top.slice(a,b).filter(y=>Number.isFinite(y)&&y<=box.bottom);
     if(!valid.length)throw Error('The silhouette has a missing roof section.');
     const target=(box.bottom-median(valid))/pxPerStud;
     tiers.push(clamp(Math.round((target-2.4)/1.2),1,4));
   }
   // The overhead contour constrains actual first-course width at each station.
   // A narrow continuous deck is retained; the outer transverse bricks always
   // overlap a supporting stud. All upper courses stay within the course below.
   const courseWidths=tiers.map((_,j)=>{
     if(!prop.sourceWidths)return bodyWidth;
     const target=prop.sourceWidths[j];
     return target<bodyWidth-1?deckWidth:bodyWidth;
   });
   // Keep a transverse connection across every deck strip. When every measured
   // station is narrower than the selected body width, use one bridging station
   // near the centre and expose the shape trade-off in the width diagnostics.
   if(topView&&!courseWidths.includes(bodyWidth))courseWidths[Math.floor(courseWidths.length/2)]=bodyWidth;
   let roofWidth=bodyWidth-2;
   if(frontView){
     // The upper part of the front silhouette suggests a narrower cabin;
     // use the side-derived height scale, never mistake an outline for a true surface.
     const rows=frontView.rows,range=rows.slice(Math.floor(rows.length*.12),Math.max(1,Math.ceil(rows.length*.35))),
       estimate=median(range.map(r=>r.max-r.min+1))*prop.sideHeightStuds/frontView.bounds.height;
     roofWidth=clamp(Math.round(estimate/2)*2,2,bodyWidth-2);
   }
   const widths=(j,layer)=>layer===0?courseWidths[j]:Math.min(courseWidths[j],roofWidth);
   const keepTiers=tiers.slice(),estimate=()=>placements.length+tiers.reduce((n,t,j)=>n+Array.from({length:t},(_,k)=>widths(j,k)).reduce((a,b)=>a+b,0),0);
   while(estimate()>M.MAX){const max=Math.max(...tiers);if(max<=1)throw Error('The concept exceeds the editor limit.');for(let i=0;i<tiers.length;i++)if(tiers[i]===max)tiers[i]--;}
   for(let j=0;j<tiers.length;j++){
     const x=j*2;
     for(let layer=0;layer<tiers[j];layer++){
       const y=Math.round((3.1+layer*1.2)*10)/10,w=widths(j,layer),off=(bodyWidth-w)/2;
       if(topView){
         // Full transverse 2-stud bricks at each station: every overhanging end
         // brick shares one stud with the deck or the supporting course.
         for(let k=off;k<off+w;k+=2)for(let dx=0;dx<2;dx++)add('body-'+j+'-'+layer+'-'+k+'-'+dx,'32000',[x+dx,y,z(k)],[-1,0,0],[0,0,1]);
       }else{
         if(layer===0)for(const k of [0,bodyWidth-1])add('body-'+j+'-'+layer+'-side-'+k,'32000',[x,y,z(k)]);
         const inner=layer===0?bodyWidth-2:w,first=(bodyWidth-inner)/2;
         for(let k=first;k<first+inner;k+=2)for(let dx=0;dx<2;dx++)add('body-'+j+'-'+layer+'-'+k+'-'+dx,'32000',[x+dx,y,z(k)],[-1,0,0],[0,0,1]);
       }
     }
   }
   const clean=M.validate(placements),validation=C.validateAssembly(clean);
   const original=tiers.map((n,i)=>{const a=Math.floor(i*2*pxPerStud),b=Math.min(box.width,Math.ceil((i*2+2)*pxPerStud));return round((box.bottom-median(profile.top.slice(a,b)))/pxPerStud);}),
     quantised=tiers.map(n=>round(2.4+n*1.2)),meanError=round(original.reduce((n,v,i)=>n+Math.abs(v-quantised[i]),0)/tiers.length);
   const actualOverall=bodyWidth+3.75,planWidths=courseWidths.map((w,j)=>{
     const x=j*2+.5;
     return [front,rear].some(a=>Math.abs(a-x)<1.5+1e-8)?actualOverall:w;
   }),planError=prop.sourceWidths?round(prop.sourceWidths.reduce((n,w,j)=>n+Math.abs(w-planWidths[j]),0)/planWidths.length):null;
   const warnings=[];
   if(!prop.consistent)warnings.push('Front and top silhouettes disagree; manual body width used, not a fused measurement.');
   if(prop.frontOverallWidthStuds!==null&&Math.abs(actualOverall-prop.frontOverallWidthStuds)>1)warnings.push('The compact wheel envelope differs from the front-view width by more than one stud.');
   if(prop.topOverallWidthStuds!==null&&Math.abs(actualOverall-prop.topOverallWidthStuds)>1)warnings.push('The compact wheel envelope differs from the top-view width by more than one stud.');
   if(keepTiers.some((n,i)=>n!==tiers[i]))warnings.push('Roof tiers reduced to respect the '+M.MAX+'-part editor limit.');
   if(topView&&courseWidths.every(w=>w===bodyWidth))warnings.push('Top-view contour did not justify a narrower course on the available grid.');
   const refMetadata=r=>r?{imageSize:r.imageSize.slice(),bounds:{...r.bounds},view:r.view}:null;
   return {schema:'technic-car-side-concept-v1',source:{imageSize:profile.imageSize,bounds:{...box},wheels:{...wheels},sourceColour:profile.colour.slice(),method:multi?'side landmarks with additional orthogonal silhouette constraints':'foreground silhouette and estimated side-view wheel landmarks',frontView:refMetadata(frontView),topView:refMetadata(topView)},assumptions:{bodyWidthStuds:bodyWidth,deckWidthStuds:deckWidth,depth:multi?'symmetric orthogonal silhouette approximation; no calibrated depth':'assumed symmetric; not recovered from photo',wheelDiameterStuds:3,colourPreviewOnly:colour.slice(),widthMethod:automatic?'automatic width grid from silhouette ratios (or 6-stud fallback without an additional view)':'manual body width',roofWidthStuds:roofWidth},dimensions:{lengthStuds:length,widthStuds:bodyWidth,overallWidthStuds:actualOverall,wheelbaseStuds:rear-front,heightStuds:Math.max(...quantised),sourceWheelDiameterStuds:round(wheels.diameter/pxPerStud),sourceWheelbaseStuds:round((wheels.rightX-wheels.leftX)/pxPerStud)},profile:{sourceTopStuds:original,brickTopStuds:quantised,meanAbsoluteHeightDifferenceStuds:meanError,orthogonal:prop,bodyCourseWidthsStuds:courseWidths,brickPlanWidthsStuds:planWidths,meanAbsolutePlanWidthDifferenceStuds:planError,warnings},placements:clean,bom:M.bom(clean),validation,scope,physicalFitCertified:false,buildabilityPromoted:false};
 }
 const foregroundRuns=(()=>{
'use strict';const SCHEMA='technic-cropped-foreground-runs-v1',MAX=810000;
function bounds(p){const b=p?.bounds,sz=p?.imageSize;if(!b||!Array.isArray(sz)||sz.length!==2||!sz.every(n=>Number.isInteger(n)&&n>0&&n<=900)||!['left','right','top','bottom','width','height'].every(k=>Number.isInteger(b[k]))||b.left<0||b.top<0||b.right>=sz[0]||b.bottom>=sz[1]||b.width!==b.right-b.left+1||b.height!==b.bottom-b.top+1||b.width<1||b.height<1||b.width*b.height>MAX)throw Error('Invalid extracted foreground dimensions.');return b;}
function encode(profile){const b=bounds(profile),[w,h]=profile.imageSize,m=profile.foregroundMask;if(!m||m.length!==w*h||!Array.from(m).every(v=>v===0||v===1))throw Error('Missing exact extracted foreground.');const rows=[],cols=Array.from({length:b.width},()=>[b.height,-1]);let count=0;for(let y=0;y<b.height;y++){
 const runs=[];let start=-1;for(let x=0;x<=b.width;x++){const on=x<b.width&&m[(b.top+y)*w+b.left+x]===1;if(on){count++;cols[x][0]=Math.min(cols[x][0],y);cols[x][1]=Math.max(cols[x][1],y);if(start<0)start=x;}else if(start>=0){runs.push(start,x-1);start=-1;}}rows.push(runs);
}if(m.reduce((n,v)=>n+v,0)!==count)throw Error('Foreground occurs outside extracted bounds.');const result={schema:SCHEMA,width:b.width,height:b.height,count,rows};decode(profile,result);return result;}
function decode(profile,e=profile?.foregroundRuns){const b=bounds(profile);if(e?.schema!==SCHEMA||e.width!==b.width||e.height!==b.height||!Array.isArray(e.rows)||e.rows.length!==b.height||!Number.isInteger(e.count)||e.count<1||e.count>b.width*b.height)throw Error('Malformed foreground runs.');const data=new Uint8Array(b.width*b.height),col=Array.from({length:b.width},()=>[b.height,-1]);let count=0;for(let y=0;y<b.height;y++){const runs=e.rows[y];if(!Array.isArray(runs)||runs.length<2||runs.length%2!==0||runs.length>2*b.width)throw Error('Malformed foreground row.');let last=-2;for(let j=0;j<runs.length;j+=2){const a=runs[j],z=runs[j+1];if(!Number.isInteger(a)||!Number.isInteger(z)||a<=last+1||a<0||z<a||z>=b.width)throw Error('Overlapping or invalid foreground runs.');for(let x=a;x<=z;x++){data[y*b.width+x]=1;col[x][0]=Math.min(col[x][0],y);col[x][1]=Math.max(col[x][1],y);count++;}last=z;}
 if(profile.rows&&(profile.rows[y]?.min!==runs[0]||profile.rows[y]?.max!==runs.at(-1)))throw Error('Foreground row differs from extracted contour.');
}for(let x=0;x<b.width;x++){const lo=profile.columns?profile.columns[x]?.min:profile.top?.[x]-b.top,hi=profile.columns?profile.columns[x]?.max:profile.bottom?.[x]-b.top;if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo!==col[x][0]||hi!==col[x][1])throw Error('Foreground column differs from extracted contour.');}if(count!==e.count)throw Error('Foreground pixel inventory differs.');let method='largest connected extracted foreground occupancy; preserves missing intervals, not semantic segmentation';if(profile.outlineEvidence){const q=profile.outlineEvidence,[w,h]=profile.imageSize;if(q.schema!=='technic-user-traced-outline-v1'||q.method!=='user-traced-uploaded-photo-polygon'||q.notSemanticSegmentation!==true||q.calibrated!==false||!Array.isArray(q.imageSize)||q.imageSize.length!==2||q.imageSize[0]!==w||q.imageSize[1]!==h)throw Error('Invalid traced outline evidence.');const raw=tracedMask(w,h,q.vertices);let total=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const inBox=x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom,actual=raw[y*w+x];total+=actual;if(actual!==(inBox?data[(y-b.top)*b.width+x-b.left]:0))throw Error('Traced outline evidence differs from exact foreground runs.');}if(total!==count)throw Error('Traced outline pixel inventory differs.');method='user-traced uploaded outline; exact annotated pixels, not automatic or semantic segmentation';}return {width:b.width,height:b.height,data,method};}
function attach(profile){const {foregroundMask,...p}=profile;return {...p,foregroundRuns:encode(profile)};}
return Object.freeze({encode,decode,attach,SCHEMA});
})();

 /* Non-calibrating side-photo intake advisory. A valid foreground mask is
  * not proof of a level side reference. Compare robust ground-facing
  * contour samples from the two outer halves, independent of the automatic
  * common-height wheel detector. Never rewrite pixels or wheel landmarks. */
 function lowerCapEvidence(bottom,w,h){
  if(!Number.isInteger(w)||w<64||!Number.isInteger(h)||h<24||!Array.isArray(bottom)||bottom.length!==w||bottom.some(y=>!Number.isFinite(y)))return null;
  const ground=Math.max(...bottom),start=Math.max(1,Math.round(w*.008)),end=Math.floor(Math.min(w*.08,h*.30)),minWidth=Math.max(3,w*.015),maxWidth=w*.31,minGap=Math.max(2,Math.floor(w*.006)),needed=Math.max(4,Math.ceil(w*.0125));
  let current=0,best=0,bestBand=null,sequenceStart=null,peak=0;
  for(let depth=start;depth<=end;depth++){
    let open=-1,runs=[];
    for(let x=0;x<=w;x++){
       if(x<w&&bottom[x]>=ground-depth){if(open<0)open=x;}
       else if(open>=0){if(x-open>=minWidth&&x-open<=maxWidth)runs.push([open,x-1]);open=-1;}
    }
    let separated=[];for(const run of runs){const last=separated.at(-1);if(last&&run[0]-last[1]-1<minGap){last[1]=run[1];}else separated.push(run.slice());}
    separated=separated.filter(([a,b])=>b-a+1<=maxWidth);
    peak=Math.max(peak,separated.length);
    if(separated.length>=3){if(!current)sequenceStart=depth;current++;if(current>best){best=current;bestBand=[sequenceStart,depth];}}
    else{current=0;sequenceStart=null;}
  }
  return {persistentExtraLobes:best>=needed,peakLobes:peak,maxConsecutiveBands:best,requiredBands:needed,bandDepthPixels:bestBand,groundY:ground};
 }
 function sideIntakeReview(profile){
   const w=profile?.bounds?.width,bottom=profile?.bottom;
   if(!Number.isInteger(w)||w<32||!Array.isArray(bottom)||bottom.length!==w||bottom.some(v=>!Number.isFinite(v)))return {schema:'technic-side-intake-advisory-v1',status:'not-assessed',guidance:'',advisoryOnly:true,calibrated:false};
   const lowerBand=(lo,hi)=>{
     const samples=bottom.slice(Math.floor(w*lo),Math.ceil(w*hi)).sort((a,b)=>b-a);
     return samples[Math.floor(samples.length*.05)];
   };
   const left=lowerBand(.06,.46),right=lowerBand(.54,.94),difference=Math.abs(left-right),relative=difference/w;
   const uneven=difference>=3&&relative>=.025,missingWheelEvidence=!profile.wheels;
   const shadowUncertain=profile.shadowEvidence?.requiresOutlineReview===true;
   let extraLobes=null;
   // The advisory is based on an exact uploaded/traced contour, not a preview
   // or a guessed camera. Older warning precedence and all wheel values stay fixed.
   if(!shadowUncertain&&!uneven&&!missingWheelEvidence&&profile.foregroundRuns){
     try{foregroundRuns.decode(profile);const q=lowerCapEvidence(bottom,w,profile.bounds.height);if(q?.persistentExtraLobes)extraLobes=q;}catch(error){}
   }
   const status=shadowUncertain?'review-ground-shadow':uneven?'review-lower-edge-level':missingWheelEvidence?'review-wheel-landmarks':extraLobes?'review-extra-lower-contour-lobes':'no-obvious-lower-edge-warning';
   const guidance=shadowUncertain?'A wide neutral region near the ground may be a shadow or genuine bodywork. The outline was not automatically changed. Use a transparent cutout or trace the vehicle outline, then verify both wheel centres.':uneven?'The two lower contour regions are at noticeably different heights. A tilted or angled photograph, unequal tyres, or uneven ground may distort dimensions. For a better starting model, use a level, straight side view and check both wheel centres.':missingWheelEvidence?'The wheel centres were not reliably estimated. Use a straight, level side view, or check and mark both centres manually.':extraLobes?'The lower outline has at least three sustained separated lobes. An angled photograph can expose far-side wheels; an unusual wheel arrangement or background edge can also cause this. Check that this is a straight, level side reference before relying on its dimensions.':'';
   return {schema:'technic-side-intake-advisory-v1',status,lowerEdgeDifferencePixels:difference,lowerEdgeDifferenceFraction:relative,missingWheelEvidence,...(shadowUncertain?{possibleGroundShadow:true}:{}),...(extraLobes?{lowerContourLobeEvidence:extraLobes}:{}),guidance,advisoryOnly:true,calibrated:false};
 }
 return Object.freeze({analyse,analyseWithOutline,tracedMask,proportions,generate,foregroundRuns,sideIntakeReview});
});

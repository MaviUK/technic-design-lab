/* Conservative candidate ranking from locally segmented pixels versus nominal
 * 3D mesh projections. A score is a heuristic similarity, NOT a probability,
 * part recognition, correct scale, orientation, or evidence of physical fit.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel,
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicPartSuggestions=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,P){
 'use strict';
 const N=28,EPS=1e-8,MAX_TRIANGLES=18000,MAX_INDEX_BATCH=100;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const normal=v=>{const len=Math.hypot(...v)||1;return v.map(x=>x/len);};
 const views=Object.freeze([
   {name:'front',u:[1,0,0],v:[0,1,0]},
   {name:'top',u:[1,0,0],v:[0,0,1]},
   {name:'side',u:[0,1,0],v:[0,0,1]},
   {name:'front diagonal',u:normal([1,0,1]),v:normal([-.4,1,.4])},
   {name:'rear diagonal',u:normal([1,0,-1]),v:normal([.4,1,.4])}
 ]);
 const CACHE=new Map();
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function renderTemplate(def,viewIndex=0){
   if(!def||def.geometryStatus!=='nominal')throw Error('Only nominal geometry can be compared.');
   const view=views[viewIndex];
   if(!view)throw Error('Unknown reference view.');
   const mesh=M.mesh(def,12).positions;
   if(!(mesh instanceof Float32Array)||mesh.length%9||mesh.length>MAX_TRIANGLES*9)
     throw Error('Invalid or excessive reference mesh.');
   const n=mesh.length/3,xy=new Float32Array(n*2);
   let loU=Infinity,hiU=-Infinity,loV=Infinity,hiV=-Infinity;
   for(let i=0;i<n;i++){
     const p=[mesh[3*i],mesh[3*i+1],mesh[3*i+2]];
     const u=dot(p,view.u),v=dot(p,view.v);
     if(!Number.isFinite(u)||!Number.isFinite(v))throw Error('Invalid mesh coordinate.');
     xy[i*2]=u;xy[i*2+1]=v;
     loU=Math.min(loU,u);hiU=Math.max(hiU,u);
     loV=Math.min(loV,v);hiV=Math.max(hiV,v);
   }
   const width=hiU-loU,height=hiV-loV;
   if(width<EPS||height<EPS)return null;
   const margin=1.25,scale=(N-2*margin)/Math.max(width,height);
   // Preserve aspect ratio: shape is centered in a square. This ensures
   // the silhouette comparison retains length-vs-width information.
   const offX=(N-width*scale)/2,offY=(N-height*scale)/2;
   for(let i=0;i<n;i++){
     xy[i*2]=(xy[i*2]-loU)*scale+offX;
     xy[i*2+1]=(xy[i*2+1]-loV)*scale+offY;
   }
   const mask=new Uint8Array(N*N);
   const edge=(ax,ay,bx,by,px,py)=>(px-ax)*(by-ay)-(py-ay)*(bx-ax);
   for(let i=0;i<n;i+=3){
     const ax=xy[(i)*2],ay=xy[(i)*2+1],
       bx=xy[(i+1)*2],by=xy[(i+1)*2+1],
       cx=xy[(i+2)*2],cy=xy[(i+2)*2+1];
     const area=edge(ax,ay,bx,by,cx,cy);
     if(Math.abs(area)<.075)continue;
     const x0=clamp(Math.floor(Math.min(ax,bx,cx)),0,N-1),
       x1=clamp(Math.ceil(Math.max(ax,bx,cx)),0,N-1),
       y0=clamp(Math.floor(Math.min(ay,by,cy)),0,N-1),
       y1=clamp(Math.ceil(Math.max(ay,by,cy)),0,N-1);
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const px=x+.5,py=y+.5;
       const ab=edge(ax,ay,bx,by,px,py),
         bc=edge(bx,by,cx,cy,px,py),
         ca=edge(cx,cy,ax,ay,px,py);
       if(area>0?(ab>=-EPS&&bc>=-EPS&&ca>=-EPS):
          (ab<=EPS&&bc<=EPS&&ca<=EPS))mask[y*N+x]=1;
     }
   }
   const pixels=mask.reduce((sum,v)=>sum+v,0);
   if(pixels<6)return null;
   return {part:def.id,name:def.name,kind:def.kind,view:view.name,
     viewIndex,mask,ratio:width/height,pixels};
 }
 function index(){
   if(CACHE.size)return CACHE;
   for(const def of P.catalog.filter(p=>p.geometryStatus==='nominal')){
     const templates=[];
     for(let i=0;i<views.length;i++){
       try{const t=renderTemplate(def,i);if(t)templates.push(t);}
       catch{ /* Missing/invalid model should never cause a suggestion. */ }
     }
     if(templates.length)CACHE.set(def.id,templates);
   }
   return CACHE;
 }
 const rot=(x,y,turn)=>turn===0?[x,y]:turn===1?[N-1-y,x]:
   turn===2?[N-1-x,N-1-y]:[y,N-1-x];
 function similarity(a,b,flip,turn){
   let intersection=0,union=0;
   const rowsA=new Uint16Array(N),rowsB=new Uint16Array(N),
     colsA=new Uint16Array(N),colsB=new Uint16Array(N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const [xx,yy]=rot(flip?N-1-x:x,y,turn);
     const first=a[y*N+x],second=b[yy*N+xx];
     if(first){rowsA[y]++;colsA[x]++;}
     if(second){rowsB[y]++;colsB[x]++;}
     if(first&&second)intersection++;
     if(first||second)union++;
   }
   let common=0,total=0;
   for(let i=0;i<N;i++){
     common+=Math.min(rowsA[i],rowsB[i])+Math.min(colsA[i],colsB[i]);
     total+=Math.max(rowsA[i],rowsB[i])+Math.max(colsA[i],colsB[i]);
   }
   return {iou:union?intersection/union:0,projection:total?common/total:0};
 }
 // Read and subsample a bounded number of triangles from one *already loaded*
 // LDraw visual model. Exact mould detail and physical fit remain unverified.
 function renderLDrawTemplate(model,modelId,viewIndex=0){
   if(typeof modelId!=='string'||!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(modelId)||
     modelId.includes('..')||!(model?.faces instanceof Float32Array)||
     model.faces.length%12||!model.faces.length||model.faces.length>12*180000||
     !Array.isArray(model.center)||model.center.length!==3||
     !model.center.every(Number.isFinite))
     throw Error('Invalid visual LDraw model.');
   const triangles=model.faces.length/12,step=Math.ceil(triangles/12000),
     positions=new Float32Array(Math.ceil(triangles/step)*9);
   let cursor=0;
   for(let i=0;i<triangles;i+=step){
     for(let k=0;k<9;k+=3){
       const j=i*12+k,v=model.faces;
       const x=(v[j]-model.center[0])/20,y=-(v[j+1]-model.center[1])/20,
         z=(v[j+2]-model.center[2])/20;
       if(![x,y,z].every(n=>Number.isFinite(n)&&Math.abs(n)<=10000))
         throw Error('Invalid LDraw mesh coordinate.');
       positions[cursor++]=x;positions[cursor++]=y;positions[cursor++]=z;
     }
   }
   const template=renderTemplate({id:modelId,name:'LDraw '+modelId,
     kind:'ldraw',geometryStatus:'nominal',mesh:{positions}},viewIndex);
   return template&&{...template,kind:'ldraw',source:'LDraw visual geometry',
     sampled:step>1,sourceTriangles:triangles};
 }
 function rankExtra(region,records,{imageWidth=1,imageHeight=1,limit=6}={}){
   if(!region||!(region.mask instanceof Uint8Array)||region.maskSize!==N||
     region.mask.length!==N*N||!Array.isArray(region.rect)||region.rect.length!==4||
     !region.rect.every(Number.isFinite)||
     !Number.isFinite(imageWidth)||!Number.isFinite(imageHeight)||
     imageWidth<=0||imageHeight<=0||!Number.isInteger(limit)||limit<1||limit>12)
     throw Error('Invalid local image region for part suggestions.');
   if(region.pixels<20||region.origin==='manual-point')return [];
   const rect=region.rect,rawRatio=(rect[2]*imageWidth)/(rect[3]*imageHeight);
   if(!Number.isFinite(rawRatio)||rawRatio<.01||rawRatio>100)return [];
   if(!(records instanceof Map)||records.size>MAX_INDEX_BATCH)
     throw Error('Invalid bounded part matching index.');
   const ranked=[];
   for(const [part,templates] of records){
     if(!Array.isArray(templates)||templates.length>5)continue;
     let best=null;
     for(const t of templates)for(let flip=0;flip<2;flip++)for(let turn=0;turn<4;turn++){
       if(!(t?.mask instanceof Uint8Array)||t.mask.length!==N*N||
         !Number.isFinite(t.ratio)||t.ratio<=0)continue;
       const referenceRatio=turn%2===0?t.ratio:1/t.ratio;
       const aspect=Math.exp(-Math.abs(Math.log(rawRatio/referenceRatio))*1.65);
       const match=similarity(region.mask,t.mask,flip,turn);
       // Shape projection profiles tolerate mild changes in shading and
       // silhouette occupancy. Scores are still uncalibrated heuristics.
       const score=100*(.61*match.iou+.18*match.projection+.21*aspect);
       if(!best||score>best.score)best={id:part,name:t.name,kind:t.kind,view:t.view,
         score:Math.round(score*10)/10,maskAgreement:Math.round(match.iou*100),
         projectionAgreement:Math.round(match.projection*100),
         aspectAgreement:Math.round(aspect*100)};
     }
     if(best)ranked.push(best);
   }
   ranked.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
   return ranked.slice(0,limit);
 }
 // The trusted built-in catalogue may grow beyond a bounded rankExtra
 // workload. Evaluate every part in deterministic batches and merge the
 // per-batch top-k; the global top-k cannot omit a higher-ranked candidate.
 function rank(region,options={}){
   const records=index(),limit=options.limit===undefined?6:options.limit;
   const ranked=[];
   let batch=new Map();
   for(const [id,templates] of records){
     batch.set(id,templates);
     if(batch.size===MAX_INDEX_BATCH){
       ranked.push(...rankExtra(region,batch,options));
       batch=new Map();
     }
   }
   if(batch.size||!records.size)ranked.push(...rankExtra(region,batch,options));
   ranked.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
   return ranked.slice(0,limit);
 }

 return Object.freeze({rank,rankExtra,renderTemplate,renderLDrawTemplate,views:views.map(x=>x.name),
   scope:'Relative geometric silhouette ranking of simplified nominal CAD only; not an identity probability, OCR, full BrickLink search, calibrated recognition, pose recovery or guaranteed match.'});
});
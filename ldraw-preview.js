/* Geometric preview from the official LDraw Parts Library. The builder's nominal ports are unchanged. */
(function(root,factory){
 const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.LDrawPreview=api;
})(typeof window==='undefined'?globalThis:window,function(root){
 'use strict';
 const mul=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[3]*p[0]+m[4]*p[1]+m[5]*p[2],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]];
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const compose=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>a[i*3]*b[j]+a[i*3+1]*b[j+3]+a[i*3+2]*b[j+6]));
 const I=[1,0,0,0,1,0,0,0,1];
 const modelId=id=>typeof id==='string'&&/^[a-z0-9._-]+$/.test(id)&&!id.includes('..');
 function rgb(code,palette){
   let hex=code==='16'?'AAB6C1':/^0x2[0-9a-f]{6}$/i.test(code)?code.slice(3):palette[code]||'AAB6C1';
   return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)||0);
 }
 function parse(bundle,palette={}){
   if(!bundle||typeof bundle.root!=='string'||!bundle.files||!bundle.files[bundle.root])throw Error('Invalid LDraw bundle');
   const faces=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],active=new Set();
   function resolve(parent,name){
     name=name.replace(/\\/g,'/').toLowerCase();
     if(name.includes('..')||name.startsWith('/'))throw Error('Invalid LDraw reference');
     const base=parent.slice(0,parent.lastIndexOf('/')+1);
     const path=[base+name,'parts/'+name,'p/'+name].find(n=>Object.hasOwn(bundle.files,n));
     if(!path)throw Error('Missing LDraw dependency: '+name);return path;
   }
   function tri(points,col){
     if(points.some(p=>p.some(x=>!Number.isFinite(x))))throw Error('Non-finite geometry');
     if(faces.length>=12*180000)throw Error('This model is too detailed for an interactive preview.');
     for(const p of points)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}
     faces.push(...points[0],...points[1],...points[2],...col);
   }
   function walk(path,m,t,colour,depth){
     if(depth>48||active.has(path))throw Error('Circular or overly nested LDraw dependency');
     active.add(path);
     for(const line of bundle.files[path].split(/\r?\n/)){
       const a=line.trim().split(/\s+/),type=a[0];if(!['1','3','4'].includes(type))continue;
       const code=a[1]==='16'?colour:a[1];
       if(type==='1'&&a.length>=15){
         const n=a.slice(2,14).map(Number);if(n.some(x=>!Number.isFinite(x)))throw Error('Invalid LDraw transform');
         walk(resolve(path,a.slice(14).join(' ')),compose(m,n.slice(3)),add(mul(m,n.slice(0,3)),t),code,depth+1);
       }else if((type==='3'&&a.length>=11)||(type==='4'&&a.length>=14)){
         const nums=a.slice(2,type==='3'?11:14).map(Number),pts=[];
         for(let i=0;i<nums.length;i+=3)pts.push(add(mul(m,nums.slice(i,i+3)),t));
         const col=rgb(code,palette);tri(pts.slice(0,3),col);if(type==='4')tri([pts[0],pts[2],pts[3]],col);
       }
     }
     active.delete(path);
   }
   walk(bundle.root,I,[0,0,0],'16',0);if(!faces.length)throw Error('No drawable surfaces');
   return {faces:new Float32Array(faces),center:lo.map((l,i)=>(l+hi[i])/2),size:hi.map((h,i)=>h-lo[i])};
 }
 function render(canvas,model,yaw=.78,pitch=.55){
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
   const w=canvas.width,h=canvas.height,data=ctx.createImageData(w,h),pix=data.data,zbuf=new Float32Array(w*h);zbuf.fill(-Infinity);
   for(let i=0;i<pix.length;i+=4){pix[i]=239;pix[i+1]=243;pix[i+2]=242;pix[i+3]=255;}
   const right=[Math.cos(yaw),0,-Math.sin(yaw)],forward=[Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],up=cross(right,forward);
   const scale=Math.min(w,h)*.89/Math.max(1,Math.hypot(...model.size)),light=[-.32,.48,.81];
   const project=(a)=>{const v=sub(a,model.center);return [w/2+dot(v,right)*scale,h/2-dot(v,up)*scale,dot(v,forward)];};
   const f=model.faces;
   for(let i=0;i<f.length;i+=12){
     const a=project([f[i],f[i+1],f[i+2]]),b=project([f[i+3],f[i+4],f[i+5]]),c=project([f[i+6],f[i+7],f[i+8]]);
     const area=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(area)<1e-9)continue;
     const normal=cross([(b[0]-a[0])/scale,-(b[1]-a[1])/scale,b[2]-a[2]],[(c[0]-a[0])/scale,-(c[1]-a[1])/scale,c[2]-a[2]]);
     const len=Math.hypot(...normal)||1,sign=normal[2]<0?-1:1,shade=.52+.48*Math.max(0,dot(normal,light)*sign/len);
     const col=[f[i+9]*shade,f[i+10]*shade,f[i+11]*shade];
     const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
     const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/area;
       const v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/area, q=1-u-v;if(Math.min(u,v,q)<-1e-7)continue;
       const z=u*a[2]+v*b[2]+q*c[2],j=y*w+x;if(z<=zbuf[j])continue;zbuf[j]=z;pix[j*4]=col[0];pix[j*4+1]=col[1];pix[j*4+2]=col[2];
     }
   }
   ctx.putImageData(data,0,0);
 }
 const release='2026-11';
 let manifestPromise,palettePromise,queue=[],working=0,observer;const cache=new Map();
 async function readManifest(url){try{const r=await fetch(url);if(!r.ok)return new Set();const j=await r.json();if(j.release!==release||!Array.isArray(j.models))return new Set();return new Set(j.models.filter(modelId));}catch{return new Set();}}
 function available(){
   return manifestPromise??=(async()=>{
     try{
       const ids=await root.TechCloud.ldrawIds(release);
       if(!Array.isArray(ids))throw Error('Invalid model list');
       return new Set(ids.filter(modelId));
     }catch{return readManifest('ldraw-available.json');}
   })();
 }
 function refresh(){manifestPromise=undefined;cache.clear();}
 function showCoverage(){void available().then(models=>{const label=document.getElementById('ldraw-coverage');if(label)label.textContent=models.size?models.size.toLocaleString('en-GB')+' rotatable 3D models available.':'3D model previews currently unavailable.';});}
 async function unpack(bytes){
   // Some static servers send gzip with transparent content decoding.
   if(bytes[0]===31&&bytes[1]===139)return new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))).json();
   return JSON.parse(new TextDecoder().decode(bytes));
 }
 async function loadBundle(id){
   if(!(await available()).has(id))throw Error('Geometry unavailable');
   const res=await root.TechCloud.ldrawBundle(id,release);
   if(!res||typeof res.bundle_base64!=='string')throw Error('Geometry unavailable');
   const bytes=Uint8Array.from(atob(res.bundle_base64),c=>c.charCodeAt(0));
   if(bytes.length!==res.compressed_bytes)throw Error('Incomplete geometry bundle');
   return unpack(bytes);
 }
 async function get(id){
   if(!modelId(id))throw Error('Invalid model identifier');
   if(cache.has(id))return cache.get(id);
   const promise=(async()=>{
     const [pal,bundle]=await Promise.all([palettePromise??=fetch('ldraw-palette.json').then(r=>r.json()),loadBundle(id)]);
     const parsed=parse(bundle,pal);
     return {...parsed,candidatePorts:root.LDrawPorts?.extractCandidatePorts(bundle,parsed)||[],
       candidateInterfaces:root.LDrawInterfaces?.extractCandidateInterfaces(bundle,parsed)||[]};
   })();cache.set(id,promise);if(cache.size>15)cache.delete(cache.keys().next().value);
   promise.catch(()=>cache.delete(id));return promise;
 }
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 function drain(){while(working<2&&queue.length){const job=queue.shift();if(!job.canvas.isConnected)continue;working++;get(job.id).then(m=>{if(job.canvas.isConnected){render(job.canvas,m);job.wrap.classList.add('ready');job.button.disabled=false;}}).catch(()=>{job.wrap.remove();job.button.remove();}).finally(()=>{working--;drain();});}}
 function schedule(job){queue.push(job);drain();}
 function attach(card,p){
   if(!p.ldraw_model_id||!modelId(p.ldraw_model_id)||p.ldraw_release!==release)return;
   const source=el('a','LDraw model source','db-meta');source.href='https://library.ldraw.org/parts/list?tableSearch='+encodeURIComponent(p.ldraw_model_id+'.dat');source.target='_blank';source.rel='noopener noreferrer';card.append(source);
   void available().then(list=>{
     if(!card.isConnected||!list.has(p.ldraw_model_id))return;
     const wrap=el('div',null,'ldraw-thumb'),canvas=el('canvas'),button=el('button','Rotate 3D preview','ghost ldraw-open');
     canvas.width=240;canvas.height=150;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','LDraw geometry preview of '+p.name);
     button.disabled=true;button.type='button';button.onclick=()=>void open(p);wrap.append(canvas);
     card.insertBefore(wrap,card.firstChild);card.append(button);
     // Unlike the original 42 nominal models, these source meshes are visual only.
     if((!root.TechnicParts?.byId[p.part_id]||root.TechnicParts.byId[p.part_id].kind==='ldraw')&&root.TechnicEditor){
       const add=el('button','Add visual model to 3D builder','ghost ldraw-open');
       add.type='button';add.onclick=()=>void root.TechnicEditor.addFromLDrawCatalogue(p);
       card.append(add);
     }
     const job={id:p.ldraw_model_id,canvas,wrap,button};
     if('IntersectionObserver' in root){observer??=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);schedule(e.target.previewJob);}}, {rootMargin:'100px'});canvas.previewJob=job;observer.observe(canvas);}else schedule(job);
   });
 }
 async function open(p){
   const dlg=el('dialog',null,'ldraw-dialog'),header=el('div',null,'modal-title'),title=el('h2',p.name),close=el('button','Close','ghost'),canvas=el('canvas'),controls=el('div',null,'ldraw-controls'),message=el('p','Loading 3D geometry…','db-meta');
   close.type='button';close.onclick=()=>dlg.close();header.append(title,close);canvas.width=640;canvas.height=440;canvas.setAttribute('aria-label','Rotatable LDraw model');
   dlg.append(header,canvas,controls,message);document.body.append(dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal();
   try{const m=await get(p.ldraw_model_id);if(!dlg.isConnected)return;let yaw=.78,pitch=.55,prev=null;
     const draw=()=>render(canvas,m,yaw,pitch);draw();
     for(const [label,dx,dy] of [['Rotate left',-.45,0],['Rotate right',.45,0],['Tilt up',0,.3],['Tilt down',0,-.3]]){const b=el('button',label,'ghost');b.type='button';b.onclick=()=>{yaw+=dx;pitch=Math.max(-1.5,Math.min(1.5,pitch+dy));draw();};controls.append(b);}
     let frame=0;canvas.addEventListener('pointerdown',e=>{prev=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!prev)return;yaw+=(e.clientX-prev[0])*.009;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-prev[1])*.009));prev=[e.clientX,e.clientY];if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});});for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,()=>{prev=null;});
     message.textContent='LDraw '+p.ldraw_model_id+'.dat • '+p.ldraw_release+' • '+(m.candidatePorts?.length||0)+' possible bore centres and '+(m.candidateInterfaces?.length||0)+' shaft/pin/gear clues detected from LDraw. These are unverified alignment hints, not validated LEGO connections.';
     const credit=el('p','Geometry: The LDraw Parts Library · '+p.ldraw_license,'db-meta');dlg.append(credit);
   }catch(e){message.textContent='Preview unavailable: '+e.message;}
 }
 function reset(){observer?.disconnect();queue=[];}
 return {parse,render,get,attach,available,reset,unpack,showCoverage,refresh};
});

/* Lightweight, dependency-free WebGL renderer for nominal parts. */
(() => {
 'use strict';
 const M=window.TechnicEditorModel,P=window.TechnicParts;
 const {add,sub,mul,dot,cross,norm}=M;
 // Dimensional guides are drawing primitives only; never part identities or
 // selectable geometry. Include their extents in camera fit but not BOM/validation.
 function guideBounds(parts,groups){
   const base=M.bounds(parts),lo=base.center.map((x,i)=>x-base.size[i]/2),hi=base.center.map((x,i)=>x+base.size[i]/2);
   for(const group of groups)for(const line of group.lines)for(const point of line)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],point[i]);hi[i]=Math.max(hi[i],point[i]);}
   return {center:lo.map((v,i)=>(v+hi[i])/2),size:sub(hi,lo),floor:lo[1]};
 }


 // Orthographic software renderer for environments without hardware WebGL.
 // Per-pixel software depth buffer keeps occluding surfaces and bores coherent.
 function makeSoftwareRenderer(canvas,onError){
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('3D graphics unavailable. Position controls are still usable.');
   const cache=new Map(),camera={yaw:.75,pitch:.62,center:[0,0,0],scale:40};
   let guides=[],current=[],selected=null,colourFor=()=>[.49,.58,.64],sceneBounds=M.bounds([]),frame=0,pickBuffer=null,pixelWidth=0,pixelHeight=0;
   function basis(){
     const {yaw,pitch}=camera,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,-Math.sin(yaw)];
     return {forward,right,up:cross(forward,right)};
   }
   // Keep exact mesh triangles and normals, but project each repeated
   // vertex once per part. Bounds are from the actual preview mesh, not
   // approximate connection solids; they are used only for safe culling.
   function getMesh(p){const span=p.shockSpanStuds==null?null:Math.round(p.shockSpanStuds*100)/100,id=span==null?p.part:p.part+':'+span;
     if(!cache.has(id)){const mesh=M.mesh(span==null?P.byId[p.part]:{...P.byId[p.part],eyeSpan:span},16),verts=[],indices=[],faces=[],seen=new Map(),norms=[],normalIds=new Map(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
       for(let i=0;i<mesh.positions.length;i+=3){const q=[mesh.positions[i],mesh.positions[i+1],mesh.positions[i+2]],key=q.join(',');let n=seen.get(key);if(n===undefined){n=verts.length;seen.set(key,n);verts.push(q);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j]);}}indices.push(n);}
       for(let i=0;i<mesh.normals.length;i+=9){const q=[mesh.normals[i],mesh.normals[i+1],mesh.normals[i+2]],key=q.join(',');let n=normalIds.get(key);if(n===undefined){n=norms.length;normalIds.set(key,n);norms.push(q);}faces.push(n);}
       cache.set(id,{verts,indices,faces,norms,lo,hi});
     }return cache.get(id);
   }
   function render(){
     const r=canvas.getBoundingClientRect(),w=r.width,h=r.height;if(w<1||h<1)return;
     const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1000000/(w*h))),pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
     if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
     ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#132023';ctx.fillRect(0,0,w,h);
     const b=basis(),scale=camera.scale,light=norm(add(add(b.forward,mul(b.up,.8)),mul(b.right,-.5)));
     const project=p=>{const v=sub(p,camera.center);return [w/2+dot(v,b.right)*scale,h/2-dot(v,b.up)*scale,dot(v,b.forward)];};
     const range=Math.max(10,Math.min(1000,Math.ceil(Math.max(...sceneBounds.size)*.8))),step=range>100?10:range>35?5:1;
     const cx=Math.round(sceneBounds.center[0]/step)*step,cz=Math.round(sceneBounds.center[2]/step)*step,y=sceneBounds.floor-.035;
     function line(a,b,colour){const p=project(a),q=project(b);ctx.strokeStyle=colour;ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();}
     for(let n=-Math.ceil(range/step);n<=Math.ceil(range/step);n++){const t=n*step;line([cx+t,y,cz-range],[cx+t,y,cz+range],'#294247');line([cx-range,y,cz+t],[cx+range,y,cz+t],'#294247');}
     line([cx-range,y,cz],[cx+range,y,cz],'#a64a3b');line([cx,y,cz-range],[cx,y,cz+range],'#407bc3');
     // Preserve the drawn grid and rasterise triangles directly into the image.
     const image=ctx.getImageData(0,0,pw,ph),pixels=image.data,depth=new Float32Array(pw*ph);
     depth.fill(-Infinity);pickBuffer=new Uint16Array(pw*ph);pixelWidth=pw;pixelHeight=ph;
     function raster(a,b,c,col,id){
       const ax=a[0]*dpr,ay=a[1]*dpr,bx=b[0]*dpr,by=b[1]*dpr,cx=c[0]*dpr,cy=c[1]*dpr;
       const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(area)<1e-8)return;
       const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(pw-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(ph-1,Math.ceil(Math.max(ay,by,cy)));
       if(x0>x1||y0>y1)return;
       const inv=1/area,waX=(by-cy)*inv,waY=(cx-bx)*inv,wbX=(cy-ay)*inv,wbY=(ax-cx)*inv;
       for(let y=y0;y<=y1;y++){
         let wa=waX*(x0+.5-cx)+waY*(y+.5-cy),wb=wbX*(x0+.5-cx)+wbY*(y+.5-cy),index=y*pw+x0;
         for(let x=x0;x<=x1;x++,index++,wa+=waX,wb+=wbX){
           const wc=1-wa-wb;if(wa<-.000001||wb<-.000001||wc<-.000001)continue;
           const z=wa*a[2]+wb*b[2]+wc*c[2];if(z<=depth[index])continue;
           depth[index]=z;pickBuffer[index]=id;const k=index*4;pixels[k]=col[0];pixels[k+1]=col[1];pixels[k+2]=col[2];pixels[k+3]=255;
         }
       }
     }
     for(let partIndex=0;partIndex<current.length;partIndex++){const p=current[partIndex];
       const mesh=getMesh(p),ax=p.along,az=p.axis,ay=cross(az,ax),origin=project(p.position),base=colourFor(p);
       const rx=ax.map((_,i)=>dot([ax,ay,az][i],b.right)*scale),ry=ax.map((_,i)=>-dot([ax,ay,az][i],b.up)*scale),rz=ax.map((_,i)=>dot([ax,ay,az][i],b.forward));
       const interval=(u,v)=>{let a=v,c=v;for(let j=0;j<3;j++){a+=Math.min(mesh.lo[j]*u[j],mesh.hi[j]*u[j]);c+=Math.max(mesh.lo[j]*u[j],mesh.hi[j]*u[j]);}return [a,c];};
       const [loX,hiX]=interval(rx,origin[0]),[loY,hiY]=interval(ry,origin[1]);
       if(hiX< -1.00001||loX>w+1.00001||hiY< -1.00001||loY>h+1.00001)continue;
       // A part is skipped only when EVERY pixel of its conservatively
       // projected bounds already has depth strictly in front of its
       // furthest possible visible vertex (with float and barycentric margin).
       // Original drawing order and exact tie/pick behavior are unchanged.
       const [loZ,hiZ]=interval(rz,origin[2]),limit=hiZ+Math.max(.0001,(hiZ-loZ)*.00001,Math.abs(hiZ)*.000001),x0=Math.max(0,Math.floor(loX*dpr)-1),x1=Math.min(pw-1,Math.ceil(hiX*dpr)+1),y0=Math.max(0,Math.floor(loY*dpr)-1),y1=Math.min(ph-1,Math.ceil(hiY*dpr)+1);
       let covered=x0<=x1&&y0<=y1;outer:for(let y=y0;covered&&y<=y1;y++)for(let x=x0;x<=x1;x++)if(depth[y*pw+x]<=limit){covered=false;break outer;}if(covered)continue;
       const lf=[dot(ax,light),dot(ay,light),dot(az,light)],projected=new Array(mesh.verts.length),shades=mesh.norms.map(([nx,ny,nz])=>{
         if(nx*rz[0]+ny*rz[1]+nz*rz[2]<-.00001)return null;const shade=.62+.38*Math.max(0,nx*lf[0]+ny*lf[1]+nz*lf[2]);
         return base.map((v,j)=>Math.round(255*(p.id===selected?(v*shade*.73+[.46,.98,.82][j]*.27):v*shade)));
       });
       const vertex=i=>{let q=projected[i];if(!q){const [x,y,z]=mesh.verts[i];q=[origin[0]+x*rx[0]+y*rx[1]+z*rx[2],origin[1]+x*ry[0]+y*ry[1]+z*ry[2],origin[2]+x*rz[0]+y*rz[1]+z*rz[2]];projected[i]=q;}return q;};
       for(let j=0;j<mesh.faces.length;j++){
         const color=shades[mesh.faces[j]];if(!color)continue;const i=j*3,a=vertex(mesh.indices[i]),b=vertex(mesh.indices[i+1]),c=vertex(mesh.indices[i+2]);
         if(a[0]<-1&&b[0]<-1&&c[0]<-1||a[0]>w+1&&b[0]>w+1&&c[0]>w+1||a[1]<-1&&b[1]<-1&&c[1]<-1||a[1]>h+1&&b[1]>h+1&&c[1]>h+1)continue;
         raster(a,b,c,color,partIndex+1);
       }
     }
     ctx.putImageData(image,0,0);
     for(const group of guides){const rgb='rgb('+group.colour.map(v=>Math.round(v*255)).join(',')+')';for(const [a,b] of group.lines)line(a,b,rgb);}
   }
   function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});}
   function setScene(p,id,getColour){guides=[];current=p;selected=id;colourFor=getColour;sceneBounds=M.bounds(p);schedule();}
   function setReferenceLines(groups){guides=groups;sceneBounds=guideBounds(current,guides);schedule();}
   // Renderer-only motion poses may contain non-cardinal XY orientation vectors.
   // Keep original static scene bounds; do not feed these to M.bounds/C.place.
   function setAnimatedFrame(p){current=p;schedule();}
   function fit(){const r=canvas.getBoundingClientRect(),span=Math.max(5,Math.hypot(...sceneBounds.size));camera.center=sceneBounds.center.slice();camera.scale=Math.max(.2,Math.min(105,Math.min(r.width||320,r.height||380)*.78/span));schedule();}
   function orbit(dx,dy){camera.yaw-=dx*.009;camera.pitch=Math.max(-1.54,Math.min(1.54,camera.pitch+dy*.009));schedule();}
   function pan(dx,dy){const b=basis();camera.center=add(camera.center,add(mul(b.right,-dx/camera.scale),mul(b.up,dy/camera.scale)));schedule();}
   function zoom(f){camera.scale=Math.max(.2,Math.min(180,camera.scale*f));schedule();}
   function view(which){const angles={iso:[.75,.62],front:[0,0],side:[Math.PI/2,0],top:[0,Math.PI/2-0.00001]};[camera.yaw,camera.pitch]=angles[which]||angles.iso;schedule();}
   function pick(x,y){
     render();const r=canvas.getBoundingClientRect();
     if(!pickBuffer||x<r.left||x>=r.left+r.width||y<r.top||y>=r.top+r.height)return null;
     const px=Math.floor((x-r.left)*pixelWidth/r.width),py=Math.floor((y-r.top)*pixelHeight/r.height);
     return current[pickBuffer[py*pixelWidth+px]-1]?.id||null;
   }
   return {setScene,setReferenceLines,setAnimatedFrame,fit,pick,orbit,pan,zoom,view,schedule,mode:'software'};
 }

 function makeRenderer(canvas,onError){
   const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:false});
   if(!gl)return makeSoftwareRenderer(canvas,onError);
   function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
   const prog=gl.createProgram();
   gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
     attribute vec3 a_position; attribute vec3 a_normal;
     uniform vec3 u_position,u_x,u_y,u_z,u_right,u_up,u_forward,u_center;
     uniform vec3 u_scale; varying vec3 v_normal;
     void main(){
       vec3 world=u_position+u_x*a_position.x+u_y*a_position.y+u_z*a_position.z;
       vec3 d=world-u_center;
       gl_Position=vec4(dot(d,u_right)*u_scale.x,dot(d,u_up)*u_scale.y,-dot(d,u_forward)*u_scale.z,1.0);
       v_normal=u_x*a_normal.x+u_y*a_normal.y+u_z*a_normal.z;
     }`));
   gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
     precision mediump float;
     varying vec3 v_normal; uniform vec3 u_colour,u_light; uniform float u_flat,u_selected;
     void main(){
       float lighting=0.62+0.38*max(0.0,dot(normalize(v_normal+vec3(0.00001)),normalize(u_light)));
       vec3 c=mix(u_colour*lighting,u_colour,u_flat);
       c=mix(c,vec3(0.46,0.98,0.82),u_selected*0.27);
       gl_FragColor=vec4(c,1.0);
     }`));
   gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
   const ap=gl.getAttribLocation(prog,'a_position'),an=gl.getAttribLocation(prog,'a_normal');
   const loc={};for(const k of ['position','x','y','z','right','up','forward','center','scale','colour','light','flat','selected'])loc[k]=gl.getUniformLocation(prog,'u_'+k);
   const vec=(k,v)=>gl.uniform3fv(loc[k],v),float=(k,v)=>gl.uniform1f(loc[k],v);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);
   const buffers=new Map();
   function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;}
   function getMesh(p){
     const span=p.shockSpanStuds==null?null:Math.round(p.shockSpanStuds*100)/100,id=span==null?p.part:p.part+':'+span;
     if(!buffers.has(id)){const mesh=M.mesh(span==null?P.byId[p.part]:{...P.byId[p.part],eyeSpan:span});buffers.set(id,{p:buffer(mesh.positions),n:buffer(mesh.normals),count:mesh.positions.length/3});}
     return buffers.get(id);
   }
   function bind(buf){
     gl.bindBuffer(gl.ARRAY_BUFFER,buf.p);gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,0,0);
     if(buf.n){gl.bindBuffer(gl.ARRAY_BUFFER,buf.n);gl.enableVertexAttribArray(an);gl.vertexAttribPointer(an,3,gl.FLOAT,false,0,0);}
     else{gl.disableVertexAttribArray(an);gl.vertexAttrib3f(an,0,1,0);}
   }
   const camera={yaw:.75,pitch:.62,center:[0,0,0],scale:40};
   let guides=[],current=[],selected=null,colourFor=()=>[.49,.58,.64],sceneBounds=M.bounds([]),gridBuffer=gl.createBuffer();
   let frame=0,lost=false;
   function basis(){
     const {yaw,pitch}=camera,f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,-Math.sin(yaw)];
     return {forward:f,right,up:cross(f,right)};
   }
   function resize(){
     const rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return false;
     const ratio=Math.min(2,window.devicePixelRatio||1),w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
     gl.viewport(0,0,w,h);return true;
   }
   function transform(pos=[0,0,0],x=[1,0,0],z=[0,0,1]){vec('position',pos);vec('x',x);vec('y',cross(z,x));vec('z',z);}
   function render(pick=false){
     if(lost||!resize())return;
     const rect=canvas.getBoundingClientRect(),b=basis(),depth=Math.max(100,Math.hypot(...sceneBounds.size)*3+Math.hypot(...sub(camera.center,sceneBounds.center))*2);
     gl.clearColor(...(pick?[0,0,0,1]:[.075,.117,.13,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     vec('right',b.right);vec('up',b.up);vec('forward',b.forward);vec('center',camera.center);
     vec('scale',[camera.scale*2/rect.width,camera.scale*2/rect.height,1/depth]);
     vec('light',norm(add(add(b.forward,mul(b.up,.8)),mul(b.right,-.5))));
     if(!pick){
       // Grid on the X/Z ground plane; coarser spacing for large scenes.
       const range=Math.max(10,Math.min(1000,Math.ceil(Math.max(...sceneBounds.size)*.8))),step=range>100?10:range>35?5:1;
       const cx=Math.round(sceneBounds.center[0]/step)*step,cz=Math.round(sceneBounds.center[2]/step)*step,y=sceneBounds.floor-.035,lines=[];
       for(let n=-Math.ceil(range/step);n<=Math.ceil(range/step);n++){const t=n*step;lines.push(cx+t,y,cz-range,cx+t,y,cz+range,cx-range,y,cz+t,cx+range,y,cz+t);}
       gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lines),gl.DYNAMIC_DRAW);
       bind({p:gridBuffer});transform();float('flat',1);float('selected',0);vec('colour',[.17,.27,.29]);gl.drawArrays(gl.LINES,0,lines.length/3);
       gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([cx-range,y,cz,cx+range,y,cz,cx,y,cz-range,cx,y,cz+range]),gl.DYNAMIC_DRAW);
       vec('colour',[.66,.29,.23]);gl.drawArrays(gl.LINES,0,2);vec('colour',[.25,.48,.76]);gl.drawArrays(gl.LINES,2,2);
     }
     current.forEach((p,i)=>{
       const m=getMesh(p);bind(m);transform(p.position,p.along,p.axis);
       const colour=pick?[(i+1&255)/255,((i+1)>>8&255)/255,0]:colourFor(p);
       vec('colour',colour);float('flat',pick?1:0);float('selected',!pick&&p.id===selected?1:0);gl.drawArrays(gl.TRIANGLES,0,m.count);
     });
     if(!pick&&guides.length){
       gl.disable(gl.DEPTH_TEST);transform();float('flat',1);float('selected',0);
       for(const group of guides){const lines=group.lines.flat(2);gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lines),gl.DYNAMIC_DRAW);bind({p:gridBuffer});vec('colour',group.colour);gl.drawArrays(gl.LINES,0,lines.length/3);}
       gl.enable(gl.DEPTH_TEST);
     }
   }
   function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});}
   function setScene(placements,id,getColour){guides=[];current=placements;selected=id;colourFor=getColour;sceneBounds=M.bounds(placements);schedule();}
   function setReferenceLines(groups){guides=groups;sceneBounds=guideBounds(current,guides);schedule();}
   // Fractional animated orientations bypass static snap/connection validation.
   function setAnimatedFrame(placements){current=placements;schedule();}
   function fit(){
     const rect=canvas.getBoundingClientRect();camera.center=sceneBounds.center.slice();
     const span=Math.max(5,Math.hypot(...sceneBounds.size));camera.scale=Math.max(.2,Math.min(105,Math.min(rect.width||320,rect.height||380)*.78/span));schedule();
   }
   function pick(x,y){
     if(lost)return null;render(true);const r=canvas.getBoundingClientRect();
     if(x<r.left||x>=r.right||y<r.top||y>=r.bottom){render();return null;}
     const bytes=new Uint8Array(4);gl.readPixels(Math.floor((x-r.left)*canvas.width/r.width),canvas.height-1-Math.floor((y-r.top)*canvas.height/r.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes);render();
     return current[bytes[0]+bytes[1]*256-1]?.id||null;
   }
   function orbit(dx,dy){camera.yaw-=dx*.009;camera.pitch=Math.max(-1.54,Math.min(1.54,camera.pitch+dy*.009));schedule();}
   function pan(dx,dy){const b=basis();camera.center=add(camera.center,add(mul(b.right,-dx/camera.scale),mul(b.up,dy/camera.scale)));schedule();}
   function zoom(factor){camera.scale=Math.max(.2,Math.min(180,camera.scale*factor));schedule();}
   function view(which){const angles={iso:[.75,.62],front:[0,0],side:[Math.PI/2,0],top:[0,Math.PI/2-0.00001]};[camera.yaw,camera.pitch]=angles[which]||angles.iso;schedule();}
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;onError('3D graphics paused. Reload the page to restore the renderer.');});
   return {setScene,setReferenceLines,setAnimatedFrame,fit,pick,orbit,pan,zoom,view,schedule,mode:'webgl'};
 }
 window.TechnicRenderer={makeRenderer};
})();


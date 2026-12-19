/* Lightweight, dependency-free WebGL renderer for nominal parts. */
(() => {
 'use strict';
 const M=window.TechnicEditorModel,P=window.TechnicParts;
 const {add,sub,mul,dot,cross,norm}=M;

 // Orthographic software renderer for environments without hardware WebGL.
 // Faces are depth-sorted; intersections may show painter-order artefacts.
 function makeSoftwareRenderer(canvas,onError){
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('3D graphics unavailable. Position controls are still usable.');
   const cache=new Map(),camera={yaw:.75,pitch:.62,center:[0,0,0],scale:40};
   let current=[],selected=null,colourFor=()=>[.49,.58,.64],sceneBounds=M.bounds([]),frame=0,faces=[],dimensions=null;
   function basis(){
     const {yaw,pitch}=camera,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,-Math.sin(yaw)];
     return {forward,right,up:cross(forward,right)};
   }
   function getMesh(id){if(!cache.has(id))cache.set(id,M.mesh(P.byId[id],16));return cache.get(id);}
   function render(){
     const r=canvas.getBoundingClientRect(),w=r.width,h=r.height;if(w<1||h<1)return;
     dimensions={w,h};const dpr=Math.min(2,window.devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
     if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
     ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#132023';ctx.fillRect(0,0,w,h);
     const b=basis(),scale=camera.scale,light=norm(add(add(b.forward,mul(b.up,.8)),mul(b.right,-.5)));
     const project=p=>{const v=sub(p,camera.center);return [w/2+dot(v,b.right)*scale,h/2-dot(v,b.up)*scale,dot(v,b.forward)];};
     const range=Math.max(10,Math.min(1000,Math.ceil(Math.max(...sceneBounds.size)*.8))),step=range>100?10:range>35?5:1;
     const cx=Math.round(sceneBounds.center[0]/step)*step,cz=Math.round(sceneBounds.center[2]/step)*step,y=sceneBounds.floor-.035;
     function line(a,b,colour){const p=project(a),q=project(b);ctx.strokeStyle=colour;ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();}
     for(let n=-Math.ceil(range/step);n<=Math.ceil(range/step);n++){const t=n*step;line([cx+t,y,cz-range],[cx+t,y,cz+range],'#294247');line([cx-range,y,cz+t],[cx+range,y,cz+t],'#294247');}
     line([cx-range,y,cz],[cx+range,y,cz],'#a64a3b');line([cx,y,cz-range],[cx,y,cz+range],'#407bc3');
     faces=[];
     for(const p of current){
       const mesh=getMesh(p.part),ax=p.along,az=p.axis,ay=cross(az,ax),origin=project(p.position),base=colourFor(p);
       const rx=ax.map((_,i)=>dot([ax,ay,az][i],b.right)*scale),ry=ax.map((_,i)=>-dot([ax,ay,az][i],b.up)*scale),rz=ax.map((_,i)=>dot([ax,ay,az][i],b.forward));
       const lf=[dot(ax,light),dot(ay,light),dot(az,light)];
       const v=mesh.positions,ns=mesh.normals;
       for(let i=0;i<v.length;i+=9){
         const nx=ns[i],ny=ns[i+1],nz=ns[i+2];if(nx*rz[0]+ny*rz[1]+nz*rz[2]<-.00001)continue;
         const points=[];
         for(let j=i;j<i+9;j+=3){const x=v[j],y=v[j+1],z=v[j+2];points.push([origin[0]+x*rx[0]+y*rx[1]+z*rx[2],origin[1]+x*ry[0]+y*ry[1]+z*ry[2],origin[2]+x*rz[0]+y*rz[1]+z*rz[2]]);}
         if(points.every(q=>q[0]<-1)||points.every(q=>q[0]>w+1)||points.every(q=>q[1]<-1)||points.every(q=>q[1]>h+1))continue;
         const shade=.62+.38*Math.max(0,nx*lf[0]+ny*lf[1]+nz*lf[2]);
         const color=base.map((v,j)=>Math.round(255*(p.id===selected?(v*shade*.73+[.46,.98,.82][j]*.27):v*shade)));
         faces.push({points,depth:(points[0][2]+points[1][2]+points[2][2])/3,id:p.id,color:'rgb('+color.join(',')+')'});
       }
     }
     faces.sort((a,b)=>a.depth-b.depth);
     ctx.lineWidth=.35;
     for(const face of faces){const [a,b,c]=face.points;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fillStyle=face.color;ctx.fill();ctx.strokeStyle=face.color;ctx.stroke();}
   }
   function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});}
   function setScene(p,id,getColour){current=p;selected=id;colourFor=getColour;sceneBounds=M.bounds(p);schedule();}
   function fit(){const r=canvas.getBoundingClientRect(),span=Math.max(5,Math.hypot(...sceneBounds.size));camera.center=sceneBounds.center.slice();camera.scale=Math.max(.2,Math.min(105,Math.min(r.width||320,r.height||380)*.78/span));schedule();}
   function orbit(dx,dy){camera.yaw-=dx*.009;camera.pitch=Math.max(-1.54,Math.min(1.54,camera.pitch+dy*.009));schedule();}
   function pan(dx,dy){const b=basis();camera.center=add(camera.center,add(mul(b.right,-dx/camera.scale),mul(b.up,dy/camera.scale)));schedule();}
   function zoom(f){camera.scale=Math.max(.2,Math.min(180,camera.scale*f));schedule();}
   function view(which){const angles={iso:[.75,.62],front:[0,0],side:[Math.PI/2,0],top:[0,Math.PI/2-0.00001]};[camera.yaw,camera.pitch]=angles[which]||angles.iso;schedule();}
   function pick(x,y){
     render();const r=canvas.getBoundingClientRect(),pt=[x-r.left,y-r.top];
     const side=(p,a,b)=>(p[0]-b[0])*(a[1]-b[1])-(a[0]-b[0])*(p[1]-b[1]);
     for(let i=faces.length-1;i>=0;i--){const f=faces[i],[a,b,c]=f.points;if(Math.abs(side(a,b,c))<.00001)continue;
       const signs=[side(pt,a,b),side(pt,b,c),side(pt,c,a)];if(signs.every(v=>v>=0)||signs.every(v=>v<=0))return f.id;}
     return null;
   }
   return {setScene,fit,pick,orbit,pan,zoom,view,schedule,mode:'software'};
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
   function getMesh(id){
     if(!buffers.has(id)){const mesh=M.mesh(P.byId[id]);buffers.set(id,{p:buffer(mesh.positions),n:buffer(mesh.normals),count:mesh.positions.length/3});}
     return buffers.get(id);
   }
   function bind(buf){
     gl.bindBuffer(gl.ARRAY_BUFFER,buf.p);gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,0,0);
     if(buf.n){gl.bindBuffer(gl.ARRAY_BUFFER,buf.n);gl.enableVertexAttribArray(an);gl.vertexAttribPointer(an,3,gl.FLOAT,false,0,0);}
     else{gl.disableVertexAttribArray(an);gl.vertexAttrib3f(an,0,1,0);}
   }
   const camera={yaw:.75,pitch:.62,center:[0,0,0],scale:40};
   let current=[],selected=null,colourFor=()=>[.49,.58,.64],sceneBounds=M.bounds([]),gridBuffer=gl.createBuffer();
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
       const m=getMesh(p.part);bind(m);transform(p.position,p.along,p.axis);
       const colour=pick?[(i+1&255)/255,((i+1)>>8&255)/255,0]:colourFor(p);
       vec('colour',colour);float('flat',pick?1:0);float('selected',!pick&&p.id===selected?1:0);gl.drawArrays(gl.TRIANGLES,0,m.count);
     });
   }
   function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});}
   function setScene(placements,id,getColour){current=placements;selected=id;colourFor=getColour;sceneBounds=M.bounds(placements);schedule();}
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
   return {setScene,fit,pick,orbit,pan,zoom,view,schedule,mode:'webgl'};
 }
 window.TechnicRenderer={makeRenderer};
})();

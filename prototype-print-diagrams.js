/* Static printable raster diagrams of the original nominal editor meshes.
 * Two opposed orthographic views share a fixed scale over all steps. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./parts'):root.TechnicParts);
 if(local)module.exports=api;else root.TechnicPrototypePrintDiagrams=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,P){
 'use strict';
 const {cross,dot,norm}=M,W=720,H=260,HALF=W/2;
 const views=[[.65,.59,.65],[-.65,.59,-.65]].map(v=>{
   const forward=norm(v),right=norm([forward[2],0,-forward[0]]),up=cross(forward,right);
   return {forward,right,up,light:norm(forward.map((n,i)=>n+.8*up[i]-.25*right[i]))};
 });
 function prepare(pack){
   if(pack.sequence.status!=='provisional-nominal-sequence')throw Error('No provisional sequence to illustrate.');
   const raw=M.validate(pack.reference.placements),map=new Map(raw.map(p=>[p.id,p])),cache=new Map();
   if(pack.sequence.steps.length!==raw.length||new Set(pack.sequence.steps.map(s=>s.placementId)).size!==raw.length)throw Error('Invalid sequence for diagrams.');
   const model=pack.sequence.steps.map(s=>{
     const p=map.get(s.placementId);if(!p)throw Error('Unknown step placement.');
     if(!cache.has(p.part))cache.set(p.part,M.mesh(P.byId[p.part],12));
     const mesh=cache.get(p.part),x=p.along,z=p.axis,y=cross(z,x),world=(v,pos)=>[0,1,2].map(i=>(pos?p.position[i]:0)+v[0]*x[i]+v[1]*y[i]+v[2]*z[i]),triangles=[];
     for(let j=0;j<mesh.positions.length;j+=9){
       const pts=[0,3,6].map(k=>world(mesh.positions.subarray(j+k,j+k+3),true)),normal=world(mesh.normals.subarray(j,j+3),false);
       triangles.push({pts,normal});
     }
     return triangles;
   });
   const projected=views.map(b=>{
     let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
     const triangles=model.map(group=>group.map(t=>{
       const pts=t.pts.map(p=>[dot(p,b.right),dot(p,b.up),dot(p,b.forward)]);
       for(const p of pts){loX=Math.min(loX,p[0]);hiX=Math.max(hiX,p[0]);loY=Math.min(loY,p[1]);hiY=Math.max(hiY,p[1]);}
       return {pts,visible:dot(t.normal,b.forward)>=-1e-7,shade:.65+.35*Math.max(0,dot(t.normal,b.light))};
     }));
     return {triangles,loX,hiX,loY,hiY};
   });
   const scale=Math.min(...projected.flatMap(v=>[(HALF-44)/Math.max(.001,v.hiX-v.loX),(H-44)/Math.max(.001,v.hiY-v.loY)]));
   const geometry=projected.map((v,i)=>v.triangles.map(group=>group.filter(t=>t.visible).map(t=>({shade:t.shade,pts:t.pts.map(p=>[i*HALF+HALF/2+(p[0]-(v.loX+v.hiX)/2)*scale,H/2-(p[1]-(v.loY+v.hiY)/2)*scale,p[2]])}))));
   function raster(number){
     if(!Number.isInteger(number)||number<1||number>model.length)throw Error('Step out of range.');
     const rgba=new Uint8ClampedArray(W*H*4).fill(255),depth=new Float32Array(W*H).fill(-Infinity);
     for(let j=0;j<H;j++){const k=(j*W+HALF)*4;rgba[k]=rgba[k+1]=rgba[k+2]=217;}
     for(let v=0;v<2;v++)for(let p=0;p<number;p++){
       const base=p===number-1?[236,130,42]:[140,156,171];
       for(const t of geometry[v][p]){
         const [a,b,c]=t.pts,area=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(area)<1e-7)continue;
         const x0=Math.max(v*HALF+1,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min((v+1)*HALF-2,Math.ceil(Math.max(a[0],b[0],c[0]))),
           y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1]))),
           colour=base.map(x=>Math.round(x*t.shade)),dx=(b[1]-c[1])/area,dy=(c[1]-a[1])/area;
         if(x0>x1||y0>y1)continue;
         for(let y=y0;y<=y1;y++){
           let wa=((b[1]-c[1])*(x0+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/area,
             wb=((c[1]-a[1])*(x0+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/area;
           for(let x=x0;x<=x1;x++,wa+=dx,wb+=dy){const wc=1-wa-wb;if(wa<-.000001||wb<-.000001||wc<-.000001)continue;
             const z=wa*a[2]+wb*b[2]+wc*c[2],i=y*W+x;if(z<=depth[i])continue;depth[i]=z;
             const j=i*4;rgba[j]=colour[0];rgba[j+1]=colour[1];rgba[j+2]=colour[2];
           }
         }
       }
     }
     return {width:W,height:H,rgba};
   }
   return Object.freeze({width:W,height:H,raster});
 }
 function paint(canvas,rendered){
   canvas.width=rendered.width;canvas.height=rendered.height;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas image export is unavailable.');
   const im=ctx.createImageData(rendered.width,rendered.height);im.data.set(rendered.rgba);ctx.putImageData(im,0,0);return canvas;
 }
 return Object.freeze({prepare,paint});
});

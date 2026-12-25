/* Fixed target camera triangle coverage shared by browser and isolated CAD.
 * Geometry is never scaled or fitted per candidate. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation);
 if(local)module.exports=api;else root.TechnicCADFixedProjection=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N){
 'use strict';
 const {WIDTH:W0,HEIGHT:H0}=N,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function project(mesh,f,surface=null,resolution=1){
 if(![1,2].includes(resolution))throw Error('Invalid projection resolution.');
 const W=W0*resolution,H=H0*resolution;
 if(resolution!==1&&!surface)throw Error('Higher resolution is illustration-only.');
 if(surface&&(surface.depth?.length!==W*H||surface.data?.length!==W*H*4))throw Error('Invalid shaded projection dimensions.');
 if(surface?.owner&&(!(surface.owner instanceof Int32Array)||surface.owner.length!==W*H||!Number.isInteger(surface.ownerId)||surface.ownerId<0||surface.ambiguous&&(!(surface.ambiguous instanceof Uint8Array)||surface.ambiguous.length!==W*H)))throw Error('Invalid visible part owner buffer.');
 const mask=new Uint8Array(W*H),points=mesh.vertices.map(a=>[(f.ox+dot(a,f.u)*f.scale)*resolution,(f.oy-dot(a,f.v)*f.scale)*resolution,surface?dot(a,f.n):0]),ids=mesh.triangles;
 let clipped=false;
 for(let i=0;i<ids.length;i+=3){
  const a=points[ids[i]],b=points[ids[i+1]],c=points[ids[i+2]];if([a,b,c].some(p=>p[0]<0||p[0]>W||p[1]<0||p[1]>H))clipped=true;
  const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx;if(Math.abs(det)<1e-8)continue;
  let lit=null;
  if(surface){
    // Two-sided LDraw triangles: orient the face normal toward the camera.
    const q=mesh.vertices[ids[i]],r=mesh.vertices[ids[i+1]],p=mesh.vertices[ids[i+2]],d=r.map((v,j)=>v-q[j]),e=p.map((v,j)=>v-q[j]),n=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],length=Math.hypot(...n),sign=dot(n,f.n)<0?-1:1;
    const shade=.38+.62*Math.max(0,sign*(dot(n,f.n)*.8+dot(n,f.v)*.48-dot(n,f.u)*.36)/length);
    lit=surface.colour.map(v=>Math.round(v*shade));
  }
  const loX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),hiX=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),loY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),hiY=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const dx=x+.5-a[0],dy=y+.5-a[1],s=(dx*by-dy*bx)/det,t=(ax*dy-ay*dx)/det;if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7){
    const j=y*W+x;mask[j]=1;
    if(surface){
      const z=a[2]+s*(b[2]-a[2])+t*(c[2]-a[2]);
      if(surface.owner&&surface.ambiguous){const sameDepth=Math.abs(z-surface.depth[j])<=1e-6,other=surface.owner[j]>=0&&surface.owner[j]!==surface.ownerId;if(sameDepth&&other)surface.ambiguous[j]=1;else if(z>surface.depth[j]&&!sameDepth)surface.ambiguous[j]=0;}
      if(z>surface.depth[j]){surface.depth[j]=z;if(surface.owner)surface.owner[j]=surface.ownerId;const k=j*4;surface.data[k]=lit[0];surface.data[k+1]=lit[1];surface.data[k+2]=lit[2];surface.data[k+3]=255;}
    }
  }}
 }
 return {mask,clipped};
}
 return Object.freeze({project});
});

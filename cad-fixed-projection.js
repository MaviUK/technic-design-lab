/* Fixed target camera triangle coverage shared by browser and isolated CAD.
 * Geometry is never scaled or fitted per candidate. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation);
 if(local)module.exports=api;else root.TechnicCADFixedProjection=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N){
 'use strict';
 const {WIDTH:W,HEIGHT:H}=N,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function project(mesh,f){
 const mask=new Uint8Array(W*H),points=mesh.vertices.map(a=>[f.ox+dot(a,f.u)*f.scale,f.oy-dot(a,f.v)*f.scale]),ids=mesh.triangles;
 let clipped=false;
 for(let i=0;i<ids.length;i+=3){
  const a=points[ids[i]],b=points[ids[i+1]],c=points[ids[i+2]];if([a,b,c].some(p=>p[0]<0||p[0]>W||p[1]<0||p[1]>H))clipped=true;
  const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx;if(Math.abs(det)<1e-8)continue;
  const loX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),hiX=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),loY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),hiY=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const dx=x+.5-a[0],dy=y+.5-a[1],s=(dx*by-dy*bx)/det,t=(ax*dy-ay*dx)/det;if(s>=-1e-7&&t>=-1e-7&&s+t<=1+1e-7)mask[y*W+x]=1;}
 }
 return {mask,clipped};
}
 return Object.freeze({project});
});

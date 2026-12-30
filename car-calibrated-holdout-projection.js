/* Fixed, calibrated synthetic source cameras. No candidate-dependent scale,
 * crop, pose, translation, silhouette fit or reference-image alignment. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?[].map(n=>require('./'+n)):[]));if(local)module.exports=api;else root.TechnicCalibratedHoldoutProjection=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
function create(camera,width,height,{ownerIds=false,seed=null}={}){
 const c=camera,A=(x)=>{if(!x)throw Error('Invalid fixed synthetic camera');};
 A(Number.isInteger(width)&&Number.isInteger(height)&&width>=40&&width<=900&&height>=30&&height<=900&&finite3(c.forward)&&finite3(c.right)&&finite3(c.vertical)&&finite3(c.centre)&&Number.isFinite(c.scale)&&c.scale>0&&['orthographic','pinhole'].includes(c.projection));
 for(const v of [c.forward,c.right,c.vertical])A(Math.abs(dot(v,v)-1)<1e-7);
 A(Math.abs(dot(c.forward,c.right))<1e-7&&Math.abs(dot(c.forward,c.vertical))<1e-7&&Math.abs(dot(c.right,c.vertical))<1e-7);
 A(c.projection==='pinhole'?Number.isFinite(c.distance)&&c.distance>0:c.distance===null);
 const size=width*height,RoleArray=ownerIds?Uint16Array:Uint8Array,maxRole=ownerIds?65534:254,mask=new Uint8Array(size),depth=new Float64Array(size).fill(-Infinity),roles=new RoleArray(size),ambiguous=new Uint8Array(size);let clipped=false,rejectedTriangles=0,triangles=0;
 if(seed){A(ownerIds&&seed.mask instanceof Uint8Array&&seed.depth instanceof Float64Array&&seed.roles instanceof Uint16Array&&seed.ambiguous instanceof Uint8Array&&[seed.mask,seed.depth,seed.roles,seed.ambiguous].every(a=>a.length===size)&&typeof seed.clipped==='boolean');mask.set(seed.mask);depth.set(seed.depth);roles.set(seed.roles);ambiguous.set(seed.ambiguous);clipped=seed.clipped;triangles=seed.triangles;rejectedTriangles=seed.rejectedTriangles;}
 function point(v){if(!finite3(v))throw Error('Invalid source vertex');const a=v.map((x,i)=>x-c.centre[i]),d=dot(a,c.forward),den=c.projection==='pinhole'?c.distance-d:1;if(den<=.0001)throw Error('Source geometry crosses the fixed pinhole camera');const k=c.projection==='pinhole'?c.distance/den:1;return [width/2+dot(a,c.right)*c.scale*k,height/2-dot(a,c.vertical)*c.scale*k,d];}
 function draw(mesh,transform,role=1){
  if(!Number.isInteger(role)||role<1||role>maxRole||!mesh?.triangles||mesh.triangles.length%3||!Array.isArray(mesh.vertices)||typeof transform!=='function')throw Error('Invalid fixed source mesh or role');
  const pts=mesh.vertices.map(v=>point(transform(v))),ids=mesh.triangles;
  for(let i=0;i<ids.length;i+=3){
   const a=pts[ids[i]],b=pts[ids[i+1]],d=pts[ids[i+2]];if(!a||!b||!d)throw Error('Invalid source triangle index');triangles++;
   if([a,b,d].some(p=>p[0]<0||p[0]>width||p[1]<0||p[1]>height))clipped=true;
   const area=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);if(Math.abs(area)<1e-9){rejectedTriangles++;continue;}
   const loX=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),hiX=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],d[0]))),loY=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),hiY=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],d[1])));
   for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
    const px=x+.5,py=y+.5,u=((b[1]-d[1])*(px-d[0])+(d[0]-b[0])*(py-d[1]))/area,v=((d[1]-a[1])*(px-d[0])+(a[0]-d[0])*(py-d[1]))/area,w=1-u-v;if(Math.min(u,v,w)<-1e-8)continue;
    const z=c.projection==='pinhole'?c.distance-1/(u/(c.distance-a[2])+v/(c.distance-b[2])+w/(c.distance-d[2])):u*a[2]+v*b[2]+w*d[2],j=y*width+x;mask[j]=1;
    if(z>depth[j]+1e-10){depth[j]=z;roles[j]=role;ambiguous[j]=0;}else if(Math.abs(z-depth[j])<=1e-10&&roles[j]!==role)ambiguous[j]=1;
   }
  }
 }
 return {draw,point,result:()=>({mask,roles,ambiguous,clipped,triangles,rejectedTriangles,...(ownerIds?{depth}:{})})};
}
function compare(reference,result){const a=reference.mask,b=result.mask;if(!a||!b||a.length!==b.length)throw Error('Fixed camera masks differ');let hit=0,target=0,model=0;for(let i=0;i<a.length;i++){hit+=a[i]&&b[i]?1:0;target+=a[i]?1:0;model+=b[i]?1:0;}if(!target)throw Error('Missing fixed reference foreground');const union=target+model-hit;return {target,model,hit,missed:target-hit,extra:model-hit,iouPercent:100*hit/union,clipped:result.clipped};}
return Object.freeze({create,compare});

});

/* Research-only estimated visual hull from four actual registered foreground masks.
 * No calibrated/held-out photograph enters the objective. Visual hulls can overfill
 * hidden concavities; fixed half-stud voxels and fixed diagonal frames are advisory
 * geometry constraints, never measured diagonal evidence or physical certification. */
'use strict';
const N=require('./car-nine-view-evaluation'),R=require('./cad-native-raster'),P=require('./cad-fixed-projection');
const W=N.WIDTH,H=N.HEIGHT,S=W*H,dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),scope='Estimated source intersection only: half-stud conservative visual hull, twelve fixed oblique projections, no actual diagonal camera evidence.';
function create(target,prepared,meshes,ground=0){
 const ids=['front','left','rear','overhead'],src=ids.map(id=>{
  const i=prepared.frames.findIndex(f=>f.pose.id===id),f=prepared.frames[i],r=prepared.foregroundRegistered?.[i];
  if(!f||prepared.refs[i]?.basis!=='uploaded-photo'||!r||r.clipped||r.mask.length!==S||!r.mask.some(Boolean))throw Error('Four exact registered uploaded foregrounds required.');
  return {f,mask:Uint8Array.from(r.mask)};
 });
 const d=target.dimensions,lo=[0,0,-d.widthStuds/2],hi=[d.lengthStuds,d.heightStuds,d.widthStuds/2],n=hi.map((v,i)=>Math.ceil(2*(v-lo[i]))),size=n.reduce((a,b)=>a*b,1);
 if(n.some(x=>!Number.isInteger(x)||x<1)||!Number.isSafeInteger(size)||size>1000000)throw Error('Estimated hull geometry out of bounds.');
 const at=(x,y,z)=>(x*n[1]+y)*n[2]+z,within=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<n[0]&&y<n[1]&&z<n[2],grid=new Uint8Array(size),bounds=(a,i)=>[lo[i]+a/2,Math.min(hi[i],lo[i]+(a+1)/2)];
 const corners=(low,high)=>[low[0],high[0]].flatMap(x=>[low[1],high[1]].flatMap(y=>[low[2],high[2]].map(z=>[x,y,z])));
 function footprint(l,h,{f,mask}){
  const c=corners(l,h),xs=c.map(p=>f.ox+dot(p,f.u)*f.scale),ys=c.map(p=>f.oy-dot(p,f.v)*f.scale);
  const x0=Math.max(0,Math.floor(Math.min(...xs))),x1=Math.min(W-1,Math.floor(Math.max(...xs))),y0=Math.max(0,Math.floor(Math.min(...ys))),y1=Math.min(H-1,Math.floor(Math.max(...ys)));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(mask[y*W+x])return true;return false;
 }
 let occupied=0;for(let x=0;x<n[0];x++)for(let y=0;y<n[1];y++)for(let z=0;z<n[2];z++){
  const b=[bounds(x,0),bounds(y,1),bounds(z,2)],l=b.map(v=>v[0]),h=b.map(v=>v[1]);
  if(src.every(s=>footprint(l,h,s))){grid[at(x,y,z)]=1;occupied++;}
 }
 if(!occupied)throw Error('No intersection of uploaded foregrounds.');
 const vertices=[],triangles=[];
 function face(l,h,axis,side){
  const others=[0,1,2].filter(i=>i!==axis),base=vertices.length;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){let p=l.slice();p[axis]=side?h[axis]:l[axis];p[others[0]]=a?h[others[0]]:l[others[0]];p[others[1]]=b?h[others[1]]:l[others[1]];vertices.push(p);}
  triangles.push(base,base+1,base+2,base,base+2,base+3);
 }
 for(let x=0;x<n[0];x++)for(let y=0;y<n[1];y++)for(let z=0;z<n[2];z++)if(grid[at(x,y,z)]){
  const a=[x,y,z],b=a.map((v,i)=>bounds(v,i)),l=b.map(v=>v[0]),h=b.map(v=>v[1]);
  for(let axis=0;axis<3;axis++)for(const side of [0,1]){const q=a.slice();q[axis]+=side?1:-1;if(!within(...q)||!grid[at(...q)])face(l,h,axis,side);}
 }
 const hull={vertices,triangles:Uint32Array.from(triangles)},extent=corners(lo,hi),frames=[];
 for(const pose of N.poses.filter(p=>p.oblique))for(const [yaw,pitch] of [[30,8],[45,15],[60,23]]){
  const cam=N.camera(target,pose,yaw,pitch),xs=extent.map(p=>dot(p,cam.u)),ys=extent.map(p=>dot(p,cam.v)),l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys),scale=Math.min((W-20)/(r-l),(H-20)/(t-b));
  frames.push({...cam,pose,scale,ox:W/2-(l+r)*scale/2,oy:H/2+(b+t)*scale/2,id:pose.id+'-'+yaw+'-'+pitch});
 }
 const refs=frames.map(f=>{const r=P.project(hull,f);if(r.clipped||!r.mask.some(Boolean))throw Error('Estimated visual hull clips.');return r.mask;});
 const native=R.createRasters({frames},meshes,ground),cache=new WeakMap();
 function scoreMasks(views){return views.map((v,i)=>{let ref=0,model=0,overlap=0;for(let j=0;j<S;j++){ref+=refs[i][j];model+=v.mask[j];overlap+=refs[i][j]&v.mask[j];}return {id:frames[i].id,ref,model,overlap,union:ref+model-overlap,clipped:v.clipped,iou:100*overlap/(ref+model-overlap)};});}
 function capture(l){const raw=JSON.stringify(l.placements);let old=cache.get(l.placements);if(old?.raw===raw)return old;const views=native.raster(l.placements);old={raw,views,scores:scoreMasks(views)};cache.set(l.placements,old);return old;}
 function comparison(a,b){const rows=a.map((x,i)=>{const y=b[i],eligible=!x.clipped&&!y.clipped&&x.overlap*y.union<=y.overlap*x.union;return {id:x.id,before:x.iou,after:y.iou,eligible};});return {eligible:rows.every(r=>r.eligible),gain:rows.reduce((s,r)=>s+r.after-r.before,0)/rows.length,views:rows,estimatedOnly:true,heldOutUsedForSelection:false,scope,occupiedVoxels:occupied};}
 return {compare:(a,b)=>comparison(capture(a).scores,capture(b).scores),rankAdditions:(a,add)=>{const x=capture(a);return comparison(x.scores,scoreMasks(R.union(x.views,native.raster(add))));},stats:()=>({occupiedVoxels:occupied,frames:frames.length,surfaceFaces:triangles.length/6,...native.stats()})};
}
module.exports={create,scope};

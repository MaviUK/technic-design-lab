// Synthetic geometry for deterministic offline tests only, never physical evidence.
const P=require('./parts');
function boxFaces(min,max){
 const [x,y,z]=min,[X,Y,Z]=max,v=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],faces=[];
 for(const [a,b,c,d] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const t of [[a,b,c],[a,c,d]])faces.push(...t.flatMap(i=>v[i]),0,0,0);
 return faces;
}
function stationaryFixture(id){
 const p=P.byId[id];if(!p)throw Error('Fixture missing '+id);
 let min,max,centers=[],point;
 if(p.kind==='technic-brick'){
   min=[-20,-4,-10];max=[20,24,10];centers=id==='32000'?[-10,10]:[0];point=(c,t,z)=>[c+6*Math.cos(t),10+6*Math.sin(t),z];
 }else if(p.kind==='beam'){
   const h=p.holes;min=[-9,-10,-10*(h-1)-9];max=[9,10,10*(h-1)+9];centers=Array.from({length:h},(_,i)=>20*i-10*(h-1));point=(c,t,z)=>[6*Math.cos(t),z,c+6*Math.sin(t)];
 }else if(p.kind==='plate'){
   const dims={'3034':[8,2],'3832':[10,2],'2445':[12,2],'4282':[16,2],'3666':[6,1],'4477':[10,1]},[l,w]=dims[id];
   min=[-10*l,-4,-10*w];max=[10*l,8,10*w];
 }else throw Error('Fixture missing '+id);
 const faces=boxFaces(min,max);
 for(const c of centers)for(let i=0;i<16;i++){
   const t=i*Math.PI/8,u=(i+1)*Math.PI/8,a=point(c,t,-10),b=point(c,u,-10),d=point(c,t,10),e=point(c,u,10);
   faces.push(...a,...b,...e,0,0,0,...a,...e,...d,0,0,0);
 }
 return {faces:new Float32Array(faces)};
}
function crossProfile(){
 const quadrant=[[.3,0],[.25,.1],[.1,.1],[.1,.25]];
 return Array.from({length:4},(_,k)=>quadrant.map(([x,y])=>[x*Math.cos(k*Math.PI/2)-y*Math.sin(k*Math.PI/2),x*Math.sin(k*Math.PI/2)+y*Math.cos(k*Math.PI/2)])).flat();
}
function crossAxleFixture(){
 const cross=crossProfile(),faces=[];
 for(let i=0;i<cross.length;i++){const a=cross[i],b=cross[(i+1)%cross.length],v=(z,p)=>[z,...p.map(x=>x*20)];faces.push(...v(-119.5,a),...v(119.5,a),...v(119.5,b),0,0,0,...v(-119.5,a),...v(119.5,b),...v(-119.5,b),0,0,0);}
 return {faces:new Float32Array(faces)};
}
module.exports={boxFaces,stationaryFixture,crossProfile,crossAxleFixture};

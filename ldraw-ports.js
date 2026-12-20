/* Conservative, source-derived Technic hole hints from LDraw type-1 primitives.
 * Not a connector certification, collision mesh, or engineering fit model.
 * A complete, named primitive reference is required; no silhouette guessing.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.LDrawPorts=api;
})(typeof globalThis==='undefined'?this:globalThis,function(){
 'use strict';
 const complete=new Map([
   ['connhole.dat','round'],['beamhole.dat','round'],['peghole.dat','round'],
   ['axlehole.dat','cross'],['axl2hole.dat','cross'],
   ['axl3hole.dat','cross'],['axl4hole.dat','cross']
 ]);
 const identity=[1,0,0,0,1,0,0,0,1];
 const mul=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[3]*p[0]+m[4]*p[1]+m[5]*p[2],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]];
 const add=(a,b)=>a.map((v,i)=>v+b[i]);
 const compose=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>a[3*i]*b[j]+a[3*i+1]*b[j+3]+a[3*i+2]*b[j+6]));
 const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
 const magnitude=a=>Math.hypot(...a);
 const round=n=>{const value=Math.round(n*100000)/100000;return value===0?0:value;};
 function resolve(bundle,parent,name){
   const normalized=name.replace(/\\/g,'/').toLowerCase();
   if(normalized.startsWith('/')||normalized.split('/').includes('..'))throw Error('Invalid LDraw subfile');
   const relative=parent.slice(0,parent.lastIndexOf('/')+1)+normalized;
   const match=[relative,'parts/'+normalized,'p/'+normalized].find(file=>Object.hasOwn(bundle.files,file));
   if(!match)throw Error('Missing LDraw subfile: '+normalized);
   return match;
 }
 function marker(matrix,translation,model,path){
   const primitive=/^p\/(?:8\/|48\/)?([^/]+\.dat)$/.exec(path);
   const type=primitive&&complete.get(primitive[1]);
   if(!type)return null;
   const axisY=[matrix[1],matrix[4],matrix[7]];
   const axisX=[matrix[0],matrix[3],matrix[6]],axisZ=[matrix[2],matrix[5],matrix[8]];
   const len=magnitude(axisY);
   // The reference specifies beam holes and axle holes in the primitive's Y direction.
   // Exclude skewed, stretched or non-orthogonal rings rather than fabricate an anchor.
   if(len<.2||len>80||Math.abs(magnitude(axisX)-1)>.015||Math.abs(magnitude(axisZ)-1)>.015||
      Math.abs(dot(axisX,axisZ))>.015||Math.abs(dot(axisX,axisY))>.015||Math.abs(dot(axisZ,axisY))>.015)return null;
   const transformed=[axisY[0]/len,-axisY[1]/len,axisY[2]/len],at=transformed.map(Math.abs),index=at.indexOf(Math.max(...at));
   if(at[index]<.999||at.some((v,i)=>i!==index&&v>.025))return null;
   const axis=[0,0,0];axis[index]=Math.sign(transformed[index]);
   const localCenter=[(translation[0]-model.center[0])/20,
     -(translation[1]-model.center[1])/20,
     (translation[2]-model.center[2])/20].map(round);
   if(localCenter.some(n=>!Number.isFinite(n)||Math.abs(n)>1000))return null;
   return {type,localCenter,localAxis:axis,sourcePrimitive:primitive[1],status:'candidate'};
 }
 function extractCandidatePorts(bundle,model){
   if(typeof bundle?.root!=='string'||!bundle.files||!Object.hasOwn(bundle.files,bundle.root)||
      !Array.isArray(model?.center)||model.center.length!==3||!model.center.every(Number.isFinite))return [];
   const markers=[],active=new Set();let refs=0;
   function walk(path,m,t,depth){
     if(depth>36||active.has(path)||++refs>120000)throw Error('LDraw reference limit exceeded');
     active.add(path);
     for(const line of bundle.files[path].split(/\r?\n/)){
       const bits=line.trim().split(/\s+/);
       if(bits[0]!=='1'||bits.length<15)continue;
       const nums=bits.slice(2,14).map(Number);
       if(nums.length!==12||!nums.every(Number.isFinite))continue;
       const child=resolve(bundle,path,bits.slice(14).join(' '));
       const combined=compose(m,nums.slice(3));
       const translation=add(mul(m,nums.slice(0,3)),t);
       const hint=marker(combined,translation,model,child);
       if(hint)markers.push(hint);
       else walk(child,combined,translation,depth+1);
     }
     active.delete(path);
   }
   try{walk(bundle.root,identity,[0,0,0],0);}catch{return [];}
   // Conflicting cross and round classifications at the same centre are ambiguous.
   const groups=new Map();
   for(const p of markers){
     const key=p.localCenter.join(',')+'|'+p.localAxis.map(Math.abs).join(',');
     const list=groups.get(key)||[];
     list.push(p);groups.set(key,list);
   }
   const ports=[];
   for(const items of groups.values()){
     if(new Set(items.map(item=>item.type)).size!==1)continue;
     const p=items[0];
     ports.push(p);
   }
   if(ports.length>128)return [];
   return ports.sort((a,b)=>a.localCenter[0]-b.localCenter[0]||
     a.localCenter[1]-b.localCenter[1]||a.localCenter[2]-b.localCenter[2]||a.type.localeCompare(b.type));
 }
 return Object.freeze({extractCandidatePorts});
});
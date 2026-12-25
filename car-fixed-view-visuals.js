/* Compact private fixed-view masks; exact lossless bit packing and raw
 * registered-reference overlay. No synthetic color render or camera fitting. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation);
 if(local)module.exports=api;else root.TechnicFixedViewVisuals=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N){
 'use strict';
 const W=N.WIDTH,H=N.HEIGHT,SIZE=W*H,BYTES=Math.ceil(SIZE/8),schema='technic-fixed-view-visuals-v1';
 const encode=a=>typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));
 function decode(value,size){
   if(typeof value!=='string'||value.length!==Math.ceil(size/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('Invalid fixed-view mask encoding.');
   const b=typeof Buffer!=='undefined'?new Uint8Array(Buffer.from(value,'base64')):Uint8Array.from(atob(value),c=>c.charCodeAt(0));
   if(b.length!==size||encode(b)!==value)throw Error('Noncanonical fixed-view mask.');return b;
 }
 function packMask(mask){
   if(!(mask instanceof Uint8Array)||mask.length!==SIZE||mask.some(x=>x!==0&&x!==1))throw Error('Expected an exact binary fixed-view mask.');
   const bytes=new Uint8Array(BYTES);
   for(let i=0;i<SIZE;i++)if(mask[i])bytes[i>>3]|=1<<(i&7);
   return encode(bytes);
 }
 function unpackMask(bits){
   const bytes=decode(bits,BYTES),mask=new Uint8Array(SIZE);
   if(SIZE%8&&bytes[BYTES-1]>>(SIZE%8))throw Error('Unexpected fixed-view mask padding.');
   for(let i=0;i<SIZE;i++)mask[i]=(bytes[i>>3]>>(i&7))&1;
   return mask;
 }
 function packViews(frames,rasters){
   if(!Array.isArray(frames)||frames.length!==N.poses.length||!Array.isArray(rasters)||rasters.length!==frames.length)throw Error('Expected all nine fixed camera masks.');
   return frames.map((f,i)=>{
     const id=N.poses[i].id,r=rasters[i];if(f.pose?.id!==id||typeof r?.clipped!=='boolean')throw Error('Fixed view identity or clipping flag changed.');
     return {id,clipped:r.clipped,bits:packMask(r.mask)};
   });
 }
 function pack(frames,nominal,source=null){
   return {schema,nominal:packViews(frames,nominal),source:source?packViews(frames,source):null};
 }
 function rawReference(view){
   if(view.mask===null)return null;
   const m=decode(view.mask,SIZE);if(m.some(x=>x!==0&&x!==1))throw Error('Registered reference is not binary.');return m;
 }
 function modelOnly(mask){
   const data=new Uint8ClampedArray(SIZE*4);
   for(let i=0;i<SIZE;i++)data.set(mask[i]?[55,114,216,255]:[237,240,243,255],i*4);
   return {width:W,height:H,data};
 }
 function gallery(reference,visuals,basis){
   if(reference?.schema!=='technic-cad-reference-pack-v1'||visuals?.schema!==schema||!['source','nominal'].includes(basis)||!Array.isArray(reference.views)||reference.views.length!==N.poses.length||!Array.isArray(visuals[basis])||visuals[basis].length!==N.poses.length)throw Error('Fixed comparison evidence is unavailable.');
   return reference.views.map((ref,i)=>{
     const pose=N.poses[i],v=visuals[basis][i];if(ref.id!==pose.id||v?.id!==pose.id||typeof v.clipped!=='boolean')throw Error('Fixed camera evidence was reordered.');
     const model=unpackMask(v.bits),raw=rawReference(ref),target=raw?.some(Boolean)?raw:null,comparison=target&&!v.clipped?N.compare(target,model,ref.rect):null;
     return {id:pose.id,label:pose.label,clipped:v.clipped,referenceAvailable:!!target,sourceBasis:ref.basis,model:modelOnly(model),overlay:comparison?.overlay??null,metrics:comparison?.metrics??null,reason:v.clipped?'Candidate clipped by the fixed frame; comparison withheld.':!target?'No unclipped reviewed reference; model silhouette only.':null};
   });
 }
 return Object.freeze({packMask,unpackMask,packViews,pack,gallery,schema,width:W,height:H,bytes:BYTES});
});

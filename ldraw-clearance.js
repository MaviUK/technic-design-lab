/* Conservative visual clearance screening. Triangle bounding boxes, NOT exact
 * triangle/solid intersection, tolerances or proof of mechanical compatibility.
 */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LDrawClearance=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const EPS=1e-6;
 // Triangles are two-dimensional surfaces, so their AABBs can have zero thickness.
 // Inclusive slab intersection avoids missing planar triangles within solid envelopes.
 const overlap=(a,b)=>a.min.every((v,i)=>Math.min(a.max[i],b.max[i])>=Math.max(v,b.min[i])-EPS);
 const vec=(v,a,b,c)=>[
   a[0]*v[0]+b[0]*v[1]+c[0]*v[2],
   a[1]*v[0]+b[1]*v[1]+c[1]*v[2],
   a[2]*v[0]+b[2]*v[1]+c[2]*v[2]
 ];
 function screen(placements,{maxTriangles=12000,maxPairs=100}={}){
   if(!Array.isArray(placements)||placements.length>500)throw Error('Invalid assembly for clearance screen');
   const placed=placements.map(C.place),visual=placed.filter(p=>p.def.kind==='ldraw');
   if(!visual.length)return {status:'not-applicable',screenedPairs:0,potentialIntersections:[],skipped:0,
     note:'No LDraw visual meshes in this assembly.'};
   const other=placed.filter(p=>p.def.kind!=='ldraw');
   const suspects=[],skipped=[],pairs=new Set();let tested=0;
   const add=(a,b,reason)=>{const key=[a,b].sort().join('|');if(pairs.has(key))return;
     pairs.add(key);suspects.push({parts:key.split('|'),reason,status:'possible-overlap'});};
   for(const p of visual){
     const m=p.def.mesh?.positions;
     if(!(m instanceof Float32Array)||m.length%9||m.length>maxTriangles*9||m.some(v=>!Number.isFinite(v))){
       skipped.push(p.id);continue;
     }
     const axis=p.axis,along=p.along,across=[
       axis[1]*along[2]-axis[2]*along[1],
       axis[2]*along[0]-axis[0]*along[2],
       axis[0]*along[1]-axis[1]*along[0]
     ];
     const triangles=[];
     for(let i=0;i<m.length;i+=9){
       const pts=[0,3,6].map(j=>{
         const x=vec([m[i+j],m[i+j+1],m[i+j+2]],along,across,axis);
         return x.map((v,k)=>v+p.position[k]);
       });
       triangles.push({min:[0,1,2].map(k=>Math.min(...pts.map(pt=>pt[k]))),
         max:[0,1,2].map(k=>Math.max(...pts.map(pt=>pt[k])))});
     }
     for(const target of other){
       if(tested>=maxPairs){skipped.push(p.id);break;}
       tested++;
       const boxes=target.rod?[target.rod.box]:target.cells.map(c=>c.box);
       if(triangles.some(t=>boxes.some(b=>overlap(t,b))))
         add(p.id,target.id,'Triangle envelope intersects a nominal part envelope; may be intentional seating or a collision.');
     }
   }
   return {status:skipped.length?'partial':'screened',screenedPairs:tested,
     potentialIntersections:suspects,skipped:[...new Set(skipped)],
     note:'Broad-phase only: triangle and nominal-part bounding boxes. A reported overlap may be intentional or a false positive; no report does not prove physical clearance. LDraw-LDraw pairs, internal cavities, tolerances, shaft seating, tooth phase and motion are not checked.'};
 }
 return Object.freeze({screen});
});

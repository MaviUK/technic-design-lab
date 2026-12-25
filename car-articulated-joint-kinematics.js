/* Original ideal articulated joint pose geometry, not a verified CV law.
 * Native LDraw local joint centres coincide at origin; axis is native Z. */
(function(root,factory){const p=factory();if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicArticulatedJointKinematics=p;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const R=n=>Math.round(n*1e8)/1e8||0,rad=d=>d*Math.PI/180,sz=d=>{const a=rad(d),c=Math.cos(a),s=Math.sin(a);return [c,-s,0,s,c,0,0,0,1];},sy=d=>{const a=rad(d),c=Math.cos(a),s=Math.sin(a);return [c,0,s,0,1,0,-s,0,c];},
   mv=(m,v)=>[0,1,2].map(i=>m.slice(i*3,i*3+3).reduce((s,n,j)=>s+n*v[j],0)),mm=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>a[i*3]*b[j]+a[i*3+1]*b[j+3]+a[i*3+2]*b[j+6])),
   cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const d=Math.hypot(...a);if(d<1e-9)throw Error('Degenerate joint direction.');return a.map(n=>n/d);},
   neg=a=>a.map(n=>-n),columns=(x,y,z)=>[0,1,2].flatMap(i=>[x[i],y[i],z[i]]),F=[0,-1,0,-1,0,0,0,0,-1],I=[1,0,0,0,1,0,0,0,1],
   families=Object.freeze({'universal-3l':{title:'3L universal joint',models:['62520','62520','62519'],socket:'62520',shortcut:'61903'},'cv-4.8':{title:'4.8 mm CV family',models:['92906','32494'],socket:'32494',female:'92906'},'cv-8':{title:'8 mm CV family',models:['52730','52731'],socket:'52731',female:'52730'}});
 function poses(id,bendDeg,spinDeg=0,offsetDeg=0){
   if(!families[id]||![bendDeg,spinDeg,offsetDeg].every(Number.isFinite)||Math.abs(bendDeg)>45)throw Error('Unsupported joint pose.');
   let rs;
   if(id==='universal-3l'){
     if(offsetDeg!==0)throw Error('Original universal joint hinge phasing must be retained.');
     const input=mm(sz(spinDeg),F),u=mv(input,[1,0,0]),w=mv(sy(bendDeg),[0,0,1]),v=unit(cross(w,u)),y=cross(w,v),q=neg(u),central=columns(v,q,cross(v,q)),output=columns(v,y,w);
     rs=[['input-yoke','62520',input],['output-yoke','62520',output],['cross','62519',central]];
   }else{
     const [female,male]=families[id].models;rs=[['female',female,sz(spinDeg)],['male',male,mm(sy(bendDeg),sz(spinDeg+offsetDeg))]];
   }
   return rs.map(([id,modelId,matrix])=>({id,modelId,matrix:matrix.map(R),position:[0,0,0]}));
 }
 return Object.freeze({families,poses,mm,mv,sz,sy,I,F,cross});
});

/* Original nominal Technic assembly editor. No exact mould geometry. */
(function(root,factory){
 const model=factory(typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections);
 if(typeof module==='object'&&module.exports)module.exports=model;else root.TechnicEditorModel=model;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C){
 'use strict';
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],AXES=[X,Y,Z],MAX=250;
 const add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(a,n)=>a.map(v=>v*n), sub=(a,b)=>add(a,mul(b,-1)), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>mul(a,1/(Math.hypot(...a)||1));
 const copy=x=>JSON.parse(JSON.stringify(x));
 const nominal=P.catalog.filter(p=>p.geometryStatus==='nominal');
 const defaultAlong=axis=>[X,Y,Z].find(v=>dot(v,axis)===0).slice();
 function clean(raw){
   const p=C.place(raw);
   if(p.position.some(v=>Math.abs(v)>1000))throw Error('Position exceeds the editor range (±1000 studs).');
   const colourKey=raw.colour_key||'unspecified';
   if(!/^(unspecified|rb:\d{1,5})$/.test(colourKey))throw Error('Unknown colour key.');
   return {id:p.id,part:p.part,position:p.position,axis:p.axis,along:p.along||defaultAlong(p.axis),colour_key:colourKey};
 }
 function validate(raw){
   if(!Array.isArray(raw)||raw.length>MAX)throw Error('Use up to '+MAX+' pieces per assembly.');
   const cleaned=raw.map(clean);
   if(new Set(cleaned.map(p=>p.id)).size!==cleaned.length)throw Error('Duplicate piece IDs.');
   return cleaned;
 }
 function create(id,part,position=[0,0,0],colour_key='unspecified'){
   return clean({id,part,position,axis:Z,along:X,colour_key});
 }
 function rotate(p,axisIndex,sign=1){
   if(![0,1,2].includes(axisIndex)||![-1,1].includes(sign))throw Error('Invalid rotation.');
   const a=AXES[axisIndex],turn=v=>add(mul(a,dot(a,v)),mul(cross(a,v),sign)).map(v=>v||0);
   return clean({...p,axis:turn(p.axis),along:turn(p.along)});
 }
 function move(p,i,delta){
   if(![0,1,2].includes(i)||!Number.isSafeInteger(delta*2))throw Error('Use half-stud increments.');
   return clean({...p,position:add(p.position,mul(AXES[i],delta))});
 }
 function snap(selected,target,{selectedHole=0,targetHole=0,side=1,axialOffset=0}={}){
   if(selected.id===target.id)throw Error('Select a different target.');
   if(![-1,1].includes(side)||!Number.isSafeInteger(axialOffset*2))throw Error('Invalid snap offset.');
   const a=C.place(selected),b=C.place(target);
   if(a.rod&&b.rod)throw Error('A shaft needs a compatible hole as its target.');
   const port=(part,i)=>{const p=part.ports[Number(i)];if(!p)throw Error('Choose an existing hole.');return p;};
   let position,axis,along;
   if(a.rod){
     const hole=port(b,targetHole);
     if(a.rod.kind==='pin'&&hole.type!=='round')throw Error('Pins require round holes; use an axle for a cross hole.');
     axis=hole.axis;
     position=add(hole.center,mul(axis,a.rod.kind==='pin'?side*.5:axialOffset));
     if(a.rod.kind==='axle'&&Math.abs(axialOffset)+.5>a.rod.length/2)throw Error('Axle offset leaves the bore unseated.');
     along=defaultAlong(axis);
   }else{
     const hole=port(a,selectedHole);
     const targetPort=b.rod?null:port(b,targetHole);
     if(b.rod?.kind==='pin'&&hole.type!=='round')throw Error('Pins require round holes.');
     axis=b.rod?b.axis:targetPort.axis;
     along=dot(a.along||defaultAlong(a.axis),axis)===0?(a.along||defaultAlong(a.axis)):defaultAlong(axis);
     const offset=b.rod?(b.rod.kind==='pin'?side*.5:axialOffset):side;
     if(b.rod?.kind==='axle'&&Math.abs(offset)+.5>b.rod.length/2)throw Error('Axle offset leaves the bore unseated.');
     const center=add(b.rod?b.position:targetPort.center,mul(axis,offset));
     position=sub(center,mul(along,selectedHole));
   }
   return clean({...selected,position,axis,along});
 }
 function bom(raw){
   const tally=new Map();
   for(const p of validate(raw)){const k=p.part+'|'+p.colour_key,row=tally.get(k)||{id:p.part,name:P.byId[p.part].name,colour_key:p.colour_key,quantity:0};row.quantity++;tally.set(k,row);}
   return [...tally.values()].sort((a,b)=>a.id.localeCompare(b.id)||a.colour_key.localeCompare(b.colour_key));
 }
 function snapshot(raw){
   const placements=validate(raw); if(!placements.length)return null;
   return {kind:'custom',parameters:{editor:'3d-v1'},result:{placements,validation:C.validateAssembly(placements)},parts:bom(placements)};
 }
 function restore(design){if(design?.kind!=='custom'||design.parameters?.editor!=='3d-v1')return null;const p=validate(design.result?.placements);return p.length?p:null;}
 function bounds(raw){
   const boxes=raw.map(C.place).flatMap(p=>p.rod?[p.rod.box]:p.cells.map(c=>c.box));
   if(!boxes.length)return {center:[0,0,0],size:[7,7,7],floor:-.5};
   const lo=AXES.map((_,i)=>Math.min(...boxes.map(b=>b.min[i]))),hi=AXES.map((_,i)=>Math.max(...boxes.map(b=>b.max[i])));
   return {center:lo.map((v,i)=>(v+hi[i])/2),size:sub(hi,lo),floor:lo[1]};
 }
 // Generate original simplified triangular solids in local coordinates (Z = bore/shaft axis).
 function mesh(def,segments=32){
   const vs=[],ns=[];
   const tri=(a,b,c)=>{const n=norm(cross(sub(b,a),sub(c,a)));vs.push(...a,...b,...c);ns.push(...n,...n,...n);};
   const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
   const plane=(xy,z)=>[xy[0],xy[1],z];
   const circle=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r];
   const crossRadius=(t,r)=>Math.min(r/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t))),r*.42/Math.min(Math.max(1e-9,Math.abs(Math.cos(t))),Math.max(1e-9,Math.abs(Math.sin(t)))));
   const N=[12,16,24,32].includes(segments)?segments:32;
   function ring(cx,outer,inner,half){
     for(let i=0;i<N;i++){
       const ta=i*2*Math.PI/N,tb=(i+1)*2*Math.PI/N;
       const coord=(t,fn)=>{const p=fn(t);return [p[0]+cx,p[1]];};
       const a=coord(ta,outer),b=coord(tb,outer),c=coord(tb,inner),d=coord(ta,inner);
       quad(plane(a,half),plane(b,half),plane(c,half),plane(d,half));
       quad(plane(d,-half),plane(c,-half),plane(b,-half),plane(a,-half));
       quad(plane(a,-half),plane(b,-half),plane(b,half),plane(a,half));
       quad(plane(d,-half),plane(d,half),plane(c,half),plane(c,-half));
     }
   }
   function shaft(len,shape,z0=0){
     for(let i=0;i<N;i++){
       const a=shape(i*2*Math.PI/N),b=shape((i+1)*2*Math.PI/N),lo=z0-len/2,hi=z0+len/2;
       quad(plane(a,lo),plane(b,lo),plane(b,hi),plane(a,hi));
       tri([0,0,hi],plane(a,hi),plane(b,hi));tri([0,0,lo],plane(b,lo),plane(a,lo));
     }
   }
   if(def.kind==='beam'){
     for(let i=0;i<def.holes;i++){
       const outer=t=>{const x=Math.cos(t),y=Math.sin(t);const rounded=(i===0&&x<0)||(i===def.holes-1&&x>0);const r=rounded?.47:Math.min(.5/Math.max(.000001,Math.abs(x)),.47/Math.max(.000001,Math.abs(y)));return circle(t,r);};
       const inner=t=>circle(t,def.portTypes[i]==='cross'?crossRadius(t,.30):.30);
       ring(i,outer,inner,.45);
     }
   }else if(def.kind==='bush'){ring(0,t=>circle(t,.47),t=>circle(t,crossRadius(t,.30)),.45);}
   else if(def.kind==='pin'){shaft(1.94,t=>circle(t,.25));shaft(.15,t=>circle(t,.36));shaft(.12,t=>circle(t,.29),.83);shaft(.12,t=>circle(t,.29),-.83);}
   else if(def.kind==='axle'){shaft(def.length-.05,t=>circle(t,crossRadius(t,.29)));}
   else throw Error('No nominal mesh for '+def.id);
   return {positions:new Float32Array(vs),normals:new Float32Array(ns)};
 }
 return Object.freeze({nominal,MAX,AXES,add,sub,mul,dot,cross,norm,copy,clean,validate,create,rotate,move,snap,bom,snapshot,restore,bounds,mesh});
});

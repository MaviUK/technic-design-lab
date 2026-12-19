/* Original connection validator v0.2.
 * Nominal 8-mm grid and conservative occupied-cell bounds, NOT mesh collision detection.
 * Coordinates are studs with half-stud increments; orientation is signed cardinal.
 * Round bore admits pin/axle; cross bore admits keyed axle only.
 */
(function(root,factory){
 const C=factory(typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts);
 if(typeof module==='object'&&module.exports)module.exports=C;
 else root.TechnicConnections=C;
})(typeof globalThis!=='undefined'?globalThis:this,function(Parts){
 'use strict';
 const EPS=1e-8, X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
 const near=(a,b)=>Math.abs(a-b)<EPS;
 const add=(a,b)=>a.map((v,i)=>v+b[i]);
 const mul=(a,k)=>a.map(v=>v*k);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const cardinal=v=>Array.isArray(v)&&v.length===3&&v.every(n=>[-1,0,1].includes(n))&&dot(v,v)===1;
 const axisIndex=a=>a.findIndex(v=>v!==0);
 const sameAxis=(a,b)=>Math.abs(dot(a,b))===1;
 const validPosition=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Number.isSafeInteger(n*2)&&Math.abs(n)<10000);
 const check=(vec,name,rule)=>{if(!rule(vec))throw Error('Invalid '+name);return [...vec];};
 function makeBox(center,half){return {min:center.map((v,i)=>v-half[i]),max:center.map((v,i)=>v+half[i])};}
 const overlap=(a,b)=>a.min.every((v,i)=>Math.min(a.max[i],b.max[i])-Math.max(v,b.min[i])>EPS);
 function place(raw){
  if(!raw||typeof raw.id!=='string'||!raw.id.trim())throw Error('Placement needs a unique string id');
  const def=Parts.byId[String(raw.part)];
  if(!def||def.geometryStatus!=='nominal')throw Error('Unsupported connection geometry for part '+raw.part);
  const pos=check(raw.position,'position (use half-stud increments)',validPosition);
  const axis=check(raw.axis??Z,'axis (signed cardinal vector)',cardinal);
  const out={id:raw.id,part:def.id,def,position:pos,axis,ports:[],cells:[],rod:null};
  if(def.kind==='beam'){
    const along=check(raw.along??X,'beam direction',cardinal);
    if(dot(along,axis)!==0)throw Error('Beam and hole axes must be perpendicular');
    out.along=along;
    for(let i=0;i<def.holes;i++){
      const center=add(pos,mul(along,i));
      const port={id:raw.id+':'+i,index:i,owner:raw.id,type:def.portTypes[i],center,axis,depth:1};
      out.ports.push(port);out.cells.push({port,box:makeBox(center,[.5,.5,.5])});
    }
  }else if(def.kind==='bush'){
    const port={id:raw.id+':0',index:0,owner:raw.id,type:'cross',center:pos,axis,depth:1};
    out.ports.push(port);out.cells.push({port,box:makeBox(pos,[.5,.5,.5])});
  }else if(def.kind==='pin'||def.kind==='axle'){
    // Bounding box is deliberately conservative in the two transverse directions.
    const half=[.375,.375,.375];half[axisIndex(axis)]=def.length/2;
    out.rod={kind:def.kind,center:pos,axis,length:def.length,box:makeBox(pos,half)};
  }
  return out;
 }
 // Stud coordinates are exact for supported placements. Complete bore engagement required.
 function mate(r,port){
   if(!sameAxis(r.axis,port.axis))return null;
   const j=axisIndex(r.axis);
   if(r.center.some((v,i)=>i!==j&&!near(v,port.center[i])))return null;
   if(Math.abs(port.center[j]-r.center[j])+port.depth/2>r.length/2+EPS)return null;
   if(r.kind==='pin'){
     if(port.type!=='round')return null;
     if(!near(Math.abs(port.center[j]-r.center[j]),.5))return null;
     return 'pin-joint';
   }
   return port.type==='round'?'free-rotation':'keyed';
 }
 function validateAssembly(raw){
  if(!Array.isArray(raw)||raw.length===0||raw.length>500)throw Error('Assembly must contain 1–500 placements');
  const ids=new Set(),parts=raw.map(p=>{const q=place(p);if(ids.has(q.id))throw Error('Duplicate placement id '+q.id);ids.add(q.id);return q;});
  const issues=[],mates=[],hostParts=parts.filter(p=>p.cells.length),rods=parts.filter(p=>p.rod);
  const occupied=new Map(),edges=new Map(parts.map(p=>[p.id,new Set()]));
  const link=(a,b)=>{edges.get(a).add(b);edges.get(b).add(a);};
  const error=(code,message,partIds)=>issues.push({code,message,parts:partIds});
  for(let i=0;i<hostParts.length;i++)for(let j=i+1;j<hostParts.length;j++){
    const a=hostParts[i],b=hostParts[j];
    if(a.cells.some(c=>b.cells.some(d=>overlap(c.box,d.box))))error('BODY_OVERLAP',a.id+' and '+b.id+' have intersecting nominal body cells',[a.id,b.id]);
  }
  for(let i=0;i<rods.length;i++)for(let j=i+1;j<rods.length;j++){
    const a=rods[i],b=rods[j];
    if(overlap(a.rod.box,b.rod.box))error('SHAFT_OVERLAP',a.id+' and '+b.id+' occupy overlapping shaft envelopes',[a.id,b.id]);
  }
  for(const p of rods){
    const engaged=[];
    for(const h of hostParts)for(const cell of h.cells){
      if(!overlap(p.rod.box,cell.box))continue;
      const mode=mate(p.rod,cell.port);
      if(!mode){error('INCOMPATIBLE_INTERSECTION',p.id+' intersects '+cell.port.id+' without a compatible, fully engaged coaxial bore',[p.id,h.id]);continue;}
      if(occupied.has(cell.port.id))error('PORT_OCCUPIED',cell.port.id+' is occupied by '+occupied.get(cell.port.id)+' and '+p.id,[occupied.get(cell.port.id),p.id,h.id]);
      else occupied.set(cell.port.id,p.id);
      engaged.push(cell.port);mates.push({shaft:p.id,host:h.id,port:cell.port.index,type:mode,friction:p.def.kind==='pin'?p.def.friction:undefined});link(p.id,h.id);
    }
    if(p.def.kind==='pin'){
      const j=axisIndex(p.axis),offsets=engaged.map(v=>v.center[j]-p.position[j]);
      if(engaged.length!==2||new Set(engaged.map(x=>x.owner)).size!==2||!offsets.some(x=>near(x,-.5))||!offsets.some(x=>near(x,.5)))error('PIN_NOT_SEATED',p.id+' must join two distinct adjacent round holes, one on each half',[p.id]);
    }else if(engaged.length===0)error('AXLE_UNSUPPORTED',p.id+' has no fully engaged bore',[p.id]);
  }
  const components=[],seen=new Set();
  for(const id of ids){if(seen.has(id))continue;const component=[],q=[id];seen.add(id);while(q.length){const cur=q.pop();component.push(cur);for(const next of edges.get(cur))if(!seen.has(next)){q.push(next);seen.add(next);}}components.push(component);}
  if(components.length>1)error('DISCONNECTED','Assembly contains '+components.length+' disconnected groups',components.map(x=>x[0]));
  return {ok:issues.length===0,issues,mates,components,partCount:parts.length,portCount:hostParts.reduce((s,p)=>s+p.ports.length,0),
    scope:'Nominal seated connections, connectivity and conservative envelopes only; no gear mesh, material strength, axial retention, tolerances, collision-free insertion or physical verification.'};
 }
 function billOfMaterials(raw){
  const tally=new Map();
  for(const item of raw){const p=place(item);const row=tally.get(p.part)||{id:p.part,name:p.def.name,quantity:0};row.quantity++;tally.set(p.part,row);}
  return [...tally.values()].sort((a,b)=>a.id.localeCompare(b.id));
 }
 // Original two-beam fastening coupon, not a full chassis.
 function beamCoupon({beam='32524',pin='2780',index=0,offset=0,secondPin=true}={}){
  const def=Parts.byId[String(beam)],pinDef=Parts.byId[String(pin)];
  if(!def||def.kind!=='beam'||def.portTypes.some(x=>x!=='round'))throw Error('Select a straight round-hole beam');
  if(!pinDef||pinDef.kind!=='pin')throw Error('Select a 2L pin');
  index=Number(index);offset=Number(offset);
  if(!Number.isInteger(index)||index<0||index>=def.holes)throw Error('Pin hole index outside beam');
  if(!Number.isSafeInteger(offset*2)||Math.abs(offset)>2)throw Error('Offset must be a half-stud step between -2 and 2');
  const raw=[{id:'beam-a',part:def.id,position:[0,0,0],along:X,axis:Z},
    {id:'beam-b',part:def.id,position:[offset,0,1],along:X,axis:Z},
    {id:'pin-a',part:pinDef.id,position:[index,0,.5],axis:Z}];
  if(secondPin){const other=index===def.holes-1?0:def.holes-1;raw.push({id:'pin-b',part:pinDef.id,position:[other,0,.5],axis:Z});}
  return {placements:raw,validation:validateAssembly(raw),bom:billOfMaterials(raw)};
 }
 function axleCoupon({axle='3705',offset=0}={}){
  const def=Parts.byId[String(axle)];if(!def||def.kind!=='axle')throw Error('Select an axle');
  offset=Number(offset);if(!Number.isSafeInteger(offset*2)||Math.abs(offset)>2)throw Error('Invalid axial offset');
  const raw=[{id:'bearing',part:'32316',position:[0,0,0],along:X,axis:Z},
    {id:'keyed-arm',part:'60483',position:[-1,0,1],along:X,axis:Z},
    {id:'retainer',part:'3713',position:[0,0,2],axis:Z},
    {id:'axle',part:def.id,position:[0,0,1+offset],axis:Z}];
  return {placements:raw,validation:validateAssembly(raw),bom:billOfMaterials(raw)};
 }
 return Object.freeze({place,validateAssembly,billOfMaterials,beamCoupon,axleCoupon});
});

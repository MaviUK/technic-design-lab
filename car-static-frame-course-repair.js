/* Bounded source-driven repair of paired unprotected open frame/beam
 * conflicts. The output is an intermediate, not releasable until external
 * body, source, access and instruction gates have independently passed. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','cad-graft-source-clash'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicGraftSourceClash]));if(local)module.exports=api;else root.TechnicStaticFrameCourseRepair=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Clash){
'use strict';
const eps=1e-7,pt=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<eps),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mirror=p=>[p[0],p[1],-p[2]],key=m=>JSON.stringify(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))),flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false};
const raw=(id,part,x,y,z)=>({id,part,position:[x,y,z],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});
function courseOptions(frame,placed,required,stationary,max=350){
 const lo=Math.min(...placed.ports.map(p=>p.center[0]))-1,hi=Math.max(...placed.ports.map(p=>p.center[0]))+1,minY=Math.min(...placed.ports.map(p=>p.center[1])),maxY=Math.max(...placed.ports.map(p=>p.center[1])),z=frame.position[2],cx=frame.position[0];
 if(required.some(q=>Math.abs(q.port.axis[1])!==1||q.port.center[2]!==z))return {options:[],atlas:[],reason:'unsupported source port orientation'};
 const requiredAt=y=>required.filter(q=>Math.abs(q.port.center[1]-y)<1e-7).map(q=>q.port.center[0]),rows=[],atlas=[];
 for(let y=minY;y<=maxY;y++){
  const must=requiredAt(y),opts=[],blocked={};for(const [part,len] of [['43857',2],['32523',3],['32316',5],['32524',7]])for(let x=lo;x+len-1<=hi;x++){
   const p=raw(frame.id+'-course-'+y,part,x,y,z),q=C.place(p),holes=q.ports.map(t=>t.center[0]);
   if(!must.every(a=>holes.includes(a)))continue;
   const hits=stationary.filter(a=>!a.rod&&q.cells.some(c=>a.cells.some(b=>C.cellOverlap(c,b)))).map(a=>a.id);if(hits.length){for(const h of hits)blocked[h]=(blocked[h]??0)+1;continue;}
   opts.push({p,holes,must});
  }
  opts.sort((a,b)=>a.holes.length-b.holes.length||Math.abs(a.holes.reduce((a,b)=>a+b,0)/a.holes.length-cx)-Math.abs(b.holes.reduce((a,b)=>a+b,0)/b.holes.length-cx));
  atlas.push({y,must,options:opts.map(q=>[q.p.part,q.p.position[0]]),blocked});if(!opts.length)return {options:[],atlas,reason:'no clear course'};rows.push(opts);
 }
 const options=[],visited={count:0},seen=new Set();function go(i,seq,pins,previousPins){
  if(options.length>=max||visited.count>=100000)return;visited.count++;
  if(i===rows.length){const k=JSON.stringify([seq.map(q=>[q.p.part,q.p.position]),pins.map(q=>q.position)]);if(!seen.has(k)){seen.add(k);options.push(seq.map(q=>q.p).concat(pins));}return;}
  for(const q of rows[i]){
   if(!i){go(i+1,[q],[],[]);continue;}
   const prev=seq.at(-1),holes=q.holes.filter(a=>prev.holes.includes(a)&&!q.must.includes(a)&&!prev.must.includes(a)&&!previousPins.includes(a)),pairs=[];
   for(let a=0;a<holes.length;a++)for(let b=a+1;b<holes.length;b++)if(Math.abs(holes[a]-holes[b])>=1)pairs.push([holes[a],holes[b]]);
   pairs.sort((a,b)=>Math.abs(b[0]-b[1])-Math.abs(a[0]-a[1]));
   for(const xs of pairs){const extra=xs.map((x,j)=>raw(frame.id+'-course-pin-'+i+'-'+j,'2780',x,q.p.position[1]-.5,z));go(i+1,seq.concat(q),pins.concat(extra),xs);}
  }
 }
 go(0,[],[],[]);return {options,atlas,visited:visited.count,reason:options.length?null:'no continuous two separated pin courses'};
}

function protectedIds(base,layout){
 const ids=new Set(base.map(p=>p.id));
 for(const group of [layout.featureBodywork,layout.fascia,layout.cabinGlazing,layout.endGlazing,layout.regionalBodywork])for(const id of Object.keys(group?.appearance??{}))ids.add(id);
 return ids;
}
function groups(base,layout,screen){
 const by=new Map(layout.placements.map(p=>[p.id,p])),locked=protectedIds(base,layout),frames=new Map();
 for(const source of screen.nonMatingPositiveSurfaceIntersections??[]){
  const ids=source.pair.split('/'),members=ids.map(id=>by.get(id));if(members.length!==2||members.some(x=>!x))continue;
  const a=members.find(p=>p.part==='64179'&&C.place(p).def.kind==='frame'&&!locked.has(p.id)),b=members.find(p=>p!==a&&C.place(p).def.kind==='beam');
  if(!a||!b||!pt(a.axis.map(Math.abs),[0,0,1])||!pt(a.along.map(Math.abs),[1,0,0])||Math.abs(a.position[2])<eps)continue;
  const rows=frames.get(a.id)??{frame:a,others:[]};rows.others.push(b);frames.set(a.id,rows);
 }
 const rows=[...frames.values()].sort((a,b)=>a.frame.position[0]-b.frame.position[0]||a.frame.position[1]-b.frame.position[1]||a.frame.position[2]-b.frame.position[2]),pairs=[];
 for(const a of rows.filter(q=>q.frame.position[2]<0)){
  const matches=rows.filter(b=>pt(b.frame.position,mirror(a.frame.position))&&b.frame.part===a.frame.part&&same(a.frame.axis.map(Math.abs),b.frame.axis.map(Math.abs))&&same(a.frame.along.map(Math.abs),b.frame.along.map(Math.abs))&&a.others.every(x=>b.others.some(y=>x.id===y.id||x.part===y.part&&pt(x.position,mirror(y.position)))));
  if(matches.length===1)pairs.push([a.frame,matches[0].frame]);
 }
 return pairs;
}
const geometry=(placements,mirrored=false)=>placements.map(p=>JSON.stringify([p.part,mirrored?mirror(p.position):p.position,p.axis.map(Math.abs),p.along.map(Math.abs)])).sort();
function one(base,current,frame,screen,remaining,expected=null){
 const v=C.validateAssembly(current),placed=C.place(frame),stationary=current.filter(p=>p.id!==frame.id).map(C.place),required=v.mates.filter(m=>m.host===frame.id).map(m=>({mate:m,port:placed.ports[m.port]}));
 if(!v.ok||!required.length||v.mates.some(m=>m.shaft===frame.id))return null;
 const opts=courseOptions(frame,placed,required,stationary),other=new Set(remaining.filter(q=>!q.pair.split('/').includes(frame.id)).map(q=>q.pair)),oldOther=v.mates.filter(m=>m.host!==frame.id&&m.shaft!==frame.id);
 for(const extra of opts.options){
  if(expected&&!same(geometry(extra,true),expected))continue;
  const next=current.filter(p=>p.id!==frame.id).concat(extra),n=C.validateAssembly(next);if(!n.ok||n.components.length!==1||!B.audit(next).complete||!B.verifyRoundTrip(next).unchanged)continue;
  const by=new Map(extra.map(p=>[p.id,C.place(p)])),now=new Set(n.mates.map(key));
  if(!oldOther.every(m=>now.has(key(m)))||!required.every(q=>n.mates.some(m=>m.shaft===q.mate.shaft&&m.type===q.mate.type&&m.friction===q.mate.friction&&by.has(m.host)&&pt(by.get(m.host).ports[m.port].center,q.port.center)&&pt(by.get(m.host).ports[m.port].axis.map(Math.abs),q.port.axis.map(Math.abs)))))continue;
  const cl=screen.screen(base,next);if(cl.nonMatingPositiveSurfaceIntersections.some(q=>!other.has(q.pair)))continue;
  return {next,extra,cl,required:required.map(q=>({shaft:q.mate.shaft,center:q.port.center,axis:q.port.axis}))};
 }
 return null;
}
function derive(base,layout,meshes){
 if(!C.validateAssembly(base).ok||!C.validateAssembly(layout.placements).ok||!B.audit(layout.placements).complete)return {eligibleIntermediate:false,reason:'invalid original',...flags};
 const clash=Clash.create(meshes),initial=clash.screen(base,layout.placements),pairs=groups(base,layout,initial),rows=[];let current=layout.placements,remaining=initial.nonMatingPositiveSurfaceIntersections;
 for(const [a,b] of pairs.slice(0,3)){
  const x=one(base,current,a,clash,remaining);if(!x)continue;
  const y=one(base,x.next,b,clash,x.cl.nonMatingPositiveSurfaceIntersections,geometry(x.extra));if(!y)continue;
  if(y.cl.nonMatingPositiveSurfaceIntersections.length>=remaining.length)continue;
  current=y.next;remaining=y.cl.nonMatingPositiveSurfaceIntersections;
  rows.push({removed:[a.id,b.id],added:[...x.extra,...y.extra].map(p=>p.id),interfaces:[x.required,y.required],mirroredGeometry:true});
 }
 const result={eligibleIntermediate:rows.length>0,initial:initial.nonMatingPositiveSurfaceIntersections,remaining,rows,...flags};
 if(rows.length){const validation=C.validateAssembly(current),removed=new Set(rows.flatMap(x=>x.removed));if(!layout.placements.filter(p=>!removed.has(p.id)).every(p=>current.some(q=>same(p,q))))throw Error('Retained original altered');result.candidate={...layout,placements:current,validation,bom:C.billOfMaterials(current),researchStaticFrameCourseRepair:{rows,...flags}};}
 return result;
}
return Object.freeze({groups,derive,flags});
});

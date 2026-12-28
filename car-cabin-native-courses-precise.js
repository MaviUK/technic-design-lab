/* Research: geometry-first candidates for true cabin glazing courses. Only
 * exact reused plate/adapter interfaces; no transparent or physical-fit claim. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Skin=require('./car-exterior-skin'),Body=require('./car-scale-bodywork'),Cabin=require('./car-cabin-bodywork');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],mul=(p,n)=>p.map(v=>v*n||0),add=(p,q,n=1)=>p.map((v,i)=>Math.round((v+q[i]*n)*1e6)/1e6||0),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),key=p=>p.map(v=>Math.round(v*1e6)).join(','),same=(a,b)=>key(a)===key(b),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),mirror=p=>[p[0],p[1],-p[2]],specs=[['3023',2,1],['3021',3,2],['3020',4,2],['11212',3,3],['78329',5,1],['3666',6,1],['3034',8,2],['4477',10,1]];
function proposals(l,guide,guard,tag,{narrowVerticalGlazing=false,smoothTilesOnly=false}={}){
 const placed=l.placements.map(C.place),v=C.validateAssembly(l.placements),used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),usedStuds=new Set(v.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),free=placed.flatMap(p=>p.ports.filter(t=>t.type==='round'&&t.depth===1&&!used.has(t.id))),studs=placed.flatMap(p=>p.studs.filter(t=>!usedStuds.has(t.id)).map(t=>({...t,owner:p.id}))),all=[],seen=new Set(),stats={},frontSign=l.source.frontEnd==='right'?1:-1;
 if(!v.ok)throw Error('Valid connected starting geometry required');
 let serial=0;
 // Candidate regions deliberately include a slightly wider root band; native
 // exact per-pixel cabin guard independently rejects wrongly placed surface.
 function family(view,normal,along,axis){
  const roots=new Map(),r=guard.plan.regions.find(q=>q.role===(view==='front'?'windscreen':'rear-window')),isSide=view==='side';
  const near=p=>{const [x,y,z]=p;if(y<11||y>l.dimensions.heightStuds+(l.mount.groundPlaneStuds??0))return false;if(isSide){if(x<guide.windowSpanStuds[0]-2||x>guide.windowSpanStuds[1]+2||dot(p,normal)<4)return false;const half=Cabin.targetHalf({...l,upperBodywork:{plan:guide.plan}},guard.plan,Math.max(0,Math.min(l.dimensions.lengthStuds,x)));return dot(p,normal)>=half-3.5&&dot(p,normal)<=half+1.5;}return x>=Math.min(r.foot[0],r.crest[0])-3&&x<=Math.max(r.foot[0],r.crest[0])+3&&y>=r.foot[1]-2&&y<=r.crest[1]+1;};
  for(const t of free)if(Math.abs(dot(t.axis,normal))===1&&near(t.center)){const c=add(t.center,normal,.5);if(!roots.has(key(c)))roots.set(key(c),{mode:'pin',t,c});}
  for(const t of studs)if(same(t.normal,normal)&&near(t.center))roots.set(key(t.center),{mode:'stud',t,c:t.center});
  const out=new Map(),checked=new Set(),label=view+'|'+key(normal)+'|'+key(along);stats[label]={roots:roots.size,plateTrials:0,supported:0};
  for(const r0 of roots.values())for(const [part,n,w] of (smoothTilesOnly?[['3069b',2,1]]:specs))for(let i=0;i<n;i++)for(let j=0;j<w;j++){
   const pos=add(add(add(r0.c,normal,.4),along,-i),axis,-j),k=part+'|'+key(pos);if(checked.has(k))continue;checked.add(k);stats[label].plateTrials++;
   const id=tag+'-'+serial++,plate=raw(id+'-plate',part,pos,axis,along);let p;try{p=C.place(plate);}catch{continue;}
   const bounds=[0,1,2].map(i=>Math.max(...p.cells.map(c=>c.box.max[i]))-Math.min(...p.cells.map(c=>c.box.min[i])));if(bounds[1]<(narrowVerticalGlazing?.95:1.45)||isSide&&(bounds[2]>bounds[1]*.82||bounds[0]<1.25)||!isSide&&(bounds[0]>bounds[1]*.82||bounds[2]<1.25))continue;
   if(p.cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)||Skin._solidHit(c,solid)))continue;
   const anchors=p.sockets.map(s=>roots.get(key(s.center))).filter(Boolean);if(anchors.length<(n>=6?4:2))continue;
   const orth=[along,axis],bs=orth.map(a=>p.sockets.map(s=>dot(a,s.center))),ars=orth.map(a=>anchors.map(r=>dot(a,r.c)));
   if(bs.some((b,i)=>Math.min(...ars[i])-Math.min(...b)>2.01||Math.max(...b)-Math.max(...ars[i])>2.01)||n>=5&&Math.max(...ars[0])-Math.min(...ars[0])<n-4)continue;
   const pins=[],rootMates=[];for(const a of anchors){if(a.mode==='stud')rootMates.push({type:'stud-clutch',shaft:a.t.owner,host:plate.id,stud:a.t.id});else{const pin=raw(id+'-pin-'+pins.length,'4274',a.t.center,normal,along);pins.push(pin);rootMates.push({type:'stud-pin-joint',shaft:pin.id,host:a.t.owner,port:a.t.index},{type:'stud-clutch',shaft:pin.id,host:plate.id,stud:pin.id+':stud:0'});}}
   if(!B.audit(pins.concat(plate)).complete)continue;
   const socketKey=cs=>cs.map(key).sort().join(';'),ks=socketKey(p.sockets.map(s=>s.center)),ms=socketKey(p.sockets.map(s=>mirror(s.center)));
   out.set(part+'|'+ks,{view,normal,plate,p,added:pins.concat(plate),rootMates,ks,ms,part,n,w,anchors:anchors.length});stats[label].supported++;
  }
  return [...out.values()];
 }
 // cross(axis,along) is the desired outward stud normal.
 for(const [view,normal,along,axis] of [['side',Z,X,mul(Y,-1)],['side',Z,Y,X],['side',mul(Z,-1),X,Y],['side',mul(Z,-1),Y,mul(X,-1)],['front',mul(X,frontSign),mul(Z,frontSign),Y],['front',mul(X,frontSign),Y,mul(Z,-frontSign)],['rear',mul(X,-frontSign),mul(Z,-frontSign),Y],['rear',mul(X,-frontSign),Y,mul(Z,frontSign)]])all.push(...family(view,normal,along,axis));
 const sourceMap=new Map(all.map(a=>[a.view+'|'+a.part+'|'+a.ks,a])),groups=[];
 for(const a of all){const k=a.view+'|'+a.part+'|'+a.ks;if(seen.has(k))continue;const b=sourceMap.get(a.view+'|'+a.part+'|'+a.ms);if(!b)continue;seen.add(k);seen.add(a.view+'|'+b.part+'|'+b.ks);const one=a.ks===b.ks;if(!one&&a.p.cells.some(x=>b.p.cells.some(y=>C.cellOverlap(x,y))))continue;const q=one?[a]:[a,b],added=q.flatMap(p=>p.added),skins=q.map(p=>p.plate.id),roots=q.flatMap(p=>p.rootMates);if(new Set(added.map(p=>p.id)).size!==added.length)continue;
 groups.push({added,skins,roots,part:a.part,view:a.view,span:a.n*a.w*q.length,rootCount:q.reduce((n,p)=>n+p.anchors,0),positions:q.map(p=>p.plate.position)});
 }
 groups.sort((a,b)=>b.span-a.span||a.added.length-b.added.length||a.skins[0].localeCompare(b.skins[0]));return {groups,stats};
}
function merge(l,o){
 const placements=l.placements.concat(o.added),validation=C.validateAssembly(placements);if(!validation.ok)return null;const k=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),mates=new Set(validation.mates.map(k));if(C.validateAssembly(l.placements).mates.some(m=>!mates.has(k(m)))||o.roots.some(r=>!validation.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 const old=l.researchCabinNativeCourses??{},groups=[...(old.groups??[]),{view:o.view,plateIds:o.skins,partIds:o.added.map(p=>p.id),roots:o.roots,physicalFitCertified:false}];return {...l,placements,validation,bom:C.billOfMaterials(placements),researchCabinNativeCourses:{schema:'technic-research-native-cabin-courses-v1',groups,physicalFitCertified:false}};
}
module.exports=Object.freeze({proposals,merge});

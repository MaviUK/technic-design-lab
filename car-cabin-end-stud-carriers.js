/* Research: create end-facing native attachment rows from two free upward
 * studs. Each carrier is fully seated, with two independent root studs and
 * two end-facing round stud-pin adapters. No invented holes or glue. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Body=require('./car-scale-bodywork'),Skin=require('./car-exterior-skin');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-7),key=p=>p.map(v=>Math.round(v*1e6)).join(','),mul=(a,n)=>a.map(v=>v*n||0),add=(a,b,n=1)=>a.map((v,i)=>Math.round((v+n*b[i])*1e6)/1e6||0),mirror=p=>[p[0],p[1],-p[2]],raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function proposals(l,tag){
 const check=C.validateAssembly(l.placements);if(!check.ok)return {groups:[],diagnostics:{invalidBaseline:true}};
 const placed=l.placements.map(C.place),occupied=new Set(check.mates.filter(m=>m.type==='stud-clutch').map(m=>m.stud)),studs=placed.flatMap(p=>p.studs.filter(t=>same(t.normal,Y)&&!occupied.has(t.id)).map(t=>({...t,owner:p.id}))),studMap=new Map(studs.map(t=>[key(t.center),t])),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),all=[],diagnostics={},seen=new Set(),regions=l.bodyFirstCabin?.plan?.regions??[];
 let i=0;
 for(const r of regions){
  const view=r.role==='windscreen'?'front':'rear',sign=r.dir,normal=mul(X,sign),along=mul(Z,sign),stats={freeStuds:0,fullySeated:0,geometrySupported:0};diagnostics[view]=stats;
  if(sign!==-1&&sign!==1||r.crest[1]<=r.foot[1])continue;
  for(const t of studs){
   const [x,y,z]=t.center,layers=[0,1,2].find(n=>Math.abs((y+n*.4+.7)*2-Math.round((y+n*.4+.7)*2))<1e-6);if(layers===undefined)continue;const cy=y+layers*.4+.7,expected=r.foot[0]+clamp((cy-r.foot[1])/(r.crest[1]-r.foot[1]),0,1)*(r.crest[0]-r.foot[0]);
   if(cy<r.foot[1]-.2||cy>r.crest[1]+.4||Math.abs(x+.9*sign-expected)>2.25)continue;
   stats.freeStuds++;const other=studMap.get(key(add(t.center,Z)));if(!other)continue;
   const id=tag+'-'+view+'-'+i++,stack=[],stackMates=[];let available=[t,other];
   // Plate risers are actual fully seated parts. Their 0.4-stud layers
   // bring the brick's real bore to the supported half-stud pin grid.
   for(let n=0;n<=layers;n++){
    const brick=n===layers,part=brick?'32000':'3023',pos=add(t.center,Y,n*.4+(brick?.7:.4)),q=raw(id+(brick?'-brick':'-riser-'+n),part,pos,[-1,0,0],Z),p=C.place(q),anchors=p.sockets.map(s=>available.find(t=>same(t.center,s.center)&&same(t.normal,s.normal)));
    if(anchors.length!==2||anchors.some(a=>!a)||p.cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)||Skin._solidHit(c,solid)))break;
    stack.push(q);stackMates.push(...anchors.map(a=>({type:'stud-clutch',shaft:a.owner,host:q.id,stud:a.id})));available=p.studs.map(t=>({...t,owner:q.id}));
   }
   if(stack.length!==layers+1)continue;const brick=stack.at(-1),p=C.place(brick);stats.fullySeated++;
   let pins,pinStuds;try{pins=p.ports.map((a,k)=>raw(id+'-pin-'+k,'4274',a.center,normal,Y));pinStuds=pins.map(x=>C.place(x).studs[0]);}catch{continue;}const origin=pinStuds.map(x=>x.center).sort((a,b)=>sign*(a[2]-b[2]))[0];
   for(const part of ['3023','3069b']){
    const skin=raw(id+'-'+part,part,add(origin,normal,.4),Y,along),s=C.place(skin);
    if(s.sockets.length!==2||s.sockets.some(v=>!same(v.normal,normal)||!pinStuds.some(t=>same(v.center,t.center)&&same(v.normal,t.normal))))continue;
    if([...stack,...pins,skin].some(q=>C.place(q).cells.some(c=>!Body.boxFits(l,c.box,true)||!Body.reserveFits(l,c.box)))||s.cells.some(c=>Skin._solidHit(c,solid)))continue;
    const added=[...stack,...pins,skin],roots=stackMates.concat(p.ports.flatMap((p,k)=>[{type:'stud-pin-joint',shaft:pins[k].id,host:brick.id,port:p.index},{type:'stud-clutch',shaft:pins[k].id,host:skin.id,stud:pins[k].id+':stud:0'}]));
    if(!B.audit(added).complete)continue;
    const k=s.sockets.map(a=>key(a.center)).sort().join(';'),m=s.sockets.map(a=>key(mirror(a.center))).sort().join(';');
    all.push({view,part,added,roots,skin,positions:[skin.position],k,m});stats.geometrySupported++;
   }
  }
 }
 const groups=[],by=new Map(all.map(a=>[[a.view,a.part,a.k].join('|'),a]));
 for(const a of all){const k=[a.view,a.part,a.k].join('|'),mk=[a.view,a.part,a.m].join('|');if(seen.has(k))continue;const b=by.get(mk);if(!b)continue;seen.add(k);seen.add(mk);const pairs=k===mk?[a]:[a,b],added=pairs.flatMap(p=>p.added),roots=pairs.flatMap(p=>p.roots),skins=pairs.map(p=>p.skin.id);
  if(new Set(added.map(p=>p.id)).size!==added.length||new Set(roots.filter(r=>r.type==='stud-clutch').map(r=>r.stud)).size!==roots.filter(r=>r.type==='stud-clutch').length)continue;
  groups.push({view:a.view,part:a.part,positions:pairs.map(p=>p.skin.position),added,roots,skins,rootCount:pairs.length*2,mode:'fully-seated-end-stud-carrier'});
 }
 return {groups,diagnostics};
}
function merge(l,o){
 const placements=l.placements.concat(o.added),validation=C.validateAssembly(placements),k=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),mates=new Set(validation.mates.map(k));
 if(!validation.ok||C.validateAssembly(l.placements).mates.some(m=>!mates.has(k(m)))||o.roots.some(r=>!validation.mates.some(m=>Object.entries(r).every(([key,value])=>m[key]===value))))return null;
 return {...l,placements,validation,bom:C.billOfMaterials(placements),researchWindowEndCarriers:{schema:'technic-end-window-native-carrier-v1',groups:[...(l.researchWindowEndCarriers?.groups??[]),{view:o.view,parts:o.added.map(p=>p.id),skins:o.skins,roots:o.roots}],physicalFitCertified:false}};
}
module.exports=Object.freeze({proposals,merge});

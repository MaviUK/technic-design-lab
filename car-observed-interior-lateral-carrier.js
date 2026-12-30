/* Research-only source-selected lateral two-pin Technic brick carrier.
 * Native 32000 studs provide a horizontal seat from existing paired side
 * bores. Independent mirrored exact roots, never unattached trim. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','parts','cad-bridge','car-exterior-skin'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicParts,root.TechnicCadBridge,root.TechnicCarExteriorSkin]));if(l)module.exports=api;else root.TechnicObservedInteriorLateralCarrier=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,P,B,Skin){'use strict';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=v=>v.map(x=>-x||0),key=v=>v.map(x=>Math.round(x*1e6)).join(','),mirror=v=>[v[0],v[1],-v[2]||0],add=(a,b,s=1)=>a.map((v,i)=>Math.round((v+b[i]*s)*1e6)/1e6||0),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),roles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']),axes=[[Z,X],[neg(Z),neg(X)],[X,neg(Z)],[neg(X),Z]],sortKeys=cs=>cs.map(key).sort().join(';');
function proposals(parent,cue,{limit=240}={}){
 if(cue?.schema!=='technic-registered-interior-tone-v1'||!cue.mask.some(Boolean)||!Number.isInteger(limit)||limit<1||limit>1500)throw Error('Bounded registered original overhead cue required.');
 const v=C.validateAssembly(parent.placements);if(!v.ok||v.components.length!==1||!B.audit(parent.placements).complete||!P.byId['32000']||!P.byId['2780'])throw Error('Connected native mapped incumbent required.');
 const ground=parent.mount?.groundPlaneStuds??0,used=new Set(v.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),placed=parent.placements.map(C.place),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),appearance={...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance},protectedIds=new Set(parent.researchWindowInsert?.skinIds??[]),ports=new Map(),f=cue.frame,inside=p=>{const a=p.map((v,i)=>v-(i===1?ground:0)),x=Math.floor(f.ox+f.scale*dot(a,f.u)),y=Math.floor(f.oy-f.scale*dot(a,f.v));return x>=0&&x<192&&y>=0&&y<128&&cue.mask[y*192+x]===1;},stats={horizontalBores:0,borePairs:0,carrierTrials:0,freeCarrier:0,mirroredCarriers:0,capTrials:0,freeCap:0,pairedGroups:0,centralGroups:0},round=(t,a)=>Math.abs(dot(t.axis,a))>.99;
 for(const h of placed){if(protectedIds.has(h.id)||roles.has(appearance[h.id]))continue;for(const t of h.ports)if(t.type==='round'&&t.depth===1&&Math.abs(t.axis[1])<1e-7&&!used.has(t.id)&&t.center[1]>=ground+1){const k=key(t.center);if(!ports.has(k))ports.set(k,[]);ports.get(k).push(t);stats.horizontalBores++;}}
 const carriers=[],seen=new Set();let serial=0;
 for(const ts of ports.values())for(const t of ts)for(const [axis,along] of axes){if(!round(t,axis))continue;const candidates=(ports.get(key(add(t.center,along)))??[]).filter(q=>round(q,axis)&&q.id!==t.id);if(candidates.length!==1)continue;const u=candidates[0];stats.borePairs++;
  for(const side of [-1,1]){const pos=add(t.center,axis,side),id='interior-lateral-'+parent.placements.length+'-'+serial++,brick=raw(id+'-carrier','32000',pos,axis,along),p=C.place(brick);stats.carrierTrials++;
   const cs=p.studs.map(s=>s.center),k=sortKeys(cs)+'|'+[t.id,u.id].sort().join(',');if(seen.has(k))continue;seen.add(k);
   if(!cs.every(inside)||!(cs.every(s=>s[2]>=.5)||cs.every(s=>s[2]<=-.5))||p.cells.some(c=>Skin._solidHit(c,solid)))continue;
   const roots=[t,u],pins=roots.map((r,i)=>raw(id+'-root-'+i,'2780',add(r.center,axis,side*.5),axis,along)),required=roots.flatMap((r,i)=>[{type:'pin-joint',shaft:pins[i].id,host:r.owner,port:r.index},{type:'pin-joint',shaft:pins[i].id,host:brick.id,port:i}]),added=pins.concat(brick);if(!B.audit(added).complete||!p.ports.every((r,i)=>key(r.center)===key(add(roots[i].center,axis,side))))continue;stats.freeCarrier++;carriers.push({id,brick,p,roots,pins,added,required,cs,side:cs[0][2]>0?'plus':'minus'});
  }
 }
 const negatives=new Map();for(const c of carriers.filter(c=>c.side==='minus')){const k=sortKeys(c.cs);if(!negatives.has(k))negatives.set(k,[]);negatives.get(k).push(c);}
 const stock=P.catalog.filter(p=>p.kind==='plate'&&p.length>=2&&p.length<=4&&p.width<=3&&p.length*p.width<=9),capCache=new Map(),groups=[],groupSeen=new Set();
 function caps(c){if(capCache.has(c.id))return capCache.get(c.id);const out=[],seen=new Set();for(const p of stock)for(const [a,along] of axes)for(let i=0;i<p.length;i++)for(let j=0;j<p.width;j++){
  const pos=add(add(add(c.cs[0],along,-i),a,-j),Y,.4),id=c.id+'-cap-'+(serial++),plate=raw(id,p.id,pos,a,along),d=C.place(plate),cs=d.sockets.map(s=>s.center),k=p.id+'|'+sortKeys(cs);if(seen.has(k))continue;seen.add(k);stats.capTrials++;
  if(!c.cs.every(q=>cs.some(s=>key(s)===key(q)))||!cs.every(inside)||d.cells.some(s=>Skin._solidHit(s,solid)||c.p.cells.some(t=>C.cellOverlap(s,t))))continue;
  // A single two-stud brick may support only a compact, one-stud overhang
  // along either horizontal axis. Larger spans must use both carriers.
  const bounds=a=>[Math.min(...a),Math.max(...a)],bounded=[0,2].every(k=>{const b=bounds(c.cs.map(s=>s[k])),e=bounds(cs.map(s=>s[k]));return e[0]>=b[0]-1&&e[1]<=b[1]+1;});
  if(!bounded)continue;const required=c.p.studs.map(t=>({type:'stud-clutch',shaft:c.brick.id,host:plate.id,stud:t.id}));stats.freeCap++;out.push({part:p.id,plate,cs,required,cells:d.cells,k,mirror:p.id+'|'+sortKeys(cs.map(mirror))});
 }capCache.set(c.id,out);return out;}
 for(const a of carriers.filter(c=>c.side==='plus'))for(const b of negatives.get(sortKeys(a.cs.map(mirror)))??[]){
  if(new Set(a.roots.concat(b.roots).map(r=>r.id)).size!==4||new Set(a.roots.concat(b.roots).map(r=>r.owner)).size<2||a.p.cells.some(c=>b.p.cells.some(d=>C.cellOverlap(c,d)))||!a.roots.every(r=>b.roots.some(t=>key(t.center)===key(mirror(r.center)))))continue;stats.mirroredCarriers++;
  const q=caps(a),w=caps(b),byKey=new Map(w.map(x=>[x.k,x]));for(const x of q){const y=byKey.get(x.mirror);if(!y||x.cells.some(c=>y.cells.some(d=>C.cellOverlap(c,d)))||x.cells.some(c=>b.p.cells.some(d=>C.cellOverlap(c,d)))||y.cells.some(c=>a.p.cells.some(d=>C.cellOverlap(c,d))))continue;const k=a.id+'|'+b.id+'|'+x.k+'|'+y.k;if(groupSeen.has(k))continue;groupSeen.add(k);
   groups.push({part:x.part,added:a.added.concat(b.added,x.plate,y.plate),required:a.required.concat(b.required,x.required,y.required),skinId:x.plate.id,skinIds:[x.plate.id,y.plate.id],carrierIds:[a.brick.id,b.brick.id],seatSpan:1,sockets:x.cs.length+y.cs.length});stats.pairedGroups++;
  }
  // Centre-spanning small plate with all four genuine studs seated.
  for(const p of stock)for(const [axis,along] of axes)for(let i=0;i<p.length;i++)for(let j=0;j<p.width;j++){
   const t=add(add(add(a.cs[0],along,-i),axis,-j),Y,.4),id=a.id+'-centre-'+serial++,plate=raw(id,p.id,t,axis,along),d=C.place(plate),cs=d.sockets.map(s=>s.center),k=[a.id,b.id,p.id,sortKeys(cs)].join('|');if(groupSeen.has(k))continue;groupSeen.add(k);
   if(sortKeys(cs)!==sortKeys(cs.map(mirror))||!a.cs.concat(b.cs).every(q=>cs.some(s=>key(s)===key(q)))||!cs.every(inside)||d.cells.some(s=>Skin._solidHit(s,solid)||a.p.cells.concat(b.p.cells).some(t=>C.cellOverlap(s,t))))continue;
   const required=[a,b].flatMap(c=>c.p.studs.map(t=>({type:'stud-clutch',shaft:c.brick.id,host:plate.id,stud:t.id})));groups.push({part:p.id,added:a.added.concat(b.added,plate),required:a.required.concat(b.required,required),skinId:plate.id,skinIds:[plate.id],carrierIds:[a.brick.id,b.brick.id],seatSpan:Math.abs(a.cs[0][2]),sockets:cs.length});stats.centralGroups++;
  }
 }
 return {groups:groups.slice(0,limit),stats};
}
return Object.freeze({proposals});
});

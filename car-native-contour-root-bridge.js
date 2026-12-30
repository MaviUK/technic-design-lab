/* Research: exact multi-host stud bridges across small missing body regions.
 * At least two different original hosts and bounded unsupported cells; this
 * is nominal geometry, not strength or physical clutch certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./connections'):root.TechnicConnections,l?require('./parts'):root.TechnicParts,l?require('./cad-native-parts'):root.TechnicCadNativeParts);if(l)module.exports=p;else root.TechnicNativeContourRootBridge=p;})(typeof globalThis!=='undefined'?globalThis:this,function(C,P,N){'use strict';
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),reflect=x=>[x[0],x[1],-x[2]||0],add=(a,b,k=1)=>a.map((n,i)=>Math.round((n+k*b[i])*1e6)/1e6||0),key=(p,n)=>p.map(v=>Math.round(v*1e5)).join('/')+'|'+n.join('/'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],stock=['3021','3020','3666','3710','78329','11212','3031','3034','3040b'];
function footprint(part,origin,n,x){
 const d=P.byId[part],z=cross(x,n),cells=[];
 for(let i=0;i<d.length;i++)for(let j=0;j<d.width;j++){const center=add(add(origin,x,i),z,j);cells.push({i,j,center,key:key(center,n)});}
 return {cells,z,d};
}
function seats(foot,all,free,part){
 const roots=[];for(const c of foot.cells){const a=all.get(c.key);if(!a)continue;const f=free.get(c.key);if(a.length!==1||!f||f.length!==1||a[0].t.id!==f[0].t.id)return null;roots.push({...c,...f[0]});}
 const area=foot.cells.length,hosts=new Set(roots.map(r=>r.owner));
 if(roots.length<Math.max(2,Math.ceil(area*.45))||hosts.size<2||part==='3040b'&&roots.length!==area||part!=='3040b'&&roots.length===area)return null;
 if(foot.cells.some(c=>!roots.some(r=>Math.abs(c.i-r.i)+Math.abs(c.j-r.j)<=1)))return null;
 // Any gap has at least one supporting cell within one orthogonal stud.
 // Never infer stiffness or cantilever load capacity from this screen.
 return roots;
}
function enumerate(parent,pass,maxPerStock=120,focus=null){
 if(focus&&(!Number.isInteger(maxPerStock)||maxPerStock<1||maxPerStock>240||typeof focus.boxes!=='function'))throw Error('Invalid fixed-source root bridge portfolio.');
 const old=C.validateAssembly(parent.placements);if(!old.ok)return [];
 const used=new Set(old.mates.map(m=>m.stud).filter(Boolean)),appearance={...parent.featureBodywork?.appearance,...parent.fascia?.appearance,...parent.cabinGlazing?.appearance,...parent.endGlazing?.appearance},protectedIds=new Set(parent.researchWindowInsert?.skinIds??[]),all=new Map(),free=new Map(),L=parent.dimensions.lengthStuds,g=parent.mount.groundPlaneStuds;
 for(const p of parent.placements){const q=C.place(p);for(const t of q.studs){const k=key(t.center,t.normal);if(!all.has(k))all.set(k,[]);const a={t,owner:p.id};all.get(k).push(a);
   if(protectedIds.has(p.id)||['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper'].includes(appearance[p.id])||!['plate','technic-brick','slope'].includes(q.def.kind)||used.has(t.id))continue;
   const [x,y,z]=t.center,n=t.normal;if(x<0||x>L||y<g+1||n[1]<0||n[2]&&n[2]*z<0)continue;
   const station=parent.target.stations[Math.max(0,Math.min(L,Math.round(x)))];if(!station||!Number.isFinite(station.top)||!Number.isFinite(station.planWidth))continue;
   if(n[1]===1&&y-g<station.top-2.6||n[2]&&Math.abs(z)<station.planWidth/2-1.6||n[0]&&Math.min(x,L-x)>3)continue;
   const weight=n[1]?Math.abs(y-g-station.top):n[2]?Math.abs(Math.abs(z)-station.planWidth/2):Math.min(x,L-x);
   if(!free.has(k))free.set(k,[]);free.get(k).push({...a,weight});
 }}
 const seen=new Set(),candidates=[];
 for(const a of free.values()){if(a.length!==1)continue;const t=a[0].t,n=t.normal;
  for(const part of stock){const d=P.byId[part];if(!d||!N.parts[part])continue;
   for(const x of dirs){if(dot(x,n)!==0)continue;const z=cross(x,n);
    for(let i=0;i<d.length;i++)for(let j=0;j<d.width;j++){
     const origin=add(add(t.center,x,-i),z,-j),f=footprint(part,origin,n,x),n2=reflect(n),x2=reflect(x),o2=add(reflect(origin),reflect(z),d.width-1),f2=footprint(part,o2,n2,x2),a1=f.cells.map(c=>c.key).sort(),a2=f2.cells.map(c=>c.key).sort(),central=same(a1,a2),identity=part+'|'+[a1.join(','),a2.join(',')].sort().join('|')+(part==='3040b'?'|'+[key(origin,x),key(o2,x2)].sort().join('|'):'');
     if(seen.has(identity))continue;seen.add(identity);if(!central&&a1.some(k=>a2.includes(k))||central&&part==='3040b'&&!same(x,x2))continue;
     if(f.cells.concat(f2.cells).some(c=>c.center[0]<-.5||c.center[0]>L+.5||c.center[1]<g+.8))continue;
     const r1=seats(f,all,free,part),r2=central?r1:seats(f2,all,free,part);if(!r1||!r2||r1.length!==r2.length)continue;
     const mirrorRoots=r1.map(r=>key(reflect(r.center),n2)).sort();if(!same(mirrorRoots,r2.map(q=>q.key).sort()))continue;
     const id='native-root-bridge-'+parent.placements.length+'-'+pass+'-'+candidates.length,make=(id,pos,normal,dir)=>({id,part,position:add(pos,normal,part==='3040b'?0:.4),axis:cross(dir,normal),along:dir,colour_key:'unspecified'}),added=[make(id+'-a',origin,n,x)],rootMap=r1.map(q=>({id:added[0].id,host:q.owner,stud:q.t.id}));
     if(!central){added.push(make(id+'-b',o2,n2,x2));rootMap.push(...r2.map(q=>({id:added[1].id,host:q.owner,stud:q.t.id})));}
     if(added.some(raw=>{const placed=C.place(raw),expected=(raw===added[0]?f:f2).cells.map(c=>c.key).sort();return !same(placed.sockets.map(s=>key(s.center,s.normal)).sort(),expected);}))throw Error('Native bridge socket orientation mismatch.');
     const weight=r1.concat(central?[]:r2).reduce((sum,r)=>sum+r.weight,0)/rootMap.length,c=origin[0]+(d.length-1)*x[0]/2+(d.width-1)*z[0]/2;
     candidates.push({part,added,roots:rootMap,weight,unsupportedCells:f.cells.length-r1.length,region:Math.min(2,Math.max(0,Math.floor(3*c/L))),axis:n.findIndex(v=>v!==0)});
    }
   }
  }
 }
 if(focus)for(const o of candidates)o.focus=focus.boxes(o.added.flatMap(p=>C.place(p).cells.map(c=>c.box)));
 const bins=new Map();for(const o of candidates.sort((a,b)=>(focus?(b.focus.hits-a.focus.hits||a.focus.distance-b.focus.distance):0)||a.weight-b.weight||b.unsupportedCells-a.unsupportedCells||a.added[0].id.localeCompare(b.added[0].id))){const k=[o.part,o.region,o.axis].join('/');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}
 const selected=[];for(const part of stock){const bs=[...bins.entries()].filter(([k])=>k.startsWith(part+'/')).sort(([a],[b])=>a.localeCompare(b)).map(x=>x[1]);for(let i=0,n=0;n<maxPerStock&&bs.some(b=>b.length>i);i++)for(const b of bs){if(b[i]&&n<maxPerStock){selected.push(b[i]);n++;}}}
 return selected;
}
function exactRoots(o,v){
 return o.added.every(p=>{const expected=o.roots.filter(r=>r.id===p.id),m=v.mates.filter(q=>q.host===p.id||q.shaft===p.id);return expected.length>=2&&new Set(expected.map(r=>r.host)).size>=2&&m.length===expected.length&&expected.every(r=>m.some(q=>q.host===p.id&&q.type==='stud-clutch'&&q.shaft===r.host&&q.stud===r.stud));});
}
return Object.freeze({stock:Object.freeze(stock),footprint,seats,enumerate,exactRoots});
});

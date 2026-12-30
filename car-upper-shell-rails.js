'use strict';
const C=require('./connections'),B=require('./cad-bridge'),P=require('./parts'),N=require('./cad-native-parts'),Skin=require('./car-exterior-skin'),Body=require('./car-scale-bodywork'),Direct=require('./car-upper-shell-skin');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],dirs=[X,Y,Z,[-1,0,0],[0,-1,0],[0,0,-1]],normals=[Y,Z,[0,0,-1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),add=(a,b,s=1)=>a.map((v,i)=>Math.round((v+s*b[i])*1e6)/1e6||0),abs=a=>a.map(Math.abs),mirror=a=>[a[0],a[1],-a[2]||0],key=JSON.stringify,same=(a,b)=>key(a)===key(b),bore=(p,a)=>key([p,abs(a)]),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),overlap=(a,b)=>a.some(x=>b.some(y=>C.cellOverlap(x,y))),round=p=>p.type==='round'&&p.depth===1,flags={physicalFitCertified:false,releaseEligible:false};
function rails(layout,tag){
 const before=C.validateAssembly(layout.placements),placed=layout.placements.map(C.place),used=new Set(before.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),all=new Map(),solid=Skin._solidIndex(placed.flatMap(p=>p.cells)),L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,appearance={...layout.fascia?.appearance,...layout.featureBodywork?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedRoles=new Set(['headlight','rear-lamp','grille','glass','side-window','windscreen','rear-window','front-bumper','rear-bumper']);
 if(!before.ok)throw Error('Connected mapped parent required.');
 for(const p of placed)for(const t of p.ports.filter(t=>round(t)&&Math.abs(t.axis[0])<1)){const k=bore(t.center,t.axis),a=all.get(k)||[];a.push(t);all.set(k,a);}
 const free=new Map([...all].filter(([,a])=>a.length===1&&!used.has(a[0].id)&&!protectedRoles.has(appearance[a[0].owner])).map(([k,a])=>[k,a[0]])),stock=Object.values(P.byId).filter(p=>p.kind==='beam'&&N.parts[p.id]&&p.holes>=3&&p.holes<=13&&p.portTypes.every(x=>x==='round')),templates=[];
 for(const p of stock)for(const axis of normals)for(const along of dirs.filter(v=>dot(v,axis)===0)){const t=raw('template',p.id,[0,0,0],axis,along),q=C.place(t);templates.push({p:t,q});}
 const found=[],seen=new Set(),stats={freeEndPorts:free.size,templates:templates.length,poses:0,offGrid:0,nominalFree:0,multiRoot:0,symmetric:0};let serial=0;
 for(const root of free.values())for(const normal of normals.filter(n=>Math.abs(dot(n,root.axis))===1)){
  if(root.center[1]<g+Math.max(2,layout.dimensions.heightStuds*.44)||root.center[0]<0||root.center[0]>L)continue;
  for(const {p,q} of templates.filter(t=>same(t.p.axis,normal)))for(const s of q.ports.filter(round)){
   const pos=add(add(root.center,normal),s.center,-1),k=key([p.part,pos,p.axis,p.along]);if(seen.has(k))continue;seen.add(k);stats.poses++;if(!pos.every(v=>Math.abs(v*2-Math.round(v*2))<1e-6)){stats.offGrid++;continue;}
   const beam=raw(tag+'-rail-'+serial++,p.part,pos,p.axis,p.along),bp=C.place(beam);if(bp.cells.some(c=>Skin._solidHit(c,solid)||!Body.reserveFits(layout,c.box)))continue;stats.nominalFree++;
   const seats=bp.ports.filter(round).map(t=>({t,root:free.get(bore(add(t.center,normal,-1),normal))})).filter(x=>x.root),pairs=[];
   for(const a of seats)for(const b of seats){if(a.root.owner===b.root.owner||a.t.id>=b.t.id||Math.hypot(...a.t.center.map((v,i)=>v-b.t.center[i]))<2)continue;pairs.push({a,b,span:Math.hypot(...a.t.center.map((v,i)=>v-b.t.center[i]))});}
   pairs.sort((a,b)=>b.span-a.span||a.a.root.id.localeCompare(b.a.root.id)||a.b.root.id.localeCompare(b.b.root.id));
   for(const {a,b,span} of pairs.slice(0,4)){
    const pins=[a,b].map((x,i)=>raw(beam.id+'-pin-'+i+'-'+serial++,'2780',add(x.t.center,normal,-.5),normal,p.along)),parts=[beam,...pins],rs=[a.root.id,b.root.id];if(!B.audit(parts).complete)continue;
    const sig=(reflect=false)=>key([p.part,reflect?mirror(normal):normal,bp.ports.map(q=>key(reflect?mirror(q.center):q.center)).sort(),pins.map(q=>key(reflect?mirror(q.position):q.position)).sort()]);found.push({parts,railIds:[beam.id],roots:rs,hosts:[a.root.owner,b.root.owner],cells:bp.cells,normal,span,signature:sig(),mirror:sig(true)});stats.multiRoot++;
   }
  }
 }
 const unique=new Map();for(const p of found)if(!unique.has(p.signature))unique.set(p.signature,p);const groups=[],paired=new Set();
 for(const a of unique.values()){const b=unique.get(a.mirror);if(!b||paired.has(a.signature))continue;paired.add(a.signature);paired.add(b.signature);const sym=a.signature===b.signature;if(!sym&&(a.roots.some(id=>b.roots.includes(id))||overlap(a.cells,b.cells)))continue;const q=sym?[a]:[a,b];groups.push({added:q.flatMap(x=>x.parts),railIds:q.flatMap(x=>x.railIds),roots:q.flatMap(x=>x.roots),hosts:q.flatMap(x=>x.hosts),span:q.reduce((n,x)=>n+x.span,0),normal:a.normal, ...flags});}
 stats.symmetric=groups.length;return {groups,stats};
}
function merge(layout,g){
 const before=C.validateAssembly(layout.placements),placements=layout.placements.concat(g.added),v=C.validateAssembly(placements),ids=new Set(layout.placements.map(x=>x.id)),mates=new Set(v.mates.map(x=>key(x)));if(!before.ok||!v.ok||v.components.length!==1||g.added.some(x=>ids.has(x.id))||before.mates.some(m=>!mates.has(key(m)))||g.added.filter(x=>x.part==='2780').some(p=>v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length!==2)||!B.verifyRoundTrip(placements).unchanged)return null;
 const e=layout.exteriorSkin??{},partIds=[...(e.partIds??[]),...g.added.map(x=>x.id)],record={mode:'independent-upper-shell-rail',partIds:g.added.map(x=>x.id),skinIds:g.railIds,rootPorts:g.roots,rootHosts:g.hosts,...flags},appearance={...e.appearance,...Object.fromEntries(g.railIds.map(id=>[id,'body']))};
 return {...layout,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...e,partIds,groups:[...(e.groups??[]),record],appearance,addedParts:partIds.length},researchUpperShellRails:{groups:[...(layout.researchUpperShellRails?.groups??[]),record],...flags}};
}
function proposals(layout,tag,rank){
 const a=rails(layout,tag),rows=[],stats={...a.stats,mergedRails:0,railSkinGroups:0,railPairs:0,compound:0};
 const direct=Direct.proposals(layout,tag+'-direct',{limit:350});stats.directAtlas=direct.stats;stats.directGroups=0;for(const g of direct.groups){const m=Direct.merge(layout,g);if(m){rows.push({added:g.added,result:m,skins:g.skins,mode:'direct-upper-shell'});stats.directGroups++;}}
 const ranked=a.groups.map(g=>({g,value:rank(layout,g.added)})).sort((x,y)=>y.value-x.value||y.g.span-x.g.span||x.g.added.length-y.g.added.length);
 // Diverse end-facing root families, including hidden supports which may
 // not recover pixels until the real outer skin is installed.
 const fam=new Map();for(const row of ranked){const k=key([row.g.normal,row.g.hosts]);const v=fam.get(k)||[];if(v.length<4)v.push(row);fam.set(k,v);}
 const selected=[];for(let i=0;i<4&&selected.length<22;i++)for(const v of fam.values())if(v[i]&&selected.length<32)selected.push(v[i]);
 for(const {g} of selected){const m=merge(layout,g);if(!m)continue;stats.mergedRails++;rows.push({added:g.added,result:m,skins:g.railIds,mode:'rail'});
  const p=Direct.proposals(m,tag+'-skin-'+stats.mergedRails,{limit:400});for(const s of p.groups){if(!s.roots.some(r=>g.railIds.includes(r.host)||g.railIds.includes(r.shaft)))continue;const n=Direct.merge(m,s);if(!n)continue;const added=g.added.concat(s.added),skins=g.railIds.concat(s.skins);rows.push({added,result:n,skins,mode:'rail-skin'});stats.railSkinGroups++;}
 }
 // Two separate rail rows are also plausible support for an outer plate.
 for(let i=0;i<Math.min(12,selected.length);i++)for(let j=i+1;j<Math.min(18,selected.length);j++){
  const a=selected[i].g,b=selected[j].g;if(!same(a.normal,b.normal)||a.roots.some(x=>b.roots.includes(x))||a.added.some(x=>b.added.some(y=>x.id===y.id||overlap(C.place(x).cells,C.place(y).cells))))continue;
  const g={added:a.added.concat(b.added),railIds:a.railIds.concat(b.railIds),roots:a.roots.concat(b.roots),hosts:a.hosts.concat(b.hosts)},m=merge(layout,g);if(!m)continue;stats.railPairs++;if(stats.railPairs>12)break;
  for(const s of Direct.proposals(m,tag+'-two-rails-'+stats.railPairs,{limit:1000}).groups){if(!s.roots.some(r=>a.railIds.includes(r.host)||a.railIds.includes(r.shaft))||!s.roots.some(r=>b.railIds.includes(r.host)||b.railIds.includes(r.shaft)))continue;const n=Direct.merge(m,s);if(!n)continue;rows.push({added:g.added.concat(s.added),result:n,skins:g.railIds.concat(s.skins),mode:'two-rail-skin'});stats.compound++;}
 }
 return {groups:rows,stats};
}
module.exports=Object.freeze({rails,merge,proposals});

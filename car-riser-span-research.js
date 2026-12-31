/* Research only: span separated or singly seated original riser plates using
 * genuine mapped stock. Added occupied cells are explicit, never assumed
 * exterior-neutral. Preserve all original mapped mates, then separately
 * check new nominal contacts, source triangles, visibility and access. */
'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge');
const stock=[['3023',2],['3710',4],['3666',6],['4477',10]],flags={physicalFitCertified:false,sourceRoleAccepted:false,independentCADAccepted:false,releaseEligible:false},round=n=>Math.round(n*1e6)/1e6||0,key=v=>v.map(round).join(','),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]].map(round),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),ref=v=>[v[0],v[1],-v[2]||0],axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const cellKey=(c,mir=false)=>{const f=mir?ref:x=>x,a=f(c.box.min),b=f(c.box.max);return key(a.map((x,i)=>Math.min(x,b[i])))+'/'+key(a.map((x,i)=>Math.max(x,b[i])));},seatKey=(s,mir=false)=>{const f=mir?ref:x=>x;return key(f(s.center))+'/'+key(f(s.normal));},mateKey=m=>JSON.stringify([m.type,m.shaft,m.host,m.port??null,m.friction??null,m.stud??null,m.socket??null,m.center?key(m.center):null,m.ratio??null]);
function placementProposal(a,part,len,d,offset,bySeat){
 const base=C.place(a),normal=base.studs[0]?.normal;if(!normal||dot(d,normal)!==0)return null;
 const pos=a.position.map((v,i)=>round(v-offset*d[i])),replacement={...a,part,position:pos,axis:cross(d,normal),along:d},r=C.place(replacement),oldIds=[],seats=[],oldCells=new Set();
 const hit=[];for(const s of r.studs){const p=bySeat.get(seatKey(s));if(p&&p.raw.colour_key===a.colour_key)hit.push(p);}
 if(!hit.some(p=>p.raw.id===a.id)||len>2&&hit.length<2||hit.length===len||len-hit.length>8)return null; // adjacent exact coalescence is a separate already-checked route
 hit.sort((x,y)=>x.raw.id.localeCompare(y.raw.id));replacement.id=hit[0].raw.id;
 const q=C.place(replacement),newCells=new Set(q.cells.map(c=>cellKey(c)));for(const p of hit){oldIds.push(p.raw.id);for(const c of p.placed.cells){const k=cellKey(c);if(oldCells.has(k)||!newCells.has(k))return null;oldCells.add(k);}for(const [kind,rows] of [['stud',p.placed.studs],['socket',p.placed.sockets]])for(const s of rows){const found=q[kind+'s'].filter(t=>seatKey(t)===seatKey(s));if(found.length!==1)return null;seats.push({oldPart:p.raw.id,oldSeat:s.id,newPart:q.id,newSeat:found[0].id,kind,center:s.center,normal:s.normal});}}
 if(new Set(seats.map(x=>x.newSeat)).size!==seats.length||newCells.size!==len)return null;
 const addedCells=[...newCells].filter(k=>!oldCells.has(k)).sort(),signature=mir=>JSON.stringify([part,q.cells.map(c=>cellKey(c,mir)).sort(),q.studs.map(s=>seatKey(s,mir)).sort(),q.sockets.map(s=>seatKey(s,mir)).sort(),a.colour_key??null]);
 return {oldIds,replacement,seats,addedCells,signature:signature(false),mirror:signature(true),...flags};
}
function enumerate(raw,eligible){
 const by=new Map(),rows=raw.filter(p=>p.part==='3024'&&eligible.has(p.id));for(const p of rows){const q=C.place(p),k=seatKey(q.studs[0]);if(by.has(k))throw Error('Ambiguous riser seat');by.set(k,{raw:p,placed:q});}
 const map=new Map();for(const a of rows)for(const [part,len] of stock)for(const d of axes)for(let offset=0;offset<len;offset++){const q=placementProposal(a,part,len,d,offset,by);if(q&&!map.has(q.signature))map.set(q.signature,q);}
 const seen=new Set(),groups=[];for(const a of map.values()){if(seen.has(a.signature))continue;const b=map.get(a.mirror);if(!b)continue;const self=a.signature===a.mirror,items=self?[a]:[a,b],oldIds=items.flatMap(x=>x.oldIds);if(new Set(oldIds).size!==oldIds.length)continue;seen.add(a.signature);seen.add(b.signature);groups.push({items,oldIds,signature:a.signature,extraCells:items.reduce((n,x)=>n+x.addedCells.length,0),self,...flags});}
 return {eligibleSingles:rows.length,options:map.size,groups};
}
function merge(raw,groups,validate=C.validateAssembly){
 const old=validate(raw);A(old.ok&&old.components.length===1);const by=new Map(raw.map(p=>[p.id,p])),drop=new Set(),seatMap=new Map(),anchors=new Map(),mapped=new Map(),items=groups.flatMap(g=>g.items);if(!items.length)return null;
 for(const row of items){const allowed=new Map(row.oldIds.map(id=>{const p=by.get(id);if(!p||p.part!=='3024')throw Error('Unrecognised old riser');const q=C.place(p);return [seatKey(q.studs[0]),{raw:p,placed:q}];})),a=by.get(row.oldIds.find(id=>id===row.replacement.id));if(!a)return null;const stockRow=stock.find(x=>x[0]===row.replacement.part);if(!stockRow)return null;const d=row.replacement.along,offset=dot(a.position.map((x,i)=>round(x-row.replacement.position[i])),d),expected=placementProposal(a,stockRow[0],stockRow[1],d,offset,allowed);if(!expected||!same(expected,row)||row.oldIds.some(id=>drop.has(id)))return null;
  for(const id of row.oldIds){drop.add(id);mapped.set(id,row.replacement.id);}anchors.set(row.replacement.id,row.replacement);for(const s of row.seats)seatMap.set(s.oldSeat,s);
 }
 const placements=raw.flatMap(p=>anchors.has(p.id)?[anchors.get(p.id)]:drop.has(p.id)?[]:[p]),v=validate(placements);if(!v.ok||v.components.length!==1)return null;
 const expected=[];for(const m of old.mates){if(!drop.has(m.host)&&!drop.has(m.shaft)){expected.push(m);continue;}if(m.type!=='stud-clutch')return null;const o={...m};if(drop.has(m.host)){const s=seatMap.get(m.socket);if(!s||s.kind!=='socket'||s.oldPart!==m.host)return null;o.host=s.newPart;o.socket=s.newSeat;}if(drop.has(m.shaft)){const s=seatMap.get(m.stud);if(!s||s.kind!=='stud'||s.oldPart!==m.shaft)return null;o.shaft=s.newPart;o.stud=s.newSeat;}expected.push(o);}
 const index=new Map();for(const m of v.mates){const k=mateKey(m),rows=index.get(k)??[];rows.push(m);index.set(k,rows);}
 for(const m of expected){const arr=index.get(mateKey(m));if(!arr?.length)return null;arr.pop();}
 const extra=[...index.values()].flat();if(extra.some(m=>!anchors.has(m.host)&&!anchors.has(m.shaft)))return null;
 // At least two separated same-normal mate planes on the new rigid stock.
 // This is a cheap nominal preflight, not proof of group restraint.
 for(const p of anchors.values()){const c=C.place(p),mates=v.mates.filter(m=>m.host===p.id||m.shaft===p.id),seats=mates.flatMap(m=>c.studs.concat(c.sockets).filter(x=>x.id===(m.host===p.id?m.socket:m.stud)));if(!seats.some(x=>seats.some(y=>Math.hypot(...cross(x.center.map((n,i)=>round(n-y.center[i])),x.normal))>0.5)))return null;}
 A(raw.filter(p=>!drop.has(p.id)).every(p=>placements.find(q=>q.id===p.id)===p));
 return {placements,validation:v,mapped:Object.fromEntries(mapped),seats:[...seatMap.values()],newMates:extra,oldMates:old.mates.length,newMateCount:v.mates.length,extraCellCount:items.reduce((n,p)=>n+p.addedCells.length,0),mappedOriginalMatesRetained:true,...flags};
}
module.exports=Object.freeze({enumerate,merge});
/* Research only: coalesce adjacent stock single-stud risers into one
 * larger stock plate. Preserve the exact nominal occupied cells, every
 * original stud/socket position and normal, and each mapped original
 * mate. Real mould, source contour, assembly access and physical claims
 * remain withheld until independent tests. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['connections','cad-bridge'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge]));if(node)module.exports=api;else root.TechnicRiserStockCoalescence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B){'use strict';
const A=(x,m)=>{if(!x)throw Error(m||'Exact stock riser input invalid');};
const flags={physicalFitCertified:false,sourceRoleAccepted:false,independentCADAccepted:false,releaseEligible:false},round=x=>Math.round(x*1e6)/1e6||0,key=x=>x.map(round).join(','),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sub=(a,b)=>a.map((x,i)=>round(x-b[i])),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]].map(round),ref=v=>[v[0],v[1],-v[2]||0],cellKey=(c,mir=false)=>{const t=mir?ref:x=>x,a=t(c.box.min),b=t(c.box.max);return key(a.map((x,i)=>Math.min(x,b[i])))+'/'+key(a.map((x,i)=>Math.max(x,b[i])));},seatKey=(s,mir=false)=>{const t=mir?ref:x=>x;return key(t(s.center))+'/'+key(t(s.normal));};
const mateKey=m=>JSON.stringify([m.type,m.shaft,m.host,m.port??null,m.friction??null,m.stud??null,m.socket??null,m.center?key(m.center):null]);
function proposal(a,b){
 if(a.id===b.id||a.part!=='3024'||b.part!=='3024'||a.colour_key!==b.colour_key)return null;
 const p=C.place(a),q=C.place(b);if(p.studs.length!==1||q.studs.length!==1||p.sockets.length!==1||q.sockets.length!==1||!same(p.studs[0].normal,q.studs[0].normal))return null;
 const delta=sub(q.studs[0].center,p.studs[0].center),normal=p.studs[0].normal;if(delta.filter(x=>Math.abs(x)===1).length!==1||delta.some(x=>x!==0&&Math.abs(x)!==1)||delta.reduce((n,x,i)=>n+x*normal[i],0)!==0)return null;
 const replacement={...a,part:'3023',axis:cross(delta,normal),along:delta};let r;try{r=C.place(replacement);}catch{return null;}
 const oldCells=p.cells.concat(q.cells).map(c=>cellKey(c)).sort(),newCells=r.cells.map(c=>cellKey(c)).sort();if(!same(oldCells,newCells))return null;
 const seats=[];for(const old of [p,q])for(const [kind,rows] of [['stud',old.studs],['socket',old.sockets]])for(const s of rows){const hits=r[kind+'s'].filter(t=>seatKey(t)===seatKey(s));if(hits.length!==1)return null;seats.push({oldPart:old.id,oldSeat:s.id,newPart:r.id,newSeat:hits[0].id,kind,center:s.center,normal:s.normal});}
 if(new Set(seats.map(x=>x.newSeat)).size!==4)return null;
 const sig=mir=>JSON.stringify([r.cells.map(c=>cellKey(c,mir)).sort(),r.studs.map(s=>seatKey(s,mir)).sort(),r.sockets.map(s=>seatKey(s,mir)).sort(),a.colour_key??null]);
 return {oldIds:[a.id,b.id],replacement,seats,signature:sig(false),mirror:sig(true),...flags};
}
function enumerate(raw,eligible){
 A(Array.isArray(raw)&&eligible instanceof Set);const by=new Map(raw.map(p=>[p.id,p]));A(by.size===raw.length&&[...eligible].every(id=>by.has(id)));const rows=raw.filter(p=>p.part==='3024'&&eligible.has(p.id)).sort((a,b)=>a.id.localeCompare(b.id)),map=new Map(),stats={eligibleSingles:rows.length,options:0,groups:0,self:0};
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const o=proposal(rows[i],rows[j]);if(!o||map.has(o.signature))continue;map.set(o.signature,o);stats.options++;}
 const seen=new Set(),groups=[];for(const a of map.values()){if(seen.has(a.signature))continue;const b=map.get(a.mirror);if(!b)continue;const self=a.signature===a.mirror,items=self?[a]:[a,b],ids=items.flatMap(x=>x.oldIds);if(new Set(ids).size!==ids.length)continue;seen.add(a.signature);seen.add(b.signature);groups.push({items,oldIds:ids,signature:a.signature,self,...flags});stats.groups++;if(self)stats.self++;}
 return {options:[...map.values()],groups,stats,...flags};
}
function merge(raw,groups){
 const old=C.validateAssembly(raw);A(old.ok&&old.components.length===1&&B.verifyRoundTrip(raw).unchanged);const by=new Map(raw.map(p=>[p.id,p])),items=groups.flatMap(g=>g.items),drop=new Set(),seatMap=new Map(),anchors=new Map(),mapped=new Map();
 if(!items.length)return null;
 for(const row of items){const [a,b]=row.oldIds,o=by.has(a)&&by.has(b)?proposal(by.get(a),by.get(b)):null;if(!o||!same(o,row)||o.oldIds.some(id=>drop.has(id)))return null;for(const id of o.oldIds){drop.add(id);mapped.set(id,o.replacement.id);}anchors.set(o.replacement.id,o.replacement);for(const s of o.seats)seatMap.set(s.oldSeat,s);}
 const placements=raw.flatMap(p=>anchors.has(p.id)?[anchors.get(p.id)]:drop.has(p.id)?[]:[p]);const v=C.validateAssembly(placements);if(!v.ok||v.components.length!==1||!B.verifyRoundTrip(placements).unchanged)return null;
 const expected=[];for(const m of old.mates){if(!drop.has(m.host)&&!drop.has(m.shaft)){expected.push(m);continue;}if(m.type!=='stud-clutch')return null;const out={...m};if(drop.has(m.host)){const s=seatMap.get(m.socket);if(!s||s.kind!=='socket'||s.oldPart!==m.host)return null;out.host=s.newPart;out.socket=s.newSeat;}if(drop.has(m.shaft)){const s=seatMap.get(m.stud);if(!s||s.kind!=='stud'||s.oldPart!==m.shaft)return null;out.shaft=s.newPart;out.stud=s.newSeat;}expected.push(out);}
 const ex=expected.map(mateKey).sort(),actual=v.mates.map(mateKey).sort();if(!same(ex,actual))return null;
 A(raw.filter(p=>!drop.has(p.id)).every(p=>placements.find(q=>p.id===q.id)===p));
 return {placements,validation:v,mapped:Object.fromEntries(mapped),seatMap:[...seatMap.values()],oldMates:old.mates.length,newMates:v.mates.length,nominalCellUnionUnchanged:true,mappedOriginalMatesExact:true,...flags};
}
return Object.freeze({proposal,enumerate,merge});
});

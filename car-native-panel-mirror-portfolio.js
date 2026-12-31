/* Mirror-paired native panel seat candidates. A nominal geometric identity
 * only: pinned source triangle, role, source depth and independent CAD gates
 * still apply before accepting any actual vehicle refinement. */
'use strict';
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","parts","cad-native-parts"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicParts,root.TechnicCadNativeParts ]));if(local)module.exports=api;else root.TechnicNativePanelMirrorPortfolio=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,P,Native){'use strict';
const handed={'80267':'80268','80268':'80267','2438':'2442','2442':'2438','61071':'61070','61070':'61071','4527':'5426','5426':'4527','67142':'68196','68196':'67142'},mirrorPart=id=>handed[id]??id,round=x=>Math.round(x*1e6)||0,vec=(p,m)=>p.map((v,i)=>round(i===2&&m?-v:v)),axis=a=>a.map(Math.abs).map(round),flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false};
function box(b,m){const a=vec(b.min,m),c=vec(b.max,m);return [a.map((v,i)=>Math.min(v,c[i])),a.map((v,i)=>Math.max(v,c[i]))];}
function port(p,m){return p?[p.type,vec(p.center,m),axis(p.axis),round(p.depth??0)]:null;}
function cell(c,m){return [box(c.box,m),port(c.port,m),c.radial?[vec(c.radial.center,m),axis(c.radial.axis),round(c.radial.radius),round(c.radial.innerRadius??0)]:null];}
const sort=a=>a.map(x=>JSON.stringify(x)).sort();
function partSignature(raw,m=false){
 const p=C.place(raw),id=m?mirrorPart(raw.part):raw.part;if(!Native.parts[id])throw Error('Unmapped native part.');
 return JSON.stringify([id,vec(p.position,m),sort(p.cells.map(c=>cell(c,m))),sort(p.ports.map(t=>port(t,m))),sort(p.studs.map(t=>[vec(t.center,m),vec(t.normal,m)])),sort(p.sockets.map(t=>[vec(t.center,m),vec(t.normal,m)])),p.rod?[p.rod.kind,vec(p.rod.center,m),axis(p.rod.axis),round(p.rod.length??0),box(p.rod.box,m)]:null]);
}
function signature(o,m=false){if(!o||!Array.isArray(o.added)||!Array.isArray(o.skins)||o.skins.length!==1)throw Error('One exact independently seated panel group required.');const q=o.added.filter(p=>o.skins.includes(p.id));if(q.length!==1||!['panel','curved-panel'].includes(P.byId[q[0].part]?.kind))throw Error('Nominal native panel identity required.');return JSON.stringify(o.added.map(p=>partSignature(p,m)).sort());}
function rootKeys(o){const added=new Set(o.added.map(p=>p.id));return o.roots.filter(r=>!added.has(r.host)).map(r=>r.host+':'+r.port);}
function combine(a,b){
 if(a===b||a.skins.length!==1||b.skins.length!==1||signature(a,true)!==signature(b,false))return null;
 const ids=a.added.concat(b.added).map(p=>p.id),keys=rootKeys(a).concat(rootKeys(b));if(new Set(ids).size!==ids.length||new Set(keys).size!==keys.length)return null;
 const ap=a.added.map(C.place),bp=b.added.map(C.place),ac=ap.flatMap(p=>p.cells),bc=bp.flatMap(p=>p.cells);if(ac.some(x=>bc.some(y=>C.cellOverlap(x,y))))return null;
 const hosts=[...new Set(a.hosts.concat(b.hosts))],skins=a.skins.concat(b.skins),metric={hit:a.metric.hit+b.metric.hit,outside:a.metric.outside+b.metric.outside,score:a.metric.score+b.metric.score};
 return {...a,part:a.part===b.part?a.part:a.part+'+'+b.part,added:a.added.concat(b.added),roots:a.roots.concat(b.roots),skins,hosts,rootCount:a.rootCount+b.rootCount,spread:Math.min(a.spread,b.spread),span:a.span+b.span,metric,mirrored:true,sig:[a.sig,b.sig].sort().join('|mirror|'),...flags};
}
function portfolio(singles,{cap=300}={}){
 if(!Number.isInteger(cap)||cap<0||cap>2500)throw Error('Bounded nominal mirror portfolio required.');const by=new Map(),found=[],used=new Set();for(const o of singles){const k=signature(o),a=by.get(k)??[];a.push(o);by.set(k,a);}
 for(const a of singles){const rows=by.get(signature(a,true))??[];for(const b of rows){if(a.sig.localeCompare(b.sig)>=0)continue;const q=combine(a,b);if(!q||used.has(q.sig))continue;used.add(q.sig);found.push(q);}}
 found.sort((a,b)=>b.metric.score-a.metric.score||b.spread-a.spread||b.span-a.span||a.sig.localeCompare(b.sig));return found.slice(0,cap);
}
return Object.freeze({mirrorPart,partSignature,signature,combine,portfolio});
});

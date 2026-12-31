/* Browser-ready connected model, projected exact nominal fastening cuts. A cut is hypothetical, not a physical test. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['connections','cad-bridge','car-nominal-support-paths','car-projected-beam-bridge','car-projected-seat-bridge','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNominalSupportPaths,root.TechnicProjectedBeamBridge,root.TechnicProjectedSeatBridge,root.TechnicAccessSHA256]));if(node)module.exports=api;else root.TechnicConnectedCutBridge=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,S,Bridge,Mixed,H){'use strict';
const A=(v,m)=>{if(!v)throw Error(m||'Invalid exact connected cut');};A.fail=m=>{throw Error(m);};
const hash=x=>H.hash(JSON.stringify(x)),flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,releaseEligible:false},sum=a=>a.reduce((n,x)=>n+x,0),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pair=(a,b)=>JSON.stringify([a,b].sort());
function projection(g,cut){
 A(g.validation.ok&&g.validation.components.length===1);const checked=g.cuts.find(x=>x.type===cut.type&&x.id===cut.id);
 A(checked&&same(checked,cut),'Projection must match a freshly derived original fastening cut');
 const excluded=new Set(cut.skipPart?[cut.skipPart]:[]),placed=new Set(g.placed.map(p=>p.id)),separated=new Set(cut.separated),out=new Map();
 A(separated.size&&[...separated].every(x=>placed.has(x)&&!excluded.has(x)&&!g.roots.has(x)));
 // Ignore mechanically unrelated targets (rim/tyre-only edges). Verify that
 // all other nominal fastening edges genuinely lie within their projected side.
 for(const id of placed)if(!excluded.has(id))out.set(id,separated.has(id)?1:0);
 for(const [k,r] of g.links){if(k===cut.skipLink||excluded.has(r.a)||excluded.has(r.b))continue;
 if(out.get(r.a)!==out.get(r.b))A.fail('Projection crosses an intact structural fastening pair');}
 A(new Set(out.values()).size===2);return out;
}
function crosses(o,partition){
 const ids=new Set(o.added.map(p=>p.id)),adj=new Map(),edge=(a,b)=>{if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a);};
 for(const r of o.roots){if(!ids.has(r.shaft)&&!ids.has(r.host))return false; if(!ids.has(r.shaft)&&!partition.has(r.shaft)||!ids.has(r.host)&&!partition.has(r.host))continue;edge(r.shaft,r.host);}
 const seen=new Set();
 for(const x of ids){if(seen.has(x))continue;const q=[x],sides=new Set();while(q.length){const y=q.pop();if(ids.has(y)){if(seen.has(y))continue;seen.add(y);for(const z of adj.get(y)??[])q.push(z);}else if(partition.has(y))sides.add(partition.get(y));}if(sides.size===2)return true;}
 return false;
}
function crossesEvery(o,partition){
 const ids=new Set(o.added.map(p=>p.id)),adj=new Map(),edge=(a,b)=>{if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a);};
 for(const r of o.roots){if(!ids.has(r.shaft)&&!ids.has(r.host))return false;if(!ids.has(r.shaft)&&!partition.has(r.shaft)||!ids.has(r.host)&&!partition.has(r.host))return false;edge(r.shaft,r.host);}
 const seen=new Set();for(const x of ids){if(seen.has(x))continue;const q=[x],sides=new Set();while(q.length){const y=q.pop();if(ids.has(y)){if(seen.has(y))continue;seen.add(y);for(const z of adj.get(y)??[])q.push(z);}else if(partition.has(y))sides.add(partition.get(y));}if(sides.size!==2)return false;}return seen.size===ids.size;
}
function exactCandidate(seed,o,projected=null){
 const old=C.validateAssembly(seed.placements),ids=new Set(o.added.map(p=>p.id));if(!old.ok||ids.size!==o.added.length||seed.placements.some(p=>ids.has(p.id))||seed.placements.length+o.added.length>C.MAX)return null;
 const placements=seed.placements.concat(o.added),validation=C.validateAssembly(placements);if(!validation.ok||validation.components.length!==1)return null;
 const prior=new Set(validation.mates.map(m=>JSON.stringify(m)));if(!old.mates.every(m=>prior.has(JSON.stringify(m))))return null;
 const actual=validation.mates.filter(m=>ids.has(m.host)||ids.has(m.shaft));if(actual.length!==o.roots.length||!o.roots.every(r=>actual.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 if(projected&&!crosses({added:o.added,roots:actual},projected))return null;
 if(!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return null;
 return {...seed,placements,validation,bom:C.billOfMaterials(placements),researchConnectedCutBridges:{groups:[...(seed.researchConnectedCutBridges?.groups??[]),{cutId:o.cutId??null,added:o.added.map(p=>p.id),oldRoots:o.roots,physicalFitCertified:false}]},physicalFitCertified:false,buildabilityPromoted:false};
}
function cutFocus(original,current){
 const old=new Map(original.cuts.map(c=>[c.type+'/'+c.id,c])),vulnerable={part:new Set(original.summary.vulnerablePartTargets),mate:new Set(original.summary.vulnerableMateTargets)};
 return current.cuts.map(c=>{const excess=c.lost.filter(id=>!old.get(c.type+'/'+c.id)?.lost.includes(id)),newTargets=c.lost.filter(id=>!vulnerable[c.type].has(id));return {c,weight:Math.max(0,c.count-original.summary[c.type==='part'?'maxPartLoss':'maxMateLoss'])+3*excess.length+8*newTargets.length,excess,newTargets};}).filter(x=>x.weight>0).sort((a,b)=>b.weight-a.weight||a.c.id.localeCompare(b.c.id));
}
function enumerate(seed,g,cut,tag,{maxPoses=200000,maxMixedPoses=100000,maxOptions=18000,maxMixedOptions=8000,allowHost=()=>true,near=()=>true,reserveFits=()=>true}={}){
 const partition=projection(g,cut),used=new Set(g.validation.mates.filter(m=>Number.isInteger(m.port)).map(m=>m.host+':'+m.port)),free=g.placed.filter(p=>partition.has(p.id)&&allowHost(p.id)).flatMap(p=>p.ports.filter(q=>q.type==='round'&&q.depth===1&&!used.has(q.id))),outside=free.filter(q=>partition.get(q.owner)===0),inside=free.filter(q=>partition.get(q.owner)===1),distance=(a,b)=>a.center.reduce((n,x,i)=>n+(x-b.center[i])**2,0),required=inside.filter(a=>outside.some(b=>distance(a,b)<=256)).map(p=>p.id);
 const beam=required.length?Bridge.enumerate(seed.placements,{cutPartition:partition,requiredHosts:required,tag:tag+'-beam',maxPoses,maxOptions,allowHost,near,reserveFits}):{options:[],groups:[],stats:{required:0}};
 const mixes=['mixed','plate'].map(mode=>Mixed.enumerate(seed.placements,{cutPartition:partition,mode,tag:tag+'-'+mode,maxPoses:maxMixedPoses,maxOptions:maxMixedOptions,allowHost,near,reserveFits}));
 const all=[...beam.options.map(o=>({...o,family:'beam'})),...beam.groups.map(o=>({...o,family:'beam-mirror'})),...mixes.flatMap(mix=>[...mix.options.map(o=>({...o,family:o.kind})),...mix.groups.map(o=>({...o,family:o.kind+'-mirror'}))])],seen=new Set(),options=[];
 for(const o of all){if(!crosses(o,partition))continue;const sig=hash(o.added.map(p=>[p.part,p.position,p.axis,p.along]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));if(seen.has(sig))continue;seen.add(sig);options.push({...o,sig,cutId:cut.id,partition});}
 return {options,stats:{cut:cut.id,beam:beam.stats,mixed:mixes.map(mix=>mix.stats),insideBores:inside.length,outsideBores:outside.length,required:required.length,stock:options.length}};
}
const stock=new Set([...Bridge.stock,...Mixed.plates,'2780','32000']);
function targetRisk(g){const out=new Map(g.targets.map(id=>[id,{part:0,mate:0}]));for(const c of g.cuts)for(const id of c.lost){const r=out.get(id);A(r&&c.type in r);r[c.type]++;}return out;}
function targetCompare(before,after){const a=targetRisk(before),b=targetRisk(after);A(a.size===b.size&&[...a.keys()].every(id=>b.has(id)),'Original root/target scope mismatch');const regressions=[],gains=[];for(const [id,x] of a){const y=b.get(id);if(y.part>x.part||y.mate>x.mate)regressions.push({id,before:x,after:y});else if(y.part<x.part||y.mate<x.mate)gains.push({id,before:x,after:y});}return {nonRegression:!regressions.length,regressions,gains,targets:a.size,physicalFitCertified:false};}
function riskFocus(g,limit=3){A(Number.isInteger(limit)&&limit>=1&&limit<=5);const list=g.cuts.filter(c=>c.count>0).sort((a,b)=>b.count-a.count||Number(b.type==='part')-Number(a.type==='part')||a.id.localeCompare(b.id)),seen=new Set(),out=[];for(const c of list){const key=JSON.stringify(c.separated);if(seen.has(key))continue;seen.add(key);out.push({c,weight:c.count*(c.type==='part'?3:1)});if(out.length>=limit)break;}return out;}
const featureRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']);
function hostAllowed(layout){const appearance={...layout.exteriorSkin?.appearance,...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedSet=new Set([...(layout.researchWindowInsert?.skinIds??[]),...Object.keys(appearance).filter(id=>featureRoles.has(appearance[id]))]);return id=>!protectedSet.has(id);}
function replay(layout,g,o){
 if(!o||!Array.isArray(o.added)||!Array.isArray(o.roots)||o.added.length<1||o.added.length>8||o.roots.length<2||o.added.some(p=>!stock.has(p.part)||p.colour_key!=='unspecified'||!p.id.startsWith('connected-cut-')))return null;
 const cut=g.cuts.find(c=>c.id===o.cutId&&c.type===o.cutType);if(!cut)return null;
 const addIds=new Set(o.added.map(p=>p.id)),allow=hostAllowed(layout);if(o.roots.some(m=>[m.host,m.shaft].some(id=>!addIds.has(id)&&!allow(id))))return null;
 const projected=projection(g,cut);if(!crossesEvery(o,projected))return null;const next=exactCandidate(layout,o,projected);if(!next)return null;
 const check=S.graph(next.placements,[...g.roots],g.targets),topology=S.compare(g,check),risk=targetCompare(g,check);if(!topology.eligible||!risk.nonRegression)return null;
 const e=next.exteriorSkin??{},ids=[...(e.partIds??[]),...o.added.map(p=>p.id)],braceIds=o.added.filter(p=>p.part!=='2780').map(p=>p.id),record={mode:'connected-cut-stock-reinforcement',cutType:cut.type,cutId:cut.id,partIds:o.added.map(p=>p.id),braceIds,roots:o.roots,physicalFitCertified:false};
 next.exteriorSkin={...e,partIds:ids,groups:[...(e.groups??[]),record],appearance:{...e.appearance,...Object.fromEntries(braceIds.map(id=>[id,'body']))},addedParts:ids.length};
 return {candidate:next,graph:check,topology,risk,record};
}
function propose(layout,g,tag,{focusLimit=3,cap=128,maxPoses=120000,maxMixedPoses=65000,maxOptions=10000,maxMixedOptions=4000,near=()=>true,reserveFits=()=>true}={}){
 A(Number.isInteger(cap)&&cap>=1&&cap<=384&&/^connected-cut-[a-zA-Z0-9.-]{1,35}$/.test(tag),'Invalid connected-cut search bound');const focus=riskFocus(g,focusLimit),projections=focus.map(x=>({...x,partition:projection(g,x.c)})),all=[],stats=[];
 for(const [i,x] of focus.entries()){const e=enumerate(layout,g,x.c,tag+'-'+i,{maxPoses,maxMixedPoses,maxOptions,maxMixedOptions,near,reserveFits,allowHost:hostAllowed(layout)});stats.push(e.stats);for(const o of e.options){if(o.added.length>8||!crossesEvery(o,projections[i].partition))continue;const benefit=sum(projections.filter(y=>crosses(o,y.partition)).map(y=>y.weight));all.push({...o,cutType:x.c.type,benefit});}}
 all.sort((a,b)=>b.benefit-a.benefit||a.added.length-b.added.length||a.sig.localeCompare(b.sig));const seen=new Set(),chosen=[],bins=new Map(),push=o=>{if(chosen.length<cap&&!seen.has(o.sig)){chosen.push(o);seen.add(o.sig);}};
 for(const o of all){const k=[o.cutType,o.cutId,o.family,o.added[0].part,Math.floor(o.added[0].position[0]/5),Math.floor(o.added[0].position[1]/3),Math.floor(Math.abs(o.added[0].position[2])/3)].join('/');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}
 for(const o of all.slice(0,Math.ceil(cap/2)))push(o);for(let i=0;chosen.length<cap;i++){let any=false;for(const row of bins.values())if(row[i]){any=true;push(row[i]);}if(!any)break;}
 return {options:chosen,stats:{focus:focus.map(x=>({type:x.c.type,id:x.c.id,lost:x.c.count,weight:x.weight})),enumeration:stats,all:all.length,retained:chosen.length,spatialFamilies:bins.size},...flags};
}
return Object.freeze({projection,crosses,crossesEvery,exactCandidate,cutFocus,enumerate,targetCompare,riskFocus,hostAllowed,replay,propose});
});

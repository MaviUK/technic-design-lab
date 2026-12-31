/* Generic exact stock structural simplification planner. Same original
 * fastening roots, mapped original targets, native cells and all mates.
 * Source, access, independent CAD, loads and real fit are separate gates. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['connections','car-riser-stock-coalescence','car-nominal-body-articulation-audit','car-nominal-support-paths','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicRiserStockCoalescence,root.TechnicNominalBodyArticulationAudit,root.TechnicNominalSupportPaths,root.TechnicAccessSHA256]));if(node)module.exports=api;else root.TechnicRiserStructuralPlanner=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,J,S,H){'use strict';
const flags={physicalFitCertified:false,loadedMotionCertified:false,sourceContinuousMotionAccepted:false,independentCADAccepted:false,releaseEligible:false},hash=x=>H.hash(JSON.stringify(x)),unique=a=>[...new Set(a)],assert=(v,m)=>{if(!v)throw Error(m||'Invalid structural optimization input');};
function counts(g){const rows=new Map(g.targets.map(id=>[id,{part:0,mate:0}]));for(const c of g.cuts)for(const id of c.lost){const r=rows.get(id);assert(r&&c.type in r);r[c.type]++;}return rows;}
function mappedSupport(before,after,mapping){const a=counts(before),b=counts(after),rows=[...a].map(([id,x])=>{const mapped=mapping[id]??id,y=b.get(mapped);assert(y,'Original target disappeared');return {id,mapped,before:x,after:y,nonRegression:y.part<=x.part&&y.mate<=x.mate};});return {nonRegression:rows.every(x=>x.nonRegression),regressed:rows.filter(x=>!x.nonRegression),targetCount:rows.length,partCutsBefore:rows.reduce((n,x)=>n+x.before.part,0),partCutsAfter:rows.reduce((n,x)=>n+x.after.part,0),mateCutsBefore:rows.reduce((n,x)=>n+x.before.mate,0),mateCutsAfter:rows.reduce((n,x)=>n+x.after.mate,0),...flags};}
function eligible(layout){
 const modes=new Set(['partial-or-mixed-level-native-slope-seats','mixed-level-four-zone-stock-skin']),by=new Map(layout.placements.map(p=>[p.id,p])),e=layout.exteriorSkin??{},active=(e.groups??[]).filter(g=>modes.has(g.mode)),protectedIds=new Set([...Object.keys({...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance,...e.appearance}),...(layout.researchWindowInsert?.skinIds??[])]),ids=new Map();
 const add=id=>{if(by.get(id)?.part==='3024'&&!protectedIds.has(id))ids.set(id,(ids.get(id)??0)+1);};
 for(const g of active){if(!Array.isArray(g.partIds)||!Array.isArray(g.seats)||!Array.isArray(g.roots))continue;
  if(g.mode==='partial-or-mixed-level-native-slope-seats'){if(!Array.isArray(g.slopeIds))continue;for(const s of g.seats){if(s.steps!==1||typeof s.riserId!=='string'||!g.partIds.includes(s.riserId)||!g.slopeIds.includes(s.slopeId)||!by.has(s.host)||!by.has(s.slopeId))continue;add(s.riserId);}}
  else{if(!Array.isArray(g.skinIds)||g.skinIds.some(id=>!by.has(id)))continue;for(const id of g.partIds){const lower=g.roots.filter(x=>x.type==='stud-clutch'&&x.host===id&&by.has(x.shaft)),upper=g.roots.filter(x=>x.type==='stud-clutch'&&x.shaft===id&&by.has(x.host));if(lower.length===1&&upper.length===1)add(id);}}
 }return new Set([...ids].filter(([,n])=>n===1).map(([id])=>id));
}
function plans(groups,before,{width=48,max=16}={}){
 assert(Number.isInteger(width)&&width>=1&&width<=128&&Number.isInteger(max)&&max>=1&&max<=64,'Invalid search bound');
 const oldFlags=new Set(before.articulation.summary.possibleIdealisedRotationTargets),links=new Map();
 for(const m of before.graph.validation.mates){if(!links.has(m.host))links.set(m.host,new Set());if(!links.has(m.shaft))links.set(m.shaft,new Set());links.get(m.host).add(m.shaft);links.get(m.shaft).add(m.host);}
 const ranked=groups.map((g,i)=>({g,i,flagged:unique(g.oldIds.flatMap(id=>[id,...(links.get(id)??[])])).filter(id=>oldFlags.has(id))})).sort((a,b)=>b.flagged.length-a.flagged.length||b.g.items.length-a.g.items.length||a.g.signature.localeCompare(b.g.signature));
 let frontier=[{groups:[],ids:new Set(),touched:new Set(),gain:0,sig:''}];
 const cmp=(a,b)=>b.gain-a.gain||b.touched.size-a.touched.size||a.sig.localeCompare(b.sig);
 for(const {g,flagged} of ranked){const add=[];for(const p of frontier){if(g.oldIds.some(id=>p.ids.has(id)))continue;const ids=new Set([...p.ids,...g.oldIds]),touched=new Set([...p.touched,...flagged]),gs=p.groups.concat(g),sig=gs.map(x=>x.signature).sort().join('|');add.push({groups:gs,ids,touched,gain:p.gain+g.items.length,sig});}const seen=new Set();frontier=frontier.concat(add).sort(cmp).filter(p=>!seen.has(p.sig)&&(seen.add(p.sig),true)).slice(0,width);}
 const candidates=frontier.filter(p=>p.groups.length).sort(cmp),chosen=[],seen=new Set(),take=p=>{if(p&&chosen.length<max&&!seen.has(p.sig)){seen.add(p.sig);chosen.push(p);}};
 // Keep more than one cardinality when the nominal risk gate forbids a large
 // substitution. A near-full plan must not hide the safe single-group path.
 for(const p of candidates.slice(0,Math.max(1,Math.floor(max/2))))take(p);
 for(const n of unique(candidates.map(p=>p.groups.length)).sort((a,b)=>b-a))take(candidates.find(p=>p.groups.length===n));
 for(const q of ranked){const g=q.g;take({groups:[g],ids:new Set(g.oldIds),touched:new Set(q.flagged),gain:g.items.length,sig:g.signature});}
 for(const p of candidates)take(p);
 return chosen.map(({groups,gain,sig})=>({groups,gain,sig}));
}
function prepare(raw,roots,targets=null){const graph=S.graph(raw,roots,targets),articulation=J.audit(raw,roots,{targets:graph.targets});return {graph,articulation,roots,targets:graph.targets,originalHash:hash(raw)};}
function check(raw,plan,before){
 assert(hash(raw)===before.originalHash,'Original placement identity changed');const merged=M.merge(raw,plan.groups);if(!merged)return null;const changed=new Set(plan.groups.flatMap(g=>g.oldIds)),mapping=merged.mapped,targets=unique(before.targets.map(id=>mapping[id]??id));
 if(before.roots.some(id=>changed.has(id)))return null;
 const after=J.audit(merged.placements,before.roots,{targets}),oldFlags=new Set(before.articulation.summary.possibleIdealisedRotationTargets),newFlags=new Set(after.summary.possibleIdealisedRotationTargets),cleared=[...oldFlags].filter(id=>!newFlags.has(mapping[id]??id)),regressed=before.targets.filter(id=>!oldFlags.has(id)&&newFlags.has(mapping[id]??id));
 const common=before.targets.filter(id=>!changed.has(id)),full=S.graph(merged.placements,before.roots,targets),risk=common.length?S.compare(S.graph(raw,before.roots,common),S.graph(merged.placements,before.roots,common)):{nonRegression:true},mapped=mappedSupport(before.graph,full,mapping);
 const checks={exactMates:merged.mappedOriginalMatesExact&&merged.nominalCellUnionUnchanged,articulation:cleared.length>0&&!regressed.length,retainedSupport:risk.nonRegression,mappedSupport:mapped.nonRegression};
 return {plan,merged,originalHash:before.originalHash,candidateHash:hash(merged.placements),rootIds:before.roots,targetIds:before.targets,mappedTargets:targets,oldFlags:oldFlags.size,newFlags:newFlags.size,cleared,regressed,risk,mappedSupport:mapped,checks,eligible:Object.values(checks).every(Boolean),...flags};
}
function propose(raw,roots,ids,{targets=null,width=48,maxPlans=12,maxAccepted=3,progress=()=>{}}={}){
 assert(Array.isArray(raw)&&ids instanceof Set&&[...ids].every(id=>!roots.includes(id)),'Valid active exact riser scope required');if(!ids.size)return {accepted:[],enumeration:{eligibleSingles:0,options:0,groups:0,self:0},diagnostics:[],originalHash:hash(raw),...flags};const before=prepare(raw,roots,targets),e=M.enumerate(raw,ids),queue=plans(e.groups,before,{width,max:maxPlans}),accepted=[],diagnostics=[];
 for(const p of queue){const v=check(raw,p,before);const d={groups:p.groups.length,removed:p.gain,merged:!!v,checks:v?.checks??null,cleared:v?.cleared.length??0,regressed:v?.regressed.length??0,oldFlags:v?.oldFlags??before.articulation.summary.possibleIdealisedRotationTargets.length,newFlags:v?.newFlags??null,mappedSupportRegressions:v?.mappedSupport.regressed.map(x=>x.id)??[]};diagnostics.push(d);progress(d);if(v?.eligible)accepted.push(v);if(accepted.length>=maxAccepted)break;}
 accepted.sort((a,b)=>b.cleared.length-a.cleared.length||a.merged.placements.length-b.merged.placements.length||a.plan.sig.localeCompare(b.plan.sig));
 return {accepted,enumeration:e.stats,diagnostics,originalHash:before.originalHash,...flags};
}
return Object.freeze({eligible,plans,prepare,check,propose,mappedSupport});
});

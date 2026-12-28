/* Bounded local nominal sequence witness: does not replace complete model replay. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(node?require('./connections'):root.TechnicConnections,node?require('./cad-rigid-access'):root.TechnicCadRigidAccess,node?require('./car-access-sha256'):root.TechnicAccessSHA256);if(node)module.exports=api;else root.TechnicLocalFasciaAccess=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,Core,H){
'use strict';const R=Core.create(H.hash);
const stats={checks:0,accepted:0,rejected:0,localPartsMax:0,reasons:{}};const fail=k=>{stats.rejected++;stats.reasons[k]=(stats.reasons[k]||0)+1;return false;};
function check(raw,validation,fascia,changed){
 stats.checks++;if(!changed.length){stats.accepted++;return true;}
 const by=new Map(raw.map(p=>[p.id,p])),neighbors=new Map(raw.map(p=>[p.id,new Set()]));
 for(const m of validation.mates){neighbors.get(m.shaft)?.add(m.host);neighbors.get(m.host)?.add(m.shaft);}
 // Take the closure through all fascia parts, including their actual old hosts;
 // existing old roots do not drag in the entire body unless a rod needs its other seated host.
 // A frame touched by two fascia groups links them into one local witness.
 const selected=new Set(changed),queue=[...changed],expanded=new Set();
 while(queue.length){const id=queue.pop();if(expanded.has(id))continue;expanded.add(id);
  const p=by.get(id);if(!p)return fail('missing-placement');const k=C.place(p).def.kind;
  for(const other of neighbors.get(id)||[]){
   const include=fascia.has(id)||fascia.has(other)||['pin','stud-pin','axle'].includes(k);
   if(include&&!selected.has(other)){selected.add(other);queue.push(other);}
  }
  if(selected.size>72)return fail('local-capacity');
 }
 const unseen=new Set(selected);
 while(unseen.size){
   const first=unseen.values().next().value,group=new Set([first]),pending=[first];unseen.delete(first);
   while(pending.length){for(const id of neighbors.get(pending.pop())||[])if(unseen.has(id)){unseen.delete(id);group.add(id);pending.push(id);}}
   const parts=raw.filter(p=>group.has(p.id));stats.localPartsMax=Math.max(stats.localPartsMax,parts.length);
   const v=C.validateAssembly(parts);if(!v.ok)return fail('local-static-'+v.issues[0]?.code);
   let report;try{report=R.analyse(parts);}catch(e){return fail('local-analysis');}
   if(report.status!=='conditional-nominal-rigid-sequence-found')return fail('local-access-'+(report.stats?.residualParts??'unknown'));
   // analyse performs exact internal replay; final whole-model independent acceptance is still required.
 }
 stats.accepted++;return true;
}
return Object.freeze({check,stats:()=>JSON.parse(JSON.stringify(stats))});
});

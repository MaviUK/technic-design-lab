/* Connected original contour crossover, preserving every incumbent placement. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-exterior-skin'):root.TechnicCarExteriorSkin,local?require('./car-accuracy'):root.TechnicCarAccuracy,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-exact-source-evaluator'):root.TechnicExactSourceEvaluator,local?require('./cad-graft-source-clash'):root.TechnicGraftSourceClash,local?require('./car-candidate-access'):root.TechnicCandidateAccess);if(local)module.exports=api;else root.TechnicBodyGraft=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Accuracy,Shape,Nine,Exact,Clash,Access){'use strict';
const A=(x)=>{if(!x)throw Error('Retained assembly or candidate evidence changed.');};
const key=p=>JSON.stringify([p.part,p.position,p.axis,p.along,p.colour_key]),mateKey=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),copy=x=>JSON.parse(JSON.stringify(x));
function groupCandidates(l){const ids=new Set(l.placements.map(p=>p.id)),out=[];function strings(x,set){if(typeof x==='string'&&ids.has(x))set.add(x);else if(Array.isArray(x))x.forEach(v=>strings(v,set));else if(x&&typeof x==='object')Object.values(x).forEach(v=>strings(v,set));}
 for(const [name,k] of [['upperBodywork','modules'],['scaleBodywork','courses'],['scaleBodywork','arches'],['endBodywork','roles'],['shellBodywork','panels'],...['exteriorSkin','sideRelaySkin','surfaceExtension','halfPinSkin','flankSkin','shapedSkin','supportedArches','widerRoof','widerDecks','taperedContours','supportedContours','quarterSkin','transitionSkin','endContours','endDeckTransitions','endCentreSkin','crossSectionSkin','bodyFirstCabin','archArcSkin'].map(k=>[k,'groups'])]){
  const rows=l[name]?.[k];if(!Array.isArray(rows))continue;const by=new Map();for(const [i,r] of rows.entries()){const id=name==='shellBodywork'&&(r.group!=null)?r.group:i;let s=by.get(id);if(!s){s=new Set();by.set(id,s);}strings(r,s);}for(const [i,s] of by)if(s.size)out.push({name:name+'-'+k+'-'+i,ids:[...s]});}
 return out;
}
function createDonor(l){const by=new Map(l.placements.map(p=>[p.id,p])),a=C.validateAssembly(l.placements),adj=new Map(l.placements.map(p=>[p.id,new Set()])),connectors=new Set();A(a.ok);for(const p of l.placements){const k=C.place(p).def.kind;if(['pin','stud-pin','axle','bush'].includes(k))connectors.add(p.id);}for(const m of a.mates){adj.get(m.host).add(m.shaft);adj.get(m.shaft).add(m.host);}const groups=groupCandidates(l);return {l,by,adj,groups,connectors,mates:a.mates};}
function mapShared(current,d){const exact=new Map(current.placements.map(p=>[key(p),p.id]));return new Map([...d.by].flatMap(([id,p])=>exact.has(key(p))?[[id,exact.get(key(p))]]:[]));}
function closure(d,group,shared){const set=new Set(group.ids.filter(id=>!shared.has(id)));if(!set.size)return null;
 // Shortest original connected paths to an exact common part. Keep only the
 // donor's actual supports, not a generated disconnected floating patch.
 for(const id of [...set]){let queue=[id],prev=new Map([[id,null]]),found=null;for(let i=0;i<queue.length;i++){const k=queue[i];if(shared.has(k)){found=k;break;}for(const x of d.adj.get(k)){if(prev.has(x))continue;prev.set(x,k);queue.push(x);}}if(found===null)return null;for(let k=found;k!==null;k=prev.get(k))if(!shared.has(k))set.add(k);}
 // A retained donor connector must be seated to every original adjacent
 // component in this proposed local graph (or to an exactly shared part).
 let changed=true;while(changed){changed=false;for(const id of [...set])if(d.connectors.has(id))for(const x of d.adj.get(id))if(!shared.has(x)&&!set.has(x)){set.add(x);changed=true;}if(set.size>90)return null;}
 return set;
}
function trial(current,d,group,shared){const set=closure(d,group,shared);if(!set||current.placements.length+set.size>C.MAX)return {reason:'nothing or budget'};const map=new Map(shared),existing=new Set(current.placements.map(p=>p.id));for(const id of set){const name='graft-'+id;if(existing.has(name))return {reason:'id collision'};map.set(id,name);}const added=d.l.placements.filter(p=>set.has(p.id)).map(p=>({...copy(p),id:map.get(p.id)}));if(!added.some(p=>!d.connectors.has([...map].find(([k,id])=>id===p.id)?.[0])))return {reason:'connectors only'};
 const placements=[...current.placements,...added],v=C.validateAssembly(placements);if(!v.ok)return {reason:v.issues[0]?.code??'invalid',issue:v.issues[0]};
 const original=C.validateAssembly(current.placements),keys=new Set(v.mates.map(mateKey));if(original.mates.some(m=>!keys.has(mateKey(m))))return {reason:'lost incumbent mate'};
 // Match donor internal or shared original mate endpoints and type in the
 // actual resulting graph. No unsecured imported connector is accepted.
 for(const m of d.mates){if(!map.has(m.host)||!map.has(m.shaft)||!set.has(m.host)&&!set.has(m.shaft))continue;const h=map.get(m.host),s=map.get(m.shaft);if(!v.mates.some(p=>p.type===m.type&&p.host===h&&p.shaft===s))return {reason:'lost donor mate'};}
 const app={...current.exteriorSkin?.appearance};for(const id of set)if(Skin.isBodyPaint(d.l,C.place(d.by.get(id))))app[map.get(id)]='body';const next={...current,placements,validation:v,bom:C.billOfMaterials(placements),exteriorSkin:{...current.exteriorSkin,appearance:app},largeBodyRefinement:{groups:[...(current.largeBodyRefinement?.groups||[]),{source:group.name,ids:added.map(p=>p.id)}],physicalFitCertified:false,releaseEligible:false}};
 return {next,added:added.length};}
async function run(b,prepared,meshes,progress=()=>{},options={}){const inc=b.incumbent,donor=createDonor(b.candidate);A(JSON.stringify(inc.target)===JSON.stringify(b.candidate.target));A(JSON.stringify(inc.mount)===JSON.stringify(b.candidate.mount));A(Accuracy.protectExterior(inc,inc,Skin));const required=['front','left','rear','overhead'];A(required.every(id=>prepared.frames.some((f,i)=>f.pose.id===id&&prepared.refs[i]?.basis==='uploaded-photo'&&prepared.registered[i]&&!prepared.registered[i].clipped&&prepared.registered[i].mask.some(Boolean))));
 const nominal=Nine.sourceEvaluator(prepared),exact=Exact.create(prepared,meshes,inc.mount.groundPlaneStuds??0),source=x=>exact.score(x),baseScore=source(inc),clash=Clash.create(meshes),continuity=Skin.continuityEvaluator(inc),stats={},accepted=[];let current=inc,last=baseScore;A(required.every(id=>baseScore.views.some(v=>v.id===id&&v.basis==='uploaded-photo'&&v.overlapPixels!==null&&Number.isFinite(v.iouPercent))));
 for(let pass=0;pass<3;pass++){let added=0;
 let groups=donor.groups;
 if(options.rankBySource){
   const shared=mapShared(current,donor),ranked=[];
   for(const g of groups){
     const s=closure(donor,g,shared);if(!s||current.placements.length+s.size>C.MAX)continue;
     const parts=donor.l.placements.filter(p=>s.has(p.id)).map(p=>({...p,id:'graft-'+p.id}));
     if(!parts.length||parts.some(p=>current.placements.some(q=>q.id===p.id)))continue;
     try{const r=exact.rankAdditions(current,parts),gain=r.gain;if(r.eligible&&Number.isFinite(gain)&&gain>0)ranked.push({g,gain,parts:parts.length});}catch(e){stats['rank:'+e.message]=(stats['rank:'+e.message]||0)+1;}
   }
   ranked.sort((a,b)=>b.gain-a.gain||a.parts-b.parts||a.g.name.localeCompare(b.g.name));groups=ranked.map(x=>x.g);
   progress('Exact contour ranking pass '+(pass+1)+': '+groups.length+' fixed-view beneficial proposals.');
 }
 for(const g of groups){const shared=mapShared(current,donor),p=trial(current,donor,g,shared);let reason=p.reason;if(p.next){const n=p.next;if(!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged)reason='native mapping';else if(!Accuracy.protectExterior(inc,n,Skin)||!Accuracy.protectExterior(current,n,Skin))reason='protected exterior';else if(!Shape.preservesRegions(Shape.regionalReview(current).regions,Shape.regionalReview(n).regions))reason='fixed regions';else if(!continuity.compare(inc,n,{exact:false}).eligible)reason='continuity';else if(!nominal.compare(current,n).eligible)reason='nominal reference';else{const q=source(n),gate=Nine.compareSourceScores(last,q);if(!gate.eligible)reason='exact reference';else if(!gate.views.some(x=>x.after>x.before))reason='no strict reference gain';else if(!clash.screen(current.placements,n.placements).eligible)reason='new source surface intersection';else{current=n;last=q;added+=p.added;accepted.push({label:g.name,parts:p.added,gate});progress('Retained '+current.placements.length+' parts; '+accepted.length+' connected contour groups accepted.');}}}
 if(reason)stats[reason]=(stats[reason]||0)+1;
 }if(!added)break;}
 const final=Nine.compareSourceScores(baseScore,last);A(final.eligible&&Accuracy.preservesSeed(inc,current)&&Accuracy.protectExterior(inc,current,Skin));if(current.placements.length===inc.placements.length)return {candidate:null,summary:{original:inc.placements.length,donor:b.candidate.placements.length,final:inc.placements.length,groups:donor.groups.length,accepted,stats,exactSource:final,physicalFitCertified:false,releaseEligible:false}};
 const access=await Access.review({id:'large-body-refinement',placements:current.placements},progress),replayed=access.report.status===Access.complete&&!!access.chaptersLdr;
 const sourceClash=clash.screen(inc.placements,current.placements);A(sourceClash.eligible);return {candidate:replayed?current:null,access:replayed?access:null,summary:{sourceClash,original:inc.placements.length,donor:b.candidate.placements.length,final:current.placements.length,groups:donor.groups.length,accepted,stats,exactSource:final,access:{status:access.report.status,chapters:access.report.chapters.length,replayed},physicalFitCertified:false,releaseEligible:false}};
}
return Object.freeze({run,groupCandidates,createDonor,trial,mapShared});
});

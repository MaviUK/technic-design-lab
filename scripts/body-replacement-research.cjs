/* Private original body substitution research. Never remove mounted seed
 * or unrelated unclassified parts. Retained parts/mates and the fixed
 * measured reference remain unchanged. No production route. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),Skin=require('../car-exterior-skin'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),G=require('../car-body-graft'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access');
const mates=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),copy=x=>JSON.parse(JSON.stringify(x));
const fields=[['upperBodywork','modules'],['scaleBodywork','courses'],['scaleBodywork','arches'],['endBodywork','roles'],['shellBodywork','panels'],...['exteriorSkin','sideRelaySkin','surfaceExtension','halfPinSkin','flankSkin','shapedSkin','supportedArches','widerRoof','widerDecks','taperedContours','supportedContours','quarterSkin','transitionSkin','endContours','endDeckTransitions','endCentreSkin','crossSectionSkin','bodyFirstCabin','archArcSkin'].map(k=>[k,'groups'])];
function references(x,ids){return typeof x==='string'?ids.has(x):Array.isArray(x)?x.some(v=>references(v,ids)):x&&typeof x==='object'?Object.values(x).some(v=>references(v,ids)):false;}
function strip(l,removed){const out={...l,placements:l.placements.filter(p=>!removed.has(p.id))};for(const [name,k] of fields){if(!Array.isArray(l[name]?.[k]))continue;out[name]={...out[name],[k]:l[name][k].filter(v=>!references(v,removed))};}out.exteriorSkin={...out.exteriorSkin,appearance:Object.fromEntries(Object.entries(l.exteriorSkin?.appearance??{}).filter(([id])=>!removed.has(id)))};out.validation=C.validateAssembly(out.placements);out.bom=C.billOfMaterials(out.placements);return out;}
function dependencyClosure(inc,seed,body,initial){
 const protectedIds=new Set(seed.placements.map(p=>p.id)),grouped=new Set(body.groups.flatMap(g=>g.ids)),drop=new Set(),allowed=id=>!protectedIds.has(id)&&(grouped.has(id)||body.connectors.has(id));
 function mark(id){if(drop.has(id))return true;if(!allowed(id))return false;drop.add(id);return true;}
 if(!initial.length||!initial.every(mark))return null;
 for(let pass=0;pass<8;pass++){const before=drop.size;
   for(const g of body.groups)if(g.ids.some(id=>drop.has(id)))for(const id of g.ids)if(!protectedIds.has(id)&&!mark(id))return null;
   for(const id of [...drop])for(const q of body.adj.get(id)||[])if(body.connectors.has(q)&&!protectedIds.has(q)&&!mark(q))return null;
   const seen=new Set(protectedIds),queue=[...seen];for(let i=0;i<queue.length;i++)for(const q of body.adj.get(queue[i])||[])if(!drop.has(q)&&!seen.has(q)){seen.add(q);queue.push(q);}
   for(const p of inc.placements)if(!seen.has(p.id)&&!mark(p.id))return null;
   if(drop.size>60)return null;if(drop.size===before){const l=strip(inc,drop);return l.validation.ok?{drop,l}:null;}
 }return null;
}
function conflicts(inc,donor,issues){const existing=new Set(inc.placements.map(p=>p.id)),out=new Set();for(const i of issues||[]){if(!i.parts?.some(id=>!existing.has(id)))continue;if(['BODY_OVERLAP','SHAFT_OVERLAP','INCOMPATIBLE_INTERSECTION'].includes(i.code)){for(const id of i.parts)if(existing.has(id))out.add(id);}else if(i.code==='PORT_OCCUPIED'){for(const id of i.parts.slice(0,2))if(existing.has(id))out.add(id);}}return [...out];}
function retainedMates(inc,next,drop){const v=C.validateAssembly(next.placements);if(!v.ok)return false;const keys=new Set(v.mates.map(mates)),by=new Map(next.placements.map(p=>[p.id,JSON.stringify(p)]));return inc.placements.every(p=>drop.has(p.id)?!by.has(p.id):by.get(p.id)===JSON.stringify(p))&&C.validateAssembly(inc.placements).mates.filter(m=>!drop.has(m.host)&&!drop.has(m.shaft)).every(m=>keys.has(mates(m)));}
async function run(model,study){
 const seed=model.base,inc=model.result,donor=G.createDonor(study.candidate),body=G.createDonor(inc);A(Accuracy.preservesSeed(seed,inc));A.deepEqual(inc.placements,study.incumbent.placements);A.deepEqual(inc.target,study.candidate.target);A.deepEqual(inc.mount,study.candidate.mount);
 const source={side:{profile:model.profiles.side,basis:'uploaded-photo'},top:{profile:model.profiles.top,basis:'uploaded-photo'},front:{profile:model.profiles.endProfiles.front,basis:'uploaded-photo'},uploadedEndRole:'front',oppositeEnd:{profile:model.profiles.endProfiles.rear,basis:'uploaded-photo',role:'rear'},frontDirection:'left'},p=N.prepare(model.target,source),meshes=await Assets.load(async name=>new Response(fs.readFileSync(path.resolve(__dirname,'../cad-native-bundles',name.split('/').at(-1))))),exact=Exact.create(p,meshes,inc.mount.groundPlaneStuds??0),nominal=N.sourceEvaluator(p),clash=Clash.create(meshes),continuity=Skin.continuityEvaluator(inc),baseScore=exact.score(inc),stats={},winners=[];
 const tally=reason=>stats[reason]=(stats[reason]||0)+1;
 for(const group of donor.groups){
   const trial=G.trial(inc,donor,group,G.mapShared(inc,donor));const conflict=conflicts(inc,donor,trial.issues);if(!conflict.length){tally(trial.reason??'additive only');continue;}
   const closed=dependencyClosure(inc,seed,body,conflict);if(!closed){tally('protected seed or support dependency');continue;}
   const {drop,l}=closed,r=G.trial(l,donor,group,G.mapShared(l,donor));if(!r.next){tally('replacement '+r.reason);continue;}
   const n=r.next;if(!Accuracy.preservesSeed(seed,n)||!retainedMates(inc,n,drop)){tally('retained evidence');continue;}
   if(!Accuracy.protectExterior(inc,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(inc).regions,Shape.regionalReview(n).regions)||!continuity.compare(inc,n,{exact:false}).eligible){tally('protected exterior or continuity');continue;}
   if(!nominal.compare(inc,n).eligible){tally('nominal fixed views');continue;}
   const gate=exact.compare(inc,n);if(!gate.eligible||gate.guardedViews!==4||!gate.views.some(v=>v.after>v.before)){tally('exact fixed views');continue;}
   if(!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){tally('mapping');continue;}
   const s=clash.screen(inc.placements,n.placements,{allowRemoval:true});if(!s.eligible){tally('new source surface intersection');continue;}
   const gain=gate.views.filter(v=>!v.advisory).reduce((t,v)=>t+v.after-v.before,0)/gate.guardedViews,record={label:group.name,removed:[...drop],added:n.placements.filter(p=>!inc.placements.some(q=>q.id===p.id)).map(p=>p.id),parts:n.placements.length,gain,gate,sourceClash:s};
   winners.push({n,record});console.log('REPLACEMENT_GEOMETRY '+JSON.stringify(record));
 }
 winners.sort((a,b)=>b.record.gain-a.record.gain||a.record.removed.length-b.record.removed.length);let candidate=null,selected=null;
 for(const {n,record} of winners.slice(0,5)){const a=await Access.review({id:'replacement-research',placements:n.placements},console.log);if(a.report.status!==Access.complete||!a.chaptersLdr||a.report.stats.residualParts!==0){tally('instruction replay');continue;}candidate=n;selected={...record,access:{status:a.report.status,chapters:a.report.chapters.length,replayed:true}};break;}
 const summary={profile:model.profile,original:inc.placements.length,seed:seed.placements.length,donor:study.candidate.placements.length,groups:donor.groups.length,stats,geometricWinners:winners.length,selected,physicalFitCertified:false,releaseEligible:false};
 return {candidate,summary};
}
module.exports={dependencyClosure,conflicts,retainedMates,run};if(require.main===module)(async()=>{const dir=process.argv[2],out=process.argv[3],m=JSON.parse(fs.readFileSync(path.join(dir,'model.json'))),w=JSON.parse(fs.readFileSync(path.join(dir,'large-study.json'))),x=await run(m,w);fs.writeFileSync(path.join(out,'replacement.json'),JSON.stringify(x));if(x.candidate){const d=path.join(dir,'replacement');fs.mkdirSync(d,{recursive:true});fs.copyFileSync(path.join(dir,'model.json'),path.join(d,'model.json'));fs.writeFileSync(path.join(d,'large-study.json'),JSON.stringify({candidate:x.candidate,incumbent:m.result}));}console.log('REPLACEMENT_FINAL '+JSON.stringify(x.summary));})().catch(e=>{console.error(e);process.exitCode=1;});
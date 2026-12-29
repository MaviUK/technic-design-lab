/* Compare alternative results only after independent main-thread evidence checks.
 * Ranking uses the same uploaded-photo frames, never the held-out cameras.
 * "Fewest added pieces" is a part count, not a cost or build-difficulty promise. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./car-broad-shell-evidence'):root.TechnicBroadShellEvidence,l?require('./car-access-sha256'):root.TechnicAccessSHA256);if(l)module.exports=api;else root.TechnicBroadShellPortfolio=api;})(typeof globalThis!=='undefined'?globalThis:this,function(E,H){'use strict';
const ids=['front','left','rear','overhead'],routes=['portfolio','two-rail','direct'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=a=>H.hash(JSON.stringify(a)),sum=a=>a.reduce((n,v)=>n+v,0);
function stats(r){
 const s=r.summary,raw=ids.map(id=>s.source.foreground.views.find(v=>v.id===id).after),nominal=ids.map(id=>s.source.views.find(v=>v.id===id).after),deep=ids.map(id=>{const q=s.gap.rows.find(v=>v.id===id);return q.before.deep-q.after.deep;});
 return {parts:s.ending,added:s.ending-s.starting,chapters:s.chapterCount,raw,nominal,deep,deepRecovered:sum(deep),meanRaw:sum(raw)/4,worstRaw:Math.min(...raw)};
}
function objective(s){return [...s.raw,...s.nominal,...s.deep,-s.added];}
function dominates(a,b){const x=objective(a),y=objective(b);return x.every((v,i)=>v>=y[i])&&x.some((v,i)=>v>y[i]);}
function fidelity(a,b){return b.stats.worstRaw-a.stats.worstRaw||b.stats.meanRaw-a.stats.meanRaw||b.stats.deepRecovered-a.stats.deepRecovered||a.stats.added-b.stats.added||a.key.localeCompare(b.key);}
function efficient(a,b){return a.stats.added-b.stats.added||fidelity(a,b);}
function compare(job,results){
 if(!Array.isArray(results)||results.length>routes.length)throw Error('At most one result for each available broad-panel strategy.');
 const labels=new Set(),valid=[],rejected=[];
 for(const entry of results){
  const strategy=entry?.strategy,r=entry?.result;
  if(!routes.includes(strategy)||labels.has(strategy))throw Error('Missing or duplicate broad shell strategy.');
  labels.add(strategy);const scoped={...job,strategy};
  try{
   if(!r?.candidate){E.withheld(scoped,r);rejected.push({strategy,reason:r.summary.reason});continue;}
   if(E.verify(scoped,r)!==true)throw Error('Independent local evidence did not accept the design.');
   const s=stats(r);if(!Number.isInteger(s.added)||s.added<=0||s.deepRecovered<=0||!objective(s).every(Number.isFinite))throw Error('Invalid verified objective.');
   // Compare only identical exact source masks from the same original parent.
   valid.push({strategy,key:hash(r.candidate.placements),stats:s,result:r});
  }catch(e){rejected.push({strategy,reason:String(e?.message??e)});}
 }
 const scope={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,calibratedCameraUsedForSelection:false};
 if(!valid.length)return {status:'withheld',reason:'No independently checked local alternative.',alternatives:[],rejected,...scope};
 const baseline=valid[0].result.parentSourceViews,reference=valid[0].result.instructionEvidence.reference;
 if(!valid.every(v=>same(v.result.parentSourceViews,baseline)&&same(v.result.instructionEvidence.reference,reference)))return {status:'withheld',reason:'Candidate comparisons disagree about the exact same parent source frames.',alternatives:[],rejected,...scope};
 // Identical geometry cannot become two options merely by using another route label.
 const unique=[];
 for(const v of [...valid].sort((a,b)=>a.strategy.localeCompare(b.strategy))){const prior=unique.find(u=>u.key===v.key);if(!prior)unique.push({...v,strategies:[v.strategy]});else{if(!same(prior.stats,v.stats))return {status:'withheld',reason:'Identical model geometry has inconsistent scores.',alternatives:[],rejected,...scope};prior.strategies.push(v.strategy);}}
 const frontier=unique.filter(v=>!unique.some(u=>u!==v&&dominates(u.stats,v.stats))).sort(fidelity);
 const best=frontier[0],fewest=[...frontier].sort(efficient)[0];
 return {status:'local-alternatives-checked',recommended:best.key,fewestPieces:fewest.key,alternatives:frontier.map(v=>({...v,labels:[...(v===best?['best weakest-view source coverage']:[]),...(v===fewest?['fewest added pieces']:[])]})),dominated:unique.filter(v=>!frontier.includes(v)).map(v=>({key:v.key,strategies:v.strategies,stats:v.stats})),rejected,...scope};
}
return Object.freeze({compare,_stats:stats,_dominates:dominates});
});
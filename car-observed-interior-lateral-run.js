/* Research only. The exact original source cue drives both additive stages.
 * The first stage remains the incumbent when the optional extension fails. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['car-observed-interior-stock','car-observed-interior-lateral-carrier','car-interior-exterior-projection-guard','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicObservedInteriorStock,root.TechnicObservedInteriorLateralCarrier,root.TechnicInteriorExteriorProjectionGuard,root.TechnicAccessSHA256]));if(l)module.exports=api;else root.TechnicObservedInteriorLateralRun=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Stock,Lateral,Guard,H){'use strict';
const flags={...Stock.flags};
async function run(job,parent,mesh,progress=()=>{}){
 const first=await Stock.fromOriginal(job,parent,mesh,progress);if(!first.candidate)return first;
 const narrow={hash:first.candidateHash,parts:first.candidate.placements.length,missingBefore:first.missingBefore,missingAfter:first.missingAfter,checks:first.retained.checks,chapters:first.chapterCount};
 const next=await Stock.fromOriginal(job,first.candidate,mesh,progress,{proposalEngine:Lateral.proposals});
 if(!next.candidate)return {...next,narrow,reason:next.reason??'No strict native lateral carrier accepted.',...flags};
 if(next.parentHash!==narrow.hash||H.hash(JSON.stringify(first.candidate.placements))!==narrow.hash)throw Error('Exact lateral parent identity changed.');
 const containment=Guard.create(first.candidate,mesh).compare(next.candidate);
 if(!containment.eligible)return {...next,candidate:null,narrow,containment,reason:'Interior exterior-connected silhouette would grow.',...flags};
 return {...next,narrow,containment,...flags};
}
return Object.freeze({run,flags});
});

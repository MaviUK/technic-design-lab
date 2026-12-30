/* Research: source-selected narrow then independently rooted paired trim.
 * Sequential exact gates and provisional instruction access at every stage. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['car-observed-interior-stock','car-observed-interior-paired-stock','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicObservedInteriorStock,root.TechnicObservedInteriorPairedStock,root.TechnicAccessSHA256]));if(l)module.exports=api;else root.TechnicObservedInteriorPortfolio=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Stock,Pair,H){'use strict';
const schema='technic-observed-interior-portfolio-v1',flags={...Stock.flags};
async function run(job,parent,mesh,progress=()=>{}){const initial=H.hash(JSON.stringify(parent.placements)),stages=[],attempts=[];let current=parent,last=null;for(const [name,engine] of [['narrow',Stock.proposals],['paired',Pair.proposals]]){progress('Checking original registered interior '+name+' seats…');const r=await Stock.fromOriginal(job,current,mesh,progress,{proposalEngine:engine});attempts.push({name,accepted:!!r.candidate,diagnostics:r.diagnostics,reason:r.reason??null,missingBefore:r.missingBefore,missingAfter:r.missingAfter});if(!r.candidate)continue;stages.push({name,result:r});current=r.candidate;last=r;}
 if(!last)return {schema,candidate:null,stages,attempts,parentHash:initial,...flags};
 const candidateHash=H.hash(JSON.stringify(current.placements));if(last.candidateHash!==candidateHash||last.access.placementHash!==candidateHash||!parent.placements.every((p,i)=>JSON.stringify(p)===JSON.stringify(current.placements[i])))throw Error('Interior portfolio parent or sequence changed.');
 return {schema,candidate:current,stages,attempts,parentHash:initial,candidateHash,missingBefore:stages[0].result.missingBefore,missingAfter:last.missingAfter,access:last.access,chapterCount:last.chapterCount,...flags};
}
return Object.freeze({schema,run});
});

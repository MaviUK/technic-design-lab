/* Auto finishing is a bounded dispatcher, not a new candidate validator.
 * Every selected alternative must pass its own exact worker and main-thread
 * verifier; unknown, stale or failed results cannot be promoted by this queue. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-observed-window-intake'):root.TechnicObservedWindowIntake,local?require('./car-short-crest-evidence'):root.TechnicShortCrestEvidence);if(local)module.exports=api;else root.TechnicPhotoFinishPolicy=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Observed,Crest){'use strict';
const keys=['side','front','oppositeEnd','top'],routes=['crest','window','broad','deck','post-deck-broad'],schema='technic-photo-auto-finish-v1';
function sourceReady(job,parent){return !!parent?.bodyFirstStudy&&parent.mount?.status==='nominal-mounted'&&Array.isArray(parent.placements)&&parent.placements.length>0&&!!job?.target&&keys.every(k=>job.source?.[k]?.basis==='uploaded-photo'&&!!job.source[k].profile?.foregroundRuns&&!job.source[k].profile?.outlineEvidence?.method?.startsWith('user-traced'));}
function next(job,parent,attempted=[],available=routes){
 if(!sourceReady(job,parent)||!Array.isArray(attempted)||!Array.isArray(available)||attempted.some(k=>!routes.includes(k))||new Set(attempted).size!==attempted.length)return null;
 const allowed=k=>available.includes(k)&&!attempted.includes(k);
 // A verified deck is a separate construction state. Never repeat the initial
 // broad pass or send this state back to crest/window refinement in the queue.
 if(parent.researchCrossSpanDeck)return allowed('post-deck-broad')?'post-deck-broad':null;
 let observations=null;
 try{if(job.observedWindows&&Observed)observations=Observed.verify(job.source,job.observedWindows);}catch{}
 if(allowed('crest')&&observations&&Crest?.canAttempt(job,parent))return 'crest';
 if(allowed('window')&&!parent.researchWindowInsert&&observations?.[0]?.accepted&&(observations[1]?.accepted||observations[2]?.accepted))return 'window';
 if(allowed('broad'))return 'broad';
 if(allowed('deck')&&!parent.researchCrossSpanDeck)return 'deck';return null;
}
return Object.freeze({schema,routes,sourceReady,next});
});

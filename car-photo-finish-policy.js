/* Bounded source-selected finishing dispatcher. It never validates or
 * promotes a candidate; each accepted stage uses its exact worker verifier. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-observed-window-intake'):root.TechnicObservedWindowIntake,local?require('./car-short-crest-evidence'):root.TechnicShortCrestEvidence,local?require('./connections'):root.TechnicConnections);if(local)module.exports=api;else root.TechnicPhotoFinishPolicy=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Observed,Crest,C){'use strict';
const keys=['side','front','oppositeEnd','top'],advancedRoutes=Object.freeze(['stepped','support','wide','mixed','repeat','compact','frame']),routes=Object.freeze(['crest','window','broad','deck','post-deck-broad',...advancedRoutes,'capacity','expanded','three','axle']),schema='technic-photo-auto-finish-v2';
const markers=Object.freeze({stepped:'researchSteppedSeatSkin',support:'researchSupportLoops',wide:'researchWideNativeSlopes',mixed:'researchMixedSlopeSeats',compact:'researchCompactNativePanels',frame:'researchPerpendicularFrame'});
const canAdd=parent=>Array.isArray(parent?.placements)&&parent.placements.length>0&&parent.placements.length<C.LEGACY_GENERATION_MAX;
const canExtend=parent=>!parent?.researchThreeHoleNativePortfolio&&!parent?.researchExpandedNativePortfolio&&Array.isArray(parent?.placements)&&parent.placements.length>=900&&parent.placements.length<=C.LEGACY_GENERATION_MAX&&(parent.researchCompactNativePanels?.groups?.length??0)<3;
const canExpand=parent=>!parent?.researchThreeHoleNativePortfolio&&!parent?.researchExpandedNativePortfolio&&Array.isArray(parent?.placements)&&parent.placements.length>0&&parent.placements.length<C.MAX;
const canThree=parent=>!parent?.researchThreeHoleNativePortfolio&&Array.isArray(parent?.placements)&&parent.placements.length>0&&parent.placements.length<C.MAX;
function sourceReady(job,parent){return !!parent?.bodyFirstStudy&&!parent.researchTwoLevelCarrier&&parent.mount?.status==='nominal-mounted'&&Array.isArray(parent.placements)&&parent.placements.length>0&&parent.placements.length<=C.MAX&&!!job?.target&&keys.every(k=>job.source?.[k]?.basis==='uploaded-photo'&&!!job.source[k].profile?.foregroundRuns&&!job.source[k].profile?.outlineEvidence?.method?.startsWith('user-traced'));}
function advancedFloor(parent){return advancedRoutes.reduce((n,k,i)=>markers[k]&&parent?.[markers[k]]?i:n,-1);}
function foundation(parent){return advancedFloor(parent)>=0||!!(parent?.researchCrossSpanDeck||parent?.researchDirectBroadShell||parent?.researchTwoRailShell);}
function next(job,parent,attempted=[],available=routes){
 if(!sourceReady(job,parent)||!Array.isArray(attempted)||!Array.isArray(available)||attempted.some(k=>!routes.includes(k))||new Set(attempted).size!==attempted.length||available.some(k=>!routes.includes(k)))return null;
 const allowed=k=>available.includes(k)&&!attempted.includes(k)&&(k==='capacity'?canExtend(parent):k==='expanded'?canExpand(parent)&&foundation(parent):k==='three'?canThree(parent)&&foundation(parent):k==='axle'||canAdd(parent)),floor=advancedFloor(parent),last=()=>allowed('capacity')?'capacity':allowed('expanded')?'expanded':allowed('three')?'three':allowed('axle')?'axle':null;
 if(parent.mechanicalResearch?.architecture==='direct-long')return null;
 if(parent.researchThreeHoleNativePortfolio)return allowed('axle')?'axle':null;
 if(parent.researchExpandedNativePortfolio)return allowed('three')?'three':allowed('axle')?'axle':null;
 // After any accepted advanced stage, do not revisit earlier stages on its
 // descendants. An older explicitly selected history item remains independent.
 if(floor>=0)return advancedRoutes.slice(floor+1).find(allowed)??last();
 if(parent.researchCrossSpanDeck){if(allowed('post-deck-broad'))return 'post-deck-broad';return advancedRoutes.find(allowed)??last();}
 if(!foundation(parent)){
   let observations=null;try{if(job.observedWindows&&Observed)observations=Observed.verify(job.source,job.observedWindows);}catch{}
   if(allowed('crest')&&observations&&Crest?.canAttempt(job,parent))return 'crest';
   if(allowed('window')&&!parent.researchWindowInsert&&observations?.[0]?.accepted&&(observations[1]?.accepted||observations[2]?.accepted))return 'window';
   if(allowed('broad'))return 'broad';
 }
 if(allowed('deck')&&(foundation(parent)||!available.includes('broad')))return 'deck';
 return foundation(parent)?advancedRoutes.find(allowed)??last():last();
}
// Source-only single-photo dispatch. Recovery becomes available only after the exact
// normal worker has verified its specific blocked-source reply in the UI.
const singleRoutes=Object.freeze(['single','relay','diverse']);
function singleSourceReady(job,parent){
 const s=job?.source;
 return job?.singlePhotoMode===true&&!!parent?.bodyFirstStudy&&parent.mount?.status==='nominal-mounted'&&Array.isArray(parent.placements)&&parent.placements.length>0&&parent.placements.length<=C.MAX&&!!job.target&&s?.side?.basis==='uploaded-photo'&&!!s.side.profile?.foregroundRuns&&!s.side.profile?.outlineEvidence?.method?.startsWith('user-traced')&&!s.front?.profile&&!s.oppositeEnd?.profile&&!s.top?.profile;
}
function nextSingle(job,parent,retained,attempted=[],available=[]){
 if(!singleSourceReady(job,parent)||typeof retained!=='boolean'||!Array.isArray(attempted)||!Array.isArray(available)||attempted.some(k=>!singleRoutes.includes(k))||new Set(attempted).size!==attempted.length||available.some(k=>!singleRoutes.includes(k)))return null;
 const ok=k=>available.includes(k)&&!attempted.includes(k);
 return retained?(ok('diverse')?'diverse':null):ok('relay')?'relay':ok('single')?'single':null;
}
return Object.freeze({schema,routes,advancedRoutes,markers,sourceReady,canAdd,canExtend,canExpand,canThree,advancedFloor,foundation,next,singleRoutes,singleSourceReady,nextSingle});
});

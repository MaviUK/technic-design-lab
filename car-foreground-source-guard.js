/* Additional straight-on evidence from the actual segmented pixels. The
 * original contour gate remains mandatory; this never changes its camera,
 * source assignment or historic score. Raw mask evidence can be withheld
 * by the caller if segmentation is uncertain. */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(...(node?['car-photo-mask-evidence','car-nine-view-evaluation','car-exact-source-evaluator'].map(x=>require('./'+x)):[root.TechnicCarPhotoMaskEvidence,root.TechnicNineViewEvaluation,root.TechnicCarExactSourceEvaluator]));if(node)module.exports=api;else root.TechnicForegroundSourceGuard=api;})(typeof globalThis!=='undefined'?globalThis:this,function(M,N,E){
'use strict';
function flip(m){const data=new Uint8Array(m.data.length);for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++)data[y*m.width+x]=m.data[y*m.width+m.width-1-x];return {...m,data};}
function prepare(prepared,source){
 const {side,top,front,oppositeEnd,uploadedEndRole,frontDirection='left',topReversed=false}=source||{},slots=[];
 function assign(i,v,mirror=false){if(v?.basis!=='uploaded-photo'||!v.profile?.foregroundRuns)return;const original=prepared.registered[i],frame=prepared.frames[i],ref=prepared.refs[i];if(!original||original.clipped||ref?.basis!=='uploaded-photo'||frame.pose.oblique)throw Error('Exact foreground evidence has no matching fixed source camera.');const mask=M.decode(v.profile),q=N.register(mirror?flip(mask):mask,frame);if(q.clipped||!q.mask.some(Boolean))throw Error('Exact foreground evidence registration is clipped or empty.');if(q.mask.some((x,j)=>x&&!original.mask[j]))throw Error('Exact foreground exceeds reviewed contour.');slots[i]=q;}
 assign(2,side,frontDirection==='right');assign(8,top,(frontDirection==='right')!==!!topReversed);
 if(['front','rear'].includes(uploadedEndRole)){assign(uploadedEndRole==='front'?0:4,front);if(oppositeEnd?.role===(uploadedEndRole==='front'?'rear':'front'))assign(uploadedEndRole==='front'?4:0,oppositeEnd);}
 const count=slots.filter(Boolean).length;return {prepared:{...prepared,registered:prepared.registered.map((_,i)=>slots[i]??null)},count};
}
function create(prepared,source,meshes,ground=0){
 const contour=E.create(prepared,meshes,ground),info=prepare(prepared,source),raw=info.count?E.create(info.prepared,meshes,ground):null;
 function combine(a,b){return {...a,eligible:a.eligible&&(!b||b.eligible),foreground:b??{status:'not-supplied',guardedViews:0,eligible:true},foregroundViews:info.count,physicalFitCertified:false};}
 return Object.freeze({score:l=>({contour:contour.score(l),foreground:raw?.score(l)??null}),compare:(a,b)=>combine(contour.compare(a,b),raw?.compare(a,b)),rankAdditions:(a,b)=>combine(contour.rankAdditions(a,b),raw?.rankAdditions(a,b)),foregroundViews:info.count});
}
return Object.freeze({prepare,create});});

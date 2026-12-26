// Contact-aware competition on existing finite-source-qualified candidates only.
(function(root,factory){const p=factory();if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicCompactSuspensionContactPolicy=p;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const policy=Object.freeze({mirroredOrientationsPerEyeGeometry:2,otherOrientationsPerEyeGeometry:1,requireExactMirror:true,preservePriorCurve:true,preservePriorReserve:true,preservePriorGroundMargin:true});
const key=b=>[b.negative.n.lower,b.negative.n.upper,b.positive.n.lower,b.positive.n.upper].join('|'),eyes=b=>[b.negative.n.lowerEye,b.negative.n.upperEye,b.positive.n.lowerEye,b.positive.n.upperEye],eyeKey=b=>JSON.stringify(eyes(b)),count=x=>Number.isInteger(x)&&x>=0;
function shortlist(a){const groups=new Map(),cmp=(x,y)=>x.curve.combined-y.curve.combined||x.asym-y.asym||y.reserve-x.reserve||key(x).localeCompare(key(y));for(const x of a){const k=eyeKey(x);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 return [...groups.values()].flatMap(g=>g.sort(cmp).slice(0,g[0].asym===0?policy.mirroredOrientationsPerEyeGeometry:policy.otherOrientationsPerEyeGeometry)).sort(cmp);}
function eligible(r,b){return r.unknown===0&&r.observed===0&&r.asym===0&&r.reserve>=b.reserve&&r.margin>=b.margin&&r.curve.combined<=b.curve.combined;}
function preferred(rows,baseKey){const base=rows.find(x=>x.key===baseKey);if(!base||!eligible(base,base))return null;return rows.filter(x=>eligible(x,base)).sort((a,b)=>a.dynamic-b.dynamic||a.near-b.near||a.static-b.static||a.curve.combined-b.curve.combined||b.reserve-a.reserve||b.margin-a.margin||Number(b.key===baseKey)-Number(a.key===baseKey)||a.key.localeCompare(b.key))[0]??null;}
return Object.freeze({policy,key,eyes,eyeKey,shortlist,eligible,preferred,count});
});

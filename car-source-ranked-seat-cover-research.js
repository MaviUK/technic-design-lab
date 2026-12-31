/* Source-only bounded exact seat coverage ranking. No candidate or fit acceptance. */
'use strict';
const A=require('node:assert/strict');
function search(portfolio,evidence,{pairAllowed=()=>true,maxRails=4,maxStates=30000,beam=256,maxResults=128,viewSize,deficitByView}={}){
 A(portfolio?.schema==='exact-seat-portfolio-v1'&&Array.isArray(portfolio.seats)&&portfolio.seats.length>=1&&portfolio.seats.length<=24);
 A(Number.isInteger(viewSize)&&viewSize>0&&Array.isArray(deficitByView)&&deficitByView.length>=1&&deficitByView.length<=9&&deficitByView.every(n=>Number.isInteger(n)&&n>=0&&n<=viewSize));
 A(typeof pairAllowed==='function'&&[maxRails,maxStates,beam,maxResults].every(Number.isInteger)&&maxRails>=1&&maxRails<=12&&maxStates>=1&&maxStates<=1000000&&beam>=1&&beam<=4096&&maxResults>=1&&maxResults<=4096);
 A(evidence instanceof Map&&Array.isArray(portfolio.options));const all=(1<<portfolio.seats.length)-1,keys=new Set();
 const normalize=arr=>{A(Array.isArray(arr)&&arr.every(n=>Number.isInteger(n)&&n>=0&&n<viewSize*deficitByView.length));return new Set(arr)};
 const options=portfolio.options.map(o=>{A(typeof o.key==='string'&&!keys.has(o.key)&&Number.isInteger(o.mask)&&o.mask>0&&(o.mask&all)===o.mask&&Array.isArray(o.matches)&&new Set(o.matches.map(m=>m.seat)).size===o.matches.length&&o.matches.every(m=>m.seat>=0&&m.seat<portfolio.seats.length&&m.id===portfolio.seats[m.seat].id)&&o.mask===o.matches.reduce((m,q)=>m|(1<<q.seat),0));keys.add(o.key);const e=evidence.get(o.key);A(e);const gain=normalize(e.gain),spill=normalize(e.spill);A([...gain].every(n=>!spill.has(n)&&deficitByView[Math.floor(n/viewSize)]>0));return {...o,gain,spill}});
 const bySeat=portfolio.seats.map((_,i)=>options.filter(o=>o.mask&(1<<i))),union=(x,y)=>new Set([...x,...y]),count=m=>{let n=0;for(;m;m&=m-1)n++;return n};
 function metrics(s){const counts=deficitByView.map(()=>0);for(const x of s.gain)counts[Math.floor(x/viewSize)]++;A(counts.every((n,i)=>n<=deficitByView[i]));const ratios=counts.flatMap((n,i)=>deficitByView[i]?[n/deficitByView[i]]:[]);return {recovered:counts,total:s.gain.size,minimum:ratios.length?Math.min(...ratios):0,average:ratios.length?ratios.reduce((n,x)=>n+x,0)/ratios.length:0,spill:s.spill.size,seats:count(s.mask)}}
 const key=s=>s.picked.map(o=>o.key).sort().join('|'),sort=(a,b)=>b.m.minimum-a.m.minimum||b.m.average-a.m.average||b.m.total-a.m.total||a.m.spill-b.m.spill||b.m.seats-a.m.seats||a.picked.length-b.picked.length||a.key.localeCompare(b.key);
 const make=(mask,picked,gain,spill)=>{const s={mask,picked,gain,spill};return {...s,m:metrics(s),key:key(s)}};
 let frontier=[make(0,[],new Set(),new Set())],complete=[],expanded=0,beamDiscarded=0,limit=false;
 for(let depth=0;depth<maxRails&&frontier.length&&!limit;depth++){
   const next=new Map(),found=new Map();
   for(const s of frontier){let choices=null;
     for(let i=0;i<portfolio.seats.length;i++)if(!(s.mask&(1<<i))){const q=bySeat[i].filter(o=>!(o.mask&s.mask)&&s.picked.every(p=>pairAllowed(p.placement,o.placement)));if(choices===null||q.length<choices.length)choices=q;if(!q.length)break;}
     for(const o of choices??[]){if(expanded>=maxStates){limit=true;break;}expanded++;const t=make(s.mask|o.mask,s.picked.concat(o),union(s.gain,o.gain),union(s.spill,o.spill));const target=t.mask===all?found:next;if(!target.has(t.key))target.set(t.key,t)}
     if(limit)break;
   }
   complete.push(...found.values());const ordered=[...next.values()].sort(sort);beamDiscarded+=Math.max(0,ordered.length-beam);frontier=ordered.slice(0,beam);
 }
 const unique=[...new Map(complete.map(s=>[s.key,s])).values()].sort(sort);return {schema:'source-ranked-exact-seat-cover-v1',expanded,beamDiscarded,stateLimit:limit,searchExhaustiveWithinRailBound:!limit&&!beamDiscarded,completeCount:unique.length,resultLimit:unique.length>maxResults,results:unique.slice(0,maxResults).map(s=>({placements:s.picked.map(o=>o.placement),coverage:s.picked.flatMap(o=>o.matches.map(m=>m.id)),options:s.picked.map(o=>o.key),source:s.m})),physicalFitCertified:false,heldOutUsedForSelection:false,releaseEligible:false};
}
module.exports=Object.freeze({search});

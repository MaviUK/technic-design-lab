/* Independent main-thread check of an offline instruction worker response.
 * This is a metadata and markup contract, not a geometry or physical-fit test. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./connections'):root.TechnicConnections);if(l)module.exports=api;else root.TechnicGuideApproachContract=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C){
'use strict';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(v,m)=>{if(!v)throw Error('Printable approach evidence withheld: '+m);},count=(s,re)=>(s.match(re)||[]).length;
function expected(design,access){
 const raw=design?.placements,p=access?.report;assert(Array.isArray(raw)&&raw.length&&Array.isArray(p?.steps)&&p.steps.length&&Array.isArray(p?.chapters)&&p.chapters.length,'missing operation family');
 const by=new Map(raw.map(r=>[r.id,r])),flat=p.chapters.flat(),operations=[],requests=[];assert(by.size===raw.length&&flat.length===raw.length&&new Set(flat).size===raw.length&&flat.every(k=>by.has(k)),'chapter membership');
 let chapter=0,offset=0;
 function visit(steps,ancestors,family){
  assert(Array.isArray(steps)&&steps.length&&ancestors.length<=3,'nested operation family');const seen=new Set();
  for(const [i,s] of steps.entries()){
   const path=[...ancestors,i+1],key=path.join('.'),ids=s.placementIds;
   assert(s.number===i+1&&s.physicalFitCertified===false&&Array.isArray(ids)&&ids.length&&new Set(ids).size===ids.length&&ids.every(k=>by.has(k)&&!seen.has(k)),'operation membership '+key);
   if(!ancestors.length){assert(p.chapters[chapter]&&same(p.chapters[chapter].slice(offset,offset+ids.length),ids),'chapter order');offset+=ids.length;}
   if(s.internalSteps)visit(s.internalSteps,path,ids);
   ids.forEach(k=>seen.add(k));const added=new Set(ids),direction=s.insertionDirection,travel=s.travelStuds;
   assert(Array.isArray(direction)&&direction.length===3&&direction.filter(x=>Math.abs(x)===1).length===1&&direction.every(x=>[-1,0,1].includes(x))&&Number.isFinite(travel)&&travel>=0,'nominal direction '+key);
   let seats=0;
   for(const m of s.finalBoundaryMates||[]){
    if(!['pin-joint','stud-pin-joint','free-rotation','keyed','stud-clutch'].includes(m.type))continue;
    assert(seen.has(m.shaft)&&seen.has(m.host)&&added.has(m.shaft)!==added.has(m.host),'attachment membership '+key);
    const point=m.type==='stud-clutch'?m.center:C.place(by.get(m.host)).ports.find(v=>v.index===m.port)?.center;assert(Array.isArray(point)&&point.length===3&&point.every(Number.isFinite),'missing mating centre '+key);seats++;
   }
   const checkpoint=!ancestors.length&&offset===p.chapters[chapter].length;
   const row={key,chapter:chapter+1,sub:!!ancestors.length,checkpoint};operations.push(row);
   if(seats&&travel>=.25&&(s.internalSteps||s.temporarySupportMayBeRequired||ids.length>1||seats>1))requests.push({key,index:operations.length-1,rank:[s.internalSteps?1:0,s.temporarySupportMayBeRequired?1:0,ids.length,seats]});
   if(checkpoint){chapter++;offset=0;}
  }
  assert(seen.size===family.length&&family.every(k=>seen.has(k)),'family coverage');
 }
 visit(p.steps,[],flat);assert(chapter===p.chapters.length&&offset===0&&operations.length<=raw.length*4,'chapter coverage');
 requests.sort((a,b)=>{for(let i=0;i<4;i++)if(a.rank[i]!==b.rank[i])return b.rank[i]-a.rank[i];return a.index-b.index;});
 return {operations,requested:requests.slice(0,16).map(x=>x.key)};
}
function verify(html,result,design,access){
 const {operations,requested}=expected(design,access),pairs=result?.approachPairs,skipped=result?.approachSkipped;
 assert(typeof html==='string'&&same(result?.approachRequested,requested)&&Array.isArray(pairs)&&Array.isArray(skipped)&&pairs.length+skipped.length===requested.length&&new Set([...pairs,...skipped]).size===requested.length&&[...pairs,...skipped].every(k=>requested.includes(k))&&result.approachDiagrams===pairs.length*2,'requested/rendered partition');
 const sections=[...html.matchAll(/<section id="chapter-(\d+)">([\s\S]*?)<\/section>/g)],seenPairs=[],seenSkipped=[];let n=0;
 assert(sections.length===access.report.chapters.length,'chapter markup');
 for(const [i,section] of sections.entries()){
  assert(Number(section[1])===i+1,'chapter markup order');
  for(const m of section[2].matchAll(/<article class="operation( sub)?" id="operation-([\d.]+)">([\s\S]*?)<\/article>/g)){
   const op=operations[n++];assert(op&&op.key===m[2]&&op.chapter===i+1&&op.sub===!!m[1],'operation markup order');
   const body=m[3],renders=[...body.matchAll(/<div class="approach-pair" data-operation="([\d.]+)">([\s\S]*?)<\/div><\/div>/g)],has=pairs.includes(op.key);
   assert(renders.length===(has?1:0)&&count(body,/data:image\/png;base64,/g)===2+(op.checkpoint?2:0)+(has?2:0),'operation diagram count '+op.key);
   if(has){const [_,key,pair]=renders[0],a=[...pair.matchAll(/<img alt="([AB] · (?:nominal approach position|final seated position) — [^"<>]+)" src="data:image\/png;base64,[A-Za-z0-9+/=]+">/g)].map(v=>v[1]),first='A · nominal approach position — ',second='B · final seated position — ';assert(key===op.key&&count(pair,/data:image\/png;base64,/g)===2&&a.length===2&&a[0].startsWith(first)&&a[1].startsWith(second)&&a[0].slice(first.length)===a[1].slice(second.length)&&pair.includes('No independently verified source path or physical fit.'),'paired camera, identity or disclaimer '+key);seenPairs.push(key);}
   else if(requested.includes(op.key))seenSkipped.push(op.key);
  }
 }
 assert(n===operations.length&&count(html,/<article class="operation/g)===operations.length&&count(html,/<div class="approach-pair"/g)===pairs.length&&same(seenPairs,pairs)&&same(seenSkipped,skipped),'misplaced pair or operation');
 return {approachPairs:pairs.length,approachSkipped:skipped.length,approachDiagrams:pairs.length*2};
}
return Object.freeze({expected,verify});
});
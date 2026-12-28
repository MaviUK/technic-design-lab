/* Exact source-only module ledger. No ordinary inventory or construction
 * order is inferred for the seven differential source components. */
'use strict';
const A=require('node:assert/strict'),B=require('../cad-bridge'),Rear=require('../car-direct-rear-axle');
const clone=x=>JSON.parse(JSON.stringify(x)),r=n=>Math.round(n*1e6)/1e6||0,key=x=>JSON.stringify([x.id,x.modelId,String(x.colour),x.position.map(r),x.matrix.map(r)]);
function build(ctx,records){
 const q=Rear.assess(ctx.r.fixture).alternatives.find(x=>x.id===ctx.row.candidate);A(q&&q.proof.ok);const frozen=Rear.poseRecords(q,'neutral').records,source=new Map(records.map(x=>[x.id,x])),pinned=new Map(frozen.map(x=>[x.id,x])),localRaw=new Map(ctx.original.map(x=>[x.id,x])),parentRaw=new Map(q.raw.map(x=>[x.id,x])),local=B.audit(ctx.original);A(local.complete&&!local.researchOnly&&source.size===records.length);
 const ordinary=new Map(local.records.map(x=>[x.id,x])),extras=[],overrides=[];
 for(const [id,v] of ordinary){const s=source.get(id);A(s,'Nominal registered part missing from source: '+id);if(key(s)!==key(v)){A(pinned.has(id)&&key(pinned.get(id))===key(s)&&parentRaw.has(id)&&JSON.stringify(parentRaw.get(id))===JSON.stringify(localRaw.get(id))&&s.modelId===v.modelId&&String(s.colour)===String(v.colour),'Unaccounted native phase or pose: '+id);overrides.push({id,model:s.modelId,nominalPosition:v.position,sourcePosition:s.position,nominalMatrix:v.matrix,sourceMatrix:s.matrix});}}
 for(const [id,s] of source)if(!ordinary.has(id)){A(id.startsWith('differential-')&&pinned.has(id)&&key(pinned.get(id))===key(s),'Unknown source-only component: '+id);extras.push(clone(s));}
 A(extras.length===7&&extras.filter(x=>x.id.includes('planet')).length===3&&extras.some(x=>x.id==='differential-casing')&&extras.some(x=>x.id==='differential-crown'));
 const {sign,designMid}=ctx.t,translation=[20*designMid[0],-20*designMid[1],-20*designMid[2]],toDesign=p=>({...clone(p),position:p.position.map((x,i)=>r(x*sign[i]+translation[i])),matrix:p.matrix.map((x,i)=>r(x*sign[Math.floor(i/3)]))}),toLocal=p=>({...clone(p),position:p.position.map((x,i)=>r((x-translation[i])*sign[i])),matrix:p.matrix.map((x,i)=>r(x*sign[Math.floor(i/3)]))});
 const fixed=records.map(toDesign),base=new Map(ctx.base.placements.map(p=>[p.id,JSON.stringify(p)]));A(base.size===ordinary.size);const fixedIds=new Set(fixed.map(p=>p.id));
 function adapter(raw){const by=new Map(raw.map(p=>[p.id,JSON.stringify(p)]));A(by.size===raw.length&&[...base].every(([id,p])=>by.get(id)===p),'Registered parent geometry changed');const addition=raw.filter(x=>!base.has(x.id));A(addition.every(x=>!fixedIds.has(x.id)),'Candidate reused a pinned source ID');const audit=addition.length?B.audit(addition):{complete:true,records:[]};A(audit.complete&&!audit.researchOnly);return fixed.concat(audit.records);}
 function compare(raw,expected){const actual=adapter(raw).map(toLocal);A.deepEqual(actual.map(key).sort(),expected.map(key).sort());return true;}
 A(compare(ctx.base.placements,records));return {adapter,compare,extras,overrides,summary:{ordinaryRecords:ordinary.size,sourceRecords:records.length,sourceOnlyRecords:extras.map(x=>x.id),phaseOverrides:overrides,physicalFitCertified:false,ordinaryInstructionAccepted:false}};
}
module.exports={build,key};
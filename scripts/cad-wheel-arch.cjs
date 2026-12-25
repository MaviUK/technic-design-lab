// Independent LeoCAD arch selection remains a Node-only adapter.
const {prepare,decision,preserve,policy,scope}=require('../cad-wheel-arch');
function select(choice,designs,measurements,report,before){
 if(!Array.isArray(designs)||!Array.isArray(measurements)||designs.length!==choice.candidates.length||measurements.length!==designs.length||new Set(measurements.map(m=>m.id)).size!==measurements.length||report.schema!=='technic-arch-compensation-v1'||before.specHash!==report.specHash)throw Error('Invalid arch selection evidence.');
 const allowed=report.targets.map(t=>t.id),candidates=choice.candidates.map(c=>{
   const d=designs.find(q=>q.id===c.id),m=measurements.find(q=>q.id===c.id),ids=d?.arch?.targetIds;
   if(!d||!m||d.arch.repairHash!==report.repairHash||m.repairHash!==report.repairHash||m.parentId!==choice.parentId||m.basis!=='verified-leocad-fixed-arch-sectors-and-nominal'||!Array.isArray(ids)||ids.some(id=>!allowed.includes(id))||JSON.stringify(ids)!==JSON.stringify(m.targetIds))throw Error('Mismatched independent arch evidence.');
   const gate=decision(before,m.after,ids),ok=c.status==='external-cad-feature-improved-revision'&&gate.ok;
   return {...c,archDecision:gate,status:ok?'external-cad-arch-improved-revision':'withheld',reason:ok?null:c.reason||gate.reason||'Arch evidence failed.'};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-arch-improved-revision').sort((a,b)=>Number(b.archDecision.windows.filter(w=>w.targeted).length)-Number(a.archDecision.windows.filter(w=>w.targeted).length)||b.archDecision.minimumGain-a.archDecision.minimumGain||b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.id.localeCompare(b.id))[0];
 return {...choice,schema:'technic-cad-arch-choice-v1',preferredId:winner?.id??choice.parentId,improved:!!winner,candidates,physicalFitCertified:false};
}
module.exports={prepare,decision,preserve,select,policy,scope};

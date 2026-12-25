/* Node adapter: independent LeoCAD selection remains outside the browser. */
const F=require('./cad-fixed-frame.cjs'),A=require('./cad-assembly-sequence.cjs'),Core=require('../cad-rigid-access');
const {schema,scope,policy,analyse,verify,compare,compareReports}=Core.create(F.hash);
function select(reference,parent,parentEvidence,designs,choice){
 // A.select checks the independently accepted visual evidence and computes
 // the strictly separate v1.30 cardinal report. Do not use source predictions
 // to approve a model, nor silently erase that older access measurement.
 const cardinal=A.select(reference,parent,parentEvidence,designs,choice),before=analyse(parent.placements),candidates=designs.map(d=>{
  const e=cardinal.candidates.find(c=>c.id===d.id),report=analyse(d.placements),access=compareReports(parent.placements,d.placements,before,report),eligible=e.visualAccepted&&access.ok;
  return {id:d.id,designHash:e.designHash,objHash:e.objHash,visualAccepted:e.visualAccepted,score:e.score,cardinalAccess:e.access,access,eligible,report,reason:eligible?null:!e.visualAccepted?'Independent visual acceptance withheld.':access.reason,physicalFitCertified:false};
 }),winner=candidates.filter(c=>c.eligible).sort((a,b)=>a.access.afterResidualParts-b.access.afterResidualParts||b.score-a.score||a.id.localeCompare(b.id))[0];
 return {schema:'technic-cad-rigid-access-choice-v1',basis:'verified-leocad-visual-choice-and-recomputed-hierarchical-access',parentId:parent.id,visualPreferredId:choice.preferredId,cardinalPreferredId:cardinal.preferredId,preferredId:winner?.id??parent.id,score:winner?.score??parentEvidence.actual.weightedIoUPercent,improved:!!winner,before,candidates,selectedReport:winner?.report??before,cardinal,physicalFitCertified:false};
}
module.exports={schema,scope,policy,analyse,verify,compare,select};

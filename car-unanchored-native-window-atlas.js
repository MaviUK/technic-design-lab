/* Original-source research only: unanchored native stock surface atlas.
 * This estimates whether geometry can cover observed colour before any
 * connected carrier design. Never exports a candidate model or instructions. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),N=require('./car-nine-view-evaluation'),I=require('./car-source-window-insert-research'),Cue=require('./car-cross-view-window-surface-cues'),W=require('./car-registered-window-colour'),G=require('./car-native-sloped-window-research'),H=require('./car-access-sha256');
const flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,attachmentCertified:false,semanticRecognitionCertified:false,observedDepthRecovered:false,heldOutUsedForSelection:false,calibratedCameraUsedForSelection:false,transparentGlassVerified:false};
const stock=['3023','3021','3020','11212','78329','3666','3040b','54200','3039','3298','3037','15068','11477','4527','5426','67142','68196','24119','4500','5427','42531','2509','42545'],dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),key=x=>JSON.stringify(x),round=(n,step=.5)=>Math.round(n/step)*step||0,raw=(part,position,axis,along,id='free-stock-surface')=>({id,part,position,axis,along,colour_key:'unspecified'});
function cueBins(samples,view,limit=144){
 const rows=new Map();
 for(const row of samples){
  if(row.category!=='multi-view-supported'||row.view!==view&&!row.statuses?.some(x=>x.id===view&&x.status==='visible-colour-agreement'))continue;
  const bin=row.point.map(x=>round(x,1)),k=key(bin),r=rows.get(k)??{point:[0,0,0],count:0,bin};
  r.count++;for(let n=0;n<3;n++)r.point[n]+=row.point[n];rows.set(k,r);
 }
 return [...rows.values()].sort((a,b)=>b.count-a.count||key(a.bin).localeCompare(key(b.bin))).slice(0,limit).map(r=>({...r,point:r.point.map(x=>x/r.count)}));
}
function bounds(cells){if(!cells.length)return null;return {min:[0,1,2].map(i=>Math.min(...cells.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...cells.map(c=>c.box.max[i])))};}
function faceAnchor(box,normal){return box.min.map((x,i)=>normal[i]>.99?box.max[i]:normal[i]<-.99?x:(x+box.max[i])/2);}
function shifted(box,delta){return {min:box.min.map((x,i)=>x+delta[i]),max:box.max.map((x,i)=>x+delta[i])};}
function poseAt(point,normal,box,ground,shift){
 const a=faceAnchor(box,normal),q=point.map((v,i)=>v+(i===1?ground:0)+normal[i]*shift-a[i]);return q.map(v=>round(v,.5));
}
function selection(templates,views,cues,ground){
 const stats={templates:templates.length,views:{},testedPoses:0,rectangleQualified:0,selected:0},selected=[],seen=new Set();
 for(const v of views.filter(x=>x.id!=='overhead'&&x.count)){
   const bins=cueBins(cues,v.id),norm=v.frame.n,groups=new Map();stats.views[v.id]={cueBins:bins.length,qualified:0};
   for(const t of templates){
     for(const q of bins)for(const shift of [-.5,0,.5]){
       const pos=poseAt(q.point,norm,t.box,ground,shift),sig=key([v.id,t.part,pos,t.axis,t.along]);if(seen.has(sig))continue;seen.add(sig);stats.testedPoses++;
       const box=shifted(t.box,pos),r=I.rectangle(v,box,ground);if(!r.area||r.hit<12||r.hit/r.area<.45)continue;
       stats.rectangleQualified++;stats.views[v.id].qualified++;
       const bin=key([t.part,t.axis,t.along,Math.floor(q.point[0]/3),Math.floor(q.point[1]/3),Math.floor(q.point[2]/3)]),entry={part:t.part,position:pos,axis:t.axis,along:t.along,primary:v.id,score:r.hit*(r.hit/r.area)**2,rect:r,box,key:sig};
       const a=groups.get(bin)??[];a.push(entry);a.sort((x,y)=>y.score-x.score||x.key.localeCompare(y.key));if(a.length>2)a.pop();groups.set(bin,a);
     }
   }
   const byPart=new Map();for(const q of [...groups.values()].flat()){const a=byPart.get(q.part)??[];a.push(q);byPart.set(q.part,a);}
   for(const a of byPart.values()){
     a.sort((x,y)=>y.score-x.score||x.key.localeCompare(y.key));const count=new Map();let kept=0;
     for(const q of a){const k=key([q.axis,q.along]),n=count.get(k)??0;if(n>=6)continue;count.set(k,n+1);selected.push(q);if(++kept>=36)break;}
   }
 }
 stats.selected=selected.length;return {selected,stats};
}
function evaluate(job,mesh,log=()=>{}){
 const parent=job.incumbent; if(!C.validateAssembly(parent.placements).ok||!B.audit(parent.placements).complete)throw Error('Exact connected native original required');
 const parentHash=H.hash(JSON.stringify(parent.placements)),ground=parent.mount.groundPlaneStuds??0,prep=N.prepare(job.target,job.source),evidence=W.fromIntake(job.source,job.observedWindows,prep),views=I.validateEvidence(prep,evidence),cue=Cue.derive(job),templates=[],skippedStock=[];
 for(const part of stock){
  if(!Native.parts[part]){skippedStock.push(part);continue;}
  for(const axis of dirs)for(const along of dirs){if(dot(axis,along)!==0)continue;const p=raw(part,[0,0,0],axis,along);try{const q=C.place(p),a=B.audit([p]),box=bounds(q.cells);if(a.complete&&box&&mesh.has(a.records[0].modelId))templates.push({part,axis,along,box});}catch(error){}}
 }
 const atlas=selection(templates,views,cue.samples,ground),bare=I.sourceRanks(parent,views,mesh,{ignoreIncumbent:true}),retained=I.sourceRanks(parent,views,mesh),cells=parent.placements.map(C.place).filter(x=>!x.rod).flatMap(x=>x.cells),stats={...atlas.stats,skippedStock,nativeEvaluated:0,bareEligible:0,retainedEligible:0,retainedNonoverlap:0,rootAttachmentAssessed:false,bareByPart:{},retainedByPart:{},gate:{},bestBare:[],bestRetained:[],sourceOnly:true},no=k=>stats.gate[k]=(stats.gate[k]??0)+1,keep=(a,row)=>{a.push(row);a.sort((x,y)=>Number(!!y.primary)-Number(!!x.primary)||y.match-x.match||x.spill-y.spill||x.part.localeCompare(y.part));if(a.length>16)a.pop();};
 let serial=0;const results=[];
 for(const q of atlas.selected){
   const p=raw(q.part,q.position,q.axis,q.along,'free-stock-surface-'+serial++);let placed;try{placed=C.place(p);}catch(error){no('nominalPlacement');continue;}
   if(!B.audit([p]).complete){no('nativeMapping');continue;}
   const add={added:[p],skins:[p.id],primary:q.primary},a=bare(add),b=retained(add),pa=G.choosePrimary(a.rows),pb=G.choosePrimary(b.rows),overlap=placed.cells.some(c=>cells.some(d=>C.cellOverlap(c,d)));
   const row=(r,primary)=>({part:p.part,position:p.position,axis:p.axis,along:p.along,primary,seedView:q.primary,match:r.match,spill:r.rows.reduce((n,x)=>n+x.spill,0),rows:r.rows,nominalRetainedOverlap:overlap,unsupported:true,...flags});
   stats.nativeEvaluated++;if(pa){stats.bareEligible++;stats.bareByPart[p.part]=(stats.bareByPart[p.part]??0)+1;results.push({scope:'bare-native-shape',...row(a,pa)});}
   if(pb){stats.retainedEligible++;stats.retainedByPart[p.part]=(stats.retainedByPart[p.part]??0)+1;if(!overlap)stats.retainedNonoverlap++;results.push({scope:'retained-owner-visibility',...row(b,pb)});}
   if(!pb&&!pa){if(b.rows.some(x=>x.spill>Math.floor(x.visible*.05)))no('retainedVisibleSpill');if(b.rows.some(x=>x.uncertain))no('retainedAmbiguity');if(!b.rows.some(x=>x.id!=='overhead'&&x.match>=12&&x.near>=.9*x.match))no('retainedPrimaryColourDepth');}
   keep(stats.bestBare,row(a,pa));keep(stats.bestRetained,row(b,pb));
 }
 if(H.hash(JSON.stringify(parent.placements))!==parentHash)throw Error('Frozen original modified');
 return {parentHash,sourceHash:cue.sourceHash,sourceViews:cue.sourceViews,stats,diagnosticSurfaces:results,modelProduced:false,reason:'Unanchored source-only shape probes; no construction, carrier or fit acceptance. Bounded atlas, not an exhaustive stock result.',...flags};
}
module.exports={evaluate,cueBins,faceAnchor,poseAt};

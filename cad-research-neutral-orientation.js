'use strict';
/* Original-only neutral fastener orientation ranking. Source-triangle depth,
 * fixed dimension-estimated views; never consumes held-out truth. Sparse
 * scores are search diagnostics only: full original guards must revalidate. */
const C=require('./connections'),B=require('./cad-bridge'),R=require('./cad-native-raster'),Cam=require('./car-calibrated-holdout-projection'),Sweep=require('./car-source-role-visibility-sweep'),H=require('./car-access-sha256');
const hash=x=>H.hash(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),EPS=1e-10;
const role=(l,p)=>{const a={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance},v=a[p.id];return Sweep.roles.indexOf(['side-window','rear-window','windscreen'].includes(v)?'glass':v)+2;};
const axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function variants(p){const d=p.axis.findIndex(x=>x!==0);if(d<0||p.axis.filter(x=>x!==0).length!==1)throw Error('Unrecognized cardinal shaft axis');
 const out=[p];for(const axis of axes)if(axis[d])for(const along of axes)if(!along[d]){const q={...p,axis,along};if(!out.some(x=>same(x,q)))out.push(q);}return out;}
function prepare(original,candidate,meshes,options={}){
 const views=Sweep.specs(original.dimensions,options),ground=original.mount.groundPlaneStuds,priorById=new Map(original.placements.map(p=>[p.id,p])),nextById=new Map(candidate.placements.map(p=>[p.id,p])),fixed=candidate.placements.filter(p=>priorById.has(p.id)&&same(p,priorById.get(p.id))),changed=candidate.placements.filter(p=>!fixed.includes(p));
 if(!changed.length||changed.length>16||fixed.some(p=>role(original,p)!==role(candidate,p))||changed.some(p=>role(candidate,p)!==1)||original.placements.filter(p=>!nextById.has(p.id)||!same(p,nextById.get(p.id))).some(p=>role(original,p)!==1))throw Error('Research ranker accepts only a small neutral changed subset.');
 const render=(rows,layout)=>{const ds=views.map(v=>Cam.create(v.camera,v.width,v.height,{ownerIds:true}));for(const [i,r] of B.exportModel(rows).records.entries()){const m=R.recordMesh(r,meshes.get(r.modelId),ground),label=role(layout,rows[i]);for(const d of ds)d.draw(m,v=>v,label);}return ds.map(d=>d.result());};
 const before=render(original.placements,original),shared=render(fixed,candidate);
 const watch=shared.map((b,i)=>{const a=before[i],rows=[];for(let q=0;q<b.mask.length;q++)if(b.roles[q]>=2||a.roles[q]>=2){rows.push({pixel:q,flat:i*b.mask.length+q,prior:a.roles[q]>=2&&!a.ambiguous[q]?a.roles[q]:0,priorAmbig:a.roles[q]>=2&&!!a.ambiguous[q]?a.roles[q]:0,base:b.roles[q]>=2&&!b.ambiguous[q]?b.roles[q]:0,baseAmbig:b.roles[q]>=2&&!!b.ambiguous[q]?b.roles[q]:0});}return rows;});
 const changedOptions=changed.map(p=>({id:p.id,options:variants(p).map((q,i)=>{const row=B.exportModel([q]).records[0],mesh=R.recordMesh(row,meshes.get(row.modelId),ground),effects=[];let clipped=false;for(const [k,v] of views.entries()){const d=Cam.create(v.camera,v.width,v.height,{ownerIds:true});d.draw(mesh,x=>x,1);const r=d.result(),b=shared[k];clipped||=r.clipped;
  for(const w of watch[k]){const j=w.pixel;if(b.roles[j]<2||!r.mask[j]||r.depth[j]<b.depth[j]-EPS)continue;effects.push([w.flat,r.depth[j]>b.depth[j]+EPS?2:1]);}}
 return {placement:q,index:i,effects,clipped};})}));
 // Eliminate unaffected pixel rows and retain any preexisting shared/predecessor difference.
 const all=new Set(changedOptions.flatMap(p=>p.options.flatMap(q=>q.effects.map(x=>x[0])))),scoreRows=watch.flat().filter(x=>all.has(x.flat)||x.prior!==x.base||x.priorAmbig!==x.baseAmbig);
 return {views,scoreRows,changedOptions,baseClipped:before.some(x=>x.clipped)||shared.some(x=>x.clipped),fixedCount:fixed.length,scope:'Sparse neutral depth rank on exact fixed source triangles, with complete original role guards required on every proposed candidate.'};
}
function combineEffects(a,b){const c=new Map(a);for(const [q,x] of b)if((c.get(q)||0)<x)c.set(q,x);return c;}
function score(rows,effects){let lost=0,gained=0;const ambBefore=new Map(),ambAfter=new Map();for(const w of rows){const v=effects.get(w.flat)||0,p=w.prior,b=v?0:w.base,a=v===2?0:v===1?(w.base||w.baseAmbig):w.baseAmbig;lost+=+(!!p&&p!==b);gained+=+(!!b&&b!==p);if(w.priorAmbig)ambBefore.set(w.priorAmbig,(ambBefore.get(w.priorAmbig)||0)+1);if(a)ambAfter.set(a,(ambAfter.get(a)||0)+1);}
 return {lost,gained,newAmbiguity:[...ambAfter].reduce((n,[k,v])=>n+Math.max(0,v-(ambBefore.get(k)||0)),0)};}
function search(p,{beamWidth=256,limit=32}={}){
 if(p.baseClipped)return {candidates:[],reason:'Fixed source geometry was clipped.',counts:{}};
 const hardRows=new Set(p.scoreRows.filter(w=>w.prior&&w.base===w.prior).map(w=>w.flat));
 const optionStats=p.changedOptions.map(g=>{const options=g.options.map(o=>({index:o.index,...score(p.scoreRows,new Map(o.effects)),irreversibleLoss:o.effects.filter(a=>hardRows.has(a[0])).map(a=>a[0]),clipped:o.clipped})),nonClipped=options.filter(x=>!x.clipped),unavoidablePixels=nonClipped.length?nonClipped[0].irreversibleLoss.filter(q=>nonClipped.every(x=>x.irreversibleLoss.includes(q))):[];return {id:g.id,options,minIrreversibleLoss:nonClipped.length?Math.min(...nonClipped.map(o=>o.irreversibleLoss.length)):null,unavoidablePixels};});
 let beam=[{effects:new Map(),choices:[],changes:0}],explored=0;
 const hardLoss=(e)=>p.scoreRows.some(w=>w.prior&&w.base===w.prior&&(e.get(w.flat)||0));
 const sort=(a,b)=>a.s.lost-b.s.lost||a.s.gained-b.s.gained||a.s.newAmbiguity-b.s.newAmbiguity||a.changes-b.changes||a.choices.join(',').localeCompare(b.choices.join(','));
 for(const g of p.changedOptions){const next=[];for(const state of beam)for(const o of g.options){if(o.clipped)continue;explored++;const effects=combineEffects(state.effects,o.effects);if(hardLoss(effects))continue;const s=score(p.scoreRows,effects);next.push({effects,choices:[...state.choices,o.index],changes:state.changes+(o.index!==0?1:0),s});}next.sort(sort);beam=next.slice(0,beamWidth);if(!beam.length)break;}
 const baselineEffects=p.changedOptions.reduce((a,g)=>combineEffects(a,g.options[0].effects),new Map()),baseline=score(p.scoreRows,baselineEffects),candidates=beam.filter(x=>x.choices.length===p.changedOptions.length&&x.s.lost===0&&x.s.gained===0&&x.s.newAmbiguity===0).slice(0,limit).map(x=>({choices:x.choices,changes:x.changes,score:x.s,placements:p.changedOptions.map((g,i)=>g.options[x.choices[i]].placement)}));
 return {candidates,baseline,optionStats,counts:{explored,beamWidth,finalBeam:beam.length,scorePixels:p.scoreRows.length},scope:p.scope,physicalFitCertified:false,releaseEligible:false};
}
module.exports={variants,prepare,search,score,combineEffects};
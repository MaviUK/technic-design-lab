/* Conservative exact native-source motion clearance for NEW fixed body stock.
 * Analytic swept coordinate boxes from all source triangle vertices, partitioned
 * over time; box overlap withholds clearance, it does not prove collision.
 * Existing mated interfaces and wheel spin during steering are not certified. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-cross-group-source-envelopes','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCrossGroupSourceEnvelopes,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicIncrementalMotionClearance=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,X,H){'use strict';
const schema='technic-incremental-fixed-body-source-motion-v1',EPS=1e-5,rad=Math.PI/180,flags=Object.freeze({...X.flags,incrementalOnly:true}),scope='Conservative positive axis separation of specified fixed native-source triangles from recorded front yaw and equal-rate rear rotor source triangles on every analytic subinterval. Boxes touching or overlapping are unresolved, not proven collisions. Front wheel spin, mated interactions, physical fit, full mechanism, strength and load remain uncertified.';
const ensure=(x,m)=>{if(!x)throw Error('Incremental motion clearance withheld: '+m);},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=a=>H.hash(JSON.stringify(a)),finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
function bounds(vertices){ensure(vertices.length&&vertices.every(finite3),'complete source vertices required');const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const p of vertices)for(let d=0;d<3;d++){lo[d]=Math.min(lo[d],p[d]);hi[d]=Math.max(hi[d],p[d]);}return {min:lo.map(v=>v-EPS),max:hi.map(v=>v+EPS)};}
function segments(range,step){ensure(Array.isArray(range)&&range.length===2&&range.every(Number.isFinite)&&range[0]<range[1]&&Number.isFinite(step)&&step>0&&step<=15,'invalid interval');const n=Math.ceil((range[1]-range[0])/step);ensure(n<=720,'too many intervals');return Array.from({length:n},(_,i)=>[range[0]+(range[1]-range[0])*i/n,range[0]+(range[1]-range[0])*(i+1)/n]);}
function sweptBox(vertices,kind,pivot,lever,range){
 ensure(vertices.length&&vertices.every(finite3)&&(['left','right','rear'].includes(kind)?finite3(pivot):kind==='tie'&&[-1,1].includes(lever)),'invalid exact motion group');
 ensure(Array.isArray(range)&&range.length===2&&range.every(Number.isFinite)&&range[0]<=range[1]&&range[1]-range[0]<=360,'invalid sweep range');
 const [lo,hi]=range.map(x=>x*rad),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 function add(d,a,b,o){const r=X.trigRange(a,b,lo,hi);min[d]=Math.min(min[d],o+r[0]);max[d]=Math.max(max[d],o+r[1]);}
 function stay(d,v){min[d]=Math.min(min[d],v);max[d]=Math.max(max[d],v);}
 for(const [x,y,z] of vertices){
   if(kind==='tie'){add(0,lever*20,0,x-lever*20);stay(1,y);add(2,0,lever*20,z);}
   else if(kind==='rear'){const a=x-pivot[0],b=y-pivot[1];add(0,a,-b,pivot[0]);add(1,b,a,pivot[1]);stay(2,z);}
   else{const a=x-pivot[0],b=z-pivot[2];add(0,a,-b,pivot[0]);stay(1,y);add(2,b,a,pivot[2]);}
 }
 return {min:min.map(v=>v-EPS),max:max.map(v=>v+EPS)};
}
function margin(a,b){return Math.max(...a.min.map((x,d)=>Math.max(b.min[d]-a.max[d],x-b.max[d])));}
function sweep(identity,meshes){const result=[];for(const r of identity.front){const g=identity.k.groups[r.id],pivot=g==='tie'?null:identity.k.pivots[g]?.map((v,d)=>v*(d===0?20:-20)),v=X.worldVertices(r,meshes.get(r.modelId));result.push({id:r.id,modelId:r.modelId,group:g,intervals:segments(identity.range,2).map(range=>({range,box:sweptBox(v,g,pivot,identity.k.lever,range)}))});}for(const r of identity.rear){const v=X.worldVertices(r,meshes.get(r.modelId));result.push({id:r.id,modelId:r.modelId,group:'rear',intervals:segments([0,360],15).map(range=>({range,box:sweptBox(v,'rear',[...identity.pivot,0],0,range)}))});}ensure(result.length&&new Set(result.map(x=>x.id)).size===result.length,'missing or duplicate moving records');return result;}
function screen(fixed,swept,meshes){ensure(fixed.length&&swept.length&&new Set(fixed.map(x=>x.id)).size===fixed.length,'unique fixed and moving records required');const moving=new Set(swept.map(p=>p.id)),rows=[];let checked=0;
 for(const record of fixed){ensure(!moving.has(record.id),'moving part supplied as fixed');const box=bounds(X.worldVertices(record,meshes.get(record.modelId))),unresolved=[];let minimum=Infinity;
  for(const p of swept){let worst=Infinity,worstInterval=null,unresolvedIntervals=0;for(const i of p.intervals){const m=margin(box,i.box);checked++;if(m<worst){worst=m;worstInterval=i.range;}if(m<=0)unresolvedIntervals++;}minimum=Math.min(minimum,worst);if(unresolvedIntervals)unresolved.push({movingId:p.id,group:p.group,unresolvedIntervals,worstInterval,worstMarginLdu:worst});}
  rows.push({id:record.id,modelId:record.modelId,separated:!unresolved.length,minimumBoxMarginLdu:minimum,unresolved});}
 return {fixedRecords:rows.length,movingRecords:swept.length,checkedIntervals:checked,strictlySeparated:rows.filter(r=>r.separated).length,unresolved:rows.filter(r=>!r.separated).length,rows,scope,...flags};}
function guardAdditions(parent,motion,proof,candidate,meshes){
 const base=parent.placements,raw=candidate.placements;
 ensure(X.verifyWithMeshes(parent,motion,proof,meshes),'exact authenticated motion proof required');
 ensure(raw.length>base.length&&same(raw.slice(0,base.length),base),'original placements modified or no additions');
 const a=C.validateAssembly(raw);ensure(a.ok&&a.components.length===1&&B.audit(raw).complete&&B.verifyRoundTrip(raw).unchanged,'candidate connected/native audit failed');
 const id=X.identity(parent,motion),moving=new Set([...id.front,...id.rear].map(r=>r.id)),newIds=new Set(raw.slice(base.length).map(p=>p.id));
 ensure(newIds.size===raw.length-base.length&&base.every(p=>!newIds.has(p.id)),'new placement identity changed');
 ensure(!a.mates.some(m=>(newIds.has(m.host)&&moving.has(m.shaft))||(newIds.has(m.shaft)&&moving.has(m.host))),'new contact with recorded moving geometry');
 const records=B.exportModel(raw).records.filter(r=>newIds.has(r.id));ensure(records.length===newIds.size,'missing new native mapping');
 const report=screen(records,sweep(id,meshes),meshes);return {schema,originalPlacementHash:hash(base),candidatePlacementHash:hash(raw),originalMotionProofHash:hash(proof),eligible:report.unresolved===0,report,scope,...flags};
}
return Object.freeze({schema,scope,flags,bounds,segments,sweptBox,margin,sweep,screen,guardAdditions});
});
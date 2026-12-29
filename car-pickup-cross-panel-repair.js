/* Exact local stock-beam replacement of two original mirrored cross-panels.
 * Does not alter the upper frames, original external pin centres or other
 * body placements. A local nominal candidate alone is not a source gate. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Shape=require('./car-shape-review');
const IDS=['regional-shell-1-0','regional-shell-1-1'],beam={5:'32316',7:'32524',9:'40490',11:'32525'},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),raw=(id,part,position,axis=[0,1,0],along=[0,0,1])=>({id,part,position,axis,along,colour_key:'unspecified'});
const flags={physicalFitCertified:false,independentCADAccepted:false,structuralStrengthAccepted:false,calibratedCameraUsedForSelection:false,heldOutUsedForSelection:false,releaseEligible:false};
function prepare(layout){
 const v=C.validateAssembly(layout.placements),by=new Map(layout.placements.map(p=>[p.id,p])),panels=IDS.map(id=>by.get(id)).sort((a,b)=>a.position[2]-b.position[2]);
 if(!v.ok||v.components.length!==1||panels.some(p=>!p||p.part!=='15458'||!same(p.axis,[1,0,0])||!same(p.along,[0,0,1]))||!same(panels.map(p=>p.position),[[8,12,-8],[8,12,8]]))throw Error('Expected exact original mirrored cross-panel geometry.');
 const required=panels.flatMap(p=>{const a=C.place(p),m=v.mates.filter(x=>x.host===p.id||x.shaft===p.id);
  if(m.length!==2||m.some(x=>x.host!==p.id||x.type!=='pin-joint'||by.get(x.shaft)?.part!=='2780'))throw Error('Unexpected cross-panel original mates.');
  return m.map(x=>{const port=a.ports.find(r=>r.index===x.port);if(!port||port.type!=='round'||Math.abs(port.axis[1])!==1||port.depth!==1||!same(port.center,[8,port.center[1],Math.sign(p.position[2])*7])||![11,13].includes(port.center[1]))throw Error('Unexpected original panel seat.');return {mate:x,center:port.center,axis:port.axis,depth:port.depth};});});
 const fixed=layout.placements.filter(p=>!IDS.includes(p.id)),cells=fixed.flatMap(p=>C.place(p).cells),ys=[11,12,13],rows=ys.map((y,i)=>{
  const out=[];for(const length of [11,9,7,5])for(let start=3;start+length-1<=13;start++){
   const holes=Array.from({length},(_,j)=>start+j);if((i===0||i===2)&&!holes.includes(7))continue;
   const pieces=[-1,1].map((sign,j)=>raw('open-cross-panel-row-'+i+'-'+j,beam[length],[8,y,sign*start],[0,1,0],[0,0,sign]));
   if(pieces.some(p=>C.place(p).cells.some(a=>cells.some(b=>C.cellOverlap(a,b)))))continue;
   out.push({y,start,length,holes,occupied:new Set(i===0||i===2?[7]:[]),pieces});
  }return out;
 });
 return {panels,required,fixed,rows,ys};
}
function pairs(a,b,used){
 const x=a.holes.filter(t=>b.holes.includes(t)&&!a.occupied.has(t)&&!b.occupied.has(t)&&!used.includes(t)),out=[];
 for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++)if(x[j]-x[i]>=2)out.push([x[i],x[j]]);
 return out.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])||Math.abs(a[0]-7)+Math.abs(a[1]-7)-Math.abs(b[0]-7)-Math.abs(b[1]-7)||a[0]-b[0]);
}
function enumerate(g,{maxPlans=42,maxPerPattern=3}={}){
 const patterns=[],results=[];for(const a of g.rows[0])for(const b of g.rows[1])for(const c of g.rows[2])patterns.push([a,b,c]);
 const span=x=>x.reduce((n,r)=>n+r.length,0),sig=x=>x.map(r=>r.start+':'+r.length).join('|'),wide=patterns.slice().sort((a,b)=>span(b)-span(a)||sig(a).localeCompare(sig(b))),open=patterns.slice().sort((a,b)=>span(a)-span(b)||sig(a).localeCompare(sig(b))),middle=patterns.slice().sort((a,b)=>Math.abs(span(a)-27)-Math.abs(span(b)-27)||sig(a).localeCompare(sig(b))),seen=new Set();
 for(let index=0;index<patterns.length&&results.length<maxPlans;index++)for(const sorted of [wide,middle,open]){
  const p=sorted[index],s=sig(p);if(seen.has(s)||results.length>=maxPlans)continue;seen.add(s);let count=0;
  outer:for(const a of pairs(p[0],p[1],[]))for(const b of pairs(p[1],p[2],a)){
   const joins=[a,b],pieces=p.flatMap(r=>r.pieces),pins=joins.flatMap((pair,i)=>[-1,1].flatMap((sign,j)=>pair.map((z,k)=>raw('open-cross-panel-join-'+i+'-'+j+'-'+k,'2780',[8,p[i].y+.5,sign*z],[0,1,0],[0,0,sign]))));
   results.push({rows:p.map(({y,start,length})=>({y,start,length})),joins,pieces,pins,added:pieces.concat(pins)});if(++count>=maxPerPattern||results.length>=maxPlans)break outer;
  }
 }
 return {results,stats:{beamOptions:g.rows.map(r=>r.length),patterns:patterns.length,considered:seen.size}};
}
function apply(layout,g,p){
 const before=C.validateAssembly(layout.placements),fixed=g.fixed,newIds=new Set(p.added.map(x=>x.id)),placements=fixed.concat(p.added),after=C.validateAssembly(placements);
 if(!after.ok||after.components.length!==1||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged||newIds.size!==p.added.length||fixed.some(x=>newIds.has(x.id)))return null;
 const keys=new Set(after.mates.map(key)),placed=new Map(p.added.map(x=>[x.id,C.place(x)])),originalGuests=new Map(g.required.map(r=>[r.mate.shaft,r])),matched=[];
 if(before.mates.some(m=>!IDS.includes(m.host)&&!IDS.includes(m.shaft)&&!keys.has(key(m))))return null;
 for(const r of g.required){const a=after.mates.filter(m=>m.shaft===r.mate.shaft&&newIds.has(m.host));if(a.length!==1||a[0].type!==r.mate.type||a[0].friction!==r.mate.friction)return null;const q=placed.get(a[0].host).ports.find(t=>t.index===a[0].port);if(!q||!same(q.center,r.center)||Math.abs(q.axis[1])!==1||q.depth!==r.depth)return null;matched.push({oldHost:r.mate.host,newHost:a[0].host,guest:a[0].shaft,center:q.center,axis:q.axis});}
 if(after.mates.some(m=>newIds.has(m.host)&&!newIds.has(m.shaft)&&!originalGuests.has(m.shaft)))return null;
 for(const pin of p.pins){const a=after.mates.filter(m=>m.shaft===pin.id);if(a.length!==2||a.some(q=>q.type!=='pin-joint'||!newIds.has(q.host)))return null;}
 const inventory=layout.regionalBodywork,rs=inventory?.panels?.filter(r=>IDS.includes(r.id));if(rs?.length!==2||!rs.every(r=>r.part==='15458'&&r.pins?.length===2))return null;
 const record=JSON.parse(JSON.stringify(inventory)),removed=record.panels.filter(r=>IDS.includes(r.id)),remaining=record.panels.filter(r=>!IDS.includes(r.id));
 if(!IDS.every(id=>record.partIds.includes(id)&&record.appearance[id]==='body'))return null;
 record.panels=remaining;record.partIds=record.partIds.filter(id=>!IDS.includes(id)).concat(p.added.map(x=>x.id));record.addedParts=record.partIds.length;
 for(const id of IDS)delete record.appearance[id];for(const x of p.pieces)record.appearance[x.id]='body';for(const x of p.pins)record.appearance[x.id]='pin';
 // Historical measurements remain provenance, not claims of original
 // panel moulds in the new bill of materials.
 record.targets=(record.targets??[]).map(t=>t.panelIds?.some(id=>IDS.includes(id))?{...t,panelIds:t.panelIds.filter(id=>!IDS.includes(id)),replacedPanelIds:t.panelIds.filter(id=>IDS.includes(id)),replacementPartIds:p.pieces.map(x=>x.id)}:t);
 const substitution={removed:IDS.slice(),originalPanelRecords:removed,added:p.added.map(x=>x.id),visible:p.pieces.map(x=>x.id),rows:p.rows,joins:p.joins,preservedOriginalJoints:matched,...flags};
 record.localSubstitutions=[...(record.localSubstitutions??[]),substitution];const x={...layout,placements,validation:after,bom:C.billOfMaterials(placements),regionalBodywork:record,localCrossPanelRepair:substitution,physicalFitCertified:false},rr=Shape.regionalReview(x);record.finalRegions=rr.regions;record.finalOverlap=rr.meanOverlapPercent;
 return x;
}
module.exports={prepare,enumerate,apply,flags,IDS};

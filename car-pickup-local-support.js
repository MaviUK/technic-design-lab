/* Local original pickup bonnet-frame substitution.
 * Keep every non-target placement and every original joint centre.
 * This enumerates nominal stock beam courses with staggered positive pins;
 * access, native meshes, source fidelity and physical fit are separate gates. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Editor=require('./editor-model'),E=1e-7,beam={3:'32523',5:'32316',7:'32524'},Y=[0,1,0],X=[1,0,0],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),raw=(id,part,position,axis=Y)=>({id,part,position,axis,along:X,colour_key:'unspecified'});
const flags={physicalFitCertified:false,independentCADAccepted:false,structuralStrengthAccepted:false,calibratedCameraUsedForSelection:false,heldOutUsedForSelection:false,releaseEligible:false};
function geometry(frames,mates,fixed){
 if(frames.length!==2||frames.some(p=>p.part!=='64179'||p.axis[2]!==1||!same(p.along,X))||frames[0].position[2]>=0||!same(frames[0].position.slice(0,2),frames[1].position.slice(0,2))||frames[0].position[2]!==-frames[1].position[2])throw Error('Need exact mirrored lower original bonnet frames.');
 const [cx,cy]=frames[0].position,lo=cx-3,hi=cx+3,ys=Array.from({length:5},(_,i)=>cy-2+i),zs=frames.map(p=>p.position[2]),required=frames.flatMap(f=>{const p=C.place(f);return mates.filter(m=>m.host===f.id).map(m=>{const r=p.ports.find(q=>q.index===m.port);if(!r||r.type!=='round'||Math.abs(r.axis[1])!==1||r.depth!==1||![ys[0],ys[4]].includes(r.center[1])||r.center[2]!==f.position[2])throw Error('Original lower frame has unsupported non-course interface.');return {mate:m,centre:r.center,axis:r.axis,depth:r.depth};});});
 if(required.length<8||zs.some(z=>ys.filter(y=>required.some(r=>r.centre[1]===y&&r.centre[2]===z)).length!==2))throw Error('Both original course levels need actual existing seats.');
 const cells=fixed.map(C.place).flatMap(p=>p.cells),rows=ys.map((y,i)=>{const all=[];for(const length of [7,5,3])for(let start=lo;start+length-1<=hi;start++){
   const req=required.filter(r=>r.centre[1]===y);if(req.some(r=>r.centre[0]<start||r.centre[0]>=start+length))continue;
   const add=zs.map((z,j)=>raw('open-local-bonnet-course-'+i+'-'+j,beam[length],[start,y,z])),placed=add.map(C.place);
   if(placed.some(p=>p.cells.some(a=>cells.some(b=>C.cellOverlap(a,b)))))continue;
   const occupied=new Set(req.map(r=>r.centre[0])),holes=Array.from({length},(_,i)=>start+i);
   all.push({y,start,length,holes,occupied,add});
 }return all;});
 return {frames,required,ys,zs,lo,hi,rows};
}
function pairs(a,b,busy){
 const x=a.holes.filter(x=>b.holes.includes(x)&&!a.occupied.has(x)&&!b.occupied.has(x)&&!busy.includes(x)),out=[];
 for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++)if(x[j]-x[i]>=2)out.push([x[i],x[j]]);
 return out.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])||a[0]-b[0]);
}
function enumerate(g,{maxPlans=140,maxVisited=16000}={}){
 const results=[],stats={beamOptions:g.rows.map(r=>r.length),visited:0,patterns:0};
 if(g.rows.some(a=>!a.length))return {results,stats};
 const patterns=[];function shape(i,a){if(i===g.rows.length){patterns.push(a);return;}for(const r of g.rows[i])shape(i+1,a.concat(r));}shape(0,[]);
 // Interleave wide source coverage with open/support-efficient alternatives.
 const width=a=>a.reduce((n,r)=>n+r.length,0),sig=a=>a.map(r=>r.start+':'+r.length).join('|'),wide=patterns.slice().sort((a,b)=>width(b)-width(a)||sig(a).localeCompare(sig(b))),open=patterns.slice().sort((a,b)=>width(a)-width(b)||sig(a).localeCompare(sig(b))),mixed=patterns.slice().sort((a,b)=>Math.abs(width(a)-25)-Math.abs(width(b)-25)||sig(a).localeCompare(sig(b)));
 const seen=new Set();
 for(let n=0;n<patterns.length&&results.length<maxPlans&&stats.visited<maxVisited;n++)for(const list of [wide,open,mixed]){
  const p=list[n],s=sig(p);if(seen.has(s)||results.length>=maxPlans||stats.visited>=maxVisited)continue;seen.add(s);stats.patterns++;
  let per=0;
  function attach(i,used,joins){if(per>=3||stats.visited++>=maxVisited||results.length>=maxPlans)return;if(i===p.length-1){
   const courseBeams=p.flatMap(r=>r.add),pins=joins.flatMap((xs,j)=>g.zs.flatMap((z,k)=>xs.map((x,u)=>raw('open-local-bonnet-join-'+j+'-'+k+'-'+u,'2780',[x,p[j].y+.5,z]))));
   results.push({rows:p.map(({y,start,length})=>({y,start,length})),joins:joins.map(x=>x.slice()),added:courseBeams.concat(pins),pinIds:pins.map(p=>p.id),...flags});per++;return;}
   for(const q of pairs(p[i],p[i+1],used))attach(i+1,q,joins.concat([q]));
  }attach(0,[],[]);
 }
 return {results,stats};
}
function apply(layout,g,p){
 const removed=new Set(g.frames.map(r=>r.id)),unchanged=layout.placements.filter(r=>!removed.has(r.id)),ids=new Set(unchanged.map(r=>r.id));
 if(p.added.some(r=>ids.has(r.id)))return null;
 const placements=unchanged.concat(p.added),v=C.validateAssembly(placements);if(!v.ok||v.components.length!==1||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return null;
 const old=C.validateAssembly(layout.placements),keys=new Set(v.mates.map(key)),newIds=new Set(p.added.map(x=>x.id)),reqByShaft=new Map(g.required.map(r=>[r.mate.shaft,r]));
 if(old.mates.some(m=>!removed.has(m.host)&&!removed.has(m.shaft)&&!keys.has(key(m))))return null;
 const newPlaced=new Map(p.added.map(r=>[r.id,C.place(r)])),matched=[];
 for(const r of g.required){
  const a=v.mates.filter(m=>m.shaft===r.mate.shaft&&newIds.has(m.host));if(a.length!==1)return null;
  const q=newPlaced.get(a[0].host).ports.find(q=>q.index===a[0].port);
  if(a[0].type!==r.mate.type||!q||!same(q.center,r.centre)||Math.abs(q.axis[1])!==1||q.depth!==r.depth)return null;
  matched.push({oldHost:r.mate.host,newHost:a[0].host,guest:a[0].shaft,centre:q.center});
 }
 if(v.mates.some(m=>!newIds.has(m.shaft)&&newIds.has(m.host)&&!reqByShaft.has(m.shaft)))return null;
 for(const id of p.pinIds){const a=v.mates.filter(m=>m.shaft===id);if(a.length!==2||a.some(m=>m.type!=='pin-joint'||!newIds.has(m.host)))return null;}
 const upper=JSON.parse(JSON.stringify(layout.upperBodywork));
 for(const m of upper?.modules??[]){if(m.role!=='bonnet')continue;for(const k of ['partIds','supportPartIds'])if(Array.isArray(m[k])&&m[k].some(id=>removed.has(id)))m[k]=m[k].filter(id=>!removed.has(id)).concat(p.added.map(x=>x.id));if(Array.isArray(m.towerLayers)&&m.towerLayers[0]?.part==='64179'&&m.towerLayers[0]?.height===5)m.towerLayers=p.rows.map(r=>({part:beam[r.length],height:1})).concat(m.towerLayers.slice(1));m.localSupportSubstitution={removed:[...removed],added:p.added.map(x=>x.id),rows:p.rows,joins:p.joins,...flags};}
 if(Number.isFinite(upper?.addedParts))upper.addedParts+=p.added.length-removed.size;
 return {...layout,placements,validation:v,bom:Editor.bom(placements),upperBodywork:upper,localBonnetSupport:{removed:[...removed],added:p.added.map(x=>x.id),rows:p.rows,joins:p.joins,preservedOriginalJoints:matched,...flags},physicalFitCertified:false};
}
function prepare(layout){
 const frames=['upper-bonnet-support-0--1','upper-bonnet-support-0-1'].map(id=>layout.placements.find(p=>p.id===id)),v=C.validateAssembly(layout.placements);
 if(frames.some(p=>!p)||!v.ok||v.components.length!==1)throw Error('Exact original connected lower bonnet support required.');
 return geometry(frames,v.mates,layout.placements.filter(p=>!frames.some(r=>r.id===p.id)));
}
module.exports={geometry,pairs,enumerate,apply,prepare,flags};

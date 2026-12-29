/* Original estate rear gear corridor: mirror stock beam courses around
 * the two required 11x7 side support openings. No accepted placements
 * outside the diagnosed support frames may change. Research only. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge');
const Y=[0,1,0],X=[1,0,0],IDS=['upper-boot-support-0--1','upper-boot-support-0-1'],beam={2:'43857',3:'32523',5:'32316',7:'32524'},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),raw=(id,part,position)=>({id,part,position,axis:Y,along:X,colour_key:'unspecified'});
const flags=Object.freeze({physicalFitCertified:false,structuralStrengthCertified:false,continuousMotionCertified:false,ordinaryInterchangeAccepted:false,releaseEligible:false});
function prepare(body,gear){
 const b=C.validateAssembly(body.placements),by=new Map(body.placements.map(p=>[p.id,p])),frames=IDS.map(id=>by.get(id));
 if(!b.ok||gear.station!==61||gear.height!==7||frames.some((p,i)=>!p||p.part!=='39794'||!same(p.position,[61,9,i?6:-6])||!same(p.axis,[0,0,1])||!same(p.along,X)))throw Error('Exact original estate gear corridor required.');
 const required=frames.flatMap(p=>{const q=C.place(p),mates=b.mates.filter(m=>m.host===p.id||m.shaft===p.id);if(mates.length!==4)throw Error('Original support seats changed.');return mates.map(m=>{const a=q.ports.find(x=>x.index===m.port);if(m.host!==p.id||m.type!=='pin-joint'||by.get(m.shaft)?.part!=='2780'||!a||a.type!=='round'||a.depth!==1||Math.abs(a.axis[1])!==1||![57,65].includes(a.center[0])||![6,12].includes(a.center[1])||a.center[2]!==p.position[2])throw Error('Unexpected original support connection.');return {mate:m,center:a.center,axis:a.axis,depth:a.depth};});});
 const fixedBody=body.placements.filter(p=>!IDS.includes(p.id)),fixed=fixedBody.concat(gear.added),placed=fixed.map(C.place),cells=placed.flatMap(p=>p.cells.map(c=>({...c,owner:p.id}))).filter(a=>a.box.max[0]>=52&&a.box.min[0]<=70&&a.box.max[1]>=5&&a.box.min[1]<=13&&a.box.max[2]>=-7&&a.box.min[2]<=7);
 const occupied=new Set(placed.filter(p=>p.rod?.kind==='pin'&&Math.abs(p.rod.axis[1])===1).flatMap(p=>[-.5,.5].map(t=>[p.rod.center[0],p.rod.center[1]+t,p.rod.center[2]].join(','))));
 const sides=[{name:'forward',target:57,min:52,max:60},{name:'aft',target:65,min:62,max:70}],zs=[-6,6],ys=Array.from({length:7},(_,i)=>6+i);
 const diagnostics=[];const definitions=sides.map(s=>({s,rows:ys.map((y,i)=>{
  const rows=[],blocked={},d={side:s.name,y,collisions:0,busy:0,allowed:0,blocked};diagnostics.push(d);for(const len of [2,3,5,7])for(let start=s.min;start+len-1<=s.max;start++){
   const xs=Array.from({length:len},(_,j)=>start+j);if((i===0||i===6)&&!xs.includes(s.target))continue;
   const pieces=zs.map((z,j)=>raw('estate-open-'+s.name+'-row-'+i+'-'+j,beam[len],[start,y,z])),q=pieces.map(C.place);
   const hits=new Set(q.flatMap(p=>p.cells.flatMap(a=>cells.filter(b=>C.cellOverlap(a,b)).map(b=>b.owner))));if(hits.size){d.collisions++;for(const id of hits)blocked[id]=(blocked[id]??0)+1;continue;}
   const busy=new Set(xs.filter(x=>zs.some(z=>occupied.has([x,y,z].join(',')))));if(i===0||i===6)busy.add(s.target);
   const cover=xs.filter(x=>x>=56&&x<=66).length,centre=start+(len-1)/2,score=Math.abs(centre-(s.target+(s.name==='forward'?-1:1)))+Math.abs(len-5)*.3+(len-cover)*.12;
   if(xs.filter(x=>!busy.has(x)).length<(i===0||i===6?1:2)){d.busy++;continue;}d.allowed++;
   rows.push({y,start,len,xs,busy,pieces,score});
  }return rows.sort((a,b)=>a.score-b.score||a.start-b.start||a.len-b.len);
 })}));
 return {body,gear,frames,required,fixedBody,fixed,zs,ys,definitions,diagnostics};
}
function pairs(a,b,used){
 const x=a.xs.filter(v=>b.xs.includes(v)&&!a.busy.has(v)&&!b.busy.has(v)&&!used.includes(v)),out=[];
 for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++)if(x[j]-x[i]>=2)out.push([x[i],x[j]]);
 return out.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])||a[0]-b[0]).concat(x.map(v=>[v]));
}
function enumerateColumn(q,zs,{limit=30,visitBudget=250000}={}){
 const results=[],stats={rowOptions:q.rows.map(r=>r.length),visited:0,fullPlans:0};if(q.rows.some(r=>!r.length))return {results,stats};const seen=new Set();
 function go(rows,joins,used,score){if(results.length>=limit||stats.visited++>=visitBudget)return;const i=rows.length;if(i===q.rows.length){if(joins.reduce((n,p)=>n+p.length,0)<8)return;const sig=JSON.stringify([rows.map(r=>[r.start,r.len]),joins]);if(seen.has(sig))return;seen.add(sig);const pieces=rows.flatMap(r=>r.pieces),pins=joins.flatMap((xs,j)=>zs.flatMap((z,k)=>xs.map((x,u)=>raw('estate-open-'+q.s.name+'-join-'+j+'-'+k+'-'+u,'2780',[x,rows[j].y+.5,z]))));results.push({rows:rows.map(r=>({y:r.y,start:r.start,length:r.len})),joins,pieces,pins,added:pieces.concat(pins),score});stats.fullPlans++;return;}
  let options=q.rows[i];for(const r of options){if(i===0)go([r],[],[],r.score);else for(const p of pairs(rows.at(-1),r,used)){go(rows.concat(r),joins.concat([p]),p,score+r.score);if(results.length>=limit||stats.visited>=visitBudget)return;}}
 }
 // Avoid a single dense initial course pattern monopolising the frontier.
 for(const r of q.rows[0]){if(results.length>=limit||stats.visited>=visitBudget)break;let n=results.length;const localLimit=Math.min(limit,n+4);function branch(rows,joins,used,score){if(results.length>=localLimit||stats.visited++>=visitBudget)return;const i=rows.length;if(i===q.rows.length){if(joins.reduce((n,p)=>n+p.length,0)<8)return;const sig=JSON.stringify([rows.map(r=>[r.start,r.len]),joins]);if(seen.has(sig))return;seen.add(sig);const pieces=rows.flatMap(r=>r.pieces),pins=joins.flatMap((xs,j)=>zs.flatMap((z,k)=>xs.map((x,u)=>raw('estate-open-'+q.s.name+'-join-'+j+'-'+k+'-'+u,'2780',[x,rows[j].y+.5,z]))));results.push({rows:rows.map(r=>({y:r.y,start:r.start,length:r.len})),joins,pieces,pins,added:pieces.concat(pins),score});stats.fullPlans++;return;}
 for(const x of q.rows[i])for(const p of pairs(rows.at(-1),x,used)){branch(rows.concat(x),joins.concat([p]),p,score+x.score);if(results.length>=localLimit||stats.visited>=visitBudget)return;}}
 branch([r],[],[],r.score);}
 if(results.length<limit&&stats.visited<visitBudget)go([],[],[],0);
 return {results,stats};
}
function apply(g,left,right){
 const old=C.validateAssembly(g.body.placements),gearOld=C.validateAssembly(g.gear.placements),added=left.added.concat(right.added),ids=new Set(added.map(p=>p.id)),all=g.fixed.concat(added),v=C.validateAssembly(all);
 if(!v.ok||v.components.length!==1||!B.audit(all).complete||!B.verifyRoundTrip(all).unchanged||ids.size!==added.length||g.fixed.some(p=>ids.has(p.id)))return null;
 const keys=new Set(v.mates.map(key));if(old.mates.some(m=>!IDS.includes(m.host)&&!IDS.includes(m.shaft)&&!keys.has(key(m)))||gearOld.mates.some(m=>!keys.has(key(m))))return null;
 const requiredGuests=new Set(g.required.map(r=>r.mate.shaft)),matched=[],by=new Map(added.map(p=>[p.id,C.place(p)]));
 for(const r of g.required){const q=v.mates.filter(m=>m.shaft===r.mate.shaft&&ids.has(m.host));if(q.length!==1||q[0].type!==r.mate.type||q[0].friction!==r.mate.friction)return null;const p=by.get(q[0].host).ports.find(x=>x.index===q[0].port);if(!p||!same(p.center,r.center)||Math.abs(p.axis[1])!==1||p.depth!==r.depth)return null;matched.push({shaft:r.mate.shaft,prior:r.mate.host,next:q[0].host,center:p.center});}
 if(v.mates.some(m=>ids.has(m.host)&&!ids.has(m.shaft)&&!requiredGuests.has(m.shaft)))return null;
 for(const p of left.pins.concat(right.pins)){const q=v.mates.filter(m=>m.shaft===p.id);if(q.length!==2||q.some(m=>m.type!=='pin-joint'||!ids.has(m.host)))return null;}
 const record={removed:IDS.slice(),added:added.map(p=>p.id),forward:{rows:left.rows,joins:left.joins},aft:{rows:right.rows,joins:right.joins},retainedOriginalSeatMates:matched,...flags};
 const upp=JSON.parse(JSON.stringify(g.body.upperBodywork));for(const m of upp?.modules??[]){if(m.role!=='boot')continue;for(const k of ['partIds','supportPartIds'])if(Array.isArray(m[k])&&m[k].some(id=>IDS.includes(id)))m[k]=m[k].filter(id=>!IDS.includes(id)).concat(record.added);m.localGearCorridorSupportSubstitution=record;}if(Number.isFinite(upp?.addedParts))upp.addedParts+=added.length-IDS.length;
 return {...g.body,placements:all,validation:v,bom:C.billOfMaterials(all),upperBodywork:upp,localGearCorridorSupport:record,gearCouplingResearch:{schema:g.gear.schema,gearPairs:g.gear.gearPairs,parts:g.gear.added.map(p=>p.id),nominalRatio:1,differential:false,...flags},physicalFitCertified:false};
}
module.exports={prepare,enumerateColumn,apply,pairs,flags,IDS};

/* v0.91: bounded, mirrored mounting search over executable nominal part geometry. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-part-portfolio'):root.TechnicCarPortfolio,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel);
 if(local)module.exports=api;else root.TechnicCarSelection=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(I,P,C,M){
 'use strict';
 const schema='technic-vehicle-part-selection-v1',E=1e-7,X=[1,0,0],Y=[0,1,0],round=n=>Math.round(n*1e6)/1e6||0,sub=(a,b)=>a.map((n,i)=>round(n-b[i])),eq=(a,b)=>a.every((n,i)=>Math.abs(n-b[i])<E),
   policy=Object.freeze({maxProposalsPerFamily:360,maxFullAuditsPerFamily:12,minimumPinSeparationStuds:2}),
   scope='Original mirrored two-pin-per-side attachment alternatives, independent of the existing vehicle preview. Nominal contact and sampled hull/space checks only; no completed body, strength, physical fit, colour SKU, assembly access or working mechanism is certified. Static component fits are not installed mechanisms.',
   families=[['beam','Liftarm supports'],['panel','Flat panels'],['curved-panel','Curved panels'],['frame','Frame supports']];
 const raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
 // Reflection compares actual envelope cells and port centres/types, rather
 // than assuming a flipped rotation produces a mirrored mould.
 function key(p,a,mirror=false){
   const r=v=>{const d=sub(v,a);return [d[0],d[1],mirror?-d[2]||0:d[2]];};
   const cells=p.cells.map(c=>{const lo=r(c.box.min),hi=r(c.box.max);if(mirror)[lo[2],hi[2]]=[hi[2],lo[2]];return JSON.stringify([lo,hi]);}).sort();
   const ports=p.ports.map(q=>JSON.stringify([r(q.center),q.axis.map(Math.abs),q.type,q.depth])).sort();
   return JSON.stringify([cells,ports]);
 }
 function templates(){
   const all=[];
   for(const e of I.find('body-support'))for(const {axis,along} of I.orientations){
     if(Math.abs(axis[1])!==1)continue;
     const p=C.place(raw('template',e.id,[0,0,0],axis,along)),ports=p.ports.filter(q=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[1])===1);
     for(const a of ports)for(const b of ports){
       const gap=round(b.center[0]-a.center[0]);
       if(gap<policy.minimumPinSeparationStuds||Math.abs(a.center[1]-b.center[1])>E||Math.abs(a.center[2]-b.center[2])>E)continue;
       all.push({part:e.id,kind:e.kind,axis,along,anchor:a.center,ports:[a.index,b.index],gap,key:key(p,a.center),mirror:key(p,a.center,true),extent:round(I.bounds(p).max[2]-a.center[2]),length:round(I.bounds(p).max[0]-I.bounds(p).min[0])});
     }
   }
   const byKey=new Map();for(const t of all){const k=t.part+':'+t.gap+':'+t.key;if(!byKey.has(k))byKey.set(k,t);}
   return [...byKey.values()].flatMap(t=>{const opposite=byKey.get(t.part+':'+t.gap+':'+t.mirror);return opposite?[{...t,opposite}]:[];}).sort((a,b)=>b.extent-a.extent||(a.length-a.gap)-(b.length-b.gap)||a.part.localeCompare(b.part));
 }
 let cached;
 function anchors(report,target){
   const ports=report.bodyMountSites.filter(a=>Math.abs(a.axis[1])===1),positives=ports.filter(p=>p.center[2]>0),pairs=[];
   for(const a of positives)for(const b of positives){
     const gap=round(b.center[0]-a.center[0]);if(gap<policy.minimumPinSeparationStuds||a.center[1]!==b.center[1]||a.center[2]!==b.center[2])continue;
     const mirror=p=>ports.find(q=>eq(q.center,[p.center[0],p.center[1],-p.center[2]]));
     const na=mirror(a),nb=mirror(b);if(na&&nb)pairs.push({hosts:[a,b,na,nb],gap,center:(a.center[0]+b.center[0])/2});
   }
   return pairs.sort((a,b)=>Math.abs(a.center-target.dimensions.lengthStuds/2)-Math.abs(b.center-target.dimensions.lengthStuds/2)||b.gap-a.gap);
 }
 function proposal(t,pair){
   const hosts=pair.hosts,components=[t,t.opposite].map((q,i)=>raw('select-body-'+i,q.part,sub(hosts[i*2].center.map((n,j)=>n+(j===1?1:0)),q.anchor),q.axis.slice(),q.along.slice())),
     pins=hosts.map((a,i)=>raw('select-pin-'+i,'2780',a.center.map((n,j)=>n+(j===1?.5:0)),Y.slice(),X.slice())),
     expected=hosts.map((h,i)=>({pin:pins[i].id,host:h.partId,hostPort:Number(h.portId.slice(h.portId.lastIndexOf(':')+1)),component:components[Math.floor(i/2)].id,componentPort:[t,t.opposite][Math.floor(i/2)].ports[i%2]}));
   return {added:[...components,...pins],expected};
 }
 function exact(report,expected){
   if(expected.length!==4||new Set(expected.map(e=>e.pin)).size!==4||new Set(expected.map(e=>e.host+':'+e.hostPort)).size!==4||new Set(expected.map(e=>e.component+':'+e.componentPort)).size!==4)return false;
   return expected.every(e=>{const m=report.validation.mates.filter(q=>q.shaft===e.pin);return m.length===2&&m.every(q=>q.type==='pin-joint')&&m.some(q=>q.host===e.host&&q.port===e.hostPort)&&m.some(q=>q.host===e.component&&q.port===e.componentPort);});
 }
 function lateralGap(target,placed){
   const g=target.grid,p=.5,outer=[];
   for(const c of placed.cells){
     const x=Math.floor((c.box.min[0]+c.box.max[0])/2/p),y=Math.floor((c.box.min[1]+c.box.max[1])/2/p);
     if(x<g.lo[0]||x>=g.hi[0]||y<g.lo[1]||y>=g.hi[1])continue;
     for(let z=g.hi[2]-1;z>=g.lo[2];z--)if(g.cells[((x-g.lo[0])*g.n[1]+y-g.lo[1])*g.n[2]+z-g.lo[2]]){outer.push(Math.max(0,(z+1)*p-c.box.max[2]));break;}
   }
   return outer.length?round(outer.reduce((s,v)=>s+v,0)/outer.length):null;
 }
 function generate(study){
   const target=study.target,base=study.candidates.find(c=>c.id===study.preferredId&&c.placements.length)||study.candidates.find(c=>c.placements.length),pkg=study.packages.find(p=>p.id===base?.packageId)||study.packages[0],
     candidates=[],portfolio=I.inventory().summary,bayReview=pkg?I.reviewBays(pkg):[],
     report=base&&P.audit(target,pkg,base.placements),eligible=!!(report?.ok&&base.id===study.preferredId&&base.summary.status==='nominal-packaged-frame');
   const pairs=report?.ok?anchors(report,target):[],baseCells=report?.ok?base.placements.flatMap(p=>I.cells(C.place(p))):[];
   cached??=templates();
   for(const [kind,label] of families){
     const ts=cached.filter(t=>t.kind===kind),rejects={target:0,wheel:0,reserved:0,collision:0,invalid:0},quick=[];let proposals=0,audits=0;
     // Explore all distinct anchor regions before trying extra overhang/shape
     // variants at a single pair; otherwise a dense central rail can exhaust
     // the budget before the search even reaches a free mounting site.
     const groups=pairs.map(pair=>({pair,ts:ts.filter(t=>t.gap===pair.gap)})).filter(g=>g.ts.length);
     const rounds=groups.reduce((n,g)=>Math.max(n,g.ts.length),0);
     search:for(let variant=0;variant<rounds;variant++)for(const group of groups){
       const t=group.ts[variant],pair=group.pair;if(!t)continue;
       if(proposals>=policy.maxProposalsPerFamily)break search;proposals++;
       const p=proposal(t,pair);let parts;
       try{parts=p.added.map(C.place);}catch{rejects.invalid++;continue;}
       const cells=parts.flatMap(I.cells),body=parts.slice(0,2).map(I.cells);
       if(cells.some(c=>!P.hullBox(target,c.box).inside)){rejects.target++;continue;}
       if(cells.some(c=>pkg.wheelReservations.some(w=>C.cellOverlap(c,w)))){rejects.wheel++;continue;}
       if(cells.some(c=>pkg.zones.some(z=>z.status==='reserved'&&C.cellOverlap(c,{box:z.box})))){rejects.reserved++;continue;}
       if(body.flat().some(c=>baseCells.some(b=>C.cellOverlap(c,b)))||body[0].some(c=>body[1].some(b=>C.cellOverlap(c,b)))){rejects.collision++;continue;}
       const gap=lateralGap(target,parts[0]);quick.push({...p,t,pair,gap});
     }
     quick.sort((a,b)=>(a.gap??Infinity)-(b.gap??Infinity)||b.pair.gap-a.pair.gap||a.t.part.localeCompare(b.t.part));
     let chosen=null;
     for(const p of quick.slice(0,policy.maxFullAuditsPerFamily)){
       audits++;const placements=[...base.placements,...p.added],a=P.audit(target,pkg,placements);
       if(!a.ok||!exact(a,p.expected)){rejects.invalid++;continue;}
       chosen={id:kind,label,placements,added:p.added,expected:p.expected,report:a,summary:{id:kind,label,status:eligible?'nominal-attachment-candidate':'nominal-attachment-provisional',partId:p.t.part,partName:I.describe(p.t.part).name,addedParts:p.added.length,exactPinAttachments:p.expected.length,anchorSeparationStuds:p.pair.gap,meanLateralGapStuds:p.gap,nominalIssues:a.validation.issues.length,reservationConflicts:a.conflicts.length,connectedGroups:a.validation.components.length,moduleBom:M.bom(p.added),proposals,audits,rejects,physicalFitCertified:false}};break;
     }
     candidates.push(chosen||{id:kind,label,placements:[],summary:{id:kind,label,status:'withheld',reason:!report?.ok?'No valid base frame.':!ts.length?'No supported mirrored two-hole geometry.':!pairs.length?'No mirrored free rail port pairs.':'No proposal passed all nominal mounting and clearance checks within the search budget.',proposals,audits,rejects,physicalFitCertified:false}});
   }
   const preferred=eligible?candidates.filter(c=>c.placements.length).sort((a,b)=>(a.summary.meanLateralGapStuds??Infinity)-(b.summary.meanLateralGapStuds??Infinity)||b.summary.anchorSeparationStuds-a.summary.anchorSeparationStuds||a.id.localeCompare(b.id))[0]:null;
   return {schema,packageStudy:study,base,package:pkg,candidates,preferredId:preferred?.id??null,summary:{schema,status:preferred?'nominal-attachment-options':'selection-withheld',baseFrameId:base?.id??null,packageId:pkg?.id??null,preferredId:preferred?.id??null,portfolio,bayReview,candidates:candidates.map(c=>c.summary),mirroredAnchorPairCount:pairs.length,policy,scope,physicalFitCertified:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(c=>c.id===id);if(!c?.placements.length)throw Error('Choose a generated nominal attachment candidate.');
   const base=study.base.placements,all=M.validate(c.placements);
   if(JSON.stringify(all.slice(0,base.length))!==JSON.stringify(M.validate(base))||JSON.stringify(all.slice(base.length))!==JSON.stringify(M.validate(c.added)))throw Error('Attachment placements changed.');
   const added=all.slice(base.length),parts=added.slice(0,2).map(C.place),pins=added.slice(2),hosts=new Set(base.map(p=>p.id));
   const left=parts[0],right=parts[1],origin=[0,0,0];
   if(added.length!==6||!left||!right||left.part!==right.part||!I.find('body-support').some(e=>e.id===left.part)||key(left,origin,true)!==key(right,origin)||pins.some(p=>p.part!=='2780')||!c.expected.every(e=>hosts.has(e.host)&&pins.some(p=>p.id===e.pin)&&parts.some(p=>p.id===e.component))||parts.some(p=>c.expected.filter(e=>e.component===p.id).length!==2))throw Error('Attachment identities or mirror geometry changed.');
   const a=P.audit(study.packageStudy.target,study.package,all);
   if(!a.ok||!exact(a,c.expected))throw Error('Attachment no longer passes its exact nominal audit.');
   return {schema:'technic-vehicle-attachment-study-v1',candidateId:id,baseFrameId:study.base.id,packageId:study.package.id,placements:all,bom:a.bom,moduleBom:M.bom(c.added),attachments:c.expected,validation:a.validation,review:c.summary,physicalFitCertified:false,buildabilityPromoted:false,scope};
 }
 return Object.freeze({generate,exportStudy,policy,scope});
});

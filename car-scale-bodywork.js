/* v0.61 Original pinned Technic side structure around fixed wheels.
 * No invented panel geometry; horizontal liftarm courses leave static
 * tyre openings and use two distinct, seated pins per exterior piece. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections,local?require('./car-wheel-mount'):root.TechnicCarMount);
 if(local)module.exports=api;else root.TechnicCarScaleBodywork=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,Mount){
 'use strict';
 const EPS=1e-7,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],copy=o=>JSON.parse(JSON.stringify(o)),round=n=>Math.round(n*100)/100;
 const beamIds={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},lengths=[15,13,11,9,7,5,3,2];
 const scope='Original stepped liftarm side structure only. Full pin seating, static reserved tyre volumes and sampled side/plan envelopes checked. No smooth moulded exterior, steering/suspension swept clearance, assembly sequence, structural strength or physical fit certification. Paint is preview-only.';
 function profileAt(stations,x){
   const a=stations[Math.floor(x)],b=stations[Math.ceil(x)],t=x-Math.floor(x);
   return {top:a.top+(b.top-a.top)*t,bottom:a.bottom+(b.bottom-a.bottom)*t,planWidth:a.planWidth+(b.planWidth-a.planWidth)*t};
 }
 function boxFits(layout,box,visible=true){
   const s=layout.target.stations,g=layout.mount.groundPlaneStuds,lo=box.min[0],hi=box.max[0];
   if(lo<-EPS||hi>s.length-1+EPS)return false;
   const points=[Math.max(0,lo),Math.min(s.length-1,hi)];
   for(let x=Math.ceil(lo);x<hi;x++)points.push(x);
   return points.every(x=>{const p=profileAt(s,x);return box.max[1]<=p.top+g+EPS&&(!visible||box.min[1]>=p.bottom+g-EPS)&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))<=p.planWidth/2+EPS;});
 }
function valid(layout){const q=layout.researchCabinReference,L=layout.dimensions.lengthStuds;return q?.schema==='technic-research-source-cabin-reference-v1'&&q.status==='estimated-source-corroborated'&&Number.isInteger(q.cabinStart)&&Number.isInteger(q.cabinEnd)&&q.cabinStart>=5&&q.cabinEnd<=L-5&&q.cabinEnd-q.cabinStart>=6&&q.transitions?.length===2&&q.transitions.every(t=>[...t.foot,...t.crest,t.halfWidthStuds].every(Number.isFinite)&&t.crest[1]>t.foot[1]+2&&t.halfWidthStuds>=2);}
function corridorClear(layout,box){if(!valid(layout))return true;const g=layout.mount.groundPlaneStuds;return layout.researchCabinReference.transitions.every(t=>{const lo=t.foot[1]+g+.75,hi=t.crest[1]+g-.75,half=t.halfWidthStuds*.65;if(box.max[1]<=lo||box.min[1]>=hi||box.max[2]<=-half||box.min[2]>=half)return true;const xAt=y=>t.foot[0]+(t.crest[0]-t.foot[0])*(y-g-t.foot[1])/(t.crest[1]-t.foot[1]),a=xAt(Math.max(lo,box.min[1])),b=xAt(Math.min(hi,box.max[1]));return box.max[0]<=Math.min(a,b)-.6||box.min[0]>=Math.max(a,b)+.6;});}

 function reserveFits(layout,box){
   if(!corridorClear(layout,box))return false;
   return layout.mount.staticArchReservations.every(a=>{
     const [x,y,z]=a.centre,r=a.radiusStuds,h=a.halfWidthStuds;
     if(box.max[2]<=z-h+EPS||box.min[2]>=z+h-EPS)return true;
     return Math.hypot(Math.max(box.min[0]-x,0,x-box.max[0]),Math.max(box.min[1]-y,0,y-box.max[1]))>=r-EPS;
   });
 }
 function unit(x,y,z){return {min:[x-.5,y-.5,z-.5],max:[x+.5,y+.5,z+.5]};}
 function runs(xs){
   const result=[];for(const x of xs){if(!result.length||x!==result.at(-1).at(-1)+1)result.push([]);result.at(-1).push(x);}return result;
 }
 function candidates(available,anchors,axles,r,upper,outerLimit,short=false){
   const out=[];
   for(const run of runs(available))for(const n of lengths){
     if(n<(short?2:3)||n>run.length)continue;
     for(let k=0;k+n<=run.length;k++){
       const start=run[k],end=start+n-1;
       const a=run.slice(k,k+n).filter(x=>anchors.has(x));
       if(a.length<2)continue;
       // Two separated fasteners near the ends, so no speculative long
       // one-sided cantilever. At later levels use unused holes only.
       const left=a[0],right=a.at(-1);
       if(right-left<(short&&n===2?1:2)||left-start>outerLimit||end-right>outerLimit)continue;
       const bridges=upper?axles.filter(x=>start-.5<=x-r+EPS&&end+.5>=x+r-EPS&&left<x&&right>x):[];
       const near=axles.reduce((v,x)=>Math.min(v,Math.abs((start+end)/2-x)),Infinity);
       out.push({start,end,n,pins:[left,right],bridges,score:n+bridges.length*100-near*.025});
     }
   }
   return out.sort((a,b)=>b.score-a.score||a.start-b.start||a.n-b.n);
 }
 function refine(layout,{maxParts=250,bodyFirst=false,largeContours=false}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||!Array.isArray(layout.placements)||layout.scaleBodywork)throw Error('Start with a captured scale chassis without side bodywork.');
   const out=copy(layout),base=M.validate(layout.placements);
   if(typeof bodyFirst!=='boolean'||!Number.isInteger(maxParts)||maxParts<base.length||maxParts>(largeContours?M.CAPACITY:M.MAX))throw Error('Invalid side structure part budget.');
   const withheld=reason=>({...out,scaleBodywork:{status:'withheld',reason,scope,physicalFitCertified:false,staticOnly:true,addedParts:0,arches:[]}});
   if(layout.mount?.status!=='nominal-mounted')return withheld('Side bodywork requires all four nominally mounted wheels.');
   const validation=C.validateAssembly(base);
   if(!validation.ok)throw Error('The mounted chassis has unresolved nominal geometry.');
   const d=layout.dimensions,stations=layout.target.stations;
   if(!Array.isArray(stations)||stations.length!==d.lengthStuds+1||stations.some((s,i)=>s.x!==i||![s.top,s.bottom,s.planWidth].every(Number.isFinite)||s.top<s.bottom||s.planWidth<=0))throw Error('Invalid sampled bodywork target.');
   const axles=d.axlesStuds,r=layout.mount.staticArchReservations[0].radiusStuds,railHalf=(d.railWidthStuds-1)/2,railY=d.railYStuds;
   const railParts=base.filter(p=>p.id.startsWith('wheelbase-rail-')),freeRail=new Set();
   const usedPorts=(v)=>new Set(v.mates.map(t=>t.host+':'+t.port));
   const railPorts=new Map(railParts.flatMap(p=>C.place(p).ports.map(t=>[t.center.join(','),t])));
   const used=usedPorts(validation);
   for(let x=1;x<=d.lengthStuds-2;x++)if([-1,1].every(s=>{const p=railPorts.get([x,railY,s*railHalf].join(','));return p&&!used.has(p.id);}))freeRail.add(x);
   // An unchanged chassis is the fallback for all failures. Choose the outer
   // plane closest to the target tyre-side breadth, not an invented offset.
   const directPlanes=lengths.map(n=>({n,z:railHalf+n-1})),planes=directPlanes.concat(bodyFirst?directPlanes.filter(p=>p.n>=3).map(p=>({n:p.n,z:p.z+1,compound:true})):[]).filter(a=>a.n>=2&&a.z>=Math.abs(layout.wheelProposal.centres[0][2])-.5&&a.z+.5<=d.overallWidthStuds/2+EPS).sort((a,b)=>b.z-a.z);
   if(!planes.length)return withheld('No supported outrigger span reaches the outer side plane inside the target width.');
   const add=(id,part,position,along=X)=>({id,part,position,axis:Y,along,colour_key:'unspecified'});
   const visibleFits=(x,y,z)=>boxFits(layout,unit(x,y,z),true)&&reserveFits(layout,unit(x,y,z));
   function outriggersFit(x,plane){
     const z=plane.z;
     // Internal outrigger need not match lower visible sill outline, but
     // cannot exceed roof or plan width, or intersect static reservations.
     const box={min:[x-.5,railY+.5,railHalf-.5],max:[x+.5,railY+1.5,z+(plane.compound?-.5:.5)]},extension={min:[x-.5,railY+1.5,z-2.5],max:[x+.5,railY+2.5,z+.5]};
     return boxFits(layout,box,false)&&reserveFits(layout,box)&&(!plane.compound||boxFits(layout,extension,false)&&reserveFits(layout,extension));
   }
   function buildAt(plane){
     const z=plane.z,baseY=railY+(plane.compound?3:2),crownY=baseY+Math.max(0,Math.ceil(layout.mount.wheelAxisHeightStuds+r+.5-baseY-EPS)),anchors=new Set([...freeRail].filter(x=>outriggersFit(x,plane))),xs=Array.from({length:d.lengthStuds-1},(_,i)=>i+1);
     let parts=base.slice(),review=validation,seq=0,attempts=0,limited=false;
     const courses=[],roles={},baseHoles=new Set(),archBridges=new Map(),skips=new Set();
     function tryPair(c,y,first){
       const tag='large-body-'+(++seq),added=[],beams=[],pinIds=[];
       for(const sign of [-1,1]){
         const id=tag+'-skin-'+sign;
         beams.push(id);added.push(add(id,beamIds[c.n],[c.start,y,sign*z]));
         for(const x of c.pins){
           if(first){
             added.push(add(tag+'-support-'+sign+'-'+x,beamIds[plane.n],[x,railY+1,sign*railHalf],[0,0,sign]));
             added.push(add(tag+'-base-pin-'+sign+'-'+x,'2780',[x,railY+.5,sign*railHalf]));
             if(plane.compound){
               added.push(add(tag+'-extension-'+sign+'-'+x,beamIds[3],[x,railY+2,sign*(z-2)],[0,0,sign]));
               for(const zz of [z-2,z-1])added.push(add(tag+'-extension-pin-'+sign+'-'+x+'-'+zz,'2780',[x,railY+1.5,sign*zz]));
             }

           }
           const pin=tag+'-skin-pin-'+sign+'-'+x;pinIds.push(pin);added.push(add(pin,'2780',[x,y-.5,sign*z]));
         }
       }
       if(parts.length+added.length>maxParts){limited=true;return false;}
       if(attempts>=100){limited=true;return false;}attempts++;
       if(!Mount.screenCladding(layout,added).ok)return false;
       const next=parts.concat(added),v=C.validateAssembly(next);
       if(!v.ok)return false;
       if(!beams.every(id=>v.mates.filter(m=>m.host===id&&pinIds.includes(m.shaft)&&m.type==='pin-joint').length===2))return false;
       parts=next;review=v;
       for(const p of added)roles[p.id]=p.id.includes('-skin-')&&!p.id.includes('-pin-')?'skin':p.part==='2780'?'pin':'support';
       courses.push({ids:beams,xStart:c.start,xEnd:c.end,y,z,anchors:c.pins.slice(),role:first?'sill':c.bridges.length?'arch-crown':'shoulder'});
       for(const x of c.bridges)if(!archBridges.has(x))archBridges.set(x,beams.slice());
       if(first)for(const x of c.pins)baseHoles.add(x);
       return true;
     }
     // First layer: choose symmetric sections independently in the three
     // longitudinal wheel-free areas. Additional sills can fill a long cabin.
     const baseAvail=xs.filter(x=>visibleFits(x,baseY,z));
     const zones=[baseAvail.filter(x=>x<axles[0]),baseAvail.filter(x=>x>axles[0]&&x<axles[1]),baseAvail.filter(x=>x>axles[1])];
     const occupiedX=new Set();
     function fillBase(zone){
       const cands=candidates(zone.filter(x=>!occupiedX.has(x)),new Set([...anchors].filter(x=>!baseHoles.has(x))),axles,r,false,2,bodyFirst);
       for(const c of cands.slice(0,12)){if(tryPair(c,baseY,true)){for(let x=c.start;x<=c.end;x++)occupiedX.add(x);return true;}}
       return false;
     }
     for(const zone of [zones[1],zones[0],zones[2]])fillBase(zone);
     for(let j=0;j<2;j++)if(!fillBase(zones[1]))break;
     if(!courses.length)return null;
     // Prioritise actual arch bridges, not long unconnected-looking
     // cabin stacks. Each arch grows two separate stepped shoulders.
     // Where the source cannot contain a crown, stop after a low course.
     function freeAbove(y){
       const prev=courses.filter(c=>c.y===y-1),occupied=usedPorts(review);
       const ports=new Map(parts.filter(p=>prev.some(c=>c.ids.includes(p.id))).flatMap(p=>C.place(p).ports.map(t=>[t.center.join(','),t])));
       return new Set(xs.filter(x=>[-1,1].every(s=>{const p=ports.get([x,y-1,s*z].join(','));return p&&!occupied.has(p.id);})));
     }
     function availableAt(y,axle){
       const occupied=courses.filter(c=>c.y===y);
       return xs.filter(x=>Math.abs(x-axle)<=r+8&&visibleFits(x,y,z)&&!occupied.some(c=>x>=c.xStart&&x<=c.xEnd));
     }
     const canCrown=x=>candidates(availableAt(crownY,x),new Set(xs),[x],r,true,3).some(c=>c.bridges.length);
     const plans=axles.map(x=>({x,possible:canCrown(x)})).sort((a,b)=>Number(b.possible)-Number(a.possible)||a.x-b.x);
     for(const plan of plans){
       const axle=plan.x,maxY=Math.min(plan.possible?crownY:baseY+2,baseY+8);
       for(let y=baseY+1;y<=maxY&&!limited;y++){
         const avail=availableAt(y,axle),supportXs=freeAbove(y);
         if(y===crownY&&plan.possible){
           const cand=candidates(avail,supportXs,[axle],r,true,3).filter(c=>c.bridges.length);
           for(const c of cand.slice(0,8))if(tryPair(c,y,false))break;
           break;
         }
         let placed=0;
         for(const sign of [-1,1]){
           const side=avail.filter(x=>sign*(x-axle)>0);
           // Keep 5+ holes when further layers are needed. Bias the beam
           // toward the arch edge and choose short enough spans for budget.
           const cand=candidates(side,supportXs,[axle],r,false,3).filter(c=>c.n>=5||y===maxY).sort((a,b)=>{
             const cost=c=>Math.abs((sign<0?c.end:c.start)-axle)*3+Math.abs(c.n-7)*.25;
             return cost(a)-cost(b)||b.n-a.n||a.start-b.start;
           });
           for(const c of cand.slice(0,8))if(tryPair(c,y,false)){for(const x of c.pins)supportXs.delete(x);placed++;break;}
         }
         if(!placed)break;
       }
     }
     // Original side growth concentrated on either wheel crown. For a
     // body-first build, tile the remaining body beltline with real two-pin
     // courses. Keep the estimated cabin/window band clear for later work.
     const completion=[];
     if(bodyFirst&&!limited){
       const strip=Math.max(2,Math.floor(d.lengthStuds*.18)),median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)],
         belt=Math.max(median(stations.slice(1,strip+1).map(s=>s.top)),median(stations.slice(-strip-1,-1).map(s=>s.top)))+layout.mount.groundPlaneStuds;
       for(let y=baseY+1;y+.5<=belt+EPS&&y<=baseY+8&&!limited;y++){
         let pass=0;
         while(pass++<8&&!limited){
           const support=freeAbove(y),occupied=courses.filter(c=>c.y===y),free=xs.filter(x=>visibleFits(x,y,z)&&!occupied.some(c=>x>=c.xStart&&x<=c.xEnd)),
             options=candidates(free,support,axles,r,false,2,true);
           let placed=false;
           for(const c of options.slice(0,12))if(tryPair(c,y,false)){completion.push(courses.at(-1).ids.slice());placed=true;break;}
           if(!placed)break;
         }
       }
     }
     if(limited)skips.add('The editor part/search limit was reached; remaining bodywork was left unbuilt.');
     return {parts,review,courses,roles,attempts,limited,z,archBridges,skips,plans,completion,compound:!!plane.compound};
   }
   // At most three lateral alternatives; take the widest passing plane.
   let built=null;
   for(const plane of planes.slice(0,3)){built=buildAt(plane);if(built)break;}
   if(!built)return withheld('No symmetric two-anchor sill passed the silhouette, static arch and nominal assembly checks.');
   const b=built,added=b.parts.slice(base.length),assembly=M.validate(b.parts);
   const archScreen=Mount.screenCladding(layout,added),final=C.validateAssembly(assembly);
   if(!archScreen.ok||!final.ok)throw Error('Final bodywork geometry did not pass the independent nominal review.');
   const skin=b.courses.flatMap(c=>c.ids),shell=assembly.filter(p=>skin.includes(p.id)).map(C.place);
   const arches=layout.mount.staticArchReservations.map(a=>{
     const [x,y,z]=a.centre,sign=Math.sign(z),ids=b.archBridges.get(x),crown=ids?.find(id=>id.endsWith('-'+sign));
     const course=crown?b.courses.find(c=>c.ids.includes(crown)):null;
     return {wheelId:a.wheelId,centre:a.centre.slice(),status:crown?'spanning-liftarm':'open-unbuilt-crown',crownPartId:crown||null,attachmentXs:course?.anchors||[],reason:crown?null:!b.plans.find(p=>p.x===x)?.possible?'No supported crown span fits the sampled silhouette and selected side plane.':b.limited?'The bounded search or editor part limit prevented a connected crown.':'No two-sided supported crown passed the bounded shoulder and connection search.',targetCrownConflictStations:a.targetCrownConflictStations.slice()};
   });
   const samples=stations.map(s=>{
     const cells=shell.flatMap(p=>p.cells).filter(c=>s.x>=c.box.min[0]-EPS&&s.x<=c.box.max[0]+EPS);
     return {x:s.x,targetTop:s.top,targetBottom:s.bottom,skinTop:cells.length?round(Math.max(...cells.map(c=>c.box.max[1]))-layout.mount.groundPlaneStuds):null,skinBottom:cells.length?round(Math.min(...cells.map(c=>c.box.min[1]))-layout.mount.groundPlaneStuds):null,skinWidth:cells.length?round(2*(b.z+.5)):null};
   });
   const covered=samples.filter(s=>s.skinTop!==null),crownCount=arches.filter(a=>a.crownPartId).length;
   if(crownCount<4)b.skips.add((4-crownCount)+' wheel opening(s) have no connected spanning crown within the source outline and supported part budget.');
   out.placements=assembly;out.validation=final;out.bom=M.bom(assembly);
   out.scaleBodywork={status:'nominal-side-structure',scope,sidePlaneStuds:b.z,partBudget:maxParts,addedParts:added.length,skinParts:skin.length,supportParts:added.length-skin.length,attempts:b.attempts,partLimitReached:b.limited,sillPairs:b.courses.filter(c=>c.role==='sill').length,crownCount,courses:b.courses,...(bodyFirst?{bodyFirst:true,beltlineCourses:b.completion,compoundOutriggers:b.compound}:{}),appearance:b.roles,arches,archScreen,profileSamples:samples,coveredStations:covered.length,totalStations:stations.length,meanTopGapStuds:covered.length?round(covered.reduce((n,s)=>n+s.targetTop-s.skinTop,0)/covered.length):null,skips:[...b.skips],physicalFitCertified:false,staticOnly:true};
   out.scope='Nominal stationary four-wheel chassis with partial original pinned exterior liftarm side structure. '+scope;
   out.physicalFitCertified=false;out.buildabilityPromoted=false;
   return out;
 }
 // Design the major door/quarter panels BEFORE filling the underlying
 // silhouette with liftarms. The lower edge of each actual Technic panel
 // is pinned directly to an independent longitudinal spine; the spine is
 // pinned to two transverse arms. A dropped compound extension can reach
 // an otherwise unavailable even-width plane without raising the sill.
 function refinePanelLed(layout,{maxParts=220,maxGroups=5}={}){
   if(layout?.schema!=='technic-car-scale-layout-v1'||layout.scaleBodywork||layout.panelLed)throw Error('Start panel-led construction from a mounted scale chassis.');
   if(!Number.isInteger(maxParts)||maxParts<layout.placements.length||maxParts>M.MAX||!Number.isInteger(maxGroups)||maxGroups<0||maxGroups>6)throw Error('Invalid panel-led body budget.');
   const out=copy(layout),base=M.validate(layout.placements),r={schema:'technic-panel-led-body-v1',status:'withheld',groups:[],appearance:{},partIds:[],trials:0,physicalFitCertified:false,staticOnly:true,scope:'Mirrored real flat Technic panels, independently pinned lower-edge spines and two seated transverse arms. Dropped extensions use two seated pins each. Nominal silhouette and static tyre checks only; no physical build or moving clearance.'};out.panelLed=r;
   if(layout.mount?.status!=='nominal-mounted')return out;
   let parts=base.slice(),review=C.validateAssembly(parts);if(!review.ok)throw Error('Panel-led construction requires a connected mounted base.');
   const d=layout.dimensions,g=layout.mount.groundPlaneStuds,half=(d.railWidthStuds-1)/2,y=d.railYStuds,L=d.lengthStuds,s=layout.target.stations,axles=d.axlesStuds;
   const strip=Math.max(2,Math.floor(L*.18)),med=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)],belt=Math.max(med(s.slice(1,strip+1).map(t=>t.top)),med(s.slice(-strip-1,-1).map(t=>t.top)))+g;
   const raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),pin=(id,p)=>raw(id,'2780',p),planeSpecs=lengths.filter(n=>n>=3).flatMap(n=>[{n,z:half+n-1,drop:false,spineY:y+2},{n,z:half+n,drop:true,spineY:y+1}]).filter(p=>p.z+.5<=d.overallWidthStuds/2+EPS&&p.z+.5>=d.overallWidthStuds/2-1.5-EPS);
   for(let step=0;step<maxGroups&&r.trials<90;step++){
     const used=new Set(review.mates.map(t=>t.host+':'+t.port)),placed=parts.map(C.place),solid=placed.flatMap(p=>p.cells),free=new Set();
     const hosts=placed.filter(p=>p.id.startsWith('wheelbase-rail-')).flatMap(p=>p.ports).filter(p=>p.type==='round'&&!used.has(p.id)&&Math.abs(p.axis[1])===1);
     const map=new Set(hosts.map(p=>p.center.join(',')));for(let x=1;x<L;x++)if([-1,1].every(sign=>map.has([x,y,sign*half].join(','))))free.add(x);
     const fits=(p,visible)=>C.place(p).cells.every(c=>boxFits(layout,c.box,visible)&&reserveFits(layout,c.box)&&!solid.some(q=>C.cellOverlap(c,q)));
     const opts=[];
     scan: for(const plane of planeSpecs.sort((a,b)=>b.z-a.z))for(const [part,n,w] of [['64782',11,5],['15458',11,3],['71709',7,3]])for(let cx=(n+1)/2;cx<=L-(n+1)/2;cx++){
       const lo=cx-(n-1)/2,hi=cx+(n-1)/2,cy=plane.spineY+1+(w-1)/2;
       if(cy+(w/2)>belt+EPS)continue;
       const p=raw('probe',part,[cx,cy,plane.z],Z,X);
       if(!fits(p,true)||!fits({...p,position:[cx,cy,-plane.z]},true))continue;
       const pp=C.place(p),ports=pp.ports.filter(t=>Math.abs(t.axis[1])===1&&Math.abs(t.center[1]-(plane.spineY+1))<EPS).map(t=>t.center[0]),anchors=[...free].filter(x=>x>=lo&&x<=hi);
       let choices=0;
       candidate: for(let a=0;a<anchors.length;a++)for(let b=a+1;b<anchors.length;b++){
         const u=anchors[a],v=anchors[b];if(v-u<Math.max(3,n-5)||u-lo>2||hi-v>2)continue;
         const px=ports.filter(x=>x!==u&&x!==v);if(px.length<2||px.at(-1)-px[0]<2)continue;
         const tag='panel-led-'+step,added=[],skin=[],supportPins=[];
         for(const sign of [-1,1]){
           const id=tag+'-'+sign,z=sign*plane.z,dir=[0,0,sign];
           for(const x of [u,v]){
             const arm=id+'-arm-'+x;added.push(raw(arm,beamIds[plane.n],[x,y+1,sign*half],Y,dir),pin(arm+'-base-pin',[x,y+.5,sign*half]));
             if(plane.drop){added.push(raw(arm+'-drop','32523',[x,y,sign*(plane.z-2)],Y,dir));for(const q of [plane.z-2,plane.z-1])added.push(pin(arm+'-drop-pin-'+q,[x,y+.5,sign*q]));}
             added.push(pin(arm+'-spine-pin',[x,plane.spineY-.5,z]));
           }
           added.push(raw(id+'-spine',beamIds[n],[lo,plane.spineY,z]),raw(id+'-skin',part,[cx,cy,z],Z,X));skin.push(id+'-skin');
           for(const x of [px[0],px.at(-1)]){const pinId=id+'-panel-pin-'+x;added.push(pin(pinId,[x,plane.spineY+.5,z]));supportPins.push(pinId);}
         }
         if(parts.length+added.length>maxParts||added.filter(x=>x.part!=='2780'&&!skin.includes(x.id)).some(p=>!fits(p,false)))continue;
         opts.push({part,n,w,cx,cy,lo,hi,plane,anchors:[u,v],panelXs:[px[0],px.at(-1)],added,skin,supportPins,score:n*w*10+plane.z*3-(u-lo+hi-v)*.3-(plane.drop?1:0)});
         if(opts.length>=600)break scan;if(++choices>=6)break candidate;
       }
     }
     // Reserve space for a second complete module rather than greedily
     // centring the first panel in a way that strands both remaining gaps.
     for(const o of opts){const next=opts.filter(q=>q.hi<o.lo||q.lo>o.hi).reduce((best,q)=>Math.max(best,q.n*q.w),0);o.score+=next*8;}
     let win=null;
     for(const o of opts.sort((a,b)=>b.score-a.score||a.cx-b.cx).slice(0,30)){
       if(r.trials>=90)break;r.trials++;if(!Mount.screenCladding(layout,o.added).ok)continue;
       const next=parts.concat(o.added),nv=C.validateAssembly(next);if(!nv.ok||o.added.filter(p=>p.part==='2780').some(p=>nv.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length!==2)||o.skin.some(id=>nv.mates.filter(m=>m.host===id&&o.supportPins.includes(m.shaft)).length!==2))continue;
       win={o,next,nv};break;
     }
     if(!win)break;
     const {o,next,nv}=win;parts=next;review=nv;
     for(const p of o.added){r.partIds.push(p.id);if(o.skin.includes(p.id))r.appearance[p.id]='body';}
     r.groups.push({part:o.part,ids:o.skin,partIds:o.added.map(p=>p.id),pinIds:o.supportPins,xStart:o.lo,xEnd:o.hi,y:o.cy,z:o.plane.z,dropExtension:o.plane.drop,armXs:o.anchors,panelXs:o.panelXs,faceAreaStuds:o.n*o.w*2});
   }
   if(r.groups.length){r.status='nominal-connected';out.placements=M.validate(parts);out.validation=review;out.bom=M.bom(parts);}
   else r.reason='No mirrored panel and two independent support arms fit the target without modifying the mounted base.';
   return out;
 }
 return Object.freeze({refine,refinePanelLed,boxFits,reserveFits});
});


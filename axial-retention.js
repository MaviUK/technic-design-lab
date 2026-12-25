/* v0.38 conditional axial bush stack: simplified 1L bush/bore envelopes,
 * assuming each bush remains fixed on its axle by friction. Not a lock,
 * a tolerance model, a load test or physical retention certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections.js'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicAxialRetention=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const EPS=1e-7,SCHEMA='technic-conditional-axial-bush-review-v1',
   near=(a,b)=>Math.abs(a-b)<EPS,round=n=>Math.round(n*1e6)/1e6,
   added=p=>typeof p?.id==='string'&&p.id.startsWith('axial-'),
   nominalAxis=p=>(p.axis??[0,0,1]).every((n,i)=>n===[0,0,1][i]);
 const scope='Conditional 1D stack-up using nominal 1L bearing and gear, full- and half-bush envelopes. Assumes bushes grip the axle, gears remain keyed, and no slip, wear or deformation. Modelled clearance is not measured clearance or a friction guarantee.';
 const clearances=[0,.05,.10,.15,.20];
 function clearanceValue(g){
   if(typeof g!=='number'||!clearances.some(v=>near(v,g)))throw Error('Choose nominal clearance 0, 0.05, 0.10, 0.15 or 0.20 studs.');
   return round(g);
 }
 function plan(raw,g=0){
   g=clearanceValue(g);
   const parts=raw.map(C.place),byId=new Map(parts.map(p=>[p.id,p])),v=C.validateAssembly(raw),
     items=[],shafts=[];
   if(!v.ok)throw Error('The base assembly fails nominal connections.');
   for(const axle of parts.filter(p=>p.def.kind==='axle')){
     const attached=v.mates.filter(m=>m.shaft===axle.id).map(m=>({m,host:byId.get(m.host)})),
       bearings=attached.filter(({m,host})=>m.type==='free-rotation'&&['beam','technic-brick'].includes(host.def.kind))
         .map(({m,host})=>({id:host.id,z:host.ports[m.port].center[2],depth:host.ports[m.port].depth})).sort((a,b)=>a.z-b.z),
       gears=attached.filter(({m,host})=>m.type==='keyed'&&host.def.kind==='gear')
         .map(({m,host})=>({id:host.id,z:host.ports[m.port].center[2],depth:host.ports[m.port].depth})).sort((a,b)=>a.z-b.z);
     if(!nominalAxis(axle)||bearings.length!==2||!gears.length||bearings.some(p=>!near(p.depth,1))||gears.some(p=>!near(p.depth,1)))
       throw Error('Requires +Z shafts, two 1L round bearings and at least one 1L working gear per shaft.');
     const [front,back]=bearings,span=back.z-front.z;
     if(!Number.isInteger(span)||span<2||gears.some(g=>g.z<=front.z||g.z>=back.z||!Number.isInteger(g.z-front.z)))
       throw Error('Only whole axial 1L stack slots are supported.');
     const mk=(role,z,part='3713')=>({id:'axial-'+axle.id+'-'+role,part,position:[axle.position[0],axle.position[1],round(z)],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
     if(g&&span!==6)throw Error('Adjustable clearance requires a six-stud compound bearing span.');
     const frontBush=mk('front',front.z-1-g),backBush=mk('back',back.z+1+g),
       low=axle.position[2]-axle.def.length/2,high=axle.position[2]+axle.def.length/2,
       extensionFront=frontBush.position[2]-.5-low,extensionBack=high-backBush.position[2]-.5;
     const spacers=[];
     for(let i=1;i<span;i++){
       const z=front.z+i;
       // Only flank each gear; don't fill unused gear planes on other shafts.
       // This avoids a spacer intruding into an adjacent stage's tip envelope.
       const adjacent=gears.filter(gear=>near(Math.abs(gear.z-z),1));
       if(!gears.some(gear=>near(gear.z,z))&&adjacent.length){
         // Shift each single flank toward the gear to leave the requested gap.
         // A shared half spacer between two gears is centred (0.25L each side).
         const offset=g&&adjacent.length===1?Math.sign(adjacent[0].z-z)*(.25-g):0;
         spacers.push(mk('spacer-'+i,z+offset,g?'4265c':'3713'));
       }
     }
     items.push(frontBush,backBush,...spacers);
     shafts.push({axleId:axle.id,front,back,gears,frontBush,backBush,spacers,
       extensionFront:round(extensionFront),extensionBack:round(extensionBack)});
   }
   if(!shafts.length)throw Error('No working shafts to retain.');
   if(g&&(shafts.length!==3||shafts.reduce((n,s)=>n+s.gears.length,0)!==4))throw Error('Adjustable clearance requires three shafts and four working gears.');
   return {items,shafts,parts,validation:v,spacerLayout:"standard",layoutDescription:g?"Original centred half-spacer arrangement.":"Original full-bush stack."};
 }
 // Variants retain all seven existing half bushes in their designated
 // 1L slots. The shared spacer divides the 0.5L free space between the
 // two middle-shaft gears. Single flanks may move away from their gears,
 // never towards them closer than the requested gap. No part shape changes.
 function variants(p,g){
   if(!(g>0))return [];
   const slots=[],gearById=new Map(p.parts.filter(x=>x.def.kind==='gear').map(x=>[x.id,x]));
   for(const shaft of p.shafts)for(const part of shaft.spacers){
     const slotZ=shaft.front.z+Number(part.id.match(/-spacer-(\d+)$/)?.[1]),
       adjacent=shaft.gears.filter(x=>near(Math.abs(x.z-slotZ),1));
     slots.push({part,slotZ,adjacent,shaftId:shaft.axleId});
   }
   const shared=slots.filter(s=>s.adjacent.length===2);
   if(slots.length!==7||shared.length!==1||slots.some(s=>!s.adjacent.length))return [];
   const middle=shared[0],side=(gear,slot)=>gear.z<slot.slotZ?'rear':'front',
     gapKey=(gear,slot)=>gear.id+'|'+side(gear,slot),variables=new Map();
   for(const slot of slots)for(const gear of slot.adjacent)variables.set(gapKey(gear,slot),{slot,gear,fixed:slot===middle});
   // Full tip-radius gear cylinders vs the unchanged conservative square
   // bush projection. For same-plane meshes, a spare bush on one axle
   // may intersect the neighbouring gear if its axial range is too large.
   // On either side of that gear, the minimum required gap is its mate's
   // relative movement in that direction + both axle excursions + margin.
   const constraints=[];
   for(const m of p.validation.mates.filter(x=>x.type==='gear-pitch')){
     for(const [own,other] of [[m.shaft,m.host],[m.host,m.shaft]]){
       const target=gearById.get(other);
       if(!target)return [];
       for(const slot of slots.filter(s=>s.adjacent.some(x=>x.id===own))){
         const bush=C.place(slot.part).cells[0].box,gear=slot.adjacent.find(x=>x.id===own),
           distance=Math.hypot(...[0,1].map(i=>Math.max(bush.min[i]-target.position[i],0,target.position[i]-bush.max[i])));
         if(distance>=target.def.radius-EPS)continue;
         const a=gapKey(gear,slot),b=other+'|'+side(gear,slot);
         if(!variables.has(b))return [];
         constraints.push([a,b]);
       }
     }
   }
   const choices=[];
   for(let n=5;n<=45;n+=5)if(n/100>=g-EPS&&(.5-n/100)>=g-EPS)choices.push(n);
   choices.sort((a,b)=>Math.abs(a-25)-Math.abs(b-25)||a-b);
   const out=[],seen=new Set(),signature=list=>list.map(x=>x.position[2]).join(',');
   seen.add(signature(p.items));
   // Try a strictly positive 0.05L cross-shaft margin first, then the
   // previous zero-volume-contact convention. The ordinary range screen
   // and selected gear-face overlap limit still independently gate all.
   for(const margin of [.05,0])for(const n of choices){
     const gaps=new Map([...variables.keys()].map(k=>[k,g]));
     const [left,right]=middle.adjacent.slice().sort((a,b)=>a.z-b.z);
     gaps.set(gapKey(left,middle),n/100);gaps.set(gapKey(right,middle),round(.5-n/100));
     let invalid=false,stable=false;
     for(let j=0;j<=variables.size;j++){
       let changed=false;
       for(const [a,b] of constraints){
         const needed=round(Math.ceil((gaps.get(b)+2*g+margin-EPS)*20)/20);
         if(needed<=gaps.get(a)+EPS)continue;
         if(variables.get(a).fixed||needed>.5+EPS){invalid=true;break;}
         gaps.set(a,needed);changed=true;
       }
       if(invalid)break;
       if(!changed){stable=true;break;}
     }
     if(invalid||!stable)continue;
     const items=p.items.map(x=>({...x,position:[...x.position]})),byId=new Map(items.map(x=>[x.id,x]));
     for(const slot of slots){
       const gear=slot.adjacent[0],v=gaps.get(gapKey(gear,slot)),part=byId.get(slot.part.id);
       part.position[2]=round(gear.z+(gear.z<slot.slotZ?1:-1)*(.75+v));
     }
     const sig=signature(items);if(seen.has(sig))continue;seen.add(sig);
     const id='stagger-'+n+'-m'+Math.round(margin*100);
     out.push({...p,items,shafts:p.shafts.map(s=>({...s,frontBush:byId.get(s.frontBush.id),backBush:byId.get(s.backBush.id),spacers:s.spacers.map(x=>byId.get(x.id))})),
       spacerLayout:id,layoutDescription:'Shared spacer: '+n/100+' / '+round(.5-n/100)+' studs; targeted same-plane cross-shaft margin '+margin+' studs.',
       sharedSpacerGapsStuds:[n/100,round(.5-n/100)],targetCrossShaftMarginStuds:margin});
   }
   return out;
 }
 function alternativeStacks(raw,{clearanceStuds=0}={}){
   if(raw.some(added))throw Error('Start with an unretained base model.');
   clearanceStuds=clearanceValue(clearanceStuds);
   let p;try{p=plan(raw,clearanceStuds);}catch(e){return [];}
   if(p.shafts.some(s=>s.extensionFront<1-EPS||s.extensionBack<1-EPS))return [];
   return variants(p,clearanceStuds).map(v=>({spacerLayout:v.spacerLayout,placements:[...raw,...v.items]}));
 }
 function add(raw,{clearanceStuds=0}={}){
   if(raw.some(added))throw Error('Start with an unretained base model.');
   let p;try{p=plan(raw,clearanceStuds);}catch(e){return null;}
   // Reserve a full nominal stud beyond each exterior bush for future
   // input/output coupling; actual coupling fit is not verified.
   if(p.shafts.some(s=>s.extensionFront<1-EPS||s.extensionBack<1-EPS))return null;
   return [...raw,...p.items];
 }
 function review(raw){
   const base=raw.filter(p=>!added(p)),actual=raw.filter(added),
     validation=C.validateAssembly(raw),issues=[...validation.issues],
     invalid=(code,message,parts)=>issues.push({code,message,parts});
   let p,g=0;
   try{
     p=plan(base);
     if(actual.some(x=>x.part==='4265c')){
       const front=actual.find(x=>x.id===p.shafts[0].frontBush.id);
       g=front?clearanceValue(round(p.shafts[0].frontBush.position[2]-front.position[2])):0;
       if(!g)invalid('AXIAL_CLEARANCE_UNSPECIFIED','Half-bush stack requires a supported positive nominal clearance.',[]);
       p=plan(base,g);
     }
   }catch(e){invalid('AXIAL_BASE_INVALID',e.message,[]);return {schema:SCHEMA,status:'review-needed',issues,shafts:[],meshes:[],scope,physicalVerification:'not-tested'};}
   const byId=new Map(actual.map(x=>[x.id,x]));
   const matches=ex=>{const x=byId.get(ex.id);return x&&x.part===ex.part&&x.position.every((v,i)=>near(v,ex.position[i]))&&nominalAxis(x);};
   if(g>0&&actual.length===p.items.length&&!p.items.every(matches)){
     const alt=variants(p,g).find(v=>v.items.every(matches));
     if(alt)p=alt;
   }
   const wanted=new Set(p.items.map(x=>x.id));
   for(const ex of actual)if(!wanted.has(ex.id))invalid('UNEXPECTED_AXIAL_PART','Unexpected axial-stack component.',[ex.id]);
   for(const ex of p.items){
     const x=byId.get(ex.id);
     if(!x||x.part!==ex.part||!x.position.every((v,i)=>near(v,ex.position[i]))||!nominalAxis(x))
       invalid('AXIAL_STACK_SLOT','Required bush is missing, misplaced, wrong length or not coaxial in its designated slot.',[ex.id]);
   }
   const shafts=p.shafts.map(s=>{
     const get=x=>byId.get(x.id),f=get(s.frontBush),b=get(s.backBush);
     const seated=x=>x&&['3713','4265c'].includes(x.part)&&validation.mates.some(m=>m.type==='keyed'&&m.shaft===s.axleId&&m.host===x.id);
     const frontGap=seated(f)?round(s.front.z-.5-(f.position[2]+.5)):null,
       backGap=seated(b)?round(b.position[2]-.5-(s.back.z+.5)):null;
     if(s.extensionFront<1-EPS||s.extensionBack<1-EPS)
       invalid('AXLE_EXTENSION_SHORT','Reserve one full nominal stud beyond each outer bush.',[s.axleId]);
     const stack=[s.front,s.back,...s.gears,...s.spacers.map(get).filter(seated).map(x=>({id:x.id,z:x.position[2],depth:x.part==='4265c'?.5:1}))].sort((a,b)=>a.z-b.z);
     const gears=s.gears.map(g=>{
       const i=stack.findIndex(x=>x.id===g.id),left=stack[i-1],right=stack[i+1];
       return {id:g.id,negativeGapStuds:left?round(g.z-g.depth/2-(left.z+left.depth/2)):null,
         positiveGapStuds:right?round(right.z-right.depth/2-(g.z+g.depth/2)):null};
     });
     const spacers=stack.filter(x=>s.spacers.some(y=>y.id===x.id));
     const residual=spacers.length&&frontGap!==null&&backGap!==null?round(Math.min(...spacers.flatMap(x=>[
       x.z-x.depth/2-(s.front.z+.5)-backGap,s.back.z-.5-(x.z+x.depth/2)-frontGap
     ]))):null;
     return {minimumSpacerBearingGapStuds:residual,axleId:s.axleId,frontBushId:s.frontBush.id,backBushId:s.backBush.id,
       positiveTravelStuds:frontGap,negativeTravelStuds:backGap,
       totalTravelStuds:frontGap===null||backGap===null?null:round(frontGap+backGap),
       frontExtensionStuds:s.extensionFront,backExtensionStuds:s.extensionBack,
       spacerCount:s.spacers.length,gears};
   });
   const meshes=[];
   for(const m of validation.mates.filter(m=>m.type==='gear-pitch')){
     const a=shafts.find(s=>s.gears.some(g=>g.id===m.shaft)),b=shafts.find(s=>s.gears.some(g=>g.id===m.host));
     const ag=a?.gears.find(g=>g.id===m.shaft),bg=b?.gears.find(g=>g.id===m.host);
     const gaps=[a?.negativeTravelStuds,a?.positiveTravelStuds,b?.negativeTravelStuds,b?.positiveTravelStuds,ag?.negativeGapStuds,ag?.positiveGapStuds,bg?.negativeGapStuds,bg?.positiveGapStuds];
     const overlap=gaps.every(n=>Number.isFinite(n)&&n>=-EPS)?round(Math.max(0,1-Math.max(
       gaps[0]+gaps[4]+gaps[3]+gaps[7],gaps[1]+gaps[5]+gaps[2]+gaps[6]))):null;
     meshes.push({gearIds:[m.shaft,m.host],conditionalMinimumFaceOverlapStuds:overlap});
   }
   return {schema:SCHEMA,status:issues.length?'review-needed':'conditional-nominal-stack-pass',issues,shafts,meshes,
     runningClearanceStuds:g,spacerLayout:p.spacerLayout,spacerLayoutDescription:p.layoutDescription,sharedSpacerGapsStuds:p.sharedSpacerGapsStuds??(g>0?[.25,.25]:null),targetCrossShaftMarginStuds:p.targetCrossShaftMarginStuds??null,halfSpacerCount:actual.filter(x=>x.part==='4265c').length,
     exteriorBushCount:actual.filter(x=>/-(front|back)$/.test(x.id)).length,
     interiorSpacerCount:actual.filter(x=>/-spacer-\d+$/.test(x.id)).length,scope,physicalVerification:'not-tested',readyForPublicLearning:false};
 }
 function screen(report,{maxAxialPlayStuds=.2,minFaceOverlapStuds=.5}={}){
   if(!Number.isFinite(maxAxialPlayStuds)||maxAxialPlayStuds<0||maxAxialPlayStuds>1||
      !Number.isFinite(minFaceOverlapStuds)||minFaceOverlapStuds<0||minFaceOverlapStuds>1)
     throw Error('Axial play and face overlap screening thresholds must each be between 0 and 1 studs.');
   const issues=[];
   const valid=report?.status==='conditional-nominal-stack-pass'&&report.runningClearanceStuds>0&&report.shafts.length===3&&report.meshes.length===2;
   const play=valid?Math.max(...report.shafts.map(s=>s.totalTravelStuds)):null,
     overlap=valid?Math.min(...report.meshes.map(m=>m.conditionalMinimumFaceOverlapStuds)):null,
     spacerGap=valid?Math.min(...report.shafts.map(s=>s.minimumSpacerBearingGapStuds)):null,
     gearGap=valid?Math.min(...report.shafts.flatMap(s=>s.gears.flatMap(g=>[g.negativeGapStuds,g.positiveGapStuds]))):null;
   if(!valid)issues.push('Requires a valid adjustable compound stack.');
   else{
     if(!Number.isFinite(play)||play>maxAxialPlayStuds+EPS)issues.push('Conditional axial travel exceeds the selected maximum.');
     if(!Number.isFinite(overlap)||overlap<minFaceOverlapStuds-EPS)issues.push('Conditional gear-face overlap is below the selected minimum.');
     if(!Number.isFinite(gearGap)||gearGap<report.runningClearanceStuds-EPS)issues.push('A nominal gear-to-spacer gap is below the requested running clearance.');
     if(!Number.isFinite(spacerGap)||spacerGap<=EPS)issues.push('No positive conditional spacer-to-bearing gap at maximum travel.');
   }
   return {status:issues.length?'screen-rejected':'conditional-clearance-screen-pass',issues,maxAxialPlayStuds,minFaceOverlapStuds,
     maximumConditionalAxialPlayStuds:play,minimumConditionalFaceOverlapStuds:overlap,minimumConditionalSpacerBearingGapStuds:spacerGap,minimumGearToSpacerGapStuds:gearGap,
     physicalVerification:'not-tested',readyForPublicLearning:false,scope:'User-selected nominal screening thresholds, not physical engineering limits.'};
 }
 return Object.freeze({schema:SCHEMA,added,add,alternativeStacks,review,scope,clearanceValue,screen});
});

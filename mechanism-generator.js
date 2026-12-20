/* Original Technic mechanism generator v0.27.
 * Exhaustively searches a small, explicitly modelled *nominal* component
 * subset for single-stage spur gearing or supported shaft layouts. Every
 * proposed layout must pass the v0.26 nominal preflight before it is offered.
 *
 * These proposals are original engineering coupons, not reconstructions
 * of premium sets. Nominal checks are NOT physical fit/load/gear-tooth tests.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
   typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel,
   typeof module==='object'&&module.exports?require('./drivetrain-preflight.js'):root.TechnicDrivetrainPreflight,
   typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicMechanismGenerator=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,M,D,C){
 'use strict';
 const SCHEMA='technic-original-mechanism-generator-v1';
 const beams=P.catalog.filter(p=>p.kind==='beam'&&p.geometryStatus==='nominal'&&p.portTypes?.every(x=>x==='round'))
   .sort((a,b)=>a.holes-b.holes||a.id.localeCompare(b.id));
 const axles=P.catalog.filter(p=>p.kind==='axle'&&p.geometryStatus==='nominal'&&p.length>=3)
   .sort((a,b)=>a.length-b.length||a.id.localeCompare(b.id));
 const gears=P.catalog.filter(p=>p.kind==='gear'&&p.geometryStatus==='nominal'&&p.profile==='spur')
   .sort((a,b)=>a.teeth-b.teeth||a.id.localeCompare(b.id));
 const bush=P.byId['3713'];
 const round=n=>Math.round(n*1000000)/1000000;
 function number(v,lo,hi,name){
   const n=Number(v);
   if(!Number.isFinite(n)||n<lo||n>hi)throw Error(name+' must be between '+lo+' and '+hi+'.');
   return n;
 }
 function parseInventory(text=''){
   if(typeof text!=='string'||text.length>2500)
     throw Error('Part quantities must be a short comma-separated list.');
   if(!text.trim())return null;
   const tokens=text.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
   if(tokens.length>80)throw Error('Use no more than 80 part quantities.');
   const stocks=Object.create(null);
   for(const entry of tokens){
     const match=/^([a-z0-9][a-z0-9._-]{0,79})\s*:\s*(\d{1,3})$/i.exec(entry);
     if(!match)throw Error('Enter quantities as partID:count, for example 10928:1, 32316:2.');
     const id=match[1];
     if(!P.byId[id]||P.byId[id].geometryStatus!=='nominal')
       throw Error('Only nominal modelled parts may be used in this generator: '+id);
     if(Object.hasOwn(stocks,id))throw Error('Duplicate inventory part ID '+id+'.');
     stocks[id]=Number(match[2]);
   }
   return stocks;
 }
 function countStock(stock,id){
   return stock===null?Infinity:stock[id]??0;
 }
 function bill(placements){
   const qty=new Map();
   for(const p of placements)qty.set(p.part,(qty.get(p.part)||0)+1);
   return [...qty].map(([id,quantity])=>({id,name:P.byId[id].name,quantity}))
     .sort((a,b)=>a.id.localeCompare(b.id));
 }
 function inStock(placements,stock){
   return bill(placements).every(b=>b.quantity<=countStock(stock,b.id));
 }
 function normalize(input={}){
   if(!input||typeof input!=='object'||Array.isArray(input))
     throw Error('Invalid mechanism search settings.');
   const kind=input.kind??'spur-gear-pair';
   if(!['spur-gear-pair','supported-axle'].includes(kind))
     throw Error('Choose a supported axle or a spur-gear pair.');
   const targetReduction=number(input.targetReduction??3,.2,8,'Target reduction');
   const maxWidth=number(input.maxWidthStuds??9,2,40,'Available width');
   const maxDepth=number(input.maxDepthStuds??6,1,30,'Available depth');
   const maxHeight=number(input.maxHeightStuds??5,3,20,'Available height');
   const tolerance=number(input.tolerancePercent??10,0,100,'Ratio tolerance');
   const limit=number(input.limit??6,1,12,'Result count');
   if(!Number.isInteger(limit))throw Error('Result count must be a whole number.');
   const inventory=parseInventory(input.inventoryText??'');
   return {kind,targetReduction,maxWidth,maxDepth,maxHeight,tolerance,limit,inventory};
 }
 const mk=(id,part,x,z)=>M.clean({
   id,part,position:[x,0,z],axis:[0,0,1],along:[1,0,0]
 });
 const designGear=(driver,driven,beam,axA,axB,start,spacing)=>M.validate([
   mk('support-a',beam.id,0,0),
   mk('support-b',beam.id,0,2),
   mk('driver',driver.id,start,1),
   mk('driven',driven.id,start+spacing,1),
   mk('driver-axle',axA.id,start,1),
   mk('driven-axle',axB.id,start+spacing,1)
 ]);
 const designAxle=(beam,ax,start)=>M.validate([
   mk('support-a',beam.id,0,0),
   mk('support-b',beam.id,0,2),
   mk('keyed-bush',bush.id,start,1),
   mk('shaft',ax.id,start,1)
 ]);
 function bounds(beam,xs,radial,maxShaft){
   const loX=Math.min(-.5,...xs.map((v,i)=>v-(radial[i]||.5)));
   const hiX=Math.max(beam.holes-.5,...xs.map((v,i)=>v+(radial[i]||.5)));
   const maxRadius=Math.max(.5,...radial);
   const loZ=Math.min(-.5,1-maxShaft/2),hiZ=Math.max(2.5,1+maxShaft/2);
   const xmin=round(loX),xmax=round(hiX),ymin=round(-maxRadius),ymax=round(maxRadius);
   return {widthStuds:round(xmax-xmin),depthStuds:round(ymax-ymin),
     heightStuds:round(hiZ-loZ),volumeStuds3:round((xmax-xmin)*(ymax-ymin)*(hiZ-loZ)),
     ranges:{x:[xmin,xmax],y:[ymin,ymax],z:[round(loZ),round(hiZ)]}};
 }
 function fits(b,cfg){
   return b.widthStuds<=cfg.maxWidth+1e-8&&
     b.depthStuds<=cfg.maxDepth+1e-8&&
     b.heightStuds<=cfg.maxHeight+1e-8;
 }
 function choices(cfg){
   const supported=beams.filter(b=>countStock(cfg.inventory,b.id)>=2);
   const supportedAxles=axles.filter(a=>countStock(cfg.inventory,a.id)>=1);
   const candidatePairs=[];
   for(const a of supportedAxles)for(const b of supportedAxles){
     if(a.id===b.id&&countStock(cfg.inventory,a.id)<2)continue;
     candidatePairs.push([a,b]);
   }
   candidatePairs.sort((a,b)=>Math.max(a[0].length,a[1].length)-Math.max(b[0].length,b[1].length)||
     a[0].length+a[1].length-b[0].length-b[1].length||
     a[0].id.localeCompare(b[0].id)||a[1].id.localeCompare(b[1].id));
   return {supported,supportedAxles,axlePairs:candidatePairs.slice(0,6)};
 }
 function candidateOrder(a,b){
   return a.errorPercent-b.errorPercent||
     a.envelope.volumeStuds3-b.envelope.volumeStuds3||
     a.envelope.widthStuds-b.envelope.widthStuds||
     a.envelope.heightStuds-b.envelope.heightStuds||
     a.key.localeCompare(b.key);
 }
 function propose(cfg){
   const available=choices(cfg),proposals=[];
   if(cfg.kind==='supported-axle'){
     if(countStock(cfg.inventory,bush?.id)<1)return proposals;
     for(const beam of available.supported)for(const axle of available.supportedAxles){
       if(axle.length>cfg.maxHeight+1e-8)continue;
       for(let ix=0;ix<beam.holes;ix++){
         const envelope=bounds(beam,[ix],[.5],axle.length);
         if(!fits(envelope,cfg))continue;
         proposals.push({kind:cfg.kind,beam,axle,x:ix,envelope,errorPercent:0,
           key:beam.id+'/'+axle.id+'/'+ix});
       }
     }
   }else{
     for(const driver of gears)for(const driven of gears){
       if(!Number.isInteger((driver.teeth+driven.teeth)/16))continue;
       if(driver.id===driven.id&&countStock(cfg.inventory,driver.id)<2)continue;
       if(driver.id!==driven.id&&
          (countStock(cfg.inventory,driver.id)<1||countStock(cfg.inventory,driven.id)<1))
         continue;
       const reduction=driven.teeth/driver.teeth,
         errorPercent=round(100*Math.abs(reduction-cfg.targetReduction)/cfg.targetReduction);
       if(errorPercent>cfg.tolerance+1e-8)continue;
       const spacing=(driver.teeth+driven.teeth)/16;
       for(const beam of available.supported){
         if(beam.holes<spacing+1)continue;
         for(const [axA,axB] of available.axlePairs){
           const length=Math.max(axA.length,axB.length);
           if(length>cfg.maxHeight+1e-8)continue;
           for(let ix=0;ix+spacing<beam.holes;ix++){
             const envelope=bounds(beam,[ix,ix+spacing],
               [driver.radius,driven.radius],length);
             if(!fits(envelope,cfg))continue;
             proposals.push({kind:cfg.kind,driver,driven,spacing,beam,
               axA,axB,x:ix,envelope,reduction:round(reduction),errorPercent,
               key:driver.id+'/'+driven.id+'/'+beam.id+'/'+axA.id+'/'+axB.id+'/'+ix});
           }
         }
       }
     }
   }
   proposals.sort(candidateOrder);
   return proposals;
 }
 function generate(input={}){
   const cfg=normalize(input),proposals=propose(cfg);
   const matches=[],seen=new Set(),perGear=new Map();let checked=0;
   // The maximum candidate pool is bounded by the small nominal catalogue,
   // 12 output models and an upper bound of 300 attempted strict preflights.
   for(const proposal of proposals){
     if(checked>=300||matches.length>=cfg.limit)break;
     const partSignature=proposal.kind==='supported-axle'?
       proposal.beam.id+'/'+proposal.axle.id:
       [proposal.driver.id,proposal.driven.id,proposal.beam.id,
        proposal.axA.id,proposal.axB.id].join('/');
     if(seen.has(partSignature))continue;seen.add(partSignature);
     const pairSignature=proposal.kind==='supported-axle'?'axle':
       proposal.driver.id+'/'+proposal.driven.id;
     if((perGear.get(pairSignature)||0)>=6)continue;
     const placements=proposal.kind==='supported-axle'?
       designAxle(proposal.beam,proposal.axle,proposal.x):
       designGear(proposal.driver,proposal.driven,proposal.beam,proposal.axA,proposal.axB,
         proposal.x,proposal.spacing);
     if(!inStock(placements,cfg.inventory))continue;
     checked++;
     let validation;
     try{validation=proposal.kind==='supported-axle'?
       D.axlePreflight(placements):D.gearPreflight(placements);}catch(_){continue;}
     if(validation.status!=='nominal-preflight-pass')continue;
     perGear.set(pairSignature,(perGear.get(pairSignature)||0)+1);
     const bom=bill(placements);
     matches.push({
       id:'original-'+cfg.kind+'-'+matches.length,
       kind:cfg.kind,status:'nominal-preflight-pass',
       driver:proposal.driver?{id:proposal.driver.id,teeth:proposal.driver.teeth}:null,
       driven:proposal.driven?{id:proposal.driven.id,teeth:proposal.driven.teeth}:null,
       reduction:proposal.reduction||null,
       errorPercent:proposal.errorPercent,shaftSpacingStuds:proposal.spacing||null,
       envelope:proposal.envelope,placements,bom,preflight:validation,
       partCount:placements.length,
       provenance:'Original generated nominal coupon; no premium-set instruction data.',
       readyForPublicLearning:false,physicalVerification:'not-tested'
     });
   }
   const optionSummary={
     kind:cfg.kind,targetReduction:cfg.kind==='spur-gear-pair'?cfg.targetReduction:null,
     maxWidthStuds:cfg.maxWidth,maxDepthStuds:cfg.maxDepth,
     maxHeightStuds:cfg.maxHeight,tolerancePercent:cfg.tolerance,
     inventoryRestricted:cfg.inventory!==null,
     inventoryPartTypes:cfg.inventory===null?null:Object.keys(cfg.inventory).length
   };
   return {
     schema:SCHEMA,status:matches.length?'candidates-found':'no-nominal-candidates',
     options:optionSummary,candidates:matches,
     consideredNominalLayouts:proposals.length,strictPreflightsPerformed:checked,
     physicalVerification:'not-tested',readyForPublicLearning:false,
     limitations:'Single-stage original coupons only; ideal static nominal bore/pitch checks, not actual tooth phase, material strength, moving clearances, loaded friction, axial retention or a physical assembly test.',
     note:matches.length?'Candidates passed the limited nominal preflight, not real-world buildability.' :
       'No nominal candidate fits the supplied reduction tolerance, space and/or provided stock. Relax the constraints or add sufficient modelled part quantities.'
   };
 }
 function safeExport(result){
   if(!result||result.schema!==SCHEMA||!Array.isArray(result.candidates)||
     result.candidates.length>12||!result.options)
     throw Error('Invalid original generator result.');
   // Re-run the preflight from actual modelled placements. Never copy
   // caller-provided claimed approvals, physical checks or status fields.
   const rows=result.candidates.map(c=>{
     if(!c||!['supported-axle','spur-gear-pair'].includes(c.kind))
       throw Error('Unsupported original generated mechanism.');
     const placements=M.validate(c.placements);
     const checked=c.kind==='spur-gear-pair'?
       D.gearPreflight(placements):D.axlePreflight(placements);
     if(checked.status!=='nominal-preflight-pass')
       throw Error('Cannot export a candidate that fails nominal preflight.');
     const containers=placements.map(C.place)
       .flatMap(p=>p.rod?[p.rod.box]:p.cells.map(cell=>cell.box));
     const lo=[0,1,2].map(axis=>Math.min(...containers.map(b=>b.min[axis]))),
       hi=[0,1,2].map(axis=>Math.max(...containers.map(b=>b.max[axis]))),
       measured={widthStuds:round(hi[0]-lo[0]),
         depthStuds:round(hi[1]-lo[1]),heightStuds:round(hi[2]-lo[2]),
         volumeStuds3:round((hi[0]-lo[0])*(hi[1]-lo[1])*(hi[2]-lo[2])),
         ranges:{x:[round(lo[0]),round(hi[0])],
           y:[round(lo[1]),round(hi[1])],z:[round(lo[2]),round(hi[2])]}};
     const reduction=checked.kind==='spur-gear-pair'?
       round(checked.driven.teeth/checked.driver.teeth):null;
     return {id:String(c.id).slice(0,128),kind:c.kind,
       ratio:reduction,nominalEnvelope:measured,placements,bom:bill(placements),
       status:'nominal-preflight-pass',physicalVerification:'not-tested',
       readyForPublicLearning:false,
       provenance:'Original nominal generated geometry, no instruction-derived source'};
   });
   return {schema:SCHEMA,
     options:{
       kind:result.options.kind,
       targetReduction:result.options.targetReduction,
       maxWidthStuds:result.options.maxWidthStuds,
       maxDepthStuds:result.options.maxDepthStuds,
       maxHeightStuds:result.options.maxHeightStuds,
       tolerancePercent:result.options.tolerancePercent,
       inventoryRestricted:result.options.inventoryRestricted===true
     },
     candidates:rows,physicalVerification:'not-tested',
     readyForPublicLearning:false,
     note:'Generated original layouts only. Every candidate needs independent measurement and physical testing; not manufacturer-approved instructions.'
   };
 }
 return Object.freeze({schema:SCHEMA,parseInventory,generate,safeExport,
   gearPartIds:gears.map(x=>x.id),beamPartIds:beams.map(x=>x.id)});
});
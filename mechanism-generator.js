/* v0.27 original, bounded mechanism proposal generator.
 * Searches the small nominal catalogue only. All placements must pass the
 * existing nominal connection validator and stricter v0.26 preflight.
 * No physical build, instruction extraction, dynamic meshing or certification.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
   typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections,
   typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel,
   typeof module==='object'&&module.exports?require('./drivetrain-preflight.js'):root.TechnicDrivetrainPreflight,
   typeof module==='object'&&module.exports?require('./axial-retention.js'):root.TechnicAxialRetention
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicMechanismGenerator=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,D,R){
 'use strict';
 const SCHEMA='technic-original-mechanism-proposals-v1',EPS=1e-7,
   X=[1,0,0],Z=[0,0,1],
   rounded=n=>Math.round(n*1000000)/1000000,
   fail=message=>{throw Error(message);};
 const catalogue=P.catalog.filter(p=>p.geometryStatus==='nominal');
 const offsetGearIds=['10928','4019','3648b','3649'];
 const offsetBearings=catalogue.filter(p=>p.kind==='beam'&&p.holes>=2&&p.holes<=3&&p.portTypes.every(t=>t==='round'));
 const halfSpacing=n=>Number.isSafeInteger(n*2)&&!Number.isInteger(n);
 const offsetNotice='Experimental independent bearing supports require an external rigid fixture (not modelled or included in the parts list).';
 function offsetSupports(bearing,shafts,zBack){
   return shafts.flatMap(({id,x})=>[0,zBack].map((z,i)=>M.clean({id:'support-'+(i?'back':'front')+'-'+id,part:bearing.id,position:[x,0,z],axis:Z,along:[0,1,0]})));
 }
 const studdedNotice='Interconnected nominal studded frame; no external fixture modelled or required by the topology. Real clutch, stiffness, assembly and clearance are untested.';
 const plateChoices=['3034','3832','2445','4282'].map(id=>P.byId[id]);
 const frameIds=['frame-cross-front','frame-cross-back','frame-rail-left','frame-rail-right'];
 function studdedFrame(shafts,zBack,plateId){
   // Place actual 1×2 bricks on one integer stud lattice: centre-hole bricks
   // occupy the two neighbouring studs, two-hole bricks use either stud.
   const choices=shafts.map(({id,x,radius})=>({id,x,radius,
     alternatives:Number.isInteger(x)?[{part:'32000',x:x-1,studs:[x-1,x]},{part:'32000',x,studs:[x,x+1]}]:
       [{part:'3700',x,studs:[x-.5,x+.5]}]}));
   const choose=(i,used)=>{
     if(i===choices.length)return [];
     for(const v of choices[i].alternatives){
       if(v.studs.some(x=>used.has(x)))continue;
       const next=choose(i+1,new Set([...used,...v.studs]));
       if(next)return [{id:choices[i].id,...v},...next];
     }
     return null;
   };
   const blocks=choose(0,new Set());
   if(!blocks)return null;
   const left=Math.floor(Math.min(...shafts.map(p=>p.x-p.radius-.65),...blocks.flatMap(p=>p.studs))),
     minimumRight=Math.ceil(Math.max(...shafts.map(p=>p.x+p.radius+.65),...blocks.flatMap(p=>p.studs))),
     plate=plateChoices.find(p=>(!plateId||p.id===plateId)&&p.length>=minimumRight-left+1);
   if(!plate)return null;
   const right=left+plate.length-1,rail=zBack===2?'3666':'4477';
   const mk=(id,part,position,axis=Z,along=X)=>M.clean({id,part,position,axis,along});
   return [...blocks.flatMap(p=>[0,zBack].map((z,i)=>mk('support-'+(i?'back':'front')+'-'+p.id,p.part,[p.x,0,z]))),
     mk(frameIds[0],plate.id,[left,-.7,-1]),mk(frameIds[1],plate.id,[left,-.7,zBack]),
     mk(frameIds[2],rail,[left,-1.1,-1],[-1,0,0],[0,0,1]),
     mk(frameIds[3],rail,[right,-1.1,-1],[-1,0,0],[0,0,1])];
 }
 function frameReview(model){
   const fixed=model.filter(p=>/^support-(front|back)-/.test(p.id)||frameIds.includes(p.id));
   const issues=[],names=new Set(fixed.map(p=>p.id)),structural=fixed.every(p=>['technic-brick','plate'].includes(P.byId[p.part]?.kind));
   if(!structural||!frameIds.every(id=>names.has(id))||fixed.length!==model.length-(model.some(p=>p.id==='stage1-driver')?7:4))
     return {status:'review-needed',issues:[{code:'FRAME_PARTS_REQUIRED',message:'All named studded supports and four frame plates must be present.',parts:[...names]}],componentCount:null,studContacts:0,twoStudJoints:0,physicalVerification:'not-tested'};
   const staticResult=C.validateAssembly(fixed),groups=new Map();
   for(const m of staticResult.mates.filter(m=>m.type==='stud-clutch')){
     const key=[m.shaft,m.host].sort().join('|');
     const list=groups.get(key)||[];list.push(m);groups.set(key,list);
   }
   const edges=new Map(fixed.map(p=>[p.id,[]]));let qualified=0;
   for(const list of groups.values()){
     // Two distinct aligned studs between the same pieces constrain
     // in-plane relative motion nominally; unlike gear pitch, they
     // are counted in the structural network.
     if(new Set(list.map(m=>m.center.join(','))).size<2)continue;
     const {shaft,host}=list[0];edges.get(shaft).push(host);edges.get(host).push(shaft);qualified++;
   }
   const seen=new Set();let componentCount=0;
   for(const id of names)if(!seen.has(id)){componentCount++;let q=[id];seen.add(id);while(q.length){for(const next of edges.get(q.pop()))if(!seen.has(next)){seen.add(next);q.push(next);}}}
   issues.push(...staticResult.issues);
   const mustJoin=(a,b)=>{
     if(!edges.get(a)?.includes(b))issues.push({code:'FRAME_JOINT_INCOMPLETE',message:'Required stationary joint needs at least two distinct stud contacts.',parts:[a,b]});
   };
   for(const id of names)if(id.startsWith('support-'))mustJoin(id,id.startsWith('support-front-')?frameIds[0]:frameIds[1]);
   for(const rail of frameIds.slice(2))for(const cross of frameIds.slice(0,2))mustJoin(rail,cross);
   if(componentCount!==1)issues.push({code:'FRAME_NOT_INTERCONNECTED',message:'Stationary frame must be connected by at least two distinct stud contacts per joint, without gears or axles.',parts:[...names]});
   return {status:issues.length?'review-needed':'nominal-frame-connected',issues,componentCount,
     studContacts:staticResult.mates.filter(m=>m.type==='stud-clutch').length,twoStudJoints:qualified,
     physicalVerification:'not-tested',scope:'Stationary body envelopes and multi-stud topology only; no physical clutch or rigidity verification.'};
 }
 const gears=catalogue.filter(p=>p.kind==='gear'&&p.profile==='spur'),
   bearings=catalogue.filter(p=>p.kind==='beam'&&p.holes>=5&&
     p.portTypes.every(v=>v==='round')).sort((a,b)=>a.holes-b.holes||a.id.localeCompare(b.id)),
   axles=catalogue.filter(p=>p.kind==='axle'&&p.length>=3&&p.length<=12)
     .sort((a,b)=>a.length-b.length||a.id.localeCompare(b.id)),
   bushes=catalogue.filter(p=>p.kind==='bush'&&p.length===1);
 const RULES=Object.freeze({maxProposals:5,searchGearPairs:30,maxRatioErrorPct:25,
   minGridDistanceStuds:1,maxInventoryTypes:60});
 const placement=(id,part,position)=>M.clean({id,part,position,axis:Z,along:X});
 function stock(text=''){
   if(typeof text!=='string'||text.length>1500)fail('Parts list must be text under 1500 characters.');
   const t=text.trim();
   if(!t)return null;
   const tokens=t.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);
   if(tokens.length>RULES.maxInventoryTypes)fail('List at most 60 nominal part types.');
   const inventory=new Map();
   for(const token of tokens){
     const m=token.match(/^([a-z0-9][a-z0-9._-]{0,79})\s*(?::|[xX×])\s*(\d{1,2})$/i);
     if(!m)fail('Enter stock as part ID:quantity, for example 32316:2, 4519:2.');
     const [,id,quantity]=m,q=Number(quantity);
     const p=P.byId[id];
     if(!p||p.geometryStatus!=='nominal')fail('Part '+id+' is not supported by the nominal generator catalogue.');
     if(!Number.isSafeInteger(q)||q<1||q>99)fail('Stock quantity must be between 1 and 99.');
     if(inventory.has(id))fail('Duplicate part ID in the stock list: '+id);
     inventory.set(id,q);
   }
   return inventory;
 }
 function withStock(bom,inventory){
   return !inventory||bom.every(p=>p.quantity<=(inventory.get(p.id)||0));
 }
 function footprint(model){
   const bounds=model.flatMap(raw=>{
     const placed=C.place(raw);
     return placed.rod?[placed.rod.box]:placed.cells.map(cell=>cell.box);
   });
   if(!bounds.length)fail('Cannot bound an empty mechanism.');
   const dims=[0,1,2].map(i=>{
     const low=Math.min(...bounds.map(b=>b.min[i])),
       high=Math.max(...bounds.map(b=>b.max[i]));
     return rounded(high-low);
   });
   return {widthStuds:dims[0],depthStuds:dims[1],heightStuds:dims[2],
     widthMm:rounded(dims[0]*8),depthMm:rounded(dims[1]*8),heightMm:rounded(dims[2]*8)};
 }
 function normalise(options={}){
   if(options==null||typeof options!=='object'||Array.isArray(options))
     fail('Provide mechanism generation settings.');
   const kind=options.kind||'gear-pair';
   if(!['gear-pair','supported-axle'].includes(kind))
     fail('Choose a supported mechanism type.');
   const number=(key,defaultValue,min,max)=>{
     const v=options[key]??defaultValue;
     if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)
       fail(key+' must be a number between '+min+' and '+max+'.');
     return v;
   };
   return {
     kind,retainAxles:kind==='gear-pair'&&options.retainAxles===true,connectedFrameOnly:kind==='gear-pair'&&options.connectedFrameOnly===true,offsetOnly:kind==='gear-pair'&&(options.offsetOnly===true||options.connectedFrameOnly===true),targetRatio:kind==='gear-pair'?number('targetRatio',3,.125,8):null,
     maxWidth:number('maxWidth',9,1,40),
     maxDepth:number('maxDepth',6,1,40),
     maxHeight:number('maxHeight',5,1,20),
     inventory:stock(options.availableParts||'')
   };
 }
 function inside(size,opts){
   return size.widthStuds<=opts.maxWidth+EPS&&
     size.depthStuds<=opts.maxDepth+EPS&&
     size.heightStuds<=opts.maxHeight+EPS;
 }
 function candidate(model,opts,preflight,properties){
   if(preflight.status!=='nominal-preflight-pass')return null;
   const size=footprint(model);
   if(!inside(size,opts))return null;
   const bom=C.billOfMaterials(model);
   if(!withStock(bom,opts.inventory))return null;
   return {...properties,placements:model,bom,footprint:size,preflight,
     status:'nominal-preflight-pass',physicalVerification:'not-tested',
     independentPartReview:'not-reviewed',readyForPublicLearning:false,
     originalDesign:true};
 }
 function gearModel(driver,driven,bearing,axle,spacing,connectedFrameOnly=false){
   const offset=halfSpacing(spacing);
   if(offset&&(!connectedFrameOnly&&!offsetBearings.includes(bearing)||![driver,driven].every(p=>offsetGearIds.includes(p.id))))fail('Half-stud experiments require exact CAD-supported gears and 2L/3L round-hole beams.');
   const frame=connectedFrameOnly?studdedFrame([{id:'driver',x:1,radius:driver.radius},{id:'driven',x:1+spacing,radius:driven.radius}],2,bearing.id):null;
   if(connectedFrameOnly&&(!offset||!frame))return null;
   return M.validate([
     ...(connectedFrameOnly?frame:offset?offsetSupports(bearing,[{id:'driver',x:1},{id:'driven',x:1+spacing}],2):[
       placement('support-front',bearing.id,[0,0,0]),
       placement('support-back',bearing.id,[0,0,2])]),
     placement('driver',driver.id,[1,0,1]),
     placement('driven',driven.id,[1+spacing,0,1]),
     placement('driver-axle',axle.id,[1,0,1]),
     placement('driven-axle',axle.id,[1+spacing,0,1])
   ]);
 }
 function axleModel(bearing,axle,bush){
   return M.validate([
     placement('support-front',bearing.id,[0,0,0]),
     placement('support-back',bearing.id,[0,0,2]),
     placement('keyed-bush',bush.id,[1,0,1]),
     placement('shaft',axle.id,[1,0,1])
   ]);
 }
 function results(options={}){
   const opts=normalise(options),
     proposals=[],stats={gearPairsEligible:0,layoutsTested:0,
       nominalRejected:0,spaceRejected:0,stockRejected:0};
   // Avoid performing the expensive static contact analysis on models that
   // cannot satisfy even a basic pitch, beam-hole or stock requirement.
   const pairs=[];
   if(opts.kind==='gear-pair'){
     for(const driver of gears)for(const driven of gears){
       const distance=driver.pitchRadius+driven.pitchRadius;
       if(distance<RULES.minGridDistanceStuds||
         (opts.offsetOnly?(!halfSpacing(distance)||![driver,driven].every(p=>offsetGearIds.includes(p.id))):!Number.isInteger(distance)))continue;
       if(opts.inventory&&(!opts.inventory.get(driver.id)||
           !opts.inventory.get(driven.id)||
           (driver.id===driven.id&&opts.inventory.get(driver.id)<2)))continue;
       const ratio=driven.teeth/driver.teeth,
         error=Math.abs(ratio-opts.targetRatio)/opts.targetRatio;
       if(error*100>RULES.maxRatioErrorPct+EPS)continue;
       pairs.push({driver,driven,spacing:distance,ratio,error});
     }
     pairs.sort((a,b)=>a.error-b.error||a.spacing-b.spacing||
       a.driver.id.localeCompare(b.driver.id)||a.driven.id.localeCompare(b.driven.id));
     stats.gearPairsEligible=pairs.length;
     for(const pair of pairs.slice(0,RULES.searchGearPairs)){
       for(const bearing of opts.connectedFrameOnly?plateChoices:opts.offsetOnly?offsetBearings:bearings){
         if(!opts.offsetOnly&&bearing.holes<pair.spacing+2)continue;
         if(opts.inventory&&(opts.inventory.get(bearing.id)||0)<(opts.connectedFrameOnly?2:opts.offsetOnly?4:2))continue;
         for(const axle of axles){
           if(opts.inventory&&(opts.inventory.get(axle.id)||0)<2)continue;
           if(opts.retainAxles&&axle.length<7)continue;
           const base=gearModel(pair.driver,pair.driven,bearing,axle,pair.spacing,opts.connectedFrameOnly);
           const model=opts.retainAxles&&base?R.add(base):base;
           stats.layoutsTested++;
           if(!model){stats.nominalRejected++;continue;}
           const size=footprint(model);
           if(!inside(size,opts)){stats.spaceRejected++;continue;}
           const bom=C.billOfMaterials(model);
           if(!withStock(bom,opts.inventory)){stats.stockRejected++;continue;}
           const preflight=D.gearPreflight(base,{inputDegrees:360});
           if(preflight.status!=='nominal-preflight-pass'){stats.nominalRejected++;continue;}
           const frameCheck=opts.connectedFrameOnly?frameReview(base):null;
           const axialReview=opts.retainAxles?R.review(model):null;
           if(axialReview&&axialReview.status!=='conditional-nominal-stack-pass'){stats.nominalRejected++;continue;}
           if(frameCheck&&frameCheck.status!=='nominal-frame-connected'){stats.nominalRejected++;continue;}
           const found=candidate(model,opts,preflight,{
             supportLayout:opts.connectedFrameOnly?'studded-frame-offset':opts.offsetOnly?'external-fixture-offset':'shared-beams',
             externalFixtureRequired:opts.offsetOnly&&!opts.connectedFrameOnly,fixtureNotice:opts.connectedFrameOnly?studdedNotice:opts.offsetOnly?offsetNotice:null,frameReview:frameCheck,axialReview,
             id:'gear-'+pair.driver.id+'-'+pair.driven.id+'-'+bearing.id+'-'+axle.id,
             kind:'gear-pair',title:pair.driver.teeth+'T → '+pair.driven.teeth+
               'T supported spur gears',driverId:pair.driver.id,drivenId:pair.driven.id,
             bearingId:bearing.id,axleId:axle.id,ratio:rounded(pair.ratio),
             targetRatio:opts.targetRatio,ratioErrorPct:rounded(pair.error*100),
             exactRatio:pair.error<.000001,shaftCentreStuds:rounded(pair.spacing)
           });
           if(found)proposals.push(found);
         }
       }
     }
   }else{
     for(const bearing of bearings){
       if(opts.inventory&&(opts.inventory.get(bearing.id)||0)<2)continue;
       for(const axle of axles){
         if(opts.inventory&&!opts.inventory.get(axle.id))continue;
         for(const bush of bushes){
           if(opts.inventory&&!opts.inventory.get(bush.id))continue;
           stats.layoutsTested++;
           const model=axleModel(bearing,axle,bush),size=footprint(model);
           if(!inside(size,opts)){stats.spaceRejected++;continue;}
           const bom=C.billOfMaterials(model);
           if(!withStock(bom,opts.inventory)){stats.stockRejected++;continue;}
           const preflight=D.axlePreflight(model);
           if(preflight.status!=='nominal-preflight-pass'){stats.nominalRejected++;continue;}
           const found=candidate(model,opts,preflight,{
             id:'axle-'+bearing.id+'-'+axle.id+'-'+bush.id,
             kind:'supported-axle',title:axle.length+'L keyed axle with bilateral supports',
             bearingId:bearing.id,axleId:axle.id,bushId:bush.id
           });
           if(found)proposals.push(found);
         }
       }
     }
   }
   proposals.sort((a,b)=>
     (a.ratioErrorPct||0)-(b.ratioErrorPct||0)||
     (a.footprint.widthStuds*a.footprint.depthStuds*a.footprint.heightStuds)-
       (b.footprint.widthStuds*b.footprint.depthStuds*b.footprint.heightStuds)||
     a.placements.length-b.placements.length||a.id.localeCompare(b.id));
   return {
     schema:SCHEMA,kind:opts.kind,offsetOnly:opts.offsetOnly,connectedFrameOnly:opts.connectedFrameOnly,retainAxles:opts.retainAxles,
     targetRatio:opts.targetRatio,spaceLimitStuds:{
       width:opts.maxWidth,depth:opts.maxDepth,height:opts.maxHeight
     },
     stockRestricted:opts.inventory!==null,stats,
     searchedCandidateCount:proposals.length,
     proposals:proposals.slice(0,RULES.maxProposals),
     status:proposals.length?'candidates-found':'no-nominal-solution',
     message:proposals.length?
       'Original nominal candidates only; physical fit, load and gear tooth motion remain unverified.':
       'No nominal candidate is within 25% of the desired ratio and satisfies your parts, footprint and preflight constraints. Try a different target, parts or space.',
     sourceProvenance:'Generated from original simplified nominal geometry only; no copied official instruction steps.',
     physicalVerification:'not-tested',readyForPublicLearning:false
   };
 }
 function safeExport(result,index=0){
   if(!result||result.schema!==SCHEMA||!Array.isArray(result.proposals)||
     !Number.isInteger(index)||index<0||index>=result.proposals.length)
     fail('Choose one generated proposal.');
   const proposal=result.proposals[index];
   const clean=D.safeExport(proposal.preflight);
   const axialReview=proposal.placements.some(R.added)?R.review(proposal.placements):null;
   if(result.retainAxles&&axialReview?.status!=='conditional-nominal-stack-pass')fail('Selected axial stack no longer passes nominal checks.');
   return {
     schema:SCHEMA,kind:proposal.kind,title:proposal.title,
     selectedIndex:index,
     targetRatio:result.targetRatio,
     ratio:proposal.ratio??null,
     footprint:proposal.footprint,
     supportLayout:proposal.supportLayout??'shared-beams',externalFixtureRequired:proposal.externalFixtureRequired===true,fixtureNotice:proposal.fixtureNotice??null,
     shaftCentreStuds:proposal.shaftCentreStuds??null,frameReview:proposal.frameReview??null,axialReview,
     placements:proposal.placements.map(p=>({...p,
       position:[...p.position],axis:[...p.axis],along:[...p.along]})),
     bom:proposal.bom.map(p=>({id:p.id,name:p.name,quantity:p.quantity})),
     preflight:clean,
     status:'nominal-proposal-only',
     rightsReview:'no manual artwork copied',
     physicalVerification:'not-tested',readyForPublicLearning:false,
     sourceProvenance:'Original generated coupon; not physically or independently verified.'
   };
 }
 return Object.freeze({schema:SCHEMA,rules:RULES,stock,normalise,footprint,
   studdedFrame,frameReview,studdedNotice,frameIds:Object.freeze(frameIds),plateChoices:Object.freeze(plateChoices),offsetGearIds:Object.freeze(offsetGearIds),offsetBearings:Object.freeze(offsetBearings),halfSpacing,offsetSupports,offsetNotice,
   originalGearModel:gearModel,originalAxleModel:axleModel,generate:results,safeExport});
});

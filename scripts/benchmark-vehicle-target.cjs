/* Opt-in local regression runner. Requires private raw RGBA sheet input,
 * no network, no source image/trace exports, and no official-set designs.
 * Usage: node scripts/benchmark-vehicle-target.cjs sheet.rgba width height wheel-56 [baseline-ui.js]
 * Run once for each vehicle and scale; optional baseline UI file (e.g. git show)
 * allows exact same source/settings to be compared against the prior version. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [file,w,h,mode='wheel-56',baseline]=process.argv.slice(2);
const width=Number(w),height=Number(h),data=new Uint8ClampedArray(fs.readFileSync(file));
assert(['wheel-56','wheel-81'].includes(mode));assert.equal(data.length,width*height*4);
const rootDir=path.resolve(__dirname,'..'),load=name=>require(path.join(rootDir,name));
const Sheet=load('car-reference-sheet'),tiles=Sheet.split({width,height,data});
class Element {
 constructor(){this.value='';this.children=[];this.textContent='';this.disabled=false;this.classList={add(){},remove(){},toggle(){}};}
 replaceChildren(...args){this.children=args;}append(...args){this.children.push(...args);}
 getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){}};}
 setAttribute(){}addEventListener(){}
}
const nodes=new Map(),q=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
for(const [id,value] of Object.entries({'car-scale-mode':mode,'car-mount-style':'mounted','car-scale-bodywork-style':'panels','car-photo-tolerance':'55','car-body-width':'auto','car-bodywork-style':'detailed','car-front-end':'left','car-body-colour':'#607040'}))q(id).value=value;
q('car-guide-toggle').checked=true;
const globals={
 TechnicCarPhoto:'car-photo-model',TechnicCarBodywork:'car-bodywork',TechnicCarScale:'car-scale-model',TechnicCarMount:'car-wheel-mount',TechnicCarScaleBodywork:'car-scale-bodywork',TechnicCarUpper:'car-scale-upper',TechnicCarPanels:'car-panel-bodywork',TechnicCarAccuracy:'car-accuracy',TechnicCarShapeReview:'car-shape-review',TechnicCarFeatures:'car-feature-reference',TechnicCarFeatureBody:'car-feature-bodywork',TechnicCarCabin:'car-cabin-bodywork',TechnicCarRoofSkin:'car-roof-skin',TechnicCarSurround:'car-window-surround',TechnicCarFascia:'car-fascia',TechnicCarExteriorSkin:'car-exterior-skin',TechnicCarGlazing:'car-cabin-glazing',TechnicCarEndGlazing:'car-end-glazing',TechnicCarPaint:'car-paint-reference',TechnicCarReferenceSheet:'car-reference-sheet',TechnicCarReferenceReview:'car-reference-review',TechnicVehicleTarget:'car-vehicle-target',TechnicCarHypotheses:'car-shape-hypotheses',TechnicCarPackaging:'car-packaging',TechnicCarSelection:'car-part-selection',TechnicCoordinatedBody:'car-coordinated-body',TechnicNineViewEvaluation:'car-nine-view-evaluation',TechnicDesignOptimiser:'car-design-optimiser',TechnicMechanicalIntegration:'car-mechanical-integration',TechnicSteeringIntegration:'car-steering-integration',TechnicSuspensionIntegration:'car-suspension-integration',TechnicCombinedMotion:'car-combined-motion',TechnicShockIntegration:'car-shock-integration',TechnicSprungChassis:'car-sprung-chassis',TechnicSprungSteering:'car-sprung-steering',TechnicSupportedDriveline:'car-supported-driveline',TechnicGearTransmission:'car-gear-transmission',TechnicRearDrive:'car-rear-drive'
};
let output=null,animated=null,scene=null;
const root={...Object.fromEntries(Object.entries(globals).map(([k,v])=>[k,load(v)])),TechnicRenderer:{makeRenderer:()=>({setScene(p){scene=p;},setAnimatedFrame(p){animated=p;},setReferenceLines(){},fit(){},view(){}})},download:(_,s)=>{output=JSON.parse(s);},confirm:()=>true,addEventListener(){}};
const document={getElementById:q,createElement:()=>new Element()};
const ui=fs.readFileSync(baseline||path.join(rootDir,'car-photo-ui.js'),'utf8');
vm.runInNewContext(ui,{window:root,document});
const start=Date.now(),result=root.TechnicCarPhotoUI.applySheet({side:tiles[2].pixels,front:tiles[0].pixels,top:tiles[8].pixels,tiles,selection:root.TechnicCarReferenceReview.defaults,basis:'ai-generated-sheet',frontDirection:'left',topReversed:false});
assert(result.generated,q('car-photo-status').textContent);q('car-photo-save').onclick();assert(output);
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const r=output.vehicleTarget;
assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);
assert.equal(output.bom.reduce((a,b)=>a+b.quantity,0),output.placements.length);
const legacy=output,bodyExports=[],optimisedExports=[],mechanicalExports=[],steeringExports=[],reinforcedExports=[],suspensionExports=[],combinedExports=[],shockExports=[],sprungExports=[],sprungSteeringExports=[],drivelineExports=[],gearExports=[],rearDriveExports=[];
if(!baseline){assert.equal(legacy.nineViewEvaluation.schema,'technic-nine-view-evaluation-v1');assert.equal(legacy.nineViewEvaluation.physicalFitCertified,false);assert(legacy.nineViewEvaluation.sourceViews>=5);assert.equal(legacy.nineViewEvaluation.candidates.length,1+legacy.wholeBodyStudy.candidates.filter(c=>c.modules).length);assert(legacy.nineViewEvaluation.candidates.every(c=>c.views.length===9));assert(!JSON.stringify(legacy.nineViewEvaluation).includes('"data"'));}

for(const candidate of legacy.wholeBodyStudy?.candidates||[]){
 if(!candidate.modules)continue;
 q('car-shape-choice').value='body:'+candidate.id;q('car-shape-choice').onchange();
 assert.equal(q('car-frame-save').disabled,false);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-coordinated-body-study-v1');
 assert.equal(output.physicalFitCertified,false);assert(output.validation.ok);assert.equal(output.validation.components.length,1);
 assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),candidate.parts);
 assert.equal(output.placements.length,candidate.parts);
 assert.equal(output.modules.flatMap(m=>m.attachments).length,candidate.pins);
 assert.deepEqual(output.review,candidate.review);
 bodyExports.push({candidateId:candidate.id,parts:output.placements.length,modules:output.modules.length,exactPins:candidate.pins,placementsHash:hash(output.placements),bomHash:hash(output.bom)});
}
for(const c of legacy.optimisationStudy?.candidates||[]){
 if(c.status!=='nominal-optimised-study')continue;
 q('car-shape-choice').value='optimised:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-optimised-body-study-v1');assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);assert.equal(output.placements.length,c.parts);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);assert.deepEqual(output.visualComparison.after,c.after);assert.deepEqual(output.visualComparison.before,c.before);assert.equal(output.modules.flatMap(m=>m.attachments).length,c.pins);
 optimisedExports.push({id:c.id,parts:c.parts,pins:c.pins,placementsHash:hash(output.placements),bomHash:hash(output.bom)});
}
if(!baseline){assert.equal(legacy.optimisationStudy.schema,'technic-design-optimisation-v1');assert.equal(legacy.optimisationStudy.physicalFitCertified,false);assert.equal(legacy.optimisationStudy.references.length,9);assert(!JSON.stringify(legacy.optimisationStudy).includes('"mask"'));}
for(const c of legacy.mechanicalStudy?.candidates||[]){
 if(!c.installedWheels)continue;
 q('car-shape-choice').value='mechanical:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-mechanical-wheel-study-v1');assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);assert.equal(output.placements.length,c.parts);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);
 assert.equal(output.mounts.length,4);assert.equal(output.mounts.reduce((n,m)=>n+m.bearingContacts.length,0),c.bearingContacts);assert.equal(output.bodyModules.length,c.bodyModules??0);
 assert.deepEqual(output.consumedBays,c.consumedBays);assert.deepEqual(output.reallocatedBays,c.reallocatedBays);
 mechanicalExports.push({id:c.id,parts:c.parts,wheels:4,bearings:c.bearingContacts,bodyModules:c.bodyModules??0,placementsHash:hash(output.placements),bomHash:hash(output.bom)});
}
if(!baseline){assert.equal(legacy.mechanicalStudy.schema,'technic-mechanical-integration-v1');assert.equal(legacy.mechanicalStudy.physicalFitCertified,false);assert.equal(legacy.mechanicalStudy.candidates.filter(c=>c.installedWheels===4).length,2);assert(legacy.mechanicalStudy.candidates.some(c=>c.status==='nominal-mounted-body-study'));assert.equal(legacy.mechanicalNineView.candidates.length,2);assert(legacy.mechanicalNineView.candidates.every(c=>c.views.length===9));}
for(const [i,c] of (legacy.steeringStudy?.candidates||[]).filter(c=>c.installedWheels===4).entries()){
 q('car-shape-choice').value='steering:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-parallel-steering-study-v1');assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);assert.equal(output.placements.length,c.parts);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);
 assert.equal(output.mounts.length,4);assert.equal(output.motion.minDegrees,c.motion.minDegrees);assert.equal(output.motion.maxDegrees,c.motion.maxDegrees);assert(output.motion.minDegrees<=-8&&output.motion.maxDegrees>=8);assert.equal(output.retainedBodyModules.length,c.retainedBodyModules);
 const neutralHash=hash(output.placements),bomHash=hash(output.bom);
 const find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],slider=find(q('car-photo-report'))[i]??find(q('car-photo-review'))[i];
 assert(slider,'Steering preview slider reachable');slider.value=String(c.motion.maxDegrees);slider.oninput();assert(animated&&hash(animated)!==neutralHash&&hash(scene)===neutralHash);q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 steeringExports.push({id:c.id,parts:c.parts,wheels:4,range:[c.motion.minDegrees,c.motion.maxDegrees],bodyModules:c.retainedBodyModules,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.steeringStudy.schema,'technic-steering-integration-v1');assert.equal(legacy.steeringStudy.physicalFitCertified,false);assert.equal(legacy.steeringStudy.candidates.filter(c=>c.installedWheels===4).length,2);assert.equal(legacy.steeringNineView.candidates.length,2);assert(legacy.steeringNineView.candidates.every(c=>c.views.length===9));}
for(const [i,c] of (legacy.reinforcedStudy?.candidates||[]).filter(c=>c.installedWheels===4).entries()){
 q('car-shape-choice').value='reinforced:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-dual-kingpin-steering-study-v1');assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);assert.equal(output.placements.length,c.parts);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);
 assert.equal(output.mounts.length,4);assert.equal(c.frontKingpinBearings,4);assert.equal(output.kingpinSupports.length,2);assert(output.kingpinSupports.every(q=>q.contacts.length===2&&q.separationStuds===1));assert.equal(output.braceMates.length,8);assert.deepEqual(output.motion,c.motion);
 const neutralHash=hash(output.placements),bomHash=hash(output.bom);
 const find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],slider=find(q('car-photo-review'))[steeringExports.length+i];
 assert(slider,'Dual-bearing preview slider reachable');slider.value=String(c.motion.maxDegrees);slider.oninput();assert(animated&&hash(animated)!==neutralHash&&hash(scene)===neutralHash);q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 reinforcedExports.push({id:c.id,parts:c.parts,range:[c.motion.minDegrees,c.motion.maxDegrees],bodyModules:c.retainedBodyModules,kingpinBearings:c.frontKingpinBearings,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.reinforcedStudy.schema,'technic-reinforced-steering-integration-v1');assert.equal(legacy.reinforcedStudy.physicalFitCertified,false);assert(reinforcedExports.length>=1);assert.equal(legacy.reinforcedNineView.candidates.length,reinforcedExports.length);assert(legacy.reinforcedNineView.candidates.every(c=>c.views.length===9));}
for(const [i,c] of (legacy.suspensionStudy?.candidates||[]).filter(c=>c.installedWheels===4).entries()){
 q('car-shape-choice').value='suspension:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-independent-rear-arm-study-v1');assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);assert.equal(output.placements.length,c.parts);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);
 assert.equal(output.mounts.length,4);assert.equal(output.hinges.length,2);assert.equal(output.shockReview.status,'not-installed');assert.deepEqual(output.motion,c.motion);
 for(const h of output.hinges){const mates=output.validation.mates.filter(m=>m.shaft===h.hinge);assert.equal(mates.filter(m=>m.type==='keyed').length,4);assert.equal(mates.filter(m=>m.type==='free-rotation').length,1);}
 for(const t of output.towers)for(const p of t.pins){const mates=output.validation.mates.filter(m=>m.shaft===p.pin&&m.friction&&m.type==='pin-joint');assert.equal(mates.length,2);assert(mates.some(m=>m.host===p.host&&m.port===p.port));assert(mates.some(m=>m.host===t.tower&&m.port===p.towerPort));}
 assert(output.remainingZones?.filter(z=>z.id.startsWith('rear-suspension-')).every(z=>z.status==='reserved-for-rear-motion'));
 const source=legacy.mechanicalStudy.candidates.find(q=>q.id===output.sourceCandidateId);
 for(const z of source.consumedBays.filter(z=>z.id==='steering'||z.id.startsWith('front-suspension-')))assert.equal(output.remainingZones.find(q=>q.id===z.id).status,'occupied-by-wheel-support');
 const neutralHash=hash(output.placements),bomHash=hash(output.bom);
 const find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+i*2,left=sliders[at],right=sliders[at+1];
 assert(left&&right,'Both independent rear-arm sliders reachable');left.value=String(c.motion.sides.left.maxDegrees);left.oninput();const leftHash=hash(animated);assert(leftHash!==neutralHash);right.value=String(c.motion.sides.right.minDegrees);right.oninput();assert(animated&&hash(animated)!==leftHash&&hash(scene)===neutralHash);q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 suspensionExports.push({id:c.id,parts:c.parts,motion:c.motion,bodyModules:c.retainedBodyModules,towers:c.towers.length,trackShift:c.config.trackShift,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.suspensionStudy.schema,'technic-rear-suspension-integration-v1');assert.equal(legacy.suspensionStudy.physicalFitCertified,false);assert.equal(legacy.suspensionNineView?.candidates.length??0,suspensionExports.length);assert((legacy.suspensionNineView?.candidates||[]).every(c=>c.views.length===9));}
for(const [i,c] of (legacy.combinedStudy?.candidates||[]).filter(c=>c.installedWheels===4).entries()){
 q('car-shape-choice').value='combined:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-coordinated-motion-study-v1');assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);assert.equal(output.placements.length,c.parts);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);
 assert.equal(output.mounts.length,4);assert(output.separation.ok&&output.separation.gapStuds>0);assert.deepEqual(output.motion,c.motion);
 const neutralHash=hash(output.placements),bomHash=hash(output.bom);
 const find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+suspensionExports.length*2+i*3,controls=sliders.slice(at,at+3);
 assert.equal(controls.length,3);const values=[c.motion.front.maxDegrees,c.motion.rear.sides.left.minDegrees,c.motion.rear.sides.right.maxDegrees];let before=neutralHash;
 for(const [j,slider] of controls.entries()){slider.value=String(values[j]);slider.oninput();const next=hash(animated);assert(next!==before&&hash(scene)===neutralHash);before=next;}
 q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 combinedExports.push({id:c.id,parts:c.parts,frontRange:[c.motion.front.minDegrees,c.motion.front.maxDegrees],rearMotion:c.motion.rear,separation:c.separation,bodyModules:c.retainedBodyModules,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.combinedStudy.schema,'technic-combined-motion-integration-v1');assert.equal(legacy.combinedStudy.physicalFitCertified,false);assert.equal(legacy.combinedNineView?.candidates.length??0,combinedExports.length);assert((legacy.combinedNineView?.candidates||[]).every(c=>c.views.length===9));}
for(const [i,c] of (legacy.shockStudy?.candidates||[]).filter(c=>c.installedShocks===2).entries()){
 q('car-shape-choice').value='shock:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-source-bounded-shock-study-v1');assert(output.validation.ok&&output.validation.components.length===1);assert.equal(output.placements.filter(p=>p.part==='73129').length,2);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);assert(!output.physicalFitCertified);
 const neutralHash=hash(output.placements),bomHash=hash(output.bom),find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+suspensionExports.length*2+combinedExports.length*3+i*2;
 for(const [j,g] of ['left','right'].entries()){const slider=sliders[at+j];assert(slider);slider.value=String(c.motion.sides[g].maxDegrees);slider.oninput();assert(hash(animated)!==neutralHash&&hash(scene)===neutralHash);}
 q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 shockExports.push({id:c.id,parts:c.parts,motion:c.motion,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.shockStudy.schema,'technic-shock-integration-v1');assert.equal(legacy.shockStudy.evidence.physicalStrokeVerified,false);assert.equal(legacy.shockNineView?.candidates.length??0,shockExports.length);assert((legacy.shockNineView?.candidates||[]).every(c=>c.views.length===9));for(const c of legacy.shockStudy.candidates.filter(c=>c.status==='withheld'))assert.equal(c.installedShocks,0);}
for(const [i,c] of (legacy.sprungStudy?.candidates||[]).filter(c=>c.installedShocks===2).entries()){
 q('car-shape-choice').value='sprung:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-replanned-sprung-chassis-v1');assert(output.validation.ok&&output.validation.components.length===1);assert.equal(output.placements.filter(p=>p.part==='73129').length,2);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);assert(!output.physicalFitCertified);assert(Object.values(output.response).every(r=>r.ok&&r.bumpSpanStuds<r.neutralSpanStuds&&r.droopSpanStuds>r.neutralSpanStuds));
 const neutralHash=hash(output.placements),bomHash=hash(output.bom),find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+suspensionExports.length*2+combinedExports.length*3+shockExports.length*2+i*2;
 for(const [j,g] of ['left','right'].entries()){const slider=sliders[at+j];assert(slider);slider.value=String(c.motion.sides[g].maxDegrees);slider.oninput();assert(hash(animated)!==neutralHash&&hash(scene)===neutralHash);}
 q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 sprungExports.push({id:c.id,parts:c.parts,motion:c.motion,response:c.response,rockers:c.rockers,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.sprungStudy.schema,'technic-sprung-chassis-v1');assert.equal(legacy.sprungStudy.physicalFitCertified,false);assert.equal(legacy.sprungNineView?.candidates.length??0,sprungExports.length);assert((legacy.sprungNineView?.candidates||[]).every(c=>c.views.length===9));for(const c of legacy.sprungStudy.candidates.filter(c=>c.status==='withheld'))assert.equal(c.installedShocks,0);}
for(const [i,c] of (legacy.sprungSteeringStudy?.candidates||[]).filter(c=>c.installedShocks===2).entries()){
 q('car-shape-choice').value='sprung-steering:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-sprung-steering-study-v1');assert(output.validation.ok&&output.validation.components.length===1&&output.separation.ok);assert.equal(output.mounts.length,4);assert.equal(output.placements.filter(p=>p.part==='73129').length,2);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);assert(!output.physicalFitCertified&&output.driveCorridor.installed===false);
 const neutralHash=hash(output.placements),bomHash=hash(output.bom),find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+suspensionExports.length*2+combinedExports.length*3+shockExports.length*2+sprungExports.length*2+i*3;
 for(const [j,g] of ['front','left','right'].entries()){const slider=sliders[at+j];assert(slider);slider.value=String((g==='front'?c.motion.front:c.motion.rear.sides[g]).maxDegrees);slider.oninput();assert(hash(animated)!==neutralHash&&hash(scene)===neutralHash);}
 q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 sprungSteeringExports.push({id:c.id,parts:c.parts,motion:c.motion,response:c.response,separation:c.separation,driveCorridor:c.driveCorridor,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.sprungSteeringStudy.schema,'technic-sprung-steering-integration-v1');assert(!legacy.sprungSteeringStudy.physicalFitCertified);assert.equal(legacy.sprungSteeringNineView?.candidates.length??0,sprungSteeringExports.length);assert((legacy.sprungSteeringNineView?.candidates||[]).every(c=>c.views.length===9));for(const c of legacy.sprungSteeringStudy.candidates.filter(c=>c.status==='withheld'))assert.equal(c.installedShocks,0);}
for(const [i,c] of (legacy.drivelineStudy?.candidates||[]).filter(c=>c.installedDriveShafts===1).entries()){
 q('car-shape-choice').value='driveline:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-supported-driveline-study-v1');assert(output.validation.ok&&output.validation.components.length===1);assert.equal(output.mounts.length,4);assert.equal(output.placements.filter(p=>p.part==='73129').length,2);assert.equal(output.placements.filter(p=>p.id==='drive-shaft').length,1);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);assert(!output.physicalFitCertified&&!output.review.driveToWheelsVerified&&c.targetEvidence==='sampled-envelope');assert(c.interfaces.every(q=>q.guaranteedExposedKeyStuds>=.5&&!q.coupled&&q.couplingPocket.installed===false));
 const neutralHash=hash(output.placements),bomHash=hash(output.bom),find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+suspensionExports.length*2+combinedExports.length*3+shockExports.length*2+sprungExports.length*2+sprungSteeringExports.length*3+i*3;
 for(const [j,g] of ['front','left','right'].entries()){const slider=sliders[at+j];assert(slider);slider.value=String((g==='front'?c.motion.front:c.motion.rear.sides[g]).maxDegrees);slider.oninput();assert(hash(animated)!==neutralHash&&hash(scene)===neutralHash);}
 q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 drivelineExports.push({id:c.id,parts:c.parts,shaftPart:c.shaftPart,bearingSpanStuds:c.bearingSpanStuds,sweptClearanceStuds:c.sweptClearanceStuds,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.drivelineStudy.schema,'technic-supported-driveline-integration-v1');assert(!legacy.drivelineStudy.physicalFitCertified);assert.equal(legacy.drivelineNineView?.candidates.length??0,drivelineExports.length);assert((legacy.drivelineNineView?.candidates||[]).every(c=>c.views.length===9));for(const c of legacy.drivelineStudy.candidates.filter(c=>c.status==='withheld'))assert.equal(c.installedDriveShafts,0);}
for(const [i,c] of (legacy.gearStudy?.candidates||[]).filter(c=>c.installedGears===2).entries()){
 q('car-shape-choice').value='gear-transmission:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-retained-gear-stage-v1');assert(output.validation.ok&&output.validation.components.length===1);assert.equal(output.mounts.length,4);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);assert.equal(output.placements.filter(p=>p.id.startsWith('train-')&&p.part==='4019').length,2);assert.equal(c.ratio,-1);assert.equal(c.phase.trial.overlapFrames,0);assert.equal(c.minimumAxialFaceOverlapStuds,.8);assert(!output.physicalFitCertified&&!c.driveToWheelsVerified&&c.targetEvidence==='sampled-envelope');
 const neutralHash=hash(output.placements),bomHash=hash(output.bom),find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+suspensionExports.length*2+combinedExports.length*3+shockExports.length*2+sprungExports.length*2+sprungSteeringExports.length*3+drivelineExports.length*3+i*4;
 let before=neutralHash;for(const [j,g] of ['front','left','right','input'].entries()){const slider=sliders[at+j];assert(slider);slider.value=String(g==='input'?90:(g==='front'?c.motion.front:c.motion.rear.sides[g]).maxDegrees);slider.oninput();assert(hash(animated)!==before&&hash(scene)===neutralHash);before=hash(animated);}
 q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 gearExports.push({id:c.id,parts:c.parts,ratio:c.ratio,faceOverlap:c.minimumAxialFaceOverlapStuds,phase:c.phase,sweptClearanceStuds:c.sweptClearanceStuds,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.gearStudy.schema,'technic-gear-transmission-integration-v1');assert(!legacy.gearStudy.physicalFitCertified);assert.equal(legacy.gearNineView?.candidates.length??0,gearExports.length);assert((legacy.gearNineView?.candidates||[]).every(c=>c.views.length===9));for(const c of legacy.gearStudy.candidates.filter(c=>c.status==='withheld'))assert.equal(c.installedGears,0);}
for(const [i,c] of (legacy.rearDriveStudy?.candidates||[]).filter(c=>c.installedRearPinions===1).entries()){
 q('car-shape-choice').value='rear-drive:'+c.id;q('car-shape-choice').onchange();assert(!q('car-frame-save').disabled);q('car-frame-save').onclick();
 assert.equal(output.schema,'technic-rear-drive-study-v1');assert(output.validation.ok&&output.validation.components.length===1);assert.equal(output.mounts.length,4);assert.equal(output.bom.reduce((n,p)=>n+p.quantity,0),c.parts);assert.equal(output.placements.filter(p=>p.id==='rear-pinion'&&p.part==='32270').length,1);assert.equal(c.pinionKeyedContacts.length,3);assert.equal(c.differential.stationTrials,12);assert(!c.differential.installedDifferential&&!c.differential.installedHalfShafts&&!c.driveToWheelsVerified&&!output.physicalFitCertified&&c.targetEvidence==='sampled-envelope');assert(!output.bom.some(p=>['65414','65413','6589','61903'].includes(p.id)));
 const neutralHash=hash(output.placements),bomHash=hash(output.bom),find=e=>[...(e?.type==='range'&&e.oninput?[e]:[]),...(e?.children||[]).flatMap(find)],sliders=find(q('car-photo-review')),at=steeringExports.length+reinforcedExports.length+suspensionExports.length*2+combinedExports.length*3+shockExports.length*2+sprungExports.length*2+sprungSteeringExports.length*3+drivelineExports.length*3+gearExports.length*4+i*4;
 let before=neutralHash;for(const [j,g] of ['front','left','right','input'].entries()){const slider=sliders[at+j];assert(slider);slider.value=String(g==='input'?90:(g==='front'?c.motion.front:c.motion.rear.sides[g]).maxDegrees);slider.oninput();assert(hash(animated)!==before&&hash(scene)===neutralHash);before=hash(animated);}
 assert.deepEqual(animated.find(p=>p.id==='rear-pinion').along,animated.find(p=>p.id==='drive-shaft').along);
 q('car-frame-save').onclick();assert.equal(hash(output.placements),neutralHash);assert.equal(hash(output.bom),bomHash);
 rearDriveExports.push({id:c.id,parts:c.parts,pinion:c.pinionCentre,minimumSweptClearanceStuds:c.minimumSweptClearanceStuds,stations:c.differential.stationTrials,clearFootprints:c.differential.clearFootprints,placementsHash:neutralHash,bomHash});
}
if(!baseline){assert.equal(legacy.rearDriveStudy.schema,'technic-rear-drive-integration-v1');assert(!legacy.rearDriveStudy.physicalFitCertified);assert.equal(legacy.rearDriveNineView?.candidates.length??0,rearDriveExports.length);assert((legacy.rearDriveNineView?.candidates||[]).every(c=>c.views.length===9));for(const c of legacy.rearDriveStudy.candidates.filter(c=>c.status==='withheld'))assert.equal(c.installedRearPinions,0);}
q('car-shape-choice').value='parts';q('car-shape-choice').onchange();q('car-photo-save').onclick();
assert.equal(hash(output.placements),hash(legacy.placements));assert.equal(hash(output.bom),hash(legacy.bom));
console.log(JSON.stringify({mode,parts:output.placements.length,placementsHash:hash(output.placements),bomHash:hash(output.bom),nominalIssues:output.validation.issues.length,connectedGroups:output.validation.components.length,sideIoU:output.finalShapeReview.side.intersectionOverUnionPercent,overheadIoU:output.finalShapeReview.top.intersectionOverUnionPercent,target:r??null,shapeStudy:output.shapeStudy??null,packageStudy:output.packageStudy??null,partStudy:output.partStudy??null,wholeBodyStudy:output.wholeBodyStudy??null,bodyExports,optimisedExports,mechanicalExports,steeringExports,reinforcedExports,suspensionExports,combinedExports,shockExports,sprungExports,sprungSteeringExports,drivelineExports,gearExports,rearDriveExports,rearDriveStudy:output.rearDriveStudy??null,rearDriveNineView:output.rearDriveNineView??null,gearStudy:output.gearStudy??null,gearNineView:output.gearNineView??null,drivelineStudy:output.drivelineStudy??null,drivelineNineView:output.drivelineNineView??null,sprungSteeringStudy:output.sprungSteeringStudy??null,sprungSteeringNineView:output.sprungSteeringNineView??null,sprungStudy:output.sprungStudy??null,sprungNineView:output.sprungNineView??null,combinedStudy:output.combinedStudy??null,combinedNineView:output.combinedNineView??null,shockStudy:output.shockStudy??null,shockNineView:output.shockNineView??null,suspensionStudy:output.suspensionStudy??null,suspensionNineView:output.suspensionNineView??null,reinforcedStudy:output.reinforcedStudy??null,reinforcedNineView:output.reinforcedNineView??null,steeringStudy:output.steeringStudy??null,steeringNineView:output.steeringNineView??null,mechanicalStudy:output.mechanicalStudy??null,mechanicalNineView:output.mechanicalNineView??null,optimisationStudy:output.optimisationStudy??null,nineViewEvaluation:output.nineViewEvaluation??null,seconds:Math.round((Date.now()-start)/100)/10},null,2));

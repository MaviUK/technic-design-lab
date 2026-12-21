const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),Physical=require('./gearbox-measurement-evidence'),A=require('./axial-physical-calibration'),Gear=require('./gear-physical-calibration'),T=require('./gear-profile'),P=require('./parts');
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.disabled=false;this.classList={toggle(){}};}
 set textContent(t){this._text=String(t);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}
 append(...x){this.children.push(...x);}
 replaceChildren(...x){this._text='';this.children=x;}
 click(){return this.onclick?.();}
 remove(){}
}
const nodes=Object.fromEntries(['prototype-pack','dashboard','bearing-entry','selected','editor','cad','axial-cad','export','status','results','import','template','clear-measurements'].map(id=>['#gearbox-verification-'+id,new E()]));
const q=id=>nodes[id],get=id=>q('#gearbox-verification-'+id),copies=[];
const options={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const a=S.generate(options).proposals[0],b=S.generate({...options,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16}).proposals[0];
let halfMode='complete',localRequests=0;
let current=a,snapshot={kind:'custom',result:{placements:b.placements}},requestMode='fail',deferred=[];
function prism(poly){
 const faces=[],tri=(a,b,c)=>faces.push(...a,...b,...c,0,0,0);
 for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i].map(v=>v*20),[X,Y]=poly[(i+1)%poly.length].map(v=>v*20);
   tri([x,y,-10],[X,Y,-10],[X,Y,10]);tri([x,y,-10],[X,Y,10],[x,y,10]);
 }
 const size=[0,1].map(k=>(Math.max(...poly.map(p=>p[k]))-Math.min(...poly.map(p=>p[k])))*20);
 return {faces:new Float32Array(faces),center:[0,0,0],size:[...size,20]};
}
function axialFixture(id){
 const sizes={'10928':[24.86,24.86,20],'3648b':[64.78,64.78,19.25],'3713':[18,18,20],'3708':[239,12,12]};
 if(!sizes[id])return require('./cad-frame-fixture.cjs').stationaryFixture(id);
 const [x,y,z]=sizes[id].map(v=>v/2),v=[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],faces=[];
 for(const [a,b,c,d] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const t of [[a,b,c],[a,c,d]])faces.push(...t.flatMap(i=>v[i]),0,0,0);
 return {faces:new Float32Array(faces)};
}
const root={TechnicGearboxPrototypePack:require('./gearbox-prototype-pack'),TechnicPrototypePrintDiagrams:require('./prototype-print-diagrams'),TechnicGearboxValidationRegister:require('./gearbox-validation-register'),TechnicBearingPhysicalCalibration:require('./bearing-physical-calibration'),TechnicGearboxVerification:V,TechnicGearboxMeasurementEvidence:Physical,TechnicMechanismSelection:{current:()=>current},TechnicEditor:{snapshot:()=>snapshot},LDrawPreview:{
 parse:require('./ldraw-preview').parse,
 get(id){if(requestMode==='fail')return Promise.reject(Error('unavailable'));
   if(requestMode==='defer')return new Promise(resolve=>deferred.push([id,resolve]));
   if(requestMode==='axial')return Promise.resolve(axialFixture(id));
   if(requestMode==='bearing')return Promise.resolve(id==='3708'?require('./cad-frame-fixture.cjs').crossAxleFixture():axialFixture(id));
   return Promise.resolve(prism(T.polygon(P.byId[id])));
 }
}};
const ctx={window:root,fetch:async url=>{
 assert.equal(url,'cad-axial-half-bushes.json');localRequests++;
 const bundle=require('./cad-axial-half-bushes.json');
 return {ok:halfMode!=='failed',json:async()=>halfMode==='partial'?{'32123a':bundle['32123a']}:bundle};
},document:{querySelector:q,createElement:tag=>new E(tag),body:{append(){}}},
 Blob:class {constructor(chunks){this.data=chunks.join('');}},URL:{createObjectURL(blob){copies.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}};
vm.runInNewContext(fs.readFileSync('bearing-physical-calibration-ui.js','utf8'),ctx);
vm.runInNewContext(fs.readFileSync('gearbox-validation-dashboard-ui.js','utf8'),ctx);
vm.runInNewContext(fs.readFileSync('gearbox-prototype-pack-ui.js','utf8'),ctx);
vm.runInNewContext(fs.readFileSync('gearbox-verification-ui.js','utf8'),ctx);
(async()=>{
 assert(get('export').disabled&&get('cad').disabled&&get('axial-cad').disabled);
 get('selected').click();assert(get('results').textContent.includes('9:1 gearbox · 30 pieces'));
 assert(get('results').textContent.includes('35 / 98 overlap samples'));
 assert(get('results').textContent.includes('Not tested'));assert(!get('cad').disabled);
 // Editing or changing selection cannot silently substitute the captured model.
 current=b;get('export').click();assert.equal(copies.at(-1).ratio,9);assert.equal(copies.at(-1).cad.requested,false);
 await get('cad').click();assert(get('results').textContent.includes('Requested CAD bundles could not be loaded'));
 get('export').click();assert(copies.at(-1).cad.requested);assert.equal(copies.at(-1).ratio,9);
 requestMode='success';await get('cad').click();assert(get('results').textContent.includes('resolution disagreements'));
 get('export').click();assert(copies.at(-1).evidence.cadSections);assert.equal(copies.at(-1).ratio,9);
 assert(!copies.at(-1).physicalFitCertified);
 requestMode='axial';halfMode='partial';await get('axial-cad').click();
 assert(get('results').textContent.includes('105 unchecked'));assert(get('results').textContent.includes('4265c'));assert(get('results').textContent.includes('32123b'));
 assert(get('results').textContent.includes('Complete CAD pair and axle-host extent coverage is required'));
 halfMode='complete';await get('axial-cad').click();
 assert(get('results').textContent.includes('171 non-intended CAD envelope pairs checked; 0 unchecked'));
 assert(get('results').textContent.includes('LDraw 32123a'));assert(get('results').textContent.includes('LDraw 32123b'));
 assert(get('results').textContent.includes('Gear-to-spacer contact and clearance study'));
 assert(get('results').textContent.includes('4 of 8 adjacent gear flanks'));
 assert(get('results').textContent.includes('5/14 pass nominal stack'));
 assert(get('results').textContent.includes('no simultaneous interior range'));
 assert.equal(localRequests,2);
 assert(get('results').textContent.includes('194 non-mating moving/frame pairs checked, 0 unchecked'));
 assert(get('results').textContent.includes('Intended free-rotation axle / bearing mates'));
 get('export').click();assert(copies.at(-1).evidence.cadSections);assert(copies.at(-1).evidence.cadAxialEnvelopes);
 assert.equal(copies.at(-1).axialCad.requested,true);assert.equal(copies.at(-1).evidence.cadFrame.counts.intendedBearingChecked,6);assert.equal(copies.at(-1).evidence.cadSpacerStudy.possibleTravelStopContacts,4);
 assert(get('results').textContent.includes('Axle section not validated as a cross-shaped profile'));
 requestMode='bearing';await get('axial-cad').click();
 assert(get('results').textContent.includes('Bearing rotation phases and circular sensitivity'));
 assert(get('results').textContent.includes('of 720 sampled phases with negative radial gap'));
 assert(get('results').textContent.includes('Circular sensitivity minimum'));
 get('export').click();assert.equal(copies.at(-1).evidence.cadBearingRotation.counts.checked,6);
 assert(copies.at(-1).evidence.cadBearingRotation.pairs.every(p=>p.fineMinimumGapByPhaseStuds.length===720));
 requestMode='defer';const pending=get('cad').click();assert(get('export').disabled);
 get('editor').click();assert(get('results').textContent.includes('4:1 gearbox'));assert(!get('export').disabled);
 for(const [id,resolve] of deferred)resolve(prism(T.polygon(P.byId[id])));
 await pending;assert(get('results').textContent.includes('4:1 gearbox'));assert(!get('results').textContent.includes('resolution disagreements'));
 get('export').click();assert.equal(copies.at(-1).ratio,4);assert.equal(copies.at(-1).cad.requested,false);
 current=null;get('selected').click();assert(get('export').disabled&&get('cad').disabled);assert.equal(get('results').textContent,'');
 snapshot={kind:'custom',result:{placements:b.placements.slice(1)}};get('editor').click();assert(get('status').textContent.includes('Cannot create'));assert(get('export').disabled);
 current=a;get('selected').click();
 assert(!get('template').disabled&&!get('import').disabled);
 get('template').click();const blank=copies.at(-1);assert.equal(blank.schema,A.schema);assert.equal(blank.evidence.comparedMetrics,0);
 const testData=A.blank(a.placements);
 testData.rigLabel='Synthetic fixture only';testData.rig.matchesDesign=true;testData.rig.unpowered=true;
 testData.travelGauge={description:'test gauge',resolutionMm:.01,zeroChecked:true};testData.rig.shaftEndPlayMm['input-axle']=[2,2,2];
 testData.rig.rotation='binding-observed';
 const testReport=A.report(testData),file=payload=>({size:1000,text:async()=>JSON.stringify(payload)});
 get('import').files=[file(testReport)];await get('import').onchange();
 assert(get('results').textContent.includes('Exact axial snapshot matched'));
 assert(get('results').textContent.includes('input-axle end play'));
 assert(get('results').textContent.includes('binding reported'));
 get('export').click();assert.equal(copies.at(-1).physicalVerification,'not-independently-verified');
 assert(!copies.at(-1).physicalFitCertified);
 get('import').files=[file(A.report(A.blank(b.placements)))];await get('import').onchange();
 assert(get('status').textContent.includes('does not match'));assert(get('results').textContent.includes('binding reported'));
 const g=Gear.blank();g.gears['10928'].specimen='Synthetic specimen';g.gears['10928'].readings.tipDiameter=[9,9,9];
 get('import').files=[file({...Gear.createReport(g),gearboxReference:Physical.reference(a.placements)})];await get('import').onchange();
 assert(get('results').textContent.includes('Gear worksheet digital reference matched'));
 requestMode='success';await get('cad').click();
 get('export').click();assert(copies.at(-1).evidence.physicalMeasurements.axial);assert(copies.at(-1).evidence.physicalMeasurements.gear);assert(copies.at(-1).evidence.cadSections);
 const B=require('./bearing-physical-calibration'),bdata=B.blank(a.placements),bkey=Object.keys(bdata.pairs)[0];
 bdata.pairs[bkey].axleWidthMm=[4.79,null,null];bdata.pairs[bkey].rotation='binding-observed';
 get('import').files=[file(B.report(bdata))];await get('import').onchange();
 assert(get('results').textContent.includes('Exact bearing snapshot matched: 1/54 readings'));
 assert(get('results').textContent.includes('Binding reported during loose pair hand rotation'));
 get('export').click();assert.equal(copies.at(-1).evidence.physicalMeasurements.bearing.evidence.readings,1);
 assert(copies.at(-1).evidence.physicalMeasurements.axial);assert(copies.at(-1).evidence.physicalMeasurements.gear);
 assert(get('bearing-entry').textContent.includes('Attached entries loaded'));
 const search=(n,fn)=>fn(n)?n:n.children.map(c=>search(c,fn)).find(Boolean);
 const fieldset=search(get('bearing-entry'),n=>n.tagName==='fieldset');fieldset.oninput();const before=copies.length;get('export').click();assert.equal(copies.length,before);assert(get('status').textContent.includes('unattached edits'));
 search(get('bearing-entry'),n=>n.tagName==='button'&&n.textContent==='Calculate and attach readings').click();
 get('export').click();assert.equal(copies.length,before+1);
 get('clear-measurements').click();get('export').click();assert.equal(copies.at(-1).physicalVerification,'not-tested');assert.equal(copies.at(-1).evidence.physicalMeasurements.bearing,null);assert(copies.at(-1).evidence.cadSections);
 // An in-flight import cannot attach to a newly captured gearbox.
 let finish;get('import').files=[{size:100,text:()=>new Promise(resolve=>finish=resolve)}];
 const stale=get('import').onchange();assert(get('export').disabled);current=b;get('selected').click();finish(JSON.stringify(testReport));await stale;
 get('export').click();assert.equal(copies.at(-1).ratio,4);assert.equal(copies.at(-1).evidence.physicalMeasurements.axial,null);
 current=a;get('selected').click();requestMode='defer';deferred=[];
 const axialPending=get('axial-cad').click();assert(get('export').disabled&&get('cad').disabled);
 current=b;get('selected').click();for(const [id,resolve] of deferred)resolve(axialFixture(id));await axialPending;
 get('export').click();assert.equal(copies.at(-1).ratio,4);assert.equal(copies.at(-1).axialCad.requested,false);
 assert(get('dashboard').textContent.includes('Validation dashboard'));
 const findDashboard=(n,fn)=>fn(n)?n:n.children.map(c=>findDashboard(c,fn)).find(Boolean);
 const dashboardButton=t=>findDashboard(get('dashboard'),n=>n.tagName==='button'&&n.textContent===t);
 dashboardButton('Track / update current review').click();assert(get('dashboard').textContent.includes('current design'));
 current=a;get('selected').click();dashboardButton('Track / update current review').click();
 dashboardButton('Download design register').click();assert.equal(copies.at(-1).entries.length,2);
 dashboardButton('Open raw review').click();assert(get('results').textContent.includes('4:1 gearbox'));
 get('export').click();assert.equal(copies.at(-1).ratio,4);assert(!copies.at(-1).cad.requested);
 assert(copies.at(-1).validationPlan);assert(!copies.at(-1).validationPlan.physicalFitCertified);
 const packButton=t=>findDashboard(get('prototype-pack'),n=>n.tagName==='button'&&n.textContent===t);
 packButton('Prepare prototype test pack').click();assert(get('prototype-pack').textContent.includes('30 nominal steps'));
 packButton('Download complete JSON pack').click();assert.equal(copies.at(-1).reference.ratio,4);assert.equal(copies.at(-1).sequence.steps.length,30);
 current=a;get('selected').click();assert(!packButton('Download complete JSON pack'));packButton('Prepare prototype test pack').click();
 packButton('Download complete JSON pack').click();assert.equal(copies.at(-1).reference.ratio,9);
 console.log('PASS v0.54 verification UI integration: exact tracked raw review pack and capture invalidation.');
 console.log('PASS v0.53 verification UI integration: track two captured reviews, reopen exact raw geometry, export validation queue.');
 console.log('PASS v0.51 bearing section UI: invalid geometry marked unchecked, cross-shaped fixture phase evidence, sensitivity detail and JSON export.');
 console.log('PASS v0.49 contact and reserve details, complete/partial study handling, JSON export and previous evidence preservation.');
 console.log('PASS v0.48 axial CAD UI: both official half-bush variants, partial and full coverage, independent CAD phases, export, stale request excluded.');
 console.log('PASS v0.46 UI: blank bound template, real-entry attachment from JSON, specific discrepancies, rejected mismatch, CAD retention, clear and stale import exclusion.');
 console.log('PASS unified report UI: capture, independent snapshots, export, failed/successful CAD, stale async request suppression, invalid input clearing, no physical approval.');
})().catch(e=>{console.error(e);process.exitCode=1;});

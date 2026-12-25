const assert=require('node:assert/strict'),G=require('./car-cabin-glazing'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),Skin=require('./car-exterior-skin');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'});
// Independent supported rail coupon. It is not a real car or a trace of
// a user's photo. The wide envelope and high side-window cue exercise
// both a nominal support path and actual visible dark appearance.
const placements=[raw('rail-a','32525',[3,9.5,2]),raw('rail-b','32525',[3,9.5,-2])];
for(const x of [3,13]){placements.push(raw('cross-'+x,'32316',[x,8.5,-2],Y,Z));for(const z of [-2,2])placements.push(raw('pin-'+x+'-'+z,'2780',[x,9,z]));}
const fixture={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:10,heightStuds:11,lengthStuds:18,railWidthStuds:7,axlesStuds:[1,17]},source:{frontEnd:'left'},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[1,1,-5],[1,1,5],[17,1,-5],[17,1,5]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},target:{stations:Array.from({length:19},(_,x)=>({x,top:11,bottom:0,planWidth:10})),colourPreviewOnly:[180,40,30]},placements,cabinBodywork:{plan:{regions:[{role:'windscreen',foot:[3,7],crest:[6,10.8]},{role:'rear-window',foot:[15,7],crest:[12,10.8]}]}}};
const cues={features:[{role:'side-window',view:'side',box:{left:.28,top:.04,width:.44,height:.28}}]};
assert(C.validateAssembly(placements).ok);
const snapshot=JSON.stringify(fixture),out=G.refine(fixture,cues,{maxGroups:2}),r=out.cabinGlazing;
assert.equal(JSON.stringify(fixture),snapshot);assert.equal(r.status,'opaque-window-preview',JSON.stringify(r));assert(r.addedParts>0);assert.equal(r.physicalFitCertified,false);assert(r.trials<=72);
assert.deepEqual(out.placements.slice(0,placements.length),placements);assert(C.validateAssembly(out.placements).ok);assert(Mount.screenCladding(fixture,out.placements.slice(placements.length)).ok);assert.equal(out.placements.length,out.bom.reduce((n,p)=>n+p.quantity,0));
assert.deepEqual(G.review(out,cues),r.after);assert(r.after.every((v,i)=>v.matchedSamples>r.before[i].matchedSamples&&v.precisionPercent>=66.66));assert.equal(r.after[0].matchedSamples,r.after[1].matchedSamples);
assert(Shape.review(out).meanOverlapPercent>=Shape.review(fixture).meanOverlapPercent);assert(Skin.review(out).every((v,i)=>v.cladSamples>=Skin.review(fixture)[i].cladSamples));
for(const g of r.groups)for(const id of g.partIds){const p=out.placements.find(p=>p.id===id),q=C.place(p);assert.equal(p.colour_key,'unspecified');assert.equal(out.validation.mates.filter(m=>q.def.kind==='pin'?m.shaft===id&&m.type==='pin-joint':m.host===id&&m.type===(q.def.kind==='plate'?'stud-clutch':'pin-joint')).length,2);}
const cap=G.refine(fixture,cues,{maxParts:placements.length});assert.deepEqual(cap.placements,placements);assert.equal(cap.cabinGlazing.addedParts,0);
const no=G.refine(fixture,{features:[]});assert.equal(no.cabinGlazing.status,'withheld');assert.deepEqual(no.placements,placements);
assert.equal(G.refine(fixture,{features:[{role:'side-window',view:'side',box:{left:-1,top:0,width:.5,height:.5}}]}).cabinGlazing.status,'withheld');
assert.throws(()=>G.refine(fixture,cues,{maxParts:M.MAX+1}),/budget/);
assert.deepEqual(G.refine(fixture,cues,{maxGroups:2}),out);
console.log('PASS side window proxies, mirrored coverage and precision, real nominal connections, immutable input, silhouette/body coverage protection, budgets and missing cue fallback.');
// A separately constructed coupon with two pinned carrier bricks and
// mirrored side plates. Extensions must use their real free studs, and
// the second additional layer must sit on the first, not a guessed offset.
const negX=[-1,0,0],support=[raw('mounted-a','32000',[8,8.5,2],Y,negX),raw('mounted-b','32000',[7,8.5,-2],Y,X),raw('plate-a','3021',[9,8.5,2.9],Y,negX),raw('plate-b','3021',[7,8.5,-2.9],Y,X)];
for(const x of [7,8])for(const z of [-2,2])support.push(raw('m'+x+'-'+z,'2780',[x,9,z]));
const relay={...fixture,placements:placements.concat(support),featureBodywork:{appearance:{'plate-a':'side-window','plate-b':'side-window'}}};
const relayCues={features:[{role:'side-window',view:'side',box:{left:.25,top:.1,width:.33,height:.2}}]};
assert(C.validateAssembly(relay.placements).ok);
const beforeRelay=JSON.stringify(relay),extended=G.refine(relay,relayCues,{maxGroups:3}),er=extended.cabinGlazing;
assert.equal(JSON.stringify(relay),beforeRelay);
assert.deepEqual(extended.placements.slice(0,relay.placements.length),relay.placements);
assert.equal(er.groups.length,3);assert.equal(er.addedParts,6);assert(C.validateAssembly(extended.placements).ok);assert(Mount.screenCladding(relay,extended.placements.slice(relay.placements.length)).ok);
assert(er.groups.every(g=>g.mode==='mirrored-stud-window-extension'));
assert(er.after.every((x,i)=>x.matchedSamples>er.before[i].matchedSamples&&x.overlapPercent>er.before[i].overlapPercent));
assert.equal(Math.max(...Object.values(er.extensionDepths)),2);
for(const g of er.groups)for(const [id,expected] of Object.entries(g.studContacts)){
 const actual=extended.validation.mates.filter(m=>m.host===id&&m.type==='stud-clutch').map(m=>m.stud);
 assert(expected.length>=2);assert.deepEqual(actual.sort(),expected.slice().sort());
 assert.equal(g.extensionDepths[id],1+Math.max(...expected.map(stud=>er.extensionDepths[stud.split(':stud:')[0]]||0)));
}
assert.equal(G.refine(relay,relayCues,{maxGroups:3,maxParts:relay.placements.length+1}).cabinGlazing.addedParts,0);
assert.deepEqual(G.refine(relay,relayCues,{maxGroups:3}),extended);
assert.deepEqual(G.review(extended,relayCues),er.after);
assert(Shape.review(extended).side.intersectionOverUnionPercent>=Shape.review(relay).side.intersectionOverUnionPercent);
assert(Shape.review(extended).top.intersectionOverUnionPercent>=Shape.review(relay).top.intersectionOverUnionPercent);
console.log('PASS mirrored exact free-stud window extensions, bounded layering, matched coverage improvement and new-only part budget.');
// Independent comparator coupon. Both layouts share the same baseline
// mount and target; the alternate above uses supported extension plates.
const Roof=require('./car-roof-skin'),Surround=require('./car-window-surround');
const plan={plan:{distinctCabin:true,bands:[{role:'cabin',start:5,end:13}],windscreen:{halfWidthStuds:3}}};
const fixed={...fixture,upperBodywork:plan,bom:M.bom(fixture.placements)};
const original={...relay,featureBodywork:{appearance:{}},upperBodywork:plan,bom:M.bom(relay.placements)};
const alternate={...extended,upperBodywork:plan};
const audit=G.compare(fixed,original,alternate,relayCues,{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics});
assert(audit.eligible,audit.reason);assert.equal(audit.physicalFitCertified,false);
assert(!G.compare(fixed,alternate,original,relayCues,{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics}).eligible);
assert(!G.compare(fixed,original,{...alternate,bom:[]},relayCues,{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics}).eligible);
assert(!G.compare(fixed,original,{...alternate,placements:alternate.placements.slice(1)},relayCues,{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics}).eligible);
assert(!G.compare(fixed,original,{...alternate,target:{...alternate.target,changed:true}},relayCues,{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics}).eligible);
assert(!G.compare(fixed,original,alternate,relayCues,{roofReview:l=>({...Roof.roofReview(l),meanGapStuds:l===alternate?99:0}),edgeReview:Surround.edgeMetrics}).eligible);
let attempts=0;
const skipped=G.selectAlternative(fixed,original,relayCues,()=>{attempts++;return alternate;},{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics});
assert.equal(attempts,0);assert.equal(skipped.cabinAlternative.status,'not-needed');
// Actual nominal horizontal panels attached by two pins each. Narrow
// cabin depth means they obscure a window band despite being deck pieces.
const blockedParts=placements.slice();
for(const sign of [-1,1]){
 const id='deck-'+sign;blockedParts.push(raw(id,'15458',[8,10.5,sign*3],Y,X));
 for(const x of [4,12])blockedParts.push(raw(id+'-pin-'+x,'2780',[x,10,sign*2]));
}
assert(C.validateAssembly(blockedParts).ok);
const blocked={...fixed,placements:blockedParts,bom:M.bom(blockedParts),shellBodywork:{panels:[{id:'deck--1',orientation:'deck'},{id:'deck-1',orientation:'deck'}]}};
const narrowCue={features:[{role:'side-window',view:'side',box:{left:.28,top:.02,width:.44,height:.13}}]};
assert(G.obstruction(blocked,narrowCue).every(x=>x.blockedPercent>=20&&x.coveragePercent===0));
const withheld=G.selectAlternative(fixed,blocked,narrowCue,()=>{attempts++;return {...alternate,placements:[]};},{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics});
assert.equal(attempts,1);assert.equal(withheld.cabinAlternative.status,'withheld');assert.deepEqual(withheld.placements,blocked.placements);
const failed=G.selectAlternative(fixed,blocked,narrowCue,()=>{throw Error('test failure');},{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics});assert.equal(failed.cabinAlternative.status,'withheld');assert.deepEqual(failed.placements,blocked.placements);
console.log('PASS bounded cabin alternative trigger, whole-model validation, unchanged source/mount, accepted improvement, rejected regression and fail-closed original fallback.');
// Border proximity is a strict independent final-design check.
const trade=G.compare(fixed,original,alternate,relayCues,{roofReview:Roof.roofReview,edgeReview:l=>[{role:'rear-window',samples:16,meanGapStuds:l===alternate?1.3:1,nearPercent:l===alternate?40:50}]});
assert(!trade.eligible);assert.equal(trade.reason,'Window-border proximity regressed.');assert.deepEqual(trade.borderTradeoffs,['rear-window']);
assert(!G.compare(fixed,original,alternate,relayCues,{roofReview:Roof.roofReview,edgeReview:l=>[{role:'rear-window',samples:l===alternate?17:16,meanGapStuds:1,nearPercent:50}]}).eligible);

assert(!G.compare(fixed,original,alternate,relayCues,{roofReview:Roof.roofReview}).eligible);
// Individually owned obstruction rays must select only one dominant
// mirrored deck pair; a broad fallback remains bounded to one local attempt.
const grouped={...blocked,shellBodywork:{panels:blocked.shellBodywork.panels.map(p=>({...p,group:4,pins:[p.id+'-pin-4',p.id+'-pin-12']}))}};
const diagnosis=G.localObstruction(grouped,narrowCue);assert.equal(diagnosis?.group,4);assert(diagnosis.blockedSamples.every(n=>n/diagnosis.samples>=.20));
assert.equal(G.localObstruction({...grouped,shellBodywork:{panels:grouped.shellBodywork.panels.map((p,i)=>({...p,group:i}))}},narrowCue),null);
assert.equal(G.localObstruction(grouped,{features:[]}),null);
let localCalls=0;const retry=G.selectAlternative(fixed,grouped,narrowCue,()=>null,{roofReview:Roof.roofReview,edgeReview:Surround.edgeMetrics,makeLocalAlternative:d=>{localCalls++;assert.deepEqual(d,diagnosis);return null;}});
assert.equal(localCalls,1);assert.equal(retry.cabinAlternative.attempts,2);assert.equal(retry.cabinAlternative.status,'withheld');assert.deepEqual(retry.placements,grouped.placements);
// Independent horizontal-bore coupon, with connected parallel rails and
// no invented studs. The direct half-pin mode competes against older modes.
const hrails=Array.from({length:5},(_,i)=>raw('hrail-'+i,'32525',[3,9.5,i-2],Z,X));
for(let i=0;i<4;i++)hrails.push(raw('hjoin-'+i,'2780',[4+i,9.5,i-1.5],Z,Y));
const horizontal={...fixture,placements:hrails,upperBodywork:{plan:{...plan.plan,windscreen:{halfWidthStuds:2.5}}}},hstate=JSON.stringify(horizontal);
assert(C.validateAssembly(hrails).ok);
const direct=G.refine(horizontal,cues,{halfPinWindows:true,maxGroups:2}),dr=direct.cabinGlazing;
console.log('Direct glazing coupon',dr.groups.map(g=>g.mode),dr.after);
assert(dr.groups.some(g=>g.mode==='mirrored-halfpin-window-plates'));assert.equal(JSON.stringify(horizontal),hstate);assert.deepEqual(direct.placements.slice(0,hrails.length),hrails);
assert(C.validateAssembly(direct.placements).ok);assert.equal(direct.bom.reduce((n,p)=>n+p.quantity,0),direct.placements.length);
for(const g of dr.groups.filter(g=>g.mode==='mirrored-halfpin-window-plates')){
 for(const [id,port] of Object.entries(g.pinPorts))assert.equal(direct.validation.mates.filter(m=>m.shaft===id&&m.type==='stud-pin-joint'&&m.host+':'+m.port===port).length,1);
 for(const [id,studs] of Object.entries(g.studContacts))assert.deepEqual(direct.validation.mates.filter(m=>m.host===id&&m.type==='stud-clutch').map(m=>m.stud).sort(),studs.slice().sort());
}
assert.deepEqual(G.refine(horizontal,cues,{halfPinWindows:true,maxGroups:2}),direct);
assert.equal(G.refine(horizontal,cues,{halfPinWindows:true,maxParts:hrails.length}).cabinGlazing.addedParts,0);
console.log('PASS dominant paired local obstruction, bounded fallback, supported half-pin glazing with exact mirrored port and socket identities.');
// Replay the same original fixed geometry and both groups. The second
// independent group must keep its exact pins; a dependent group cannot be
// silently disconnected or omitted to make a candidate work.
const Shell=require('./car-shell-bodywork');
function shellFixture(dependent){
 const newParts=blockedParts.slice(),panels=grouped.shellBodywork.panels.map(p=>({...p,group:4,part:'15458'}));
 for(const sign of [-1,1]){
   const id='other-'+sign,xs=dependent?[4,12]:[6,10],pos=dependent?[8,11.5,sign*5]:[8,8.5,sign*3],pinY=dependent?11:9,pinZ=sign*(dependent?4:2);
   newParts.push(raw(id,dependent?'15458':'71709',pos,Y,X));for(const x of xs)newParts.push(raw(id+'-pin-'+x,'2780',[x,pinY,pinZ],Y,X));
   panels.push({id,part:dependent?'15458':'71709',group:5,orientation:'deck',pins:xs.map(x=>id+'-pin-'+x)});
 }
 const partIds=panels.flatMap(p=>[p.id,...p.pins]);
 assert(C.validateAssembly(newParts).ok);
 return {...fixed,placements:newParts,bom:M.bom(newParts),shellBodywork:{panels,partIds,appearance:Object.fromEntries(partIds.map(id=>[id,id.includes('-pin-')?'pin':'body']))}};
}
const source=shellFixture(false),sourceSnapshot=JSON.stringify(source),replayed=Shell.replayWithoutGroup(fixed,source,4);
assert.equal(JSON.stringify(source),sourceSnapshot);assert(replayed.validation.ok);assert.equal(replayed.shellBodywork.localReplay.retainedGroups,1);assert.equal(replayed.placements.length,fixed.placements.length+6);
assert.deepEqual(replayed.placements,source.placements.filter(p=>!grouped.shellBodywork.panels.some(g=>g.id===p.id||g.pins.includes(p.id))));assert.equal(replayed.bom.reduce((n,p)=>n+p.quantity,0),replayed.placements.length);
assert.throws(()=>Shell.replayWithoutGroup(fixed,shellFixture(true),4),/depends|lost/);
assert.throws(()=>Shell.replayWithoutGroup(fixed,source,99),/mirrored/);
console.log('PASS exact pre-detail replay, independent group retention and dependent-group fail-closed handling.');

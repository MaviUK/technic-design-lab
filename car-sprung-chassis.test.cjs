const assert=require('node:assert/strict'),C=require('./connections'),M=require('./editor-model'),P=require('./parts'),ME=require('./car-mechanical-integration'),A=require('./car-suspension-integration'),S=require('./car-sprung-chassis'),Sh=require('./car-shock-integration'),R=require('./car-suspension-motion'),fixture=require('./car-mechanical-fixture.cjs');
const part=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'}),near=(a,b)=>Math.abs(a-b)<1e-6;
assert.equal(P.byId['6632'].source,'https://library.ldraw.org/parts/11881');
const lever=C.place(part('lever','6632',[0,0,.25],[0,0,1]));assert.deepEqual(lever.ports.map(p=>[p.type,p.depth]),[['cross',.5],['round',.5],['cross',.5]]);assert.equal(lever.cells.filter(c=>c.radial).length,2);
// Original rear-only engineering fixture: two frames, connected cross
// beams, actual wheels. No private photo, set design or vehicle geometry.
let raw=[],mounts=[];
for(const sign of [-1,1]){const id='fixture-'+sign,frame='frame-'+sign;raw.push(part(frame,'64179',[12.5,5,sign*3]));let s=ME.makeWheelStack({id,station:1,sign,frameId:frame,x:12.5,y:5,outer:5,inner:1,bearings:2},P.byId['44772'],P.byId['2997'],9);raw.push(...s.parts);mounts.push({...s.mount,role:'rear',offsetFromReferenceStuds:[0,0,0]});}
for(const x of [9.5,15.5]){raw.push(part('fixture-cross-'+x,'32525',[x,4,-5],[0,1,0],[0,0,1]));for(const z of [-5,-1,1,5])raw.push(part('fixture-pin-'+x+'-'+z,'2780',[x,4.5,z]));}
assert(C.validateAssembly(raw).ok);
const c={id:'fixture',pkg:{id:'fixture',enginePosition:'front',zones:[]},config:{width:11,axles:[3.5,12.5],y:5,z:9,kind:'stacked',bridgeSign:0},mountedPlacements:raw,summary:{packageId:'fixture',mounts,reallocatedBays:[],consumedBays:[]}},target={dimensions:{lengthStuds:24,widthStuds:24,heightStuds:16}},input={study:{target},candidates:[c]},before=JSON.stringify(input);
const study=S.generate(input),sprung=study.candidates[0],s=sprung.summary;assert.equal(s.status,'nominal-replanned-sprung-chassis');assert.equal(s.installedShocks,2);assert.equal(s.rockers.length,2);assert.equal(s.retainedBodyModules,0);assert(!s.physicalFitCertified);assert.equal(s.rearDriveBay,'reserved-for-spring-topology');assert.equal(JSON.stringify(input),before);
const v=C.validateAssembly(sprung.placements);assert(v.ok&&v.components.length===1);assert.equal(M.bom(sprung.placements).find(p=>p.id==='73129').quantity,2);
for(const side of ['left','right']){const m=s.motion.sides[side],r=s.response[side];assert.equal(m.minDegrees,-20);assert.equal(m.maxDegrees,20);assert(near(m.bumpStuds,.68404)&&near(m.droopStuds,-.68404));assert(m.nominalTangency&&m.analyticPlaneBounds>0);assert(r.ok&&r.bumpSpanStuds<r.neutralSpanStuds&&r.droopSpanStuds>r.neutralSpanStuds);}
const posed=S.pose(sprung,{left:-20,right:20});assert.equal(posed.filter(p=>p.part==='73129').length,2);assert(posed.find(p=>p.id==='shock-left-shock').shockSpanStuds>5);assert(posed.find(p=>p.id==='shock-right-shock').shockSpanStuds<5);assert.throws(()=>S.pose(sprung,{right:21}),/outside/);
assert.throws(()=>S.exportStudy(study,'invalid'),/Choose/);
// Exact same mount family: independent greedy shafts can collide; joint
// selection rejects colliding pairs and returns a connected alternate.
const bare=A.buildBare(c,target,{offset:-2,trackShift:.25}),parent=S.rocker(bare,c,target,[1,0,0]);assert(parent);
const tower=S.towerOptions(parent,c,target).find(t=>t.config.type==='32526'&&JSON.stringify(t.config.position)==='[12.5,5,2]'&&JSON.stringify(t.config.along)==='[1,0,0]'&&JSON.stringify(t.config.extension?.position)==='[12.5,10,1]'&&t.config.extension?.along[0]===-1);assert(tower);
const q={placements:tower.placements,kinematics:parent.kinematics,summary:{motion:R.sweep(tower.placements,parent.kinematics,[],20)}},greedy=Sh.build(q,c,target,{analyticPlane:true,requireResponse:true}),joint=Sh.build(q,c,target,{analyticPlane:true,requireResponse:true,jointSearch:true});
assert(!greedy.ok);assert(joint.ok&&joint.jointTrials>=2&&Object.keys(joint.jointFailures).length>0);assert(C.validateAssembly(joint.placements).ok);
const reversed={...joint.pairs[0],upper:{...joint.pairs[0].upper,centre:[12.5,-1,-2.5]}};assert(!Sh.response(reversed,joint.kinematics,'left',joint.motion.sides.left).ok);
const no=fixture({top:false}),withheld=S.generate(ME.generate(no.pack,no.plan));assert(withheld.candidates.every(c=>!c.placements.length&&c.summary.installedShocks===0));assert.throws(()=>S.exportStudy(withheld,withheld.candidates[0].id),/Choose/);
console.log('PASS v1.00 connected original two-sided spring rig; actual 6632 keyed rockers, retained axles, joint collision recovery, monotonic compression, exact bounded travel, neutral-only inventory and incomplete reference withholding.',s.parts,'parts');

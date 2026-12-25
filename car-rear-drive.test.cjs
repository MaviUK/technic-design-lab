const RD=require('./car-rear-drive');const assert=require('node:assert/strict'),C=require('./connections'),P=require('./parts'),G=require('./car-gear-transmission'),D=require('./car-supported-driveline'),M=require('./editor-model');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],part=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Original independent engineering coupon. Two connected spliced rails,
// retained primary shaft in a transverse frame, and a pivoting outboard
// beam to exercise the conservative swept-obstruction gate. No photo data.
const raw=[];
for(const z of [-5,5]){
 raw.push(part('rail-a-'+z,'32278',[20.5,4,z]),part('rail-b-'+z,'32278',[35.5,4,z]),part('splice-'+z,'32316',[32.5,5,z]));
 for(const x of [33.5,34.5,35.5,36.5])raw.push(part('splice-pin-'+z+'-'+x,'2780',[x,4.5,z]));
 for(const x of [37.5,43.5])raw.push(part('rear-frame-pin-'+z+'-'+x,'2780',[x,4.5,z]));
}
raw.push(part('drive-frame','39794',[40.5,5,0],Y,Z),part('drive-shaft','3708',[40.5,5,0],X,Z),part('drive-low-stop','4265c',[36.7,5,0],X,Z),part('drive-high-stop','4265c',[44.3,5,0],X,Z),
 part('moving-arm','32523',[20.5,5,-5],Y,[0,0,-1]),part('arm-pin','3673',[20.5,4.5,-5]));
const v=C.validateAssembly(raw);assert(v.ok&&v.components.length===1,JSON.stringify(v.issues));
const frame=C.place(raw.find(p=>p.id==='drive-frame')),bearing=frame.ports.filter(p=>p.center[2]===0&&p.axis[0]===1);
const motion={front:{minDegrees:-18,maxDegrees:18},rear:{sides:{left:{minDegrees:-20,maxDegrees:20},right:{minDegrees:-20,maxDegrees:20}}}},
 parent={id:'coupon',label:'Original gear coupon',placements:raw,kinematics:{front:{groups:{'moving-arm':'left'},pivots:{left:[20.5,5,-5]},lever:2},rear:{groups:{},pivots:{}}},pairs:[],summary:{packageId:'coupon',motion,bearingSpanStuds:6,bearings:bearing.map(q=>({centre:q.center,port:q.index,partId:'drive-frame'})),interfaces:[{role:'transmission-facing-input',side:'low-x'},{role:'rear-facing-output',side:'high-x',stationaryExposedKeyRangeStuds:[44.6,46.45]}],remainingZones:[{id:'rear-drive',status:'reserved',box:{min:[39,5,-1.5],max:[42,7,1.5]}},{id:'transmission',status:'reserved',box:{min:[20,5,-1.5],max:[34,6.5,1.5]}}]}},
 target={dimensions:{lengthStuds:55,widthStuds:24,heightStuds:16}},before=JSON.stringify(parent),r=G.solve(parent,target);

assert(r.ok,r.reason);
const gearParent={...parent,placements:r.placements,summary:{...parent.summary,...r.summary}},beforePinion=JSON.stringify(gearParent),p=RD.solve(gearParent,target);
assert(p.ok,p.reason);assert.equal(JSON.stringify(gearParent),beforePinion);assert(p.validation.ok&&p.validation.components.length===1);assert.equal(p.placements.length,r.placements.length+3);assert.equal(p.summary.pinionPart,'32270');assert(p.summary.shaftReplan&&p.summary.shaftReplan.exactPriorMates);assert(p.summary.minimumSweptClearanceStuds>=RD.policy.minimumSweptGapStuds);assert(r.validation.mates.every(m=>p.validation.mates.some(n=>same(n,m))));
assert.equal(p.validation.mates.filter(m=>m.shaft==='drive-shaft'&&m.host.startsWith('rear-pinion')&&m.type==='keyed').length,3);
assert.equal(M.bom(p.placements).reduce((n,q)=>n+q.quantity,0),p.placements.length);assert(!M.bom(p.placements).some(q=>['65414','65413','6589','61903'].includes(q.id)));
assert.equal(p.summary.differential.stationTrials,12);assert.equal(p.summary.differential.installedHalfShafts,0);assert(!p.summary.differential.installedDifferential&&!p.summary.driveToWheelsVerified&&!p.summary.physicalFitCertified);
const candidate={...gearParent,placements:p.placements,summary:{...gearParent.summary,...p.summary}},preview=RD.pose(candidate,{front:3,input:90});
assert.deepEqual(RD.pose(candidate,{front:0}),p.placements);assert.deepEqual(preview.find(q=>q.id==='rear-pinion').along,preview.find(q=>q.id==='drive-shaft').along);assert.deepEqual(candidate.placements,p.placements);
assert(!RD.solve(gearParent,{dimensions:{...target.dimensions,lengthStuds:45}}).ok);
const withheld=RD.generate({parent:{parent:{mechanical:{study:{target}}}},candidates:[{...gearParent,placements:[]}]});assert.equal(withheld.candidates[0].summary.installedRearPinions,0);assert.throws(()=>RD.exportStudy(withheld,withheld.candidates[0].id),/Choose/);

// Two independent parallel-axis double-Cardan geometry routes, one fixed
// inner joint aligned with each swing-arm hinge. Their center distance is
// analytically invariant as the arms rotate in the X/Y plane.
const range={minDegrees:-20,maxDegrees:20},right=RD.route([10,5,3],[12,5,10],[10,5,10],range),left=RD.route([10,5,-3],[12,5,-10],[10,5,-10],range,[],-1);
for(const q of [right,left]){assert.equal(q.status,'nominal-geometry-route-only');assert(q.constantLength&&q.parallelExternalAxes&&q.equalJointAnglesByGeometry&&q.phasingRequired);assert.equal(q.spanVariationStuds,0);assert.equal(q.minSpanStuds,q.maxSpanStuds);assert.equal(q.axleOptions[0].lengthStuds,6);assert(Math.abs(q.axleOptions[0].insertionEachStuds-(9-Math.sqrt(53))/2)<1e-6);assert(!q.installed&&!q.physicalFitCertified);}
const obstruction={id:'bridge',box:{min:[10,4,5.5],max:[13,6,7.5]}};
assert(RD.route([10,5,3],[12,5,10],[10,5,10],range,[obstruction]).blockers.includes('bridge'));
const change=RD.route([9,6,3],[12,5,10],[10,5,10],range);assert(!change.constantLength&&change.reasons.some(r=>r.includes('plunging')));
assert.equal(RD.route([10,5,11],[12,5,10],[10,5,10],range).status,'withheld');
assert.equal(RD.route([10,5,8.5],[12,5,10],[10,5,10],range).status,'withheld');
assert.throws(()=>RD.route([10,5,3],[12,5,10],[10,5,10],{minDegrees:NaN,maxDegrees:20}),/Invalid/);
// Independently sample a range whose extreme is inside the interval.
// Also verify every swept line point lies in at least one conservative box.
const f=[11.5,5.25,3],w=[12,5,10],hinge=[10,5,10],wide={minDegrees:-45,maxDegrees:50},trial=RD.route(f,w,hinge,wide);
for(let a=wide.minDegrees;a<=wide.maxDegrees;a+=.25){const rad=a*Math.PI/180,point=[10+2*Math.cos(rad),5+2*Math.sin(rad),10],len=Math.hypot(...point.map((n,i)=>n-f[i]));assert(len>=trial.minSpanStuds-1e-6&&len<=trial.maxSpanStuds+1e-6);for(let t=0;t<=1;t+=.05){const q=f.map((n,i)=>n+t*(point[i]-n));assert(trial.continuousEnvelopeSegments.some(b=>q.every((v,i)=>v>=b.min[i]&&v<=b.max[i])));}}
for(const input of [-720,0,720])for(const split of [-75,0,75])for(const orientation of [-1,1]){const v=RD.differentialSpeeds(input,split,orientation);assert(Math.abs(v.left+v.right-2*v.carrier)<1e-9);assert(Math.abs(v.carrier-input*orientation*12/28)<1e-9);assert(!v.actualMeshVerified);}
const one=RD.differentialSpeeds(280,120);assert.equal(one.left,240);assert.equal(one.right,0);assert.throws(()=>RD.differentialSpeeds(0,0,0),/Invalid/);
assert.deepEqual(RD.evidence.differential.prospectiveInventory,[{id:'65414',quantity:1},{id:'65413',quantity:1},{id:'6589',quantity:5}]);
console.log('PASS v1.04 original retained rear pinion coupon, exact parent mates with catalogue shaft co-design, true neutral BOM, analytic paired-route tests, swept obstruction, variable-length rejection, ideal differential law and no uninstalled BOM promotion.',p.placements.length,'parts');
// Independent axle-interface obstruction coupon: a pivoting beam and a
// keyed wheel axle whose inboard collar is flush with its tip. Extending
// the axle one stud creates a new fixed-frame bore contact: reject even
// though the neutral static validator accepts the extra seated contact.
const wheels=[],groups={},pivots={};for(const [side,sign] of [['left',-1],['right',1]]){
 const id='coupon-'+side,axis=[0,0,sign], add=(name,partId,pos)=>{const q=part(id+'-'+name,partId,pos,axis,X);wheels.push(q);groups[q.id]=side;return q;};
 add('arm','11478',[38.5,5,sign*6.25]);add('pivot','3705',[38.5,5,sign*5.5]);add('axle','3705',[40.5,5,sign*7.5]);add('inner','4265c',[40.5,5,sign*5.75]);add('rim','55982',[40.5,5,sign*8]);add('tyre','30648',[40.5,5,sign*8]);add('outer','4265c',[40.5,5,sign*9.15]);pivots[side]=[38.5,5,sign*6.25];
}
const wheelParent={...gearParent,placements:[...gearParent.placements,...wheels],kinematics:{...gearParent.kinematics,rear:{groups,pivots}}},wv=C.validateAssembly(wheelParent.placements);
assert(wv.ok&&wv.components.length===1,JSON.stringify(wv.issues));
const wheelStudy=RD.solve(wheelParent,target);assert(wheelStudy.ok,wheelStudy.reason);
for(const w of wheelStudy.summary.differential.wheelInterfaces){assert.equal(w.availableKeyStuds,0);assert.equal(w.status,'withheld');const extended=w.options.find(q=>q.lengthStuds===5);assert(extended.addedContacts.some(q=>q.host==='drive-frame'&&q.movingGroup==='stationary'));assert.equal(extended.status,'withheld');assert(!w.selected);}
console.log('PASS v1.04 both flush inboard wheel stubs reject extra fixed-frame bore contacts instead of locking articulation.');

'use strict';
const A=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),C=require('./connections'),Review=require('./car-nominal-wheel-power-routes');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data});
for(const mode of ['wheel-56','wheel-81','1:12','1:8']){
 const base=Mount.attach(Scale.generate(p,p.wheels,{mode,realLengthMm:4600,realWidthMm:1900})),before=JSON.stringify(base);
 A.equal(base.mount.status,'nominal-mounted');
 const r=Review.inspect(base.placements);
 A.equal(r.wheels.length,4);A.equal(r.nominalBearingSupportedWheels,4);A.equal(r.nominalWheelCoupledPairs,0);A.equal(r.wheelPairs.length,6);A(r.wheelPairs.every(p=>p.route===null));A.equal(new Set(r.wheels.map(w=>w.group)).size,4);
 A(r.wheels.every(w=>w.shafts.length===1&&w.tyres.length===1&&w.bearings.length===base.mount.mounts.find(m=>m.rimId===w.rim).roundBearingCount));
 A.deepEqual(Review.inspect(base.placements),r);A.equal(JSON.stringify(base),before);
 A(!r.physicalFitCertified&&!r.workingDriveAccepted&&!r.steeringAccepted&&!r.releaseEligible);
 A.throws(()=>Review.inspect(base.placements.filter(q=>q.id!==r.wheels[0].shafts[0])),/valid connected/);
}
const part=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
const unmounted=[part('wheel','44772',[0,0,0]),part('tyre','2997',[0,0,0]),part('shaft','3705',[0,0,0])];
A(C.validateAssembly(unmounted).ok);let u=Review.inspect(unmounted);A.equal(u.wheels.length,1);A.equal(u.nominalBearingSupportedWheels,0);A.equal(u.wheels[0].shafts.length,1);
const shared=[part('rim-a','41896',[0,0,-3]),part('tyre-a','41897',[0,0,-3]),part('rim-b','41896',[0,0,3]),part('tyre-b','41897',[0,0,3]),part('axle','3708',[0,0,0])];
A(C.validateAssembly(shared).ok,JSON.stringify(C.validateAssembly(shared).issues));
const coupled=Review.inspect(shared);A.equal(coupled.wheels.length,2);A.equal(coupled.nominalWheelCoupledPairs,1);A.equal(coupled.nominalBearingSupportedWheels,0);A.equal(coupled.wheelPairs[0].route.kind,'same-coaxial-keyed-group');A.equal(coupled.wheelPairs[0].route.nominalParallelAxisRatio,1);A.equal(coupled.workingDriveAccepted,false);
const gears=[part('g1','4019',[0,0,0]),part('g2','4019',[2,0,0]),part('s1','3705',[0,0,0]),part('s2','3705',[2,0,0])];
A(C.validateAssembly(gears).ok,JSON.stringify(C.validateAssembly(gears).issues));const g=Review.inspect(gears);A.equal(g.gearPitchPairs.length,1);A.equal(g.gearPitchPairs[0].keyedBoth,true);A.notEqual(...g.gearPitchPairs[0].groups);A.equal(g.nominalWheelCoupledPairs,0);
const bare=Review.inspect(gears.slice(0,2));A.equal(bare.gearPitchPairs[0].keyedBoth,false);
console.log('PASS independent wheel power-route inventory; four static mounted scales, no invented cross-wheel drive; unsupported free wheel and bare gear pitch controls.');

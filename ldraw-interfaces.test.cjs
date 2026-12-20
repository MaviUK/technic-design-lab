const assert=require('node:assert/strict');
const L=require('./ldraw-interfaces.js');
const ref=(x,y,z,name,m=[1,0,0,0,1,0,0,0,1])=>'1 16 '+[x,y,z,...m].join(' ')+' '+name;
const lines=[
 ref(10,0,0,'s/group.dat'),
 ref(0,0,0,'confricrib1.dat')
];
const files={
 'parts/p100.dat':lines.join('\n'),
 'parts/s/group.dat':[
  ref(0,0,0,'axle.dat',[1,0,0,0,40,0,0,0,1]),
  ref(20,0,0,'confric.dat'),
  ref(40,0,0,'connect.dat'),
  ref(60,0,0,'connect.dat',[1.5,0,0,0,1,0,0,0,1]),
  ...Array.from({length:8},(_,i)=>ref(Math.cos(i*Math.PI/4)*20,0,Math.sin(i*Math.PI/4)*20,'tooth8.dat'))
 ].join('\n'),
 'p/axle.dat':'0 Technic axle section',
 'p/confric.dat':'0 Technic friction pin section',
 'p/connect.dat':'0 Technic pin section',
 'p/confricrib1.dat':'0 surface detail, not complete pin',
 'p/tooth8.dat':'0 Technic spur tooth'
};
const extracted=L.extractCandidateInterfaces({root:'parts/p100.dat',files},{center:[0,0,0]});
const axle=extracted.find(x=>x.kind==='axle'),pin=extracted.find(x=>x.kind==='pin'&&x.friction),gear=extracted.find(x=>x.kind==='gear');
assert(axle&&pin&&gear);
assert.equal(axle.lengthStuds,2);
assert.deepEqual(axle.localCenter,[.5,0,0]);
assert.deepEqual(axle.localAxis,[0,-1,0]);
assert.equal(extracted.filter(x=>x.kind==='pin').length,2);
assert.equal(extracted.some(x=>x.localCenter[0]===3.5),false);
assert.deepEqual(gear.localCenter,[.5,0,0]);
assert.equal(gear.teeth,8);
assert.equal(gear.pitchRadiusStuds,.5);
const nominal={geometryStatus:'nominal',kind:'beam'};
assert(L.checkCandidatePair(axle,nominal,{type:'cross'}).possible);
assert(L.checkCandidatePair(axle,nominal,{type:'round'}).possible);
assert(L.checkCandidatePair(pin,nominal,{type:'round'}).possible);
assert(!L.checkCandidatePair(pin,nominal,{type:'cross'}).possible);
assert(!L.checkCandidatePair(gear,nominal,{type:'round'}).possible);
assert(!L.checkCandidatePair({type:'cross'},nominal,{type:'round'}).possible);
const gearMatch=L.checkCandidatePair(gear,{geometryStatus:'nominal',kind:'gear',profile:'spur',teeth:16,pitchRadius:1},null);
assert(gearMatch.possible);assert.equal(gearMatch.ratio,2);assert.equal(gearMatch.pitchDistanceStuds,1.5);
assert(!L.checkCandidatePair(gear,{geometryStatus:'nominal',kind:'gear',profile:'double bevel'},null).possible);
const partial={...files,'parts/s/group.dat':files['parts/s/group.dat'].replace(ref(20,0,0,'confric.dat'),ref(20,0,0,'confricrib1.dat'))};
assert(!L.extractCandidateInterfaces({root:'parts/p100.dat',files:partial},{center:[0,0,0]}).some(x=>x.friction));
const shortGear={...files,'parts/s/group.dat':files['parts/s/group.dat'].replace(/1 16 24\.14213562373095 0 -14\.142135623730955 [^\n]*tooth8\.dat/,'')};
assert(L.extractCandidateInterfaces({root:'parts/p100.dat',files:shortGear},{center:[0,0,0]}).length>=2);
console.log('PASS LDraw candidate shafts, friction pin references, reduced/partial exclusions, spur tooth-ring detection and compatibility categories.');

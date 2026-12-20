'use strict';
const assert=require('node:assert/strict');
const {extractCandidatePorts}=require('./ldraw-ports.js');
const transform=(x,y,z,m=[1,0,0,0,1,0,0,0,1],name='connhole.dat')=>
  '1 16 '+[x,y,z,...m].join(' ')+' '+name;
const model={center:[0,0,0]};
const files={
 'parts/99999.dat':'0 Sample Technic part\n'+transform(10,0,0,undefined,'s/holes.dat'),
 'parts/s/holes.dat':[
  '0 Source geometry wrapper',
  transform(0,0,0),
  transform(20,0,0,[1,0,0,0,0,-1,0,1,0],'axlehole.dat'),
  transform(40,0,0,undefined,'axlehol8.dat')
 ].join('\n'),
 'p/connhole.dat':'0 Technic beam connector bore\n',
 'p/axlehole.dat':'0 Technic axle-hole primitive\n',
 'p/axlehol8.dat':'0 Axle perimeter, never a hole\n'
};
const hints=extractCandidatePorts({root:'parts/99999.dat',files},model);
assert.equal(hints.length,2);
assert.deepEqual(hints[0],{
 type:'round',localCenter:[.5,0,0],localAxis:[0,-1,0],
 sourcePrimitive:'connhole.dat',status:'candidate'
});
assert.deepEqual(hints[1],{
 type:'cross',localCenter:[1.5,0,0],localAxis:[0,0,1],
 sourcePrimitive:'axlehole.dat',status:'candidate'
});
const duplicate={...files,'parts/s/holes.dat':files['parts/s/holes.dat']+'\n'+transform(0,0,0)};
assert.equal(extractCandidatePorts({root:'parts/99999.dat',files:duplicate},model).length,2);
const conflict={...files,'parts/s/holes.dat':files['parts/s/holes.dat']+'\n'+transform(0,0,0,undefined,'axlehole.dat')};
assert.equal(extractCandidatePorts({root:'parts/99999.dat',files:conflict},model).length,1);
const skewed={...files,'parts/s/holes.dat':transform(0,0,0,[1.2,0,0,0,1,0,0,0,1])};
assert.deepEqual(extractCandidatePorts({root:'parts/99999.dat',files:skewed},model),[]);
const circular={...files,'parts/s/holes.dat':transform(0,0,0,undefined,'s/holes.dat')};
assert.deepEqual(extractCandidatePorts({root:'parts/99999.dat',files:circular},model),[]);
assert.deepEqual(extractCandidatePorts({root:'bad',files},model),[]);
console.log('PASS LDraw complete primitive hints: nested transforms, Y-up conversion, type classification, duplicate/conflict rejection, nonuniform scaling and circular references.');

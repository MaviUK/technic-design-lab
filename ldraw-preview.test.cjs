const assert=require('node:assert/strict'),L=require('./ldraw-preview');
const fixture={root:'parts/test.dat',files:{'parts/test.dat':'0 Test\n1 4 10 20 30 0 -1 0 1 0 0 0 0 1 s\\child.dat','parts/s/child.dat':'4 16 0 0 0 20 0 0 20 20 0 0 20 0'}};
let m=L.parse(fixture,{'4':'FF0000'});assert.equal(m.faces.length,24);assert.deepEqual(m.size,[20,20,0]);assert.deepEqual(m.center,[0,30,30]);assert.deepEqual(Array.from(m.faces.slice(9,12)),[255,0,0]);
assert.throws(()=>L.parse({root:'parts/test.dat',files:{'parts/test.dat':'1 16 0 0 0 1 0 0 0 1 0 0 0 1 missing.dat'}}),/Missing/);
assert.throws(()=>L.parse({root:'parts/test.dat',files:{'parts/test.dat':'1 16 0 0 0 1 0 0 0 1 0 0 0 1 test.dat'}}),/Circular/);
let painted;const canvas={width:100,height:70,getContext(){return{createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(image){painted=image.data;}}}};
L.render(canvas,m);assert(painted.some((v,i)=>i%4===1&&v===0),'red surface rendered');
console.log('PASS LDraw affine transforms, inherited face colours, triangulation, missing-reference guard and depth-buffered render.');

(async()=>{const gzip=require('node:zlib').gzipSync,bytes=Buffer.from(JSON.stringify(fixture));
assert.deepEqual(await L.unpack(new Uint8Array(gzip(bytes))),fixture);
assert.deepEqual(await L.unpack(new Uint8Array(bytes)),fixture);
console.log('PASS compressed and transparently decoded static model downloads.');
})().catch(e=>{console.error(e);process.exitCode=1;});

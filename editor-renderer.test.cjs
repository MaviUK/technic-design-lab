const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const M=require('./editor-model'),P=require('./parts'),T=require('./gear-tooth-study');
let fills=0,strokes=0,queued=[];
const ctx={setTransform(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills++;},stroke(){strokes++;},getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(image){fills+=image.data.some(v=>v!==0)?10:0;}};
const canvas={width:0,height:0,getContext(type){return type==='2d'?ctx:null;},getBoundingClientRect(){return {width:600,height:400,left:0,top:0};}};
const scope={TechnicEditorModel:M,TechnicParts:P,devicePixelRatio:1,requestAnimationFrame(fn){queued.push(fn);return queued.length;}};scope.window=scope;
vm.createContext(scope);vm.runInContext(fs.readFileSync('editor-renderer.js','utf8'),scope);
const r=scope.TechnicRenderer.makeRenderer(canvas,()=>{});assert.equal(r.mode,'software');
r.setScene([M.create('pin','2780')],'pin',()=>[.2,.5,.8]);r.fit();while(queued.length)queued.shift()();
assert(fills>4);assert(strokes>4);assert.equal(r.pick(300,200),'pin');assert.equal(r.pick(1,1),null);
r.orbit(40,20);r.zoom(1.2);r.pan(10,10);r.view('top');r.fit();while(queued.length)queued.shift()();assert.equal(r.pick(300,200),'pin');
// Experimental tooth meshes are a per-renderer override, not a modification
// of the canonical 3D part catalogue or the editable snap-grid geometry.
const gear=M.clean({id:'gear-demo',part:'10928',position:[0,0,0],
 axis:[0,0,1],along:[1,0,0]});
r.setMeshOverrides(T.previewMeshes());
r.setScene([gear],null,()=>[.85,.45,.12]);
while(queued.length)queued.shift()();
assert.equal(r.mode,'software');
assert.equal(r.setAnimatedFrame instanceof Function,true);
const pose=T.poseWithPhase(
 {placements:[gear],status:'nominal-render-pose-only'},
 {schema:T.schema,phaseOffsets:{intermediateDegrees:7.5,outputDegrees:5}});
r.setAnimatedFrame(pose.placements);
while(queued.length)queued.shift()();
r.setMeshOverrides(null);
r.setScene([gear],null,()=>[.85,.45,.12]);
while(queued.length)queued.shift()();
assert.equal(P.byId['10928'].geometryStatus,'nominal');
console.log('PASS software 3D projection, face rendering, camera controls and hit testing.');

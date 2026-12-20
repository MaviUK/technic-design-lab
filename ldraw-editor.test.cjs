const assert=require('node:assert/strict');
const P=require('./parts.js'),C=require('./connections.js'),M=require('./editor-model.js');
const id='99876v',modelId='99876';
const faces=new Float32Array([
  0,0,0,20,0,0,0,20,0,180,180,180,
  20,0,0,20,20,0,0,20,0,180,180,180
]);
const parsed={faces,center:[10,10,0],size:[20,20,0]};
assert.throws(()=>P.registerVisualPart({id:'../bad',name:'Unsafe',modelId,model:parsed}),/Invalid/);
assert.throws(()=>P.registerVisualPart({id,name:'Unsafe',modelId:'../bad',model:parsed}),/Invalid/);
assert.throws(()=>P.registerVisualPart({id:'32524',name:'Clash',modelId,model:parsed}),/already/);
const def=P.registerVisualPart({id,name:'Sample LDraw element',modelId,model:parsed});
assert.equal(P.byId[id],def);
assert.equal(P.registerVisualPart({id,name:'Sample LDraw element',modelId,model:parsed}),def);
assert.equal(def.kind,'ldraw');
assert.deepEqual(def.sizeStuds,[1,1,.04]);
const mesh=M.mesh(def);
assert.equal(mesh.positions.length,18);
assert.deepEqual([...mesh.positions.slice(0,3)],[-.5,.5,0]);
assert(mesh.normals.every(Number.isFinite));
const part=M.create('visual-1',id,[2,1,0],'rb:0');
const snapshot=M.snapshot([part]);
assert.equal(snapshot.parts[0].id,id);
assert.deepEqual(snapshot.result.modelSources,[{id,modelId,name:'Sample LDraw element'}]);
assert.equal(snapshot.result.validation.ok,false);
assert(snapshot.result.validation.issues.some(i=>i.code==='PREVIEW_ONLY'));
assert.deepEqual(M.restore(snapshot),[part]);
const bbox=M.bounds([part]);assert(bbox.size[0]>0&&bbox.size[1]>0);
assert.throws(()=>M.snap(part,M.create('beam','32524')),/not modelled/);
const collection=[...Array.from({length:21},(_,i)=>({...part,id:'v-'+i}))];
assert.throws(()=>M.validate(collection),/20 visual LDraw/);
assert.equal(M.placeable.length,42);
assert(P.visualParts().some(p=>p.id===id));
console.log('PASS visual source geometry units, safe registration, conversion, BOM, persistence, unverified fit and viewport bounds.');

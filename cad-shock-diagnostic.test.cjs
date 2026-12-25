const assert=require('node:assert/strict'),S=require('./car-shock-source'),D=require('./cad-shock-diagnostic'),P=require('./car-shock-source-profiles'),B=require('./cad-bridge'),L=require('./ldraw-preview'),N=require('./cad-native-parts'),G=require('./scripts/cad-articulated-geometry.cjs');
const {bundle}=G,dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),world=(r,p)=>r.position.map((x,i)=>x+dot(r.matrix.slice(i*3,i*3+3),p)),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<.00001);
const part=(id,part,position,along,axis,shockSpanStuds)=>({id,part,position,along,axis,shockSpanStuds,colour_key:'unspecified'});
for(const [id,p] of Object.entries(P)){
 const b=bundle(id),mesh=p.components.map(c=>L.parse({...b,root:'parts/'+c.part+'.dat'}));
 for(const span of [4.625,4.75,5,5.25,5.5]){
   const along=span===4.625?[1,0,0]:[0,1,0],placement=part('x',id,[1,2,3],along,[0,0,1],span);
   // Neutral eye centres must be quarter-stud anchors. 4.625 is supported
   // as continuous analytic span but cannot be a cardinal neutral placement.
   if(span===4.625){assert.throws(()=>D.shockRecords(placement),/quarter-stud/);continue;}
   const {records,descriptor}=D.shockRecords(placement);assert(descriptor.affineCoilContained&&!descriptor.actualCompressedWireVerified);
   const root=B.exportModel([{...placement,shockSpanStuds:5.5}]).records[0],origin=root.position,inv=records[1].matrix;
   assert(near(records[1].position,origin));assert(near(records[0].position,world(root,[0,span*20,0])));
   for(const [i,r] of records.entries())for(let k=0;k<mesh[i].faces.length;k+=12)for(let j=0;j<9;j+=3){
     const xyz=Array.from(mesh[i].faces.slice(k+j,k+j+3)),v=world(r,xyz),diff=v.map((n,q)=>n-origin[q]),local=[0,1,2].map(q=>dot(diff,[inv[q],inv[q+3],inv[q+6]]));
     assert(Math.hypot(local[0],Math.max(-local[1],local[1]-span*20,0))<=p.rigidRadiusStuds*20+1e-5);
     assert(Math.abs(local[2])<=p.rigidHalfWidthStuds*20+1e-5);
     if(i===2)assert(local[1]>=descriptor.springSeatIntervalLdu[0]-1e-5&&local[1]<=descriptor.springSeatIntervalLdu[1]+1e-5);
     if(span===5.5)assert(near(v,world(root,xyz.map((n,q)=>n+p.components[i].translationLdu[q]))));
   }
 }
}
const fixture=[part('normal','73129',[0,0,0],[.6,.8,0],[0,0,1],5),part('hard','76537',[8,0,3],[0,1,0],[0,0,-1],4.75),{id:'beam',part:'32523',position:[4,0,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}],d=D.exportDiagnostic(fixture);
assert.equal(d.originalPlacementCount,3);assert.equal(d.renderComponentCount,7);assert.equal(d.cameras.length,9);assert.equal(d.shocks.length,2);assert(!d.independentCADAccepted&&!d.physicalFitCertified);assert.throws(()=>B.exportModel(fixture),/Compressed shock geometry/);assert.throws(()=>B.parseLdr(d.ldr));assert.throws(()=>D.exportDiagnostic([{...fixture[0],colour_key:'red'}]));assert.throws(()=>D.exportDiagnostic([fixture[0],fixture[0]]));assert.throws(()=>D.exportDiagnostic(fixture.slice(2)),/No articulated shock/);
// Native filenames can differ from catalogue identities. Resolve through
// the verified mapping, never use a CAD filename as a catalogue key.
const alias={id:'bush',part:'4265c',position:[4,3,0],axis:[1,0,0],along:[0,0,1],colour_key:'unspecified'},aliasFixture=[...fixture,alias],aliasDiag=D.exportDiagnostic(aliasFixture),expected=G.expectedGeometry(aliasFixture,aliasDiag);
assert.equal(N.parts[alias.part].modelId,'32123a');assert.equal(expected.length,8);assert.equal(expected.find(p=>p.id==='bush').modelId,'32123a');assert.throws(()=>bundle('32123a'),/Unmapped catalogue identity/);
assert(expected.every(p=>p.box.length===6&&p.box.every(Number.isFinite)));assert.throws(()=>G.expectedGeometry(aliasFixture,{...aliasDiag,records:aliasDiag.records.map(p=>p.id==='bush'?{...p,modelId:'4265c'}:p)}),/mapping changed/);
console.log('PASS native catalogue/file alias and all source-component transformed bounds.');
console.log('PASS pinned components, exact transformed eye centres, affine-only coil seat intervals and envelope, uncompressed geometry parity, separate seven-component diagnostic for three saleable placements, strict native CAD gate.');
module.exports={fixture,bundle};

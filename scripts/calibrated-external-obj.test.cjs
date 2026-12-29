'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),os=require('node:os'),S=require('./cad-streamed-obj-pieces.cjs'),T=require('./calibrated-external-obj.cjs'),C=require('../car-calibrated-holdout-projection');
const dir=fs.mkdtempSync(P.join(os.tmpdir(),'calibrated-obj-'));
try{
 const path=P.join(dir,'fixture.obj'),mesh={vertices:[[0,0,-1],[2,0,-1],[2,0,1],[0,0,1]],triangles:[0,1,2,0,2,3]};
 // Exact inverse of the known external CAD axis convention. This is an
 // authored test fixture, not a LeoCAD export or real photo.
 const obj=mesh.vertices.map(v=>'v '+[v[0]*20,-v[2]*20,v[1]*20].join(' ')).join('\n')+'\ng Piece001\nf 1 2 3 4\n';fs.writeFileSync(path,obj);
 const camera={projection:'orthographic',forward:[0,0,1],right:[1,0,0],vertical:[0,1,0],centre:[0,0,0],scale:10,distance:null},cams=[{camera,width:100,height:100},{camera:{...camera,projection:'pinhole',distance:9},width:100,height:100}];
 const index=S.inspect(path,0),external=T.project(path,index,0,cams,2,1);
 for(const [i,c] of cams.entries()){
  const r=C.create(c.camera,c.width,c.height);r.draw(mesh,v=>[v[0]-1,v[2],v[1]]);const n=r.result();A.deepEqual(n.mask,external[i].mask);A.equal(n.mask.reduce((s,v)=>s+v,0),400);
  const p=T.compareMask(n.mask,n.mask,external[i]);A(p.parity&&p.iouDifference===0&&p.mismatch===0);
  const bad=external[i].mask.slice();bad.fill(0,0,bad.length);A(!T.compareMask(n.mask,n.mask,{mask:bad,clipped:false}).parity);A(!T.compareMask(n.mask,n.mask,{...external[i],clipped:true}).parity);
 }
 fs.appendFileSync(path,'# changed');A.throws(()=>T.project(path,index,0,cams,2,1));
 console.log('PASS exact independent OBJ axis conversion, fixed orthographic/pinhole coverage, clipping and hash mutation rejection.');
}finally{fs.rmSync(dir,{recursive:true,force:true});}

/* Exact streaming parity, boundary/error controls and an actual >150 MB
 * valid OBJ byte stream. Large-model geometry itself is exercised by CI. */
'use strict';
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),S=require('./cad-streamed-obj-pieces.cjs'),Legacy=require('./cad-independent-wheel-repair-role-depth.cjs'),Proj=require('../cad-fixed-projection'),N=require('../car-nine-view-evaluation');
const fixture=['# exact original test geometry ☘','v 0 0 0','v 20 0 0','v 20 0 20','v 0 0 20','v 0 -10 0','v 20 -10 0','v 0 -10 20','g Piece001','f 1/1 2/2 3/3 4/4','g Piece002','f 1 2 3','g Piece003','f 5 6 7'].join('\r\n');
const withFile=(fn)=>{const dir=fs.mkdtempSync(P.join(os.tmpdir(),'streamed-piece-'));try{const file=P.join(dir,'mesh.obj');fs.writeFileSync(file,fixture);fn(file);}finally{fs.rmSync(dir,{recursive:true,force:true});}};
test('streamed piece identities, triangulation and owner order exactly equal legacy small parser',()=>withFile(file=>{
 const p={readBytes:19,vertexBlock:3},ground=.5,old=Legacy.parse(file,ground),index=S.inspect(file,ground,p),fresh=[];
 A.equal(index.sha256,crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
 S.visit(file,ground,index,(mesh,i)=>{A.equal(i,fresh.length);fresh.push(mesh);},p);A.deepEqual(fresh,old);
 const f={u:[1,0,0],v:[0,1,0],n:[0,0,1],ox:96,oy:64,scale:4},a=Legacy.ownerMaps(old,m=>m,f),size=N.WIDTH*N.HEIGHT,b={depth:new Float64Array(size).fill(-Infinity),owner:new Int32Array(size).fill(-1),ambiguous:new Uint8Array(size),data:new Uint8ClampedArray(size*4)};
 S.visit(file,ground,index,(mesh,i)=>{A(!Proj.project(mesh,f,{...b,ownerId:i,colour:[160,170,180]}).clipped);},p);
 A.deepEqual(b.owner,a.owner);A.deepEqual(b.ambiguous,a.ambiguous);A.deepEqual(b.depth,a.depth);
}));
test('reject changed bytes, duplicate/empty pieces, invalid indices and every bounded limit',()=>withFile(file=>{
 const x=S.inspect(file,0);fs.appendFileSync(file,'\n# changed');A.throws(()=>S.visit(file,0,x,()=>{}),/changed between passes/);
 for(const extra of ['\ng Piece001\nf 1 2 3','\ng Piece004','\ng Piece004\nf 1 2 900']){fs.writeFileSync(file,fixture+extra);A.throws(()=>S.inspect(file,0));}
 fs.writeFileSync(file,fixture);A.throws(()=>S.inspect(file,0,{maxBytes:64}));A.throws(()=>S.inspect(file,0,{maxVertices:4,maxGroupVertices:4}));A.throws(()=>S.inspect(file,0,{maxTriangles:2,maxGroupTriangles:2}));A.throws(()=>S.inspect(file,0,{maxGroups:2}));A.throws(()=>S.inspect(file,0,{maxLine:4}));A.throws(()=>S.inspect(file,0,{maxBytes:S.limits.maxBytes+1}));
}));
test('valid OBJ above old 150 MB cap streams without dropping pieces',()=>withFile(file=>{
 const padding=Buffer.from('#'+'x'.repeat(15998)+'\n'),fd=fs.openSync(file,'a');try{fs.writeSync(fd,'\n');for(let i=0;i<9500;i++)fs.writeSync(fd,padding);}finally{fs.closeSync(fd);}
 A(fs.statSync(file).size>150e6);A.throws(()=>Legacy.parse(file,0));const index=S.inspect(file,0),seen=[];S.visit(file,0,index,(m,i)=>seen.push([i,m.name,m.triangles.length]));
 A.deepEqual(seen,[[0,'Piece001',6],[1,'Piece002',3],[2,'Piece003',3]]);A.equal(index.triangles,4);
}));

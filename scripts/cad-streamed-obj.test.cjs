'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),A=require('node:assert/strict'),F=require('./cad-fixed-frame.cjs'),N=require('../car-nine-view-evaluation');
const target={schema:'technic-vehicle-target-v1',dimensions:{lengthStuds:30,widthStuds:12,heightStuds:10},frontEnd:'left'},frames=N.prepare(target,{}).frames,dir=fs.mkdtempSync(path.join(os.tmpdir(),'stream-obj-'));
const file=path.join(dir,'mesh.obj'),raw='v 100 0 20\r\nv 200 0 20\nv 200 -40 80\nv 100 -40 80\n# harmless split comment\ng Piece000\nf 1 2 3 4\ng Piece001\nf 1/1 3/2 4/3\nv 400 -100 140\nf 2 4 5';
try{fs.writeFileSync(file,raw);const policy={...F.largeMeshPolicy,readBytes:7,batchIndices:6,vertexBlock:2,maxVertices:5,maxTriangles:4,maxBytes:fs.statSync(file).size},hash=F.hash(raw),a=F.streamObjRasters(file,hash,1.25,frames,policy),b=frames.map(f=>F.project(F.parseObj(raw,1.25),f));A.deepEqual(a,b);
 for(const [change,error] of [[{maxVertices:4},/vertex budget/],[{maxTriangles:3},/triangle budget/],[{maxBytes:policy.maxBytes-1},/bounded feedback input/],[{maxLine:8},/line exceeds/]])A.throws(()=>F.streamObjRasters(file,hash,1.25,frames,{...policy,...change}),error);
 A.throws(()=>F.streamObjRasters(file,'0'.repeat(64),1.25,frames,policy),/changed during/);
 for(const invalid of [raw.replace('Piece000','bad'),raw.replace('f 1 2 3 4','f 1 2 99'),raw.replace('v 100 0 20','v Infinity 0 20')]){fs.writeFileSync(file,invalid);A.throws(()=>F.streamObjRasters(file,F.hash(invalid),1.25,frames,{...F.largeMeshPolicy,readBytes:7,batchIndices:6}),/Invalid OBJ/);}
 console.log('PASS exact nine-view streamed/whole OBJ triangle parity, split lines and quads, bounded bytes and mesh budgets, malformed geometry and changed hash withholding.');
}finally{fs.rmSync(dir,{recursive:true,force:true});}

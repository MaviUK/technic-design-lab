/* Bounded two-pass OBJ piece reader for independently exported CAD.
 * No geometry decimation, coordinate changes, role threshold changes or
 * increase to the existing 500 MB / 8 million vertex CAD feedback envelope.
 * Pass one records only exact piece bounds/counts; pass two visits one piece
 * at a time in original OBJ order and binds both passes to the same SHA-256. */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),A=require('node:assert/strict'),{StringDecoder}=require('node:string_decoder');
const limits=Object.freeze({maxBytes:500e6,maxVertices:8e6,maxTriangles:8e6,maxGroupVertices:500000,maxGroupTriangles:500000,maxGroups:1000,maxLine:16384,readBytes:1048576,vertexBlock:16384});
function policy(overrides={}){A(overrides&&Object.keys(overrides).every(k=>Object.hasOwn(limits,k)));const p={...limits,...overrides};for(const k of Object.keys(limits))A(Number.isInteger(p[k])&&p[k]>=1&&p[k]<=limits[k],'Invalid bounded OBJ policy '+k);return p;}
function scan(file,ground,p,{expected=null,visit=null}={}){
 A(Number.isFinite(ground)&&Math.abs(ground)<=100);A(p.maxGroupVertices<=p.maxVertices&&p.maxGroupTriangles<=p.maxTriangles);A(fs.statSync(file).size<=p.maxBytes,'OBJ byte budget exceeded');
 const h=crypto.createHash('sha256'),decoder=new StringDecoder('utf8'),buf=Buffer.allocUnsafe(p.readBytes),blocks=[],groups=[],names=new Set();
 let bytes=0,vertices=0,triangles=0,carry='',group=null;
 function vertex(i){A(Number.isSafeInteger(i)&&i>=0&&i<vertices,'Invalid OBJ vertex index');const a=blocks[Math.floor(i/p.vertexBlock)],j=(i%p.vertexBlock)*3;return [a[j],a[j+1],a[j+2]];}
 function finish(){
  if(!group)return;A(group.count>0,'Empty OBJ piece');
  const row={name:group.name,box:group.box,triangles:group.count};
  if(expected){const e=expected.groups[groups.length];A.deepEqual(row,e,'Independent OBJ piece changed between passes');}
  if(visit){const mesh={name:row.name,box:row.box,vertices:group.vertices,triangles:Uint32Array.from(group.triangles)};visit(mesh,groups.length);}
  groups.push(row);group=null;
 }
 function line(raw){
  A(raw.length<=p.maxLine,'OBJ line exceeds budget');const t=raw.trim().split(/\s+/);
  if(t[0]==='v'){
   A.equal(t.length,4);const q=t.slice(1).map(Number);A(q.every(v=>Number.isFinite(v)&&Math.abs(v)<300000),'Invalid vertex coordinate');A(vertices<p.maxVertices,'OBJ vertex budget exceeded');
   if(vertices%p.vertexBlock===0)blocks.push(new Float64Array(p.vertexBlock*3));const b=blocks.at(-1),i=(vertices%p.vertexBlock)*3;b.set(q,i);vertices++;
  }else if(t[0]==='g'){
   finish();A(t.length===2&&/^Piece\d+$/.test(t[1])&&!names.has(t[1])&&groups.length<p.maxGroups,'Invalid or excessive independent piece groups');names.add(t[1]);group={name:t[1],box:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],count:0,local:new Map(),vertices:[],triangles:[]};
  }else if(t[0]==='f'){
   A(group&&t.length>=4&&t.length<=5,'Unsupported OBJ face');const ids=t.slice(1).map(x=>Number(x.split('/')[0])-1);
   const locals=ids.map(i=>{
    if(group.local.has(i))return group.local.get(i);const v=vertex(i);A(group.local.size<p.maxGroupVertices,'Individual piece vertex budget exceeded');
    for(let k=0;k<3;k++){group.box[k]=Math.min(group.box[k],v[k]);group.box[k+3]=Math.max(group.box[k+3],v[k]);}
    const j=group.local.size;group.local.set(i,j);if(visit)group.vertices.push([v[0]/20,v[2]/20-ground,-v[1]/20]);return j;
   });
   for(let i=1;i<locals.length-1;i++){A(triangles<p.maxTriangles&&group.count<p.maxGroupTriangles,'OBJ triangle budget exceeded');triangles++;group.count++;if(visit)group.triangles.push(locals[0],locals[i],locals[i+1]);}
  }
 }
 const fd=fs.openSync(file,'r');try{
  for(let n;(n=fs.readSync(fd,buf,0,buf.length,null));){bytes+=n;A(bytes<=p.maxBytes,'OBJ byte budget exceeded');const chunk=buf.subarray(0,n);h.update(chunk);const text=carry+decoder.write(chunk);let i=0,j;while((j=text.indexOf('\n',i))>=0){line(text.slice(i,j));i=j+1;}carry=text.slice(i);A(carry.length<=p.maxLine,'OBJ line exceeds budget');}
  carry+=decoder.end();if(carry)line(carry);finish();
 }finally{fs.closeSync(fd);}
 A(groups.length&&triangles>0,'No independent pieces');const result={schema:'technic-streamed-obj-piece-index-v1',bytes,sha256:h.digest('hex'),vertices,triangles,groups};
 if(expected)A.deepEqual(result,expected,'Independent OBJ bytes or geometry changed between passes');return result;
}
function inspect(file,ground,overrides={}){return scan(file,ground,policy(overrides));}
function visit(file,ground,index,callback,overrides={}){
 A(index?.schema==='technic-streamed-obj-piece-index-v1'&&/^[a-f0-9]{64}$/.test(index.sha256)&&typeof callback==='function');return scan(file,ground,policy(overrides),{expected:index,visit:callback});
}
module.exports=Object.freeze({inspect,visit,limits});

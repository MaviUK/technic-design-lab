'use strict';
/* Independently profile the three observed compact original stock mould
 * sources. Conservative clipped-column surface reservations, actual
 * two-sided source bore slabs, and explicit native anchors only. No physical fit. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Z=require('node:zlib'),crypto=require('node:crypto'),L=require('../ldraw-preview'),Pin=require('../car-source-pin-release');
const [dir,out]=process.argv.slice(2),sha=a=>crypto.createHash('sha256').update(a).digest('hex'),digest=b=>sha(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),near=(a,b,t=1e-7)=>Math.abs(a-b)<=t,
matrix=[0,0,1,0,-1,0,1,0,0],mul=(m,v)=>[0,1,2].map(i=>m.slice(i*3,i*3+3).reduce((n,x,j)=>n+x*v[j],0)),add=(a,b)=>a.map((x,i)=>x+b[i]),local=(p,offset)=>add(mul(matrix,p),offset),eps=.000001,flags={physicalFitCertified:false,wholeAssemblyMouldFitAccepted:false,sourceContinuousMotionAccepted:false};
const expected={
 '2459':{root:'90da2774599fc7312366097e2cadcc03e0dcf5e23ffe46679590b94ff32239fa',bundle:'3a94792df9ade2d3cb2ba204f5d85e57d1379baa7692007dd8103989e98a3acb',origin:[-20,-20,0],centres:[[-4,0,0],[4,0,0]]},
 '80267':{root:'bb75a9ec31b9fd723fb28ce304cf558e04444ce2171b1ba68b6e03207baf4cfe',bundle:'f5a2f1e39156c6719dc5bea0b86827c2e3710ee62e40c41453a61b855e2b6eee',origin:[0,0,80],centres:[[-3,4,-1],[0,0,0]],mate:'80268'},
 '80268':{root:'d948685835ada8ae98df3cf80a543fbcca4700585e6b32d567d111042bfd1d55',bundle:'4736f33e818704c69cba4e28c599ae2e7fcf8aefdc7066016407dc4c4614746f',origin:[0,0,80],centres:[[-3,4,1],[0,0,0]],mate:'80267'}
};
function triangles(m){A(m.faces.length%12===0);return Array.from({length:m.faces.length/12},(_,i)=>[0,3,6].map(j=>[m.faces[i*12+j],m.faces[i*12+j+1],m.faces[i*12+j+2]]));}
function bounds(t){return [0,1,2].map(j=>[Math.min(...t.flat().map(v=>v[j])),Math.max(...t.flat().map(v=>v[j]))]);}
function clipCell(t,x,y){return Pin.clip(Pin.clip(Pin.clip(Pin.clip(t,0,10*x,1),0,10*(x+1),-1),1,10*y,1),1,10*(y+1),-1);}
function columns(t){const b=bounds(t),cols=new Map();for(let y=Math.floor(b[1][0]/10);y<Math.ceil(b[1][1]/10);y++)for(let x=Math.floor(b[0][0]/10);x<Math.ceil(b[0][1]/10);x++){
 let min=Infinity,max=-Infinity,n=0;for(const tr of t){const p=clipCell(tr,x,y);if(!p.length)continue;n++;for(const q of p){min=Math.min(min,q[2]);max=Math.max(max,q[2]);}}
 if(n){let lo=Math.floor(min/5)*.25,hi=Math.ceil(max/5)*.25;if(lo===hi){lo-=.25;hi+=.25;}cols.set(x+','+y,{x,y,lo,hi});}
 }return cols;}
function mergePair(a,b){const combined=new Map(a);for(const [k,q] of b){const p=combined.get(k),lo=-q.hi,hi=-q.lo;combined.set(k,p?{...p,lo:Math.min(lo,p.lo),hi:Math.max(hi,p.hi)}:{x:q.x,y:q.y,lo,hi});}return combined;}
function compress(cols){const rows=[];for(const q of [...cols.values()].sort((a,b)=>a.y-b.y||a.x-b.x)){const p=rows.at(-1);if(p&&p[1]===q.y&&p[2]===q.x&&p[3]===q.lo&&p[4]===q.hi)p[2]++;else rows.push([q.x,q.y,q.x+1,q.lo,q.hi]);}return rows;}
function verifyCoverage(t,rows){const b=bounds(t);let checked=0,uncovered=0;for(let y=Math.floor(b[1][0]/10);y<Math.ceil(b[1][1]/10);y++)for(let x=Math.floor(b[0][0]/10);x<Math.ceil(b[0][1]/10);x++){const q=rows.find(r=>r[1]===y&&r[0]<=x&&r[2]>x);for(const tr of t){for(const v of clipCell(tr,x,y)){checked++;if(!q||v[2]<q[3]*20-eps||v[2]>q[4]*20+eps)uncovered++;}}}return {checkedClippedTriangleVertices:checked,uncovered};}
function boreProfile(t,p){const c=p.map(x=>20*x),axis=2,core=Pin.radialSlab(t,c,axis,c[axis]-10-.0002,c[axis]+10+.0002),faces=[-1,1].map(sign=>{const a=c[axis]+sign*10,b=a-sign*1.9999;return {sign,...Pin.radialSlab(t,c,axis,Math.min(a,b),Math.max(a,b))};}),outside=[-1,1].map(sign=>{const a=c[axis]+sign*10.0002,b=c[axis]+sign*30;return {sign,...Pin.radialSlab(t,c,axis,Math.min(a,b),Math.max(a,b))};});
 const accepted=core.triangles>0&&core.minimumRadiusLdu>=5.8&&core.minimumRadiusLdu<=6.01&&faces.every(f=>f.triangles>0&&f.minimumRadiusLdu>=7.8&&f.minimumRadiusLdu<=8),twoSidedNarrowCoreObserved=outside.every(f=>f.minimumRadiusLdu===null||f.minimumRadiusLdu>=5.8);return {centre:p,axis:[0,0,1],depth:1,core,faces,outside,accepted,twoSidedNarrowCoreObserved,...flags};}
const rows={},data={};fs.mkdirSync(out,{recursive:true});
for(const [id,e] of Object.entries(expected)){const b=JSON.parse(Z.gunzipSync(fs.readFileSync(P.join(dir,id+'.json.gz')))),q=JSON.parse(fs.readFileSync(P.join(dir,id+'.json'))),m=L.parse(b);A.equal(b.root,'parts/'+id+'.dat');A.equal(sha(b.files[b.root]),e.root);A.equal(digest(b),e.bundle);A.deepEqual(m.center,q.center);A.deepEqual(m.size,q.size);A(q.header.some(x=>/CC BY 4\.0/.test(x)));
 const offset=mul(matrix,e.origin).map(v=>-v||0),t=triangles(m).map(r=>r.map(v=>local(v,offset))),fromPrimitive=q.observedFullPrimitiveCenters.map(p=>({centre:local(p.centre,offset).map(v=>v/20||0),axis:mul(matrix,p.axisCandidateFromPrimitiveY)}));A.equal(fromPrimitive.length,2);for(const p of fromPrimitive){A(e.centres.some(v=>v.every((x,i)=>near(x,p.centre[i]))));A(Math.abs(p.axis[2])===1&&p.axis[0]===0&&p.axis[1]===0);}
 const profile=e.centres.map(p=>boreProfile(t,p));data[id]={id,description:q.description,sourceHeader:q.header,sourceRootSha256:e.root,sourceBundleSha256:e.bundle,boundsLdu:{center:m.center,size:m.size},matrix,offset,localBounds:bounds(t),ports:profile,reflectedMate:e.mate??null};rows[id]={t,cols:columns(t)};}
const a=mergePair(rows['80267'].cols,rows['80268'].cols),b=new Map([...a].map(([k,v])=>[k,{...v,lo:-v.hi,hi:-v.lo}]));rows['80267'].cols=a;rows['80268'].cols=b;
for(const [id,r] of Object.entries(rows)){const skinRows=compress(r.cols),coverage=verifyCoverage(r.t,skinRows);A(coverage.checkedClippedTriangleVertices>0);A.equal(coverage.uncovered,0);const d={...data[id],skinRows,coverage,allBoresAccepted:data[id].ports.every(p=>p.accepted&&p.twoSidedNarrowCoreObserved),...flags};data[id]=d;console.log('COMPACT_PANEL_PORT_PROFILE '+JSON.stringify(d));fs.writeFileSync(P.join(out,id+'-profile.json'),JSON.stringify(d,null,2)+'\n');}
fs.writeFileSync(P.join(out,'result.json'),JSON.stringify({data,...flags},null,2)+'\n');

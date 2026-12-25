// Qualify genuine paired moulds against pinned official LDraw source bundles.
// Reflected column unions enlarge the independently reconstructed reservations
// of both pieces; no mirror is achieved by changing a mould's identity or by
// an improper placement matrix. No source triangles are embedded in runtime.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict'),L=require('../ldraw-preview'),{columns}=require('./cad-skin-source.cjs'),{sourcePorts,boreClear}=require('./verify-cad-body-parts.cjs');
const MATRIX=[0,0,1,0,-1,0,1,0,0],E=1e-6,hash=s=>crypto.createHash('sha256').update(s).digest('hex'),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const pairs=[
 {left:'2438',right:'2442',name:'5 × 3 × 2 corner panel',xs:[-3,-2,-1],leftHostSign:-1},
 {left:'61071',right:'61070',name:'3-hole beam fairing',xs:[-1,0,1],leftHostSign:-1},
 {left:'4527',right:'5426',name:'3 × 13 curved tapered panel',xs:[-6,6],leftHostSign:1},
 {left:'67142',right:'68196',name:'5 × 13 curved tapered panel',xs:[-6,6],leftHostSign:1}
];
function load(folder,id,name,mate,side,xs,sign){
 const b=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(folder,id+'.json.gz'))));assert.equal(b.root,'parts/'+id+'.dat');
 const g=L.parse(b),native={modelId:id,matrix:MATRIX,offset:[0,0,0],anchor:'handed genuine mould; native origin; local X=CAD Z, Y=-CAD Y, Z=CAD X',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',sourceRootSha256:hash(b.files[b.root]),sourceBundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),boundsLdu:{center:g.center,size:g.size}},
  found=sourcePorts(b,native),ports=xs.map(x=>({center:[x,0,0],axis:[0,0,1],type:'round',depth:1}));
 for(const p of ports){
   assert(found.some(q=>q.type==='round'&&Math.abs(dot(q.axis,p.axis))>1-E&&q.center.every((v,i)=>Math.abs(v-p.center[i])<E)),id+' unmatched port');
   assert(boreClear(g,native,p),id+' obstructed round bore');
 }
 return {id,mate,name:name+' '+side,side,hostSign:sign,ports,rows:columns(g.faces,MATRIX,false,true),native,faces:g.faces};
}
// Merge entire per-column intervals, then reflect the common reservation.
// This preserves each source geometry even where discretization differs.
function pairedRows(a,b){
 const byCell=new Map();
 for(const [rows,flip] of [[a,false],[b,true]])for(const [start,y,end,l,h] of rows){
   const lo=flip?-h:l,hi=flip?-l:h;
   for(let x=start;x<end;x++){
     const k=x+','+y,v=byCell.get(k);
     byCell.set(k,{x,y,lo:v?Math.min(v.lo,lo):lo,hi:v?Math.max(v.hi,hi):hi});
   }
 }
 const out=[];
 for(const v of [...byCell.values()].sort((a,b)=>a.y-b.y||a.x-b.x)){
   const prev=out.at(-1);if(prev&&prev[1]===v.y&&prev[2]===v.x&&prev[3]===v.lo&&prev[4]===v.hi)prev[2]++;else out.push([v.x,v.y,v.x+1,v.lo||0,v.hi||0]);
 }
 return [out,out.map(([x,y,end,lo,hi])=>[x,y,end,-hi||0,-lo||0])];
}
function triangleKeys(faces,reflect=false){
 const keys=[];for(let i=0;i<faces.length;i+=12){const vs=[0,3,6].map(j=>[0,1,2].map(k=>Math.round(faces[i+j+k]*1e4*(reflect&&k===0?-1:1))||0).join(',')).sort();keys.push(vs.join(';'));}
 return keys.sort();
}
function generate(folder){
 return pairs.flatMap(q=>{
   const a=load(folder,q.left,q.name,q.right,'left',q.xs,q.leftHostSign),b=load(folder,q.right,q.name,q.left,'right',q.xs,-q.leftHostSign),rows=pairedRows(a.rows,b.rows);
   const ka=triangleKeys(a.faces,true),kb=triangleKeys(b.faces),identity=ka.length===kb.length&&ka.every((k,i)=>k===kb[i]);
   assert.equal(a.faces.length,b.faces.length,q.name+' different triangle counts');assert(identity,q.name+' source counterpart reflection changed');
   return [a,b].map((m,i)=>{const {faces,...rest}=m;return {...rest,rows:rows[i],sourceTriangleReflectionExact:identity};});
 });
}
if(require.main===module){const models=generate(process.argv[2]);for(const m of models)console.log(m.id,m.mate,m.ports.length,'ports;',m.rows.length,'column runs; reflected source triangles exact?',m.sourceTriangleReflectionExact);if(process.argv[3]==='--verify'){const P=require('../parts'),R=require('../cad-native-parts');for(const m of models){assert.deepEqual(P.byId[m.id].skinRows,m.rows);assert.deepEqual(P.byId[m.id].ports,m.ports);assert.equal(P.byId[m.id].cadHandedMate,m.mate);assert.deepEqual(R.parts[m.id],m.native);}console.log('Both independent source reservations, exact mate definitions and native mappings reproduced.');}else if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(models,null,2)+'\n');}
module.exports={pairs,pairedRows,generate};

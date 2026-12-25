// Original conservative column reservations derived from pinned, licensed
// source geometry. No source triangles are stored in the runtime catalogue.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict'),L=require('../ldraw-preview'),{sourcePorts,boreClear}=require('./verify-cad-body-parts.cjs');
const MATRIX=[0,0,1,0,-1,0,1,0,0],STEP=.5,Z_STEP=.25,E=1e-7,hash=s=>crypto.createHash('sha256').update(s).digest('hex'),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),mul=(m,p)=>[0,1,2].map(i=>dot(m.slice(i*3,i*3+3),p)),round=x=>Math.round(x*1e6)/1e6||0;
const specs=[
 ['24119','Smooth 7 × 2 × 3 curved panel',[-2,2,-1],[2,2,-1]],
 ['4500','Smooth inverted 7 × 3 × 2 curved panel',[-2,2,1],[2,2,1],[0,0,1,-1,0,0,0,-1,0]],
 ['5427','Curved 3 × 9 × 2 panel',[-4,0,0],[4,0,0]],
 ['42531','9 × 2 × 3 arched mudguard',[-3,2,-1],[3,2,-1]],
 ['2509','11 × 2 × 5 arched mudguard',[-4,4,-1],[4,4,-1]],
 ['42545','13 × 2 × 5 arched mudguard',[-4,4,-1],[4,4,-1]]
];
function clip(poly,k,bound,sign){
 const out=[];if(!poly.length)return out;
 let a=poly.at(-1),da=sign*(a[k]-bound),inside=da>=-E;
 for(const b of poly){const db=sign*(b[k]-bound),next=db>=-E;
  if(next!==inside){const t=(bound-a[k])/(b[k]-a[k]);out.push(a.map((p,i)=>i===k?bound:p+t*(b[i]-p)));}
  if(next)out.push(b);a=b;da=db;inside=next;
 }
 return out;
}
function columns(faces,matrix=MATRIX,symmetric=true,deferPlane=false){
 // Clip every source triangle against each XY grid cell. A Z interval spans
 // the entire clipped projection, including any enclosed solid material.
 const cells=new Map();const include=(ix,iy,lo,hi)=>{const k=ix+','+iy,v=cells.get(k);cells.set(k,{ix,iy,lo:v?Math.min(lo,v.lo):lo,hi:v?Math.max(hi,v.hi):hi});};
 for(let i=0;i<faces.length;i+=12){
  const p=[0,3,6].map(k=>mul(matrix,Array.from(faces.slice(i+k,i+k+3))).map(x=>x/20));
  const range=k=>{const lo=Math.floor(Math.min(...p.map(v=>v[k]))/STEP+E),hi=Math.max(lo,Math.ceil(Math.max(...p.map(v=>v[k]))/STEP-E)-1);return [lo,hi];};
  const [lx,hx]=range(0),[ly,hy]=range(1);
  for(let x=lx;x<=hx;x++)for(let y=ly;y<=hy;y++){
   let q=p;q=clip(q,0,x*STEP,1);q=clip(q,0,(x+1)*STEP,-1);q=clip(q,1,y*STEP,1);q=clip(q,1,(y+1)*STEP,-1);if(!q.length)continue;
   const z=q.map(p=>p[2]),lo=Math.floor(Math.min(...z)/Z_STEP+E)*Z_STEP,hi=Math.ceil(Math.max(...z)/Z_STEP-E)*Z_STEP;
   // A triangle on a zero-thickness grid plane still occupies a small
   // conservative slab; symmetry is explicit and enlarges, never trims.
   const b=hi===lo&&!deferPlane?hi+Z_STEP:hi;include(x,y,lo,b);if(symmetric)include(-x-1,y,lo,b);
  }
 }
 if(deferPlane)for(const c of cells.values())if(c.lo===c.hi)c.hi+=Z_STEP;
 // Compress horizontal runs with exactly identical depth reservation. Keep
 // each original half-stud row so concave wheel openings are not filled.
 const rows=[];
 for(const y of [...new Set([...cells.values()].map(c=>c.iy))].sort((a,b)=>a-b)){
  const line=[...cells.values()].filter(c=>c.iy===y).sort((a,b)=>a.ix-b.ix);
  for(const v of line){const prev=rows.at(-1);if(prev&&prev[1]===y&&prev[2]===v.ix&&prev[3]===v.lo&&prev[4]===v.hi)prev[2]++;else rows.push([v.ix,y,v.ix+1,v.lo,v.hi]);}
 }
 return rows.map(r=>r.map(x=>x||0));
}
function sourceModel(folder,[id,name,a,b,m=MATRIX]){
 const file=path.join(folder,id+'.json.gz'),bundle=JSON.parse(z.gunzipSync(fs.readFileSync(file)));assert.equal(bundle.root,'parts/'+id+'.dat');
 const g=L.parse(bundle),matrix=m,
  native={modelId:id,matrix,offset:[0,0,0],anchor:id==='4500'?'symmetric panel centre; local X=CAD Z, Y=-CAD X, Z=-CAD Y':'symmetric panel centre; local X=CAD Z, Y=-CAD Y, Z=CAD X',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',sourceRootSha256:hash(bundle.files[bundle.root]),sourceBundleSha256:hash(JSON.stringify([bundle.root,Object.entries(bundle.files).sort(([a],[b])=>a.localeCompare(b))])),boundsLdu:{center:g.center,size:g.size}},
  candidates=sourcePorts(bundle,native),ports=[a,b].map(center=>({center,axis:[0,0,1],type:'round',depth:1}));
 for(const p of ports){assert(candidates.some(q=>q.type==='round'&&Math.abs(dot(q.axis,p.axis))>1-E&&p.center.every((v,i)=>Math.abs(v-q.center[i])<E)),id+' unmatched port');assert(boreClear(g,native,p),id+' obstructed bore');}
 return {id,name,ports,rows:columns(g.faces,matrix),native};
}
function generate(folder){return specs.map(s=>sourceModel(folder,s));}
if(require.main===module){const models=generate(process.argv[2]);for(const p of models)console.log(p.id,p.rows.length,'column runs, '+p.ports.length+' source-confirmed bores');if(process.argv[3]==='--verify'){const P=require('../parts'),R=require('../cad-native-parts');for(const m of models){assert.deepEqual(P.byId[m.id].skinRows,m.rows);assert.deepEqual(P.byId[m.id].ports,m.ports);assert.deepEqual(R.parts[m.id],m.native);}console.log('Exact source-derived runtime skin rows, port definitions and native maps reproduced.');}else if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(models,null,2)+'\n');}
module.exports={generate,columns,specs,STEP,Z_STEP};

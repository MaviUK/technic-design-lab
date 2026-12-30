/* Research-only exact triangle-union topology normalization. Split source
 * edges at exactly collinear existing decoded vertices; remove only exact
 * duplicate/zero-area faces; orient edge-connected components. No
 * approximate welding, gap filling, new surface, or solid-fit certificate. */
'use strict';
const Top=require('./cad-native-source-topology'),key=p=>p.map(x=>Object.is(x,-0)?0:x).join(','),pair=(a,b)=>a<b?a+':'+b:b+':'+a,sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nonzero=v=>v.some(x=>x!==0n),dv=new DataView(new ArrayBuffer(8));
function binary(x){if(!Number.isFinite(x))throw Error('Nonfinite native coordinate');if(x===0)return [0n,0];dv.setFloat64(0,x,false);const hi=dv.getUint32(0),lo=dv.getUint32(4),sign=hi>>>31?-1n:1n,e=(hi>>>20)&2047,m=(BigInt(hi&0xfffff)<<32n)|BigInt(lo);let odd=e?((1n<<52n)|m):m,p=e?e-1023-52:-1074;while((odd&1n)===0n){odd>>=1n;p++;}return [sign*odd,p];}
function exactCoordinates(points){const enc=points.map(p=>p.map(binary));let scale=0;for(const p of enc)for(const [m,e] of p)if(m&&e<scale)scale=e;return enc.map(p=>p.map(([m,e])=>m===0n?0n:m<<BigInt(e-scale)));}
function normalize(faces,{maxCandidates=12_000_000,maxTriangles=200_000}={}){if(!faces?.length||faces.length%12)throw Error('Invalid decoded native triangles');
 const original=Top.inspect(faces),points=[],ids=new Map(),raw=[],vertices=p=>{const k=key(p);if(!ids.has(k)){ids.set(k,points.length);points.push(p);}return ids.get(k);};
 for(let i=0;i<faces.length;i+=12)raw.push([0,3,6].map(j=>vertices([faces[i+j],faces[i+j+1],faces[i+j+2]])));
 const exact=exactCoordinates(points),collinear=(a,b,c)=>!nonzero(cross(sub(exact[b],exact[a]),sub(exact[c],exact[a]))),seen=new Set(),tri=[];let exactZero=0,exactDuplicates=0;
 for(const t of raw){if(new Set(t).size!==3||collinear(...t)){exactZero++;continue;}const k=t.slice().sort((a,b)=>a-b).join(':');if(seen.has(k)){exactDuplicates++;continue;}seen.add(k);tri.push(t);}
 const sorted=[0,1,2].map(k=>points.map((p,i)=>i).sort((a,b)=>points[a][k]-points[b][k]||a-b)),lower=(list,k,x)=>{let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(points[list[m]][k]<x)lo=m+1;else hi=m;}return lo;},cache=new Map();let candidates=0,splitEdges=0,insertedOccurrences=0;const flags={physicalFitCertified:false,solidContainmentCertified:false,selfIntersectionCertified:false,sourceModelModified:false,releaseEligible:false};
 const withheld=reason=>({original,normalized:null,reason,exactZero,exactDuplicates,candidates,splitEdges,insertedOccurrences,...flags});
 function edge(a,b){const k=pair(a,b);if(!cache.has(k)){let [u,v]=a<b?[a,b]:[b,a],axis=[0,1,2].sort((i,j)=>Math.abs(points[v][j]-points[u][j])-Math.abs(points[v][i]-points[u][i]))[0],min=Math.min(points[u][axis],points[v][axis]),max=Math.max(points[u][axis],points[v][axis]),list=sorted[axis],middle=[];for(let i=lower(list,axis,min);i<list.length&&points[list[i]][axis]<max;i++){const w=list[i],p=points[w];if(p[axis]<=min)continue;if(++candidates>maxCandidates)throw Error('exact-candidate-budget');if([0,1,2].some(j=>p[j]<Math.min(points[u][j],points[v][j])||p[j]>Math.max(points[u][j],points[v][j])))continue;if(collinear(u,v,w))middle.push(w);}
  middle.sort((a,b)=>(points[v][axis]>=points[u][axis]?1:-1)*(points[a][axis]-points[b][axis]));if(middle.length)splitEdges++;cache.set(k,middle);}
  const r=cache.get(k);return a<b?r:r.slice().reverse();}
 const triangles=[],hasArea=p=>p.length>=3&&p.some((x,i)=>!collinear(x,p[(i+1)%p.length],p[(i+2)%p.length]));
 try{for(const t of tri){const poly=[];for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],middle=edge(a,b);poly.push(a,...middle);insertedOccurrences+=middle.length;}
  // Convex exact source triangle boundary: removing a non-collinear ear
  // whose remainder has area partitions the same triangle without adding
  // a centroid or moving any vertex. Every original edge subdivision stays.
  while(poly.length>3){let found=false;for(let i=0;i<poly.length;i++){const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];if(collinear(a,b,c))continue;const next=poly.slice(0,i).concat(poly.slice(i+1));if(!hasArea(next))continue;triangles.push([a,b,c]);poly.splice(i,1);found=true;break;}if(!found)throw Error('degenerate-exact-ear');if(triangles.length>maxTriangles)throw Error('exact-triangle-budget');}
  if(!hasArea(poly))throw Error('degenerate-exact-remainder');triangles.push(poly);if(triangles.length>maxTriangles)throw Error('exact-triangle-budget');
 }}catch(e){if(['exact-candidate-budget','exact-triangle-budget','degenerate-exact-ear','degenerate-exact-remainder'].includes(e.message))return withheld(e.message);throw e;}
 const edges=new Map();for(const [i,t] of triangles.entries())for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],k=pair(a,b),r=edges.get(k)??[];r.push({i,forward:a<b});edges.set(k,r);}
 const adj=triangles.map(()=>[]);for(const r of edges.values())if(r.length===2){const a=r[0],b=r[1],flip=a.forward===b.forward?1:0;adj[a.i].push([b.i,flip]);adj[b.i].push([a.i,flip]);}
 const orientation=new Int8Array(triangles.length).fill(-1);let orientationConflicts=0,flipped=0;for(let i=0;i<triangles.length;i++){if(orientation[i]>=0)continue;orientation[i]=0;const q=[i];while(q.length){const j=q.pop();for(const [k,d] of adj[j]){const want=orientation[j]^d;if(orientation[k]<0){orientation[k]=want;q.push(k);}else if(orientation[k]!==want)orientationConflicts++;}}}
 const normalizedFaces=[];for(const [i,t] of triangles.entries()){const row=orientation[i]?[t[0],t[2],t[1]]:t;if(orientation[i])flipped++;for(const j of row)normalizedFaces.push(...points[j]);normalizedFaces.push(0,0,0);}
 return {original,normalized:Top.inspect(normalizedFaces),reason:null,exactZero,exactDuplicates,candidates,splitEdges,insertedOccurrences,flipped,orientationConflicts,originalUniqueVertices:points.length,newVertices:0,exactExistingVertexPartitions:true,noNewSurface:true,...flags};
}
module.exports=Object.freeze({normalize,exactCoordinates});

/* Native source triangle combinatorial topology diagnostic. Exact decoded
 * coordinates are used, not repaired or epsilon-welded. It is deliberately
 * NOT a solid, self-intersection, actual material, or physical fit proof. */
'use strict';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),key=a=>a.map(x=>Object.is(x,-0)?0:x).join(','),pair=(a,b)=>a<b?a+':'+b:b+':'+a;
function inspect(faces){
 if(!faces?.length||faces.length%12)throw Error('Expected decoded native triangle source.');
 const vertices=[],ids=new Map(),tri=[],edges=new Map(),links=new Map(),seen=new Set();let degenerate=0,duplicate=0;
 const vertex=p=>{const k=key(p);if(!ids.has(k)){ids.set(k,vertices.length);vertices.push(p);}return ids.get(k);};
 for(let i=0;i<faces.length;i+=12){const ps=[0,3,6].map(j=>[faces[i+j],faces[i+j+1],faces[i+j+2]]);if(ps.flat().some(x=>!Number.isFinite(x)))throw Error('Nonfinite source coordinate.');const q=ps.map(vertex);if(new Set(q).size!==3||Math.hypot(...cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])))<=1e-12){degenerate++;continue;}
  const k=q.slice().sort((a,b)=>a-b).join(':');if(seen.has(k)){duplicate++;continue;}seen.add(k);const n=tri.length;tri.push(q);
  for(let a=0;a<3;a++){const x=q[a],y=q[(a+1)%3],z=q[(a+2)%3],k=pair(x,y),row=edges.get(k)??[];row.push({face:n,forward:x<y});edges.set(k,row);const v=links.get(x)??[];v.push([y,z]);links.set(x,v);}
 }
 let boundaryEdges=0,nonManifoldEdges=0,windingConflicts=0;const adjacent=tri.map(()=>[]);
 for(const r of edges.values()){if(r.length===1)boundaryEdges++;else if(r.length!==2)nonManifoldEdges++;if(r.length===2&&r[0].forward===r[1].forward)windingConflicts++;if(r.length>1)for(let j=1;j<r.length;j++){adjacent[r[0].face].push(r[j].face);adjacent[r[j].face].push(r[0].face);}}
 let badVertexLinks=0;
 for(const row of links.values()){const near=new Map(),seenLinks=new Set();let bad=false;for(const [a,b] of row){const k=pair(a,b);if(seenLinks.has(k))bad=true;seenLinks.add(k);for(const [u,v] of [[a,b],[b,a]]){const q=near.get(u)??[];q.push(v);near.set(u,q);}}if([...near.values()].some(q=>q.length!==2))bad=true;const start=near.keys().next().value,visited=new Set([start]),q=[start];while(q.length){for(const b of near.get(q.pop())??[])if(!visited.has(b)){visited.add(b);q.push(b);}}if(visited.size!==near.size)bad=true;if(bad)badVertexLinks++;}
 const visited=new Set(),components=[];for(let i=0;i<tri.length;i++){if(visited.has(i))continue;const queue=[i],subtri=[];visited.add(i);while(queue.length){const j=queue.pop();subtri.push(j);for(const k of adjacent[j])if(!visited.has(k)){visited.add(k);queue.push(k);}}const o=vertices[tri[i][0]],volume6=subtri.reduce((n,j)=>{const p=tri[j].map(x=>sub(vertices[x],o));return n+dot(p[0],cross(p[1],p[2]));},0);components.push({triangles:subtri.length,signedVolume:volume6/6});}
 const zeroVolumeComponents=components.filter(c=>Math.abs(c.signedVolume)<=1e-9).length,closedOrientedManifold=tri.length>0&&!degenerate&&!duplicate&&!boundaryEdges&&!nonManifoldEdges&&!windingConflicts&&!badVertexLinks&&!zeroVolumeComponents;
 return {sourceTriangles:faces.length/12,uniqueNondegenerateTriangles:tri.length,vertices:vertices.length,edges:edges.size,degenerate,duplicate,boundaryEdges,nonManifoldEdges,windingConflicts,badVertexLinks,zeroVolumeComponents,components,closedOrientedManifold,selfIntersectionCertified:false,solidContainmentCertified:false,physicalFitCertified:false};
}
module.exports=Object.freeze({inspect});

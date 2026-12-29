'use strict';
// Exact dyadic arithmetic on the stored binary64 mesh vertices and sampled
// record transforms. Distinguishes strict triangle separation and exact
// support contact from unresolved/crossing surfaces; no solid-fit claim.
const view=new DataView(new ArrayBuffer(8));
function normal(n,e){if(n===0n)return {n:0n,e:0};while((n&1n)===0n){n>>=1n;e++;}return {n,e};}
function exact(x){if(!Number.isFinite(x))throw Error('Nonfinite source coordinate');view.setFloat64(0,x,false);const hi=view.getUint32(0,false),lo=view.getUint32(4,false),exp=(hi>>>20)&2047,frac=(BigInt(hi&0xfffff)<<32n)|BigInt(lo),m=exp?frac+(1n<<52n):frac;return normal((hi>>>31)?-m:m,exp?exp-1075:-1074);}
function add(a,b){if(!a.n)return b;if(!b.n)return a;const e=Math.min(a.e,b.e);return normal((a.n<<BigInt(a.e-e))+(b.n<<BigInt(b.e-e)),e);}
const neg=a=>({n:-a.n,e:a.e}),sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>normal(a.n*b.n,a.e+b.e),cmp=(a,b)=>{const n=sub(a,b).n;return n<0n?-1:n>0n?1:0;},describe=a=>({numerator:a.n.toString(),powerOfTwo:a.e}),approx=a=>{if(!a.n)return 0;const abs=a.n<0n?-a.n:a.n,k=Math.max(0,abs.toString(2).length-53),n=Number(abs>>BigInt(k))*2**(a.e+k);return a.n<0n?-n:n;};

const vsub=(a,b)=>a.map((x,i)=>sub(x,b[i])),dot=(a,b)=>a.reduce((n,x,i)=>add(n,mul(x,b[i])),exact(0)),cross=(a,b)=>[sub(mul(a[1],b[2]),mul(a[2],b[1])),sub(mul(a[2],b[0]),mul(a[0],b[2])),sub(mul(a[0],b[1]),mul(a[1],b[0]))],zero=v=>v.every(x=>!x.n);
function tri(p){const edges=p.map((a,i)=>vsub(p[(i+1)%3],a)),normal=cross(edges[0],edges[1]);return {p,edges,normal,valid:!zero(normal)};}
function interval(t,axis){const p=t.p.map(q=>dot(q,axis));return {min:p.reduce((a,b)=>cmp(a,b)<0?a:b),max:p.reduce((a,b)=>cmp(a,b)>0?a:b)};}
function straddle(a,b){const d=b.p.map(p=>dot(vsub(p,a.p[0]),a.normal).n);return d.some(n=>n>0n)&&d.some(n=>n<0n);}
function classify(a,b){
 const A=tri(a),B=tri(b);if(!A.valid||!B.valid)return {status:'degenerate-unresolved',physicalFitCertified:false};
 const axes=[A.normal,B.normal,...A.edges.flatMap(u=>B.edges.map(v=>cross(u,v))),...A.edges.map(u=>cross(A.normal,u)),...B.edges.map(u=>cross(B.normal,u))];let touch=null;
 for(let i=0;i<axes.length;i++){const ax=axes[i];if(zero(ax))continue;const u=interval(A,ax),v=interval(B,ax),ab=cmp(u.max,v.min),ba=cmp(v.max,u.min);if(ab<0||ba<0)return {status:'strict-exact-separation',axis:i,orientation:ab<0?'a-before-b':'b-before-a',physicalFitCertified:false};
  if((ab===0||ba===0)&&(cmp(u.min,u.max)!==0||cmp(v.min,v.max)!==0))touch??={axis:i,orientation:ab===0?'a-before-b':'b-before-a'};
 }
 if(touch)return {status:'exact-support-touch',...touch,physicalFitCertified:false};
 const plane=dot(vsub(B.p[0],A.p[0]),A.normal);if(zero(cross(A.normal,B.normal))&&!plane.n)return {status:'coplanar-unresolved',physicalFitCertified:false};
 return {status:straddle(A,B)&&straddle(B,A)?'both-plane-straddling-unresolved':'other-unresolved',physicalFitCertified:false};
}
function fromRecord(r,mesh){
 const mat=r.matrix.map(exact),pos=r.position.map(exact),faces=mesh.faces;if(mat.length!==9||pos.length!==3||!faces.length||faces.length%12)throw Error('Invalid complete source transform');
 const vertex=new Map(),cache=new Map(),point=(i)=>{const p=[faces[i],faces[i+1],faces[i+2]],key=p.join('/');if(vertex.has(key))return vertex.get(key);const v=p.map(exact),q=pos.map((x,j)=>v.reduce((n,w,k)=>add(n,mul(w,mat[3*j+k])),x));vertex.set(key,q);return q;};
 return idx=>{if(!Number.isInteger(idx)||idx<0||idx>=faces.length/12)throw Error('Source triangle identity');if(!cache.has(idx))cache.set(idx,[0,3,6].map(j=>point(idx*12+j)));return cache.get(idx);};
}
const xyz=p=>p.map(v=>v.map(exact));
module.exports=Object.freeze({classify,fromRecord,xyz});

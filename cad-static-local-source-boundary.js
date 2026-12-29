'use strict';
// Exact stored binary64 transform and one-sided support certificate.
// No solid noncontainment, fit, or continuous-motion claim.
const view=new DataView(new ArrayBuffer(8));
function normal(n,e){if(n===0n)return {n:0n,e:0};while((n&1n)===0n){n>>=1n;e++;}return {n,e};}
function exact(x){if(!Number.isFinite(x))throw Error('Nonfinite source coordinate');view.setFloat64(0,x,false);const hi=view.getUint32(0,false),lo=view.getUint32(4,false),exp=(hi>>>20)&2047,frac=(BigInt(hi&0xfffff)<<32n)|BigInt(lo),m=exp?frac+(1n<<52n):frac;return normal((hi>>>31)?-m:m,exp?exp-1075:-1074);}
function add(a,b){if(!a.n)return b;if(!b.n)return a;const e=Math.min(a.e,b.e);return normal((a.n<<BigInt(a.e-e))+(b.n<<BigInt(b.e-e)),e);}
const neg=a=>({n:-a.n,e:a.e}),sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>normal(a.n*b.n,a.e+b.e),cmp=(a,b)=>{const n=sub(a,b).n;return n<0n?-1:n>0n?1:0;},describe=a=>({numerator:a.n.toString(),powerOfTwo:a.e}),approx=a=>{if(!a.n)return 0;const abs=a.n<0n?-a.n:a.n,k=Math.max(0,abs.toString(2).length-53),n=Number(abs>>BigInt(k))*2**(a.e+k);return a.n<0n?-n:n;};

function data(record,mesh){
 if(!record||!Array.isArray(record.matrix)||record.matrix.length!==9||!Array.isArray(record.position)||record.position.length!==3||!mesh?.faces?.length||mesh.faces.length%12)throw Error('Missing complete exact source mesh');
 const m=record.matrix.map(exact),t=record.position.map(exact),cache=new Map(),min=[null,null,null],max=[null,null,null],tri=[];const a=mesh.faces;
 function point(x,y,z){const k=[x,y,z].join('/');if(cache.has(k))return cache.get(k);const v=[x,y,z].map(exact),q=t.map((p,i)=>v.reduce((r,w,j)=>add(r,mul(w,m[3*i+j])),p));for(let i=0;i<3;i++){if(min[i]===null||cmp(q[i],min[i])<0)min[i]=q[i];if(max[i]===null||cmp(q[i],max[i])>0)max[i]=q[i];}cache.set(k,q);return q;}
 for(let i=0;i<a.length;i+=12)tri.push([0,3,6].map(j=>point(a[i+j],a[i+j+1],a[i+j+2])));return {tri,min,max};
}
function proof(a,am,b,bm){
 const A=data(a,am),B=data(b,bm);let strict=0,boundary=0;const unresolved=[],contacts={};
 for(let i=0;i<A.tri.length;i++){const q=A.tri[i],planes=[];for(let d=0;d<3;d++){for(const [sign,p] of [[-1,B.min[d]],[1,B.max[d]]]){const c=q.map(v=>cmp(v[d],p)*sign);if(c.every(v=>v>=0))planes.push({d,sign,strict:c.every(v=>v>0),p});}}
  if(planes.some(p=>p.strict))strict++;else if(planes.length){boundary++;const x=planes[0],k=x.d+':'+x.sign+':'+JSON.stringify(describe(x.p));contacts[k]=(contacts[k]??0)+1;}else if(unresolved.length<1000000)unresolved.push(i);
 }
 return {schema:'technic-exact-local-source-boundary-v1',pair:[a.id,b.id],eligible:!unresolved.length, status:unresolved.length?'unresolved-source-surface':boundary?'exact-local-boundary-only':'strict-local-source-separation',strictTriangles:strict,boundaryTriangles:boundary,unresolvedTriangles:unresolved.length,unresolvedIds:unresolved.slice(0,25),planes:contacts,physicalFitCertified:false,solidNoncontainmentCertified:false,sourceRunningFitCertified:false};
}
module.exports=Object.freeze({proof});

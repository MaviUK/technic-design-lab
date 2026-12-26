/* Continuous fixed-orientation translation against static source triangle
 * surfaces. Separating axes do not change under translation, so their
 * contact intervals can be intersected over the whole trajectory. This is
 * not a closed-solid, manufactured-fit, force, rotation or hand-access proof. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./cad-source-surface'):root.TechnicSourceSurface);if(l)module.exports=p;else root.TechnicSourceTranslation=p;})(typeof globalThis!=='undefined'?globalThis:this,function(S){'use strict';
const E=1e-8,schema='technic-source-translation-v1',flags=Object.freeze({physicalFitCertified:false,solidContainmentAccepted:false,matingDeformationAccepted:false,sourceAssemblyAccepted:false,independentCADAccepted:false}),policy=Object.freeze({maxPairTests:1000000,maxTriangles:100000,maxTravelLdu:6000}),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a),vector=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
function trajectory(d){if(!vector(d)||length(d)<=E||length(d)>policy.maxTravelLdu)throw Error('Invalid bounded nonzero translation.');return d;}
function sweptBox(b,d){return {min:b.min.map((n,i)=>n+Math.min(0,d[i])),max:b.max.map((n,i)=>n+Math.max(0,d[i]))};}
const disjoint=(a,b)=>a.min.some((n,i)=>n>b.max[i]+E||b.min[i]>a.max[i]+E);
function interval(a,b,d){
 if(!a.valid||!b.valid)return null;
 if(disjoint(a,sweptBox(b,d)))return null;
 let lo=0,hi=1;
 const axis=v=>{const len=length(v);if(len<E)return true;const n=v.map(x=>x/len),ap=a.v.map(p=>dot(n,p)),bp=b.v.map(p=>dot(n,p)),v0=dot(n,d),lower=Math.min(...ap)-Math.max(...bp)-E,upper=Math.max(...ap)-Math.min(...bp)+E;
 // Treat only exact zero as static; a slow crossing must not be lost.
 if(v0===0)return lower<=0&&upper>=0;
 const t0=lower/v0,t1=upper/v0;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));return lo<=hi;
 };
 if(!axis(a.normal)||!axis(b.normal))return null;
 for(const x of a.edges)for(const y of b.edges)if(!axis(cross(x,y)))return null;
 // Extra coplanar axes prevent false overlap for separated coplanar triangles.
 for(const x of a.edges)if(!axis(cross(a.normal,x)))return null;
 for(const y of b.edges)if(!axis(cross(b.normal,y)))return null;
 return {entryT:Math.max(0,lo),exitT:Math.min(1,hi)};
}
function sweptTriangle(fixed,moving,d){trajectory(d);if(![fixed,moving].every(t=>Array.isArray(t)&&t.length===3&&t.every(vector)))throw Error('Finite source triangles required.');return interval(S.triangle(fixed),S.triangle(moving),d);}
function meshTriangles(v){if(!Array.isArray(v)||v.length<1||v.length>policy.maxTriangles||v.some(t=>!Array.isArray(t)||t.length!==3||!t.every(vector)))throw Error('Bounded finite source triangles required.');return v;}
function prepare(triangles){meshTriangles(triangles);const index=S.index(triangles);if(!index.triangles.length)throw Error('No nondegenerate source surfaces.');return index;}
function examine(index,moving,d,{maxPairTests=policy.maxPairTests,maxMovingTriangles=policy.maxTriangles,classifyContact=null}={}){
 trajectory(d);meshTriangles(moving);if(!index||!Array.isArray(index.triangles)||!index.triangles.length||typeof index.query!=='function'||!Number.isInteger(maxPairTests)||maxPairTests<1||maxPairTests>policy.maxPairTests||!Number.isInteger(maxMovingTriangles)||maxMovingTriangles<1||maxMovingTriangles>policy.maxTriangles||(classifyContact!==null&&typeof classifyContact!=='function'))throw Error('Invalid source translation index or budget.');
 let testedPairs=0,movingTriangles=0,conditionalContacts=0;
 for(const v of moving){const b=S.triangle(v);if(!b.valid)continue;if(movingTriangles===maxMovingTriangles)return {schema,status:'budget-withheld',testedPairs,movingTriangles,conditionalContacts,contact:null,...flags};movingTriangles++;const box=sweptBox(b,d);for(const a of index.query(box,E)){if(disjoint(a,box))continue;if(testedPairs===maxPairTests)return {schema,status:'budget-withheld',testedPairs,movingTriangles,conditionalContacts,contact:null,...flags};testedPairs++;const contact=interval(a,b,d);if(contact){if(classifyContact&&classifyContact(a,b,d,contact)===true){conditionalContacts++;continue;}return {schema,status:'source-surface-contact',testedPairs,movingTriangles,conditionalContacts,contact,...flags};}}}
 if(!movingTriangles)throw Error('No nondegenerate moving source surfaces.');
 return {schema,status:conditionalContacts?'conditional-source-surface-contact-only':'no-continuous-source-surface-contact-observed',testedPairs,movingTriangles,conditionalContacts,contact:null,...flags};
}
return Object.freeze({schema,flags,policy,sweptBox,sweptTriangle,prepare,examine});
});

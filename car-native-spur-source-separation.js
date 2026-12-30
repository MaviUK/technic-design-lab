'use strict';
/* Conservative projection of the exact pinned native gear source triangles.
 * Each continuous angular interval is certified only when every projected
 * triangle pair is separated by more than their combined maximum movement.
 * Projection overlap is a withholding result, never proof of physical clash. */
const B=require('./cad-bridge'),R=require('./cad-native-raster'),H=require('./car-access-sha256');
const EPS=1e-6,PI=Math.PI,rad=x=>x*PI/180,dist2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2,sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],orient=(a,b,c)=>cross(sub(b,a),sub(c,a)),flags={physicalFitCertified:false,runningDriveAccepted:false,loadedMotionCertified:false};
const bound=t=>({min:[Math.min(...t.map(p=>p[0])),Math.min(...t.map(p=>p[1]))],max:[Math.max(...t.map(p=>p[0])),Math.max(...t.map(p=>p[1]))]});
function pointSegment(p,a,b){const v=sub(b,a),d=dot(v,v);if(d<EPS*EPS)return dist2(p,a);const t=Math.max(0,Math.min(1,dot(sub(p,a),v)/d));return dist2(p,[a[0]+t*v[0],a[1]+t*v[1]]);}
function inTriangle(p,t){const area=orient(...t);if(Math.abs(area)<=EPS*EPS)return false;const r=t.map((a,i)=>orient(a,t[(i+1)%3],p));return area>0?r.every(x=>x>=-EPS*EPS):r.every(x=>x<=EPS*EPS);}
function distance(t,u){if(t.some(p=>inTriangle(p,u))||u.some(p=>inTriangle(p,t)))return 0;let best=Infinity;
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){const a=t[i],b=t[(i+1)%3],c=u[j],d=u[(j+1)%3],x=orient(a,b,c),y=orient(a,b,d),z=orient(c,d,a),w=orient(c,d,b);if(x*y<0&&z*w<0)return 0;best=Math.min(best,pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));}
 return Math.sqrt(best);}
const rotation=(t,angle,offset)=>{const c=Math.cos(angle),s=Math.sin(angle);return t.map(p=>[offset[0]+c*p[0]-s*p[1],offset[1]+s*p[0]+c*p[1]]);};
function source(part,meshes){
 const raw={id:'exact-gear-source',part,position:[0,0,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},r=B.exportModel([raw]).records[0],mesh=meshes.get(r.modelId);if(!mesh?.faces?.length)throw Error('Mapped gear source missing: '+part);
 const m=R.recordMesh(r,mesh,0),triangles=new Map(),verts=m.vertices.map(v=>v.slice(0,2));for(let i=0;i<m.triangles.length;i+=3){const t=[0,1,2].map(j=>verts[m.triangles[i+j]]),key=JSON.stringify(t.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]));if(!triangles.has(key))triangles.set(key,t);}
 const radius=Math.max(...verts.map(p=>Math.hypot(...p)));if(!Number.isFinite(radius)||radius<.3||radius>4)throw Error('Unexpected native gear source extent: '+radius);
 return {part,model:r.modelId,radius,triangles:[...triangles.values()],meshHash:H.hash(JSON.stringify(Array.from(mesh.faces))),sourceFaces:m.triangles.length/3};
}
function check(a,b,delta,phase,mid,half){
 const reach=(a.radius+b.radius)*half+EPS,px=delta[0],py=delta[1],at=a.triangles.map(t=>{const p=rotation(t,mid,[0,0]);return {p,b:bound(p)};}),bt=b.triangles.map(t=>{const p=rotation(t,-mid+phase,[px,py]);return {p,b:bound(p)};});
 const step=.22,grid=new Map(),range=b=>[b.min.map(x=>Math.floor(x/step)),b.max.map(x=>Math.floor(x/step))],key=(i,j)=>i+':'+j;
 for(const [i,t] of bt.entries()){const [lo,hi]=range(t.b);for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++){const k=key(x,y),v=grid.get(k)||[];v.push(i);grid.set(k,v);}}
 let comparisons=0,min=null;for(const t of at){const ext={min:t.b.min.map(x=>x-reach),max:t.b.max.map(x=>x+reach)},[lo,hi]=range(ext),ids=new Set();for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(const i of grid.get(key(x,y))||[])ids.add(i);for(const i of ids){const q=bt[i];if(q.b.min.some((x,j)=>x>ext.max[j]||q.b.max[j]<ext.min[j]))continue;comparisons++;const d=distance(t.p,q.p);if(d<=reach){if(d<=EPS)return {safe:false,projectionOverlap:true,distance:d,reach,comparisons};min=min===null?d:Math.min(min,d);}}}
 return {safe:min===null,projectionOverlap:false,distance:min,reach,comparisons};
}
function continuous(a,b,delta,phaseDegrees,{maxDepth=11,maxIntervals=22000}={}){
 if(a.part!=='4019'||b.part!=='4019'||Math.abs(Math.hypot(...delta)-2)>EPS||!Number.isFinite(phaseDegrees))throw Error('Only exact nominal 16T equal pitch pair is evaluated');
 const phase=rad(phaseDegrees),stats={intervals:0,certifiedIntervals:0,triangularPairChecks:0,maxDepth:0,maxBoundStuds:0};const stack=Array.from({length:32},(_,i)=>[i*2*PI/32,(i+1)*2*PI/32,0]).reverse();
 while(stack.length){const [lo,hi,depth]=stack.pop(),m=(lo+hi)/2,r=check(a,b,delta,phase,m,(hi-lo)/2);stats.intervals++;stats.maxDepth=Math.max(stats.maxDepth,depth);stats.triangularPairChecks+=r.comparisons;if(r.safe){stats.certifiedIntervals++;stats.maxBoundStuds=Math.max(stats.maxBoundStuds,r.reach);continue;}
  if(r.projectionOverlap||depth===maxDepth||stats.intervals>=maxIntervals)return {eligible:false,reason:r.projectionOverlap?'Exact projected source triangles overlap at a tested pose; source clearance unproved.':'Continuous source interval bound could not be certified.',phaseDegrees,delta,angleDegrees:m*180/PI,intervalDegrees:[lo*180/PI,hi*180/PI],details:r,stats,...flags};
  stack.push([m,hi,depth+1],[lo,m,depth+1]);
 }
 return {eligible:true,scope:'Conservative continuous nonintersection of projected full pinned native source triangles over a full nominal counterrotating revolution. No loaded tooth contact, torque, fit, or physical gear tolerance.',phaseDegrees,delta,sourcePairContinuousSurfaceSeparation:true,sourceModelHashes:[a.meshHash,b.meshHash],stats,...flags};
}
function study(meshes,delta=[2,0],progress=()=>{}){const a=source('4019',meshes),b=a,phases=[0,11.25,5.625,16.875,2.8125,8.4375,14.0625,19.6875],rows=[];for(const phase of phases){let overlap=null;for(let i=0;i<32;i++){const angle=i*2*PI/32,r=check(a,b,delta,rad(phase),angle,0);if(!r.safe){overlap={angleDegrees:angle*180/PI,...r};break;}}const result=overlap?{eligible:false,phaseDegrees:phase,reason:'Sampled projected source overlap',overlap,...flags}:continuous(a,b,delta,phase);rows.push(result);progress({phase,eligible:result.eligible,reason:result.reason??null,intervals:result.stats?.intervals??0});if(result.eligible&&phase===0)break;}
 return {source:{model:a.model,meshHash:a.meshHash,sourceFaces:a.sourceFaces,projectedTriangles:a.triangles.length,radiusStuds:a.radius},delta,rows,cardinalNeutralAccepted:rows.some(r=>r.eligible&&r.phaseDegrees===0),requiredNonCardinalPhase:rows.find(r=>r.eligible&&r.phaseDegrees!==0)?.phaseDegrees??null,...flags};
}
module.exports={source,check,continuous,study,distance};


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
function check(a,b,delta,phase,mid,half,ratio){
 const reach=(a.radius+b.radius*ratio)*half+EPS,px=delta[0],py=delta[1],at=a.triangles.map(t=>{const p=rotation(t,mid,[0,0]);return {p,b:bound(p)};}),bt=b.triangles.map(t=>{const p=rotation(t,-mid*ratio+phase,[px,py]);return {p,b:bound(p)};});
 const step=.22,grid=new Map(),range=b=>[b.min.map(x=>Math.floor(x/step)),b.max.map(x=>Math.floor(x/step))],key=(i,j)=>i+':'+j;
 for(const [i,t] of bt.entries()){const [lo,hi]=range(t.b);for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++){const k=key(x,y),v=grid.get(k)||[];v.push(i);grid.set(k,v);}}
 let comparisons=0,min=null;for(const t of at){const ext={min:t.b.min.map(x=>x-reach),max:t.b.max.map(x=>x+reach)},[lo,hi]=range(ext),ids=new Set();for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(const i of grid.get(key(x,y))||[])ids.add(i);for(const i of ids){const q=bt[i];if(q.b.min.some((x,j)=>x>ext.max[j]||q.b.max[j]<ext.min[j]))continue;comparisons++;const d=distance(t.p,q.p);if(d<=reach){if(d<=EPS)return {safe:false,projectionOverlap:true,distance:d,reach,comparisons};min=min===null?d:Math.min(min,d);}}}
 return {safe:min===null,projectionOverlap:false,distance:min,reach,comparisons};
}
function continuous(a,b,delta,phaseDegrees,{maxDepth=12,maxIntervals=48000}={}){
 if(!Number.isInteger(a.teeth)||!Number.isInteger(b.teeth)||a.teeth<1||b.teeth<1||Math.abs(Math.hypot(...delta)-(a.teeth+b.teeth)/16)>EPS||!Number.isFinite(phaseDegrees))throw Error('Exact nominal gear centre distance and tooth counts required');
 const gcd=(a,b)=>b?gcd(b,a%b):a,ratio=a.teeth/b.teeth,period=2*PI*b.teeth/gcd(a.teeth,b.teeth),intervalCount=Math.max(32,Math.ceil(period/(2*PI)*32));
 const phase=rad(phaseDegrees),stats={intervals:0,certifiedIntervals:0,triangularPairChecks:0,maxDepth:0,maxBoundStuds:0};const stack=Array.from({length:intervalCount},(_,i)=>[i*period/intervalCount,(i+1)*period/intervalCount,0]).reverse();
 while(stack.length){const [lo,hi,depth]=stack.pop(),m=(lo+hi)/2,r=check(a,b,delta,phase,m,(hi-lo)/2,ratio);stats.intervals++;stats.maxDepth=Math.max(stats.maxDepth,depth);stats.triangularPairChecks+=r.comparisons;if(r.safe){stats.certifiedIntervals++;stats.maxBoundStuds=Math.max(stats.maxBoundStuds,r.reach);continue;}
  if(r.projectionOverlap||depth===maxDepth||stats.intervals>=maxIntervals)return {eligible:false,reason:r.projectionOverlap?'Exact projected source triangles overlap at a tested pose; source clearance unproved.':'Continuous source interval bound could not be certified.',phaseDegrees,delta,angleDegrees:m*180/PI,intervalDegrees:[lo*180/PI,hi*180/PI],details:r,stats,...flags};
  stack.push([m,hi,depth+1],[lo,m,depth+1]);
 }
 return {eligible:true,scope:'Conservative continuous nonintersection of projected full pinned native source triangles over the full common unequal-ratio nominal counterrotation cycle. No loaded tooth contact, torque, fit, or physical gear tolerance.',phaseDegrees,delta,ratio,periodDegrees:period*180/PI,sourcePairContinuousSurfaceSeparation:true,sourceModelHashes:[a.meshHash,b.meshHash],stats,...flags};
}

function nativeSource(id,teeth,m,rootHash,closureHash){
 const verts=[],triangles=new Map();for(let i=0;i<m.faces.length;i+=12){const t=[0,3,6].map(j=>[m.faces[i+j]/20,-m.faces[i+j+1]/20]);verts.push(...t);const key=JSON.stringify(t.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]));if(!triangles.has(key))triangles.set(key,t);}
 const radius=Math.max(...verts.map(v=>Math.hypot(...v)));if(!Number.isFinite(radius)||radius<.3||radius>4)throw Error('Unexpected gear extent');
 return {part:id,model:id,teeth,radius,triangles:[...triangles.values()],meshHash:H.hash(JSON.stringify(Array.from(m.faces))),sourceFaces:m.faces.length/12,rootHash,closureHash};
}
function study(a,b,delta=[0,(a.teeth+b.teeth)/16],progress=()=>{}){
 const gcd=(a,b)=>b?gcd(b,a%b):a,ratio=a.teeth/b.teeth,period=2*PI*b.teeth/gcd(a.teeth,b.teeth),periodPhase=360/b.teeth,phases=[0,periodPhase/2,...Array.from({length:16},(_,i)=>i*periodPhase/16).filter(x=>x!==0&&x!==periodPhase/2)],rows=[];
 for(const phase of phases){let overlap=null;const steps=Math.max(64,Math.ceil(period/(2*PI)*64));for(let i=0;i<steps;i++){const angle=i*period/steps,r=check(a,b,delta,rad(phase),angle,0,ratio);if(!r.safe){overlap={angleDegrees:angle*180/PI,...r};break;}}const result=overlap?{eligible:false,phaseDegrees:phase,reason:'Sampled projected source overlap; clearance not proven',overlap,...flags}:continuous(a,b,delta,phase);rows.push(result);progress({phase,eligible:result.eligible,reason:result.reason??null,intervals:result.stats?.intervals??0});if(result.eligible)break;}
 const summary=q=>({part:q.part,teeth:q.teeth,meshHash:q.meshHash,rootHash:q.rootHash,closureHash:q.closureHash,sourceFaces:q.sourceFaces,projectedTriangles:q.triangles.length,radiusStuds:q.radius});
 return {source:[summary(a),summary(b)],delta,ratio,periodDegrees:period*180/PI,rows,acceptedPhase:rows.find(r=>r.eligible)?.phaseDegrees??null,sourceClearanceAccepted:rows.some(r=>r.eligible),...flags};
}
module.exports={nativeSource,continuous,study,distance};

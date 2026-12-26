/* Continuous mathematical bounds on rigid eye-to-eye geometry; not spring-force
 * simulation, motion collision, or mechanical matching/physical acceptance. */
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-compact-shock-mount-search'):root.TechnicCompactShockMountSearch);if(l)module.exports=p;else root.TechnicCompactSuspensionCurves=p;})(typeof globalThis!=='undefined'?globalThis:this,function(Q){
'use strict';
const schema='technic-compact-paired-compression-curves-v1',sides=['negative','positive'],steps=80,guard=1e-6,round=x=>Math.round(x*1e6)/1e6||0,up=x=>Math.ceil((x+guard)*1e6)/1e6,finite3=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function side(n,p,T){
 if(!finite3(n.lowerEye)||!finite3(n.upperEye)||!Number.isFinite(p.lever)||p.lever<=T||T<=0||!Number.isFinite(p.pivot)||Math.abs(p.sign)!==1||Math.abs(p.theta-Math.asin(T/p.lever))>1e-9)throw Error('Invalid rigid compression curve geometry.');
 const range=Q.range(n.lowerEye,n.upperEye,p);if(!range.ok)throw Error('Compression geometry outside source stroke range.');
 const lo=range.minimumSpanLdu-guard,r=Math.hypot(n.lowerEye[1],n.lowerEye[2]-p.pivot),q=Math.sqrt(p.lever**2-T**2),vBound=r/q,aBound=r/(q*q)+r*T/(q**3),secondBound=aBound+vBound*vBound/lo;
 function evaluate(h){if(!Number.isFinite(h)||Math.abs(h)>T+guard)throw Error('Height outside exact curve interval.');
  const t=Math.asin(h/p.lever),m=Q.moved(n.lowerEye,p,t),d=sub(m,n.upperEye),length=Math.hypot(...d),thetaPrime=1/Math.sqrt(p.lever**2-h*h),dr=[0,-p.sign*(m[2]-p.pivot)*thetaPrime,p.sign*m[1]*thetaPrime],derivative=dot(d,dr)/length;
  return {length,derivative};
 }
 return {range,evaluate,secondBound};
}
function compare(negative,positive,pars,T){
 const n=side(negative,pars.negative,T),p=side(positive,pars.positive,T),n0=n.evaluate(0).length,p0=p.evaluate(0).length,dx=2*T/steps,second=n.secondBound+p.secondBound;
 let relative=0,absolute=0,ratio=0,negMin=Infinity,negMax=-Infinity,posMin=Infinity,posMax=-Infinity;const rows=[];
 for(let i=0;i<=steps;i++){const h=-T+i*dx,a=n.evaluate(h),b=p.evaluate(h),ca=n0-a.length,cb=p0-b.length,na=-a.derivative,nb=-b.derivative;
  relative=Math.max(relative,Math.abs(ca-cb));absolute=Math.max(absolute,Math.abs(a.length-b.length));ratio=Math.max(ratio,Math.abs(na-nb));negMin=Math.min(negMin,na);negMax=Math.max(negMax,na);posMin=Math.min(posMin,nb);posMax=Math.max(posMax,nb);
  rows.push({heightLdu:round(h),negativeSpanLdu:round(a.length),positiveSpanLdu:round(b.length),negativeCompressionLdu:round(ca),positiveCompressionLdu:round(cb),negativeRatio:round(na),positiveRatio:round(nb)});
 }
 // With |f''| <= M, linear interpolation differs by at most M*dx^2/8.
 // For the slope difference use the nearest sampled derivative and its
 // Lipschitz bound M*dx/2. Guards cover rounded stored bounds only.
 const interpolation=second*dx*dx/8,slopeGuard=second*dx/2;
 return {schema,intervalLdu:[round(-T),round(T)],samples:rows,neutralSpanDifferenceLdu:round(Math.abs(n0-p0)),sampledCompressionDifferenceLdu:round(relative),continuousCompressionDifferenceUpperLdu:up(relative+interpolation),sampledAbsoluteSpanDifferenceLdu:round(absolute),continuousAbsoluteSpanDifferenceUpperLdu:up(absolute+interpolation),sampledMotionRatioDifference:round(ratio),continuousMotionRatioDifferenceUpper:up(ratio+slopeGuard),negativeRatioRange:[round(negMin-n.secondBound*dx/2-guard),up(negMax+n.secondBound*dx/2)],positiveRatioRange:[round(posMin-p.secondBound*dx/2-guard),up(posMax+p.secondBound*dx/2)],secondDerivativeBound:up(second),interpolationGuardLdu:up(interpolation),slopeGuard:up(slopeGuard),geometryOnly:true,forceMatched:false,coilDeformationVerified:false,sourceMotionAccepted:false,pairedSuspensionAccepted:false,physicalFitCertified:false};
}
return Object.freeze({schema,steps,side,compare});
});

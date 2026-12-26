/* Exact geometric research for mounting a compact swing-arm shock.
 * Source meshes are checked independently; no physical/coil/load claims. */
(function(root,factory){const local=typeof module==='object'&&module.exports,p=factory(local?require('./car-articulated-joint-kinematics'):root.TechnicArticulatedJointKinematics);if(local)module.exports=p;else root.TechnicCompactShockMountSearch=p;})(typeof globalThis!=='undefined'?globalThis:this,function(K){
'use strict';
const EPS=1e-6,policy=Object.freeze({minimumSpanLdu:92.5,maximumSpanLdu:107.5,minimumStrokeLdu:2,minimumDesignMarginLdu:5,sourceRelease:'2026-11',maximumCompactBracketHoles:7}),scope='Pinned source-geometry mounting search: finite rigid piston/cylinder and pin contacts only. Compressed spring coil deformation, friction, retention, chassis load, continuous collision/running, physical fit and installation remain unverified.';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),round=x=>Math.round(x*1e6)/1e6||0,finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
function parameters(side,parent,travelStuds){if(!['negative','positive'].includes(side)||!Number.isFinite(travelStuds)||travelStuds<=0||travelStuds>1.5)throw Error('Invalid exact compact shock travel');const p=parent?.[side],sign=side==='positive'?1:-1,pivot=p?.inner?.pivotLdu,lever=p?.outer?.leverLdu,travel=travelStuds*20;if(!Number.isFinite(pivot)||!Number.isFinite(lever)||pivot<=0||lever<=travel)throw Error('Invalid retained swing geometry');return {sign,pivot:sign*pivot,lever,theta:Math.asin(travel/lever)};}
function moved(point,p,theta){if(!finite3(point)||!Number.isFinite(theta)||Math.abs(theta)>Math.PI/2+EPS)throw Error('Invalid shock eye rotation');const s=Math.sin(theta),c=Math.cos(theta),R=[1,0,0,0,c,-p.sign*s,0,p.sign*s,c];return add(K.mv(R,sub(point,[0,0,p.pivot])),[0,0,p.pivot]);}
function range(lower,upper,p){if(!finite3(lower)||!finite3(upper)||!p||![p.pivot,p.theta,p.sign].every(Number.isFinite)||Math.abs(p.sign)!==1||p.theta<=0||p.theta>=Math.PI/2)throw Error('Invalid shock range input');
 if(Math.abs(lower[0]-upper[0])>EPS)return {ok:false,reason:'non-coaxial-eye-planes'};
 const mx=lower[1],mz=lower[2]-p.pivot,ux=upper[1],uz=upper[2]-p.pivot,a=mx*ux+mz*uz,b=p.sign*(mx*uz-mz*ux),f=t=>Math.hypot(...sub(moved(lower,p,t),upper)),critical=[-p.theta,0,p.theta];
 for(let i=-2;i<=2;i++){const v=Math.atan2(b,a)+i*Math.PI;if(v>-p.theta+EPS&&v<p.theta-EPS)critical.push(v);}
 const values=critical.map(f),lo=Math.min(...values),hi=Math.max(...values),bump=f(p.theta),droop=f(-p.theta),stroke=hi-lo,margin=Math.min(lo-policy.minimumSpanLdu,policy.maximumSpanLdu-hi);
 // A stationary derivative anywhere in the interior is not a monotonically
 // compressing shock. Analytic extrema are evaluated before rounding.
 let reason=null;if(critical.length!==3||!(bump<droop-EPS))reason='nonmonotonic-compression';else if(lo<policy.minimumSpanLdu||hi>policy.maximumSpanLdu)reason='outside-source-stroke-range';else if(stroke<policy.minimumStrokeLdu)reason='insufficient-stroke';
 return {ok:reason===null,reason,minimumSpanLdu:round(lo),maximumSpanLdu:round(hi),bumpSpanLdu:round(bump),droopSpanLdu:round(droop),strokeLdu:round(stroke),strokeReserveLdu:round(margin),interiorExtrema:critical.length-3};
}
return Object.freeze({policy,scope,parameters,moved,range});
});

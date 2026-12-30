/* Nominal two-bearing spacer and exact planar restraint geometry. Three
 * non-collinear pivot centres remove the ideal in-plane hinge degree of
 * freedom for two rigid members attached to separate fixed roots. No
 * torsional, out-of-plane, loaded, clutch or physical-fit certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['connections','cad-bridge','car-registered-front-steering','cad-native-parts'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicRegisteredFrontSteering,root.TechnicCadNativeParts]));if(l)module.exports=api;else root.TechnicBracedThinNativeBearing=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Steer,Native){
'use strict';
const eps=1e-7,near=(a,b)=>Math.abs(a-b)<eps,part=(id,part,position)=>({id,part,position,axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'}),flags={physicalFitCertified:false,loadedMotionCertified:false,releaseEligible:false};
function triangle(a,b,c){if(![a,b,c].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return null;const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(cross)<1-eps)return null;return {fixedA:a,fixedB:b,splice:C2(c),twiceAreaStudsSquared:Math.abs(cross),idealPlanarIndependentConstraints:true,...flags};}
function C2(c){return c.slice();}
function span(label,a,b){if(!a||!b||a.host===b.host||!['round','cross'].includes(a.type)||!['round','cross'].includes(b.type)||!near(a.depth,.5)||!near(b.depth,.5)||!near(a.center[0],b.center[0])||!near(a.center[2],b.center[2]))return null;const gap=Math.abs(a.center[1]-b.center[1])-.5;if(![0,.5,1].some(x=>near(x,gap)))return null;
 const lo=Math.min(a.center[1],b.center[1])-.25,hi=Math.max(a.center[1],b.center[1])+.25,shaft=Steer.bestShaft((lo-.525)*20,(hi+.525)*20);if(!shaft)return null;const [x,,z]=a.center,ax=part(label+'-axle',shaft.part,[x,shaft.centerLdu/20,z]),low=part(label+'-low','4265c',[x,lo-.275,z]),high=part(label+'-high','4265c',[x,hi+.275,z]),spacer=gap>eps?part(label+'-spacer',near(gap,1)?'3713':'4265c',[x,(a.center[1]+b.center[1])/2,z]):null;
 const added=[ax,low,high,...(spacer?[spacer]:[])],expected=[{shaft:ax.id,host:a.host,port:a.port,type:a.type==='cross'?'keyed':'free-rotation'},{shaft:ax.id,host:b.host,port:b.port,type:b.type==='cross'?'keyed':'free-rotation'},{shaft:ax.id,host:low.id,port:0,type:'keyed'},{shaft:ax.id,host:high.id,port:0,type:'keyed'},...(spacer?[{shaft:ax.id,host:spacer.id,port:0,type:'keyed'}]:[])];
 try{if(!added.every(p=>Native.parts[p.part])||!B.audit(added).complete)return null;added.forEach(C.place);}catch{return null;}
 return {added,expected,rootSpan:[lo,hi],minimumKeyMarginLdu:shaft.minimumKeyMarginLdu,nativeSpacerDepth:gap,spacerId:spacer?.id??null,...flags};
}
return Object.freeze({triangle,span,flags});
});

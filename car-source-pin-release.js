/* Research-only exact 2780 friction pin and round one-stud host interface.
 * Reconcile nominal/source identity, verify the entire source bore core and
 * near counterbore surfaces, then classify only axis-local withdrawing
 * contacts. No permission to ignore unexplained contacts or physical fit. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./connections'):root.TechnicConnections,l?require('./cad-source-translation'):root.TechnicSourceTranslation,l?require('./car-registered-body-local-source'):root.TechnicRegisteredBodyLocalSource);if(l)module.exports=p;else root.TechnicSourcePinRelease=p;})(typeof globalThis!=='undefined'?globalThis:this,function(CAD,C,T,L){'use strict';
const schema='technic-source-pin-release-v1',flags=Object.freeze({...T.flags,connectorMotionAccepted:false,physicalFitCertified:false,buildingInstructionsAccepted:false,purchaseInventoryAccepted:false,ordinaryAssemblyAccepted:false}),policy=Object.freeze({minimumCoreRadiusLdu:5.8,minimumCounterboreRadiusLdu:7.8,counterboreDepthLdu:1.9999,shankRadiusLdu:6.501,flangeRadiusLdu:8.001,halfLengthLdu:20.001,axialGuardLdu:.0002,radialGuardLdu:1e-6,maxInterfacePairs:250000,maxInterfaces:64,maxTotalPairs:2000000,maxSweepQueries:400000}),E=1e-8,scope='Exact nominal 2780 / round 1-stud source mate only. All contacts along a single relative outward axial withdrawal are individually classified against checked bore/core and near-face counterbore bounds. Conditional contact means possible intended friction/collar geometry, not real deformation, manufactured clearance, force, rotation, full source assembly or physical acceptance.';
const key=r=>JSON.stringify([r.modelId,Number(r.colour),r.position.map(x=>x||0),r.matrix.map(x=>x||0)]),native=v=>[20*v[0],-20*v[1],-20*v[2]],norm=(v,c,j)=>Math.hypot(v[(j+1)%3]-c[(j+1)%3],v[(j+2)%3]-c[(j+2)%3]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),axisOf=v=>v.findIndex(x=>Math.abs(x)===1);
function clip(poly,j,n,sign){const p=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ai=(a[j]-n)*sign>=0,bi=(b[j]-n)*sign>=0;if(ai)p.push(a);if(ai!==bi){const t=(n-a[j])/(b[j]-a[j]);p.push(a.map((x,k)=>x+t*(b[k]-x)));}}return p;}
function radialMinimum(poly,c,j){
 const other=[0,1,2].filter(k=>k!==j),p=poly.map(v=>other.map(k=>v[k]-c[k]));let d=Infinity,positive=false,negative=false,area=0;
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],u=b.map((x,k)=>x-a[k]),len=dot(u,u),t=len?Math.max(0,Math.min(1,-dot(a,u)/len)):0;d=Math.min(d,Math.hypot(...a.map((x,k)=>x+t*u[k])));const cross=a[0]*b[1]-a[1]*b[0];positive||=cross>E;negative||=cross< -E;area+=cross;}
 return Math.abs(area)>E&&!(positive&&negative)?0:d;
}
function radialSlab(triangles,c,j,lo,hi){let d=Infinity,count=0;for(const tri of triangles){const p=clip(clip(tri,j,lo,1),j,hi,-1);if(p.length){count++;d=Math.min(d,radialMinimum(p,c,j));}}return {triangles:count,minimumRadiusLdu:Number.isFinite(d)?Math.max(0,d-policy.radialGuardLdu):null};}
function profile(pin,host,placedPin,port,meshes){
 const j=axisOf(port.axis);if(j<0||port.axis.some((v,k)=>k!==j&&v!==0)||port.type!=='round'||port.depth!==1||placedPin.part!=='2780'||pin.modelId!=='2780')throw Error('Exact 2L round-pin joint required.');
 const c=native(port.center),p=native(placedPin.position),side=Math.sign(p[j]-c[j]),near=c[j]+side*10;
 if(!side||Math.abs(Math.abs(p[j]-c[j])-10)>E||p.some((x,k)=>k!==j&&Math.abs(x-c[k])>E)||Math.abs(pin.matrix[j*3])!==1||pin.position.some((x,k)=>Math.abs(x-p[k])>E))throw Error('Source pin axis or seat changed.');
 const ts=L.triangles(meshes.get(host.modelId),host).t,ps=L.triangles(meshes.get(pin.modelId),pin).t;
 const bore=radialSlab(ts,c,j,c[j]-10-policy.axialGuardLdu,c[j]+10+policy.axialGuardLdu),edge=near-side*policy.counterboreDepthLdu,face=radialSlab(ts,c,j,Math.min(near,edge),Math.max(near,edge));
 let maxRadius=0,maxAxial=0;for(const t of ps)for(const v of t){maxRadius=Math.max(maxRadius,norm(v,c,j));maxAxial=Math.max(maxAxial,Math.abs(v[j]-p[j]));}
 const valid=bore.triangles>0&&face.triangles>0&&bore.minimumRadiusLdu>=policy.minimumCoreRadiusLdu&&bore.minimumRadiusLdu<=6.01&&face.minimumRadiusLdu>=policy.minimumCounterboreRadiusLdu&&face.minimumRadiusLdu<=8&&maxRadius>=7.99&&maxRadius<=policy.flangeRadiusLdu&&maxAxial>=19.99&&maxAxial<=policy.halfLengthLdu;
 return {valid,pinId:pin.id,hostId:host.id,port:port.index,axis:j,side,centre:c,nearFace:near,minimumCoreRadiusLdu:bore.minimumRadiusLdu,minimumCounterboreRadiusLdu:face.minimumRadiusLdu,maximumPinRadiusLdu:maxRadius,maximumPinHalfLengthLdu:maxAxial,hostTriangles:ts,pinTriangles:ps};
}
function classify(p,a,b,d,t){
 if(!p.valid||d.some((v,k)=>k!==p.axis&&v!==0)||Math.sign(d[p.axis])!==p.side)return false;
 const j=p.axis,s=d[j],v0=s*t.entryT,v1=s*t.exitT,lo=Math.max(a.min[j],b.min[j]+Math.min(v0,v1)),hi=Math.min(a.max[j],b.max[j]+Math.max(v0,v1)),c=p.centre[j],g=policy.axialGuardLdu;
 if(lo>hi+g||lo<c-10-g||hi>c+10+g)return false;
 // Convex moving-triangle vertex radial bounds contain all its possible
 // contact points; large-radius flange contacts must stay in the verified
 // near-face counterbore band, not pass through the ordinary bore.
 const radius=Math.max(...b.v.map(v=>norm(v,p.centre,j)));
 if(radius<=policy.shankRadiusLdu)return true;
 const deep=Math.max(p.side*(p.nearFace-lo),p.side*(p.nearFace-hi));
 return radius<=policy.flangeRadiusLdu&&deep<=policy.counterboreDepthLdu+g;
}
function exactMates(raw,records){
 const audit=CAD.audit(raw),v=C.validateAssembly(raw),src=new Map(records.map(r=>[r.id,r])),exact=new Map(audit.records.filter(r=>src.has(r.id)&&key(r)===key(src.get(r.id))).map(r=>[r.id,r])),placed=new Map(raw.map(r=>[r.id,C.place(r)]));
 if(!audit.complete||!v.ok||v.components.length!==1||src.size!==records.length)throw Error('Exact connected nominal source identities required.');
 return v.mates.filter(m=>m.type==='pin-joint'&&placed.get(m.shaft)?.part==='2780'&&exact.has(m.shaft)&&exact.has(m.host)).map(m=>({mate:m,pin:src.get(m.shaft),host:src.get(m.host),placedPin:placed.get(m.shaft),port:placed.get(m.host).ports.find(p=>p.index===m.port)}));
}
function auditPair(candidate,meshes,{maxPairTests=policy.maxInterfacePairs,maxMovingTriangles=T.policy.maxTriangles,direction=1}={}){
 const p=profile(candidate.pin,candidate.host,candidate.placedPin,candidate.port,meshes);
 if(!p.valid)return {pinId:p.pinId,hostId:p.hostId,port:p.port,profileValid:false,status:'profile-withheld',minimumCoreRadiusLdu:p.minimumCoreRadiusLdu,minimumCounterboreRadiusLdu:p.minimumCounterboreRadiusLdu,testedPairs:0,conditionalContacts:0,movingTriangles:0,...flags};
 if(![-1,1].includes(direction))throw Error('Outward or inward relative axial direction required.');const d=[0,0,0],sign=p.side*direction;let pinMin=Infinity,pinMax=-Infinity,hostMin=Infinity,hostMax=-Infinity;for(const t of p.pinTriangles)for(const v of t){pinMin=Math.min(pinMin,v[p.axis]);pinMax=Math.max(pinMax,v[p.axis]);}for(const t of p.hostTriangles)for(const v of t){hostMin=Math.min(hostMin,v[p.axis]);hostMax=Math.max(hostMax,v[p.axis]);}d[p.axis]=sign*Math.max(1,sign>0?hostMax-pinMin+1:pinMax-hostMin+1);
 const q=T.examine(T.prepare(p.hostTriangles),p.pinTriangles,d,{maxPairTests,maxMovingTriangles,classifyContact:(a,b,delta,t)=>classify(p,a,b,delta,t)});
 return {pinId:p.pinId,hostId:p.hostId,port:p.port,profileValid:true,status:q.status,minimumCoreRadiusLdu:p.minimumCoreRadiusLdu,minimumCounterboreRadiusLdu:p.minimumCounterboreRadiusLdu,testedPairs:q.testedPairs,conditionalContacts:q.conditionalContacts,movingTriangles:q.movingTriangles,...flags};
}
function inspect(raw,records,meshes,progress=()=>{}){
 const candidates=exactMates(raw,records),rows=[];let pairs=0,queries=0;
 for(const [i,c] of candidates.slice(0,policy.maxInterfaces).entries()){
  const remaining=Math.min(policy.maxInterfacePairs,policy.maxTotalPairs-pairs),sweep=Math.min(T.policy.maxTriangles,policy.maxSweepQueries-queries);if(remaining<1||sweep<1)break;
  if(i%8===0)progress('Reviewing source-round-pin interface '+(i+1)+' of '+Math.min(candidates.length,policy.maxInterfaces)+'…');
  const q=auditPair(c,meshes,{maxPairTests:remaining,maxMovingTriangles:sweep});pairs+=q.testedPairs;queries+=q.movingTriangles;rows.push(q);
 }
 const count=s=>rows.filter(r=>r.status===s).length;
 return {schema,scope,eligibleInterfaces:candidates.length,examinedInterfaces:rows.length,unexaminedInterfaces:candidates.length-rows.length,profileWithheldInterfaces:count('profile-withheld'),conditionalContactInterfaces:count('conditional-source-surface-contact-only'),strictClearInterfaces:count('no-continuous-source-surface-contact-observed'),unclassifiedContactInterfaces:count('source-surface-contact'),budgetWithheldInterfaces:count('budget-withheld'),trianglePairTests:pairs,sweepQueries:queries,conditionalContactPairs:rows.reduce((n,r)=>n+r.conditionalContacts,0),...flags};
}
return Object.freeze({schema,flags,policy,scope,clip,radialMinimum,radialSlab,profile,classify,exactMates,auditPair,inspect});
});

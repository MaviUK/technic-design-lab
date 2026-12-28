/* Research-only normalized polygon handoff, not an active model provider.
 * No network, provider trust, generated image, or independent camera. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-guided-foreground'):root.TechnicGuidedForeground,local?require('./car-access-sha256'):root.TechnicAccessSHA256,local?require('./car-outline-edge-refinement'):root.TechnicOutlineEdgeRefinement);if(local)module.exports=api;else root.TechnicExternalForegroundProposal=api;})(typeof globalThis!=='undefined'?globalThis:this,function(G,SHA,Edge){
'use strict';
const schema='technic-external-foreground-outline-v1',basis='external-outline-on-original-upload-not-independent-photo',roles=new Set(['side','front','rear','top']),exactKeys=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|'),hash=x=>SHA.hash(JSON.stringify(x));
function sourceIdentity(im){const {width:w,height:h,data}=im||{};if(!Number.isInteger(w)||!Number.isInteger(h)||w<40||h<30||w>900||h>900||!(data instanceof Uint8Array||data instanceof Uint8ClampedArray)||data.length!==4*w*h)throw Error('Complete original decoded upload required.');const hex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));let s=w+'x'+h+':';for(let i=0;i<data.length;i+=16384)s+=Array.from(data.subarray(i,i+16384),v=>hex[v]).join('');return SHA.hash(s);}
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),on=(a,b,p)=>orient(a,b,p)===0&&[0,1].every(i=>p[i]>=Math.min(a[i],b[i])&&p[i]<=Math.max(a[i],b[i]));
function crosses(a,b,c,d){const u=orient(a,b,c),v=orient(a,b,d),s=orient(c,d,a),t=orient(c,d,b);return u*v<0&&s*t<0||(!u&&on(a,b,c))||(!v&&on(a,b,d))||(!s&&on(c,d,a))||(!t&&on(c,d,b));}
function parse(raw,role){if(!roles.has(role))throw Error('Explicit assigned upload role required.');if(typeof raw!=='string'||raw.length>16000)throw Error('Bounded JSON only.');let obj;try{obj=JSON.parse(raw);}catch{throw Error('Invalid JSON; no text or code fences.');}
 if(!obj||typeof obj!=='object'||Array.isArray(obj)||(raw.match(/"(?:[^"\\]|\\.)*"\s*:/g)||[]).length!==Object.keys(obj).length)throw Error('Duplicate or ambiguous JSON keys.');
 if(exactKeys(obj,['status','view'])&&obj.status==='not-found'&&obj.view===role)return {status:'not-found',view:role};
 if(!exactKeys(obj,['status','view','polygon'])||obj.status!=='single-vehicle-outline'||obj.view!==role||!Array.isArray(obj.polygon)||obj.polygon.length<6||obj.polygon.length>160)throw Error('Exactly one outline for the selected upload role is required.');
 const p=obj.polygon;if(!p.every(a=>Array.isArray(a)&&a.length===2&&a.every(v=>Number.isInteger(v)&&v>0&&v<1000))||new Set(p.map(a=>a.join(','))).size!==p.length)throw Error('Unique integer [x,y] points strictly within 0–1000 required.');
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],prev=p[(i+p.length-1)%p.length];if(on(prev,a,b)||on(a,b,prev))throw Error('Backtracking outline edges.');
  for(let j=i+2;j<p.length;j++)if(!(i===0&&j===p.length-1)&&crosses(a,b,p[j],p[(j+1)%p.length]))throw Error('Outline self-intersection or edge contact.');
 }
 const area=Math.abs(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a[0]*b[1]-a[1]*b[0];},0))/2e6;
 const spans=[0,1].map(k=>(Math.max(...p.map(a=>a[k]))-Math.min(...p.map(a=>a[k])))/1000);
 if(area<.035||area>.85||Math.min(...spans)<.13)throw Error('Outline area or span outside conservative complete-vehicle limits.');
 return {status:obj.status,view:role,polygon:p.map(a=>a.slice())};
}
function propose(image,raw,role){
 const sourceHash=sourceIdentity(image),p=parse(raw,role);if(p.status==='not-found')return {schema,status:'withheld',role,sourceHash,reason:'provider-reported-no-single-vehicle',semanticSegmentationCertified:false,independentCamera:false,physicalFitCertified:false};
 const w=image.width,h=image.height,outline=p.polygon.map(([x,y])=>[x*w/1000,y*h/1000]);if(outline.some(([x,y])=>x<2||x>w-2||y<2||y>h-2))throw Error('Outline touches the source margin; cropped vehicles require a new upload.');
 const mask=Edge.polygonMask(outline,w,h),result=G.assess(image,mask,{view:role==='rear'?'front':role});
 const record={schema,status:'proposed-not-reviewed',role,sourceHash,imageSize:[w,h],normalizedPolygon:p.polygon,profile:result.profile,maskHash:hash(Array.from(mask)),sourceBasis:basis,semanticSegmentationCertified:false,providerVerified:false,independentCamera:false,physicalFitCertified:false};
 return {...record,identity:hash(record)};
}
function accept(image,proposal,{confirmed=false}={}){
 if(!confirmed||proposal?.schema!==schema||proposal.status!=='proposed-not-reviewed')throw Error('Explicit review of the exact original-photo overlay is required.');
 if(sourceIdentity(image)!==proposal.sourceHash)throw Error('Source photo changed.');
 const check=propose(image,JSON.stringify({status:'single-vehicle-outline',view:proposal.role,polygon:proposal.normalizedPolygon}),proposal.role);
 if(JSON.stringify(check)!==JSON.stringify(proposal))throw Error('Outline or original source profile changed during review.');
 const mask=Edge.polygonMask(proposal.normalizedPolygon.map(([x,y])=>[x*image.width/1000,y*image.height/1000]),image.width,image.height),a=G.assess(image,mask,{view:proposal.role==='rear'?'front':proposal.role});
 return {...a,schema:'technic-reviewed-external-outline-v1',proposalIdentity:proposal.identity,sourceBasis:basis,semanticSegmentationCertified:false,providerVerified:false,independentCamera:false,physicalFitCertified:false};
}
return Object.freeze({parse,propose,accept,schema,basis});
});

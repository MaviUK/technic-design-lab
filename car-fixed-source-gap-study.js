(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['car-nine-view-evaluation','cad-native-raster','car-access-sha256'].map(n=>require('./'+n)):[root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicAccessSHA256]));if(l)module.exports=api;else root.TechnicFixedSourceGap=api;})(typeof globalThis!=='undefined'?globalThis:this,function(N,R,SHA){'use strict';
/* Research-only exact source foreground coverage of deep missing regions.
 * Same source masks and fixed cameras, no inferred surface or rendering of
 * unavailable observations. Ranking aid; every original gate still applies. */
const W=N.WIDTH,H=N.HEIGHT,S=W*H,neighbors=i=>{const x=i%W,y=Math.floor(i/W),a=[];if(x)a.push(i-1);if(x<W-1)a.push(i+1);if(y)a.push(i-W);if(y<H-1)a.push(i+W);return a;};
function distance(mask){
 const d=new Int16Array(S).fill(-1),q=new Int32Array(S);let a=0,b=0;
 for(let i=0;i<S;i++)if(!mask[i]){d[i]=0;q[b++]=i;}
 while(a<b){const i=q[a++];for(const j of neighbors(i))if(d[j]<0){d[j]=d[i]+1;q[b++]=j;}}
 if(d.some(x=>x<0))throw Error('Fixed source has no exterior background.');return d;
}
function metrics(target,model,dist){
 let missed=0,deep=0,weighted=0,largest=0,largestInternal=0,internalPixels=0,components=0;const seen=new Uint8Array(S),q=new Int32Array(S);
 for(let i=0;i<S;i++){if(!target[i]||model[i])continue;missed++;if(dist[i]>=3)deep++;weighted+=Math.min(6,dist[i]);if(seen[i])continue;
  components++;let a=0,b=0,touches=false;seen[i]=1;q[b++]=i;
  while(a<b){const k=q[a++];if(dist[k]===1)touches=true;for(const j of neighbors(k))if(target[j]&&!model[j]&&!seen[j]){seen[j]=1;q[b++]=j;}}
  largest=Math.max(largest,b);if(!touches){internalPixels+=b;largestInternal=Math.max(largestInternal,b);}
 }
 return {missed,deep,weighted,largest,internalPixels,largestInternal,components};
}
function create(prepared,meshes,ground){
 const specs=prepared.frames.flatMap((f,i)=>{const q=prepared.foregroundRegistered?.[i];return !f.pose.oblique&&q&&!q.clipped?[{frame:JSON.parse(JSON.stringify(f)),id:f.pose.id,mask:Uint8Array.from(q.mask)}]:[];});
 if(!specs.length||specs.some(s=>s.mask.length!==S))throw Error('Fixed observed foreground required.');
 for(const s of specs)s.distance=distance(s.mask);
 const native=R.createRasters({frames:specs.map(s=>s.frame)},meshes,ground),cache=new WeakMap(),hash=SHA.hash(JSON.stringify(specs.map(s=>[s.id,s.frame,Array.from(s.mask)])));
 function measure(models){return specs.map((s,i)=>{if(models[i].clipped)throw Error('Fixed source frame clipped.');return {id:s.id,...metrics(s.mask,models[i].mask,s.distance)};});}
 function capture(l){let c=cache.get(l.placements);const key=JSON.stringify(l.placements);if(c?.key===key)return c;const models=native.raster(l.placements);c={models,key,views:measure(models)};cache.set(l.placements,c);return c;}
 function compareRows(a,b){const rows=a.map((r,i)=>{const n=b[i];if(n.id!==r.id)throw Error('Source identity changed');return {id:r.id,before:r,after:n,eligible:n.missed<=r.missed&&n.deep<=r.deep&&n.weighted<=r.weighted&&n.largest<=r.largest};});return {eligible:rows.every(r=>r.eligible),deepRecovered:rows.reduce((n,r)=>n+r.before.deep-r.after.deep,0),weightedRecovered:rows.reduce((n,r)=>n+r.before.weighted-r.after.weighted,0),rows,fixedHash:hash};}
 return Object.freeze({score:l=>({fixedHash:hash,views:capture(l).views}),compare:(a,b)=>compareRows(capture(a).views,capture(b).views),rankAdditions:(l,p)=>{const a=capture(l);return compareRows(a.views,measure(R.union(a.models,native.raster(p))));},fixedHash:hash});
}
return Object.freeze({create,_distance:distance,_metrics:metrics});
});

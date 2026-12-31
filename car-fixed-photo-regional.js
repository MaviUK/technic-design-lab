/* Fixed-source regional protection for photo-derived hull layouts.
 * No recovery of physical surface depth or fit. Regions do not move with a candidate. */
'use strict';
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["car-nine-view-evaluation","cad-native-raster"].map(n=>require('./'+n)):[root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster ]));if(local)module.exports=api;else root.TechnicFixedPhotoRegional=api;})(typeof globalThis!=='undefined'?globalThis:this,function(N,R){'use strict';
function create(prep,meshes,ground,dimensions){
 const {lengthStuds:L,axlesStuds:a}=dimensions??{};
 if(!Number.isFinite(L)||!Array.isArray(a)||a.length!==2||!a.every(Number.isFinite)||a[0]<=0||a[1]>=L||a[1]<=a[0])throw Error('Fixed original axle and length bounds required.');
 const d=(a[1]-a[0])/3,bounds=[a[0],a[0]+d,a[0]+2*d,a[1]],names=['low-x-overhang','wheelbase-one','wheelbase-two','wheelbase-three','high-x-overhang'],W=N.WIDTH,H=N.HEIGHT;
 const specs=prep.frames.flatMap((f,i)=>{const r=prep.registered[i];if(!['left','overhead'].includes(f.pose.id)||!r||r.clipped||prep.refs[i]?.basis!=='uploaded-photo')return [];if(Math.abs(Math.abs(f.u[0])-1)>1e-8||!Number.isFinite(f.scale)||f.scale<=0)throw Error('Fixed longitudinal camera required.');const bins=new Uint8Array(W*H),mask=Uint8Array.from(r.mask),counts=Array(5).fill(0);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,world=(x+.5-f.ox)/f.scale*f.u[0],j=bounds.filter(q=>world>=q).length;bins[k]=j;if(mask[k])counts[j]++;}return [{f,bins,mask,counts}];});
 if(specs.length!==2)throw Error('Two fixed longitudinal uploaded reference masks required.');
 const raster=R.createRasters({frames:specs.map(s=>s.f)},meshes,ground),cache=new WeakMap();
 function score(l){if((l.mount?.groundPlaneStuds??l.ground??0)!==ground||l.dimensions?.lengthStuds!==L||JSON.stringify(l.dimensions?.axlesStuds)!==JSON.stringify(a))throw Error('Candidate changed fixed regional identity.');const key=JSON.stringify(l.placements),old=cache.get(l.placements);if(old?.key===key)return old.rows;const rs=raster.raster(l.placements),rows=[];for(const [i,s] of specs.entries()){if(rs[i].clipped)throw Error('Candidate exceeds fixed reference canvas.');const counts=names.map((region,j)=>({view:s.f.pose.id,region,target:s.counts[j],covered:0,model:0}));for(let k=0;k<s.mask.length;k++){const a=counts[s.bins[k]];if(rs[i].mask[k]){a.model++;if(s.mask[k])a.covered++;}}rows.push(...counts);}cache.set(l.placements,{key,rows});return rows;}
 function compare(a,b){const before=score(a),after=score(b),rows=before.map((x,i)=>{const y=after[i],u=x.target+x.model-x.covered,v=y.target+y.model-y.covered,eligible=x.view===y.view&&x.region===y.region&&x.target===y.target&&y.covered>=x.covered&&(!x.target?y.model<=x.model:y.covered*u>=x.covered*v);return {...x,afterCovered:y.covered,afterModel:y.model,eligible};});return {eligible:rows.every(x=>x.eligible),regions:rows,physicalFitCertified:false,scope:'Fixed original longitudinal regions on the exact source-triangle silhouette masks; not a physical fit claim.'};}
 return Object.freeze({compare,score});}
return Object.freeze({create});
});

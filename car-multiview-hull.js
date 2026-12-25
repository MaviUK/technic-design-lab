/* Fixed-camera, symmetric, conservative silhouette refinement of an estimated
 * voxel envelope. Not depth calibration or a recovered physical surface. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-visual-feedback'):root.TechnicVisualFeedback);
 if(local)module.exports=api;else root.TechnicMultiviewHull=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N,V){
 'use strict';
 const schema='technic-multiview-estimated-hull-v1',policy=Object.freeze({maxCells:2000000,minCarveFraction:.002,maxCarveFraction:.15,minSectionRetained:.65,lowBodyHeight:1.5,wheelAllowance:.75,minObliqueGain:.35,minWeightedGain:.15,votes:[3,2],strongCorroborationMaxRepair:15,strongCorroborationMaxAspectError:5,strongCorroborationMaxCarveFraction:.05}),scope='Conservative symmetric half-stud envelope hypothesis: four corroborating approximate oblique silhouettes, fixed registered cameras, no inferred metric depth, glass, actual material, cavities, structural or physical fit. The original three-axis envelope remains the baseline.';
 const {WIDTH:W,HEIGHT:H}=N,dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),round=n=>Math.round(n*1e4)/1e4||0,pitch=.5;
 function index(g,x,y,z){return (x*g.n[1]+y)*g.n[2]+z;}
 function validGrid(g){return Array.isArray(g?.n)&&g.n.length===3&&g.n.every(v=>Number.isInteger(v)&&v>0)&&Array.isArray(g.lo)&&g.lo.length===3&&g.lo.every(Number.isInteger)&&Array.isArray(g.hi)&&g.hi.every((v,i)=>v===g.lo[i]+g.n[i])&&g.cells instanceof Uint8Array&&g.cells.length===g.n.reduce((a,b)=>a*b,1)&&g.cells.length<=policy.maxCells&&!g.cells.some(v=>v!==0&&v!==1);}
 function runs(g,cells){const out=[],[nx,ny,nz]=g.n;for(let x=0;x<nx;x++)for(let y=0;y<ny;y++){
   let start=-1;for(let z=0;z<=nz;z++){
     const hit=z<nz&&cells[index(g,x,y,z)];if(hit&&start<0)start=z;
     if(!hit&&start>=0){out.push({box:{min:[x+g.lo[0],y+g.lo[1],start+g.lo[2]].map(v=>v*pitch),max:[x+g.lo[0]+1,y+g.lo[1]+1,z+g.lo[2]].map(v=>v*pitch)},radial:null,colour:[0,0,0]});start=-1;}
   }
 }return out;}
 function connected(g,cells,occupied){
   const [nx,ny,nz]=g.n,plane=ny*nz,start=cells.findIndex(Boolean);if(start<0)return false;
   const seen=new Uint8Array(cells.length),queue=new Int32Array(occupied),push=i=>{if(cells[i]&&!seen[i]){seen[i]=1;queue[end++]=i;}};let end=0,head=0;push(start);
   while(head<end){const i=queue[head++],x=Math.floor(i/plane),y=Math.floor(i/nz)%ny,z=i%nz;if(x>0)push(i-plane);if(x<nx-1)push(i+plane);if(y>0)push(i-nz);if(y<ny-1)push(i+nz);if(z>0)push(i-1);if(z<nz-1)push(i+1);}
   return end===occupied;
 }
 function dilate(mask,r){const out=new Uint8Array(mask.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(mask[y*W+x])for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(dx*dx+dy*dy<=r*r&&x+dx>=0&&x+dx<W&&y+dy>=0&&y+dy<H)out[(y+dy)*W+x+dx]=1;return out;}
 function encode(cells){const bytes=new Uint8Array(Math.ceil(cells.length/8));for(let i=0;i<cells.length;i++)if(cells[i])bytes[i>>3]|=1<<(i&7);if(typeof Buffer!=='undefined')return Buffer.from(bytes).toString('base64');let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(str);}
 function score(prepared,g,cells,advisor){const solids=runs(g,cells),rasters=prepared.frames.map(f=>N.raster(solids,f,true));return advisor.assessRasters(rasters).summary;}
 function refine(prepared,plan){
   const target=prepared?.target,g=target?.grid,report={schema,status:'withheld',policy,scope,views:[],trials:[],preferred:null,physicalFitCertified:false,calibrated:false};
   const fail=reason=>({report:{...report,reason},cells:null});
   if(target?.schema!=='technic-vehicle-target-v1'||!validGrid(g)||!Array.isArray(prepared.frames)||prepared.frames.length!==N.poses.length||prepared.frames.some((f,i)=>f.pose.id!==N.poses[i].id)||!Array.isArray(prepared.registered)||prepared.registered.length!==9||prepared.registered.some(r=>r&&(typeof r.clipped!=='boolean'||!(r.mask instanceof Uint8Array)||r.mask.length!==W*H||r.mask.some(v=>v!==0&&v!==1))))return fail('Invalid estimated field or registered camera family.');
   const d=plan?.dimensions,r=plan?.wheelProposal?.radiusStuds;
   if(d?.lengthStuds!==target.dimensions.lengthStuds||d.overallWidthStuds!==target.dimensions.widthStuds||Math.abs(d.heightStuds-target.dimensions.heightStuds)>.02||plan.source?.frontEnd!==target.frontEnd||!Array.isArray(d.axlesStuds)||d.axlesStuds.length!==2||!d.axlesStuds.every(x=>Number.isFinite(x)&&x>0&&x<d.lengthStuds)||!Number.isFinite(r)||r<=0||r>d.lengthStuds/4)return fail('Exact scale and protected wheel locations required.');
   const advisor=V.prepare(prepared),views=advisor.evidence.filter(v=>N.poses.find(p=>p.id===v.id)?.oblique&&v.weight>0);
   report.views=advisor.evidence;
   if(!advisor.ready||views.length!==4)return fail('Need trusted side, overhead and end evidence, plus all four usable approximate oblique views.');
   const strongCorroboration=views.filter(v=>v.weight===.5).length<2;
   // Moderately recovered views are not promoted to high confidence. Only
   // unanimous exclusions beyond a larger safety margin may be tested.
   if(strongCorroboration&&views.some(v=>v.repairPercent>policy.strongCorroborationMaxRepair||v.aspectErrorPercent>policy.strongCorroborationMaxAspectError))return fail('Recovered oblique references are too uncertain even for unanimous conservative exclusion.');
   report.mode=strongCorroboration?'unanimous-recovered-views':'corroborated-low-recovery-views';
   const occupied=g.cells.reduce((s,n)=>s+n,0);if(!occupied||occupied!==target.occupied||!connected(g,g.cells,occupied))return fail('Original envelope must be a single coherent field.');
   const [nx,ny,nz]=g.n,mirror=z=>-z-1-2*g.lo[2];
   for(let z=0;z<nz;z++)if(mirror(z)<0||mirror(z)>=nz)return fail('Original transverse field is not symmetric.');
   for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)if(g.cells[index(g,x,y,z)]!==g.cells[index(g,x,y,mirror(z))])return fail('Original transverse occupancy is not symmetric.');
   const masks=views.map(v=>{const i=N.poses.findIndex(p=>p.id===v.id),f=prepared.frames[i],raw=prepared.registered[i],margin=Math.max(2,Math.ceil(f.scale*(strongCorroboration?.65:.4)+1));if(!Number.isFinite(f.scale)||f.scale<=0||margin>30)throw Error('Invalid fixed oblique camera scale.');return {f,margin,mask:dilate(V.recover(raw.mask).mask,margin)};});
   report.obliqueMargins=masks.map(m=>({id:m.f.pose.id,pixels:m.margin}));
   const votes=new Uint8Array(g.cells.length),section=new Int32Array(nx);
   for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
     const i=index(g,x,y,z);if(!g.cells[i])continue;section[x]++;
     const p=[x+g.lo[0]+.5,y+g.lo[1]+.5,z+g.lo[2]+.5].map(v=>v*pitch);
     if(p[1]<=policy.lowBodyHeight||d.axlesStuds.some(a=>Math.abs(p[0]-a)<=r+policy.wheelAllowance&&p[1]<=2*r+policy.wheelAllowance))continue;
     for(const m of masks){const f=m.f,px=Math.floor(f.ox+dot(p,f.u)*f.scale),py=Math.floor(f.oy-dot(p,f.v)*f.scale);if(px>=0&&px<W&&py>=0&&py<H&&!m.mask[py*W+px])votes[i]++;}
   }
   const baseline=score(prepared,g,g.cells,advisor);report.baseline=baseline;
   if(!baseline.valid)return fail('Original field could not be measured in the fixed registered cameras.');
   const obliqueMean=s=>{const ob=s.views.filter(v=>views.some(q=>q.id===v.id));return ob.reduce((n,v)=>n+v.iouPercent,0)/ob.length;},accepted=[];
   for(const threshold of strongCorroboration?[4]:policy.votes){
     const cells=new Uint8Array(g.cells),retained=new Int32Array(section);let removed=0;
     for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
       const i=index(g,x,y,z),j=index(g,x,y,mirror(z));if(cells[i]&&votes[i]>=threshold&&votes[j]>=threshold){cells[i]=0;retained[x]--;removed++;}
     }
     const fraction=removed/occupied,row={threshold,removedSamples:removed,removedPercent:round(fraction*100),minimumSectionRetainedPercent:round(100*Math.min(...Array.from(section,(n,i)=>n?retained[i]/n:1))),physicalFitCertified:false};
     report.trials.push(row);
     if(fraction<policy.minCarveFraction||fraction>(strongCorroboration?policy.strongCorroborationMaxCarveFraction:policy.maxCarveFraction)||row.minimumSectionRetainedPercent<policy.minSectionRetained*100||!connected(g,cells,occupied-removed)){row.reason='Cut is too small, too large, thins a longitudinal section excessively, or disconnects the envelope.';continue;}
     const measured=score(prepared,g,cells,advisor),gate=V.decision(baseline,measured,policy.minWeightedGain),obliqueGain=round(obliqueMean(measured)-obliqueMean(baseline));
     const rawGate=baseline.views.every((v,i)=>!v.weight||(Number.isFinite(v.rawIoUPercent)&&Number.isFinite(measured.views[i].rawIoUPercent)&&measured.views[i].rawIoUPercent+(v.weight===1?V.policy.maxTrustedViewLoss:V.policy.maxObliqueLoss)+1e-6>=v.rawIoUPercent));
     row.score=measured;row.obliqueGain=obliqueGain;row.visualGate=gate;row.rawGate=rawGate;row.ok=gate.ok&&rawGate&&obliqueGain>=policy.minObliqueGain;
     if(row.ok)accepted.push({row,cells});else row.reason=gate.reason??(!rawGate?'Raw observed outline exceeded its loss budget.':'Oblique recovery did not clear the minimum gain.');
   }
   accepted.sort((a,b)=>b.row.score.weightedIoUPercent-a.row.score.weightedIoUPercent||a.row.removedSamples-b.row.removedSamples);
   const best=accepted[0];
   if(!best)return fail('No symmetric corroborated cut improved the oblique evidence while preserving trusted raw orthogonal silhouettes and envelope continuity.');
   report.status='refined-estimate';report.preferred={threshold:best.row.threshold,occupiedSamples:occupied-best.row.removedSamples,removedSamples:best.row.removedSamples,removedPercent:best.row.removedPercent,weightedGain:best.row.visualGate.gain,obliqueGain:best.row.obliqueGain,grid:{lo:g.lo.slice(),hi:g.hi.slice(),n:g.n.slice(),pitchStuds:pitch,encoding:'lsb-first-bitset-base64',bits:encode(best.cells)},physicalFitCertified:false};
   return {report,cells:best.cells};
 }
 return Object.freeze({schema,refine,policy,scope,runs});
});

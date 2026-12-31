/* Original source estimated-hull depth and foreground deficit search over
 * independently seated cardinal stock. Proxy only prioritises candidates;
 * pinned source triangles and complete replay alone can admit a candidate.
 * No previous model or generated reference is used to select placements. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),N=require('./car-nine-view-evaluation'),Raster=require('./cad-native-raster'),Depth=require('./car-hull-surface-depth'),E=require('./car-exact-source-evaluator'),FV=require('./car-fascia-visibility'),FR=require('./car-fascia-replacement'),Clash=require('./cad-graft-source-clash'),Acc=require('./car-accuracy'),Skin=require('./car-exterior-skin'),Shape=require('./car-shape-review'),Mount=require('./car-wheel-mount'),Support=require('./car-nominal-support-paths'),Access=require('./car-candidate-access'),Edge=require('./car-oriented-edge-skin-research'),H=require('./car-access-sha256');
const W=N.WIDTH,Ht=N.HEIGHT,size=W*Ht,EPS=1e-7,flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false},cost=(t,m)=>Number.isFinite(m)?Math.min(6,Math.abs(t-m)):6;
function sumTable(values){if(values.length!==size)throw Error('Fixed raster dimensions required.');const stride=W+1,buf=new Float64Array(stride*(Ht+1));for(let y=1;y<=Ht;y++){let row=0;for(let x=1;x<=W;x++){row+=values[(y-1)*W+x-1];buf[y*stride+x]=buf[(y-1)*stride+x]+row;}}return ([l,t,r,b])=>r<=l||b<=t?0:buf[b*stride+r]-buf[b*stride+l]-buf[t*stride+r]+buf[t*stride+l];}
function axis(v){const i=v.findIndex(x=>Math.abs(x)>.99999);if(i<0||v.some((x,k)=>k!==i&&Math.abs(x)>1e-6))throw Error('Cardinal frame required.');return {i,s:v[i]>0?1:-1};}
function project(f,ground){const a=axis(f.u),b=axis(f.v),c=axis(f.n),lo=(x,box)=>x.s*(x.s>0?box.min[x.i]:box.max[x.i])-(x.i===1?x.s*ground:0),hi=(x,box)=>x.s*(x.s>0?box.max[x.i]:box.min[x.i])-(x.i===1?x.s*ground:0),clamp=(v,n)=>Math.max(0,Math.min(n,v));return box=>({rect:[clamp(Math.floor(f.ox+f.scale*lo(a,box)),W),clamp(Math.floor(f.oy-f.scale*hi(b,box)),Ht),clamp(Math.ceil(f.ox+f.scale*hi(a,box)),W),clamp(Math.ceil(f.oy-f.scale*lo(b,box)),Ht)],z:hi(c,box)});}
function viewObjective(spec,ground){
 const {f,target,actual,foreground,modelMask,registered}=spec;if(![target,actual,foreground,modelMask,registered].every(a=>a.length===size))throw Error('Fixed source arrays required.');
 const samples=registered.reduce((n,m,i)=>n+(m===1&&Number.isFinite(target[i])?1:0),0),fgCount=foreground.reduce((n,m)=>n+(m?1:0),0);if(!samples||!fgCount)throw Error('No measured source samples.');
 const missing=sumTable(foreground.map((m,i)=>m&&!modelMask[i]?1:0)),outside=sumTable(foreground.map((m,i)=>!m&&!modelMask[i]?1:0)),cache=new Map(),projectBox=project(f,ground);
 const quant=.25;
 function forDepth(z){
  const k=Math.round(z/quant),prior=cache.get(k);if(prior)return prior;
  const depth=k*quant,pos=new Float64Array(size),neg=new Float64Array(size);
  for(let i=0;i<size;i++){if(registered[i]!==1||!Number.isFinite(target[i])||(Number.isFinite(actual[i])&&depth<=actual[i]))continue;const gain=cost(target[i],actual[i])-cost(target[i],depth);if(gain>0)pos[i]=gain;else neg[i]=-gain;}
  const q={gain:sumTable(pos),loss:sumTable(neg)};if(cache.size>=192)cache.delete(cache.keys().next().value);cache.set(k,q);return q;
 }
 return box=>{const {rect,z}=projectBox(box),q=forDepth(z),m=missing(rect)/fgCount,x=outside(rect)/fgCount,g=q.gain(rect)/samples,l=q.loss(rect)/samples;return {missing:m,outside:x,gain:g,loss:l,score:(g+2*m)/(1+4*l+4*x)};};
}
function makeObjective(specs,ground=0,focusView=null){
 if(!specs.length||specs.some(s=>s.basis!=='uploaded-photo'))throw Error('Only original assigned uploaded views admitted.');
 if(focusView&&!specs.some(s=>s.f.pose.id===focusView))throw Error('Focus must be an original assigned view.');const views=specs.map(s=>({score:viewObjective(s,ground),weight:focusView===s.f.pose.id?4:1}));
 return placed=>{const box={min:[0,1,2].map(i=>Math.min(...placed.cells.map(c=>c.box.min[i]))),max:[0,1,2].map(i=>Math.max(...placed.cells.map(c=>c.box.max[i])))},r=views.map(v=>({...v.score(box),weight:v.weight})),hit=r.reduce((n,v)=>n+v.weight*(v.gain+2*v.missing),0),outside=r.reduce((n,v)=>n+v.loss+v.outside,0),score=r.reduce((n,v)=>n+v.weight*v.score,0)/(1+2*outside);return {hit,outside,score};};
}
function objective(layout,p,meshes,focusView=null){
 const ground=layout.mount.groundPlaneStuds??0,specs=[];
 for(const [i,f] of p.frames.entries()){const reg=p.registered[i],fg=p.foregroundRegistered[i];if(f.pose.oblique||!reg||reg.clipped||!fg||fg.clipped||p.refs[i]?.basis!=='uploaded-photo')continue;const m=Depth.modelMap(layout,f,meshes),r=Raster.createRasters({frames:[f]},meshes,ground).raster(layout.placements)[0];if(m.clipped||r.clipped)throw Error('Original source model clipped.');specs.push({f,basis:'uploaded-photo',target:Depth.targetMap(p.target,f),actual:m.depth,registered:reg.mask,foreground:fg.mask,modelMask:r.mask});}
 if(specs.length!==4)throw Error('Four actual assigned source views required.');
 return makeObjective(specs,ground,focusView);
}
function diverse(rows,cap){const seen=new Set(),families=new Map(),selected=[],add=x=>{if(selected.length<cap&&!seen.has(x.o.sig)){selected.push(x);seen.add(x.o.sig);}};for(const x of rows){const p=x.o.added.find(p=>x.o.skins.includes(p.id)),k=[x.o.face,Math.floor(p.position[0]/5),Math.floor(p.position[2]/3),Math.round(p.position[1]/2),x.o.part,x.o.lifted?1:0].join(':');if(!families.has(k))families.set(k,[]);families.get(k).push(x);}for(const r of rows.slice(0,Math.floor(cap*.65)))add(r);for(let n=0;selected.length<cap;n++){let any=false;for(const a of families.values())if(a[n]){any=true;add(a[n]);}if(!any)break;}return selected;}
async function run(seed,prepared,meshes,roots,{priorAccess=null,original=null,prior=null,cap=1600,sourceCap=720,fullCap=40,maxPosesPerOrientation=100000,passes=2,allowLift=true,focusView=null,normalSet=undefined,progress=()=>{}}={}){
 const ground=seed.mount.groundPlaneStuds??0,exact=E.create(prepared,meshes,ground),depth=Depth.ranker(prepared,meshes,ground),feature=FV.create(seed,prepared,meshes,{protectEstimated:true}),oldRole=original?FR.create(original,prepared,meshes):null,priorRole=prior?FV.create(prior,prepared,meshes,{protectEstimated:true}):null,clash=Clash.create(meshes),nominal=N.sourceEvaluator(prepared),support=Support.graph(seed.placements,roots),regions=Shape.regionalReview(seed).regions;
 let current=seed,currentAccess=priorAccess,initialAccess=priorAccess,graph=support;const accepted=[],diagnostics=[];
 if(priorAccess){if(priorAccess.placementHash!==H.hash(JSON.stringify(seed.placements))||JSON.stringify(priorAccess.placements)!==JSON.stringify(seed.placements)||priorAccess.report.status!==Access.complete||priorAccess.report.stats.residualParts)throw Error('Frozen exact initial access required.');}
 for(let i=0;i<passes;i++){
  const previous=current,proxy=objective(previous,prepared,meshes,focusView);progress('Searching original four-view depth deficits with independently seated native strips…');const e=Edge.options(previous,'depth-edge-'+seed.placements.length+'-'+i,proxy,{cap,allowLift,maxPosesPerOrientation,...(normalSet?{normalSet}:{})}),row={pass:i,...e.stats,depthAccepted:0,sourceAccepted:0,fullChecks:0,rejected:{}};diagnostics.push(row);progress('DEPTH_EDGE_ENUMERATION '+JSON.stringify(row));const reject=k=>row.rejected[k]=(row.rejected[k]??0)+1;
  const focusGain=d=>focusView?d.views.find(v=>v.id===focusView)?.gain??0:d.gain;const ranked=[];for(const o of e.groups){if(previous.placements.length+o.added.length>C.MAX||!Mount.screenCladding(previous,o.added).ok){reject('static wheel reserve');continue;}const d=depth.rankAdditions(previous,o.added);if(!d.eligible||d.gain<=EPS||focusGain(d)<=EPS){reject('exact estimated hull depth');continue;}row.depthAccepted++;ranked.push({o,d});}
  ranked.sort((a,b)=>focusGain(b.d)-focusGain(a.d)||b.d.gain-a.d.gain||b.o.metric.score-a.o.metric.score||a.o.added.length-b.o.added.length);const sourceRank=[];
  for(const {o,d} of diverse(ranked,sourceCap)){const s=exact.rankAdditions(previous,o.added);if(!s.eligible||!nominal.rankAdditions(previous,o.added).eligible){reject('original source contour');continue;}row.sourceAccepted++;sourceRank.push({o,d,s});}
  sourceRank.sort((a,b)=>focusGain(b.d)-focusGain(a.d)||b.d.gain-a.d.gain||b.s.gain-a.s.gain||a.o.added.length-b.o.added.length);
  for(const {o,d,s} of diverse(sourceRank,Math.max(fullCap*4,fullCap))){if(row.fullChecks>=fullCap)break;const prefix={...previous,placements:previous.placements.concat(o.added)};if(!feature.compare(prefix).eligible||priorRole&&!priorRole.compare(prefix).eligible){reject('protected source role');continue;}row.fullChecks++;const next=Edge.merge(previous,o);if(!next){reject('exact native mates');continue;}
   const nextGraph=Support.graph(next.placements,roots,support.targets);
   if(!Support.compare(support,nextGraph).nonRegression||!Support.compare(graph,nextGraph).nonRegression||!exact.compare(seed,next).eligible||!exact.compare(previous,next).eligible||!depth.compare(seed,next).eligible||!depth.compare(previous,next).eligible||!nominal.compare(seed,next).eligible||!feature.compareExact(next).eligible||priorRole&&!priorRole.compareExact(next).eligible||oldRole&&!oldRole.compare(next).eligible||!Acc.protectExterior(seed,next,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(next).regions)||!clash.screen(previous.placements,next.placements).eligible){reject('full native source and support');continue;}
   const a=await Access.review({id:'depth-edge-'+i,placements:next.placements},progress);if(a.report.status!==Access.complete||a.report.stats.residualParts||!a.chaptersLdr){reject('provisional assembly replay');continue;}initialAccess??=await Access.review({id:'depth-edge-baseline',placements:seed.placements},progress);if(!Access.compareReviewed(initialAccess,a).ok||currentAccess&&!Access.compareReviewed(currentAccess,a).ok){reject('original extraction sequence');continue;}
   accepted.push({part:o.part,parts:o.added.length,roots:o.rootCount,normal:o.normal,lifted:o.lifted,sourceGain:s.gain,depthGain:d.gain,depthViews:d.views,chapters:a.report.chapters.length,hash:H.hash(JSON.stringify(next.placements))});current=next;currentAccess=a;graph=nextGraph;progress('DEPTH_EDGE_ACCEPTED '+JSON.stringify(accepted.at(-1)));break;
  }
  progress('DEPTH_EDGE_PASS '+JSON.stringify(row));if(current===previous)break;
 }
 return {candidate:current===seed?null:current,access:current===seed?null:currentAccess,summary:{focusView,accepted,diagnostics,source:exact.compare(seed,current),depth:depth.compare(seed,current),role:feature.compareExact(current),support:Support.compare(support,graph),...flags},...flags};
}
module.exports=Object.freeze({sumTable,project,viewObjective,makeObjective,objective,diverse,run});

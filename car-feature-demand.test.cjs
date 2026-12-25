const assert=require('node:assert/strict'),fs=require('node:fs'),N=require('./car-nine-view-evaluation'),T=require('./car-vehicle-target'),F=require('./car-feature-demand'),Projection=require('./cad-fixed-projection'),Native=require('./cad-native-raster'),Visuals=require('./car-fixed-view-visuals'),Assets=require('./car-browser-native-assets');
(async()=>{
 const W=N.WIDTH,H=N.HEIGHT,plan={schema:'technic-car-scale-plan-v1',source:{frontEnd:'left'},dimensions:{lengthStuds:36,overallWidthStuds:20,heightStuds:12},target:{stations:Array.from({length:37},(_,x)=>({x,bottom:0,top:12,planWidth:20}))}},target=T.reconstruct(plan),prepared=N.prepare(target,{});
 const side={width:72,height:24,data:new Uint8Array(72*24).fill(1)},end={width:40,height:24,data:new Uint8Array(40*24).fill(1)};
 for(const [i,m] of [[0,end],[2,side],[4,end]]){prepared.refs[i]={mask:m,basis:'original-synthetic-outline'};prepared.registered[i]=N.register(m,prepared.frames[i]);}
 const sideCue={role:'side-window',view:'side',box:{left:.25,top:.20,width:.4,height:.3}},cues={schema:'technic-car-feature-cues-v1',physicalFitCertified:false,features:[sideCue]},study=F.prepare(prepared,cues,'left');
 assert.equal(study.report.status,'estimated-cue-surfaces',study.report.reason);const region=study.regions[0];assert(region.samples.length>100);assert(region.samples.every(s=>s.position[2]===10&&s.depth===10&&prepared.registered[2].mask[s.pixel]));assert.equal(region.rawPixels,region.estimatedSurfacePixels);
 assert.equal(F.prepare(prepared,cues,'right').report.status,'withheld');
 const rightTarget=T.reconstruct({...plan,source:{frontEnd:'right'}}),right=N.prepare(rightTarget,{});right.refs[2]={mask:side,basis:'original-synthetic-outline'};right.registered[2]=N.register(side,right.frames[2]);
 const flipped=F.prepare(right,cues,'right').regions[0];assert(Math.abs((region.fixedBox.left+flipped.fixedBox.right)/2-(prepared.frames[2].rect.left+prepared.frames[2].rect.right)/2)<1e-8);
 assert.equal(F.prepare(prepared,{...cues,features:[sideCue,sideCue]},'left').report.status,'withheld');
 const missing={...prepared,registered:prepared.registered.slice()};missing.registered[2]=null;assert.equal(F.prepare(missing,cues,'left').report.status,'withheld');
 assert.equal(F.prepare(prepared,null,'left').report.status,'withheld');
 const front=F.prepare(prepared,{...cues,features:[{role:'grille',view:'front',box:{left:.35,top:.4,width:.3,height:.2}}]},'left').regions[0];assert(front.samples.every(s=>s.position[0]===0&&s.depth===0));
 const rear=F.prepare(prepared,{...cues,features:[{role:'rear-window',view:'rear',box:{left:.25,top:.2,width:.5,height:.2}}]},'left').regions[0];assert(rear.samples.every(s=>s.position[0]===36&&s.depth===36));
 const f={u:[1,0,0],v:[0,1,0],n:[0,0,1],scale:1,ox:90,oy:64},mesh=z=>({vertices:[[-15,-15,z],[15,-15,z],[0,15,z]],triangles:[0,1,2]}),buf=()=>({depth:new Float64Array(W*H).fill(-Infinity),owner:new Int32Array(W*H).fill(-1),ambiguous:new Uint8Array(W*H),data:new Uint8ClampedArray(W*H*4),colour:[100,150,200]}),a=buf(),b=buf();
 Projection.project(mesh(2),f,{...a,ownerId:1});Projection.project(mesh(-2),f,{...a,ownerId:0});
 Projection.project(mesh(-2),f,{...b,ownerId:0});Projection.project(mesh(2),f,{...b,ownerId:1});
 assert.deepEqual(a.owner,b.owner);assert.equal(a.owner[64*W+90],1);assert.equal(a.depth[64*W+90],2);assert.equal(a.ambiguous[64*W+90],0);Projection.project(mesh(2),f,{...a,ownerId:2});assert.equal(a.ambiguous[64*W+90],1);Projection.project(mesh(3),f,{...a,ownerId:3});assert.equal(a.ambiguous[64*W+90],0);assert.throws(()=>Projection.project(mesh(2),f,{...a,ownerId:-1}),/owner buffer/);
 // A controlled depth fixture exercises every withheld cause and conflicting
 // cue role; only exact original mapped source tests below assess real parts.
 const samples=Array.from({length:20},(_,i)=>({pixel:i,key:i+',0,0',position:[i*.5,0,10],depth:10}));
 const depth=new Float64Array(W*H).fill(-Infinity),owner=new Int32Array(W*H).fill(-1),ambiguous=new Uint8Array(W*H);
 for(let i=0;i<20;i++){if(i<12){owner[i]=0;depth[i]=10;}else if(i<14){owner[i]=0;depth[i]=7;}else if(i<16){owner[i]=0;depth[i]=12;}else if(i<18){owner[i]=1;depth[i]=10;}}
 ambiguous[11]=1;
 const parts=[{id:'body',part:'32525',body:true},{id:'base',part:'32525',body:false}],maps=new Map([[2,{depth,owner,ambiguous,counts:new Uint32Array([16,2])}]]);
 const local={regions:[{id:'window',role:'side-window',view:'left',index:2,samples}]},r=F.assess(local,parts,maps);
 assert.deepEqual(r.regions[0].tally,{supported:11,missing:2,recessed:2,protruding:2,nonBody:2,ambiguous:1});assert.equal(r.regions[0].demandSampleCount,9);assert.equal(r.hints[0].placementId,'body');assert.equal(r.hints[0].colourAvailabilityVerified,false);assert.equal(r.hints[0].transparentMouldVerified,false);
 const conflict=F.assess({regions:[...local.regions,{id:'grille',role:'grille',view:'left',index:2,samples:samples.slice(0,6)}]},parts,maps);assert.equal(conflict.hints.length,0);assert.equal(conflict.conflicts[0].placementId,'body');
 // True mapped real-part geometry on the same fixed cameras. This is only
 // a surface coupon, not a connected or physically buildable assembly.
 const placements=[{id:'a',part:'32525',position:[14,8,9.5],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},{id:'b',part:'32525',position:[14,8,6],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},{id:'base',part:'32525',position:[23,8,9.5],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}],design={id:'original-feature-depth-coupon',placements,ground:0,bodyModules:[{id:'a-skin',added:[placements[0]]},{id:'b-skin',added:[placements[1]]}]};
 const meshes=await Assets.load(async url=>new Response(fs.readFileSync(url))),native=Native.createRasters(prepared,meshes).raster(placements),visuals=Visuals.pack(prepared.frames,native,native),candidate={design,visuals},before=JSON.stringify(candidate),review=F.review(study,prepared,candidate,meshes);
 assert.equal(JSON.stringify(candidate),before);assert.equal(review.physicalFitCertified,false);assert.equal(review.independentCADAccepted,false);
 assert(review.regions[0].tally.supported>0&&review.regions[0].tally.missing>0);assert(review.regions[0].visibleBodyParts.some(p=>p.placementId==='a'));assert(!review.regions[0].visibleBodyParts.some(p=>p.placementId==='b'||p.placementId==='base'));
 // Exact additive owner-map delta is identical to a fresh all-part replay.
 const parentPlacements=[placements[0],placements[2]],parentDesign={...design,id:'parent-feature-depth',placements:parentPlacements,bodyModules:[design.bodyModules[0]]},parentNative=Native.createRasters(prepared,meshes).raster(parentPlacements),parentVisuals=Visuals.pack(prepared.frames,parentNative,parentNative);
 const parentState=F.depthOwners(parentDesign,prepared,parentVisuals,meshes,[2]),snapshot=Array.from(parentState.maps.get(2).owner),delta=F.extendOwners(parentState,prepared,[placements[1]],meshes),deltaReview=F.assess(study,delta.parts,delta.maps);
 const completeDesign={...design,placements:[...parentPlacements,placements[1]]},completeNative=Native.createRasters(prepared,meshes).raster(completeDesign.placements),completeVisuals=Visuals.pack(prepared.frames,completeNative,completeNative),completeReview=F.review(study,prepared,{design:completeDesign,visuals:completeVisuals},meshes);
 for(const k of ['regions','hints','conflicts'])assert.deepEqual(deltaReview[k],completeReview[k]);assert.deepEqual(Array.from(parentState.maps.get(2).owner),snapshot);
 assert.throws(()=>F.extendOwners(parentState,prepared,[placements[0]],meshes),/distinct added/);
 const wrong=structuredClone(candidate);wrong.visuals.source[2].bits=Visuals.packMask(new Uint8Array(W*H));assert.throws(()=>F.review(study,prepared,wrong,meshes),/does not reproduce/);
 console.log('PASS fixed raw orthogonal feature mapping, exact estimated face points, side reversal, source-depth ownership and occlusion, per-cause unresolved demand, conflicting roles, exact real-mapped source mask parity, and no colour/physical certification:',review.regions[0].tally);
})().catch(e=>{console.error(e);process.exitCode=1});

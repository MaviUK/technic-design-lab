/* Original synthetic utility-car benchmark snapshot, not a real vehicle,
 * official LEGO model, source photographs or a physically verified build. */
const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Skin=require('./car-exterior-skin'),C=require('./connections'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),M=require('./editor-model');
const l=require('./scripts/fixtures/utility-curved-incumbent.json'),cues={features:[]},snapshot=JSON.stringify(l);
const endProfiles=Object.fromEntries(['front','rear'].map((view,i)=>{
 const height=110,width=Math.round(height*l.dimensions.overallWidthStuds/l.dimensions.heightStuds),w=width+20,h=height+20,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=(y-10)/(height-1),fraction=Math.min(1,.62+i*.02+d*.58);data.set(d>=0&&d<=1&&Math.abs(x-(width+20)/2)<=width/2*fraction?[188,33,42,255]:[255,255,255,255],(y*w+x)*4);}
 return [view,Core.analyse({width:w,height:h,data},{view:'front'})];
}));
const cont=Skin.continuityEvaluator(l),before=C.validateAssembly(l.placements),fixed=Skin.sectionEvaluator(l,Skin.sectionPlan(l,endProfiles));
assert(before.ok);


// Independent fixed source evaluator on the same original synthetic side
// and overhead masks. The injected veto is separately labelled a control,
// not an observed source failure on a real or synthetic car.
const Nine=require('./car-nine-view-evaluation'),Target=require('./car-vehicle-target');
function image(w,h,p){const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(p(x,y),(y*w+x)*4);return {width:w,height:h,data};}
function inside(points,x,y){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[c,d]=points[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;}
const sidePoints=[[20,106],[20,74],[63,72],[88,34],[246,32],[288,42],[300,81],[300,106]],widths=[[20,48],[75,57],[165,59],[250,57],[300,48]],paint=[188,33,42,255],white=[255,255,255,255],tyre=[21,21,21,255];
function halfWidth(x){if(x<20||x>300)return 0;for(let i=1;i<widths.length;i++)if(x<=widths[i][0]){const [a,b]=widths[i-1],[c,d]=widths[i];return b+(d-b)*(x-a)/(c-a);}return 0;}
const side=Core.analyse(image(320,150,(x,y)=>[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2)?tyre:inside(sidePoints,x,y)?paint:white));
const top=Core.analyse(image(320,150,(x,y)=>halfWidth(x)>0&&Math.abs(y-75)<=halfWidth(x)?paint:white),{view:'top'});
const actual=Nine.sourceEvaluator(Nine.prepare(Target.reconstruct(l,{sideBasis:'uploaded-photo',topBasis:'uploaded-photo'}),{side:{profile:side,basis:'uploaded-photo'},top:{profile:top,basis:'uploaded-photo'},frontDirection:'left'}));
const options={endProfiles,continuityGuard:cont,maxGroups:1},baseline=Skin.refineCrossSections(l,cues,options),origin=baseline.placements.slice(l.placements.length);
const signature=ps=>JSON.stringify(ps.flatMap(p=>C.place(p).cells.map(c=>JSON.stringify(c.box))).sort()),reject=signature(origin);
const isRejected=ps=>signature(ps)===reject;
assert.equal(baseline.crossSectionSkin.groups[0].newSectionSamples,8);
const trueRank=actual.rankAdditions(l,origin),trueExact=actual.compare(l,baseline);assert(trueRank.eligible&&trueExact.eligible&&trueRank.guardedViews===2);assert.deepEqual(trueRank.views,trueExact.views);
function testFallback(mode){
 const sourceEvaluator={rankAdditions:(a,b)=>{const r=actual.rankAdditions(a,b);return {...r,eligible:r.eligible&&(mode!=='rank'||!isRejected(b))};},compare:(a,b)=>{const r=actual.compare(a,b);return {...r,eligible:r.eligible&&(mode!=='exact'||!isRejected(b.placements.slice(a.placements.length)))};}};
 const out=Skin.refineCrossSections(l,cues,{...options,sourceEvaluator,...(mode==='protected'?{candidateGuard:(a,b)=>!isRejected(b.placements.slice(a.placements.length))}: {})}),r=out.crossSectionSkin,search=r.sourceSearch;
 assert.equal(JSON.stringify(l),snapshot);assert.equal(r.groups.length,1);assert.equal(r.groups[0].mode,'mirrored-stud-deck-extension');assert.equal(r.addedParts,2);assert.equal(r.groups[0].newSectionSamples,4);assert(!isRejected(out.placements.slice(l.placements.length)));
 assert.equal(search.failedComparison,0);assert.equal(search.selected.length,1);assert.equal(search.selected[0].guardedViews,2);assert.deepEqual(search.selected[0].views,actual.compare(l,out).views);
 if(mode==='rank')assert(search.rejectedBySource>0);if(mode==='exact')assert(search.exactRejected>0);if(mode==='protected')assert(r.candidateGuard.rejected>0);
 assert(fixed.compare(l,out,{exact:true}).eligible);assert(cont.compare(l,out,{exact:true}).eligible);assert(actual.compare(l,out).eligible);
 assert.deepEqual(out.placements.slice(0,l.placements.length),l.placements);assert.deepEqual(out.mount,l.mount);const audit=C.validateAssembly(out.placements),key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),keys=new Set(audit.mates.map(key));assert(audit.ok&&before.mates.every(m=>keys.has(key(m))));
 return search;
}
for(const mode of ['rank','exact','protected'])testFallback(mode);
const blocked=Skin.refineCrossSections(l,cues,{...options,sourceEvaluator:{rankAdditions:()=>({eligible:false,guardedViews:2}),compare:()=>{throw Error('must not reach full comparison');}}});assert.equal(blocked.crossSectionSkin.status,'withheld');assert.deepEqual(blocked.placements,l.placements);assert.equal(blocked.crossSectionSkin.sourceSearch.exactChecks,0);
console.log('Synthetic paired-end selection: independent real raster delta/full parity; injected best-geometry veto at ranking, full comparison or protected-candidate gate retains a valid alternate 2-piece leaf pair with +4 curved samples. All actual source masks, fixed surface rays, existing mates and wheel reservations preserved. Full veto retains incumbent.');

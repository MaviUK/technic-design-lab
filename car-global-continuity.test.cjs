const assert=require('node:assert/strict'),Skin=require('./car-exterior-skin'),Shell=require('./car-shell-bodywork'),Shape=require('./car-shape-review'),C=require('./connections'),M=require('./editor-model');
const v={name:'sloped',nx:4,samples:7,target:Float64Array.from([1,1,2,2,1,NaN,2,2])},paint=(depth,body)=>({depth:Float64Array.from(depth),body:Uint8Array.from(body)});
const a=Skin.continuityRaster(v,paint([1,1,2,2,1,0,2,2],[1,1,0,1,1,0,0,1]));
assert.equal(a.summary.cladSamples,5);assert.equal(a.summary.linkedEdges,3);assert.equal(a.summary.patches,2);assert.equal(a.summary.largestPatchSamples,3);
const b=Skin.continuityRaster(v,paint([1,1,2,2,1,0,2,2],[1,1,1,1,1,0,1,1]));
assert.equal(b.summary.cladSamples,7);assert.equal(b.summary.linkedEdges,b.summary.targetEdges);assert.equal(b.summary.patches,1);assert.equal(b.summary.largestPatchSamples,7);
const owned=Skin.continuityRaster(v,{...paint([1,1,2,2,1,0,2,2],[1,1,1,1,1,0,1,1]),owner:['p','p','q','q','p',null,'q','q']});assert.equal(owned.summary.crossPanelLinks,1);
// A one-stud target slope is permitted; a one-stud *residual* step is not.
const c=Skin.continuityRaster(v,paint([1,1,1,2,1,0,2,2],[1,1,1,1,1,0,1,1]));
assert.equal(c.summary.cladSamples,7);assert(c.summary.stepEdges>0);assert(c.summary.linkedEdges<b.summary.linkedEdges);
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'});
function fixture(rear=false){
 const x=rear?23.5:2.5,sign=rear?1:-1;
 return {schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:22,heightStuds:6.5,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,11],[9,2,-11],[17,2,11],[17,2,-11]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:5,bottom:0,planWidth:Math.min(22,16+(rear?26-i:i)*2.2)}))},placements:[raw('lower','32278',[x,2,-7]),raw('upper','32278',[x,4,-7]),raw('upright','32523',[x-sign,2,0],X,Y),raw('low-pin','2780',[x-sign*.5,2,0],X,Y),raw('high-pin','2780',[x-sign*.5,4,0],X,Y)],shellBodywork:{appearance:{},panels:[],partIds:[]}};
}
for(const rear of [false,true]){
 const seed=fixture(rear),frozen=JSON.stringify(seed),e=Skin.continuityEvaluator(seed),out=Shell.refineRegional(seed,{maxPanels:2,continuityEvaluator:e}),r=out.regionalBodywork;
 assert.equal(JSON.stringify(seed),frozen);assert(r.continuitySearch.evaluated>0);assert.equal(r.continuitySearch.failedComparison,0);assert(r.panels.length>0);
 const pred=e.rankAdditions(seed,out.placements.slice(seed.placements.length),r.panels.map(p=>p.id)),exact=e.compare(seed,out);
 assert.deepEqual(pred,exact);assert(exact.eligible);assert(exact.netLinks>0);assert.equal(exact.lostLinks,0);assert.equal(exact.lostSamples,0);assert(C.validateAssembly(out.placements).ok);assert.deepEqual(out.bom,M.bom(out.placements));assert(Shape.preservesRegions(Shape.regionalReview(seed).regions,Shape.regionalReview(out).regions));assert.deepEqual(out.mount,seed.mount);assert.deepEqual(Shell.refineRegional(seed,{maxPanels:2,continuityEvaluator:e}),out);
 // Nominal body paint lost to an explicit neutral detail is a true local
 // regression even though all positions and the silhouette are identical.
 assert.throws(()=>e.score({...out,dimensions:{...out.dimensions,lengthStuds:28}}),/fixed continuity target/);
 const neutral={...out,featureBodywork:{appearance:Object.fromEntries(r.panels.map(p=>[p.id,'neutral']))}};
 const loss=e.compare(out,neutral);assert(!loss.eligible);assert(loss.lostLinks>0);assert(loss.lostSamples>0);
 console.log(rear?'rear':'front','selected',r.panels.length,'panel(s),',exact.netLinks,'new visible links,',exact.netSamples,'new clad samples; exact ray parity and occlusion guard passed');
}
console.log('Fixed global body continuity: masked windows/wheel targets, slope-relative steps, patch joins, no row wrapping, actual mounted shell selection, and loss veto.');
// A narrow, low, authored target exposes the limitation of ranking by
// projected envelope area: nominal repair can fill outline cells while
// sitting too far below the visible deck. The continuity-ranked alternative
// selects different fully seated panels at the same part count.
const seed=fixture();for(const s of seed.target.stations){s.top=4.5;s.planWidth=Math.min(22,10+s.x*2.2);}
const e=Skin.continuityEvaluator(seed),nominal=Shell.refineRegional(seed,{maxPanels:2}),joined=Shell.refineRegional(seed,{maxPanels:2,continuityEvaluator:e}),delta=e.compare(nominal,joined,{exact:false});
assert.notDeepEqual(nominal.placements,joined.placements);assert.equal(nominal.placements.length,joined.placements.length);assert(delta.eligible&&delta.netLinks>0);assert(C.validateAssembly(joined.placements).ok);assert(Shape.preservesRegions(Shape.regionalReview(seed).regions,Shape.regionalReview(joined).regions));
console.log('Narrow low-deck fixture: nominal '+e.score(nominal).views.reduce((n,v)=>n+v.linkedEdges,0)+' → continuity-ranked '+e.score(joined).views.reduce((n,v)=>n+v.linkedEdges,0)+' visible near-depth links at identical part count.');
const nominal4=Shell.refineRegional(seed,{maxPanels:4}),joined4=Shell.refineRegional(seed,{maxPanels:4,continuityEvaluator:e}),d4=e.compare(nominal4,joined4,{exact:false});
const cross=q=>e.score(q).views.reduce((n,v)=>n+v.crossPanelLinks,0);
assert.equal(nominal4.placements.length,joined4.placements.length);assert.notDeepEqual(nominal4.placements,joined4.placements);assert(d4.eligible&&d4.netCrossPanelLinks>0);assert(C.validateAssembly(joined4.placements).ok);
console.log('Four-panel low-deck comparison: '+cross(nominal4)+' → '+cross(joined4)+' near-depth links across distinct visible panels, at the same piece budget.');

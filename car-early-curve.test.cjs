const assert=require('node:assert/strict'),Skin=require('./car-exterior-skin'),Shell=require('./car-shell-bodywork'),C=require('./connections'),Shape=require('./car-shape-review');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'});
function fixture(rear=false){
 const x=rear?23.5:2.5,sign=rear?1:-1;
 return {schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:22,heightStuds:6.5,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,11],[9,2,-11],[17,2,11],[17,2,-11]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:5,bottom:0,planWidth:Math.min(22,16+(rear?26-i:i)*2.2)}))},placements:[raw('lower','32278',[x,2,-7]),raw('upper','32278',[x,4,-7]),raw('upright','32523',[x-sign,2,0],X,Y),raw('low-pin','2780',[x-sign*.5,2,0],X,Y),raw('high-pin','2780',[x-sign*.5,4,0],X,Y)],shellBodywork:{appearance:{},panels:[],partIds:[]}};
}


const seed=fixture();for(const s of seed.target.stations){s.top=4.5;s.planWidth=Math.min(22,10+s.x*2.2);}
const width=140,height=42,y0=3,ratio=.63,ref={schema:'technic-car-orthogonal-photo-v1',view:'front',bounds:{width,height},rows:Array.from({length:height},(_,i)=>{const y=(1-(i+.5)/height)*seed.dimensions.heightStuds,frac=y>=y0?ratio:Math.min(1,ratio+(y0-y)*.18),n=Math.round(width*frac),min=Math.floor((width-n)/2);return {min,max:min+n-1};})};
const plan=Skin.sectionPlan(seed,{front:ref,rear:ref}),ev=Skin.sectionEvaluator(seed,plan),snapshot=JSON.stringify(seed);
assert(ev&&ev.samples>0);
const control=Shell.refineRegional(seed,{maxPanels:4}),curve=Shell.refineRegional(seed,{maxPanels:4,curveEvaluator:ev}),delta=ev.compare(control,curve),r=curve.regionalBodywork;
assert.equal(JSON.stringify(seed),snapshot);assert.equal(r.curveSearch.failedComparison,0);assert(r.curveSearch.rejected>0);assert.equal(r.panels.length,4);assert.equal(control.placements.length,curve.placements.length);assert.notDeepEqual(control.placements,curve.placements);assert(delta.eligible);assert.equal(delta.netClad,12);assert.equal(delta.addedExcess,0);
const a=Shape.regionalReview(control),b=Shape.regionalReview(curve);assert.equal(a.meanOverlapPercent,b.meanOverlapPercent);assert(Shape.preservesRegions(a.regions,b.regions));assert.equal(Skin.review(control)[2].cladSamples,0);assert.equal(Skin.review(curve)[2].cladSamples,760);
const pred=ev.rankAdditions(seed,curve.placements.slice(seed.placements.length),r.panels.map(p=>p.id));assert.deepEqual(pred,ev.compare(seed,curve,{exact:true}));assert(pred.eligible&&pred.addedExcess===0);
const v=C.validateAssembly(curve.placements);assert(v.ok);assert.deepEqual(curve.placements.slice(0,seed.placements.length),seed.placements);assert.deepEqual(curve.mount,seed.mount);
assert.throws(()=>ev.score({...curve,dimensions:{...curve.dimensions,lengthStuds:25}}),/fixed dimensions/);
const neutral={...curve,featureBodywork:{appearance:Object.fromEntries(r.panels.map(p=>[p.id,'neutral']))}};assert(!ev.compare(curve,neutral).eligible);
assert.deepEqual(Shell.refineRegional(seed,{maxPanels:4,curveEvaluator:ev}).placements,curve.placements);
assert.equal(r.curveSearch.physicalFitCertified,false);
console.log('Early curve-guided shell: +12 fixed near-envelope samples, 0 additional protruding samples, 0 to 760 broad deck samples at identical four panels and 30.22% regional mean; exact ray parity, original joints and unchanged chassis.');

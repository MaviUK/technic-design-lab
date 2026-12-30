const assert=require('node:assert/strict'),Nine=require('./car-nine-view-evaluation'),Shell=require('./car-shell-bodywork'),Shape=require('./car-shape-review'),C=require('./connections'),M=require('./editor-model');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'});
function fixture(rear=false){
 const x=rear?23.5:2.5,sign=rear?1:-1;
 return {schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:22,heightStuds:6.5,lengthStuds:26,axlesStuds:[9,17]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[9,2,11],[9,2,-11],[17,2,11],[17,2,-11]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:27},(_,i)=>({x:i,top:6.5,bottom:0,planWidth:Math.min(22,16+(rear?26-i:i)*2.2)}))},placements:[raw('lower','32278',[x,2,-7]),raw('upper','32278',[x,4,-7]),raw('upright','32523',[x-sign,2,0],X,Y),raw('low-pin','2780',[x-sign*.5,2,0],X,Y),raw('high-pin','2780',[x-sign*.5,4,0],X,Y)],shellBodywork:{appearance:{},panels:[],partIds:[]}};
}
const target={schema:'technic-vehicle-target-v1',frontEnd:'left',dimensions:{lengthStuds:26,heightStuds:6.5,widthStuds:22}};
function evaluator(rear=false,narrow=false){
 // Independent authored tapered plan outline, not a render of any candidate.
 const width=260,height=220,columns=Array.from({length:width},(_,i)=>{
   const x=rear?width-1-i:i,half=narrow?12:Math.min(110,80+x*.11);return {min:Math.ceil(110-half),max:Math.floor(109+half)};
 });
 return Nine.sourceEvaluator(Nine.prepare(target,{top:{profile:{view:'top',bounds:{width,height},columns},basis:'uploaded-photo'},frontDirection:'left'}));
}
for(const rear of [false,true]){
 const base=fixture(rear),saved=JSON.stringify(base),e=evaluator(rear),out=Shell.refineRegional(base,{maxPanels:2,sourceEvaluator:e});
 const r=out.regionalBodywork,s=r.sourceSearch;
 assert.equal(JSON.stringify(base),saved);assert.equal(e.hardSourceViews,1);assert(s.evaluated>0);assert.equal(s.compared,s.evaluated);assert.equal(s.failedComparison,0);assert.equal(r.panels.length,2);assert.equal(s.selected.length,1);assert(s.selected[0].recoveredPixels>0);assert(s.selected[0].meanGain>0);
 const added=out.placements.slice(base.placements.length),pred=e.rankAdditions(base,added),actual=e.score(out);
 assert.deepEqual(pred.after,actual.views);assert(pred.eligible&&pred.gain>0);assert(e.compare(base,out).eligible);assert.equal(pred.recoveredPixels,s.selected[0].recoveredPixels);
 assert(C.validateAssembly(out.placements).ok);assert.deepEqual(out.mount,base.mount);assert.deepEqual(out.bom,M.bom(out.placements));assert(Shape.preservesRegions(Shape.regionalReview(base).regions,Shape.regionalReview(out).regions));
 assert.deepEqual(Shell.refineRegional(base,{maxPanels:2,sourceEvaluator:e}),out);
 // The same additions can be rejected against a much narrower independent outline.
 const n=evaluator(rear,true),offOutline=[raw('side-excess','32523',[13,3,8],X,Y)],bad=n.rankAdditions(base,offOutline);assert.equal(bad.eligible,false);assert(bad.addedExcessPixels>0);assert.equal(bad.recoveredPixels,0);assert.deepEqual(bad.after,n.score({...base,placements:base.placements.concat(offOutline)}).views);const narrower=Shell.refineRegional(base,{maxPanels:2,sourceEvaluator:n});
 assert(narrower.regionalBodywork.sourceSearch.rejectedBySource>0);assert(n.compare(base,narrower).eligible);
 // Union prediction handles a wholly out-of-frame piece identically to full render.
 const clipped=[raw('outside','32523',[100,3,0],X,Z)],clip=n.rankAdditions(base,clipped);assert(!clip.eligible);assert.deepEqual(clip.after,n.score({...base,placements:base.placements.concat(clipped)}).views);
 console.log(rear?'rear':'front','ranked',s.evaluated,'proposals; recovered',pred.recoveredPixels,'pixels; +',pred.gain.toFixed(3),'percentage points; narrow-reference rejection',narrower.regionalBodywork.sourceSearch.rejectedBySource);
}
const base=fixture(),none=Nine.sourceEvaluator(Nine.prepare(target,{})),legacy=Shell.refineRegional(base,{maxPanels:2}),fallback=Shell.refineRegional(base,{maxPanels:2,sourceEvaluator:none});
assert.deepEqual(legacy.placements,fallback.placements);assert.equal(fallback.regionalBodywork.sourceSearch.status,'no-scoreable-straight-on-reference');
console.log('Source-ranked actual mounted panel groups preserve nominal constraints, exact union scores, source-reject impossible proposals, and fall back only without a straight-on reference.');
// The same uploaded end is withheld until explicitly assigned; it can then
// guard precisely one camera, not both or an unrelated generated tile.
const Core=require('./car-photo-model'),endWidth=200,endHeight=80,endData=new Uint8ClampedArray(endWidth*endHeight*4);
for(let y=0;y<endHeight;y++)for(let x=0;x<endWidth;x++){const body=y>=15&&y<=64&&x>=20&&x<=179&&Math.abs(x-100)<=((y-15)/49*16+64);endData.set(body?[190,35,40,255]:[255,255,255,255],(y*endWidth+x)*4);}
const endProfile=Core.analyse({width:endWidth,height:endHeight,data:endData},{view:'front'}),uploaded={profile:endProfile,basis:'uploaded-photo'};
for(const role of ['', 'front','rear','invalid']){
 const src={front:uploaded,uploadedEndRole:role},refs=Nine.references(src),expected=role==='front'?0:role==='rear'?4:null;
 for(const i of [0,4])assert.equal(!!refs[i].mask,i===expected);
 const prepared=Nine.prepare(target,src),source=Nine.sourceEvaluator(prepared),score=source.score(base);
 assert.equal(source.hardSourceViews,expected===null?0:1);
 assert.equal(score.views.length,expected===null?0:1);
 if(expected!==null){assert.equal(score.views[0].id,role);assert.equal(score.views[0].basis,'uploaded-photo');assert(score.views[0].referencePixels>0);assert.equal(score.views[0].advisory,false);}
}
console.log('Explicit uploaded front/rear role scores exactly the selected fixed camera; unassigned or invalid roles score neither.');
// Deliberately discordant authored side contour: a raised nose and very
// low centre. A nominal-only search chooses large horizontal panels; the
// source-ranked search must choose a different supported configuration.
const sideWidth=260,sideHeight=65,sideTop=Array.from({length:sideWidth},(_,i)=>sideHeight-(i<50?45:10)),sideBottom=Array(sideWidth).fill(sideHeight-1);
const discordant=Nine.sourceEvaluator(Nine.prepare(target,{side:{profile:{bounds:{width:sideWidth,height:sideHeight,top:0},top:sideTop,bottom:sideBottom},basis:'uploaded-photo'},frontDirection:'left'}));
const nominal=Shell.refineRegional(base,{maxPanels:2}),guided=Shell.refineRegional(base,{maxPanels:2,sourceEvaluator:discordant}),nominalScore=discordant.score(nominal).views[0].iouPercent,guidedScore=discordant.score(guided).views[0].iouPercent;
assert(nominalScore>0&&guidedScore>nominalScore);assert.notDeepEqual(nominal.placements,guided.placements);assert.equal(guided.regionalBodywork.panels.length,2);assert(C.validateAssembly(guided.placements).ok);assert(discordant.compare(base,guided).eligible);assert(Shape.preservesRegions(Shape.regionalReview(base).regions,Shape.regionalReview(guided).regions));
console.log('Discordant synthetic side fixture: nominal-only',nominalScore+'% → source-ranked '+guidedScore+'%; different supported group retained.');
// The UI uses one transferable reference snapshot for every synchronous and
// worker consumer. The snapshot preserves the selected end role but never
// copies the input element or its raw uploaded file into the worker payload.
const fs=require('node:fs'),vm=require('node:vm'),ui=fs.readFileSync(require.resolve('./car-photo-ui.js'),'utf8'),helper=ui.match(/function fixedSource\(\)\{[^\n]+\}/)?.[0],oppositeHelper=ui.match(/function oppositeSource\(\)\{[^\n]+\}/)?.[0];
assert(helper&&oppositeHelper);const ctx={profile:null,sideBasis:'uploaded-photo',refs:{front:{...uploaded,file:{secret:'not a profile'}},opposite:{state:'empty',profile:null,basis:null},top:{profile:null,basis:null}},referenceReview:null,referenceTiles:null,manualEndRole:{value:'rear'},frontEnd:{value:'left'},reverse:{checked:false},tolerance:{value:'55'}};
const capture=()=>structuredClone(vm.runInNewContext(oppositeHelper+';'+helper+';fixedSource()',ctx));
const snapshot=capture();assert.equal(snapshot.uploadedEndRole,'rear');assert.equal(snapshot.front.file,undefined);assert.equal(snapshot.oppositeEnd,null);assert(Nine.references(snapshot)[4].mask);assert(!Nine.references(snapshot)[0].mask);
ctx.refs.opposite={...uploaded,state:'ready',file:{secret:'not a profile'}};const paired=capture();assert.equal(paired.oppositeEnd.role,'front');assert.equal(paired.oppositeEnd.file,undefined);assert(Nine.references(paired)[0].mask&&Nine.references(paired)[4].mask);
ctx.refs.front.basis='generated-sheet';const sheet=capture();assert.equal(sheet.uploadedEndRole,null);assert.equal(sheet.oppositeEnd,null);
assert.equal((ui.match(/fixedSource\(\)/g)||[]).length,9);assert.equal((ui.match(/frontDirection:frontEnd\.value/g)||[]).length,1);
console.log('One structured-clone-safe role-specific source snapshot shared across all eight view/generation/worker call sites.');

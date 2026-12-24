const assert=require('node:assert/strict'),V=require('./car-vehicle-target'),H=require('./car-shape-hypotheses'),Core=require('./car-photo-model'),Scale=require('./car-scale-model');
const L=30,W=12,axles=[7,23],radius=3,tyreWidth=2;
function fixture(type,top=true,frontEnd='left'){
 const heights={coupe:9,hatchback:10,van:12,pickup:10,sports:7};
 const h=heights[type],deck=type==='sports'?4.5:5;
 const shape=x=>type==='van'?h:type==='hatchback'?deck+(h-deck)*Math.min(1,Math.max(0,(x-6)/5),Math.max(0,(30-x)/3)):type==='pickup'?deck+(h-deck)*Math.min(1,Math.max(0,(x-6)/4),Math.max(0,(18-x)/3)):deck+(h-deck)*Math.min(1,Math.max(0,(x-7)/5),Math.max(0,(24-x)/5));
 const stations=Array.from({length:L+1},(_,x)=>({x,top:shape(x),bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=radius?radius-Math.sqrt(radius**2-(x-a)**2):Infinity)),planWidth:type==='van'?W:W-Math.max(0,3-Math.min(x,L-x))}));
 return {schema:'technic-car-scale-plan-v1',source:{frontEnd,topView:top?{view:'top'}:null},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:h,axlesStuds:axles.slice(),trackStuds:10},wheelProposal:{radiusStuds:radius,widthStuds:tyreWidth,centres:axles.flatMap(x=>[-5,5].map(z=>[x,radius,z]))},target:{stations}};
}
function endProfile(type,h,narrow=false){
 const width=144,height=h*10+20,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const Y=(height-10-y)/10,Z=Math.abs((x-width/2)/10),half=type==='van'?6:Y>5?(narrow?2.5:4.5):6;
   const hit=Y>=0&&Y<=h&&Z<=half&&(Y>=2||Z>=4);
   data.set(hit?[80,100,125,255]:[255,255,255,255],(y*width+x)*4);
 }
 return Core.analyse({width,height,data},{view:'front'});
}
const results=[];
for(const type of ['coupe','hatchback','van','pickup','sports']){
 const p=fixture(type),end=endProfile(type,p.dimensions.heightStuds),t=V.reconstruct(p,{primaryEnd:end,secondaryEnd:end}),original=t.grid.cells.slice(),input=JSON.stringify(p),study=H.generate(t,p),g=t.grid,[nx,ny,nz]=g.n;
 assert.equal(study.candidates.length,7);assert.equal(study.summary.physicalFitCertified,false);assert.deepEqual(t.grid.cells,original);assert.equal(JSON.stringify(p),input);assert.deepEqual(study.summary,H.generate(t,p).summary);
 assert.deepEqual(study.summary.parameters.axlesStuds,axles);assert.equal(study.summary.parameters.sillHeightStuds,2);
 assert.equal(study.summary.parameters.roof===null,type==='van');
 if(type!=='van'){const r=study.summary.parameters.roof;assert(r.crestHeightStuds>=p.dimensions.heightStuds-.5);assert(r.startX<r.endX);assert(r.crestX>=r.startX&&r.crestX<=r.endX);}
 assert.equal(study.summary.parameters.arches.length,2);
 const previews=study.candidates.slice(1);assert(previews.some(c=>c.summary.repair.addedSamples>0));
 assert(new Set(previews.map(c=>c.summary.quality.occupiedSamples)).size>=4);
 for(const c of previews){
   assert.equal(c.summary.quality.outsideSamples,0);assert(c.summary.bodySamples>0);assert.equal(c.summary.physicalFitCertified,false);
   assert(c.summary.repair.addedSamples<=c.summary.repair.budgetSamples);assert(c.summary.repair.finalEndIoU>=c.summary.repair.initialEndIoU);
   for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
     const i=(x*ny+y)*nz+z,j=(x*ny+y)*nz+nz-1-z;
     assert.equal(c.cells[i],c.cells[j]);assert(!(c.bodyCells[i]&&study.wheelFields.reserve[i]));assert(c.cells[i]<=t.grid.cells[i]);
     if(study.wheelFields.wheel[i])assert(c.cells[i]);
   }
   if(c.summary.review.eligible){assert(c.summary.review.losses.every(l=>l.lossPoints<=H.policy.maxPrimaryLossPoints));assert(c.summary.review.reviewLossPoints<=H.policy.maxReviewLossPoints);}
 }
 const chosen=study.candidates.find(c=>c.id===study.selectedId);assert(chosen.summary.review.eligible);assert.equal(study.selectedId,({coupe:'sculpted',hatchback:'sculpted',van:'sculpted',pickup:'rounded',sports:'visual-hull'})[type]);
 const guides=H.guides(study,'sculpted'),raised=H.guides(study,'sculpted',2);assert(guides.lines.length>0);assert.deepEqual(raised.lines[0],guides.lines[0].map(p=>[p[0],p[1]+2,p[2]]));
 assert(!JSON.stringify(study.summary).includes('"cells"'));assert(!JSON.stringify(study.summary).includes('"grid"'));
 results.push({type,selected:study.selectedId,preview:study.conditionalPreviewId,closure:t.summary.closure.end.coveragePercent,roof:study.summary.parameters.roof?.crestX??null});
}
const p=fixture('pickup',true,'right'),t=V.reconstruct(p,{primaryEnd:endProfile('pickup',10)});
const reversed=H.generate(t,p);assert.equal(reversed.summary.parameters.arches[1].role,'front');assert.equal(reversed.summary.parameters.frontDeck.toX,L);
const missing=fixture('coupe',false),provisional=H.generate(V.reconstruct(missing),missing);assert.equal(provisional.selectedId,'visual-hull');assert.equal(provisional.conditionalPreviewId,null);assert(provisional.candidates.slice(1).every(c=>!c.summary.review.eligible));
const conflict=H.generate(V.reconstruct(p,{primaryEnd:endProfile('pickup',10),secondaryEnd:endProfile('pickup',10,true)}),p);
assert(conflict.candidates.slice(1).every(c=>c.summary.review.reviewLossPoints!==null));
assert.throws(()=>H.generate(t,{...p,wheelProposal:{...p.wheelProposal,centres:[[7,3,-5],[7,3,-5],[23,3,-5],[23,3,5]]}}),/symmetric four-wheel/);
assert.throws(()=>V.compareField(t,new Uint8Array(3)),/grid/);
const bad=t.grid.cells.slice();bad[0]=2;assert.throws(()=>V.compareField(t,bad),/binary/);
assert.throws(()=>H.guides(reversed,'not-a-shape'),/Unknown shape/);
console.log('PASS original five-class parametric geometry search, symmetric masks, reserved wheel space, constrained repair, depth and opposite-end gates, provenance/summary, deterministic selection, guide positions and orientation.',results);

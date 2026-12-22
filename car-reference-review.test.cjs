const assert=require('node:assert/strict'),R=require('./car-reference-review'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Sheet=require('./car-reference-sheet');
const colour=[198,24,30],w=320,h=160;
const side=(reverse=false,shift=0)=>(x,y)=>{if(reverse)x=w-1-x;return (x>=20&&x<=299&&y>=83&&y<=113)||(x>=98+shift&&x<=224+shift&&y>=47&&y<=87)||[75,245].some(c=>(x-c)**2+(y-110)**2<=22**2);};
const front=(span=76)=>(x,y)=>Math.abs(x-160)<(y<65?span*.72:span)&&y>=30&&y<140;
const top=(x,y)=>x>=20&&x<=299&&Math.abs(y-80)<(x<60||x>259?55:66);
const perspective=(x,y)=>x>=55&&x<=265&&y>=42&&y<=130;
function image(fn,paint=colour){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){const x=i%w,y=Math.floor(i/w);data.set(fn(x,y)?[...paint,255]:[245,245,245,255],i*4);}return {width:w,height:h,data};}
const tiles=[front(),perspective,side(),perspective,front(80),perspective,side(true,3),perspective,top].map((f,i)=>({label:Sheet.views[i],pixels:image(f)}));
const a=R.inspect(tiles);assert.equal(a.evidence.views.length,9);assert(a.evidence.views.every(x=>x.usable));assert.equal(a.evidence.views.filter(v=>v.role==='perspective').length,4);assert(a.profiles.side.wheels&&a.profiles.otherSide.wheels);
const f=R.reconcile(a,a.profiles.side,a.profiles.side.wheels,{frontProfile:a.profiles.front,topProfile:a.profiles.top});assert(f.side.used);assert(f.end.used);assert.notDeepEqual(f.designProfile.top,a.profiles.side.top);assert.deepEqual(f.designProfile.bottom,a.profiles.side.bottom);assert.deepEqual(f.designProfile.wheels,a.profiles.side.wheels);assert(f.endWidthRatio!==a.profiles.front.bounds.width/a.profiles.front.bounds.height);
const paint=R.paintSuggestion(a,a.profiles.side);assert.equal(paint.used.length,4);
const normal=Scale.generate(a.profiles.side,a.profiles.side.wheels,{mode:'wheel-56',frontView:a.profiles.front,topView:a.profiles.top}),blended=Scale.generate(f.designProfile,a.profiles.side.wheels,{mode:'wheel-56',frontView:a.profiles.front,topView:a.profiles.top,endWidthRatio:f.endWidthRatio});assert(blended.validation.ok);assert.notEqual(blended.target.frontWidthStuds,normal.target.frontWidthStuds);assert(blended.target.widthMethod.includes('corroborated'));
const raw=R.reconcile(a,a.profiles.side,a.profiles.side.wheels,{frontProfile:a.profiles.front,allowSide:false,allowEnd:false});assert.equal(raw.designProfile,a.profiles.side);assert.equal(raw.endWidthRatio,null);
assert.throws(()=>R.inspect(tiles,{otherSide:2}),/different cells/);
const missing=tiles.slice();missing[6]={pixels:image(()=>false)};const bad=R.inspect(missing);assert(!bad.evidence.views[6].usable);assert(!R.reconcile(bad,bad.profiles.side,bad.profiles.side.wheels,{frontProfile:bad.profiles.front}).side.used);
const contradictory={...a,profiles:{...a.profiles,otherEnd:{...a.profiles.otherEnd,bounds:{...a.profiles.otherEnd.bounds,width:250}}}};assert(!R.reconcile(contradictory,a.profiles.side,a.profiles.side.wheels,{frontProfile:a.profiles.front}).end.used);
const wrongDir=R.inspect(tiles,{otherSideDirection:'left'});assert(R.reconcile(wrongDir,wrongDir.profiles.side,wrongDir.profiles.side.wheels).side.contourError>=f.side.contourError);
const evidence=JSON.stringify(a.evidence);assert(!evidence.includes('pixels'));assert(!evidence.includes('data'));assert.equal(a.evidence.physicalFitCertified,false);
console.log('PASS nine-view reference evidence: five orthogonal analyses, four perspective appearance checks, side blend and preserved landmarks, corroborated end width, colour consensus, invalid/real replacement fallback and privacy.');


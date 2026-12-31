'use strict';
const A=require('node:assert/strict'),Core=require('../car-photo-model'),W=require('../car-wheel-arc-fit'),F=require('./original-mesh-vehicle-fixtures');
const historical=['hatchback','pickup','coupe','estate','van','crossover','roadster'],additional=['cabover','fastback'],rows=[],profile=img=>Core.foregroundRuns.attach(Core.analyse(img,{view:'side',includeMask:true})),actual=p=>W.diagnose({basis:'uploaded-photo',profile:p});
for(const [width,height,background,views] of [[480,260,'studio',['left','right']],[320,180,'white',['left']],[720,390,'studio',['left']]])for(const name of [...historical,...additional])for(const view of views){
 const img=F.render(F.mesh(name),view,{width,height,background}),p=profile(img),q=actual(p),c=F.config[name],truth=2*c.rad*img.camera.scale,centres=c.axles.map(x=>width/2+x*img.camera.right[0]*img.camera.scale-.5).sort((a,b)=>a-b);
 A(p.wheels&&q.status==='candidate',name+' '+view+' '+width);A.equal(q.basis,'uploaded-photo');A.equal(q.outlineMethod,'automatic-extracted-foreground');A.equal(q.appliedAutomatically,false);A.equal(q.calibrated,false);A.equal(q.semanticTyreRecognition,false);A.equal(q.physicalFitCertified,false);A.equal(q.estimate.method,'multi-band circular contour estimate');
 const old=Math.abs(p.wheels.diameter-truth),next=Math.abs(q.estimate.diameter-truth),left=Math.abs(q.estimate.leftX-centres[0]),right=Math.abs(q.estimate.rightX-centres[1]);
 if(historical.includes(name)){if(width!==720)A(next<old,name+' expected diameter improvement');else A(next<=old+.25&&next<.4,name+' high-resolution diameter regression outside pixel tolerance');}
 else {
  // Additional original classes include near-exact baseline estimates;
  // subpixel uncertainty cannot guarantee a strict improvement on an
  // already nearly perfect estimate. Large baseline errors must improve.
  A(next<(width===720?.4:.5),name+' additional class diameter error exceeds pixel tolerance');
  A(old>=.5?next<old:next<=old+.35,name+' additional class regression exceeds quantisation tolerance');
  if(name==='fastback'&&[320,720].includes(width)){A.equal(q.measurements.terminalBodyIntrusion.excludedBands,1);A.equal(q.measurements.wheels[0].centreRange,.5);}
  else A.equal(q.measurements.terminalBodyIntrusion,undefined);
 }
 A(left<1&&right<1,name+' wheel centre error exceeds one pixel');
 rows.push({name,view,width,old,next,left,right});
 if(width===480&&view==='left'){A.equal(W.diagnose({basis:'ai-generated-sheet',profile:p}).status,'unavailable');A.equal(W.diagnose({basis:'imported-sheet',profile:p}).status,'unavailable');A.equal(W.diagnose({basis:'uploaded-photo',profile:{...p,foregroundRuns:null}}).status,'unavailable');A.throws(()=>actual({...p,bottom:p.bottom.map((x,i)=>i===5?x+1:x)}));}
}
function fake(kind){
 const width=320,height=180,data=new Uint8ClampedArray(width*height*4),hit=(x,y)=>{const body=x>=20&&x<=300&&y>=73&&y<=115||x>=100&&x<=230&&y>=45&&y<=83;
  if(kind==='rectangles')return body||[75,245].some(c=>Math.abs(x-c)<=20&&y>=110&&y<=142);
  if(kind==='no-wheel')return body;
  if(kind==='one-wheel')return body||(x-75)**2+(y-110)**2<=25**2;
  if(kind==='different-wheels')return body||(x-75)**2+(y-116)**2<=26**2||(x-245)**2+(y-128)**2<=14**2;
  if(kind==='tilted')return body||(x-75)**2+(y-112)**2<=24**2||(x-245)**2+(y-122)**2<=24**2;
  if(['two-sided-tail','deep-one-sided','terminal-one-sided'].includes(kind)){
   const wheels=[75,245].some(c=>(x-c)**2+(y-116)**2<=26**2),extension=kind==='two-sided-tail'?x>=40&&x<=110&&y>=115&&y<=126:kind==='deep-one-sided'?x>=30&&x<=75&&y>=115&&y<=135:x>=38&&x<=75&&y>=115&&y<=126;
   return body||wheels||extension;
  }
  if(kind==='wheel-shadow')return body||[75,245].some(c=>(x-c)**2+(y-116)**2<=26**2)||y>=137&&y<=144&&x>=40&&x<=280;
  throw Error('unknown fixture');
 };
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(hit(x,y)?[30,75,155,255]:[255,255,255,255],(y*width+x)*4);
 return {width,height,data};
}
for(const kind of ['rectangles','no-wheel','one-wheel','different-wheels','tilted','wheel-shadow','two-sided-tail','deep-one-sided']){const p=profile(fake(kind)),q=actual(p);A.notEqual(q.status,'candidate',kind+' unexpectedly recommended '+JSON.stringify(q));A.equal(q.estimate,null);A.equal(q.physicalFitCertified,false);}
const tail=actual(profile(fake('terminal-one-sided')));A.equal(tail.status,'candidate');A.equal(tail.measurements.terminalBodyIntrusion.excludedBands,1);A(Math.abs(tail.estimate.diameter-52)<.25);A.equal(tail.appliedAutomatically,false);A.equal(tail.physicalFitCertified,false);
const group=rows.filter(r=>r.width===480&&historical.includes(r.name)),mean=(a,k)=>a.reduce((n,q)=>n+q[k],0)/a.length;
A.deepEqual(Object.keys(F.config),[...historical,...additional]);A.equal(rows.filter(q=>historical.includes(q.name)).length,28);A.equal(rows.length,36);A(mean(group,'next')<.2&&mean(group,'old')>1);
console.log('MULTI_BAND_WHEEL_ARC_BENCHMARK '+JSON.stringify({rows,baselineMean:mean(group,'old'),multiBandMean:mean(group,'next'),physicalFitCertified:false}));

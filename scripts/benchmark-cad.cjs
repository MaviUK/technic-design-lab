#!/usr/bin/env node
/* Local private regression: photo sheet -> existing parametric chassis ->
   native LDraw conversion. No image or CAD placements printed/committed. */
const fs=require('node:fs'),assert=require('node:assert/strict'),Sheet=require('../car-reference-sheet'),Review=require('../car-reference-review'),Scale=require('../car-scale-model'),Mount=require('../car-wheel-mount'),B=require('../cad-bridge');
const [file,w,h,mode='wheel-56',bundleDir]=process.argv.slice(2);
const width=Number(w),height=Number(h),data=new Uint8ClampedArray(fs.readFileSync(file));assert.equal(data.length,width*height*4);assert(['wheel-56','wheel-81'].includes(mode));
const tiles=Sheet.split({width,height,data}),review=Review.inspect(tiles,Review.defaults,55),{side,front,top,otherEnd}=review.profiles;assert(side?.wheels&&front&&top);
const fitted=Review.reconcile(review,side,side.wheels,{frontProfile:front,topProfile:top,frontDirection:'left',allowSide:true,allowEnd:true}),paint=Review.paintSuggestion(review,side);
const plan=Scale.plan(fitted.designProfile||side,side.wheels,{mode,frontEnd:'left',frontView:front,topView:top,colour:paint?.colour||side.colour,endWidthRatio:fitted.endWidthRatio??null}),mounted=Mount.attach(Scale.build(plan));assert.equal(mounted.mount.status,'nominal-mounted');assert(mounted.validation.ok);
const audit=B.audit(mounted.placements),round=B.verifyRoundTrip(mounted.placements);assert(audit.complete&&round.unchanged);
const details={mode,parts:audit.total,nominalMates:mounted.validation.mates.length,roundTrip:round.unchanged,inventoryPreserved:round.unchanged,physicalFitCertified:false};
if(bundleDir){const G=require('./compare-cad-geometry.cjs');details.geometry=G.compare(mounted.placements,G.loadNative(bundleDir),'left');}
console.log(JSON.stringify(details,null,2));

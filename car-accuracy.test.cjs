const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),Ends=require('./car-end-bodywork'),Accuracy=require('./car-accuracy'),Panels=require('./car-panel-bodywork'),Upper=require('./car-scale-upper'),Shell=require('./car-shell-bodywork'),C=require('./connections'),M=require('./editor-model');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data});
function audit(m){
 for(const p of [m.side,m.top]){
   assert(p.targetAreaStuds>0);assert(p.coveragePercent>=0&&p.coveragePercent<=100);
   assert(p.intersectionOverUnionPercent<=p.coveragePercent);assert.equal(p.coveredAreaStuds+p.missingAreaStuds,p.targetAreaStuds);assert.equal(p.coveredAreaStuds+p.protrudingAreaStuds,p.modelAreaStuds);
 }
 assert.equal(m.physicalFitCertified,false);
}
for(const [mode,frontEnd] of [['wheel-56','left'],['wheel-81','right']]){
 const base=Mount.attach(Scale.generate(profile,profile.wheels,{mode,frontEnd,realLengthMm:4600,realWidthMm:1900}));
 const orig=Panels.refine(Upper.assemble(base,{preferPanels:true})),initial=Shape.review(orig);audit(initial);
 const blank=Shape.review({...base,placements:[]});assert.equal(blank.meanOverlapPercent,0);assert.equal(blank.side.targetAreaStuds,blank.side.missingAreaStuds);assert.equal(blank.top.targetAreaStuds,blank.top.missingAreaStuds);
 const end=Ends.refine(orig),endReview=Shape.review(end);assert(endReview.meanOverlapPercent>=initial.meanOverlapPercent);assert(end.endBodywork.trials<=60);
 const prepared=Accuracy.prepare(base),snapshot=JSON.stringify(prepared),a=Accuracy.finish(prepared),r=a.shapeReview;audit(r.after);
 assert.deepEqual(a.placements.slice(0,base.placements.length),base.placements);
 assert.deepEqual(a.mount,base.mount);assert.deepEqual(a.wheelProposal,base.wheelProposal);assert.equal(a.placements.length,a.bom.reduce((sum,p)=>sum+p.quantity,0));assert(a.placements.length<=M.MAX);
 const validation=C.validateAssembly(a.placements);assert(validation.ok);assert.equal(validation.components.length,1);assert(Mount.screenCladding(base,a.placements.slice(base.placements.length)).ok);
 assert.equal(r.before.meanOverlapPercent,initial.meanOverlapPercent);assert(r.after.meanOverlapPercent>=r.before.meanOverlapPercent);assert.equal(r.alternatives.length,3);assert.equal(a.physicalFitCertified,false);assert.equal(a.buildabilityPromoted,false);
 const shell=a.shellBodywork;assert(shell);assert(shell.panels.length>0);assert(shell.after>shell.before);assert.equal(shell.addedParts,shell.panels.length*3);assert(shell.trials<=100);
 const shellParts=a.placements.filter(p=>shell.partIds.includes(p.id));assert.equal(shellParts.length,shell.addedParts);assert(Mount.screenCladding(base,shellParts).ok);
 const groups=new Map();for(const panel of shell.panels){const p=shellParts.find(p=>p.id===panel.id);assert(p);assert(panel.pins.every(id=>validation.mates.filter(m=>m.shaft===id&&m.type==='pin-joint').length===2));if(!groups.has(panel.group))groups.set(panel.group,[]);groups.get(panel.group).push(p);}
 for(const group of groups.values()){if(group.length===1)assert.equal(group[0].position[2],0);else{assert.equal(group.length,2);assert.equal(group[0].part,group[1].part);assert.deepEqual(group[0].position,[group[1].position[0],group[1].position[1],-group[1].position[2]]);}}
 const alternate=Accuracy.finish(prepared,{reserveCabin:true});assert.equal(JSON.stringify(prepared),snapshot);assert(alternate.shellBodywork.reserveCabin);assert(C.validateAssembly(alternate.placements).ok);assert.deepEqual(alternate.placements.slice(0,base.placements.length),base.placements);assert.deepEqual(alternate.mount,base.mount);
 const capped=Shell.refine(end,{maxParts:end.placements.length});assert.deepEqual(capped.placements,end.placements);assert.equal(capped.shellBodywork.addedParts,0);
 for(const c of [end,a])if(c.endBodywork){
   const added=c.placements.filter(p=>c.endBodywork.partIds.includes(p.id)),v=C.validateAssembly(c.placements);assert(v.ok);assert.equal(added.length,c.endBodywork.addedParts);assert(Mount.screenCladding(base,added).ok);assert.equal(c.endBodywork.physicalFitCertified,false);
   for(const p of added.filter(p=>p.part==='2780'))assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
   for(const m of c.endBodywork.roles.filter(m=>m.status==='nominal-connected')){assert(added.some(p=>p.id===m.partId));const left=(m.role==='front')===(frontEnd==='left');assert(left?m.station<base.dimensions.axlesStuds[0]:m.station>base.dimensions.axlesStuds[1]);}
 }
 console.log(mode+' shape comparison:',r.selected,r.before.meanOverlapPercent+'% → '+r.after.meanOverlapPercent+'%');
}
const unmounted=Scale.generate(profile,profile.wheels,{mode:'wheel-56'}),unmountedResult=Accuracy.assemble(unmounted);
assert.equal(unmountedResult.shapeReview.alternatives.length,1);assert(!unmountedResult.endBodywork);assert.equal(unmountedResult.physicalFitCertified,false);
console.log('Whole silhouette metrics, bounded body candidates and connected end-face safety checks passed.');

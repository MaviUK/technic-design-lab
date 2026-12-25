const assert=require('node:assert/strict'),
 fs=require('node:fs'),vm=require('node:vm');
const Motion=require('./gear-motion.js'),S=require('./two-stage-gearbox.js'),
 P=require('./parts.js'),Cal=require('./gear-calibration.js'),Mesh=require('./gear-mesh-section.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
   this.onclick=null;this.oninput=null;this.disabled=false;this.className='';
   this.classList={toggle(){}};
 }
 set textContent(x){this._text=String(x);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...x){this.children.push(...x);}
 replaceChildren(...x){this.children=[...x];this._text='';}
 click(){return this.onclick?.();}
 remove(){}
}
const ids=['#motion-load','#motion-play','#motion-reset','#motion-export',
 '#motion-angle','#motion-speed','#motion-status','#motion-details','#motion-canvas',
 '#motion-cad-compare','#motion-cad-results','#motion-mesh-compare','#motion-mesh-results'];
const nodes=new Map(ids.map(id=>[id,new Element()]));
const q=id=>nodes.get(id)||null;
q('#motion-angle').value='0';
q('#motion-speed').value='180';
let selected=null,scenes=0,frameUpdates=[],fitted=0,downloads=[],meshMode='ok',deferred=[];
const meshReport={sourceProfile:{totalFrameComparisons:98,nominalOverlapFrames:35,cadReferenceOverlapFrames:0,
 fineMeshOverlapFrames:0,denseMeshOverlapFrames:0,denseTotalFrameComparisons:194,resolutionDisagreementFrames:0,landmarkStagesCompared:2},
 parts:['10928','3648b'].map(id=>({id,teeth:P.byId[id].teeth,triangles:10,
 slices:[{zStuds:0,minimumOuterRadiusStuds:.3,maximumOuterRadiusStuds:.6,nominalGap:{rmsRadialDifferenceStuds:.05},landmarkGap:{rmsRadialDifferenceStuds:.01}}],
 shoulderSlices:[{zStuds:-.35,coveredRays:630,totalRays:720}],sourceUrl:'https://library.ldraw.org/',author:'Test CAD author'})),
 stages:[{id:'stage1',driverPartId:'10928',drivenPartId:'3648b',fineOverlapFrames:0,framesTested:49,denseOverlapFrames:0,denseFramesTested:97,landmarkOverlapFrames:0,denseSamplesPerToothPitch:12}],release:'2026-11',
 physicalVerification:'not-tested',readyForPublicLearning:false};
const scheduled=new Map();let nextId=0;
const root={
 TechnicGearMotion:Motion,TechnicTwoStageGearboxes:S,TechnicParts:P,
 TechnicGearCalibration:Cal,
 TechnicGearMeshSection:{supportedGearboxIds:Mesh.supportedGearboxIds,compareGearbox(placements,meshes){
   assert.equal(placements.length,9);assert.deepEqual(Object.keys(meshes).sort(),Mesh.supportedGearboxIds(placements).sort());
   if(meshes['3649'])return {...meshReport,sourceProfile:{...meshReport.sourceProfile,cadReferenceOverlapFrames:null,landmarkStagesCompared:1},
     parts:[...meshReport.parts,{...meshReport.parts[1],id:'3649',teeth:40,slices:[{...meshReport.parts[1].slices[0],landmarkGap:null}]}]};
   return meshReport;
 }},
 LDrawPreview:{get(id){if(meshMode==='fail')return Promise.reject(Error('Unavailable geometry'));
   if(meshMode==='wait')return new Promise(resolve=>deferred.push(()=>resolve({id})));
   return Promise.resolve({id});}},
 TechnicMechanismSelection:{current:()=>selected},
 requestAnimationFrame(cb){let id=++nextId;scheduled.set(id,cb);return id;},
 cancelAnimationFrame(id){scheduled.delete(id);},
 TechnicRenderer:{makeRenderer(canvas,error){
   assert.equal(canvas,q('#motion-canvas'));
   return {
     setScene(parts,id,colours){
       assert.equal(parts.length,9);assert.equal(id,null);
       assert(Array.isArray(colours(parts[0])));
       scenes++;
     },
     fit(){fitted++;},
     setAnimatedFrame(parts){frameUpdates.push(parts);}
   };
 }}
};
const ctx={window:root,
 document:{querySelector:q,createElement:tag=>new Element(tag),body:{append(){}}},
 Blob:class Blob{constructor(parts){this.data=parts.join('');}},
 URL:{createObjectURL(blob){downloads.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}
};
async function main(){
vm.runInNewContext(fs.readFileSync('gear-motion-ui.js','utf8'),ctx);
assert.equal(q('#motion-play').disabled,true);
assert.equal(q('#motion-angle').disabled,true);
assert.equal(q('#motion-mesh-compare').disabled,true);
assert.equal(q('#motion-cad-compare').disabled,true);
assert(q('#motion-status').textContent.includes('Load the selected'));
q('#motion-load').click();
assert.equal(scenes,1);assert.equal(fitted,1);
assert.equal(q('#motion-play').disabled,false);
assert.equal(q('#motion-export').disabled,false);
assert.equal(q('#motion-angle').disabled,false);
assert.equal(q('#motion-mesh-compare').disabled,false);
assert.equal(q('#motion-cad-compare').disabled,false);
assert.equal(frameUpdates.at(-1).length,9);
assert(q('#motion-status').textContent.includes('9:1 demonstration'));
assert(q('#motion-details').textContent.includes('Input 0°'));
assert(q('#motion-details').textContent.includes('Nominal swept-envelope screen'));
assert(q('#motion-details').textContent.includes('Tooth phase study'));
assert(q('#motion-details').textContent.includes('98 sampled planar gear-tooth'));
assert(q('#motion-details').textContent.includes('both middle gears')||
 q('#motion-details').textContent.includes('Both middle gears'));
assert(q('#motion-details').textContent.includes('undercuts'));
q('#motion-cad-compare').click();
assert(q('#motion-cad-results').textContent.includes('LDraw community CAD reference'));
assert(q('#motion-cad-results').textContent.includes('original nominal model 35'));
assert(q('#motion-cad-results').textContent.includes('LDraw landmark-derived model 0'));
assert(q('#motion-cad-results').textContent.includes('CC BY 4.0'));
assert(q('#motion-cad-results').textContent.includes('not an exact physical measurement'));
await q('#motion-mesh-compare').click();
assert(q('#motion-mesh-results').textContent.includes('Full CAD mesh sections'));
assert(q('#motion-mesh-results').textContent.includes('0 / 194'));
assert(q('#motion-mesh-results').textContent.includes('Zero warnings do not prove'));
assert.equal(q('#motion-mesh-compare').disabled,false);
const beforeCAD=frameUpdates.length;assert(beforeCAD>0);
assert.equal(downloads.length,0);
q('#motion-angle').value='90';q('#motion-angle').oninput();
assert(q('#motion-details').textContent.includes('Intermediate -30°'));
assert(q('#motion-details').textContent.includes('Output 10°'));
q('#motion-export').click();
assert.equal(downloads.length,1);
assert.equal(downloads[0].pose.inputDegrees,90);
assert.equal(downloads[0].pose.outputDegrees,10);
assert.equal(downloads[0].dynamicCollisionSimulation,'sampled-2d-nominal-polygon-overlap-only');
assert.equal(downloads[0].sampledToothInterference.physicalVerification,'not-tested');
assert.equal(downloads[0].cadComparison.sourceProfile.nominalOverlapFrames,35);
assert.equal(downloads[0].cadComparison.sourceProfile.cadReferenceOverlapFrames,0);
assert.equal(downloads[0].cadComparison.realToothDimensions,'not-measured');
assert.equal(downloads[0].meshSectionReview.sourceProfile.denseTotalFrameComparisons,194);
assert.equal(downloads[0].readyForPublicLearning,false);
q('#motion-play').click();
assert(q('#motion-status').textContent.includes('reversing at the ends'));
assert.equal(q('#motion-play').textContent,'Pause motion');
assert.equal(scheduled.size,1);
function nextFrame(t){
 const [id,fn]=scheduled.entries().next().value;scheduled.delete(id);fn(t);
}
nextFrame(1000);nextFrame(1100);
assert(q('#motion-details').textContent.includes('Input 99°'));
assert(q('#motion-details').textContent.includes('Output 11°'));
q('#motion-play').click();
assert.equal(q('#motion-play').textContent,'Play motion');
assert.equal(scheduled.size,0);
q('#motion-reset').click();
assert.equal(q('#motion-angle').value,'0');
assert(q('#motion-details').textContent.includes('Input 0°'));
// A failed request must clear the just-displayed report.
meshMode='fail';await q('#motion-mesh-compare').click();
assert(q('#motion-status').textContent.includes('unavailable'));
assert.equal(q('#motion-mesh-results').children.length,0);
meshMode='wait';const pending=q('#motion-mesh-compare').click();
assert.equal(q('#motion-mesh-compare').disabled,true);
selected=S.generate({targetRatio:15,maxWidth:14,maxDepth:8,maxHeight:8}).proposals[0];
assert(selected);
q('#motion-load').click();
for(const resolve of deferred)resolve();
await pending;
assert.equal(q('#motion-mesh-results').children.length,0,'late mesh result must not leak');
assert.equal(q('#motion-mesh-compare').disabled,false);
assert.equal(scenes,2);assert.equal(fitted,2);
assert(q('#motion-status').textContent.includes('selected original gearbox'));
assert(q('#motion-details').textContent.includes('15:1 reduction'));
q('#motion-angle').value='360';q('#motion-angle').oninput();
assert(q('#motion-details').textContent.includes('Output 24°'));
q('#motion-export').click();
assert.equal(downloads.length,2);assert.equal(downloads[1].totalReduction,15);
assert.equal(downloads[1].meshSectionReview,undefined);
assert.equal(downloads[1].cadComparison,undefined,'CAD benchmark for previous model must not leak to another candidate');
assert.equal(q('#motion-cad-compare').disabled,true);
meshMode='ok';await q('#motion-mesh-compare').click();
assert(q('#motion-mesh-results').textContent.includes('not available for every stage (1/2 stages covered)'));
assert(q('#motion-mesh-results').textContent.includes('no selected-landmark reference for this part'));
assert(q('#motion-mesh-results').textContent.includes('3649'));
q('#motion-export').click();assert.equal(downloads.at(-1).meshSectionReview.sourceProfile.cadReferenceOverlapFrames,null);
selected={kind:'two-stage-gearbox',placements:[
 {...selected.placements[0],id:'changed'},...selected.placements.slice(1)]};
q('#motion-load').click();
assert.equal(q('#motion-play').disabled,true);
assert.equal(q('#motion-mesh-compare').disabled,true);
assert.equal(q('#motion-cad-compare').disabled,true);
assert(q('#motion-cad-results').children.length===0);
assert(q('#motion-status').textContent.includes('Cannot load motion preview'));
console.log('PASS motion UI: original or selected gearbox, independent rendered poses, scrub/play/pause/reset, 9:1 and 15:1 angles, local safe report and invalid design refusal.');

}
main().catch(e=>{console.error(e);process.exitCode=1;});

const assert=require('node:assert/strict'),
 fs=require('node:fs'),vm=require('node:vm');
const Motion=require('./gear-motion.js'),S=require('./two-stage-gearbox.js'),
 T=require('./gear-tooth-study.js'),P=require('./parts.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
   this.onclick=null;this.oninput=null;this.disabled=false;this.className='';
   this.classList={toggle(){}};
 }
 set textContent(x){this._text=String(x);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...x){this.children.push(...x);}
 replaceChildren(...x){this.children=[...x];this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const ids=['#motion-load','#motion-play','#motion-reset','#motion-export',
 '#motion-angle','#motion-speed','#motion-phase-mode','#motion-status','#motion-details','#motion-canvas'];
const nodes=new Map(ids.map(id=>[id,new Element()]));
const q=id=>nodes.get(id)||null;
q('#motion-angle').value='0';
q('#motion-speed').value='180';
q('#motion-phase-mode').value='optimised';
let selected=null,scenes=0,frameUpdates=[],fitted=0,downloads=[],meshUpdates=0;
const scheduled=new Map();let nextId=0;
const root={
 TechnicGearMotion:Motion,TechnicTwoStageGearboxes:S,TechnicToothStudy:T,TechnicParts:P,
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
     setMeshOverrides(mesh){
       meshUpdates++;
       assert(mesh['10928'].positions.length>2000);
       assert(mesh['3648b'].positions.length>10000);
     },
     setAnimatedFrame(parts){frameUpdates.push(parts);}
   };
 }}
};
const ctx={window:root,
 document:{querySelector:q,createElement:tag=>new Element(tag),body:{append(){}}},
 Blob:class Blob{constructor(parts){this.data=parts.join('');}},
 URL:{createObjectURL(blob){downloads.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('gear-motion-ui.js','utf8'),ctx);
assert.equal(q('#motion-play').disabled,true);
assert.equal(q('#motion-angle').disabled,true);
assert(q('#motion-status').textContent.includes('Load the selected'));
q('#motion-load').click();
assert.equal(scenes,1);assert.equal(fitted,1);assert.equal(meshUpdates,1);
assert.equal(q('#motion-play').disabled,false);
assert.equal(q('#motion-export').disabled,false);
assert.equal(q('#motion-angle').disabled,false);
assert.equal(frameUpdates.at(-1).length,9);
assert(q('#motion-status').textContent.includes('9:1 demonstration'));
assert(q('#motion-details').textContent.includes('Input 0°'));
assert(q('#motion-details').textContent.includes('Nominal swept-envelope screen'));
assert(q('#motion-details').textContent.includes('phase'));
assert(q('#motion-details').textContent.includes('middle shaft 7.5°'));
assert(q('#motion-details').textContent.includes('Stage 1: 0/25'));
assert(q('#motion-details').textContent.includes('no overlap at sampled assumed phases'));
q('#motion-angle').value='90';q('#motion-angle').oninput();
assert(q('#motion-details').textContent.includes('Intermediate -30°'));
assert(q('#motion-details').textContent.includes('Output 10°'));
q('#motion-export').click();
assert.equal(downloads.length,1);
assert.equal(downloads[0].pose.inputDegrees,90);
assert.equal(downloads[0].pose.outputDegrees,10);
assert.equal(downloads[0].dynamicCollisionSimulation,'not-performed');
assert.equal(downloads[0].readyForPublicLearning,false);
assert.equal(downloads[0].toothPhase,'approximate-assumed-2d-shaft-offsets-only');
assert.equal(downloads[0].experimentalToothStudy.totalApproximateOverlapFrames,0);
assert.equal(downloads[0].experimentalToothStudy.physicalToothGeometry,'not-measured');
q('#motion-phase-mode').value='zero';
q('#motion-phase-mode').onchange();
assert(q('#motion-status').textContent.includes('deliberately unphased'));
assert(q('#motion-details').textContent.includes('Stage 1: 25/25'));
assert(q('#motion-details').textContent.includes('Stage 2: 25/25'));
assert(q('#motion-details').textContent.includes('APPROX_TOOTH_OUTLINE_OVERLAP'));
q('#motion-export').click();
assert.equal(downloads[1].experimentalToothStudy.phaseMode,'zero');
assert.equal(downloads[1].experimentalToothStudy.totalApproximateOverlapFrames,50);
q('#motion-phase-mode').value='optimised';
q('#motion-phase-mode').onchange();
assert(q('#motion-details').textContent.includes('Stage 1: 0/25'));
assert(q('#motion-details').textContent.includes('middle shaft 7.5°'));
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
selected=S.generate({targetRatio:15,maxWidth:14,maxDepth:8,maxHeight:8}).proposals[0];
assert(selected);
q('#motion-load').click();
assert.equal(scenes,2);assert.equal(fitted,2);assert.equal(meshUpdates,2);
assert(q('#motion-status').textContent.includes('selected original gearbox'));
assert(q('#motion-details').textContent.includes('15:1 reduction'));
q('#motion-angle').value='360';q('#motion-angle').oninput();
assert(q('#motion-details').textContent.includes('Output 24°'));
q('#motion-export').click();
assert.equal(downloads.length,3);assert.equal(downloads[2].totalReduction,15);
selected={kind:'two-stage-gearbox',placements:[
 {...selected.placements[0],id:'changed'},...selected.placements.slice(1)]};
q('#motion-load').click();
assert.equal(q('#motion-play').disabled,true);
assert(q('#motion-status').textContent.includes('Cannot load motion preview'));
console.log('PASS motion UI: independent experimental toothed meshes, shared phase offsets, deliberately unphased warnings, playback, two ratios and explicitly unverified export.');
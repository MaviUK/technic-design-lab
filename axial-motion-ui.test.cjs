const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('./axial-motion'),S=require('./two-stage-gearbox'),P=require('./parts');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this._text='';this.value='';this.disabled=false;this.hidden=false;this.classList={toggle(){}};}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(e=>e.textContent).join('');}
 append(...children){this.children.push(...children);}replaceChildren(...children){this.children=[...children];this._text='';}
 click(){this.onclick?.();}remove(){}
}
const ids=['load','demo','editor','scenario','angle','play','reset','export','canvas','controls','status','results','current'];
const nodes=Object.fromEntries(ids.map(id=>['#axial-motion-'+id,new Element()]));
const q=id=>nodes[id];let selected=null,snapshot=null,frames=[],reports=[],scheduled=new Map(),seq=0;
const root={TechnicAxialMotion:A,TechnicTwoStageGearboxes:S,TechnicParts:P,TechnicMechanismSelection:{current:()=>selected},TechnicEditor:{snapshot:()=>snapshot},
 TechnicRenderer:{makeRenderer(c){assert.equal(c,q('#axial-motion-canvas'));return {fit(){},setScene(p){assert(p.length>=22);},setAnimatedFrame(p){frames.push(p);}};}},
 requestAnimationFrame(cb){scheduled.set(++seq,cb);return seq;},cancelAnimationFrame(id){scheduled.delete(id);}};
const ctx={window:root,document:{querySelector:q,createElement:t=>new Element(t),body:{append(){}}},
 Blob:class{constructor(a){this.data=a.join('');}},URL:{createObjectURL(blob){reports.push(JSON.parse(blob.data));return 'blob:test';},revokeObjectURL(){}}};
vm.runInNewContext(fs.readFileSync('axial-motion-ui.js','utf8'),ctx);
assert(q('#axial-motion-play').disabled);assert(q('#axial-motion-canvas').hidden);
q('#axial-motion-load').click();assert(q('#axial-motion-status').textContent.includes('Cannot load'));
q('#axial-motion-demo').click();assert(!q('#axial-motion-canvas').hidden);assert(!q('#axial-motion-export').disabled);
assert.equal(q('#axial-motion-controls').children.length,7);
assert(q('#axial-motion-results').textContent.includes('3 potential interference pairs'));
assert(q('#axial-motion-current').textContent.includes('No potential volume intersection'));
q('#axial-motion-scenario').value='3';q('#axial-motion-scenario').onchange();
assert(q('#axial-motion-current').textContent.includes('active potential envelope intersections'));
q('#axial-motion-export').click();assert.equal(reports.at(-1).selectedPose.activeWarnings.length,1);assert(!reports.at(-1).readyForPublicLearning);
q('#axial-motion-play').click();assert.equal(q('#axial-motion-play').textContent,'Pause path');
function tick(t){const [id,cb]=[...scheduled][0];scheduled.delete(id);cb(t);}
tick(100);tick(3100);assert(q('#axial-motion-current').textContent.includes('Input 360°'));q('#axial-motion-play').click();assert.equal(scheduled.size,0);
q('#axial-motion-reset').click();assert(q('#axial-motion-current').textContent.includes('No potential volume intersection'));
const slider=q('#axial-motion-controls').children[0].children[1];slider.value='.05';slider.oninput();assert.equal(q('#axial-motion-scenario').value,'custom');
assert.equal(frames.at(-1).find(x=>x.id==='input-axle').position[2],3.05);
selected=S.generate().proposals[0];q('#axial-motion-load').click();assert(q('#axial-motion-export').disabled);assert(q('#axial-motion-canvas').hidden);assert.equal(q('#axial-motion-results').textContent,'');
const good=S.generate({targetRatio:2.25,connectedFrameOnly:true,maxWidth:16,maxHeight:12,retainAxles:true,runningClearanceStuds:.05}).proposals[0];snapshot={result:{placements:good.placements}};
q('#axial-motion-editor').click();assert(q('#axial-motion-results').textContent.includes('0 potential interference pairs'));
console.log('PASS axial motion viewer: demonstration, warning scenario, local export, play/pause and reset, coordinate slider, stale failure reset, editor load.');

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const P=require('./parts'),C=require('./connections'),M=require('./editor-model');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this._text='';this._value='';this.disabled=false;this.classes=new Set();this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k),contains:k=>this.classes.has(k)};}
 set className(v){this.classes=new Set(String(v).split(' '));}get className(){return [...this.classes].join(' ');}
 set textContent(x){this._text=String(x);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
 get lastChild(){return this.children.at(-1);}get options(){return this.children;}get value(){return this._value;}set value(v){this._value=String(v);}
 append(...els){this.children.push(...els);}
 replaceChildren(...els){this._text='';this.children=[...els];if(this.tagName==='select')this.value=els[0]?.value||'';}
 setAttribute(k,v){this.attrs[k]=v;}querySelectorAll(tag){return this.children.filter(e=>e.tagName===tag);}
 addEventListener(k,fn){this.events[k]=fn;}click(){this.onclick?.();}setPointerCapture(){}
}
const nodes=new Map(),selectors={};
const q=s=>{if(!nodes.has(s))nodes.set(s,new Element(s.includes('colour')||s.includes('hole')||s==='#editor-category'||s==='#editor-target'||s==='#editor-side'?'select':'div'));return nodes.get(s);};
q('#editor-side').value='1';q('#editor-offset').value='0';
for(const [key,attr,values] of [['[data-nudge]','nudge',['0,.5','1,.5']],['[data-rotate]','rotate',['0','1','2']],['[data-editor-view]','editorView',['iso','top']]])selectors[key]=values.map(v=>{const e=new Element('button');e.dataset[attr]=v;return e;});
let lastScene,lastDownload;
const context={
 document:{querySelector:q,querySelectorAll:s=>selectors[s]||[],createElement:t=>new Element(t),createTextNode:t=>{const n=new Element('text');n.textContent=t;return n;}},
 TechnicCadBridge:require('./cad-bridge'),TechnicEditorModel:M,TechnicParts:P,TechnicConnections:C,LDrawClearance:require('./ldraw-clearance.js'),LDrawInterfaces:require('./ldraw-interfaces.js'),TechnicRenderer:{makeRenderer(){return {setScene(p,id,colour){lastScene={p,id,paint:p.map(colour)};},fit(){},schedule(){},view(){},zoom(){}}}},
 TechCloud:{editorColours:()=>[{colour_id:0,name:'Black',rgb:'05131D'}],editorColour:key=>key==='rb:0'?{name:'Black',rgb:'05131D'}:{name:'Unspecified'},editorSignedIn:()=>true,editorQuantity:()=>2},
 addEventListener(){},confirm:()=>true,download(...a){lastDownload=a;}
};context.window=context;vm.createContext(context);vm.runInContext(fs.readFileSync('editor-ui.js','utf8'),context);
context.TechnicEditor.show();assert.equal(context.TechnicEditor.snapshot().result.placements.length,4);assert(context.TechnicEditor.snapshot().result.validation.ok);
q('#editor-example-mode').value='gear';q('#editor-example').click();assert.equal(context.TechnicEditor.snapshot().result.placements.length,5);assert(context.TechnicEditor.snapshot().result.validation.ok);
q('#editor-example-mode').value='rolling';q('#editor-example').click();assert.equal(context.TechnicEditor.snapshot().result.placements.length,11);assert(context.TechnicEditor.snapshot().result.validation.ok);
q('#editor-new').click();assert.equal(context.TechnicEditor.snapshot(),null);
q('#editor-search').value='32524';q('#editor-search').oninput();q('#editor-add-colour').value='rb:0';q('#editor-add').click();assert.equal(context.TechnicEditor.snapshot().parts[0].colour_key,'rb:0');
selectors['[data-nudge]'][1].click();assert.equal(context.TechnicEditor.snapshot().result.placements[0].position[1],.5);
selectors['[data-rotate]'][1].click();assert.deepEqual(context.TechnicEditor.snapshot().result.placements[0].axis,[1,0,0]);
q('#editor-duplicate').click();assert.equal(context.TechnicEditor.snapshot().result.placements.length,2);
q('#editor-snap').click();assert.equal(context.TechnicEditor.snapshot().result.placements.length,2);assert(!q('#editor-message').classes.has('error'));
q('#editor-undo').click();q('#editor-redo').click();const snapshot=context.TechnicEditor.snapshot();
assert(context.TechnicEditor.restore(snapshot));assert.equal(context.TechnicEditor.snapshot().parts[0].quantity,2);
assert.equal(lastScene.p.length,2);context.TechnicEditor.clearPrivate();assert.equal(context.TechnicEditor.snapshot(),null);
// Transferred car paint remains separate from the physical BOM and survives
// editing, undo/redo, snapshot, restore, explicit catalogue colour and clear.
const car=M.example('pin'),paint=car.map(p=>[p.id,[.2,.4,.6]]);
context.TechnicEditor.loadTechnique(car,paint);assert(!q('#editor-paint-note').classes.has('hidden'));
assert.deepEqual(Array.from(lastScene.paint[0]),[.2,.4,.6]);const painted=context.TechnicEditor.snapshot();assert.equal(painted.result.previewPaint.length,car.length);assert(painted.parts.every(p=>p.colour_key==='unspecified'));
q('#editor-selected-colour').value='rb:0';q('#editor-selected-colour').onchange();assert.notDeepEqual(Array.from(lastScene.paint[0]),[.2,.4,.6]);q('#editor-undo').click();assert.deepEqual(Array.from(lastScene.paint[0]),[.2,.4,.6]);
q('#editor-new').click();assert(q('#editor-paint-note').classes.has('hidden'));q('#editor-undo').click();assert(!q('#editor-paint-note').classes.has('hidden'));
context.TechnicEditor.clearPrivate();assert(context.TechnicEditor.restore(painted));assert.deepEqual(Array.from(lastScene.paint[0]),[.2,.4,.6]);context.TechnicEditor.loadTechnique(car);assert(q('#editor-paint-note').classes.has('hidden'));context.TechnicEditor.clearPrivate();
console.log('PASS preview-only car paint transfer, history, catalogue override, save and reopen.');
console.log('PASS editor UI fixture: example, add, colour, nudge, rotation, duplicate, snap, undo/redo, restore and session clear.');
const model={faces:new Float32Array([0,0,0,20,0,0,0,20,0,180,180,180]),center:[10,10,0],size:[20,20,0]};
context.LDrawPreview={get:async id=>{assert.equal(id,'99002');return model;}};
context.TechnicEditor.addFromLDrawCatalogue({part_id:'99002v',ldraw_model_id:'99002',ldraw_release:'2026-11',name:'Visual catalogue part'}).then(async()=>{
 const design=context.TechnicEditor.snapshot();
 assert.equal(design.parts[0].id,'99002v');
 assert.equal(design.result.modelSources[0].modelId,'99002');
 assert(design.result.validation.issues.some(issue=>issue.code==='PREVIEW_ONLY'));
 context.TechnicEditor.clearPrivate();
 await context.TechnicEditor.hydrate(design);
 assert(context.TechnicEditor.restore(design));
 console.log('PASS catalogue-to-editor visual model integration, save, and reopen.');
 context.TechnicEditor.loadTechnique(M.example('pin'));const beforeCAD=context.TechnicEditor.snapshot();q('#editor-cad-export').click();assert.equal(lastDownload[0],'technic-assembly.ldr');const input=q('#editor-cad-import');input.files=[{name:'saved.ldr',size:lastDownload[1].length,text:async()=>lastDownload[1]}];await input.onchange();assert.equal(context.TechnicEditor.snapshot().result.placements.length,beforeCAD.result.placements.length);assert(q('#editor-message').textContent.includes('Imported'));q('#editor-undo').click();assert.deepEqual(context.TechnicEditor.snapshot(),beforeCAD);
 input.files=[{name:'bad.ldr',size:21,text:async()=> '0 FILE submodel.ldr'}];await input.onchange();assert(q('#editor-message').classes.has('error'));assert.deepEqual(context.TechnicEditor.snapshot(),beforeCAD);console.log('PASS native LDraw export/import UI, undo and invalid-file preservation.');
 // Editor capacity is independently larger than the unchanged automatic
 // planner's 500-piece budget. Preview paint and saved design restore
 // must not silently truncate the extra parts.
 const raw=(id,part,position)=>({id,part,position,axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});
 const large=Array.from({length:301},(_,i)=>raw('large-beam-'+i,'43857',[i,i%2,0])).concat(Array.from({length:300},(_,i)=>raw('large-pin-'+i,'2780',[i+1,.5,0])));
 context.TechnicEditor.loadTechnique(large,large.map(p=>[p.id,[.2,.4,.6]]));
 const largeSnapshot=context.TechnicEditor.snapshot();assert.equal(lastScene.p.length,601);assert(largeSnapshot.result.validation.ok);assert.equal(largeSnapshot.result.previewPaint.length,601);
 context.TechnicEditor.clearPrivate();assert(context.TechnicEditor.restore(largeSnapshot));assert.equal(lastScene.p.length,601);assert.deepEqual(context.TechnicEditor.snapshot(),largeSnapshot);
 assert.deepEqual(Array.from(lastScene.paint[600]),[.2,.4,.6]);console.log('PASS 601 placements, preview paint and restored editor snapshot without truncation.');

}).catch(error=>{console.error(error);process.exitCode=1;});


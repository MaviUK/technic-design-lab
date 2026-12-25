const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),
 A=require('./assembly-sequence'),P=require('./parts'),S=require('./two-stage-gearbox');
class E{
 constructor(){this.children=[];this._text='';this.value='';this.disabled=false;this.hidden=false;this.classList={toggle(){}};}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...v){this.children.push(...v);}
 replaceChildren(...v){this._text='';this.children=v;}
 click(){this.onclick?.();}
 remove(){}
}
const nodes=new Map(['review','review-editor','status','results','step','canvas','prev','next','export','step-details','view-iso','view-side','view-top'].map(id=>['#assembly-'+id,new E()]));
const q=id=>nodes.get(id),downloads=[],scenes=[];let view=null,selected=null,snapshot=null;
const root={TechnicAssemblySequence:A,TechnicParts:P,TechnicMechanismSelection:{current:()=>selected},TechnicEditor:{snapshot:()=>snapshot},
 TechnicRenderer:{makeRenderer:()=>({setScene(p,id){scenes.push({p,id});},fit(){},view(v){view=v;}})}};
const ctx={window:root,document:{querySelector:q,createElement:()=>new E(),body:{append(){}}},
 Blob:class {constructor(v){this.data=v.join('');}},URL:{createObjectURL(b){downloads.push(JSON.parse(b.data));return 'blob:local';},revokeObjectURL(){}}};
vm.runInNewContext(fs.readFileSync('assembly-sequence-ui.js','utf8'),ctx);
assert(q('#assembly-export').disabled);q('#assembly-review').click();assert(q('#assembly-status').textContent.includes('Generate and select'));
selected=S.generate({connectedFrameOnly:true,targetRatio:4,maxWidth:16,maxHeight:10}).proposals[0];
q('#assembly-review').click();assert.equal(q('#assembly-canvas').hidden,false);assert.equal(q('#assembly-step').max,'17');
assert(q('#assembly-results').textContent.includes('17-step'));assert(q('#assembly-results').textContent.includes('No positive axial retention'));
assert(q('#assembly-step-details').textContent.includes('Step 1 of 17'));assert.equal(scenes.at(-1).p.length,1);
q('#assembly-next').click();assert.equal(scenes.at(-1).p.length,2);
q('#assembly-step').value='17';q('#assembly-step').oninput();assert.equal(scenes.at(-1).p.length,17);
assert(q('#assembly-next').disabled);q('#assembly-prev').click();assert.equal(scenes.at(-1).p.length,16);
q('#assembly-view-top').click();assert.equal(view,'top');
q('#assembly-export').click();assert.equal(downloads.at(-1).steps.length,17);assert.equal(downloads.at(-1).physicalVerification,'not-tested');
selected=S.generate({offsetOnly:true,targetRatio:4}).proposals[0];q('#assembly-review').click();
assert(q('#assembly-canvas').hidden);assert(q('#assembly-step').disabled);
assert(q('#assembly-results').textContent.includes('external fixture'));q('#assembly-export').click();assert.equal(downloads.at(-1).steps.length,0);
snapshot={kind:'custom',result:{placements:S.generate().proposals[0].placements}};
q('#assembly-review-editor').click();assert(q('#assembly-results').textContent.includes('Editor snapshot'));assert.equal(q('#assembly-step').max,'9');
snapshot={kind:'custom',result:{placements:[]}};q('#assembly-review-editor').click();assert(q('#assembly-export').disabled);
console.log('PASS assembly review UI: selected and editor snapshots, cumulative 3D steps, navigation, export and blocked fixture, stale state cleared.');

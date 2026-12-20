const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Engine=require('./engineering-comparison.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
  this.onclick=null;this.onchange=null;this.disabled=false;this.className='';
  this.classList={toggle(){}};
 }
 set textContent(x){this._text=String(x);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=[...items];this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const ids=['#engineering-topic','#engineering-case','#engineering-assessment',
 '#engineering-observation','#engineering-part-check','#engineering-geometry-check',
 '#engineering-physical-test','#engineering-summary','#engineering-status',
 '#engineering-record','#engineering-export','#engineering-open-example',
 '[data-tab="editor"]'];
const dom=new Map(ids.map(id=>[id,new Element()]));
const q=id=>dom.get(id)||null;
q('#engineering-topic').value='gear-transmission';
q('#engineering-assessment').value='candidate';
q('#engineering-observation').value='Potential original gear shaft support; check manually.';
q('#engineering-part-check').value='user-reported';
q('#engineering-geometry-check').value='not-checked';
q('#engineering-physical-test').value='not-tested';
const downloads=[];
let openCount=0,tabCount=0;
const Root={TechnicEngineeringStudies:Engine,TechnicTechniques:{
  build(id){assert.equal(id,'spur-gear-pair');return {validation:{ok:true},placements:[{id:'demo'}]};}
 },TechnicEditor:{loadTechnique(placements){assert.equal(placements[0].id,'demo');openCount++;}}};
q('[data-tab="editor"]').onclick=()=>{tabCount++;};
const ctx={window:Root,document:{
 querySelector:q,createElement:tag=>new Element(tag),body:{append(){}}
},Blob:class Blob{constructor(parts){this.data=parts.join('');}},
 URL:{createObjectURL(blob){downloads.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}};
vm.runInNewContext(fs.readFileSync('engineering-comparison-ui.js','utf8'),ctx);
assert.equal(q('#engineering-topic').children.length,5);
assert(q('#engineering-case').children.length>=3);
assert(q('#engineering-summary').textContent.includes('Original engineering hypothesis'));
assert(q('#engineering-summary').textContent.includes('candidate instruction-page references'));
assert(q('#engineering-summary').textContent.includes('No page lead selected')||
 q('#engineering-summary').textContent.includes('source-page leads'));
q('#engineering-case').value=Engine.references('gear-transmission')[0].caseId;
q('#engineering-record').click();
assert(q('#engineering-status').textContent.includes('Saved local research note'));
assert(q('#engineering-summary').textContent.includes('1 user-reported candidate'));
assert(q('#engineering-summary').textContent.includes('unverified'));
q('#engineering-export').click();
assert.equal(downloads.length,1);
assert.equal(downloads[0].reviews.length,1);
assert.equal(downloads[0].reviews[0].readyForPublicLearning,false);
assert.equal(downloads[0].containsImages,false);
q('#engineering-open-example').click();
assert.equal(openCount,1);
assert.equal(tabCount,1);
q('#engineering-topic').value='suspension-steering';
q('#engineering-topic').onchange();
assert(q('#engineering-case').children.length>=1);
assert(q('#engineering-summary').textContent.includes('Suspension and steering')||
 q('#engineering-summary').textContent.includes('Suspension'));
assert(q('#engineering-summary').textContent.includes('not independently'));
q('#engineering-observation').value='';
q('#engineering-record').click();
assert(q('#engineering-status').textContent.includes('Observation must'));
console.log('PASS cross-car comparison UI, source-page dropdown, reviewer note capture, private JSON export and original 3D coupon loading.');
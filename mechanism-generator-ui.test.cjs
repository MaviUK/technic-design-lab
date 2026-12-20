const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./mechanism-generator.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
  this.onclick=null;this.onchange=null;this.disabled=false;this.className='';
  this.classList={toggle(){}};
 }
 set textContent(x){this._text=String(x);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=[...items];this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const ids=['#mechanism-kind','#mechanism-ratio','#mechanism-width','#mechanism-depth',
 '#mechanism-height','#mechanism-stock','#mechanism-status','#mechanism-results',
 '#mechanism-generate','#mechanism-open','#mechanism-export','[data-tab="editor"]'];
const nodes=new Map(ids.map(id=>[id,new Element()]));
const q=id=>nodes.get(id)||null;
for(const [id,value] of [
 ['#mechanism-kind','gear-pair'],['#mechanism-ratio','3'],
 ['#mechanism-width','9'],['#mechanism-depth','6'],['#mechanism-height','5'],
 ['#mechanism-stock','']])q(id).value=value;
const copies=[];let current=null,opened=0,tab=0;
q('[data-tab="editor"]').onclick=()=>{tab++;};
const root={TechnicMechanismGenerator:G,TechnicEditor:{
 loadTechnique(placements){current=placements;opened++;return true;}
}};
const ctx={
 window:root,document:{querySelector:q,createElement:tag=>new Element(tag),body:{append(){}}},
 Blob:class Blob{constructor(chunks){this.data=chunks.join('');}},
 URL:{createObjectURL(blob){copies.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('mechanism-generator-ui.js','utf8'),ctx);
assert.equal(q('#mechanism-kind').value,'gear-pair');
assert.equal(q('#mechanism-ratio').disabled,false);
assert.equal(q('#mechanism-open').disabled,true);
q('#mechanism-export').click();
assert(q('#mechanism-status').textContent.includes('Generate and select'));
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,false);
assert.equal(q('#mechanism-export').disabled,false);
assert(q('#mechanism-results').textContent.includes('nominal candidates fit'));
assert(q('#mechanism-results').textContent.includes('exact nominal ratio'));
assert(q('#mechanism-results').textContent.includes('physical testing'));
assert.equal(opened,0);
q('#mechanism-open').click();
assert.equal(opened,1);
assert.equal(tab,1);
assert.equal(current.length,6);
assert(q('#mechanism-status').textContent.includes('not verified'));
q('#mechanism-export').click();
assert.equal(copies.length,1);
assert.equal(copies[0].ratio,3);
assert.equal(copies[0].physicalVerification,'not-tested');
assert.equal(copies[0].readyForPublicLearning,false);
assert.equal(copies[0].placements.length,6);
const cards=q('#mechanism-results').children.find(x=>x.className==='mechanism-proposal-list');
assert(cards);
assert(cards.children.length>=2);
cards.children[1].children.find(x=>x.tagName==='button').click();
q('#mechanism-export').click();
assert.equal(copies.length,2);
assert.equal(copies[1].selectedIndex,1);
assert.notDeepEqual(copies[1].placements,copies[0].placements);
q('#mechanism-width').value='2';
q('#mechanism-depth').value='2';
q('#mechanism-height').value='2';
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,true);
assert(q('#mechanism-results').textContent.includes('No nominal candidate'));
assert(q('#mechanism-status').textContent.includes('No nominal solution'));
q('#mechanism-width').value='6';q('#mechanism-depth').value='2';
q('#mechanism-height').value='3';
q('#mechanism-kind').value='supported-axle';q('#mechanism-kind').onchange();
assert.equal(q('#mechanism-ratio').disabled,true);
assert.equal(q('#mechanism-open').disabled,true);
q('#mechanism-stock').value='32316:2,4519:1,3713:1';
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,false);
assert(q('#mechanism-results').textContent.includes('One keyed element'));
q('#mechanism-open').click();
assert.equal(opened,2);assert.equal(tab,2);assert.equal(current.length,4);
q('#mechanism-export').click();
assert.equal(copies.length,3);assert.equal(copies[2].kind,'supported-axle');
q('#mechanism-stock').value='32316';
q('#mechanism-generate').click();
assert(q('#mechanism-status').textContent.includes('Enter stock'));
assert.equal(q('#mechanism-open').disabled,true);
assert.equal(q('#mechanism-results').children.length,0);
console.log('PASS generator UI: bounded design suggestions, candidate switching, on-demand editor loading, no-solution state, axle inventory and safe exports.');
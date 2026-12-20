const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const I=require('./step-import.js'),T=require('./technique-library.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
   this.files=[];this.onclick=null;this.onchange=null;this.className='';this.type='';
   this.classList={toggle(){}};}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this._text='';this.children=[...children];}
 click(){this.onclick?.();}
 remove(){}
}
const ids=['#step-inspect','#step-demo','#step-file','#step-status','#step-json',
 '#step-output','#techniques-references','[data-tab="editor"]'];
const nodes=new Map(ids.map(id=>[id,new Element('div')]));
for(let i=0;i<4;i++)nodes.get('#techniques-references').append(new Element('article'));
const downloads=[];
let opened=null,clicked=0;
nodes.get('[data-tab="editor"]').onclick=()=>clicked++;
const context={
 window:{TechnicStepImporter:I,TechnicTechniques:T,
   TechnicEditor:{loadTechnique(parts){opened=parts;}}},
 document:{querySelector:id=>nodes.get(id)||null,createElement:tag=>new Element(tag),
   body:{append(){}}},
 Blob:class Blob{constructor(parts,opts){this.data=parts[0];this.options=opts;}},
 URL:{createObjectURL(blob){downloads.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('step-import-ui.js','utf8'),context);
assert(nodes.get('#techniques-references').children.every(x=>
 x.children.length===1&&x.children[0].textContent.includes('blank step-sequence')));
nodes.get('#step-demo').click();
const output=nodes.get('#step-output');
assert(output.textContent.includes('2 stages'));
assert(output.textContent.includes('Source claim'));
assert(output.textContent.includes('New nominal contacts'));
const firstCard=output.children[3],secondCard=output.children[4];
const firstOpen=firstCard.children.find(x=>x.tagName==='button');
const secondOpen=secondCard.children.find(x=>x.tagName==='button');
firstOpen.click();assert.equal(opened.length,2);assert.equal(clicked,1);
secondOpen.click();assert.equal(opened.length,4);assert.equal(clicked,2);
const review=firstCard.children.at(-1);
const select=review.children[0].children[0],note=review.children[1].children[1-0];
assert.equal(select.tagName,'select');
select.value='compared-by-user';
note.value='My visual comparison, not a proof.';
const actions=output.children.at(-1);
assert.equal(actions.children.length,2);
actions.children[0].click();
assert.equal(downloads[0].schema,'technic-source-study-v1');
assert.equal(downloads[0].steps[0].locator,'Original Technic Design Lab example / stage 1');
actions.children[1].click();
assert.equal(downloads[1].schema,'technic-review-worksheet-v1');
assert.equal(downloads[1].stages[0].status,'compared-by-user');
assert.equal(downloads[1].stages[0].note,'My visual comparison, not a proof.');
assert.equal(downloads[1].readyForPublicLearning,false);
nodes.get('#techniques-references').children[0].children[0].click();
assert.equal(downloads[2].source.setNumber,'42083');
assert.equal(downloads[2].steps.length,0);
nodes.get('#step-json').value='not JSON';
nodes.get('#step-inspect').click();
assert(nodes.get('#step-status').textContent.includes('Invalid'));
assert.equal(nodes.get('#step-output').children.length,0);
nodes.get('#step-json').value=JSON.stringify(I.demo());
nodes.get('#step-inspect').click();
assert(nodes.get('#step-output').textContent.includes('2 stages'));
console.log('PASS stage import UI: local example, progressive builder, review choices, JSON exports and invalid input.');

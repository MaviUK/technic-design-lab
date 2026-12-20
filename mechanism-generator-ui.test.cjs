const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./mechanism-generator.js');
class Element{
 constructor(tag='div'){
   this.tagName=tag;this.children=[];this._text='';this.value='';
   this.onchange=null;this.oninput=null;this.onclick=null;
   this.disabled=false;this.className='';this.type='';
   this.classList={toggle(){}};
 }
 set textContent(t){this._text=String(t);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=[...children];this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const ids=[
 '#mechanism-type','#mechanism-ratio','#mechanism-tolerance',
 '#mechanism-width','#mechanism-depth','#mechanism-height',
 '#mechanism-inventory','#mechanism-generate','#mechanism-export',
 '#mechanism-status','#mechanism-results','[data-tab="editor"]'
];
const nodes=new Map(ids.map(x=>[x,new Element()]));
const q=x=>nodes.get(x)||null;
q('#mechanism-ratio').value='3';
q('#mechanism-tolerance').value='0';
q('#mechanism-width').value='9';
q('#mechanism-depth').value='6';
q('#mechanism-height').value='5';
q('#mechanism-inventory').value='';
let selected=null,opened=0,visited=0,downloaded=[];
q('[data-tab="editor"]').onclick=()=>{visited++;};
const root={TechnicMechanismGenerator:G,TechnicEditor:{
 loadTechnique(model){selected=model;opened++;return true;}
}};
const ctx={window:root,
 document:{querySelector:q,createElement:tag=>new Element(tag),
   body:{append(){}}},
 Blob:class Blob{constructor(parts){this.data=parts.join('');}},
 URL:{createObjectURL(b){downloaded.push(JSON.parse(b.data));return 'blob:private';},
   revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('mechanism-generator-ui.js','utf8'),ctx);
assert.equal(q('#mechanism-type').value,'spur-gear-pair');
assert(q('#mechanism-status').textContent.includes('Select a desired'));
assert.equal(q('#mechanism-export').disabled,true);
q('#mechanism-generate').click();
assert(q('#mechanism-status').textContent.includes('Generation completed locally'));
assert.equal(q('#mechanism-export').disabled,false);
assert(q('#mechanism-results').textContent.includes('original candidate(s)'));
assert(q('#mechanism-results').textContent.includes('Nominal geometry checks passed'));
const cards=q('#mechanism-results').children.filter(x=>x.tagName==='article');
assert(cards.length>=1);
assert(cards[0].textContent.includes('3:1 reduction'));
assert(cards[0].textContent.includes('Envelope'));
assert(cards[0].textContent.includes('8-tooth'));
cards[0].children.find(x=>x.tagName==='button').click();
assert.equal(opened,1);
assert.equal(visited,1);
assert.equal(selected.length,6);
assert(q('#mechanism-status').textContent.includes('Opened original option 1'));
q('#mechanism-export').click();
assert.equal(downloaded.length,1);
assert.equal(downloaded[0].physicalVerification,'not-tested');
assert.equal(downloaded[0].readyForPublicLearning,false);
assert.equal(downloaded[0].candidates[0].status,'nominal-preflight-pass');
assert.equal(downloaded[0].candidates[0].placements.length,6);
q('#mechanism-inventory').value='10928:1,3648b:1,32316:2,4519:2';
q('#mechanism-inventory').oninput();
assert.equal(q('#mechanism-export').disabled,true);
assert.equal(q('#mechanism-results').children.length,0);
q('#mechanism-generate').click();
assert.equal(q('#mechanism-results').children.filter(x=>x.tagName==='article').length,1);
assert(q('#mechanism-status').textContent.includes('Generation completed'));
q('#mechanism-width').value='3';
q('#mechanism-width').oninput();
q('#mechanism-generate').click();
assert(q('#mechanism-status').textContent.includes('No nominal layouts satisfy'));
assert.equal(q('#mechanism-export').disabled,true);
assert(q('#mechanism-results').textContent.includes('No nominal candidate'));
q('#mechanism-width').value='9';
q('#mechanism-type').value='supported-axle';
q('#mechanism-type').onchange();
assert.equal(q('#mechanism-ratio').disabled,true);
assert.equal(q('#mechanism-tolerance').disabled,true);
q('#mechanism-inventory').value='32316:2,3713:1,4519:1';
q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('Supported axle'));
assert.equal(q('#mechanism-results').children.filter(x=>x.tagName==='article').length,1);
q('#mechanism-results').children.find(x=>x.tagName==='article')
 .children.find(x=>x.tagName==='button').click();
assert.equal(opened,2);assert.equal(visited,2);assert.equal(selected.length,4);
q('#mechanism-export').click();
assert.equal(downloaded[1].candidates[0].kind,'supported-axle');
assert.equal(downloaded[1].candidates[0].physicalVerification,'not-tested');
q('#mechanism-type').value='spur-gear-pair';q('#mechanism-type').onchange();
assert.equal(q('#mechanism-ratio').disabled,false);
q('#mechanism-export').click();
assert(q('#mechanism-status').textContent.includes('Generate at least one'));
q('#mechanism-ratio').value='999';
q('#mechanism-generate').click();
assert(q('#mechanism-status').textContent.includes('Target reduction'));
assert.equal(q('#mechanism-results').children.length,0);
console.log('PASS: generator DOM flow, ratio and space controls, count-restricted stock, dynamic generated 3D editor opening, local export and impossible settings.');
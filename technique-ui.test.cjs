const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('./technique-library.js');
class E{
 constructor(tag){this.tagName=tag;this.children=[];this._text='';this.className='';this.type='';this.onclick=null;}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...items){this.children.push(...items);}
 click(){this.onclick?.();}
}
const elements=new Map();
for(const id of ['#techniques','#techniques-grid','#techniques-references','#techniques-message','[data-tab="editor"]'])elements.set(id,new E('div'));
let selected=null,clicked=0;
elements.get('[data-tab="editor"]').onclick=()=>{clicked++;};
const context={
 document:{querySelector:s=>elements.get(s)||null,createElement:tag=>new E(tag)},
 window:{TechnicTechniques:T,TechnicEditor:{loadTechnique(parts){selected=parts;return true;}}}
};
vm.runInNewContext(fs.readFileSync('technique-ui.js','utf8'),context);
const cards=elements.get('#techniques-grid').children,targets=elements.get('#techniques-references').children;
assert.equal(cards.length,4);assert.equal(targets.length,6);
assert(targets.every(t=>t.textContent.includes('no independently checked assemblies imported')));
for(const [i,card] of cards.entries()){
 const button=card.children.find(c=>c.tagName==='button');
 assert(button,'missing open action on '+i);
 button.click();
 assert.deepEqual(selected,T.build(T.records[i].id).placements);
}
assert.equal(clicked,4);
assert.equal(elements.get('#techniques-message').textContent,'');
console.log('PASS technique cards, source status, and 3D editor load actions.');

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('./technique-library.js'),S=require('./source-study.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.className='';
   this.value='';this.files=[];this.onclick=null;this.onchange=null;this.attrs={};
   this.classList={toggle:(key,enabled)=>{this.attrs[key]=enabled;}};}
 set textContent(value){this._text=String(value);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const fields=['#study-inspect','#study-demo','#study-file','#study-status','#study-json',
 '#study-output','#techniques-references','[data-tab="editor"]'];
const map=new Map(fields.map(f=>[f,new Element('div')]));
for(let i=0;i<4;i++)map.get('#techniques-references').append(new Element('article'));
let opened=[],tabClicks=0,downloads=0;
map.get('[data-tab="editor"]').onclick=()=>tabClicks++;
const context={window:{TechnicSourceStudies:S,TechnicTechniques:T,
 TechnicEditor:{loadTechnique(parts){opened=parts;}}},
 document:{querySelector:selector=>map.get(selector)||null,
  createElement:tag=>new Element(tag),
  body:{append(){}}},
 Blob:class Blob{constructor(data,metadata){this.data=data;this.metadata=metadata;}},
 URL:{createObjectURL(){downloads++;return 'blob:stub';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('source-study-ui.js','utf8'),context);
const refs=map.get('#techniques-references').children;
assert(refs.every(x=>x.children.length===1&&x.children[0].textContent==='Download blank study template'));
map.get('#study-demo').click();
const out=map.get('#study-output');
assert(out.textContent.includes('Original pinned-beam'));
assert(map.get('#study-status').textContent.includes('Nominal geometry checked'));
const actions=out.children.at(-1);
assert.equal(actions.children.length,2);
actions.children[0].click();
assert.equal(opened.length,4);
assert.equal(tabClicks,1);
assert(map.get('#study-status').textContent.includes('unverified'));
actions.children[1].click();
refs[0].children[0].click();
assert.equal(downloads,2);
map.get('#study-json').value='broken JSON';
map.get('#study-inspect').click();
assert(map.get('#study-status').textContent.includes('invalid'));
assert.equal(out.children.length,0);
map.get('#study-json').value=JSON.stringify(S.demo());
map.get('#study-inspect').click();
assert(out.textContent.includes('Source locator (user entered)'));
assert(out.textContent.includes('NOT been independently checked'));
console.log('PASS source-study DOM: sample inspection, file-independent local workflow, draft editor access, download and error controls.');

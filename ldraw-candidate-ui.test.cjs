const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('./ldraw-candidate-search.js'),D=require('./ldraw-on-demand.js');
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';this.disabled=false;
  this.className='';this.attrs={};this.onclick=null;this.classList={toggle:(name,v)=>{this.attrs[name]=v;}};}
 set textContent(text){this._text=String(text);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...items){this.children.push(...items);}replaceChildren(...items){this.children=[...items];this._text='';}
 click(){this.onclick?.();}
}
const ids=['#ldraw-catalogue-search','#ldraw-catalogue-find','#ldraw-catalogue-results','#ldraw-catalogue-status','#ldraw-compare-ids'];
const nodes=new Map(ids.map(id=>[id,new E()]));
const q=id=>nodes.get(id)||null;
q('#ldraw-catalogue-search').value='technic';
q('#ldraw-compare-ids').value='2780';
let searches=0;
const rows=[
 {part_id:'2780',name:'Technic pin',ldraw_model_id:'2780',ldraw_release:'2026-11'},
 {part_id:'10928',name:'Technic gear',ldraw_model_id:'10928',ldraw_release:'2026-11'},
 {part_id:'bad',name:'Unavailable part',ldraw_model_id:'missing',ldraw_release:'2026-11'}
];
const window={TechnicLDrawCatalogueSearch:S,TechnicLDrawMatcher:D,
 TechCloud:{searchLDrawCatalogue:async term=>{searches++;assert.equal(term,'technic');return {rows,total:3};}},
 LDrawPreview:{available:async()=>new Set(['2780','10928'])}};
const ctx={window,document:{querySelector:q,createElement:tag=>new E(tag)}};
vm.runInNewContext(fs.readFileSync('ldraw-candidate-ui.js','utf8'),ctx);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 q('#ldraw-catalogue-find').click();await flush();await flush();
 assert.equal(searches,1);
 const results=q('#ldraw-catalogue-results').children;
 assert.equal(results.length,2);
 assert(results[0].textContent.includes('Technic pin'));
 const first=results[0].children.at(-1);
 first.click();assert(q('#ldraw-catalogue-status').textContent.includes('already selected'));
 results[1].children.at(-1).click();
 assert.equal(q('#ldraw-compare-ids').value,'2780, 10928');
 assert(q('#ldraw-catalogue-status').textContent.includes('Added 10928'));
 assert.equal(q('#ldraw-catalogue-find').disabled,false);
 q('#ldraw-compare-ids').value='1, 2, 3, 4, 5, 6';
 results[0].children.at(-1).click();
 assert(q('#ldraw-catalogue-status').textContent.includes('Maximum six'));
 console.log('PASS catalogue candidate UI: model name lookup, selected ID list, duplicate/limit handling and no automatic geometry access.');
})().catch(e=>{console.error(e);process.exitCode=1;});
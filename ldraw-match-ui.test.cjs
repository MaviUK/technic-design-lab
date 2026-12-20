const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Matcher=require('./ldraw-on-demand.js'),R=require('./part-suggestions.js');
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
  this.disabled=false;this.onclick=null;this.className='';this.attrs={};
  this.classList={toggle:(k,v)=>{this.attrs[k]=v}};}
 set textContent(t){this._text=String(t);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...els){this.children.push(...els);}
 replaceChildren(...els){this._text='';this.children=[...els];}
 setAttribute(k,v){this.attrs[k]=v;}
 click(){this.onclick?.();}
}
const fields=['#ldraw-compare-ids','#ldraw-compare','#ldraw-compare-results',
 '#ldraw-compare-status','#image-clear'];
const dom=new Map(fields.map(id=>[id,new E()]));
const q=id=>dom.get(id)||null;
const template=R.renderTemplate(require('./parts.js').byId['32524'],0);
const region={mask:template.mask,maskSize:28,rect:[.1,.1,.4,.4/template.ratio],pixels:100};
let selected=true,drawn=0,oldClear=0;
q('#image-clear').onclick=()=>{oldClear++;selected=false;};
q('#ldraw-compare-ids').value='fixture-01';
const face=new Float32Array([
 0,0,0,30,0,0,30,15,0,1,2,3,
 0,0,0,30,15,0,0,15,0,1,2,3
]);
const model={center:[0,0,0],size:[30,15,0],faces:face};
const preview={available:async()=>new Set(['fixture-01']),
 get:async()=>model,
 render(canvas,body){assert.equal(body,model);drawn++;}};
const c={window:{TechnicLDrawMatcher:Matcher,LDrawPreview:preview,
 TechnicImageSelection:{current:()=>selected?{region,imageWidth:100,imageHeight:100}:null}},
 document:{querySelector:q,createElement:t=>new E(t)}};
vm.runInNewContext(fs.readFileSync('ldraw-match-ui.js','utf8'),c);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 q('#ldraw-compare').click();await flush();await flush();
 const cards=q('#ldraw-compare-results').children;
 assert.equal(cards[0].tagName,'article');
 assert(cards[0].textContent.includes('LDraw fixture-01.dat'));
 assert(cards[0].textContent.includes('Visual-only candidate'));
 assert(cards[0].textContent.includes('not'));
 assert.equal(drawn,1);
 assert(q('#ldraw-compare-status').textContent.includes('Compared 1 selected'));
 assert.equal(q('#ldraw-compare').disabled,false);
 q('#image-clear').click();
 assert.equal(oldClear,1);
 assert.equal(q('#ldraw-compare-results').children.length,0);
 q('#ldraw-compare').click();
 assert(q('#ldraw-compare-status').textContent.includes('Click a coloured region'));
 console.log('PASS LDraw shortlist UI: opt-in match, limited visual card, source link, local clear, no automatic placement.');
})().catch(e=>{console.error(e);process.exitCode=1;});
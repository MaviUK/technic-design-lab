const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('./recognition-benchmark.js'),R=require('./part-suggestions.js'),
 P=require('./parts.js');
class Element{
 constructor(tag='div'){
  this.tagName=tag;this.children=[];this._text='';this.value='';this.onclick=null;
  this.disabled=false;this.className='';this.classList={toggle(){}};
 }
 set textContent(x){this._text=String(x);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=[...items];this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const ids=['#benchmark-case','#benchmark-answer','#benchmark-step','#benchmark-note',
 '#benchmark-status','#benchmark-summary','#benchmark-record','#benchmark-export','#benchmark-clear'];
const nodes=new Map(ids.map(id=>[id,new Element()]));
const q=id=>nodes.get(id)||null;
const t=R.renderTemplate(P.byId['32524'],0);
const region={mask:t.mask,maskSize:28,rect:[.12,.14,.4,.4/t.ratio],pixels:150};
let selected=true,downloads=[];
const win={TechnicRecognitionBenchmark:B,TechnicPartSuggestions:R,TechnicParts:P,
 TechnicImageSelection:{current:()=>selected?{region,imageWidth:100,imageHeight:100,
 imageName:'page-024.png'}:null}};
const context={
 window:win,document:{querySelector:q,createElement:tag=>new Element(tag),body:{append(){}}},
 Blob:class Blob{constructor(parts){this.data=parts.join('');}},
 URL:{createObjectURL(blob){downloads.push(JSON.parse(blob.data));return 'blob:fake';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('recognition-benchmark-ui.js','utf8'),context);
assert.equal(q('#benchmark-case').children.length,13);
assert(q('#benchmark-case').children.some(x=>x.textContent.includes('Book One')));
assert(q('#benchmark-case').children.some(x=>x.textContent.includes('Book Two')));
assert.equal(q('#benchmark-answer').children.length,P.catalog.filter(p=>p.geometryStatus==='nominal').length+2);
assert(q('#benchmark-step').value.includes('Book One / PDF page 24'));
assert(q('#benchmark-summary').textContent.includes('0 trials recorded'));
q('#benchmark-answer').value='32524';
q('#benchmark-record').click();
assert(q('#benchmark-status').textContent.includes('Recorded private trial'));
assert(q('#benchmark-summary').textContent.includes('1 trials recorded'));
assert(q('#benchmark-summary').textContent.includes('user-labelled'));
q('#benchmark-export').click();
assert.equal(downloads.length,1);
assert.equal(downloads[0].trials.length,1);
assert.equal(downloads[0].trials[0].partId,'32524');
assert.equal(downloads[0].trials[0].sourceFileName,'page-024.png');
assert.equal(downloads[0].trials[0].sourceBook,'Book One');
assert.equal(downloads[0].summary.byBook[0].trials,1);
assert.equal(downloads[0].summary.byBook[1].trials,0);
assert.equal(downloads[0].sourceReview,'not-independently-verified');
assert.equal(downloads[0].summary.labelled,1);
assert.equal(downloads[0].trials[0].mask,undefined);
q('#benchmark-clear').click();
assert(q('#benchmark-summary').textContent.includes('0 trials recorded'));
selected=false;q('#benchmark-record').click();
assert(q('#benchmark-status').textContent.includes('click a coloured part'));
assert.equal(q('#benchmark-summary').textContent.includes('0 trials recorded'),true);
console.log('PASS benchmark UI: Book One and Book Two case list, source labels, local-only metadata, per-book summary and controls.');
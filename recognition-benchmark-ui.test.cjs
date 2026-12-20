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
 '#benchmark-status','#benchmark-summary','#benchmark-record','#benchmark-export','#benchmark-clear',
 '#manual-set-number','#manual-set-name','#manual-book-name','#manual-page-count',
 '#manual-case-page','#manual-case-steps','#manual-case-focus','#manual-case-target',
 '#manual-register-book','#manual-register-case','#manual-export-register',
 '#manual-registry-status','#manual-registry-summary'];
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
assert(q('#benchmark-summary').textContent.includes('Error breakdown'));
assert(q('#benchmark-summary').textContent.includes('By modelled part family'));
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
// Registering an entirely new set is local and does not download source images.
q('#manual-set-number').value='42115';
q('#manual-set-name').value='Lamborghini Sián';
q('#manual-book-name').value='Book One';
q('#manual-page-count').value='300';
q('#manual-register-book').click();
assert(q('#manual-registry-status').textContent.includes('uninspected local reference'));
assert(q('#manual-registry-summary').textContent.includes('3 booklets'));
q('#manual-case-page').value='28';
q('#manual-case-steps').value='61–62';
q('#manual-case-focus').value='First gearbox support';
q('#manual-case-target').value='gears/axles';
q('#manual-register-case').click();
assert(q('#manual-registry-status').textContent.includes('Added local PDF page'));
assert.equal(q('#benchmark-case').children.length,14);
assert.equal(q('#benchmark-case').value,'local-42115-book-one-p0028');
assert(q('#benchmark-step').value.includes('PDF page 28'));
q('#manual-export-register').click();
assert.equal(downloads.length,2);
assert.equal(downloads[1].schema,'technic-booklet-registry-v1');
assert.equal(downloads[1].books.length,3);
assert.equal(downloads[1].trials,undefined);
q('#benchmark-clear').click();
assert(q('#benchmark-summary').textContent.includes('0 trials recorded'));
assert(q('#manual-registry-summary').textContent.includes('3 booklets'));
selected=false;q('#benchmark-record').click();
assert(q('#benchmark-status').textContent.includes('click a coloured part'));
assert.equal(q('#benchmark-summary').textContent.includes('0 trials recorded'),true);
console.log('PASS benchmark UI: custom booklet registration, source page cases, metadata-only export, trial clearing and legacy Bugatti cases.');
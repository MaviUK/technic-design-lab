const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const A=require('./instruction-image.js'),F=require('./instruction-crop.js'),R=require('./part-suggestions.js'),I=require('./step-import.js'),
  M=require('./editor-model.js'),P=require('./parts.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
  this.files=[];this.onclick=null;this.onchange=null;this.disabled=false;this.type='';
  this.style={};this.classList={toggle(){}};}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...items){this.children.push(...items);}replaceChildren(...items){this.children=[...items];this._text='';}
 click(){this.onclick?.();}remove(){}
}
const ids=['#image-page','#image-canvas','#image-status','#image-markers','#image-stages',
 '#image-set','#image-title','#image-focus','#image-source','#image-stage','#image-part',
 '#image-x','#image-y','#image-z','#image-note','#image-add-part','#image-add-stage',
 '#image-export','#image-open','#image-clear','#image-remaining','#image-suggestions','#image-crop-mode','[data-tab="editor"]'];
const nodes=new Map(ids.map(id=>[id,new Element('div')]));
const q=id=>nodes.get(id)||null;
for(const key of ['x','y','z'])q('#image-'+key).value='0';
q('#image-title').value='Original page annotation';
q('#image-focus').value='Structure';
q('#image-source').value='Own original drawing';
q('#image-stage').value='Original sheet / stage 1';
const picture=q('#image-canvas');picture.width=640;picture.height=350;
const pixels=new Uint8ClampedArray(40*30*4);
for(let y=0;y<30;y++)for(let x=0;x<40;x++){
 const j=(y*40+x)*4,on=x>=6&&x<16&&y>=8&&y<18;
 pixels[j]=on?30:255;pixels[j+1]=on?126:255;pixels[j+2]=on?172:255;pixels[j+3]=255;
}
const ctx={drawImage(){},clearRect(){},putImageData(){},strokeRect(){},fillText(){},
 getImageData(){return {data:pixels,width:40,height:30};},strokeStyle:'',fillStyle:'',lineWidth:0,font:''};
picture.getContext=()=>ctx;
picture.getBoundingClientRect=()=>({left:0,top:0,width:picture.width,height:picture.height});
const downloaded=[];
let opened=null,clicked=0;
q('[data-tab="editor"]').onclick=()=>clicked++;
const globalCtx={
 window:{TechnicImageAssist:A,TechnicForegroundCrop:F,TechnicPartSuggestions:R,TechnicStepImporter:I,TechnicEditorModel:M,TechnicParts:P,
  TechnicEditor:{loadTechnique(parts){opened=parts;}}},
 document:{querySelector:q,createElement:t=>new Element(t),body:{append(){}}},
 createImageBitmap:async()=>({width:40,height:30,close(){}}),
 Blob:class Blob{constructor(parts){this.body=parts.join('');}},
 URL:{createObjectURL(blob){downloaded.push(JSON.parse(blob.body));return 'blob:fake';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('instruction-annotate-ui.js','utf8'),globalCtx);
assert(q('#image-part').children.length>20);
q('#image-page').files=[{size:800,type:'image/png',name:'original-sheet.png'}];
(async()=>{
 await q('#image-page').onchange();
 assert.equal(picture.width,40);
 assert(q('#image-status').textContent.includes('Page image loaded'));
 picture.onclick({clientX:10,clientY:12});
 assert(q('#image-status').textContent.includes('possible colour-connected region'));
 const proposals=q('#image-suggestions').children.filter(x=>x.tagName==='button');
 assert.equal(proposals.length,5);
 const nominated=proposals[0].children[0].textContent.split(' · ')[0];
 proposals[0].click();
 assert.equal(q('#image-part').value,nominated);
 assert(q('#image-status').textContent.includes('tentative suggestion'));
 q('#image-add-part').click();
 assert.equal(q('#image-suggestions').children.length,0);
 assert.equal(q('#image-markers').children.length,1);
 q('#image-add-stage').click();
 assert.equal(q('#image-stages').children.length,2);
 assert.equal(q('#image-markers').children.length,0);
 q('#image-export').click();
 assert.equal(downloaded.length,1);
 assert.equal(downloaded[0].schema,'technic-step-sequence-v1');
 assert.equal(downloaded[0].steps.length,1);
 assert.equal(downloaded[0].steps[0].annotations[0].imageRef,'original-sheet.png');
 assert.equal(downloaded[0].steps[0].annotations[0].origin,'seeded-colour');
 assert.equal(I.parse(downloaded[0]).readyForPublicLearning,false);
 q('#image-open').click();assert.equal(opened.length,1);assert.equal(clicked,1);
 // Multi-shade crop mode is touch/pointer-driven; it never auto-confirms IDs.
 q('#image-crop-mode').click();
 assert(q('#image-crop-mode').textContent.includes('Cancel'));
 picture.onpointerdown({clientX:4,clientY:6,pointerId:1});
 picture.onpointermove({clientX:20,clientY:21,pointerId:1});
 picture.onpointerup({clientX:20,clientY:21,pointerId:1});
 assert(q('#image-status').textContent.includes('Extracted a provisional whole-part foreground'));
 assert(q('#image-suggestions').children.some(e=>e.tagName==='button'));
 assert(q('#image-crop-mode').textContent.includes('Draw box'));
 q('#image-add-part').click();
 assert.equal(q('#image-markers').children.length,1);
 assert(q('#image-markers').textContent.includes('manual-foreground'));
 q('#image-clear').click();assert.equal(q('#image-stages').children.length,0);
 assert(q('#image-status').textContent.includes('Cleared all local page annotations'));
 console.log('PASS image-annotation UI: load page, mark colour region, add a part/stage, export unverified evidence, open draft and clear.');
})().catch(err=>{console.error(err);process.exitCode=1;});

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Sheet=require('./car-reference-sheet');
const width=900,height=600,pixels={width,height,data:new Uint8ClampedArray(width*height*4)},nodes=new Map(),requests=[],applied=[],downloads=[];
class E{constructor(){this.children=[];this.value='';this.files=[];this.disabled=false;this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};}append(e){this.children.push(e);}getContext(){return {getImageData:()=>pixels,putImageData(){},drawImage(){},fillRect(){}};}toDataURL(type='image/png'){return 'data:'+type+';base64,/9j/AAAA';}click(){downloads.push(this.download);}}
const q=id=>{if(!nodes.has(id))nodes.set(id,new E);return nodes.get(id);};
const document={getElementById:q,createElement:()=>new E};
class Image{constructor(){this.naturalWidth=width;this.naturalHeight=height;}set src(v){queueMicrotask(()=>this.onload());}}
const root={TechnicCarReferenceSheet:Sheet,TechCloud:{referenceToken:async()=>'test-token'},TechnicCarPhotoUI:{applySheet(v){applied.push(v);return {applied:true,generated:true,skips:[]};}}};
const fetch=async(url,opts)=>{requests.push([url,opts]);return url.endsWith('/generate')?{status:202}:opts.method==='DELETE'?{ok:true}:{ok:true,json:async()=>({state:'ready',mimeType:'image/png',data:'AAAA'})};};
const timers=new Map();let t=0;const setTimeout=(fn)=>{const n=++t;timers.set(n,true);queueMicrotask(()=>{if(timers.has(n))fn();});return n;};
vm.runInNewContext(fs.readFileSync('car-reference-ui.js','utf8'),{window:root,document,Image,ImageData:class{},URL:{createObjectURL:()=> 'blob:photo',revokeObjectURL(){}},fetch,crypto:{randomUUID:()=> 'abcd'},AbortController,DOMException,setTimeout,clearTimeout:n=>timers.delete(n),Date});
(async()=>{
 const importFile=q('car-reference-import-file'),ai=q('car-reference-ai-file'),use=q('car-reference-use');
 importFile.files=[{type:'image/png',size:100}];await importFile.onchange();assert.equal(requests.length,0);assert(!use.disabled);use.onclick();assert.equal(applied[0].basis,'imported-sheet');
 ai.files=[{type:'image/jpeg',size:100}];await ai.onchange();assert.equal(requests.filter(x=>x[0].endsWith('/generate')).length,1);assert.equal(requests.filter(x=>x[1].method==='DELETE').length,1);assert.equal(requests[0][1].headers.authorization,'Bearer test-token');
 use.onclick();assert.equal(applied[1].basis,'ai-generated-sheet');assert.equal(applied[1].frontDirection,'left');
 q('car-reference-side').value='6';q('car-reference-side-dir').value='right';use.onclick();assert.equal(applied[2].topReversed,true);
 q('car-reference-download').onclick();assert.equal(downloads.at(-1),'car-nine-angle-reference.png');
 q('car-reference-clear').onclick();assert(use.disabled);assert(q('car-reference-gallery').classes.has('hidden'));
 console.log('PASS local sheet import without network, one automatic authenticated generation call, poll/acknowledge, reviewed view selection, direction, download and clear.');
})().catch(e=>{console.error(e);process.exitCode=1;});

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Sheet=require('./car-reference-sheet'),Review=require('./car-reference-review');
const width=900,height=600,pixels={width,height,data:new Uint8ClampedArray(width*height*4)},nodes=new Map(),requests=[],applied=[],downloads=[];
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const i=Math.floor(y/200)*3+Math.floor(x/300),lx=x%300,ly=y%200;
 const sx=i===6?299-lx:lx,hit=(i===2||i===6)?((sx>=20&&sx<280&&ly>=100&&ly<=130)||(sx>=90&&sx<=205&&ly>=65&&ly<=105)||[70,230].some(c=>(sx-c)**2+(ly-128)**2<=22**2)):(i===0||i===4)?Math.abs(lx-150)<70&&ly>40&&ly<150:i===8?lx>20&&lx<280&&Math.abs(ly-100)<53:lx>45&&lx<255&&ly>55&&ly<145;
 pixels.data.set(hit?[198,24,30,255]:[245,245,245,255],(y*width+x)*4);
}
class E{constructor(){this.children=[];this.value='';this.files=[];this.disabled=false;this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};}append(e){this.children.push(e);}replaceChildren(){this.children=[];}setAttribute(k,v){this[k]=v;}getContext(){return {getImageData:()=>pixels,putImageData(){},drawImage(){},fillRect(){}};}toDataURL(type='image/png'){return 'data:'+type+';base64,/9j/AAAA';}click(){downloads.push(this.download);}}
const q=id=>{if(!nodes.has(id))nodes.set(id,new E);return nodes.get(id);};
const document={getElementById:q,createElement:()=>new E};
class Image{constructor(){this.naturalWidth=width;this.naturalHeight=height;}set src(v){queueMicrotask(()=>this.onload());}}
const root={TechnicCarReferenceSheet:Sheet,TechnicCarReferenceReview:Review,TechCloud:{referenceToken:async()=>'test-token'},TechnicCarPhotoUI:{applySheet(v){applied.push(v);return {applied:true,generated:true,skips:[]};}}};
const fetch=async(url,opts)=>{requests.push([url,opts]);return url.endsWith('/generate')?{status:202}:opts.method==='DELETE'?{ok:true}:{ok:true,json:async()=>({state:'ready',mimeType:'image/png',data:'AAAA'})};};
const timers=new Map();let t=0;const setTimeout=(fn)=>{const n=++t;timers.set(n,true);queueMicrotask(()=>{if(timers.has(n))fn();});return n;};
vm.runInNewContext(fs.readFileSync('car-reference-ui.js','utf8'),{window:root,document,Image,ImageData:class{},URL:{createObjectURL:()=> 'blob:photo',revokeObjectURL(){}},fetch,crypto:{randomUUID:()=> 'abcd'},AbortController,DOMException,setTimeout,clearTimeout:n=>timers.delete(n),Date});
(async()=>{
 const importFile=q('car-reference-import-file'),ai=q('car-reference-ai-file'),use=q('car-reference-use');
 importFile.files=[{type:'image/png',size:100}];await importFile.onchange();assert.equal(requests.length,0);assert(!use.disabled);assert.equal(q('car-reference-tiles').children.length,9);assert(q('car-reference-evidence').textContent.includes('9 of 9'));assert.equal(applied.length,0);q('car-reference-tiles').children[0].children[1].children.at(-1).onclick();assert.equal(downloads.at(-1),'car-view-1-front.png');use.onclick();assert.equal(applied[0].basis,'imported-sheet');assert.equal(applied[0].originalEvidence,null);assert(q('car-reference-original-role-panel').classes.has('hidden'));assert.equal(applied[0].tiles.length,9);assert.equal(applied[0].selection.otherSide,6);
 ai.files=[{type:'image/jpeg',size:100}];await ai.onchange();assert.equal(requests.filter(x=>x[0].endsWith('/generate')).length,1);assert.equal(requests.filter(x=>x[1].method==='DELETE').length,1);assert.equal(requests[0][1].headers.authorization,'Bearer test-token');
 use.onclick();assert.equal(applied[1].basis,'ai-generated-sheet');assert.equal(applied[1].frontDirection,'left');
 q('car-reference-side').value='6';q('car-reference-side').onchange();assert.equal(q('car-reference-other-side').value,'2');q('car-reference-side-dir').value='right';use.onclick();assert.equal(applied[2].topReversed,true);
 const role=q('car-reference-original-role');assert(!q('car-reference-original-role-panel').classes.has('hidden'));
 role.value='side-right';role.onchange();use.onclick();assert.equal(applied.at(-1).originalEvidence.role,'side');assert.equal(applied.at(-1).originalEvidence.direction,'right');assert(applied.at(-1).originalEvidence.pixels.data);
 role.value='rear';role.onchange();use.onclick();assert.equal(applied.at(-1).originalEvidence.role,'rear');assert.equal(applied.at(-1).originalEvidence.direction,undefined);
 role.value='top-left';role.onchange();use.onclick();assert.equal(applied.at(-1).originalEvidence.role,'top');assert.equal(applied.at(-1).originalEvidence.direction,'left');
 role.value='none';role.onchange();use.onclick();assert.equal(applied.at(-1).originalEvidence,null);assert.equal(requests.filter(x=>x[0].endsWith('/generate')).length,1);
 q('car-reference-download').onclick();assert.equal(downloads.at(-1),'car-nine-angle-reference.png');
 q('car-reference-clear').onclick();assert(use.disabled);assert(q('car-reference-gallery').classes.has('hidden'));assert(q('car-reference-original-role-panel').classes.has('hidden'));assert.equal(role.value,'none');assert.equal(q('car-reference-tiles').children.length,0);
 // Blank primary cells must automatically switch to the available opposite views.
 for(let y=0;y<200;y++)for(let x=0;x<width;x++)if(x<300||x>=600)pixels.data.set([245,245,245,255],(y*width+x)*4);
 importFile.files=[{type:'image/png',size:100}];await importFile.onchange();
 assert(!use.disabled);assert.equal(q('car-reference-side').value,'6');assert.equal(q('car-reference-other-side').value,'2');assert.equal(q('car-reference-front').value,'4');assert.equal(q('car-reference-other-end').value,'0');assert.equal(q('car-reference-side-dir').value,'right');assert(q('car-reference-evidence').textContent.includes('Selected the clearer opposite side automatically'));use.onclick();assert.equal(applied.at(-1).selection.side,6);assert.equal(applied.at(-1).originalEvidence,null);
 console.log('PASS automatic opposite-side and opposite-end recovery.');
 console.log('PASS local sheet import without network, one automatic authenticated generation call, poll/acknowledge, reviewed view selection, direction, download and clear.');
})().catch(e=>{console.error(e);process.exitCode=1;});

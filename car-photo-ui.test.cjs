const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Core=require('./car-photo-model'),Body=require('./car-bodywork'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){let x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2),rgb=wheel?[20,20,20]:body?[200,24,30]:[255,255,255];data.set([...rgb,255],i*4);}
const pixels={width,height,data};
function silhouette(width,height,hit){const data=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++)data.set(hit(i%width,Math.floor(i/width))?[170,20,45,255]:[255,255,255,255],i*4);return {width,height,data};}
const frontPixels=silhouette(160,120,(x,y)=>Math.abs(x-80)<(y<48?38:64)&&y>=20&&y<104),topPixels=silhouette(320,165,(x,y)=>x>=20&&x<=300&&Math.abs(y-82)<(x<60?30:x>270?36:64)),narrowPixels=silhouette(160,120,(x,y)=>Math.abs(x-80)<37&&y>=20&&y<104);
const images={front:frontPixels,top:topPixels,narrow:narrowPixels,'slow-front':frontPixels};
const nodes=new Map(),downloads=[],opened=[],revoked=[],scenes=[],visits=[],pending=[],guides=[];
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';this.disabled=false;this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,b)=>b?this.classes.add(k):this.classes.delete(k)};}
 set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}append(...v){this.children.push(...v);}replaceChildren(...v){this._text='';this.children=v;}
 getContext(){const canvas=this;return {drawImage(img){canvas.img=img;},getImageData(){return canvas.img?.pixels||pixels;},putImageData(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){}};}
 getBoundingClientRect(){return {left:0,top:0,width:320,height:150};}addEventListener(){}click(){return this.onclick?.();}
}
const q=id=>{if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);};
q('car-scale-mode').value='compact';q('car-guide-toggle').checked=true;q('car-mount-style').value='mounted';q('car-photo-tolerance').value='55';q('car-body-width').value='auto';q('car-bodywork-style').value='detailed';q('car-front-end').value='left';q('car-body-colour').value='#ff0000';
const file=q('car-photo-file');file.files=[];
let confirm=true;
const root={TechnicCarPhoto:Core,TechnicCarBodywork:Body,TechnicCarScale:Scale,TechnicCarMount:Mount,TechnicRenderer:{makeRenderer(){return {setScene:p=>scenes.push(p),setReferenceLines:g=>guides.push(g),fit(){},view(){},orbit(){}};}},TechnicEditor:{loadTechnique:p=>opened.push(p)},confirm:()=>confirm,download:(...a)=>downloads.push(a),addEventListener(){}};
const document={getElementById:q,createElement:t=>new E(t),querySelector:()=>({click:()=>visits.push('editor')})};
const URL={createObjectURL:f=>f.name,revokeObjectURL:u=>revoked.push(u)};
class Image{set src(u){this.pixels=images[u]||pixels;this.naturalWidth=this.pixels.width;this.naturalHeight=this.pixels.height;if(u.startsWith('slow'))pending.push(()=>this.onload());else if(u==='invalid')queueMicrotask(()=>this.onerror());else queueMicrotask(()=>this.onload());}}
vm.runInNewContext(fs.readFileSync('car-photo-ui.js','utf8'),{window:root,document,URL,Image});
(async()=>{
 assert(q('car-photo-generate').disabled);assert(q('car-photo-open').disabled);assert(q('car-top-file').disabled);
 file.files=[{name:'test',type:'image/png',size:200}];await file.onchange();
 assert(q('car-photo-status').textContent.includes('Created'));assert(q('car-photo-review').textContent.includes('Nominal connections'));assert(!q('car-photo-open').disabled);assert(scenes.at(-1).length>0);assert(revoked.includes('test'));
 q('car-photo-save').click();const captured=JSON.parse(downloads.at(-1)[1]);assert.equal(captured.schema,'technic-car-side-concept-v1');assert(!('data' in captured));assert(captured.validation.ok);assert(captured.bodywork.status==='refined');assert(q('car-photo-review').textContent.includes('Detailed cladding'));
 q('car-bodywork-style').value='basic';q('car-bodywork-style').onchange();q('car-photo-save').click();assert(!JSON.parse(downloads.at(-1)[1]).bodywork);q('car-bodywork-style').value='detailed';q('car-bodywork-style').onchange();q('car-front-end').value='right';q('car-front-end').onchange();q('car-photo-save').click();assert.equal(JSON.parse(downloads.at(-1)[1]).bodywork.frontEnd,'right');q('car-front-end').value='left';q('car-front-end').onchange();
 confirm=false;q('car-photo-open').click();assert.equal(opened.length,0);confirm=true;q('car-photo-open').click();assert.equal(opened[0].length,captured.placements.length);assert.equal(visits.length,1);
 q('car-mark-wheels').click();assert(q('car-photo-open').disabled);q('car-photo-source').onclick({clientX:80,clientY:106});q('car-photo-source').onclick({clientX:240,clientY:106});assert(q('car-photo-status').textContent.includes('corrected'));q('car-photo-save').click();assert.equal(JSON.parse(downloads.at(-1)[1]).source.wheels.method,'user-corrected wheel landmarks');
 q('car-wheel-right').value='81';q('car-wheel-right').onchange();assert(q('car-photo-open').disabled);assert(q('car-photo-status').textContent.includes('inconsistent'));
 q('car-photo-reanalyse').click();assert(!q('car-photo-open').disabled);
 const topFile=q('car-top-file'),frontFile=q('car-front-file');assert(!topFile.disabled);
 frontFile.files=[{name:'front',type:'image/png',size:200}];await frontFile.onchange();assert(q('car-photo-review').textContent.includes('Front reference estimated overall width'));
 topFile.files=[{name:'top',type:'image/png',size:200}];await topFile.onchange();assert(q('car-photo-review').textContent.includes('Overhead reference estimated overall width'));assert(!q('car-photo-open').disabled);
 q('car-photo-save').click();const multi=JSON.parse(downloads.at(-1)[1]);assert(multi.source.topView);assert(multi.validation.ok);assert.equal(multi.assumptions.deckWidthStuds,4);assert.notDeepEqual(multi.placements,captured.placements);assert(!('columns' in multi.source.topView));
 q('car-top-reverse').checked=true;q('car-top-reverse').onchange();q('car-photo-save').click();assert.deepEqual(JSON.parse(downloads.at(-1)[1]).profile.bodyCourseWidthsStuds,multi.profile.bodyCourseWidthsStuds.slice().reverse());
 frontFile.files=[{name:'narrow',type:'image/png',size:200}];await frontFile.onchange();assert(q('car-photo-status').textContent.includes('disagree'));assert(q('car-photo-open').disabled);
 q('car-body-width').value='4';q('car-body-width').onchange();assert(!q('car-photo-open').disabled);assert(q('car-photo-review').textContent.includes('manual body width used'));
 topFile.files=[{name:'invalid',type:'image/png',size:200}];await topFile.onchange();assert(q('car-photo-open').disabled);q('car-top-clear').click();assert(!q('car-photo-open').disabled);
 frontFile.files=[{name:'slow-front',type:'image/png',size:200}];const staleFront=frontFile.onchange();assert(q('car-photo-save').disabled);
 file.files=[{name:'newside',type:'image/png',size:200}];await file.onchange();pending.shift()();await staleFront;assert(!q('car-photo-review').textContent.includes('Front reference estimated'));assert(!q('car-photo-open').disabled);
 // Large layout supports photo-only and measured sizing; wheel guides are separate.
 q('car-scale-mode').value='wheel-81';q('car-scale-mode').onchange();assert(!q('car-photo-open').disabled);assert(q('car-body-width').disabled);assert(q('car-bodywork-style').disabled);assert(!q('car-guide-key').classes.has('hidden'));
 q('car-photo-save').click();let layout=JSON.parse(downloads.at(-1)[1]);assert.equal(layout.schema,'technic-car-scale-layout-v1');assert.equal(downloads.at(-1)[0],'car-scale-layout.json');assert.equal(layout.wheelProposal.mounted,true);assert.equal(layout.mount.status,'nominal-mounted');assert(q('car-photo-review').textContent.includes('Static wheel-arch reservations'));assert.equal(q('car-guide-wheel-text').textContent,'Static arch reservations');assert.equal(guides.at(-1).length,2);assert.equal(scenes.at(-1).length,layout.placements.length);assert(q('car-photo-review').textContent.includes('Wheels')||q('car-photo-review').textContent.includes('wheels'));
 confirm=true;q('car-photo-open').click();assert.equal(opened.at(-1).length,layout.placements.length);
 q('car-guide-toggle').checked=false;q('car-guide-toggle').onchange();assert.equal(guides.at(-1).length,0);q('car-guide-toggle').checked=true;q('car-guide-toggle').onchange();assert.equal(guides.at(-1).length,2);
 q('car-mount-style').value='layout';q('car-mount-style').onchange();q('car-photo-save').click();layout=JSON.parse(downloads.at(-1)[1]);assert(!layout.wheelProposal.mounted);assert(!layout.mount);assert.equal(q('car-guide-wheel-text').textContent,'Proposed, unmounted wheels');assert(q('car-photo-review').textContent.includes('wheels excluded'));
 q('car-mount-style').value='mounted';q('car-mount-style').onchange();q('car-photo-save').click();assert(JSON.parse(downloads.at(-1)[1]).wheelProposal.mounted);
 q('car-scale-mode').value='1:8';q('car-scale-mode').onchange();assert(q('car-photo-save').disabled);assert(q('car-photo-status').textContent.includes('actual overall car length'));
 q('car-actual-length').value='4600';q('car-actual-length').onchange();q('car-actual-width').value='1900';q('car-actual-width').onchange();assert(!q('car-photo-save').disabled);q('car-photo-save').click();layout=JSON.parse(downloads.at(-1)[1]);assert.equal(layout.dimensions.lengthMm,576);assert.equal(layout.scale.requestedRatio,8);assert(layout.wheelProposal.mounted);assert.equal(layout.mount.mounts.length,4);
 q('car-scale-mode').value='1:12';q('car-scale-mode').onchange();q('car-actual-width').value='';q('car-actual-width').onchange();q('car-actual-length').value='2200';q('car-actual-length').onchange();q('car-photo-save').click();layout=JSON.parse(downloads.at(-1)[1]);assert.equal(layout.mount.status,'withheld');assert(!layout.wheelProposal.mounted);assert(q('car-photo-status').textContent.includes('withheld'));
 q('car-scale-mode').value='compact';q('car-scale-mode').onchange();assert(!q('car-body-width').disabled);assert(q('car-guide-key').classes.has('hidden'));q('car-photo-save').click();assert.equal(JSON.parse(downloads.at(-1)[1]).schema,'technic-car-side-concept-v1');
 file.files=[{name:'slow',type:'image/png',size:200}];const stale=file.onchange();file.files=[{name:'invalid',type:'image/png',size:200}];await file.onchange();assert(q('car-photo-open').disabled);pending.shift()();await stale;assert(q('car-photo-open').disabled);assert(revoked.includes('slow'));
 file.files=[{name:'no',type:'image/svg+xml',size:200}];await file.onchange();assert(q('car-photo-status').textContent.includes('Choose a JPEG'));assert(q('car-photo-save').disabled);
 console.log('PASS v0.60 photo UI: local decode, automatic preview, editable wheels, regenerated design, JSON/3D builder transfer, no image export, detailed/basic compare, front end, front/top refs, reversed direction, disagreement/manual resolution, scale selection/validation, guide toggle, mounted/fallback/layout-only modes and exact assembly transfer, compact regression, failed and stale load clearing.');
})().catch(e=>{console.error(e);process.exitCode=1;});

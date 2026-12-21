const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),T=require('./gear-profile'),P=require('./parts');
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.disabled=false;this.classList={toggle(){}};}
 set textContent(t){this._text=String(t);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}
 append(...x){this.children.push(...x);}
 replaceChildren(...x){this._text='';this.children=x;}
 click(){return this.onclick?.();}
 remove(){}
}
const nodes=Object.fromEntries(['selected','editor','cad','export','status','results'].map(id=>['#gearbox-verification-'+id,new E()]));
const q=id=>nodes[id],get=id=>q('#gearbox-verification-'+id),copies=[];
const options={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const a=S.generate(options).proposals[0],b=S.generate({...options,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16}).proposals[0];
let current=a,snapshot={kind:'custom',result:{placements:b.placements}},requestMode='fail',deferred=[];
function prism(poly){
 const faces=[],tri=(a,b,c)=>faces.push(...a,...b,...c,0,0,0);
 for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i].map(v=>v*20),[X,Y]=poly[(i+1)%poly.length].map(v=>v*20);
   tri([x,y,-10],[X,Y,-10],[X,Y,10]);tri([x,y,-10],[X,Y,10],[x,y,10]);
 }
 const size=[0,1].map(k=>(Math.max(...poly.map(p=>p[k]))-Math.min(...poly.map(p=>p[k])))*20);
 return {faces:new Float32Array(faces),center:[0,0,0],size:[...size,20]};
}
const root={TechnicGearboxVerification:V,TechnicMechanismSelection:{current:()=>current},TechnicEditor:{snapshot:()=>snapshot},LDrawPreview:{
 get(id){if(requestMode==='fail')return Promise.reject(Error('unavailable'));
   if(requestMode==='defer')return new Promise(resolve=>deferred.push([id,resolve]));
   return Promise.resolve(prism(T.polygon(P.byId[id])));
 }
}};
const ctx={window:root,document:{querySelector:q,createElement:tag=>new E(tag),body:{append(){}}},
 Blob:class {constructor(chunks){this.data=chunks.join('');}},URL:{createObjectURL(blob){copies.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}};
vm.runInNewContext(fs.readFileSync('gearbox-verification-ui.js','utf8'),ctx);
(async()=>{
 assert(get('export').disabled&&get('cad').disabled);
 get('selected').click();assert(get('results').textContent.includes('9:1 gearbox · 30 pieces'));
 assert(get('results').textContent.includes('35 / 98 overlap samples'));
 assert(get('results').textContent.includes('Not tested'));assert(!get('cad').disabled);
 // Editing or changing selection cannot silently substitute the captured model.
 current=b;get('export').click();assert.equal(copies.at(-1).ratio,9);assert.equal(copies.at(-1).cad.requested,false);
 await get('cad').click();assert(get('results').textContent.includes('Requested CAD bundles could not be loaded'));
 get('export').click();assert(copies.at(-1).cad.requested);assert.equal(copies.at(-1).ratio,9);
 requestMode='success';await get('cad').click();assert(get('results').textContent.includes('resolution disagreements'));
 get('export').click();assert(copies.at(-1).evidence.cadSections);assert.equal(copies.at(-1).ratio,9);
 assert(!copies.at(-1).physicalFitCertified);
 requestMode='defer';const pending=get('cad').click();assert(get('export').disabled);
 get('editor').click();assert(get('results').textContent.includes('4:1 gearbox'));assert(!get('export').disabled);
 for(const [id,resolve] of deferred)resolve(prism(T.polygon(P.byId[id])));
 await pending;assert(get('results').textContent.includes('4:1 gearbox'));assert(!get('results').textContent.includes('resolution disagreements'));
 get('export').click();assert.equal(copies.at(-1).ratio,4);assert.equal(copies.at(-1).cad.requested,false);
 current=null;get('selected').click();assert(get('export').disabled&&get('cad').disabled);assert.equal(get('results').textContent,'');
 snapshot={kind:'custom',result:{placements:b.placements.slice(1)}};get('editor').click();assert(get('status').textContent.includes('Cannot create'));assert(get('export').disabled);
 console.log('PASS unified report UI: capture, independent snapshots, export, failed/successful CAD, stale async request suppression, invalid input clearing, no physical approval.');
})().catch(e=>{console.error(e);process.exitCode=1;});

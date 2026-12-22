const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Core=require('./prototype-inventory'),Pack=require('./gearbox-prototype-pack'),Draw=require('./prototype-print-diagrams'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification');
class E{constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.disabled=false;}set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}append(...x){this.children.push(...x);}replaceChildren(...x){this._text='';this.children=x;}click(){return this.onclick?.();}getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};}}
const holder=new E(),downloads=[],messages=[],listeners=new Set(),stock=[{part_id:'10928',colour_key:'rb:0',quantity:2}];let signed=false,failure=false,dirty=false,delay=null,asked=[];
const cloud={editorSignedIn:()=>signed,prototypeInventory:async ids=>{asked=ids;if(failure)throw Error('Private data error');if(delay)return delay;return stock;},subscribePrototypeInventory:fn=>{listeners.add(fn);return()=>listeners.delete(fn);}};
const root={TechnicPrototypeInventory:Core,TechnicGearboxPrototypePack:Pack,TechnicPrototypePrintDiagrams:Draw,TechCloud:cloud};
for(const f of ['prototype-inventory-ui.js','gearbox-prototype-pack-ui.js'])vm.runInNewContext(fs.readFileSync(f,'utf8'),{window:root,document:{createElement:t=>new E(t)}});
const ui=root.TechnicGearboxPrototypePackUI.create(holder,{downloadFile:(data,name,mime)=>downloads.push({data,name,mime}),say:m=>messages.push(m),hasUnattachedEdits:()=>dirty});
const find=(n,f)=>f(n)?n:n.children.map(c=>find(c,f)).find(Boolean),btn=t=>find(holder,n=>n.tagName==='button'&&n.textContent===t),change=()=>{for(const fn of listeners)fn();};
const r=V.analyse(S.generate({wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05}).proposals[0].placements);
(async()=>{
 ui.set(r);btn('Prepare prototype test pack').click();
 assert(holder.textContent.includes('No inventory has been checked'));await btn('Compare with my inventory').click();assert(holder.textContent.includes('No shortfall has been calculated'));assert.equal(asked.length,0);
 signed=true;dirty=true;await btn('Compare with my inventory').click();assert(messages.at(-1).includes('Attach'));dirty=false;
 failure=true;await btn('Compare with my inventory').click();assert(holder.textContent.includes('unavailable'));assert(!btn('Download missing-parts CSV'));failure=false;
 await btn('Compare with my inventory').click();assert(holder.textContent.includes('2 / 30 pieces matched · 28'));assert.equal(asked.length,8);
 btn('Download missing-parts CSV').click();assert(downloads.at(-1).name.endsWith('-missing-parts.csv'));assert(!downloads.at(-1).data.includes('"10928"'));
 btn('Download private inventory comparison JSON').click();assert.equal(JSON.parse(downloads.at(-1).data).totals.recordedShortfall,28);
 dirty=true;const count=downloads.length;btn('Download missing-parts CSV').click();assert.equal(downloads.length,count);dirty=false;
 ui.busy(true);assert(btn('Compare with my inventory').disabled);assert(btn('Download missing-parts CSV').disabled);ui.busy(false);
 signed=false;change();assert(!btn('Download missing-parts CSV'));assert(!holder.textContent.includes('2 / 30'));signed=true;
 let resolve;delay=new Promise(r=>resolve=r);const p=btn('Compare with my inventory').click();change();resolve(stock);await p;assert(!holder.textContent.includes('2 / 30'));
 delay=new Promise(r=>resolve=r);const pending=btn('Compare with my inventory').click();ui.set(null);resolve(stock);await pending;assert.equal(listeners.size,0);assert(!btn('Download missing-parts CSV'));
 ui.set(r);btn('Prepare prototype test pack').click();delay=null;await btn('Compare with my inventory').click();assert(holder.textContent.includes('2 / 30'));
 console.log('PASS v0.55 inventory UI: explicit authenticated comparison, no data/error vs real shortfall, downloads, dirty/busy guards, sign-out invalidation, stale requests/capture and listener disposal.');
})().catch(e=>{console.error(e);process.exitCode=1;});

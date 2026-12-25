const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),Pack=require('./gearbox-prototype-pack'),Draw=require('./prototype-print-diagrams');
class E{constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';this.disabled=false;this.hidden=false;}set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}append(...x){this.children.push(...x);}replaceChildren(...x){this._text='';this.children=x;}click(){return this.onclick?.();}
 getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};}
 toDataURL(){return 'data:image/png;base64,AA==';}
}
const root={TechnicGearboxPrototypePack:Pack,TechnicPrototypePrintDiagrams:Draw};vm.runInNewContext(fs.readFileSync('gearbox-prototype-pack-ui.js','utf8'),{window:root,document:{createElement:tag=>new E(tag)}});
const holder=new E(),messages=[],downloads=[];let dirty=false;
const ui=root.TechnicGearboxPrototypePackUI.create(holder,{downloadFile:(data,name,mime)=>downloads.push({data,name,mime}),say:(m,b)=>messages.push([m,b]),hasUnattachedEdits:()=>dirty});
const find=(n,f)=>f(n)?n:n.children.map(c=>find(c,f)).find(Boolean),btn=t=>find(holder,n=>n.tagName==='button'&&n.textContent===t);
const settings={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05},raw=S.generate(settings).proposals[0].placements;
(async()=>{
 assert(btn('Prepare prototype test pack').disabled);ui.set(V.analyse(raw));assert(!btn('Prepare prototype test pack').disabled);
 dirty=true;btn('Prepare prototype test pack').click();assert(messages.at(-1)[0].includes('Attach'));dirty=false;btn('Prepare prototype test pack').click();
 assert(holder.textContent.includes('30 nominal steps; 21'));assert(holder.textContent.includes('Step 1/30'));btn('Next step').click();assert(holder.textContent.includes('Step 2/30'));btn('Previous step').click();
 btn('Download complete JSON pack').click();assert.equal(JSON.parse(downloads.at(-1).data).reference.partCount,30);
 btn('Download parts checklist CSV').click();assert(downloads.at(-1).data.includes('"10928"'));
 btn('Download blank bearing worksheet').click();assert.equal(JSON.parse(downloads.at(-1).data).evidence.readings,0);
 await btn('Download printable illustrated HTML').click();const h=downloads.at(-1);assert.equal(h.mime,'text/html;charset=utf-8');assert.equal((h.data.match(/data:image\/png;base64,AA==/g)||[]).length,30);assert(h.data.includes('Step 30'));assert(!h.data.includes('<script'));
 dirty=true;const n=downloads.length;btn('Download complete JSON pack').click();assert.equal(downloads.length,n);dirty=false;
 ui.busy(true);assert(btn('Download complete JSON pack').disabled);ui.busy(false);
 const bad=raw.map(x=>x.id==='frame-rail-right'?{...x,position:[x.position[0]+1,...x.position.slice(1)]}:x);ui.set(V.analyse(bad));assert(!btn('Download complete JSON pack'));btn('Prepare prototype test pack').click();assert(holder.textContent.includes('Sequence withheld'));assert(!btn('Next step'));
 ui.set(null);assert(btn('Prepare prototype test pack').disabled);
 console.log('PASS v0.54 prototype pack UI: exact captured design, step navigation, JSON/CSV/blank worksheet/illustrated HTML download, dirty edit block, busy controls, invalidated capture and withheld sequence.');
})().catch(e=>{console.error(e);process.exitCode=1;});

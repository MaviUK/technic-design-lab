const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),R=require('./gearbox-validation-register'),B=require('./bearing-physical-calibration');
class E{constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';this.disabled=false;}set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}append(...x){this.children.push(...x);}replaceChildren(...x){this._text='';this.children=x;}click(){return this.onclick?.();}}
const root={TechnicGearboxValidationRegister:R};vm.runInNewContext(fs.readFileSync('gearbox-validation-dashboard-ui.js','utf8'),{window:root,document:{createElement:tag=>new E(tag)}});
const holder=new E(),messages=[],downloads=[],opened=[];let dirty=false;
const ui=root.TechnicGearboxValidationDashboardUI.create(holder,{open:e=>opened.push(e),download:(p,n)=>downloads.push([p,n]),say:(m,b)=>messages.push([m,b]),hasUnattachedEdits:()=>dirty});
const find=(n,f)=>f(n)?n:n.children.map(c=>find(c,f)).find(Boolean),btn=t=>find(holder,n=>n.tagName==='button'&&n.textContent===t),textInput=()=>find(holder,n=>n.tagName==='input'&&n.type==='text'),filter=()=>find(holder,n=>n.tagName==='select'),file=()=>find(holder,n=>n.tagName==='input'&&n.type==='file');
const opts={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05},raw=S.generate(opts).proposals[0].placements,other=S.generate({...opts,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16}).proposals[0].placements;
(async()=>{
 assert(btn('Track / update current review').disabled);assert(holder.textContent.includes('No designs tracked yet'));
 ui.set(V.analyse(raw));assert(holder.textContent.includes('Next review: Nominal tooth phase'));assert(!btn('Track / update current review').disabled);
 filter().value='warnings';filter().onchange();assert(!holder.textContent.includes('Loose gear specimen dimensions'));
 filter().value='physical';filter().onchange();assert(holder.textContent.includes('Loose gear specimen dimensions'));assert(holder.textContent.includes('54 raw readings'));
 textInput().value='9:1 nominal';dirty=true;btn('Track / update current review').click();assert(messages.at(-1)[0].includes('Attach'));
 dirty=false;btn('Track / update current review').click();assert(holder.textContent.includes('9:1 nominal'));
 const data=B.blank(other);data.pairs[Object.keys(data.pairs)[0]].axleWidthMm=[4.8,null,null];const worksheet=B.report(data);
 ui.set(V.analyse(other,{bearingWorksheet:worksheet}),{bearingWorksheet:worksheet});textInput().value='4:1 with specimen';btn('Track / update current review').click();
 assert(holder.textContent.includes('4:1 with specimen'));assert(holder.textContent.includes('User-reported physical evidence'));
 btn('Download design register').click();assert.equal(downloads.at(-1)[0].entries.length,2);
 dirty=true;btn('Open raw review').click();assert.equal(opened.length,0);dirty=false;btn('Open raw review').click();assert.equal(opened.length,1);assert.equal(opened[0].title,'9:1 nominal');
 ui.busy(true);assert(btn('Track / update current review').disabled);ui.busy(false);
 btn('Remove').click();assert(!holder.textContent.includes('9:1 nominal'));
 const saved=downloads.at(-1)[0],one={...saved,entries:[saved.entries[0]]};file().files=[{size:100,text:async()=>JSON.stringify(one)}];await file().onchange();assert(holder.textContent.includes('Imported raw inputs; CAD not yet loaded'));
 file().files=[{size:100,text:async()=>JSON.stringify(one)}];await file().onchange();assert(messages.at(-1)[0].includes('Duplicate exact design'));
 let finish;file().files=[{size:100,text:()=>new Promise(resolve=>finish=resolve)}];const pending=file().onchange();ui.busy(true);finish(JSON.stringify(one));await pending;ui.busy(false);
 ui.set(null);assert(!holder.textContent.includes('Next review: Nominal tooth phase —'));assert(holder.textContent.includes('Tracked designs'));
 console.log('PASS v0.53 dashboard UI: filter, track multiple actual reviews, physical evidence marker, local export and raw import, duplicate rejection, stale import cancellation, remove, reopen and no dirty worksheet substitution.');
})().catch(e=>{console.error(e);process.exitCode=1;});

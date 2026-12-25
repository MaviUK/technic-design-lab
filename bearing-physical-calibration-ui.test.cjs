const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('./two-stage-gearbox'),B=require('./bearing-physical-calibration');
class E{constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';this.disabled=false;this.checked=false;}set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ');}append(...x){this.children.push(...x);}replaceChildren(...x){this._text='';this.children=x;}click(){return this.onclick?.();}}
const root={TechnicBearingPhysicalCalibration:B};vm.runInNewContext(fs.readFileSync('bearing-physical-calibration-ui.js','utf8'),{window:root,document:{createElement:tag=>new E(tag)}});
const holder=new E(),messages=[],downloads=[],applied=[];
const form=root.TechnicBearingPhysicalUI.create(holder,{apply:p=>{applied.push(p);return true;},download:(p,n)=>downloads.push([p,n]),say:(m,b)=>messages.push([m,b])});
const find=(n,f)=>f(n)?n:n.children.map(c=>find(c,f)).find(Boolean),button=t=>find(holder,n=>n.tagName==='button'&&n.textContent===t),label=t=>find(holder,n=>n.tagName==='label'&&n.children[0]?.textContent===t)?.children[1];
const raw=S.generate({wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05}).proposals[0].placements;
form.set(null);assert(holder.hidden);form.set(raw);assert(!holder.hidden);assert(holder.textContent.includes('GO passes through the whole loose bore'));
assert.equal(label('Maximum axle width 1 (mm)').value,'');button('Download bearing worksheet').click();assert.equal(downloads[0][0].evidence.recorded,0);
label('Maximum axle width 1 (mm)').value='4.79';find(holder,n=>n.tagName==='fieldset').oninput();assert(form.dirty());
button('Calculate and attach readings').click();assert.equal(applied[0].evidence.readings,1);assert(!form.dirty());
label('GO gauge diameter 1 (mm)').value='4.9';label('NO-GO gauge diameter 1 (mm)').value='4.8';button('Calculate and attach readings').click();assert(messages.at(-1)[0].includes('strictly smaller'));assert.equal(applied.length,1);
form.set(raw,applied[0]);assert.equal(label('Maximum axle width 1 (mm)').value,4.79);assert.equal(label('GO gauge diameter 1 (mm)').value,'');
form.busy(true);button('Calculate and attach readings').click();assert.equal(applied.length,1);
form.busy(false);form.set(null);assert(holder.hidden);
console.log('PASS v0.52 worksheet UI: blank, edit, attach, local download, invalid reading rejection, resume, disabled and capture reset.');

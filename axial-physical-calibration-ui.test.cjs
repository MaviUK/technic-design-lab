const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('./axial-physical-calibration'),S=require('./two-stage-gearbox');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this._text='';this.value='';this.checked=false;this.disabled=false;this.classList={toggle(){}};this.handlers={};}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(e=>e.textContent).join('');}
 append(...children){this.children.push(...children);}replaceChildren(...children){this.children=[...children];this._text='';}
 addEventListener(name,fn){this.handlers[name]=fn;}click(){return this.onclick?.();}remove(){}
}
const ids=['entry','results','status','load','review','export','import','clear','reference'],nodes=Object.fromEntries(ids.map(x=>['#axial-physical-'+x,new Element()]));
const q=id=>nodes[id],p=S.generate({connectedFrameOnly:true,targetRatio:4,axialRangeFilter:false,maxWidth:16,maxHeight:12,retainAxles:true,runningClearanceStuds:.05}).proposals[0];
let snapshot=null,confirm=true,downloads=[];
const root={TechnicAxialPhysicalCalibration:A,TechnicEditor:{snapshot:()=>snapshot},confirm:()=>confirm};
const ctx={window:root,document:{querySelector:q,createElement:t=>new Element(t),body:{append(){}}},
 Blob:class{constructor(parts){this.data=parts.join('');}},URL:{createObjectURL(blob){downloads.push(JSON.parse(blob.data));return 'blob:test';},revokeObjectURL(){}}};
const findAll=(n,fn)=>[n,...n.children.flatMap(c=>findAll(c,fn))].filter(fn);
function field(label,index=0){const n=findAll(q('#axial-physical-entry'),e=>e.tag==='label'&&e.children[0]?.textContent===label)[index];assert(n,label);return n.children[1];}
async function main(){
 vm.runInNewContext(fs.readFileSync('axial-physical-calibration-ui.js','utf8'),ctx);
 assert(q('#axial-physical-entry').hidden);assert(q('#axial-physical-review').disabled);assert(q('#axial-physical-export').disabled);
 q('#axial-physical-load').click();assert(q('#axial-physical-status').textContent.includes('Cannot capture'));
 snapshot={result:{placements:p.placements}};q('#axial-physical-load').click();
 assert.equal(q('#axial-physical-entry').hidden,false);assert(q('#axial-physical-reference').textContent.includes('4:1 gearbox'));
 assert.equal(field('Reading 1').value,'');assert.equal(field('Rig is unpowered, fixed and accessible for gentle hand testing').checked,false);
 q('#axial-physical-review').click();assert(q('#axial-physical-results').textContent.includes('0/9 descriptive comparisons'));
 field('Calliper make / model').value='Fixture';field('Calliper resolution (mm)').value='.01';field('Calliper zero checked').checked=true;
 field('Specimen label / mould marking').value='Test only';field('Reading 1').value='7.99';field('Reading 2').value='8';field('Reading 3').value='8.01';
 q('#axial-physical-entry').handlers.input();assert(q('#axial-physical-export').disabled);
 snapshot=null;q('#axial-physical-review').click();assert(q('#axial-physical-results').textContent.includes('1/9 descriptive comparisons'));
 assert(q('#axial-physical-results').textContent.includes('Nominal inside expanded observed range'));
 q('#axial-physical-export').click();assert.equal(downloads.at(-1).bushes[0].width.statistics.mean,8);assert(!downloads.at(-1).physicalFitCertified);
 const original=downloads.at(-1),file={size:100,text:async()=>JSON.stringify({...original,physicalFitCertified:true,input:{...original.input,rigLabel:'Resumed'}})};
 confirm=false;q('#axial-physical-import').files=[file];await q('#axial-physical-import').onchange();assert.equal(field('Physical rig identifier').value,'');
 confirm=true;q('#axial-physical-import').files=[file];await q('#axial-physical-import').onchange();assert.equal(field('Physical rig identifier').value,'Resumed');
 q('#axial-physical-export').click();assert(!downloads.at(-1).physicalFitCertified);
 q('#axial-physical-import').files=[{size:300000,text:async()=>{throw Error('should not read');}}];await q('#axial-physical-import').onchange();
 assert(q('#axial-physical-status').textContent.includes('256 KB'));
 q('#axial-physical-clear').click();assert.equal(field('Reading 1').value,'');assert(q('#axial-physical-export').disabled);
 assert(q('#axial-physical-reference').textContent.includes('4:1 gearbox'));
 console.log('PASS axial worksheet UI: requires supported reference, blank readings, captured model survives editor changes, change invalidation, local reports and download, import validation and confirmation, clear retains reference.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

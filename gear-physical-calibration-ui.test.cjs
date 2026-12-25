const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),
 API=require('./gear-physical-calibration.js'),Physical=require('./gearbox-measurement-evidence'),S=require('./two-stage-gearbox');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this._text='';this.value='';this.checked=false;this.disabled=false;
 this.classList={toggle(){}};this.handlers={};}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(e=>e.textContent).join('');}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=[...children];this._text='';}
 addEventListener(name,fn){this.handlers[name]=fn;}
 click(){return this.onclick?.();}
 remove(){}
}
const ids=['entry','results','status','cad','review','export','import','clear','reference-load','reference-clear','reference'],nodes=Object.fromEntries(ids.map(x=>['#physical-gear-'+x,new Element()]));
const q=id=>nodes[id];let downloads=[],confirm=true,missing=false;
const linkedRaw=S.generate().proposals[0].placements;
const root={TechnicGearboxMeasurementEvidence:Physical,TechnicEditor:{snapshot:()=>({kind:'custom',result:{placements:linkedRaw}})},TechnicGearPhysicalCalibration:{...API,cadReference(id,mesh){
 assert.equal(id,mesh.id);return {partId:id,release:'test-release',sourceUrl:'https://library.ldraw.org/',author:'Test author',licence:'CC BY 4.0',triangles:10,
 dimensionsMm:{tipDiameter:10,rootDiameter:6,overallWidth:8,tipFaceWidth:4},provenance:'test CAD fixture'};
 }},LDrawPreview:{async get(id){if(missing&&id==='3648b')throw Error('missing');return {id};}},confirm:()=>confirm};
const ctx={window:root,document:{querySelector:q,createElement:t=>new Element(t),body:{append(){}}},
 Blob:class{constructor(parts){this.data=parts.join('');}},URL:{createObjectURL(blob){downloads.push(JSON.parse(blob.data));return 'blob:test';},revokeObjectURL(){}}};
function findAll(root,fn){return [root,...root.children.flatMap(c=>findAll(c,fn))].filter(fn);}
const entry=q('#physical-gear-entry'),fields=()=>findAll(entry,e=>e.tag==='label');
function field(label,index=0){const f=fields().filter(e=>e.children[0]?.textContent===label)[index];assert(f,label);return f.children[1];}
async function main(){
 vm.runInNewContext(fs.readFileSync('gear-physical-calibration-ui.js','utf8'),ctx);
 assert(q('#physical-gear-export').disabled);
 assert.equal(field('Reading 1').value,'');assert.equal(fields().filter(e=>e.children[0]?.textContent==='Specimen label / mould marking').length,4);assert.equal(field('Calliper make / model').value,'');
 q('#physical-gear-review').click();
 assert(q('#physical-gear-results').textContent.includes('no specimen recorded'));
 assert(q('#physical-gear-results').textContent.includes('0/3'));
 await q('#physical-gear-cad').click();
 assert(q('#physical-gear-status').textContent.includes('All four CAD reference'));
 field('Calliper make / model').value='Test calliper';
 field('Display resolution (mm)').value='.01';field('Calliper zero checked').checked=true;
 field('Specimen label / mould marking',0).value='Test specimen';
 field('Reading 1',0).value='9.99';field('Reading 2',0).value='10';field('Reading 3',0).value='10.01';
 entry.handlers.input();assert(q('#physical-gear-export').disabled);
 q('#physical-gear-review').click();
 assert(q('#physical-gear-results').textContent.includes('Reference inside observed range'));
 q('#physical-gear-export').click();assert.equal(downloads.length,1);
 assert.equal(downloads[0].parts[0].dimensions.tipDiameter.statistics.mean,10);
 assert.equal(downloads[0].physicalFitCertified,false);
 missing=true;await q('#physical-gear-cad').click();
 assert(q('#physical-gear-status').textContent.includes('unavailable for 3648b'));
 assert(q('#physical-gear-results').textContent.includes('CAD reference not loaded'));
 const imported=API.blank();imported.gears['10928'].specimen='Restored specimen';
 const file={size:100,text:async()=>JSON.stringify({schema:API.schema,input:imported,physicalFitCertified:true})};
 q('#physical-gear-import').files=[file];confirm=false;await q('#physical-gear-import').onchange();
 assert.equal(field('Specimen label / mould marking').value,'Test specimen');
 confirm=true;q('#physical-gear-import').files=[file];await q('#physical-gear-import').onchange();
 assert.equal(field('Specimen label / mould marking').value,'Restored specimen');
 q('#physical-gear-export').click();
 assert.equal(downloads.at(-1).physicalFitCertified,false);assert.equal(downloads.at(-1).input.gears['10928'].specimen,'Restored specimen');
 q('#physical-gear-import').files=[{size:999999,text:async()=>{throw Error('should not read');}}];await q('#physical-gear-import').onchange();
 assert(q('#physical-gear-status').textContent.includes('256 KB'));
 q('#physical-gear-clear').click();assert.equal(field('Specimen label / mould marking').value,'');
 assert(q('#physical-gear-export').disabled);
 q('#physical-gear-reference-load').click();assert(q('#physical-gear-reference').textContent.includes('Linked 9:1'));
 q('#physical-gear-export').click();const linked=downloads.at(-1);assert.deepEqual(linked.gearboxReference.placements,linkedRaw);
 q('#physical-gear-reference-clear').click();assert(q('#physical-gear-reference').textContent.includes('Standalone'));
 q('#physical-gear-import').files=[{size:2000,text:async()=>JSON.stringify(linked)}];await q('#physical-gear-import').onchange();
 assert(q('#physical-gear-reference').textContent.includes('Linked 9:1'));
 q('#physical-gear-export').click();assert.equal(downloads.at(-1).gearboxReference.ratio,9);
 console.log('PASS digital reference capture, unlink and linked worksheet resume.');
 console.log('PASS physical worksheet UI: blank default, live CAD request, entered readings, report/export, unavailable reference, import confirmation, untrusted derived claims, size limit and clear.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./drivetrain-preflight.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
   this.onclick=null;this.onchange=null;this.disabled=false;
   this.className='';this.classList={toggle(){}};
 }
 set textContent(x){this._text=String(x);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=[...items];this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const ids=['#drivetrain-kind','#drivetrain-angle','#drivetrain-status',
 '#drivetrain-results','#drivetrain-load','#drivetrain-check',
 '#drivetrain-export','[data-tab="editor"]'];
const nodes=new Map(ids.map(id=>[id,new Element()]));
const q=id=>nodes.get(id)||null;
q('#drivetrain-angle').value='90';
let current=null,opened=0,tab=0,downloads=[];
q('[data-tab="editor"]').onclick=()=>tab++;
const root={TechnicDrivetrainPreflight:D,
 TechnicEditor:{
  loadTechnique(placements){current=placements;opened++;return true;},
  snapshot(){return current?{kind:'custom',parameters:{editor:'3d-v1'},
    result:{placements:current}}:null;}
 }};
const ctx={window:root,
 document:{querySelector:q,createElement:tag=>new Element(tag),body:{append(){}}},
 Blob:class Blob{constructor(parts){this.data=parts.join('');}},
 URL:{createObjectURL(b){downloads.push(JSON.parse(b.data));return 'blob:local';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('drivetrain-preflight-ui.js','utf8'),ctx);
assert.equal(q('#drivetrain-kind').value,'spur-gear-pair');
assert(q('#drivetrain-status').textContent.includes('compatible existing'));
q('#drivetrain-check').click();
assert(q('#drivetrain-status').textContent.includes('Open an editable nominal assembly'));
assert.equal(q('#drivetrain-results').children.length,0);
q('#drivetrain-load').click();
assert.equal(opened,1);assert.equal(tab,1);
assert.equal(current.length,6);
assert(q('#drivetrain-results').textContent.includes('Nominal software checks passed'));
assert(q('#drivetrain-results').textContent.includes('90° input: -30°'));
assert(q('#drivetrain-results').textContent.includes('not animation'));
assert(q('#drivetrain-results').textContent.includes('2 separate round bearings'));
assert(q('#drivetrain-results').textContent.includes('physical world'));
q('#drivetrain-export').click();
assert.equal(downloads.length,1);
assert.equal(downloads[0].kind,'spur-gear-pair');
assert.equal(downloads[0].physicalVerification,'not-tested');
assert.equal(downloads[0].readyForPublicLearning,false);
current=current.filter(x=>x.id!=='support-b');
q('#drivetrain-check').click();
assert(q('#drivetrain-results').textContent.includes('TWO_BEARINGS_REQUIRED'));
assert(q('#drivetrain-results').textContent.includes('correct the assembly'));
q('#drivetrain-kind').value='supported-axle';q('#drivetrain-kind').onchange();
assert.equal(q('#drivetrain-angle').disabled,true);
q('#drivetrain-load').click();
assert.equal(opened,2);assert.equal(tab,2);
assert.equal(current.length,4);
assert(q('#drivetrain-results').textContent.includes('Supported axle preflight'));
assert(q('#drivetrain-results').textContent.includes('2 separate round bearings'));
q('#drivetrain-export').click();
assert.equal(downloads[1].kind,'supported-axle');
assert.equal(downloads[1].readyForPublicLearning,false);
q('#drivetrain-kind').value='spur-gear-pair';q('#drivetrain-kind').onchange();
assert.equal(q('#drivetrain-angle').disabled,false);
assert.equal(q('#drivetrain-results').children.length,0);
q('#drivetrain-export').click();
assert(q('#drivetrain-status').textContent.includes('Run a preflight first'));
q('#drivetrain-angle').value='360';
q('#drivetrain-check').click();
assert(q('#drivetrain-status').textContent.includes('exactly two modelled gears'));
console.log('PASS drivetrain UI: real editor snapshot, nominal geometry results, changes and issue reports, support prototype, local export and no certified output.');
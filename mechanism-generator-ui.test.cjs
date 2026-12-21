const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./mechanism-generator.js'),S=require('./two-stage-gearbox.js');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';
  this.onclick=null;this.onchange=null;this.disabled=false;this.className='';
  this.classList={toggle(){}};
 }
 set textContent(x){this._text=String(x);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=[...items];this._text='';}
 click(){this.onclick?.();}
 remove(){}
}
const ids=['#mechanism-kind','#mechanism-ratio','#mechanism-width','#mechanism-depth',
 '#mechanism-height','#mechanism-offset','#mechanism-whole-frame-option','#mechanism-retain','#mechanism-clearance','#mechanism-max-play','#mechanism-min-overlap','#mechanism-range-filter','#mechanism-search-spacers','#mechanism-ratio-error','#mechanism-stock','#mechanism-status','#mechanism-results',
 '#mechanism-generate','#mechanism-open','#mechanism-export',
 '#mechanism-review-current','#mechanism-review-output','[data-tab="editor"]'];
const nodes=new Map(ids.map(id=>[id,new Element()]));
const q=id=>nodes.get(id)||null;
for(const [id,value] of [
 ['#mechanism-kind','gear-pair'],['#mechanism-ratio','3'],
 ['#mechanism-width','9'],['#mechanism-depth','6'],['#mechanism-height','5'],
 ['#mechanism-stock',''],['#mechanism-clearance','0'],['#mechanism-max-play','0.20'],['#mechanism-min-overlap','0.50'],['#mechanism-ratio-error','25']])q(id).value=value;
q('#mechanism-range-filter').checked=true;q('#mechanism-search-spacers').checked=false;
const copies=[];let current=null,opened=0,tab=0;
q('[data-tab="editor"]').onclick=()=>{tab++;};
const root={TechnicMechanismGenerator:G,TechnicTwoStageGearboxes:S,TechnicEditor:{
 loadTechnique(placements){current=placements;opened++;return true;},
 snapshot(){return current?{kind:'custom',parameters:{editor:'3d-v1'},result:{placements:current}}:null;}
}};
const ctx={
 window:root,document:{querySelector:q,createElement:tag=>new Element(tag),body:{append(){}}},
 Blob:class Blob{constructor(chunks){this.data=chunks.join('');}},
 URL:{createObjectURL(blob){copies.push(JSON.parse(blob.data));return 'blob:local';},revokeObjectURL(){}}
};
vm.runInNewContext(fs.readFileSync('mechanism-generator-ui.js','utf8'),ctx);
assert.equal(q('#mechanism-kind').value,'gear-pair');
assert.equal(q('#mechanism-ratio').disabled,false);
assert.equal(q('#mechanism-open').disabled,true);
q('#mechanism-export').click();
assert(q('#mechanism-status').textContent.includes('Generate and select'));
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,false);
assert.equal(q('#mechanism-export').disabled,false);
assert(q('#mechanism-results').textContent.includes('nominal candidates fit'));
assert(q('#mechanism-results').textContent.includes('exact nominal ratio'));
assert(q('#mechanism-results').textContent.includes('physical testing'));
assert.equal(opened,0);
q('#mechanism-open').click();
assert.equal(opened,1);
assert.equal(tab,1);
assert.equal(current.length,6);
assert(q('#mechanism-status').textContent.includes('not verified'));
q('#mechanism-export').click();
assert.equal(copies.length,1);
assert.equal(copies[0].ratio,3);
assert.equal(copies[0].physicalVerification,'not-tested');
assert.equal(copies[0].readyForPublicLearning,false);
assert.equal(copies[0].placements.length,6);
const cards=q('#mechanism-results').children.find(x=>x.className==='mechanism-proposal-list');
assert(cards);
assert(cards.children.length>=2);
cards.children[1].children.find(x=>x.tagName==='button').click();
q('#mechanism-export').click();
assert.equal(copies.length,2);
assert.equal(copies[1].selectedIndex,1);
assert.notDeepEqual(copies[1].placements,copies[0].placements);
q('#mechanism-width').value='2';
q('#mechanism-depth').value='2';
q('#mechanism-height').value='2';
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,true);
assert(q('#mechanism-results').textContent.includes('No nominal candidate'));
assert(q('#mechanism-status').textContent.includes('No nominal solution'));
q('#mechanism-width').value='6';q('#mechanism-depth').value='2';
q('#mechanism-height').value='3';
q('#mechanism-kind').value='supported-axle';q('#mechanism-kind').onchange();
assert.equal(q('#mechanism-ratio').disabled,true);
assert.equal(q('#mechanism-open').disabled,true);
q('#mechanism-stock').value='32316:2,4519:1,3713:1';
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,false);
assert(q('#mechanism-results').textContent.includes('One keyed element'));
q('#mechanism-open').click();
assert.equal(opened,2);assert.equal(tab,2);assert.equal(current.length,4);
q('#mechanism-export').click();
assert.equal(copies.length,3);assert.equal(copies[2].kind,'supported-axle');
q('#mechanism-stock').value='32316';
q('#mechanism-generate').click();
assert(q('#mechanism-status').textContent.includes('Enter stock'));
assert.equal(q('#mechanism-open').disabled,true);
assert.equal(q('#mechanism-results').children.length,0);
// Switching to a two-stage gearbox adjusts the default height and ratio while
// preserving user-controlled inventory and explicit 3D-open behaviour.
q('#mechanism-kind').value='two-stage-gearbox';q('#mechanism-kind').onchange();
assert.equal(q('#mechanism-ratio').disabled,false);
assert.equal(q('#mechanism-review-current').disabled,false);
assert.equal(q('#mechanism-height').value,'8');
assert.equal(q('#mechanism-ratio').value,'9');
q('#mechanism-width').value='11';q('#mechanism-depth').value='6';
q('#mechanism-stock').value='';
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,false);
assert(q('#mechanism-results').textContent.includes('Stage 1: 8T → 24T'));
assert(q('#mechanism-results').textContent.includes('stage 2: 8T → 24T'));
assert(q('#mechanism-results').textContent.includes('combined 9:1'));
assert(q('#mechanism-results').textContent.includes('shared intermediate axle'));
q('#mechanism-open').click();
assert.equal(opened,3);
assert.equal(tab,3);
assert.equal(current.length,9);
q('#mechanism-export').click();
assert.equal(copies.length,4);
assert.equal(copies[3].kind,'two-stage-gearbox');
assert.equal(copies[3].ratio,9);
assert.equal(copies[3].placements.length,9);
assert.equal(copies[3].bom.reduce((n,p)=>n+p.quantity,0),9);
assert.equal(copies[3].physicalVerification,'not-tested');
assert.equal(copies[3].readyForPublicLearning,false);
q('#mechanism-review-current').click();
assert(q('#mechanism-status').textContent.includes('nominal geometry passes'));
assert(q('#mechanism-review-output').textContent.includes('9:1 combined nominal reduction'));
assert(q('#mechanism-review-output').textContent.includes('40° output'));
current=current.map(p=>p.id==='stage2-driven'?
 {...p,position:[p.position[0]+.5,p.position[1],p.position[2]]}:p);
q('#mechanism-review-current').click();
assert(q('#mechanism-status').textContent.includes('nominal concern'));
assert(q('#mechanism-review-output').textContent.includes('GEAR_CENTRE_DISTANCE'));
q('#mechanism-kind').value='gear-pair';q('#mechanism-kind').onchange();
assert.equal(q('#mechanism-review-current').disabled,true);
assert.equal(q('#mechanism-ratio').value,'3');
assert.equal(q('#mechanism-review-output').children.length,0);
q('#mechanism-generate').click();
assert.equal(q('#mechanism-open').disabled,false);
q('#mechanism-offset').value='half-stud';q('#mechanism-offset').onchange();
q('#mechanism-ratio').value='2';q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('1.5 studs'));
assert(q('#mechanism-results').textContent.includes('external rigid fixture'));
q('#mechanism-open').click();assert.equal(current.length,8);
q('#mechanism-export').click();assert.equal(copies.at(-1).externalFixtureRequired,true);
q('#mechanism-kind').value='two-stage-gearbox';q('#mechanism-kind').onchange();
q('#mechanism-ratio').value='4';q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('centres 1.5 / 1.5 studs'));
q('#mechanism-open').click();assert.equal(current.length,13);
q('#mechanism-review-current').click();
assert(q('#mechanism-review-output').textContent.includes('external rigid fixture'));
q('#mechanism-export').click();assert.equal(copies.at(-1).externalFixtureRequired,true);
q('#mechanism-offset').value='studded-frame';q('#mechanism-offset').onchange();
q('#mechanism-ratio').value='4';q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('10 multi-stud stationary joints'));
q('#mechanism-open').click();assert.equal(current.length,17);
q('#mechanism-review-current').click();assert(q('#mechanism-review-output').textContent.includes('nominal frame connected'));
q('#mechanism-export').click();assert.equal(copies.at(-1).externalFixtureRequired,false);
q('#mechanism-retain').checked=true;q('#mechanism-retain').onchange();
assert.equal(q('#mechanism-height').value,'11');
q('#mechanism-generate').click();assert(q('#mechanism-results').textContent.includes('6 exterior retaining bushes + 7 gear spacers'));
q('#mechanism-open').click();assert.equal(current.length,30);
q('#mechanism-export').click();assert.equal(copies.at(-1).axialReview.status,'conditional-nominal-stack-pass');
q('#mechanism-review-current').click();assert(q('#mechanism-review-output').textContent.includes('conditional nominal stack pass'));
q('#mechanism-retain').checked=false;q('#mechanism-retain').onchange();q('#mechanism-generate').click();
q('#mechanism-open').click();assert.equal(current.length,17);
console.log('PASS generator UI: single-stage and two-stage candidates, input constraints, compound ratios, 3D open, edited-model review, unsafe model detection and private BOM exports.');

q('#mechanism-retain').checked=true;q('#mechanism-retain').onchange();
q('#mechanism-clearance').value='0.05';q('#mechanism-clearance').onchange();
assert.equal(q('#mechanism-height').value,'12');assert.equal(q('#mechanism-max-play').disabled,false);
q('#mechanism-generate').click();assert(q('#mechanism-results').textContent.includes('min gear-face overlap 0.6'));
q('#mechanism-open').click();assert.equal(current.length,30);
q('#mechanism-export').click();assert.equal(copies.at(-1).clearanceScreen.status,'conditional-clearance-screen-pass');
q('#mechanism-clearance').value='0.10';q('#mechanism-clearance').onchange();q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('failed the selected nominal clearance thresholds'));
assert(q('#mechanism-open').disabled);
q('#mechanism-kind').value='gear-pair';q('#mechanism-kind').onchange();assert(q('#mechanism-clearance').disabled);

// Default full-range gate and exact-ratio constraint, plus research opt-out.
q('#mechanism-kind').value='two-stage-gearbox';q('#mechanism-kind').onchange();
q('#mechanism-ratio').value='4';q('#mechanism-retain').checked=true;q('#mechanism-retain').onchange();
q('#mechanism-clearance').value='0.05';q('#mechanism-clearance').onchange();
assert.equal(q('#mechanism-range-filter').disabled,false);assert(q('#mechanism-range-filter').checked);
assert.equal(q('#mechanism-ratio-error').disabled,false);
q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('19 layouts checked · 16 excluded'));
assert(q('#mechanism-results').textContent.includes('No acceptable exact-ratio layout'));
assert(q('#mechanism-results').textContent.includes('4.166667:1'));
assert(q('#mechanism-results').textContent.includes('0 potential interference pairs'));
q('#mechanism-export').click();assert.equal(copies.at(-1).axialRangeScreen.status,'nominal-range-screen-pass');assert.equal(copies.at(-1).axialRangeFilter,true);
q('#mechanism-ratio-error').value='0';q('#mechanism-ratio-error').onchange();assert(q('#mechanism-export').disabled);
q('#mechanism-generate').click();assert(q('#mechanism-open').disabled);assert(q('#mechanism-results').textContent.includes('4 layouts rejected by the full nominal axial range filter'));
q('#mechanism-range-filter').checked=false;q('#mechanism-range-filter').onchange();q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('Research mode: flagged layouts retained'));
assert(q('#mechanism-results').textContent.includes('3 potential interference pairs'));
q('#mechanism-open').click();q('#mechanism-review-current').click();
assert(q('#mechanism-status').textContent.includes('axial range has potential interference warnings'));
q('#mechanism-export').click();assert.equal(copies.at(-1).axialRangeFilter,false);assert.equal(copies.at(-1).axialRangeScreen.status,'nominal-range-screen-rejected');
console.log('PASS full-range generator controls, strict no-result, approximate alternatives, research-only warnings, edited-model review and recomputed JSON.');

assert(q('#mechanism-search-spacers').disabled);
q('#mechanism-range-filter').checked=true;q('#mechanism-range-filter').onchange();
assert(!q('#mechanism-search-spacers').disabled);
q('#mechanism-search-spacers').checked=true;q('#mechanism-search-spacers').onchange();
q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('8 alternate arrangements checked · 4 base layouts recovered'));
assert(q('#mechanism-results').textContent.includes('exact nominal ratio'));
assert(q('#mechanism-results').textContent.includes('Alternate half-bush layout'));
assert(q('#mechanism-results').textContent.includes('0 potential interference pairs'));
q('#mechanism-export').click();assert.equal(copies.at(-1).spacerLayout,'stagger-20-m5');
assert.equal(copies.at(-1).ratio,4);assert.equal(copies.at(-1).axialRangeScreen.warningPairCount,0);
q('#mechanism-open').click();assert.equal(current.length,30);
q('#mechanism-review-current').click();assert(q('#mechanism-review-output').textContent.includes('Shared spacer: 0.2 / 0.3'));
console.log('PASS v0.43 alternate spacer controls, exact ratio selection, 3D and recomputed export.');

q('#mechanism-offset').value='whole-stud-frame';q('#mechanism-offset').onchange();
assert(!q('#mechanism-whole-frame-option').disabled);
q('#mechanism-ratio').value='9';q('#mechanism-width').value='10';q('#mechanism-generate').click();
assert(q('#mechanism-results').textContent.includes('combined 9:1'));
assert(q('#mechanism-results').textContent.includes('Whole-stud interconnected frame'));
assert(q('#mechanism-results').textContent.includes('0 potential interference pairs'));
q('#mechanism-export').click();assert.equal(copies.at(-1).ratio,9);assert.equal(copies.at(-1).supportLayout,'studded-frame-whole');
assert(copies.at(-1).wholeStudFrameOnly);assert.equal(copies.at(-1).placements.length,30);
q('#mechanism-open').click();q('#mechanism-review-current').click();assert(q('#mechanism-review-output').textContent.includes('Whole-stud interconnected frame'));
q('#mechanism-width').value='9';q('#mechanism-generate').click();assert(q('#mechanism-open').disabled);
q('#mechanism-kind').value='gear-pair';q('#mechanism-kind').onchange();assert(q('#mechanism-whole-frame-option').disabled);assert.equal(q('#mechanism-offset').value,'studded-frame');
console.log('PASS v0.44 whole-stud mode, exact 9:1 and strict constraints, editor, export and mode restriction.');

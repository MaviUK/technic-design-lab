/* Opt-in local regression runner. Requires private raw RGBA sheet input,
 * no network, no source image/trace exports, and no official-set designs.
 * Usage: node scripts/benchmark-vehicle-target.cjs sheet.rgba width height wheel-56 [baseline-ui.js]
 * Run once for each vehicle and scale; optional baseline UI file (e.g. git show)
 * allows exact same source/settings to be compared against the prior version. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [file,w,h,mode='wheel-56',baseline]=process.argv.slice(2);
const width=Number(w),height=Number(h),data=new Uint8ClampedArray(fs.readFileSync(file));
assert(['wheel-56','wheel-81'].includes(mode));assert.equal(data.length,width*height*4);
const rootDir=path.resolve(__dirname,'..'),load=name=>require(path.join(rootDir,name));
const Sheet=load('car-reference-sheet'),tiles=Sheet.split({width,height,data});
class Element {
 constructor(){this.value='';this.children=[];this.textContent='';this.disabled=false;this.classList={add(){},remove(){},toggle(){}};}
 replaceChildren(...args){this.children=args;}append(...args){this.children.push(...args);}
 getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){}};}
 setAttribute(){}addEventListener(){}
}
const nodes=new Map(),q=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
for(const [id,value] of Object.entries({'car-scale-mode':mode,'car-mount-style':'mounted','car-scale-bodywork-style':'panels','car-photo-tolerance':'55','car-body-width':'auto','car-bodywork-style':'detailed','car-front-end':'left','car-body-colour':'#607040'}))q(id).value=value;
q('car-guide-toggle').checked=true;
const globals={
 TechnicCarPhoto:'car-photo-model',TechnicCarBodywork:'car-bodywork',TechnicCarScale:'car-scale-model',TechnicCarMount:'car-wheel-mount',TechnicCarScaleBodywork:'car-scale-bodywork',TechnicCarUpper:'car-scale-upper',TechnicCarPanels:'car-panel-bodywork',TechnicCarAccuracy:'car-accuracy',TechnicCarShapeReview:'car-shape-review',TechnicCarFeatures:'car-feature-reference',TechnicCarFeatureBody:'car-feature-bodywork',TechnicCarCabin:'car-cabin-bodywork',TechnicCarRoofSkin:'car-roof-skin',TechnicCarSurround:'car-window-surround',TechnicCarFascia:'car-fascia',TechnicCarExteriorSkin:'car-exterior-skin',TechnicCarGlazing:'car-cabin-glazing',TechnicCarEndGlazing:'car-end-glazing',TechnicCarPaint:'car-paint-reference',TechnicCarReferenceSheet:'car-reference-sheet',TechnicCarReferenceReview:'car-reference-review',TechnicVehicleTarget:'car-vehicle-target',TechnicCarHypotheses:'car-shape-hypotheses',TechnicCarPackaging:'car-packaging',TechnicCarSelection:'car-part-selection'
};
let output=null;
const root={...Object.fromEntries(Object.entries(globals).map(([k,v])=>[k,load(v)])),TechnicRenderer:{makeRenderer:()=>({setScene(){},setReferenceLines(){},fit(){},view(){}})},download:(_,s)=>{output=JSON.parse(s);},confirm:()=>true,addEventListener(){}};
const document={getElementById:q,createElement:()=>new Element()};
const ui=fs.readFileSync(baseline||path.join(rootDir,'car-photo-ui.js'),'utf8');
vm.runInNewContext(ui,{window:root,document});
const start=Date.now(),result=root.TechnicCarPhotoUI.applySheet({side:tiles[2].pixels,front:tiles[0].pixels,top:tiles[8].pixels,tiles,selection:root.TechnicCarReferenceReview.defaults,basis:'ai-generated-sheet',frontDirection:'left',topReversed:false});
assert(result.generated,q('car-photo-status').textContent);q('car-photo-save').onclick();assert(output);
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const r=output.vehicleTarget;
assert(output.validation.ok);assert.equal(output.validation.components.length,1);assert.equal(output.physicalFitCertified,false);
assert.equal(output.bom.reduce((a,b)=>a+b.quantity,0),output.placements.length);
console.log(JSON.stringify({mode,parts:output.placements.length,placementsHash:hash(output.placements),bomHash:hash(output.bom),nominalIssues:output.validation.issues.length,connectedGroups:output.validation.components.length,sideIoU:output.finalShapeReview.side.intersectionOverUnionPercent,overheadIoU:output.finalShapeReview.top.intersectionOverUnionPercent,target:r??null,shapeStudy:output.shapeStudy??null,packageStudy:output.packageStudy??null,partStudy:output.partStudy??null,seconds:Math.round((Date.now()-start)/100)/10},null,2));

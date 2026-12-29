'use strict';
/* Uses original shared-mesh images. Truth role maps score predictions only;
 * never pass them into the feature extractor or model generation. */
const A=require('node:assert/strict'),P=require('node:path'),Core=require('../car-photo-model'),F=require('./original-mesh-vehicle-fixtures'),Next=require('../car-feature-reference'),Prior=require(P.resolve(process.argv[2]));
const roles={'side-window':'glass',windscreen:'glass','rear-window':'glass',headlight:'headlight','rear-lamp':'rear-lamp',grille:'grille','front-bumper':'trim','rear-bumper':'trim'};
const oldClasses=['hatchback','pickup','coupe','estate','van'],classes=[...oldClasses,'crossover','roadster'],report=[];
function images(g){const p={},im={};for(const [view,key,type] of [['left','side','side'],['front','front','front'],['rear','rear','front'],['top','top','top']]){
 const r=F.render(g,view,{background:'studio'}),raw=Core.analyse({width:r.width,height:r.height,data:r.data},{view:type,includeMask:true});A.deepEqual(raw.foregroundMask,r.mask,g.name+'/'+view);p[key]=Core.foregroundRuns.attach(raw);im[key]=r;
 }return {p,im};}
function scores(features,p,im){return features.map(c=>{const r=im[c.view],b=p[c.view].bounds,idx=r.roleNames.indexOf(roles[c.role]),box=c.box;let count=0,matched=0;for(let y=b.top;y<=b.bottom;y++)for(let x=b.left;x<=b.right;x++){const u=(x-b.left+.5)/b.width,v=(y-b.top+.5)/b.height;if(u>=box.left&&u<box.left+box.width&&v>=box.top&&v<box.top+box.height){count++;if(r.roleMap[y*r.width+x]===idx)matched++;}}A(count>0);return {key:[c.view,c.role,c.pair||''].join('/'),role:c.role,precision:matched/count,box:c.box};});}
function compare(old,next,name){A.deepEqual(next.map(x=>x.key).sort(),old.map(x=>x.key).sort(),name+' cue inventory');for(const f of next){const prev=old.find(x=>x.key===f.key);A(f.precision>=prev.precision,name+' '+f.key+' regression');}}
for(const name of classes){const g=F.mesh(name),{p,im}=images(g),ref=v=>({pixels:{width:im[v].width,height:im[v].height,data:im[v].data},profile:p[v]}),input={side:ref('side'),front:ref('front'),rear:ref('rear'),paint:p.side.colour};
 const old=scores(Prior.inspect(input).features,p,im),next=scores(Next.inspect(input).features,p,im);if(oldClasses.includes(name))compare(old,next,name);A(next.length>=7);for(const x of next)A(x.precision>=.85,name+' '+JSON.stringify(x));
 A(next.filter(x=>x.role==='headlight').length===2);A(next.filter(x=>x.role==='rear-lamp').length===2);A(next.some(x=>x.role==='grille'));A(!next.some(x=>x.role.endsWith('-bumper')));
 if(name==='crossover'){A(old.filter(x=>x.role.endsWith('-bumper')).every(x=>x.precision===0));A.equal(old.filter(x=>x.role.endsWith('-bumper')).length,2);A(old.filter(x=>x.role==='headlight').every(x=>x.precision<.60));A(next.filter(x=>x.role==='headlight').every(x=>x.precision===1));A(next.some(x=>x.role==='rear-window'));}
 if(name==='roadster'){A(old.some(x=>x.role==='rear-window'&&x.precision===0));A(!next.some(x=>x.role==='rear-window'));}
 const layout={dimensions:{heightStuds:64},mount:{groundPlaneStuds:0},cabinBodywork:{plan:{widthEvidence:{sourceViews:['front','rear']},regions:[{role:'windscreen',foot:[0,36],crest:[0,61],cabinWidth:{sourceView:'front'}},{role:'rear-window',foot:[0,36],crest:[0,61],cabinWidth:{sourceView:'rear'}}]}}};
 const priorEnd=scores(Prior.endWindows(layout,input).features,p,im),nextEnd=scores(Next.endWindows(layout,input).features,p,im);compare(priorEnd,nextEnd,name+' cabin-height');A(nextEnd.every(x=>x.precision>=.85));if(name==='roadster')A(!nextEnd.some(x=>x.role==='rear-window'));
 report.push({name,before:old,after:next,cabinHeightBefore:priorEnd,cabinHeightAfter:nextEnd});
}
console.log('ORIGINAL_EXACT_COLOUR_FEATURES '+JSON.stringify({classes:report,allOlderCueRolesRetained:true,semanticRecognitionCertified:false,physicalFitCertified:false}));
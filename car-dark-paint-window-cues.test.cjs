/* Synthetic known-role tests. Geometry and role maps are used only to
 * evaluate the actual uploaded pixel/foreground path, never by cue selection. */
'use strict';
const A=require('node:assert/strict'),Core=require('./car-photo-model'),Features=require('./car-feature-reference'),F=require('./scripts/original-mesh-vehicle-fixtures'),Mask=require('./car-observed-window-mask'),Top=require('./car-observed-overhead-window-mask');
const variants=Object.keys(F.config).map(n=>[n,F.mesh(n),n==='coupe']);
const base=F.mesh('coupe');
variants.push(['coupe-dark-blue',{...base,config:{...base.config,paint:[27,48,121]}},true],['coupe-dark-green',{...base,config:{...base.config,paint:[26,101,49]}},true],['coupe-no-glass',{...base,triangles:base.triangles.map(t=>t.role==='glass'?{...t,role:'paint'}:t)},false]);
for(const [name,g,fallback] of variants){
 const p={},im={},by={side:'left',front:'front',rear:'rear',top:'top'},raw={};for(const [key,view] of Object.entries(by)){const x=F.render(g,view,{background:'studio'});im[key]=x;const a=Core.analyse({width:x.width,height:x.height,data:x.data},{view:key==='rear'?'front':key,includeMask:true});A.deepEqual(a.foregroundMask,x.mask);p[key]=Core.foregroundRuns.attach(a);}
 const ref=key=>({pixels:im[key],profile:p[key]}),job={side:ref('side'),front:ref('front'),rear:ref('rear'),paint:p.side.colour},cues=Features.inspect(job),added=cues.features.filter(c=>c.signature==='isolated-upper-chromatic-colour');
 A.equal(added.length,fallback?3:0,name);const legacy=Object.fromEntries(['side','front','rear'].map(k=>{const {foregroundRuns,...rest}=p[k];return [k,{pixels:im[k],profile:rest}];}));A(!Features.inspect({...legacy,paint:p.side.colour}).features.some(c=>c.signature==='isolated-upper-chromatic-colour'));
 for(const [key,role] of [['side','side-window'],['front','windscreen'],['rear','rear-window']]){const c=cues.features.filter(x=>x.view===key&&x.role===role);raw[key]=c.length===1?Mask.expand({pixels:im[key],profile:p[key],paint:p.side.colour,cue:c[0],view:key}):{accepted:false,reason:'no single cue'};if(name==='coupe-no-glass')A.equal(c.length,0,key);else{A.equal(c.length,1,key);A(raw[key].accepted,name+' '+key+' '+raw[key].reason);}}
 raw.top=Top.derive({pixels:im.top,profile:p.top,paint:p.side.colour,side:{evidence:raw.side,profile:p.side},windows:[raw.side,raw.front,raw.rear]});
 const results=Object.entries(raw).map(([k,q])=>{const a=im[k],g=a.roleNames.indexOf('glass');if(name==='coupe-no-glass'){A.equal(q.accepted,false);return {view:k,accepted:false};}A(q.accepted,name+' '+k+' '+q.reason);let match=0;for(let i=0;i<q.mask.length;i++)if(q.mask[i]&&a.roleMap[i]===g)match++;A.equal(match,q.count,name+' '+k+' false role pixels');A(q.count>100);return {view:k,accepted:true,pixels:q.count,incorrect:0};});
 const wrong=structuredClone(p.side);wrong.foregroundRuns.count++;A(!Features.inspect({...job,side:{pixels:im.side,profile:wrong}}).features.some(c=>c.view==='side'));
 console.log('DARK_WINDOW_CUE_GATE '+JSON.stringify({name,fallback,synthetic:true,results,semanticRecognitionCertified:false,physicalFitCertified:false}));
}

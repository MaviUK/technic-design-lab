/* Synthetic known-role tests. Geometry and role maps are used only to
 * evaluate the actual uploaded pixel/foreground path, never by cue selection. */
'use strict';
const A=require('node:assert/strict'),Core=require('./car-photo-model'),Features=require('./car-feature-reference'),F=require('./scripts/original-mesh-vehicle-fixtures'),Mask=require('./car-observed-window-mask'),Top=require('./car-observed-overhead-window-mask');
const historical=['hatchback','pickup','coupe','estate','van','crossover','roadster'],additional=['cabover','fastback'];
A.deepEqual(Object.keys(F.config),[...historical,...additional]);
const variants=[...historical,...additional].map(n=>[n,F.mesh(n),n==='coupe'?['side','front','rear']:n==='fastback'?['front']:[]]);
const base=F.mesh('coupe');
// The same-hue crossover must never promote an ambiguous glass mask.
 // The open roadster's rear has only a tiny through-view, not a rear-window.
 const expected={crossover:{side:'seed-compatible-with-paint-shading',front:'seed-compatible-with-paint-shading',rear:'seed-compatible-with-paint-shading',top:'missing-confirmed-side-colour'},roadster:{rear:'no single cue'}};
 const noGlass=g=>({...g,triangles:g.triangles.map(t=>t.role==='glass'?{...t,role:'paint'}:t)});
 variants.push(['crossover-no-glass',noGlass(F.mesh('crossover')),[]],['roadster-no-glass',noGlass(F.mesh('roadster')),[]],['cabover-no-glass',noGlass(F.mesh('cabover')),[]],['fastback-no-glass',noGlass(F.mesh('fastback')),[]]);
 variants.push(['coupe-dark-blue',{...base,config:{...base.config,paint:[27,48,121]}},['side','front','rear']],['coupe-dark-green',{...base,config:{...base.config,paint:[26,101,49]}},['side','front','rear']],['coupe-no-glass',{...base,triangles:base.triangles.map(t=>t.role==='glass'?{...t,role:'paint'}:t)},[]]);
for(const [name,g,fallback] of variants){
 const p={},im={},by={side:'left',front:'front',rear:'rear',top:'top'},raw={};for(const [key,view] of Object.entries(by)){const x=F.render(g,view,{background:'studio'});im[key]=x;const a=Core.analyse({width:x.width,height:x.height,data:x.data},{view:key==='rear'?'front':key,includeMask:true});A.deepEqual(a.foregroundMask,x.mask);p[key]=Core.foregroundRuns.attach(a);}
 const ref=key=>({pixels:im[key],profile:p[key]}),job={side:ref('side'),front:ref('front'),rear:ref('rear'),paint:p.side.colour},cues=Features.inspect(job),added=cues.features.filter(c=>c.signature==='isolated-upper-chromatic-colour');
 A.deepEqual(added.map(c=>c.view).sort(),fallback.slice().sort(),name+' exact isolated-upper cue views');const legacy=Object.fromEntries(['side','front','rear'].map(k=>{const {foregroundRuns,...rest}=p[k];return [k,{pixels:im[k],profile:rest}];}));A(!Features.inspect({...legacy,paint:p.side.colour}).features.some(c=>c.signature==='isolated-upper-chromatic-colour'));
 for(const [key,role] of [['side','side-window'],['front','windscreen'],['rear','rear-window']]){const c=cues.features.filter(x=>x.view===key&&x.role===role);raw[key]=c.length===1?Mask.expand({pixels:im[key],profile:p[key],paint:p.side.colour,cue:c[0],view:key}):{accepted:false,reason:'no single cue'};if(name.endsWith('-no-glass')||expected[name]?.[key]==='no single cue')A.equal(c.length,0,name+' '+key);else A.equal(c.length,1,name+' '+key);}
 raw.top=Top.derive({pixels:im.top,profile:p.top,paint:p.side.colour,side:{evidence:raw.side,profile:p.side},windows:[raw.side,raw.front,raw.rear]});
 const results=Object.entries(raw).map(([k,q])=>{const a=im[k],g=a.roleNames.indexOf('glass');const withheld=name.endsWith('-no-glass')?(k==='top'?'missing-confirmed-side-colour':'no single cue'):expected[name]?.[k];if(withheld){A.equal(q.accepted,false,name+' '+k);A.equal(q.reason,withheld,name+' '+k);A.equal(q.mask,undefined);if(name.endsWith('-no-glass'))A(!a.roleMap.some(v=>v===g),name+' truth');return {view:k,accepted:false,reason:q.reason};}A(q.accepted,name+' '+k+' '+q.reason);let match=0;for(let i=0;i<q.mask.length;i++)if(q.mask[i]&&a.roleMap[i]===g)match++;A.equal(match,q.count,name+' '+k+' false role pixels');A(q.count>100);return {view:k,accepted:true,pixels:q.count,incorrect:0};});
 const wrong=structuredClone(p.side);wrong.foregroundRuns.count++;A(!Features.inspect({...job,side:{pixels:im.side,profile:wrong}}).features.some(c=>c.view==='side'));
 console.log('DARK_WINDOW_CUE_GATE '+JSON.stringify({name,fallback,synthetic:true,results,semanticRecognitionCertified:false,physicalFitCertified:false}));
}

/* Authored geometry probes exercise owner projection, not a connected build. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Assets=require('./car-browser-native-assets'),Owner=require('./car-calibrated-glass-ownership');
(async()=>{
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'cad-native-bundles',n.split('/').at(-1))))),width=160,height=120,scale=.1,cam=(forward,right)=>({projection:'orthographic',forward,right,vertical:[0,0,1],centre:[0,0,.5],scale:50,distance:null}),evidence={accepted:true,width,height,count:width*height,mask:new Uint8Array(width*height).fill(1)},views=[{id:'left',camera:cam([0,-1,0],[1,0,0])},{id:'front',camera:cam([-1,0,0],[0,-1,0])},{id:'rear',camera:cam([1,0,0],[0,1,0])},{id:'top',camera:{...cam([0,0,1],[1,0,0]),vertical:[0,1,0],centre:[0,0,0]}}].map(s=>({...s,usedForBuild:true,width,height,evidence:s.id==='top'?null:evidence}));
 const bodyFirstCabin={plan:{regions:[{role:'windscreen',foot:[3,3],crest:[6,8],cabinWidth:{upperWidthStuds:8,lowerWidthStuds:8},dir:-1},{role:'rear-window',foot:[17,3],crest:[14,8],cabinWidth:{upperWidthStuds:8,lowerWidthStuds:8},dir:1}]}},base={dimensions:{lengthStuds:20,railWidthStuds:9},mount:{groundPlaneStuds:0},source:{frontEnd:'left'},target:{stations:Array.from({length:21},()=>({planWidth:8,top:6.5,bottom:1}))},bodyFirstCabin,upperBodywork:{plan:{windscreen:{halfWidthStuds:4}}}},p=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),side=p('side','3020',[8,4,-4],[0,1,0],[1,0,0]),front=p('front','3035',[3,3,0],[0,1,0],[0,0,-1]),rear=p('rear','3035',[17,3,-7],[0,1,0],[0,0,1]),roof=p('roof','3035',[6,6.5,-5],[0,0,1],[1,0,0]);
 const l={...base,placements:[side]},o=Owner.create(l,views,mesh,scale);
 A(o.orientation(side,'left'));A(!o.orientation(side,'front'));A(!o.orientation({...side,axis:[0,0,1]},'left'));A(!o.orientation({...side,part:'32316'},'left'));A.throws(()=>Owner.create(l,[...views,{...views[0],id:'right'}],mesh,scale));A(!o.orientation(side,'top'));A.throws(()=>Owner.create(l,views.map(s=>s.id==='top'?{...s,evidence}:s),mesh,scale),/Overhead glass/);
 const exposed=o.score(l,{onlyIds:new Set(['side'])});A.equal(exposed.accepted.length,0);A(exposed.partEvidence[0].matched>0);A(exposed.partEvidence[0].spill>0);
 // Two genuine native plates obscure the end-facing edges. They are never
 // candidates for an appearance label in this probe. The observed side
 // region can now support the upright native part.
 const topExposed={...l,placements:[side,front,rear]},t=o.score(topExposed,{prior:l,onlyIds:new Set(['side'])});A(!t.appearance.side&&t.partEvidence[0].views.top.spill>0,'Even a completely supported side cue cannot label an exposed overhead pixel');
 // A top colour mask may support a small visible edge only when the
 // SAME actual part has independent upright orientation and depth support.
 const tv=views.map(s=>s.id==='top'?{...s,evidence}:s),ot=Owner.create(l,tv,mesh,scale,{overheadColour:true}),supported=ot.score(topExposed,{onlyIds:new Set(['side'])});A.equal(supported.appearance.side,'glass');A(supported.views.find(x=>x.id==='top').match>0);A(!ot.orientation(roof,'top'));A(!ot.score({...l,placements:[roof]},{onlyIds:new Set(['roof'])}).appearance.roof);
 const screened={...l,placements:[side,front,rear,roof]},sparse=o.score(screened,{prior:l,onlyIds:new Set(['side'])}),full=o.score({...screened,placements:screened.placements.slice()},{onlyIds:new Set(['side'])});
 A.deepEqual(sparse.appearance,full.appearance);A.deepEqual(sparse.views,full.views);A.equal(full.appearance.side,'glass');A(full.views[0].match>0);A(full.views.every(r=>!r.spill&&!r.uncertain));A(o.compare(exposed,full).eligible);
 const far={...screened,placements:[{...side,position:[8,4,0]},front,rear,roof]},f=o.score(far,{onlyIds:new Set(['side'])});A(!f.appearance.side,'Interior piece cannot be labelled via silhouette overlap');A(!o.compare(full,f).eligible,'Previously matched pixels must not be lost');
 const bad={...screened,bodyFirstCabin:structuredClone(bodyFirstCabin)};bad.bodyFirstCabin.plan.regions[0].foot[0]++;A.throws(()=>o.score(bad),/registration/);
 A.throws(()=>Owner.create(l,views.map((s,i)=>i===0?{...s,evidence:{...evidence,count:evidence.count-1}}:s),mesh,scale),/inventory/);
 const mutated={...screened,placements:screened.placements.slice()};o.score(mutated);mutated.placements[0]={...mutated.placements[0],position:[8,4,0]};A.throws(()=>o.score(mutated),/placement array was changed/);
 console.log('PASS actual native window owners, exposed edges, exact seeded/full parity, physical depth, retained pixels, and fixed source inventory');
})().catch(e=>{console.error(e);process.exitCode=1});

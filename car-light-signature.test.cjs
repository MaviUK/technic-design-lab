const assert=require('node:assert/strict'),F=require('./car-feature-reference'),Fascia=require('./car-fascia');
const paint=[35,68,130],red=[230,25,28],white=[228,231,232],dark=[22,22,25];
function source(view,patches=[],base=paint){
 const width=160,height=128,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const hit=patches.find(p=>x>=2*p[0]&&x<2*(p[0]+p[2])&&y>=2*p[1]&&y<2*(p[1]+p[3]));data.set([...(hit?hit[4]:base),255],(y*width+x)*4);}
 return {pixels:{width,height,data},profile:{view,bounds:{left:0,top:0,width,height,bottom:height-1},top:Array(width).fill(0),bottom:Array(width).fill(height-1),rows:Array.from({length:height},()=>({min:0,max:width-1}))}};
}
const lamps=(patches,base=paint)=>F.inspect({rear:source('rear',patches,base),paint:base}).features.filter(f=>f.role==='rear-lamp');
const band=lamps([[8,34,64,3,red]]);
assert.equal(band.length,2);assert(band.every(f=>f.signature==='continuous-rear-light-bar'),JSON.stringify(band));
assert.equal(band[0].box.height,.047);assert.equal(band[0].box.left+band[0].box.width,.5);
const gap=lamps([[8,34,31,3,red],[41,34,31,3,red]]);
assert(gap.every(f=>f.signature!=='continuous-rear-light-bar'));
const separated=lamps([[6,34,12,3,red],[62,34,12,3,red]]);
assert.equal(separated.length,2);assert(separated.every(f=>f.signature==='thin-lamp-pair'));
const thick=lamps([[6,30,12,10,red],[62,30,12,10,red]]);
assert.equal(thick.length,2);assert(thick.every(f=>!f.signature));
assert.equal(lamps([],red).length,0,'uniform red paint is not a lamp');
assert.equal(lamps([[8,29,64,15,red]]).some(f=>f.signature==='continuous-rear-light-bar'),false,'a broad red field is not a thin light bar');
const whitePair=F.inspect({front:source('front',[[7,32,12,3,white],[61,32,12,3,white],[28,32,24,6,dark]]),paint}).features.filter(f=>f.role==='headlight');
assert.equal(whitePair.length,2);assert(whitePair.every(f=>f.signature==='thin-lamp-pair'));
const cue={features:[{role:'rear-lamp',view:'rear',pair:'image-left',signature:'continuous-rear-light-bar',box:{left:.1,top:.45,width:.4,height:.1}},{role:'rear-lamp',view:'rear',pair:'image-right',signature:'continuous-rear-light-bar',box:{left:.5,top:.45,width:.4,height:.1}}]};
const tile=(id,z,y=5)=>({id,part:'3069b',position:[16,y,z],axis:[0,1,0],along:[0,0,-1],colour_key:'unspecified'});
const review=(tiles,features=cue.features,occluders=[])=>Fascia.review({dimensions:{overallWidthStuds:20,heightStuds:10},mount:{groundPlaneStuds:0},source:{frontEnd:'left'},placements:[...tiles,...occluders],featureBodywork:{appearance:Object.fromEntries(tiles.map(p=>[p.id,'rear-lamp']))}},{features})[0];
const continuous=Array.from({length:8},(_,i)=>tile('t'+i,-6.5+2*i));
const full=review(continuous),fragmented=review(continuous.filter((_,i)=>i!==3&&i!==4)),shifted=review(continuous.map((p,i)=>i%2?tile(p.id,p.position[2],5.9):p));
assert.equal(full.lightBar.targetColumns,64);assert(full.lightBar.longestUninterruptedColumns>fragmented.lightBar.longestUninterruptedColumns);
assert(shifted.lightBar.longestUninterruptedColumns<full.lightBar.longestUninterruptedColumns,'staggered disconnected rows are not a continuous run');
const conceal={id:'conceal',part:'32525',position:[18,5,-2],axis:[0,1,0],along:[0,0,1],colour_key:'unspecified'};
assert(review(continuous,cue.features,[conceal]).lightBar.longestUninterruptedColumns<full.lightBar.longestUninterruptedColumns);
assert(!review(continuous,cue.features.map((f,i)=>i===0?{...f,signature:undefined}:f)).lightBar,'both valid half-band signatures required');
console.log('PASS rear continuous light-bar and thin paired source cues; full, fragmented, vertically staggered and occluded nominal rows:',full.lightBar,fragmented.lightBar,shifted.lightBar);
// Real nominal attachment search: a fixed crossbar, no fake or floating
// lamp geometry. The review must agree with the accepted search score.
const C=require('./connections'),coupon={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:20,heightStuds:10,lengthStuds:20,axlesStuds:[6,14]},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[6,2,9],[6,2,-9],[14,2,9],[14,2,-9]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},source:{frontEnd:'left'},target:{stations:Array.from({length:21},(_,x)=>({x,top:10,bottom:0,planWidth:20}))},placements:[{id:'rear-support',part:'32525',position:[16,6.5,-5],axis:[0,1,0],along:[0,0,1],colour_key:'unspecified'}]};
const supportedCue={features:cue.features.map(f=>({...f,box:{...f.box,left:f.pair==='image-left'?.2:.5,width:.3,top:.2,height:.1}}))};
const supported=Fascia.refine(coupon,supportedCue);
assert(C.validateAssembly(supported.placements).ok);
const result=supported.fascia.roles[0];assert(result.after.lightBar.longestUninterruptedColumns>result.before.lightBar.longestUninterruptedColumns,JSON.stringify(supported.fascia));
assert.equal(result.after.lightBar.longestUninterruptedColumns,40);assert.equal(result.after.lightBar.uninterruptedPercent,83.33);assert(supported.fascia.groups.some(g=>g.mode==='continuous-pinned-lamp-course'));assert(result.after.boxHits.every(n=>n>0));
for(const p of supported.placements.filter(p=>p.id.includes('-bar-'))){const mates=supported.validation.mates;if(p.part==='2780')assert.equal(mates.filter(m=>m.type==='pin-joint'&&m.shaft===p.id).length,2);else if(p.part==='32000')assert.equal(mates.filter(m=>m.type==='pin-joint'&&m.host===p.id).length,2);else assert.equal(mates.filter(m=>m.type==='stud-clutch'&&m.host===p.id).length,2);}
assert.equal(Fascia.refine(coupon,supportedCue,{maxParts:coupon.placements.length}).fascia.addedParts,0);assert.deepEqual(Fascia.review(supported,supportedCue),[{role:'rear-lamp',...result.after}]);
console.log('PASS supported search on actual nominal crossbar',result.after.lightBar,supported.fascia.groups.map(g=>g.mode));

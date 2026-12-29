'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),H=require('./car-access-sha256'),E=require('./car-broad-shell-evidence'),D=require('./car-direct-broad-shell'),N=require('./car-nine-view-evaluation'),G=require('./car-fixed-source-gap-study'),V=require('./car-fixed-view-visuals'),Core=require('./car-photo-model');
const raw=(id,part,position)=>({id,part,position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}),lower=raw('lower','3036',[0,4.6,-2.5]),left=raw('rail-left','3666',[1,5,-1.5]),right=raw('rail-right','3666',[1,5,1.5]),parent={placements:[lower,left,right],dimensions:{lengthStuds:12},mount:{groundPlaneStuds:0,staticArchReservations:[]}},plate=raw('broad','3036',[0,5.4,-2.5]),v=C.validateAssembly([...parent.placements,plate]),roots=v.mates.filter(x=>x.type==='stud-clutch'&&x.host==='broad').map(({type,shaft,host,stud})=>({type,shaft,host,stud})),o={added:[plate],roots,skins:['broad'],carrierIds:[],supportHosts:[2],pinCount:0},q=D.merge(parent,o),summary={starting:3,ending:4,parentHash:H.hash(JSON.stringify(parent.placements)),accepted:[{pass:0,route:'direct',parts:4,added:1,part:'3036',contacts:12,pinCount:0,occupiedGain:1,deepRecovered:10,rootMates:12,sourceClash:{eligible:true,physicalFitCertified:false,nonMatingPositiveSurfaceIntersections:[]}}]};
A.equal(roots.length,12);A(q&&E.geometry(parent,q,summary));A(B.verifyRoundTrip(q.placements).unchanged);
const bad=(edit,reason)=>{const a=structuredClone(q),b=structuredClone(summary);edit(a,b);A.throws(()=>E.geometry(parent,a,b),reason);};
bad(a=>{a.placements[0].position[0]++;},/parent identity/);
bad(a=>{a.mount.groundPlaneStuds++;},/parent data/);
bad(a=>{a.exteriorSkin.groups[0].roots[0].stud='invented';},/actual mate/);
bad((a,b)=>{a.exteriorSkin.groups[0].roots=a.exteriorSkin.groups[0].roots.filter(r=>r.shaft==='rail-left');b.accepted[0].rootMates=a.exteriorSkin.groups[0].roots.length;b.accepted[0].contacts=b.accepted[0].rootMates;},/support edges|corner/);
bad((a,b)=>{b.accepted[0].sourceClash.nonMatingPositiveSurfaceIntersections=[{}];},/source screening/);
bad(a=>{a.exteriorSkin.appearance.lower='glass';},/appearance/);
bad(a=>{a.researchDirectBroadShell.groups=[];},/route history/);
console.log('BROAD_GEOMETRY_EVIDENCE_UNIT after twelve checked real contacts and six independent identity/root/metadata tamper cases');
// The following arithmetic fixture is NOT a CAD design: independent
// synthetic fixed masks exercise exact source evidence integrity only.
const {WIDTH:W,HEIGHT:Ht}=N,size=W*Ht,target={schema:'technic-vehicle-target-v1',dimensions:{lengthStuds:30,widthStuds:12,heightStuds:10},frontEnd:'left'};
function image(w,h,hit){const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(hit(x,y)?[20,30,50,255]:[250,250,250,255],(y*w+x)*4);return {width:w,height:h,data};}
const attach=(im,view)=>Core.foregroundRuns.attach(Core.analyse(im,{view,includeMask:true})),p=attach(image(180,100,(x,y)=>x>=15&&x<165&&y>=25&&y<75),'side'),e=attach(image(100,100,(x,y)=>x>=20&&x<80&&y>=25&&y<75),'front'),t=attach(image(180,100,(x,y)=>x>=15&&x<165&&y>=20&&y<80),'top');
const source={side:{profile:p,basis:'uploaded-photo'},front:{profile:e,basis:'uploaded-photo'},oppositeEnd:{profile:e,basis:'uploaded-photo',role:'rear'},top:{profile:t,basis:'uploaded-photo'},uploadedEndRole:'front',frontDirection:'left',topReversed:false},job={target,source},prep=N.prepare(target,source);A.equal(prep.foregroundRegistered.filter(Boolean).length,4);
const after=prep.frames.map((f,i)=>({mask:Uint8Array.from(prep.foregroundRegistered[i]?.mask??new Uint8Array(size)),clipped:false})),before=after.map((r,i)=>({mask:Uint8Array.from(r.mask,(v,j)=>v&&((j%W)%5!==0)?1:0),clipped:false}));
const encode=a=>Buffer.from(a).toString('base64'),reference={schema:'technic-cad-reference-pack-v1',dimensions:prep.target.dimensions,frontEnd:prep.target.frontEnd,views:prep.frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:prep.refs[i]?.basis||null,mask:prep.registered[i]&&!prep.registered[i].clipped?encode(prep.registered[i].mask):null}))};
const score=(m,k)=>({views:prep.frames.flatMap((f,i)=>{if(f.pose.oblique||!prep[k][i])return [];const a=prep[k][i].mask,b=m[i].mask,t=a.reduce((n,v)=>n+v,0),n=b.reduce((n,v)=>n+v,0),o=a.reduce((n,v,j)=>n+(v&&b[j]?1:0),0);return [{id:f.pose.id,basis:'uploaded-photo',advisory:false,referencePixels:t,modelPixels:n,overlapPixels:o,iouPercent:Math.round(10000*(100*o/(t+n-o)))/10000}];}),scope:'synthetic fixed mask arithmetic, not rendered CAD',physicalFitCertified:false});
const a=score(before,'registered'),b=score(after,'registered');a.foreground=score(before,'foregroundRegistered');b.foreground=score(after,'foregroundRegistered');const proof=N.compareSourceScores(a,b);A(proof.foreground.eligible&&proof.foreground.views.every(v=>v.after>v.before));
const specs=prep.frames.flatMap((f,i)=>f.pose.oblique||!prep.foregroundRegistered[i]?[]:[{frame:JSON.parse(JSON.stringify(f)),id:f.pose.id,mask:Uint8Array.from(prep.foregroundRegistered[i].mask),i}]),rows=specs.map(s=>{const d=G._distance(s.mask),u={id:s.id,...G._metrics(s.mask,before[s.i].mask,d)},v={id:s.id,...G._metrics(s.mask,after[s.i].mask,d)};return {id:s.id,before:u,after:v,eligible:v.missed<=u.missed&&v.deep<=u.deep&&v.weighted<=u.weighted&&v.largest<=u.largest};}),gap={eligible:rows.every(r=>r.eligible),deepRecovered:rows.reduce((n,r)=>n+r.before.deep-r.after.deep,0),weightedRecovered:rows.reduce((n,r)=>n+r.before.weighted-r.after.weighted,0),rows,fixedHash:H.hash(JSON.stringify(specs.map(s=>[s.id,s.frame,Array.from(s.mask)])))};
const r={parentSourceViews:V.packViews(prep.frames,before),instructionEvidence:{reference,visuals:V.pack(prep.frames,after,after)},summary:{source:proof,gap,depth:{eligible:true,gain:0,clipped:false,physicalFitCertified:false,views:specs.map(s=>({id:s.id,change:0,samples:1,gain:0}))},glass:{eligible:true,physicalFitCertified:false,views:specs.map(s=>({id:s.id,protected:0,lost:0}))},role:{eligible:true,physicalFitCertified:false,cues:[]}}};A(E._verifySource(job,r));
const tamper=(edit,reason)=>{const q=structuredClone(r);edit(q);A.throws(()=>E._verifySource(job,q),reason);};
tamper(q=>q.summary.source.foreground.views[0].after-=1,/mask arithmetic/);
tamper(q=>q.summary.gap.deepRecovered++,/openings/);
tamper(q=>q.summary.glass.views[0].lost++,/window claim/);
tamper(q=>q.parentSourceViews[0].id='counterfeit',/reordered/);
tamper(q=>q.instructionEvidence.reference.views[0].scale++,/reference changed/);
tamper(q=>q.summary.depth.views[0].gain=.2,/depth guard/);
console.log('BROAD_SOURCE_ARITHMETIC_UNIT retained four actual foreground masks; rejected changed source scores, gap, depth, view and reference proofs. Synthetic math fixture only.');

// Insert-specific proof arithmetic only; real pixel-owner evidence is tested
// independently by the actual original estate window + shell browser gate.
const windowJob={...job,parent:{researchWindowInsert:{skinIds:['opaque-skin']}}},wr=structuredClone(r);wr.summary.glass.insertIds=['opaque-skin'];wr.summary.glass.views.forEach((v,i)=>Object.assign(v,{protected:i===0?2:0,insertProtected:i===0?2:0,insertLost:0}));A(E._verifySource(windowJob,wr));
for(const edit of [q=>q.summary.glass.insertIds.pop(),q=>q.summary.glass.views.forEach(v=>v.insertProtected=0),q=>q.summary.glass.views[0].insertProtected=3,q=>q.summary.glass.views[0].insertLost=1]){const q=structuredClone(wr);edit(q);A.throws(()=>E._verifySource(windowJob,q),/insert visibility/);}
A.throws(()=>E._verifySource(job,wr),/unexpected observed insert evidence/);
console.log('BROAD_WINDOW_INSERT_PROOF_ARITHMETIC_UNIT exact parent insert identity, nonzero visible subset and zero loss; no physical fit claim.');

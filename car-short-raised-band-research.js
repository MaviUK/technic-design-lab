/* Research-only narrow raised contour support from actual labelled photo evidence.
 * A short raised crest is not proof of a roofless car or transparent glass. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),U=require('./car-scale-upper'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),Observed=require('./car-observed-window-intake');
const flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,independentCADAccepted:false,transparentGlassVerified:false,topologyCertified:false},round=n=>Math.round(n*1e6)/1e6,key=x=>JSON.stringify(x),median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],beam={5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'};
const raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'});
function plan(layout,source,observations){
 const reject=reason=>({eligible:false,reason,...flags});let obs;try{obs=Observed.verify(source,observations);}catch(e){return reject('Unverified actual colour-region evidence: '+e.message);}
 if(layout.mount?.status!=='nominal-mounted'||!['left','right'].includes(source.frontDirection)||layout.source.frontEnd!==source.frontDirection)return reject('No fixed mounted source direction.');
 const v=Object.fromEntries(obs.map(x=>[x.view,x]));if(!v.side.accepted||!v.front.accepted||!v.top.accepted||v.rear.accepted)return reject('The narrow crest requires distinct side/front/top observations without a corroborated rear-window colour region.');
 const basePlan=U.regions(layout),s=layout.target.stations,L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds;
 if(basePlan.distinctCabin)return reject('A distinct broad raised cabin already exists.');
 if(!Array.isArray(s)||s.length!==L+1||!Number.isFinite(g))return reject('Invalid sampled side profile.');
 const d=layout.dimensions,peak=basePlan.reference.centralPeakStuds,deck=Math.max(basePlan.reference.leftDeckTopStuds,basePlan.reference.rightDeckTopStuds),rise=peak-deck;
 if(rise<Math.max(2.5,d.heightStuds*.16))return reject('No substantial isolated raised crest.');
 const crest=s.filter(t=>t.x>=L*.25&&t.x<=L*.75).sort((a,b)=>b.top-a.top||Math.abs(a.x-L/2)-Math.abs(b.x-L/2)||a.x-b.x)[0],threshold=deck+Math.max(1,rise*.55);let a=crest.x,b=crest.x;
 while(a>1&&s[a-1].top>=threshold)a--;while(b<L-1&&s[b+1].top>=threshold)b++;
 if(b-a+1<2||b-a+1>5)return reject('The independently sampled high band is not short.');
 const dir=source.frontDirection==='left'?1:-1,mid=(a+b)/2;if(dir===1?mid>=L*.5:mid<=L*.5)return reject('The short crest is not in the front half.');
 const q=v.side,bb=q.bounds;let left=1,right=0;for(let i=0;i<q.mask.length;i++)if(q.mask[i]){const u=((i%q.width)+.5-bb.left)/bb.width;left=Math.min(left,u);right=Math.max(right,u);}
 const lo=(a-.5)/L,hi=(b+.5)/L,overlap=Math.max(0,Math.min(hi,right)-Math.max(lo,left));
 if(right-left>.14||overlap<.5*Math.min(hi-lo,right-left))return reject('The narrow observed side region is not aligned with the raised contour.');
 const behind=[];for(let x=(dir===1?b:a)+dir;behind.length<Math.max(3,Math.round(L*.12))&&x>0&&x<L;x+=dir)behind.push(s[x].top);
 if(behind.length<3||median(behind)>crest.top-2.5)return reject('No lower contour immediately behind the crest.');
 return {eligible:true,start:a,end:b,peakStation:crest.x,peakTop:crest.top,threshold:round(threshold),rise:round(rise),sideRegion:[round(left),round(right)],lowerBehind:round(median(behind)),frontDirection:source.frontDirection,scope:'Short raised side contour corroborated by actual colour regions; this is not roof, cockpit, material, camera or identity recognition.',...flags};
}
function candidates(layout,source,observations,sourceEvaluator,{maxTrials=48}={}){
 const target=plan(layout,source,observations),reject=reason=>({target,candidates:[],diagnostics:[],reason,...flags});if(!target.eligible)return reject(target.reason);
 if(!sourceEvaluator||typeof sourceEvaluator.compare!=='function')return reject('A fixed four-view evaluator is required.');
 const d=layout.dimensions,railY=d.railYStuds,half=(d.railWidthStuds-1)/2,g=layout.mount.groundPlaneStuds,old=C.validateAssembly(layout.placements);
 if(!old.ok||old.components.length!==1||!beam[d.railWidthStuds]||!Number.isInteger(railY))return reject('Missing independently valid rail-bore structure.');
 if(!Number.isInteger(maxTrials)||maxTrials<1||maxTrials>96)throw Error('Invalid bounded short crest budget.');
 const occ=new Set(old.mates.map(m=>m.host+':'+m.port)),free=layout.placements.filter(p=>p.id.startsWith('wheelbase-rail-')).flatMap(p=>C.place(p).ports).filter(q=>q.type==='round'&&q.center[1]===railY&&Math.abs(q.center[2])===half&&Math.abs(q.axis[1])===1&&!occ.has(q.id)),baseReview=Shape.review(layout),rows=[],accepted=[],maxY=Math.floor(target.peakTop+g-1),minY=Math.max(railY+5,maxY-4);
 let trials=0;
 for(let x=target.start-1;x<=target.end-1;x++)for(let y=minY;y<=maxY;y++)for(const [shaftPart,len] of [['3708',12],['50451',16]]){
   if(trials>=maxTrials)continue;const lower=y+1-len,upper=y+1,gap=railY-.5-(lower+.5);
   if(lower<g+.5||gap<0||!Number.isInteger(gap)||![x,x+1].every(xx=>[-half,half].every(z=>free.some(q=>q.center[0]===xx&&q.center[2]===z))))continue;
   trials++;const tag='short-crest-'+x+'-'+y+'-'+len,added=[],shafts=[];
   for(const sign of [-1,1]){const z=sign*half;for(const xx of [x,x+1]){
     const shaft=tag+'-axle-'+sign+'-'+xx;shafts.push(shaft);added.push(raw(shaft,shaftPart,[xx,(lower+upper)/2,z]),raw(tag+'-lower-'+sign+'-'+xx,'4265c',[xx,lower+.25,z]));
     for(let b=lower+.5;b<railY-.5-1e-6;b+=1)added.push(raw(tag+'-spacer-'+sign+'-'+xx+'-'+b,'3713',[xx,b+.5,z]));
     added.push(raw(tag+'-upper-'+sign+'-'+xx,'4265c',[xx,upper-.25,z]));
    }
    for(let h=railY+1;h<y;h++)added.push(raw(tag+'-column-'+sign+'-'+h,'43857',[x,h,z]));
   }
   for(const xx of [x,x+1])added.push(raw(tag+'-header-'+xx,beam[d.railWidthStuds],[xx,y,-half],Y,Z));
   const row={x,y,len,parts:added.length},placements=layout.placements.concat(added);if(placements.length>C.MAX){rows.push({...row,reason:'Part budget'});continue;}
   const v=C.validateAssembly(placements),screen=Mount.screenCladding(layout,added);if(!v.ok||!screen.ok){rows.push({...row,reason:'Nominal contact or wheel reservation',issues:v.issues.slice(0,5),reservations:screen.conflicts});continue;}
   const mates=new Set(v.mates.map(key));if(!old.mates.every(m=>mates.has(key(m)))||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged){rows.push({...row,reason:'Retained contact or native mapping changed'});continue;}
   const proof=shafts.map(id=>{const m=v.mates.filter(q=>q.shaft===id),fixed=m.filter(q=>q.host.startsWith('wheelbase-rail-')&&q.type==='free-rotation'),column=m.filter(q=>q.host.includes('-column-')&&q.type==='free-rotation'),header=m.filter(q=>q.host.includes('-header-')&&q.type==='free-rotation'),keyed=m.filter(q=>q.type==='keyed');
     return {id,rail:fixed.length,column:column.length,header:header.length,keyed:keyed.length,mates:m};});
   if(!proof.every(q=>q.rail===1&&q.column===y-railY-1&&q.header===1&&q.keyed===gap+2)){rows.push({...row,reason:'Incomplete exact vertical shaft interfaces'});continue;}
   const candidate={...layout,placements,validation:v,researchShortRaisedBand:{target,tag,partIds:added.map(p=>p.id),shaftProof:proof,physicalFitCertified:false},physicalFitCertified:false,buildabilityPromoted:false},metric=Shape.review(candidate),sourceGate=sourceEvaluator.compare(layout,candidate);
   const gain=sourceGate.views?.reduce((n,v)=>n+(v.after-v.before),0)/4;
   if(!sourceGate.eligible||sourceGate.guardedViews!==4||!Number.isFinite(gain)||gain<=0||metric.meanOverlapPercent<baseReview.meanOverlapPercent||!(metric.roof?.heightGapStuds<baseReview.roof?.heightGapStuds)){rows.push({...row,reason:'Fixed four-view or raised-contour comparison did not improve',sourceGate});continue;}
   accepted.push({candidate,added,sourceGate,shape:{before:baseReview.meanOverlapPercent,after:metric.meanOverlapPercent,crestGapBefore:baseReview.roof.heightGapStuds,crestGapAfter:metric.roof.heightGapStuds},gain,config:row,proof});rows.push({...row,eligible:true,gain,crestGap:metric.roof.heightGapStuds});
 }
 accepted.sort((a,b)=>b.gain-a.gain||a.shape.crestGapAfter-b.shape.crestGapAfter||a.added.length-b.added.length||a.config.x-b.config.x);
 return {target,candidates:accepted,diagnostics:rows,trials,scope:'Nominal fixed four-view, retained exact mates and native mapping search only. Independent mesh and sequence gates are required.',...flags};
}
module.exports={plan,candidates};

/* Independently annotated source-to-source vertical projections.
 * Never fit a camera to the competing LEGO model or change its fixed scores. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const dir=process.argv[2],round=x=>Math.round(x*100)/100,flags={releaseEligible:false,calibrated:false,changesFixedFrames:false,physicalFitCertified:false,approximateManualCorrespondences:true};
function fit(rows,pitch){
 const n=pitch?3:2,M=Array.from({length:n},()=>Array(n+1).fill(0));
 for(const r of rows){const f=pitch?[r.side[1]/100,(r.side[0]-450)/100,1]:[r.side[1]/100,1];for(let i=0;i<n;i++){for(let j=0;j<n;j++)M[i][j]+=f[i]*f[j];M[i][n]+=f[i]*r.end[1];}}
 for(let i=0;i<n;i++){let j=i;for(let k=i+1;k<n;k++)if(Math.abs(M[k][i])>Math.abs(M[j][i]))j=k;[M[i],M[j]]=[M[j],M[i]];const d=M[i][i];if(Math.abs(d)<1e-8)return null;
  for(let k=i;k<=n;k++)M[i][k]/=d;for(let j=0;j<n;j++)if(j!==i){let v=M[j][i];for(let k=i;k<=n;k++)M[j][k]-=v*M[i][k];}}
 return M.map(r=>r[n]);
}
function predict(c,r,pitch){return pitch?c[0]*r.side[1]/100+c[1]*(r.side[0]-450)/100+c[2]:c[0]*r.side[1]/100+c[1];}
function analyze(rows,view,width){
 const trials={};for(const pitch of [false,true]){
  const c=fit(rows,pitch),loo=rows.map((r,i)=>{let q=fit(rows.filter((_,j)=>i!==j),pitch);return q?{name:r.name,error:predict(q,r,pitch)-r.end[1],angle:pitch?Math.atan(q[1]/q[0])*180/Math.PI:null,positiveScale:q[0]>0}:null;});
  if(!c||loo.some(x=>!x)){trials[pitch?'pitched':'flat']={withheld:'singular or insufficient data'};continue;}
  trials[pitch?'pitched':'flat']={meanAbsoluteHeldOutError:round(loo.reduce((n,r)=>n+Math.abs(r.error),0)/loo.length),angle:pitch?round(Math.atan(c[1]/c[0])*180/Math.PI):null,loo:loo.map(r=>({...r,error:round(r.error),angle:r.angle===null?null:round(r.angle)})),positiveScale:c[0]>0};
 }
 const span=(Math.max(...rows.map(r=>r.side[0]))-Math.min(...rows.map(r=>r.side[0])))/width,f=trials.flat,t=trials.pitched,angles=t.loo?.map(r=>r.angle)??[],ranges=angles.length?round(Math.max(...angles)-Math.min(...angles)):null,signOK=angles.length&&angles.every(a=>view==='front'?a>=0:a<=0),gain=f.meanAbsoluteHeldOutError-t.meanAbsoluteHeldOutError,eligible=rows.length>=6&&span>=.25&&!!t.positiveScale&&t.loo.every(x=>x.positiveScale)&&signOK&&ranges<=5&&gain>=8&&gain>=.2*f.meanAbsoluteHeldOutError;
 return {view,points:rows.length,longitudinalSpanPercent:round(span*100),trials,pitchRangeDegrees:ranges,eligible:!!eligible};
}
const make=(name,side,end)=>({name,side,end});
const synth=[[70,83],[142,240],[246,100],[311,200],[445,73],[554,271],[701,151],[804,237]];
for(const [view,angle] of [['front',15],['rear',-20],['front',0]]){
 const rows=synth.map(([x,y],i)=>make('control '+i,[x,y],[0,2*y+2*Math.tan(angle*Math.PI/180)*(x-450)+100])),r=analyze(rows,view,900);
 A.equal(r.eligible,angle!==0);A.equal(r.trials.pitched.angle,angle);A.equal(r.trials.pitched.meanAbsoluteHeldOutError,0);
}
const a=JSON.parse(fs.readFileSync(P.join(dir,'real-role-annotations.json'))),identity={};
for(const v of a.views){const sha=crypto.createHash('sha256').update(fs.readFileSync(P.join(dir,v.view+'.rgba'))).digest('hex');A.equal(sha,v.sourceSha256);identity[v.view]=sha;}
const marks={front:[
 make('approximate roof leading edge',[493,70],[515,96]),make('approximate windscreen side base',[614,132],[541,188]),make('approximate mirror outer',[586,134],[574,160]),make('approximate outer headlight upper',[805,181],[651,302]),make('approximate outer headlight lower',[814,200],[650,350]),make('approximate lower bumper outer',[805,270],[632,489])],
 rear:[make('approximate spoiler corner',[99,80],[566,104]),make('approximate upper lamp tip',[92,89],[587,128]),make('approximate outer lamp shoulder',[55,154],[651,248]),make('approximate lower lamp outer',[77,178],[657,305]),make('approximate lower bumper corner',[66,269],[635,485])]};
for(const [view,rows] of Object.entries(marks))for(const r of rows)for(const [source,xy] of [['side',r.side],[view,r.end]]){const size=a.views.find(x=>x.view===source).size;A(xy.every((x,i)=>Number.isInteger(x)&&x>=0&&x<size[i]));}
const real=Object.entries(marks).map(([view,rows])=>({...analyze(rows,view,a.views.find(v=>v.view==='side').size[0]),annotations:rows}));A(real.every(r=>!r.eligible),'A positive diagnostic must be independently manually reviewed before camera-frame changes');
const result={schema:'technic-real-end-camera-landmark-study-v1',identity,real,syntheticExactControls:3,conclusion:'Neither approximate landmark series supports a reliable orthographic pitch correction on held-out correspondences. No fitted camera was used for source scoring. Perspective or uncertain corresponding landmarks remain possible.',...flags};
fs.writeFileSync(P.join(dir,'real-end-camera-landmark-study.json'),JSON.stringify(result));console.log('END_CAMERA_LANDMARK '+JSON.stringify(result));

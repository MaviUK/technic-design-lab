'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),Core=require('../car-photo-model'),G=require('../car-guided-foreground'),F=require('./original-four-view-fixtures');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),count=m=>m.reduce((n,v)=>n+v,0);
function image(name,style,mult=1){
 const clean=F.create(name).sidePixels,truth=Core.analyse(clean,{includeMask:true}),w=clean.width*mult,h=clean.height*mult,data=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const xx=Math.floor(x/mult),yy=Math.floor(y/mult),i=y*w+x,j=yy*clean.width+xx;
  const background=style===0?[[220,187,147,255],[132,178,96,255],[238,215,182,255],[167,142,92,255]]:[[175,87,65,255],[202,156,91,255],[90,165,125,255],[226,183,94,255]],k=(Math.floor(xx/17)+Math.floor(yy/11)*3)%4;
  mask[i]=truth.foregroundMask[j];data.set(mask[i]?clean.data.subarray(j*4,j*4+4):background[k],i*4);
 }
 const foreground=[[75,110],[250,110],[80,83],[235,85],[126,52],[134,59]].filter(([x,y])=>truth.foregroundMask[y*clean.width+x]).map(([x,y])=>[x*mult,y*mult]);
 A(foreground.length>=3);
 const b=truth.bounds,guide={box:[(b.left-3)*mult,(b.top-3)*mult,(b.right+3)*mult,(b.bottom+3)*mult],foreground,background:[[5,5],[310,10],[5,140],[310,140],[160,130]].filter(([x,y])=>!truth.foregroundMask[y*clean.width+x]).map(([x,y])=>[x*mult,y*mult])};
 return {pixels:{width:w,height:h,data},mask,guide};
}
const rows=[];
for(const name of ['hatchback','pickup','van'])for(const [style,mult] of [[0,1],[1,1],[0,2]]){
 const f=image(name,style,mult),digest=sha(f.pixels.data);let refused=false;try{Core.analyse(f.pixels,{includeMask:true});}catch(e){refused=true;}
 const p=G.propose(f.pixels,f.guide);A.equal(p.status,'proposed-not-reviewed');A.equal(p.semanticSegmentationCertified,false);A.equal(sha(f.pixels.data),digest);
 A.throws(()=>G.accept(f.pixels,p),/Explicit review/);
 const a=G.accept(f.pixels,p,{confirmed:true});A.equal(a.independentCamera,false);A.equal(a.physicalFitCertified,false);A.equal(a.sourceBasis,'derived-guided-mask-of-upload-not-independent-photo');
 let overlap=0,union=0,retained=0,exact=0;for(let i=0;i<f.mask.length;i++){const on=a.pixels.data[i*4+3]===255;union+=f.mask[i]||on?1:0;overlap+=f.mask[i]&&on?1:0;if(on){retained++;for(let j=0;j<3;j++)A.equal(a.pixels.data[i*4+j],f.pixels.data[i*4+j]);exact++;}}
 const iou=overlap/union;A(iou>=(mult===1?.975:.95),name+' guided foreground quality '+iou);
 A.equal(retained,exact);A.equal(retained,a.profile.foregroundRuns.count);A.equal(sha(f.pixels.data),digest);
 const damaged=JSON.parse(JSON.stringify(p));damaged.candidateMask.count++;A.throws(()=>G.accept(f.pixels,damaged,{confirmed:true}),/Explicit review/);
 const changed={...f.pixels,data:new Uint8ClampedArray(f.pixels.data)};changed.data[0]^=1;A.throws(()=>G.accept(changed,p,{confirmed:true}),/source image/);
 rows.push({name,style,mult,plainExtractorWithheld:refused,sourceMaskIoU:Math.round(iou*10000)/10000,graph:p.graph,graphSize:p.graphSize,retained,reviewRequired:true});
 console.log('GUIDED_FOREGROUND_CASE '+JSON.stringify(rows.at(-1)));
}
const f=image('hatchback',0),broken=Uint8Array.from(f.mask);broken[1*f.pixels.width+1]=1;A.throws(()=>G.assess(f.pixels,broken),/disconnected|clipped/);
const marks={...f.guide,background:[f.guide.foreground[0],...f.guide.background]};A.throws(()=>G.propose(f.pixels,marks),/overlap/);
const badBox={...f.guide,box:[0,0,319,149]};A.throws(()=>G.propose(f.pixels,badBox),/margins/);
const out={schema:'technic-guided-foreground-synthetic-research-v1',rows,minimumIoU:Math.min(...rows.map(r=>r.sourceMaskIoU)),originalPixelsRetained:true,realPhotosTested:false,semanticSegmentationCertified:false,physicalFitCertified:false};
console.log('GUIDED_FOREGROUND_RESEARCH '+JSON.stringify(out));if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],JSON.stringify(out,null,2));

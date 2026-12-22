/* Original photo-to-brick concept: local, side-view silhouette only. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicCarPhoto=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C){
 'use strict';
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),median=a=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)];},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),round=n=>Math.round(n*100)/100;
 const scope='Original compact side-profile concept. The photograph does not establish depth, unseen surfaces, actual dimensions, panel geometry, colour availability, steering, suspension, drive, axle retention or real buildability.';
 function analyse(image,{tolerance=55}={}){
   const {width:w,height:h,data:d}=image||{};
   if(!Number.isInteger(w)||!Number.isInteger(h)||w<40||h<30||w>900||h>900||!d||d.length!==w*h*4)throw Error('Use a valid image with at least 40 × 30 pixels.');
   if(!Number.isFinite(tolerance)||tolerance<20||tolerance>120)throw Error('Background sensitivity must be 20–120.');
   const pix=i=>[d[i*4],d[i*4+1],d[i*4+2]],border=[];
   for(let x=0;x<w;x+=Math.max(1,Math.floor(w/150)))border.push(x,(h-1)*w+x);
   for(let y=1;y<h-1;y+=Math.max(1,Math.floor(h/150)))border.push(y*w,y*w+w-1);
   const transparent=border.filter(i=>d[i*4+3]<32).length/border.length>.8;
   const bg=[0,1,2].map(c=>median(border.map(i=>d[i*4+c])));
   if(!transparent&&border.filter(i=>d[i*4+3]>=32&&dist(pix(i),bg)<tolerance).length/border.length<.85)throw Error('The background is too varied. Use a cropped side-on car on a plain background or a transparent cutout.');
   const mask=new Uint8Array(w*h);
   for(let i=0;i<mask.length;i++)if(d[i*4+3]>=32&&(transparent||dist(pix(i),bg)>=tolerance))mask[i]=1;
   // Largest 4-connected foreground object. Do not mistake a cluttered or clipped scene for a confident car.
   const queue=new Int32Array(w*h);let best=[],foreground=0;
   for(let i=0;i<mask.length;i++)if(mask[i]===1){
     let start=0,end=1;queue[0]=i;mask[i]=2;
     while(start<end){
       const j=queue[start++],x=j%w,y=Math.floor(j/w);
       for(const n of [x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1])if(n>=0&&mask[n]===1){mask[n]=2;queue[end++]=n;}
     }
     foreground+=end;if(end>best.length)best=Array.from(queue.subarray(0,end));
   }
   if(best.length<w*h*.025||best.length> w*h*.85||best.length<foreground*.72)throw Error('A single clear foreground silhouette could not be isolated. Try a plain-background side view.');
   let l=w,r=0,t=h,b=0;const upper=Array(w).fill(h),lower=Array(w).fill(-1);
   for(const i of best){const x=i%w,y=Math.floor(i/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);upper[x]=Math.min(upper[x],y);lower[x]=Math.max(lower[x],y);}
   const bw=r-l+1,bh=b-t+1;
   if(l<1||r>w-2||t<1||b>h-2||bw/bh<1.6||bw/bh>6||bw<32)throw Error('The silhouette is clipped or has unsuitable side-view proportions. Leave a margin around the whole car.');
   const top=upper.slice(l,r+1),bottom=lower.slice(l,r+1),deep=Math.max(2,bh*.12),runs=[];
   let start=-1;
   for(let j=0;j<=bw;j++){
     if(j<bw&&bottom[j]>=b-deep){if(start<0)start=j;}
     else if(start>=0){if(j-start>=bw*.035)runs.push({start,end:j-1,width:j-start});start=-1;}
   }
   const choices=runs.filter(z=>z.width<bw*.33).sort((a,b)=>b.width-a.width);
   let wheels=null;
   if(choices.length>=2){
     const [a,c]=choices.slice(0,2).sort((a,b)=>a.start-b.start),ax=(a.start+a.end)/2,cx=(c.start+c.end)/2;
     const radius=z=>(z.width*z.width/4+deep*deep)/(2*deep),rad=(radius(a)+radius(c))/2;
     if(cx-ax>bw*.37&&cx-ax<bw*.88&&ax>bw*.04&&cx<bw*.96&&rad>=bw*.045&&rad<=bw*.18&&Math.max(a.width,c.width)/Math.min(a.width,c.width)<1.8)
       wheels={leftX:round(l+ax),rightX:round(l+cx),diameter:round(rad*2),method:'bottom-contour estimate'};
   }
   // Approximate body swatch from foreground pixels above the lower tyre band.
   const bins=new Map();for(const i of best){const y=Math.floor(i/w);if(y>b-bh*.32||y<t+bh*.06)continue;const c=pix(i),k=c.map(x=>Math.floor(x/32)).join(',');let v=bins.get(k)||{n:0,s:[0,0,0]};v.n++;v.s=v.s.map((x,j)=>x+c[j]);bins.set(k,v);}
   const ranked=[...bins.values()].sort((a,b)=>b.n-a.n),colour=ranked.length?ranked[0].s.map(x=>Math.round(x/ranked[0].n)):[150,150,150];
   return {schema:'technic-car-side-photo-v1',imageSize:[w,h],bounds:{left:l,right:r,top:t,bottom:b,width:bw,height:bh},top,bottom,colour,wheels,scope};
 }
 const validWheels=(p,w)=>{
   if(!w||![w.leftX,w.rightX,w.diameter].every(Number.isFinite))throw Error('Mark both visible wheel centres and set their estimated diameter.');
   const b=p.bounds,span=w.rightX-w.leftX;
   if(w.leftX<b.left||w.rightX>b.right||span<b.width*.35||span>b.width*.92||w.diameter<b.width*.085||w.diameter>b.width*.36||w.leftX-w.diameter/2<b.left-3||w.rightX+w.diameter/2>b.right+3)throw Error('Wheel centres or diameter are inconsistent with the extracted silhouette.');
 };
 const plates={8:'3034',10:'3832',12:'2445',16:'4282'},lengths=[12,16,18,20,22,24];
 function generate(profile,wheels,{bodyWidth=6,colour=profile?.colour}={}){
   if(profile?.schema!=='technic-car-side-photo-v1'||!profile.bounds||!Array.isArray(profile.top)||profile.top.length!==profile.bounds.width)throw Error('Analyse a car photo first.');
   validWheels(profile,wheels);
   if(![4,6].includes(bodyWidth))throw Error('Select a 4- or 6-stud assumed body width.');
   if(!Array.isArray(colour)||colour.length!==3||colour.some(n=>!Number.isInteger(n)||n<0||n>255))throw Error('Invalid colour swatch.');
   const box=profile.bounds,ideal=box.width/wheels.diameter*3,length=lengths.reduce((a,b)=>Math.abs(b-ideal)<Math.abs(a-ideal)?b:a),
     pxPerStud=box.width/length,front=clamp(Math.round((wheels.leftX-box.left)/pxPerStud-.5),2,length-4),rear=clamp(Math.round((wheels.rightX-box.left)/pxPerStud-.5),front+4,length-3);
   if(ideal<10||ideal>28)throw Error('This photo needs a different wheel scale than the compact prototype supports.');
   const placements=[],add=(id,part,position,axis=[0,0,1],along=[1,0,0])=>placements.push({id,part,position,axis,along,colour_key:'unspecified'}),
    z=i=>i-(bodyWidth-1)/2;
   // 24 × 14 mm tyre/rim pair already represented in the existing nominal catalogue.
   const shaft=bodyWidth===6?'3737':'3707',rimZ=bodyWidth/2+1;
   for(const [i,x] of [front,rear].entries()){
     add('axle-'+i,shaft,[x,1.5,0]);
     for(const side of [-1,1]){
       add('bearing-'+i+'-'+side,'32000',[x,1.5,side*(bodyWidth-1)/2]);
       add('rim-'+i+'-'+side,'55982',[x,1.5,side*rimZ]);add('tyre-'+i+'-'+side,'30648',[x,1.5,side*rimZ]);
     }
   }
   // Continuous nominal deck, with staggered plate joints where multiple plates are needed.
   const splits={12:[12],16:[16],18:[8,10],20:[8,12],22:[10,12],24:[8,16]}[length];
   for(let k=0;k<bodyWidth;k+=2){
     let pos=0;const spans=k%4?splits.slice().reverse():splits;
     for(const n of spans){add('deck-'+k+'-'+pos,plates[n],[pos,2.4,z(k)]);pos+=n;}
   }
   // Quantise the top contour into paired stud columns. Roof tiers narrow symmetrically.
   // Every added brick is an existing Technic 1×2 nominal part; no custom voxels.
   const tiers=[];
   for(let x=0;x<length;x+=2){
     const a=Math.floor(x*pxPerStud),b=Math.min(box.width,Math.ceil((x+2)*pxPerStud)),
       valid=profile.top.slice(a,b).filter(y=>Number.isFinite(y)&&y<=box.bottom);
     if(!valid.length)throw Error('The silhouette has a missing roof section.');
     const target=(box.bottom-median(valid))/pxPerStud;
     tiers.push(clamp(Math.round((target-2.4)/1.2),1,4));
   }
   // Keep within editor limit; cap tallest tier only if necessary.
   const estimate=()=>placements.length+tiers.reduce((n,t)=>n+bodyWidth+(Math.max(0,t-1))*(bodyWidth-2),0);
   while(estimate()>M.MAX){const max=Math.max(...tiers);if(max<=1)throw Error('The concept exceeds the editor limit.');for(let i=0;i<tiers.length;i++)if(tiers[i]===max)tiers[i]--;}
   for(let j=0;j<tiers.length;j++){
     const x=j*2;
     for(let layer=0;layer<tiers[j];layer++){
       const y=Math.round((3.1+layer*1.2)*10)/10;
       // Full-width first course, narrower upper courses. Transverse bricks bridge
       // deck strips while outer longitudinal bricks carry the side silhouette.
       if(layer===0){
         for(const k of [0,bodyWidth-1])add('body-'+j+'-'+layer+'-side-'+k,'32000',[x,y,z(k)]);
       }
       for(let k=1;k<bodyWidth-1;k+=2)for(let dx=0;dx<2;dx++)add('body-'+j+'-'+layer+'-'+k+'-'+dx,'32000',[x+dx,y,z(k)],[-1,0,0],[0,0,1]);
     }
   }
   const clean=M.validate(placements),validation=C.validateAssembly(clean);
   const original=tiers.map((n,i)=>{const a=Math.floor(i*2*pxPerStud),b=Math.min(box.width,Math.ceil((i*2+2)*pxPerStud));return round((box.bottom-median(profile.top.slice(a,b)))/pxPerStud);}),
     quantised=tiers.map(n=>round(2.4+n*1.2)),meanError=round(original.reduce((n,v,i)=>n+Math.abs(v-quantised[i]),0)/tiers.length);
   return {schema:'technic-car-side-concept-v1',source:{imageSize:profile.imageSize,bounds:{...box},wheels:{...wheels},sourceColour:profile.colour.slice(),method:'foreground silhouette and estimated side-view wheel landmarks'},assumptions:{bodyWidthStuds:bodyWidth,depth:'assumed symmetric; not recovered from photo',wheelDiameterStuds:3,colourPreviewOnly:colour.slice()},dimensions:{lengthStuds:length,widthStuds:bodyWidth,wheelbaseStuds:rear-front,heightStuds:Math.max(...quantised),sourceWheelDiameterStuds:round(wheels.diameter/pxPerStud),sourceWheelbaseStuds:round((wheels.rightX-wheels.leftX)/pxPerStud)},profile:{sourceTopStuds:original,brickTopStuds:quantised,meanAbsoluteHeightDifferenceStuds:meanError},placements:clean,bom:M.bom(clean),validation,scope,physicalFitCertified:false,buildabilityPromoted:false};
 }
 return Object.freeze({analyse,generate});
});

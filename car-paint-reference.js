/* Original conservative two-stripe cue from overhead body regions.
 * Never assign a printed pattern or change the physical BOM. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./car-exterior-skin'):root.TechnicCarExteriorSkin);if(local)module.exports=api;else root.TechnicCarPaint=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,Skin){
 'use strict';
 const scope='Estimates paired longitudinal chromatic stripes from separated bonnet and rear-deck regions of the selected overhead photo. Only whole, exposed body parts with predominantly matching overhead samples receive preview RGB; no printed parts, stickers, colour availability or physical geometry are inferred. Uncovered stripes remain guides.';
 const n=64,round=x=>Math.round(x*1000)/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),median=a=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)];},rgb=a=>[0,1,2].map(i=>median(a.map(p=>p[i]))),hue=c=>c.map(v=>v/Math.max(1,...c));
 function regions(l){
   const L=l.dimensions.lengthStuds,r=l.cabinBodywork?.plan?.regions;if(r?.length!==2)return null;
   const a=r.slice().sort((a,b)=>a.foot[0]-b.foot[0]),f=a[0].foot[0]/L,b=a[1].foot[0]/L,lo=a[0].crest[0]/L,hi=a[1].crest[0]/L,
     zones=[{name:'first-deck',lo:.07,hi:f-.045},{name:'roof',lo:lo+.015,hi:hi-.015},{name:'last-deck',lo:b+.035,hi:.96}];
   return zones[0].hi-zones[0].lo>=.08&&zones[2].hi-zones[2].lo>=.06?zones:null;
 }
 function analyse(l,source,paint){
   const out={schema:'technic-car-paint-reference-v1',scope,status:'withheld',bands:[],zones:[],appearance:{},matchedParts:0,coveredSamples:0,targetSamples:0,physicalFitCertified:false};
   const p=source?.pixels,profile=source?.profile,b=profile?.bounds,zones=regions(l);
   if(!p||profile?.view!=='top'||!b||b.width<40||b.height<30||p.data?.length!==p.width*p.height*4||!zones||!Array.isArray(paint)||paint.length!==3){out.reason='A usable overhead view and distinct bonnet/rear-deck areas are needed.';return out;}
   const base=hue(paint),read=(x,y)=>{
     const xx=clamp(Math.floor(b.left+(l.source.topReverse?1-x:x)*b.width),0,p.width-1),yy=clamp(Math.floor(b.top+y*b.height),0,p.height-1),i=(yy*p.width+xx)*4;
     const row=profile.rows?.[yy-b.top];if(!row||xx-b.left<row.min||xx-b.left>row.max||p.data[i+3]<32)return null;
     const c=Array.from(p.data.subarray(i,i+3)),chroma=Math.max(...c)-Math.min(...c);
     return chroma>=27&&dist(c,paint)>=60&&dist(hue(c),base)>=.22&&Math.max(...c)>=45?c:null;
   };
   const rows=zones.map(z=>Array.from({length:n},(_,j)=>{
     if(z.hi-z.lo<.05)return null;
     const c=Array.from({length:12},(_,i)=>read(z.lo+(i+.5)*(z.hi-z.lo)/12,(j+.5)/n)).filter(Boolean);
     if(c.length<8)return null;const m=rgb(c),h=hue(m);
     return c.filter(v=>dist(hue(v),h)<.22).length>=8?m:null;
   }));
   // Opposite deck observations must agree in colour and stripe position.
   const persistent=rows[0].map((c,i)=>c&&rows[2][i]&&dist(hue(c),hue(rows[2][i]))<.23?rgb([c,rows[2][i]]):null);
   let bands=[];for(let i=0;i<n;){if(!persistent[i]){i++;continue;}const a=i;while(i<n&&persistent[i])i++;if(i-a>=3&&i-a<=12&&a>=n*.12&&i<=n*.88)bands.push({lo:a/n,hi:i/n,rgb:rgb(persistent.slice(a,i))});}
   if(bands.length!==2){out.reason='No repeated pair of contrasting longitudinal colour bands was reliably extracted.';return out;}
   const [a,d]=bands,gap=d.lo-a.hi,center=(a.lo+a.hi+d.lo+d.hi)/4;
   if(gap<.015||gap>.12||Math.abs(center-.5)>.14||Math.abs((a.hi-a.lo)-(d.hi-d.lo))>.055||dist(hue(a.rgb),hue(d.rgb))>.22){out.reason='The two estimated colour bands do not form a consistent paired stripe.';return out;}
   const W=l.dimensions.overallWidthStuds,L=l.dimensions.lengthStuds,colour=rgb([a.rgb,d.rgb]);
   out.bands=bands.map(v=>({minZ:round((v.lo-center)*W),maxZ:round((v.hi-center)*W),rgb:colour}));
   out.zones=zones.filter((z,i)=>i!==1||bands.every(v=>rows[i].slice(Math.ceil(v.lo*n),Math.floor(v.hi*n)).filter(k=>k&&dist(hue(k),hue(colour))<.22).length>=Math.ceil((v.hi-v.lo)*n*.6))).map(z=>({name:z.name,minX:round(z.lo*L),maxX:round(z.hi*L)}));
   out.status='guide-only';
   // Sample actual uppermost nominal cell envelopes. Count visible samples
   // per whole part, including outside stripe targets, to avoid huge panels
   // being entirely recoloured by a narrow stripe.
   const step=.5,cols=Math.ceil(L/step),z0=Math.floor(-W/2/step),z1=Math.ceil(W/2/step),depth=new Float64Array(cols*(z1-z0)),owners=Array(depth.length).fill(null);
   depth.fill(-Infinity);const placed=l.placements.map(C.place);
   for(const t of placed)for(const c of t.rod?[{box:t.rod.box}]:t.cells){const d=c.box;
     for(let i=Math.max(0,Math.floor(d.min[0]/step));i<Math.min(cols,Math.ceil(d.max[0]/step));i++)for(let j=Math.max(z0,Math.floor(d.min[2]/step));j<Math.min(z1,Math.ceil(d.max[2]/step));j++){
       const x=(i+.5)*step,z=(j+.5)*step,k=(j-z0)*cols+i;if(x<d.min[0]||x>d.max[0]||z<d.min[2]||z>d.max[2])continue;
       if(d.max[1]>depth[k]+1e-8){depth[k]=d.max[1];owners[k]=t;}
     }
   }
   const counts=new Map(),target=(x,z)=>out.zones.some(a=>x>=a.minX&&x<=a.maxX)&&out.bands.some(b=>z>=b.minZ&&z<=b.maxZ);
   for(let j=z0;j<z1;j++)for(let i=0;i<cols;i++){const x=(i+.5)*step,z=(j+.5)*step,k=(j-z0)*cols+i,t=owners[k],goal=target(x,z);if(goal)out.targetSamples++;if(!t||!Skin.isBodyPaint(l,t))continue;const before=counts.get(t.id)||{all:0,on:0};before.all++;
     const stations=l.target.stations,sa=stations[Math.floor(x)],sb=stations[Math.min(stations.length-1,Math.ceil(x))],h=sa.top+(sb.top-sa.top)*(x-Math.floor(x))+l.mount.groundPlaneStuds;
     if(goal&&depth[k]>=h-1.5&&depth[k]<=h+.5)before.on++;counts.set(t.id,before);
   }
   for(const [id,v] of counts)if(v.on>=4&&v.on/v.all>=.66){out.appearance[id]=colour.slice();out.matchedParts++;out.coveredSamples+=v.on;}
   if(out.matchedParts)out.status='preview-paint';else out.reason='Stripe cue found, but no whole visible body part fits it closely enough to recolour.';
   return out;
 }
 return Object.freeze({analyse});
});

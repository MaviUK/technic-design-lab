/* Original parametric 3-D vehicle references. No existing vehicle, LEGO set,
 * CAD library or model prediction is used to create the meshes or masks.
 * The renderer deliberately exposes known geometry instead of labelling the
 * photographs as real. A single mesh is rendered from calibrated cameras. */
'use strict';
const config=Object.freeze({
 hatchback:{length:4.25,width:1.8,axles:[-1.37,1.32],rad:.34,paint:[43,112,172],body:[[-2.125,.68,.38,.87],[-1.96,.83,.29,.93],[-1.35,.90,.29,1.01],[-.65,.89,.30,1.02],[.85,.89,.31,1.02],[1.80,.85,.34,.94],[2.125,.68,.40,.88]],cabin:[[-1.28,.77,1.02],[-.72,.72,1.51],[-.37,.71,1.57],[.91,.72,1.55],[1.35,.75,1.38],[1.65,.78,1.01]]},
 pickup:{length:5.05,width:1.94,axles:[-1.58,1.63],rad:.40,paint:[177,94,46],body:[[-2.525,.75,.44,1.04],[-2.28,.92,.35,1.12],[-1.56,.97,.36,1.19],[-.68,.94,.37,1.17],[.25,.95,.38,1.13],[1.68,.97,.37,1.12],[2.30,.92,.37,1.11],[2.525,.78,.43,1.08]],cabin:[[-1.62,.84,1.18],[-1.05,.79,1.78],[-.72,.78,1.85],[.29,.79,1.83],[.57,.84,1.16]]},
 coupe:{length:4.52,width:1.88,axles:[-1.44,1.37],rad:.35,paint:[134,53,151],body:[[-2.26,.68,.34,.78],[-2.02,.84,.29,.87],[-1.42,.94,.27,.91],[-.79,.91,.26,.93],[.69,.91,.28,.93],[1.37,.94,.31,.86],[2.01,.82,.34,.80],[2.26,.67,.38,.74]],cabin:[[-.98,.80,.92],[-.49,.72,1.24],[-.16,.69,1.31],[.68,.72,1.27],[1.14,.78,1.11],[1.56,.81,.86]]},
 estate:{length:4.96,width:1.86,axles:[-1.56,1.45],rad:.36,paint:[47,134,100],body:[[-2.48,.70,.41,.95],[-2.28,.85,.31,1.04],[-1.55,.93,.30,1.08],[-.72,.91,.29,1.08],[1.44,.92,.30,1.09],[2.23,.88,.32,1.02],[2.48,.74,.40,.96]],cabin:[[-1.31,.81,1.07],[-.78,.76,1.55],[-.46,.74,1.65],[1.55,.75,1.64],[2.05,.78,1.53],[2.30,.82,1.10]]},
 van:{length:4.8,width:1.92,axles:[-1.48,1.40],rad:.38,paint:[204,146,57],body:[[-2.4,.73,.39,1.08],[-2.23,.88,.33,1.13],[-1.5,.96,.32,1.22],[-.65,.94,.32,1.26],[1.70,.96,.34,1.25],[2.28,.88,.38,1.23],[2.4,.75,.45,1.17]],cabin:[[-1.96,.82,1.15],[-1.53,.79,1.88],[-.99,.79,2.01],[1.98,.80,2.01],[2.24,.86,1.91],[2.4,.83,1.19]]},
 // Two untouched original shapes broaden the held-out class coverage; no
 // existing production vehicle or brick design is used.
 crossover:{length:4.82,width:1.99,axles:[-1.51,1.47],rad:.43,paint:[91,122,153],body:[[-2.41,.74,.51,1.08],[-2.19,.90,.41,1.17],[-1.51,.995,.39,1.24],[-.61,.96,.40,1.27],[.88,.96,.40,1.25],[1.47,.995,.42,1.22],[2.18,.91,.45,1.15],[2.41,.76,.51,1.10]],cabin:[[-1.35,.86,1.24],[-.85,.82,1.71],[-.50,.79,1.86],[.90,.78,1.84],[1.44,.82,1.69],[2.07,.87,1.18]]},
 roadster:{length:4.25,width:1.83,axles:[-1.34,1.28],rad:.34,paint:[185,71,55],body:[[-2.125,.66,.34,.74],[-1.91,.83,.29,.81],[-1.34,.915,.27,.85],[-.72,.89,.27,.84],[.46,.87,.28,.84],[1.28,.915,.29,.88],[1.90,.83,.34,.80],[2.125,.66,.38,.73]],cabin:[[-.99,.76,.85],[-.62,.72,1.18],[-.51,.72,1.17]]}
,
 // Frozen original shape probes: a short-nose high-cabin delivery carrier
 // and a low fastback with a progressively tapered tail. Not replicas.
 cabover:{length:4.38,width:1.86,axles:[-1.40,1.24],rad:.36,paint:[60,132,116],body:[[-2.19,.72,.42,1.12],[-2.03,.88,.33,1.19],[-1.40,.93,.32,1.23],[-.62,.92,.31,1.24],[.72,.91,.31,1.23],[1.60,.91,.34,1.23],[2.01,.88,.39,1.19],[2.19,.76,.47,1.12]],cabin:[[-2.05,.78,1.22],[-1.91,.78,1.80],[-1.61,.77,1.98],[-.94,.76,1.97],[-.48,.79,1.71],[-.20,.80,1.22]]},
 fastback:{length:4.64,width:1.92,axles:[-1.48,1.34],rad:.35,paint:[137,70,123],body:[[-2.32,.67,.37,.77],[-2.12,.85,.29,.85],[-1.48,.96,.27,.92],[-.73,.93,.28,.95],[.53,.93,.28,.97],[1.34,.96,.31,.90],[1.97,.85,.34,.81],[2.32,.68,.39,.72]],cabin:[[-1.09,.82,.94],[-.56,.76,1.29],[-.20,.72,1.39],[.38,.72,1.36],[.94,.75,1.25],[1.49,.78,1.06],[1.89,.79,.84]]},
 // Independently authored long-cabin family vehicle and low-nose wedge.
 // Frozen before running any candidate selection; not copies of real vehicles.
 minivan:{length:4.91,width:1.87,axles:[-1.52,1.49],rad:.36,paint:[67,126,97],body:[[-2.455,.70,.37,.86],[-2.26,.86,.32,.98],[-1.52,.935,.31,1.12],[-.62,.92,.30,1.15],[.92,.92,.30,1.16],[1.49,.935,.31,1.15],[2.21,.88,.35,1.09],[2.455,.73,.41,1.00]],cabin:[[-1.94,.77,.98],[-1.46,.79,1.39],[-1.05,.77,1.69],[-.42,.75,1.81],[1.20,.76,1.80],[1.91,.78,1.62],[2.29,.80,1.10]]},
 lowwedge:{length:4.39,width:1.91,axles:[-1.39,1.31],rad:.34,paint:[177,106,52],body:[[-2.195,.60,.36,.63],[-2.01,.79,.27,.71],[-1.39,.955,.25,.84],[-.56,.92,.25,.85],[.49,.91,.27,.95],[1.31,.955,.30,.99],[1.91,.84,.32,.88],[2.195,.68,.37,.76]],cabin:[[-.99,.78,.83],[-.55,.71,1.15],[-.12,.66,1.28],[.44,.66,1.24],[1.02,.72,1.08],[1.56,.79,.97]]},
 // These two original meshes are frozen before any construction run. A
 // distinct booted saloon and high-clearance short-wheelbase utility.
 notchback:{length:4.76,width:1.85,axles:[-1.47,1.32],rad:.35,paint:[69,109,166],body:[[-2.38,.66,.38,.81],[-2.19,.84,.30,.91],[-1.47,.925,.29,1.00],[-.57,.90,.30,1.04],[.49,.89,.31,1.06],[1.32,.925,.31,1.09],[2.15,.86,.35,1.01],[2.38,.72,.41,.94]],cabin:[[-1.30,.80,1.02],[-.76,.75,1.43],[-.38,.71,1.53],[.57,.71,1.52],[.88,.75,1.39],[1.24,.79,1.06]]},
 trailutility:{length:4.16,width:1.92,axles:[-1.22,1.18],rad:.47,paint:[158,114,67],body:[[-2.08,.77,.62,1.23],[-1.92,.90,.53,1.30],[-1.22,.96,.48,1.37],[-.49,.92,.51,1.39],[.70,.92,.51,1.40],[1.18,.96,.49,1.39],[1.92,.90,.55,1.34],[2.08,.78,.62,1.22]],cabin:[[-1.13,.82,1.34],[-.91,.78,1.91],[-.59,.76,2.04],[1.48,.76,2.03],[1.79,.79,1.89],[1.95,.83,1.32]]}

});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((x,v,i)=>x+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);return l?a.map(v=>v/l):a},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const materials={glass:[35,53,65],tyre:[30,32,34],hub:[142,148,154],headlight:[225,224,195],'rear-lamp':[191,28,38],grille:[32,33,35],trim:[74,77,79],bed:[79,72,65]};
function mesh(name){
 const c=config[name];if(!c)throw Error('Unknown original class');
 const triangles=[],quad=(a,b,d,e,role='paint')=>{triangles.push({p:[a,b,d],role},{p:[a,d,e],role});};
 // Cross-sections have chamfered sill and shoulder. All views share these
 // actual connected faces; the reference is not four independent drawings.
 const bodyRings=c.body.map(([x,w,b,t])=>[[x,-w*.81,b],[x,w*.81,b],[x,w,b+.12],[x,w,t-.09],[x,w*.86,t],[x,-w*.86,t],[x,-w,t-.09],[x,-w,b+.12]]);
 function loft(rings,roleFor,capRole='paint'){
  for(let i=1;i<rings.length;i++){const a=rings[i-1],b=rings[i];for(let j=0;j<a.length;j++)quad(a[j],a[(j+1)%a.length],b[(j+1)%a.length],b[j],roleFor(i-1,j));}
  for(const r of [rings[0],rings.at(-1)])for(let j=1;j<r.length-1;j++)triangles.push({p:[r[0],r[j],r[j+1]],role:capRole});
 }
 loft(bodyRings,()=> 'paint');
 const cabinRings=c.cabin.map(([x,w,z],i)=>{const base=c.body.reduce((a,b)=>Math.abs(b[0]-x)<Math.abs(a[0]-x)?b:a)[3]-.025;return [[x,-w,base],[x,w,base],[x,w*.94,Math.max(base+.025,z-.08)],[x,w*.83,Math.max(base+.02,z)],[x,-w*.83,Math.max(base+.02,z)],[x,-w*.94,Math.max(base+.025,z-.08)]]});
 loft(cabinRings,(i,j)=>{
  // Two sloping end windshields; the van has largely solid cargo sides.
  if(j===2||j===4||j===0)return 'paint';
  if(j===3)return i===0||i===cabinRings.length-2?'glass':'paint';
  if(j===1||j===5)return name==='van'&&i>=2?'paint':'glass';
  return 'paint';
 });
 function box(x0,x1,y0,y1,z0,z1,role){const r=x=>[[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]];loft([r(x0),r(x1)],()=>role,role);}
 function cylinder(x,y,z,r,w,role,segments=40){const ring=(side)=>Array.from({length:segments},(_,i)=>{const a=2*Math.PI*i/segments;return [x+r*Math.cos(a),y+side*w/2,z+r*Math.sin(a)]});loft([ring(-1),ring(1)],()=>role,role);}
 // Wheel volumes on both sides. Their original foreground extends below
 // rocker panels. Hubs are recessed visually, not an actual assembly.
 for(const x of c.axles)for(const sign of [-1,1]){
  const yc=sign*(c.width/2-.09);cylinder(x,yc,c.rad,c.rad,.22,'tyre');
  cylinder(x,sign*(c.width/2+.024),c.rad,c.rad*.57,.022,'hub');
 }
 const f=c.body[0],r=c.body.at(-1);
 for(const side of [-1,1]){
  const span=(a,b)=>side<0?[-b,-a]:[a,b],front=span(.36,.63),rear=span(.45,.64);
  box(f[0]-.035,f[0]+.005,...front,f[3]-.29,f[3]-.12,'headlight');
  box(r[0]-.005,r[0]+.035,...rear,r[3]-.25,r[3]-.08,'rear-lamp');
 }
 box(f[0]-.04,f[0]+.01,-.32,.32,f[3]-.36,f[3]-.12,'grille');
 // Open roof: one short windscreen wedge followed by an exposed dark
 // cockpit deck and two low seat back shapes. This is a visual reference,
 // not a hollow production-quality engineering mesh.
 if(name==='roadster'){
  box(-.49,.73,-.67,.67,.827,.885,'trim');
  for(const side of [-1,1]){const span=side<0?[-.53,-.18]:[.18,.53];box(.40,.62,...span,.87,1.02,'trim');}
 }
 if(name==='pickup'){box(.79,2.19,-.63,.63,1.12,1.145,'bed');for(const sign of [-1,1]){const a=sign<0?[-.90,-.65]:[.65,.90];box(.66,2.32,...a,1.10,1.20,'paint');}}
 return {name,config:c,triangles};
}
const cameraNames=['left','right','front','rear','top','front-three-quarter','rear-three-quarter'];
const dirs={left:[0,-1,0],right:[0,1,0],front:[-1,0,0],rear:[1,0,0],top:[0,0,1],'front-three-quarter':[-5,-7,3],'rear-three-quarter':[5,7,3]};
function render(m,view,{width=480,height=260,background='studio',includeDepth=false,researchSideCamera=null}={}){
 if(researchSideCamera&&!['left','right'].includes(view))throw Error('Research side camera requires a side view');
 const forward=unit(researchSideCamera?.forward??dirs[view]);if(!forward.length)throw Error('Unknown camera');
 const up=view==='top'?[0,1,0]:[0,0,1],right=unit(cross(up,forward)),vertical=unit(cross(forward,right)),centre=[0,0,view==='top'?0:Math.max(...m.config.cabin.map(x=>x[2]))/2];
 const perspective=researchSideCamera?researchSideCamera.perspective===true:view.includes('quarter'),distance=9,focal=distance,scale=Math.min((width-60)/(view==='front'||view==='rear'?m.config.width:m.config.length+(.6*(perspective?m.config.width:0))),(height-48)/(view==='top'?m.config.width:Math.max(...m.config.cabin.map(x=>x[2]))+(.6*(perspective?m.config.width:0))));
 const toScreen=p=>{const a=sub(p,centre),d=dot(a,forward),k=perspective?focal/(distance-d):1;return [width/2+dot(a,right)*scale*k,height/2-dot(a,vertical)*scale*k,d];};
 const depth=new Float64Array(width*height);depth.fill(-Infinity);const data=new Uint8ClampedArray(width*height*4),mask=new Uint8Array(width*height),roleMap=new Uint8Array(width*height),roleNames=['background','paint',...Object.keys(materials)];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,n=background==='white'?255:background==='studio'?clamp(235+Math.round(12*y/height)-Math.round(7*Math.cos(x/width*Math.PI)),0,255):[211,177,146,194][(Math.floor(x/29)+3*Math.floor(y/17))%4];
  if(background==='garage'){
   const wave=3*Math.sin(x/18)+2*Math.cos((x+y)/23),seam=(x%83<2)?-11:0,floor=y>height*.63,base=(floor?188+17*(y/height):217-12*y/height)+wave+seam;
   data.set([clamp(Math.round(base+4),0,255),clamp(Math.round(base+1),0,255),clamp(Math.round(base-3),0,255),255],i);
  }else if(background==='outdoor'){
   const floor=y>height*.58,noise=2*Math.sin(1.7*x+2.3*y)+2*Math.cos(x/5-y/3),base=(floor?170+36*y/height:225-18*y/height)+noise;
   data.set([clamp(Math.round(base+(floor?8:-6)),0,255),clamp(Math.round(base+(floor?4:0)),0,255),clamp(Math.round(base+(floor?-5:8)),0,255),255],i);
  }else data.set([n,n,background==='pattern'?Math.min(255,n+9):n,255],i);
 }
 for(const t of m.triangles){
  const [a,b,c]=t.p.map(toScreen),area=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(area)<1e-9)continue;
  const normal=unit(cross(sub(t.p[1],t.p[0]),sub(t.p[2],t.p[0]))),light=.64+.36*Math.abs(dot(normal,unit([-2,-4,7]))),base=t.role==='paint'?m.config.paint:materials[t.role],colour=base.map(v=>Math.round(v*light));
  const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0]))),minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const px=x+.5,py=y+.5,u=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/area,v=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/area,w=1-u-v;
   if(Math.min(u,v,w)<-1e-8)continue;
   const d=perspective?distance-1/(u/(distance-a[2])+v/(distance-b[2])+w/(distance-c[2])):u*a[2]+v*b[2]+w*c[2],i=y*width+x;
   if(d<=depth[i]+1e-10)continue;
   depth[i]=d;mask[i]=1;roleMap[i]=roleNames.indexOf(t.role);data.set([...colour,255],i*4);
  }
 }
 return {width,height,data,mask,roleMap,roleNames,...(includeDepth?{depth}:{}),camera:{view,projection:perspective?'pinhole':'orthographic',forward,right,vertical,centre,scale,distance:perspective?distance:null},source:'original parametric shared mesh',physicalFitCertified:false};
}
module.exports={config,mesh,render,cameraNames};
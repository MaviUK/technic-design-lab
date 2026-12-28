'use strict';
const A=require('node:assert/strict'),Core=require('../car-photo-model');
// Original abstract vehicle classes. All four views project the same volume.
// No production vehicle, copied CAD assets or photograph.
const shapes={
 fastback:{length:4590,width:1960,wheels:[.215,.785],radius:.074,tyreWidth:.055,body:[[0,.069,.126,.76],[.06,.065,.150,.91],[.18,.069,.171,1],[.35,.070,.175,.97],[.65,.072,.178,.94],[.82,.071,.168,1],[.94,.075,.147,.92],[1,.085,.132,.77]],cabin:[[.28,.170,.76],[.33,.220,.72],[.43,.285,.68],[.58,.290,.68],[.72,.250,.65],[.84,.172,.57]]},
 utility:{length:4170,width:1880,wheels:[.205,.78],radius:.087,tyreWidth:.060,body:[[0,.089,.191,.84],[.08,.084,.203,.94],[.22,.082,.194,1],[.39,.085,.186,.95],[.53,.087,.181,.91],[.65,.086,.180,.96],[.83,.088,.183,1],[.95,.09,.180,.94],[1,.098,.166,.84]],cabin:[[.05,.195,.83],[.08,.310,.81],[.15,.351,.80],[.34,.354,.79],[.43,.332,.76],[.49,.188,.72]]}
};
const lerp=(a,b,t)=>a+(b-a)*t;
function values(rows,x){if(x<rows[0][0]||x>rows.at(-1)[0])return null;for(let i=1;i<rows.length;i++)if(x<=rows[i][0]){const a=rows[i-1],b=rows[i],t=(x-a[0])/(b[0]-a[0]);return a.slice(1).map((v,k)=>lerp(v,b[k+1],t));}return rows.at(-1).slice(1);}
function image(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4),depth:new Int32Array(w*h).fill(-1)};}
function put(img,x,y,depth,c){const i=y*img.width+x;if(depth<=img.depth[i])return;img.depth[i]=depth;img.data.set(c,i*4);}
function create(name){
 const p=shapes[name];A(p);const L=280,W=Math.round(L*p.width/p.length),H=Math.ceil(L*Math.max(...p.cabin.map(x=>x[1]),...p.body.map(x=>x[2]))),pad=12,r=p.radius*L,tw=p.tyreWidth*L,half=W/2;
 const imgs={side:image(L+2*pad,H+2*pad),top:image(L+2*pad,W+2*pad),front:image(W+2*pad,H+2*pad),rear:image(W+2*pad,H+2*pad)};
 const paint=name==='fastback'?[39,112,141,255]:[68,124,88,255],roof=[...paint.slice(0,3).map(x=>Math.min(255,x+11)),255],glass=[31,42,52,255],dark=[18,22,26,255],hub=[143,153,161,255],silver=[188,196,204,255],red=[204,30,35,255],tyre=[23,25,29,255];
 let occupied=0,wheelCells=0,paintCells=0;
 for(let x=0;x<L;x++){
  const t=x/(L-1),v=values(p.body,t),c=values(p.cabin,t),bottom=v[0]*L,top=v[1]*L,width=v[2]*half,cabinTop=c?c[0]*L:0,cabinWidth=c?c[1]*half:0,ds=p.wheels.map(a=>x+.5-a*L);
  for(let y=0;y<H;y++){
   const Y=y+.5,dy=Y-r,d2=Math.min(...ds.map(dx=>dx*dx+dy*dy)),fy=(Y-bottom)/Math.max(1,top-bottom),bodyWidth=width*(fy<.24?lerp(.84,1,Math.max(0,fy/.24)):fy>.78?lerp(1,.91,Math.min(1,(fy-.78)/.22)):1),cy=(Y-top)/Math.max(1,cabinTop-top),upperWidth=cabinWidth*lerp(1,.82,Math.max(0,Math.min(1,cy))),windowBand=cy>.13&&cy<.78;
   for(let z=0;z<W;z++){
    const Z=z+.5-half,az=Math.abs(Z);let color=null,isWheel=false;
    if(d2<=r*r&&az>=half-tw){color=d2<=r*r*.34&&az>=half-1.8?hub:tyre;isWheel=true;}
    else if(d2<=r*r*.035&&az>=half*.20&&az<half-tw){color=dark;}
    if(!color&&Y>=bottom&&Y<=top&&az<=bodyWidth&&!(d2<=(r+1.8)**2&&az>half-tw-4)){
      color=paint;paintCells++;
      const yNorm=(Y-bottom)/(top-bottom),zNorm=az/half,faceFront=t<.044,faceRear=t>.958;
      if((faceFront||faceRear)&&yNorm>.53&&yNorm<.77&&zNorm>.49&&zNorm<.80)color=faceFront?silver:red;
      else if(faceFront&&yNorm>.38&&yNorm<.56&&zNorm<.43)color=dark;
      else if((faceFront||faceRear)&&yNorm>.12&&yNorm<.22&&zNorm<.79)color=silver;
    }
    if(!color&&c&&cabinTop>top&&Y>top-1&&Y<=cabinTop&&az<=upperWidth){
      color=windowBand&&(az>upperWidth*.76||Math.abs(t-p.cabin[0][0])<.125||Math.abs(t-p.cabin.at(-1)[0])<.135)?glass:roof;paintCells++;
      if(windowBand&&(Math.abs(t-(name==='fastback'?.55:.255))<.009||az>upperWidth*.985))color=paint;
    }
    if(!color)continue;occupied++;if(isWheel)wheelCells++;
    const py=pad+H-1-y;
    put(imgs.side,pad+x,py,z,color);put(imgs.top,pad+x,pad+z,y,color);put(imgs.front,pad+z,py,L-x,color);put(imgs.rear,pad+W-1-z,py,x,color);
   }
  }
 }
 const strip=({width,height,data})=>({width,height,data}),sidePixels=strip(imgs.side),topPixels=strip(imgs.top),endPixels={front:strip(imgs.front),rear:strip(imgs.rear)},side=Core.analyse(sidePixels),top=Core.analyse(topPixels,{view:'top'}),endProfiles=Object.fromEntries(Object.entries(endPixels).map(([role,pixels])=>[role,Core.analyse(pixels,{view:'front'})]));
 A(side.wheels,'Expected independently extracted wheel landmarks');A.equal(side.bounds.width,top.bounds.width);A.equal(side.bounds.height,endProfiles.front.bounds.height);A.equal(endProfiles.front.bounds.width,top.bounds.height);
 for(let y=0;y<endPixels.front.height;y++)for(let x=0;x<endPixels.front.width;x++){const a=(y*endPixels.front.width+x)*4+3,b=(y*endPixels.rear.width+(endPixels.rear.width-1-x))*4+3;A.equal(endPixels.front.data[a],endPixels.rear.data[b]);}
 const alphaCount=im=>im.data.reduce((s,v,i)=>s+(i%4===3&&v>0?1:0),0),evidence={schema:'original-single-volume-orthographic-fixture-v1',profile:name,grid:[L,H,W],occupied,wheelCells,paintCells,alphaPixels:{side:alphaCount(sidePixels),top:alphaCount(topPixels),front:alphaCount(endPixels.front),rear:alphaCount(endPixels.rear)},oppositeEndSilhouettesMirror:true,sharedPhysicalScale:true,wheelCentresActual:p.wheels.map(x=>pad+x*L-.5),wheelDiameterActual:2*r,physicalVehicle:false,photographicFixture:false};
 A(Math.abs(side.wheels.leftX-evidence.wheelCentresActual[0])<=2&&Math.abs(side.wheels.rightX-evidence.wheelCentresActual[1])<=2);A(Math.abs(side.wheels.diameter-evidence.wheelDiameterActual)/evidence.wheelDiameterActual<=.05);
 return {p,sidePixels,topPixels,endPixels,side,top,endProfiles,evidence};
}
module.exports={create};
if(require.main===module)for(const key of Object.keys(shapes)){const x=create(key);console.log('SINGLE_VOLUME_HOLDOUT '+JSON.stringify({profile:key,bounds:[x.side.bounds,x.top.bounds,x.endProfiles.front.bounds],wheels:x.side.wheels,geometry:x.evidence}));}

'use strict';
const A=require('node:assert/strict'),Core=require('../car-photo-model');
// Independently authored holdouts; not dimensions or styling of any production car.
const shapes={
 coupe:{length:4400,width:1920,wheels:[ [70,106,21],[251,106,21] ],side:[[20,103],[20,90],[48,78],[106,72],[129,52],[171,48],[205,56],[236,76],[284,80],[300,91],[300,103]],top:[[20,32],[52,50],[92,58],[146,52],[207,54],[251,58],[300,43]],front:[[0,.27],[.13,.32],[.36,.43],[.57,.50],[.75,.49],[1,.43]],rear:[[0,.25],[.18,.35],[.37,.45],[.56,.50],[.84,.48],[1,.44]]},
 suv:{length:4710,width:1980,wheels:[[68,106,24],[248,106,24]],side:[[20,105],[20,72],[70,65],[97,33],[128,27],[233,27],[266,40],[291,56],[300,76],[300,105]],top:[[20,41],[60,56],[106,57],[181,60],[251,57],[300,47]],front:[[0,.32],[.11,.39],[.36,.45],[.59,.50],[.84,.48],[1,.43]],rear:[[0,.36],[.14,.43],[.44,.47],[.68,.50],[.88,.46],[1,.43]]}
};
const paint=[42,110,178,255],white=[255,255,255,255],tyre=[18,18,18,255];
function polygon(points,x,y){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[c,d]=points[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;}
function interp(points,x){if(x<points[0][0]||x>points.at(-1)[0])return 0;for(let i=1;i<points.length;i++)if(x<=points[i][0]){const [a,b]=points[i-1],[c,d]=points[i];return b+(d-b)*(x-a)/(c-a);}return 0;}
function image(width,height,fn){const data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(fn(x,y),(y*width+x)*4);return {width,height,data};}
function create(name){const p=shapes[name];A(p);
const dark=[28,34,42,255],neutral=[196,196,196,255],red=[220,28,31,255];
const sidePixels=image(320,150,(x,y)=>p.wheels.some(([cx,cy,r])=>(x-cx)**2+(y-cy)**2<=r**2)?tyre:polygon(p.side,x,y)?(x>(name==='coupe'?134:105)&&x<(name==='coupe'?190:235)&&y>(name==='coupe'?54:37)&&y<(name==='coupe'?64:55)?dark:paint):white),side=Core.analyse(sidePixels);
const topPixels=image(320,150,(x,y)=>interp(p.top,x)>0&&Math.abs(y-75)<=interp(p.top,x)?paint:white),top=Core.analyse(topPixels,{view:'top'});
const h=110,w=Math.round(h*p.width/(p.length*side.bounds.height/side.bounds.width)),rect=(x,y,l,t,r,b)=>x>=l&&x<r&&y>=t&&y<b,endPixels=Object.fromEntries(['front','rear'].map(role=>[role,image(w+20,h+20,(x,y)=>{const t=(y-10)/(h-1),u=(x-10)/w,xx=u*80,yy=t*64;if(t<0||t>1||Math.abs(x-(w+20)/2)>w*interp(p[role],t))return white;
 if(rect(xx,yy,20,7,60,22))return dark;
 if(role==='front'&&rect(xx,yy,26,34,54,43))return dark;
 const lamp=rect(xx,yy,12,36,24,43)||rect(xx,yy,56,36,68,43);
 if(role==='front'&&lamp)return neutral;
 if(role==='rear'&&(name==='suv'?rect(xx,yy,12,33,21,46)||rect(xx,yy,59,33,68,46):lamp))return red;
 if(rect(xx,yy,9,51,71,55))return neutral;
 return paint;})])),endProfiles=Object.fromEntries(Object.entries(endPixels).map(([role,pixels])=>[role,Core.analyse(pixels,{view:'front'})]));
return {p,sidePixels,topPixels,endPixels,side,top,endProfiles};}
module.exports={create};

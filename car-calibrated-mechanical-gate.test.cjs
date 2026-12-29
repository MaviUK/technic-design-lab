'use strict';
const A=require('node:assert/strict'),G=require('./car-calibrated-mechanical-gate'),names=['left','right','front','rear','top','front-three-quarter','rear-three-quarter'];
function input({shift=false,spill=false,badShape=false}={}){
 const before={views:[]},after={views:[]},m=new Map();
 for(const [i,view] of names.entries())for(const [id,arr] of [['baseline',before.views],['refined',after.views]]){
   const refined=id==='refined',roleEvidence={},roles=[];
   for(const role of G.roles){const a=role==='glass'?Uint8Array.from([1,0,0]):Uint8Array.from([0,0,0]);const b=a.slice();
     if(refined&&i===1&&role==='glass'){if(shift){a[0]=0;a[1]=1;b[0]=0;b[1]=1;}if(spill)a[2]=1;}
     roleEvidence[role]={pixels:3};roles.push({role,target:role==='glass'?2:0,observed:a.reduce((x,y)=>x+y),match:b.reduce((x,y)=>x+y),uncertain:0});m.set([id,view,role,'observed'].join('/'),a);m.set([id,view,role,'matched'].join('/'),b);
   }
   arr.push({view,usedForBuild:[0,2,3,4].includes(i),target:100,hit:refined&&badShape&&i===1?49:50,extra:0,clipped:false,iouPercent:refined&&badShape&&i===1?49:50,roleEvidence,roles});
 }
 return G.guard(before,after,(id,v,role,k)=>m.get([id,v.view,role,k].join('/')));
}
A(input().eligible);A(!input({shift:true}).eligible);A(!input({spill:true}).eligible);A(!input({badShape:true}).eligible);
console.log('PASS identical shape may accompany an improved mechanical route; lost exact prior feature, newly wrong label and held-out shape regression all withheld.');

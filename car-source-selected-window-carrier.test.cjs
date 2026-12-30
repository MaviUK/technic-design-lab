'use strict';const A=require('node:assert/strict'),C=require('./connections'),M=require('./car-source-selected-window-carrier');
const p={id:'surface',part:'54200',position:[21.5,13.5,-3],axis:[0,0,1],along:[0,1,0],colour_key:'unspecified'},q=M.mirroredSkin(p,'opposite'),t=C.place(p).sockets[0],pin=M.studPinFor(t,'pin'),stud=C.place(pin).studs[0];
A.deepEqual(q.position,[21.5,13.5,3]);A.deepEqual(stud.center,t.center);A.deepEqual(stud.normal,t.normal);
A.equal(M.skinPackages([{scope:'retained-owner-visibility',unsupported:true,nominalRetainedOverlap:false,...p}])[0].length,2);
const r1={host:'a',key:'a1'},r2={host:'b',key:'b1'},g=(cover,root)=>({cover,parts:[],roots:[root],mates:[]});A.equal(M.combine([g([0],r1),g([1],r2)],2).results.length,1);A.equal(M.combine([g([0],r1),g([1],r1)],2).results.length,0);
console.log('SOURCE_SELECTED_WINDOW_CARRIER_CONTROLS_PASS');

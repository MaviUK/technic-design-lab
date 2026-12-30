'use strict';
const A=require('node:assert/strict'),G=require('../car-observed-single-photo-leaf-repair'),C=require('../connections');
const b=x=>Uint8Array.from(x),raw=b([1,0,0,0,1,0]),fg=b([1,1,0,0,0,0]),before=b([1,1,1,1,1,0]);
A.deepEqual(G.pixelDelta(raw,fg,before,b([1,1,0,0,1,0])),{eligible:true,lostRaw:0,lostForeground:0,added:0,removed:2,removedOutside:2});
A.equal(G.pixelDelta(raw,fg,before,b([1,0,0,0,1,0])).eligible,false,'Cannot lose a foreground-only observed pixel');
A.equal(G.pixelDelta(raw,fg,before,b([1,1,0,0,0,0])).eligible,false,'Cannot lose a raw-only observed pixel');
A.equal(G.pixelDelta(raw,fg,before,b([1,1,0,0,1,1])).eligible,false,'Cannot introduce a new pixel');
A.equal(G.pixelDelta(raw,fg,before,b([1,1,0,1,1,0])).eligible,false,'Two-sample minimum is unchanged');
A.throws(()=>G.pixelDelta(raw,fg,before,b([1])),/dimensions/);
const rawPlate={id:'original-leaf',part:'3034',position:[0,0,0],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'},old={...C.place(rawPlate),raw:rawPlate},contacts=[{center:old.sockets[0].center},{center:old.sockets[2].center}],options=G._plateOptions(old,contacts,{has:()=>true}),key=box=>box.min.concat(box.max).map(n=>Math.round(n*1e5)/1e5||0).join(','),cells=new Set(old.cells.map(c=>key(c.box)));
A(options.length>0,'Real smaller native plate option expected');
for(const o of options){A.equal(o.raw.id,rawPlate.id);A.deepEqual(o.raw.axis,rawPlate.axis);A.deepEqual(o.raw.along,rawPlate.along);A(o.placed.cells.length<old.cells.length&&o.placed.cells.every(c=>cells.has(key(c.box))));A(contacts.every(t=>o.placed.sockets.some(s=>s.center.every((n,i)=>Math.abs(n-t.center[i])<1e-7))));}
console.log('PASS exact observed pixel-loss controls and '+options.length+' genuine smaller native plate variants with unchanged contact locations and occupied-cell subsets.');

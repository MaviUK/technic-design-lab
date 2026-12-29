'use strict';
const A=require('node:assert/strict'),U=require('./car-scale-upper');
const standard=U._recipes(7,12),single=U._recipes(7,12,'single-frame'),stack=U._recipes(7,12,'beam-stack'),height=p=>p.reduce((n,v)=>n+v.height,0),frames=p=>p.filter(x=>x.frame).length;
A(standard.some(p=>frames(p)===2));A(single.some(p=>frames(p)===1&&p[0].frame===false&&p.at(-1).frame===false&&height(p)===10));A(single.every(p=>frames(p)<=1&&height(p)<=12));A(stack.every(p=>frames(p)===0&&height(p)<=10));A(stack.some(p=>height(p)===10));A(U._recipes(11,3,'single-frame').every(p=>height(p)<=3));A.throws(()=>U._recipes(7,12,'invented'),/Unknown/);
A.deepEqual(U._recipes(7,12),standard);console.log('PASS independent open beam courses or single-frame bonnet recipes; unchanged standard route');

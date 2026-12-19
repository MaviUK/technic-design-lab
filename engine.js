/* Technic Design Lab — original, dependency-free engineering prototype.
 * Pitch diameter (mm) = teeth for standard module-1 spur gears.
 * Geometric grid checks are not a physical certification. */
(function(root, factory) {
  const engine = factory();
  if(typeof module === 'object' && module.exports) module.exports = engine;
  else root.TechnicEngine = engine;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const catalog = Object.freeze([
    {id:'10928',kind:'gear',name:'8-tooth spur gear',teeth:8},
    {id:'4019',kind:'gear',name:'16-tooth spur gear',teeth:16},
    {id:'3648',kind:'gear',name:'24-tooth spur gear',teeth:24},
    {id:'3649',kind:'gear',name:'40-tooth spur gear',teeth:40},
    {id:'32525',kind:'beam',name:'11-hole thick liftarm',holes:11},
    {id:'32278',kind:'beam',name:'15-hole thick liftarm',holes:15},
    {id:'64179',kind:'frame',name:'5 × 7 open-centre frame',width:5,length:7},
  ].map(Object.freeze));
  const gears = catalog.filter(p=>p.kind==='gear');
  function gcd(a,b){ while(b) [a,b]=[b,a%b]; return a; }
  function fraction(a,b){const g=gcd(a,b);return [a/g,b/g];}
  function positive(x,name){const n=Number(x);if(!Number.isFinite(n)||n<=0)throw Error(name+' must be a positive number');return n;}
  function integer(x,name,min,max){const n=Number(x);if(!Number.isInteger(n)||n<min||n>max)throw Error(name+' must be between '+min+' and '+max);return n;}
  // Only straight, whole-hole spacing is implemented. Half-stud and diagonal supports are excluded.
  const pairs = [];
  for(const driver of gears) for(const driven of gears) {
    const distanceMm=(driver.teeth+driven.teeth)/2;
    if(distanceMm%8!==0)continue;
    pairs.push(Object.freeze({driver,driven,distanceMm,spacing:distanceMm/8}));
  }
  Object.freeze(pairs);
  function gearPlans({target=3,maxStages=3,maxSpan=10,tolerance=2}={}) {
    target=positive(target,'Target reduction'); maxStages=integer(maxStages,'Stages',1,4);
    maxSpan=integer(maxSpan,'Axle span',1,24); tolerance=Number(tolerance);
    if(!Number.isFinite(tolerance)||tolerance<0||tolerance>100) throw Error('Tolerance must be 0–100%');
    const results=[];
    function visit(stages,num,den,span) {
      if(stages.length) {
        const ratio=num/den, error=Math.abs(ratio-target)/target*100;
        results.push({stages:[...stages],ratio,fraction:[num,den],error,span,spanMm:span*8,shafts:stages.length+1,
          direction:stages.length%2?'opposite':'same',withinTolerance:error<=tolerance+1e-10,
          gearCount:stages.length*2});
      }
      if(stages.length===maxStages)return;
      for(const pair of pairs) {
        if(span+pair.spacing>maxSpan)continue;
        const [n,d]=fraction(num*pair.driven.teeth,den*pair.driver.teeth);
        visit([...stages,pair],n,d,span+pair.spacing);
      }
    }
    visit([],1,1,0);
    results.sort((a,b)=>Number(b.withinTolerance)-Number(a.withinTolerance)||
      (a.withinTolerance ? a.gearCount-b.gearCount : a.error-b.error)||
      a.error-b.error||a.span-b.span||a.stages.map(p=>p.driver.id+':'+p.driven.id).join(',').localeCompare(b.stages.map(p=>p.driver.id+':'+p.driven.id).join(',')));
    return results.slice(0,12);
  }
  function gearBOM(plan) {
    if(!plan||!Array.isArray(plan.stages))return [];
    const result=new Map();
    for(const {driver,driven} of plan.stages)for(const p of [driver,driven]) {
      if(!result.has(p.id))result.set(p.id,{id:p.id,name:p.name,quantity:0});
      result.get(p.id).quantity++;
    }
    return [...result.values()].sort((a,b)=>a.name.localeCompare(b.name));
  }
  function chassis({length=4400,width=1900,wheelbase=2600,track=1600,scale=8}={}) {
    length=positive(length,'Vehicle length'); width=positive(width,'Vehicle width');
    wheelbase=positive(wheelbase,'Wheelbase');track=positive(track,'Track');scale=positive(scale,'Scale');
    if(wheelbase>=length||track>=width) throw Error('Wheelbase must be smaller than length and track smaller than width.');
    const quantize=(mm)=>Math.max(1,Math.round(mm/scale/8));
    const dims={length:quantize(length),width:quantize(width),wheelbase:quantize(wheelbase),track:quantize(track)};
    if(dims.wheelbase>=dims.length||dims.track>=dims.width)throw Error('Scale is too small to preserve the wheelbase and track on a whole-hole grid.');
    const overhang=(dims.length-dims.wheelbase)/2;
    return {scale,dims,mm:Object.fromEntries(Object.entries(dims).map(([k,v])=>[k,v*8])),
      frontAxle:overhang,rearAxle:overhang+dims.wheelbase,
      warnings:['Front and rear overhang assumed equal.','Track measures wheel centres, not outer tyre faces.','Concept envelope only: no beams, joints, wheel hubs or suspension yet validated.']};
  }
  function validate(plan){
    const errors=[];
    if(!plan||!plan.stages?.length)return {ok:false,errors:['No stages']};
    let ratio=1,span=0;
    for(const [i,s] of plan.stages.entries()){
      if(!gears.some(g=>g.id===s.driver.id&&g.teeth===s.driver.teeth)||!gears.some(g=>g.id===s.driven.id&&g.teeth===s.driven.teeth))errors.push('Unknown gear at stage '+(i+1));
      const d=(s.driver.teeth+s.driven.teeth)/2;
      if(d%8||d!==s.distanceMm||d/8!==s.spacing)errors.push('Invalid whole-hole mesh at stage '+(i+1));
      ratio*=s.driven.teeth/s.driver.teeth;span+=s.spacing;
    }
    if(Math.abs(ratio-plan.ratio)>1e-10)errors.push('Ratio mismatch');
    if(span!==plan.span)errors.push('Span mismatch');
    return {ok:!errors.length,errors,scope:'Pitch geometry and ratio only; no collision, bearing, strength or assembly verification.'};
  }
  return Object.freeze({catalog,gears,pairs,gearPlans,gearBOM,chassis,validate});
});

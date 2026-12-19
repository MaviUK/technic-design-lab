/* UI for the connection coupons. Loaded after index.html app script. */
(() => {
 const C=TechnicConnections,P=TechnicParts, f=document.querySelector('#connection-form');
 const q=s=>document.querySelector(s);
 let latest=null,lastParameters=null;
 q('#beam-options').innerHTML=P.catalog.filter(p=>p.kind==='beam'&&p.portTypes.every(t=>t==='round')).map(p=>'<option value="'+p.id+'" '+(p.id==='32524'?'selected':'')+'>'+p.holes+' holes · '+p.id+'</option>').join('');
 q('#axle-options').innerHTML=P.catalog.filter(p=>p.kind==='axle').map(p=>'<option value="'+p.id+'" '+(p.id==='3705'?'selected':'')+'>'+p.length+'L · '+p.id+'</option>').join('');
 function draw(){
  if(!latest)return;
  const result=canvasFor('#connection-canvas');if(!result)return;
  const [ctx,w,h]=result;grid(ctx,w,h);
  const parts=latest.placements.map(C.place),boxes=parts.flatMap(p=>p.rod?[p.rod.box]:p.cells.map(c=>c.box));
  const minX=Math.min(...boxes.map(b=>b.min[0])),maxX=Math.max(...boxes.map(b=>b.max[0]));
  const minZ=Math.min(...boxes.map(b=>b.min[2])),maxZ=Math.max(...boxes.map(b=>b.max[2]));
  const k=Math.min((w-54)/(maxX-minX),(h-88)/(maxZ-minZ),62);
  const ox=w/2-(maxX+minX)/2*k,oz=h/2-(maxZ+minZ)/2*k;
  const x=t=>ox+t*k,z=t=>oz+t*k;
  const colours=['#64848a','#477c8c','#a3a9a5'];
  parts.filter(p=>p.cells.length).forEach((p,i)=>{
    p.cells.forEach(({box,port})=>{
      ctx.fillStyle=colours[i%colours.length];ctx.strokeStyle='#adc9cc';ctx.lineWidth=.8;
      ctx.fillRect(x(box.min[0]),z(box.min[2]),k,k);ctx.strokeRect(x(box.min[0]),z(box.min[2]),k,k);
      ctx.fillStyle='#152c31';ctx.fillRect(x(port.center[0]-.35),z(box.min[2]),k*.7,k);
      ctx.strokeStyle=port.type==='cross'?'#ffd78f':'#89b7bc';ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(x(port.center[0]),z(box.min[2]));ctx.lineTo(x(port.center[0]),z(box.max[2]));ctx.stroke();ctx.setLineDash([]);
    });
  });
  parts.filter(p=>p.rod).forEach(p=>{
   const issue=latest.validation.issues.some(i=>i.parts.includes(p.id));
   const b=p.rod.box;ctx.fillStyle=issue?'#e29079':'#8fe3c5';
   ctx.fillRect(x(p.position[0]-.18),z(b.min[2]),k*.36,(b.max[2]-b.min[2])*k);
   ctx.strokeStyle=ctx.fillStyle;ctx.strokeRect(x(p.position[0]-.3),z(b.min[2]),k*.6,(b.max[2]-b.min[2])*k);
  });
  ctx.fillStyle='#d1e5df';ctx.textAlign='left';ctx.font='12px system-ui';ctx.fillText('Blue/grey: host bodies    '+(latest.validation.ok?'Mint: shaft':'Red: invalid shaft'),12,18);
  ctx.font='11px system-ui';ctx.fillText('Nominal section · clearance is not to mould precision',12,h-12);
 }
 function populate(){
  const a=Object.fromEntries(new FormData(f)),isBeam=a.mode==='beam';
  q('#beam-fields').classList.toggle('hidden',!isBeam);q('#axle-fields').classList.toggle('hidden',isBeam);
  q('#offset-label').textContent=isBeam?'Beam B offset (studs)':'Axle offset (studs)';
  const max=P.byId[a.beam].holes,idx=q('#pin-index');idx.max=max;if(+idx.value>max)idx.value=max;
  idx.disabled=!isBeam;
  try {
   q('#connection-error').textContent='';
   latest=isBeam?C.beamCoupon({beam:a.beam,pin:a.pin,index:Number(idx.value)-1,offset:a.offset,secondPin:a.second==='yes'}):C.axleCoupon({axle:a.axle,offset:a.offset});
   lastParameters={...a,index:idx.value};
   const v=latest.validation;
   q('#connection-metrics').innerHTML=metric('Parts',v.partCount)+metric('Mates',v.mates.length)+metric('Groups',v.components.length)+metric('Issues',v.issues.length);
   const badge=q('#connection-badge');badge.textContent=v.ok?'Nominal checks passed':'Invalid arrangement';badge.className='badge'+(v.ok?'':' warn');
   q('#connection-report').replaceChildren();
   if(v.ok){const p=document.createElement('p');p.textContent='All modelled connections are compatible, aligned and in one connected group.';q('#connection-report').append(p);}
   else for(const i of v.issues){const p=document.createElement('p');p.className='error';p.textContent=i.message;q('#connection-report').append(p);}
   q('#connection-mates').innerHTML=v.mates.map(m=>'<tr><td>'+m.shaft+'</td><td>'+m.host+' / '+(m.port+1)+'</td><td>'+m.type+'</td></tr>').join('')||'<tr><td colspan="3">None</td></tr>';
   q('#connection-bom').innerHTML=latest.bom.map(b=>'<tr><td>'+b.name+'</td><td>'+b.id+'</td><td>'+b.quantity+'</td></tr>').join('');
   q('#download-connection').disabled=false;draw();
  }catch(e){q('#connection-error').textContent=e.message;latest=null;lastParameters=null;q('#download-connection').disabled=true;q('#connection-metrics').innerHTML='';q('#connection-mates').innerHTML='';q('#connection-bom').innerHTML='';q('#connection-report').replaceChildren();q('#connection-badge').textContent='Invalid input';q('#connection-badge').className='badge warn';canvasFor('#connection-canvas');}
 }
 f.addEventListener('submit',e=>{e.preventDefault();populate();});
 f.addEventListener('change',populate);
 q('#download-connection').onclick=()=>{if(latest)download('connection-assembly.json',JSON.stringify(latest,null,2),'application/json');};
 window.updateConnections=populate;
 window.connectionDesignSnapshot=()=>latest&&lastParameters?{kind:'custom',parameters:{...lastParameters},result:latest,parts:latest.bom}:null;
 window.addEventListener('resize',()=>{if(!q('#connections').classList.contains('hidden'))draw();});
})();

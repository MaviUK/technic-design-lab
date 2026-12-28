/* Original-upload outline fallback. No generated view, network or semantic certification. */
(function(root,factory){
 const c=typeof module==='object'&&module.exports,api=factory(c?require('./car-guided-foreground'):root.TechnicGuidedForeground,c?require('./car-outline-edge-refinement'):root.TechnicOutlineEdgeRefinement,c?require('./car-external-foreground-proposal'):root.TechnicExternalForegroundProposal,c?require('./car-access-sha256'):root.TechnicAccessSHA256);
 if(c)module.exports=api;else root.TechnicManualOutlineReview=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(G,Edge,Validator,SHA){
'use strict';
const schema='technic-user-traced-original-outline-v1',hash=x=>SHA.hash(JSON.stringify(x));
function sourceHash(im){
 const {width:w,height:h,data}=im||{};
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<40||h<30||w>900||h>900||!(data instanceof Uint8Array||data instanceof Uint8ClampedArray)||data.length!==4*w*h)throw Error('A complete original upload is required.');
 const hex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));let s=w+'x'+h+':';
 for(let i=0;i<data.length;i+=16384)s+=Array.from(data.subarray(i,i+16384),v=>hex[v]).join('');return SHA.hash(s);
}
function propose(im,points,view){
 const original=sourceHash(im),w=im.width,h=im.height;
 if(!['side','front','top'].includes(view)||!Array.isArray(points)||points.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isFinite(x))))throw Error('Trace one complete vehicle on the assigned original view.');
 const polygon=points.map(([x,y])=>[Math.round(x*1000/w),Math.round(y*1000/h)]);
 const normalized=Validator.parse(JSON.stringify({status:'single-vehicle-outline',view,polygon}),view).polygon;
 const outline=normalized.map(([x,y])=>[x*w/1000,y*h/1000]);
 if(outline.some(([x,y])=>x<2||x>w-2||y<2||y>h-2))throw Error('Leave a margin around the whole car; replace cropped photos.');
 const mask=Edge.polygonMask(outline,w,h),a=G.assess(im,mask,{view});
 const record={schema,status:'proposed-not-reviewed',view,original,imageSize:[w,h],polygon:normalized,maskHash:hash(Array.from(mask)),profile:a.profile,independentCamera:false,semanticSegmentationCertified:false,physicalFitCertified:false};
 return {...record,identity:hash(record)};
}
function maskFor(im,p){return Edge.polygonMask(p.polygon.map(([x,y])=>[x*im.width/1000,y*im.height/1000]),im.width,im.height);}
function accept(im,p,{confirmed=false}={}){
 if(!confirmed||p?.schema!==schema||p.status!=='proposed-not-reviewed')throw Error('Review and explicitly confirm the displayed outline first.');
 if(sourceHash(im)!==p.original)throw Error('The original upload changed; trace that photo again.');
 const check=propose(im,p.polygon.map(([x,y])=>[x*im.width/1000,y*im.height/1000]),p.view);
 if(JSON.stringify(check)!==JSON.stringify(p))throw Error('The outline or source profile changed; review it again.');
 const a=G.assess(im,maskFor(im,p),{view:p.view});
 return {profile:{...a.profile,foregroundReview:{schema,method:'user-traced-and-confirmed',original:p.original,proposalIdentity:p.identity,maskHash:p.maskHash,projection:p.view,independentCamera:false,semanticSegmentationCertified:false,physicalFitCertified:false}},reviewedMask:a.mask};
}
function controller({host,getSource,onAccept}){
 const doc=host.ownerDocument,add=(tag,text,cls)=>{const e=doc.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;},button=(name,fn)=>{const b=add('button',name,'ghost');b.type='button';b.onclick=fn;return b;};
 const open=button('Trace vehicle outline',()=>start()),panel=add('div',null,'car-manual-outline-panel'),instructions=add('p','Tap around the whole car, including tyres and mirrors, excluding shadows. Then preview and confirm.','note'),canvas=add('canvas',null,'car-extra-source'),msg=add('p',null,'note'),actions=add('div',null,'actions');
 panel.hidden=true;open.hidden=true;canvas.tabIndex=0;canvas.setAttribute('aria-label','Trace photo perimeter; on keyboard, arrows position cursor, Enter adds point.');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');canvas.style.width='100%';canvas.style.height='auto';canvas.style.touchAction='manipulation';canvas.style.cursor='crosshair';
 let source=null,points=[],proposal=null,cursor=null;
 const undo=button('Undo point',()=>{points.pop();proposal=null;draw();}),clear=button('Clear trace',()=>{points=[];proposal=null;draw();}),preview=button('Preview outline',()=>{try{if(!validSource())throw Error('Photo changed; start again.');proposal=propose(source.pixels,points,source.view);draw();say('Green = exact selected pixels. Check that the whole car is included and background is excluded.');}catch(e){proposal=null;draw();say(e.message,true);}}),confirm=button('Use this outline',()=>{try{if(!validSource())throw Error('Photo changed; start again.');const result=accept(source.pixels,proposal,{confirmed:true});const chosen=source;onAccept(result,chosen);reset();}catch(e){proposal=null;if(validSource()){draw();say(e.message,true);}else reset();}}),cancel=button('Cancel',()=>reset());
 actions.append(undo,clear,preview,confirm,cancel);panel.append(instructions,canvas,actions,msg);host.append(open,panel);
 function say(text,error=false){msg.textContent=text;msg.classList.toggle('error',error);}
 function validSource(){const a=getSource();return !!a&&!!source&&a.pixels===source.pixels&&a.revision===source.revision&&a.view===source.view;}
 function update(){const a=getSource();if(source&&!validSource())reset();open.hidden=!a||!!source;}
 function reset(){source=null;points=[];proposal=null;cursor=null;panel.hidden=true;confirm.disabled=true;open.hidden=!getSource();}
 function start(){const a=getSource();if(!a)return;source=a;points=[];proposal=null;cursor=null;panel.hidden=false;open.hidden=true;draw();canvas.focus();}
 function draw(){
  if(!source)return;const im=source.pixels;canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d'),data=ctx.createImageData(im.width,im.height);data.data.set(im.data);
  if(proposal){const mask=maskFor(im,proposal);for(let i=0;i<mask.length;i++){const k=i*4;if(mask[i]){data.data[k]=Math.round(data.data[k]*.65+10*.35);data.data[k+1]=Math.round(data.data[k+1]*.65+205*.35);data.data[k+2]=Math.round(data.data[k+2]*.65+125*.35);}else for(let j=0;j<3;j++)data.data[k+j]=Math.round(data.data[k+j]*.45);}}
  ctx.putImageData(data,0,0);const route=proposal?proposal.polygon.map(([x,y])=>[x*im.width/1000,y*im.height/1000]):points;
  if(route.length){ctx.strokeStyle='#27e7ca';ctx.fillStyle='#fff';ctx.lineWidth=Math.max(2,im.width/260);ctx.beginPath();route.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));if(proposal)ctx.closePath();ctx.stroke();for(const [x,y] of route){ctx.beginPath();ctx.arc(x,y,Math.max(2,im.width/220),0,Math.PI*2);ctx.fill();}}
  if(cursor){ctx.strokeStyle='#ffd666';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cursor[0]-6,cursor[1]);ctx.lineTo(cursor[0]+6,cursor[1]);ctx.moveTo(cursor[0],cursor[1]-6);ctx.lineTo(cursor[0],cursor[1]+6);ctx.stroke();}
  undo.disabled=clear.disabled=!points.length;preview.disabled=points.length<6||!!proposal;confirm.disabled=!proposal; if(!proposal)say(points.length+' points. Add at least six, in perimeter order.');
 }
 function addPoint(x,y){if(!validSource()){reset();return;}if(points.length>=160){say('Maximum 160 outline points; undo or clear to refine.',true);return;}points.push([Math.max(0,Math.min(source.pixels.width-1,x)),Math.max(0,Math.min(source.pixels.height-1,y))]);proposal=null;draw();}
 canvas.addEventListener('click',e=>{if(!source)return;const b=canvas.getBoundingClientRect();addPoint((e.clientX-b.left-canvas.clientLeft)*canvas.width/canvas.clientWidth,(e.clientY-b.top-canvas.clientTop)*canvas.height/canvas.clientHeight);});
 canvas.addEventListener('keydown',e=>{if(!source)return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d&&e.key!=='Enter')return;e.preventDefault();if(!cursor)cursor=[canvas.width/2,canvas.height/2];if(d){const step=e.shiftKey?10:1;cursor=[Math.max(0,Math.min(canvas.width-1,cursor[0]+d[0]*step)),Math.max(0,Math.min(canvas.height-1,cursor[1]+d[1]*step))];draw();}else addPoint(...cursor);});
 return Object.freeze({update,reset});
}
return Object.freeze({propose,accept,maskFor,controller,schema});
});

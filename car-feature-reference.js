/* Approximate image-space cues, not a semantic recogniser or measurements.
 * Only sample within validated orthogonal silhouettes; retain normalized
 * boxes and RGB summaries, never source pixels. */
(function(root,factory){const local=typeof module==='object'&&module.exports,out=factory(local?require('./car-photo-model'):root.TechnicCarPhoto);if(local)module.exports=out;else root.TechnicCarFeatures=out;})(typeof globalThis!=='undefined'?globalThis:this,function(Core){
 'use strict';
 // All extra colour gates operate only on exact foreground-supported pixels.
 // Normalised RGB comparisons reject same-hue paint shading without making
 // a semantic / same-vehicle or transparent-glass claim.
 const W=80,H=64,round=n=>Math.round(n*1000)/1000,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 function raster(p,profile,paint){
   const b=profile?.bounds;if(!b||!p?.data||p.data.length!==p.width*p.height*4||!Array.isArray(paint)||b.width<32||b.height<20)return null;
   // Prefer the exact extracted occupancy when available. Silhouette spans
   // include open air between tyres and in holes, which must never become
   // neutral lamp or bumper evidence. Malformed supplied runs fail closed.
   let exact=null;if(profile.foregroundRuns){try{exact=Core.foregroundRuns.decode(profile).data;}catch{return null;}}
   const keys=['n','l','r','g','b','dark','strongDark','distinctNeutral','red','neutral','quiet','diff'],s=Object.fromEntries(keys.map(k=>[k,new Float64Array((W+1)*(H+1))])),level=lum(paint),paintRed=paint[0]>paint[1]+30&&paint[0]>paint[2]+25,paintChroma=chroma(paint);
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
     const x=clamp(Math.floor(b.left+(i+.5)*b.width/W),0,p.width-1),y=clamp(Math.floor(b.top+(j+.5)*b.height/H),0,p.height-1),c=Array.from(p.data.subarray((y*p.width+x)*4,(y*p.width+x)*4+3)),xx=x-b.left,yy=y-b.top;
     const valid=p.data[(y*p.width+x)*4+3]>=32&&(exact?exact[yy*b.width+xx]===1:profile.view==='front'||profile.view==='top'?profile.rows?.[yy]?.min<=xx&&profile.rows?.[yy]?.max>=xx:profile.top?.[xx]<=y&&profile.bottom?.[xx]>=y),l=lum(c),difference=dist(c,paint),hueDistance=dist(chroma(c),paintChroma),neutral=Math.max(...c)-Math.min(...c)<60&&l>48,distinctNeutral=neutral&&difference>=28&&(hueDistance>=.075||l>=level*1.35&&l-level>=30||l<=level*.58&&level-l>=38);
     // Red-on-red lamps: compare scale-invariant channel ratios, not
     // brightness alone. For exact supplied occupancy, reject same-hue
     // shading of red paint; very similar reds remain explicitly uncertain.
     const v=valid?{n:1,l,r:c[0],g:c[1],b:c[2],dark:l<Math.min(120,level-24)?1:0,strongDark:l<Math.min(90,level*.62)&&difference>=25?1:0,distinctNeutral:distinctNeutral?1:0,red:c[0]>75&&c[0]-c[1]>27&&c[0]-c[2]>23&&(!paintRed||(exact?c[1]/c[0]<=paint[1]/paint[0]-.12&&(c[2]-c[1])/c[0]>=(paint[2]-paint[1])/paint[0]+.12:difference>65))?1:0,neutral:neutral?1:0,quiet:Math.max(...c)-Math.min(...c)<=36&&l>=12?1:0,diff:difference}:Object.fromEntries(keys.map(k=>[k,0]));
     const at=(j+1)*(W+1)+i+1;for(const k of keys)s[k][at]=v[k]+s[k][at-1]+s[k][at-W-1]-s[k][at-W-2];
   }
   const sum=(k,x,y,w,h)=>{const a=s[k],r=x+w,t=y+h,str=W+1;return a[t*str+r]-a[t*str+x]-a[y*str+r]+a[y*str+x];};
   function patch(x,y,w,h){
     const n=sum('n',x,y,w,h);if(n<w*h*.85)return null;
     const a=Math.max(0,x-2),b=Math.max(0,y-2),r=Math.min(W,x+w+2),t=Math.min(H,y+h+2),n2=sum('n',a,b,r-a,t-b)-n,read=k=>sum(k,x,y,w,h)/n,l=read('l'),ring=n2>5?(sum('l',a,b,r-a,t-b)-l*n)/n2:l;
     const ringDark=n2>5?(sum('dark',a,b,r-a,t-b)-read('dark')*n)/n2:0,ringRGB=['r','g','b'].map(k=>n2>5?(sum(k,a,b,r-a,t-b)-read(k)*n)/n2:read(k));
     return {x,y,w,h,l,ring,ringDark,ringRGB,contrast:Math.abs(l-ring),dark:read('dark'),strongDark:read('strongDark'),distinctNeutral:read('distinctNeutral'),red:read('red'),neutral:read('neutral'),quiet:read('quiet'),diff:read('diff'),rgb:['r','g','b'].map(k=>Math.round(read(k)))};
   }
   return {patch,level,paint,exact:!!exact};
 }
 function bestRect(r,{xs,ys,widths,heights,score}){
   let best=null;for(const w of widths)for(const h of heights)for(let x=xs[0];x+w<=xs[1];x+=2)for(let y=ys[0];y+h<=ys[1];y+=2){const a=r.patch(x,y,w,h);if(!a)continue;const v=score(a);if(v>0&&(!best||v>best.score))best={...a,score:v};}return best;
 }
 const feature=(role,view,p,extra={})=>({role,view,box:{left:round(p.x/W),top:round(p.y/H),width:round(p.w/W),height:round(p.h/H)},rgb:p.rgb,evidence:'contrast/colour cue; review required',...extra});
 function darkBand(r,view,role,region,windowReference=null){
   const p=bestRect(r,{...region,score:a=>a.dark>=.72&&r.level-a.l>=25&&a.ring-a.l>=7&&(!r.exact||role!=='grille'||a.strongDark>=.9)&&(!windowReference||dist(chroma(a.rgb),chroma(windowReference))<=.065)?(a.dark*20+(r.level-a.l)*.15+(a.ring-a.l)*.45+Math.sqrt(a.w*a.h)*.65+(r.exact&&role==='grille'?a.strongDark*30:0)):0});return p?feature(role,view,p):null;
 }
 // Dark saturated paint can be nearly as dim as its glazing. A fallback
 // requires exact foreground, a coherent quiet-colour patch, strong
 // scale-independent colour separation from paint and a local boundary
 // whose ring trends toward the actual body colour. Brightness alone
 // cannot trigger it, and the ordinary cue always takes priority.
 const chroma=c=>{const n=c.reduce((a,b)=>a+b,0);return n>0?c.map(v=>v/n):[0,0,0];};
 function chromaWindow(r,view,role,region,windowReference=null){if(!r.exact||Math.max(...r.paint)-Math.min(...r.paint)<50)return null;
   const paint=chroma(r.paint),p=bestRect(r,{...region,score:a=>{const colour=chroma(a.rgb),ring=chroma(a.ringRGB),separation=dist(colour,paint),boundary=dist(colour,ring);return (!windowReference||dist(chroma(a.rgb),chroma(windowReference))<=.065)&&a.quiet>=.9&&a.diff>=35&&a.l>=20&&a.l<=115&&separation>=.13&&boundary>=.045&&dist(a.rgb,a.ringRGB)>=12&&dist(ring,paint)+.03<separation?(separation*40+boundary*50+a.quiet*10+Math.sqrt(a.w*a.h)*1.2):0;}});
   return p?feature(role,view,p,{signature:'isolated-upper-chromatic-colour'}):null;
 }
 function pair(r,view,role,grille=null,thin=false){
   let best=null;
   for(const w of [5,7,9,11,13])for(const h of thin?[2,3]:[4,6,8,10,12])for(let x=4;x+w<=25;x+=2)for(let y=24;y+h<=50;y+=thin?1:2){
     if(grille&&Math.abs((y+h/2)/H-(grille.box.top+grille.box.height/2))>.12)continue;const a=r.patch(x,y,w,h),b=r.patch(W-x-w,y,w,h);if(!a||!b)continue;
     if(thin){
       const boundary=p=>{
         const upper=r.patch(p.x,p.y-2,p.w,2),lower=r.patch(p.x,p.y+p.h,p.w,2);
         return upper&&lower&&Math.min(dist(p.rgb,upper.rgb),dist(p.rgb,lower.rgb))>=35&&p.diff>=28;
       };
       if(!boundary(a)||!boundary(b))continue;
     }
     let score;
     if(role==='rear-lamp'){
       if(a.red<(thin?.85:.48)||b.red<(thin?.85:.48)||a.diff<40||b.diff<40)continue;
       score=(a.red+b.red)*25+Math.sqrt(w*h)*1.8-Math.abs(a.red-b.red)*12;
     }else{
       // Neutral lamp-like patches must differ from body paint and their
       // surrounding fascia on both sides. No brightness-only assumption.
       if(Math.min(a.neutral,b.neutral)<(thin?.85:.68)||Math.min(a.diff,b.diff)<24||Math.min(a.contrast,b.contrast)<9||Math.abs(a.l-b.l)>55||Math.min(a.l,b.l)<58||(r.exact&&Math.min(a.distinctNeutral,b.distinctNeutral)<.88))continue;
       score=(a.neutral+b.neutral)*18+(r.exact?(a.distinctNeutral+b.distinctNeutral)*15:0)+Math.min(a.contrast,b.contrast)*.8+Math.min(a.diff,b.diff)*.08+Math.sqrt(w*h)*.6-Math.abs(a.l-b.l)*.3;
     }
     if(!best||score>best.score)best={a,b,score};
   }
   return best?[feature(role,view,best.a,{pair:'image-left',...(thin?{signature:'thin-lamp-pair'}:{})}),feature(role,view,best.b,{pair:'image-right',...(thin?{signature:'thin-lamp-pair'}:{})})]:[];
 }
 // A thin red band crossing the centre of a rear view is a different
 // image-space signature from two separated red patches. Require local
 // contrast at both vertical boundaries and evidence in each lateral slice.
 function rearLightBar(r){
   let best=null;
   for(const w of [40,44,48,52,56,60,64,68])for(const h of [2,3,4,5])for(let y=24;y+h<=50;y++){
     const x=(W-w)/2,p=r.patch(x,y,w,h);if(!p||p.red<.85||p.diff<40)continue;
     const ranges=[0,1,2,3,4,5,6,7].map(i=>[x+Math.floor(i*w/8),x+Math.floor((i+1)*w/8)]);
     if(!ranges.every(([a,b])=>{
       const band=r.patch(a,y,b-a,h),upper=r.patch(a,y-2,b-a,2),lower=r.patch(a,y+h,b-a,2);
       return band&&upper&&lower&&band.red>=.78&&band.diff>=40&&Math.min(dist(band.rgb,upper.rgb),dist(band.rgb,lower.rgb))>=38&&upper.red<=.4&&lower.red<=.4;
     }))continue;
     // A centre gap is not a continuous signature even if the overall
     // red fraction is high. Check every normalised image column.
     let minColumn=1;
     for(let z=x;z<x+w;z++){const col=r.patch(z,y,1,h);minColumn=Math.min(minColumn,col?.red||0);}
     if(minColumn<.6)continue;
     const score=w*.9+p.red*10+p.diff*.03+h*.6;
     if(!best||score>best.score)best={x,y,w,h,score};
   }
   if(!best)return [];
   const {x,y,w,h}=best,half=w/2,a=r.patch(x,y,half,h),b=r.patch(W/2,y,half,h),signature='continuous-rear-light-bar';
   return [feature('rear-lamp','rear',a,{pair:'image-left',signature}),feature('rear-lamp','rear',b,{pair:'image-right',signature})];
 }
 // Long, thin, centred contrast cue below the lamps; never infer a
 // bumper from a bright uniform body or from a single asymmetric patch.
 function bumper(r,view,lamps){
   const ymin=lamps.length?Math.max(43,Math.ceil(Math.max(...lamps.map(f=>f.box.top+f.box.height))*H)):43;
   const p=bestRect(r,{xs:[4,76],ys:[ymin,60],widths:[36,44,52,60,68],heights:[2,3,4,5],score:a=>Math.abs(a.x+a.w/2-W/2)<=3&&a.neutral>=.90&&(!r.exact||a.distinctNeutral>=.92)&&a.diff>=26&&a.contrast>=14&&(a.l>=85||a.dark>=.85)?a.contrast*.8+a.diff*.12+a.w*.3:0});
   return p?feature(view+'-bumper',view,p):null;
 }
 function inspect({side=null,front=null,rear=null,paint}={}){
   const records=[],missing=[];
   const source=(v)=>v&&raster(v.pixels,v.profile,paint);
   const s=source(side),f=source(front),r=source(rear);
   if(s){let box=bestRect(s,{xs:[20,70],ys:[2,27],widths:[12,16,20,24,28],heights:[6,8,11,14],score:a=>a.diff>32&&s.level-a.l>15&&(a.dark>.45||a.ringDark>.12)&&(a.neutral>.5||a.dark>.65)?a.diff*.25+a.dark*10+a.ringDark*15+Math.sqrt(a.w*a.h)*1.2:0});
     // Through-view or reflected windows can be brighter than dark paint.
     // Require a neutral, contrasting upper cabin patch, not brightness alone.
     if(!box&&s.level<125)box=bestRect(s,{xs:[30,57],ys:[4,20],widths:[12,16,20,24],heights:[6,8,10,12],score:a=>a.neutral>=.82&&Math.max(...a.rgb)-Math.min(...a.rgb)<=24&&a.l-s.level>=20&&a.diff>=32&&a.contrast>=9?a.diff*.18+a.contrast*.75+Math.sqrt(a.w*a.h):0});
     // Narrow leading cabin glazing on long-roof vans can lie entirely
     // outside the usual central search. Only try this if no existing cue,
     // an exact foreground is supplied, and painted body chroma is distinct.
     if(!box&&s.exact&&Math.max(...paint)-Math.min(...paint)>=50)box=bestRect(s,{xs:[9,39],ys:[3,28],widths:[6,8,10,12],heights:[6,8,10,12,14],score:a=>a.diff>=60&&s.level-a.l>=30&&a.dark>=.97&&a.ring-a.l>=8&&a.quiet>=.97?a.diff*.2+a.dark*10+(a.ring-a.l)*.4+Math.sqrt(a.w*a.h):0});
     if(box)records.push(feature('side-window','side',box));else {const cand=chromaWindow(s,'side','side-window',{xs:[12,70],ys:[2,27],widths:[8,12,16,20,24,28],heights:[6,8,11,14]});if(cand)records.push(cand);else missing.push('side-window');}}
   else missing.push('side-window');
   for(const [view,img] of [['front',f],['rear',r]]){
     const window=view==='front'?'windscreen':'rear-window',lamp=view==='front'?'headlight':'rear-lamp';
     if(!img){missing.push(window,lamp,view+'-bumper');if(view==='front')missing.push('grille');continue;}
     // Rear dark trim can resemble glass. With two independent exact masks,
     // demand colour-ratio compatibility with the observed front cue. This
     // is conservative: genuine differently tinted/reflected glass may be
     // withheld instead of being guessed.
     const windowReference=view==='rear'&&img.exact&&f?.exact?records.find(x=>x.role==='windscreen')?.rgb:null;
     // A weak rear-only chromatic fallback can be open-cabin trim. If another
     // exact observed view is present, require its independently extracted
     // cabin colour, and preserve the existing front-colour preference.
     const needsCorroboration=view==='rear'&&img.exact&&(f?.exact||s?.exact);
     const fallbackReference=windowReference||(view==='rear'&&img.exact&&s?.exact?records.find(x=>x.role==='side-window')?.rgb:null);
     const windowRegion={xs:[12,68],ys:[3,28],widths:[16,22,30,38,46],heights:[6,9,12,15]},a=darkBand(img,view,window,windowRegion,windowReference)||((!needsCorroboration||fallbackReference)?chromaWindow(img,view,window,{...windowRegion,widths:[10,16,22,30,38,46],heights:[4,6,9,12,15]},fallbackReference):null);
     if(a)records.push(a);else missing.push(window);
     const grille=view==='front'?darkBand(img,view,'grille',{xs:[15,65],ys:[24,48],widths:[18,26,34,42],heights:[4,6,9,12]}):null;
     const bar=view==='rear'?rearLightBar(img):[],thin=bar.length?[]:pair(img,view,lamp,grille,true),lamps=bar.length?bar:thin.length?thin:pair(img,view,lamp,grille);if(lamps.length)records.push(...lamps);else missing.push(lamp);
     if(view==='front'){if(grille)records.push(grille);else missing.push('grille');}
     const trim=bumper(img,view,lamps);if(trim)records.push(trim);else missing.push(view+'-bumper');
   }
   return {schema:'technic-car-feature-cues-v1',features:records,missing,scope:'Approximate image-space contrast and colour landmarks from selected orthogonal views; no semantic recognition, independent measurement or physical fit claim.',physicalFitCertified:false};
 }
 // Revisit the two end-window cues only after the cabin silhouette is
 // established. A dark stripe below the actual transition is not glass.
 function endWindows(layout,{front=null,rear=null,paint}={}){
   const d=layout.dimensions,g=layout.mount?.groundPlaneStuds,plan=layout.cabinBodywork?.plan,features=[],missing=[];let frontColour=null;
   for(const [view,img] of [['front',front],['rear',rear]]){
     const role=view==='front'?'windscreen':'rear-window',reg=plan?.regions?.find(r=>r.role===role);
     if(!reg||reg.cabinWidth?.sourceView!==view||!plan.widthEvidence?.sourceViews?.includes(view)||!img||!Number.isFinite(g)||!Number.isFinite(d?.heightStuds)||d.heightStuds<=0){missing.push(role);continue;}
     const r=raster(img.pixels,img.profile,paint);if(!r){missing.push(role);continue;}
     const lo=clamp(Math.floor((1-(reg.crest[1]-g)/d.heightStuds)*H),0,27),hi=clamp(Math.ceil((1-(reg.foot[1]-g)/d.heightStuds)*H),0,35);
     if(hi-lo<4){missing.push(role);continue;}
     const p=bestRect(r,{xs:[8,72],ys:[lo,hi],widths:[20,26,32,38,44,50,56],heights:[4,6,8,10,12,14,16],score:a=>{
       if(Math.abs(a.x+a.w/2-W/2)>5||a.diff<25||(view==='rear'&&r.exact&&frontColour&&dist(chroma(a.rgb),chroma(frontColour))>.065))return 0;
       const dark=a.dark>=.65&&r.level-a.l>=19,neutral=a.neutral>=.82&&Math.max(...a.rgb)-Math.min(...a.rgb)<=35&&Math.abs(a.l-r.level)>=18;
       if((!dark&&!neutral)||a.contrast<5)return 0;
       return Math.sqrt(a.w*a.h)*2.8+a.contrast*.45+a.diff*.15-Math.abs(a.x+a.w/2-W/2)*2;
     }});
     if(p){if(view==='front'&&r.exact)frontColour=p.rgb;features.push(feature(role,view,p,{basis:'contrast within accepted side-derived cabin height'}));}else missing.push(role);
   }
   return {schema:'technic-car-end-window-cues-v1',features,missing,physicalFitCertified:false};
 }
 return Object.freeze({inspect,endWindows});
});


/* Original large-car dimensional study and connected liftarm base.
 * Wheel/rim candidates are reference envelopes, NEVER placed or counted as parts.
 * All dimensions are in studs unless explicitly labelled mm. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-photo-model'):root.TechnicCarPhoto,local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicCarScale=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(Core,M,C){
 'use strict';
 const round=n=>Math.round(n*100)/100,half=n=>Math.round(n*2)/2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
 const source=id=>'https://library.ldraw.org/parts/'+id;
 const catalog=Object.freeze([
   {tyre:'30648',rim:'55982',diameterMm:24,widthMm:14,rimDiameterMm:18,source:'https://library.ldraw.org/parts/list?tableSearch=30648.dat',basis:'existing compact nominal pair'},
   {tyre:'15413',rim:'56145',diameterMm:49.5,widthMm:20,rimDiameterMm:30.4,source:'https://www.bricklink.com/catalogItemInv.asp?P=56145c05',basis:'catalogue assembled pair'},
   {tyre:'41897',rim:'41896',diameterMm:56,widthMm:28,rimDiameterMm:43.2,source:source(8165),basis:'LDraw assembled pair; three-pin rim'},
   {tyre:'44771',rim:'44772',diameterMm:68.8,widthMm:36,rimDiameterMm:56,source:source(8806),basis:'LDraw fitting reference; three-pin rim'},
   {tyre:'2997',rim:'44772',diameterMm:81.6,widthMm:34,rimDiameterMm:56,source:'https://www.bricklink.com/v2/catalog/catalogitem.page?P=44772',basis:'catalogue compatible pair; three-pin rim'}
 ].map(Object.freeze));
 const sizes=Object.freeze({'wheel-56':56,'wheel-81':81.6,'1:12':12,'1:8':8});
 const beamIds={3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'};
 function segments(n){
   const best=Array(n+1).fill(null);best[0]=[];
   for(let i=1;i<=n;i++)for(const p of [15,13,11,9,7,5])if(i>=p&&best[i-p]&&(!best[i]||best[i-p].length+1<best[i].length))best[i]=[...best[i-p],p];
   if(!best[n])throw Error('The rail length cannot be represented with the supported liftarms.');return best[n];
 }
 function plan(profile,wheels,{mode='wheel-81',realLengthMm=null,realWidthMm=null,frontView=null,topView=null,topReverse=false,endWidthRatio=null,colour=profile?.colour,frontEnd='left'}={}){
   if(!Object.hasOwn(sizes,mode))throw Error('Select a supported scale mode.');
   if(profile?.schema!=='technic-car-side-photo-v1'||!profile.bounds||!Array.isArray(profile.top)||!Array.isArray(profile.bottom)||profile.top.length!==profile.bounds.width||profile.bottom.length!==profile.bounds.width)throw Error('Analyse a car photo first.');
   if(!Array.isArray(colour)||colour.length!==3||colour.some(n=>!Number.isInteger(n)||n<0||n>255))throw Error('Invalid preview paint.');
   if(!['left','right'].includes(frontEnd))throw Error('Choose the front end of the car.');
   // Reuse reference validation and disagreement policy from compact engine, not its size cap.
   const refs=Core.proportions(profile,wheels,{frontView,topView,topReverse,endWidthRatio}),b=profile.bounds;
   const measured=mode.startsWith('1:');
   if(realLengthMm!==null&&(!Number.isFinite(realLengthMm)||realLengthMm<1500||realLengthMm>9000))throw Error('Enter full-size car length between 1500 and 9000 mm, or leave it blank for wheel-based scaling.');
   if(realWidthMm!==null&&(!Number.isFinite(realWidthMm)||realWidthMm<900||realWidthMm>3500))throw Error('Enter full-size overall width between 900 and 3500 mm.');
   if(realWidthMm!==null&&realLengthMm===null)throw Error('Enter actual car length as well as width to establish a width ratio.');
   if(measured&&realLengthMm===null)throw Error('Enter the actual overall car length in millimetres for a true 1:' + sizes[mode] + ' scale target.');
   const fixedDiameter=measured?null:sizes[mode],idealLength=measured?realLengthMm/sizes[mode]/8:b.width/wheels.diameter*fixedDiameter/8,
     length=Math.round(idealLength),scale=length/b.width,idealWheelMm=wheels.diameter*idealLength/b.width*8;
   if(length<18||length>100)throw Error('The target is outside this 18–100 stud chassis generation range. Choose the other scale mode or check the wheel markings.');
   const wheel=measured?catalog.reduce((a,c)=>Math.abs(c.diameterMm-idealWheelMm)<Math.abs(a.diameterMm-idealWheelMm)?c:a):catalog.find(c=>c.diameterMm===fixedDiameter);
   const radius=wheel.diameterMm/16,tyreWidth=wheel.widthMm/8,height=b.height*scale;
   const desiredAxles=[wheels.leftX,wheels.rightX].map(x=>(x-b.left+.5)*scale),axles=desiredAxles.map(half);
   if(axles[1]-axles[0]<=radius*2)throw Error('Selected tyres would overlap longitudinally. Check the wheel landmarks or choose a different scale.');
   const widthFromFront=frontView?(endWidthRatio??frontView.bounds.width/frontView.bounds.height)*height:null,
     widthFromTop=topView?topView.bounds.height/topView.bounds.width*length:null;
   if(!refs.consistent&&realWidthMm===null)throw Error('Front and overhead reference widths disagree by more than 22%. Correct the photos or supply measured car length and width.');
   const widthMethod=realWidthMm!==null?'user-entered width/length ratio':widthFromTop!==null&&widthFromFront!==null?(endWidthRatio!==null?'mean of corroborated end and overhead silhouette estimates':'mean of front and overhead silhouette estimates'):widthFromTop!==null?'overhead silhouette ratio':widthFromFront!==null?(endWidthRatio!==null?'corroborated front and rear silhouette ratios':'front silhouette ratio'):'assumed width of 42% of length; not measured';
   const targetWidth=realWidthMm!==null?(measured?realWidthMm/sizes[mode]/8:realWidthMm/realLengthMm*length):widthFromTop!==null&&widthFromFront!==null?(widthFromTop+widthFromFront)/2:widthFromTop??widthFromFront??length*.42;
   const width=half(targetWidth),wheelZ=width/2-tyreWidth/2;
   // Bounds belong to the vehicle, not to a particular rail architecture.
   if(width>52||width<7)throw Error('The overall width is outside the supported layout range; no supported chassis span at this scale.');
   // Reference traces retain actual side silhouette and overhead breadth; these
   // are future bodywork targets and NOT invented surface or part placements.
   const stations=Array.from({length:length+1},(_,i)=>{
     const a=clamp(Math.floor(i/length*b.width),0,b.width-1),t=profile.top[a],bottom=profile.bottom[a];
     if(!Number.isFinite(t)||!Number.isFinite(bottom)||t<b.top||bottom>b.bottom||bottom<t)throw Error('The source silhouette has an invalid profile station.');
     let planWidth=width;
     if(topView){
       const j=clamp(Math.floor(i/length*topView.bounds.width),0,topView.bounds.width-1),column=topView.columns[topReverse?topView.bounds.width-1-j:j];
       if(!column||!Number.isFinite(column.max-column.min)||column.max<column.min)throw Error('Invalid overhead profile station.');
       // Preserve the measured relative taper; width is anchored by the selected overall width.
       planWidth=(column.max-column.min+1)/topView.bounds.height*width;
     }
     return {x:i,top:round((b.bottom-t)*scale),bottom:round((b.bottom-bottom)*scale),planWidth:round(planWidth)};
   });
   const warnings=[];
   if(realWidthMm===null&&!frontView&&!topView)warnings.push('Overall width is an assumption until a front/overhead view or actual dimensions are supplied.');
   if(!refs.consistent)warnings.push('Front and overhead width estimates disagree; the measured width ratio takes precedence.');
   const diameterError=(wheel.diameterMm-idealWheelMm)/idealWheelMm;
   if(Math.abs(diameterError)>.10)warnings.push('Nearest documented tyre diameter differs from the target by over 10%; check wheel proportions before designing arches.');
   if(axles[0]-radius<0||axles[1]+radius>length)warnings.push('The proposed tyre circle extends past the target car length.');
   const referenceMeta=r=>r?{view:r.view,bounds:{...r.bounds},imageSize:r.imageSize.slice()}:null;
   return {schema:'technic-car-scale-plan-v1',mode,source:{imageSize:profile.imageSize.slice(),bounds:{...b},wheels:{...wheels},frontView:referenceMeta(frontView),topView:referenceMeta(topView),topReverse:!!topView&&!!topReverse,frontEnd},
     scale:{method:measured?'actual length / requested scale':'selected nominal tyre diameter; no claimed exact scale',requestedRatio:measured?sizes[mode]:null,actualLengthMm:realLengthMm,actualWidthMm:realWidthMm,idealLengthStuds:round(idealLength),gridLengthErrorMm:round((length-idealLength)*8),effectiveRatio:realLengthMm!==null?round(realLengthMm/(length*8)):null},
     dimensions:{lengthStuds:length,lengthMm:length*8,overallWidthStuds:width,overallWidthMm:width*8,heightStuds:round(height),heightMm:round(height*8),wheelbaseStuds:round(axles[1]-axles[0]),wheelbaseMm:round((axles[1]-axles[0])*8),sourceWheelbaseStuds:round(desiredAxles[1]-desiredAxles[0]),sourceAxlesStuds:desiredAxles.map(round),axlesStuds:axles,frontOverhangStuds:frontEnd==='left'?axles[0]:length-axles[1],rearOverhangStuds:frontEnd==='left'?length-axles[1]:axles[0],trackStuds:round(wheelZ*2)},
     wheelProposal:{...wheel,idealDiameterMm:round(idealWheelMm),diameterErrorPercent:round(diameterError*100),radiusStuds:radius,widthStuds:tyreWidth,centres:axles.flatMap(x=>[-1,1].map(s=>[x,radius,s*wheelZ])),mounted:false},
     target:{stations,widthMethod,sourceWidthStuds:round(targetWidth),frontWidthStuds:widthFromFront===null?null:round(widthFromFront),topWidthStuds:widthFromTop===null?null:round(widthFromTop),topWidthMethod:topView?'symmetric from overhead silhouette; width scaled to selected target':'constant assumed outline, not a reconstruction',colourPreviewOnly:colour.slice()},
     warnings,scope:'Dimensional vehicle plan only. Nominal wheel proposals and image contours are guides, not parts or structural validation.',physicalFitCertified:false,buildabilityPromoted:false};
 }
 // The old rail builder is now a consumer of the dimensional plan. It does
 // not mutate the input; future chassis layouts can use the same plan.
 function build(plan){
   const d=plan?.dimensions,w=plan?.wheelProposal,stations=plan?.target?.stations;
   if(plan?.schema!=='technic-car-scale-plan-v1'||!Number.isInteger(d?.lengthStuds)||d.lengthStuds<18||d.lengthStuds>100||!Number.isFinite(d.overallWidthStuds)||d.overallWidthStuds<7||d.overallWidthStuds>52||!Array.isArray(d.axlesStuds)||d.axlesStuds.length!==2||d.axlesStuds.some(a=>!Number.isFinite(a)||!Number.isInteger(2*a))||d.axlesStuds[0]>=d.axlesStuds[1]||d.axlesStuds.some(a=>a<0||a>d.lengthStuds)||!Number.isFinite(w?.radiusStuds)||!Number.isFinite(w?.widthStuds)||w.radiusStuds<=0||w.widthStuds<=0||!Array.isArray(stations)||stations.length!==d.lengthStuds+1||stations.some((s,i)=>s?.x!==i||!Number.isFinite(s.top)||!Number.isFinite(s.bottom)||!Number.isFinite(s.planWidth))||!Array.isArray(plan.warnings))throw Error('A valid dimensional vehicle plan is required.');
   const length=d.lengthStuds,width=d.overallWidthStuds,radius=w.radiusStuds,tyreWidth=w.widthStuds,axles=d.axlesStuds,
     wheelZ=width/2-tyreWidth/2,inner=width-2*tyreWidth,railWidth=[15,13,11,9,7,5,3].find(w=>w<=inner-1);
   if(!railWidth)throw Error('The selected tyre widths leave no supported chassis span plus a nominal half-stud gap on both sides. Check the actual width or choose another scale.');
   const railHalf=(railWidth-1)/2,railY=Math.max(1,Math.floor(radius*2)/2),warnings=plan.warnings.slice();
   const railLength=length-2,spans=segments(railLength),placements=[],seams=[];
   const add=(id,part,position,along=[1,0,0])=>placements.push({id,part,position,axis:[0,1,0],along,colour_key:'unspecified'});
   let x=1;
   for(let j=0;j<spans.length;j++){
     for(const side of [-1,1])add('rail-'+side+'-'+j,beamIds[spans[j]],[x,railY,side*railHalf]);
     x+=spans[j];if(j<spans.length-1)seams.push(x);
   }
   for(const [j,s] of seams.entries())for(const side of [-1,1]){
     add('splice-'+side+'-'+j,beamIds[5],[s-2,railY+1,side*railHalf]);
     for(let d=-2;d<=1;d++)add('splice-pin-'+side+'-'+j+'-'+d,'2780',[s+d,railY+.5,side*railHalf]);
   }
   // The upper crossmembers may not overlap the splice bridges.
   const free=Array.from({length:railLength},(_,i)=>i+1).filter(x=>seams.every(s=>x<s-2||x>s+2));
   const crossAt=[];
   for(const t of [1,...axles,(length-1)/2,length-2]){
     const opts=free.filter(x=>!crossAt.includes(x));
     if(opts.length)crossAt.push(opts.reduce((a,c)=>Math.abs(c-t)<Math.abs(a-t)?c:a));
   }
   crossAt.sort((a,b)=>a-b);
   for(const x of crossAt){
     add('cross-'+x,beamIds[railWidth],[x,railY+1,-railHalf],[0,0,1]);
     for(const side of [-1,1])add('cross-pin-'+x+'-'+side,'2780',[x,railY+.5,side*railHalf]);
   }
   const clean=M.validate(placements),validation=C.validateAssembly(clean);
   if(!validation.ok)throw Error('A connected nominal chassis could not be produced; no parts list was emitted.');
   const high=stations.filter(s=>s.x>=1&&s.x<=length-2&&s.top<railY+1.5).length;
   if(high)warnings.push('The upper chassis plane exceeds the side target at '+high+' stations; revisit ride height or end rail geometry before cladding.');
   const narrow=stations.filter(s=>s.x>=1&&s.x<=length-2&&s.planWidth<railWidth).length;
   if(narrow)warnings.push('The chassis is wider than the overhead target at '+narrow+' stations; tapered rails may be needed.');

   const copy=JSON.parse(JSON.stringify(plan));
   return {...copy,schema:'technic-car-scale-layout-v1',
     dimensions:{...copy.dimensions,railWidthStuds:railWidth,railLengthStuds:railLength,railYStuds:railY},
     wheelProposal:{...copy.wheelProposal,nominalEnvelopeGapStuds:round((inner-railWidth)/2)},
     placements:clean,bom:M.bom(clean),validation,warnings,scope:'Connected nominal liftarm chassis base only. Reference wheel envelopes and photo traces are not LEGO part placements or a completed body. No wheel hub, steering, suspension, drivetrain, physical fit, structural load or actual purchase verification.'};
 }
 function generate(profile,wheels,options){return build(plan(profile,wheels,options));}
 // Independent guide lines (no part identities / picking / BOM / fit status).
 function guides(c){
   const d=c.dimensions,w=c.wheelProposal,s=c.target.stations,side=[],tyres=[],line=(g,a,b)=>g.push([a,b]);
   for(let i=1;i<s.length;i++){
     const a=s[i-1],b=s[i];
     for(const k of ['top','bottom'])line(side,[a.x,a[k],0],[b.x,b[k],0]);
     for(const sign of [-1,1])line(side,[a.x,w.radiusStuds,sign*a.planWidth/2],[b.x,w.radiusStuds,sign*b.planWidth/2]);
   }
   for(const a of [s[0],s.at(-1)]){line(side,[a.x,a.top,0],[a.x,a.bottom,0]);line(side,[a.x,w.radiusStuds,-a.planWidth/2],[a.x,w.radiusStuds,a.planWidth/2]);}
   for(const [x,y,z] of w.centres){
     const outer=z+Math.sign(z)*w.widthStuds/2,inner=z-Math.sign(z)*w.widthStuds/2;
     for(let i=0;i<32;i++){
       const a=i*Math.PI/16,b=(i+1)*Math.PI/16,point=(t,zz,r=w.radiusStuds)=>[x+Math.cos(t)*r,y+Math.sin(t)*r,zz];
       for(const zz of [outer,inner])line(tyres,point(a,zz),point(b,zz));
       line(tyres,point(a,outer,w.rimDiameterMm/16),point(b,outer,w.rimDiameterMm/16));
       if(i%8===0)line(tyres,point(a,outer),point(a,inner));
     }
   }
   return [{colour:[.18,.82,.76],lines:side},{colour:[1,.65,.16],lines:tyres}];
 }
 return Object.freeze({catalog,plan,build,generate,guides,segments});
});

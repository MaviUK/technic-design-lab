/* Held-out paint and absent-detail controls; truth never enters inspection. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),Core=require('../car-photo-model'),F=require('./original-mesh-vehicle-fixtures'),Prior=require('../car-feature-reference-before-narrow'),Next=require('../car-feature-reference');
const output=process.argv[2];A(output);
const cases=[
 ['pickup',[177,94,46],true],['pickup',[203,71,42],true],['pickup',[148,42,35],false],['pickup',[181,45,40],false],['pickup',[144,109,101],false],['pickup',[35,43,49],false],
 ['van',[204,146,57],true],['van',[39,116,170],true],['van',[172,68,38],false],['van',[190,190,190],false]
],rows=[],sha=x=>crypto.createHash('sha256').update(x).digest('hex');
for(const [name,paint,required] of cases)for(const absent of [false,true]){
 const mesh=F.mesh(name),role=name==='pickup'?'rear-lamp':'side-window',truth=role==='side-window'?'glass':'rear-lamp';
 mesh.config={...mesh.config,paint};
 // Repaint matching triangles instead of changing the silhouette, so these
 // controls cannot be solved from the shape alone.
 if(absent)mesh.triangles=mesh.triangles.map(t=>({...t,role:t.role===truth?'paint':t.role}));
 const refs={},source={};
 for(const [view,k] of name==='pickup'?[['left','side'],['rear','rear']]:[['left','side']]){
  const img=F.render(mesh,view),pixels={width:img.width,height:img.height,data:img.data},p=Core.analyse(pixels,{view:k==='rear'?'front':k,includeMask:true});
  A.deepEqual(p.foregroundMask,img.mask);refs[k]={pixels,profile:Core.foregroundRuns.attach(p)};source[k]={img,sha:sha(pixels.data)};
 }
 const observed={...refs,paint:refs.side.profile.colour},old=Prior.inspect(observed),next=Next.inspect(observed),before=old.features.filter(v=>v.role===role),after=next.features.filter(v=>v.role===role);
 function score(c){const b=refs[c.view].profile.bounds,r=source[c.view].img,id=r.roleNames.indexOf(truth),box=c.box;let hit=0,n=0,target=0;for(let y=b.top;y<=b.bottom;y++)for(let x=b.left;x<=b.right;x++){const i=y*r.width+x,is=r.roleMap[i]===id,u=(x-b.left+.5)/b.width,v=(y-b.top+.5)/b.height;if(is)target++;if(u>=box.left&&u<box.left+box.width&&v>=box.top&&v<box.top+box.height){n++;if(is)hit++;}}return {precision:n?hit/n:null,coverage:target?hit/target:null};}
 const previous=before.map(score),current=after.map(score),introduced=after.filter(c=>!before.some(x=>JSON.stringify(x)===JSON.stringify(c))).map(score);
 if(absent)A.equal(after.length,0,'Absent-detail control produced a false cue');
 else{
  if(required){A.equal(before.length,0);A.equal(after.length,name==='pickup'?2:1);A(current.every(v=>v.precision>=.9&&v.coverage>=.2));}
  if(before.length&&previous.every(v=>v.precision>=.9))A.deepEqual(after,before,'Previously accurate cue must stay identical');
  A(introduced.every(v=>v.precision>=.9),'New cue not supported by held-out pixels');
 }
 for(const [k,r] of Object.entries(source)){A.equal(sha(refs[k].pixels.data),r.sha);}
 const row={name,paint,observedPaint:observed.paint,absent,required,role,previous,current,introduced,physicalFitCertified:false};rows.push(row);console.log('SHARED_MESH_COLOUR_HOLDOUT '+JSON.stringify(row));
}
const report={schema:'original-mesh-colour-holdout-v1',cases:rows,requiredRecovered:rows.filter(r=>!r.absent&&r.required&&r.current.length>0).length,falseAdded:rows.filter(r=>r.absent&&r.current.length>0).length,semanticRecognitionCertified:false,physicalFitCertified:false};A.equal(report.requiredRecovered,4);A.equal(report.falseAdded,0);
fs.mkdirSync(P.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2));console.log('SHARED_MESH_COLOUR_SUMMARY '+JSON.stringify({...report,cases:undefined}));
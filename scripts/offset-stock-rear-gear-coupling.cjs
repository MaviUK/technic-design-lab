/* Run over the same five original synthetic photo chassis, never a
 * protected model, and use the pinned native source mesh bundle. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),H=require('node:crypto'),C=require('../connections'),B=require('../cad-bridge'),Mount=require('../car-wheel-mount'),Scale=require('../car-scale-model'),Core=require('../car-photo-model'),F=require('./original-mesh-vehicle-fixtures'),G=require('../car-offset-stock-rear-gear-coupling'),Tooth=require('../car-offset-rear-gear-section'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash');
const names=['hatchback','van','pickup','coupe','estate'],out=process.argv[2],rows=[];
(async()=>{
 A(out);fs.mkdirSync(out,{recursive:true});
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),clash=Clash.create(meshes);
 A(meshes.has('4019'));const tooth=Tooth.scan(meshes.get('4019'));console.log('REAR_GEAR_TOOTH_SECTION '+JSON.stringify(tooth));fs.writeFileSync(P.join(out,'gear-tooth-section.json'),JSON.stringify(tooth));
 for(const name of names){
  const g=F.mesh(name),p={};
  for(const [view,key,type] of [['left','side','side'],['front','front','front'],['top','top','top']]){const im=F.render(g,view,{background:'studio'});p[key]=Core.analyse({width:im.width,height:im.height,data:im.data},{view:type,includeMask:true});}
  const plan=Scale.plan(p.side,p.side.wheels,{mode:'1:8',frontEnd:'left',realLengthMm:Math.round(g.config.length*1000),realWidthMm:Math.round(g.config.width*1000),topView:p.top,frontView:p.front}),base=Mount.attach(Scale.build(plan)),snapshot=JSON.stringify(base),result=G.build(base);
  A(result&&C.validateAssembly(result.placements).ok&&B.audit(result.placements).complete&&B.verifyRoundTrip(result.placements).unchanged);A.equal(result.added.length,27);A.equal(result.gearMates.length,2);A.equal(result.shaftBearing.length,4);A.equal(JSON.stringify(base),snapshot);A.deepEqual(result.placements.slice(0,base.placements.length),base.placements);A.equal(result.nominalRatio,1);
  const bad={...base,mount:{...base.mount,mounts:base.mount.mounts.map(m=>({...m,bearingCentresStuds:[-2,-6]}))}};A.equal(G.build(bad),null);
  const screen=clash.screen(base.placements,result.placements);
  const native=B.exportModel(result.placements);
  const row={name,originalParts:base.placements.length,parts:result.placements.length,originalMatesPreserved:result.originalMatesPreserved,gearMates:result.gearMates,shaftBearing:result.shaftBearing,nominalRatio:result.nominalRatio,differential:false,exactNonMatingScreen:screen,cardinalToothSectionsClear:tooth.exactCardinalNoOverlap,...G.flags};rows.push(row);
  fs.writeFileSync(P.join(out,name+'-layout.json'),JSON.stringify({base,result,native}));fs.writeFileSync(P.join(out,name+'.ldr'),native.ldr);
  console.log('REAR_GEAR_BRIDGE '+JSON.stringify(row));
 }
 fs.writeFileSync(P.join(out,'rear-gear-bridge-report.json'),JSON.stringify({schema:'technic-five-original-photo-rear-gear-coupling-source-diagnostic-v1',rows,tooth,...G.flags}));
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
/* Source-screened two-axis coupons on all actual round interfaces.
 * No physical fit, running strength or market-colour certification. */
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),Pin=require('../car-source-pin-release'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access');
const [folder]=process.argv.slice(2),root=P.resolve(__dirname,'..'),r=require(P.resolve(folder,'profile.json')),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),add=(a,b,n=1)=>a.map((x,i)=>x+b[i]*n||0),raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),flags={physicalFitCertified:false,independentCADAccepted:false};
function profiles(all,mesh){const v=C.validateAssembly(all),records=new Map(B.exportModel(all).records.map(q=>[q.id,q])),placed=new Map(all.map(q=>[q.id,C.place(q)]));return v.mates.filter(m=>m.type==='pin-joint').map(m=>{const p=Pin.profile(records.get(m.shaft),records.get(m.host),placed.get(m.shaft),placed.get(m.host).ports[m.port],mesh);const {hostTriangles,pinTriangles,...q}=p;return q;});}
(async()=>{
 if(!r.definitions.length){fs.writeFileSync(P.join(folder,'coupons.json'),JSON.stringify({rows:[],...flags}));return;}
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n)))),clash=Clash.create(mesh);A.equal(mesh.size,103+r.definitions.length);const rows=[];
 for(const id of r.chunk.models){const part=raw('connector',id,[0,0,0],[0,0,1],[1,0,0]),placed=C.place(part),options=[],single=[];
  for(const p of placed.ports){const list=[];for(const sign of [-1,1]){let accepted=0,attempted=0,best=null;
    for(const along of dirs.filter(d=>dot(d,p.axis)===0))for(const n of [0,1]){const normal=p.axis.map(x=>x*sign),at=add(p.center,normal),host=raw('host-'+p.index,'43857',add(at,along,-n),normal,along),pin=raw('pin-'+p.index,'2780',add(p.center,normal,.5),normal,along),all=[part,host,pin],v=C.validateAssembly(all);if(!v.ok||v.components.length!==1||v.mates.length!==2||!B.verifyRoundTrip(all).unchanged)continue;
     attempted++;const proof=profiles(all,mesh);if(!proof.every(q=>q.valid)){best??={proof};continue;}const src=clash.screen([part],all);if(!src.eligible){best??={proof,source:src.nonMatingPositiveSurfaceIntersections};continue;}accepted++;list.push({all:[host,pin],sign,proof});best??={proof,source:[]};}
    single.push({port:p.index,sign,attempted,accepted,best});
   }options.push(list);
  }
  const pairs=[];for(let i=0;i<placed.ports.length;i++)for(let j=i+1;j<placed.ports.length;j++){if(Math.abs(dot(placed.ports[i].axis,placed.ports[j].axis))>.01)continue;let attempted=0,accepted=0,sample=null;
    for(const x of options[i])for(const y of options[j]){if(accepted>=3)break;const all=[part,...x.all,...y.all],v=C.validateAssembly(all);if(!v.ok||v.components.length!==1||v.mates.length!==4||!B.audit(all).complete||!B.verifyRoundTrip(all).unchanged)continue;
      attempted++;if(!clash.screen([part],all).eligible)continue;const a=await Access.review({id:'perpendicular-'+id+'-'+i+'-'+j,placements:all},()=>{});if(a.report.status!==Access.complete||a.report.stats.residualParts!==0||!a.chaptersLdr)continue;accepted++;sample??={placements:all,profiles:profiles(all,mesh),mates:v.mates,chapters:a.report.chapters.length,sourceEligible:true};
    }pairs.push({ports:[i,j],attempted,accepted,sample});}
  const eligible=single.every(q=>q.accepted>0)&&pairs.length>0&&pairs.every(q=>q.accepted>0),row={id,portCount:placed.ports.length,single,pairs,eligible,...flags};rows.push(row);console.log('PERPENDICULAR_PIN_COUPON '+JSON.stringify(row));
 }
 fs.writeFileSync(P.join(folder,'coupons.json'),JSON.stringify({rows,...flags},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});

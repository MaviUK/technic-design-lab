/* Approximate visible feature polygons manually marked on the licensed
 * real preview pixels. No badge, logo, registration or text is reproduced.
 * This is not semantic ground truth and the pitched end photos are not calibrated. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const dir=process.argv[2],polygons={
 side:[
  {role:'glass',points:[[132,115],[149,90],[181,80],[244,75],[241,128],[175,124],[138,120]]},
  {role:'glass',points:[[254,75],[324,73],[369,73],[386,136],[253,129]]},
  {role:'glass',points:[[414,74],[460,77],[507,88],[551,107],[600,141],[563,143],[544,128],[532,127],[527,140],[419,134]]},
  {role:'headlight',points:[[808,179],[831,183],[846,184],[845,199],[835,205],[820,198]]},
  {role:'rear-lamp',points:[[55,147],[66,128],[83,114],[80,131],[70,150],[78,163],[78,174],[59,174],[54,166]]}
 ],
 front:[
  {role:'glass',points:[[194,170],[212,126],[238,99],[289,91],[470,88],[502,98],[520,124],[542,169],[531,177],[202,177]]},
  {role:'headlight',points:[[101,294],[119,313],[151,332],[185,352],[191,363],[161,357],[129,344],[104,331]]},
  {role:'headlight',points:[[565,362],[580,344],[615,325],[643,301],[650,320],[643,339],[607,354],[578,365]]},
  {role:'grille',points:[[219,349],[544,348],[546,376],[537,401],[513,413],[448,420],[299,420],[250,414],[221,395]]}
 ],
 rear:[
  {role:'glass',points:[[187,121],[206,108],[260,103],[520,103],[574,110],[581,125],[563,155],[550,213],[510,225],[177,225],[179,188],[192,153]]},
  {role:'rear-lamp',points:[[106,235],[133,221],[151,190],[171,137],[184,123],[179,151],[165,195],[154,224],[139,246],[137,274],[111,272]]},
  {role:'rear-lamp',points:[[142,282],[172,284],[250,291],[215,305],[176,306],[146,297]]},
  {role:'rear-lamp',points:[[575,123],[590,140],[603,189],[620,225],[658,240],[667,272],[641,274],[618,269],[619,247],[604,226],[591,193]]},
  {role:'rear-lamp',points:[[509,291],[584,285],[617,282],[615,298],[588,304],[542,305]]}
 ]
};
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[];
for(const [view,regions] of Object.entries(polygons)){
 const meta=JSON.parse(fs.readFileSync(P.join(dir,view+'.json'))),raw=fs.readFileSync(P.join(dir,view+'.rgba'));A.equal(sha(raw),meta.decodedRgbaSha256);
 const dims=[meta.width,meta.height],expected=view==='side'?[900,367]:view==='front'?[768,626]:[768,589];A.deepEqual(dims,expected);
 rows.push({view,sourceSha256:sha(raw),size:dims,regions,approximateManual:true,calibrated:false});
}
fs.writeFileSync(P.join(dir,'real-role-annotations.json'),JSON.stringify({schema:'technic-source-role-annotations-v1',sourceViews:3,overheadMissing:true,manualApproximate:true,calibrated:false,credit:'Image by Renée Kools via Wikimedia Commons, CC BY 4.0.',license:'https://creativecommons.org/licenses/by/4.0/',views:rows,physicalFitCertified:false}));console.log('REAL_ROLE_ANNOTATIONS '+JSON.stringify(rows.map(v=>({view:v.view,regions:v.regions.length,sourceSha256:v.sourceSha256}))));

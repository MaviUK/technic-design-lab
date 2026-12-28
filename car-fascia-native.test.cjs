'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),N=require('./cad-native-parts');
const raw=(id,part,position)=>({id,part,position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'});
const placements=[raw('plate','3020',[0,0,0]),raw('left-grille','2412b',[0,.4,0]),raw('right-flat','3069b',[2,.4,0]),raw('small-flat','3070b',[0,.4,1]),raw('round-lamp','98138',[1,.4,1]),raw('single-plate','3024',[2,.4,1])];
const v=C.validateAssembly(placements);A(v.ok);A.equal(v.mates.filter(x=>x.type==='stud-clutch').length,7);A(B.audit(placements).complete&&B.verifyRoundTrip(placements).unchanged);for(const p of placements.slice(1)){const n=N.parts[p.part];A.equal(n.modelId,p.part);A.equal(n.matrix[4],-1);A.equal(n.matrix[8],-1);A.match(n.sourceRootSha256,/^[a-f0-9]{64}$/);A.match(n.sourceBundleSha256,/^[a-f0-9]{64}$/);}
module.exports={placements};if(require.main===module)console.log('PASS exact mapped fascia tiles and plate, seven nominal clutch contacts, neutral roundtrip, source hash identity. Physical clutch fit unverified.');

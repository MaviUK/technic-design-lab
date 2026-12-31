'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),G=require('./car-body-tile-finish');
const p={id:'skin',part:'3020',position:[0,0,0],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},l={placements:[p],surfaceExtension:{appearance:{skin:'body'},partIds:['skin']}};
const o=G.options(l);A.equal(o.stats.freeStuds,8);A.equal(o.stats.nominal,10);A(o.options.every(r=>r.mates.length===2&&r.mates.every(m=>m.host===r.part.id&&m.shaft==='skin')));
const r=G.cover(l,o.options);A.equal(r.candidate.placements.length,5);A.equal(r.candidate.validation.mates.length,8);A.deepEqual(r.candidate.placements[0],p);A(B.verifyRoundTrip(r.candidate.placements).unchanged);
const protectedLayout={...l,fascia:{appearance:{skin:'grille'}}};A.equal(G.options(protectedLayout).options.length,0);A.equal(G.options(l,{baseIds:['skin']}).options.length,0);A.equal(G.flags.physicalFitCertified,false);A.equal(G.flags.releaseEligible,false);console.log('TWO_STUD_TILE_NOMINAL_CONTROL_PASS');

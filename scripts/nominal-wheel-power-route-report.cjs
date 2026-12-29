'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),R=require('../car-nominal-wheel-power-routes');
const file=process.argv[2],out=process.argv[3],raw=JSON.parse(fs.readFileSync(file)),candidate=raw.candidate??raw.result??raw;
A(Array.isArray(candidate.placements),'Expected the actual generated placement array');
const r=R.inspect(candidate.placements);A.equal(r.wheels.length,4);A.equal(r.nominalBearingSupportedWheels,4);
fs.writeFileSync(out,JSON.stringify(r,null,2));console.log('WHEEL_POWER_ROUTE_INVENTORY '+JSON.stringify({partCount:r.partCount,nominalBearingSupportedWheels:r.nominalBearingSupportedWheels,nominalWheelCoupledPairs:r.nominalWheelCoupledPairs,gearPitchPairs:r.gearPitchPairs.length,physicalFitCertified:false,workingDriveAccepted:false}));

'use strict';
const test=require('node:test'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),R=require('../cad-rigid-access'),M=require('../editor-model'),Mount=require('../car-wheel-mount'),H=require('../car-access-sha256');
const coupon=[
  {
    "id": "hostA",
    "part": "32525",
    "position": [
      -5,
      1,
      0
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      1,
      0,
      0
    ],
    "colour_key": "unspecified"
  },
  {
    "id": "hostB",
    "part": "32525",
    "position": [
      -5,
      -1,
      0
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      1,
      0,
      0
    ],
    "colour_key": "unspecified"
  },
  {
    "id": "bridge",
    "part": "32523",
    "position": [
      0,
      -1,
      -1
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      0,
      1,
      0
    ],
    "colour_key": "unspecified"
  },
  {
    "id": "baseA",
    "part": "2780",
    "position": [
      0,
      1,
      -0.5
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      1,
      0,
      0
    ],
    "colour_key": "unspecified"
  },
  {
    "id": "baseB",
    "part": "2780",
    "position": [
      0,
      -1,
      -0.5
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      1,
      0,
      0
    ],
    "colour_key": "unspecified"
  },
  {
    "id": "pinA",
    "part": "2780",
    "position": [
      -4,
      1,
      0.5
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      1,
      0,
      0
    ],
    "colour_key": "unspecified"
  },
  {
    "id": "pinB",
    "part": "2780",
    "position": [
      4,
      -1,
      0.5
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      1,
      0,
      0
    ],
    "colour_key": "unspecified"
  },
  {
    "id": "angled",
    "part": "15458",
    "position": [
      0,
      0,
      1
    ],
    "axis": [
      0,
      0,
      1
    ],
    "along": [
      0.8823529411764706,
      -0.47058823529411764,
      0
    ],
    "colour_key": "unspecified",
    "sourceObliquePanelResearch": true
  }
];
test('two fixed independent host beams, rational panel transform and exact full pin seating',()=>{
 const v=C.validateAssembly(coupon),p=C.place(coupon.at(-1));A(v.ok);A.equal(v.components.length,1);A.equal(v.mates.length,8);A.deepEqual(C.validateAssembly(coupon,{spatialIndex:false}),v);A.deepEqual(p.ports.filter(x=>[1,18].includes(x.index)).map(x=>x.center),[[-4,1,1],[4,-1,1]]);A(p.cells.every(c=>c.obb));
 const out=B.exportModel(coupon),back=B.importModel(out.ldr);A.equal(back.placements.at(-1).sourceObliquePanelResearch,true);A(B.verifyRoundTrip(coupon).unchanged);A.throws(()=>B.importModel(out.ldr.replace(/^0 !TECHNIC_OBLIQUE_PANEL_RESEARCH .*[\r\n]+/m,'')),/Invalid/);
 const access=R.create(H.hash),r=access.analyse(coupon);A.equal(r.status,'conditional-nominal-rigid-sequence-found');A.equal(r.stats.residualParts,0);A.equal(r.stats.removedParts,8);A.equal(access.verify(coupon,r).status,r.status);A.deepEqual(B.parseLdr(B.exportModel(coupon,{steps:r.chapters}).ldr).inventory,out.inventory);
});
test('reject unmarked, malformed, unsupported and partially seated angled parts',()=>{
 const p=coupon.at(-1),base=coupon.slice(0,-1);A.throws(()=>C.place({...p,sourceObliquePanelResearch:undefined}),/Invalid/);A.throws(()=>C.place({...p,along:[Math.SQRT1_2,Math.SQRT1_2,0]}),/rational/);A.throws(()=>C.place({...p,position:[.013,0,1]}),/Invalid/);A.throws(()=>C.place({...p,part:'32523'}),/Unsupported/);
 const partial=C.validateAssembly(coupon.filter(x=>x.id!=='pinB'));A(!partial.ok&&partial.issues.some(x=>x.code==='OBLIQUE_PANEL_UNSUPPORTED'));
 const moved=C.validateAssembly([...base,{...p,position:[0,1,1]}]);A(!moved.ok);const block={id:'blocking-beam',part:'32523',position:[-1,0,1],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'};A(C.validateAssembly(coupon.concat(block)).issues.some(x=>x.code==='BODY_OVERLAP'));
});
test('legacy cardinal assemblies and explicit CAD markers are unchanged',()=>{const old=C.beamCoupon();A(old.validation.ok);A(B.verifyRoundTrip(old.placements).unchanged);const l=B.exportModel(old.placements).ldr;A(!l.includes('!TECHNIC_OBLIQUE_PANEL_RESEARCH'));A.throws(()=>B.importModel(l.replace(/(0 !TECHNIC_ID beam-a\r?\n)/,(_,line)=>line+'0 !TECHNIC_OBLIQUE_PANEL_RESEARCH beam-a\n')),/Unsupported|Invalid/);});
test('explicit marker survives the same normalized wheel-arch screening path used in full vehicles',()=>{const p=coupon.at(-1);A.equal(M.validate([p])[0].sourceObliquePanelResearch,true);A(C.validateAssembly(M.validate(coupon)).ok);const mount={status:'nominal-mounted',staticArchReservations:Array.from({length:4},(_,i)=>({wheelId:'far-'+i,centre:[100,100,100],radiusStuds:5,halfWidthStuds:2}))};A(Mount.screenCladding({mount},[p]).ok);});

test('exact oriented nomination admits corner clearances but rejects positive interference',()=>{const panel=C.place(coupon.at(-1)),beam=(id,position)=>C.place({id,part:'32523',position,axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'}),aabb=(a,b)=>a.min.every((x,i)=>Math.min(a.max[i],b.max[i])-Math.max(x,b.min[i])>1e-7),clear=beam('clear',[-6,-.5,1]),blocked=beam('blocked',[-6,0,1]);A(panel.cells.some(a=>clear.cells.some(b=>aabb(a.box,b.box))));A(!panel.cells.some(a=>clear.cells.some(b=>C.cellOverlap(a,b))));A(panel.cells.some(a=>blocked.cells.some(b=>C.cellOverlap(a,b))));const Skin=require('../car-exterior-skin');A(panel.cells.some(c=>Skin._solidHit({box:c.box,port:null},Skin._solidIndex(clear.cells))));A(!panel.cells.some(c=>Skin._solidHit(c,Skin._solidIndex(clear.cells))));A(panel.cells.some(c=>Skin._solidHit(c,Skin._solidIndex(blocked.cells))));});

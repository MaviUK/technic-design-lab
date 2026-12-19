/* Original nominal engineering metadata. Units: studs (one stud = 8 mm).
 * Models are not polygon meshes or measurements of individual mould variants. */
(function(root,factory){
  const data=factory();
  if(typeof module==='object'&&module.exports) module.exports=data;
  else root.TechnicParts=data;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const source={
    beams:'https://www.bricklink.com/catalogItemInv.asp?S=8421-1&bt=1&sortAsc=A&sortBy=0&viewType=P',
    mixed:'https://www.bricklink.com/v2/catalog/catalogitem.page?P=60483',
    axles:'https://brickarchitect.com/files/LEGO_BRICK_LABELS-v3_4BETA-CONTACT_SHEET.pptx',
    gears:'https://brickarchitect.com/files/LEGO_BRICK_LABELS-v33-CONTACT_SHEET.pdf',
    pins:'https://www.bricklink.com/v2/catalog/catalogitem.page?P=2780',
    bush:'https://www.bricklink.com/v2/catalog/catalogitem.page?P=3713',
    frame:'https://www.bricklink.com/catalogItemInv.asp?S=8053-1&viewID=Y'
  };
  const beams=[['43857',2],['32523',3],['32316',5],['32524',7],['40490',9],['32525',11],['41239',13],['32278',15]]
    .map(([id,n])=>({id,kind:'beam',name:n+'-hole thick liftarm',holes:n,portTypes:Array(n).fill('round'),geometryStatus:'nominal',source:source.beams}));
  const shafts=[['32062',2],['4519',3],['3705',4],['32073',5],['3706',6],['44294',7],['3707',8],['60485',9],['3737',10],['23948',11],['3708',12]]
    .map(([id,n])=>({id,kind:'axle',name:n+'L axle',length:n,geometryStatus:'nominal',source:source.axles}));
  const gears=[['10928',8],['4019',16],['3648',24],['3649',40]]
    .map(([id,n])=>({id,kind:'gear',name:n+'-tooth spur gear',teeth:n,geometryStatus:'pitch-only',source:source.gears}));
  const catalog=[...gears,...beams,
    {id:'60483',kind:'beam',name:'2-hole liftarm (round + cross)',holes:2,portTypes:['round','cross'],geometryStatus:'nominal',source:source.mixed},
    {id:'64179',kind:'frame',name:'5 × 7 open-centre frame',width:5,length:7,geometryStatus:'reference-only',source:source.frame},
    {id:'2780',kind:'pin',name:'2L friction pin',length:2,friction:true,geometryStatus:'nominal',source:source.pins},
    {id:'3673',kind:'pin',name:'2L frictionless pin',length:2,friction:false,geometryStatus:'nominal',source:source.pins},
    ...shafts,
    {id:'3713',kind:'bush',name:'Full axle bush (1L)',length:1,portTypes:['cross'],geometryStatus:'nominal',source:source.bush}
  ];
  for(const p of catalog){if(p.portTypes)Object.freeze(p.portTypes);Object.freeze(p);}
  Object.freeze(catalog);
  const byId=Object.freeze(Object.fromEntries(catalog.map(p=>[p.id,p])));
  return Object.freeze({catalog,byId,studMm:8});
});

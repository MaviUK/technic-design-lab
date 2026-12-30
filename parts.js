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
  const shafts=[['32062',2],['4519',3],['3705',4],['32073',5],['3706',6],['44294',7],['3707',8],['60485',9],['3737',10],['23948',11],['3708',12],['50450',32]]
    .map(([id,n])=>({id,kind:'axle',name:n+'L axle',length:n,geometryStatus:'nominal',source:source.axles}));
  // Preserve the four legacy planner IDs; model only canonical variants in the builder.
  const bricklink=id=>'https://www.bricklink.com/v2/catalog/catalogitem.page?P='+id;
  const gears=[['10928',8,'spur',true],['4019',16,'spur',true],['3648',24,'spur',true],['3649',40,'spur',true],
    ['3648b',24,'spur',false],['94925',16,'spur',false],['32270',12,'double bevel',false],['32269',20,'double bevel',false]]
    .map(([id,n,profile,planner])=>({id,kind:'gear',name:n+'-tooth '+profile+' gear',teeth:n,profile,planner,depth:1,pitchRadius:n/16,radius:n/16+.125,geometryStatus:id==='3648'?'pitch-only':'nominal',source:bricklink(id)}));
  // Local X = frame length, Y = width, Z = broad-face normal. Frame pattern is alternating through/side bores.
  function frame(id,length,width,sourceUrl){
    const ports=[],lx=(length-1)/2,wy=(width-1)/2;
    for(let x=-lx;x<=lx;x++)for(let y=-wy;y<=wy;y++){
      if(Math.abs(x)!==lx&&Math.abs(y)!==wy)continue;
      const corner=Math.abs(x)===lx&&Math.abs(y)===wy;
      let direction='z';
      if(!corner){
        if(Math.abs(y)===wy)direction=(x+lx)%2===0?'z':'y';
        else direction=width===5?'x':(y+wy)%2===0?'z':'x';
        // 5x7 long sides have normal holes at x=±1 and corners; other positions run across the rail.
        if(id==='64179'&&Math.abs(y)===wy)direction=Math.abs(x)%2===1?'z':'y';
      }
      ports.push({center:[x,y,0],axis:direction==='x'?[1,0,0]:direction==='y'?[0,1,0]:[0,0,1],type:'round',depth:1});
    }
    return {id,kind:'frame',name:width+' × '+length+' open-centre frame',width,length,ports,geometryStatus:'nominal',source:sourceUrl};
  }
  const wheels=[['55982',18,14],['56903',18,8],['2994',24,14],['66155',30,20]]
    .map(([id,d,w])=>({id,kind:'wheel',name:'Wheel rim '+d+' × '+w+' mm (axle hole)',radius:d/16,depth:w/8,diameterMm:d,widthMm:w,geometryStatus:'nominal',source:bricklink(id)}));
  const tyres=['30648','89201'].map(id=>({id,kind:'tyre',name:'Tyre 24 × 14 mm'+(id==='89201'?' (centre band)':''),radius:1.5,innerRadius:1.125,depth:1.75,fits:['55982'],geometryStatus:'nominal',source:bricklink(id)}));
  // Larger source-checked wheel pairs. 2026-11 LDraw: 41896 and 44772
  // have a central 40 LDU axlehole; 56145 uses a 20 LDU semi-reduced
  // axl3hole in s/54087s09.dat. Geometry below is our original conservative
  // annular envelope, centred at the rim envelope (44772 bore +3 LDU),
  // not a source mesh, exact mould profile or three-pin hub simulation.
  const largeWheels=[
    {id:'56145',diameterMm:30.4,widthMm:20,hubDepth:1,hubOffset:-.5,source:'https://library.ldraw.org/parts/10228',boreSource:'https://library.ldraw.org/parts/19403'},
    {id:'41896',diameterMm:43.2,widthMm:26.4,hubDepth:2,hubOffset:0,source:'https://library.ldraw.org/parts/8164',boreSource:'https://library.ldraw.org/parts/8164'},
    {id:'44772',diameterMm:56,widthMm:33.6,hubDepth:2,hubOffset:.15,source:'https://library.ldraw.org/parts/8807',boreSource:'https://library.ldraw.org/parts/8807'}
  ].map(p=>({...p,kind:'wheel',name:'Wheel rim '+p.diameterMm+' mm · central axle bore',radius:p.diameterMm/16,depth:p.widthMm/8,geometryStatus:'nominal'}));
  const largeTyres=[
    ['15413',49.5,20,30.4,'56145','https://library.ldraw.org/parts/825'],
    ['41897',56,28,43.2,'41896','https://library.ldraw.org/parts/8165'],
    ['44771',68.8,36,56,'44772','https://library.ldraw.org/parts/8806'],
    ['2997',81.6,34,56,'44772','https://library.ldraw.org/parts/3418']
  ].map(([id,d,w,r,rim,source])=>({id,kind:'tyre',name:'Tyre '+d+' × '+w+' mm',radius:d/16,innerRadius:r/16,depth:w/8,fits:[rim],geometryStatus:'nominal',source}));
  const suspension=['76537','73129'].map((id,i)=>({id,kind:'shock',name:'6.5L shock absorber ('+(i?'normal':'hard')+' spring)',length:6.5,eyeSpan:5.5,geometryStatus:'nominal',source:bricklink(id)}));
  const previews=[
    {id:'3743',kind:'rack',name:'4L steering gear rack',length:4,geometryStatus:'preview',source:bricklink('3743')},
    {id:'32005b',kind:'link',name:'6L steering link with stoppers',length:6,geometryStatus:'preview',source:bricklink('32005b')}
  ];
  // Original nominal studded bearing geometry, not source CAD meshes.
  // Local X = first stud or centred hole, Y up, Z hole direction.
  const studded=[
    {id:'3700',kind:'technic-brick',name:'Technic 1×2 brick, single central hole',holeXs:[0],studXs:[-.5,.5],source:'https://library.ldraw.org/parts/6755'},
    {id:'32000',kind:'technic-brick',name:'Technic 1×2 brick, two stud-aligned holes',holeXs:[0,1],studXs:[0,1],source:'https://library.ldraw.org/parts/5489'},
    ...[['3710',4,1,null],['3034',8,2,'4321'],['3832',10,2,'7216'],['2445',12,2,'2423'],['4282',16,2,'8476'],['3666',6,1,null],['4477',10,1,'8805'],['78329',5,1,'12620'],['11212',3,3,null],['3031',4,4,null],['3032',6,4,null],['3035',8,4,null],['3958',6,6,null],['3036',8,6,null]]
      .map(([id,length,width,ref])=>({id,kind:'plate',name:'Plate '+width+' × '+length,length,width,source:ref?'https://library.ldraw.org/parts/'+ref:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat'}))
  ].map(p=>({...p,geometryStatus:'nominal'}));
  // Original nominal cladding pieces. Part identities cross-checked against
  // the LDraw official catalogue; no source CAD triangles or mould tolerances copied.
  const bodywork=[
    {id:'3020',kind:'plate',name:'Plate 2 × 4',length:4,width:2,source:'https://library.ldraw.org/parts/4161'},
    {id:'3021',kind:'plate',name:'Plate 2 × 3',length:3,width:2,source:'https://library.ldraw.org/parts/4168'},
    {id:'3023',kind:'plate',name:'Plate 1 × 2',length:2,width:1,source:'https://library.ldraw.org/parts/4196'},
    {id:'3024',kind:'plate',name:'Plate 1 × 1',length:1,width:1,source:'https://library.ldraw.org/parts/4211'},
    {id:'3069b',kind:'tile',name:'Tile 1 × 2 with groove',length:2,width:1,source:'https://library.ldraw.org/parts/5020'},
    {id:'3070b',kind:'tile',name:'Tile 1 × 1 with groove',length:1,width:1,source:'https://library.ldraw.org/parts/5198'},
    {id:'98138',kind:'tile',name:'Tile 1 × 1 round with groove',length:1,width:1,roundFace:true,source:'https://library.ldraw.org/parts/14800'},
    {id:'2412b',kind:'tile',name:'Tile 1 × 2 grille with groove',length:2,width:1,grilleFace:true,source:'https://library.ldraw.org/parts/2234'},
    {id:'3040b',kind:'slope',name:'45° slope 2 × 1',length:2,width:1,height:1.2,lowHeight:.2,plateau:1,source:'https://library.ldraw.org/parts/4579'},
    {id:'54200',kind:'slope',name:'31° slope 1 × 1, 2/3 brick',length:1,width:1,height:.8,lowHeight:.2,plateau:0,source:'https://library.ldraw.org/parts/10089'},
    {"id":"3039","name":"45° slope 2 × 2","length":2,"width":2,"height":1.2,"lowHeight":0.2,"plateau":1,"cellHeights":[1.2,1.2],"kind":"slope","source":"https://library.ldraw.org/parts/list?tableSearch=3039.dat"},
    {"id":"3298","name":"33° slope 3 × 2","length":3,"width":2,"height":1.2,"lowHeight":0.2,"plateau":1,"cellHeights":[1.2,1.2,0.7],"kind":"slope","source":"https://library.ldraw.org/parts/list?tableSearch=3298.dat"},
    {"id":"3037","name":"45° slope 2 × 4","length":2,"width":4,"height":1.2,"lowHeight":0.2,"plateau":1,"cellHeights":[1.2,1.2],"kind":"slope","source":"https://library.ldraw.org/parts/list?tableSearch=3037.dat"},
    {"id":"15068","name":"Curved slope 2 × 2, 2/3 brick","length":2,"width":2,"height":0.8,"lowHeight":0.2,"plateau":0,"cellHeights":[0.8,0.67],"kind":"slope","source":"https://library.ldraw.org/parts/list?tableSearch=15068.dat"},
    {"id":"11477","name":"Curved slope 2 × 1, 2/3 brick","length":2,"width":1,"height":0.8,"lowHeight":0.2,"plateau":0,"cellHeights":[0.8,0.67],"kind":"slope","source":"https://library.ldraw.org/parts/list?tableSearch=11477.dat"}
  ].map(p=>({...p,geometryStatus:'nominal'}));
  // Official LDraw 2026-11 reference geometry: connhol3/connhole
  // transforms in 71709.dat, 15458.dat, 64782.dat and s/64782s01.dat.
  // Flat panels: local X length, Y width, Z broad-face normal. Holes
  // are on the edges and at documented corner positions, not arbitrary face locations. Conservative
  // one-stud cells reserve the entire panel footprint.
  function flatPanel(id,length,width,sideXs,endYs){
    const ports=[];
    // Full connhole.dat from transformed corner subparts (normal to face).
    for(const x of [-(length-3)/2,(length-3)/2])for(const y of [-(width-1)/2,(width-1)/2])ports.push({center:[x,y,0],axis:[0,0,1],type:'round',depth:1});
    for(const x of sideXs)for(const y of [-(width-1)/2,(width-1)/2])ports.push({center:[x,y,0],axis:[0,1,0],type:'round',depth:1});
    for(const y of endYs)for(const x of [-(length-1)/2,(length-1)/2])ports.push({center:[x,y,0],axis:[1,0,0],type:'round',depth:1});
    return {id,kind:'panel',name:'Technic panel '+width+' × '+length,length,width,ports,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',referenceRelease:'2026-11'};
  }
  const panels=[
    flatPanel('71709',7,3,[-1,0,1],[0]),
    flatPanel('15458',11,3,[-3,-2,-1,0,1,2,3],[0]),
    flatPanel('64782',11,5,[-3,-2,-1,0,1,2,3],[-1,0,1])
  ];
  // 11954, lower row connhole.dat at CAD (0,0,±20/60);
  // upper row at (-20,-40,±40/60/80). Local X=CAD Z,
  // Y=-CAD Y, Z=CAD X; deliberately ignore other partial bores.
  const curvePorts=[...[-3,-1,1,3].map(x=>({center:[x,0,0],axis:[0,0,1],type:'round',depth:1})),...[-4,-3,-2,2,3,4].map(x=>({center:[x,2,-1],axis:[0,0,1],type:'round',depth:1}))];
  panels.push({id:'11954',kind:'curved-panel',name:'Technic smooth curved panel 11 × 2 × 3',length:11,width:2,ports:curvePorts,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch=11954.dat',referenceRelease:'2026-11'});
  // Original conservative swept boxes for the 53.13-degree liftarms.
  // Only straight-arm bores are exposed; the elbow and angled arm are
  // occupied geometry until their pin approach clearances are established.
  function bentLiftarm(id,bend,angled){
    const ports=Array.from({length:bend},(_,i)=>({center:[i,0,0],axis:[0,0,1],type:i===0?'cross':'round',depth:1}));
    const bodyBoxes=Array.from({length:angled*4},(_,i)=>{
      const t=(i+.5)/4;
      return {center:[bend+.6*t,.8*t,0],half:[.575,.6,.5]};
    });
    return {id,kind:'connector',name:'Technic 53.13° thick bent liftarm '+(angled+1)+' × '+(bend+1),ports,bodyBoxes,cadBodySupport:true,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',referenceRelease:'2026-11'};
  }
  // Expanded experimental CAD palette. Only observed full-depth, grid-aligned
  // bores are enabled; omitted bores remain occupied geometry. Separate
  // role so the existing baseline generators retain their exact choices.
  const palettePort=(x,y,type='round')=>({center:[x,y,0],axis:[0,0,1],type,depth:1});
  function reserveOutsidePorts(ports,bodyBoxes){
    // Remove regions already reserved by an exposed port's occupied cell.
    // Otherwise the conservative sweep would falsely obstruct that bore.
    let boxes=bodyBoxes.map(b=>({lo:b.center.map((v,i)=>v-b.half[i]),hi:b.center.map((v,i)=>v+b.half[i])}));
    for(const port of ports)boxes=boxes.flatMap(b=>{
      const lo=b.lo.map((v,i)=>Math.max(v,port.center[i]-.5)),hi=b.hi.map((v,i)=>Math.min(v,port.center[i]+.5));
      if(lo.some((v,i)=>v>=hi[i]-1e-8))return [b];
      const out=[],low=b.lo.slice(),high=b.hi.slice();
      for(let i=0;i<3;i++){
        if(lo[i]-low[i]>1e-8){const next=high.slice();next[i]=lo[i];out.push({lo:low.slice(),hi:next});low[i]=lo[i];}
        if(high[i]-hi[i]>1e-8){const next=low.slice();next[i]=hi[i];out.push({lo:next,hi:high.slice()});high[i]=hi[i];}
      }
      return out;
    });
    return boxes.map(b=>({center:b.lo.map((v,i)=>(v+b.hi[i])/2),half:b.lo.map((v,i)=>(b.hi[i]-v)/2)}));
  }
  function paletteArm(id,name,ports,bodyBoxes){
    return {id,kind:'connector',name,ports,bodyBoxes:reserveOutsidePorts(ports,bodyBoxes),cadBodySupport:true,cadPalette:'v123',geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',referenceRelease:'2026-11'};
  }
  const paletteArms=[
    paletteArm('32140','Technic 2 × 4 thick right-angle liftarm',
      [palettePort(0,0,'cross'),palettePort(1,0),palettePort(2,0),palettePort(3,0),palettePort(3,1)],[]),
    paletteArm('32348','Technic 4 × 4 thick 53.13° bent liftarm',
      [palettePort(0,0,'cross'),palettePort(1,0),palettePort(2,0),palettePort(3,0)],
      Array.from({length:12},(_,i)=>{const t=(i+.5)/4;return {center:[3+.6*t,.8*t,0],half:[.575,.6,.5]};})),
    paletteArm('32009','Technic thick double 45° bent liftarm',
      [...Array.from({length:7},(_,i)=>palettePort(i,0,i===6?'cross':'round')),palettePort(-2,2),palettePort(-2,3),palettePort(-2,4,'cross')],
      Array.from({length:8},(_,i)=>{const t=(i+.5)/4;return {center:[-t,t,0],half:[.65,.65,.5]};}))
  ];
  // Original clipped-column reservations from the pinned source meshes.
  // [x start, y row, x end] in half studs; enclosed local Z in studs.
  // Only two checked full-thickness round bores per unique mould.
  const shapedSkinRows=[
    ["24119","Smooth 7 × 2 × 3 curved panel",[[-2,2,-1],[2,2,-1]],[[-8,-1,8,-0.5,0.5],[-8,0,8,-0.5,0.5],[-8,1,-4,-0.5,0.5],[-4,1,4,0,0.5],[4,1,8,-0.5,0.5],[-8,2,-5,-0.5,0.5],[-5,2,-3,-0.75,0.5],[-3,2,3,-0.25,0.5],[3,2,5,-0.75,0.5],[5,2,8,-0.5,0.5],[-8,3,-3,-1.5,0.25],[-3,3,3,-0.75,0.25],[3,3,8,-1.5,0.25],[-8,4,8,-1.5,-0.25]]],
    ["4500","Smooth inverted 7 × 3 × 2 curved panel",[[-2,2,1],[2,2,1]],[[-8,-1,8,-0.5,0.5],[-8,0,8,-0.5,0.75],[-8,1,-6,0,0.75],[-6,1,6,0.25,0.75],[6,1,8,0,0.75],[-8,2,8,0.5,1.25],[-8,3,-5,0.5,1.5],[-5,3,-3,0.5,1.75],[-3,3,3,0.75,1.5],[3,3,5,0.5,1.75],[5,3,8,0.5,1.5],[-8,4,-5,0.5,1.5],[-5,4,-3,0.5,1.75],[-3,4,3,1.25,1.5],[3,4,5,0.5,1.75],[5,4,8,0.5,1.5]]],
    ["5427","Curved 3 × 9 × 2 panel",[[-4,0,0],[4,0,0]],[[-9,-1,-7,-0.5,0.75],[7,-1,9,-0.5,0.75],[-9,0,-6,-0.5,0.75],[6,0,9,-0.5,0.75],[-8,1,-7,-0.5,0.75],[-7,1,-1,-1.5,1.75],[1,1,7,-1.5,1.75],[7,1,8,-0.5,0.75],[-6,2,6,-1.5,1.75]]],
    ["42531","9 × 2 × 3 arched mudguard",[[-3,2,-1],[3,2,-1]],[[-10,-1,-7,-0.5,0.5],[-7,-1,-6,0,0.5],[6,-1,7,0,0.5],[7,-1,10,-0.5,0.5],[-10,0,-7,-0.5,0.5],[-7,0,-5,0,0.5],[5,0,7,0,0.5],[7,0,10,-0.5,0.5],[-9,1,-8,-0.25,0.5],[-8,1,-3,0,0.5],[3,1,8,0,0.5],[8,1,9,-0.25,0.5],[-9,2,-7,-0.5,0.5],[-7,2,-5,-0.75,0.5],[-5,2,-4,-0.25,0.5],[-4,2,4,0,0.5],[4,2,5,-0.25,0.5],[5,2,7,-0.75,0.5],[7,2,9,-0.5,0.5],[-8,3,-7,-0.5,0.25],[-7,3,-5,-1.5,0.25],[-5,3,-4,-0.75,0.25],[-4,3,-3,-0.75,0.5],[-3,3,3,-0.5,0.5],[3,3,4,-0.75,0.5],[4,3,5,-0.75,0.25],[5,3,7,-1.5,0.25],[7,3,8,-0.5,0.25],[-7,4,-3,-1.5,-0.25],[-3,4,3,-1.5,0],[3,4,7,-1.5,-0.25]]],
    ["2509","11 × 2 × 5 arched mudguard",[[-4,4,-1],[4,4,-1]],[[-12,-1,-9,-0.5,0.5],[-9,-1,-8,0,0.5],[8,-1,9,0,0.5],[9,-1,12,-0.5,0.5],[-12,0,-8,-0.5,0.5],[8,0,12,-0.5,0.5],[-12,1,-8,-0.5,0.5],[8,1,12,-0.5,0.5],[-12,2,-9,-0.5,0.5],[-9,2,-7,0,0.5],[7,2,9,0,0.5],[9,2,12,-0.5,0.5],[-11,3,-6,0,0.5],[6,3,11,0,0.5],[-11,4,-5,0,0.5],[5,4,11,0,0.5],[-11,5,-10,-0.25,0.5],[-10,5,-3,0,0.5],[3,5,10,0,0.5],[10,5,11,-0.25,0.5],[-11,6,-10,-0.25,0.5],[-10,6,-9,-0.5,0.5],[-9,6,-7,-0.75,0.5],[-7,6,-5,-0.25,0.5],[-5,6,5,0,0.5],[5,6,7,-0.25,0.5],[7,6,9,-0.75,0.5],[9,6,10,-0.5,0.5],[10,6,11,-0.25,0.5],[-10,7,-9,-0.5,0.25],[-9,7,-7,-1.5,0.25],[-7,7,-4,-0.75,0.25],[-4,7,4,-0.5,0.5],[4,7,7,-0.75,0.25],[7,7,9,-1.5,0.25],[9,7,10,-0.5,0.25],[-9,8,-4,-1.5,-0.25],[-4,8,4,-1.5,0],[4,8,9,-1.5,-0.25]]],
    ["42545","13 × 2 × 5 arched mudguard",[[-4,4,-1],[4,4,-1]],[[-14,-1,-11,-0.5,0.5],[-11,-1,-10,0,0.5],[10,-1,11,0,0.5],[11,-1,14,-0.5,0.5],[-14,0,-10,-0.5,0.5],[-10,0,-9,0,0.5],[9,0,10,0,0.5],[10,0,14,-0.5,0.5],[-14,1,-10,-0.5,0.5],[-10,1,-8,0,0.5],[8,1,10,0,0.5],[10,1,14,-0.5,0.5],[-14,2,-11,-0.5,0.5],[-11,2,-7,0,0.5],[7,2,11,0,0.5],[11,2,14,-0.5,0.5],[-13,3,-11,0,0.5],[-11,3,-9,0.25,0.5],[-9,3,-6,0,0.5],[6,3,9,0,0.5],[9,3,11,0.25,0.5],[11,3,13,0,0.5],[-13,4,-12,0,0.5],[-12,4,-10,-0.25,0.5],[-10,4,-8,0.25,0.5],[-8,4,-4,0,0.5],[4,4,8,0,0.5],[8,4,10,0.25,0.5],[10,4,12,-0.25,0.5],[12,4,13,0,0.5],[-12,5,-10,-0.25,0.5],[-10,5,10,0,0.5],[10,5,12,-0.25,0.5],[-11,6,-9,-0.5,0.5],[-9,6,-7,-0.75,0.5],[-7,6,-1,-0.25,0.5],[-1,6,1,0,0.5],[1,6,7,-0.25,0.5],[7,6,9,-0.75,0.5],[9,6,11,-0.5,0.5],[-10,7,-9,-0.75,0.25],[-9,7,-7,-1.5,0.25],[-7,7,-2,-0.75,0.25],[-2,7,2,-0.5,0.25],[2,7,7,-0.75,0.25],[7,7,9,-1.5,0.25],[9,7,10,-0.75,0.25],[-9,8,9,-1.5,-0.25]]]
  ];
  const shapedSkins=shapedSkinRows.map(([id,name,centres,skinRows])=>{
    const ports=centres.map(center=>({center,axis:[0,0,1],type:'round',depth:1})),
      boxes=skinRows.map(([x,y,end,lo,hi])=>({center:[(x+end)/4,(y+.5)/2,(lo+hi)/2],half:[(end-x)/4,.25,(hi-lo)/2]}));
    for(const row of skinRows)Object.freeze(row);Object.freeze(skinRows);
    return {id,name:'Technic '+name,kind:'curved-panel',cadSkin:'v124',skinRows,ports,bodyBoxes:reserveOutsidePorts(ports,boxes),geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',referenceRelease:'2026-11'};
  });
  // Independently sourced left/right moulds, with exact reflected pair
  // reservations (union of both source columns; never a synthetic mirror).
  const handedSkinRows=[
    ["2438","2442","5 × 3 × 2 corner panel left",[[-3,0,0],[-2,0,0],[-1,0,0]],[[-9,-1,-8,-0.5,1],[-8,-1,-7,-0.5,1.5],[-7,-1,-6,-0.5,1.75],[-6,-1,-5,-0.5,2],[-5,-1,-4,-0.5,2.25],[-4,-1,2,-0.5,2.5],[-9,0,-8,-0.5,1],[-8,0,-7,-0.5,1.5],[-7,0,-6,-0.5,1.75],[-6,0,-5,-0.5,2],[-5,0,-4,-0.5,2.25],[-4,0,2,-0.5,2.5],[-9,1,-8,-0.5,0.25],[-8,1,-7,-0.5,1],[-7,1,-6,-0.5,1.5],[-6,1,-5,-0.5,1.75],[-5,1,-4,-0.5,2],[-4,1,-3,0.25,2],[-3,1,-1,0.25,2.25],[-1,1,2,-0.5,2.25],[-6,2,-5,-0.5,0.75],[-5,2,-4,-0.5,1.25],[-4,2,-2,-0.5,1.5],[-2,2,2,-0.5,1.75]]],
    ["2442","2438","5 × 3 × 2 corner panel right",[[-3,0,0],[-2,0,0],[-1,0,0]],[[-9,-1,-8,-1,0.5],[-8,-1,-7,-1.5,0.5],[-7,-1,-6,-1.75,0.5],[-6,-1,-5,-2,0.5],[-5,-1,-4,-2.25,0.5],[-4,-1,2,-2.5,0.5],[-9,0,-8,-1,0.5],[-8,0,-7,-1.5,0.5],[-7,0,-6,-1.75,0.5],[-6,0,-5,-2,0.5],[-5,0,-4,-2.25,0.5],[-4,0,2,-2.5,0.5],[-9,1,-8,-0.25,0.5],[-8,1,-7,-1,0.5],[-7,1,-6,-1.5,0.5],[-6,1,-5,-1.75,0.5],[-5,1,-4,-2,0.5],[-4,1,-3,-2,-0.25],[-3,1,-1,-2.25,-0.25],[-1,1,2,-2.25,0.5],[-6,2,-5,-0.75,0.5],[-5,2,-4,-1.25,0.5],[-4,2,-2,-1.5,0.5],[-2,2,2,-1.75,0.5]]],
    ["61071","61070","3-hole beam fairing left",[[-1,0,0],[0,0,0],[1,0,0]],[[-7,-5,-6,0,2.5],[-7,-4,-5,0,2.75],[-7,-3,-5,0,2.75],[-7,-2,-6,0,2.75],[-6,-2,-4,0,3],[-6,-1,-3,0,3],[-3,-1,3,-0.5,0.5],[-6,0,-3,0,3],[-3,0,-2,-0.5,3],[-2,0,3,-0.5,0.5],[-5,1,-4,0,2],[-4,1,3,0,3],[-2,2,-1,0,1.5],[-1,2,5,0,3]]],
    ["61070","61071","3-hole beam fairing right",[[-1,0,0],[0,0,0],[1,0,0]],[[-7,-5,-6,-2.5,0],[-7,-4,-5,-2.75,0],[-7,-3,-5,-2.75,0],[-7,-2,-6,-2.75,0],[-6,-2,-4,-3,0],[-6,-1,-3,-3,0],[-3,-1,3,-0.5,0.5],[-6,0,-3,-3,0],[-3,0,-2,-3,0.5],[-2,0,3,-0.5,0.5],[-5,1,-4,-2,0],[-4,1,3,-3,0],[-2,2,-1,-1.5,0],[-1,2,5,-3,0]]],
    ["4527","5426","3 × 13 curved tapered panel left",[[-6,0,0],[6,0,0]],[[-13,-1,-11,-0.5,0.5],[11,-1,13,-0.5,0.5],[-13,0,-10,-0.5,0.5],[-10,0,-9,-0.5,-0.25],[10,0,13,-0.5,0.5],[-12,1,-11,-0.5,0.5],[-11,1,-7,-2.5,0.5],[-7,1,-4,-2.25,0.5],[-4,1,-2,-2,0.5],[-2,1,-1,-1.75,0.5],[1,1,3,-1.5,0.5],[3,1,6,-1.25,0.5],[6,1,8,-1,0.5],[8,1,10,-0.75,0.5],[10,1,12,-0.5,0.5],[-9,2,-7,-2.5,0.5],[-7,2,-4,-2.25,0.5],[-4,2,-2,-2,0.5],[-2,2,1,-1.75,0.5],[1,2,3,-1.5,0.5],[3,2,6,-1.25,0.5],[6,2,8,-1,0.5],[8,2,9,-0.75,0.5]]],
    ["5426","4527","3 × 13 curved tapered panel right",[[-6,0,0],[6,0,0]],[[-13,-1,-11,-0.5,0.5],[11,-1,13,-0.5,0.5],[-13,0,-10,-0.5,0.5],[-10,0,-9,0.25,0.5],[10,0,13,-0.5,0.5],[-12,1,-11,-0.5,0.5],[-11,1,-7,-0.5,2.5],[-7,1,-4,-0.5,2.25],[-4,1,-2,-0.5,2],[-2,1,-1,-0.5,1.75],[1,1,3,-0.5,1.5],[3,1,6,-0.5,1.25],[6,1,8,-0.5,1],[8,1,10,-0.5,0.75],[10,1,12,-0.5,0.5],[-9,2,-7,-0.5,2.5],[-7,2,-4,-0.5,2.25],[-4,2,-2,-0.5,2],[-2,2,1,-0.5,1.75],[1,2,3,-0.5,1.5],[3,2,6,-0.5,1.25],[6,2,8,-0.5,1],[8,2,9,-0.5,0.75]]],
    ["67142","68196","5 × 13 curved tapered panel left",[[-6,0,0],[6,0,0]],[[-13,-1,-11,-0.5,0.5],[11,-1,13,-0.5,0.5],[-13,0,-10,-0.5,0.5],[-10,0,-9,-0.5,0],[9,0,10,-0.5,0],[10,0,13,-0.5,0.5],[-12,1,-11,-0.5,0.5],[-11,1,-8,-4.5,0.5],[-8,1,-6,-4.25,0.5],[-6,1,-5,-4,0.5],[-5,1,-3,-3.75,0.5],[-3,1,-1,-3.5,0.5],[1,1,4,-2.75,0.5],[4,1,6,-2.5,0.5],[6,1,7,-2.25,0.5],[7,1,9,-2,0.5],[9,1,11,-1.75,0.5],[11,1,12,-0.5,0.5],[-9,2,-6,-4.25,0.5],[-6,2,-5,-4,0.5],[-5,2,-3,-3.75,0.5],[-3,2,-1,-3.5,0.5],[-1,2,0,-3.25,0.5],[0,2,2,-3,0.5],[2,2,4,-2.75,0.5],[4,2,6,-2.5,0.5],[6,2,7,-2.25,0.5],[7,2,9,-2,0.5]]],
    ["68196","67142","5 × 13 curved tapered panel right",[[-6,0,0],[6,0,0]],[[-13,-1,-11,-0.5,0.5],[11,-1,13,-0.5,0.5],[-13,0,-10,-0.5,0.5],[-10,0,-9,0,0.5],[9,0,10,0,0.5],[10,0,13,-0.5,0.5],[-12,1,-11,-0.5,0.5],[-11,1,-8,-0.5,4.5],[-8,1,-6,-0.5,4.25],[-6,1,-5,-0.5,4],[-5,1,-3,-0.5,3.75],[-3,1,-1,-0.5,3.5],[1,1,4,-0.5,2.75],[4,1,6,-0.5,2.5],[6,1,7,-0.5,2.25],[7,1,9,-0.5,2],[9,1,11,-0.5,1.75],[11,1,12,-0.5,0.5],[-9,2,-6,-0.5,4.25],[-6,2,-5,-0.5,4],[-5,2,-3,-0.5,3.75],[-3,2,-1,-0.5,3.5],[-1,2,0,-0.5,3.25],[0,2,2,-0.5,3],[2,2,4,-0.5,2.75],[4,2,6,-0.5,2.5],[6,2,7,-0.5,2.25],[7,2,9,-0.5,2]]]
  ];
  const handedSkins=handedSkinRows.map(([id,mate,name,centres,skinRows])=>{
    const ports=centres.map(center=>({center,axis:[0,0,1],type:'round',depth:1})),
      boxes=skinRows.map(([x,y,end,lo,hi])=>({center:[(x+end)/4,(y+.5)/2,(lo+hi)/2],half:[(end-x)/4,.25,(hi-lo)/2]}));
    for(const row of skinRows)Object.freeze(row);Object.freeze(skinRows);
    return {id,name:'Technic '+name,kind:'curved-panel',cadSkin:'v127',cadHandedMate:mate,skinRows,ports,bodyBoxes:reserveOutsidePorts(ports,boxes),geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',referenceRelease:'2026-11'};
  });
  // Pinned source compact moulds, exact full-depth bores and separate original clipped-column surface reservations.
  const compactPanelRows=[["2459",null,"Technic Panel  9 x  2 x  3 Mudguard Arched with Rounded Top #42",[[-4,0,0],[4,0,0]],[[-9,-3,-7,0.5,1.5],[-7,-3,-6,1,1.5],[6,-3,7,1,1.5],[7,-3,9,0.5,1.5],[-9,-2,-7,0.25,1.5],[-7,-2,-5,1,1.5],[5,-2,7,1,1.5],[7,-2,9,0.25,1.5],[-9,-1,-7,-0.5,1.25],[-7,-1,-6,0.25,1.5],[-6,-1,-5,0.75,1.5],[-5,-1,-3,1,1.5],[3,-1,5,1,1.5],[5,-1,6,0.75,1.5],[6,-1,7,0.25,1.5],[7,-1,9,-0.5,1.25],[-9,0,-8,-0.5,0.5],[-8,0,-7,-0.5,1],[-7,0,-6,0,1.25],[-6,0,-5,0.25,1.5],[-5,0,-4,0.5,1.5],[-4,0,-3,0.75,1.5],[-3,0,3,1,1.5],[3,0,4,0.75,1.5],[4,0,5,0.5,1.5],[5,0,6,0.25,1.5],[6,0,7,0,1.25],[7,0,8,-0.5,1],[8,0,9,-0.5,0.5],[-8,1,-7,-0.5,0.5],[-7,1,-6,-0.5,0.75],[-6,1,-5,-0.5,1],[-5,1,-4,-0.5,1.25],[-4,1,-3,0,1.5],[-3,1,-2,0.25,1.5],[-2,1,2,0.5,1.5],[2,1,3,0.25,1.5],[3,1,4,0,1.5],[4,1,5,-0.5,1.25],[5,1,6,-0.5,1],[6,1,7,-0.5,0.75],[7,1,8,-0.5,0.5],[-6,2,-4,-0.5,0.5],[-4,2,-3,-0.5,0.75],[-3,2,3,-0.5,1],[3,2,4,-0.5,0.75],[4,2,6,-0.5,0.5]]],["80267","80268","Technic Panel Fairing Smooth Left #61 (Wide Medium Parallelogram)",[[-3,4,-1],[0,0,0]],[[-3,-1,3,-0.5,0.5],[3,-1,5,0.25,0.5],[-4,0,-3,0,0.5],[-3,0,3,-0.5,0.5],[3,0,5,0.25,0.5],[-5,1,-2,0,0.5],[-2,1,2,-0.5,0.5],[2,1,4,0,0.5],[-6,2,4,0,0.5],[-7,3,3,0,0.5],[-7,4,1,-0.25,0.25],[1,4,2,0,0.25],[-8,5,1,-0.25,0.25],[-9,6,-5,-0.75,0],[-5,6,0,-0.5,0],[0,6,1,-0.25,0],[-9,7,-5,-1.5,0],[-5,7,-1,-0.75,0],[-1,7,0,-0.5,0],[-9,8,-5,-1.5,-0.25],[-5,8,-3,-1,-0.25],[-3,8,-1,-0.75,-0.25]]],["80268","80267","Technic Panel Fairing Smooth Right #60 (Wide Medium Parallelogram)",[[-3,4,1],[0,0,0]],[[-3,-1,3,-0.5,0.5],[3,-1,5,-0.5,-0.25],[-4,0,-3,-0.5,0],[-3,0,3,-0.5,0.5],[3,0,5,-0.5,-0.25],[-5,1,-2,-0.5,0],[-2,1,2,-0.5,0.5],[2,1,4,-0.5,0],[-6,2,4,-0.5,0],[-7,3,3,-0.5,0],[-7,4,1,-0.25,0.25],[1,4,2,-0.25,0],[-8,5,1,-0.25,0.25],[-9,6,-5,0,0.75],[-5,6,0,0,0.5],[0,6,1,0,0.25],[-9,7,-5,0,1.5],[-5,7,-1,0,0.75],[-1,7,0,0,0.5],[-9,8,-5,0.25,1.5],[-5,8,-3,0.25,1],[-3,8,-1,0.25,0.75]]]];
  const compactPanels=compactPanelRows.map(([id,mate,name,centres,skinRows])=>{
    const ports=centres.map(center=>({center,axis:[0,0,1],type:'round',depth:1})),boxes=skinRows.map(([x,y,end,lo,hi])=>({center:[(x+end)/4,(y+.5)/2,(lo+hi)/2],half:[(end-x)/4,.25,(hi-lo)/2]}));
    for(const row of skinRows)Object.freeze(row);Object.freeze(skinRows);
    return {id,name,kind:'curved-panel',cadSkin:'v316-research',cadCompactPanel:true,...(mate?{cadHandedMate:mate}:{}),skinRows,ports,bodyBoxes:reserveOutsidePorts(ports,boxes),geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',referenceRelease:'2026-11'};
  });
  // LDraw 59443, Philippe Hurbain (CC BY 4.0): two separate blind keyed seats; no through bore.
  const catalog=[{"id":"59443","kind":"connector","name":"Inline 2L keyed joiner (two distinct seats, nominal)","ports":[{"center":[0,0,-0.5],"axis":[0,0,1],"type":"cross","depth":1},{"center":[0,0,0.5],"axis":[0,0,1],"type":"cross","depth":1}],"geometryStatus":"nominal","source":"https://library.ldraw.org/parts/list?tableSearch=59443.dat","referenceRelease":"2026-11","cadInlineJoinerResearch":true,"sourceCentralKeyStop":true},...compactPanels,...handedSkins,...shapedSkins,...paletteArms,bentLiftarm('32271',6,2),bentLiftarm('6629',5,3),...gears,...beams,...studded,...bodywork,...panels,
    {id:'60483',kind:'beam',name:'2-hole liftarm (round + cross)',holes:2,portTypes:['round','cross'],geometryStatus:'nominal',source:source.mixed},
    // LDraw 6536 (James Jessiman, CC BY 4.0): perpendicular bores, centres 20 LDU apart.
    // Original conservative one-stud cells, not the source mesh or measured mould.
    {id:'6536',kind:'connector',name:'Perpendicular axle and pin connector',ports:[{center:[0,0,0],axis:[0,1,0],type:'cross',depth:1},{center:[1,0,0],axis:[0,0,1],type:'round',depth:1}],geometryStatus:'nominal',source:'https://library.ldraw.org/parts/11777',referenceRelease:'2025-09'},
    // Official LDraw 71708 (Gerald Lasser, CC BY 4.0): cross at elbow, three
    // parallel round bores. Original conservative 2 x 3 cell reservation.
    {id:'71708',kind:'connector',name:'2 × 3 curved liftarm with cross bore',ports:[{center:[0,0,0],axis:[0,0,1],type:'cross',depth:1},{center:[1,0,0],axis:[0,0,1],type:'round',depth:1},{center:[2,0,0],axis:[0,0,1],type:'round',depth:1},{center:[0,1,0],axis:[0,0,1],type:'round',depth:1}],bodyCells:[[1,1,0],[2,1,0]],geometryStatus:'nominal',source:'https://library.ldraw.org/parts/26188',referenceRelease:'2024-08'},
    // LDraw 11478 (Max Martin Richter, CC BY 4.0, 2013-01): half-thick
    // liftarm, cross end bores and three round interior bores, 20 LDU pitch.
    {id:'11478',kind:'connector',name:'5L half-thick liftarm with cross ends',ports:Array.from({length:5},(_,i)=>({center:[i,0,0],axis:[0,0,1],type:i===0||i===4?'cross':'round',depth:.5})),thinArm:true,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/461',referenceRelease:'2013-01'},
    // LDraw 32065, Steve Bliss, CC BY 4.0: true 7L half-thick all-round beam; pinned source through-ray observations.
    {id:'32065',kind:'connector',name:'7L half-thick liftarm with seven round holes',ports:Array.from({length:7},(_,i)=>({center:[i,0,0],axis:[0,0,1],type:'round',depth:.5})),thinArm:true,roundedThinEnds:true,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch=32065.dat',referenceRelease:'2009-01'},
    // Official 26287 3L axle joiner: two blind 20 LDU source cross cavities.
    // Full nominal seating is the default. Research-only partial seats are
    // separately flagged and never count as a normal valid assembly.
    {id:'26287',kind:'connector',name:'3L axle joiner with two blind cross sockets (research only)',ports:[-1,1].map(direction=>({center:[0,0,direction],axis:[0,0,1],type:'cross',depth:1,sourceBlindMouth:direction})),sourceBlindKeySeats:true,bodyBoxes:[{center:[0,0,0],half:[.45,.45,.5]}],geometryStatus:'research',source:'https://library.ldraw.org/parts/list?tableSearch=26287.dat',referenceRelease:'2026-11'},
    // Official LDraw 41677 (Orion Pobursky, CC BY 4.0): two actual half-thick cross bores, 20 LDU pitch.
    {id:'41677',kind:'connector',name:'2L half-thick liftarm with two cross holes',ports:[0,1].map(i=>({center:[i,0,0],axis:[0,0,1],type:'cross',depth:.5})),thinArm:true,roundedThinEnds:true,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch=41677.dat',referenceRelease:'2009-01'},
    // LDraw 6632 (Guy Vivan, CC BY 4.0): 3L thin liftarm, axle ends and round middle; 9 LDU rounded end radius.
    {id:'6632',kind:'connector',name:'3L half-thick liftarm with cross ends',ports:Array.from({length:3},(_,i)=>({center:[i,0,0],axis:[0,0,1],type:i===1?'round':'cross',depth:.5})),thinArm:true,roundedThinEnds:true,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/11881'},
    // LDraw 32526 (Jonathan P. Brown; subpart Philippe Hurbain, 2023-02,
    // CC BY 4.0): elbow and six normal holes on the 3L/5L arms.
    {id:'32526',kind:'connector',name:'3 × 5 right-angle thick liftarm',ports:[[0,0,0],[1,0,0],[2,0,0],[0,1,0],[0,2,0],[0,3,0],[0,4,0]].map(center=>({center,axis:[0,0,1],type:'round',depth:1})),geometryStatus:'nominal',source:'https://library.ldraw.org/parts/5800',referenceRelease:'2023-02'},
    frame('64179',7,5,'https://library.ldraw.org/parts/11590'),
    frame('39794',11,7,'https://library.ldraw.org/parts/7472'),
    {id:'2780',kind:'pin',name:'2L friction pin',length:2,friction:true,geometryStatus:'nominal',source:source.pins},
    {id:'3673',kind:'pin',name:'2L frictionless pin',length:2,friction:false,geometryStatus:'nominal',source:source.pins},
    {id:'4274',kind:'stud-pin',name:'Technic half pin with stud',length:1,friction:false,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/8466'},
    ...shafts,{id:'24316',kind:'stopped-axle',name:'3L axle with integral end stop',length:3,rodLength:2.875,rodCentre:.0375,flangeCentre:-1.45,flangeDepth:.1,flangeRadius:.401,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch=24316.dat'},
    {id:'15462',kind:'stopped-axle',name:'5L axle with integral end stop',length:5,rodLength:4.875,rodCentre:.0375,flangeCentre:-2.45,flangeDepth:.1,flangeRadius:.401,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch=15462.dat'},{id:'55013',kind:'stopped-axle',name:'8L axle with integral end stop',length:8,rodLength:7.875,rodCentre:.0375,flangeCentre:-3.95,flangeDepth:.1,flangeRadius:.401,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/10160'},{id:'50451',kind:'axle',name:'16L axle',length:16,geometryStatus:'nominal',source:'https://library.ldraw.org/parts/list?tableSearch=50451.dat'},
    {id:'3713',kind:'bush',name:'Full axle bush (1L)',length:1,portTypes:['cross'],geometryStatus:'nominal',source:source.bush},
    {id:'4265c',kind:'bush',name:'Half axle bush (0.5L)',length:.5,radius:.45,portTypes:['cross'],geometryStatus:'nominal',source:'https://www.bricklink.com/v2/catalog/catalogitem.page?P=4265c'},
    ...wheels,...tyres,...largeWheels,...largeTyres,...suspension,...previews
  ];
  for(const p of catalog){if(p.holeXs)Object.freeze(p.holeXs);if(p.studXs)Object.freeze(p.studXs);if(p.portTypes)Object.freeze(p.portTypes);if(p.ports){for(const x of p.ports){Object.freeze(x.center);Object.freeze(x.axis);Object.freeze(x);}Object.freeze(p.ports);}if(p.bodyCells){for(const c of p.bodyCells)Object.freeze(c);Object.freeze(p.bodyCells);}if(p.bodyBoxes){for(const b of p.bodyBoxes){Object.freeze(b.center);Object.freeze(b.half);Object.freeze(b);}Object.freeze(p.bodyBoxes);}if(p.fits)Object.freeze(p.fits);Object.freeze(p);}
  Object.freeze(catalog);
  // Source-geometry parts are registered only after their LDraw mesh has been
  // fetched and parsed. They deliberately have no mechanically verified ports.
  const byId=Object.fromEntries(catalog.map(p=>[p.id,p])),visual=new Map();
  function registerVisualPart({id,name,modelId,model}){
    if(typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id)||id.includes('..'))throw Error('Invalid catalogue part ID.');
    if(typeof modelId!=='string'||!/^[a-z0-9][a-z0-9._-]*$/.test(modelId)||modelId.includes('..'))throw Error('Invalid LDraw model ID.');
    if(byId[id]){
      if(byId[id].kind==='ldraw'&&byId[id].modelId===modelId)return byId[id];
      throw Error('Part already has a different builder model.');
    }
    if(typeof name!=='string'||!name.trim()||name.length>180)throw Error('Invalid part name.');
    const faces=model?.faces,center=model?.center,size=model?.size;
    if(!(faces instanceof Float32Array)||!faces.length||faces.length%12||faces.length>12*25000||
      !Array.isArray(center)||center.length!==3||!Array.isArray(size)||size.length!==3||
      ![...center,...size].every(Number.isFinite)||size.some(v=>v<0||v>6000))throw Error('This model is too large or invalid for assembly editing.');
    const positions=new Float32Array(faces.length/12*9),normals=new Float32Array(positions.length);
    let j=0;
    for(let i=0;i<faces.length;i+=12){
      // LDraw is Y-down with 20 LDU per stud. Centre the visual geometry
      // so rotation and placement use the editor's existing stud grid.
      const tri=[0,3,6].map(k=>[
        (faces[i+k]-center[0])/20,
        -(faces[i+k+1]-center[1])/20,
        (faces[i+k+2]-center[2])/20
      ]);
      const a=tri[0],b=tri[1],c=tri[2],u=b.map((v,k)=>v-a[k]),v=c.map((x,k)=>x-a[k]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;
      for(const point of tri){positions.set(point,j);normals.set(n.map(x=>x/len),j);j+=3;}
    }
    // Only complete LDraw primitive references produce these *candidate* bores.
    // They remain separate from nominal ports and cannot certify physical fit.
    const hints=model.candidatePorts||[];
    if(!Array.isArray(hints)||hints.length>128)throw Error('Invalid LDraw connection hint list.');
    const candidatePorts=Object.freeze(hints.map(p=>{
      const center=p.localCenter,axis=p.localAxis;
      if(!['round','cross'].includes(p.type)||!Array.isArray(center)||center.length!==3||
        !center.every(x=>Number.isFinite(x)&&Math.abs(x)<=1000)||
        !Array.isArray(axis)||axis.length!==3||!axis.every(x=>[-1,0,1].includes(x))||
        axis.reduce((sum,x)=>sum+x*x,0)!==1||!/^([a-z0-9_-]+)\.dat$/.test(p.sourcePrimitive||''))throw Error('Invalid LDraw connection hint.');
      return Object.freeze({type:p.type,localCenter:Object.freeze([...center]),localAxis:Object.freeze([...axis]),
        sourcePrimitive:p.sourcePrimitive,status:'candidate'});
    }));
    const interfaces=model.candidateInterfaces||[];
    if(!Array.isArray(interfaces)||interfaces.length>96)throw Error('Invalid LDraw interface list.');
    const candidateInterfaces=Object.freeze(interfaces.map(p=>{
      if(!['axle','pin','gear'].includes(p.kind)||!['round','cross','spur'].includes(p.profile)||
        (p.kind==='axle'&&p.profile!=='cross')||(p.kind==='pin'&&p.profile!=='round')||
        (p.kind==='gear'&&p.profile!=='spur')||
        !Array.isArray(p.localCenter)||p.localCenter.length!==3||
        !p.localCenter.every(n=>Number.isFinite(n)&&Math.abs(n)<=1000)||
        !Array.isArray(p.localAxis)||p.localAxis.length!==3||
        !p.localAxis.every(n=>[-1,0,1].includes(n))||
        p.localAxis.reduce((sum,n)=>sum+n*n,0)!==1||
        !/^[a-z0-9_-]+\.dat$/.test(p.sourcePrimitive||''))throw Error('Invalid source interface.');
      if(p.kind==='gear'&&(![8,16,24,40].includes(p.teeth)||p.pitchRadiusStuds!==p.teeth/16))
        throw Error('Invalid source gear clue.');
      if(p.kind==='axle'&&(!Number.isFinite(p.lengthStuds)||p.lengthStuds<=0||p.lengthStuds>100))
        throw Error('Invalid source axle span.');
      return Object.freeze({...p,localCenter:Object.freeze([...p.localCenter]),
        localAxis:Object.freeze([...p.localAxis]),status:'candidate'});
    }));
    const def=Object.freeze({id,name:name.trim(),kind:'ldraw',geometryStatus:'preview',modelId,
      sizeStuds:size.map(v=>Math.max(.04,v/20)),mesh:{positions,normals},
      candidatePorts,candidateInterfaces,source:'https://library.ldraw.org/'});
    byId[id]=def;visual.set(id,def);return def;
  }
  return Object.freeze({catalog,byId,visualParts:()=>[...visual.values()],registerVisualPart,studMm:8});
});

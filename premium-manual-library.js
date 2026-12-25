/* Source-only index of nine user-provided Technic manual PDFs.
 * The full PDFs and instruction-page images are private to the conversation:
 * neither bundled, fetched, uploaded, trained on, nor redistributed here.
 * PDF page positions are 1-based. These are only researcher-selected,
 * visually inspected study leads, not part-ID truth or reviewed assemblies.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicPremiumManuals=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const BOOKS=[
  {setNumber:'42056',setName:'Porsche 911 GT3 RS',book:'Complete manual',pageCount:580,sourceStatus:'user-supplied-sample-pages-inspected'},
  {setNumber:'42115',setName:'Lamborghini Sián FKP 37',book:'Book One',pageCount:324,sourceStatus:'user-supplied-partial-pdf-access'},
  {setNumber:'42115',setName:'Lamborghini Sián FKP 37',book:'Book Two',pageCount:332,sourceStatus:'user-supplied-sample-pages-inspected'},
  {setNumber:'42143',setName:'Ferrari Daytona SP3',book:'Book One',pageCount:404,sourceStatus:'user-supplied-sample-pages-inspected'},
  {setNumber:'42143',setName:'Ferrari Daytona SP3',book:'Book Two',pageCount:420,sourceStatus:'user-supplied-sample-pages-inspected'},
  {setNumber:'42172',setName:'McLaren P1',book:'Book One',pageCount:420,sourceStatus:'user-supplied-sample-pages-inspected'},
  {setNumber:'42172',setName:'McLaren P1',book:'Book Two',pageCount:388,sourceStatus:'user-supplied-sample-pages-inspected'},
  {setNumber:'42232',setName:"Koenigsegg Sadair's Spear",book:'Book One',pageCount:496,sourceStatus:'user-supplied-sample-pages-inspected'},
  {setNumber:'42232',setName:"Koenigsegg Sadair's Spear",book:'Book Two',pageCount:480,sourceStatus:'user-supplied-sample-pages-inspected'}
 ];
 const CASES=[
  {id:'42056-b1-p046',setNumber:'42056',book:'Complete manual',page:46,steps:'18–19',focus:'Small gear-and-axle module with pin and shaft inserts',target:'gears/axles'},
  {id:'42056-b1-p096',setNumber:'42056',book:'Complete manual',page:96,steps:'105',focus:'Long structural frame with beams and pin supports',target:'chassis/beams'},
  {id:'42115-b1-p141',setNumber:'42115',book:'Book One',page:141,steps:'183–186',focus:'Long beam, axle and green connector subassemblies',target:'beams/axles'},
  {id:'42115-b1-p181',setNumber:'42115',book:'Book One',page:181,steps:'258–260',focus:'Short linkage with axle and green connectors',target:'linkage/axles'},
  {id:'42115-b2-p006',setNumber:'42115',book:'Book Two',page:6,steps:'501',focus:'Interior/chassis support with pins and beams',target:'beams/pins'},
  {id:'42115-b2-p071',setNumber:'42115',book:'Book Two',page:71,steps:'605',focus:'Lime body linkage and connector assembly sequence',target:'linkage/beam'},
  {id:'42143-b1-p046',setNumber:'42143',book:'Book One',page:46,steps:'17–18',focus:'Early drivetrain frame with shafts and gears',target:'drivetrain/gears'},
  {id:'42143-b1-p096',setNumber:'42143',book:'Book One',page:96,steps:'106',focus:'Compact multi-gear assembly and shaft orientation',target:'gearbox/shafts'},
  {id:'42143-b2-p004',setNumber:'42143',book:'Book Two',page:4,steps:'522',focus:'7-hole beam and pin support added to chassis',target:'beams/pins'},
  {id:'42143-b2-p010',setNumber:'42143',book:'Book Two',page:10,steps:'527',focus:'Red connector linkage with step-by-step pin insertion',target:'linkage/pins'},
  {id:'42172-b1-p046',setNumber:'42172',book:'Book One',page:46,steps:'7–8',focus:'Initial axle and pin-supported transmission module',target:'axles/gears'},
  {id:'42172-b1-p096',setNumber:'42172',book:'Book One',page:96,steps:'90–93',focus:'Compact front assembly with pins and shafts',target:'front-assembly/axles'},
  {id:'42172-b2-p007',setNumber:'42172',book:'Book Two',page:7,steps:'545–547',focus:'Rectangular frame and gear-on-axle attachment',target:'frames/gears'},
  {id:'42172-b2-p020',setNumber:'42172',book:'Book Two',page:20,steps:'564',focus:'Front suspension and steering geometry diagram',target:'suspension/steering'},
  {id:'42232-b1-p046',setNumber:'42232',book:'Book One',page:46,steps:'9–12',focus:'Small axle connector and pinned shaft assembly',target:'axles/pins'},
  {id:'42232-b1-p096',setNumber:'42232',book:'Book One',page:96,steps:'83',focus:'Multi-gear structural transmission module',target:'gears/chassis'},
  {id:'42232-b2-p007',setNumber:'42232',book:'Book Two',page:7,steps:'572–575',focus:'Curved black exterior segment with pin connections',target:'panels/pins'},
  {id:'42232-b2-p046',setNumber:'42232',book:'Book Two',page:46,steps:'629',focus:'Black angular beam and blue axle connections',target:'beams/axles'}
 ];
 function verify(){
   const ids=new Set(),books=new Set();
   for(const b of BOOKS){
     if(!/^[0-9]{4,7}$/.test(b.setNumber)||!Number.isInteger(b.pageCount))
       throw Error('Invalid premium manual metadata.');
     const key=b.setNumber+'|'+b.book;
     if(books.has(key))throw Error('Duplicate premium manual metadata.');
     books.add(key);
   }
   for(const c of CASES){
     const key=c.setNumber+'|'+c.book;
     if(!books.has(key)||ids.has(c.id)||!Number.isInteger(c.page)||
       c.page<1||c.page>BOOKS.find(b=>b.setNumber===c.setNumber&&b.book===c.book).pageCount)
       throw Error('Invalid premium study case metadata.');
     ids.add(c.id);
   }
 }
 verify();
 const books=Object.freeze(BOOKS.map(b=>Object.freeze({...b}))),
   cases=Object.freeze(CASES.map(c=>Object.freeze({...c,groundTruth:'not-provided',
     sourceStatus:'sample-page-visually-reviewed; part-IDs-unverified'})));
 return Object.freeze({books,cases,
   summary:Object.freeze({setCount:5,bookletCount:9,pageCountReported:3844,caseCount:18,
     imageBytesPublished:0,claim:'PDF page metadata and selected study leads only; no verified part recognition or public manual permissions.'})});
});
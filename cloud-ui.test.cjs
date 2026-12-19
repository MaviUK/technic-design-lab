/* Browser integration regression using a simulated SDK, no real accounts or data. */
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const mock=String.raw`
(()=>{
 let listener,session=null,inventory=[],designs=[],designParts=[],seq=0;
 const parts=[
 {part_id:'2780',name:'Technic Pin with Friction Ridges',category:'pin',source_category:'Technic Pins',material:'Plastic',catalogue_status:'source_matched'},
 {part_id:'32524',name:'Technic Beam 1 x 7 Thick',category:'beam',source_category:'Technic Beams',material:'Plastic',catalogue_status:'source_matched'},
 {part_id:'10928',name:'Technic Gear 8 Tooth',category:'gear',source_category:'Technic Gears',material:'Plastic',catalogue_status:'source_matched'},
 ...Array.from({length:1100},(_,i)=>({part_id:'test-'+String(i).padStart(4,'0'),name:'Fixture '+i,category:'beam',source_category:'Technic Beams',material:'Plastic',catalogue_status:'source_matched'}))
 ];
 const colours=[{colour_id:0,name:'Black',rgb:'05131D'},{colour_id:1,name:'Blue',rgb:'0055BF'}];
 const combos=[{part_id:'2780',colour_id:0},{part_id:'32524',colour_id:1}];
 const data=()=>({parts_catalogue:parts,colours,part_colours:combos,inventory,designs,design_parts:designParts});
 class Query {
  constructor(table){this.table=table;this.filters=[];this.orders=[];this.mode='read';}
  select(){return this;}eq(k,v){this.filters.push([k,v]);return this;}
  order(k,options={}){this.orders.push([k,options.ascending!==false]);return this;}
  range(a,b){this.r=[a,b];return this;}single(){this.one=true;return this;}
  upsert(row){this.mode='upsert';this.row=row;return this;}
  delete(){this.mode='delete';return this;}
  then(resolve,reject){try{
    const matches=r=>this.filters.every(([k,v])=>r[k]===v);
    let result;
    if(this.mode==='upsert'){inventory=inventory.filter(r=>!(r.user_id===this.row.user_id&&r.part_id===this.row.part_id&&r.colour_key===this.row.colour_key));inventory.push({...this.row});result=null;}
    else if(this.mode==='delete'){if(this.table==='inventory')inventory=inventory.filter(r=>!matches(r));if(this.table==='designs')designs=designs.filter(r=>!matches(r));result=null;}
    else{result=data()[this.table].filter(matches).map(r=>({...r}));if(this.orders.length)result.sort((a,b)=>{for(const[k,ascending]of this.orders){let cmp=String(a[k]).localeCompare(String(b[k]));if(cmp)return ascending?cmp:-cmp;}return 0;});if(this.r)result=result.slice(this.r[0],this.r[1]+1);if(this.one)result=result[0];}
    return Promise.resolve({data:result,error:null}).then(resolve,reject);
  }catch(e){return Promise.reject(e).then(resolve,reject);}}
 }
 window.supabase={createClient:()=>({
  from:table=>new Query(table),
  rpc:async(name,p={})=>{
    if(name==='catalogue_filters')return {data:{categories:[...new Set(parts.map(r=>r.source_category))].sort(),colours},error:null};
    if(name==='catalogue_page'){const q=(p.p_query||'').toLowerCase();const rows=parts.filter(r=>(!p.p_ids||p.p_ids.includes(r.part_id))&&(!p.p_category||p.p_category===r.source_category)&&(p.p_colour_id==null||combos.some(c=>c.part_id===r.part_id&&c.colour_id===p.p_colour_id))&&q.split(/\s+/).every(w=>[r.part_id,r.name,r.source_category,r.category].join(' ').toLowerCase().includes(w))).sort((a,b)=>(b.part_id===q)-(a.part_id===q)||a.name.localeCompare(b.name)||a.part_id.localeCompare(b.part_id));return {data:{total:rows.length,rows:rows.slice(p.p_offset||0,(p.p_offset||0)+(p.p_limit||40)).map(r=>({...r,colour_ids:combos.filter(c=>c.part_id===r.part_id).map(c=>c.colour_id)}))},error:null};}
    if(name!=='save_technic_design')return {error:{message:'Unexpected RPC'}};const id='fake-'+(++seq),user_id=session.user.id;designs.push({id,user_id,name:p.p_name,kind:p.p_kind,parameters:p.p_parameters,result:p.p_result,engine_version:p.p_engine_version,created_at:new Date().toISOString(),validation_status:'concept_only'});designParts.push(...p.p_parts.map(part=>({...part,user_id,design_id:id})));return {data:id,error:null};},
  auth:{onAuthStateChange(fn){listener=fn;queueMicrotask(()=>fn('INITIAL_SESSION',session));return {};},async signInWithPassword({email}){session={user:{email,id:'fake-user'}};listener?.('SIGNED_IN',session);return {data:{session},error:null};},async signUp(){return {data:{session:null},error:null};},async signOut(){session=null;listener?.('SIGNED_OUT',null);return {error:null};}}
 })};
})();
`;
async function main(){
 const root=__dirname,server=http.createServer((req,res)=>{
   const name=decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'')||'index.html',filename=path.join(root,name);
   if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);res.end();return;}
   res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':'text/html');res.end(fs.readFileSync(filename));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
   browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
   const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1',route=>route.fulfill({contentType:'application/javascript',body:mock}));
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForFunction(()=>document.querySelector('#cloud-state').textContent==='Supabase connected');
   await page.locator('[data-tab=catalog]').click();
   await page.waitForFunction(()=>document.querySelector('#catalog-count').textContent.includes('1,103'));
   await page.locator('#catalog-search').fill('2780');
   await page.waitForFunction(()=>document.querySelector('#catalog-count').textContent.startsWith('1 part'));
   assert.equal(await page.locator('#parts .db-card').count(),1);
   await page.locator('#catalog-colour').selectOption('1');
   await page.waitForFunction(()=>document.querySelector('#catalog-count').textContent.startsWith('0 parts'));
   assert.equal(await page.locator('#parts .db-card').count(),0);
   await page.locator('#catalog-colour').selectOption('0');
   await page.waitForFunction(()=>document.querySelector('#catalog-count').textContent.startsWith('1 part'));
   assert.equal(await page.locator('#parts .db-card').count(),1);
   await page.getByRole('button',{name:'Inventory quantity',exact:true}).click();
   await page.locator('#auth-form [name=email]').fill('test@example.invalid');
   await page.locator('#auth-form [name=password]').fill('test-password-123');
   await page.locator('#signin-submit').click();
   await page.waitForFunction(()=>!document.querySelector('#account-dialog').open&&document.querySelector('#account-button').textContent==='Account');
   await page.getByRole('button',{name:'Inventory quantity',exact:true}).click();
   await page.locator('#inventory-colour-select').selectOption('rb:0');
   await page.locator('#inventory-form [name=quantity]').fill('12');
   await page.locator('#inventory-form [name=notes]').fill('Test bin');
   await page.locator('#inventory-save').click();
   await page.waitForFunction(()=>!document.querySelector('#inventory-dialog').open);
   await page.locator('[data-tab=inventory]').click();
   await page.waitForFunction(()=>document.querySelector('#inventory-content').textContent.includes('12 pieces')&&document.querySelector('#inventory-content').textContent.includes('Black'));
   await page.locator('[data-tab=gears]').click();
   await page.locator('[data-save-design=gear_train]').click();
   await page.locator('#save-design-form [name=name]').fill('Test reduction');
   await page.locator('#save-design-button').click();
   await page.waitForFunction(()=>document.querySelector('#saved-content').textContent.includes('Test reduction')&&!document.querySelector('#saved').classList.contains('hidden'));
   await page.locator('#saved-content button').filter({hasText:'Open'}).click();
   await page.waitForFunction(()=>!document.querySelector('#gears').classList.contains('hidden'));
   await page.locator('[data-tab=connections]').click();
   await page.locator('[data-save-design=custom]').click();
   await page.locator('#save-design-form [name=name]').fill('Test assembly');
   await page.locator('#save-design-button').click();
   await page.waitForFunction(()=>document.querySelector('#saved-content').textContent.includes('Test assembly')&&!document.querySelector('#saved').classList.contains('hidden'));
   await page.locator('[data-tab=editor]').click();
   await page.locator('#editor-new').click();
   await page.locator('#editor-search').fill('32524');
   await page.locator('#editor-add-colour').selectOption('rb:1');
   await page.locator('#editor-add').click();
   assert.equal(await page.locator('#editor-piece-count').textContent(),'1 piece');
   await page.locator('[data-nudge="1,.5"]').click();
   await page.locator('[data-rotate="1"]').click();
   await page.locator('#editor-save').click();
   await page.locator('#save-design-form [name=name]').fill('Test 3D model');
   await page.locator('#save-design-button').click();
   await page.waitForFunction(()=>document.querySelector('#saved-content').textContent.includes('Test 3D model'));
   await page.locator('#saved-content .saved-card').filter({hasText:'Test 3D model'}).getByRole('button',{name:'Open'}).click();
   await page.waitForFunction(()=>!document.querySelector('#editor').classList.contains('hidden'));
   assert.equal(await page.locator('#editor-y').inputValue(),'0.5');
   assert.equal(await page.locator('#editor-selected-colour').inputValue(),'rb:1');
   await page.locator('#account-button').click();
   await page.locator('#signout-button').click();
   await page.waitForFunction(()=>document.querySelector('#saved-content').textContent.includes('Sign in to access'));
   await page.locator('[data-tab=inventory]').click();
   assert(!(await page.locator('#inventory-content').textContent()).includes('Test bin'));
   await page.setViewportSize({width:390,height:844});await page.locator('[data-tab=catalog]').click();
   await page.locator('#catalog-search').fill('');
   await page.locator('#catalog-colour').selectOption('');
   await page.waitForTimeout(100);
   await page.locator('[data-tab=editor]').click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile horizontal overflow');
   assert.deepEqual(errors,[]);
   console.log('PASS browser catalogue pagination, search, colour filtering, sign-in, inventory save, gear and assembly save/open, sign-out privacy, mobile width.');
 }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

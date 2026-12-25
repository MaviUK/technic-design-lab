/* Supabase-backed catalogue and private project tools. Only the publishable key is in the browser. */
(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = String(text);
    if (cls) el.className = cls;
    return el;
  };
  const button = (label, fn, cls='ghost') => {
    const el = node('button', label, cls); el.type='button'; el.addEventListener('click',fn); return el;
  };
  const status = (selector, text, error=false) => {
    const el=q(selector); el.textContent=text; el.classList.toggle('error',error);
  };
  const option = (value,label) => { const o=node('option',label); o.value=String(value); return o; };
  const pretty = s => String(s||'Other').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  const local = new Map(TechnicParts.catalog.map(p => [p.id,p]));
  const fallback = TechnicParts.catalog.map(p=>({part_id:p.id,name:p.name,category:p.kind,source_category:pretty(p.kind),catalogue_status:p.id==='3648'?'legacy_alias':'prototype',material:null}));
  let catalogue=fallback, byPart=new Map(fallback.map(p=>[p.part_id,p])), colourList=[], byColour=new Map(), colourByPart=new Map(), catalogueReady=false;
  let page=0, pageSize=40, loadPromise=null, pageTotal=0, pageRequest=0, categoriesFromServer=[];
  let session=null, authEpoch=0, inventory=[], designs=[], privateLoading=false,privateRequest=0,inventoryLoaded=false;
  let editingPart=null, pendingDesign=null;
  let prototypeInventoryEpoch=0;
  const prototypeInventoryListeners=new Set();
  function invalidatePrototypeInventory(){prototypeInventoryEpoch++;for(const fn of prototypeInventoryListeners)fn();}
  const cfg=window.TECHNIC_CLOUD;
  let db=null;
  try { if(cfg?.url&&cfg?.key&&window.supabase?.createClient) db=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}); }
  catch (_) { /* offline engineering workspace still works */ }
  function setCloudStatus(s,online=false) { const e=q('#cloud-state');e.textContent=s;e.classList.toggle('online',online); }
  const err=e=>e?.message||'Something went wrong. Try again.';
  async function checked(query) { const {data,error}=await query;if(error)throw error;return data; }
  async function allRows(build) {
    const result=[],batch=1000;
    for(let offset=0;;offset+=batch) {
      const rows=await checked(build().range(offset,offset+batch-1));
      if(!Array.isArray(rows))throw Error('Unexpected response from Supabase.');
      result.push(...rows);if(rows.length<batch)return result;
      if(offset>=100000)throw Error('The result is too large to load safely.');
    }
  }
  function fillFilters() {
    const category=q('#catalog-category'), colour=q('#catalog-colour'), oldCat=category.value, oldColour=colour.value;
    const categories=catalogueReady?categoriesFromServer:[...new Set(catalogue.map(p=>p.source_category||pretty(p.category)))].sort();
    category.replaceChildren(option('','All categories'),...categories.map(c=>option(c,c)));
    category.value=categories.includes(oldCat)?oldCat:'';
    const knownColours=colourList.filter(c=>c.colour_id!==-1&&c.colour_id!==9999).sort((a,b)=>a.name.localeCompare(b.name));
    colour.replaceChildren(option('','All colours'),...knownColours.map(c=>option(c.colour_id,c.name)));
    colour.value=knownColours.some(c=>String(c.colour_id)===oldColour)?oldColour:'';
  }
  function renderCatalogue() {
    const search=q('#catalog-search').value.trim().toLowerCase(), words=search.split(/\s+/).filter(Boolean);
    const cat=q('#catalog-category').value,col=q('#catalog-colour').value,nominal=q('#catalog-nominal').checked;
    const matches=catalogueReady?catalogue:catalogue.filter(p=>{
      if(catalogueReady&&p.catalogue_status==='legacy_alias'&&!(search===p.part_id||nominal))return false;
      if(cat&&(p.source_category||pretty(p.category))!==cat)return false;
      if(col&&!colourByPart.get(p.part_id)?.has(Number(col)))return false;
      if(nominal&&!['nominal','pitch-only','preview'].includes(local.get(p.part_id)?.geometryStatus))return false;
      const hay=[p.part_id,p.name,p.source_category,p.category,p.material].filter(Boolean).join(' ').toLowerCase();
      return words.every(w=>hay.includes(w));
    }).sort((a,b)=>a.part_id===search?-1:b.part_id===search?1:a.name.localeCompare(b.name)||a.part_id.localeCompare(b.part_id));
    const total=catalogueReady?pageTotal:matches.length;
    const pages=Math.max(1,Math.ceil(total/pageSize)); page=Math.max(0,Math.min(page,pages-1));
    q('#catalog-count').textContent=total.toLocaleString('en-GB')+(total===1?' part':' parts')+(catalogueReady?'':' · offline prototype');
    q('#catalog-page').textContent=(page+1)+' / '+pages;
    q('#catalog-prev').disabled=page===0;q('#catalog-next').disabled=page+1>=pages;
    const grid=q('#parts');window.LDrawPreview?.reset();window.LDrawPreview?.showCoverage?.();grid.replaceChildren();
    if(!matches.length){grid.append(node('div','No matching parts. Try a different search or filter.','empty-state'));return;}
    for(const p of (catalogueReady?matches:matches.slice(page*pageSize,(page+1)*pageSize))) {
      const card=node('article',null,'panel db-card'), model=local.get(p.part_id);
      card.append(node('span',p.part_id,'part-code'),node('h3',p.name),node('p',p.source_category||pretty(p.category),'db-meta'));
      if(p.material)card.append(node('p',p.material,'db-meta'));
      if(p.bricklink_category_id!=null){
        const details=[p.bricklink_weight_grams!=null?p.bricklink_weight_grams+' g':null,p.bricklink_dimensions&&!p.bricklink_dimensions.includes('?')?p.bricklink_dimensions+' (catalogue dimensions)':null].filter(Boolean);
        if(details.length)card.append(node('p',details.join(' · '),'db-meta'));
        if(p.bricklink_alternate_ids)card.append(node('p','Alternate IDs: '+p.bricklink_alternate_ids,'db-meta'));
        const link=node('a','View on BrickLink','db-meta');link.href='https://www.bricklink.com/v2/catalog/catalogitem.page?P='+encodeURIComponent(p.part_id);link.target='_blank';link.rel='noopener noreferrer';card.append(link);
      }
      const known=[...(colourByPart.get(p.part_id)||[])].filter(id=>id!==-1&&id!==9999);
      card.append(node('p',known.length?known.length+' catalogued '+(known.length===1?'colour':'colours'):'Colour data unavailable','db-meta'));
      if(p.catalogue_status==='legacy_alias')card.append(node('span','Generic prototype ID — choose a catalogued variant','badge warn'));
      else if(model?.geometryStatus==='nominal')card.append(node('span','Nominal connection model','badge'));
      else if(model?.geometryStatus==='pitch-only')card.append(node('span','Pitch geometry only','badge'));
      else if(model?.geometryStatus==='preview')card.append(node('span','Visual only — attachments unmodelled','badge warn'));
      if(p.catalogue_status==='source_matched')card.append(button('Inventory quantity',()=>openInventory(p)));
      if(['nominal','preview'].includes(model?.geometryStatus)&&window.TechnicEditor)card.append(button('Use in 3D builder',()=>window.TechnicEditor.selectFromCatalogue(p.part_id)));
      grid.append(card);window.LDrawPreview?.attach(card,p);
    }
  }
  function cacheRows(rows){
    for(const p of rows){byPart.set(p.part_id,p);colourByPart.set(p.part_id,new Set(p.colour_ids||[]));}
  }
  async function fetchCatalogueRows(ids){
    if(!ids.length)return;
    for(let offset=0;offset<ids.length;offset+=100){
      const data=await checked(db.rpc('catalogue_page',{p_ids:ids.slice(offset,offset+100),p_limit:100}));
      cacheRows(data.rows||[]);
    }
  }
  async function loadPage(){
    if(!catalogueReady){renderCatalogue();return;}
    const request=++pageRequest, cat=q('#catalog-category').value,col=q('#catalog-colour').value,nominal=q('#catalog-nominal').checked;
    status('#catalog-message','Loading matching parts…');
    try{
      const data=await checked(db.rpc('catalogue_page',{p_query:q('#catalog-search').value.trim(),p_category:cat,p_colour_id:col===''?null:Number(col),p_ids:nominal?[...local.keys()]:null,p_offset:page*pageSize,p_limit:pageSize}));
      if(request!==pageRequest)return;
      catalogue=data.rows||[];pageTotal=Number(data.total)||0;
      if(page>0&&page*pageSize>=pageTotal){page=Math.max(0,Math.ceil(pageTotal/pageSize)-1);return loadPage();}
      cacheRows(catalogue);renderCatalogue();status('#catalog-message','');
    }catch(e){if(request===pageRequest)status('#catalog-message','Catalogue search failed: '+err(e),true);}
  }
  async function loadCatalogue(force=false) {
    if(loadPromise)return loadPromise;
    if(catalogueReady&&!force)return;
    if(!db){setCloudStatus('Offline');status('#catalog-message','Cloud unavailable. The local engineering parts are still available.',true);return;}
    status('#catalog-message','Loading catalogue filters…');
    q('#catalog-refresh').disabled=true;
    loadPromise=(async()=>{
      try {
        const filters=await checked(db.rpc('catalogue_filters'));
        categoriesFromServer=filters.categories||[];colourList=filters.colours||[];byColour=new Map(colourList.map(c=>[c.colour_id,c]));
        await fetchCatalogueRows([...local.keys()]);
        catalogueReady=true;fillFilters();
        await loadPage();setCloudStatus('Supabase connected',true);
        renderInventory();window.TechnicEditor?.cloudChange();
      } catch(e) {
        setCloudStatus(catalogueReady?'Previously loaded · offline':'Offline');
        status('#catalog-message','Cloud catalogue unavailable: '+err(e),true);
      } finally {q('#catalog-refresh').disabled=false;loadPromise=null;}
    })();
    return loadPromise;
  }
  function requireAccount(message) {
    if(!db){openAccount('The cloud client is unavailable. Check your internet connection.');return false;}
    if(!session?.user){openAccount(message||'Sign in to use your private workspace.');return false;}
    return true;
  }
  function openAccount(message='') { syncAccount();status('#auth-message',message);if(!q('#account-dialog').open)q('#account-dialog').showModal(); }
  function syncAccount() {
    const signed=!!session?.user;
    q('#account-title').textContent=signed?'My account':'Sign in';
    q('#account-button').textContent=signed?'Account':'Sign in';
    q('#account-signed-out').classList.toggle('hidden',signed);
    q('#account-signed-in').classList.toggle('hidden',!signed);
    q('#account-email').textContent=signed?session.user.email||'Signed in':'';
  }
  function setSession(next) {
    const oldId=session?.user?.id,newId=next?.user?.id;session=next;
    if(oldId!==newId){invalidatePrototypeInventory();if(oldId)window.TechnicEditor?.clearPrivate();authEpoch++;privateRequest++;inventory=[];designs=[];privateLoading=false;inventoryLoaded=false;editingPart=null;pendingDesign=null;q('#inventory-dialog').close();q('#save-dialog').close();status('#inventory-message','');status('#saved-message','');}
    syncAccount();renderInventory();renderSaved();window.TechnicEditor?.cloudChange();
    if(newId&&oldId!==newId)void loadPrivate();
  }
  let authBusy=false;
  async function authenticate(signup=false) {
    if(authBusy)return;
    if(!db){status('#auth-message','Cloud client unavailable. Check your internet connection.',true);return;}
    const form=q('#auth-form');if(!form.reportValidity())return;
    const {email,password}=Object.fromEntries(new FormData(form));
    authBusy=true;q('#signin-submit').disabled=true;q('#signup-button').disabled=true;
    status('#auth-message',signup?'Creating account…':'Signing in…');
    try{
      const creds={email:email.trim(),password};
      if(signup&&/^https?:$/.test(location.protocol))creds.options={emailRedirectTo:location.origin+location.pathname};
      const result=signup?await db.auth.signUp(creds):await db.auth.signInWithPassword(creds);
      if(result.error)throw result.error;
      form.elements.password.value='';
      if(result.data?.session){setSession(result.data.session);q('#account-dialog').close();status('#auth-message','');}
      else status('#auth-message','Check your email to confirm the account, then return here and sign in.');
    }catch(e){status('#auth-message',err(e),true);}
    finally{authBusy=false;q('#signin-submit').disabled=false;q('#signup-button').disabled=false;}
  }
  async function loadPrivate(force=false) {
    if(!db||!session?.user||(privateLoading&&!force))return;
    const uid=session.user.id,epoch=authEpoch,request=++privateRequest;privateLoading=true;
    status('#inventory-message','Loading your inventory…');status('#saved-message','Loading your designs…');
    try {
      const [parts,saved]=await Promise.all([
        allRows(()=>db.from('inventory').select('part_id,colour_key,quantity,notes').eq('user_id',uid).order('part_id').order('colour_key')),
        allRows(()=>db.from('designs').select('id,name,kind,created_at,engine_version,validation_status').eq('user_id',uid).order('created_at',{ascending:false}).order('id'))
      ]);
      if(authEpoch!==epoch||privateRequest!==request)return;
      await fetchCatalogueRows([...new Set(parts.map(p=>p.part_id))].filter(id=>!byPart.get(id)?.colour_ids));if(authEpoch!==epoch||privateRequest!==request)return;inventory=parts;designs=saved;inventoryLoaded=true;status('#inventory-message','');status('#saved-message','');renderInventory();renderSaved();window.TechnicEditor?.cloudChange();
    }catch(e){if(authEpoch===epoch&&privateRequest===request){status('#inventory-message',err(e),true);status('#saved-message',err(e),true);}}
    finally{if(authEpoch===epoch&&privateRequest===request)privateLoading=false;}
  }
  function colourInfo(key) {
    if(key?.startsWith('rb:'))return byColour.get(Number(key.slice(3)))||{name:'Colour '+key.slice(3)};
    return {name:key==='unspecified'?'Unspecified':key||'Unspecified'};
  }
  function inventoryRow(partId,key) {return inventory.find(r=>r.part_id===partId&&r.colour_key===key);}
  function renderInventory() {
    const el=q('#inventory-content');el.replaceChildren();
    if(!session?.user){el.append(node('p','Sign in to see and manage your private inventory.'),button('Sign in',()=>openAccount()));return;}
    if(!inventory.length){el.append(node('p','Your inventory is empty. Find a part in the catalogue to record your first quantity.'),button('Browse catalogue',()=>q('[data-tab="catalog"]').click()));return;}
    const total=inventory.reduce((sum,r)=>sum+r.quantity,0);
    el.append(node('p',total.toLocaleString('en-GB')+' pieces across '+inventory.length+' part-colour entries','parts-note'));
    const wrap=node('div',null,'tablewrap'),table=node('table',null,'inventory-table'),head=node('thead'),headRow=node('tr');
    for(const text of ['Part','Colour','Quantity','Notes',''])headRow.append(node('th',text));head.append(headRow);table.append(head);
    const tbody=node('tbody');
    for(const row of inventory){
      const tr=node('tr'),p=byPart.get(row.part_id)||{part_id:row.part_id,name:row.part_id},partCell=node('td');
      partCell.append(node('strong',p.name),node('p',row.part_id,'part-code'));tr.append(partCell);
      const colourCell=node('td'),c=colourInfo(row.colour_key);
      if(/^[A-Fa-f0-9]{6}$/.test(c.rgb||'')){const dot=node('span',null,'colour-dot');dot.style.backgroundColor='#'+c.rgb;colourCell.append(dot);}
      colourCell.append(document.createTextNode(c.name));tr.append(colourCell,node('td',row.quantity),node('td',row.notes||'—','inventory-note'));
      const action=node('td');action.append(button('Edit',()=>openInventory(p,row.colour_key)));tr.append(action);tbody.append(tr);
    }
    table.append(tbody);wrap.append(table);el.append(wrap);
  }
  function openInventory(part,initialKey='unspecified') {
    if(!requireAccount('Sign in before recording your inventory.'))return;
    if(!catalogueReady){status('#inventory-message','Load the cloud catalogue before editing inventory.',true);return;}
    editingPart=part;
    q('#inventory-part-label').textContent=part.name+' · '+part.part_id;
    const field=q('#inventory-colour-select'),ids=[...(colourByPart.get(part.part_id)||[])].filter(id=>id!==-1&&id!==9999);
    const options=[option('unspecified','Unspecified')];
    ids.map(id=>byColour.get(id)).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name)).forEach(c=>options.push(option('rb:'+c.colour_id,c.name)));
    if(!options.some(o=>o.value===initialKey))options.push(option(initialKey,colourInfo(initialKey).name+' (previously recorded)'));
    field.replaceChildren(...options);field.value=initialKey;fillInventoryForm();
    status('#inventory-dialog-message','');q('#inventory-dialog').showModal();
  }
  function fillInventoryForm(){
    if(!editingPart)return;
    const form=q('#inventory-form'),existing=inventoryRow(editingPart.part_id,form.elements.colour.value);
    form.elements.quantity.value=existing?.quantity??1;form.elements.notes.value=existing?.notes??'';
  }
  async function saveInventory(e) {
    e.preventDefault();if(!editingPart||!requireAccount())return;
    const form=e.currentTarget,raw=Object.fromEntries(new FormData(form)),quantity=Number(raw.quantity);
    if(!Number.isInteger(quantity)||quantity<0||quantity>1000000){status('#inventory-dialog-message','Enter a whole quantity from 0 to 1,000,000.',true);return;}
    const partId=editingPart.part_id,colourKey=raw.colour,uid=session.user.id,epoch=authEpoch;
    q('#inventory-save').disabled=true;status('#inventory-dialog-message','Saving…');
    try{
      if(quantity===0)await checked(db.from('inventory').delete().eq('user_id',uid).eq('part_id',partId).eq('colour_key',colourKey));
      else await checked(db.from('inventory').upsert({user_id:uid,part_id:partId,colour_key:colourKey,quantity,notes:raw.notes.trim()},{onConflict:'user_id,part_id,colour_key'}));
      if(authEpoch!==epoch)return;
      invalidatePrototypeInventory();inventory=inventory.filter(r=>!(r.part_id===partId&&r.colour_key===colourKey));
      if(quantity>0)inventory.push({part_id:partId,colour_key:colourKey,quantity,notes:raw.notes.trim()});
      inventory.sort((a,b)=>a.part_id.localeCompare(b.part_id)||a.colour_key.localeCompare(b.colour_key));renderInventory();
      q('#inventory-dialog').close();await loadPrivate(true);if(authEpoch===epoch){status('#inventory-message','Inventory saved.');status('#catalog-message','Inventory saved.');}
    }catch(e){status('#inventory-dialog-message',err(e),true);}
    finally{q('#inventory-save').disabled=false;}
  }
  function beginSave(kind) {
    if(!requireAccount('Sign in before saving your design.'))return;
    try{pendingDesign=window.technicDesignSnapshot(kind);if(!pendingDesign)throw Error('Calculate a design first.');
      q('#save-design-form').reset();status('#save-dialog-message','');q('#save-dialog').showModal();
    }catch(e){alert(err(e));}
  }
  async function saveDesign(e) {
    e.preventDefault();if(!pendingDesign||!requireAccount())return;
    const form=e.currentTarget,name=form.elements.name.value.trim(),epoch=authEpoch;
    if(!name){status('#save-dialog-message','Enter a design name.',true);return;}
    const snapshot=pendingDesign;
    q('#save-design-button').disabled=true;status('#save-dialog-message','Saving design and parts list…');
    try {
      await checked(db.rpc('save_technic_design',{p_name:name,p_kind:snapshot.kind,p_parameters:snapshot.parameters,p_result:snapshot.result,p_parts:snapshot.parts.map(p=>({part_id:p.id,quantity:p.quantity,colour_key:p.colour_key||'unspecified'})),p_engine_version:snapshot.parameters?.editor==='3d-v1'?'0.5':'0.3'}));
      if(authEpoch!==epoch)return;
      q('#save-dialog').close();pendingDesign=null;
      await loadPrivate(true);
      if(authEpoch===epoch){q('[data-tab="saved"]').click();status('#saved-message','Design saved.');}
    }catch(e){status('#save-dialog-message',err(e),true);}
    finally{q('#save-design-button').disabled=false;}
  }
  function renderSaved(){
    const el=q('#saved-content');el.replaceChildren();
    if(!session?.user){const card=node('div',null,'panel pad');card.append(node('p','Sign in to access your saved designs.'),button('Sign in',()=>openAccount()));el.append(card);return;}
    if(!designs.length){el.append(node('div','No saved designs. Save one from the 3D builder or an engineering planner.','empty-state'));return;}
    for(const d of designs){
      const card=node('article',null,'panel saved-card'),actions=node('div',null,'actions');
      const kind={gear_train:'Gear train',chassis:'Chassis brief',custom:['0.4','0.5'].includes(d.engine_version)?'3D assembly':'Connection assembly'}[d.kind]||pretty(d.kind);
      card.append(node('h3',d.name),node('p',kind,'db-meta'),node('p',new Date(d.created_at).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}),'db-meta'),node('span','Concept only','badge warn'));
      actions.append(button('Open',()=>openSaved(d.id)),button('JSON',()=>exportSaved(d.id)),button('Delete',()=>deleteSaved(d),'ghost danger'));card.append(actions);el.append(card);
    }
  }
  async function getDesign(id) {
    if(!requireAccount())throw Error('Sign in first.');
    return checked(db.from('designs').select('id,name,kind,parameters,result,engine_version,created_at,validation_status').eq('id',id).eq('user_id',session.user.id).single());
  }
  async function openSaved(id) {
    const epoch=authEpoch;status('#saved-message','Opening design…');
    try{const design=await getDesign(id);if(authEpoch!==epoch)return;
      if(design.kind==='custom'&&design.parameters?.editor==='3d-v1')await window.TechnicEditor?.hydrate?.(design);
      if(authEpoch!==epoch)return;
      if(!window.technicOpenSaved(design)){q('[data-tab="saved"]').click();throw Error('This saved design cannot be reconstructed by this version. Its original JSON is still available.');}
      status('#saved-message','');
    }catch(e){status('#saved-message',err(e),true);}
  }
  async function exportSaved(id){
    const epoch=authEpoch;status('#saved-message','Preparing JSON…');
    try{
      const design=await getDesign(id);if(authEpoch!==epoch)return;
      const parts=await allRows(()=>db.from('design_parts').select('part_id,colour_key,quantity').eq('design_id',id).eq('user_id',session.user.id).order('part_id').order('colour_key'));
      if(authEpoch!==epoch)return;download('technic-design-'+id+'.json',JSON.stringify({...design,parts},null,2),'application/json');status('#saved-message','');
    }catch(e){status('#saved-message',err(e),true);}
  }
  async function deleteSaved(d){
    if(!requireAccount()||!confirm('Delete "'+d.name+'" and its saved parts list?'))return;
    const epoch=authEpoch;
    try{await checked(db.from('designs').delete().eq('id',d.id).eq('user_id',session.user.id));if(authEpoch!==epoch)return;designs=designs.filter(x=>x.id!==d.id);renderSaved();await loadPrivate(true);if(authEpoch===epoch)status('#saved-message','Design deleted.');}
    catch(e){status('#saved-message',err(e),true);}
  }
  window.TechCloud={tabChanged(tab){
    if(tab==='catalog'||tab==='editor')void loadCatalogue();
    if(tab==='inventory'){renderInventory();void loadCatalogue();if(session?.user)void loadPrivate();}
    if(tab==='saved'){renderSaved();if(session?.user)void loadPrivate();}
  },loadCatalogue,
    async ldrawIds(release){
      if(!db)throw Error('Cloud unavailable');
      // Keyset pagination stays correct while new model bundles are being imported.
      const ids=[];let last='';
      for(let page=0;page<100;page++){
        const rows=await checked(db.from('part_ldraw_assets').select('model_id').eq('release',release).gt('model_id',last).order('model_id').limit(1000));
        if(!Array.isArray(rows))throw Error('Unexpected model list');
        if(!rows.length)return ids;
        for(const row of rows)ids.push(row.model_id);
        const next=rows[rows.length-1].model_id;if(next===last)throw Error('Model list did not advance');last=next;
        if(rows.length<1000)return ids;
      }
      throw Error('Model list exceeds safe limit');
    },
    async ldrawBundle(id,release){if(!db)throw Error('Cloud unavailable');return checked(db.from('part_ldraw_assets').select('bundle_base64,compressed_bytes').eq('model_id',id).eq('release',release).single());},
    async searchLDrawCatalogue(query){
      if(!db)throw Error('Cloud catalogue unavailable');
      if(typeof query!=='string'||query.trim().length<2||query.trim().length>80)
        throw Error('Enter a part name containing 2–80 characters.');
      // Use the same read-only, paginated public catalogue RPC as the main
      // Parts tab. Never download model geometry from a text search.
      const page=await checked(db.rpc('catalogue_page',{
        p_query:query.trim(),p_offset:0,p_limit:100
      }));
      if(!page||!Array.isArray(page.rows))throw Error('Catalogue search returned invalid data.');
      return {rows:page.rows,total:Number(page.total)||0,
        truncated:Number(page.total)>100};
    },
    // Fresh, scoped, read-only requests; no notes, account ID or unrelated stock returned.
    async prototypeInventory(partIds){
      if(!db||!session?.user)throw Error('Sign in to check recorded inventory.');
      if(!Array.isArray(partIds)||!partIds.length||partIds.length>30||partIds.some(id=>typeof id!=='string'||id.length>80||!id)||new Set(partIds).size!==partIds.length)throw Error('Invalid prototype part IDs.');
      const uid=session.user.id,epoch=prototypeInventoryEpoch;
      const chunks=await Promise.all(partIds.map(partId=>allRows(()=>db.from('inventory').select('part_id,colour_key,quantity').eq('user_id',uid).eq('part_id',partId).order('colour_key'))));
      if(epoch!==prototypeInventoryEpoch||uid!==session?.user?.id)throw Error('Account or inventory changed.');
      return chunks.flat().map(r=>({part_id:r.part_id,colour_key:r.colour_key,quantity:r.quantity}));
    },
    subscribePrototypeInventory(fn){prototypeInventoryListeners.add(fn);return ()=>prototypeInventoryListeners.delete(fn);},
    editorColours(part){return [...(colourByPart.get(part)||[])].filter(id=>id!==-1&&id!==9999).map(id=>byColour.get(id)).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));},
    editorColour(key){return colourInfo(key);},
    async referenceToken(){
      if(!db||!session?.user){openAccount('Sign in to generate AI reference sheets. Local photos and sheet imports need no account.');throw Error('Sign in, then choose the photo again.');}
      const result=await db.auth.getSession();const token=result.data?.session?.access_token;
      if(result.error||!token)throw Error('Sign in again to use the reference generator.');
      return token;
    },
    editorSignedIn(){return !!session?.user;},
    editorQuantity(part,key){return inventoryLoaded?(inventoryRow(part,key)?.quantity||0):null;}
  };
  for(const id of ['catalog-search','catalog-category','catalog-colour','catalog-nominal'])q('#'+id).addEventListener(id==='catalog-search'?'input':'change',()=>{page=0;return loadPage();});
  q('#catalog-prev').onclick=()=>{page--;return loadPage();};
  q('#catalog-next').onclick=()=>{page++;return loadPage();};
  q('#catalog-refresh').onclick=()=>{page=0;window.LDrawPreview?.refresh?.();void loadCatalogue(true);};
  q('#account-button').onclick=()=>openAccount();
  q('#auth-form').addEventListener('submit',e=>{e.preventDefault();void authenticate(false);});
  q('#signup-button').onclick=()=>void authenticate(true);
  q('#signout-button').onclick=async()=>{try{const {error}=await db.auth.signOut({scope:'local'});if(error)throw error;setSession(null);q('#account-dialog').close();}catch(e){status('#auth-message',err(e),true);}};
  q('#inventory-add').onclick=()=>q('[data-tab="catalog"]').click();
  q('#inventory-colour-select').onchange=fillInventoryForm;
  q('#inventory-form').addEventListener('submit',saveInventory);
  q('#save-design-form').addEventListener('submit',saveDesign);
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>q('#'+b.dataset.close).close()));
  document.querySelectorAll('[data-save-design]').forEach(b=>b.addEventListener('click',()=>beginSave(b.dataset.saveDesign)));
  fillFilters();renderCatalogue();syncAccount();renderInventory();renderSaved();
  if(db){
    db.auth.onAuthStateChange((_event,next)=>{setTimeout(()=>setSession(next),0);});
    void loadCatalogue();
  }else{setCloudStatus('Offline');status('#catalog-message','Cloud client unavailable. Showing local engineering parts.',true);}
})();

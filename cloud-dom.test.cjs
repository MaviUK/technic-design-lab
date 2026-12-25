/* Dependency-free DOM/SDK integration test. A browser rendering test is separate. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Element{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.events={};this.style={};this.dataset={};this.value='';this.open=false;this.disabled=false;this.checked=false;this._text='';this.classes=new Set();this.classList={toggle:(k,v)=>v===undefined?(this.classes.has(k)?this.classes.delete(k):this.classes.add(k)):v?this.classes.add(k):this.classes.delete(k)};}
 set className(v){this.classes=new Set(String(v).split(/\s+/));}get className(){return [...this.classes].join(' ');}
 set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...els){this.children.push(...els);}
 replaceChildren(...els){this._text='';this.children=[...els];if(this.tagName==='SELECT')this.value=els[0]?.value||'';}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
 async emit(k){const e={currentTarget:this,preventDefault(){}};for(const f of this.events[k]||[])await f(e);if(this['on'+k])await this['on'+k](e);}
 showModal(){this.open=true;}close(){this.open=false;}reportValidity(){return true;}reset(){for(const e of Object.values(this.elements||{}))e.value='';}
}
async function main(){
 const nodes=new Map(),formFields=(id,fields)=>{const f=new Element('form');f.elements=Object.fromEntries(fields.map(k=>[k,new Element('input')]));nodes.set('#'+id,f);return f;};
 const selectIds=['catalog-category','catalog-colour','inventory-colour-select'];for(const id of selectIds)nodes.set('#'+id,new Element('select'));
 const auth=formFields('auth-form',['email','password']),inv=formFields('inventory-form',['colour','quantity','notes']),save=formFields('save-design-form',['name']);
 inv.elements.colour=nodes.get('#inventory-colour-select');
 const saveBtns=['gear_train','chassis','custom'].map(k=>{const b=new Element('button');b.dataset.saveDesign=k;return b;});
 const q=s=>{if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);};
 const document={querySelector:q,querySelectorAll:s=>s==='[data-save-design]'?saveBtns:[],createElement:tag=>new Element(tag),createTextNode:text=>{const e=new Element('#text');e.textContent=text;return e;}};
 const scope={document,TECHNIC_CLOUD:{url:'https://example.invalid',key:'sb_publishable_test'},TechnicParts:{catalog:[{id:'2780',name:'Pin',kind:'pin',geometryStatus:'nominal'}]},location:{protocol:'https:',origin:'https://example.invalid',pathname:'/'},setTimeout,queueMicrotask,console,alert:m=>{throw Error(m);},confirm:()=>true,download:()=>{},
  FormData:class{constructor(f){this.f=f;}*[Symbol.iterator](){for(const [k,v] of Object.entries(this.f.elements))yield [k,v.value];}},
  technicDesignSnapshot:kind=>({kind,parameters:{target:3},result:{ratio:3},parts:[{id:'10928',quantity:2}]}),technicOpenSaved:()=>true};
 scope.window=scope;
 for(const tab of ['gears','chassis','connections','catalog','inventory','saved'])q('[data-tab="'+tab+'"]').onclick=()=>scope.TechCloud.tabChanged(tab);
 const testSrc=fs.readFileSync(require.resolve('./cloud-ui.test.cjs'),'utf8');
 const mock=testSrc.split('const mock=String.raw`')[1].split('`;')[0];
 vm.createContext(scope);vm.runInContext(mock,scope);vm.runInContext(fs.readFileSync(require.resolve('./cloud-ui.js'),'utf8'),scope);
 const wait=async(pred)=>{for(let i=0;i<100;i++){if(pred())return;await new Promise(r=>setTimeout(r,5));}throw Error('Timeout');};
 await wait(()=>q('#cloud-state').textContent==='Supabase connected');
 assert.match(q('#catalog-count').textContent,/1,103/);assert.equal(q('#parts').children.length,40);await q('#catalog-next').onclick();assert.match(q('#catalog-page').textContent,/^2 /);assert.equal(q('#parts').children.length,40);
 q('#catalog-search').value='2780';await q('#catalog-search').emit('input');
 assert.equal(q('#parts').children.length,1);
 q('#catalog-colour').value='1';await q('#catalog-colour').emit('change');assert.match(q('#catalog-count').textContent,/^0 /);
 q('#catalog-colour').value='0';await q('#catalog-colour').emit('change');assert.match(q('#catalog-count').textContent,/^1 /);
 const add=q('#parts').children[0].children.find(e=>e.tagName==='BUTTON');await add.emit('click');assert(q('#account-dialog').open);
 auth.elements.email.value='test@example.invalid';auth.elements.password.value='test-password-123';await auth.emit('submit');
 await wait(()=>q('#account-button').textContent==='Account');
 await add.emit('click');assert(q('#inventory-dialog').open);q('#inventory-colour-select').value='rb:0';await q('#inventory-colour-select').emit('change');
 inv.elements.quantity.value='12';inv.elements.notes.value='Test bin';await inv.emit('submit');await wait(()=>q('#inventory-content').textContent.includes('12 pieces'));assert.match(q('#inventory-content').textContent,/Black/);
 const events=[];const unsubscribe=scope.TechCloud.subscribePrototypeInventory(()=>events.push('changed'));
 const entries=await scope.TechCloud.prototypeInventory(['2780','10928']);assert.equal(entries.length,1);assert.equal(entries[0].quantity,12);assert(!('notes' in entries[0]));assert(!('user_id' in entries[0]));
 assert.equal((await scope.TechCloud.prototypeInventory(['10928'])).length,0);
 await assert.rejects(scope.TechCloud.prototypeInventory(['2780','2780']),/Invalid prototype/);
 await saveBtns[0].emit('click');assert(q('#save-dialog').open);save.elements.name.value='Test gear';await save.emit('submit');await wait(()=>q('#saved-content').textContent.includes('Test gear'));
 await q('#signout-button').emit('click');await wait(()=>q('#saved-content').textContent.includes('Sign in to access'));assert(!q('#inventory-content').textContent.includes('Test bin'));assert(events.length>0);unsubscribe();await assert.rejects(scope.TechCloud.prototypeInventory(['2780']),/Sign in/);
 console.log('PASS catalogue pagination/filtering, account gate, sign-in, inventory quantity, atomic-save caller, sign-out clearing via DOM and SDK fixtures.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

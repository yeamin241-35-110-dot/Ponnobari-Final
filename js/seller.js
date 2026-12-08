/* ===== সেলার ড্যাশবোর্ড ===== */
const BUCKET='product-images'; // Supabase Storage-এর বাকেটের নাম, আলাদা হলে এখানে বদলান
const SD={tab:'prod'};let SP=[];
const stab=t=>{SD.tab=t;if(S.page==='seller')render()};

async function seller(){
  if(!S.user)return `<div class="empty">কিচেন চালাতে <button class="btn" onclick="authM()">লগইন করুন</button></div>`;
  const {data:me,error}=await sb.from('sellers').select('*').eq('id',S.user.id).maybeSingle();
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  if(!me)return becomeForm();
  const bz=bizOf(me),tabs=[['ord','orders','অর্ডার বোর্ড',S.pendOrd],['today','clock','আজকের কাজ'],['earn','lock','আয়ের হিসাব'],['pay','lock','ওয়ালেট ও লেনদেন'],['prod','store',bz.includes('shop')?'পণ্য ও স্টক':'মেনু ও স্টক']].concat(bz.includes('meal')?[['tif','tiffin','মিল সার্ভিস']]:[]).concat([['cpn','flag','কুপন'],['rev','star','রিভিউ']]);
  if(!tabs.some(t=>t[0]===SD.tab))SD.tab='ord';
  const body=SD.tab==='ord'?await sOrders(me):SD.tab==='today'?await sToday(me):SD.tab==='earn'?await sEarn(me):SD.tab==='tif'?await sTiffin(me):SD.tab==='pay'?await sPay(me):SD.tab==='cpn'?await sCpn(me):SD.tab==='rev'?await sRev(me):await sProds(me);
  return `<h2 class="sec" style="margin-top:0">${ui('store')} ${esc(me.shop_name)}</h2>
  <div class="row">${badges(me)}<button class="btn alt" onclick="sellerGeo(true)">${ui('target')} দোকানের লোকেশন ঠিক করুন</button><button class="btn alt" onclick="cookM()">${ui('user')} আপনার পরিচয়</button><label class="btn alt">আপনার ছবি বা লোগো দিন<input type="file" accept="image/jpeg,image/png,image/webp" onchange="uploadLogo(this)" hidden></label></div>
  ${!platMode()&&!me.bkash_number&&!me.nagad_number?`<div class="note warnpay">${ui('lock')} <b>পেমেন্ট নম্বর দেননি।</b> bKash বা Nagad নম্বর না দিলে ক্রেতারা অর্ডার করতে পারবেন না। <button class="btn" onclick="PF.tab='shop';go('profile')">নম্বর দিন</button></div>`:''}
  ${me.verification_status!=='verified'?'<div class="note">আপনার কিচেন যাচাইয়ের অপেক্ষায় আছে। যাচাই না হওয়া পর্যন্ত "যাচাই চলছে" ব্যাজ দেখাবে।</div>':''}
  <div class="chips">${tabs.map(([k,ic,t,n])=>`<button class="chip ${SD.tab===k?'on':''}" onclick="stab('${k}')">${ui(ic)} ${t}${n?` <b class="nb">${bn(n)}</b>`:''}</button>`).join('')}</div>${body}`;
}

const BIZ=[['meal','মিল সার্ভিস','দৈনিক খাবার, মাসিক প্যাকেজ, সাবস্ক্রিপশন','tiffin'],['shop','ঘরোয়া দোকান','কেক, স্ন্যাকস, আচার, ফ্রোজেন ফুড, হাতের কাজ','store']];
const bizOf=s=>Array.isArray(s&&s.business_types)&&s.business_types.length?s.business_types:['meal','shop'];
function becomeForm(){
  return `<h2 class="sec" style="margin-top:0">নতুন দোকান খুলুন</h2>
  <p class="mute">দোকান খুলেই পণ্য তুলতে পারবেন। অ্যাডমিন যাচাই করলে "ভেরিফাইড" ব্যাজ পাবেন।</p>
  <div class="ord" style="max-width:520px"><div class="md" style="padding:0;max-height:none">
  <label>দোকানের নাম</label><input id="sn" placeholder="যেমন: মায়ের রান্নাঘর, নকশি ঘর">
  <label>রাঁধুনি / কারিগরের নাম</label><input id="scn" placeholder="যেমন: রহিমা খালা">
  <label>আপনার গল্প (কী বানান, কীভাবে বানান)</label><textarea id="ss" rows="3"></textarea>
  <label>এলাকা</label><select id="sa">${areaOpts()}</select>
  <label>ঠিকানা</label><input id="sd">
  <div class="row" style="margin-top:10px"><button class="btn alt" type="button" onclick="sellerGeo(false)">${ui('target')} রান্নাঘরের সঠিক লোকেশন দিন</button><span id="sgeo" class="mute">${S.sLoc?'লোকেশন পাওয়া গেছে':'না দিলে এলাকার মাঝখান ধরা হবে'}</span></div>
  <label>কী ধরনের ব্যবসা (চাইলে দুটোই)</label><div class="bizpick">${BIZ.map(([k,t,d,ic])=>`<label><input type="checkbox" class="sbz" value="${k}" checked><span>${ui(ic)}<b>${t}</b><em>${d}</em></span></label>`).join('')}</div>
  <label>ডেলিভারি সীমা (কিমি)</label><input id="sr" type="number" value="5" min="1">
  <label>ডেলিভারি খরচ (৳)</label><input id="sf" type="number" value="40" min="0">
  
  <label class="tcbox"><input type="checkbox" id="stc"> পরিষ্কার-পরিচ্ছন্নভাবে বানাব, উপকরণ ও দাম সত্যি লিখব, আর <a href="#" onclick="event.preventDefault();legalM('terms')">শর্তাবলির</a> বিক্রেতার দায়িত্ব মেনে চলব</label>
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="becomeSeller()">দোকান খুলুন</button></div></div></div>`;
}
async function becomeSeller(){
  const g=id=>$('#'+id).value.trim(),a=g('sa');
  if(!g('sn'))return toast('দোকানের নাম দিন');
  if(!$('#stc').checked)return toast('দোকান খুলতে বিক্রেতার দায়িত্বে রাজি হতে হবে');
  const bz=[...document.querySelectorAll('.sbz:checked')].map(x=>x.value);if(!bz.length)return toast('অন্তত একটা ব্যবসার ধরন বেছে নিন');window._bz=bz;
  const {error}=await sb.from('sellers').insert({id:S.user.id,shop_name:g('sn'),story:g('ss')||null,area:a,address:g('sd')||null,
    lat:S.sLoc?S.sLoc.lat:ALLA[a][0],lng:S.sLoc?S.sLoc.lng:ALLA[a][1],delivery_radius_km:+g('sr'),delivery_fee:+g('sf'),cover_emoji:'🏪',verification_status:'pending',is_active:true});
  if(error)return toast(error.message);
  if(g('scn'))await sb.from('sellers').update({cook_name:g('scn')}).eq('id',S.user.id);
  if(M9())await sb.from('sellers').update({business_types:bz}).eq('id',S.user.id);
  toast('দোকান খোলা হয়েছে! এবার পণ্য যোগ করুন');await whoami();await load();
}
/* বিক্রেতার আসল লোকেশন — আগে সবাইকে এলাকার মাঝখানে বসানো হতো, তাই দূরত্ব ভুল দেখাত */
function sellerGeo(save){
  if(!navigator.geolocation)return toast('এই ডিভাইসে লোকেশন সাপোর্ট নেই');
  if(window.isSecureContext===false)return toast('সাইট https লিংকে হোস্ট করার পর লোকেশন কাজ করবে');
  toast('লোকেশন খোঁজা হচ্ছে...');
  navigator.geolocation.getCurrentPosition(async pos=>{
    const lat=pos.coords.latitude,lng=pos.coords.longitude;
    if(!save){S.sLoc={lat,lng};const e=$('#sgeo');if(e)e.textContent='লোকেশন পাওয়া গেছে';const a=$('#sa');if(a)a.value=nearestArea(lat,lng);return toast('লোকেশন পাওয়া গেছে')}
    const {error}=await sb.from('sellers').update({lat,lng}).eq('id',S.user.id);
    if(error)return toast(error.message);
    toast('দোকানের লোকেশন আপডেট হয়েছে');load();
  },err=>toast(err&&err.code===1?'লোকেশনের অনুমতি দেওয়া হয়নি':'লোকেশন পাওয়া যায়নি'),{enableHighAccuracy:true,timeout:12000});
}
function cookM(){const me=S.sellers.find(x=>x.id===S.user.id)||{};
  modal(`<h2>আপনার পরিচয়</h2><p class="mute">ক্রেতারা একজন মানুষের হাতে বানানো জিনিস কিনতে চায়। নিজের নাম আর ছোট্ট গল্প দিন। ছবি দিতে "আপনার ছবি বা লোগো দিন" বাটন ব্যবহার করুন।</p>
  <label>রাঁধুনি / কারিগরের নাম</label><input id="ckn" value="${esc(me.cook_name||'')}" placeholder="যেমন: রহিমা খালা">
  <label>আপনার গল্প (এক-দুই লাইন)</label><textarea id="cks" rows="3" placeholder="যেমন: ৩০ বছর ধরে পরিবারের জন্য রাঁধছি, আমার শুঁটকি ভর্তা স্টুডেন্টদের খুব প্রিয়।">${esc(me.story||'')}</textarea>
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="saveCook()">সেভ করুন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`)}
async function saveCook(){
  const n=$('#ckn').value.trim(),st=$('#cks').value.trim();
  let r=await sb.from('sellers').update({cook_name:n||null,story:st||null}).eq('id',S.user.id);
  if(r.error&&/cook_name/.test(r.error.message)){r=await sb.from('sellers').update({story:st||null}).eq('id',S.user.id);if(!r.error){closeM();await load();return toast('গল্প সেভ হয়েছে। নাম সেভ করতে migration-2.sql চালাতে হবে')}}
  if(r.error)return toast(r.error.message);
  closeM();toast('পরিচয় সেভ হয়েছে');await load();
}
async function sProds(me){
  const {data,error}=await sb.from('products').select('*').eq('seller_id',me.id).order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  SP=data;const td=dkey(new Date()),out=data.filter(p=>p.sold_out_date===td).length,low=data.filter(p=>p.is_available&&stk(p)!=null&&stk(p)<=lowAt(p));
  return `<div class="row" style="align-items:center"><button class="btn gold" onclick="prodM()">+ নতুন পণ্য যোগ করুন</button><span class="b">দিনে সর্বোচ্চ ${bn(me.daily_order_limit||10)}টা অর্ডার</span><button class="chip" onclick="limitM(${me.daily_order_limit||10})">দৈনিক সীমা বদলান</button>${out?`<span class="b wait">আজ ${bn(out)}টা পণ্য শেষ</span>`:''}</div>
  ${lowStockBox(low)}
  <p class="mute" style="font-size:.88rem;margin:8px 0 0">${M10()?'স্টক দিলে অর্ডারের সাথে নিজে থেকে কমবে; কম পড়লে নোটিফিকেশন পাবেন। ':''}কোনো পণ্য আজকের মতো শেষ হলে "আজ নেই" চাপুন। কাল থেকে নিজে থেকেই আবার চালু হবে, ক্রেতারা আজকের স্লটে সেটা অর্ডার করতে পারবেন না।</p><div class="grid" style="margin-top:14px">`+
  (data.length?data.map(p=>`<div class="card"><div class="cv">${p.image_url?`<img src="${esc(p.image_url)}" alt="">`:'🍽️'}</div><div class="cb">
    <h3>${esc(p.title)}</h3><div class="price">৳${bn(p.price)} / ${esc(p.unit||'')}</div>
    <div><span class="b ${!p.is_available?'wait':p.sold_out_date===td?'al':'ok'}">${!p.is_available?'বন্ধ':p.sold_out_date===td?'আজ শেষ':'পাওয়া যাচ্ছে'}</span>${M10()?(stk(p)==null?'<span class="b">স্টকের হিসাব নেই</span>':`<span class="b ${stk(p)===0?'al':stk(p)<=lowAt(p)?'wait':'ok'}">স্টক ${bn(stk(p))}টা</span>`):''}</div>
    ${M10()?`<button class="btn alt sm" onclick="stockM('${p.id}')">${ui('plus')} স্টক বদলান</button>`:''}
    ${p.is_available?`<button class="btn ${p.sold_out_date===td?'':'alt'} sm" onclick="soldOut('${p.id}',${p.sold_out_date!==td})">${p.sold_out_date===td?'আবার আছে':'আজ নেই'}</button>`:''}
    <div class="row" style="margin-top:auto"><button class="btn alt" onclick="prodM('${p.id}')">এডিট</button>
    <button class="btn alt" onclick="togProd('${p.id}',${!p.is_available})">${p.is_available?'বন্ধ করুন':'চালু করুন'}</button>
    <button class="btn red" onclick="delProd('${p.id}')">মুছুন</button></div></div></div>`).join(''):'<div class="empty" style="grid-column:1/-1">এখনো কোনো পণ্য নেই।</div>')+`</div>`;
}
function lowStockBox(low){return M10()&&low.length?`<div class="lowbox">${ui('bell')} <div><b>স্টক কম (${bn(low.length)}টা পণ্য)</b><div>${low.map(p=>`<button class="chip" onclick="stockM('${p.id}')">${esc(p.title)}: ${stk(p)?bn(stk(p))+'টা':'শেষ'}</button>`).join('')}</div></div></div>`:''}
function stockM(id){const p=SP.find(x=>x.id===id)||{},n=stk(p);
  modal(`<h2>স্টক: ${esc(p.title)}</h2><p class="mute">এখন ${n==null?'স্টকের হিসাব রাখা হচ্ছে না':bn(n)+'টা আছে'}। অর্ডার হলে নিজে থেকে কমবে, বাতিল হলে ফেরত আসবে।</p>
  <div class="row"><button class="btn alt sm" onclick="stAdj(-1)">−১</button><input id="sq" type="number" min="0" value="${n??''}" placeholder="খালি = হিসাব নেই" style="flex:1;margin:0"><button class="btn alt sm" onclick="stAdj(1)">+১</button><button class="btn alt sm" onclick="stAdj(10)">+১০</button></div>
  <label>কতটায় নামলে সতর্কবার্তা দেবে</label><input id="sl" type="number" min="0" max="1000" value="${lowAt(p)}">
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="stSave('${id}')">সেভ করুন</button>${n!=null?`<button class="btn alt" onclick="$('#sq').value='';stSave('${id}')">হিসাব বন্ধ করুন</button>`:''}</div>`,1)}
function stAdj(d){const e=$('#sq');e.value=Math.max(0,(+e.value||0)+d)}
async function stSave(id){const v=$('#sq').value.trim(),l=+$('#sl').value;if(v!==''&&!(+v>=0))return toast('সঠিক সংখ্যা দিন');if(!(l>=0&&l<=1000))return toast('সতর্কবার্তার সংখ্যা ০-১০০০');
  const {error}=await sb.from('products').update({stock_qty:v===''?null:Math.floor(+v),low_stock_at:Math.floor(l)}).eq('id',id);if(error)return toast(/stock_qty/.test(error.message)?'migration-10.sql চালাতে হবে':error.message);closeM();toast('স্টক সেভ হয়েছে');await load()}
const NONFOOD=/craft|handi|jewel|gohona|kantha|boutique|cloth|soap|candle|beauty|decor|হস্ত|হাতের|কারু|গহনা|গয়না|অলংকার|পোশাক|বুটিক|সেলাই|কাঁথা|শিল্প|সাবান|মোমবাতি|প্রসাধন|সাজানো|মাটি|বাঁশ|বেত/i;
/* দোকানটা খাবারের নাকি হাতের কাজের: রাঁধুনি না কারিগর */
const isFoodShop=sid=>{const l=S.prods.filter(p=>p.seller_id===sid);return !l.length||l.some(p=>isFood(p.category_id))};
const makerWord=sid=>isFoodShop(sid)?'রাঁধুনি':'কারিগর';
const isFood=cid=>{const c=S.cats.find(x=>x.id==cid);return !c||!NONFOOD.test([c.slug,c.name_bn,c.name_en].join(' '))};
function tgFood(){document.querySelectorAll('.food').forEach(e=>e.style.display=isFood($('#pc').value)?'':'none')}
function prodM(id){
  const p=SP.find(x=>x.id===id)||{},has=(a,k)=>(p[a]||[]).includes(k);
  modal(`<h2>${id?'পণ্য এডিট':'নতুন পণ্য'}</h2>
  <label>নাম</label><input id="pt" value="${esc(p.title)}">
  <label>ক্যাটাগরি</label><select id="pc" onchange="tgFood()"><option value="" ${p.category_id?'':'selected'} disabled>— ক্যাটাগরি বেছে নিন —</option>${(()=>{const bz=bizOf(S.sellers.find(x=>x.id===S.user.id));const l=S.cats.filter(c=>!c.biz||bz.includes(c.biz)||c.id==p.category_id);return (l.length?l:S.cats).map(c=>`<option value="${c.id}" ${c.id==p.category_id?'selected':''}>${esc(c.name_bn)}</option>`).join('')})()}</select>
  <div class="row"><div style="flex:1"><label>দাম (৳)</label><input id="pp" type="number" min="0" value="${p.price??''}"></div>
  <div style="flex:1"><label>একক (যেমন: কেজি, পিস)</label><input id="pu" value="${esc(p.unit)}"></div></div>
  <label>বিবরণ</label><textarea id="pd" rows="2">${esc(p.description)}</textarea>
  ${M10()?`<div class="row"><div style="flex:1"><label>স্টকে কতটা আছে (খালি = হিসাব নেই)</label><input id="pstk" type="number" min="0" value="${p.stock_qty??''}"></div><div style="flex:1"><label>কতটায় নামলে সতর্কবার্তা</label><input id="plow" type="number" min="0" value="${lowAt(p)}"></div></div>`:''}
  <div class="food">
  <label>উপকরণ (কমা দিয়ে লিখুন)</label><input id="pi" value="${esc((p.ingredients||[]).join(', '))}">
  <label>অ্যালার্জেন</label><div class="row">${Object.entries(ALG).map(([k,v])=>`<label style="margin:0"><input type="checkbox" class="pa" value="${k}" style="width:auto" ${has('allergens',k)?'checked':''}> ${v}</label>`).join('')}</div>
  <label>ডায়েট ট্যাগ</label><div class="row">${Object.entries(DIET).map(([k,v])=>`<label style="margin:0"><input type="checkbox" class="pg" value="${k}" style="width:auto" ${has('diet_tags',k)?'checked':''}> ${v}</label>`).join('')}</div>
  <div class="row"><div style="flex:1"><label>বানাতে কত ঘণ্টা আগে অর্ডার দিতে হবে</label><input id="ph2" type="number" min="0" value="${p.prep_hours??''}"></div>
  <div style="flex:1"><label>কতদিন ভালো থাকে</label><input id="psl" value="${esc(p.shelf_life)}"></div></div>
  </div>
  <label>অঞ্চল/ঐতিহ্য</label><input id="pr" value="${esc(p.region_heritage)}">
  <label>রেসিপির গল্প</label><textarea id="pst" rows="2">${esc(p.recipe_story)}</textarea>
  <label>ছবি</label><input id="pf" type="file" accept="image/*">
  <div class="row" style="margin-top:12px"><button class="btn" onclick="saveProd('${id||''}')">সেভ করুন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);tgFood();
}
async function saveProd(id){
  const g=i=>$('#'+i).value.trim(),old=SP.find(x=>x.id===id)||{};
  if(!$('#pc').value)return toast('আগে ক্যাটাগরি বেছে নিন');
  if(!g('pt')||!g('pp'))return toast('নাম ও দাম দিন');
  let image_url=old.image_url||null;const f=$('#pf').files[0];
  if(f){
    const path=`${S.user.id}/${Date.now()}.${(f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')}`;
    const up=await sb.storage.from(BUCKET).upload(path,f);
    if(up.error)return toast('ছবি আপলোড হয়নি: '+up.error.message);
    image_url=sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }
  const row={seller_id:S.user.id,title:g('pt'),category_id:+$('#pc').value,price:+g('pp'),unit:g('pu')||null,description:g('pd')||null,
    ingredients:g('pi')?g('pi').split(',').map(x=>x.trim()).filter(Boolean):[],
    allergens:[...document.querySelectorAll('.pa:checked')].map(x=>x.value),diet_tags:[...document.querySelectorAll('.pg:checked')].map(x=>x.value),
    prep_hours:g('ph2')?+g('ph2'):null,shelf_life:g('psl')||null,region_heritage:g('pr')||null,recipe_story:g('pst')||null,image_url,is_available:old.is_available??true};
  if(M10()&&$('#pstk')){const v=g('pstk');if(v!==''&&!(+v>=0))return toast('স্টকের সঠিক সংখ্যা দিন');row.stock_qty=v===''?null:Math.floor(+v);row.low_stock_at=Math.max(0,Math.floor(+g('plow')||0))}
  const {error}=id?await sb.from('products').update(row).eq('id',id):await sb.from('products').insert(row);
  if(error)return toast(error.message);
  closeM();toast('সেভ হয়েছে');await load();
}
async function soldOut(id,v){const {error}=await sb.from('products').update({sold_out_date:v?dkey(new Date()):null}).eq('id',id);
  if(error)return toast(/sold_out_date/.test(error.message)?'এই ফিচার চালু হতে migration-8.sql চালাতে হবে':error.message);toast(v?'আজকের জন্য "নেই" করা হলো':'আবার পাওয়া যাচ্ছে');await load()}
async function togProd(id,v){const {error}=await sb.from('products').update({is_available:v}).eq('id',id);if(error)return toast(error.message);await load()}
function delProd(id){askM('পণ্যটি মুছে ফেলবেন?','মুছে ফেললে আর ফেরানো যাবে না। শুধু কিছুদিনের জন্য বন্ধ রাখতে চাইলে "বন্ধ করুন" চাপুন।','হ্যাঁ, মুছুন',()=>doDelProd(id),true)}
async function doDelProd(id){
  const {error}=await sb.from('products').delete().eq('id',id);
  if(error)return toast('মোছা যায়নি (অর্ডারে ব্যবহৃত হলে "বন্ধ করুন" ব্যবহার করুন)');
  toast('পণ্য মুছে ফেলা হয়েছে');await load();
}

const NEXT={pending:['accepted','অর্ডার গ্রহণ করুন'],accepted:['preparing','রান্না শুরু করেছি'],preparing:['out_for_delivery','ডেলিভারিতে পাঠিয়েছি'],out_for_delivery:['delivered','পৌঁছে দিয়েছি']};
/* ===== বিক্রেতার অর্ডার বোর্ড: ধাপে ধাপে কলাম, খোঁজা, ফিল্টার, বিস্তারিত কার্ড ===== */
const BCOL=[['new','নতুন',['pending']],['acc','গৃহীত',['accepted']],['prep','রান্না/তৈরি হচ্ছে',['preparing']],['out','ডেলিভারিতে',['out_for_delivery']],['done','সম্পন্ন',['delivered','completed']]];
const dkey=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const oDate=o=>o.delivery_slot||o.created_at;
const tmS=d=>new Date(d).toLocaleTimeString('bn-BD',{hour:'numeric',minute:'2-digit'});
const dtS=d=>new Date(d).toLocaleString('bn-BD',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const telBtn=(ph,lbl)=>ph?`<a class="btn alt sm" href="tel:${esc(ph)}" onclick="event.stopPropagation()">${ui('phone')} ${lbl||'কল করুন'}</a>`:'';
const waBtn=ph=>ph?`<a class="btn alt sm" target="_blank" rel="noopener" href="https://wa.me/88${esc(String(ph).replace(/^(\+?88)/,''))}" onclick="event.stopPropagation()">💬 মেসেজ</a>`:'';
function nextLbl(o){const food=(o.order_items||[]).some(i=>{const p=S.prods.find(x=>x.id===i.product_id);return !p||isFood(p.category_id)});
  return {pending:'অর্ডার গ্রহণ করুন',accepted:food?'রান্না শুরু করেছি':'তৈরি শুরু করেছি',preparing:'ডেলিভারিতে পাঠিয়েছি',out_for_delivery:'পৌঁছে দিয়েছি'}[o.status]}
function actBtns(o,full){
  if(o.status==='pending'&&o.payment_status==='trx_pending'&&o.platform_held)return `<span class="mute" style="font-size:.85rem">${ui('clock')} পণ্যবাড়ি পেমেন্ট যাচাই করছে</span>`;
  if(o.status==='pending'&&o.payment_status==='trx_pending')return `<button class="btn sm" onclick="event.stopPropagation();verifyM('order','${o.id}',true)">${ui('check')} পেমেন্ট মিলেছে${full?', অর্ডার কনফার্ম':''}</button><button class="btn red sm" onclick="event.stopPropagation();verifyM('order','${o.id}',false)">TrxID মেলেনি</button>`;
  const n=NEXT[o.status];let h=n?`<button class="btn sm" onclick="event.stopPropagation();sSt('${o.id}','${n[0]}')">${nextLbl(o)} →</button>`:'';
  if(full&&['pending','accepted'].includes(o.status))h+=`<button class="btn red sm" onclick="event.stopPropagation();sSt('${o.id}','cancelled')">বাতিল করুন</button>`;
  if(o.payment_status==='cod_pending'&&['out_for_delivery','delivered','completed'].includes(o.status))h+=`<button class="btn sm" onclick="event.stopPropagation();codM('order','${o.id}',${+o.total})">${ui('home')} নগদ টাকা পেয়েছি</button>`;
  if(o.payment_status==='refund_pending'&&!o.platform_held)h+=`<button class="btn sm" onclick="event.stopPropagation();refundM('order','${o.id}','${esc(o.payer_number||'')}',${+o.total})">টাকা ফেরত দিয়েছি</button>`;
  return h}
function ordMini(o){const it=(o.order_items||[]).map(i=>esc(i.title)+' × '+bn(i.quantity)).join(', ');
  return `<div class="bcard ${o.payment_status==='trx_pending'?'hot':''}" onclick="orderDetailM('${o.id}')" tabindex="0" onkeydown="if(event.key==='Enter')orderDetailM('${o.id}')">
  <div class="row" style="justify-content:space-between"><b>#${bn(o.order_no)} · ${esc(o.buyer_name||'ক্রেতা')}</b><span class="mute">৳${bn(o.total)}</span></div>
  <div class="mute bit">${it}</div>
  <div class="mute">${ui('clock')} ${o.delivery_slot?dtS(o.delivery_slot):'সময় দেওয়া নেই'}</div>
  <div style="font-size:.85rem">${PAY[o.payment_status]||''}${SR&&SR[o.id]?` · <span class="b al">${ui('flag')} অভিযোগ</span>`:''}</div>
  <div class="row bact">${actBtns(o)}</div></div>`}
let SO=[],SR={};
async function sOrders(me){
  const {data,error}=await sb.from('orders').select('*,order_items(*)').eq('seller_id',me.id).order('created_at',{ascending:false}).limit(500);
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  SO=data;SR=Object.fromEntries((((await sb.from('reports').select('*').eq('seller_id',me.id)).data)||[]).map(r=>[r.order_id,r]));
  S.pendOrd=data.filter(o=>o.status==='pending').length;
  const today=dkey(new Date()),tom=dkey(Date.now()+864e5),q=(SD.q||'').trim().toLowerCase(),df=SD.df||'all';
  const match=o=>(!q||[o.buyer_name,o.buyer_phone,o.trx_id,o.payer_number,String(o.order_no),bn(o.order_no),...(o.order_items||[]).map(i=>i.title)].join(' ').toLowerCase().includes(q))
    &&(df==='all'||dkey(oDate(o))===(df==='today'?today:df==='tom'?tom:df));
  const list=data.filter(match),canc=list.filter(o=>o.status==='cancelled');
  const openRep=Object.values(SR).filter(r=>r.status==='open').length,toVerify=data.filter(o=>o.payment_status==='trx_pending'&&o.status==='pending').length,toRefund=data.filter(o=>o.payment_status==='refund_pending').length;
  const todayN=data.filter(o=>o.status!=='cancelled'&&o.delivery_slot&&dkey(o.delivery_slot)===today).length;
  const col=SD.col||'new';
  return `${toVerify?`<div class="note">${ui('lock')} ${bn(toVerify)}টা নতুন অর্ডারের পেমেন্ট যাচাই বাকি। নিজের bKash/Nagad অ্যাপে TrxID মিলিয়ে "পেমেন্ট মিলেছে" চাপুন, না মিললে "TrxID মেলেনি"।</div>`:''}
  ${toRefund?`<div class="note">↩️ ${bn(toRefund)}টা বাতিল অর্ডারে ক্রেতাকে টাকা ফেরত দিতে হবে।</div>`:''}
  ${openRep?`<div class="note">${ui('flag')} ${bn(openRep)}টা অর্ডারে ক্রেতা অভিযোগ করেছেন। অর্ডার খুলে আপনার দিক থেকে উত্তর দিন।</div>`:''}
  <div class="btools">
    <div class="searchbar" style="margin:0;flex:1;min-width:220px">${ui('search')}<input id="soq" type="search" placeholder="ক্রেতার নাম, ফোন, অর্ডার নম্বর বা TrxID" value="${esc(SD.q||'')}" oninput="SD.q=this.value;clearTimeout(window._sq);window._sq=setTimeout(render,250)"></div>
    <select id="sodf" onchange="SD.df=this.value==='pick'?($('#sodd').value||today):this.value;render()" aria-label="তারিখ">
      <option value="all" ${df==='all'?'selected':''}>সব তারিখ</option><option value="today" ${df==='today'?'selected':''}>আজ</option><option value="tom" ${df==='tom'?'selected':''}>কাল</option>${/^\d{4}/.test(df)?`<option value="${df}" selected>${df}</option>`:''}</select>
    <input id="sodd" type="date" value="${/^\d{4}/.test(df)?df:''}" onchange="SD.df=this.value||'all';render()" aria-label="নির্দিষ্ট তারিখ">
    ${q||df!=='all'?`<button class="btn alt sm" onclick="SD.q='';SD.df='all';render()">ফিল্টার মুছুন</button>`:''}
  </div>
  <div class="row bstat"><span class="b">আজ ${bn(todayN)}/${bn(me.daily_order_limit||10)} অর্ডার</span><button class="chip" onclick="limitM(${me.daily_order_limit||10})">দৈনিক সীমা বদলান</button>${soundBtn()}</div>
  <div class="bcolsel">${BCOL.map(([k,t,st])=>`<button class="chip ${col===k?'on':''}" onclick="SD.col='${k}';render()">${t} (${bn(list.filter(o=>st.includes(o.status)).length)})</button>`).join('')}</div>
  <div class="board">${BCOL.map(([k,t,st])=>{const l=list.filter(o=>st.includes(o.status));return `<section class="bcol ${col===k?'cur':''}"><h4>${t}<span>${bn(l.length)}</span></h4>${k==='new'?'<p class="mute bhint">পেমেন্ট যাচাই বাকি</p>':''}${l.map(ordMini).join('')||'<div class="mute bnone">কিছু নেই</div>'}</section>`}).join('')}</div>
  ${canc.length?`<details class="bcanc"${canc.some(o=>o.payment_status==='refund_pending')?' open':''}><summary>বাতিল অর্ডার (${bn(canc.length)})</summary>${canc.map(ordMini).join('')}</details>`:''}
  ${!data.length?'<div class="empty">এখনো কোনো অর্ডার আসেনি।</div>':!list.length?'<div class="empty">এই খোঁজে কোনো অর্ডার নেই।</div>':''}`;
}
/* অর্ডারের বিস্তারিত কার্ড: ক্রেতা, কল, ঠিকানা, পণ্য, TrxID, নোট, টাইমলাইন */
async function orderDetailM(id){
  const o=SO.find(x=>x.id===id)||(S.ordCache||[]).find(x=>x.id===id);if(!o)return;
  const seller=S.user&&o.seller_id===S.user.id,log=((await sb.from('order_status_log').select('status,at').eq('order_id',id).order('at')).data)||[];
  const sub=(o.order_items||[]).reduce((a,i)=>a+(+i.unit_price||0)*i.quantity,0),r=seller?SR[id]:null,sh=S.sellers.find(x=>x.id===o.seller_id)||{},sph=sh.contact_phone||sh.bkash_number||sh.nagad_number;
  const ci=TL.findIndex(x=>x[0]===o.status);
  modal(`<div class="odhero"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">অর্ডার #${bn(o.order_no)}</h2>
  <p class="mute" style="margin:4px 0 0">দেওয়া হয়েছে ${dtS(o.created_at)}${o.delivery_slot?' · ডেলিভারি '+dtS(o.delivery_slot):''}</p></div><span class="b ${o.status==='cancelled'?'al':'ok'}">${ST[o.status]||''}</span></div>
  ${o.status!=='cancelled'?`<div class="odprog"><i style="width:${Math.max(4,Math.round(Math.max(0,ci)/(TL.length-1)*100))}%"></i></div><div class="odpl"><span>${TL[Math.max(0,ci)][1]}</span><span>${bn(Math.max(0,ci)+1)}/${bn(TL.length)} ধাপ</span></div>`:''}</div>
  ${seller?`<div class="dsec"><h4>${ui('user')} ক্রেতা</h4><div><b>${esc(o.buyer_name||'ক্রেতা')}</b>${o.buyer_phone?' · '+esc(o.buyer_phone):''}</div><div class="mute">${ui('pin')} ${esc(o.delivery_address||'')}</div><div class="row" style="margin-top:6px">${telBtn(o.buyer_phone)}${waBtn(o.buyer_phone)}</div></div>`
    :`<div class="dsec"><h4>${ui('store')} ${esc(sh.shop_name||'দোকান')}</h4><div class="mute">${ui('pin')} আপনার ঠিকানা: ${esc(o.delivery_address||'')}</div><div class="row" style="margin-top:6px">${telBtn(sph,'দোকানে কল')}${waBtn(sph)}</div></div>`}
  <div class="dsec"><h4>${ui('orders')} অর্ডার সামারি</h4>${(o.order_items||[]).map(i=>{const pr=S.prods.find(x=>x.id===i.product_id)||{},c=S.cats.find(x=>x.id===pr.category_id);return `<div class="ckit"><div class="ckimg">${pr.image_url?`<img src="${esc(pr.image_url)}" alt="">`:icon(c)}</div><div class="ckinfo">${c?`<em>${esc(c.name_bn)}</em>`:''}<b>${esc(i.title)}</b><span>৳${bn(+i.unit_price||0)} × ${bn(i.quantity)}</span></div><b>৳${bn((+i.unit_price||0)*i.quantity)}</b></div>`}).join('')}
    <div class="cksl"><span>পণ্যের দাম</span><b>৳${bn(sub)}</b></div><div class="cksl"><span>ডেলিভারি চার্জ</span><b>${+o.delivery_fee?'৳'+bn(o.delivery_fee):'ফ্রি'}</b></div><div class="cksl tot"><span>মোট</span><b>৳${bn(o.total)}</b></div></div>
  ${payInfo(o,seller?'seller':'buyer')}
  ${o.notes?`<div class="note" style="margin-top:8px"><b>নোট:</b> ${esc(o.notes)}</div>`:''}
  <div class="dsec"><h4>${ui('clock')} ধাপের টাইমলাইন</h4>${timeline(o,log)}</div>
  ${r?repBox(r,'seller'):''}
  ${seller?`<div class="row" style="margin-top:12px">${actBtns(o,1)}</div>`:''}`)}
/* ধাপের টাইমলাইন (ক্রেতা আর বিক্রেতা দুজনেই দেখেন) */
const TL=[['pending','অর্ডার দেওয়া'],['accepted','গৃহীত'],['preparing','রান্না/তৈরি হচ্ছে'],['out_for_delivery','ডেলিভারির পথে'],['delivered','পৌঁছেছে'],['completed','সম্পন্ন']];
function timeline(o,log){const at={};(log||[]).forEach(l=>at[l.status]=l.at);if(!at.pending)at.pending=o.created_at;
  if(o.status==='cancelled')return `<div class="tl"><div class="tls done"><i></i><span>অর্ডার দেওয়া<em>${dtS(at.pending)}</em></span></div><div class="tls bad"><i></i><span>বাতিল${at.cancelled?`<em>${dtS(at.cancelled)}</em>`:''}</span></div></div>`;
  const cur=TL.findIndex(x=>x[0]===o.status);
  return `<div class="tl">${TL.map(([k,t],i)=>`<div class="tls ${i<cur?'done':i===cur?'now':''}"><i></i><span>${t}${at[k]?`<em>${dtS(at[k])}</em>`:''}</span></div>`).join('')}</div>`}
function limitM(v){modal(`<h2>দৈনিক অর্ডার সীমা</h2><p class="mute">একদিনে সর্বোচ্চ কয়টা অর্ডার নেবেন। সীমা পূর্ণ হলে সেদিনের জন্য ক্রেতারা আর অর্ডার দিতে পারবেন না।</p>
  <label>দিনে সর্বোচ্চ অর্ডার</label><input id="dlim" type="number" min="1" max="200" value="${v}">
  <div class="row" style="margin-top:12px"><button class="btn" onclick="saveLimit()">সেভ করুন</button><button class="btn alt" onclick="closeM()">বাদ দিন</button></div>`)}
async function saveLimit(){const v=Math.min(200,Math.max(1,+$('#dlim').value||10));const {error}=await sb.from('sellers').update({daily_order_limit:v}).eq('id',S.user.id);if(error)return toast(error.message);closeM();toast('দৈনিক সীমা '+bn(v)+'টা অর্ডার');render()}
/* নতুন অর্ডারের শব্দ */
const soundOn=()=>lsGet('pb_sound')!==false;
function soundBtn(){return `<button class="chip" onclick="lsSet('pb_sound',${!soundOn()});${soundOn()?'':'beep();'}render()">${soundOn()?'🔔 নতুন অর্ডারে শব্দ: চালু':'🔕 শব্দ: বন্ধ'}</button>${'Notification' in window&&Notification.permission==='default'?`<button class="chip" onclick="Notification.requestPermission().then(()=>render())">ব্রাউজার নোটিফিকেশন চালু করুন</button>`:''}`}
function beep(){try{const A=window._ac||(window._ac=new (window.AudioContext||window.webkitAudioContext)());A.resume&&A.resume();
  [[880,0],[1175,.18],[1568,.36]].forEach(([f,t])=>{const o=A.createOscillator(),g=A.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,A.currentTime+t);g.gain.exponentialRampToValueAtTime(.25,A.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,A.currentTime+t+.16);o.connect(g).connect(A.destination);o.start(A.currentTime+t);o.stop(A.currentTime+t+.18)})}catch(_){}}
async function refreshPend(){if(!S.user||!S.isSeller)return;const c=await sb.from('orders').select('id',{count:'exact',head:true}).eq('seller_id',S.user.id).eq('status','pending');if(!c.error){S.pendOrd=c.count||0;hdr()}}
/* আজকের কাজের তালিকা */
async function sToday(me){
  const t0=new Date();t0.setHours(0,0,0,0);const t1=new Date(t0.getTime()+864e5);
  const [o,ts]=await Promise.all([sb.from('orders').select('*,order_items(*)').eq('seller_id',me.id).gte('delivery_slot',t0.toISOString()).lt('delivery_slot',t1.toISOString()).neq('status','cancelled').order('delivery_slot'),
    sb.from('tiffin_subscriptions').select('*,tiffin_plans(title,delivery_time,menu)').eq('seller_id',me.id).eq('status','active')]);
  if(o.error)return `<div class="empty">${esc(o.error.message)}</div>`;
  SO=o.data;const l=o.data,today=ymd(new Date());
  const meals=(ts.data||[]).filter(s=>subDates(s,today,1).some(x=>x.date===today&&!x.skip));
  const left=l.filter(x=>!['delivered','completed'].includes(x.status)).length;
  const groups={};l.forEach(x=>{const k=tmS(x.delivery_slot);(groups[k]=groups[k]||[]).push(x)});
  const prep=prepSheet(l,meals);
  return `${prep}<div class="pgrid" style="margin-bottom:14px">${statBox('orders',bn(l.length),'আজকের অর্ডার')}${statBox('clock',bn(left),'বাকি আছে')}${statBox('check',bn(l.length-left),'পৌঁছে গেছে')}${statBox('tiffin',bn(meals.length),'মিল সার্ভিসের খাবার',"stab('tif')")}${statBox('lock',tk(l.reduce((a,x)=>a+ +x.total,0)),'আজকের অর্ডারের টাকা')}</div>
  ${Object.keys(groups).length?Object.entries(groups).map(([t,g])=>`<h3 class="psec">${ui('clock')} ${t} (${bn(g.length)}টা)</h3>${g.map(x=>`<div class="ord tdy" onclick="orderDetailM('${x.id}')">
    <div class="row" style="justify-content:space-between"><b>#${bn(x.order_no)} · ${esc(x.buyer_name||'ক্রেতা')}</b><span class="b ${['delivered','completed'].includes(x.status)?'ok':'wait'}">${ST[x.status]}</span></div>
    <div class="mute">${ui('pin')} ${esc(x.delivery_address||'')}</div>
    <div class="mute">${(x.order_items||[]).map(i=>esc(i.title)+' × '+bn(i.quantity)).join(', ')} · ৳${bn(x.total)}</div>
    ${x.notes?`<div class="mute">নোট: ${esc(x.notes)}</div>`:''}
    <div class="row" style="margin-top:6px">${actBtns(x)}${telBtn(x.buyer_phone)}</div></div>`).join('')}`).join('')
    :'<div class="empty">আজ ডেলিভারির কোনো অর্ডার নেই।</div>'}
  ${meals.length?mealToday(meals,today):''}`;
}
/* প্রস্তুতির শিট: আজ কোন পদ মোট কতটা, অর্ডার + মিল সার্ভিস মিলিয়ে */
function prepSheet(l,meals){
  const it={};l.filter(x=>x.status!=='cancelled').forEach(x=>(x.order_items||[]).forEach(i=>{const r=it[i.title]||(it[i.title]={q:0,done:0});r.q+=i.quantity;if(['delivered','completed'].includes(x.status))r.done+=i.quantity}));
  const pl={};meals.forEach(s=>{const p=s.tiffin_plans||{},k=s.plan_id,r=pl[k]||(pl[k]={t:p.title||'মিল',tm:p.delivery_time,menu:p.menu,n:0,st:{}});r.n++;const d=dayStat(s,ymd(new Date()));r.st[d]=(r.st[d]||0)+1});
  const rows=[...Object.entries(pl).map(([k,r])=>`<tr><td><b>${esc(r.t)}</b>${r.menu?`<div class="mute">${esc(r.menu)}</div>`:''}</td><td>মিল সার্ভিস · ${tm12(r.tm)}</td><td><b>${bn(r.n)}</b> জন</td><td>${Object.entries(r.st).map(([k,v])=>`<span class="b ${DSTC[k]}">${DST[k]} ${bn(v)}</span>`).join('')}</td></tr>`),
    ...Object.entries(it).sort((a,b)=>b[1].q-a[1].q).map(([t,r])=>`<tr><td><b>${esc(t)}</b></td><td>অর্ডার</td><td><b>${bn(r.q)}</b>টা</td><td>${r.done?`<span class="b ok">দেওয়া ${bn(r.done)}</span>`:''}${r.q-r.done?`<span class="b wait">বাকি ${bn(r.q-r.done)}</span>`:''}</td></tr>`)];
  if(!rows.length)return '';
  return `<div class="prepcard"><div class="row" style="justify-content:space-between"><h3 class="psec" style="margin:0">${ui('book')} আজকের প্রস্তুতির শিট</h3><button class="btn alt sm noprint" onclick="window.print()">প্রিন্ট করুন</button></div>
  <p class="mute" style="margin:4px 0 8px;font-size:.86rem">আজ কোন পদ মোট কতটা বানাতে হবে, সাধারণ অর্ডার আর মিল সার্ভিস মিলিয়ে।</p>
  <div class="ptable"><table><thead><tr><th>পদ</th><th>কীসের</th><th>মোট</th><th>অবস্থা</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`}
function mealToday(meals,today){
  const g={};meals.forEach(s=>(g[s.plan_id]=g[s.plan_id]||[]).push(s));
  const nx={pending:'preparing',preparing:'ready',ready:'out_for_delivery',out_for_delivery:'delivered'};
  return `<h3 class="psec">${ui('tiffin')} মিল সার্ভিস: আজ ${bn(meals.length)} জনের খাবার</h3>`+Object.entries(g).map(([pid,l])=>{const p=l[0].tiffin_plans||{},done=l.filter(s=>dayStat(s,today)==='delivered').length;
    return `<div class="mealgrp"><div class="row" style="justify-content:space-between;align-items:center"><div><b>${esc(p.title||'মিল')}</b> · ${tm12(p.delivery_time)} · ${bn(l.length)} জন <span class="mute">(পৌঁছেছে ${bn(done)})</span></div>
    ${M10()?`<div class="row mstep">${['preparing','ready','out_for_delivery','delivered'].map(k=>`<button class="btn alt sm" onclick="mealSt('${pid}','${k}')">সবাই: ${DST[k]}</button>`).join('')}</div>`:''}</div>
    ${l.map(s=>{const ds=dayStat(s,today),note=(s.day_notes||{})[today];return `<div class="ord sm"><div class="row" style="justify-content:space-between"><b>${esc(s.buyer_name||'ক্রেতা')}</b>${M10()?`<span class="b ${DSTC[ds]}">${DST[ds]}</span>`:''}</div>
      <div class="mute">${ui('pin')} ${esc(s.delivery_address||'')}</div>${note?`<div class="dnote">${ui('book')} আজকের নির্দেশনা: <b>${esc(note)}</b></div>`:''}${s.notes?`<div class="mute">স্থায়ী নোট: ${esc(s.notes)}</div>`:''}
      <div class="row" style="margin-top:6px">${M10()&&nx[ds]?`<button class="btn sm" onclick="subDaySt('${s.id}','${nx[ds]}')">${DST[nx[ds]]}</button>`:''}${telBtn(s.buyer_phone)}</div></div>`}).join('')}</div>`}).join('')}
async function mealSt(pid,st){const {data,error}=await sb.rpc('set_meal_day_status',{p_plan_id:pid,p_date:ymd(new Date()),p_status:st});if(error)return toast(error.message);toast(`${bn(data||0)} জনের অবস্থা: ${DST[st]}`);render()}
async function subDaySt(id,st){const {error}=await sb.rpc('set_sub_day_status',{p_sub_id:id,p_date:ymd(new Date()),p_status:st});if(error)return toast(error.message);toast(DST[st]+(st==='delivered'||st==='out_for_delivery'?', ক্রেতাকে জানানো হয়েছে':''));render()}
/* আয়ের হিসাব */
async function sEarn(me){
  const [oq,sq]=await Promise.all([sb.from('orders').select('total,status,payment_status,delivery_slot,created_at,order_items(title,quantity,unit_price)').eq('seller_id',me.id).limit(2000),
    sb.from('tiffin_subscriptions').select('total,payment_status,status,created_at,meals_count').eq('seller_id',me.id).limit(2000)]);
  const {data,error}=oq;if(error)return `<div class="empty">${esc(error.message)}</div>`;
  const subs=(sq.data||[]).filter(x=>['paid','cod_collected','held'].includes(x.payment_status)&&x.status!=='cancelled');
  const now=new Date(),d0=new Date(now);d0.setHours(0,0,0,0);
  const w0=new Date(d0);w0.setDate(d0.getDate()-((d0.getDay()+1)%7)); // শনিবার থেকে সপ্তাহ
  const m0=new Date(d0.getFullYear(),d0.getMonth(),1);
  const done=data.filter(o=>o.status==='completed'&&o.payment_status!=='refunded'&&o.payment_status!=='refund_pending');
  const run=data.filter(o=>['accepted','preparing','out_for_delivery','delivered'].includes(o.status));
  const sum=(l,from)=>l.filter(o=>new Date(oDate(o))>=from).reduce((a,o)=>a+ +o.total,0),cntf=(l,from)=>l.filter(o=>new Date(oDate(o))>=from).length;
  const tp={};done.filter(o=>new Date(oDate(o))>=m0).forEach(o=>(o.order_items||[]).forEach(i=>{const t=tp[i.title]||(tp[i.title]={q:0,v:0});t.q+=i.quantity;t.v+=i.quantity*(+i.unit_price||0)}));
  const top=Object.entries(tp).sort((a,b)=>b[1].v-a[1].v).slice(0,6),mx=top.length?top[0][1].v:1;
  const days=[...Array(7)].map((_,k)=>{const d=new Date(d0);d.setDate(d0.getDate()-6+k);const e=new Date(d.getTime()+864e5);return [d,done.filter(o=>{const x=new Date(oDate(o));return x>=d&&x<e}).reduce((a,o)=>a+ +o.total,0)]});
  const dm=Math.max(1,...days.map(x=>x[1]));
  return `<div class="pgrid">${statBox('lock',tk(sum(done,d0)),'আজকের আয় ('+bn(cntf(done,d0))+'টা অর্ডার)')}${statBox('clock',tk(sum(done,w0)),'এই সপ্তাহ ('+bn(cntf(done,w0))+'টা)')}${statBox('star',tk(sum(done,m0)),'এই মাস ('+bn(cntf(done,m0))+'টা)')}${statBox('orders',tk(run.reduce((a,o)=>a+ +o.total,0)),'চলমান অর্ডারে ('+bn(run.length)+'টা)')}</div>
  ${(()=>{const ss=f=>subs.filter(x=>new Date(x.created_at)>=f).reduce((a,x)=>a+ +x.total,0),om=sum(done,m0),sm=ss(m0),all=done.reduce((a,o)=>a+ +o.total,0),sa=subs.reduce((a,x)=>a+ +x.total,0);
    return `<h3 class="psec">${ui('tiffin')} অর্ডার আর মিল সার্ভিস একসাথে</h3><div class="pgrid">${statBox('orders',tk(om),'এই মাসে অর্ডার থেকে')}${statBox('tiffin',tk(sm),'এই মাসে মিল সার্ভিস থেকে ('+bn(subs.filter(x=>new Date(x.created_at)>=m0).length)+'টা)')}${statBox('star',tk(om+sm),'এই মাসে মোট')}${statBox('lock',tk(all+sa),'শুরু থেকে মোট')}</div>
    <div class="splitbar"><i style="width:${om+sm?Math.round(om/(om+sm)*100):50}%"></i></div><div class="row mute" style="justify-content:space-between;font-size:.82rem"><span>অর্ডার ${om+sm?bn(Math.round(om/(om+sm)*100)):0}%</span><span>মিল সার্ভিস ${om+sm?bn(Math.round(sm/(om+sm)*100)):0}%</span></div>`})()}
  <p class="mute" style="font-size:.88rem">আয় মানে সম্পন্ন অর্ডারের মোট টাকা (ডেলিভারি চার্জসহ), টাকা ফেরত দেওয়া অর্ডার বাদে। মিল সার্ভিসের টাকা ধরা হয় সাবস্ক্রিপশনের দিনে, পেমেন্ট মিললে।</p>
  <h3 class="psec">${ui('clock')} গত ৭ দিন</h3><div class="ebars">${days.map(([d,v])=>`<div><span style="height:${Math.round(v/dm*100)}%" title="৳${bn(v)}"></span><b>${v?'৳'+bn(v):''}</b><em>${d.toLocaleDateString('bn-BD',{weekday:'short'})}</em></div>`).join('')}</div>
  <h3 class="psec">${ui('star')} এই মাসে বেশি বিক্রি</h3>
  ${top.length?top.map(([t,x])=>`<div class="ebar"><span class="et">${esc(t)}</span><span class="eb"><i style="width:${Math.round(x.v/mx*100)}%"></i></span><span class="ev">${bn(x.q)}টা · ৳${bn(x.v)}</span></div>`).join(''):'<div class="empty">এই মাসে এখনো সম্পন্ন অর্ডার নেই।</div>'}`;
}
async function sSt(id,st){
  const {error}=await sb.rpc('set_order_status',{p_order_id:id,p_status:st});
  if(error)return toast(error.message);
  toast('স্ট্যাটাস বদলেছে');render();
}


/* ===================== বিক্রেতা: পেমেন্ট ও ব্যালান্স, কুপন, রিভিউ ===================== */
const PST={pending:'অপেক্ষমাণ',approved:'অনুমোদিত',rejected:'বাতিল'};
const dS=d=>d?new Date(d).toLocaleDateString('bn-BD',{day:'numeric',month:'short'}):'—';
async function sPay(me){
  if(!M9())return `<div class="empty">এই অংশ চালু করতে Supabase-এ <b>migration-9.sql</b> চালাতে হবে।</div>`;
  const [b,o,t,po]=await Promise.all([sb.rpc('seller_balance'),
    sb.from('orders').select('order_no,created_at,buyer_name,total,discount,coupon_code,payment_method,payment_status,trx_id,status,commission,platform_held').eq('seller_id',me.id).order('created_at',{ascending:false}).limit(200),
    sb.from('tiffin_subscriptions').select('created_at,buyer_name,total,payment_method,payment_status,trx_id,status,commission,platform_held,package').eq('seller_id',me.id).order('created_at',{ascending:false}).limit(100),
    sb.from('seller_payouts').select('*').eq('seller_id',me.id).order('created_at',{ascending:false})]);
  if(b.error)return `<div class="empty">${esc(b.error.message)}</div>`;
  const B=b.data,bal=+B.balance,pct=+S.set.commission_pct||0;
  const rows=[...(o.data||[]).map(x=>({...x,k:'অর্ডার #'+bn(x.order_no)})),...(t.data||[]).map(x=>({...x,k:'মিল সার্ভিস'+(x.package?' ('+PKG[x.package][0]+')':'')}))].sort((a,b)=>b.created_at.localeCompare(a.created_at));
  return `<div class="pgrid">${statBox('lock',tk(B.sales),'মোট বিক্রি (সম্পন্ন)')}${statBox('flag',tk(B.commission),'কমিশন ('+bn(pct)+'%)')}${platMode()||+B.held?statBox('store',tk(B.held),'পণ্যবাড়ির কাছে জমা হয়েছিল'):''}${statBox('check',tk(B.withdrawn),'তোলা হয়েছে')}</div>
  <div class="balcard ${bal<0?'neg':''}"><div><em>${bal<0?'পণ্যবাড়িকে কমিশন দিতে হবে':'আপনার ব্যালান্স'}</em><b>৳${bn(Math.abs(bal).toFixed(0))}</b>
    <span class="mute">${bal<0?'নিজের কাছে আসা টাকার কমিশন। bKash/Nagad-এ পাঠিয়ে TrxID দিন।':'পণ্যবাড়ির কাছে জমা টাকা থেকে কমিশন বাদে যা আপনার।'}${+B.withdraw_pending?` · তোলার অনুরোধ অপেক্ষমাণ ৳${bn(B.withdraw_pending)}`:''}${+B.dues_pending?` · কমিশন শোধ যাচাই বাকি ৳${bn(B.dues_pending)}`:''}</span></div>
    ${bal>0?`<button class="btn gold" onclick="withdrawM(${bal})">${ui('lock')} টাকা তুলুন</button>`:bal<0?`<button class="btn gold" onclick="duesM(${-bal})">কমিশন শোধ করুন</button>`:''}</div>
  <p class="mute" style="font-size:.86rem">কমিশন হিসাব হয় অর্ডার সম্পন্ন হলে (মিল সার্ভিসে টাকা পেলে), তখনকার হারে। ${platMode()?'ক্রেতারা পণ্যবাড়ির নম্বরে টাকা দেন; কমিশন বাদে বাকি টাকা আপনার ব্যালান্সে জমে, তারপর তুলতে পারেন।':'ক্রেতারা সরাসরি আপনাকে টাকা দেন; কমিশন পণ্যবাড়িকে শোধ করতে হয়।'}</p>
  ${(po.data||[]).length?`<h3 class="psec">${ui('clock')} টাকা তোলা আর কমিশন শোধের অনুরোধ</h3><div class="ptable"><table><thead><tr><th>তারিখ</th><th>ধরন</th><th>টাকা</th><th>নম্বর</th><th>TrxID</th><th>অবস্থা</th></tr></thead><tbody>${po.data.map(x=>`<tr><td>${dS(x.created_at)}</td><td>${x.kind==='withdraw'?'টাকা তোলা':'কমিশন শোধ'}</td><td>৳${bn(x.amount)}</td><td>${PM[x.method]} ${esc(x.account_number)}</td><td class="mono">${esc(x.trx_id||'—')}</td><td><span class="b ${x.status==='approved'?'ok':x.status==='rejected'?'al':'wait'}">${PST[x.status]}</span>${x.note?`<div class="mute">${esc(x.note)}</div>`:''}</td></tr>`).join('')}</tbody></table></div>`:''}
  ${walletLedger(o.data||[],t.data||[],po.data||[])}
  <h3 class="psec">${ui('lock')} পেমেন্টের ইতিহাস</h3>
  ${rows.length?`<div class="ptable"><table><thead><tr><th>তারিখ</th><th>কীসের</th><th>ক্রেতা</th><th>টাকা</th><th>মাধ্যম</th><th>TrxID</th><th>অবস্থা</th><th>কমিশন</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${dS(x.created_at)}</td><td>${x.k}${x.coupon_code?`<div class="mute">কুপন ${esc(x.coupon_code)} −৳${bn(x.discount)}</div>`:''}</td><td>${esc(x.buyer_name||'')}</td><td>৳${bn(x.total)}</td><td>${PM[x.payment_method]||esc(x.payment_method)}${x.platform_held?'<div class="mute">পণ্যবাড়ির কাছে</div>':''}</td><td class="mono">${esc(x.trx_id||'—')}</td><td>${PAY[x.payment_status]||''}</td><td>${+x.commission?'৳'+bn(x.commission):'—'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">এখনো কোনো পেমেন্ট নেই।</div>'}`;
}
/* ওয়ালেটের লেনদেন: কী জমা হলো, কী কাটা গেল */
function walletLedger(os,ts,po){const L=[];
  os.filter(x=>x.status==='completed'&&!['refunded','refund_pending','failed'].includes(x.payment_status)).forEach(x=>{const k='অর্ডার #'+bn(x.order_no);if(x.platform_held)L.push([x.created_at,k+' বিক্রি (পণ্যবাড়ির কাছে জমা)',+x.total]);if(+x.commission)L.push([x.created_at,k+' কমিশন',-x.commission])});
  ts.filter(x=>['paid','cod_collected'].includes(x.payment_status)).forEach(x=>{if(x.platform_held)L.push([x.created_at,'মিল সার্ভিস বিক্রি (পণ্যবাড়ির কাছে জমা)',+x.total]);if(+x.commission)L.push([x.created_at,'মিল সার্ভিস কমিশন',-x.commission])});
  po.filter(x=>x.status!=='rejected').forEach(x=>{if(x.kind==='withdraw')L.push([x.created_at,'টাকা তোলা'+(x.status==='pending'?' (অপেক্ষমাণ)':''),-x.amount]);else if(x.status==='approved')L.push([x.created_at,'কমিশন শোধ',+x.amount])});
  L.sort((a,b)=>(b[0]||'').localeCompare(a[0]||''));if(!L.length)return '';
  const cr=L.filter(x=>x[2]>0).reduce((a,x)=>a+x[2],0),db=L.filter(x=>x[2]<0).reduce((a,x)=>a-x[2],0);
  return `<h3 class="psec">${ui('clock')} ওয়ালেটের লেনদেন</h3><div class="row mute" style="gap:16px;font-size:.88rem;margin-bottom:6px"><span>মোট জমা <b class="cr">+৳${bn(cr.toFixed(0))}</b></span><span>মোট কাটা <b class="db">−৳${bn(db.toFixed(0))}</b></span></div>
  <div class="ledger">${L.slice(0,60).map(([d,t,v])=>`<div><span class="lgi ${v>0?'cr':'db'}">${v>0?'+':'−'}</span><span><b>${t}</b><em>${dS(d)}</em></span><b class="${v>0?'cr':'db'}">${v>0?'+':'−'}৳${bn(Math.abs(v).toFixed(0))}</b></div>`).join('')}</div>`}
function withdrawM(bal){const me=S.sellers.find(x=>x.id===S.user.id)||{},min=+S.set.min_withdraw||0;
  modal(`<h2>টাকা তুলুন</h2><p class="mute">ব্যালান্স ৳${bn(bal.toFixed(0))}। কমপক্ষে ৳${bn(min)} তোলা যায়। অ্যাডমিন পাঠিয়ে TrxID দিলে নোটিফিকেশন পাবেন।</p>
  <label>কত টাকা</label><input id="wa" type="number" min="${min}" max="${Math.floor(bal)}" value="${Math.floor(bal)}">
  <label>কোথায় নেবেন</label><div class="roleseg"><button type="button" class="on" data-m="bkash" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">bKash</button><button type="button" data-m="nagad" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">Nagad</button></div>
  <label>নম্বর</label><input id="wn" type="tel" inputmode="numeric" value="${esc(me.bkash_number||me.nagad_number||me.contact_phone||'')}" placeholder="01XXXXXXXXX">
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="doPayout('withdraw')">অনুরোধ পাঠান</button></div>`)}
function duesM(due){const bk=S.set.platform_bkash,ng=S.set.platform_nagad;
  modal(`<h2>কমিশন শোধ করুন</h2><p class="mute">বাকি ৳${bn(due.toFixed(0))}। নিচের পণ্যবাড়ির নম্বরে Send Money করে TrxID দিন, অ্যাডমিন মিলিয়ে নেবেন।</p>
  ${bk||ng?`<div class="paybox">${bk?`<div>bKash: <b class="mono">${esc(bk)}</b></div>`:''}${ng?`<div>Nagad: <b class="mono">${esc(ng)}</b></div>`:''}</div>`:'<div class="note">অ্যাডমিন এখনো পণ্যবাড়ির bKash/Nagad নম্বর দেননি। নম্বর দিলে এখানে দেখাবে।</div>'}
  <label>কত টাকা পাঠিয়েছেন</label><input id="wa" type="number" min="1" value="${Math.ceil(due)}">
  <label>কোন মাধ্যমে</label><div class="roleseg"><button type="button" class="on" data-m="bkash" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">bKash</button><button type="button" data-m="nagad" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">Nagad</button></div>
  <label>যে নম্বর থেকে পাঠিয়েছেন</label><input id="wn" type="tel" inputmode="numeric" placeholder="01XXXXXXXXX">
  <label>ট্রানজ্যাকশন আইডি (TrxID)</label><input id="wt" style="text-transform:uppercase" placeholder="যেমন: 9C7A2B1XYZ">
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="doPayout('dues')">জমা দিন</button></div>`)}
async function doPayout(kind){const m=($('.md .roleseg button.on')||{}).dataset.m||'bkash',n=$('#wn').value.replace(/[\s-]/g,'').replace(/^\+?88/,''),a=+$('#wa').value;
  if(!/^01[3-9]\d{8}$/.test(n))return toast('সঠিক নম্বর দিন (01XXXXXXXXX)');if(!(a>0))return toast('টাকার পরিমাণ দিন');
  const {error}=await sb.rpc('request_payout',{p_kind:kind,p_amount:a,p_method:m,p_number:n,p_trx:kind==='dues'?$('#wt').value:null});
  if(error)return toast(error.message);closeM();toast(kind==='withdraw'?'অনুরোধ পাঠানো হয়েছে':'জমা হয়েছে, অ্যাডমিন যাচাই করবেন');render()}

async function sCpn(me){
  if(!M9())return `<div class="empty">এই অংশ চালু করতে Supabase-এ <b>migration-9.sql</b> চালাতে হবে।</div>`;
  const {data,error}=await sb.from('coupons').select('*').eq('seller_id',me.id).order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;window._cpns=data;
  return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><p class="mute" style="margin:0">ক্রেতা চেকআউটে কোড লিখলে ছাড় পাবেন। ছাড় আপনার দোকানের অর্ডারে কাটা হয়।</p><button class="btn gold" onclick="cpnM()">+ নতুন কুপন</button></div>${cpnList(data)}`}
function cpnList(l,admin){return l.length?`<div class="grid">${l.map(c=>{const exp=c.expires_at&&new Date(c.expires_at)<new Date(),use=c.max_uses?`${bn(c.used_count)}/${bn(c.max_uses)}`:bn(c.used_count);
  return `<article class="card cpncard ${!c.is_active||exp?'off':''}"><div class="cb"><div class="row" style="justify-content:space-between"><b class="cpncode">${esc(c.code)}</b><span class="b ${c.is_active&&!exp?'ok':'wait'}">${exp?'মেয়াদ শেষ':c.is_active?'চালু':'বন্ধ'}</span></div>
  <div class="cpnval">${c.kind==='percent'?bn(c.value)+'% ছাড়':'৳'+bn(c.value)+' ছাড়'}${c.max_discount?` <span class="mute">(সর্বোচ্চ ৳${bn(c.max_discount)})</span>`:''}</div>
  <div class="mute">${+c.min_order?`কমপক্ষে ৳${bn(c.min_order)} · `:''}ব্যবহার ${use} · প্রতি ক্রেতা ${bn(c.per_user)} বার${c.expires_at?' · '+dS(c.expires_at)+' পর্যন্ত':''}${admin?` · ${c.seller_id?esc((S.sellers.find(x=>x.id===c.seller_id)||{}).shop_name||'দোকান'):'সব দোকান'}`:''}</div>
  <div class="row" style="margin-top:auto"><button class="btn alt sm" onclick="cpnTog('${c.id}',${!c.is_active})">${c.is_active?'বন্ধ করুন':'চালু করুন'}</button><button class="btn red sm" onclick="cpnDel('${c.id}')">মুছুন</button></div></div></article>`}).join('')}</div>`:'<div class="empty">এখনো কোনো কুপন নেই।</div>'}
function cpnM(admin){modal(`<h2>নতুন কুপন</h2>
  <label>কোড (ইংরেজি অক্ষর/সংখ্যা, ৩-২০)</label><input id="cc" style="text-transform:uppercase" placeholder="যেমন: EID20">
  <div class="row"><div style="flex:1"><label>ধরন</label><select id="ck"><option value="percent">শতাংশ (%)</option><option value="flat">নির্দিষ্ট টাকা (৳)</option></select></div><div style="flex:1"><label>ছাড়</label><input id="cv" type="number" min="1" placeholder="যেমন: 20"></div></div>
  <div class="row"><div style="flex:1"><label>কমপক্ষে অর্ডার (৳)</label><input id="cmn" type="number" min="0" value="0"></div><div style="flex:1"><label>সর্বোচ্চ ছাড় (৳, ঐচ্ছিক)</label><input id="cmx" type="number" min="1"></div></div>
  <div class="row"><div style="flex:1"><label>মোট কতবার (ঐচ্ছিক)</label><input id="cmu" type="number" min="1"></div><div style="flex:1"><label>প্রতি ক্রেতা কতবার</label><input id="cpu" type="number" min="1" value="1"></div></div>
  <label>শেষ তারিখ (ঐচ্ছিক)</label><input id="cex" type="date">
  ${admin?'<p class="mute" style="font-size:.85rem">অ্যাডমিনের কুপন সব দোকানে চলবে।</p>':''}
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="cpnSave(${!!admin})">সেভ করুন</button></div>`)}
async function cpnSave(admin){const g=i=>$('#'+i).value.trim(),code=g('cc').toUpperCase();
  if(!/^[A-Z0-9]{3,20}$/.test(code))return toast('কোড ৩-২০ অক্ষরের ইংরেজি অক্ষর/সংখ্যা হতে হবে');if(!(+g('cv')>0))return toast('ছাড়ের পরিমাণ দিন');
  if(g('ck')==='percent'&&+g('cv')>90)return toast('সর্বোচ্চ ৯০% ছাড় দেওয়া যায়');
  const row={code,seller_id:admin?null:S.user.id,kind:g('ck'),value:+g('cv'),min_order:+g('cmn')||0,max_discount:+g('cmx')||null,max_uses:+g('cmu')||null,per_user:Math.max(1,+g('cpu')||1),expires_at:g('cex')?new Date(g('cex')+'T23:59:59+06:00').toISOString():null};
  const {error}=await sb.from('coupons').insert(row);if(error)return toast(/coupons_code_uq|duplicate/.test(error.message)?'এই কোড আগেই আছে, অন্য কোড দিন':error.message);closeM();toast('কুপন তৈরি হয়েছে');render()}
async function cpnTog(id,v){const {error}=await sb.from('coupons').update({is_active:v}).eq('id',id);if(error)return toast(error.message);render()}
function cpnDel(id){askM('কুপন মুছবেন?','','মুছুন',async()=>{const {error}=await sb.from('coupons').delete().eq('id',id);if(error)return toast(error.message);toast('মুছে ফেলা হয়েছে');render()},true)}

async function sRev(me){
  const pids=S.prods.filter(p=>p.seller_id===me.id).map(p=>p.id);
  const [a,b]=await Promise.all([sb.from('reviews').select('rating,comment,reviewer_name,created_at').eq('seller_id',me.id).order('created_at',{ascending:false}).limit(100),
    M9()&&pids.length?sb.from('product_reviews').select('product_id,rating,comment,reviewer_name,created_at').in('product_id',pids).order('created_at',{ascending:false}).limit(200):Promise.resolve({data:[]})]);
  const rv=a.data||[],pr=b.data||[],avg=rv.length?rv.reduce((x,r)=>x+r.rating,0)/rv.length:0,dist=[5,4,3,2,1].map(n=>[n,rv.filter(r=>r.rating===n).length]);
  const card=(r,t)=>`<div class="shrc"><div class="row" style="justify-content:space-between;gap:8px"><span class="shrn"><i>${esc([...(r.reviewer_name||'ক')][0])}</i><b>${esc(r.reviewer_name||'ক্রেতা')}</b></span><span class="stars">${'★'.repeat(r.rating)}<span>${'★'.repeat(5-r.rating)}</span></span></div>${t?`<div class="mute" style="font-size:.85rem">${esc(t)}</div>`:''}${r.comment?`<p>${esc(r.comment)}</p>`:''}<div class="mute" style="font-size:.8rem">${dS(r.created_at)}</div></div>`;
  return `<div class="revsum"><div class="revbig"><b>${rv.length?bn(avg.toFixed(1)):'—'}</b><span class="stars">${'★'.repeat(Math.round(avg))}<span>${'★'.repeat(5-Math.round(avg))}</span></span><em>${bn(rv.length)}টা রিভিউ</em></div>
    <div class="revbars">${dist.map(([n,c])=>`<div><span>${bn(n)}★</span><i><b style="width:${rv.length?Math.round(c/rv.length*100):0}%"></b></i><em>${bn(c)}</em></div>`).join('')}</div></div>
  <h3 class="psec">${ui('store')} দোকানের রিভিউ</h3>${rv.length?`<div class="shrv">${rv.map(r=>card(r)).join('')}</div>`:'<div class="empty">এখনো কোনো রিভিউ নেই।</div>'}
  ${M9()?`<h3 class="psec">${ui('star')} পণ্যের রিভিউ</h3>${pr.length?`<div class="shrv">${pr.map(r=>card(r,(S.prods.find(p=>p.id===r.product_id)||{}).title)).join('')}</div>`:'<div class="empty">এখনো কোনো পণ্যের রিভিউ নেই।</div>'}`:''}`}


function badges(s){
  return (s.verification_status==='verified'?'<span class="b ok">'+ui('check')+(isFoodShop(s.id)?' ভেরিফাইড কিচেন':' ভেরিফাইড দোকান')+'</span>':'<span class="b wait">'+ui('clock')+' যাচাই চলছে</span>')+
    (s.review_count?`<span class="b">${ui('star','st')} ${Number(s.avg_rating).toFixed(1)} (${bn(s.review_count)})</span>`:'')+
    (+s.hygiene_score?`<span class="b">${ui('drop')} হাইজিন ${bn(s.hygiene_score)}/৫</span>`:'');
}

function home(){
  const ids=S.dist;
  let sellers=S.sellers.filter(s=>!ids||s.id in ids);
  if(ids)sellers.sort((a,b)=>ids[a.id]-ids[b.id]);
  if(S.cat)sellers=sellers.filter(s=>S.prods.some(p=>p.seller_id===s.id&&p.category_id==S.cat));
  const sid=new Set(sellers.map(s=>s.id));
  const q=(S.q||'').trim().toLowerCase(),hit=t=>!q||String(t||'').toLowerCase().includes(q);
  if(q)sellers=sellers.filter(s=>hit(s.shop_name+' '+(s.cook_name||'')+' '+(s.story||'')+' '+s.area)||S.prods.some(p=>p.seller_id===s.id&&hit(p.title+' '+(p.description||'')))||(S.pots||[]).some(p=>p.seller_id===s.id&&hit(p.title)));
  const prods=S.prods.filter(p=>sid.has(p.seller_id)&&(!S.sel||p.seller_id===S.sel)&&hit(p.title+' '+(p.description||'')+' '+(p.region_heritage||''))&&(!S.cat||p.category_id==S.cat)&&(!S.ex||!p.allergens.includes(S.ex)));
  const sname=id=>(S.sellers.find(s=>s.id===id)||{}).shop_name||'';
  if(!['kitchens','products','meal'].includes(S.view))S.view='kitchens';
  const mplans=planList().filter(p=>hit(p.title+' '+(p.menu||'')+' '+sname(p.seller_id)));
  return `
  <section class="hero hx">
    <div><span class="pill">${ui('star')} ভার্সিটি স্টুডেন্টদের জন্য</span><h1>ঘরে বানানো সবকিছু, <span class="gtext">ক্যাম্পাসের কাছেই</span></h1>
    <p>হল, মেস বা হোস্টেলে বসেই ভার্সিটির আশেপাশের রাঁধুনি আর কারিগরদের হাতে বানানো খাবার, পিঠা-আচার, নকশিকাঁথা, গয়না আর হাতের কাজ কিনুন। মাসিক মিল সার্ভিসে প্রতিদিন ঘরের রান্না।</p>
    <div class="row">
      <select id="area" aria-label="এলাকা"><option value="">সব এলাকা</option>${areaOpts(S.area)}</select>
      <select id="rad" aria-label="দূরত্ব">${[3,5,10].map(r=>`<option value="${r}" ${r==S.rad?'selected':''}>${bn(r)} কিমির মধ্যে</option>`).join('')}</select>
      <button class="btn gold" onclick="setArea()">খুঁজুন</button>
    </div>
    <div class="row campq"><span class="mute">দ্রুত খুঁজুন:</span><button class="chip ${S.area==='ড্যাফোডিল স্মার্ট সিটি (DIU)'?'on':''}" onclick="campusGo('ড্যাফোডিল স্মার্ট সিটি (DIU)')">${ui('pin')} DIU-এর কাছে</button><button class="chip ${S.area==='জাহাঙ্গীরনগর ক্যাম্পাস (JU)'?'on':''}" onclick="campusGo('জাহাঙ্গীরনগর ক্যাম্পাস (JU)')">${ui('pin')} JU-এর কাছে</button></div></div>
    <div class="h3w"><div id="h3d" class="h3d" role="img" aria-label="টিফিন ক্যারিয়ারের তাক খুলে ভাত, তরকারি আর ডাল দেখাচ্ছে, নিচে সপ্তাহের দিন"></div><div class="h3days" aria-hidden="true">${['শনি','রবি','সোম','মঙ্গল','বুধ'].map((d,i)=>`<span class="${i<3?'ok':''}">${i<3?'✓ ':''}${d}</span>`).join('')}</div></div>
  </section>
  ${S.user?`<div class="locbar">${ui('pin')} <span>${S.dist&&S.area?esc(S.area)+'-এর কাছের কিচেন দেখাচ্ছে (প্রোফাইল লোকেশন)':'প্রোফাইলে লোকেশন দিলে আপনার কাছের কিচেন আগে দেখাবে'}</span><button class="chip" onclick="go('profile')">${S.dist&&S.area?'বদলান':'লোকেশন দিন'}</button></div>`:''}
  <div class="searchbar">${ui('search')}<input id="q" type="search" placeholder="খাবার, জিনিস, দোকান বা কারিগরের নাম… (যেমন: খিচুড়ি, নকশিকাঁথা)" value="${esc(S.q||'')}" oninput="S.q=this.value;clearTimeout(window._qt);window._qt=setTimeout(render,220)" aria-label="খুঁজুন"></div>
  <div class="seg" role="tablist">
    <button role="tab" aria-selected="${S.view==='kitchens'}" class="${S.view==='kitchens'?'on':''}" onclick="S.view='kitchens';render()">${ui('store')} ঘরোয়া দোকান (${bn(sellers.length)})</button>
    <button role="tab" aria-selected="${S.view==='products'}" class="${S.view==='products'?'on':''}" onclick="S.view='products';render()">${icon(null)} সব পণ্য (${bn(prods.length)})</button>
    <button role="tab" aria-selected="${S.view==='meal'}" class="${S.view==='meal'?'on':''}" onclick="S.view='meal';render()">${icon({slug:'tiffin'})} মিল সার্ভিস (${bn(mplans.length)})</button>
  </div>
  ${S.view==='meal'?`<h2 class="sec" style="margin-top:0">${icon({slug:'tiffin'})} ${S.area?esc(S.area)+'-এর কাছের ':''}মিল সার্ভিস প্ল্যান (${bn(mplans.length)})</h2>
  <p class="mute" style="margin:-4px 0 12px">প্রতিদিন রান্নার ঝামেলা নেই। দৈনিক, সাপ্তাহিক বা মাসিক প্যাকেজ নিন; যেদিন লাগবে না, আগের দিন বাদ দিন।</p>
  ${mplans.length?`<div class="grid">${mplans.map(planCard).join('')}</div>`:`<div class="empty">${q?'এই নামে কোনো মিল সার্ভিস পাওয়া যায়নি।':'এই এলাকায় এখনো কোনো দোকান মিল সার্ভিস চালু করেনি।'}</div>`}`:`
  <h2 class="sec" style="margin-top:0">কী খুঁজছেন? ক্যাটাগরি বেছে নিন</h2>
  <div class="chips" style="margin-top:0">
    <button class="chip ${!S.cat?'on':''}" onclick="S.cat='';render()">সব</button>
    ${S.cats.map(c=>`<button class="chip ${S.cat==c.id?'on':''}" onclick="S.cat=${c.id};render()">${icon(c)} ${esc(c.name_bn)}</button>`).join('')}
  </div>`}
  ${S.view!=='kitchens'?'':`
  <h2 class="sec">${S.cat?esc((S.cats.find(c=>c.id==S.cat)||{}).name_bn||'')+' — ':''}${S.area?esc(S.area)+'-এর কাছের দোকান':'ঘরোয়া দোকান'} (${bn(sellers.length)})</h2>
  ${sellers.length?`<div class="grid">${sellers.map(kitchenCard).join('')}</div>`:`<div class="empty">${q?'এই নামে কোনো কিচেন পাওয়া যায়নি।':'এই এলাকায় এখনো কিচেন নেই। দূরত্ব বাড়িয়ে দেখুন।'}</div>`}`}
  ${S.view!=='products'?'':`
  <h2 class="sec" id="prodsec">${S.cat?esc((S.cats.find(c=>c.id==S.cat)||{}).name_bn||'')+' — ':''}সব পণ্য (${bn(prods.length)})</h2>
  <div class="row" style="margin-bottom:12px"><label for="ex">অ্যালার্জি আছে?</label>
    <select id="ex" onchange="S.ex=this.value;render()"><option value="">কোনোটা বাদ দেব না</option>${Object.entries(ALG).map(([k,v])=>`<option value="${k}" ${S.ex===k?'selected':''}>${v} ছাড়া</option>`).join('')}</select></div>
  ${prods.length?`<div class="grid">${prods.map(p=>{const c=S.cats.find(x=>x.id===p.category_id)||{};return `<article class="card">
    <div class="cv">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.title)}">`:icon(c)}${favBtn('p',p.id)}</div><div class="cb">
    <h3>${esc(p.title)}</h3><div class="mute">${esc(sname(p.seller_id))}</div>
    <div>${p.allergens.map(a=>`<span class="b al">${ALG[a]||esc(a)}</span>`).join('')}${p.region_heritage?`<span class="b">${ui('map')} ${esc(p.region_heritage)}</span>`:''}</div>
    <div class="price">৳${bn(p.price)} / ${unitLbl(p.unit)}${soldToday(p)?' <span class="b al">আজ শেষ</span>':''}${stockTag(p)} ${pRate(p.id)}</div>
    <div class="row" style="margin-top:auto"><button class="btn alt" onclick="productDetailsM('${p.id}')">বিস্তারিত</button><button class="btn" onclick="add('${p.id}')">কার্টে দিন</button></div></div></article>`}).join('')}</div>`:'<div class="empty">এই ফিল্টারে কোনো পণ্য নেই।</div>'}`}${howSec()}`;
}

/* কিচেন কার্ড: খাবারের ছবি, রাঁধুনির মুখ, নাম, এক লাইনের গল্প */
function kitchenCard(s){
  const d=S.dist&&S.dist[s.id]!=null?bn(S.dist[s.id].toFixed(1))+' কিমি':'';
  return `<article class="card kc" onclick="if(!event.target.closest('button'))openShop('${s.id}')">
  <div class="kc-img">${foodImg(s.id)||sellerIconBase(s)}${d?`<span class="kc-dist">${ui('pin')} ${d}</span>`:''}${favBtn('s',s.id)}</div>
  <div class="kc-av">${avatar(s)}</div>
  <div class="cb"><h3>${esc(s.shop_name)}</h3>
  <div class="kc-cook">${s.cook_name?`${makerWord(s.id)} <b>${esc(s.cook_name)}</b> · `:''}${esc(s.area||'')}</div>
  ${s.story?`<p class="kc-story">“${esc(s.story)}”</p>`:''}
  <div>${badges(s)}</div>
  <button class="btn alt" onclick="openShop('${s.id}')">${isFoodShop(s.id)?'মেনু দেখুন':'দোকান দেখুন'}</button></div></article>`;
}
/* ===== দোকানের আলাদা ফুল-স্ক্রিন মেনু পেজ ===== */
function openShop(id){
  S.hy=window.scrollY;S.shop=id;S.scat=S.cat||'';
  S.page='shop';S.navDir='f';navPush();render();
}
function closeShop(){goBack()}
async function shopPage(){
  const s=S.sellers.find(x=>x.id===S.shop);
  if(!s)return '<div class="empty">দোকান পাওয়া যায়নি।</div>';
  const rv=((await sb.from('reviews').select('rating,comment,reviewer_name,created_at').eq('seller_id',s.id).order('created_at',{ascending:false}).limit(20)).data)||[];
  const plans=(S.plans||[]).filter(p=>p.seller_id===s.id);
  const all=S.prods.filter(p=>p.seller_id===s.id);
  const cats=S.cats.filter(c=>all.some(p=>p.category_id==c.id));
  const prods=all.filter(p=>!S.scat||p.category_id==S.scat);
  const n=Object.values(S.cart.items).reduce((a,i)=>a+i.qty,0);
  const pcard=p=>{const c=S.cats.find(x=>x.id===p.category_id)||{};return `<article class="card" onclick="if(!event.target.closest('button'))productDetailsM('${p.id}')" style="cursor:pointer">
      <div class="cv">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.title)}">`:icon(c)}${favBtn('p',p.id)}</div><div class="cb">
      <h3>${esc(p.title)}</h3>
      <div>${(p.allergens||[]).map(a=>`<span class="b al">${ALG[a]||esc(a)}</span>`).join('')}${p.region_heritage?`<span class="b">${ui('map')} ${esc(p.region_heritage)}</span>`:''}</div>
      <div class="price">৳${bn(p.price)} / ${unitLbl(p.unit)}${soldToday(p)?' <span class="b al">আজ শেষ</span>':''}${stockTag(p)}</div>
      <div class="row" style="margin-top:auto"><button class="btn alt" onclick="productDetailsM('${p.id}')">বিস্তারিত</button><button class="btn" onclick="add('${p.id}')">কার্টে দিন</button></div></div></article>`};
  const groups=S.scat?[[S.cats.find(c=>c.id==S.scat),prods]]:cats.map(c=>[c,prods.filter(p=>p.category_id==c.id)]).concat([[null,prods.filter(p=>!cats.some(c=>c.id==p.category_id))]]).filter(g=>g[1].length);
  const rating=s.review_count?Number(s.avg_rating).toFixed(1):null,cover=foodImg(s.id);
  return `<div class="shopfs" role="dialog" aria-label="${esc(s.shop_name)}">
  <div class="sfbar">
    <button class="bkbtn" onclick="closeShop()" aria-label="ফিরে যান">${BKI}<span>ফিরে যান</span></button>
    <b class="sft">${esc(s.shop_name)}</b>
    <span class="row" style="gap:6px">${S.user&&S.user.id===s.id?'':favBtn('s',s.id).replace('favb','favb inl')}<button class="btn" onclick="cartM()">${ui('cart')} <span id="shopcartn">${bn(n)}</span></button></span>
  </div>
  <div class="sfbody">
    <section class="shcover"><div class="shimg">${cover||sellerIconBase(s)}</div>
      <div class="shid"><div class="shav">${avatar(s)}</div>
        <div class="shname"><h1>${esc(s.shop_name)}</h1>
        <div class="mute">${s.cook_name?`${makerWord(s.id)} <b>${esc(s.cook_name)}</b> · `:''}${ui('pin')} ${esc(s.area||'')}</div>
        <div class="shbadges">${badges(s)}</div></div></div>
    </section>
    <div class="shstats">
      <div><b>${rating?'★ '+bn(rating):'নতুন'}</b><span>${s.review_count?bn(s.review_count)+'টা রিভিউ':'এখনো রিভিউ নেই'}</span></div>
      <div><b>${bn(all.length)}</b><span>পণ্য</span></div>
      <div><b>${+s.delivery_fee?'৳'+bn(s.delivery_fee):'ফ্রি'}</b><span>ডেলিভারি</span></div>
    </div>
    ${s.story?`<div class="shstory"><div class="shav sm">${avatar(s)}</div><div><em>${s.cook_name?esc(s.cook_name)+'-এর গল্প':'আমাদের গল্প'}</em><p>“${esc(s.story)}”</p></div></div>`:''}
    ${plans.length?`<button class="btn gold" style="margin:4px 0 6px" onclick="document.getElementById('shopmeal').scrollIntoView({behavior:'smooth'})">${icon({slug:'tiffin'})} মাসিক মিল সার্ভিস নিন</button>`:''}
    <h2 class="sec" style="margin-top:20px">${isFoodShop(s.id)?'মেনু':'পণ্য'} (${bn(prods.length)})</h2>
    ${cats.length>1?`<div class="chips" style="margin-top:0"><button class="chip ${!S.scat?'on':''}" onclick="S.scat='';render()">সব</button>${cats.map(c=>`<button class="chip ${S.scat==c.id?'on':''}" onclick="S.scat=${c.id};render()">${icon(c)} ${esc(c.name_bn)}</button>`).join('')}</div>`:''}
    ${prods.length?groups.map(([c,l])=>`${groups.length>1&&c?`<h3 class="shcat">${icon(c)} ${esc(c.name_bn)} <span>${bn(l.length)}</span></h3>`:''}<div class="grid">${l.map(pcard).join('')}</div>`).join(''):`<div class="empty">এই দোকান এখনো কোনো পণ্য আপলোড করেনি।</div>`}
    ${plans.length?`<h2 class="sec" id="shopmeal">${icon({slug:'tiffin'})} মিল সার্ভিস প্ল্যান</h2><div class="grid">${plans.map(planCard).join('')}</div>`:''}
    <h2 class="sec">${ui('star')} ক্রেতাদের রিভিউ (${bn(rv.length)})</h2>
    ${rv.length?`<div class="shrv">${rv.map(r=>`<div class="shrc"><div class="row" style="justify-content:space-between;gap:8px"><span class="shrn"><i>${esc([...(r.reviewer_name||'ক')][0])}</i><b>${esc(r.reviewer_name||'ক্রেতা')}</b></span><span class="stars">${'★'.repeat(r.rating)}<span>${'★'.repeat(5-r.rating)}</span></span></div>${r.comment?`<p>${esc(r.comment)}</p>`:''}<div class="mute" style="font-size:.8rem">${new Date(r.created_at).toLocaleDateString('bn-BD',{dateStyle:'medium'})}</div></div>`).join('')}</div>`:'<div class="empty">এখনো কোনো রিভিউ নেই।</div>'}
  </div></div>`;
}

/* ===== পণ্যের বিস্তারিত: আলাদা ফুল-স্ক্রিন পেজ (উপরে ছবি, নিচে বর্ণনা) ===== */
const isNum=v=>/^\s*[\d০-৯.]+\s*$/.test(String(v??''));
const unitLbl=u=>!u||isNum(u)?'পিস':esc(u);                       // "1" লিখলে "পিস" দেখায়
const shelfLbl=v=>!v?'':isNum(v)?bn(String(v).trim())+' দিন':esc(v); // "1" লিখলে "১ দিন"
function productDetailsM(id){
  if(!S.prods.find(x=>x.id===id))return toast('পণ্যটি এখন পাওয়া যাচ্ছে না');
  closeM();S.pid=id;S.pq=1;go('product')}
function pqSet(d){const sp=S.prods.find(x=>x.id===S.pid),n=stk(sp);S.pq=Math.max(1,Math.min(n!=null?Math.max(1,n):50,(S.pq||1)+d));if(n!=null&&d>0&&S.pq>=n)toast(`স্টকে মাত্র ${bn(n)}টা আছে`);const e=$('#pqn');if(e)e.textContent=bn(S.pq);const t=$('#pqt');const p=S.prods.find(x=>x.id===S.pid);if(t&&p)t.textContent='৳'+bn(p.price*S.pq)}
function buyNow(){const p=S.prods.find(x=>x.id===S.pid);if(!p)return;if(S.cart.items[p.id]){S.cart.items[p.id].qty=0}if(add(p.id,S.pq||1,true))cartM()}
function pdAdd(){const p=S.prods.find(x=>x.id===S.pid);if(!p)return;if(add(p.id,S.pq||1)){const b=$('#pdgo');if(b)b.hidden=false}}
async function productPage(){
  const p=S.prods.find(x=>x.id===S.pid);
  const pr=p&&M9()?((await sb.from('product_reviews').select('rating,comment,reviewer_name,created_at').eq('product_id',p.id).order('created_at',{ascending:false}).limit(20)).data||[]):[];
  if(!p)return `<div class="empty">পণ্যটি এখন পাওয়া যাচ্ছে না।<br><button class="btn" style="margin-top:12px" onclick="go('home')">হোমে যান</button></div>`;
  const s=S.sellers.find(x=>x.id===p.seller_id)||{},c=S.cats.find(x=>x.id===p.category_id),food=isFood(p.category_id),out=soldToday(p);
  const info=[p.prep_hours?[ui('clock'),'অর্ডার দিন',`অন্তত ${bn(p.prep_hours)} ঘণ্টা আগে`]:null,p.shelf_life?[ui('book'),'ভালো থাকে',shelfLbl(p.shelf_life)]:null,c?['','ধরন',esc(c.name_bn)]:null].filter(Boolean);
  const own=S.user&&p.seller_id===S.user.id,qty=S.pq||1;
  return `<article class="pdp">
  <div class="pdimg">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.title)}">`:`<span class="pdph">${icon(c)}</span>`}${favBtn('p',p.id)}</div>
  <div class="pdbody">
    <h1>${esc(p.title)}</h1>
    <button class="pdshop" onclick="openShop('${s.id}')">${ui('store')} <b>${esc(s.shop_name||'দোকান')}</b>${s.area?` · ${esc(s.area)}`:''} <span>দোকান দেখুন ›</span></button>
    <div class="pdprice">৳${bn(p.price)} <small>/ ${unitLbl(p.unit)}</small>${out?' <span class="b al">আজ শেষ</span>':''}${stockTag(p)} ${pRate(p.id)}</div>
    ${p.description?`<p class="pddesc">${esc(p.description)}</p>`:''}
    ${info.length?`<div class="pdinfo">${info.map(x=>`<div>${x[0]}<span><em>${x[1]}</em><b>${x[2]}</b></span></div>`).join('')}</div>`:''}
    ${food&&p.ingredients&&p.ingredients.length?`<div class="pdsec"><h4>উপকরণ</h4><p>${p.ingredients.map(esc).join(', ')}</p></div>`:''}
    ${food?`<div class="pdsec"><h4>অ্যালার্জেন</h4><p>${(p.allergens||[]).length?p.allergens.map(a=>`<span class="b al">${ALG[a]||esc(a)}</span>`).join(' '):'কোনো প্রধান অ্যালার্জেন নেই'}</p>${(p.diet_tags||[]).length?`<p>${p.diet_tags.map(d=>`<span class="b ok">${DIET[d]||esc(d)}</span>`).join(' ')}</p>`:''}</div>`:''}
    ${p.recipe_story?`<div class="pdsec"><h4>গল্প</h4><p>${esc(p.recipe_story)}</p></div>`:''}
    ${M9()?`<div class="pdsec"><h4>${ui('star')} ক্রেতাদের রেটিং ও রিভিউ</h4>${(()=>{const r=pr||[];return r.length?r.map(x=>`<div class="pdrv"><div class="row" style="justify-content:space-between"><b>${esc(x.reviewer_name||'ক্রেতা')}</b><span class="stars">${'★'.repeat(x.rating)}<span>${'★'.repeat(5-x.rating)}</span></span></div>${x.comment?`<p>${esc(x.comment)}</p>`:''}<em>${new Date(x.created_at).toLocaleDateString('bn-BD',{dateStyle:'medium'})}</em></div>`).join(''):'<p class="mute">এখনো কোনো রিভিউ নেই। কিনে খাওয়া/ব্যবহারের পর "আমার অর্ডার" থেকে রিভিউ দিতে পারবেন।</p>'})()}</div>`:''}
  </div>
  <div class="pdbar">${!own&&stk(p)===0?'<span class="b al" style="padding:8px 14px">স্টক শেষ। বিক্রেতা নতুন স্টক দিলে আবার কেনা যাবে।</span>':own?`<span class="mute">এটা আপনার নিজের পণ্য</span>`:`
    <div class="qty"><button onclick="pqSet(-1)" aria-label="কমান">−</button><b id="pqn">${bn(qty)}</b><button onclick="pqSet(1)" aria-label="বাড়ান">+</button></div>
    <button class="btn alt pdadd2" onclick="pdAdd()">${ui('cart')} কার্টে দিন</button>
    <button class="btn gold pdadd" onclick="buyNow()">এখনই কিনুন · <span id="pqt">৳${bn(p.price*qty)}</span></button>
    <button class="btn alt" id="pdgo" hidden onclick="cartM()">কার্ট দেখুন</button>`}</div>
  </article>`}

function saveCart(){lsSet('pb_cart',{seller:S.cart.seller,items:Object.fromEntries(Object.entries(S.cart.items).map(([k,v])=>[k,v.qty]))})}
/* রিলোডের পরেও কার্ট থাকে; বন্ধ হয়ে যাওয়া পণ্য বাদ পড়ে */
function restoreCart(){const c=lsGet('pb_cart');if(!c||!c.items||Object.keys(S.cart.items).length)return;
  for(const [id,q] of Object.entries(c.items)){const p=S.prods.find(x=>x.id===id&&x.seller_id===c.seller);if(p)S.cart.items[id]={p,qty:+q||1}}
  S.cart.seller=Object.keys(S.cart.items).length?c.seller:null}
const soldToday=p=>p&&p.sold_out_date===dkey(new Date());
/* স্টক (migration-10): stock_qty খালি মানে হিসাব রাখা হয় না */
const M10=()=>!!S.m10;
const stk=p=>p&&p.stock_qty!=null?+p.stock_qty:null;
const lowAt=p=>p&&p.low_stock_at!=null?+p.low_stock_at:3;
const stockTag=p=>{const n=stk(p);return n==null?'':n===0?' <span class="b al">স্টক শেষ</span>':n<=lowAt(p)?` <span class="b wait">মাত্র ${bn(n)}টা বাকি</span>`:''};
const DST={pending:'অপেক্ষমাণ',preparing:'রান্না চলছে',ready:'তৈরি',out_for_delivery:'ডেলিভারির পথে',delivered:'পৌঁছে গেছে'};
const DSTC={pending:'wait',preparing:'wait',ready:'ok',out_for_delivery:'ok',delivered:'ok'};
const dayStat=(s,d)=>((s.day_status||{})[d])||'pending';
function add(id,d=1,quiet){
  const p=S.prods.find(x=>x.id===id);if(!p){toast('পণ্যটি এখন পাওয়া যাচ্ছে না');return false}
  if(S.user&&p.seller_id===S.user.id){toast('নিজের দোকান থেকে অর্ডার করা যায় না');return false}
  if(d>0&&S.cart.seller&&S.cart.seller!==p.seller_id&&Object.keys(S.cart.items).length){mixM(p);return false}
  {const n=stk(p),cur=(S.cart.items[id]||{}).qty||0;if(d>0&&n!=null&&cur+d>n){if(n<=cur){toast(n?`স্টকে মাত্র ${bn(n)}টা আছে`:'এই পণ্যটি স্টকে নেই');return false}d=n-cur;toast(`স্টকে মাত্র ${bn(n)}টা আছে, ${bn(n)}টাই কার্টে দেওয়া হলো`);quiet=true}}
  S.cart.seller=p.seller_id;
  const it=S.cart.items[id]||(S.cart.items[id]={p,qty:0});
  it.qty=Math.min(50,it.qty+d);
  if(it.qty<=0)delete S.cart.items[id];
  if(!Object.keys(S.cart.items).length)S.cart.seller=null;
  saveCart();hdr();
  if(d>0&&!quiet)toast(soldToday(p)?'কার্টে যোগ হয়েছে। এটা আজ শেষ, কালকের তারিখ বেছে নিন':'কার্টে যোগ হয়েছে');
  return true;
}
/* দুই দোকানের জিনিস এক কার্টে যায় না: পরিষ্কার করে জানায়, আর কী করবেন বেছে নিতে দেয় */
function mixM(p){
  const sn=id=>(S.sellers.find(x=>x.id===id)||{}).shop_name||'অন্য দোকান';
  const old=sn(S.cart.seller),neu=sn(p.seller_id),n=Object.values(S.cart.items).reduce((a,i)=>a+i.qty,0);
  window._mixId=p.id;clearTimeout(toast.t);$('#toast').style.display='none';
  modal(`<h2>${ui('store')} আলাদা দোকানের জিনিস</h2>
  <p>"${esc(p.title)}" এসেছে <b>${esc(neu)}</b> থেকে, কিন্তু আপনার কার্টে এখন <b>${esc(old)}</b>-এর ${bn(n)}টা জিনিস আছে।</p>
  <div class="note">দুইটা দোকানের জিনিস একই কার্টে নেওয়া যায় না, কারণ প্রতিটা দোকান আলাদা রান্না করে আলাদা পৌঁছে দেয়। দুই দোকান থেকে নিতে চাইলে আলাদা আলাদা অর্ডার করুন: আগে এই কার্টের অর্ডারটা শেষ করুন, তারপর নতুন দোকানের জিনিস যোগ করুন।</div>
  <div class="row" style="margin-top:14px"><button class="btn" onclick="closeM();cartM()">${ui('cart')} আগে "${esc(old)}"-এর অর্ডার শেষ করুন</button>
  <button class="btn alt" onclick="S.cart={seller:null,items:{}};saveCart();closeM();add(window._mixId)">কার্ট খালি করে এটা নিন</button>
  <button class="btn alt" onclick="closeM()">বাদ দিন</button></div>`,1)}

/* ===== কার্ট / চেকআউট: আগের সব ঘর একই, শুধু দেখতে নতুন (বাম পাশে তথ্য, ডান পাশে অর্ডার সামারি) ===== */
const ckSlots=food=>food?[['13:00','দুপুর ১টা','দুপুরের খাবার'],['17:00','বিকাল ৫টা','বিকালের নাস্তা'],['20:00','রাত ৮টা','রাতের খাবার']]:[['11:00','সকাল ১১টা','সকালের ডেলিভারি'],['15:00','বিকাল ৩টা','বিকালের ডেলিভারি'],['19:00','সন্ধ্যা ৭টা','সন্ধ্যার ডেলিভারি']];
function ckTotals(){const its=Object.values(S.cart.items),sel=S.sellers.find(s=>s.id===S.cart.seller)||{};const sub=its.reduce((a,i)=>a+i.p.price*i.qty,0),fee=+sel.delivery_fee||0,d=S.cpn&&S.cpn.seller===S.cart.seller?Math.min(S.cpn.d,sub):0;return {its,sel,sub,fee,d,tot:sub+fee-d}}
async function applyCpn(){const e=$('#cpn');const code=(e&&e.value||'').trim().toUpperCase();if(!code)return toast('কুপন কোড লিখুন');if(!S.user)return authM();
  const {sub}=ckTotals();const {data,error}=await sb.rpc('check_coupon',{p_code:code,p_seller:S.cart.seller,p_subtotal:sub});
  if(error)return toast(/check_coupon/.test(error.message)?'কুপন চালু হতে migration-9.sql চালাতে হবে':error.message);
  S.cpn={code,d:+data,seller:S.cart.seller};ckRefresh();toast(`কুপন বসেছে: ৳${bn(+data)} ছাড়`)}
function dropCpn(){S.cpn=null;ckRefresh()}
function ckRefresh(){const e=$('#cksum');if(e)e.innerHTML=ckSummary();const t=ckTotals();payBox(t.tot);const b=$('#cktot');if(b)b.textContent='৳'+bn(t.tot)}
function ckSummary(){
  const {its,sub,fee,d,tot}=ckTotals();
  return `<div class="ckcard"><div class="ckh"><h3>অর্ডার সামারি</h3><span class="mute">${bn(its.reduce((a,i)=>a+i.qty,0))}টা জিনিস</span></div>
  ${its.map(i=>{const c=S.cats.find(x=>x.id===i.p.category_id);return `<div class="ckit">
    <div class="ckimg">${i.p.image_url?`<img src="${esc(i.p.image_url)}" alt="">`:icon(c)}</div>
    <div class="ckinfo">${c?`<em>${esc(c.name_bn)}</em>`:''}<b>${esc(i.p.title)}</b><span>৳${bn(i.p.price)} / ${unitLbl(i.p.unit)}</span></div>
    <div class="ckr"><button class="ckx" onclick="ckQty('${i.p.id}',-${i.qty})" aria-label="বাদ দিন">×</button>
    <div class="qty q"><button onclick="ckQty('${i.p.id}',-1)" aria-label="কমান">−</button><b>${bn(i.qty)}</b><button onclick="ckQty('${i.p.id}',1)" aria-label="বাড়ান">+</button></div></div></div>`}).join('')}
  ${M9()?`<h3 class="ckt">কুপন কোড</h3>${d?`<div class="cpnon">${ui('check')} <b>${esc(S.cpn.code)}</b> · ৳${bn(d)} ছাড় <button class="lnk" onclick="dropCpn()">সরান</button></div>`:`<div class="cpnrow"><input id="cpn" placeholder="কুপন কোড লিখুন" autocapitalize="characters" style="text-transform:uppercase" onkeydown="if(event.key==='Enter')applyCpn()"><button class="btn alt" onclick="applyCpn()">প্রয়োগ</button></div>`}`:''}
  <h3 class="ckt">মোট হিসাব</h3>
  <div class="cksl"><span>পণ্যের দাম</span><b>৳${bn(sub)}</b></div>
  <div class="cksl"><span>ডেলিভারি চার্জ</span><b>${fee?'৳'+bn(fee):'ফ্রি'}</b></div>
  ${d?`<div class="cksl disc"><span>কুপন ছাড়</span><b>−৳${bn(d)}</b></div>`:''}
  <div class="cksl tot"><span>মোট</span><b>৳${bn(tot)}</b></div></div>
  <div class="cknote">${ui('lock')} bKash/Nagad-এ মোট টাকা পাঠিয়ে TrxID দিন${codOk(S.cart.seller)?', অথবা ক্যাশ অন ডেলিভারি বেছে নিন':''}। ${payWho()} TrxID মিলিয়ে অর্ডার কনফার্ম করবে${platMode()?'':'ন'}। অর্ডার করলে আপনি পণ্যবাড়ির <a href="#" onclick="event.preventDefault();legalM('terms')">শর্তাবলি</a> মেনে নিচ্ছেন।</div>`}
function ckQty(id,d){add(id,d,1);if(!Object.keys(S.cart.items).length){S.cpn=null;return cartM()}ckRefresh();
  if(S.cpn){const {sub}=ckTotals();sb.rpc('check_coupon',{p_code:S.cpn.code,p_seller:S.cart.seller,p_subtotal:sub}).then(({data,error})=>{if(error){S.cpn=null;toast(error.message)}else S.cpn.d=+data;ckRefresh()})}}
function ckSlot(v){$('#tm').value=v;document.querySelectorAll('.ckopt').forEach(o=>o.classList.toggle('on',o.dataset.v===v));ckStep()}
function ckStep(){const ad=($('#ad')||{}).value,tx=($('#tx')||{}).value,pn=($('#pn')||{}).value;
  const st=[1,ad&&ad.trim()?1:0,(($('#pm')||{}).value==='cod')||(tx&&tx.trim()&&pn&&pn.trim())?1:0];
  document.querySelectorAll('.ckstep>div').forEach((d,i)=>{const done=i<3&&st[i]&&st.slice(0,i+1).every(Boolean),cur=!done&&st.slice(0,i).every(Boolean);d.classList.toggle('done',!!done);d.classList.toggle('cur',!!cur)})}
function cartM(){
  const its=Object.values(S.cart.items);
  if(!its.length)return modal(`<div class="ckempty">${ui('cart')}<h2>আপনার কার্ট খালি</h2><p class="mute">পছন্দের খাবার বা জিনিস কার্টে যোগ করুন।</p><button class="btn" onclick="closeM();go('home')">কেনাকাটা শুরু করুন</button></div>`);
  const sel=S.sellers.find(s=>s.id===S.cart.seller);if(!sel){S.cart={seller:null,items:{}};saveCart();hdr();return modal('<h3>এই দোকান এখন অর্ডার নিচ্ছে না</h3><p class="mute">কার্ট খালি করা হয়েছে।</p><button class="btn" onclick="closeM()">ঠিক আছে</button>')}
  if(S.cpn&&S.cpn.seller!==S.cart.seller)S.cpn=null;
  const {sub,fee,tot}=ckTotals(),food=its.some(i=>isFood(i.p.category_id)),sl=ckSlots(food);
  const day=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
  modal(`<div class="ckstep">${['কার্ট','ডেলিভারি','পেমেন্ট','অর্ডার'].map((t,i)=>`<div><i>${i<3?bn(i+1):'✓'}</i><span>${t}</span></div>`).join('<b></b>')}</div>
  <div class="ckgrid">
   <div class="ckmain">
    <div class="ckcard"><div class="ckh"><div><h3>ডেলিভারির তথ্য</h3><p class="mute">অর্ডারের আগে ঠিকানা আর ফোন দেখে নিন।</p></div><span class="ckshop">${ui('store')} ${esc(sel.shop_name)}</span></div>
     ${addrFields(S.cart.seller,tot).split('<label>পেমেন্ট</label>')[0]}
    </div>
    <div class="ckcard"><div class="ckh"><div><h3>${food?'কখন খাবেন':'কখন পাবেন'}</h3><p class="mute">${food?'তারিখ আর খাবারের স্লট':'ডেলিভারির তারিখ আর সময়'} বেছে নিন।</p></div></div>
     <label>${food?'তারিখ':'ডেলিভারির তারিখ'}</label><input id="dt" type="date" min="${day(0)}" value="${day(food?1:2)}">
     <label>${food?'খাবারের স্লট':'ডেলিভারির সময়'}</label><input type="hidden" id="tm" value="${sl[0][0]}">
     <div class="ckopts">${sl.map(([v,t,d],i)=>`<button type="button" class="ckopt ${i?'':'on'}" data-v="${v}" onclick="ckSlot('${v}')"><span class="cki">${ui('clock')}</span><span><b>${t}</b><em>${d}</em></span><i></i></button>`).join('')}</div>
    </div>
    <div class="ckcard"><div class="ckh"><div><h3>পেমেন্ট</h3><p class="mute">শুধু bKash বা Nagad, Send Money করে TrxID দিন।</p></div></div>
     ${(()=>{const h=addrFields(S.cart.seller,tot);const k=h.indexOf('<label>পেমেন্ট</label>');return h.slice(k+'<label>পেমেন্ট</label>'.length)})()}
     <label>বিক্রেতার জন্য নোট (ঐচ্ছিক) <button type="button" class="lnk" onclick="tasteM()">আমার স্বাদ কার্ড</button></label><input id="nt" placeholder="যেমন: ঝাল কম দেবেন">
    </div>
   </div>
   <aside class="ckside" id="cksum">${ckSummary()}</aside>
  </div>
  <div class="ckbar"><button class="btn alt" onclick="closeM()">কেনাকাটা চালিয়ে যান</button><button class="btn gold ckgo" onclick="place()">অর্ডার করুন · <span id="cktot">৳${bn(tot)}</span></button></div>`,'wide');
  fillAddr();ckStep();
  ['ad','tx','pn'].forEach(id=>{const e=$('#'+id);if(e)e.addEventListener('input',ckStep)});
}

async function place(){
  if(!S.user){closeM();return authM()}
  const g=id=>$('#'+id).value,f=addrVals();if(!f)return;
  if(!g('dt'))return toast('তারিখ দিন');
  if(new Date(`${g('dt')}T${g('tm')}:00+06:00`)<=new Date())return toast('এই স্লটের সময় পার হয়ে গেছে, পরের স্লট বা দিন বেছে নিন');
  const items=Object.values(S.cart.items).map(i=>({product_id:i.p.id,quantity:i.qty}));
  const {error}=await sb.rpc('place_order',{p_seller_id:S.cart.seller,p_items:items,p_payment_method:f.pm,p_address:f.ad,p_area:S.area||null,
    p_slot:new Date(`${g('dt')}T${g('tm')}:00+06:00`).toISOString(),p_buyer_phone:f.ph,p_notes:[g('nt'),Object.values(S.cart.items).some(i=>isFood(i.p.category_id))?tasteText():''].filter(Boolean).join(' | ')||null,p_payer_number:f.pn,p_trx_id:f.tx,...(S.cpn&&S.cpn.seller===S.cart.seller?{p_coupon:S.cpn.code}:{})});
  if(error)return toast(payErr(error.message));
  await saveAddr(f);S.cpn=null;S.cart={seller:null,items:{}};saveCart();hdr();closeM();toast(f.pm==='cod'?'অর্ডার হয়েছে! ডেলিভারির সময় নগদ টাকা দেবেন':`অর্ডার হয়েছে! ${payWho()} TrxID মিলিয়ে কনফার্ম করবে${platMode()?'':'ন'}`);go('orders');
}

function authM(signup,role){
  role=role||window._role||'buyer';if(signup&&role==='admin')role='buyer';window._role=role;
  const roles=signup?['buyer','seller']:['buyer','seller','admin'];
  const hint={buyer:'ঘরে বানানো খাবার আর জিনিস কিনুন',seller:signup?'নিজের দোকান খুলে বিক্রি করুন':'আপনার দোকান চালান',admin:'শুধু অনুমোদিত অ্যাডমিনদের জন্য'};
  modal(`<div class="authcard"><div class="authtop"><span class="authlogo">${BLOGO}</span><h2>${signup?'পণ্যবাড়িতে যোগ দিন':'আবার স্বাগতম'}</h2><p class="mute">${signup?'এক মিনিটে অ্যাকাউন্ট খুলুন':'আপনার অ্যাকাউন্টে লগইন করুন'}</p></div>
  <label>${signup?'কী হিসেবে যোগ দিচ্ছেন':'কী হিসেবে লগইন করবেন'}</label>
  <div class="rolepick">${roles.map(k=>`<button type="button" class="${role===k?'on':''}" onclick="window._role='${k}';authKeep(${!!signup})" aria-pressed="${role===k}"><i>${ui(MODE_I[k])}</i><b>${MODE_T[k]}</b></button>`).join('')}</div>
  <p class="mute" style="margin:8px 0 0;font-size:.88rem;text-align:center">${hint[role]}${signup?'। অ্যাডমিন অ্যাকাউন্ট শুধু বর্তমান অ্যাডমিন বানাতে পারেন।':''}</p>
  ${signup?'<label>আপনার নাম</label><input id="nm" autocomplete="name">':''}
  <label>ইমেইল</label><input id="em" type="email" autocomplete="email"><label>পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</label><div class="pwbox"><input id="pw" type="password" autocomplete="${signup?'new-password':'current-password'}" onkeydown="if(event.key==='Enter')auth(${!!signup})"><button type="button" class="eye" onclick="togPw(this)" aria-label="পাসওয়ার্ড দেখুন" title="পাসওয়ার্ড দেখুন">${ui('eye')}</button></div>
  ${signup?`<label class="tcbox"><input type="checkbox" id="tc"> আমি পণ্যবাড়ির <a href="#" onclick="event.preventDefault();legalM('terms')">শর্তাবলি</a> আর <a href="#" onclick="event.preventDefault();legalM('privacy')">প্রাইভেসি পলিসি</a> পড়েছি ও রাজি আছি</label>`:`<div style="text-align:right;margin-top:6px"><button type="button" class="lnk" onclick="forgotM()">পাসওয়ার্ড ভুলে গেছেন?</button></div>`}
  <button class="btn authgo" onclick="auth(${!!signup})">${signup?'সাইন আপ করুন':MODE_T[role]+' হিসেবে লগইন'}</button>
  <div class="authsw">${signup?'আগেই অ্যাকাউন্ট আছে?':'নতুন এখানে?'} <button type="button" class="lnk" onclick="authM(${!signup})">${signup?'লগইন করুন':'অ্যাকাউন্ট খুলুন'}</button></div></div>`);
}
/* রোল বদলালে লেখা ইমেইল/পাসওয়ার্ড হারায় না */
function authKeep(signup){const v=k=>($('#'+k)||{}).value||'',e=v('em'),p=v('pw'),n=v('nm');authM(signup);if($('#em'))$('#em').value=e;if($('#pw'))$('#pw').value=p;if($('#nm'))$('#nm').value=n}
/* পাসওয়ার্ড দেখা / লুকানো */
function togPw(b){const i=b.previousElementSibling,show=i.type==='password';i.type=show?'text':'password';b.innerHTML=ui(show?'eyeoff':'eye');b.setAttribute('aria-label',show?'পাসওয়ার্ড লুকান':'পাসওয়ার্ড দেখুন');b.title=b.getAttribute('aria-label');i.focus()}
/* ===== শর্তাবলি আর প্রাইভেসি পলিসি ===== */
const SUPPORT_EMAIL=''; // যোগাযোগের ইমেইল এখানে বসান, যেমন 'help@yourdomain.com'
const LEGAL_DATE='৮ ডিসেম্বর ২০২৬';
const LEGAL={
terms:['শর্তাবলি',[
['১. পণ্যবাড়ি কী','পণ্যবাড়ি একটা অনলাইন বাজার, যেখানে ক্যাম্পাসের আশেপাশের মানুষ ঘরে বানানো খাবার ও জিনিস বিক্রি করেন আর শিক্ষার্থীরা কেনেন। পণ্যবাড়ি নিজে কিছু বানায় বা বিক্রি করে না; ক্রেতা আর বিক্রেতার মাঝে যোগাযোগ, অর্ডার আর পেমেন্ট সামলায়।'],
['২. অ্যাকাউন্ট','সঠিক নাম, ইমেইল আর ফোন নম্বর দিয়ে অ্যাকাউন্ট খুলতে হবে। পাসওয়ার্ড গোপন রাখা আপনার দায়িত্ব। একজনের অ্যাকাউন্ট অন্যজন ব্যবহার করতে পারবেন না। অ্যাডমিন অনুমতি শুধু বর্তমান অ্যাডমিন দিতে পারেন।'],
['৩. অর্ডার ও পেমেন্ট','পেমেন্ট শুধু bKash বা Nagad দিয়ে হয়। ক্রেতা দোকানের দেওয়া নম্বরে মোট টাকা Send Money করে, যে নম্বর থেকে পাঠালেন আর ট্রানজ্যাকশন আইডি (TrxID) অর্ডারে লেখেন। বিক্রেতা নিজের অ্যাকাউন্টে TrxID মিলিয়ে অর্ডার কনফার্ম করেন; না মিললে অর্ডার বাতিল হয়। ভুল বা অন্যের TrxID দেওয়া প্রতারণা হিসেবে ধরা হবে। দাম, ডেলিভারি খরচ আর ডেলিভারির সময় অর্ডারের আগে দেখানো হয়।'],
['৪. বাতিল ও টাকা ফেরত','বিক্রেতা গ্রহণ করার আগে ক্রেতা অর্ডার বাতিল করতে পারেন। টাকা পাঠানো অর্ডার বাতিল হলে (ক্রেতা বা বিক্রেতা যেই করুন) বিক্রেতা যে নম্বর থেকে টাকা এসেছিল সেই নম্বরে পুরো টাকা ফেরত দেবেন। ফেরত না পেলে অভিযোগ জানান। মিল সার্ভিসে আগের দিন পর্যন্ত কোনো দিনের খাবার বাদ দেওয়া যায়।'],
['৫. অভিযোগ','অর্ডার না এলে, ভুল বা খারাপ পণ্য এলে, অর্ডারের ১৪ দিনের মধ্যে "আমার অর্ডার" থেকে অভিযোগ জানাতে পারবেন। বিক্রেতা উত্তর দিতে পারেন, অ্যাডমিন দুই পক্ষের কথা দেখে সিদ্ধান্ত নেন। অভিযোগ সঠিক হলে অ্যাডমিন টাকা ফেরত দিতে পারেন।'],
['৬. বিক্রেতার দায়িত্ব','পরিষ্কার-পরিচ্ছন্ন পরিবেশে খাবার বানাতে হবে এবং বাংলাদেশের নিরাপদ খাদ্য আইন, ২০১৩ মেনে চলতে হবে। উপকরণ, অ্যালার্জেন, দাম আর ছবি সত্যি হতে হবে। গ্রহণ করা অর্ডার সময়মতো পৌঁছাতে হবে। ক্রেতার ফোন ও ঠিকানা শুধু ডেলিভারির কাজে ব্যবহার করা যাবে।'],
['৭. নিষিদ্ধ পণ্য','বাসি বা নষ্ট খাবার, মাদক, অ্যালকোহল, তামাক, ওষুধ, অস্ত্র, চুরি করা বা নকল জিনিস, আর আইনে নিষিদ্ধ যেকোনো কিছু বিক্রি করা যাবে না। অ্যাডমিন এমন পণ্য সরিয়ে দিতে বা দোকান বন্ধ করতে পারেন।'],
['৮. রিভিউ','শুধু সম্পন্ন অর্ডারে রিভিউ দেওয়া যায়। মিথ্যা, অপমানজনক বা ব্যক্তিগত তথ্যযুক্ত রিভিউ অ্যাডমিন মুছে দিতে পারেন।'],
['৯. অ্যাকাউন্ট বা দোকান বন্ধ','নিয়ম ভাঙলে, প্রতারণা করলে বা বারবার অভিযোগ এলে অ্যাডমিন দোকান বন্ধ, পণ্য সরানো বা অর্ডার বাতিল করতে পারেন।'],
['১০. দায়','খাবার বা পণ্যের মান আর নিরাপত্তার মূল দায় বিক্রেতার। অ্যালার্জি থাকলে কেনার আগে উপকরণ দেখে নিন। পণ্যবাড়ি অভিযোগ সমাধানে সাহায্য করে, তবে বিক্রেতার কাজের জন্য সরাসরি দায়ী নয়।'],
['১১. পরিবর্তন','এই শর্তাবলি সময়ে সময়ে বদলাতে পারে। বড় পরিবর্তন হলে নোটিফিকেশনে জানানো হবে।']]],
privacy:['প্রাইভেসি পলিসি',[
['১. কী তথ্য রাখি','নাম, ইমেইল, ফোন, ঠিকানা, এলাকা, আপনি দিলে বর্তমান লোকেশন, অর্ডার, মিল সার্ভিস, রিকোয়েস্ট, রিভিউ, অভিযোগ, প্রিয় তালিকা আর স্বাদ কার্ড। বিক্রেতার জন্য দোকানের তথ্য, ছবি আর রান্নাঘরের লোকেশন।'],
['২. কেন রাখি','অর্ডার পৌঁছে দেওয়া, কাছের দোকান দেখানো, নোটিফিকেশন পাঠানো, অভিযোগের সমাধান আর প্রতারণা ঠেকানোর জন্য।'],
['৩. কে দেখতে পায়','আপনার অর্ডারের বিক্রেতা শুধু সেই অর্ডারের জন্য আপনার নাম, ফোন আর ঠিকানা দেখেন। দোকানের নাম, এলাকা, গল্প আর রিভিউ সবাই দেখেন। অ্যাডমিন সাইট চালানো আর অভিযোগের জন্য দরকারি তথ্য দেখেন। প্রিয় তালিকায় কে রেখেছে বিক্রেতা দেখেন না, শুধু সংখ্যা দেখেন।'],
['৪. লোকেশন','লোকেশন দেওয়া ঐচ্ছিক। শুধু "লোকেশন দিন" চাপলে নেওয়া হয়, কাছের দোকান দেখাতে ব্যবহার হয়।'],
['৫. পেমেন্ট','পেমেন্ট সরাসরি বিক্রেতার bKash/Nagad নম্বরে যায়। আপনার দেওয়া পাঠানো নম্বর আর TrxID শুধু সেই অর্ডারের বিক্রেতা আর অ্যাডমিন দেখেন, যাচাই আর টাকা ফেরতের কাজে। পণ্যবাড়ি আপনার bKash/Nagad পিন বা পাসওয়ার্ড কখনো চায় না।'],
['৬. কোথায় থাকে','তথ্য Supabase-এর সুরক্ষিত ডাটাবেসে থাকে। প্রত্যেকে শুধু নিজের তথ্য দেখতে পারেন, এই নিয়ম ডাটাবেসেই বসানো আছে।'],
['৭. ব্রাউজারে যা থাকে','লগইন, কার্ট আর রোল মনে রাখতে ব্রাউজারের লোকাল স্টোরেজ ব্যবহার হয়। কোনো বিজ্ঞাপন বা ট্র্যাকিং কুকি নেই।'],
['৮. তথ্য বিক্রি','আপনার তথ্য কারও কাছে বিক্রি বা ভাড়া দেওয়া হয় না।'],
['৯. আপনার অধিকার','প্রোফাইল থেকে নিজের তথ্য বদলাতে পারেন। অ্যাকাউন্ট আর তথ্য মুছে ফেলতে চাইলে যোগাযোগ করুন।']]]};
function legalM(k){const [t,sec]=LEGAL[k],o=k==='terms'?'privacy':'terms';
  modal(`<h2>${t}</h2><p class="mute">সর্বশেষ আপডেট: ${LEGAL_DATE}</p><div class="legal">${sec.map(([h,b])=>`<h4>${h}</h4><p>${b}</p>`).join('')}
  <h4>যোগাযোগ</h4><p>${(()=>{const e=(S.set&&S.set.support_email)||SUPPORT_EMAIL,ph=S.set&&S.set.support_phone;return (e?`ইমেইল: <a href="mailto:${esc(e)}">${esc(e)}</a>`:'')+(ph?`${e?' · ':''}ফোন: <a href="tel:${esc(ph)}">${esc(ph)}</a>`:'')||'কোনো প্রশ্ন বা অভিযোগ থাকলে "আমার অর্ডার" থেকে অভিযোগ জানান।'})()}</p></div>
  <div class="row" style="margin-top:12px"><button class="btn" onclick="closeM()">বন্ধ করুন</button><button class="btn alt" onclick="legalM('${o}')">${LEGAL[o][0]} পড়ুন</button></div>`)}
/* ===== পাসওয়ার্ড ভুলে গেলে: ইমেইলে রিসেট লিংক যায়, লিংকে ঢুকলে নতুন পাসওয়ার্ড দেওয়ার ফর্ম আসে ===== */
function forgotM(){const e=($('#em')||{}).value||'';
  modal(`<h2>পাসওয়ার্ড রিসেট</h2><p class="mute">অ্যাকাউন্টের ইমেইল দিন। সেখানে একটা লিংক যাবে, লিংকে ঢুকে নতুন পাসওয়ার্ড দিতে পারবেন।</p>
  <label>ইমেইল</label><input id="fem" type="email" autocomplete="email" value="${esc(e)}" onkeydown="if(event.key==='Enter')sendReset()">
  <div class="row" style="margin-top:12px"><button class="btn" id="frb" onclick="sendReset()">রিসেট লিংক পাঠান</button><button class="btn alt" onclick="authM(false)">লগইনে ফিরে যান</button></div>`)}
async function sendReset(){
  const email=$('#fem').value.trim();if(!/^\S+@\S+\.\S+$/.test(email))return toast('সঠিক ইমেইল দিন');
  const b=$('#frb');b.disabled=true;b.textContent='পাঠানো হচ্ছে...';
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
  b.disabled=false;b.textContent='রিসেট লিংক পাঠান';
  if(error)return toast(/rate|seconds/i.test(error.message)?'একটু পরে আবার চেষ্টা করুন':error.message);
  modal(`<h2>ইমেইল চেক করুন</h2><p>${esc(email)} ঠিকানায় রিসেট লিংক পাঠানো হয়েছে (অ্যাকাউন্ট থাকলে)। স্প্যাম ফোল্ডারেও দেখুন।</p><div class="row" style="margin-top:12px"><button class="btn" onclick="closeM()">ঠিক আছে</button></div>`)}
function newPwM(){
  modal(`<h2>নতুন পাসওয়ার্ড দিন</h2><p class="mute">রিসেট লিংক থেকে এসেছেন। এখন নতুন পাসওয়ার্ড সেট করুন।</p>
  <label>নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</label><div class="pwbox"><input id="rp1" type="password" autocomplete="new-password"><button type="button" class="eye" onclick="togPw(this)" aria-label="পাসওয়ার্ড দেখুন">${ui('eye')}</button></div>
  <label>আবার লিখুন</label><div class="pwbox"><input id="rp2" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')setNewPw()"><button type="button" class="eye" onclick="togPw(this)" aria-label="পাসওয়ার্ড দেখুন">${ui('eye')}</button></div>
  <div class="row" style="margin-top:12px"><button class="btn" onclick="setNewPw()">পাসওয়ার্ড সেট করুন</button></div>`)}
async function setNewPw(){
  const a=$('#rp1').value,b=$('#rp2').value;
  if(a.length<6)return toast('কমপক্ষে ৬ অক্ষর দিন');if(a!==b)return toast('দুই পাসওয়ার্ড মিলছে না');
  const {error}=await sb.auth.updateUser({password:a});if(error)return toast(error.message);
  closeM();toast('পাসওয়ার্ড বদলেছে, আপনি লগইন আছেন');history.replaceState(null,'',location.pathname)}
async function auth(signup){
  const email=$('#em').value.trim(),password=$('#pw').value,role=window._role||'buyer';
  if(!email||!password)return toast('ইমেইল আর পাসওয়ার্ড দিন');
  if(signup&&!($('#tc')||{}).checked)return toast('সাইন আপ করতে শর্তাবলি আর প্রাইভেসি পলিসিতে রাজি হতে হবে');
  S.pendRole=role;lsSet('pb_role_email',{email:email.toLowerCase(),role});
  const r=signup?await sb.auth.signUp({email,password,options:{data:{full_name:$('#nm').value,role,terms_accepted_at:new Date().toISOString()}}}):await sb.auth.signInWithPassword({email,password});
  if(r.error)S.pendRole=null;
  if(r.error)return toast(r.error.message);
  if(signup&&!r.data.session)return toast('ইমেইলে পাঠানো লিংকে ক্লিক করে অ্যাকাউন্ট চালু করুন');
  closeM();toast('স্বাগতম!');
}

/* ===== ক্রেতার অর্ডার: চলমান/পুরোনো, টাইমলাইন, দোকানে কল/মেসেজ ===== */
const BO={tab:'run'};
async function orders(inProfile){
  if(!S.user)return `<div class="empty">অর্ডার দেখতে <button class="btn" onclick="authM()">লগইন করুন</button></div>`;
  const {data,error}=await sb.from('orders').select('*,order_items(*),sellers(shop_name),reviews(id)').eq('buyer_id',S.user.id).order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  S.ordCache=data;
  const rmap=Object.fromEntries((((await sb.from('reports').select('*').eq('reporter_id',S.user.id)).data)||[]).map(r=>[r.order_id,r]));
  const ids=data.map(o=>o.id),lg={};
  if(ids.length){const r=await sb.from('order_status_log').select('order_id,status,at').in('order_id',ids.slice(0,200)).order('at');((r&&r.data)||[]).forEach(l=>(lg[l.order_id]=lg[l.order_id]||[]).push(l))}
  if(!data.length)return `${inProfile?'':'<h2 class="sec" style="margin-top:0">আমার অর্ডার</h2>'}<div class="empty">এখনো কোনো অর্ডার নেই।<br><br><button class="btn" onclick="go('home')">কেনাকাটা করুন</button></div>`;
  const runL=data.filter(o=>!['completed','cancelled'].includes(o.status)),oldL=data.filter(o=>['completed','cancelled'].includes(o.status));
  const tab=BO.tab==='old'?'old':'run',l=tab==='run'?runL:oldL;
  return `${inProfile?'':'<h2 class="sec" style="margin-top:0">আমার অর্ডার</h2>'}
  <div class="seg" role="tablist" style="margin-bottom:12px"><button role="tab" aria-selected="${tab==='run'}" class="${tab==='run'?'on':''}" onclick="BO.tab='run';render()">চলমান (${bn(runL.length)})</button><button role="tab" aria-selected="${tab==='old'}" class="${tab==='old'?'on':''}" onclick="BO.tab='old';render()">পুরোনো (${bn(oldL.length)})</button></div>
  ${l.length?l.map(o=>{
    const rv=Array.isArray(o.reviews)?o.reviews.length:o.reviews,sh=S.sellers.find(x=>x.id===o.seller_id)||{},sph=sh.contact_phone||sh.bkash_number||sh.nagad_number;
    return `<div class="ord"><div class="row" style="justify-content:space-between"><b>#${bn(o.order_no)} · ${esc(o.sellers&&o.sellers.shop_name||'দোকান')}</b><span class="b ${o.status==='cancelled'?'al':'ok'}">${ST[o.status]}</span></div>
    ${o.order_items.map(i=>`<div class="mute">${esc(i.title)} × ${bn(i.quantity)}</div>`).join('')}
    <div>মোট <b>৳${bn(o.total)}</b> · ${PAY[o.payment_status]||''}</div>
    ${o.delivery_slot?`<div class="mute">ডেলিভারি: ${new Date(o.delivery_slot).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'short'})}</div>`:''}
    ${tab==='run'||o.status==='cancelled'?timeline(o,lg[o.id]):''}
    ${payInfo(o,'buyer')}
    <div class="row" style="margin-top:8px">
    ${o.status==='pending'?`<button class="btn red" onclick="setSt('${o.id}','cancelled')">অর্ডার বাতিল</button>`:''}
    ${o.status==='delivered'?`<button class="btn gold" onclick="setSt('${o.id}','completed')">হাতে পেয়েছি, কনফার্ম</button>`:''}
    ${o.status==='completed'&&!rv?`<button class="btn" onclick="revM('${o.id}','${o.seller_id}')">রিভিউ দিন</button>`:''}
    ${tab==='run'?telBtn(sph,'দোকানে কল')+waBtn(sph):''}
    <button class="btn alt" onclick="orderDetailM('${o.id}')">বিস্তারিত</button>
    ${['completed','cancelled','delivered'].includes(o.status)?`<button class="btn alt" onclick="reorder('${o.id}')">${ui('redo')} আবার অর্ডার করুন</button>`:''}
    ${canReport(o)&&!rmap[o.id]?`<button class="btn alt" onclick="reportM('${o.id}')">${ui('flag')} সমস্যা জানান</button>`:''}</div>
    ${rmap[o.id]?repBox(rmap[o.id],'buyer'):''}</div>`}).join(''):`<div class="empty">${tab==='run'?'এখন কোনো চলমান অর্ডার নেই।':'কোনো পুরোনো অর্ডার নেই।'}</div>`}`;
}

/* ===== অভিযোগ (রিপোর্ট): ক্রেতা জানান, বিক্রেতা উত্তর দেন, অ্যাডমিন সিদ্ধান্ত নেন ===== */
const RSN={not_delivered:'অর্ডার পৌঁছায়নি',bad_quality:'খাবার/পণ্য খারাপ বা নষ্ট',wrong_item:'ভুল পণ্য বা কম পরিমাণ',late:'অনেক দেরিতে এসেছে',hygiene:'অপরিষ্কার বা স্বাস্থ্যঝুঁকি',behavior:'খারাপ ব্যবহার',other:'অন্য কিছু'};
const RST={open:['wait','খোলা: অ্যাডমিন দেখছেন'],resolved:['ok','সমাধান হয়েছে'],rejected:['','গ্রহণ করা হয়নি']};
const canReport=o=>!['pending','cancelled'].includes(o.status)&&Date.now()-new Date(o.created_at)<14*864e5;
function repBox(r,who){const [c,t]=RST[r.status]||['',''];
  return `<div class="repbox"><div class="row" style="justify-content:space-between"><b>${ui('flag')} অভিযোগ: ${RSN[r.reason]||esc(r.reason)}</b><span class="b ${c}">${t}</span></div>
  <div>${esc(r.details)}</div>
  ${r.seller_reply?`<div class="mute"><b>বিক্রেতার উত্তর:</b> ${esc(r.seller_reply)}</div>`:''}
  ${r.status!=='open'?`<div class="mute"><b>অ্যাডমিনের সিদ্ধান্ত:</b> ${r.refunded?'টাকা ফেরত দেওয়া হয়েছে। ':''}${esc(r.admin_note||'')}</div>`:''}
  ${who==='seller'&&r.status==='open'&&!r.seller_reply?`<div class="row" style="margin-top:6px"><input id="rr_${r.id}" placeholder="আপনার দিক থেকে কী হয়েছিল লিখুন" style="flex:1;min-width:200px"><button class="btn" onclick="replyRep('${r.id}')">উত্তর দিন</button></div>`:''}</div>`}
function reportM(oid){const o=(S.ordCache||[]).find(x=>x.id===oid);
  modal(`<h2>সমস্যা জানান</h2><p class="mute">অর্ডার #${o?bn(o.order_no):''}${o&&o.sellers?' · '+esc(o.sellers.shop_name):''}। বিক্রেতা আর অ্যাডমিন দুজনেই দেখবেন। অভিযোগ সঠিক হলে অ্যাডমিন টাকা ফেরত দিতে পারেন।</p>
  <label>কী হয়েছে</label><select id="rpr">${Object.entries(RSN).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>বিস্তারিত লিখুন</label><textarea id="rpd" rows="4" maxlength="1000" placeholder="যেমন: ভাত ঠান্ডা আর তরকারিতে গন্ধ ছিল"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn" onclick="sendReport('${oid}')">অভিযোগ জমা দিন</button><button class="btn alt" onclick="closeM()">বাদ দিন</button></div>`)}
async function sendReport(oid){const d=$('#rpd').value.trim();if(d.length<5)return toast('কী সমস্যা হয়েছে একটু লিখে জানান');
  const {error}=await sb.rpc('file_report',{p_order:oid,p_reason:$('#rpr').value,p_details:d});
  if(error)return toast(/file_report|function/i.test(error.message)?'অভিযোগ চালু হতে migration-6.sql চালাতে হবে':error.message);
  closeM();toast('অভিযোগ জমা হয়েছে, অ্যাডমিন দেখবেন');render()}
async function replyRep(id){const v=($('#rr_'+id)||{}).value||'';if(v.trim().length<2)return toast('উত্তর লিখুন');
  const {error}=await sb.rpc('reply_report',{p_report:id,p_reply:v.trim()});if(error)return toast(error.message);toast('উত্তর পাঠানো হয়েছে');render()}
async function adReports(){
  let q=sb.from('reports').select('*').order('created_at',{ascending:false}).limit(100);
  const f=AD.rf||'open';if(f!=='all')q=q.eq('status',f);
  const {data,error}=await q;
  if(error)return `<div class="empty">${/reports/.test(error.message)?'অভিযোগ চালু হতে migration-6.sql চালাতে হবে।':esc(error.message)}</div>`;
  const oids=[...new Set(data.map(r=>r.order_id))];
  const om=Object.fromEntries((((oids.length?await sb.from('orders').select('id,order_no,total,payment_status,status,buyer_name,buyer_phone,sellers(shop_name)').in('id',oids):{data:[]}).data)||[]).map(o=>[o.id,o]));
  return `<div class="chips">${[['open','খোলা'],['resolved','সমাধান হয়েছে'],['rejected','গ্রহণ হয়নি'],['all','সব']].map(([k,v])=>`<button class="chip ${f===k?'on':''}" onclick="AD.rf='${k}';render()">${v}</button>`).join('')}</div>`+
  (data.length?data.map(r=>{const o=om[r.order_id]||{};const can=['held','released','cod_collected'].includes(o.payment_status);return `<div class="ord">
    <div class="row" style="justify-content:space-between"><b>অর্ডার #${bn(o.order_no||0)} · ${esc(o.buyer_name||'ক্রেতা')} → ${esc(o.sellers&&o.sellers.shop_name||'দোকান')}</b><span class="mute">${new Date(r.created_at).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'short'})}</span></div>
    <div class="mute">মোট ${tk(o.total)} · ${PAY[o.payment_status]||''} · ${ST[o.status]||''}${o.buyer_phone?' · '+esc(o.buyer_phone):''}</div>
    ${repBox(r,'admin')}
    ${r.status==='open'?`<div class="row" style="margin-top:8px">${can?`<button class="btn" onclick="adRep('${r.id}','resolved',true)">সমাধান + টাকা ফেরত</button>`:''}<button class="btn alt" onclick="adRep('${r.id}','resolved',false)">সমাধান (ফেরত ছাড়া)</button><button class="btn red" onclick="adRep('${r.id}','rejected',false)">গ্রহণ করা হয়নি</button></div>`:''}</div>`}).join(''):'<div class="empty">এই তালিকায় কোনো অভিযোগ নেই।</div>');
}
function adRep(id,st,refund){
  modal(`<h2>${refund?'টাকা ফেরত দিয়ে সমাধান':st==='resolved'?'সমাধান হয়েছে':'অভিযোগ গ্রহণ করা হয়নি'}</h2><p class="mute">ক্রেতা আর বিক্রেতা দুজনেই নোটিফিকেশনে এই নোট দেখবেন।${refund?' অনলাইনে দেওয়া টাকা ক্রেতাকে ফেরত যাবে।':''}</p>
  <label>নোট (ঐচ্ছিক)</label><textarea id="adn" rows="3" maxlength="1000"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn ${st==='rejected'?'red':''}" onclick="adRepGo('${id}','${st}',${!!refund})">নিশ্চিত করুন</button><button class="btn alt" onclick="closeM()">বাদ দিন</button></div>`)}
async function adRepGo(id,st,refund){const {error}=await sb.rpc('admin_resolve_report',{p_report:id,p_status:st,p_note:$('#adn').value,p_refund:refund});
  if(error)return toast(error.message);closeM();toast('সিদ্ধান্ত জানানো হয়েছে');render()}

/* ===== আবার অর্ডার: আগের অর্ডারের পণ্যগুলো কার্টে ===== */
function reorder(oid){const o=(S.ordCache||[]).find(x=>x.id===oid);if(!o)return;
  const its=o.order_items.map(i=>({p:S.prods.find(x=>x.id===i.product_id&&x.seller_id===o.seller_id),q:i.quantity})).filter(x=>x.p);
  if(!its.length)return toast('এই অর্ডারের পণ্যগুলো এখন আর পাওয়া যাচ্ছে না');
  const go2=()=>{S.cart={seller:o.seller_id,items:{}};its.forEach(x=>S.cart.items[x.p.id]={p:x.p,qty:Math.min(50,x.q)});saveCart();hdr();
    const miss=o.order_items.length-its.length;toast(miss?`কার্টে দেওয়া হয়েছে, ${bn(miss)}টা পণ্য এখন নেই`:'আগের অর্ডার কার্টে দেওয়া হয়েছে');cartM()};
  if(Object.keys(S.cart.items).length&&S.cart.seller!==o.seller_id)return askM('কার্ট বদলাবেন?','কার্টে অন্য দোকানের পণ্য আছে। সেগুলো সরিয়ে আগের অর্ডারটা কার্টে দেবেন?','হ্যাঁ, বদলান',go2);
  if(Object.keys(S.cart.items).length)return askM('কার্ট বদলাবেন?','কার্টে এখন যা আছে সেটা সরিয়ে আগের অর্ডারের পণ্যগুলো দেবেন?','হ্যাঁ, বদলান',go2);
  go2()}

/* ===== প্রিয় তালিকা (♥): দোকান আর পণ্য ===== */
async function loadFavs(){S.fav={s:new Set(),p:new Set()};if(!S.user)return;
  const {data}=await sb.from('favorites').select('seller_id,product_id').eq('user_id',S.user.id);
  (data||[]).forEach(f=>f.seller_id?S.fav.s.add(f.seller_id):S.fav.p.add(f.product_id))}
function favBtn(kind,id){const on=S.fav&&S.fav[kind].has(id);
  return `<button class="favb ${on?'on':''}" onclick="event.stopPropagation();togFav('${kind}','${id}',this)" aria-pressed="${on}" aria-label="${on?'প্রিয় তালিকা থেকে সরান':'প্রিয় তালিকায় রাখুন'}" title="${on?'প্রিয় তালিকা থেকে সরান':'প্রিয় তালিকায় রাখুন'}">${ui('heart')}</button>`}
async function togFav(kind,id,b){
  if(!S.user)return authM();
  if(!S.fav)S.fav={s:new Set(),p:new Set()};
  const on=S.fav[kind].has(id),col=kind==='s'?'seller_id':'product_id';
  const r=on?await sb.from('favorites').delete().eq('user_id',S.user.id).eq(col,id):await sb.from('favorites').insert({user_id:S.user.id,[col]:id});
  if(r.error)return toast(/favorites/.test(r.error.message)?'প্রিয় তালিকা চালু হতে migration-6.sql চালাতে হবে':r.error.message);
  on?S.fav[kind].delete(id):S.fav[kind].add(id);
  document.querySelectorAll(`.favb[onclick*="'${id}'"]`).forEach(e=>{e.classList.toggle('on',!on);e.setAttribute('aria-pressed',!on)});
  toast(on?'প্রিয় তালিকা থেকে সরানো হয়েছে':'প্রিয় তালিকায় রাখা হয়েছে');
  if(S.page==='profile'&&PF.tab==='fav')render()}
async function pfMeal(){
  const {data,error}=await sb.from('tiffin_subscriptions').select('*,tiffin_plans(title,meal,delivery_time),sellers(shop_name)').eq('buyer_id',S.user.id).order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;S.subs=data;
  return data.length?data.map(x=>subCard(x)+payInfo(x,'buyer')).join('')+`<div class="row"><button class="btn alt" onclick="go('tiffin')">${ui('tiffin')} সব মিল সার্ভিস প্ল্যান দেখুন</button></div>`
    :`<div class="empty">এখনো কোনো মিল সার্ভিস নেননি।<br><br><button class="btn" onclick="go('tiffin')">মিল সার্ভিস দেখুন</button></div>`}
async function pfRep(){
  const {data,error}=await sb.from('reports').select('*').eq('reporter_id',S.user.id).order('created_at',{ascending:false});
  if(error)return `<div class="empty">${/reports/.test(error.message)?'অভিযোগ চালু হতে migration-6.sql চালাতে হবে।':esc(error.message)}</div>`;
  const om=Object.fromEntries((S.ordCache||[]).map(o=>[o.id,o]));
  return `<p class="mute">অর্ডারে সমস্যা হলে "অর্ডার" ট্যাব থেকে অর্ডারের নিচে "সমস্যা জানান" চাপুন (অর্ডারের ১৪ দিনের মধ্যে)।</p>`+(data.length?data.map(r=>`<div class="ord"><div class="mute">অর্ডার ${om[r.order_id]?'#'+bn(om[r.order_id].order_no)+' · '+esc((om[r.order_id].sellers||{}).shop_name||''):''} · ${dtS(r.created_at)}</div>${repBox(r,'buyer')}</div>`).join(''):'<div class="empty">কোনো অভিযোগ নেই।</div>')}
async function pfPay(){
  const [o,t]=await Promise.all([sb.from('orders').select('id,order_no,total,payment_method,payment_status,payer_number,trx_id,created_at,sellers(shop_name)').eq('buyer_id',S.user.id).order('created_at',{ascending:false}),
    sb.from('tiffin_subscriptions').select('id,total,payment_method,payment_status,payer_number,trx_id,created_at,sellers(shop_name)').eq('buyer_id',S.user.id).order('created_at',{ascending:false})]);
  if(o.error)return `<div class="empty">${esc(o.error.message)}</div>`;
  const rows=[...(o.data||[]).map(x=>({...x,k:'অর্ডার #'+bn(x.order_no)})),...((t.data)||[]).map(x=>({...x,k:'মিল সার্ভিস'}))].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  const paid=rows.filter(x=>['paid','released','cod_collected'].includes(x.payment_status)).reduce((a,x)=>a+ +x.total,0);
  return `<div class="pgrid" style="margin-bottom:12px">${statBox('lock',tk(paid),'মোট পরিশোধ (যাচাই হওয়া)')}${statBox('clock',bn(rows.filter(x=>x.payment_status==='trx_pending').length),'যাচাই বাকি')}${statBox('redo',bn(rows.filter(x=>x.payment_status==='refund_pending').length),'টাকা ফেরত বাকি')}</div>
  ${rows.length?`<div class="ptable"><table><thead><tr><th>তারিখ</th><th>কীসের</th><th>দোকান</th><th>টাকা</th><th>মাধ্যম</th><th>TrxID</th><th>অবস্থা</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${new Date(x.created_at).toLocaleDateString('bn-BD',{day:'numeric',month:'short'})}</td><td>${x.k}</td><td>${esc((x.sellers||{}).shop_name||'')}</td><td>৳${bn(x.total)}</td><td>${PM[x.payment_method]||esc(x.payment_method||'')}${x.payer_number?'<br><span class="mute">'+esc(x.payer_number)+'</span>':''}</td><td class="mono">${esc(x.trx_id||'—')}</td><td>${PAY[x.payment_status]||''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">এখনো কোনো পেমেন্ট নেই।</div>'}`}
function pfFav(){const f=S.fav||{s:new Set(),p:new Set()};
  const sl=S.sellers.filter(x=>f.s.has(x.id)),pl=S.prods.filter(x=>f.p.has(x.id));
  if(!sl.length&&!pl.length)return `<div class="empty">এখনো কিছু প্রিয় তালিকায় রাখেননি।<br>দোকান বা পণ্যের কার্ডে ${ui('heart')} চাপলে এখানে জমা থাকবে।<br><br><button class="btn" onclick="go('home')">কেনাকাটা করুন</button></div>`;
  return `${sl.length?`<h3 class="psec">${ui('store')} প্রিয় দোকান (${bn(sl.length)})</h3><div class="grid">${sl.map(kitchenCard).join('')}</div>`:''}
  ${pl.length?`<h3 class="psec">${ui('heart')} প্রিয় পণ্য (${bn(pl.length)})</h3><div class="grid">${pl.map(prodCard).join('')}</div>`:''}`}
function prodCard(p){const c=S.cats.find(x=>x.id===p.category_id)||{};const sname=(S.sellers.find(x=>x.id===p.seller_id)||{}).shop_name||'';
  return `<article class="card"><div class="cv">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.title)}">`:icon(c)}${favBtn('p',p.id)}</div><div class="cb">
    <h3>${esc(p.title)}</h3><div class="mute">${esc(sname)}</div>
    <div>${(p.allergens||[]).map(a=>`<span class="b al">${ALG[a]||esc(a)}</span>`).join('')}${p.region_heritage?`<span class="b">${ui('map')} ${esc(p.region_heritage)}</span>`:''}</div>
    <div class="price">৳${bn(p.price)} / ${unitLbl(p.unit)}${soldToday(p)?' <span class="b al">আজ শেষ</span>':''}${stockTag(p)} ${pRate(p.id)}</div>
    <div class="row" style="margin-top:auto"><button class="btn alt" onclick="productDetailsM('${p.id}')">বিস্তারিত</button><button class="btn" onclick="add('${p.id}')">কার্টে দিন</button></div></div></article>`}

/* ===== bKash/Nagad পেমেন্টের তথ্য: ক্রেতা, বিক্রেতা, অ্যাডমিন সবাই দেখেন ===== */
function payInfo(o,who){
  if(o.payment_method==='cod')return `<div class="payinfo ${o.payment_status}"><div><b>${ui('home')} ক্যাশ অন ডেলিভারি</b> · ৳${bn(o.total)}${+o.discount?` <span class="mute">(কুপন ${esc(o.coupon_code||'')}: ৳${bn(o.discount)} ছাড়)</span>`:''}</div><div class="mute">${o.payment_status==='cod_collected'?'টাকা দেওয়া হয়েছে':who==='buyer'?'ডেলিভারির সময় নগদ টাকা দেবেন':'ডেলিভারির সময় ক্রেতার কাছ থেকে নগদ নেবেন'}</div></div>`;
  if(!o.trx_id)return '';
  return `<div class="payinfo ${o.payment_status}"><div><b>${PM[o.payment_method]||esc(o.payment_method)}</b> · ৳${bn(o.total)}</div>
  <div>পাঠানো নম্বর: <b>${esc(o.payer_number||'')}</b></div><div>TrxID: <b class="mono">${esc(o.trx_id)}</b></div>
  ${o.payment_note?`<div class="mute">বিক্রেতার কথা: ${esc(o.payment_note)}</div>`:''}
  ${+o.discount?`<div class="mute">কুপন ${esc(o.coupon_code||'')}: ৳${bn(o.discount)} ছাড়</div>`:''}
  ${o.platform_held?`<div class="mute">${ui('lock')} টাকা পণ্যবাড়ির অ্যাকাউন্টে${who==='seller'&&o.payment_status==='trx_pending'?', অ্যাডমিন যাচাই করবেন':''}</div>`:''}
  ${who==='buyer'&&o.payment_status==='trx_pending'?`<div class="mute">${o.platform_held?'পণ্যবাড়ি':'বিক্রেতা'} TrxID মিলিয়ে অর্ডার কনফার্ম করবে${o.platform_held?'':'ন'}।</div>`:''}
  ${who==='buyer'&&o.payment_status==='refund_pending'?`<div class="mute">বিক্রেতা আপনার ${esc(o.payer_number||'')} নম্বরে টাকা ফেরত দেবেন।</div>`:''}</div>`}
function codM(kind,id,amt){askM('নগদ টাকা পেয়েছেন?',`ক্রেতার কাছ থেকে ৳${bn(amt)} হাতে পাওয়ার পরেই এটা চাপুন।`,'হ্যাঁ, পেয়েছি',async()=>{const {error}=await sb.rpc('mark_cod_collected',{p_kind:kind,p_id:id});if(error)return toast(error.message);toast('হিসাবে উঠে গেছে');render()})}
function verifyM(kind,id,ok){
  if(ok)return askM('পেমেন্ট মিলেছে?','নিজের bKash/Nagad অ্যাপে দেখে নিশ্চিত হোন যে এই TrxID-তে সঠিক টাকা এসেছে।'+(kind==='order'?' কনফার্ম করলে অর্ডার "গৃহীত" হবে।':''),'হ্যাঁ, পেমেন্ট মিলেছে',()=>doVerify(kind,id,true,''));
  modal(`<h2>TrxID মেলেনি</h2><p class="mute">${kind==='order'?'অর্ডারটি বাতিল হবে':'সাবস্ক্রিপশনটি বাতিল হবে'}, ক্রেতা নোটিফিকেশনে কারণ দেখবেন।</p>
  <label>কারণ (ঐচ্ছিক)</label><input id="vfn" placeholder="যেমন: এই TrxID-তে কোনো টাকা আসেনি / টাকা কম এসেছে">
  <div class="row" style="margin-top:12px"><button class="btn red" onclick="doVerify('${kind}','${id}',false,$('#vfn').value)">বাতিল করুন</button><button class="btn alt" onclick="closeM()">ফিরে যান</button></div>`)}
async function doVerify(kind,id,ok,note){
  const {error}=await sb.rpc(kind==='order'?'verify_order_payment':'verify_sub_payment',kind==='order'?{p_order:id,p_ok:ok,p_note:note||null}:{p_sub:id,p_ok:ok,p_note:note||null});
  if(error)return toast(error.message);closeM();toast(ok?'পেমেন্ট মিলেছে, কনফার্ম করা হয়েছে':'বাতিল করা হয়েছে, ক্রেতাকে জানানো হয়েছে');render()}
function refundM(kind,id,num,amt){askM('টাকা ফেরত দিয়েছেন?',`${esc(num)} নম্বরে ${amt?'৳'+bn(amt)+' ':''}ফেরত পাঠানোর পরেই এটা চাপুন। ক্রেতাকে জানানো হবে।`,'হ্যাঁ, ফেরত দিয়েছি',async()=>{
  const {error}=await sb.rpc('mark_refunded',{p_kind:kind,p_id:id});if(error)return toast(error.message);toast('ক্রেতাকে জানানো হয়েছে');render()})}
async function setSt(id,st){
  const {error}=await sb.rpc('set_order_status',{p_order_id:id,p_status:st});
  if(error)return toast(error.message);
  toast(st==='completed'?'কনফার্ম হয়েছে, বিক্রেতা টাকা পাবেন':'অর্ডার বাতিল হয়েছে');render();
}
function revM(oid,sid){
  const o=(S.ordCache||[]).find(x=>x.id===oid)||{},its=(o.order_items||[]).filter(i=>i.product_id);
  modal(`<h2>রিভিউ দিন</h2><label>দোকানের রেটিং</label><select id="rt">${[5,4,3,2,1].map(n=>`<option value="${n}">${'⭐'.repeat(n)}</option>`).join('')}</select>
  <label>মন্তব্য</label><textarea id="cm" rows="3"></textarea>
  ${M9()&&its.length?`<h3 class="ckt" style="margin-top:16px">প্রতিটি পণ্যের রেটিং</h3>${its.map(i=>`<div class="prvrow"><span>${esc(i.title)}</span><select class="prv" data-pid="${i.product_id}">${[5,4,3,2,1].map(n=>`<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select><input class="prvc" data-pid="${i.product_id}" placeholder="এই পণ্য নিয়ে এক লাইন (ঐচ্ছিক)"></div>`).join('')}`:''}
  <div class="row" style="margin-top:12px"><button class="btn" onclick="rev('${oid}','${sid}')">জমা দিন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);
}
async function rev(oid,sid){
  const {error}=await sb.from('reviews').insert({order_id:oid,buyer_id:S.user.id,seller_id:sid,rating:+$('#rt').value,comment:$('#cm').value||null});
  if(error)return toast(error.message);
  const nm=(S.me&&S.me.full_name)||null,pr=[...document.querySelectorAll('.prv')].map(e=>({order_id:oid,product_id:e.dataset.pid,buyer_id:S.user.id,reviewer_name:nm,rating:+e.value,comment:(document.querySelector(`.prvc[data-pid="${e.dataset.pid}"]`)||{}).value||null}));
  if(pr.length){const r=await sb.from('product_reviews').insert(pr);if(r.error)toast(r.error.message)}
  closeM();toast('ধন্যবাদ!');await load();go('orders');
}



function taste(){const m=S.me&&S.me.taste;if(m&&Object.keys(m).length)return m;try{return JSON.parse(localStorage.getItem('pb_taste'))||{}}catch(e){return {}}}
function tasteText(){const t=taste();return Object.entries(t).map(([k,v])=>k+': '+v).join(', ')}
function tasteM(){const t=taste();modal(`<h2>আমার স্বাদ কার্ড</h2><p class="mute">খাবার অর্ডারের নোটে যুক্ত হবে।</p>${['ঝাল','তেল','লবণ'].map(k=>`<label>${k}</label><select data-t="${k}">${['কম','মাঝারি','বেশি'].map(v=>`<option ${(t[k]||'মাঝারি')===v?'selected':''}>${v}</option>`).join('')}</select>`).join('')}<p><button class="btn" onclick="saveTaste()">সেভ করুন</button></p>`)}
/* স্বাদ কার্ড: লগইন থাকলে অ্যাকাউন্টে সেভ হয় (যেকোনো ডিভাইসে পাবেন), না থাকলে এই ফোনে */
async function saveTaste(){const t={};document.querySelectorAll('[data-t]').forEach(e=>t[e.dataset.t]=e.value);
  lsSet('pb_taste',t);closeM();
  if(S.user){const {error}=await sb.from('profiles').update({taste:t}).eq('id',S.user.id);if(!error){S.me={...(S.me||{}),taste:t};return toast('স্বাদ কার্ড অ্যাকাউন্টে সেভ হয়েছে')}}
  toast('স্বাদ কার্ড এই ডিভাইসে সেভ হয়েছে')}
/* এই ৭ দিনের ক্যালেন্ডার: সাধারণ অর্ডার + মিল সার্ভিস সাবস্ক্রিপশন একসাথে */
async function tiffinM(){
  if(!S.user)return authM();
  const [o,t]=await Promise.all([sb.from('orders').select('delivery_slot,sellers(shop_name)').eq('buyer_id',S.user.id).not('status','in','(cancelled,completed)'),
    sb.from('tiffin_subscriptions').select('*,tiffin_plans(title,delivery_time),sellers(shop_name)').eq('buyer_id',S.user.id).eq('status','active')]);
  if(o.error)return toast(o.error.message);
  const subs=t.data||[],days=[...Array(7)].map((_,i)=>new Date(Date.now()+i*864e5));
  modal('<h2>এই ৭ দিনের খাবার</h2>'+days.map(d=>{const k=ymd(d);
    const a=o.data.filter(x=>x.delivery_slot&&ymd(x.delivery_slot)===k).map(x=>esc(x.sellers&&x.sellers.shop_name));
    const b=subs.filter(s=>subDates(s,k,1).some(x=>x.date===k&&!x.skip)).map(s=>`${ui('clock')} ${tm12((s.tiffin_plans||{}).delivery_time)} ${esc((s.tiffin_plans||{}).title||'মিল সার্ভিস')}`);
    return `<div class="ln"><b>${d.toLocaleDateString('bn-BD',{weekday:'long',day:'numeric'})}</b><span style="text-align:right">${[...b,...a].join('<br>')||'<span class="mute">খালি</span>'}</span></div>`}).join('')+
    `<div class="row" style="margin-top:12px"><button class="btn" onclick="closeM();go('tiffin')">মিল সার্ভিস ম্যানেজ করুন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);
}
function potList(){
  const l=(S.pots||[]).filter(p=>p.portions_left>0&&new Date(p.order_before)>new Date()&&S.sellers.some(s=>s.id===p.seller_id)&&(!S.dist||p.seller_id in S.dist)).sort((a,b)=>new Date(a.order_before)-new Date(b.order_before));
  if(!l.length)return ''; /* আজ কেউ হাঁড়ি না দিলে পুরো অংশটাই লুকানো থাকে */
  const mine=S.isSeller&&!(S.pots||[]).some(p=>p.seller_id===S.user.id&&new Date(p.order_before)>new Date());
  return `<section class="feed"><div class="feed-h"><h2>আজ ক্যাম্পাসের পাশে রান্না হচ্ছে</h2>${l.length?'<span class="live">লাইভ</span>':''}</div>
  <div class="feed-row">${l.map(p=>{const s=S.sellers.find(x=>x.id===p.seller_id)||{},own=S.user&&S.user.id===p.seller_id,low=p.portions_left<=3;
    return `<article class="story"><div class="story-img">${foodImg(p.seller_id)||icon({slug:'rice'})}<div class="story-who"><div class="ring"><div>${avatar(s)}</div></div></div></div>
    <div class="story-b"><div class="mute" style="font-size:.82rem">${esc(s.cook_name||s.shop_name||'')}${S.dist&&S.dist[p.seller_id]!=null?' · '+bn(S.dist[p.seller_id].toFixed(1))+' কিমি':''}</div>
    <h3>${esc(p.title)}</h3>
    <div class="row" style="justify-content:space-between"><span class="price">৳${bn(p.price)}/প্লেট</span><span class="mute" style="font-size:.85rem;${low?'color:#b3261e;font-weight:700':''}">${low?'শেষ হওয়ার পথে! ':''}${bn(p.portions_left)} প্লেট বাকি</span></div>
    <div class="bar"><i style="width:${Math.min(100,p.portions_left*10)}%"></i></div>
    <div class="mute" style="font-size:.85rem">${ui('clock')} অর্ডার বন্ধ হবে <span class="cd" data-cd="${esc(p.order_before)}">${cdText(p.order_before)}</span></div>
    <div class="row" style="margin-top:auto">${own?'<span class="b wait">আপনার হাঁড়ি</span>':`<button class="btn gold" style="flex:1" onclick="potOrderM('${p.seller_id}')">প্লেট নিন</button>`}<button class="btn alt" onclick="openShop('${p.seller_id}')" aria-label="কিচেন দেখুন">${ui('store')}</button></div></div></article>`}).join('')}
  ${l.length?'':`<div class="story-empty">${ui('clock')} এখনো কেউ আজকের হাঁড়ি দেয়নি।${mine?'<br><br><button class="btn gold" onclick="potM()">আপনার আজকের হাঁড়ি দিন</button>':'<br>রাঁধুনিরা রান্না শুরু করলেই এখানে দেখাবে।'}</div>`}
  ${mine&&l.length?`<div class="story-empty" style="flex:0 0 200px;display:grid;place-items:center"><button class="btn gold" onclick="potM()">+ আপনার হাঁড়ি দিন</button></div>`:''}</div></section>`;
}
function potOrderM(sid){
  if(!S.user)return authM();
  const p=(S.pots||[]).find(x=>x.seller_id===sid),s=S.sellers.find(x=>x.id===sid)||{};if(!p)return;
  const fee=+s.delivery_fee||0,tot=()=>{const q=Math.max(1,Math.min(p.portions_left,+($('#pq')||{}).value||1));$('#ptot').textContent='৳'+bn(p.price*q+fee);payBox(p.price*q+fee)};
  window._potTot=tot;
  modal(`<h2>${esc(p.title)}</h2><p class="mute">${esc(s.shop_name||'')} · ${bn(p.portions_left)} প্লেট বাকি · ৳${bn(p.price)}/প্লেট + ডেলিভারি ৳${bn(fee)}</p>
  <label>কয় প্লেট</label><input id="pq" type="number" min="1" max="${p.portions_left}" value="1" oninput="_potTot()">
  ${addrFields(sid,p.price+fee)}<label>নোট (ঐচ্ছিক)</label><input id="nt">
  <div class="row" style="margin-top:12px;justify-content:space-between"><b>মোট <span id="ptot"></span></b><span class="row"><button class="btn gold" onclick="potOrder('${sid}')">অর্ডার করুন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></span></div>`);
  fillAddr();tot();
}
async function potOrder(sid){
  const f=addrVals();if(!f)return;
  const {error}=await sb.rpc('order_pot',{p_seller_id:sid,p_qty:+$('#pq').value,p_payment_method:f.pm,p_address:f.ad,p_buyer_phone:f.ph,p_notes:[$('#nt').value,tasteText()].filter(Boolean).join(' | ')||null,p_payer_number:f.pn,p_trx_id:f.tx});
  if(error)return toast(payErr(error.message));
  await saveAddr(f);closeM();toast('হাঁড়ির অর্ডার হয়েছে! বিক্রেতা TrxID মিলিয়ে কনফার্ম করবেন');await load();go('orders');
}
function potM(){const p=(S.pots||[]).find(x=>S.user&&x.seller_id===S.user.id);
  modal(`<h2>আজকের হাঁড়ি</h2>${p?`<p class="mute">এখন চলছে: ${esc(p.title)} · ${bn(p.portions_left)} প্লেট বাকি</p>`:''}<label>কী রাঁধছেন</label><input id="hn" value="${esc(p?p.title:'')}"><label>প্লেট বাকি</label><input id="hq" type="number" min="0" value="${p?p.portions_left:''}"><label>প্রতি প্লেট দাম</label><input id="hp" type="number" min="0" value="${p?p.price:''}"><label>কখন পর্যন্ত অর্ডার</label><input id="ht" type="datetime-local"><div class="row" style="margin-top:12px"><button class="btn" onclick="savePot()">প্রকাশ করুন</button>${p?'<button class="btn red" onclick="delPot()">হাঁড়ি সরিয়ে দিন</button>':''}</div>`)}
async function delPot(){const {error}=await sb.from('daily_pots').delete().eq('seller_id',S.user.id);if(error)return toast(error.message);closeM();toast('হাঁড়ি সরানো হয়েছে');load()}
async function savePot(){const v=id=>$('#'+id).value;if(!v('hn')||!v('hq')||!v('ht'))return toast('সব ঘর পূরণ করুন');
  const {error}=await sb.from('daily_pots').upsert({seller_id:S.user.id,title:v('hn'),portions_left:+v('hq'),price:+v('hp'),order_before:new Date(v('ht')).toISOString()});
  if(error)return toast(error.message);closeM();toast('প্রকাশ হয়েছে');load()}

/* ===== মিল সার্ভিস সাবস্ক্রিপশন ===== */
const DAYS=['শনি','রবি','সোম','মঙ্গল','বুধ','বৃহস্পতি','শুক্র']; // 0=শনি ... 6=শুক্র (ডাটাবেসের bd_dow-এর মতো)
const MEAL={breakfast:'সকালের নাস্তা',lunch:'দুপুরের খাবার',dinner:'রাতের খাবার'};
const TST={active:'চলছে',paused:'বিরতিতে',cancelled:'বাতিল',completed:'সম্পন্ন'};
const ymd=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const pday=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const bdDow=d=>(d.getDay()+1)%7;
const tm12=t=>{const [h,m]=String(t||'13:00').split(':').map(Number);return new Date(2000,0,1,h,m).toLocaleTimeString('bn-BD',{hour:'numeric',minute:'2-digit'})};
const dayNames=a=>(a||[]).slice().sort((x,y)=>x-y).map(d=>DAYS[d]).join(', ');
/* একটা সাবস্ক্রিপশনের সামনের ডেলিভারির দিনগুলো */
function subDates(s,from,n){
  const out=[];let d=pday(from>s.start_date?from:s.start_date);const end=pday(s.end_date);
  while(d<=end&&out.length<n){if(s.days.includes(bdDow(d)))out.push({date:ymd(d),skip:(s.skip_dates||[]).includes(ymd(d))});d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)}
  return out;
}
function popPlanId(){const l=(S.plans||[]).filter(p=>S.sellers.some(s=>s.id===p.seller_id));if(l.length<2)return null;const sc=p=>{const s=S.sellers.find(x=>x.id===p.seller_id)||{};return (+s.review_count||0)*(+s.avg_rating||0)};const b=l.slice().sort((a,b)=>sc(b)-sc(a))[0];return sc(b)>0?b.id:null}
function planCard(p){
  const s=S.sellers.find(x=>x.id===p.seller_id)||{},own=S.user&&S.user.id===p.seller_id,wk=p.price_per_meal*p.days.length,pop=popPlanId()===p.id;
  const feats=[`${MEAL[p.meal]||esc(p.meal)}, ${tm12(p.delivery_time)}-এ`,`সপ্তাহে ${bn(p.days.length)} দিন: ${dayNames(p.days)}`,`যেদিন লাগবে না, আগের দিন বাদ দিন`,`কমপক্ষে ${p.min_weeks>=4?bn(p.min_weeks/4)+' মাস':bn(p.min_weeks)+' সপ্তাহ'}`].concat((p.diet_tags||[]).map(d=>DIET[d]||esc(d)));
  return `<article class="card plancard${pop?' pop':''}">${pop?'<span class="popb">★ সবচেয়ে জনপ্রিয়</span>':''}<div class="cb">
    <div class="plhd"><span class="plic">${icon({slug:'tiffin'})}</span><div><h3>${esc(p.title)}</h3><div class="mute">${esc(s.shop_name||'')}${S.dist&&S.dist[p.seller_id]!=null?' · '+bn(S.dist[p.seller_id].toFixed(1))+' কিমি':''}</div></div></div>
    <div class="plprice"><b>৳${bn(wk*4)}</b><span>/ মাস</span></div><div class="mute" style="margin-top:-4px">৳${bn(p.price_per_meal)} প্রতি বেলা</div>
    ${M9()&&Array.isArray(p.packages)?`<div class="plpk">${['day','week','month'].filter(k=>p.packages.includes(k)).map(k=>`<span>${PKG[k][0]} <b>৳${bn(k==='day'?p.price_per_meal:k==='week'?wk:wk*4)}</b></span>`).join('')}</div>`:''}
    ${p.menu?`<p class="plmenu">${esc(p.menu.slice(0,110))}${p.menu.length>110?'…':''}</p>`:''}
    <ul class="plfeat">${feats.map(f=>`<li>${ui('check')} ${f}</li>`).join('')}</ul>
    ${own?'<span class="b wait">এটা আপনার প্ল্যান</span>':`<button class="btn ${pop?'gold':''} plgo" onclick="subscribeM('${p.id}')">মাসিক সাবস্ক্রিপশন নিন</button>`}
  </div></article>`;
}
function planList(limit){
  let l=(S.plans||[]).filter(p=>S.sellers.some(s=>s.id===p.seller_id)&&(!S.dist||p.seller_id in S.dist));
  if(S.dist)l.sort((a,b)=>S.dist[a.seller_id]-S.dist[b.seller_id]);
  return limit?l.slice(0,limit):l;
}
function homeTiffin(){
  const l=planList(4);if(!l.length)return '';
  return `<div class="row" style="justify-content:space-between;margin-top:26px"><h2 class="sec" style="margin:0">${icon({slug:'tiffin'})} মিল সার্ভিস সাবস্ক্রিপশন</h2><button class="chip" onclick="go('tiffin')">সব দেখুন →</button></div>
  <p class="mute" style="margin:4px 0 12px">প্রতিদিন রান্নার ঝামেলা নেই। পছন্দের ঘরোয়া দোকানের খাবার ভালো লাগলে সেখান থেকে মাসিক মিল সার্ভিস নিন।</p><div class="grid">${l.map(planCard).join('')}</div>`;
}
async function tiffinPage(){
  let mine='';
  if(S.user){
    const {data,error}=await sb.from('tiffin_subscriptions').select('*,tiffin_plans(title,meal,delivery_time),sellers(shop_name)').eq('buyer_id',S.user.id).order('created_at',{ascending:false});
    if(!error&&data.length){S.subs=data;mine=`<h2 class="sec">আমার মিল সার্ভিস</h2>${data.map(subCard).join('')}`}
  }
  const l=planList();
  return `<section class="hero hx" style="grid-template-columns:1fr"><div><h1>মিল সার্ভিস: ঘরের রান্না, প্রতি মাসে</h1>
    <p>যে দোকানের রান্না ভালো লাগে, সেখান থেকেই মাসিক মিল সার্ভিস নিন। হল, মেস বা হোস্টেলে প্রতিদিন খাবার আসবে। যেদিন লাগবে না, আগের দিন বাদ দিন। পেমেন্ট bKash বা Nagad-এ, দোকানি TrxID মিলিয়ে নেন।</p></div></section>
  ${mine}
  <h2 class="sec">${S.area?esc(S.area)+'-এর কাছের ':''}মিল সার্ভিস প্ল্যান (${bn(l.length)})</h2>
  ${l.length?`<div class="grid">${l.map(planCard).join('')}</div>`:`<div class="empty">এখনো কোনো দোকান মিল সার্ভিস চালু করেনি।${S.isSeller?'<br><br><button class="btn gold" onclick="SD.tab=\'tif\';go(\'seller\')">আপনার দোকানে মিল সার্ভিস চালু করুন</button>':'<br>দোকানগুলো চালু করলেই এখানে দেখাবে।'}</div>`}`;
}
function subCard(s){
  const p=s.tiffin_plans||{},today=ymd(new Date()),tom=ymd(new Date(Date.now()+864e5)),up=subDates(s,today,14),live=s.status==='active';
  return `<div class="ord"><div class="row" style="justify-content:space-between"><b>${esc(p.title||'মিল সার্ভিস')} · ${esc(s.sellers&&s.sellers.shop_name)}</b><span class="b ${live?'ok':'wait'}">${TST[s.status]}</span></div>
  <div class="mute">${MEAL[p.meal]||''} · ${tm12(p.delivery_time)} · ${dayNames(s.days)} · ${pday(s.start_date).toLocaleDateString('bn-BD',{day:'numeric',month:'short'})} থেকে ${pday(s.end_date).toLocaleDateString('bn-BD',{day:'numeric',month:'short'})}</div>
  <div>${bn(s.meals_count)} বেলা · মোট <b>৳${bn(s.total)}</b> · ${PAY[s.payment_status]||''}</div>
  ${up.length&&(live||s.status==='paused')?`<div class="mute" style="margin-top:8px">সামনের দিনগুলো${live?' (কাল থেকে যেকোনো দিন চাপ দিয়ে বাদ দিন বা আবার চালু করুন)':''}:</div>
  <div class="chips" style="margin:6px 0">${up.map(d=>{const can=live&&d.date>today;return `<button class="chip ${d.skip?'':'on'}" ${can?`onclick="skipDay('${s.id}','${d.date}')"`:'disabled'} title="${d.skip?'বাদ দেওয়া':'খাবার আসবে'}" style="${d.skip?'text-decoration:line-through;opacity:.6':''}">${d.date===today?'আজ':d.date===tom?'কাল':DAYS[bdDow(pday(d.date))]+' '+bn(pday(d.date).getDate())}</button>`}).join('')}</div>`:''}
  ${(()=>{const ds=dayStat(s,today),nt=Object.entries(s.day_notes||{}).filter(([d])=>d>=today).sort();return (live&&up.some(d=>d.date===today&&!d.skip)&&M10()?`<div class="dstat">${ui('tiffin')} আজকের খাবার: <span class="b ${DSTC[ds]}">${DST[ds]}</span></div>`:'')+(nt.length?`<div class="dnotes">${nt.map(([d,t])=>`<div>${ui('book')} <b>${d===tom?'কাল':pday(d).toLocaleDateString('bn-BD',{weekday:'short',day:'numeric',month:'short'})}:</b> ${esc(t)}</div>`).join('')}</div>`:'')})()}
  <div class="row" style="margin-top:6px">${live&&M10()?`<button class="btn alt" onclick="dayNoteM('${s.id}')">${ui('book')} দিনের নির্দেশনা</button>`:''}${live?`<button class="btn alt" onclick="subSt('${s.id}','paused')">বিরতি দিন</button>`:''}${s.status==='paused'?`<button class="btn" onclick="subSt('${s.id}','active')">আবার চালু করুন</button>`:''}${live||s.status==='paused'?`<button class="btn red" onclick="subSt('${s.id}','cancelled')">বাতিল করুন</button>`:''}</div></div>`;
}
function dayNoteM(id,pick){const s=(S.subs||[]).find(x=>x.id===id);if(!s)return;const today=ymd(new Date()),l=subDates(s,ymd(new Date(Date.now()+864e5)),30).filter(d=>!d.skip);
  if(!l.length)return toast('সামনে কোনো দিন বাকি নেই');const d0=pick||l[0].date,nt=s.day_notes||{};
  modal(`<h2>দিনের বিশেষ নির্দেশনা</h2><p class="mute">নির্দিষ্ট দিনের খাবারে কী বদলাতে চান লিখুন, যেমন "ঝাল কম", "ভাত কম, তরকারি বেশি", "আজ ডিম দেবেন না"। বিক্রেতা সাথে সাথে নোটিফিকেশন পাবেন। আজকের দিন বদলানো যায় না।</p>
  <label>কোন দিন</label><select id="dnd" onchange="$('#dnt').value=(((S.subs||[]).find(x=>x.id==='${id}')||{}).day_notes||{})[this.value]||''">${l.map(d=>`<option value="${d.date}" ${d.date===d0?'selected':''}>${pday(d.date).toLocaleDateString('bn-BD',{weekday:'long',day:'numeric',month:'long'})}${nt[d.date]?' ✎':''}</option>`).join('')}</select>
  <label>নির্দেশনা (২০০ অক্ষরের মধ্যে)</label><textarea id="dnt" rows="3" maxlength="200" placeholder="যেমন: ঝাল কম দেবেন">${esc(nt[d0]||'')}</textarea>
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="dayNoteSave('${id}')">সেভ করুন</button><button class="btn alt" onclick="$('#dnt').value='';dayNoteSave('${id}')">এই দিনের নির্দেশনা মুছুন</button></div>`,1)}
async function dayNoteSave(id){const {error}=await sb.rpc('set_sub_day_note',{p_sub_id:id,p_date:$('#dnd').value,p_note:$('#dnt').value});if(error)return toast(/set_sub_day_note/.test(error.message)?'migration-10.sql চালাতে হবে':error.message);closeM();toast('বিক্রেতাকে জানানো হয়েছে');render()}
async function skipDay(id,d){const {error}=await sb.rpc('toggle_tiffin_skip',{p_sub_id:id,p_date:d});if(error)return toast(error.message);toast('হালনাগাদ হয়েছে');render()}
function subSt(id,st){
  const go2=async()=>{const {error}=await sb.rpc('set_tiffin_status',{p_sub_id:id,p_status:st});if(error)return toast(error.message);closeM();toast({paused:'বিরতি দেওয়া হয়েছে',active:'আবার চালু হয়েছে',cancelled:'বাতিল হয়েছে',completed:'সম্পন্ন হয়েছে'}[st]);render()};
  if(st!=='cancelled'&&st!=='completed')return go2();
  window._subGo=go2;
  modal(`<h2>${st==='cancelled'?'সাবস্ক্রিপশন বাতিল করবেন?':'সাবস্ক্রিপশন সম্পন্ন করবেন?'}</h2><p class="mute">${st==='cancelled'?'বাতিল করলে আর খাবার আসবে না। এটা ফেরানো যাবে না।':'সম্পন্ন করলে সাবস্ক্রিপশনটি শেষ হিসেবে দেখাবে।'}</p>
  <div class="row" style="margin-top:12px"><button class="btn red" onclick="_subGo()">হ্যাঁ</button><button class="btn alt" onclick="closeM()">না</button></div>`);
}
function subscribeM(pid){
  if(!S.user)return authM();
  const p=(S.plans||[]).find(x=>x.id===pid);if(!p)return;
  const s=S.sellers.find(x=>x.id===p.seller_id)||{},tom=ymd(new Date(Date.now()+864e5));
  const WL={1:'১ সপ্তাহ',2:'২ সপ্তাহ',4:'১ মাস',8:'২ মাস',12:'৩ মাস'},wks=[1,2,4,8,12].filter(w=>w>=p.min_weeks),def=wks.includes(4)?4:wks[0];
  const pk=M9()&&Array.isArray(p.packages)&&p.packages.length?['day','week','month'].filter(k=>p.packages.includes(k)):null;window._pkg=pk?(pk.includes('month')?'month':pk[0]):null;
  modal(`<h2>${esc(p.title)}</h2><p class="mute">${esc(s.shop_name||'')} · ${MEAL[p.meal]} · ${tm12(p.delivery_time)} · ৳${bn(p.price_per_meal)}/বেলা</p>
  ${p.menu?`<div class="note">${ui('book')} ${esc(p.menu)}</div>`:''}
  <div id="sdbox"><label>কোন কোন দিন লাগবে</label><div class="row">${p.days.slice().sort((a,b)=>a-b).map(d=>`<label style="margin:0"><input type="checkbox" class="sd" value="${d}" checked style="width:auto" onchange="subCalc()"> ${DAYS[d]}</label>`).join('')}</div></div>
  ${pk?`<label>প্যাকেজ</label><div class="ckopts pkgopts">${pk.map(k=>`<button type="button" class="ckopt ${k===window._pkg?'on':''}" data-v="${k}" onclick="pickPkg('${k}')"><span class="cki">${ui(k==='day'?'clock':k==='week'?'orders':'tiffin')}</span><span><b>${PKG[k][0]}</b><em>${PKG[k][1]}</em></span><i></i></button>`).join('')}</div>`:''}
  <div class="row"><div style="flex:1"><label id="ss0l">${window._pkg==='day'?'কোন দিন':'শুরু'}</label><input id="ss0" type="date" min="${tom}" value="${tom}" onchange="subCalc()"></div>
  <div style="flex:1" id="swbox" ${pk?'hidden':''}><label>কত দিনের জন্য</label><select id="sw" onchange="subCalc()">${wks.map(w=>`<option value="${w}" ${w===def?'selected':''}>${WL[w]}${w===4?' (মাসিক)':''}</option>`).join('')}</select></div></div>
  <div class="ord" style="margin:12px 0 0;padding:12px"><b id="scalc"></b></div>
  ${addrFields(p.seller_id,null)}<label>বিক্রেতার জন্য নোট (ঐচ্ছিক)</label><input id="nt" placeholder="যেমন: হলের গেটে রাখবেন, রুম ৩১২">
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="subscribe('${pid}')">সাবস্ক্রাইব করুন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);
  window._subPlan=p;fillAddr();subCalc();
}
/* সার্ভারের subscribe_tiffin-এর একই হিসাব — শুধু দেখানোর জন্য, আসল দাম সার্ভারে ঠিক হয় */
const PKG={day:['দৈনিক','একদিনের এক বেলা, চেখে দেখার জন্য'],week:['সাপ্তাহিক','৭ দিন, বাছাই করা দিনগুলোতে'],month:['মাসিক','৪ সপ্তাহ, সবচেয়ে সুবিধার']};
function pickPkg(k){window._pkg=k;document.querySelectorAll('.pkgopts .ckopt').forEach(o=>o.classList.toggle('on',o.dataset.v===k));const b=$('#sdbox');if(b)b.hidden=k==='day';const l=$('#ss0l');if(l)l.textContent=k==='day'?'কোন দিন':'শুরু';subCalc()}
function subCalc(){
  const p=window._subPlan,st=$('#ss0').value,pk=window._pkg;
  if(pk==='day'){const dw=st?(pday(st).getDay()+1)%7:-1;if(!p.days.includes(dw)){$('#scalc').textContent=`এই দিনে খাবার দেওয়া হয় না। ${dayNames(p.days)} এর মধ্যে একটা দিন বেছে নিন`;return}
    $('#scalc').textContent=`১ বেলা (${DAYS[dw]}) × ৳${bn(p.price_per_meal)} = মোট ৳${bn(p.price_per_meal)}`;payBox(+p.price_per_meal);return}
  const days=[...document.querySelectorAll('.sd:checked')].map(x=>+x.value),w=pk==='week'?1:pk==='month'?4:+$('#sw').value;
  if(!st||!days.length){$('#scalc').textContent='অন্তত একটা দিন ও শুরুর তারিখ দিন';return}
  const n=subDates({start_date:st,end_date:ymd(new Date(pday(st).getTime()+(w*7-1)*864e5)),days},st,999).length;
  $('#scalc').textContent=`${bn(n)} বেলা × ৳${bn(p.price_per_meal)} = মোট ৳${bn(n*p.price_per_meal)}`;payBox(n*p.price_per_meal);
}
async function subscribe(pid){
  const f=addrVals();if(!f)return;
  const pk=window._pkg,days=[...document.querySelectorAll('.sd:checked')].map(x=>+x.value);if(pk!=='day'&&!days.length)return toast('অন্তত একটা দিন বেছে নিন');
  const {error}=await sb.rpc('subscribe_tiffin',{p_plan_id:pid,p_start:$('#ss0').value,p_weeks:pk==='week'?1:pk==='month'?4:pk==='day'?null:+$('#sw').value,p_days:pk==='day'?null:days,...(pk?{p_package:pk}:{}),p_payment_method:f.pm,p_address:f.ad,p_buyer_phone:f.ph,p_notes:[$('#nt').value,tasteText()].filter(Boolean).join(' | ')||null,p_payer_number:f.pn,p_trx_id:f.tx});
  if(error)return toast(payErr(error.message));
  await saveAddr(f);closeM();toast(f.pm==='cod'?'সাবস্ক্রিপশন চালু হয়েছে! খাবার পেয়ে নগদ টাকা দেবেন':'সাবস্ক্রিপশন চালু হয়েছে! '+(platMode()?'পণ্যবাড়ি':'বিক্রেতা')+' TrxID মিলিয়ে নেবেন');go('tiffin');
}
/* ---- বিক্রেতার দিক ---- */
async function sTiffin(me){
  const [pl,sb2,rf]=await Promise.all([sb.from('tiffin_plans').select('*').eq('seller_id',me.id).order('created_at'),
    sb.from('tiffin_subscriptions').select('*,tiffin_plans(title,meal,delivery_time)').eq('seller_id',me.id).in('status',['active','paused']).order('start_date'),
    sb.from('tiffin_subscriptions').select('id,buyer_name,payer_number,total,payment_method,trx_id').eq('seller_id',me.id).eq('payment_status','refund_pending')]);
  if(pl.error)return `<div class="empty">মিল সার্ভিস ফিচার চালু করতে ডাটাবেস আপডেট (migration.sql) চালাতে হবে।<br><small>${esc(pl.error.message)}</small></div>`;
  SPL=pl.data;const subs=sb2.data||[],today=ymd(new Date()),tom=ymd(new Date(Date.now()+864e5));
  const due=d=>subs.filter(s=>s.status==='active'&&subDates(s,d,1).some(x=>x.date===d&&!x.skip));
  const list=(d,t)=>{const l=due(d);return `<div class="ord"><b>${t}: ${bn(l.length)} জনের খাবার</b>${l.map(s=>`<div class="ln"><span>${esc(s.buyer_name||'ক্রেতা')} · ${esc((s.tiffin_plans||{}).title||'')} · ${tm12((s.tiffin_plans||{}).delivery_time)}<br><span class="mute">${esc(s.delivery_address)}${s.buyer_phone?' · '+esc(s.buyer_phone):''}</span>${s.notes?`<br><span class="mute">নোট: ${esc(s.notes)}</span>`:''}</span></div>`).join('')||'<div class="mute">কেউ নেই</div>'}</div>`};
  return `<div class="note">${ui('book')} মিল সার্ভিস: আপনার রান্না যাদের ভালো লাগে, তারা মাসিক সাবস্ক্রিপশন নিয়ে প্রতিদিন খাবার পাবে। প্ল্যান বানান, তারপর প্রতিদিন এখানে দেখুন আজ ও কাল কাকে খাবার পাঠাতে হবে। ক্রেতা কোনো দিন বাদ দিলে সেটা এই তালিকা থেকে নিজে থেকেই সরে যায়।</div>
  ${((rf&&rf.data)||[]).map(r=>`<div class="note">↩️ ${esc(r.buyer_name||'ক্রেতা')}-এর বাতিল সাবস্ক্রিপশনের বাকি টাকা ${esc(r.payer_number||'')} নম্বরে ফেরত দিন। <button class="btn alt" onclick="refundM('sub','${r.id}','${esc(r.payer_number||'')}',0)">টাকা ফেরত দিয়েছি</button></div>`).join('')}
  <div class="row"><button class="btn gold" onclick="planM()">+ নতুন মিল সার্ভিস প্ল্যান</button></div>
  <h3 class="sec">ডেলিভারির তালিকা</h3>${list(today,'আজ')}${list(tom,'কাল')}
  <h3 class="sec">আমার প্ল্যান (${bn(SPL.length)})</h3>
  ${SPL.length?`<div class="grid">${SPL.map(p=>{const n=subs.filter(s=>s.plan_id===p.id).length;return `<div class="card"><div class="cb"><h3>${esc(p.title)}</h3>
    <div><span class="b ${p.is_active?'ok':'wait'}">${p.is_active?'চালু':'বন্ধ'}</span><span class="b">${MEAL[p.meal]} · ${tm12(p.delivery_time)}</span><span class="b">${dayNames(p.days)}</span></div>
    <div class="price">৳${bn(p.price_per_meal)} / বেলা</div><div class="mute">${bn(n)}/${bn(p.max_subscribers)} সাবস্ক্রাইবার</div>
    <div class="row" style="margin-top:auto"><button class="btn alt" onclick="planM('${p.id}')">এডিট</button><button class="btn alt" onclick="togPlan('${p.id}',${!p.is_active})">${p.is_active?'বন্ধ করুন':'চালু করুন'}</button></div></div></div>`}).join('')}</div>`:'<div class="empty">এখনো কোনো প্ল্যান নেই। যেমন: "স্টুডেন্ট লাঞ্চ — ভাত, ডাল, ভর্তা, এক পদ মাছ/মাংস"</div>'}
  <h3 class="sec">সাবস্ক্রাইবার (${bn(subs.length)})</h3>
  ${subs.map(s=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${esc(s.buyer_name||'ক্রেতা')} · ${esc((s.tiffin_plans||{}).title||'')}</b><span class="b ${s.status==='active'?'ok':'wait'}">${TST[s.status]}</span></div>
    <div class="mute">${dayNames(s.days)} · ${s.start_date} থেকে ${s.end_date} · ${bn(s.meals_count)} বেলা · ৳${bn(s.total)} · ${PAY[s.payment_status]||''}</div>
    ${payInfo(s,'seller')}
    ${(s.skip_dates||[]).length?`<div class="mute">বাদ: ${s.skip_dates.join(', ')}</div>`:''}
    <div class="row" style="margin-top:8px">${s.payment_status==='cod_pending'&&s.status!=='cancelled'?`<button class="btn alt" onclick="codM('sub','${s.id}',${+s.total})">${ui('home')} নগদ টাকা পেয়েছি</button>`:''}${s.payment_status==='trx_pending'&&s.platform_held?`<span class="mute">${ui('clock')} পণ্যবাড়ি পেমেন্ট যাচাই করছে</span>`:s.payment_status==='trx_pending'?`<button class="btn" onclick="verifyM('sub','${s.id}',true)">${ui('check')} পেমেন্ট মিলেছে</button><button class="btn red" onclick="verifyM('sub','${s.id}',false)">TrxID মেলেনি</button>`:`${s.end_date<today&&s.status==='active'?`<button class="btn" onclick="subSt('${s.id}','completed')">সম্পন্ন</button>`:''}<button class="btn red" onclick="subSt('${s.id}','cancelled')">বাতিল</button>`}</div></div>`).join('')||'<div class="empty">এখনো কেউ সাবস্ক্রাইব করেনি।</div>'}`;
}
let SPL=[];
function planM(id){
  const p=SPL.find(x=>x.id===id)||{days:[0,1,2,3,4],meal:'lunch',delivery_time:'13:00',min_weeks:1,max_subscribers:20,diet_tags:[]};
  modal(`<h2>${id?'প্ল্যান এডিট':'নতুন মিল সার্ভিস প্ল্যান'}</h2>
  <label>প্ল্যানের নাম</label><input id="tpn" value="${esc(p.title)}" placeholder="যেমন: স্টুডেন্ট লাঞ্চ বক্স">
  <label>কী কী থাকবে / সপ্তাহের মেনু</label><textarea id="tpm" rows="3" placeholder="শনি: ভাত, ডাল, মুরগি · রবি: খিচুড়ি, ডিম ...">${esc(p.menu)}</textarea>
  <div class="row"><div style="flex:1"><label>বেলা</label><select id="tpl">${Object.entries(MEAL).map(([k,v])=>`<option value="${k}" ${p.meal===k?'selected':''}>${v}</option>`).join('')}</select></div>
  <div style="flex:1"><label>ডেলিভারির সময়</label><input id="tpt" type="time" value="${esc(String(p.delivery_time).slice(0,5))}"></div></div>
  <label>কোন কোন দিন</label><div class="row">${DAYS.map((d,i)=>`<label style="margin:0"><input type="checkbox" class="tpd" value="${i}" style="width:auto" ${p.days.includes(i)?'checked':''}> ${d}</label>`).join('')}</div>
  <div class="row"><div style="flex:1"><label>প্রতি বেলা দাম (৳)</label><input id="tpp" type="number" min="0" value="${p.price_per_meal??''}"></div>
  <div style="flex:1"><label>কমপক্ষে কত সপ্তাহ (৪ = ১ মাস)</label><input id="tpw" type="number" min="1" max="12" value="${p.min_weeks}"></div>
  <div style="flex:1"><label>সর্বোচ্চ কতজন</label><input id="tpx" type="number" min="1" max="500" value="${p.max_subscribers}"></div></div>
  <label>ডায়েট ট্যাগ</label><div class="row">${Object.entries(DIET).map(([k,v])=>`<label style="margin:0"><input type="checkbox" class="tpg" value="${k}" style="width:auto" ${(p.diet_tags||[]).includes(k)?'checked':''}> ${v}</label>`).join('')}</div>
  ${M9()?`<label>কোন প্যাকেজ দেবেন</label><div class="row">${['day','week','month'].map(k=>`<label style="margin:0"><input type="checkbox" class="tpk" value="${k}" style="width:auto" ${(p.packages||['week','month']).includes(k)?'checked':''}> ${PKG[k][0]}</label>`).join('')}</div><p class="mute" style="font-size:.85rem;margin:4px 0 0">দৈনিক = একদিনের এক বেলা, সাপ্তাহিক = ১ সপ্তাহ, মাসিক = ৪ সপ্তাহ। প্যাকেজে "কমপক্ষে কত সপ্তাহ" মানা হয় না।</p>`:''}
  <div class="row" style="margin-top:12px"><button class="btn" onclick="savePlan('${id||''}')">সেভ করুন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);
}
async function savePlan(id){
  const g=i=>$('#'+i).value.trim(),days=[...document.querySelectorAll('.tpd:checked')].map(x=>+x.value);
  if(g('tpn').length<2)return toast('প্ল্যানের নাম দিন');
  if(!g('tpp'))return toast('প্রতি বেলার দাম দিন');
  if(!days.length)return toast('অন্তত একটা দিন বেছে নিন');
  const row={seller_id:S.user.id,title:g('tpn'),menu:g('tpm')||null,meal:g('tpl'),delivery_time:g('tpt')||'13:00',days,price_per_meal:+g('tpp'),
    min_weeks:Math.min(12,Math.max(1,+g('tpw')||1)),max_subscribers:Math.min(500,Math.max(1,+g('tpx')||20)),diet_tags:[...document.querySelectorAll('.tpg:checked')].map(x=>x.value)};
  if(M9()){row.packages=[...document.querySelectorAll('.tpk:checked')].map(x=>x.value);if(!row.packages.length)return toast('অন্তত একটা প্যাকেজ বেছে নিন')}
  const {error}=id?await sb.from('tiffin_plans').update(row).eq('id',id):await sb.from('tiffin_plans').insert(row);
  if(error)return toast(error.message);
  closeM();toast('প্ল্যান সেভ হয়েছে');await load();
}
async function togPlan(id,v){const {error}=await sb.from('tiffin_plans').update({is_active:v}).eq('id',id);if(error)return toast(error.message);await load()}


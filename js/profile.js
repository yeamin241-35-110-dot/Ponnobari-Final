/* ===== নোটিফিকেশন ===== */
/* ===== রোলভিত্তিক প্রোফাইল: ক্রেতা, বিক্রেতা, অ্যাডমিন ===== */
const PF={tab:'ov'};
const ptab=t=>{PF.tab=t;render()};
const tk=n=>'৳'+bn(Math.round(+n||0));
const cnt=async q=>{const r=await q;return r.error?0:(r.count||0)};
function statBox(icon,val,label,onclick){return `<button class="pstat" ${onclick?`onclick="${onclick}"`:'disabled'}><i>${ui(icon)}</i><b>${val}</b><span>${label}</span></button>`}
async function profilePage(){
  if(!S.user)return `<div class="empty">প্রোফাইল দেখতে আগে লগইন করুন।<br><br><button class="btn gold" onclick="authM()">লগইন / সাইন আপ</button></div>`;
  const m=S.me||{},nm=m.full_name||(S.user.user_metadata||{}).full_name||'ব্যবহারকারী';
  const shop=S.isSeller?S.sellers.find(x=>x.id===S.user.id)||(await sb.from('sellers').select('*').eq('id',S.user.id).maybeSingle()).data:null;
  const tabs=[['ov','user','সারসংক্ষেপ'],['info','pin','ব্যক্তিগত তথ্য']];
  if(mode()==='buyer')tabs.push(['ord','orders','অর্ডার'],['meal','tiffin','মিল সার্ভিস'],['fav','heart','প্রিয় তালিকা'],['rep','flag','অভিযোগ'],['pay','lock','পেমেন্ট']);
  if(S.isSeller&&mode()==='seller')tabs.push(['shop','store','দোকান সেটিংস']);
  if(S.admin&&mode()==='admin')tabs.push(['adm','admin','অ্যাডমিন টুল']);
  tabs.push(['noti','bell','নোটিফিকেশন'],['sec','lock','পাসওয়ার্ড ও নিরাপত্তা']);
  if(!tabs.some(t=>t[0]===PF.tab))PF.tab='ov';
  const role=[`<span class="b">${ui('cart')} ক্রেতা</span>`];
  if(S.isSeller)role.push(`<span class="b ok">${ui('store')} বিক্রেতা</span>`);
  if(S.admin)role.push(`<span class="b wait">${ui('admin')} অ্যাডমিন</span>`);
  const since=m.created_at?new Date(m.created_at).toLocaleDateString('bn-BD',{month:'long',year:'numeric'}):'';
  let body='';
  if(PF.tab==='info')body=pfInfo(m,nm);
  else if(PF.tab==='fav')body=pfFav();
  else if(PF.tab==='ord')body=await orders(1);
  else if(PF.tab==='meal')body=await pfMeal();
  else if(PF.tab==='rep')body=await pfRep();
  else if(PF.tab==='pay')body=await pfPay();
  else if(PF.tab==='shop')body=pfShop(shop||{});
  else if(PF.tab==='adm')body=await pfAdmin();
  else if(PF.tab==='noti')body=await notifList(10);
  else if(PF.tab==='sec')body=pfSec();
  else body=await pfOverview(shop);
  return `<section class="phero"><div class="pav">${S.isSeller&&shop?avatar(shop):esc([...nm.trim()][0]||'?')}</div>
    <div class="pmeta"><h2>${esc(nm)}</h2><div class="mute">${esc(S.user.email||'')}${since?' · '+since+' থেকে সদস্য':''}</div><div class="row" style="margin-top:8px">${role.join('')}<span class="b nowrole">${ui(MODE_I[mode()])} এখন ${MODE_T[mode()]} হিসেবে চালাচ্ছেন</span></div></div>
    <button class="btn alt" onclick="sb.auth.signOut()">লগআউট</button></section>
  <div class="ptabs">${tabs.map(t=>`<button class="${PF.tab===t[0]?'on':''}" onclick="ptab('${t[0]}')">${ui(t[1])} ${t[2]}${t[0]==='noti'&&S.unread?` <b class="nb">${bn(S.unread)}</b>`:''}</button>`).join('')}</div>
  <div class="pbody">${body}</div>`;
}
async function pfOverview(shop){
  const u=S.user.id,out=[],md=mode();
  if(md==='buyer'){
  const [bo,bs,br]=await Promise.all([
    sb.from('orders').select('status,total').eq('buyer_id',u),
    sb.from('tiffin_subscriptions').select('status').eq('buyer_id',u),
    cnt(sb.from('custom_requests').select('id',{count:'exact',head:true}).eq('buyer_id',u).eq('status','open'))]);
  const o=bo.data||[],act=o.filter(x=>!['completed','cancelled'].includes(x.status)).length,spent=o.filter(x=>x.status!=='cancelled').reduce((a,x)=>a+ +x.total,0);
  const subs=(bs.data||[]).filter(x=>x.status==='active').length;
  out.push(`<h3 class="psec">${ui('cart')} ক্রেতা হিসেবে</h3><div class="pgrid">
    ${statBox('orders',bn(o.length),'মোট অর্ডার',"go('orders')")}${statBox('clock',bn(act),'চলমান অর্ডার',"go('orders')")}
    ${statBox('lock',tk(spent),'মোট খরচ',"go('orders')")}${statBox('tiffin',bn(subs),'চলমান মিল সার্ভিস',"go('tiffin')")}
    ${statBox('req',bn(br),'খোলা রিকোয়েস্ট',"go('req')")}${statBox('heart',bn((S.fav?S.fav.s.size+S.fav.p.size:0)),'প্রিয় তালিকা',"ptab('fav')")}</div>
    <div class="row pact"><button class="btn gold" onclick="go('home')">${ui('search')} কেনাকাটা করুন</button><button class="btn alt" onclick="go('orders')">${ui('orders')} আমার অর্ডার</button><button class="btn alt" onclick="go('tiffin')">${ui('tiffin')} মিল সার্ভিস</button><button class="btn alt" onclick="reqM()">${ui('req')} কাস্টম রিকোয়েস্ট দিন</button></div>`);
  }
  if(md==='seller'&&S.isSeller){
    const [so,sp,ss]=await Promise.all([
      sb.from('orders').select('status,total').eq('seller_id',u),
      cnt(sb.from('products').select('id',{count:'exact',head:true}).eq('seller_id',u)),
      sb.from('tiffin_subscriptions').select('status,total').eq('seller_id',u)]);
    const fv=((await sb.rpc('my_fav_stats')).data||[])[0]||null;
    const orep=await cnt(sb.from('reports').select('id',{count:'exact',head:true}).eq('seller_id',u).eq('status','open'));
    const x=so.data||[],pend=x.filter(y=>y.status==='pending').length,run=x.filter(y=>['accepted','preparing','out_for_delivery'].includes(y.status)).length;
    const earn=x.filter(y=>y.status==='completed').reduce((a,y)=>a+ +y.total,0)+(ss.data||[]).filter(y=>y.status!=='cancelled').reduce((a,y)=>a+ +y.total,0);
    const sub=(ss.data||[]).filter(y=>y.status==='active').length;
    const go2=t=>`SD.tab='${t}';go('seller')`;
    out.push(`<h3 class="psec">${ui('store')} বিক্রেতা হিসেবে · ${esc(shop&&shop.shop_name||'')}</h3>
    ${shop&&!shop.is_active?`<div class="note">${ui('clock')} আপনার দোকান এখন বন্ধ আছে, ক্রেতারা দেখতে পাচ্ছেন না। "দোকান সেটিংস" থেকে চালু করুন।</div>`:''}
    <div class="pgrid">
    ${statBox('bell',bn(pend),'নতুন অর্ডার (গ্রহণ বাকি)',go2('ord'))}${statBox('clock',bn(run),'চলমান অর্ডার',go2('ord'))}
    ${statBox('lock',tk(earn),'মোট আয়',go2('ord'))}${statBox('house',bn(sp),'পণ্য',go2('prod'))}
    ${statBox('tiffin',bn(sub),'মিল সার্ভিস গ্রাহক',go2('tif'))}${statBox('star',shop&&shop.review_count?bn(Number(shop.avg_rating).toFixed(1))+' ★':'নেই','রেটিং ('+bn(shop&&shop.review_count||0)+' রিভিউ)')}${fv?statBox('heart',bn(fv.shop_favs),'জন দোকান প্রিয় তালিকায় রেখেছেন')+statBox('heart',bn(fv.product_favs),'বার পণ্য প্রিয় তালিকায়'):''}${orep?statBox('flag',bn(orep),'খোলা অভিযোগ',go2('ord')):''}</div>
    <div class="row pact"><button class="btn gold" onclick="${go2('prod')};setTimeout(()=>prodM(),50)">${ui('plus')} নতুন পণ্য</button><button class="btn alt" onclick="${go2('ord')}">${ui('orders')} আসা অর্ডার</button><button class="btn alt" onclick="${go2('tif')}">${ui('tiffin')} মিল প্ল্যান</button><button class="btn alt" onclick="openShop('${u}')">${ui('store')} আমার দোকান দেখুন</button></div>`);
  }else if(md==='seller'||!S.isSeller){
    out.push(`<div class="pcta"><div><b>আপনিও বিক্রি করতে পারেন</b><div class="mute">ঘরে বানানো খাবার, পিঠা, নকশিকাঁথা, গয়না যা-ই বানান, দোকান খুলে ক্যাম্পাসের স্টুডেন্টদের কাছে বিক্রি করুন।</div></div><button class="btn gold" onclick="setMode('seller')">${ui('plus')} দোকান খুলুন</button></div>`);
  }
  if(md==='admin'&&S.admin){
    const today=new Date();today.setHours(0,0,0,0);
    const [us,sl,pv,ao,to]=await Promise.all([
      cnt(sb.from('profiles').select('id',{count:'exact',head:true})),
      cnt(sb.from('sellers').select('id',{count:'exact',head:true})),
      cnt(sb.from('sellers').select('id',{count:'exact',head:true}).eq('verification_status','pending')),
      cnt(sb.from('orders').select('id',{count:'exact',head:true})),
      cnt(sb.from('orders').select('id',{count:'exact',head:true}).gte('created_at',today.toISOString()))]);
    const rp=await cnt(sb.from('reports').select('id',{count:'exact',head:true}).eq('status','open'));
    const ga=t=>`AD.tab='${t}';go('admin')`;
    out.push(`<h3 class="psec">${ui('admin')} অ্যাডমিন হিসেবে</h3><div class="pgrid">
    ${statBox('user',bn(us),'মোট ইউজার',ga('usr'))}${statBox('store',bn(sl),'মোট দোকান',ga('sel'))}
    ${statBox('clock',bn(pv),'যাচাই বাকি',"PF.tab='adm';render()")}${statBox('orders',bn(ao),'মোট অর্ডার',ga('ord'))}${statBox('bell',bn(to),'আজকের অর্ডার',ga('ord'))}${statBox('flag',bn(rp),'খোলা অভিযোগ',ga('rep'))}</div>
    <div class="row pact"><button class="btn gold" onclick="go('admin')">${ui('admin')} অ্যাডমিন প্যানেল</button><button class="btn alt" onclick="${ga('bc')}">${ui('bell')} ঘোষণা পাঠান</button><button class="btn alt" onclick="${ga('rev')}">${ui('star')} রিভিউ দেখুন</button></div>`);
  }
  return out.join('');
}
function savedAddrList(){const l=(S.meRaw&&S.meRaw.saved_addresses)||[];if(!l.length)return '';
  return `<h3 class="psec" style="margin-top:18px">${ui('pin')} সেভ করা ঠিকানা</h3><p class="mute" style="font-size:.88rem;margin:0 0 6px">অর্ডারের সময় এক চাপে বসানো যায়।</p>${l.map((a,i)=>`<div class="ln"><span>${esc(a.address)}${a.phone?' · '+esc(a.phone):''}</span><button class="btn alt sm" onclick="delAddr(${i})">মুছুন</button></div>`).join('')}`}
function pfInfo(m,nm){
  S.pTmp=(m.lat!=null&&m.lng!=null&&m.lat!=='')?{lat:+m.lat,lng:+m.lng}:null;
  return `<div class="ord pfcard">
    <label>নাম</label><input id="pfn" value="${esc(nm)}" autocomplete="name">
    <label>মোবাইল নম্বর</label><input id="pfp" type="tel" value="${esc(m.phone||'')}" placeholder="01XXXXXXXXX" autocomplete="tel">
    <label>ইমেইল</label><input value="${esc(S.user.email||'')}" disabled>
    <label>ঠিকানা (হল/মেস/বাসা, রাস্তা)</label><textarea id="pfd" rows="2" placeholder="অর্ডারের সময় এটা নিজে থেকে বসে যাবে">${esc(m.address||'')}</textarea>
    <h3 class="sec" style="font-size:1.2rem;margin:22px 0 4px">${ui('pin')} আমার লোকেশন</h3>
    <p class="mute" style="margin:0 0 6px">লোকেশন দিলে হোম পেজে আপনার ক্যাম্পাসের কাছের দোকান আর পণ্য আগে দেখাবে।</p>
    <label>এলাকা</label>
    <select id="pfa" onchange="S.pTmp=null;$('#pfg').textContent=''"><option value="">এলাকা বেছে নিন</option>${areaOpts(m.area||'')}</select>
    <div class="row" style="margin-top:10px"><button class="btn alt" type="button" onclick="useGeo()">${ui('target')} বর্তমান লোকেশন ব্যবহার করুন</button><span id="pfg" class="mute">${S.pTmp?'সঠিক লোকেশন সেভ করা আছে':''}</span></div>
    <label>কত কিমির মধ্যে দেখতে চান</label>
    <select id="pfr">${[3,5,10,20].map(r=>`<option value="${r}" ${r==S.rad?'selected':''}>${bn(r)} কিমি</option>`).join('')}</select>
    <div class="row" style="margin-top:16px"><button class="btn gold" onclick="saveProfile()">সেভ করুন</button></div>
    ${savedAddrList()}
  </div>`;
}
function pfShop(s){
  const ct=String(s.order_cutoff_time||'').slice(0,5);
  return `<div class="ord pfcard">
    <div class="ptoggle"><div><b>${s.is_active?'দোকান চালু আছে':'দোকান বন্ধ আছে'}</b><div class="mute">ছুটিতে গেলে বা অর্ডার নিতে না পারলে দোকান বন্ধ রাখুন। ক্রেতারা তখন দোকান দেখবেন না।</div></div>
      <button class="btn ${s.is_active?'red':'gold'}" onclick="togShop(${!s.is_active})">${s.is_active?'দোকান বন্ধ করুন':'দোকান চালু করুন'}</button></div>
    <label>দোকানের নাম</label><input id="xsn" value="${esc(s.shop_name||'')}">
    <label>রাঁধুনি / কারিগরের নাম</label><input id="xcn" value="${esc(s.cook_name||'')}">
    <label>আপনার গল্প</label><textarea id="xst" rows="3">${esc(s.story||'')}</textarea>
    <label>এলাকা</label><select id="xar">${areaOpts(s.area)}</select>
    <label>ঠিকানা</label><input id="xad" value="${esc(s.address||'')}">
    <div class="row"><div style="flex:1"><label>ডেলিভারি সীমা (কিমি)</label><input id="xdr" type="number" min="1" value="${esc(s.delivery_radius_km??5)}"></div><div style="flex:1"><label>ডেলিভারি খরচ (৳)</label><input id="xdf" type="number" min="0" value="${esc(s.delivery_fee??40)}"></div></div>
    <div class="row"><div style="flex:1"><label>দিনে সর্বোচ্চ অর্ডার</label><input id="xdl" type="number" min="1" max="200" value="${esc(s.daily_order_limit??10)}"></div><div style="flex:1"><label>আজকের অর্ডারের শেষ সময়</label><input id="xct" type="time" value="${esc(ct||'20:00')}"></div></div>
 <h4 class="psec" style="margin:16px 0 0">${ui('lock')} পেমেন্ট নম্বর</h4>
    <p class="mute" style="margin:2px 0 0;font-size:.88rem">ক্রেতারা এই নম্বরে Send Money করে TrxID দেবেন। অন্তত একটা না দিলে অর্ডার নিতে পারবেন না।</p>
    <label>যোগাযোগের নম্বর (ক্রেতারা কল বা WhatsApp করবেন)</label><input id="xcp" type="tel" inputmode="numeric" value="${esc(s.contact_phone||'')}" placeholder="01XXXXXXXXX (না দিলে bKash নম্বর দেখাবে)">
    <div class="row"><div style="flex:1"><label>bKash নম্বর (পার্সোনাল/মার্চেন্ট)</label><input id="xbk" type="tel" inputmode="numeric" value="${esc(s.bkash_number||'')}" placeholder="01XXXXXXXXX"></div><div style="flex:1"><label>Nagad নম্বর</label><input id="xng" type="tel" inputmode="numeric" value="${esc(s.nagad_number||'')}" placeholder="01XXXXXXXXX"></div></div>
    <label>ফেসবুক পেজ (ঐচ্ছিক)</label><input id="xfb" type="url" value="${esc(s.facebook_url||'')}" placeholder="https://facebook.com/...">
    <label class="ck"><input id="xco" type="checkbox" ${s.accepts_custom_orders!==false?'checked':''}> কাস্টম রিকোয়েস্টে অফার নিতে চাই (কাছের রিকোয়েস্টের নোটিফিকেশন পাবেন)</label>
    ${M9()?`<label class="ck"><input id="xcod" type="checkbox" ${s.accepts_cod?'checked':''} ${S.set.cod_enabled===false?'disabled':''}> ক্যাশ অন ডেলিভারি নেব (ক্রেতা হাতে পেয়ে নগদ টাকা দেবেন)${S.set.cod_enabled===false?' · অ্যাডমিন এখন বন্ধ রেখেছেন':''}</label>
    <label>কী ধরনের ব্যবসা</label><div class="bizpick">${BIZ.map(([k,t,d,ic])=>`<label><input type="checkbox" class="xbz" value="${k}" ${bizOf(s).includes(k)?'checked':''}><span>${ui(ic)}<b>${t}</b><em>${d}</em></span></label>`).join('')}</div>`:''}
    <div class="row" style="margin-top:12px"><button class="btn alt" type="button" onclick="sellerGeo(true)">${ui('target')} দোকানের লোকেশন ঠিক করুন</button><label class="btn alt">${ui('user')} ছবি বা লোগো বদলান<input type="file" accept="image/jpeg,image/png,image/webp" onchange="uploadLogo(this)" hidden></label></div>
    <div class="row" style="margin-top:16px"><button class="btn gold" onclick="saveShop()">সেভ করুন</button><button class="btn alt" onclick="go('seller')">${ui('store')} দোকান ড্যাশবোর্ড</button></div>
  </div>`;
}
async function saveShop(){
  const g=i=>$('#'+i).value.trim();
  if(g('xsn').length<2)return toast('দোকানের নাম কমপক্ষে ২ অক্ষরের দিন');
  const fb=g('xfb');if(fb&&!/^https?:\/\//.test(fb))return toast('ফেসবুক লিংক https:// দিয়ে শুরু হতে হবে');
  const nb=v=>v.replace(/[\s-]/g,'').replace(/^\+?88/,''),bk=nb(g('xbk')),ng=nb(g('xng')),cp=nb(g('xcp'));
  if(cp&&!/^01[3-9]\d{8}$/.test(cp))return toast('যোগাযোগের নম্বর সঠিক নয় (01XXXXXXXXX)');
  if(bk&&!/^01[3-9]\d{8}$/.test(bk))return toast('bKash নম্বর সঠিক নয় (01XXXXXXXXX)');if(ng&&!/^01[3-9]\d{8}$/.test(ng))return toast('Nagad নম্বর সঠিক নয় (01XXXXXXXXX)');
  const row={shop_name:g('xsn'),cook_name:g('xcn')||null,story:g('xst')||null,area:g('xar'),address:g('xad')||null,
    delivery_radius_km:Math.max(1,+g('xdr')||5),delivery_fee:Math.max(0,+g('xdf')||0),daily_order_limit:Math.min(200,Math.max(1,+g('xdl')||10)),
    order_cutoff_time:g('xct')||'20:00',facebook_url:fb||null,accepts_custom_orders:$('#xco').checked,bkash_number:bk||null,nagad_number:ng||null,contact_phone:cp||null};
  if(M9()){row.accepts_cod=!!($('#xcod')||{}).checked;row.business_types=[...document.querySelectorAll('.xbz:checked')].map(x=>x.value);if(!row.business_types.length)return toast('অন্তত একটা ব্যবসার ধরন বেছে নিন')}
  const {error}=await sb.from('sellers').update(row).eq('id',S.user.id);
  if(error)return toast(/contact_phone/.test(error.message)?'যোগাযোগের নম্বর সেভ করতে migration-8.sql চালাতে হবে':/bkash_number|nagad_number/.test(error.message)?'পেমেন্ট নম্বর সেভ করতে migration-7.sql চালাতে হবে':error.message);
  toast('দোকানের তথ্য সেভ হয়েছে');await load();
}
async function togShop(v){
  const {error}=await sb.from('sellers').update({is_active:v}).eq('id',S.user.id);
  if(error)return toast(error.message);
  toast(v?'দোকান চালু হয়েছে':'দোকান বন্ধ করা হয়েছে');await load();
}
function pfSec(){
  return `<div class="ord pfcard">
    <h3 class="sec" style="font-size:1.2rem;margin:0 0 4px">${ui('lock')} পাসওয়ার্ড বদলান</h3>
    <label>নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</label><div class="pwbox"><input id="np1" type="password" autocomplete="new-password"><button type="button" class="eye" onclick="togPw(this)" aria-label="পাসওয়ার্ড দেখুন">${ui('eye')}</button></div>
    <label>আবার লিখুন</label><div class="pwbox"><input id="np2" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')chgPw()"><button type="button" class="eye" onclick="togPw(this)" aria-label="পাসওয়ার্ড দেখুন">${ui('eye')}</button></div>
    <div class="row" style="margin-top:14px"><button class="btn gold" onclick="chgPw()">পাসওয়ার্ড বদলান</button></div>
    <h3 class="sec" style="font-size:1.2rem;margin:26px 0 4px">${ui('user')} অ্যাকাউন্ট</h3>
    <p class="mute">শেষ লগইন: ${S.user.last_sign_in_at?new Date(S.user.last_sign_in_at).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'short'}):'জানা নেই'}</p>
    <button class="btn red" onclick="sb.auth.signOut()">এই ডিভাইস থেকে লগআউট</button>
  </div>`;
}
async function chgPw(){
  const a=$('#np1').value,b=$('#np2').value;
  if(a.length<6)return toast('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন');
  if(a!==b)return toast('দুটো পাসওয়ার্ড মিলছে না');
  const {error}=await sb.auth.updateUser({password:a});
  if(error)return toast(error.message);
  $('#np1').value=$('#np2').value='';toast('পাসওয়ার্ড বদলানো হয়েছে');
}
async function pfAdmin(){
  const {data,error}=await sb.from('sellers').select('*').eq('verification_status','pending').order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  return `<h3 class="psec">${ui('clock')} যাচাইয়ের অপেক্ষায় (${bn(data.length)})</h3>
  ${data.length?data.map(x=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${ui('store')} ${esc(x.shop_name)}</b><span class="mute">${esc(x.area||'')} · ${new Date(x.created_at).toLocaleDateString('bn-BD',{dateStyle:'medium'})}</span></div>
    ${x.cook_name?`<div class="mute">${esc(x.cook_name)}</div>`:''}${x.story?`<div>${esc(x.story)}</div>`:''}
    <div class="row" style="margin-top:8px"><button class="btn gold" onclick="adVerify('${x.id}','verified')">${ui('check')} ভেরিফাই করুন</button><button class="btn red" onclick="adVerify('${x.id}','rejected')">বাতিল করুন</button><button class="btn alt" onclick="openShop('${x.id}')">দোকান দেখুন</button></div></div>`).join(''):'<div class="empty">যাচাইয়ের অপেক্ষায় কোনো দোকান নেই।</div>'}
  ${bcForm()}
  <div class="row pact"><button class="btn alt" onclick="AD.tab='usr';go('admin')">${ui('user')} ইউজার ও অ্যাডমিন</button><button class="btn alt" onclick="AD.tab='ord';go('admin')">${ui('orders')} সব অর্ডার</button><button class="btn alt" onclick="AD.tab='prd';go('admin')">${ui('house')} সব পণ্য</button></div>`;
}
function bcForm(){
  return `<div class="ord pfcard" style="margin-top:16px"><h3 class="sec" style="font-size:1.2rem;margin:0 0 4px">${ui('bell')} সবাইকে ঘোষণা পাঠান</h3>
  <label>কাদের</label><select id="bct"><option value="all">সবাই</option><option value="buyers">শুধু ক্রেতা</option><option value="sellers">শুধু বিক্রেতা</option></select>
  <label>শিরোনাম</label><input id="bch" placeholder="যেমন: ঈদের ছুটিতে ডেলিভারি বন্ধ">
  <label>বিস্তারিত (ঐচ্ছিক)</label><textarea id="bcb" rows="2"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="adBroadcast()">পাঠান</button></div></div>`;
}
async function adBroadcast(){
  const t=$('#bch').value.trim();if(!t)return toast('শিরোনাম দিন');
  const {data,error}=await sb.rpc('admin_broadcast',{p_title:t,p_body:$('#bcb').value.trim()||null,p_target:$('#bct').value});
  if(error)return toast(error.message);
  $('#bch').value=$('#bcb').value='';toast(bn(data||0)+' জনকে ঘোষণা পাঠানো হয়েছে');whoami();
}


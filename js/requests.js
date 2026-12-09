/* ===== কাস্টম রিকোয়েস্ট ===== */
const STR={open:'চলছে',closed:'বন্ধ',accepted:'গৃহীত',pending:'অপেক্ষমাণ',rejected:'বাতিল'};
async function reqPage(){
  const {data,error}=await sb.from('custom_requests').select('*,request_offers(*,sellers(shop_name))').order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  const me=S.user&&S.user.id;
  return `<h2 class="sec" style="margin-top:0">${ui('req')} কাস্টম রিকোয়েস্ট</h2><p class="mute">যা দরকার লিখুন, দোকানিরা দাম জানাবে।</p>
  <button class="btn gold" onclick="reqM()">+ নতুন রিকোয়েস্ট</button><div style="margin-top:14px">`+
  (data.length?data.map(r=>{const of=r.request_offers||[],own=r.buyer_id===me,op=r.status==='open';
    return `<div class="ord"><div class="row" style="justify-content:space-between"><b>${esc(r.title)}</b><span class="b ${op?'ok':''}">${STR[r.status]||esc(r.status)}</span></div>
    <div class="mute">${esc(r.buyer_name||'ক্রেতা')} · ${esc(r.area||'')} · ${bn(r.people_count||1)} জন · বাজেট ৳${bn(r.budget_min||0)}–${bn(r.budget_max||0)}</div>
    <div>${esc(r.description)}</div>${r.needed_by?`<div class="mute">দরকার: ${new Date(r.needed_by).toLocaleDateString('bn-BD',{dateStyle:'medium'})}</div>`:''}
    ${of.map(o=>`<div class="ln"><span>${ui('store')} ${esc(o.sellers&&o.sellers.shop_name)} · ৳${bn(o.price)} + ডেলিভারি ৳${bn(o.delivery_fee||0)}<br><span class="mute">${esc(o.message||'')}</span></span>
      ${own&&op&&o.status!=='accepted'?`<button class="btn" onclick="accOffer('${o.id}')">নিন</button>`:o.seller_id===me&&o.status==='pending'?`<span class="row"><span class="b">${STR[o.status]}</span><button class="btn alt" onclick="delOffer('${o.id}')">ফিরিয়ে নিন</button></span>`:`<span class="b">${STR[o.status]||esc(o.status)}</span>`}</div>`).join('')}
    ${own&&op?`<button class="btn alt" style="margin-top:8px" onclick="closeReq('${r.id}')">রিকোয়েস্ট বন্ধ করুন</button>`:''}${S.isSeller&&!own&&op&&!of.some(o=>o.seller_id===me)?`<button class="btn" style="margin-top:8px" onclick="offerM('${r.id}')">অফার দিন</button>`:''}</div>`}).join(''):'<div class="empty">এখনো কোনো রিকোয়েস্ট নেই।</div>')+'</div>';
}
function reqM(){
  if(!S.user){return authM()}
  modal(`<h2>নতুন রিকোয়েস্ট</h2><label>কী দরকার?</label><input id="rt1" placeholder="যেমন: ঈদের পিঠা">
  <label>বিস্তারিত</label><textarea id="rd" rows="3"></textarea>
  <div class="row"><div style="flex:1"><label>কত জনের জন্য</label><input id="rp" type="number" min="1" value="1"></div><div style="flex:1"><label>কবের মধ্যে</label><input id="rn" type="date"></div></div>
  <div class="row"><div style="flex:1"><label>বাজেট কমপক্ষে ৳</label><input id="rb1" type="number" min="0"></div><div style="flex:1"><label>বাজেট সর্বোচ্চ ৳</label><input id="rb2" type="number" min="0"></div></div>
  <label>ক্যাটাগরি</label><select id="rc">${S.cats.map(c=>`<option value="${c.id}">${esc(c.name_bn)}</option>`).join('')}</select>
  <label>এলাকা</label><select id="ra">${areaOpts((S.me||{}).area)}</select>
  <div class="row" style="margin-top:12px"><button class="btn" onclick="saveReq()">জমা দিন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);
}
async function saveReq(){
  const g=i=>$('#'+i).value.trim(),a=g('ra');
  if(!g('rt1'))return toast('কী দরকার লিখুন');
  const {error}=await sb.from('custom_requests').insert({buyer_id:S.user.id,buyer_name:(S.user.user_metadata||{}).full_name||null,title:g('rt1'),description:g('rd')||null,
    people_count:+g('rp')||1,budget_min:g('rb1')?+g('rb1'):null,budget_max:g('rb2')?+g('rb2'):null,category_id:+g('rc'),
    needed_by:g('rn')?new Date(g('rn')+'T12:00:00+06:00').toISOString():null,area:a,lat:ALLA[a][0],lng:ALLA[a][1]});
  if(error)return toast(error.message);
  closeM();toast('রিকোয়েস্ট জমা হয়েছে');render();
}
function offerM(rid){
  modal(`<h2>অফার দিন</h2><label>আপনার দাম (৳)</label><input id="op" type="number" min="0"><label>ডেলিভারি খরচ (৳)</label><input id="od" type="number" min="0" value="40">
  <label>বার্তা</label><textarea id="om" rows="2"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn" onclick="saveOffer('${rid}')">অফার পাঠান</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);
}
async function saveOffer(rid){
  if(!$('#op').value)return toast('দাম দিন');
  const {error}=await sb.from('request_offers').insert({request_id:rid,seller_id:S.user.id,price:+$('#op').value,delivery_fee:+$('#od').value||0,message:$('#om').value||null});
  if(error)return toast(error.message);
  closeM();toast('অফার পাঠানো হয়েছে');render();
}
function closeReq(id){askM('রিকোয়েস্টটি বন্ধ করবেন?','বন্ধ করলে আর কেউ অফার দিতে পারবে না।','হ্যাঁ, বন্ধ করুন',async()=>{const {error}=await sb.from('custom_requests').update({status:'closed'}).eq('id',id);if(error)return toast(error.message);toast('রিকোয়েস্ট বন্ধ হয়েছে');render()})}
function delOffer(id){askM('অফারটি ফিরিয়ে নেবেন?','','হ্যাঁ, ফিরিয়ে নিন',async()=>{const {error}=await sb.from('request_offers').delete().eq('id',id);if(error)return toast(error.message);toast('অফার ফিরিয়ে নেওয়া হয়েছে');render()},1)}
/* অফার গ্রহণ: ডাটাবেসের accept_offer ফাংশন অর্ডার তৈরি করে, বাকি অফার বাতিল করে */
async function accOffer(oid){
  const {data:o}=await sb.from('request_offers').select('seller_id,price,delivery_fee').eq('id',oid).maybeSingle();if(!o)return toast('অফার পাওয়া যায়নি');
  modal(`<h2>অফার গ্রহণ করুন</h2><p class="mute">অফারের দাম ৳${bn(o.price)} + ডেলিভারি ৳${bn(o.delivery_fee||0)}। টাকা পাঠিয়ে TrxID দিলে অর্ডার তৈরি হবে, বিক্রেতা মিলিয়ে কনফার্ম করবেন।</p>
  ${addrFields(o.seller_id,+o.price+(+o.delivery_fee||0))}
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="doAccOffer('${oid}')">অফার নিন ও অর্ডার করুন</button><button class="btn alt" onclick="closeM()">বন্ধ করুন</button></div>`);
  fillAddr();
}
async function doAccOffer(oid){
  const f=addrVals();if(!f)return;
  const {error}=await sb.rpc('accept_offer',{p_offer_id:oid,p_payment_method:f.pm,p_address:f.ad,p_buyer_phone:f.ph,p_payer_number:f.pn,p_trx_id:f.tx});
  if(error)return toast(payErr(error.message));
  await saveAddr(f);closeM();toast('অফার নেওয়া হয়েছে, অর্ডার তৈরি হয়েছে');go('orders');
}
/* ঠিকানা + ফোন + পেমেন্ট: কার্ট, হাঁড়ি, অফার, মিল সার্ভিস সব জায়গায় একই ফর্ম।
   পেমেন্ট শুধু bKash / Nagad: ক্রেতা বিক্রেতার নম্বরে Send Money করে, যে নম্বর থেকে পাঠালেন আর TrxID লেখেন, বিক্রেতা মিলিয়ে কনফার্ম করেন */
const PM={bkash:'bKash',nagad:'Nagad',cod:'ক্যাশ অন ডেলিভারি'};
function payNums(sid){const s=platMode()?{bkash_number:S.set.platform_bkash,nagad_number:S.set.platform_nagad}:(S.sellers.find(x=>x.id===sid)||{});return Object.entries({bkash:s.bkash_number,nagad:s.nagad_number}).filter(([k,v])=>v)}
const payWho=()=>platMode()?'পণ্যবাড়ি':'বিক্রেতা';
function addrFields(sid,amt){
  const nums=payNums(sid);window._payNums=Object.fromEntries(nums);window._payAmt=amt;
  const sv=savedAddr();
  return `<label>ডেলিভারি ঠিকানা</label>${sv.length?`<div class="savedad">${sv.map((a,i)=>`<button type="button" class="chip" onclick="pickAddr(${i})">${ui('pin')} ${esc(a.address.length>32?a.address.slice(0,32)+'…':a.address)}</button>`).join('')}</div>`:''}
  <textarea id="ad" rows="2" placeholder="হল/মেস/বাসা, রুম, রাস্তা"></textarea>
  <label>মোবাইল নম্বর</label><input id="ph" type="tel" placeholder="01XXXXXXXXX">
  <label class="tcbox" style="margin-top:6px"><input type="checkbox" id="svad" checked> এই ঠিকানা আর ফোন পরের বারের জন্য সেভ রাখুন</label>
  <label>পেমেন্ট</label>
  ${(()=>{const ms=nums.map(x=>x[0]).concat(codOk(sid)?['cod']:[]);window._pms=ms;return ms.length?`<div class="roleseg paysg">${ms.map((k,i)=>`<button type="button" class="${i?'':'on'}" data-pm="${k}" onclick="pickPm('${k}')">${k==='cod'?ui('home')+' ':''}${PM[k]}</button>`).join('')}</div><input type="hidden" id="pm" value="${ms[0]}">`:''})()}
  ${nums.length||codOk(sid)?`<div class="codnote" id="codnote" hidden>${ui('home')} খাবার/জিনিস হাতে পেয়ে ডেলিভারির সময় নগদ টাকা দেবেন। এখন কিছু পাঠাতে হবে না।</div>
  <div id="paytrx" ${nums.length?'':'hidden'}>
  <div class="paybox" id="paybox"></div>
  <div class="row"><div style="flex:1;min-width:160px"><label>যে নম্বর থেকে টাকা পাঠিয়েছেন</label><input id="pn" type="tel" inputmode="numeric" placeholder="01XXXXXXXXX"></div>
  <div style="flex:1;min-width:160px"><label>ট্রানজ্যাকশন আইডি (TrxID)</label><input id="tx" autocapitalize="characters" autocomplete="off" placeholder="যেমন: 9C7A2B1XYZ" style="text-transform:uppercase"></div></div>
  <p class="mute" style="font-size:.86rem;margin:6px 0 0">টাকা পাঠানোর পর bKash/Nagad যে SMS দেয়, সেখানে TrxID থাকে। ${payWho()} TrxID মিলিয়ে অর্ডার কনফার্ম করবে${platMode()?'':'ন'}।</p></div>`
  :`<div class="note">${ui('lock')} এই দোকান এখনো bKash বা Nagad নম্বর দেয়নি, তাই এখন অর্ডার নেওয়া যাচ্ছে না। পরে আবার চেষ্টা করুন।</div><input type="hidden" id="pm" value="">`}`;
}
/* সেভ করা ঠিকানা (প্রোফাইলে, সর্বোচ্চ ৫টা) */
const savedAddr=()=>{const l=(S.meRaw&&Array.isArray(S.meRaw.saved_addresses)?S.meRaw.saved_addresses:[]).filter(a=>a&&a.address);if(!l.length&&S.me&&S.me.address)l.push({address:S.me.address,phone:S.me.phone||''});return l};
function pickAddr(i){const a=savedAddr()[i];if(!a)return;$('#ad').value=a.address;if(a.phone)$('#ph').value=a.phone;document.querySelectorAll('.savedad .chip').forEach((c,k)=>c.classList.toggle('on',k===i))}
async function saveAddr(f){if(!S.user||!($('#svad')||{}).checked||!S.meRaw||!('saved_addresses' in S.meRaw))return;
  const l=(S.meRaw.saved_addresses||[]).filter(a=>a&&a.address&&a.address.trim()!==f.ad.trim());l.unshift({address:f.ad,phone:f.ph||''});const nl=l.slice(0,5);
  const row={saved_addresses:nl};if(!S.meRaw.address)row.address=f.ad;if(!S.meRaw.phone&&f.ph)row.phone=f.ph;
  const {error}=await sb.from('profiles').update(row).eq('id',S.user.id);if(!error){S.meRaw={...S.meRaw,...row};Object.assign(S.me,row)}}
async function delAddr(i){const l=(S.meRaw.saved_addresses||[]).slice();l.splice(i,1);const {error}=await sb.from('profiles').update({saved_addresses:l}).eq('id',S.user.id);if(error)return toast(error.message);S.meRaw.saved_addresses=l;toast('ঠিকানা মুছে ফেলা হয়েছে');render()}
function pickPm(k){$('#pm').value=k;document.querySelectorAll('.paysg button').forEach(b=>b.classList.toggle('on',b.dataset.pm===k));const t=$('#paytrx'),c=$('#codnote');if(t)t.hidden=k==='cod';if(c)c.hidden=k!=='cod';payBox();if(window.ckStep&&$('.ckstep'))ckStep()}
function payBox(amt){if(amt!=null)window._payAmt=amt;const b=$('#paybox');if(!b||!$('#pm'))return;const k=$('#pm').value,n=(window._payNums||{})[k];if(!n)return;
  const a=window._payAmt;
  b.innerHTML=`<div><b>${PM[k]}</b> নম্বরে ${a!=null?`<b>৳${bn(a)}</b> `:'মোট টাকা '}<b>Send Money</b> করুন</div>
  <div class="paynum"><span>${n}</span><button type="button" class="btn alt" onclick="navigator.clipboard&&navigator.clipboard.writeText('${n}').then(()=>toast('নম্বর কপি হয়েছে'))">কপি</button></div>`}
function fillAddr(){if(S.me){if(S.me.phone&&$('#ph'))$('#ph').value=S.me.phone;if(S.me.address&&$('#ad'))$('#ad').value=S.me.address;if(S.me.phone&&$('#pn'))$('#pn').value=S.me.phone}payBox()}
function addrVals(){
  const ad=$('#ad').value.trim(),ph=$('#ph').value.trim(),pm=$('#pm').value,okPh=v=>/^(\+?88)?01[3-9]\d{8}$/.test(v.replace(/[\s-]/g,''));
  if(!ad){toast('ডেলিভারি ঠিকানা দিন');return null}
  if(ph&&!okPh(ph)){toast('সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)');return null}
  if(!pm){toast('এই দোকান এখনো পেমেন্ট নম্বর দেয়নি');return null}
  if(pm==='cod')return {ad,ph,pm,pn:null,tx:null};
  const pn=$('#pn').value.trim(),tx=$('#tx').value.replace(/\s/g,'').toUpperCase();
  if(!okPh(pn)){toast('যে নম্বর থেকে টাকা পাঠিয়েছেন সেটা দিন (01XXXXXXXXX)');return null}
  if(!/^[A-Z0-9]{8,12}$/.test(tx)){toast('সঠিক ট্রানজ্যাকশন আইডি দিন (৮ থেকে ১২ অক্ষর, SMS-এ পাবেন)');return null}
  return {ad,ph,pm,pn:pn.replace(/[\s-]/g,''),tx};
}
const payErr=m=>/p_coupon|p_package/.test(m)?'কুপন/প্যাকেজ চালু হতে migration-9.sql চালাতে হবে':/p_trx_id|p_payer_number|function public\.\w+\(/.test(m)?'নতুন পেমেন্ট চালু হতে migration-7.sql চালাতে হবে':m;


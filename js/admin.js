/* ===== অ্যাডমিন প্যানেল ===== */
const AD={tab:'sel'};
const atab=t=>{AD.tab=t;if(S.page==='admin')render()};

/* ===================== অ্যাডমিন: পেমেন্ট, টাকা তোলা, মিল, ক্যাটাগরি, কুপন, সেটিংস, রিপোর্ট ===================== */
async function adPay(){
  const [o,t,r]=await Promise.all([sb.from('orders').select('id,order_no,created_at,buyer_name,total,payment_method,payment_status,trx_id,payer_number,status,platform_held,seller_id,sellers(shop_name)').in('payment_status',['trx_pending','refund_pending']).order('created_at',{ascending:false}).limit(200),
    sb.from('tiffin_subscriptions').select('id,created_at,buyer_name,total,payment_method,payment_status,trx_id,payer_number,status,platform_held,sellers(shop_name)').in('payment_status',['trx_pending','refund_pending']).order('created_at',{ascending:false}).limit(100),
    sb.from('orders').select('order_no,created_at,buyer_name,total,payment_method,payment_status,trx_id,commission,platform_held,sellers(shop_name)').order('created_at',{ascending:false}).limit(150)]);
  if(o.error)return `<div class="empty">${esc(o.error.message)}</div>`;
  const item=(x,k)=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${k==='order'?'অর্ডার #'+bn(x.order_no):'মিল সার্ভিস'} · ${esc((x.sellers||{}).shop_name||'')}</b><span>${PAY[x.payment_status]||''}</span></div>
    <div class="mute">${esc(x.buyer_name||'')} · ${dtS(x.created_at)} · ${x.platform_held?'টাকা পণ্যবাড়ির কাছে':'টাকা বিক্রেতার কাছে'}</div>${payInfo(x,'seller')}
    <div class="row" style="margin-top:8px">${x.payment_status==='trx_pending'&&(k==='sub'||x.status==='pending')?`<button class="btn sm" onclick="verifyM('${k}','${x.id}',true)">${ui('check')} পেমেন্ট মিলেছে</button><button class="btn red sm" onclick="verifyM('${k}','${x.id}',false)">TrxID মেলেনি</button>`:''}${x.payment_status==='refund_pending'?`<button class="btn sm" onclick="refundM('${k}','${x.id}','${esc(x.payer_number||'')}',${+x.total})">টাকা ফেরত দিয়েছি</button>`:''}</div></div>`;
  const pend=[...(o.data||[]).map(x=>item(x,'order')),...(t.data||[]).map(x=>item(x,'sub'))];
  return `<p class="mute">${platMode()?'টাকা পণ্যবাড়ির অ্যাকাউন্টে আসে: নিজের bKash/Nagad অ্যাপে TrxID মিলিয়ে কনফার্ম করুন।':'এখন টাকা সরাসরি বিক্রেতার কাছে যায়, বিক্রেতারাই যাচাই করেন। দরকার হলে আপনিও করতে পারেন। পণ্যবাড়ির অ্যাকাউন্টে নিতে "সেটিংস"-এ নম্বর দিন।'}</p>
  <h3 class="psec">যাচাই বা ফেরত বাকি (${bn(pend.length)})</h3>${pend.join('')||'<div class="empty">এখন কিছু বাকি নেই।</div>'}
  <h3 class="psec">সাম্প্রতিক পেমেন্ট</h3><div class="ptable"><table><thead><tr><th>তারিখ</th><th>অর্ডার</th><th>দোকান</th><th>টাকা</th><th>মাধ্যম</th><th>TrxID</th><th>অবস্থা</th><th>কমিশন</th></tr></thead><tbody>${(r.data||[]).map(x=>`<tr><td>${dS(x.created_at)}</td><td>#${bn(x.order_no)}</td><td>${esc((x.sellers||{}).shop_name||'')}</td><td>৳${bn(x.total)}</td><td>${PM[x.payment_method]||esc(x.payment_method||'')}</td><td class="mono">${esc(x.trx_id||'—')}</td><td>${PAY[x.payment_status]||''}</td><td>${+x.commission?'৳'+bn(x.commission):'—'}</td></tr>`).join('')}</tbody></table></div>`}
async function adOut(){
  if(!M9())return `<div class="empty">এই অংশ চালু করতে Supabase-এ <b>migration-9.sql</b> চালাতে হবে।</div>`;
  const {data,error}=await sb.from('seller_payouts').select('*,sellers(shop_name)').order('status').order('created_at',{ascending:false}).limit(300);
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  const pend=data.filter(x=>x.status==='pending'),done=data.filter(x=>x.status!=='pending');
  const it=x=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${x.kind==='withdraw'?'টাকা তোলা':'কমিশন শোধ'} · ${esc((x.sellers||{}).shop_name||'')}</b><b>৳${bn(x.amount)}</b></div>
    <div class="mute">${dtS(x.created_at)} · ${PM[x.method]} ${esc(x.account_number)}${x.trx_id?` · TrxID <span class="mono">${esc(x.trx_id)}</span>`:''}</div>
    ${x.status==='pending'?`<div class="row" style="margin-top:8px"><button class="btn sm" onclick="adPayoutM('${x.id}','${x.kind}',${+x.amount},'${esc(x.account_number)}','${x.method}')">${x.kind==='withdraw'?'টাকা পাঠিয়েছি':'টাকা পেয়েছি'}</button><button class="btn red sm" onclick="adPayoutNo('${x.id}')">বাতিল</button><button class="btn alt sm" onclick="adBal('${x.seller_id}')">ব্যালান্স দেখুন</button></div>`:`<span class="b ${x.status==='approved'?'ok':'al'}">${PST[x.status]}</span>${x.note?` <span class="mute">${esc(x.note)}</span>`:''}`}</div>`;
  return `<h3 class="psec">অপেক্ষমাণ (${bn(pend.length)})</h3>${pend.map(it).join('')||'<div class="empty">কোনো অনুরোধ বাকি নেই।</div>'}<h3 class="psec">আগের</h3>${done.map(it).join('')||'<div class="empty">এখনো কিছু নেই।</div>'}`}
async function adBal(sid){const {data,error}=await sb.rpc('seller_balance',{p_seller:sid});if(error)return toast(error.message);
  modal(`<h2>${esc((S.sellers.find(x=>x.id===sid)||{}).shop_name||'দোকান')}: ব্যালান্স</h2>${[['মোট বিক্রি','sales'],['কমিশন','commission'],['পণ্যবাড়ির কাছে জমা','held'],['তোলা (অপেক্ষমাণসহ)','withdrawn'],['কমিশন শোধ','dues_paid'],['ব্যালান্স','balance']].map(([t,k])=>`<div class="cksl ${k==='balance'?'tot':''}"><span>${t}</span><b>৳${bn((+data[k]).toFixed(0))}</b></div>`).join('')}`,1)}
function adPayoutM(id,kind,amt,num,m){modal(`<h2>${kind==='withdraw'?'বিক্রেতাকে টাকা পাঠিয়েছেন?':'কমিশন পেয়েছেন?'}</h2><p class="mute">${kind==='withdraw'?`${PM[m]} ${esc(num)} নম্বরে ৳${bn(amt)} পাঠিয়ে TrxID দিন।`:`নিজের অ্যাপে TrxID মিলিয়ে নিশ্চিত হোন যে ৳${bn(amt)} এসেছে।`}</p>
  ${kind==='withdraw'?'<label>আপনার পাঠানো টাকার TrxID</label><input id="at" style="text-transform:uppercase">':''}<label>নোট (ঐচ্ছিক)</label><input id="an">
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="adPayoutGo('${id}',true)">নিশ্চিত করুন</button></div>`,1)}
function adPayoutNo(id){modal(`<h2>অনুরোধ বাতিল</h2><label>কারণ</label><input id="an" placeholder="যেমন: TrxID মেলেনি"><div class="row" style="margin-top:12px"><button class="btn red" onclick="adPayoutGo('${id}',false)">বাতিল করুন</button></div>`,1)}
async function adPayoutGo(id,ok){const {error}=await sb.rpc('admin_decide_payout',{p_id:id,p_ok:ok,p_trx:($('#at')||{}).value||null,p_note:($('#an')||{}).value||null});if(error)return toast(error.message);closeM();toast('হয়ে গেছে, বিক্রেতাকে জানানো হয়েছে');render()}

async function adRefund(){
  const [o,t]=await Promise.all([sb.from('orders').select('id,order_no,created_at,updated_at,buyer_name,buyer_phone,total,payment_method,payment_status,payer_number,trx_id,status,platform_held,sellers(shop_name)').in('payment_status',['refund_pending','refunded']).order('created_at',{ascending:false}).limit(500),
    sb.from('tiffin_subscriptions').select('id,created_at,buyer_name,buyer_phone,total,payment_method,payment_status,payer_number,trx_id,status,platform_held,sellers(shop_name),tiffin_plans(title)').in('payment_status',['refund_pending','refunded']).order('created_at',{ascending:false}).limit(300)]);
  if(o.error)return `<div class="empty">${esc(o.error.message)}</div>`;
  const L=[...(o.data||[]).map(x=>({...x,k:'order',t:'অর্ডার #'+bn(x.order_no)})),...(t.data||[]).map(x=>({...x,k:'sub',t:'মিল সার্ভিস'+((x.tiffin_plans||{}).title?' · '+x.tiffin_plans.title:'')}))].sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const pend=L.filter(x=>x.payment_status==='refund_pending'),done=L.filter(x=>x.payment_status==='refunded'),sum=l=>l.reduce((a,x)=>a+ +x.total,0),f=AD.rf||'all';
  const pv=pend.filter(x=>f==='all'||(f==='plat'?x.platform_held:!x.platform_held));
  return `<p class="mute">বাতিল হওয়া পেইড অর্ডার, মেলেনি এমন অভিযোগে রিফান্ড, বা বাতিল সাবস্ক্রিপশনের টাকা এখানে আসে। টাকা পণ্যবাড়ির কাছে থাকলে আপনি ফেরত দেবেন, বিক্রেতার কাছে থাকলে বিক্রেতা দেবেন (দরকারে আপনিও "ফেরত দিয়েছি" চাপতে পারেন)।</p>
  <div class="pgrid">${statBox('clock',bn(pend.length),'ফেরত বাকি')}${statBox('lock',tk(sum(pend)),'ফেরত বাকি টাকা')}${statBox('check',bn(done.length),'ফেরত দেওয়া হয়েছে')}${statBox('flag',tk(sum(done)),'মোট ফেরত')}</div>
  <h3 class="psec">ফেরত বাকি</h3><div class="chips" style="margin-bottom:8px">${[['all','সব'],['plat','পণ্যবাড়ির কাছে'],['sel','বিক্রেতার কাছে']].map(([k,tt])=>`<button class="chip ${f===k?'on':''}" onclick="AD.rf='${k}';render()">${tt}</button>`).join('')}</div>
  ${pv.map(x=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${x.t} · ${esc((x.sellers||{}).shop_name||'')}</b><b>৳${bn(x.total)}</b></div>
    <div class="mute">${esc(x.buyer_name||'')} ${esc(x.buyer_phone||'')} · ${dtS(x.created_at)} · <b>${x.platform_held?'টাকা পণ্যবাড়ির কাছে':'টাকা বিক্রেতার কাছে'}</b></div>
    <div class="mute">ফেরত পাঠাবেন: ${PM[x.payment_method]||''} <b class="mono">${esc(x.payer_number||x.buyer_phone||'')}</b>${x.trx_id?` · আসল TrxID <span class="mono">${esc(x.trx_id)}</span>`:''}</div>
    <div class="row" style="margin-top:8px"><button class="btn sm" onclick="refundM('${x.k}','${x.id}','${esc(x.payer_number||x.buyer_phone||'')}',${+x.total})">${ui('check')} টাকা ফেরত দিয়েছি</button>${telBtn(x.buyer_phone)}</div></div>`).join('')||'<div class="empty">কোনো রিফান্ড বাকি নেই।</div>'}
  <h3 class="psec">ফেরত দেওয়া হয়েছে</h3>${done.length?`<div class="ptable"><table><thead><tr><th>তারিখ</th><th>কীসের</th><th>দোকান</th><th>ক্রেতা</th><th>টাকা</th><th>কার কাছে ছিল</th></tr></thead><tbody>${done.map(x=>`<tr><td>${dS(x.updated_at||x.created_at)}</td><td>${x.t}</td><td>${esc((x.sellers||{}).shop_name||'')}</td><td>${esc(x.buyer_name||'')}</td><td>৳${bn(x.total)}</td><td>${x.platform_held?'পণ্যবাড়ি':'বিক্রেতা'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">এখনো কিছু নেই।</div>'}`}
async function adMeal(){
  const v=AD.ms||'today',chips=[['today','আজকের ডেলিভারি'],['subs','সব সাবস্ক্রিপশন'],['pay','মিলের পেমেন্ট'],['plans','প্ল্যান']];
  const [q,pl]=await Promise.all([sb.from('tiffin_subscriptions').select('*,tiffin_plans(title,meal,delivery_time),sellers(shop_name)').order('created_at',{ascending:false}).limit(1000),sb.from('tiffin_plans').select('id',{head:true,count:'exact'})]);
  if(q.error)return `<div class="empty">${esc(q.error.message)}</div>`;
  const all=q.data,today=ymd(new Date()),act=all.filter(s=>s.status==='active'),tm=act.filter(s=>subDates(s,today,1).some(x=>x.date===today&&!x.skip)),m0=new Date();m0.setDate(1);m0.setHours(0,0,0,0);
  const rev=all.filter(s=>['paid','cod_collected','held'].includes(s.payment_status)&&new Date(s.created_at)>=m0).reduce((a,s)=>a+ +s.total,0),pend=all.filter(s=>['trx_pending','refund_pending','cod_pending'].includes(s.payment_status));
  const head=`<div class="pgrid">${statBox('tiffin',bn(act.length),'চলমান সাবস্ক্রিপশন')}${statBox('clock',bn(tm.length),'আজকের মিল')}${statBox('check',bn(tm.filter(s=>dayStat(s,today)==='delivered').length),'আজ পৌঁছেছে')}${statBox('flag',bn(pend.length),'পেমেন্ট বাকি')}${statBox('lock',tk(rev),'এই মাসে মিল সার্ভিসের আয়')}${statBox('store',bn(pl.count||0),'মোট প্ল্যান')}</div>
  <div class="chips" style="margin:12px 0">${chips.map(([k,t])=>`<button class="chip ${v===k?'on':''}" onclick="AD.ms='${k}';render()">${t}</button>`).join('')}</div>`;
  if(v==='today'){const g={};tm.forEach(s=>(g[s.plan_id]=g[s.plan_id]||[]).push(s));
    return head+(Object.keys(g).length?Object.values(g).map(l=>{const p=l[0].tiffin_plans||{},c={};l.forEach(s=>{const d=dayStat(s,today);c[d]=(c[d]||0)+1});
      return `<div class="mealgrp"><div class="row" style="justify-content:space-between"><b>${esc(p.title||'মিল')} · ${esc((l[0].sellers||{}).shop_name||'')}</b><span class="mute">${tm12(p.delivery_time)} · ${bn(l.length)} জন</span></div>
      <div style="margin:6px 0">${Object.entries(c).map(([k,n])=>`<span class="b ${DSTC[k]}">${DST[k]} ${bn(n)}</span>`).join('')}</div>
      <div class="ptable"><table><tbody>${l.map(s=>{const d=dayStat(s,today),nt=(s.day_notes||{})[today];return `<tr><td>${esc(s.buyer_name||'')}</td><td class="mute">${esc(s.delivery_address||'')}</td><td>${nt?`<span class="dnote">${esc(nt)}</span>`:''}</td><td><span class="b ${DSTC[d]}">${DST[d]}</span></td></tr>`}).join('')}</tbody></table></div></div>`}).join(''):'<div class="empty">আজ কোনো মিল ডেলিভারি নেই।</div>');}
  if(v==='subs'){const f=AD.mf||'active',l=f==='all'?all:all.filter(s=>s.status===f);
    return head+`<div class="chips" style="margin-bottom:8px">${[['active','চলছে'],['paused','বিরতিতে'],['completed','সম্পন্ন'],['cancelled','বাতিল'],['all','সব']].map(([k,t])=>`<button class="chip ${f===k?'on':''}" onclick="AD.mf='${k}';render()">${t} (${bn(k==='all'?all.length:all.filter(s=>s.status===k).length)})</button>`).join('')}</div>
    ${l.length?`<div class="ptable"><table><thead><tr><th>ক্রেতা</th><th>দোকান · প্ল্যান</th><th>সময়কাল</th><th>বেলা</th><th>টাকা</th><th>পেমেন্ট</th><th>অবস্থা</th></tr></thead><tbody>${l.map(s=>`<tr><td>${esc(s.buyer_name||'')}<div class="mute">${esc(s.buyer_phone||'')}</div></td><td>${esc((s.sellers||{}).shop_name||'')}<div class="mute">${esc((s.tiffin_plans||{}).title||'')}${s.package?' · '+PKG[s.package][0]:''}</div></td><td>${dS(s.start_date)} – ${dS(s.end_date)}</td><td>${bn(s.meals_count)}${(s.skip_dates||[]).length?`<div class="mute">বাদ ${bn(s.skip_dates.length)}</div>`:''}</td><td>৳${bn(s.total)}</td><td>${PAY[s.payment_status]||esc(s.payment_status)}</td><td><span class="b ${s.status==='active'?'ok':'wait'}">${TST[s.status]||s.status}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">এখানে কিছু নেই।</div>'}`;}
  if(v==='pay'){const paid=all.filter(s=>['paid','cod_collected','held','refunded'].includes(s.payment_status)).slice(0,100);
    return head+`<h3 class="psec">যাচাই বা ফেরত বাকি (${bn(pend.length)})</h3>${pend.map(s=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${esc((s.tiffin_plans||{}).title||'মিল')} · ${esc((s.sellers||{}).shop_name||'')}</b><span>${PAY[s.payment_status]||''}</span></div><div class="mute">${esc(s.buyer_name||'')} · ${dS(s.created_at)} · ${s.platform_held?'টাকা পণ্যবাড়ির কাছে':'টাকা বিক্রেতার কাছে'}</div>${payInfo(s,'seller')}
      <div class="row" style="margin-top:8px">${s.payment_status==='trx_pending'?`<button class="btn sm" onclick="verifyM('sub','${s.id}',true)">${ui('check')} পেমেন্ট মিলেছে</button><button class="btn red sm" onclick="verifyM('sub','${s.id}',false)">TrxID মেলেনি</button>`:''}${s.payment_status==='refund_pending'?`<button class="btn sm" onclick="refundM('sub','${s.id}','${esc(s.payer_number||'')}',${+s.total})">টাকা ফেরত দিয়েছি</button>`:''}</div></div>`).join('')||'<div class="empty">কিছু বাকি নেই।</div>'}
    <h3 class="psec">মিলে যাওয়া পেমেন্ট</h3><div class="ptable"><table><thead><tr><th>তারিখ</th><th>ক্রেতা</th><th>দোকান</th><th>টাকা</th><th>মাধ্যম</th><th>TrxID</th><th>অবস্থা</th><th>কমিশন</th></tr></thead><tbody>${paid.map(s=>`<tr><td>${dS(s.created_at)}</td><td>${esc(s.buyer_name||'')}</td><td>${esc((s.sellers||{}).shop_name||'')}</td><td>৳${bn(s.total)}</td><td>${PM[s.payment_method]||esc(s.payment_method)}</td><td class="mono">${esc(s.trx_id||'—')}</td><td>${PAY[s.payment_status]||''}</td><td>${+s.commission?'৳'+bn(s.commission):'—'}</td></tr>`).join('')}</tbody></table></div>`;}
  return head+await adPlans()}
async function adPlans(){
  const {data,error}=await sb.from('tiffin_plans').select('*,sellers(shop_name)').order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  return data.length?`<div class="grid">${data.map(p=>`<article class="card"><div class="cb"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(p.title)}</h3><span class="b ${p.is_active?'ok':'wait'}">${p.is_active?'চালু':'বন্ধ'}</span></div>
  <div class="mute">${esc((p.sellers||{}).shop_name||'')} · ${MEAL[p.meal]||''} · ${tm12(p.delivery_time)} · ${dayNames(p.days)}</div>
  <div class="price">৳${bn(p.price_per_meal)}/বেলা</div>${Array.isArray(p.packages)?`<div class="mute">প্যাকেজ: ${p.packages.map(k=>PKG[k][0]).join(', ')}</div>`:''}${p.menu?`<div class="mute">${esc(p.menu.slice(0,100))}</div>`:''}
  <div class="row" style="margin-top:auto"><button class="btn alt sm" onclick="adPlanTog('${p.id}',${!p.is_active})">${p.is_active?'বন্ধ করুন':'চালু করুন'}</button><button class="btn red sm" onclick="adPlanDel('${p.id}')">মুছুন</button></div></div></article>`).join('')}</div>`:'<div class="empty">কোনো মিল সার্ভিস প্ল্যান নেই।</div>'}
async function adPlanTog(id,v){const {error}=await sb.from('tiffin_plans').update({is_active:v}).eq('id',id);if(error)return toast(/policy|permission/.test(error.message)?'migration-9.sql চালাতে হবে':error.message);toast('হয়ে গেছে');await load()}
function adPlanDel(id){askM('প্ল্যান মুছবেন?','চলমান সাবস্ক্রিপশন থাকলে মোছা যাবে না, তখন বন্ধ করুন।','মুছুন',async()=>{const {error}=await sb.from('tiffin_plans').delete().eq('id',id);if(error)return toast(error.message);toast('মুছে ফেলা হয়েছে');await load()},true)}

function adCat(){
  return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><p class="mute" style="margin:0">প্রতিটি ক্যাটাগরি কোন ব্যবসার: মিল সার্ভিস (রান্না করা খাবার) না ঘরোয়া দোকান (কেক, আচার, হাতের কাজ)। বিক্রেতা পণ্য তোলার সময় নিজের ব্যবসার ক্যাটাগরিই দেখেন।</p>${M9()?'<button class="btn gold" onclick="catM()">+ নতুন ক্যাটাগরি</button>':''}</div>
  ${M9()?'':`<div class="note">ক্যাটাগরি বানাতে-বদলাতে migration-9.sql চালাতে হবে।</div>`}
  <div class="ptable"><table><thead><tr><th></th><th>নাম</th><th>ইংরেজি</th><th>ব্যবসা</th><th>পণ্য</th><th>ক্রম</th><th></th></tr></thead><tbody>${S.cats.map(c=>`<tr><td>${icon(c)}</td><td><b>${esc(c.name_bn)}</b></td><td>${esc(c.name_en||'')}</td><td>${c.biz==='meal'?'মিল সার্ভিস':c.biz==='shop'?'ঘরোয়া দোকান':'—'}</td><td>${bn(S.prods.filter(p=>p.category_id===c.id).length)}</td><td>${bn(c.sort_order??'')}</td><td>${M9()?`<button class="btn alt sm" onclick="catM(${c.id})">এডিট</button> <button class="btn red sm" onclick="catDel(${c.id})">মুছুন</button>`:''}</td></tr>`).join('')}</tbody></table></div>`}
function catM(id){const c=S.cats.find(x=>x.id===id)||{biz:'shop',sort_order:(S.cats.length+1)*10};
  modal(`<h2>${id?'ক্যাটাগরি এডিট':'নতুন ক্যাটাগরি'}</h2><label>বাংলা নাম</label><input id="cn" value="${esc(c.name_bn||'')}" placeholder="যেমন: ফ্রোজেন ফুড">
  <label>ইংরেজি নাম</label><input id="ce" value="${esc(c.name_en||'')}" placeholder="Frozen Food">
  <label>স্লাগ (ইংরেজি, ছোট হাতের, - দিয়ে)</label><input id="cs" value="${esc(c.slug||'')}" placeholder="frozen-food">
  <div class="row"><div style="flex:1"><label>কোন ব্যবসার</label><select id="cb"><option value="meal" ${c.biz==='meal'?'selected':''}>মিল সার্ভিস</option><option value="shop" ${c.biz!=='meal'?'selected':''}>ঘরোয়া দোকান</option></select></div><div style="flex:1"><label>ক্রম</label><input id="co" type="number" value="${c.sort_order??0}"></div></div>
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="catSave(${id||0})">সেভ করুন</button></div>`)}
async function catSave(id){const g=i=>$('#'+i).value.trim();const slug=(g('cs')||g('ce')).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  if(!g('cn'))return toast('বাংলা নাম দিন');if(!slug)return toast('ইংরেজি নাম বা স্লাগ দিন');
  const row={name_bn:g('cn'),name_en:g('ce')||null,slug,biz:g('cb'),sort_order:+g('co')||0};
  const {error}=id?await sb.from('categories').update(row).eq('id',id):await sb.from('categories').insert(row);if(error)return toast(error.message);closeM();toast('সেভ হয়েছে');await load()}
function catDel(id){const n=S.prods.filter(p=>p.category_id===id).length;if(n)return toast(`এই ক্যাটাগরিতে ${bn(n)}টা পণ্য আছে, আগে সেগুলো অন্য ক্যাটাগরিতে নিন`);
  askM('ক্যাটাগরি মুছবেন?','','মুছুন',async()=>{const {error}=await sb.from('categories').delete().eq('id',id);if(error)return toast(error.message);toast('মুছে ফেলা হয়েছে');await load()},true)}

async function adCpn(){if(!M9())return `<div class="empty">এই অংশ চালু করতে Supabase-এ <b>migration-9.sql</b> চালাতে হবে।</div>`;const {data,error}=await sb.from('coupons').select('*').order('created_at',{ascending:false});if(error)return `<div class="empty">${esc(error.message)}</div>`;
  return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><p class="mute" style="margin:0">সব দোকানের কুপন এখানে। আপনার বানানো কুপন সব দোকানে চলবে।</p><button class="btn gold" onclick="cpnM(true)">+ সব দোকানের কুপন</button></div>${cpnList(data,true)}`}

function adSetPage(){if(!M9())return `<div class="empty">এই অংশ চালু করতে Supabase-এ <b>migration-9.sql</b> চালাতে হবে।</div>`;const t=S.set;
  return `<div class="ckcard setcard" style="max-width:720px"><div class="ckh"><div><h3>সাধারণ</h3></div></div>
  <label>সাইটের নাম</label><input id="ws_n" value="${esc(t.site_name||'')}"><label>ট্যাগলাইন</label><input id="ws_t" value="${esc(t.tagline||'')}">
  <label>হোমে ঘোষণা (খালি রাখলে দেখাবে না)</label><textarea id="ws_no" rows="2" placeholder="যেমন: ঈদের ছুটিতে ১০-১৪ তারিখ ডেলিভারি বন্ধ">${esc(t.notice||'')}</textarea>
  <div class="row"><div style="flex:1"><label>সাপোর্ট ফোন</label><input id="ws_p" type="tel" value="${esc(t.support_phone||'')}" placeholder="01XXXXXXXXX"></div><div style="flex:1"><label>সাপোর্ট ইমেইল</label><input id="ws_e" type="email" value="${esc(t.support_email||'')}"></div></div></div>
  <div class="ckcard setcard" style="max-width:720px"><div class="ckh"><div><h3>পেমেন্ট আর কমিশন</h3><p class="mute">টাকা কার কাছে যাবে, কমিশন কত।</p></div></div>
  <label>ক্রেতার টাকা কার কাছে যাবে</label><div class="ckopts">${[['platform','পণ্যবাড়ির অ্যাকাউন্টে','অ্যাডমিন যাচাই করবেন; কমিশন কেটে বাকিটা বিক্রেতার ব্যালান্সে জমবে, বিক্রেতা টাকা তুলবেন।'],['seller','সরাসরি বিক্রেতার কাছে','বিক্রেতা যাচাই করবেন; কমিশন বিক্রেতা পণ্যবাড়িকে শোধ করবেন।']].map(([k,a,b])=>`<button type="button" class="ckopt ${t.payment_mode===k?'on':''}" data-v="${k}" onclick="this.parentNode.querySelectorAll('.ckopt').forEach(o=>o.classList.toggle('on',o===this))"><span class="cki">${ui(k==='platform'?'lock':'store')}</span><span><b>${a}</b><em>${b}</em></span><i></i></button>`).join('')}</div>
  <div class="row"><div style="flex:1"><label>পণ্যবাড়ির bKash নম্বর</label><input id="ws_bk" type="tel" value="${esc(t.platform_bkash||'')}" placeholder="01XXXXXXXXX"></div><div style="flex:1"><label>পণ্যবাড়ির Nagad নম্বর</label><input id="ws_ng" type="tel" value="${esc(t.platform_nagad||'')}" placeholder="01XXXXXXXXX"></div></div>
  <p class="mute" style="font-size:.85rem;margin:4px 0 0">"পণ্যবাড়ির অ্যাকাউন্টে" বাছলে অন্তত একটা নম্বর দিতে হবে। এই নম্বরে বিক্রেতারা কমিশনও শোধ করবেন।</p>
  <div class="row"><div style="flex:1"><label>কমিশন (%)</label><input id="ws_c" type="number" min="0" max="50" step="0.5" value="${+t.commission_pct||0}"></div><div style="flex:1"><label>কমপক্ষে কত টাকা তোলা যাবে (৳)</label><input id="ws_mw" type="number" min="0" value="${+t.min_withdraw||0}"></div></div>
  <label class="ck"><input type="checkbox" id="ws_cod" ${t.cod_enabled!==false?'checked':''}> ক্যাশ অন ডেলিভারি চালু (যে দোকান নিতে চায় সেটিংসে চালু করবে)</label></div>
  <button class="btn gold" onclick="adSetSave()">সেটিংস সেভ করুন</button>`}
async function adSetSave(){const g=i=>$('#'+i).value.trim(),nb=v=>v.replace(/[\s-]/g,'').replace(/^\+?88/,''),ok=v=>!v||/^01[3-9]\d{8}$/.test(v);
  const mode=($('.ckopt.on[data-v]')||{}).dataset.v||'seller',bk=nb(g('ws_bk')),ng=nb(g('ws_ng')),ph=nb(g('ws_p'));
  if(!ok(bk)||!ok(ng)||!ok(ph))return toast('নম্বরগুলো 01XXXXXXXXX আকারে দিন');if(mode==='platform'&&!bk&&!ng)return toast('পণ্যবাড়ির অ্যাকাউন্টে নিতে অন্তত একটা bKash/Nagad নম্বর দিন');
  const c=+g('ws_c');if(c<0||c>50)return toast('কমিশন ০ থেকে ৫০% এর মধ্যে দিন');
  const row={site_name:g('ws_n')||'পণ্যবাড়ি',tagline:g('ws_t')||null,notice:g('ws_no')||null,support_phone:ph||null,support_email:g('ws_e')||null,payment_mode:mode,platform_bkash:bk||null,platform_nagad:ng||null,commission_pct:c,min_withdraw:Math.max(0,+g('ws_mw')||0),cod_enabled:$('#ws_cod').checked,updated_at:new Date().toISOString()};
  const {error}=await sb.from('site_settings').update(row).eq('id',1);if(error)return toast(error.message);await loadSet();toast('সেটিংস সেভ হয়েছে');render()}

async function adRpt(){
  const [o,t]=await Promise.all([sb.from('orders').select('order_no,created_at,total,discount,status,payment_status,payment_method,commission,seller_id,order_items(title,quantity,unit_price)').order('created_at',{ascending:false}).limit(5000),
    sb.from('tiffin_subscriptions').select('created_at,total,payment_status,commission,seller_id').limit(3000)]);
  if(o.error)return `<div class="empty">${esc(o.error.message)}</div>`;
  const all=o.data||[],done=all.filter(x=>x.status==='completed'&&!['refunded','refund_pending','failed'].includes(x.payment_status)),subs=(t.data||[]).filter(x=>['paid','cod_collected'].includes(x.payment_status));
  const d0=new Date();d0.setHours(0,0,0,0);const w0=new Date(d0-6*864e5),m0=new Date(d0.getFullYear(),d0.getMonth(),1);
  const sum=(l,f,k='total')=>l.filter(x=>!f||new Date(x.created_at)>=f).reduce((a,x)=>a+(+x[k]||0),0);
  window._rpt=all;
  const days=[...Array(30)].map((_,k)=>{const d=new Date(d0-(29-k)*864e5),e=new Date(+d+864e5);return [d,done.filter(x=>{const c=new Date(x.created_at);return c>=d&&c<e}).reduce((a,x)=>a+ +x.total,0)]}),dm=Math.max(1,...days.map(x=>x[1]));
  const bySel={};done.forEach(x=>{bySel[x.seller_id]=(bySel[x.seller_id]||0)+ +x.total});subs.forEach(x=>{bySel[x.seller_id]=(bySel[x.seller_id]||0)+ +x.total});
  const ts=Object.entries(bySel).sort((a,b)=>b[1]-a[1]).slice(0,6),tsm=ts.length?ts[0][1]:1;
  const tp={};done.forEach(x=>(x.order_items||[]).forEach(i=>{const r=tp[i.title]||(tp[i.title]={q:0,v:0});r.q+=i.quantity;r.v+=i.quantity*(+i.unit_price||0)}));
  const tpl=Object.entries(tp).sort((a,b)=>b[1].v-a[1].v).slice(0,6),tpm=tpl.length?tpl[0][1].v:1;
  const st={};all.forEach(x=>st[x.status]=(st[x.status]||0)+1);const pm={};done.forEach(x=>pm[x.payment_method]=(pm[x.payment_method]||0)+ +x.total);
  return `<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="btn alt" onclick="rptCsv()">${ui('orders')} CSV ডাউনলোড</button></div>
  <div class="pgrid">${statBox('lock',tk(sum(done,d0)),'আজকের বিক্রি')}${statBox('clock',tk(sum(done,w0)),'গত ৭ দিন')}${statBox('star',tk(sum(done,m0)),'এই মাস')}${statBox('store',tk(sum(done)+sum(subs)),'মোট বিক্রি (মিলসহ)')}${statBox('flag',tk(sum(done,null,'commission')+sum(subs,null,'commission')),'মোট কমিশন আয়')}${statBox('flag',tk(sum(done,m0,'commission')+sum(subs,m0,'commission')),'এই মাসের কমিশন')}${statBox('orders',bn(all.length),'মোট অর্ডার')}${statBox('check',bn(done.length),'সম্পন্ন অর্ডার')}</div>
  <h3 class="psec">${ui('clock')} গত ৩০ দিনের বিক্রি</h3><div class="ebars e30">${days.map(([d,v])=>`<div><span style="height:${Math.round(v/dm*100)}%" title="${d.toLocaleDateString('bn-BD')} · ৳${bn(v)}"></span><em>${d.getDate()%5===0?bn(d.getDate()):''}</em></div>`).join('')}</div>
  <div class="rptgrid"><div><h3 class="psec">${ui('store')} বেশি বিক্রি করা দোকান</h3>${ts.map(([id,v])=>`<div class="ebar"><span class="et">${esc((S.sellers.find(x=>x.id===id)||{}).shop_name||'দোকান')}</span><span class="eb"><i style="width:${Math.round(v/tsm*100)}%"></i></span><span class="ev">৳${bn(v)}</span></div>`).join('')||'<p class="mute">এখনো নেই।</p>'}</div>
  <div><h3 class="psec">${ui('star')} বেশি বিক্রি পণ্য</h3>${tpl.map(([n,x])=>`<div class="ebar"><span class="et">${esc(n)}</span><span class="eb"><i style="width:${Math.round(x.v/tpm*100)}%"></i></span><span class="ev">${bn(x.q)}টা · ৳${bn(x.v)}</span></div>`).join('')||'<p class="mute">এখনো নেই।</p>'}</div></div>
  <div class="rptgrid"><div><h3 class="psec">অর্ডারের অবস্থা</h3>${Object.entries(st).map(([k,v])=>`<div class="cksl"><span>${ST[k]||k}</span><b>${bn(v)}</b></div>`).join('')}</div>
  <div><h3 class="psec">পেমেন্টের মাধ্যম (সম্পন্ন)</h3>${Object.entries(pm).map(([k,v])=>`<div class="cksl"><span>${PM[k]||(k==="undefined"?"—":k)}</span><b>৳${bn(v)}</b></div>`).join('')||'<p class="mute">এখনো নেই।</p>'}</div></div>`}
function rptCsv(){const l=window._rpt||[],q=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  const csv='﻿'+[['order_no','date','shop','total','discount','status','payment_method','payment_status','commission'].join(',')].concat(l.map(x=>[x.order_no,x.created_at,(S.sellers.find(s=>s.id===x.seller_id)||{}).shop_name,x.total,x.discount,x.status,x.payment_method,x.payment_status,x.commission].map(q).join(','))).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='ponnobari-orders.csv';a.click()}

async function admin(){
  if(!S.user)return `<div class="empty"><button class="btn" onclick="authM()">লগইন করুন</button></div>`;
  if(!S.admin)return '<div class="empty">এই পেজ শুধু অ্যাডমিনের জন্য।</div>';
  const body=AD.tab==='new'?await adNew():AD.tab==='usr'?await adUsers():AD.tab==='ord'?await adOrders():AD.tab==='prd'?await adProds():AD.tab==='rev'?await adReviewsAll():AD.tab==='rep'?await adReports():AD.tab==='bc'?bcForm():AD.tab==='pay'?await adPay():AD.tab==='out'?await adOut():AD.tab==='meal'?await adMeal():AD.tab==='cat'?adCat():AD.tab==='cpn'?await adCpn():AD.tab==='set'?adSetPage():AD.tab==='rpt'?await adRpt():AD.tab==='rfd'?await adRefund():await adSellers();
  return `<h2 class="sec" style="margin-top:0">${ui('admin')} অ্যাডমিন প্যানেল</h2>
  <div class="chips">${[['rpt','রিপোর্ট'],['sel','সব দোকান'],['usr','ইউজার'],['ord','অর্ডার'],['pay','পেমেন্ট'],['out','টাকা তোলা ও কমিশন'],['rfd','রিফান্ড'],['rep','অভিযোগ'],['prd','পণ্য'],['meal','মিল সার্ভিস'],['cat','ক্যাটাগরি'],['cpn','কুপন'],['rev','রিভিউ'],['bc','ঘোষণা'],['set','সেটিংস'],['new','+ নতুন দোকান চালু']].map(([k,v])=>`<button class="chip ${AD.tab===k?'on':''}" onclick="atab('${k}')">${v}</button>`).join('')}</div>${body}`;
}
async function adSellers(){
  const {data,error}=await sb.from('sellers').select('*').order('created_at',{ascending:false});
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  if(!data.length)return '<div class="empty">কোনো দোকান নেই।</div>';
  return data.map(x=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${ui('store')} ${esc(x.shop_name)} · ${esc(x.area||'')}</b>
    <span>${badges(x)}<span class="b ${x.is_active?'ok':'wait'}">${x.is_active?'চালু':'বন্ধ'}</span></span></div>
    ${M9()?`<div class="mute" style="font-size:.86rem">${bizOf(x).map(k=>(BIZ.find(b=>b[0]===k)||[])[1]).filter(Boolean).join(' + ')}${x.accepts_cod?' · ক্যাশ অন ডেলিভারি নেয়':''} · <a href="#" onclick="adBal('${x.id}');return false">ব্যালান্স</a></div>`:''}
    <div class="row" style="margin-top:8px"><button class="btn" onclick="adVerify('${x.id}','${x.verification_status==='verified'?'pending':'verified'}')">${x.verification_status==='verified'?'ভেরিফাই বাতিল':'ভেরিফাই করুন'}</button>
    <label class="row" style="gap:6px">হাইজিন <select id="hy_${x.id}" onchange="adVerify('${x.id}','${esc(x.verification_status)}',+this.value)">${[0,1,2,3,4,5].map(n=>`<option value="${n}" ${n==+x.hygiene_score?'selected':''}>${bn(n)}/৫</option>`).join('')}</select></label>
    ${x.verification_status!=='rejected'?`<button class="btn red" onclick="adVerify('${x.id}','rejected')">বাতিল (রিজেক্ট)</button>`:''}<button class="btn alt" onclick="openShop('${x.id}')">দেখুন</button><button class="btn alt" onclick="adSet('${x.id}',{is_active:${!x.is_active}})">${x.is_active?'দোকান বন্ধ করুন':'দোকান চালু করুন'}</button></div></div>`).join('');
}
/* ভেরিফিকেশন ও হাইজিন স্কোর — ডাটাবেস ফাংশন দিয়ে, বিক্রেতাকে নোটিফিকেশনও যায় */
async function adVerify(id,status,hy){
  const {error}=await sb.rpc('admin_set_seller_verification',{p_seller_id:id,p_status:status,p_hygiene_score:hy??null});
  if(error)return toast(error.message);
  toast('হয়ে গেছে');await load();
}
async function adSet(id,patch){
  const {error}=await sb.from('sellers').update(patch).eq('id',id);
  if(error)return toast(error.message);
  toast('হয়ে গেছে');await load();
}
async function adNew(){
  const [pr,sl]=await Promise.all([sb.from('profiles').select('id,full_name,phone,area').order('created_at',{ascending:false}),sb.from('sellers').select('id')]);
  if(pr.error)return `<div class="empty">${esc(pr.error.message)}</div>`;
  const have=new Set((sl.data||[]).map(x=>x.id)),us=pr.data.filter(u=>!have.has(u.id));
  if(!us.length)return '<div class="empty">দোকান চালু করার মতো নতুন ইউজার নেই। সেলারকে আগে সাইন আপ করতে বলুন।</div>';
  return `<div class="ord" style="max-width:520px"><div class="md" style="padding:0;max-height:none">
  <label>কোন ইউজারের জন্য দোকান</label><select id="au">${us.map(u=>`<option value="${u.id}">${esc(u.full_name||'নামহীন')} ${u.phone?'· '+esc(u.phone):''}</option>`).join('')}</select>
  <label>দোকানের নাম</label><input id="an"><label>গল্প</label><textarea id="as" rows="2"></textarea>
  <label>এলাকা</label><select id="aa">${areaOpts()}</select>
  <label>ঠিকানা</label><input id="ad"><label>ডেলিভারি সীমা (কিমি)</label><input id="ar" type="number" value="5" min="1">
  <label>ডেলিভারি খরচ (৳)</label><input id="af" type="number" value="40" min="0">
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="adCreate()">দোকান চালু করুন</button></div></div></div>`;
}
async function adCreate(){
  const g=i=>$('#'+i).value.trim(),a=g('aa');
  if(!g('an'))return toast('দোকানের নাম দিন');
  const {error}=await sb.from('sellers').insert({id:g('au'),shop_name:g('an'),story:g('as')||null,area:a,address:g('ad')||null,lat:ALLA[a][0],lng:ALLA[a][1],
    delivery_radius_km:+g('ar'),delivery_fee:+g('af'),cover_emoji:'🏪',verification_status:'verified',is_active:true});
  if(error)return toast(error.message);
  toast('দোকান চালু হয়েছে');AD.tab='sel';await load();
}


/* ===== অ্যাডমিন: ইউজার, অর্ডার, পণ্য, রিভিউ ===== */
async function adUsers(){
  const [pr,sl]=await Promise.all([sb.from('profiles').select('id,full_name,phone,area,is_admin,created_at').order('created_at',{ascending:false}),sb.from('sellers').select('id,shop_name')]);
  if(pr.error)return `<div class="empty">${esc(pr.error.message)}</div>`;
  const shop=Object.fromEntries((sl.data||[]).map(x=>[x.id,x.shop_name])),q=(AD.q||'').toLowerCase();
  const l=pr.data.filter(u=>!q||[u.full_name,u.phone,u.area,shop[u.id]].join(' ').toLowerCase().includes(q));
  return `<input class="adq" placeholder="নাম, ফোন বা দোকান দিয়ে খুঁজুন" value="${esc(AD.q||'')}" oninput="AD.q=this.value;clearTimeout(AD.t);AD.t=setTimeout(render,250)" id="adq">
  <p class="mute">${bn(l.length)} জন ইউজার</p>`+l.map(u=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${ui('user')} ${esc(u.full_name||'নামহীন')}</b>
    <span>${shop[u.id]?`<span class="b ok">${ui('store')} ${esc(shop[u.id])}</span>`:'<span class="b">ক্রেতা</span>'}${u.is_admin?`<span class="b wait">${ui('admin')} অ্যাডমিন</span>`:''}</span></div>
    <div class="mute">${u.phone?ui('phone')+' '+esc(u.phone)+' · ':''}${esc(u.area||'এলাকা দেয়নি')} · যোগ দিয়েছেন ${new Date(u.created_at).toLocaleDateString('bn-BD',{dateStyle:'medium'})}</div>
    ${u.id!==S.user.id?`<div class="row" style="margin-top:8px"><button class="btn alt" onclick="adMkAdmin('${u.id}',${!u.is_admin})">${u.is_admin?'অ্যাডমিন থেকে সরান':'অ্যাডমিন বানান'}</button></div>`:''}</div>`).join('');
}
function adMkAdmin(id,v){askM(v?'এই ইউজারকে অ্যাডমিন বানাবেন?':'অ্যাডমিন অনুমতি সরাবেন?',v?'অ্যাডমিন সব দোকান, অর্ডার আর ইউজার নিয়ন্ত্রণ করতে পারবেন।':'',v?'হ্যাঁ, বানান':'হ্যাঁ, সরান',async()=>{
  const {error}=await sb.rpc('admin_set_admin',{p_user:id,p_value:v});if(error)return toast(error.message);toast('হয়ে গেছে');render()},!v)}
async function adOrders(){
  let q=sb.from('orders').select('*,order_items(*),sellers(shop_name)').order('created_at',{ascending:false}).limit(100);
  if(AD.st)q=q.eq('status',AD.st);
  const {data,error}=await q;
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  return `<div class="chips">${[['','সব'],...Object.entries(ST)].map(([k,v])=>`<button class="chip ${(AD.st||'')===k?'on':''}" onclick="AD.st='${k}';render()">${v}</button>`).join('')}</div>`+
  (data.length?data.map(o=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>#${bn(o.order_no)} · ${esc(o.buyer_name||'ক্রেতা')} → ${esc(o.sellers&&o.sellers.shop_name||'দোকান')}</b><span class="b ok">${ST[o.status]||esc(o.status)}</span></div>
    ${o.order_items.map(i=>`<div class="mute">${esc(i.title)} × ${bn(i.quantity)}</div>`).join('')}
    <div>মোট <b>${tk(o.total)}</b> · ${PAY[o.payment_status]||''} · ${new Date(o.created_at).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'short'})}</div>
    ${payInfo(o,'admin')}
    ${!['completed','cancelled'].includes(o.status)?`<div class="row" style="margin-top:8px"><button class="btn red" onclick="adCancel('${o.id}')">অর্ডার বাতিল (টাকা ফেরত)</button></div>`:''}</div>`).join(''):'<div class="empty">কোনো অর্ডার নেই।</div>');
}
function adCancel(id){askM('অর্ডারটি বাতিল করবেন?','অনলাইনে দেওয়া টাকা ক্রেতাকে ফেরত যাবে, দুই পক্ষই নোটিফিকেশন পাবেন।','হ্যাঁ, বাতিল',async()=>{
  const {error}=await sb.rpc('set_order_status',{p_order_id:id,p_status:'cancelled'});if(error)return toast(error.message);toast('অর্ডার বাতিল হয়েছে');render()},1)}
async function adProds(){
  const {data,error}=await sb.from('products').select('id,title,price,unit,image_url,is_available,seller_id,sellers(shop_name)').order('created_at',{ascending:false}).limit(200);
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  return data.length?data.map(p=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${esc(p.title)}</b><span class="b ${p.is_available?'ok':'wait'}">${p.is_available?'চালু':'বন্ধ'}</span></div>
    <div class="mute">${esc(p.sellers&&p.sellers.shop_name||'')} · ${tk(p.price)}${p.unit?' / '+esc(p.unit):''}</div>
    <div class="row" style="margin-top:8px"><button class="btn red" onclick="adDelProd('${p.id}')">পণ্য সরিয়ে দিন</button></div></div>`).join(''):'<div class="empty">কোনো পণ্য নেই।</div>';
}
function adDelProd(id){askM('পণ্যটি সরিয়ে দেবেন?','বিক্রেতা নোটিফিকেশন পাবেন।','হ্যাঁ, সরান',async()=>{
  const {error}=await sb.from('products').delete().eq('id',id);if(error)return toast(error.message);toast('পণ্য সরানো হয়েছে');await load()},1)}
async function adReviews(){
  const {data,error}=await sb.from('reviews').select('*,sellers(shop_name)').order('created_at',{ascending:false}).limit(100);
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  return data.length?data.map(r=>`<div class="ord"><div class="row" style="justify-content:space-between"><b>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)} · ${esc(r.sellers&&r.sellers.shop_name||'')}</b><span class="mute">${esc(r.reviewer_name||'ক্রেতা')}</span></div>
    ${r.comment?`<div>${esc(r.comment)}</div>`:''}<div class="row" style="margin-top:8px"><button class="btn red" onclick="adDelRev('${r.id}')">রিভিউ মুছুন</button></div></div>`).join(''):'<div class="empty">কোনো রিভিউ নেই।</div>';
}
async function adReviewsAll(){const shop=await adReviews();if(!M9())return shop;
  const {data}=await sb.from('product_reviews').select('*').order('created_at',{ascending:false}).limit(150);const l=data||[];
  return `<h3 class="psec">${ui('store')} দোকানের রিভিউ</h3>${shop}<h3 class="psec">${ui('star')} পণ্যের রিভিউ (${bn(l.length)})</h3>${l.length?l.map(r=>{const pr=S.prods.find(x=>x.id===r.product_id)||{};return `<div class="ord"><div class="row" style="justify-content:space-between"><b>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)} · ${esc(pr.title||'পণ্য')}</b><span class="mute">${esc(r.reviewer_name||'ক্রেতা')} · ${esc((S.sellers.find(x=>x.id===pr.seller_id)||{}).shop_name||'')}</span></div>${r.comment?`<div>${esc(r.comment)}</div>`:''}<div class="row" style="margin-top:8px"><button class="btn red" onclick="adDelPRev('${r.id}')">রিভিউ মুছুন</button></div></div>`}).join(''):'<div class="empty">কোনো পণ্যের রিভিউ নেই।</div>'}`}
function adDelPRev(id){askM('পণ্যের রিভিউটি মুছবেন?','','হ্যাঁ, মুছুন',async()=>{const {error}=await sb.from('product_reviews').delete().eq('id',id);if(error)return toast(error.message);toast('রিভিউ মুছে ফেলা হয়েছে');await loadSet();render()},1)}
function adDelRev(id){askM('রিভিউটি মুছবেন?','ক্রেতা নোটিফিকেশন পাবেন আর দোকানের রেটিং আবার হিসাব হবে।','হ্যাঁ, মুছুন',async()=>{
  const {error}=await sb.from('reviews').delete().eq('id',id);if(error)return toast(error.message);toast('রিভিউ মুছে ফেলা হয়েছে');await load()},1)}


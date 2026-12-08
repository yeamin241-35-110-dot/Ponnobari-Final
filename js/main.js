/* ===== নোটিফিকেশন ===== */
/* ডাটাবেসের লিংক (/seller/orders, /orders ...) থেকে সঠিক পেজে যাওয়া */
function notifGo(link){
  const l=link||'';
  if(l.startsWith('/seller')){if(mode()!=='seller')return toast('এটা দেখতে বিক্রেতা হিসেবে লগইন করুন');SD.tab=l.includes('order')?'ord':l.includes('tiffin')||l.includes('meal')?'tif':SD.tab;return go('seller')}
  if(l.startsWith('/meal')||l.startsWith('/tiffin'))return go('tiffin');
  if(l.startsWith('/orders'))return go('orders');
  if(l.startsWith('/requests'))return go('req');
  if(l.startsWith('/admin')){if(mode()!=='admin')return toast('এটা দেখতে অ্যাডমিন হিসেবে লগইন করুন');AD.tab=l.includes('report')?'rep':'sel';return go('admin')}
  if(l.startsWith('/profile')){PF.tab='info';return go('profile')}
}
async function openNotif(id,link){
  const n=(S.nlist||[]).find(x=>x.id===id);
  if(n&&!n.is_read){await sb.from('notifications').update({is_read:true}).eq('id',id);S.unread=Math.max(0,S.unread-1);n.is_read=true}
  if(link&&link!=='/notif')notifGo(link);else render();
}
async function delNotif(id){
  const {error}=await sb.from('notifications').delete().eq('id',id);
  if(error)return toast(error.message);
  await whoami();render();
}
function ago(t){const s=(Date.now()-new Date(t))/1e3;if(s<60)return 'এইমাত্র';if(s<3600)return bn(Math.floor(s/60))+' মিনিট আগে';if(s<86400)return bn(Math.floor(s/3600))+' ঘণ্টা আগে';if(s<604800)return bn(Math.floor(s/86400))+' দিন আগে';return new Date(t).toLocaleDateString('bn-BD',{dateStyle:'medium'})}
function nGroups(l){const d0=new Date();d0.setHours(0,0,0,0);const y0=new Date(d0-864e5),g=[['আজ',[]],['গতকাল',[]],['আগে',[]]];l.forEach(n=>{const t=new Date(n.created_at);g[t>=d0?0:t>=y0?1:2][1].push(n)});return g.filter(x=>x[1].length)}
function nIcon(n){const t=(n.title||'')+(n.link||'');return /📢/.test(t)?'bell':/রিভিউ/.test(t)?'star':/মিল|টিফিন|meal|tiffin/.test(t)?'tiffin':/অফার|রিকোয়েস্ট|request/.test(t)?'req':/দোকান|ভেরিফাই|admin/.test(t)?'store':/অর্ডার|order/.test(t)?'orders':/স্বাগত|অ্যাডমিন|profile/.test(t)?'user':'bell'}
async function notifList(limit){
  let q=sb.from('notifications').select('*').eq('user_id',S.user.id).order('created_at',{ascending:false}).limit(limit||100);
  if(S.nf==='unread')q=q.eq('is_read',false);
  const {data,error}=await q;
  if(error)return `<div class="empty">${esc(error.message)}</div>`;
  S.nlist=data;
  return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="chips" style="margin:0"><button class="chip ${S.nf!=='unread'?'on':''}" onclick="S.nf='';render()">সব</button><button class="chip ${S.nf==='unread'?'on':''}" onclick="S.nf='unread';render()">না-পড়া${S.unread?' ('+bn(S.unread)+')':''}</button></div>
    <span class="row">${S.unread?`<button class="btn alt" onclick="readAll()">${ui('check')} সব পড়া হয়েছে</button>`:''}${data.some(n=>n.is_read)?`<button class="btn alt" onclick="clearRead()">পড়া গুলো মুছুন</button>`:''}</span></div>`+
  (data.length?nGroups(data).map(([g,l])=>`<h4 class="ngrp">${g}</h4>`+l.map(n=>`<div class="nitem nt-${nIcon(n)} ${n.is_read?'':'unread'}"><button class="nmain" onclick="openNotif('${n.id}','${esc(n.link||'')}')"><i>${ui(nIcon(n))}</i><span><b>${esc(n.title)}</b>${n.body?`<span class="nbody">${esc(n.body)}</span>`:''}<span class="mute nt">${ago(n.created_at)}</span></span></button>
    <button class="ndel" onclick="delNotif('${n.id}')" aria-label="মুছুন" title="মুছুন">×</button></div>`).join('')).join(''):`<div class="empty">${S.nf==='unread'?'সব নোটিফিকেশন পড়া হয়ে গেছে।':'কোনো নোটিফিকেশন নেই।'}</div>`)+
  (limit&&data.length>=limit?`<div class="row" style="justify-content:center;margin-top:10px"><button class="btn alt" onclick="go('notif')">সব নোটিফিকেশন দেখুন</button></div>`:'');
}
async function notifPage(){
  if(!S.user)return `<div class="empty"><button class="btn" onclick="authM()">লগইন করুন</button></div>`;
  return `<h2 class="sec" style="margin-top:0">${ui('bell')} নোটিফিকেশন</h2>`+await notifList();
}
async function readAll(){
  const {error}=await sb.from('notifications').update({is_read:true}).eq('user_id',S.user.id).eq('is_read',false);
  if(error)return toast(error.message);
  await whoami();render();
}
async function clearRead(){
  const {error}=await sb.from('notifications').delete().eq('user_id',S.user.id).eq('is_read',true);
  if(error)return toast(error.message);
  toast('পড়া নোটিফিকেশন মুছে ফেলা হয়েছে');render();
}
/* নতুন নোটিফিকেশন: রিয়েলটাইমে আসে, না পেলে প্রতি ৩০ সেকেন্ডে দেখে নেয় */
let nChan=null;
function watchNotif(){
  try{if(nChan){sb.removeChannel(nChan);nChan=null}}catch(_){}
  if(!S.user)return;
  try{nChan=sb.channel('nt_'+S.user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'user_id=eq.'+S.user.id},p=>newNotif(p.new)).subscribe()}catch(_){}
}
function newNotif(n){
  S.unread=(S.unread||0)+1;hdr();
  if(n&&n.title)toast('🔔 '+n.title);
  const isOrd=n&&n.title&&/^নতুন অর্ডার|অভিযোগ|মিল সার্ভিস সাবস্ক্রিপশন/.test(n.title);
  if(isOrd&&mode()==='seller'){if(soundOn())beep();refreshPend();
    if(document.hidden&&'Notification' in window&&Notification.permission==='granted')try{new Notification('পণ্যবাড়ি: '+n.title,{body:n.body||'',tag:'pb-'+(n.id||Date.now())})}catch(_){}}
  if(['notif','profile','orders','seller','tiffin','req','admin'].includes(S.page)&&!document.querySelector('#mdl .md'))render();
}
setInterval(async()=>{
  if(!S.user||document.hidden)return;
  const u=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',S.user.id).eq('is_read',false);
  if(u.error)return;
  const c=u.count||0;
  if(c>(S.unread||0)){const l=await sb.from('notifications').select('title').eq('user_id',S.user.id).eq('is_read',false).order('created_at',{ascending:false}).limit(1);S.unread=c-1;newNotif(l.data&&l.data[0])}
  else if(c!==S.unread){S.unread=c;hdr()}
},30000);

async function render(){
  hdr();
  const app=$('#app');
  let html;
  if(S.page==='orders')html=await orders();else if(S.page==='seller')html=await seller();else if(S.page==='admin')html=await admin();else if(S.page==='req')html=await reqPage();else if(S.page==='notif')html=await notifPage();else if(S.page==='shop')html=await shopPage();else if(S.page==='tiffin')html=await tiffinPage();else if(S.page==='profile')html=await profilePage();else if(S.page==='product')html=await productPage();else html=home();
  const key=[S.page,S.view,S.cat,S.scat,SD.tab].join();
  const ae=document.activeElement,fid=ae&&ae.id&&app.contains(ae)?ae.id:'',sel=fid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null;
  if(!history.state)history.replaceState({pg:S.page,shop:S.shop||null,d:NAVD},'');
  app.innerHTML=backBar()+(S.page==='home'&&S.set&&S.set.notice?`<div class="sitenote">${ui('bell')} <span>${esc(S.set.notice)}</span></div>`:'')+html;
  if(document.getElementById('h3d'))H3D.mount();
  if(fid){const e=document.getElementById(fid);if(e){e.focus({preventScroll:true});if(sel)try{e.setSelectionRange(...sel)}catch(_){}}}
  const page=key.split(',')[0];
  if(page!==lastKey.split(',')[0])scrollTo({top:0,behavior:'instant'});
  if(key!==lastKey&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    const ez='cubic-bezier(.2,.7,.2,1)';
    if(page!==lastKey.split(',')[0]){
      const dx=S.navDir==='b'?-14:14,tg=page==='shop'?(app.querySelector('.shopfs')||app):app;
      tg.animate([{opacity:0,transform:`translateX(${dx}px)`},{opacity:1,transform:'none'}],{duration:260,easing:ez});
      [...app.querySelectorAll('.grid>*,.pgrid>*,.ord,.mealgrp,.ckcard')].filter(e=>e.getBoundingClientRect().top<innerHeight).slice(0,14).forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,delay:60+i*35,easing:ez,fill:'backwards'}));
    }else{let els=[],e=app.querySelector('.chips');while(e&&(e=e.nextElementSibling))els.push(e);if(!els.length)els=[app];
      els.forEach(e=>e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220,easing:ez}))}
  }
  lastKey=key;S.navDir='';
  document.body.style.overflow=S.page==='shop'?'hidden':'';
}

async function whoami(){
  S.admin=false;S.isSeller=false;S.unread=0;if(!S.user){S.fav=null;S.me=null;S.mode='buyer';if(['seller','admin','profile','notif'].includes(S.page))S.page='home'}
  if(S.user){
    const [a,b]=await Promise.all([sb.from('profiles').select('is_admin').eq('id',S.user.id).maybeSingle(),sb.from('sellers').select('id').eq('id',S.user.id).maybeSingle()]);
    S.admin=!!(a.data&&a.data.is_admin);S.isSeller=!!b.data;
    const pe=lsGet('pb_role_email'),em=(S.user.email||'').toLowerCase();
    let pend=S.pendRole||(pe&&pe.email===em&&!lsGet('pb_mode_'+S.user.id)?pe.role:null);
    let m=pend||lsGet('pb_mode_'+S.user.id)||(S.user.user_metadata||{}).role||(S.admin?'admin':S.isSeller?'seller':'buyer');
    if(m==='admin'&&!S.admin){if(pend)toast('এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই, ক্রেতা হিসেবে লগইন হয়েছে');m='buyer'}
    saveMode(m);
    if(pend){S.pendRole=null;lsSet('pb_role_email',null);S.page=m==='seller'?'seller':m==='admin'?'admin':'home';if(m==='seller')SD.tab=S.isSeller?'ord':'prod';if(m==='admin')AD.tab='sel'}
    await loadMe();await loadFavs();if(S.isSeller)refreshPend();
    const ta=(S.user.user_metadata||{}).terms_accepted_at;if(S.meRaw&&'terms_accepted_at' in S.meRaw&&!S.meRaw.terms_accepted_at&&ta)sb.from('profiles').update({terms_accepted_at:ta}).eq('id',S.user.id).then(()=>{});
    const u=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',S.user.id).eq('is_read',false);S.unread=u.count||0;
  }
  if((S.user&&S.user.id)!==S.nUid){S.nUid=S.user&&S.user.id;watchNotif()}
  hdr();
}
sb.auth.onAuthStateChange((_e,s)=>{S.user=s?s.user:null;if(_e==='PASSWORD_RECOVERY')setTimeout(newPwM,400);hdr();setTimeout(async()=>{await whoami();if(['home','orders','seller','admin','req','notif','profile','tiffin'].includes(S.page))render();if(!S.user&&S.fromProf){S.fromProf=false;S.loc=null;S.area='';S.dist=null;render()}},0)});
load().catch(e=>{$('#app').innerHTML='<div class="empty">ইন্টারনেট বা Supabase-এ পৌঁছানো যাচ্ছে না।<br><small>'+esc(e.message)+'</small></div>'});

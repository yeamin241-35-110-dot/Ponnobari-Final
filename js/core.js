const sb = supabase.createClient('https://ifoeqdmsvmldqbvbecrq.supabase.co', 'sb_publishable_OBf6Xuayx41PDcEf184UwA_H0-zb1mv');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bn = n => Number(n).toLocaleString('bn-BD');
/* ক্যাম্পাসভিত্তিক এলাকা: DIU আর JU। লোকেশন আনুমানিক, দোকানি চাইলে সঠিক লোকেশন দিতে পারেন */
const CAMPUS={'ড্যাফোডিল ইন্টারন্যাশনাল ইউনিভার্সিটি (DIU)':['ড্যাফোডিল স্মার্ট সিটি (DIU)','খাগান','বিরুলিয়া','আশুলিয়া'],'জাহাঙ্গীরনগর বিশ্ববিদ্যালয় (JU)':['জাহাঙ্গীরনগর ক্যাম্পাস (JU)','প্রান্তিক গেট','ইসলামনগর','সাভার']};
const AREAS = {'ড্যাফোডিল স্মার্ট সিটি (DIU)':[23.8770,90.3208],'খাগান':[23.8745,90.3125],'বিরুলিয়া':[23.8560,90.3330],'আশুলিয়া':[23.894,90.275],'জাহাঙ্গীরনগর ক্যাম্পাস (JU)':[23.8813,90.2676],'প্রান্তিক গেট':[23.8865,90.2700],'ইসলামনগর':[23.8775,90.2615],'সাভার':[23.8583,90.2667]};
/* আগের এলাকা: পুরোনো দোকান/প্রোফাইলের দূরত্ব হিসাবের জন্য রাখা, তালিকায় দেখায় না */
const AREA_OLD={'মিরপুর':[23.8069,90.3687],'উত্তরা':[23.8759,90.3795],'মোহাম্মদপুর':[23.7586,90.3589],'ধানমন্ডি':[23.7461,90.3742]};
const ALLA={...AREAS,...AREA_OLD};
/* এলাকার ড্রপডাউন: ক্যাম্পাস অনুযায়ী ভাগ করা; পুরোনো এলাকা থাকলে সেটাও দেখায় যাতে চুপচাপ বদলে না যায় */
function areaOpts(cur){return Object.entries(CAMPUS).map(([c,l])=>`<optgroup label="${c}">${l.map(a=>`<option ${a===cur?'selected':''}>${a}</option>`).join('')}</optgroup>`).join('')+(cur&&!AREAS[cur]&&AREA_OLD[cur]?`<option selected>${cur}</option>`:'')}
const ALG = {nuts:'বাদাম',milk:'দুধ',egg:'ডিম',gluten:'গ্লুটেন',fish:'মাছ'};
const DIET = {halal:'হালাল',vegetarian:'নিরামিষ',nut_free:'বাদামমুক্ত',egg_free:'ডিমবিহীন',sugar_free:'চিনিমুক্ত',gluten_free:'গ্লুটেনমুক্ত'};
const ST = {pending:'অপেক্ষমাণ',accepted:'গৃহীত',preparing:'রান্না চলছে',out_for_delivery:'ডেলিভারির পথে',delivered:'পৌঁছেছে',completed:'সম্পন্ন',cancelled:'বাতিল'};
const PAY = {trx_pending:'⏳ পেমেন্ট যাচাই বাকি',paid:'✅ পেমেন্ট মিলেছে',failed:'❌ পেমেন্ট মেলেনি',refund_pending:'↩️ টাকা ফেরত বাকি',held:'🔒 এসক্রোতে জমা আছে',released:'✅ বিক্রেতাকে দেওয়া হয়েছে',refunded:'↩️ ফেরত দেওয়া হয়েছে',cod_pending:'💵 ডেলিভারির সময় দিন',cod_collected:'💵 টাকা সংগৃহীত'};
const S = {view:'kitchens',page:'home',user:null,cats:[],sellers:[],prods:[],dist:null,cat:'',ex:'',area:'',rad:5,sel:'',cart:{seller:null,items:{}}};

const $ = s => document.querySelector(s);
const BLOGO='<svg class="blogo" viewBox="0 0 48 48" aria-hidden="true"><path d="M9 22.5 24 9.5l15 13V39H9Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><circle cx="24" cy="28.5" r="4.6" fill="#F6C94B"/></svg>';
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',3200)}
/* পপআপ এখন ফুল-স্ক্রিন পেজের মতো খোলে (উপরে ফিরে যান বাটন); ছোট "নিশ্চিত?" প্রশ্নগুলো ছোট কার্ডেই থাকে */
function modal(h,small){
  const was=!!$('#mdl .bd:not(.out)');
  const sm=small&&small!=='wide';
  $('#mdl').innerHTML=sm?`<div class="bd sm" onclick="if(event.target===this)closeM()"><div class="md" role="dialog" aria-modal="true">${h}</div></div>`
   :`<div class="bd fs"><div class="md" role="dialog" aria-modal="true"><div class="mdbar"><button class="bkbtn" onclick="closeM()" aria-label="ফিরে যান">${BKI}<span>ফিরে যান</span></button></div><div class="mdin${small==='wide'?' wide':''}">${h}</div></div></div>`;
  if(!sm)document.body.classList.add('mdopen');
  if(!was&&!S.hm){S.hm=true;history.pushState({...(history.state||{pg:S.page,d:NAVD}),m:1},'')}
}
function closeM(){const b=$('#mdl .bd');document.body.classList.remove('mdopen');if(!b)return;b.classList.add('out');setTimeout(()=>{if(b.isConnected)b.remove()},200)}
let lastKey='';
function sellerIcon(s){const u=(S.logos||{})[s.id];return u?`<img class="slogo" src="${esc(u)}" alt="${esc(s.shop_name)}">`:sellerIconBase(s)}
async function uploadLogo(input){
  const f=input.files[0];if(!f)return;
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>2*1024*1024)return toast('JPG, PNG বা WebP ছবি দিন (সর্বোচ্চ ২ MB)');
  toast('আপলোড হচ্ছে...');
  const path=S.user.id+'/logo',b=sb.storage.from('shop-logos');
  const up=await b.upload(path,f,{upsert:true,contentType:f.type});
  if(up.error)return toast(up.error.message);
  const url=b.getPublicUrl(path).data.publicUrl+'?v='+Date.now();
  const {error}=await sb.from('shop_logos').upsert({seller_id:S.user.id,url});
  if(error)return toast(error.message);
  toast('ছবি যুক্ত হয়েছে');load();
}
function go(p){
  if(S.user&&p==='seller'&&mode()!=='seller'&&!S.isSeller)saveMode('seller'); // নতুন দোকান খুললে বিক্রেতা মোড
  if(p==='seller'&&S.isSeller&&mode()!=='seller'){toast('দোকান দেখতে বিক্রেতা হিসেবে লগইন করুন');p='home'}
  if(p==='admin'&&mode()!=='admin'){toast('অ্যাডমিন হিসেবে লগইন করুন');p='home'}
  if(p!==S.page){S.page=p;S.navDir='f';navPush()}else S.page=p;render()}
/* ===== ব্যাক বাটন আর ব্রাউজারের ব্যাক: প্রতিটি পেজ বদল ইতিহাসে যায় ===== */
let NAVD=0;
function navPush(){const st={pg:S.page,shop:S.shop||null,d:++NAVD};history.replaceState({...(history.state||{}),y:scrollY},'');if(S.hm){S.hm=false;history.replaceState(st,'')}else history.pushState(st,'')}
function goBack(){
  if(NAVD>0)return history.back();
  S.navDir='b';const was=S.page;S.page='home';history.replaceState({pg:'home',d:0},'');render().then(()=>{if(was==='shop')scrollTo({top:S.hy||0,behavior:"instant"})})}
window.addEventListener('popstate',async e=>{
  const st=e.state||{pg:'home',d:0},was=S.page;
  if(S.hm){S.hm=false;if($('#mdl .bd:not(.out)')){closeM();return}if(!st.m&&st.pg===S.page&&(st.d||0)===NAVD)return history.back()} // পপআপ খোলা থাকলে ব্যাক = পপআপ বন্ধ
  if(st.m){S.hm=true;return}
  closeM();
  NAVD=st.d||0;S.navDir='b';
  let pg=st.pg||'home';if(!S.user&&['seller','admin','profile','notif'].includes(pg))pg='home';
  if(st.shop)S.shop=st.shop;S.page=pg;await render();
  if(st.y)scrollTo({top:st.y,behavior:'instant'})});
const PGT={product:'পণ্যের বিস্তারিত',orders:'আমার অর্ডার',seller:'আমার দোকান',admin:'অ্যাডমিন',req:'কাস্টম রিকোয়েস্ট',notif:'নোটিফিকেশন',tiffin:'মিল সার্ভিস',profile:'প্রোফাইল'};
function backBar(){
  if(S.page==='shop')return '';
  if(S.page==='home')return S.cat?`<div class="backbar"><button class="bkbtn" onclick="S.cat='';S.navDir='b';render()" aria-label="সব পণ্যে ফিরুন">${BKI}<span>সব পণ্য</span></button></div>`:'';
  return `<div class="backbar"><button class="bkbtn" onclick="goBack()" aria-label="ফিরে যান">${BKI}<span>ফিরে যান</span></button><em>${PGT[S.page]||''}</em></div>`}
const BKI='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* ===== মিনিমাল হিরো: ডান পাশে লাইভ টাইল, নিচে "কীভাবে কাজ করে" ===== */
function heroTiles(){
  const t=[];
  S.prods.slice(0,4).forEach(p=>{const c=S.cats.find(x=>x.id===p.category_id);t.push(`<button class="htile" onclick="productDetailsM('${p.id}')"><i>${icon(c)}</i><span><b>${esc(p.title)}</b><em>${esc((S.sellers.find(s=>s.id===p.seller_id)||{}).shop_name||'')}</em></span><span class="tg">৳${bn(p.price)}</span></button>`)});
  (S.plans||[]).slice(0,6-t.length).forEach(p=>t.push(`<button class="htile" onclick="go('tiffin')"><i>${IC.tiffin?`<svg class="ic" viewBox="0 0 24 24">${IC.tiffin}</svg>`:''}</i><span><b>${esc(p.title)}</b><em>${MEAL[p.meal]||'মিল সার্ভিস'}</em></span><span class="tg ok">মাসিক</span></button>`));
  S.cats.slice(0,Math.max(0,6-t.length)).forEach(c=>t.push(`<button class="htile" onclick="S.cat=${c.id};S.view='prod';render()"><i>${icon(c)}</i><span><b>${esc(c.name_bn)}</b><em>ক্যাটাগরি</em></span></button>`));
  const open=S.sellers.filter(s=>s.is_active!==false).length;
  return `<div class="htiles">${t.slice(0,6).join('')}<div class="hnote"><i></i>${bn(open)}টি দোকান এখন অর্ডার নিচ্ছে</div></div>`;
}
function howSec(){return `<section class="how"><h2>কীভাবে কাজ করে</h2><p>তিন ধাপে ক্যাম্পাসের কাছের ঘরে বানানো খাবার আর জিনিস।</p>
  <div class="hsteps"><div><b>ধাপ ০১</b><h3>খুঁজুন</h3><p>এলাকা বা দূরত্ব দিয়ে কাছের দোকান, পণ্য আর মিল সার্ভিস দেখুন।</p></div>
  <div><b>ধাপ ০২</b><h3>অর্ডার করুন</h3><p>কার্টে নিন, দোকানের bKash/Nagad নম্বরে টাকা পাঠিয়ে TrxID দিন। দোকানি মিলিয়ে কনফার্ম করবেন।</p></div>
  <div><b>ধাপ ০৩</b><h3>পেয়ে কনফার্ম করুন</h3><p>হাতে পেয়ে কনফার্ম করুন, চাইলে রিভিউ দিন। সমস্যা হলে অভিযোগ জানান।</p></div></div></section>`}
/* ===== হিরোর 3D দৃশ্য: টিফিন ক্যারিয়ার, তাক খুলে খাবার দেখায়, চারপাশে সপ্তাহের দিন ===== */
const H3D={el:null,st:'idle',vis:true,
  async mount(){
    const box=document.getElementById('h3d');if(!box)return;
    if(this.el){box.appendChild(this.el);box.classList.add('on');this.resize();this.loop();return}
    if(this.st==='fail'){box.classList.add('fail');return}
    if(this.st!=='idle')return;this.st='loading';
    try{
      const c=document.createElement('canvas');if(!(c.getContext('webgl2')||c.getContext('webgl')))throw 0;
      const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
      this.build(T);this.st='ready';
      const b=document.getElementById('h3d');if(b){b.appendChild(this.el);b.classList.add('on');this.resize()}
    }catch(e){this.st='fail';const b=document.getElementById('h3d');if(b)b.classList.add('fail')}
  },
  build(T){
    const R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    R.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(max-width:700px)').matches?1.5:1.75));
    R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
    this.el=R.domElement;this.el.setAttribute('aria-hidden','true');this.R=R;
    const S=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,100);this.cam=cam;this.S3=S;
    S.add(new T.HemisphereLight(0xffffff,0xf1e4d3,1.5));const dl=new T.DirectionalLight(0xffffff,2.2);dl.position.set(4,8,5);S.add(dl);const rl=new T.DirectionalLight(0xffd8b8,1.1);rl.position.set(-5,3,-4);S.add(rl);
    const M=(c,r=.6,e)=>new T.MeshStandardMaterial({color:c,roughness:r,...(e?{emissive:e,emissiveIntensity:.8}:{})});
    const shadow=(sz,y,a=.3)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,`rgba(15,23,42,${a})`);gr.addColorStop(1,'rgba(15,23,42,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);const m=new T.Mesh(new T.PlaneGeometry(sz,sz),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=y;return m};
    const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
    const world=new T.Group();S.add(world);this.world=world;

cam.position.set(0,3.6,10.6);cam.lookAt(0,1.5,0);
world.add(shadow(5.5,0,.32));
const tif=new T.Group();world.add(tif);
const steel=M(0xe2e8f0,.28);steel.metalness=.25;const steel2=M(0xf8fafc,.2);steel2.metalness=.3;
const foods=[[0xf4b942,[0x4c9a2a,0xfff3d6]],[0xb45309,[0xd97706,0x7c2d12]],[0xffffff,[0xfde68a,0xffffff]]];
const tiers=[];
for(let i=0;i<3;i++){const g=new T.Group();const pot=new T.Mesh(new T.CylinderGeometry(1,1,.7,48,1,true),steel);g.add(pot);const bot=new T.Mesh(new T.CircleGeometry(1,48),steel);bot.rotation.x=Math.PI/2;bot.position.y=-.35;g.add(bot);
 const rim=new T.Mesh(new T.TorusGeometry(1,.04,8,48),steel2);rim.rotation.x=Math.PI/2;rim.position.y=.35;g.add(rim);
 const band=new T.Mesh(new T.TorusGeometry(1.005,.025,8,48),M(0xea580c,.5));band.rotation.x=Math.PI/2;band.position.y=-.1;g.add(band);
 const f=new T.Mesh(new T.CircleGeometry(.95,40),M(foods[i][0],.75));f.rotation.x=-Math.PI/2;f.position.y=.22;g.add(f);
 for(let k=0;k<12;k++){const a=k*2.3,r=.15+((k*41)%70)/100;const s=new T.Mesh(new T.SphereGeometry(.1,10,8),M(foods[i][1][k%2],.7));s.scale.y=.55;s.position.set(Math.cos(a)*r,.25,Math.sin(a)*r);g.add(s)}
 tif.add(g);tiers.push(g)}
const lid=new T.Group();const ld=new T.Mesh(new T.SphereGeometry(1.02,48,12,0,Math.PI*2,0,Math.PI/2),steel);ld.scale.y=.28;lid.add(ld);const knob=new T.Mesh(new T.SphereGeometry(.12,16,12),steel2);knob.position.y=.32;lid.add(knob);tif.add(lid);
// হাতল
const handle=new T.Group();handle.visible=false;for(const x of[-1.12,1.12]){const rod=new T.Mesh(new T.CylinderGeometry(.045,.045,2.9,12),steel2);rod.position.set(x,1.45,0);handle.add(rod)}
const arc=new T.Mesh(new T.TorusGeometry(1.12,.05,10,40,Math.PI),steel2);arc.position.y=2.9;handle.add(arc);
// ধোঁয়া
const sc=document.createElement('canvas');sc.width=sc.height=64;const sg=sc.getContext('2d'),gr=sg.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(170,180,196,.45)');gr.addColorStop(1,'rgba(170,180,196,0)');sg.fillStyle=gr;sg.fillRect(0,0,64,64);const tex=new T.CanvasTexture(sc);
const puffs=[];for(let i=0;i<12;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sp.userData.o=i/12;world.add(sp);puffs.push(sp)}
// ভাসমান লেবেল-চিপ (দিনগুলো)
const days=['শনি','রবি','সোম','মঙ্গল','বুধ'];const chips=[];
days.forEach((d,i)=>{const c=document.createElement('canvas');c.width=192;c.height=80;const g=c.getContext('2d');g.fillStyle='#fff';g.strokeStyle='#e5e7eb';g.lineWidth=4;g.beginPath();g.roundRect(4,4,184,72,36);g.fill();g.stroke();g.fillStyle=i<3?'#ea580c':'#0f172a';g.font='600 34px "Hind Siliguri",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText((i<3?'✓ ':'')+d,96,42);const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,toneMapped:false,depthTest:false}));sp.scale.set(1.25,.52,1);sp.userData.i=i;});chips.length=0; // দিনের লেবেল এখন ৩D-র নিচে সাধারণ HTML চিপ, তাই বাটির ওপর পড়ে না
function tick(t){
  const cyc=t%7,k=ease(cl((cyc-.4)/1.3))*(1-ease(cl((cyc-5.6)/1.1)));
  tif.rotation.y=t*.25;
  tiers.forEach((g,i)=>{const base=.35+i*.72;g.position.y=base+k*i*.55;g.position.x=k*(i-1)*1.25;g.rotation.z=k*(i-1)*-.08});
  lid.position.y=.35+2*.72+.35+k*1.55;lid.position.x=k*.4;lid.rotation.z=k*-.5;
  
  puffs.forEach(s=>{const q=(t*.35+s.userData.o)%1,ti=Math.floor(s.userData.o*3);const g=tiers[ti];s.position.set(g.position.x+Math.sin(t*2+s.userData.o*9)*.15,g.position.y+.5+q*1.4*k,0);const z=.3+q*.7;s.scale.set(z,z,1);s.material.opacity=Math.sin(q*Math.PI)*k*.9});
  chips.forEach(c=>{const i=c.userData.i,a=i/5*Math.PI*2+t*.3,z=Math.sin(a)*2.9;c.position.set(Math.cos(a)*2.9,-.2+i*.78+Math.sin(t*1.5+i)*.08,z);c.material.opacity=Math.max(0,Math.min(1,(z+.2)/1.4));c.renderOrder=10}); // পেছনে গেলে লুকায়, উচ্চতা আলাদা: একটার ওপর আরেকটা পড়ে না
}

    this.tick=tick;
    this.mouse={x:0,y:0};
    addEventListener('pointermove',e=>{this.mouse.x=e.clientX/innerWidth-.5;this.mouse.y=e.clientY/innerHeight-.5},{passive:true});
    addEventListener('resize',()=>this.resize(),{passive:true});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.loop()});
    this.io=new IntersectionObserver(es=>{this.vis=es[0].isIntersecting;if(this.vis)this.loop()});this.io.observe(this.el);
    this.still=matchMedia('(prefers-reduced-motion:reduce)').matches;this.t0=performance.now();this.loop();
  },
  resize(){if(!this.R||!this.el.parentNode)return;const w=this.el.parentNode.clientWidth,h=this.el.parentNode.clientHeight;if(!w||!h)return;this.R.setSize(w,h,false);this.el.style.width=w+'px';this.el.style.height=h+'px';this.cam.aspect=w/h;this.cam.fov=w/h<.9?42:32;this.cam.updateProjectionMatrix();this.frame(this.t||0)},
  frame(t){
    const W=this.world;W.rotation.y+=((this.mouse.x*.5)-W.rotation.y)*.05;W.rotation.x+=((this.mouse.y*.1)-W.rotation.x)*.05;
    this.tick(t);this.R.render(this.S3,this.cam);
  },
  loop(){if(this.raf||!this.R)return;const step=()=>{this.raf=0;if(!this.vis||document.hidden||!this.el.isConnected)return;this.t=(performance.now()-this.t0)/1000;this.frame(this.still?2.2:this.t);if(!this.still)this.raf=requestAnimationFrame(step)};this.raf=requestAnimationFrame(step)}
};
/* ===== রোল: ক্রেতা / বিক্রেতা / অ্যাডমিন ===== */
const MODE_T={buyer:'ক্রেতা',seller:'বিক্রেতা',admin:'অ্যাডমিন'},MODE_I={buyer:'cart',seller:'store',admin:'admin'};
function mode(){return S.user?(S.mode||'buyer'):'buyer'}
function saveMode(m){S.mode=m;if(S.user)lsSet('pb_mode_'+S.user.id,m)}
function setMode(m){
  if(m==='admin'&&!S.admin)return toast('এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই');
  saveMode(m);closeM();
  if(m==='seller')SD.tab='prod';if(m==='admin')AD.tab='sel';
  S.page=m==='seller'?'seller':m==='admin'?'admin':'home';
  toast(MODE_T[m]+' হিসেবে চালু হয়েছে');render();
}

/* রাঁধুনির মুখ: লোগো/ছবি থাকলে ছবি, না থাকলে নামের প্রথম অক্ষর */
function avatar(s){const u=(S.logos||{})[s.id];return u?`<img src="${esc(u)}" alt="${esc(s.cook_name||s.shop_name)}">`:esc([...(s.cook_name||s.shop_name||'?').trim()][0]||'?')}
/* কিচেনের সবচেয়ে সুন্দর খাবারের ছবি (প্রথম যে পণ্যের ছবি আছে) */
function foodImg(sid){const p=S.prods.find(x=>x.seller_id===sid&&x.image_url);return p?`<img src="${esc(p.image_url)}" alt="${esc(p.title)}" loading="lazy">`:''}
/* ব্রাউজারের confirm() এর বদলে নিজের ডিজাইনের প্রশ্ন-মডাল */
function askM(title,body,ok,fn,danger){window._ask=fn;modal(`<h2>${title}</h2>${body?`<p class="mute">${body}</p>`:''}<div class="row" style="margin-top:14px"><button class="btn ${danger?'red':'gold'}" onclick="closeM();_ask()">${ok}</button><button class="btn alt" onclick="closeM()">না, থাক</button></div>`,1)}
/* কাউন্টডাউন: data-cd থাকা সব জায়গা প্রতি সেকেন্ডে আপডেট */
function cdText(iso){const ms=new Date(iso)-Date.now();if(ms<=0)return 'সময় শেষ';const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4),sec=Math.floor(ms%6e4/1e3);const d2=n=>String(n).padStart(2,'0').replace(/\d/g,c=>'০১২৩৪৫৬৭৮৯'[c]);return d2(h)+':'+d2(m)+':'+d2(sec)}
setInterval(()=>document.querySelectorAll('[data-cd]').forEach(e=>{const ms=new Date(e.dataset.cd)-Date.now();e.textContent=cdText(e.dataset.cd);e.classList.toggle('urgent',ms<36e5);if(ms<=0){const b=e.closest('.story')&&e.closest('.story').querySelector('.btn.gold');if(b){b.disabled=true;b.textContent='অর্ডার বন্ধ'}}}),1000);

/* লাইট / ডার্ক মোড: পছন্দ মনে রাখে, না বাছলে ফোন/কম্পিউটারের সেটিংস মেনে চলে */
const theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
function setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem('pb_theme',t)}catch(e){}
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='dark'?'#0b0f17':'#ffffff';hdr();toast(t==='dark'?'ডার্ক মোড চালু':'লাইট মোড চালু')}
/* অ্যাকাউন্ট মেনু: মোবাইলেও লগআউট আর প্রোফাইল এক চাপে */
function acctM(){if(!S.user)return authM();const md=mode(),nm=(S.me&&S.me.full_name)||(S.user.user_metadata||{}).full_name||'',em=S.user.email||'';
  modal(`<div class="acct"><span class="acav">${esc([...(nm||em||'U')][0].toUpperCase())}</span><div><b>${esc(nm||'আমার অ্যাকাউন্ট')}</b><em>${esc(em)}</em><span class="b">${ui(MODE_I[md])} ${MODE_T[md]} হিসেবে লগইন</span></div></div>
  <div class="acctl"><button onclick="closeM();go('profile')">${ui('user')} আমার প্রোফাইল</button><button onclick="closeM();go('notif')">${ui('bell')} নোটিফিকেশন${S.unread?` <b class="nb">${bn(S.unread)}</b>`:''}</button>${md==='buyer'?`<button onclick="closeM();go('orders')">${ui('orders')} আমার অর্ডার</button>`:''}
  <button class="out" onclick="logout()">${ui('lock')} লগআউট</button></div>`,1)}
async function logout(){closeM();await sb.auth.signOut();toast('লগআউট হয়েছে');go('home')}
function thBtn(){const d=theme()==='dark',l=d?'লাইট মোড':'ডার্ক মোড';return `<button class="thbtn" onclick="setTheme('${d?'light':'dark'}')" aria-label="${l} চালু করুন" title="${l}">${ui(d?'sun':'moon')}</button>`}
function hdr(){
  const n=Object.values(S.cart.items).reduce((a,i)=>a+i.qty,0);
  const md=mode(),cur=S.page==='seller'?'seller:'+SD.tab:S.page==='admin'?'admin:'+AD.tab:S.page;
  let it;
  if(md==='seller')it=S.isSeller?[{k:'seller:prod',i:'store',t:'আমার দোকান',m:'দোকান',f:"stab('prod');go('seller')"},{k:'seller:ord',i:'orders',t:'অর্ডার বোর্ড',m:'অর্ডার',f:"stab('ord');go('seller')",r:S.pendOrd},{k:'seller:tif',i:'tiffin',t:'মিল প্ল্যান',m:'মিল',f:"stab('tif');go('seller')"},{k:'req',i:'req',t:'রিকোয়েস্ট',m:'রিকোয়েস্ট',f:"go('req')"},{k:'home',i:'home',t:'মার্কেট',m:'মার্কেট',f:"go('home')"}]
    :[{k:'seller:prod',i:'plus',t:'দোকান খুলুন',m:'দোকান খুলুন',f:"go('seller')",cta:1},{k:'home',i:'home',t:'মার্কেট',m:'মার্কেট',f:"go('home')"}];
  else if(md==='admin')it=[{k:'admin:sel',i:'store',t:'দোকান',m:'দোকান',f:"atab('sel');go('admin')"},{k:'admin:usr',i:'user',t:'ইউজার',m:'ইউজার',f:"atab('usr');go('admin')"},{k:'admin:ord',i:'orders',t:'অর্ডার',m:'অর্ডার',f:"atab('ord');go('admin')"},{k:'admin:rep',i:'flag',t:'অভিযোগ',m:'অভিযোগ',f:"atab('rep');go('admin')"},{k:'home',i:'home',t:'মার্কেট',m:'মার্কেট',f:"go('home')"}];
  else it=[{k:'home',i:'home',t:'হোম',m:'হোম',f:"go('home')"},{k:'tiffin',i:'tiffin',t:'মিল সার্ভিস',m:'মিল',f:"go('tiffin')"},{k:'req',i:'req',t:'রিকোয়েস্ট',m:'রিকোয়েস্ট',f:"go('req')"},{k:'orders',i:'orders',t:'আমার অর্ডার',m:'অর্ডার',f:"go('orders')"},{k:'cart',i:'cart',t:'কার্ট',m:'কার্ট',f:'cartM()',b:n}];
  const acc=S.user?`<button class="rolechip" onclick="acctM()" aria-label="অ্যাকাউন্ট: লগআউট ও প্রোফাইল" title="আপনি ${MODE_T[md]} হিসেবে লগইন করেছেন">${ui(MODE_I[md])}<span class="rlt">${MODE_T[md]}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><button class="lgo" onclick="logout()">লগআউট</button>`:`<button class="cta" onclick="authM()">লগইন / সাইন আপ</button>`;
  $('#hdr').innerHTML=`<span class="dn row">${it.map(x=>`<button class="${cur===x.k?'on':''} ${x.cta?'cta':''}" onclick="${x.f}">${ui(x.i)} ${x.t}${x.b?` (${bn(x.b)})`:''}${x.r?` <b class="nb">${bn(x.r)}</b>`:''}</button>`).join('')}</span>${thBtn()}${S.user?`<button class="${S.page==='profile'?'on':''}" onclick="go('profile')" aria-label="আমার প্রোফাইল" title="আমার প্রোফাইল">${ui('user')}</button><button class="${S.page==='notif'?'on':''}" onclick="go('notif')" aria-label="নোটিফিকেশন">${ui('bell')}${S.unread?` <b class="nb">${bn(S.unread)}</b>`:''}</button>`:''}${acc}`;
  const sc=$('#shopcartn');if(sc)sc.textContent=bn(n);
  $('#bnav').innerHTML=it.map(x=>`<button class="${cur===x.k?'on':''}" onclick="${x.f}" aria-label="${x.t}"><i>${ui(x.i)}</i>${x.m}${x.b||x.r?`<span class="bg">${bn(x.b||x.r)}</span>`:''}</button>`).join('');
}

/* ===== ওয়েবসাইট সেটিংস আর পণ্যের রেটিং (migration-9 চালানো না থাকলে আগের মতো চলে) ===== */
const M9=()=>!!(S.set&&S.set.payment_mode);
const platMode=()=>M9()&&S.set.payment_mode==='platform'&&!!(S.set.platform_bkash||S.set.platform_nagad);
const codOk=sid=>M9()&&S.set.cod_enabled!==false&&!!(S.sellers.find(x=>x.id===sid)||{}).accepts_cod;
async function loadSet(){
  const [a,b,c]=await Promise.all([sb.from('site_settings').select('*').maybeSingle(),sb.from('product_reviews').select('product_id,rating').limit(5000),sb.from('products').select('stock_qty',{head:true,count:'exact'}).limit(1)]);
  S.set=(!a.error&&a.data)||{};S.prv={};S.m10=!c.error;
  (b.data||[]).forEach(r=>{const x=S.prv[r.product_id]||(S.prv[r.product_id]={n:0,s:0});x.n++;x.s+=r.rating});
}
const pRate=id=>{const x=(S.prv||{})[id];return x&&x.n?`<span class="prate">★ ${bn((x.s/x.n).toFixed(1))} <em>(${bn(x.n)})</em></span>`:''};
async function load(){
  const [c,s,p]=await Promise.all([
    sb.from('categories').select('*').order('sort_order'),
    sb.from('sellers').select('*'),
    sb.from('products').select('*').eq('is_available',true).order('created_at',{ascending:false})
  ]);
  if(c.error||s.error||p.error)return $('#app').innerHTML='<div class="empty">ডেটা লোড করা যায়নি। ইন্টারনেট ও Supabase কানেকশন দেখুন।<br><small>'+esc((c.error||s.error||p.error).message)+'</small></div>';
  S.cats=c.data;S.sellers=s.data;S.prods=p.data;await loadSet();S.pots=(await sb.from('daily_pots').select('*')).data||[];S.plans=(await sb.from('tiffin_plans').select('*').eq('is_active',true).order('created_at',{ascending:false})).data||[];S.logos=Object.fromEntries(((await sb.from('shop_logos').select('*')).data||[]).map(r=>[r.seller_id,r.url]));restoreCart();render();
}

function campusGo(a){const e=$('#area');if(e)e.value=a;setArea()}
async function setArea(){
  S.area=$('#area').value;S.rad=$('#rad').value;S.sel='';
  if(!S.area){S.dist=null;return render()}
  const [la,ln]=(S.loc&&S.loc.area===S.area)?[S.loc.lat,S.loc.lng]:ALLA[S.area];
  const {data,error}=await sb.rpc('nearby_sellers',{p_lat:la,p_lng:ln,p_radius_km:+S.rad});
  if(error)return toast(error.message);
  S.dist=Object.fromEntries((data||[]).map(x=>[x.id,x.distance_km]));render();
}

/* ===== ক্যাটাগরি আইকন (SVG) ===== */
const IC={
 rice:'<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M8 21h8"/><path d="M8 8c0-1.6 1.6-1.6 1.6-3.2M12 8c0-1.6 1.6-1.6 1.6-3.2M16 8c0-1.6 1.6-1.6 1.6-3.2"/>',
 meat:'<path d="M14.5 3.5a6 6 0 0 1 6 6c0 3-2 5-4 5l-1.5 1.5-6-6L11 8.5c0-2.5 1.5-5 3.5-5z"/><path d="M9.5 14.5 5.6 18.4"/><circle cx="4.4" cy="17.6" r="1.6"/><circle cx="6.4" cy="19.6" r="1.6"/>',
 fish:'<path d="M3 12c3-5 9-6 14-2l4-3v10l-4-3c-5 4-11 3-14-2z"/><circle cx="8" cy="11" r=".7" fill="currentColor"/>',
 pitha:'<circle cx="12" cy="12" r="8.5"/><path d="M12 6.8a5.2 5.2 0 1 1-5.2 5.2"/><path d="M12 10.3a1.7 1.7 0 1 1-1.7 1.7"/>',
 sweet:'<path d="M4 14h16l-1.6 6H5.6z"/><circle cx="9" cy="10.5" r="3.5"/><circle cx="15.5" cy="10.5" r="3.5"/>',
 snack:'<path d="M12 4 21 19H3z"/><path d="M8.6 14.6h6.8"/><path d="M10.4 11.2h3.2"/>',
 cake:'<rect x="4" y="12" width="16" height="8" rx="1.5"/><path d="M4 15.5c2 1.5 3 1.5 4 0s2-1.5 4 0 3 1.5 4 0 2-1.5 4 0"/><path d="M12 12V8.5"/><path d="M12 4.8c.9 1 .9 2 0 2.7-.9-.7-.9-1.7 0-2.7z"/>',
 drink:'<path d="M6 6h12l-1.5 14h-9z"/><path d="M7.2 12h9.6"/><path d="M13 6l1.6-3.2H18"/>',
 jar:'<rect x="7" y="3" width="10" height="3" rx="1"/><path d="M6 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M6 12h12M6 17h12"/>',
 craft:'<rect x="6" y="3" width="12" height="3" rx="1"/><rect x="6" y="18" width="12" height="3" rx="1"/><path d="M8 6v12M16 6v12M8 9.5l8 2M8 12.5l8 2M8 15.5l8 2"/>',
 jewel:'<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 6 3-6M12 9v12"/>',
 cloth:'<path d="M8 3 3 6l2 5 3-1v11h8V10l3 1 2-5-5-3c-.5 1.7-2 3-4 3S8.5 4.7 8 3z"/>',
 candle:'<rect x="8" y="10" width="8" height="11" rx="1.5"/><path d="M12 10V7"/><path d="M12 2.5c1.3 1.4 1.3 2.8 0 3.8-1.3-1-1.3-2.4 0-3.8z"/>',
 decor:'<path d="M9 3h6l-1 4a6 6 0 1 1-4 0z"/><path d="M8 21h8"/>',
 tiffin:'<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 7V5h8v2"/><path d="M3 12h18"/><path d="M11 12v2h2v-2"/>',
 dish:'<path d="M3 17h18"/><path d="M5 17a7 7 0 0 1 14 0"/><path d="M12 10V8M10.4 8h3.2"/><path d="M4 20.5h16"/>'
};
function catKind(c){
  if(!c)return 'dish';
  const t=[c.slug,c.name_bn,c.name_en].join(' ').toLowerCase();
  if(/jewel|gohona|গহনা|গয়না|অলংকার|চুড়ি|মালা/.test(t))return 'jewel';
  if(/kantha|boutique|cloth|sew|কাঁথা|সেলাই|পোশাক|বুটিক|শাড়ি|জামা|এমব্রয়ডারি|কাপড়/.test(t))return 'cloth';
  if(/soap|candle|beauty|সাবান|মোমবাতি|প্রসাধন|মেহেদি/.test(t))return 'candle';
  if(/decor|সাজানো|সাজসজ্জা|শোপিস/.test(t))return 'decor';
  if(/craft|handi|হস্ত|হাতের|কারু|শিল্প|মাটি|বাঁশ|বেত|পাট/.test(t))return 'craft';
  if(/tiffin|lunch|meal|টিফিন|মিল\b|লাঞ্চ/.test(t))return 'tiffin';
  if(/pitha|পিঠা|পুলি|নাড়ু|নারু|পাটিসাপটা/.test(t))return 'pitha';
  if(/pickle|achar|আচার|চাটনি|মসলা|জ্যাম|jar|সস/.test(t))return 'jar';
  if(/drink|beverage|juice|tea|পানীয়|শরবত|জুস|লাচ্ছি|ঘোল|চা\b/.test(t))return 'drink';
  if(/cake|bak|biscuit|bread|কেক|বেকারি|বিস্কুট|পাউরুটি|কুকি|পেস্ট্রি/.test(t))return 'cake';
  if(/sweet|mishti|dessert|payesh|doi|মিষ্টি|মিষ্টান্ন|মিঠাই|দই|পায়েস|রসগোল্লা|সন্দেশ|হালুয়া/.test(t))return 'sweet';
  if(/snack|nasta|fast|samosa|singara|puchka|chotpoti|নাস্তা|নাশতা|স্ন্যাক|সিঙ্গারা|সমুচা|চটপটি|ফুচকা|ঝালমুড়ি|ভাজা/.test(t))return 'snack';
  if(/fish|মাছ|ইলিশ|চিংড়ি|শুঁটকি/.test(t))return 'fish';
  if(/meat|chicken|beef|mutton|মাংস|মুরগি|গরু|খাসি|কাবাব|কাচ্চি/.test(t))return 'meat';
  if(/rice|biryani|khichuri|polao|ভাত|বিরিয়ানি|খিচুড়ি|পোলাও|তেহারি|ভুনা|রান্না|ঘরোয়া|home|cook/.test(t))return 'rice';
  return 'dish';
}
const icon=(c,cls='')=>{const k=catKind(c);return `<svg class="ic k-${k} ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`};

const UI={
 moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
 flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
 redo:'<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3"/>',
 home:'<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
 req:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M9 12h6M9 16h4"/>',
 orders:'<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
 cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11l2-8H6"/>',
 store:'<path d="M4 9 5.5 4h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/>',
 plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
 admin:'<path d="M12 3 4 6v6c0 4.5 3.2 7.6 8 9 4.8-1.4 8-4.5 8-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
 bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16 9.5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 drop:'<path d="M12 3c3.5 4.2 6 7 6 10.5a6 6 0 0 1-12 0C6 10 8.5 7.2 12 3z"/>',
 map:'<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
 book:'<path d="M4 5.5C6.5 4 9.5 4 12 5.5c2.5-1.5 5.5-1.5 8 0V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z"/><path d="M12 5.5V19"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 target:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
 tiffin:'<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 7V5h8v2"/><path d="M3 12h18"/><path d="M11 12v2h2v-2"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 house:'<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/><path d="M12 3v-1"/>'
};
const ui=(k,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${UI[k]||''}</svg>`;
function sellerIconBase(s){
  const n={};S.prods.filter(p=>p.seller_id===s.id).forEach(p=>n[p.category_id]=(n[p.category_id]||0)+1);
  const top=Object.keys(n).sort((a,b)=>n[b]-n[a])[0];
  return top?icon(S.cats.find(c=>c.id==top)):ui('store');
}

/* ===== ইউজার প্রোফাইল ও লোকেশন ===== */
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function distKm(a,b,c,d){const r=x=>x*Math.PI/180,h=Math.sin(r(c-a)/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(r(d-b)/2)**2;return 12742*Math.asin(Math.sqrt(h))}
function nearestArea(la,ln){return Object.keys(AREAS).sort((x,y)=>distKm(la,ln,...AREAS[x])-distKm(la,ln,...AREAS[y]))[0]}
async function loadMe(){
  const r=await sb.from('profiles').select('*').eq('id',S.user.id).maybeSingle();S.meRaw=r.data||null;
  const ex=lsGet('pb_prof_'+S.user.id)||{};
  S.me={...ex,...Object.fromEntries(Object.entries(r.data||{}).filter(([k,v])=>v!==null&&v!==undefined))};
  const rd=lsGet('pb_rad');if(rd)S.rad=rd;
  if(!S.area&&(S.me.area||S.me.lat!=null))await applyLocation(true);
}
async function applyLocation(quiet){
  const m=S.me||{};let la,ln,ar=m.area&&ALLA[m.area]?m.area:'';
  if(m.lat!=null&&m.lng!=null&&m.lat!==''){la=+m.lat;ln=+m.lng;ar=ar||nearestArea(la,ln)}
  else if(ar){[la,ln]=ALLA[ar]}else return;
  const {data,error}=await sb.rpc('nearby_sellers',{p_lat:la,p_lng:ln,p_radius_km:+S.rad});
  if(error){if(!quiet)toast(error.message);return}
  S.area=ar;S.loc={lat:la,lng:ln,area:ar};S.fromProf=true;S.sel='';
  S.dist=Object.fromEntries(data.map(x=>[x.id,x.distance_km]));
}
function useGeo(){
  if(!navigator.geolocation)return toast('এই ডিভাইসে লোকেশন সাপোর্ট নেই');
  if(window.isSecureContext===false)return toast('ফাইল সরাসরি খুললে লোকেশন কাজ করে না। সাইট হোস্ট করার পর (https লিংকে) কাজ করবে। এখন এলাকা বেছে নিন।');
  toast('লোকেশন খোঁজা হচ্ছে...');
  navigator.geolocation.getCurrentPosition(pos=>{
    const la=pos.coords.latitude,ln=pos.coords.longitude;
    S.pTmp={lat:la,lng:ln};$('#pfa').value=nearestArea(la,ln);$('#pfg').textContent='বর্তমান লোকেশন পাওয়া গেছে';toast('লোকেশন পাওয়া গেছে');
  },err=>toast(err&&err.code===1?'লোকেশনের অনুমতি দেওয়া হয়নি। ব্রাউজার সেটিংসে অনুমতি দিন, অথবা এলাকা বেছে নিন।':'লোকেশন পাওয়া যায়নি। এলাকা নিজে বেছে নিন।'),{enableHighAccuracy:true,timeout:12000});
}
async function saveProfile(){
  if(!S.user)return authM();
  const g=i=>$('#'+i).value.trim();
  const base={full_name:g('pfn')||null,phone:g('pfp')||null,area:g('pfa')||null};
  const ex={address:g('pfd')||null,lat:S.pTmp?S.pTmp.lat:null,lng:S.pTmp?S.pTmp.lng:null};
  const put=async row=>{
    const u=await sb.from('profiles').update(row).eq('id',S.user.id).select('id');
    if(u.error)return u;
    if(u.data&&u.data.length)return u;
    return sb.from('profiles').insert({id:S.user.id,...row}).select('id');
  };
  let r=await put({...base,...ex}),full=true;
  if(r.error){full=false;r=await put(base)}
  if(r.error)return toast(r.error.message);
  S.rad=+$('#pfr').value;lsSet('pb_rad',S.rad);lsSet('pb_prof_'+S.user.id,ex);
  S.me={...(S.me||{}),...base,...ex};
  S.area='';S.loc=null;
  await applyLocation(true);
  toast(full?'প্রোফাইল সেভ হয়েছে':'নাম, ফোন ও এলাকা সেভ হয়েছে। ঠিকানা এই ডিভাইসে আছে');
  render();
}


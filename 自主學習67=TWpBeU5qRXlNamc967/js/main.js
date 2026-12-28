// 自動播放、換頁、互動元件。3D 手機在 scene.js，兩邊用 window.JG 溝通。
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=!window.gsap||!window.ScrollTrigger||matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*t*(t*(t*6-15)+10);
const JG=window.JG={calm,accent:'#e63946',velocity:0,secs:[],onTheme:null};

/* ---- 掃描：光束自己掃過，課文裡的字逐個被選起來；也可以自己點 ---- */
// 單字內容取自內建字庫，和截圖裡的清單相同
const W=[['lively','adj.','活潑的・鮮明的'],['arrange','v.','安排・排列'],['aroma','n.','濃香・香氣'],['generous','adj.','慷慨的'],['hesitate','v.','猶豫・遲疑','hesitated'],['customer','n.','顧客・客戶','customers'],['flavor','n./v.','滋味・調味品'],['vanish','v.','消失・不見']];
const T=['Every weekend, a quiet street behind our school turns into a [lively] market. Vendors [arrange] their stalls before sunset, and the [aroma] of grilled corn drifts through the air.','My grandmother was [generous] to students who had run out of money, and she never [hesitated] to fill their bowls again.','Today the stall is gone, but her old [customers] still remember the [flavor]. Kindness is the only recipe that will never [vanish].'];
$('#para').innerHTML=T.map(p=>`<p>${p.replace(/\[(\w+)\]/g,'<button type="button" aria-pressed="false">$1</button>')}</p>`).join('');
const keys=$$('#para button'),hand=keys.map(()=>null);let beamAt=0;
function marks(){let n=0;keys.forEach((b,i)=>{const on=hand[i]??(calm||b.offsetTop+10<beamAt);n+=on;if(b.classList.contains('lit')!==on){b.classList.toggle('lit',on);b.setAttribute('aria-pressed',on)}});const t=$('#n');if(t.textContent!=n)t.textContent=n}
keys.forEach((b,i)=>b.onclick=()=>{hand[i]=!b.classList.contains('lit');marks()});

$('#words').innerHTML=W.map(w=>`<li><b lang="en">${w[0]}</b><i>${w[1]}</i><span>${w[2]}</span></li>`).join('');
$('#fly').innerHTML=W.map(w=>`<span>${w[0]}</span>`).join('');
const rows=$$('#words li'),chips=$$('#fly span');
/* 轉場：每個字從課本的位置飛到單字冊的那一格 */
function fly(t){
  chips.forEach((c,i)=>{
    const k=clamp((t-.12-i*.045)/.5),on=t>0&&t<1&&k>0&&k<1;c.style.visibility=on?'visible':'hidden';
    if(!calm)rows[i].style.opacity=k>=1||t===0&&JG.now>=BI?1:t>0||JG.now<BI?clamp((k-.86)/.14):1;
    if(!on)return;
    const a=keys[i].getBoundingClientRect(),b=rows[i].getBoundingClientRect(),e=ease(k),w=c.offsetWidth,h=c.offsetHeight;
    const x=mix(a.left+a.width/2,b.left+20+w/2,e),y=mix(a.top+a.height/2,b.top+b.height/2,e)-Math.sin(e*Math.PI)*innerHeight*.16;
    c.style.transform=`translate(${x-w/2}px,${y-h/2}px) rotate(${Math.sin(e*Math.PI)*(i%2?-14:14)}deg) scale(${1+Math.sin(e*Math.PI)*.15})`;
  });
}

const set=(e,t)=>{if(e.textContent!=t)e.textContent=t};
/* ---- 時程：每日提交次數，取自捲字的版本紀錄 ---- */
const GIT={'11/09':7,'11/10':5,'11/12':2,'11/13':4,'11/14':136,'11/15':13,'11/16':4,'11/18':13,'11/19':18,'11/20':20,'11/21':7,'11/22':4,'11/23':17,'11/24':1,'11/29':22,'11/30':7,'12/01':2,'12/02':7,'12/03':12,'12/04':9,'12/05':8,'12/06':18,'12/07':38,'12/09':8,'12/10':10,'12/12':6,'12/14':8,'12/15':3,'12/16':1,'12/17':4,'12/18':3,'12/21':3,'12/22':3,'12/23':19,'12/24':25,'12/25':4,'12/27':2};
const MS=[['11/09','最早的版本紀錄'],['11/17','校板最早紀錄','b'],['11/19','單字對戰'],['11/21','課文書架'],['12/03','首次上傳測試版'],['12/18','片語模型'],['12/24','App Store 上架'],['12/27','集問第一版','w']];
const DL=[...Array(49)].map((_,i)=>{const d=new Date(2026,10,9+i),p=n=>String(n).padStart(2,'0');return p(d.getMonth()+1)+'/'+p(d.getDate())});
$('#bars').innerHTML=DL.map(d=>`<i class="${MS.some(m=>m[0]===d)?'m':''}" style="--h:${(GIT[d]||0)/136}"></i>`).join('');
$('#ms').innerHTML=MS.map(m=>`<li class="${m[2]||''}"><b>${m[0].replace(/^0/,'')}</b>${m[1]}</li>`).join('');
const bars=$$('#bars i'),mss=$$('#ms li'),CUM=DL.map((s=>d=>s+=GIT[d]||0)(0));
function time(p){const n=p*49;bars.forEach((e,i)=>e.style.transform=`scaleY(${ease(clamp((n-i)/3))})`);mss.forEach((e,i)=>e.classList.toggle('on',n>=DL.indexOf(MS[i][0])+.8));$('#cmt').textContent=CUM[Math.min(48,Math.max(0,Math.ceil(n)-1))]}
function role(p){$$('.rl li').forEach((e,i)=>e.classList.toggle('on',p>.08+i*.14))}
/* 課本版面：先排除側欄與單字表，再排除筆跡，最後留下課文 */
const pgk=$$('#pg [data-k]');
function layout(p){const n=p<=0?-1:Math.min(2,Math.floor(p*3));pgk.forEach(e=>{const k=+e.dataset.k;e.classList.toggle('hit',n===k);e.classList.toggle('off',n>k)});$('#pg').classList.toggle('done',n===2);$$('#rm li').forEach((e,i)=>{e.classList.toggle('on',i<=n);e.classList.toggle('now',i===n&&p<1)})}
/* 逐字標記：企劃書圖四的實際結果，第 8 輪沒有標出，第 9 輪認得 */
$('#bio').innerHTML='Please turn the lights off before you leave.'.split(' ').map(w=>`<li class="${w==='turn'?'b':w==='off'?'i':''}"><b>${w}</b><span lang="zh-Hant">不是片語</span></li>`).join('');const bios=$$('#bio li');
function chunk(p){const r9=p>.52;bios.forEach((e,i)=>{const on=r9?p>.52+i*.035:p>.06+i*.035,hit=r9&&on&&(e.classList.contains('b')||e.classList.contains('i'));e.classList.toggle('on',on||r9);e.classList.toggle('hit',!!hit);set(e.lastChild,hit?(e.classList.contains('b')?'片語開頭':'片語其餘'):'不是片語')});
  set($('#ckm'),p>.85?'第 9 輪：找到 turn off（關掉）':r9?'第 9 輪：辨識中…':p>.36?'第 8 輪：沒有找到片語':'第 8 輪：辨識中…');$('#ckm').classList.toggle('ok',p>.85)}
function model(p){$$('#pipe li').forEach((e,i)=>e.classList.toggle('on',p>.05+i*.3))}
const rds=$$('#rd strong');
function evals(p){rds.forEach((e,i)=>{const k=ease(clamp((p-.08-i*.27)/.24));set(e,Math.round(mix(+e.dataset.f,+e.dataset.n,k))+(e.dataset.u||''));e.closest('li').classList.toggle('on',p>.04+i*.27)})}
const LM=[['練過的片語',81,101],['沒練過的片語',7,18]];
$('#lm').innerHTML=LM.map(l=>`<li><p><b>${l[0]}</b><span>${l[1]} / ${l[2]} 題</span></p><strong>0%</strong><i></i></li>`).join('');const lms=$$('#lm li');
function limit(p){lms.forEach((e,i)=>{const v=LM[i][1]/LM[i][2]*ease(clamp((p-i*.35)/.5));set(e.querySelector('strong'),Math.round(v*100)+'%');e.querySelector('i').style.setProperty('--w',v)})}
const nm=$$('#ntc mark'),nl=$$('#ntc li'),qas=$$('#qa li');
function dates(p){tri('dates',p);nm.forEach((e,i)=>e.classList.toggle('on',p>.08+i*.1));nl.forEach((e,i)=>{e.classList.toggle('on',p>.4+i*.12);const k=p>.82+i*.1;e.classList.toggle('ok',k);set(e.querySelector('em'),k?'已加入':'加入行事曆')})}
function ask(p){qas.forEach((e,i)=>e.style.setProperty('--w',ease(clamp((p-i*.2)/.5))))}
function check(p){tri('check',p);$('.why').classList.toggle('lit',p>.34)}
/* 集問課堂端：數字和 App 的示範資料相同 */
const TB=[['受力分析畫圖',19,68],['合力列式',5,18],['重力分解計算',4,14]];
$('#tl').innerHTML=TB.map(t=>`<li><p><b>${t[0]}</b><span>${t[1]} 人・${t[2]}%</span></p><i></i></li>`).join('');const tls=$$('#tl i');
function teach(p){tls.forEach((e,i)=>e.style.setProperty('--w',TB[i][2]/100*ease(clamp((p-i*.18)/.5))));set($('#tn'),Math.round(28*ease(clamp(p/.7))))}
function next(p){const a=ease(clamp(p/.7)),b=ease(clamp((p-.25)/.5));set($('#n1'),Math.round(75*a));$('#n1p').style.transform=`scaleX(${.75*a})`;set($('#n2'),Math.round(10*b));$('#n2p').style.transform=`scaleX(${.1*b})`;const c=ease(clamp((p-.45)/.5));set($('#n3'),Math.round(25*c));$('#n3p').style.transform=`scaleX(${.25*c})`}
/* 分支圖：黑線走到分岔點，紅線才出發；兩條線同時抵達合併點，再一起往前 */
const g0=$('.g0'),g1=$('.g1'),gl=g1.getTotalLength(),gc=$$('#git circle').map(c=>[c,+c.getAttribute('cx'),c.classList.contains('b')]);
function reflect(p){tri('reflect',p);const q=clamp(p*1.15),x=30+500*q,r=clamp((x-130)/300),rx=r?g1.getPointAtLength(gl*r).x:0;
  g0.style.strokeDashoffset=1-q;g1.style.strokeDashoffset=1-r;g1.style.visibility=r?'visible':'hidden';gc.forEach(([c,cx,b])=>c.classList.toggle('on',p>0&&(b?rx:x)>=cx-1))}

/* ---- 間隔複習：答對一次往右一格 ---- */
function tri(id,p){const n=p<=0?-1:Math.min(2,Math.floor(p*3));$$(`#${id} .tri li`).forEach((e,i)=>{e.classList.toggle('on',i<=n);e.classList.toggle('now',i===n&&p<1)})}
/* ---- 第 82 名：數字滾輪 ---- */
const REEL=[[8,18],[2,32]];
$('#odo').innerHTML=REEL.map(([d,n])=>`<div>${Array.from({length:n+1},(_,i)=>`<i>${(d+n-i)%10}</i>`).join('')}</div>`).join('');
const reels=$$('#odo div');
function odo(t){reels.forEach((r,i)=>r.style.transform=`translateY(${-REEL[i][1]*(calm?1:1-Math.pow(1-clamp(t),3+i))}em)`)}
/* ---- 投影片進度 ---- */
const S=JG.secs=$$('main>section').map(el=>({el,s:el.querySelector('.s'),time:0,cover:0}));
$('#rail').innerHTML=S.map(o=>`<a href="#${o.el.id}" aria-label="${o.el.dataset.name}" title="${o.el.dataset.name}" data-app="${o.el.dataset.app||''}"></a>`).join('');
const dots=$$('#rail a');let vh=innerHeight,cur=-1;
function measure(){vh=innerHeight;S.forEach(o=>{o.h=o.s.offsetHeight;o.s.style.setProperty('--top',Math.min(0,vh-o.h)+'px')})}
const at=id=>S.find(o=>o.el.id===id),BI=S.indexOf(at('book'));
const live=id=>{const o=at(id);return calm||o.top<vh&&o.cover<1};
const navs=$$('#bar nav a').map(a=>[a,S.indexOf(at(a.hash.slice(1))),a.dataset.to?S.indexOf(at(a.dataset.to)):S.length]);
// 每張投影片有自己的時鐘：蓋上一半後開始走，完全離開畫面就歸零，回來會重播
const run=(id,wait,len)=>calm?1:clamp((at(id).time-wait)/len);
function frame(dt=0){
  const tops=S.map(o=>o.el.getBoundingClientRect().top);let now=0;
  S.forEach((o,i)=>{
    o.top=tops[i];
    o.cover=i<S.length-1?clamp(1-tops[i+1]/vh):0;                 // 0 完整顯示，1 被下一張蓋住
    if(tops[i]<vh*.5)now=i;
    if(tops[i]>=vh||o.cover>=1)o.time=0;else if(tops[i]<vh*.45&&o.cover<.5)o.time+=dt;
    if(!calm&&o.cover<1&&tops[i]<vh)o.s.style.transform=o.cover?`scale(${1-o.cover*.07})`:'';
  });
  JG.now=now;
  if(now!==cur){cur=now;dots.forEach((d,i)=>d.classList.toggle('on',i===now));$('#rail').classList.toggle('inv','inv' in S[now].el.dataset);$('#count b').textContent=now+1;document.documentElement.dataset.app=S[now].el.dataset.app||'';navs.forEach(([a,f,t])=>a.classList.toggle('on',now>=f&&now<t))}
  const s=at('scan'),ph=$('.paper').offsetHeight,k=calm?0:s.cover>=.5?1.1:run('scan',.7,3.2)*1.1;$('#beam').style.top=k*100+'%';beamAt=k*ph;marks();
  fly(s.cover);
  odo(run('rank',0,2.8));
  if(live('role'))role(run('role',.5,3.6));if(live('time'))time(run('time',.6,5));if(live('layout'))layout(run('layout',.9,6));
  if(live('chunk'))chunk(run('chunk',.8,8));if(live('model'))model(run('model',.5,3.4));if(live('eval'))evals(run('eval',.6,6));if(live('limit'))limit(run('limit',.6,3.4));if(live('check'))check(run('check',.8,5));
  if(live('dates'))dates(run('dates',.8,6));if(live('ask'))ask(run('ask',.7,2.6));if(live('teach'))teach(run('teach',.6,2.6));if(live('next'))next(run('next',.4,2.4));if(live('reflect'))reflect(run('reflect',.8,5));
}
JG.frame=frame;

/* ---- GSAP：每張投影片一條 0.75 秒的進場時間軸，換頁時有視差與先導帶 ---- */
if(!calm){
  gsap.registerPlugin(ScrollTrigger);gsap.defaults({duration:.75,ease:'expo.out'});
  S.forEach((o,i)=>{
    const h=o.el.querySelector('h1,h2');h.innerHTML=h.innerHTML.split(/<br>/).map(l=>`<span class="ln"><span>${l}</span></span>`).join('');
    const rest=[...o.el.querySelectorAll('.txt>*,.head>*,.over,.under,.tiles>li,.qs>li,.tl,.roles,.bio,.rds>li,.lm,.gitb,.col>.fine,.modes>li,.plans>li,.col>.fine')].filter(e=>e!==h);
    const tl=gsap.timeline({scrollTrigger:i?{trigger:o.el,start:'top 42%',toggleActions:'play none none reverse'}:null,delay:i?0:.15});
    tl.from(h.querySelectorAll('.ln>span'),{yPercent:112,rotate:2.500,transformOrigin:'0 100%',stagger:.09}).from(rest,{y:56,autoAlpha:0,stagger:.055},'<.12');
    if(!i)return;
    const st={trigger:o.el,start:'top bottom',end:'top top',scrub:true};
    gsap.fromTo(o.el.querySelector('.in'),{y:()=>innerHeight*.16},{y:0,ease:'none',scrollTrigger:{...st,invalidateOnRefresh:true}});
    const e=document.createElement('div');e.className='edge';o.el.prepend(e);
    gsap.timeline({scrollTrigger:{...st}}).to(e,{scaleY:1,ease:'sine.out',duration:1}).to(e,{scaleY:0,ease:'sine.in',duration:1});
    if(!/rank|^.g$/.test(o.el.id))gsap.from(o.s,{backgroundColor:'#fbdadc',ease:'none',scrollTrigger:{...st}});
  });
}

/* ---- 播放與換頁：滾輪、滑動、方向鍵一次換一張，動畫照自己的時間跑 ---- */
const STAY={top:7,why:14,role:14,jg:6,scan:9,book:7,decide:15,layout:12,chunk:14,model:13,eval:16,limit:11,check:12,wg:6,wengo:11,teach:11,bg:6,notice:11,dates:14,ask:12,time:11,rank:8,next:10,reflect:13};   // 每張停留秒數；總長要超過 3 分鐘
const topOf=o=>o.el.getBoundingClientRect().top+scrollY,extra=o=>Math.max(0,o.h-vh);      // extra：內容比螢幕高的部分
const jump=y=>scrollTo({top:y,behavior:'instant'});
const btn=$('#play');let idx=0,busy=null,auto=false,stay=0,panned=false;
function go(i){
  i=clamp(i,0,S.length-1);if(busy)return;
  const y=topOf(S[i]);stay=0;panned=false;
  if(calm){idx=i;jump(y);return}
  if(i===idx&&Math.abs(y-scrollY)<2)return;
  const from=idx,p={y:scrollY};idx=i;
  if(i===from-1)p.y=Math.min(p.y,topOf(S[from]));
  busy=gsap.to(p,{y,duration:from===BI-1&&i===BI?2.3:1.5,ease:'power2.inOut',onUpdate:()=>jump(p.y),onComplete:()=>{busy=null;jump(topOf(S[idx]))}});
}
function label(){const end=!auto&&idx===S.length-1,t=auto?'暫停播放':end?'從頭播放':'自動播放';btn.dataset.s=auto?'pause':end?'again':'play';btn.title=t+'（空白鍵）';btn.setAttribute('aria-label',t)}
function play(on){auto=on;if(on&&idx===S.length-1)go(0);label()}
function step(d){auto=false;go(idx+d);label()}
function pan(y,sec){const p={y:scrollY};gsap.to(p,{y,duration:sec,ease:'sine.inOut',onUpdate:()=>{if(!busy&&auto)jump(p.y)}})}

function settle(){measure();if(!calm&&!busy){const o=S[idx],y=topOf(o);jump(clamp(scrollY,y,y+extra(o)))}frame()}
history.scrollRestoration='manual';
const ro=new ResizeObserver(settle);S.forEach(o=>ro.observe(o.s));addEventListener('resize',settle);measure();
if(calm){addEventListener('scroll',()=>frame(),{passive:true});frame()}
else{
  document.documentElement.classList.add('deck');btn.hidden=false;label();
  btn.onclick=()=>play(!auto);
  const h=S.findIndex(o=>'#'+o.el.id===location.hash);if(h>0){idx=h;jump(topOf(S[h]))}
  let last=scrollY;gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((t,ms)=>{
    const dt=Math.min(ms/1000,.05),y=scrollY;JG.velocity+=((y-last)*.6-JG.velocity)*.15;last=y;frame(dt);
    if(busy)return;
    const o=S[idx],x=extra(o),len=(STAY[o.el.id]||0)+(x>40?2.5:0);
    if(auto&&idx<S.length-1){stay+=dt;if(x>40&&!panned&&stay>len*.35){panned=true;pan(topOf(o)+x,1.8)}if(stay>=len)go(idx+1)}
    else if(auto){auto=false;label()}
    btn.style.setProperty('--p',auto&&len?clamp(stay/len):0);
  });
  /* 內容比螢幕高時，先在這一張裡面移動，到底了再換頁 */
  const inside=d=>{const o=S[idx],y=topOf(o),n=clamp(scrollY+d,y,y+extra(o));if(Math.abs(n-scrollY)<1)return false;auto=false;label();jump(n);return true};
  let wt=0,used=false;
  addEventListener('wheel',e=>{
    if(e.ctrlKey)return;e.preventDefault();
    const now=e.timeStamp,d=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?vh:1),a=Math.abs(d);
    if(now-wt>200)used=false;                             // 觸控板餘速不算新的一次
    wt=now;if(busy||used||a<4)return;
    if(!inside(d)){used=true;step(Math.sign(d))}
  },{passive:false});
  let ty=null,ly=0,moved=false;
  addEventListener('touchstart',e=>{ty=e.touches.length===1?ly=e.touches[0].clientY:null;moved=false},{passive:true});
  addEventListener('touchmove',e=>{if(ty===null||e.touches.length>1)return;e.preventDefault();const y=e.touches[0].clientY;if(!busy&&inside(ly-y))moved=true;ly=y},{passive:false});
  addEventListener('touchend',()=>{if(ty===null)return;const d=ty-ly;ty=null;if(!moved&&!busy&&Math.abs(d)>40)step(Math.sign(d))});
}
document.querySelector('main').addEventListener('click',e=>{if(e.target.closest('button,a')&&auto){auto=false;label()}});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const i=S.findIndex(o=>'#'+o.el.id===a.hash);if(i>=0){e.preventDefault();auto=false;go(i);label();history.replaceState(null,'',a.hash)}});
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key===' '&&!calm&&!e.target.closest('button,a')){e.preventDefault();play(!auto);return}
  const d={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[e.key];
  if(e.key==='Home'){e.preventDefault();auto=false;go(0);label();return}
  if(d&&!(calm&&/Up|Down/.test(e.key))){e.preventDefault();step(d)}
});
JG.go=go;JG.play=play;JG.state=()=>({idx,busy:!!busy,auto,stay});
}

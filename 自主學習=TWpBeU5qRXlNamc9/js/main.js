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

/* ---- 例句：一個字一個字出現，目標單字最後標起來 ---- */
$('#sent').innerHTML='Electric vehicles are becoming more popular in the city because they produce less pollution.'.split(' ').map(w=>`<span${w==='vehicles'?' class="key"':''}>${w}</span>`).join(' ');
const sents=$$('#sent span');
function sent(p){sents.forEach((e,i)=>{const k=clamp((p*1.5-i*.07)/.12);e.style.opacity=k;e.style.transform=`translateY(${(1-ease(k))*14}px)`});$('#sent .key').classList.toggle('lit',p>.74);$('#szh').style.opacity=clamp((p-.78)/.2)}

/* ---- AI 翻譯：查不到 → 翻譯中 → 有答案 ---- */
const ais=$$('#ais li');
function ai(p){const n=p<=0?-1:p<.3?0:p<.75?1:2;ais.forEach((e,i)=>{e.classList.toggle('on',i<=n);e.classList.toggle('done',i<n)})}

/* ---- 對戰：2.5 秒時答對，得 91 分（計分曲線見 App 的單字對戰規則） ---- */
const opt=$$('#dopt li');
function duel(p){
  const used=Math.min(2.5,p*3.6),won=p>.72,n=188+Math.round(91*ease(clamp((p-.74)/.22))),d=$('#dme');
  $('#dsec').textContent=Math.ceil(10-used);$('#dbar').style.transform=`scaleX(${1-used/10})`;
  opt.forEach((e,i)=>{e.classList.toggle('ok',won&&!i);e.classList.toggle('dim',won&&i>0)});if(d.textContent!=n)d.textContent=n;
}

/* ---- 分享代碼：翻牌落定；期限選項和 App 相同 ---- */
const CODE='K7Q3P9XM',AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
$('#code').innerHTML=[...CODE].map((c,i)=>(i===4?'<em></em>':'')+`<i>${c}</i>`).join('');
const tiles=$$('#code i');
function code(p){tiles.forEach((e,i)=>{const k=clamp((p-i*.075)/.4),n=Math.floor((1-k)*9),ch=k>=1?CODE[i]:AB[(n*7+i*11)%AB.length];
  if(e.textContent!==ch)e.textContent=ch;e.classList.toggle('ok',k>=1);const f=k>=1||k<=0?0:((1-k)*9)%1;e.style.transform=k>=1?'':`rotateX(${(f-.5)*110}deg)`})}
const EXP=['1 小時','6 小時','1 天','3 天','1 週'];
function exp(i){$('#expmsg').textContent=`${EXP[i]}後失效，已加入者不受影響`;[...$('#exp').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i))}
$('#exp').innerHTML=EXP.map(t=>`<button type="button">${t}</button>`).join('');[...$('#exp').children].forEach((b,i)=>b.onclick=()=>exp(i));exp(3);

/* ---- 共同清單、好友、排行（人名與積分是示範資料，和截圖相同） ---- */
const C={柚子:'#f7d774',單字狂人:'#f3a9a0',阿光:'#a9d9c2',小海:'#a8c8f0',HowWeiChi:'#fff'};
const av=n=>`<i class="av" style="--c:${C[n]||'#cfc8d4'}">${n[0]}</i>`;
const ADD=[['柚子','harbor','港口'],['阿光','remote','遙遠的'],['小海','lantern','燈籠'],['HowWeiChi','vanish','消失']];
$('#adds').innerHTML=ADD.map(a=>`<li>${av(a[0]).replace('#fff','#f3a9a0')}<b lang="en">${a[1]}</b>${a[2]}<span>${a[0]} 加入</span></li>`).join('');
const adds=$$('#adds li');
function group(p){let n=44;adds.forEach((e,i)=>{const k=calm?1:clamp((p-.05-i*.17)/.16);n+=k>=1;e.style.opacity=k;e.style.transform=`translateX(${(1-ease(k))*70}px)`});const g=$('#gn');if(g.textContent!=n)g.textContent=n}
$('#pals').innerHTML=[['單字狂人','對戰中',1684],['柚子','在線上',1342],['阿光','在房間等待',1250]].map(f=>`<li>${av(f[0])}<div>${f[0]}<br><span class="${f[1]==='對戰中'?'':'on'}">${f[1]}</span></div><b>${f[2]}</b></li>`).join('');

const LB=[['單字狂人',1684],['背書的熊',1612],['柚子',1522],['早八倖存者',1431],['圖書館常客',1310]];
$('#ladder').innerHTML=LB.map(r=>`<li><em></em>${av(r[0])}${r[0]}<b>${r[1]}</b></li>`).join('')+`<li class="me"><em></em>${av('HowWeiChi')}HowWeiChi（您）<b></b></li>`;
const lad=$$('#ladder li'),pos=lad.map((_,i)=>i);let lt=0;
function ladder(p){
  const me=calm?1540:Math.round(mix(1208,1702,ease(clamp((p-.06)/.8)))),v=[...LB.map(r=>r[1]),me];
  lad[5].querySelector('b').textContent=me;
  const now=performance.now(),d=lt?Math.min(.05,(now-lt)/1000):1;lt=now;
  v.forEach((s,i)=>{const r=v.filter(x=>x>s).length;pos[i]+=(r-pos[i])*(calm?1:1-Math.exp(-d*11));lad[i].style.transform=`translateY(calc(var(--r)*${pos[i].toFixed(3)}))`+(i===5?' scale(1.03)':'');const em=lad[i].firstChild;if(em.textContent!=r+1)em.textContent=r+1});
}

/* ---- 間隔複習：答對一次往右一格 ---- */
const DAYS=[1,2,4,7,15,30],set=(e,t)=>{if(e.textContent!=t)e.textContent=t},num=n=>Math.round(n).toLocaleString('en');
$('#steps').innerHTML=DAYS.map(d=>`<li><i style="height:${8+d/30*92}%"></i><b>${d} 天</b></li>`).join('');const days=$$('#steps li');
function daily(p){const n=Math.min(5,Math.floor(p*6));days.forEach((e,i)=>e.className=i<n?'done':i===n?'now':'');set($('#srsmsg'),n?`答對 ${n} 次，${DAYS[n]} 天後再複習`:'首次學習，1 天後複習')}
/* 片語、三步驟 */
function phrase(p){$('#phs mark').classList.toggle('lit',p>.3);$('#phr').classList.toggle('on',p>.55)}
function tri(id,p){const n=p<=0?-1:Math.min(2,Math.floor(p*3));$$(`#${id} .tri li`).forEach((e,i)=>{e.classList.toggle('on',i<=n);e.classList.toggle('now',i===n&&p<1)})}
/* 程度測驗、考前倒數 */
const lqp=$$('#lqp i'),llp=$$('#llp i');
function level(p){const q=Math.round(18*clamp(p/.55)),l=p>=.8?4:[1,2,3,5,4,3,4][Math.min(6,Math.floor(p/.8*7))],k=ease(clamp((p-.35)/.65));
  set($('#lq'),q);lqp.forEach((e,i)=>e.classList.toggle('on',i<q));set($('#ll'),l);llp.forEach((e,i)=>e.classList.toggle('on',i<l));set($('#ld'),'D-'+Math.round(mix(100,30,k)));$('#ldp').style.transform=`scaleX(${1-k*.7})`}
/* 字庫：數字與長條一起長 */
const BK=[['大考詞彙',6064],['托福 TOEFL',6781],['國中小 1200',1206],['多益 TOEIC',1242],['雅思 IELTS',4770]];
$('#bank').innerHTML=BK.map(b=>`<li><div>${b[0]}</div><b>${num(b[1])}</b><i></i></li>`).join('');const bks=$$('#bank li').map(e=>[e.querySelector('b'),e.querySelector('i')]);
function banks(p){bks.forEach(([b,i],k)=>{const e=ease(clamp((p-k*.07)/.7));set(b,num(BK[k][1]*e));i.style.width=BK[k][1]/6781*100*e+'%'})}
/* 四種練習 */
$('#m3').innerHTML=[...'broaden'].map(()=>'<i></i>').join('');$('#m4').innerHTML='<i></i>'.repeat(17);const m3=$$('#m3 i'),m4=$$('#m4 i');
function modes(p,t){$('#m1').classList.toggle('hit',p>.2);$('#m2').classList.toggle('fill',p>.42);const n=4+Math.floor(clamp((p-.5)/.4)*3);
  m3.forEach((e,i)=>{set(e,i<n?'broaden'[i]:'');e.classList.toggle('cur',i===n)});m4.forEach((e,i)=>e.style.height=(18+Math.abs(Math.sin(i*1.9+t*2.2)*Math.sin(i*.55+t))*76)+'%')}
/* 考古題：115 學年度各題型題數，加起來 45 題 */
const EX=[['詞彙題',10],['綜合測驗',10],['文意選填',10],['篇章結構',4],['閱讀測驗',11]];
$('#exl').innerHTML=EX.map(e=>`<li><span>${e[0]}</span><i></i><b>${e[1]}</b></li>`).join('');const exs=$$('#exl li').map(e=>[e.querySelector('i'),e.querySelector('b')]);
function exam(p){let s=0;exs.forEach(([i,b],k)=>{const n=Math.round(EX[k][1]*ease(clamp((p-k*.15)/.4)));s+=n;set(b,n);i.style.setProperty('--w',n/11)});set($('#exn'),s)}
function why(p){$('.why').classList.toggle('lit',p>.35);$('#wm').classList.toggle('on',p>.6)}
/* 連續天數：3、7、30 天各升一級（和 App 的徽章等級相同） */
$('#cal').innerHTML='<i></i>'.repeat(30);const cal=$$('#cal i');
function habit(p){const n=Math.round(30*p);cal.forEach((e,i)=>{e.classList.toggle('on',i<n);e.classList.toggle('up',i<n&&[2,6,29].includes(i))});set($('#cn'),n);set($('#cm'),n<3?'連續 3 天，可獲得第 1 級徽章':n<7?'已獲得第 1 級徽章':n<30?'已升至第 2 級徽章':'已升至第 3 級徽章')}
/* 主題色：自己輪流換，也可以點 */
const TH=[['phoenix','鳳凰紅','#a3162e'],['amber','琥珀','#b0661a'],['pine','松針','#2f6b4f'],['ink','墨藍','#24407a'],['plum','梅子','#7a2c5c'],['graphite','石墨','#3b3a38'],['action','天空藍','#0066cc']];
$('#swt').innerHTML=TH.map(t=>`<button type="button"><i style="--c:${t[2]}"></i>${t[1]}</button>`).join('');const sws=$$('#swt button');let th=-1,thand=null;
JG.shot=f=>`themes/${TH[Math.max(0,th)][0]}-${f?'dark':'light'}-system`;JG.shots=TH.flatMap(t=>[`themes/${t[0]}-light-system`,`themes/${t[0]}-dark-system`]);
function theme(i){if(i===th)return;th=i;const s=$('#themes').style;s.setProperty('--a',TH[i][2]);s.setProperty('--at',TH[i][2]);sws.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));if(calm||!document.documentElement.classList.contains('gl')){$('#ti1').src=`img/${JG.shot()}.webp`;$('#ti2').src=`img/${JG.shot(1)}.webp`}}
sws.forEach((b,i)=>b.onclick=()=>{thand=i;theme(i)});
function themes(p){if(p<=0)thand=null;theme(thand??(calm?0:Math.min(7,Math.floor(p*8))%7))}

/* ---- 第 82 名：數字滾輪 ---- */
const REEL=[[8,18],[2,32]];
$('#odo').innerHTML=REEL.map(([d,n])=>`<div>${Array.from({length:n+1},(_,i)=>`<i>${(d+n-i)%10}</i>`).join('')}</div>`).join('');
const reels=$$('#odo div');
function odo(t){reels.forEach((r,i)=>r.style.transform=`translateY(${-REEL[i][1]*(calm?1:1-Math.pow(1-clamp(t),3+i))}em)`)}
/* ---- 投影片進度 ---- */
const S=JG.secs=$$('main>section').map(el=>({el,s:el.querySelector('.s'),time:0,cover:0}));
$('#rail').innerHTML=S.map(o=>`<a href="#${o.el.id}" aria-label="${o.el.dataset.name}" title="${o.el.dataset.name}"></a>`).join('');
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
  if(now!==cur){cur=now;dots.forEach((d,i)=>d.classList.toggle('on',i===now));$('#rail').classList.toggle('inv','inv' in S[now].el.dataset);$('#count b').textContent=now+1;navs.forEach(([a,f,t])=>a.classList.toggle('on',now>=f&&now<t))}
  const s=at('scan'),ph=$('.paper').offsetHeight,k=calm?0:s.cover>=.5?1.1:run('scan',.7,3.2)*1.1;$('#beam').style.top=k*100+'%';beamAt=k*ph;marks();
  fly(s.cover);
  sent(run('card',.5,3.2));ai(run('ai',.7,3));duel(run('battle',.6,3.6));
  code(run('share',.1,2));group(run('group',.5,3));
  if(at('board').top<vh)ladder(run('board',.6,3.6));
  odo(run('rank',0,2.8));
  if(live('daily'))daily(run('daily',.8,3.6));if(live('phrase'))phrase(run('phrase',.6,3));
  if(live('shelf'))tri('shelf',run('shelf',.6,3.3));if(live('books'))tri('books',run('books',.6,3.3));
  if(live('level'))level(run('level',.5,3.6));if(live('banks'))banks(run('banks',.3,2.6));
  if(live('modes'))modes(run('modes',.7,4),calm?1:at('modes').time);if(live('exam'))exam(run('exam',.5,2.8));
  if(live('stats'))why(run('stats',.6,3.4));if(live('habit'))habit(run('habit',.6,3.4));if(live('themes'))themes(run('themes',.8,6.4));
}
JG.frame=frame;

/* ---- GSAP：每張投影片一條 0.75 秒的進場時間軸，換頁時有視差與先導帶 ---- */
if(!calm){
  gsap.registerPlugin(ScrollTrigger);gsap.defaults({duration:.75,ease:'expo.out'});
  S.forEach((o,i)=>{
    const h=o.el.querySelector('h1,h2');h.innerHTML=h.innerHTML.split(/<br>/).map(l=>`<span class="ln"><span>${l}</span></span>`).join('');
    const rest=[...o.el.querySelectorAll('.txt>*,.head>*,.over,.under,.tiles>li,.bank>li,.modes>li,.plans>li,.col>.fine')].filter(e=>e!==h);
    const tl=gsap.timeline({scrollTrigger:i?{trigger:o.el,start:'top 42%',toggleActions:'play none none reverse'}:null,delay:i?0:.15});
    tl.from(h.querySelectorAll('.ln>span'),{yPercent:112,rotate:2.500,transformOrigin:'0 100%',stagger:.09}).from(rest,{y:56,autoAlpha:0,stagger:.055},'<.12');
    if(!i)return;
    const st={trigger:o.el,start:'top bottom',end:'top top',scrub:true};
    gsap.fromTo(o.el.querySelector('.in'),{y:()=>innerHeight*.16},{y:0,ease:'none',scrollTrigger:{...st,invalidateOnRefresh:true}});
    const e=document.createElement('div');e.className='edge';o.el.prepend(e);
    gsap.timeline({scrollTrigger:{...st}}).to(e,{scaleY:1,ease:'sine.out',duration:1}).to(e,{scaleY:0,ease:'sine.in',duration:1});
    if(!/board|rank|battle|themes/.test(o.el.id))gsap.from(o.s,{backgroundColor:'#fbdadc',ease:'none',scrollTrigger:{...st}});
  });
}

/* ---- 播放與換頁：滾輪、滑動、方向鍵一次換一張，動畫照自己的時間跑 ---- */
const STAY={top:4,scan:6.5,book:5.5,card:6.5,ai:6.5,share:6.5,group:6.5,friends:6,battle:7.5,board:7.5,rank:6,daily:6.5,phrase:6,shelf:6,books:6,level:6.5,banks:5.5,modes:7,exam:6.5,stats:7,habit:6.5,themes:8.5,price:7};   // 每張停留秒數
const topOf=o=>o.el.getBoundingClientRect().top+scrollY,extra=o=>Math.max(0,o.h-vh);      // extra：內容比螢幕高的部分
const jump=y=>scrollTo({top:y,behavior:'instant'});
const btn=$('#play');let idx=0,busy=null,auto=!calm,stay=0,panned=false;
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
  if(d&&!(calm&&/Up|Down/.test(e.key))){e.preventDefault();step(d)}
});
JG.go=go;JG.play=play;JG.state=()=>({idx,busy:!!busy,auto,stay});
}

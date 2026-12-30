// 捲字頁的投影片：示範動畫各有自己的時鐘，頁面照一般方式捲動。3D 手機在 scene.js，兩邊用 window.JG 溝通。
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const set = (e, t) => { if (e.textContent != t) e.textContent = t; }, num = n => Math.round(n).toLocaleString('en');
const JG = window.JG = { calm, velocity: 0 };

const W = [['lively', 'adj.', '活潑的・鮮明的'], ['arrange', 'v.', '安排・排列'], ['aroma', 'n.', '濃香・香氣'], ['generous', 'adj.', '慷慨的'], ['hesitate', 'v.', '猶豫・遲疑'], ['customer', 'n.', '顧客・客戶'], ['flavor', 'n./v.', '滋味・調味品'], ['vanish', 'v.', '消失・不見']];
const T = ['Every weekend, a quiet street behind our school turns into a [lively] market. Vendors [arrange] their stalls before sunset, and the [aroma] of grilled corn drifts through the air.', 'My grandmother was [generous] to students who had run out of money, and she never [hesitated] to fill their bowls again.', 'Today the stall is gone, but her old [customers] still remember the [flavor]. Kindness is the only recipe that will never [vanish].'];
$('#para').innerHTML = T.map(p => `<p>${p.replace(/\[(\w+)\]/g, '<button type="button" aria-pressed="false">$1</button>')}</p>`).join('');
const keys = $$('#para button'), hand = keys.map(() => null); let beam = 0;
function marks() { let n = 0; keys.forEach((b, i) => { const on = hand[i] ?? (calm || b.offsetTop + 10 < beam); n += on; if (b.classList.contains('lit') !== on) { b.classList.toggle('lit', on); b.setAttribute('aria-pressed', on); } }); set($('#n'), n); }
keys.forEach((b, i) => b.onclick = () => { hand[i] = !b.classList.contains('lit'); marks(); });
$('#wl').innerHTML = W.map(w => `<li><b lang="en">${w[0]}</b><i>${w[1]}</i><span>${w[2]}</span></li>`).join('');
$('#fly').innerHTML = W.map(w => `<span>${w[0]}</span>`).join('');
const rows = $$('#wl li'), chips = $$('#fly span');
// 換頁時，每個字從課本飛到單字冊的那一格
function fly(t) {
  if (innerWidth <= 760) t = 0;   // 手機版不飛字，免得蓋住標題
  chips.forEach((c, i) => {
    const k = clamp((t - .12 - i * .045) / .5), on = !calm && t > 0 && t < 1 && k > 0 && k < 1; c.style.visibility = on ? 'visible' : 'hidden';
    if (!calm) rows[i].style.opacity = t <= 0 || t >= 1 ? 1 : clamp((k - .86) / .14);
    if (!on) return;
    const a = keys[i].getBoundingClientRect(), b = rows[i].getBoundingClientRect(), e = ease(k), w = c.offsetWidth, h = c.offsetHeight;
    const x = mix(a.left + a.width / 2, b.left + 20 + w / 2, e), y = mix(a.top + a.height / 2, b.top + b.height / 2, e) - Math.sin(e * Math.PI) * innerHeight * .14;
    c.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) rotate(${Math.sin(e * Math.PI) * (i % 2 ? -14 : 14)}deg)`;
  });
}
const DAYS = [1, 2, 4, 7, 15, 30];
$('#steps').innerHTML = DAYS.map(d => `<li><i style="height:${8 + d / 30 * 92}%"></i><b>${d} 天</b></li>`).join(''); const days = $$('#steps li');
const daily = p => { const n = Math.min(5, Math.floor(p * 6)); days.forEach((e, i) => e.className = i < n ? 'done' : i === n ? 'now' : ''); set($('#srsmsg'), n ? `答對 ${n} 次，${DAYS[n]} 天後再複習` : '第一次學，1 天後複習'); };
const tris = $$('.tri li'), tri = p => { const n = p <= 0 ? -1 : Math.min(2, Math.floor(p * 3)); tris.forEach((e, i) => { e.classList.toggle('on', i <= n); e.classList.toggle('now', i === n && p < 1); }); };
const phrase = p => { $('#phs mark').classList.toggle('lit', p > .3); $('#phr').classList.toggle('on', p > .55); };
const opt = $$('#dopt li');
const duel = p => { const used = Math.min(2.5, p * 3.6), won = p > .72; set($('#dsec'), Math.ceil(10 - used)); $('#dbar').style.transform = `scaleX(${1 - used / 10})`; opt.forEach((e, i) => { e.classList.toggle('ok', won && !i); e.classList.toggle('dim', won && i > 0); }); set($('#dme'), 188 + Math.round(91 * ease(clamp((p - .74) / .22)))); };
const lqp = $$('#lqp i'), llp = $$('#llp i');
const level = p => { const q = Math.round(18 * clamp(p / .55)), l = p >= .8 ? 4 : [1, 2, 3, 5, 4, 3, 4][Math.min(6, Math.floor(p / .8 * 7))], k = ease(clamp((p - .35) / .65)); set($('#lq'), q); lqp.forEach((e, i) => e.classList.toggle('on', i < q)); set($('#ll'), l); llp.forEach((e, i) => e.classList.toggle('on', i < l)); set($('#ld'), 'D-' + Math.round(mix(100, 30, k))); $('#ldp').style.transform = `scaleX(${1 - k * .7})`; };
const bks = $$('.bank li').map(e => [e.querySelector('b'), e.querySelector('i'), +e.dataset.n]);
const banks = p => bks.forEach(([b, i, n], k) => { const e = ease(clamp((p - k * .07) / .7)); set(b, num(n * e)); i.style.width = n / 6781 * 100 * e + '%'; });
const why = p => { $('.why').classList.toggle('lit', p > .35); $('#wm').classList.toggle('on', p > .6); };
const TH = [['phoenix', '鳳凰紅', '#a3162e'], ['amber', '琥珀', '#b0661a'], ['pine', '松針', '#2f6b4f'], ['ink', '墨藍', '#24407a'], ['plum', '梅子', '#7a2c5c'], ['graphite', '石墨', '#3b3a38'], ['action', '天空藍', '#0066cc']];
$('#swt').innerHTML = TH.map(t => `<button type="button"><i style="--c:${t[2]}"></i>${t[1]}</button>`).join(''); const sws = $$('#swt button'); let th = -1, pick = null;
const shot = d => `${TH[Math.max(0, th)][0]}-${d ? 'dark' : 'light'}-system`, SH = '../img/shots/themes/juango/';
JG.url = n => n === 'theme' ? `${SH}${shot()}.webp` : n === 'theme2' ? `${SH}${shot(1)}.webp` : `img/${n}.webp`;
const theme = i => { if (i === th) return; th = i; $('#theme').style.setProperty('--a', TH[i][2]); sws.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $$('#theme .stage').forEach(s => s.querySelector('img').src = JG.url(s.dataset.scr)); };
sws.forEach((b, i) => b.onclick = () => { pick = i; theme(i); });
// 換配色前先把 14 張圖下載並解碼好（離這段還有一個半畫面就開始，一張解碼完再載下一張），播放時才不會邊換邊卡
const warm = [];
new IntersectionObserver((es, io) => { if (!es.some(e => e.isIntersecting)) return; io.disconnect();
  const urls = TH.flatMap(t => ['light', 'dark'].map(d => `${SH}${t[0]}-${d}-system.webp`));
  const next = () => { const u = urls.shift(); if (!u) return; const im = new Image(); warm.push(im); im.src = u; (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(next); };
  next();
}, { rootMargin: '150% 0px' }).observe($('#theme'));
const themes = p => { if (p <= 0) pick = null; theme(pick ?? (calm ? 0 : Math.min(7, Math.floor(p * 8)) % 7)); };

const S = JG.secs = $$('.jp').map(el => ({ el, s: el.querySelector('.s'), time: 0, cover: 0, top: 0 })); let vh = innerHeight;
const at = id => S.find(o => o.el.id === id), measure = () => { vh = innerHeight; S.forEach(o => { const h = o.s.offsetHeight; o.s.style.setProperty('--top', Math.min(0, vh - h) + 'px'); }); };
const DEMO = [['learn', .6, 3.6, daily], ['new', .6, 3.2, p => { const k = calm ? 0 : p * 1.1; $('#beam').style.top = k * 100 + '%'; beam = k * $('.paper').offsetHeight; marks(); }], ['shelf', .5, 3.3, tri], ['chunker', .5, 3, phrase], ['battle', .5, 3.6, duel], ['level', .4, 3.4, level], ['words', .2, 2.4, banks], ['stats', .5, 3.2, why], ['theme', .8, 6.4, themes]].map(([id, w, l, f]) => [at(id), w, l, f, -1]);
function frame(dt) {
  const tops = S.map(o => o.el.getBoundingClientRect().top);
  S.forEach((o, i) => {
    o.top = tops[i]; o.cover = i < S.length - 1 ? clamp(1 - tops[i + 1] / vh) : 0;
    if (tops[i] >= vh || o.cover >= 1) o.time = 0; else if (tops[i] < vh * .5 && o.cover < .5) o.time += dt;
    if (tops[i] < vh * .62) o.el.classList.add('show');
    if (!calm && innerWidth > 760 && tops[i] < vh) { const t = o.cover > 0 && o.cover < 1 ? `scale(${1 - o.cover * .06})` : ''; if (o.t !== t) o.s.style.transform = o.t = t; }
  });
  DEMO.forEach(d => { const o = d[0]; if (!calm && (o.top >= vh || o.cover >= 1) && d[4] !== -1 && d[4] !== 0) { d[3](0); d[4] = 0; return; } if (o.top < vh && o.cover < 1 || d[4] === -1) { const p = calm ? 1 : clamp((o.time - d[1]) / d[2]); if (p !== d[4]) { d[4] = p; d[3](p); } } });
  fly(at('new').cover);
}
const ro = new ResizeObserver(measure); S.forEach(o => ro.observe(o.s)); addEventListener('resize', measure); measure(); frame(0);
if (!calm) { let last = performance.now(), y = scrollY; const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; JG.velocity += ((scrollY - y) * .6 - JG.velocity) * .15; y = scrollY; if (S[S.length - 1].el.getBoundingClientRect().bottom > -200) frame(dt); JG.draw?.(now); }; requestAnimationFrame(loop); document.documentElement.classList.add('jd-on'); steps(); }
else S.forEach(o => o.el.classList.add('show'));

// 選單：先跳到前一刻，再捲最後一段，手機不會連轉好幾圈
function steps() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), i = a && !e.metaKey && !e.ctrlKey ? S.findIndex(o => '#' + o.el.id === a.hash) : -1; if (i < 0) return;
    e.preventDefault(); history.replaceState(null, '', a.hash); const y = i ? S[i].el.getBoundingClientRect().top + scrollY : 0;
    if (Math.abs(y - scrollY) > vh) scrollTo({ top: Math.max(0, y + (y > scrollY ? -vh : vh)), behavior: 'instant' });
    scrollTo({ top: y, behavior: 'smooth' });
  });
}
}

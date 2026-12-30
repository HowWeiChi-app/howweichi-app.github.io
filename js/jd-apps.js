// 校板、集問介紹頁：捲字頁的簡報式捲動（js/juango/page.js 的精簡版，不含 3D 手機和捲字專屬的示範）。
// 每段卡片疊上來；段落進到畫面才揭字；每段的示範框有自己的時鐘，停留在這段時才往下播。
{
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const steps = (el, p, n) => { const k = calm ? n : Math.floor(p * (n + .999)); $$(':scope > *', el).forEach((c, i) => c.classList.toggle('off', i >= k)); return k; };

// 每段的示範：p 從 0 播到 1
const D = {
  // 校板：公告裡的日期亮起來 → 變成一件待辦 → 加入行事曆
  agent(box, p) {
    const marks = $$('mark', box), n = marks.length;
    marks.forEach((m, i) => m.classList.toggle('lit', calm || p > .12 + i * .14));
    box.querySelector('.todo').classList.toggle('off', !calm && p < .12 + n * .14 + .08);
    const add = box.querySelector('.add'), ok = calm || p > .86;
    add.classList.toggle('ok', ok); add.textContent = ok ? '已加入行事曆 ✓' : '加入行事曆';
  },
  ask(box, p) { steps(box.querySelector('.seq'), p, 3); },
  mine(box, p) { box.querySelector('.feed').classList.toggle('on', calm || p > .35); },
  // 集問：讀出題目 → 建議單元 → 卡關類型亮一個
  wask(box, p) {
    box.querySelector('.unit').classList.toggle('off', !calm && p < .3);
    const chips = $$('.chips span', box); box.querySelector('.chips').classList.toggle('off', !calm && p < .45);
    chips.forEach(c => c.classList.toggle('lit', c.dataset.pick !== undefined && (calm || p > .75)));
  },
  mask(box, p) { $$('.pi', box).forEach((e, i) => e.classList.toggle('on', calm || p > .2 + i * .15)); },
  explore(box, p) { steps(box.querySelector('.seq'), p, 3); },
  bank(box, p) { $$('[data-n]', box).forEach((e, i) => { const k = calm ? 1 : clamp((p - i * .08) / .7); e.textContent = Math.round(+e.dataset.n * (1 - (1 - k) ** 3)); }); },
  klass(box, p) {
    $$('.plan50 i', box).forEach((e, i) => { const on = calm || p > .15 + i * .15; e.style.width = on ? e.dataset.w + '%' : '0'; e.textContent = on ? e.dataset.t : ''; });
    steps(box.querySelector('.blind'), clamp((p - .55) / .4), 3);
  },
};

const S = $$('.jp').map(el => ({ el, s: el.querySelector('.s'), box: el.querySelector('[data-demo]'), time: 0, cover: 0, top: 0, p: -1 }));
let vh = innerHeight;
const measure = () => { vh = innerHeight; S.forEach(o => o.s.style.setProperty('--top', Math.min(0, vh - o.s.offsetHeight) + 'px')); };
function frame(dt) {
  const tops = S.map(o => o.el.getBoundingClientRect().top);
  S.forEach((o, i) => {
    o.top = tops[i]; o.cover = i < S.length - 1 ? clamp(1 - tops[i + 1] / vh) : 0;
    if (tops[i] >= vh || o.cover >= 1) o.time = 0; else if (tops[i] < vh * .5 && o.cover < .5) o.time += dt;
    if (tops[i] < vh * .62) o.el.classList.add('show');
    if (!calm && innerWidth > 760 && tops[i] < vh) { const t = o.cover > 0 && o.cover < 1 ? `scale(${1 - o.cover * .06})` : ''; if (o.t !== t) o.s.style.transform = o.t = t; }
    if (!o.box) return;
    const f = D[o.box.dataset.demo]; if (!f) return;
    const p = calm ? 1 : clamp((o.time - .5) / (+o.box.dataset.len || 3.2));
    if (p !== o.p) { o.p = p; f(o.box, p); }
  });
}
const ro = new ResizeObserver(measure); S.forEach(o => ro.observe(o.s)); addEventListener('resize', measure); measure(); frame(0);
if (!calm) {
  let last = performance.now();
  const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; if (S[S.length - 1].el.getBoundingClientRect().bottom > -200) frame(dt); };
  requestAnimationFrame(loop);
  document.documentElement.classList.add('jd-on');
  // 子選單：先跳到前一段，再捲最後一段，不會連捲好幾頁
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), i = a && !e.metaKey && !e.ctrlKey ? S.findIndex(o => '#' + o.el.id === a.hash) : -1; if (i < 0) return;
    e.preventDefault(); history.replaceState(null, '', a.hash); const y = i ? S[i].el.getBoundingClientRect().top + scrollY : 0;
    if (Math.abs(y - scrollY) > vh) scrollTo({ top: Math.max(0, y + (y > scrollY ? -vh : vh)), behavior: 'instant' });
    scrollTo({ top: y, behavior: 'smooth' });
  });
} else S.forEach(o => o.el.classList.add('show'));
}

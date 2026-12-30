// 首頁、校板、集問的標題逐行揭字＋手機跟著游標轉（css/fx.css）。校板、集問的大標題由 js/jd-apps.js 揭字，這裡只管常見問題的標題和手機
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;

  // 逐行揭字：標題依 <br> 分行，每行由下往上滑出，跟捲字頁同一套；捲到畫面裡才播一次
  if ('IntersectionObserver' in window) {
    const heads = [...document.querySelectorAll('main .ax-hero h1, main .ax-feat h2, main .ax-tile h2, main .ax-try h2, main .ax-wall h2, main h2.shead, main .sec h2:not(.shead)')];
    heads.forEach(h => {
      const groups = [[]];
      [...h.childNodes].forEach(n => n.nodeName === 'BR' ? groups.push([]) : groups[groups.length - 1].push(n));
      h.textContent = '';
      groups.forEach(g => {
        const ln = document.createElement('span'), s = document.createElement('span');
        ln.className = 'fx-ln';
        g.forEach(n => s.appendChild(n));
        ln.appendChild(s); h.appendChild(ln);
      });
    });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('fx-go'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    heads.forEach(h => io.observe(h));
    root.classList.add('fx-on');
  }

  // 手機跟著游標轉：游標在區塊裡移動，手機朝游標方向轉，越前面的轉越多；離開就慢慢回正
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  root.classList.add('fx-tilt');
  // 簡報式版面（校板、集問）：每支手機的 .stage 各自一個轉動框，後面那支（p2）轉得多一點
  document.querySelectorAll('main .ax-hero .ax-shots, main .ax-tile .ax-shots, main .ax-feat__in, main.jd .jp .stage').forEach(box => {
    const devs = [...box.querySelectorAll(':scope > .device, :scope > .ax-shots > .device, :scope > .device--iphone')];
    const k0 = box.classList.contains('p2') ? 1.35 : 1;
    if (!devs.length) return;
    box.classList.add('fx-tilt-box');
    const zone = box.closest('.jp .s') || box.closest('section') || box;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * 0.09; y += (ty - y) * 0.09;
      devs.forEach((d, i) => {
        const k = k0 + i * 0.35;
        d.style.setProperty('--ry', (x * 14 * k).toFixed(2) + 'deg');
        d.style.setProperty('--rx', (-y * 9 * k).toFixed(2) + 'deg');
        d.style.setProperty('--tx', (x * 10 * k).toFixed(1) + 'px');
        d.style.setProperty('--ty', (y * 6 * k).toFixed(1) + 'px');
      });
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    zone.addEventListener('pointermove', e => {
      const r = zone.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      go();
    });
    zone.addEventListener('pointerleave', () => { tx = 0; ty = 0; go(); });
  });
})();

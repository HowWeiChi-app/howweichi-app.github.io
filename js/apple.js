// 首頁與捲字頁的互動：捲動換畫面、滿版圖片視差、可翻面的字卡、區塊進場。
(() => {
  const root = document.documentElement;
  root.classList.add('ax-js');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.ax-story').forEach(story => {
    const steps = [...story.querySelectorAll('.ax-step')];
    const shots = [...story.querySelectorAll('.ax-stick .device')];
    const pick = () => {
      let best = 0, d = Infinity;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - innerHeight / 2);
        if (k < d) { d = k; best = i; }
      });
      steps.forEach((s, i) => s.classList.toggle('is-on', i === best));
      shots.forEach((s, i) => s.classList.toggle('is-on', i === best));
    };
    addEventListener('scroll', pick, { passive: true });
    addEventListener('resize', pick);
    pick();
  });

  const walls = [...document.querySelectorAll('.ax-wall')];
  if (walls.length && !still) {
    const move = () => walls.forEach(w => {
      const r = w.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      w.style.setProperty('--p', ((innerHeight - r.top) / (innerHeight + r.height) - .5).toFixed(3));
    });
    addEventListener('scroll', move, { passive: true });
    move();
  }

  document.querySelectorAll('.ax-try[data-words]').forEach(box => {
    const words = JSON.parse(box.dataset.words);
    const card = box.querySelector('.ax-card');
    const q = s => box.querySelector(s);
    let i = 0, known = 0;
    const end = q('.ax-try__end');
    const hl = (el, text, word) => {
      el.textContent = '';
      const m = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'i').exec(text);
      if (!m) { el.textContent = text; return; }
      el.append(text.slice(0, m.index));
      const u = document.createElement('u'); u.textContent = m[0]; el.append(u, text.slice(m.index + m[0].length));
    };
    const show = () => {
      const w = words[i];
      [['[data-w]', w[0]], ['[data-w2]', w[0]], ['[data-pos]', w[1]], ['[data-pos2]', w[1]], ['[data-lv]', '第 ' + w[5] + ' 級'], ['[data-lv2]', '第 ' + w[5] + ' 級'], ['[data-ipa]', '/' + w[6] + '/'], ['[data-ipa2]', '/' + w[6] + '/']]
        .forEach(([k, v]) => { const el = q(k); if (el) el.textContent = v; });
      q('[data-zh]').textContent = w[2];
      hl(q('[data-ex]'), w[3], w[0]);
      q('[data-exzh]').textContent = w[4] || '';
      q('.ax-try__count').textContent = (i + 1) + ' / ' + words.length;
      card.setAttribute('aria-pressed', 'false');
    };
    const say = () => {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(words[i][0]); u.lang = 'en-US'; u.rate = .9;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    };
    card.addEventListener('click', () => card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') !== 'true'));
    const sayBtn = q('[data-say]');
    if (sayBtn) { if (!('speechSynthesis' in window)) sayBtn.hidden = true; sayBtn.addEventListener('click', say); }
    box.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => {
      known += +b.dataset.rate;
      if (i + 1 >= words.length) {
        q('.ax-card').hidden = true; q('.ax-try__nav').hidden = true; q('.ax-try__count').hidden = true;
        q('[data-endt]').textContent = '您記得 ' + known + ' / ' + words.length + ' 個單字。';
        end.hidden = false; return;
      }
      i++; show();
    }));
    show();
  });

  if (!still && 'IntersectionObserver' in window && !(window.CSS && CSS.supports('animation-timeline: view()'))) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-seen'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.ax-tile, .ax-try > *, .ax-wall h2, .ax-wall p, .sec .shead, .ax-feat__txt, .ax-feat .device, .ax-grid4 > div, .sec .panel').forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('ax-in'); io.observe(el);
    });
  }
})();
(() => {
  document.querySelectorAll('.ax-demo input[type=checkbox]').forEach(c => {
    const sync = () => c.closest('.ax-demo').classList.toggle('is-filtered', c.checked);
    c.addEventListener('change', sync);
    sync();
  });
  document.querySelectorAll('.ax-calc').forEach(box => {
    const f = n => box.querySelector(`[name=${n}]`);
    const money = n => '$' + n.toLocaleString('en-US');
    const run = () => {
      const a = +f('allow').value, s = +f('spent').value, d = +f('days').value;
      box.querySelector('[data-o=allow]').textContent = money(a);
      box.querySelector('[data-o=spent]').textContent = money(s);
      box.querySelector('[data-o=days]').textContent = d + ' 天';
      box.querySelector('[data-o=daily]').textContent = money(Math.max(0, Math.floor((a - s) / d)));
      box.querySelector('[data-o=note]').textContent = s > a ? '本期已超支 ' + money(s - a) : '每日可動用金額';
    };
    box.addEventListener('input', run);
    run();
  });
})();
(() => {
  document.querySelectorAll('[data-bill]').forEach(box => {
    const plans = box.parentElement.querySelectorAll('[data-month]');
    box.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      box.classList.toggle('is-year', b.value === 'year');
      plans.forEach(p => {
        const [price, unit, note] = p.dataset[b.value].split('|');
        p.querySelector('.plan__price').innerHTML = `<b>${price}</b>${unit}`;
        p.querySelector('.plan__year').textContent = note;
      });
    });
  });
})();
(() => {
  document.querySelectorAll('[data-faq-search]').forEach(box => {
    const input = box.querySelector('input'), none = box.querySelector('[role=status]');
    const items = [...document.querySelectorAll('.faq > div')];
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let n = 0;
      items.forEach(it => {
        const hit = !q || it.textContent.toLowerCase().includes(q);
        it.hidden = !hit; n += hit;
      });
      none.textContent = n ? '' : '查無符合的問題，歡迎透過聯絡表單詢問。';
    });
  });
})();

// 帶錨點進站時直接定位，不先顯示頁首再滑動
(() => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const go = () => {
    const el = document.getElementById(id);
    if (!el) return;
    const root = document.documentElement, old = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    el.scrollIntoView({ block: 'start' });
    root.style.scrollBehavior = old;
  };
  go();
  addEventListener('load', go, { once: true });
})();

// 文章以 /#六位數編號/ 開啟：在原頁面上方顯示內文，不離開目前頁面
(() => {
  const re = /^#(\d{6})\/?$/;
  let items = null, box = null, lastFocus = null;
  const load = () => items ? Promise.resolve(items) : fetch('/js/updates.json').then(r => r.json()).then(d => (items = d.items || []));
  const close = () => { if (box) { box.remove(); box = null; document.documentElement.style.overflow = ''; if (lastFocus) lastFocus.focus(); } };
  const css = () => { if (!document.querySelector('link[href*="news.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/news.css'; document.head.append(l); } };
  const open = async id => {
    const list = await load(), it = list.find(x => x.id === id);
    if (!it) return;
    css();
    const url = new URL('/news/' + it.slug + '/', location.origin);
    const html = await fetch(url).then(r => r.text());
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const art = doc.querySelector('.nr-article');
    if (!art) { location.href = url; return; }
    art.querySelectorAll('[src], [href]').forEach(el => {
      ['src', 'href'].forEach(a => { const v = el.getAttribute(a); if (v && !/^(#|mailto:|https?:|\/\/)/.test(v)) el.setAttribute(a, new URL(v, url).pathname + new URL(v, url).search + new URL(v, url).hash); });
    });
    art.querySelectorAll('img[loading]').forEach(i => i.loading = 'eager');
    close();
    lastFocus = document.activeElement;
    box = document.createElement('div');
    box.className = 'ax-art';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', it.title);
    box.innerHTML = '<div class="ax-art__bar"><button type="button" class="ax-art__x">關閉</button></div>';
    box.append(art);
    box.querySelector('.ax-art__x').addEventListener('click', () => { history.pushState(null, '', location.pathname + location.search); close(); document.title = baseTitle; });
    document.body.append(box);
    document.documentElement.style.overflow = 'hidden';
    document.title = it.title + '｜最新消息';
    box.querySelector('.ax-art__x').focus();
  };
  const baseTitle = document.title;
  const route = () => { const m = re.exec(location.hash); if (m) open(m[1]); else { close(); document.title = baseTitle; } };
  addEventListener('hashchange', route);
  addEventListener('keydown', e => { if (e.key === 'Escape' && box) { history.pushState(null, '', location.pathname + location.search); close(); document.title = baseTitle; } });
  route();
})();

// 下載連結依裝置導向：iPhone／iPad 直接前往 TestFlight 跳轉頁，Android 直接開啟申請表單
(() => {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  if (!ios && !android) return;
  document.querySelectorAll('a[href="/download/juango/"]').forEach(a => {
    if (/Android|iPhone/.test(a.textContent)) return;
    a.setAttribute('href', ios ? '/juango/go/' : '/download/juango/#get');
  });
})();

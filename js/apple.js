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
    let i = 0;
    const show = () => {
      const w = words[i];
      q('[data-w]').textContent = w[0];
      q('[data-pos]').textContent = w[1];
      q('[data-zh]').textContent = w[2];
      q('[data-ex]').textContent = w[3];
      q('.ax-try__count').textContent = (i + 1) + ' / ' + words.length;
      card.setAttribute('aria-pressed', 'false');
    };
    card.addEventListener('click', () => card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') !== 'true'));
    box.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
      i = (i + +b.dataset.go + words.length) % words.length;
      show();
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

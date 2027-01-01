// 啟用頁：Email 裡的連結 /redeem/?t=<token>。填捲字登入用的 Email，伺服器直接把一年 Pro 開到那個帳號，不用兌換碼。
// 同一個 token 再打開，只會顯示已經開通的結果。找不到帳號不會用掉連結，登入 App 後可以再按一次。
// 預覽模式的測試 token：demo（Email 含 nobody＝沒有帳號、含 used＝已經領過）、expired、granted。
(() => {
  const root = document.querySelector('[data-redeem]');
  const P = window.Promo;
  if (!root || !P) return;
  const C = P.config;
  const body = root.querySelector('#rd-body'), lead = root.querySelector('#rd-lead');
  const token = new URLSearchParams(location.search).get('t') || '';
  const APPS = { juango: '捲字 JuanGo', lingo: '零記 LinGo' };
  let app = 'juango', email = '';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ig = `Instagram 私訊 <a href="${esc(C.instagram)}">@howweichi.co</a>`;
  const contact = C.contactEmail ? `Email <a href="mailto:${esc(C.contactEmail)}">${esc(C.contactEmail)}</a> 或 ${ig}` : ig;
  const preview = P.api.preview ? '<p class="tf__preview">預覽模式：後端尚未接上，不會真的開通。測試連結：?t=demo、?t=expired、?t=granted；Email 含 nobody 當作沒有帳號、含 used 當作已經領過。</p>' : '';
  const day = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`; };

  function set(html, focus) {
    body.innerHTML = preview + html;
    const t = body.querySelector(focus || 'h2');
    if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }

  function error(code, msg) {
    const extra = code === 'network' || code === 'invalid' || code === 'server'
      ? `<p>請用 ${contact} 告訴我們，我們會另外處理。</p>` : code === 'expired'
      ? `<p>啟用連結在寄出後 30 天內有效。如果還沒啟用，請用 ${contact} 聯絡我們。</p>` : '';
    lead.textContent = '';
    set(`<div class="rd__err" role="alert"><h2>${esc(msg || P.MESSAGES[code] || '出了一點問題。')}</h2>${extra}</div>`);
  }

  function fresh() {
    lead.innerHTML = `這是 <b>${esc(APPS[app] || APPS.juango)} Pro</b> 的免費一年。填入您在捲字登入所用的 Email，Pro 會直接開通至該帳號。`;
    set(`<h2 class="rd__h">您在捲字登入的 Email 是？</h2>
<input class="tf__in rd__in" id="rd-email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false"
  enterkeyhint="go" placeholder="name@example.com" value="${esc(email)}" aria-label="捲字登入的 Email" aria-describedby="rd-err">
<p class="rd__err-inline" id="rd-err" role="alert" hidden></p>
<button class="btn btn--lg" type="button" data-claim>啟用免費一年</button>
<ol class="rd__steps"><li>還沒登入過的話，先在 App 裡用這個 Email 登入，再回來按一次。</li>
<li>iPhone 和 Android 都適用，不需要兌換碼。</li>
<li>一年後自動結束，不會轉成付費訂閱，也不會扣款。</li></ol>`, '#rd-email');
  }

  function granted(r) {
    app = r.app || app;
    const until = day(r.expires_at);
    lead.innerHTML = `<b>${esc(APPS[app] || APPS.juango)} Pro</b> 免費一年。`;
    set(`<h2 class="rd__h">${r.already ? '這個連結已經開通過了。' : '開通好了！'}</h2>
${r.email ? `<p>已開通至 <b>${esc(r.email)}</b> 的捲字帳號。</p>` : ''}
${until ? `<p>活動送的 Pro 到 <b>${until}</b>，之後自動結束，不會扣款。</p>` : ''}
<ol class="rd__steps"><li>回到 App 就能用 Pro。沒有馬上出現的話，把 App 完全關掉再打開。</li>
<li>如果帳號原本就有更久的 Pro（例如付費訂閱），到期日以較晚的為準；付費訂閱照常續訂，不想續訂請自行到商店取消。</li>
<li>換手機時，登入同一個帳號即可。</li></ol>`);
  }

  async function submit(b) {
    const input = body.querySelector('#rd-email'), box = body.querySelector('#rd-err');
    const show = msg => { box.textContent = msg; box.hidden = false; input.setAttribute('aria-invalid', 'true'); input.focus(); };
    const v = input.value.trim();
    const bad = P.checkEmail(v);
    if (bad) return show(bad);
    email = v;
    box.hidden = true; input.removeAttribute('aria-invalid');
    b.disabled = true; b.textContent = '處理中…';
    try {
      const r = await P.api.claim(token, v);
      granted({ ...r, email: r.already ? '' : v.toLowerCase() });
    } catch (err) {
      // 這幾種可以改 Email 或登入後再按，留在表單上
      if (['network', 'no_account', 'used_account', 'invalid', 'rate'].includes(err.code)) {
        show(err.message || P.MESSAGES[err.code]);
        b.disabled = false; b.textContent = '啟用免費一年';
      } else error(err.code, err.message);
    }
  }

  root.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-claim]');
    if (b && !b.disabled) submit(b);
  });
  root.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || ev.target.id !== 'rd-email' || ev.isComposing) return;
    ev.preventDefault();
    const b = body.querySelector('button[data-claim]');
    if (b && !b.disabled) submit(b);
  });

  if (!/^[\w-]{4,128}$/.test(token)) {
    lead.textContent = '';
    set(`<div class="rd__err"><h2>此頁面須由活動信件中的連結開啟。</h2><p>尚未申請者，請先參閱<a href="../free-year/">發一篇文，免費用一年</a>。</p></div>`);
    return;
  }
  set('<p class="rd__wait">讀取中…</p>', 'p');
  P.api.claim(token, '', true)
    .then(r => { app = r.app || app; if (r.status === 'granted') return granted(r); email = r.email || ''; fresh(); })
    .catch(err => error(err.code, err.message));
})();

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
      ? `<p>請透過 ${contact} 聯絡我們，我們將協助處理。</p>` : code === 'expired'
      ? `<p>啟用連結在寄出後 30 天內有效。若您尚未啟用，請透過 ${contact} 聯絡我們。</p>` : '';
    lead.textContent = '';
    set(`<div class="rd__err" role="alert"><h2>${esc(msg || P.MESSAGES[code] || '發生錯誤，請稍後再試。')}</h2>${extra}</div>`);
  }

  function fresh() {
    lead.innerHTML = `您獲得一年期的 <b>${esc(APPS[app] || APPS.juango)} Pro</b>。請填寫您登入捲字所用的 Email，Pro 將直接開通至該帳號。`;
    set(`<h2 class="rd__h">您登入捲字所用的 Email 是？</h2>
<input class="tf__in rd__in" id="rd-email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false"
  enterkeyhint="go" placeholder="name@example.com" value="${esc(email)}" aria-label="捲字登入的 Email" aria-describedby="rd-err">
<p class="rd__err-inline" id="rd-err" role="alert" hidden></p>
<button class="btn btn--lg" type="button" data-claim>啟用免費一年</button>
<ol class="rd__steps"><li>若您尚未登入過捲字，請先於 App 內以此 Email 登入，再返回本頁啟用。</li>
<li>iPhone 與 Android 皆適用，不需要兌換碼。</li>
<li>一年期滿後自動結束，不會轉為付費訂閱，也不會扣款。</li></ol>`, '#rd-email');
  }

  function granted(r) {
    app = r.app || app;
    const until = day(r.expires_at);
    lead.innerHTML = `<b>${esc(APPS[app] || APPS.juango)} Pro</b> 免費一年。`;
    set(`<h2 class="rd__h">${r.already ? '此連結已完成開通。' : '開通完成。'}</h2>
${r.email ? `<p>已開通至 <b>${esc(r.email)}</b> 的捲字帳號。</p>` : ''}
${until ? `<p>活動贈送的 Pro 有效至 <b>${until}</b>，期滿後自動結束，不會扣款。</p>` : ''}
<ol class="rd__steps"><li>返回 App 即可使用 Pro。若未立即顯示，請完全關閉 App 後重新開啟。</li>
<li>若帳號原有的 Pro 到期日較晚，以較晚者為準。付費訂閱仍會照常續訂；若不想續訂，請自行至 App Store 或 Google Play 取消。</li>
<li>更換手機時，登入同一個帳號即可。</li></ol>`);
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

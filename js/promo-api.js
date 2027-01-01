// 活動表單和兌換頁共用：檢查規則、呼叫 Supabase Edge Function。
// PROMO_CONFIG.functionsUrl 是空的時候是「預覽模式」：用瀏覽器裡的假後端，規則跟真的 Edge Function 一樣，資料僅儲存在這台電腦。
(() => {
  const C = window.PROMO_CONFIG || {};
  const preview = !C.functionsUrl;

  // ---------------------------------------------------------------- 檢查規則（Edge Function 也要照這些再檢查一次）
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function checkEmail(v) {
    v = String(v || '').trim();
    if (!v) return '請填寫 Email。';
    if (!EMAIL.test(v) || v.length > 254) return 'Email 格式不正確，請重新確認。';
    return '';
  }
  // 回傳 { url, platform } 或 { error }。任何平台的公開貼文都收；規則和 supabase/functions/_shared/rules.ts 的 parsePost 要一起改
  function parsePost(raw) {
    let s = String(raw || '').trim();
    if (!s) return { error: '請貼上貼文連結。' };
    // 連同分享文字一起貼上的（小紅書、TikTok 常見），只取裡面的網址
    const found = s.match(/https?:\/\/[^\s<>"'，。、！？（）「」【】]+/i);
    s = found ? found[0] : 'https://' + s;
    if (s.length > 2000) return { error: '連結過長，請貼上較短的貼文連結。' };
    let u;
    const BAD = '網址格式不正確，請使用貼文的「分享 › 複製連結」取得連結後貼上。';
    const STORY = '這是限時動態的連結，限時動態不列入。請發布一般貼文後再申請。';
    try { u = new URL(s); } catch { return { error: BAD }; }
    const host = u.hostname.toLowerCase().replace(/^(www|m)\./, '');
    const path = u.pathname.replace(/\/+$/, '');
    if (host === 'instagram.com' || host === 'instagr.am') {
      if (/^\/(stories|s)\//i.test(path)) return { error: STORY };
      // App 分享的短網址，代碼跟貼文代碼不同，要照原樣留著
      const share = path.match(/^\/share\/(?:(p|reel)\/)?([\w-]{5,})$/i);
      if (share) return { url: `https://www.instagram.com/share/${share[1] ? share[1].toLowerCase() + '/' : ''}${share[2]}`, platform: 'instagram' };
      const m = path.match(/^\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]{5,})(?:\/.*)?$/i);
      if (!m) return { error: '這不是一般貼文的連結。請使用貼文的「分享 › 複製連結」，網址應包含 /p/ 或 /reel/。' };
      return { url: `https://www.instagram.com/${/^reel/i.test(m[1]) ? 'reel' : m[1].toLowerCase()}/${m[2]}/`, platform: 'instagram' };
    }
    if (host === 'threads.net' || host === 'threads.com') {
      const short = path.match(/^\/t\/([\w-]{5,})$/i);
      if (short) return { url: `https://www.threads.com/t/${short[1]}`, platform: 'threads' };
      const m = path.match(/^\/@([\w.]+)\/post\/([\w-]{5,})(?:\/.*)?$/i);
      if (!m) return { error: '這不是 Threads 貼文的連結。請使用貼文的「分享 › 複製連結」，網址應包含 /post/。' };
      return { url: `https://www.threads.com/@${m[1]}/post/${m[2]}`, platform: 'threads' };
    }
    // 其他平台：任何公開貼文的網址都收，平台從網域猜，猜不到算「其他」
    if (!/^https?:$/.test(u.protocol) || !host.includes('.') || u.username || u.password) return { error: BAD };
    if (host === 'howweichi-app.github.io' || host === 'howweichi.me' || host.endsWith('.howweichi.me')) return { error: '這是官網的連結，請貼上您所發布貼文的連結。' };
    if (!path || path === '/') return { error: '這是網站首頁的連結，請貼上該篇貼文的連結。' };
    const platform = guessPlatform(host);
    // 只有 /stories/ 是限動；Facebook 的 story.php 是一般貼文
    if (platform === 'facebook' && /^\/stories\//i.test(path)) return { error: STORY };
    // 去掉追蹤參數。小紅書的 xsec_token 沒有就打不開，要留著；s、t 只在 X、YouTube、TikTok 是追蹤或時間
    const qs = new URLSearchParams(u.search), st = ['x', 'youtube', 'tiktok'].includes(platform);
    for (const k of [...qs.keys()]) if (/^(utm_|fbclid$|igsh|si$|feature$|share_|ref$|mibextid$|app_)/i.test(k) || (st && /^[st]$/i.test(k))) qs.delete(k);
    const search = qs.toString();
    const url = `https://${u.hostname.toLowerCase()}${path}${search ? '?' + search : ''}`;
    if (url.length > 300) return { error: '連結過長，請貼上較短的貼文連結。' };
    return { url, platform };
  }
  // 表單「貼文發在哪裡？」的選項，Edge Function 也要收同一份清單
  const PLATFORMS = [['instagram', 'Instagram'], ['threads', 'Threads'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'],
                     ['youtube', 'YouTube'], ['x', 'X（Twitter）'], ['dcard', 'Dcard'], ['xiaohongshu', '小紅書'], ['other', '其他']];
  function guessPlatform(host) {
    const map = [[/(^|\.)(facebook\.com|fb\.com|fb\.watch)$/, 'facebook'], [/(^|\.)tiktok\.com$/, 'tiktok'],
                 [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'], [/(^|\.)(x\.com|twitter\.com)$/, 'x'],
                 [/(^|\.)dcard\.tw$/, 'dcard'], [/(^|\.)(xiaohongshu\.com|xhslink\.com)$/, 'xiaohongshu']];
    const hit = map.find(([re]) => re.test(host));
    return hit ? hit[1] : 'other';
  }
  function checkCount(v) {
    const s = String(v ?? '').replace(/[,\s]/g, '');
    if (s === '') return '請填寫數字；若無，請填 0。';
    if (!/^\d{1,9}$/.test(s)) return '僅能填寫數字。';
    return '';
  }
  const num = v => parseInt(String(v ?? '').replace(/[,\s]/g, ''), 10) || 0;
  const reached = (likes, views) => num(likes) >= (C.likes || 100) || num(views) >= (C.views || 10000);
  const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];
  function checkProof(file) {
    if (!file) return '';
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!PROOF_TYPES.includes(file.type) && !['jpg', 'jpeg', 'png', 'heic', 'heif'].includes(ext)) return '僅接受 JPG、PNG 或 HEIC 圖片。';
    if (file.size > 5 * 1024 * 1024) return '圖片大小須在 5MB 以內。';
    return '';
  }

  // ---------------------------------------------------------------- 這台瀏覽器送過的申請：重複的話不用等伺服器就先擋
  const MINE = 'promo-applied';
  function mine() { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch { return []; } }
  function remember(email, post) {
    try { localStorage.setItem(MINE, JSON.stringify([...mine(), { email: email.toLowerCase(), post }].slice(-20))); } catch {}
  }
  const appliedEmail = email => mine().some(x => x.email === String(email || '').trim().toLowerCase());
  const appliedPost = post => mine().some(x => x.post === post);

  // ---------------------------------------------------------------- Turnstile：平常看不到，需要使用者點一下時才出現在畫面下方。每次送出前拿一個新的 token
  let widget = null, waiting = null, timer = 0;
  let pending = null, spare = null;   // 正在拿的驗證碼、事先拿好還沒用的（一個只能用一次，5 分鐘過期）
  const FRESH = 4 * 60 * 1000;
  // 結束這次等待：有 token 就成功，沒有就帶著原因失敗
  function settle(token, why) {
    clearTimeout(timer);
    if (!waiting) return;
    if (token) waiting.resolve(token);
    else waiting.reject(new Error(`未通過真人驗證，請重新整理頁面後再試。（${why}）`));
    waiting = null;
  }
  // 一直沒有回應就放棄，表單不會停在「送出中」
  function limit(ms) { clearTimeout(timer); timer = setTimeout(() => settle(null, 'client-timeout'), ms); }
  // 填表時先在背景拿好，按送出就不用等；失敗不顯示，送出時會再拿一次
  function prepareToken() {
    if (!C.turnstileSiteKey || pending || (spare && Date.now() - spare.at < FRESH)) return;
    spare = null;
    pending = requestToken().then(t => { spare = { t, at: Date.now() }; }, () => {}).finally(() => { pending = null; });
  }
  async function turnstileToken() {
    if (!C.turnstileSiteKey) return '';
    if (pending) await pending;
    const s = spare;
    spare = null;
    if (s && Date.now() - s.at < FRESH) return s.t;
    return requestToken();
  }
  function requestToken() {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      let again = false;
      (function ready() {
        if (window.turnstile) return go();
        const wait = Date.now() - start;
        if (wait > 25000) return reject(new Error('驗證服務載入失敗，請確認網路連線並重新整理頁面後再試。'));
        // 網路不穩時第一次可能沒載到：再載一次
        if (wait > 8000 && !again) {
          again = true;
          const el = document.createElement('script');
          el.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          el.async = true;
          document.head.append(el);
        }
        setTimeout(ready, 100);
      })();
      function go() {
        waiting = { resolve, reject };
        limit(30000);
        try {
          if (widget === null) {
            const box = document.createElement('div');
            box.className = 'tf__ts';
            document.body.append(box);
            widget = turnstile.render(box, {
              sitekey: C.turnstileSiteKey, execution: 'execute', appearance: 'interaction-only',
              callback: t => settle(t),
              'error-callback': code => { settle(null, code); return true; },
              'timeout-callback': () => settle(null, 'interaction-timeout'),
              'unsupported-callback': () => settle(null, 'unsupported-browser'),
              'before-interactive-callback': () => limit(120000),   // 要使用者點選：多等一下
            });
          } else {
            turnstile.reset(widget);
          }
          turnstile.execute(widget);
        } catch (e) { settle(null, e.message); }
      }
    });
  }

  // ---------------------------------------------------------------- 呼叫 Edge Function
  class ApiError extends Error {
    constructor(code, message, field) { super(message); this.code = code; this.field = field; }
  }
  const MESSAGES = {
    duplicate: '此 Email 或貼文已提出申請。同一個 Email、同一篇貼文僅能申請一次。',
    closed: '本活動已停止受理申請（名額已滿或活動期間已結束），感謝您的支持。',
    rate: '嘗試次數過多，請於一小時後再試。',
    invalid: '部分欄位不符合規定，請返回檢查。',
    bot: '未通過真人驗證，請重新整理頁面後再試。',
    expired: '此啟用連結已過期（寄出後 30 天內有效）。',
    redeemed: '此連結已使用。',
    no_account: '查無以此 Email 登入的捲字帳號。請先於 App 內以此 Email 登入，再返回本頁啟用。',
    used_account: '此捲字帳號已領取過本活動的 Pro。',
    not_found: '查無此啟用連結，請確認網址與信件中的連結相同。',
    network: '無法連線至伺服器，請確認網路連線後再試。',
  };
  async function call(name, body) {
    if (preview) return mock(name, body);
    let res;
    try {
      res = await fetch(`${C.functionsUrl}/${name}`, {
        method: body ? 'POST' : 'GET',
        headers: { apikey: C.anonKey, Authorization: `Bearer ${C.anonKey}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch { throw new ApiError('network', MESSAGES.network); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = data.error || (res.status === 409 ? 'duplicate' : res.status === 429 ? 'rate' : res.status === 410 ? 'closed' : 'invalid');
      throw new ApiError(code, data.message || MESSAGES[code] || MESSAGES.invalid, data.field);
    }
    return data;
  }

  const api = {
    preview,
    stats: () => call('promo-stats'),
    async apply(a, file) {
      const body = { email: a.email.trim(), post_url: a.post, platform: a.platform, likes: num(a.likes), views: num(a.views),
                     app: a.app, device: a.device, agreed: a.agree === true };
      if (file) {
        // 先拿 signed upload URL，把截圖傳到私人 bucket promo-proofs，再把路徑一起送出
        const up = await call('promo-apply', { step: 'proof', type: file.type || 'image/heic', size: file.size, turnstile: await turnstileToken() });
        if (!preview) {
          prepareToken();   // 上傳截圖時先拿好下一個
          const r = await fetch(up.upload_url, { method: 'PUT', headers: { 'Content-Type': file.type || 'image/heic', 'x-upsert': 'false' }, body: file })
            .catch(() => null);
          if (!r || !r.ok) throw new ApiError('network', '截圖上傳失敗，請再試一次，或返回並略過截圖。');
        }
        body.proof_path = up.path;
      }
      body.turnstile = await turnstileToken();
      const out = await call('promo-apply', { step: 'submit', ...body });
      remember(body.email, body.post_url);
      return out;
    },
    // peek：只看狀態（{ status: 'fresh', email } 或已開通的 { status: 'granted', expires_at }）；不是 peek 就用 email 直接開 Pro
    claim: (token, email, peek = false) => call('promo-claim', peek ? { token, peek } : { token, email }),
  };

  // ---------------------------------------------------------------- 預覽模式的假後端（行為照規格，重新驗證所有欄位）
  const DB = 'promo-preview-db';
  const load = () => { try { return JSON.parse(localStorage.getItem(DB)) || { claims: [] }; } catch { return { claims: [] }; } };
  const save = db => { try { localStorage.setItem(DB, JSON.stringify(db)); } catch {} };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function mock(name, body) {
    await wait(350);
    const q = new URLSearchParams(location.search);
    const db = load();
    const fail = (code, field) => { throw new ApiError(code, MESSAGES[code], field); };
    if (name === 'promo-stats') {
      if (q.has('full')) return { remaining: 0, open: false };
      return { remaining: Math.max(0, 143 - db.claims.length), open: true };
    }
    if (name === 'promo-apply') {
      if (q.has('full')) fail('closed');
      if (body.step === 'proof') return { path: `preview/${Date.now()}.img`, upload_url: '' };
      const post = parsePost(body.post_url);
      if (checkEmail(body.email)) fail('invalid', 'email');
      if (post.error || post.url !== body.post_url) fail('invalid', 'post');
      if (!PLATFORMS.some(([k]) => k === body.platform)) fail('invalid', 'platform');
      if (!Number.isInteger(body.likes) || !Number.isInteger(body.views) || !reached(body.likes, body.views)) fail('invalid', 'views');
      if (!['juango', 'bango'].includes(body.app) || !['ios', 'android'].includes(body.device)) fail('invalid', 'app');
      if (body.agreed !== true) fail('invalid', 'agree');
      const email = body.email.toLowerCase();
      if (db.claims.some(c => c.email === email || c.post_url === body.post_url)) fail('duplicate');
      db.claims.push({ email, post_url: body.post_url, status: 'pending' });
      save(db);
      return { ok: true };
    }
    if (name === 'promo-claim') {
      // 測試用 token：demo（正常；Email 含 nobody 當作沒有帳號、含 used 當作已經領過）、expired、granted、其他都當成找不到
      const t = body.token;
      if (t === 'expired') fail('expired');
      if (t !== 'demo' && t !== 'granted') fail('not_found');
      const year = () => { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toISOString(); };
      const done = t === 'granted' ? { status: 'granted', app: 'juango', expires_at: year() } : db.granted && db.granted[t];
      if (done) return { ...done, already: true };
      if (body.peek) return { status: 'fresh', app: 'juango', email: 'student@example.com' };
      if (checkEmail(body.email)) fail('invalid', 'email');
      if (/nobody/i.test(body.email)) fail('no_account', 'email');
      if (/used/i.test(body.email)) fail('used_account', 'email');
      db.granted = { ...(db.granted || {}), [t]: { status: 'granted', app: 'juango', expires_at: year(), email: body.email.trim().toLowerCase() } };
      save(db);
      return { ...db.granted[t], already: false };
    }
    fail('invalid');
  }

  window.Promo = { config: C, api, ApiError, MESSAGES, turnstileToken, prepareToken, checkEmail, parsePost, PLATFORMS, checkCount, checkProof, num, reached, appliedEmail, appliedPost };
})();

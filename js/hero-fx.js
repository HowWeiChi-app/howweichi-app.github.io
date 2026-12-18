// 捲字頁首視覺：以 App 圖示的 j 與捲尾輪廓為形，邊緣帶彩色光暈，光源緩慢繞行（WebGL）。標題的聚焦動畫由 CSS 負責，落點即最終位置。
// 不支援 WebGL、開啟「減少動態效果」時不會執行，頁面維持原本的靜態頁首。
(() => {
  const hero = document.querySelector('.ax-hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'ax-fx__cv';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;
uniform vec2 R;uniform float T;uniform float A;uniform sampler2D H;
const vec3 BASE=vec3(.639,.086,.180);
vec3 T3(vec2 g){
  float in_=step(0.,g.x)*step(g.x,1.)*step(0.,g.y)*step(g.y,1.);
  return texture2D(H,clamp(g,0.,1.)).rgb*in_;
}
void main(){
  float asp=R.x/R.y;
  vec2 fc=gl_FragCoord.xy;
  float unit=min(R.x,R.y);
  vec2 c=asp<1.?vec2(.5,.5):vec2(.66,.5);
  vec2 q=(fc-c*R)/unit;
  float ang=.05*sin(T*.2);
  float cs=cos(ang),sn=sin(ang);
  q=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);
  float S=1.32*(1.+.012*sin(T*.3));
  vec2 g=q/S+vec2(.41,.47);
  float sh=.65+.35*cos(atan(g.y-.36,g.x-.40)-T*.55);
  float la=T*.22+1.;
  vec2 L=vec2(cos(la),sin(la));
  vec3 col=BASE*(1.-.42*smoothstep(.3,1.5,length((fc/R-.5)*vec2(asp,1.))));
  vec3 rim=vec3(0.);float body=0.,halo=0.;
  for(int ch=0;ch<3;ch++){
    vec2 gc=g-L*(float(ch)-1.)*.009;
    float e=.011;
    vec2 gr=vec2(T3(gc+vec2(e,0.)).g-T3(gc-vec2(e,0.)).g,T3(gc+vec2(0.,e)).g-T3(gc-vec2(0.,e)).g);
    float r=clamp(dot(-gr,L)*1.9,0.,1.);
    if(ch==0)rim.r=r;else if(ch==1){rim.g=r;vec3 m=T3(gc);body=m.r;halo=m.b*1.5;}else rim.b=r;
  }
  col=mix(col,vec3(.42,.06,.14),body*.62);
  col+=halo*vec3(.9,.38,.22)*.22*A;
  col+=rim*vec3(1.,.82,.52)*.8*A*sh;
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  const pg = gl.createProgram(); gl.attachShader(pg, vs); gl.attachShader(pg, fs); gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) return;
  gl.useProgram(pg);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pg, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pg, n);
  const uR = U('R'), uT = U('T'), uA = U('A');
  const SRC = new URL('../img/hero/hook.png?v=blur1', (document.currentScript || {}).src || location.href).href;

  const tex = gl.createTexture();
  let ready = false;
  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true; clock = 0; if (!paused && visible) { last = performance.now(); requestAnimationFrame(frame); }
  };
  img.src = SRC;

  const size = () => {
    const sc = Math.min(devicePixelRatio || 1, 1.5) * .5;
    const w = Math.max(2, Math.round(hero.clientWidth * sc)), h = Math.max(2, Math.round(hero.clientHeight * sc));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  };

  // 控制鈕
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ax-fx__btn'; btn.setAttribute('aria-label', '暫停背景動畫');
  btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="pa" d="M4 3h3v10H4zM9 3h3v10H9z"/><path class="pl" d="M5 3l8 5-8 5z"/></svg>';
  let paused = false, visible = true, last = 0, base = 0;
  btn.addEventListener('click', () => {
    paused = !paused; btn.classList.toggle('is-paused', paused);
    btn.setAttribute('aria-label', paused ? '播放背景動畫' : '暫停背景動畫');
    if (!paused) { last = performance.now(); requestAnimationFrame(frame); }
  });
  hero.prepend(cv); hero.append(btn);
  hero.classList.add('ax-hero--fx');

  const ease = x => 1 - Math.pow(1 - x, 3);
  const t0 = performance.now();
  let clock = 0;
  function frame(now) {
    if (paused || !visible || document.hidden) return;
    if (!ready) return;
    if (hero.getBoundingClientRect().bottom < 0) { visible = false; return; }
    if (now - last < 32) { requestAnimationFrame(frame); return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    size();
    const a = Math.min(1, clock / 1.6);
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, clock + 8); gl.uniform1f(uA, a * a * (3 - 2 * a));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible && !paused) { last = performance.now(); requestAnimationFrame(frame); } })).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !paused && visible) { last = performance.now(); requestAnimationFrame(frame); } });
  addEventListener('resize', size);
  last = performance.now();
})();

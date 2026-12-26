// 一支（對戰與開場時兩支）3D iPhone，跟著每張投影片裡的 .stage 位置走；換頁時轉一圈並換上新截圖。
import * as T from '../vendor/three.module.min.js';
const JG=window.JG,root=document.documentElement,cv=document.getElementById('gl');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*t*(t*(t*6-15)+10);
if(!JG.calm)try{start()}catch(e){root.classList.remove('gl');console.warn('WebGL 無法使用，改用靜態圖片',e)}

function start(){
const R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;
const sc=new T.Scene(),FOV=26,cam=new T.PerspectiveCamera(FOV,1,10,20000);

/* 攝影棚：幾片柔光箱烘成環境貼圖，金屬邊框才有真實反射 */
{const st=new T.Scene();st.background=new T.Color('#8f9299');
 const box=(x,y,z,w,h,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m)};
 box(-6,3,4,3,9,'#fff',7);box(7,1,2,2,10,'#fff',5);box(0,8,0,9,5,'#fff',6);box(0,-7,0,12,8,'#4a4c55',1);box(0,0,9,3,3,'#ffe9e6',1.500);box(-4,0,-7,4,9,'#fff',4);box(6,2,-6,3,8,'#fff',4);
 const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(st,.03).texture;pm.dispose()}
const key=new T.DirectionalLight('#fff',1.600);key.position.set(-.5,.9,1);sc.add(key);

const TL=new T.TextureLoader(),cache={};
function tex(n){if(n==='theme')n=JG.shot();if(n==='theme2')n=JG.shot(1);if(!cache[n]){const t=TL.load(`img/${n}.webp`);t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();cache[n]=t}return cache[n]}


function rr(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.bezierCurveTo(x+w-r*.36,y,x+w,y+r*.36,x+w,y+r);s.lineTo(x+w,y+h-r);s.bezierCurveTo(x+w,y+h-r*.36,x+w-r*.36,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.bezierCurveTo(x+r*.36,y+h,x,y+h-r*.36,x,y+h-r);s.lineTo(x,y+r);s.bezierCurveTo(x,y+r*.36,x+r*.36,y,x+r,y);return s}
function face(w,h,r){const g=new T.ShapeGeometry(rr(w,h,r),24),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g}
const slab=(w,h,r,d,b)=>{const g=new T.ExtrudeGeometry(rr(w-2*b,h-2*b,r-b),{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:6,curveSegments:24});g.translate(0,0,-(d-2*b)/2);return g};

/* 機身：寬 1、高 2.1，比例照真機 */
const D=.108,metal=new T.MeshStandardMaterial({color:'#b9bbc1',metalness:1,roughness:.24}),black=new T.MeshStandardMaterial({color:'#050506',roughness:.22,metalness:.1}),
 glass=new T.MeshPhysicalMaterial({color:'#f3f1f0',roughness:.34,metalness:0,clearcoat:.6,clearcoatRoughness:.25}),lens=new T.MeshPhysicalMaterial({color:'#07080d',roughness:.06,clearcoat:1}),
 glare=new T.MeshStandardMaterial({color:'#fff',metalness:1,roughness:.08,transparent:true,opacity:.055,depthWrite:false});
const G={body:slab(1,2.1,.178,D,.02),bezel:face(.982,2.082,.17),scr:face(.945,2.055,.152),back:face(.965,2.065,.162),plate:slab(.46,.48,.13,.035,.01),btn:slab(.014,.2,.007,.03,.003),ring:new T.CylinderGeometry(.092,.092,.03,40),len:new T.CylinderGeometry(.074,.074,.034,40)};
const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(25,20,28,.42)');g.addColorStop(.55,'rgba(25,20,28,.16)');g.addColorStop(1,'rgba(25,20,28,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function phone(){
  const g=new T.Group(),add=(ge,m,x=0,y=0,z=0)=>{const o=new T.Mesh(ge,m);o.position.set(x,y,z);g.add(o);return o};
  add(G.body,metal);add(G.bezel,black,0,0,D/2+.0006);
  const s=add(G.scr,new T.MeshBasicMaterial({toneMapped:false}),0,0,D/2+.0016);add(G.scr,glare,0,0,D/2+.003);
  add(G.back,glass,0,0,-D/2-.0008).rotation.y=Math.PI;
  add(G.plate,glass,.225,.77,-D/2-.012);
  [[.33,.875],[.33,.665],[.13,.77]].forEach(([x,y])=>{add(G.ring,metal,x,y,-D/2-.034).rotation.x=Math.PI/2;add(G.len,lens,x,y,-D/2-.036).rotation.x=Math.PI/2});
  [[-.503,.47,.45],[-.503,.2,1],[-.503,-.06,1],[.503,.14,1.500]].forEach(([x,y,k])=>{add(G.btn,metal,x,y,0).scale.y=k});
  const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,toneMapped:false}));sh.renderOrder=-1;
  sc.add(g,sh);g.visible=sh.visible=false;return{g,s,sh,n:''}}
const P=[phone(),phone()];

let vw=0,vh=0,mx=0,my=0,sx=0,sy=0;
function size(){vw=cv.clientWidth||innerWidth;vh=cv.clientHeight||innerHeight;R.setSize(vw,vh,false);cam.aspect=vw/vh;cam.position.z=vh/2/Math.tan(FOV*Math.PI/360);cam.updateProjectionMatrix()}
addEventListener('resize',size);
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}},{passive:true});

/* 螢幕上的矩形 → 3D 位置；相機距離設定成 z=0 時 1 單位＝1px */
const pose=el=>{const r=el.getBoundingClientRect(),d=el.dataset;return{x:r.left+r.width/2,y:r.top+r.height/2,w:Math.min(r.height/2.1,r.width*.92),ry:+d.ry,rx:+d.rx,rz:+d.rz,scr:d.scr}};
const stages=JG.secs.map(o=>[1,2].map(k=>o.el.querySelector(`.stage[data-p="${k}"]`)));

function place(ph,k,i,t,time){
  const a=stages[i][k],b=stages[i+1]&&stages[i+1][k];
  if(!a&&!(b&&t>0)){ph.g.visible=ph.sh.visible=false;return}
  let A=a&&pose(a),B=b&&pose(b);
  if(!A)A={...B,x:vw+B.w*1.500,y:vh*.55,ry:B.ry+1};              // 從右側進場
  if(!B)B={...A,x:t>0?vw+A.w*1.500:A.x,ry:A.ry+(t>0?1:0)};       // 往右側離場
  const both=a&&b,e=ease(t),sp=both?e*Math.PI*2:0,n=e>.5?B.scr:A.scr,w=mix(A.w,B.w,e)*(1-Math.sin(e*Math.PI)*.1);
  const x=mix(A.x,B.x,e),y=mix(A.y,B.y,e)+Math.sin(time*.9+k*2)*w*.014;
  ph.g.visible=ph.sh.visible=true;
  ph.g.position.set(x-vw/2,vh/2-y,k?-w*.6:0);ph.g.scale.setScalar(w);
  ph.g.rotation.set(mix(A.rx,B.rx,e)+sy*.16+clamp(JG.velocity*.004,-.22,.22),mix(A.ry,B.ry,e)+sp+sx*.28,mix(A.rz,B.rz,e)+Math.sin(e*Math.PI)*.12);
  const m=tex(n);if(m.image&&ph.s.material.map!==m){ph.s.material.map=m;ph.s.material.needsUpdate=true}
  ph.sh.position.set(x-vw/2+w*.12,vh/2-y-w*.16,-w*1.100);ph.sh.scale.set(w*1.900*(.55+.45*Math.abs(Math.cos(ph.g.rotation.y))),w*3,1);
}
/* 只把前後幾張的截圖留在顯示卡裡，其他的釋放 */
const need=JG.secs.map(o=>[...o.el.querySelectorAll('.stage')].flatMap(s=>/^theme/.test(s.dataset.scr)?JG.shots:[s.dataset.scr]));let had=-1;
function keep(i){if(i===had)return;had=i;const near=new Set([...need.slice(Math.max(0,i-1),i+3).flat()]);near.forEach(tex);for(const n in cache)if(!near.has(n)){cache[n].dispose();delete cache[n]}}
function loop(ms){
  requestAnimationFrame(loop);if(document.hidden)return;
  const time=ms/1000,S=JG.secs,nar=vw<=760;sx+=(mx-sx)*.06;sy+=(my-sy)*.06;
  let i=0;S.forEach((o,k)=>{if(o.top<=0.5)i=k});const t=S[i].cover||0;keep(i);
  P.forEach((p,k)=>place(p,k,i,t,time));
  R.render(sc,cam);
}
root.classList.add('gl');size();requestAnimationFrame(loop);
}

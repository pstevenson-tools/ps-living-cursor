/*! ps-living-cursor 1.0.0 | (c) 2026 Peter Stevenson | MIT License | https://app.p-stevenson.com/dev-tools/living-cursor-maker/ */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.PSLivingCursor = make();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
/** The starting settings for each effect. Anything here can be changed with livingCursor() or its set(). */
const START = {
  liquid: { size: 95, blur: 10, bend: 38, wobble: 60, color: '#ffffff', page: '#efece6', accent: '#ff5b36', words: 'LIQUID GLASS', picture: '' },
  plankton: { amount: 1800, afterglow: 60, reach: 95, current: 35, twinkle: 30, color: '#5ff3ff', page: '#04202f' },
  fire: { size: 60, heat: 12, rise: 50, flicker: 50, sparks: 40, color: '#e84816', glow: '#ffe082', page: '#0b0605' },
  dust: { amount: 3000, glow: 60, angle: 38, stir: 60, drift: 25, color: '#ffd696', page: '#140d07' },
  wind: { size: 62, spin: 100, amount: 150, pull: 60, trail: 50, color: '#6ebeff', page: '#0a1a22' },
};
const TAU = Math.PI * 2;
const between = (a, b) => a + Math.random() * (b - a);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const rgbOf = (hex) => {
  const h = String(hex).replace('#', '');
  const long = h.length < 6 ? h.replace(/./g, '$&$&') : h;
  return [0, 2, 4].map((i) => parseInt(long.slice(i, i + 2), 16) || 0);
};
const blend = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const WHITE = [255, 255, 255];
/** A soft round dot, drawn once and stamped many times. */
function dot(size, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return c;
}

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
/* Adds up round blobs into one smooth body, then bends and blurs the picture behind it like thick glass. */
const FRAGMENT = `
precision highp float;
uniform sampler2D uBg;uniform vec2 uRes;uniform vec3 uB[16];uniform int uN;
uniform float uBlur,uBend,uK,uDpr;uniform vec3 uTint;uniform vec4 uR[3];
vec2 ripple(vec2 p){vec2 o=vec2(0.);
  for(int i=0;i<3;i++){vec4 r=uR[i];if(r.z<0.||r.z>1.6)continue;
    vec2 d=p-r.xy;float L=length(d)+.001;float R=r.z*700.*uDpr;
    float q=(L-R)/(40.*uDpr);o+=d/L*exp(-q*q)*(1.-r.z/1.6)*14.*uDpr*r.w;}
  return o;}
void main(){
  vec2 p=gl_FragCoord.xy;vec2 ro=ripple(p);
  float f=0.;vec2 g=vec2(0.);
  for(int i=0;i<16;i++){if(i>=uN)break;vec3 b=uB[i];float R=b.z*1.6;vec2 d=p-b.xy;
    float x=dot(d,d)/(R*R);if(x<1.){float q=1.-x;f+=q*q;g+=-4.*q*d/(R*R);}}
  const float T=.3;
  float dist=(f-T)/max(length(g),1e-5);
  float m=clamp(dist/(1.2*uDpr)+.5,0.,1.);
  vec3 bg=texture2D(uBg,(p+ro)/uRes).rgb;
  bg*=1.-.16*smoothstep(0.,T,f)*(1.-m);
  if(m<=0.){gl_FragColor=vec4(bg,1.);return;}
  vec3 n=normalize(vec3(-g*uK,1.));
  vec2 off=-n.xy*uBend;
  vec3 acc=vec3(0.);
  for(int i=0;i<12;i++){float fi=float(i);float a=fi*2.39996;float rr=sqrt((fi+.5)/12.)*uBlur;
    vec2 base=p+ro+vec2(cos(a),sin(a))*rr;
    acc.r+=texture2D(uBg,(base+off*1.08)/uRes).r;
    acc.g+=texture2D(uBg,(base+off)/uRes).g;
    acc.b+=texture2D(uBg,(base+off*.92)/uRes).b;}
  vec3 col=acc/12.;
  col=mix(col,col*uTint,.6)+uTint*.05;
  vec3 H=normalize(normalize(vec3(-.45,.55,.7))+vec3(0.,0.,1.));
  float nh=max(dot(n,H),0.);
  col+=pow(1.-n.z,2.5)*.3+pow(nh,90.)*1.3+pow(nh,12.)*.12;
  col-=.14*pow(1.-n.z,1.5)*max(dot(n.xy,normalize(vec2(.6,-.6))),0.);
  col=mix(col,vec3(1.),(1.-smoothstep(0.,2.5*uDpr,dist))*.35);
  gl_FragColor=vec4(mix(bg,col,m),1.);
}`;

function liquid(v) {
  const gl = v.canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;
  const shader = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const k of ['uBg', 'uRes', 'uB', 'uN', 'uBlur', 'uBend', 'uK', 'uDpr', 'uTint', 'uR']) U[k] = gl.getUniformLocation(program, k);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  const back = document.createElement('canvas');
  const x = back.getContext('2d');
  let S = 1;
  let photo = null;
  let asked = '';

  function scene() {
    const { W, H, dpr, set } = v;
    back.width = v.canvas.width;
    back.height = v.canvas.height;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = set.page;
    x.fillRect(0, 0, W, H);
    const [r, g, b] = rgbOf(set.page);
    const ink = r * 0.3 + g * 0.59 + b * 0.11 > 130 ? '20,20,20' : '255,255,255';
    if (photo) {
      const k = Math.max(W / photo.width, H / photo.height);
      x.drawImage(photo, (W - photo.width * k) / 2, (H - photo.height * k) / 2, photo.width * k, photo.height * k);
    } else {
      x.fillStyle = `rgba(${ink},.16)`;
      for (let py = 14; py < H; py += 28) for (let px = 14; px < W; px += 28) { x.beginPath(); x.arc(px, py, 1.2, 0, 7); x.fill(); }
      x.fillStyle = set.accent;
      x.beginPath();
      x.arc(W * 0.76, H * 0.36, Math.min(W, H) * 0.3, 0, 7);
      x.fill();
    }
    const words = String(set.words).trim();
    if (words) {
      const lines = words.split(/\s+/).slice(0, 4);
      let size = Math.min(H * 0.8 / lines.length, 240);
      const face = '900 %px "Archivo Black", Montserrat, Impact, system-ui, sans-serif';
      x.font = face.replace('%', size);
      size = Math.min(size, size * (W * 0.88) / Math.max(...lines.map((l) => x.measureText(l).width)));
      x.font = face.replace('%', size);
      x.fillStyle = photo ? '#fff' : `rgb(${ink})`;
      x.textBaseline = 'middle';
      lines.forEach((l, i) => x.fillText(l, W * 0.06, H / 2 + (i - (lines.length - 1) / 2) * size * 0.95));
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, back);
  }
  function change() {
    const want = v.set.picture;
    if (want !== asked) {
      asked = want;
      photo = null;
      if (want) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => { if (asked === want) { photo = img; scene(); v.draw(); } };
        img.src = want;
      }
    }
    scene();
  }
  const core = { x: v.W / 2, y: v.H / 2, vx: 0, vy: 0, r: 95 };
  const moons = Array.from({ length: 9 }, (_, i) => ({ x: core.x, y: core.y, vx: 0, vy: 0, r: between(0.36, 0.65), a: (i / 9) * TAU, sp: between(0.4, 1) * (i % 2 ? 1 : -1), k: between(0.025, 0.075), ph: between(0, 6) }));
  let drops = [];
  const rings = [];
  const blobs = new Float32Array(48);
  const waves = new Float32Array(12);
  return {
    resize() {
      gl.viewport(0, 0, v.canvas.width, v.canvas.height);
      S = clamp(Math.min(v.W, v.H) / 560, 0.4, 1.3);
      change();
    },
    change,
    up(px, py, now, held) {
      const p = 1 + held * 1.4;
      for (const s of moons) { const d = between(0, TAU); s.vx += Math.cos(d) * between(8, 20) * p * S; s.vy += Math.sin(d) * between(8, 20) * p * S; }
      for (let i = Math.min(6 - drops.length, 3 + Math.round(held * 3)); i > 0; i--) {
        const d = between(0, TAU), speed = between(12, 26) * p * S;
        drops.push({ x: core.x, y: core.y, vx: Math.cos(d) * speed, vy: Math.sin(d) * speed, r: between(12, 28) * S, t: 0 });
      }
      rings.unshift({ x: core.x, y: core.y, t0: now, s: 0.6 + held });
      rings.length = Math.min(rings.length, 3);
    },
    frame(now, f, to, held) {
      const { set, W, H, dpr } = v;
      const t = now / 1000, damp = Math.pow(0.8 + (0.14 * set.wobble) / 100, f), R = set.size * S;
      core.r = R * (1 + held * 0.18 + Math.sin(t * 2.1) * 0.03);
      core.vx = (core.vx + (to.x - core.x) * 0.045 * f) * damp;
      core.vy = (core.vy + (to.y - core.y) * 0.045 * f) * damp;
      core.x += core.vx * f;
      core.y += core.vy * f;
      for (const s of moons) {
        s.a += s.sp * 0.012 * f;
        const d = core.r * (0.62 + 0.22 * Math.sin(t * 0.9 + s.ph)) * (1 - held * 0.6);
        s.vx = (s.vx + (core.x + Math.cos(s.a) * d - s.x) * s.k * f) * damp;
        s.vy = (s.vy + (core.y + Math.sin(s.a) * d - s.y) * s.k * f) * damp;
        s.x += s.vx * f;
        s.y += s.vy * f;
      }
      for (const d of drops) {
        d.t += 16.67 * f;
        d.vx *= Math.pow(0.93, f);
        d.vy *= Math.pow(0.93, f);
        if (d.t > 450) { d.vx += (core.x - d.x) * 0.012 * f; d.vy += (core.y - d.y) * 0.012 * f; }
        d.x += d.vx * f;
        d.y += d.vy * f;
        if (d.t > 450 && Math.hypot(core.x - d.x, core.y - d.y) < core.r * 0.6) d.r *= Math.pow(0.88, f);
      }
      drops = drops.filter((d) => d.r > 2.5);
      const all = [core, ...moons, ...drops].slice(0, 16);
      all.forEach((b, i) => { blobs[i * 3] = b.x * dpr; blobs[i * 3 + 1] = (H - b.y) * dpr; blobs[i * 3 + 2] = (b.k ? b.r * R : b.r) * dpr; });
      for (let i = 0; i < 3; i++) {
        const r = rings[i];
        waves.set(r ? [r.x * dpr, (H - r.y) * dpr, (now - r.t0) / 1000, r.s] : [0, 0, -1, 0], i * 4);
      }
      gl.uniform2f(U.uRes, v.canvas.width, v.canvas.height);
      gl.uniform3fv(U.uB, blobs);
      gl.uniform1i(U.uN, all.length);
      gl.uniform1f(U.uBlur, set.blur * dpr);
      gl.uniform1f(U.uBend, set.bend * S * dpr);
      gl.uniform1f(U.uK, 110 * S * dpr);
      gl.uniform1f(U.uDpr, dpr);
      gl.uniform3fv(U.uTint, rgbOf(set.color).map((n) => n / 255));
      gl.uniform4fv(U.uR, waves);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    end() { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); },
  };
}

function plankton(v) {
  const ctx = v.canvas.getContext('2d');
  let list = [], stamp, rings = [], from = null;
  const seed = () => { list = Array.from({ length: Math.round(v.set.amount) }, () => ({ x: between(0, v.W), y: between(0, v.H), vx: 0, vy: 0, g: 0, ph: between(0, TAU) })); };
  const change = () => {
    const c = rgbOf(v.set.color);
    stamp = dot(64, [[0, 'rgba(255,255,255,1)'], [0.12, `rgba(${c},1)`], [0.4, `rgba(${c},.35)`], [1, `rgba(${c},0)`]]);
    if (list.length !== Math.round(v.set.amount)) seed();
  };
  return {
    change,
    resize(was) { if (list.length && was.W) for (const p of list) { p.x *= v.W / was.W; p.y *= v.H / was.H; } change(); },
    up(x, y, now, held) { if (held < 0.4) rings.push({ x, y, r: 0 }); },
    frame(now, f, to, held) {
      const { W, H, dpr, set } = v;
      const t = now / 1000, flow = set.current / 100, fade = Math.pow(0.88 + (0.115 * set.afterglow) / 100, f), damp = Math.pow(0.95, f), c = rgbOf(set.color), R = set.reach;
      const mx = from ? to.x - from.x : 0, my = from ? to.y - from.y : 0, speed = Math.hypot(mx, my);
      from = { x: to.x, y: to.y };
      for (const r of rings) r.r += 9 * f;
      rings = rings.filter((r) => r.r < Math.hypot(W, H));
      for (let k = Math.floor(((list.length * set.twinkle) / 100) * 0.004 * f + Math.random()); k > 0; k--) { const p = list[Math.floor(Math.random() * list.length)]; if (p) p.g = Math.max(p.g, between(0.25, 0.7)); }
      for (const p of list) {
        const dx = p.x - to.x, dy = p.y - to.y, d2 = dx * dx + dy * dy;
        if (speed > 0.3 && d2 < R * R) {
          const d = Math.sqrt(d2) + 0.01, w = 1 - d / R;
          p.g = Math.min(1, Math.max(p.g, w * 0.35 + w * speed * 0.06));
          p.vx += mx * 0.05 * w + (dx / d) * 0.5 * w;
          p.vy += my * 0.05 * w + (dy / d) * 0.5 * w;
        }
        if (held && d2 < 48400) { p.vx -= dx * 0.0009 * f; p.vy -= dy * 0.0009 * f; p.g = Math.max(p.g, 0.3 * (1 - Math.sqrt(d2) / 220)); }
        for (const r of rings) { const rx = p.x - r.x, ry = p.y - r.y, d = Math.hypot(rx, ry) + 0.01; if (Math.abs(d - r.r) < 14) { p.g = 1; p.vx += (rx / d) * 1.2; p.vy += (ry / d) * 1.2; } }
        p.vx = p.vx * damp + Math.sin(p.y * 0.004 + t * 0.3 + p.ph * 0.1) * 0.03 * flow * f;
        p.vy = p.vy * damp + (Math.cos(p.x * 0.004 - t * 0.25) * 0.02 - 0.004) * flow * f;
        p.x += p.vx * f;
        p.y += p.vy * f;
        p.g *= fade;
        if (p.x < -10) p.x += W + 20; else if (p.x > W + 10) p.x -= W + 20;
        if (p.y < -10) p.y += H + 20; else if (p.y > H + 10) p.y -= H + 20;
      }
      v.clear(ctx);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(${c},.22)`;
      for (const p of list) if (p.g < 0.04) ctx.fillRect(p.x, p.y, 1.4, 1.4);
      for (const p of list) if (p.g >= 0.04) { const s = 6 + 26 * p.g; ctx.globalAlpha = Math.min(1, p.g * 1.1); ctx.drawImage(stamp, p.x - s / 2, p.y - s / 2, s, s); }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2;
      for (const r of rings) { ctx.strokeStyle = `rgba(${c},${Math.max(0, 0.25 - r.r / 2000)})`; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}

function fire(v) {
  const ctx = v.canvas.getContext('2d');
  let ramp = [], stamps = [], flames = [], sparks = [], flash = 0, S = 1, em = null;
  const shade = (u) => { const f = Math.min(0.999, u) * (ramp.length - 1), i = Math.floor(f); return blend(ramp[i], ramp[i + 1], f - i); };
  const change = () => {
    const [c, g] = [rgbOf(v.set.color), rgbOf(v.set.glow)];
    ramp = [blend(g, WHITE, 0.7), g, blend(g, c, 0.55), c, c.map((n) => n * 0.5), c.map((n) => n * 0.15)];
    stamps = Array.from({ length: 32 }, (_, i) => { const k = shade(i / 31); return dot(64, [[0, `rgba(${k},1)`], [0.45, `rgba(${k},.45)`], [1, `rgba(${k},0)`]]); });
  };
  const spark = (x, y, vx, vy, max) => sparks.push({ x, y, px: x, py: y, vx, vy, life: 0, max });
  return {
    change,
    resize() { S = clamp(Math.min(v.W, v.H) / 560, 0.5, 1.3); change(); },
    up(x, y, now, held) {
      if (held > 0.4) return;
      flash = 1;
      for (let i = 0; i < 90; i++) { const a = between(0, TAU), s = between(2, 9) * S; flames.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: between(35, 60), s: v.set.size * S * between(0.6, 1.3) }); }
      for (let i = 0; i < 50; i++) { const a = between(0, TAU), s = between(3, 11) * S; spark(x, y, Math.cos(a) * s, Math.sin(a) * s - 2, between(40, 90)); }
    },
    frame(now, f, to, held) {
      const { H, W, set } = v;
      const t = now / 1000;
      em ??= { x: to.x, y: to.y };
      const px = em.x, py = em.y, pull = Math.min(1, 0.5 * f);
      em.x += (to.x - em.x) * pull;
      em.y += (to.y - em.y) * pull;
      const size = set.size * S * (1 + held * 0.7), mx = em.x - px, my = em.y - py;
      for (let i = set.heat * f * (1 + held * 1.5); i > 0; i--) {
        const k = Math.random(), a = between(0, TAU), r = between(0, size * 0.3);
        flames.push({ x: px + mx * k + Math.cos(a) * r, y: py + my * k + Math.sin(a) * r * 0.6, vx: between(-0.5, 0.5) - mx * 0.05, vy: between(-1.2, -0.2) - my * 0.05, life: 0, max: between(38, 70), s: size * between(0.6, 1.05) });
      }
      if (Math.random() < (set.sparks / 100) * 0.9 * f * (1 + held)) spark(em.x + between(-size, size) * 0.3, em.y, between(-2, 2), between(-7, -2) * S, between(50, 110));
      if (flames.length > 1800) flames.splice(0, flames.length - 1800);
      const lift = set.rise * 0.0045 * S, turn = set.flicker * 0.004;
      for (const p of flames) {
        p.life += f;
        p.vy = (p.vy - lift * f) * Math.pow(0.985, f);
        p.vx = (p.vx + (Math.sin(p.y * 0.025 + t * 5) + Math.cos(p.x * 0.018 - t * 3.3)) * turn * f) * Math.pow(0.95, f);
        p.x += p.vx * f;
        p.y += p.vy * f;
      }
      flames = flames.filter((p) => p.life < p.max);
      for (const s of sparks) { s.life += f; s.px = s.x; s.py = s.y; s.vy += 0.08 * f; s.vx += Math.sin(s.y * 0.05 + t * 6) * 0.08 * f; s.x += s.vx * f; s.y += s.vy * f; }
      sparks = sparks.filter((s) => s.life < s.max && s.y < H + 20);
      v.clear(ctx);
      ctx.globalCompositeOperation = 'lighter';
      const c = shade(0.4), g = ctx.createRadialGradient(em.x, em.y, 0, em.x, em.y, size * 3.5);
      g.addColorStop(0, `rgba(${c},${0.16 + held * 0.1})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(em.x - size * 3.5, em.y - size * 3.5, size * 7, size * 7);
      for (const p of flames) { const u = p.life / p.max, s = p.s * (u < 0.2 ? 0.55 + u * 2.25 : 1 - (u - 0.2) * 0.85); ctx.globalAlpha = (u < 0.08 ? u / 0.08 : 1 - u) * 0.3; ctx.drawImage(stamps[Math.min(31, Math.floor(u * 31))], p.x - s / 2, p.y - s / 2, s, s); }
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.6;
      for (const s of sparks) { const u = s.life / s.max; ctx.strokeStyle = `rgba(${shade(0.15 + u * 0.4)},${1 - u})`; ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(s.x, s.y); ctx.stroke(); }
      if (flash > 0.01) { ctx.fillStyle = `rgba(${shade(0.2)},${flash * 0.12})`; ctx.fillRect(0, 0, W, H); flash *= Math.pow(0.86, f); }
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}

function dust(v) {
  const ctx = v.canvas.getContext('2d');
  const beams = [[-0.3, 0.06], [-0.13, 0.1], [0.04, 0.035], [0.18, 0.075], [0.34, 0.03]];
  let list = [], stamp, S = 1, from = null, shine = null;
  const seed = () => { list = Array.from({ length: Math.round(v.set.amount) }, () => ({ x: between(0, v.W), y: between(0, v.H), vx: 0, vy: 0, z: Math.pow(Math.random(), 1.5) * 0.8 + 0.2, ph: between(0, TAU) })); };
  /** The beams only change with the settings, so they're drawn once. */
  const light = () => {
    const { W, H, dpr, set, canvas } = v;
    const a = (set.angle * Math.PI) / 180, long = Math.hypot(W, H), c = rgbOf(set.color);
    const make = () => { const k = document.createElement('canvas'); k.width = canvas.width; k.height = canvas.height; return k; };
    const [all, one] = [make(), make()];
    const [ax, ox] = [all.getContext('2d'), one.getContext('2d')];
    ax.globalCompositeOperation = 'lighter';
    for (const [s, w] of beams) {
      const h = w * 0.5 * long, soft = w * 0.6 * long, y = s * long - h - soft, tall = (h + soft) * 2;
      ox.setTransform(1, 0, 0, 1, 0, 0);
      ox.globalCompositeOperation = 'source-over';
      ox.clearRect(0, 0, one.width, one.height);
      ox.setTransform(dpr, 0, 0, dpr, 0, 0);
      ox.translate(W / 2, H / 2);
      ox.rotate(a);
      let g = ox.createLinearGradient(-long * 0.6, 0, long * 0.65, 0);
      g.addColorStop(0, `rgba(${c},${(0.4 * set.glow) / 100})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ox.fillStyle = g;
      ox.fillRect(-long * 0.6, y, long * 1.25, tall);
      ox.globalCompositeOperation = 'destination-in';
      g = ox.createLinearGradient(0, y, 0, y + tall);
      const e = soft / tall;
      for (const [at, o] of [[0, 0], [e, 1], [1 - e, 1], [1, 0]]) g.addColorStop(at, `rgba(0,0,0,${o})`);
      ox.fillStyle = g;
      ox.fillRect(-long * 0.6, y, long * 1.25, tall);
      ax.drawImage(one, 0, 0);
    }
    shine = all;
  };
  const change = () => {
    const c = rgbOf(v.set.color);
    stamp = dot(32, [[0, 'rgba(255,255,255,1)'], [0.25, `rgba(${c},.9)`], [1, `rgba(${c},0)`]]);
    if (list.length !== Math.round(v.set.amount)) seed();
    light();
  };
  return {
    change,
    resize(was) { S = clamp(Math.min(v.W, v.H) / 800, 0.7, 1.2); if (list.length && was.W) for (const p of list) { p.x *= v.W / was.W; p.y *= v.H / was.H; } change(); },
    up(x, y, now, held) {
      if (held > 0.4) return;
      const R = 200 * S;
      for (const p of list) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) + 0.1; if (d < R) { const w = (1 - d / R) * (v.set.stir / 60) * 4; p.vx += (dx / d) * w; p.vy += (dy / d) * w; } }
    },
    frame(now, f, to, held, here) {
      const { W, H, set } = v;
      const t = now / 1000, a = (set.angle * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), long = Math.hypot(W, H), ox = W / 2 - dx * long * 0.6, oy = H / 2 - dy * long * 0.6, glow = set.glow / 100, c = rgbOf(set.color);
      const pulse = beams.map((_, i) => 0.75 + 0.25 * Math.sin(t * 0.35 + i * 1.7) * Math.sin(t * 0.13 + i));
      const lit = (x, y) => {
        const s = ((y - H / 2) * dx - (x - W / 2) * dy) / long, along = ((x - ox) * dx + (y - oy) * dy) / long;
        let L = 0;
        for (let i = 0; i < beams.length; i++) { const e = Math.abs(s - beams[i][0]), h = beams[i][1] * 0.5, soft = beams[i][1] * 0.6; if (e < h + soft) L += (e < h ? 1 : 1 - (e - h) / soft) * pulse[i]; }
        return Math.min(1, L) * Math.max(0, 1 - along / 1.25);
      };
      const mx = from ? to.x - from.x : 0, my = from ? to.y - from.y : 0, speed = Math.hypot(mx, my), R = 130 * S, stir = set.stir / 60;
      from = { x: to.x, y: to.y };
      const shade = here && lit(to.x, to.y) > 0.1, wide = 28 * S;
      v.clear(ctx);
      ctx.globalCompositeOperation = 'lighter';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 0.35) * Math.sin(t * 0.13);
      ctx.drawImage(shine, 0, 0);
      ctx.globalAlpha = 1;
      ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
      if (shade) {
        // The visitor's pointer blocks the light behind it
        ctx.globalCompositeOperation = 'destination-out';
        ctx.save();
        ctx.translate(to.x, to.y);
        ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, long, 0);
        g.addColorStop(0, 'rgba(0,0,0,.75)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, wide, Math.PI / 2, Math.PI * 1.5);
        ctx.lineTo(long, -wide * 1.6);
        ctx.lineTo(long, wide * 1.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
      }
      const drift = set.drift / 100, damp = Math.pow(0.975, f);
      ctx.fillStyle = `rgba(${c},.07)`;
      for (const p of list) {
        const ex = p.x - to.x, ey = p.y - to.y, d2 = ex * ex + ey * ey;
        if (speed > 0.3 && d2 < R * R) {
          const d = Math.sqrt(d2) + 0.1, w = (1 - d / R) * stir, side = Math.sign(ex * my - ey * mx) || 1;
          p.vx += mx * 0.07 * w - (ey / d) * side * speed * 0.03 * w;
          p.vy += my * 0.07 * w + (ex / d) * side * speed * 0.03 * w;
        }
        if (held && d2 < 40000) { const d = Math.sqrt(d2) + 1; p.vx += ((ey / d) * 0.05 - (ex / d) * 0.02) * f; p.vy += (-(ey / d) * 0.02 - (ex / d) * 0.05) * f; }
        p.vx = p.vx * damp + (between(-0.012, 0.012) + Math.sin(p.y * 0.006 + t * 0.2) * 0.006 * drift) * f;
        p.vy = p.vy * damp + (between(-0.012, 0.012) + 0.0015 + Math.cos(p.x * 0.005 - t * 0.15) * 0.004 * drift) * f;
        p.x += p.vx * f * p.z;
        p.y += p.vy * f * p.z;
        if (p.x < -5) p.x += W + 10; else if (p.x > W + 5) p.x -= W + 10;
        if (p.y < -5) p.y += H + 10; else if (p.y > H + 5) p.y -= H + 10;
        let L = lit(p.x, p.y);
        if (shade) { const qx = p.x - to.x, qy = p.y - to.y, along = qx * dx + qy * dy; if (along > -wide && Math.abs(qy * dx - qx * dy) < wide * (1 + (0.6 * Math.max(0, along)) / long)) L *= 0.12; }
        const bright = L * (0.55 + 0.45 * Math.sin(t * (1.5 + p.z * 3) + p.ph)) * glow * 1.8;
        if (bright < 0.06) { ctx.globalAlpha = 1; if (p.z > 0.5) ctx.fillRect(p.x, p.y, 1.2, 1.2); continue; }
        const s = (2 + 6 * p.z) * S * (0.8 + L * 0.6);
        ctx.globalAlpha = Math.min(1, bright);
        ctx.drawImage(stamp, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}

function wind(v) {
  const ctx = v.canvas.getContext('2d');
  let orbits = [], bits = [], grass = [], rings = [], trail = [], S = 1, c = null, charge = 0, push = 0;
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((n) => n / l); };
  const change = () => {
    const n = Math.round(v.set.amount);
    if (orbits.length !== n) orbits = Array.from({ length: n }, () => {
      const a = unit([between(-1, 1), between(-0.6, 0.6), between(-1, 1)]);
      const u = unit(Math.abs(a[0]) < 0.9 ? [0, a[2], -a[1]] : [-a[2], 0, a[0]]);
      return { u, w: [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], r: between(0.45, 1.05), ph: between(0, TAU), sp: between(0.7, 1.4), len: between(0.6, 1.7), line: between(0.8, 2.3) };
    });
  };
  return {
    change,
    resize() {
      S = clamp(Math.min(v.W, v.H) / 560, 0.5, 1.3);
      bits = Array.from({ length: Math.min(900, Math.round((v.W * v.H) / 2600)) }, () => ({ x: between(0, v.W), y: between(0, v.H), vx: 0, vy: 0 }));
      grass = [];
      for (let x = 0; x < v.W; x += 5) grass.push({ x: x + between(-2, 2), h: between(22, 70) * S, ph: between(0, 6), k: Math.random() < 0.5 ? 0.1 : 0.16 });
      change();
    },
    up(x, y, now, held) {
      if (!c) return;
      const p = 0.5 + charge;
      rings.push({ x: c.x, y: c.y, r: v.set.size * S, p });
      push = Math.max(push, p);
      for (const d of bits) { const dx = d.x - c.x, dy = d.y - c.y, l = Math.hypot(dx, dy) + 1, k = 14 * p * Math.exp(-l / 500); d.vx += (dx / l) * k; d.vy += (dy / l) * k; }
    },
    frame(now, f, to, held) {
      const { W, H, set } = v;
      const t = now / 1000, col = rgbOf(set.color), earth = rgbOf(set.page), pull = set.pull / 100;
      c ??= { x: to.x, y: to.y };
      const ox = c.x, oy = c.y, ease = Math.min(1, 0.22 * f);
      c.x += (to.x - c.x) * ease;
      c.y += (to.y - c.y) * ease;
      if (Math.hypot(c.x - ox, c.y - oy) > 1.5) trail.unshift({ x: c.x, y: c.y }); else trail.pop();
      trail.length = Math.min(trail.length, 14);
      charge += ((held ? 1 : 0) - charge) * Math.min(1, (held ? 0.012 : 0.12) * f);
      push *= Math.pow(0.95, f);
      const R = set.size * S * (1 + charge * 0.6), spin = (set.spin / 100) * (1 + charge * 1.2);
      v.clear(ctx);
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.2;
      for (const g of grass) {
        const dx = g.x - c.x, d = Math.hypot(dx, H - g.h * 0.5 - c.y) + 1;
        const b = clamp(0.12 * Math.sin(t * 1.4 + g.x * 0.012 + g.ph * 0.2) + Math.sign(dx) * (pull * 1.1 + push * 1.5) * Math.exp(-d / (240 * S)) * (1 + charge), -1.3, 1.3);
        ctx.strokeStyle = `rgb(${blend(earth, col, g.k)})`;
        ctx.beginPath();
        ctx.moveTo(g.x, H);
        ctx.quadraticCurveTo(g.x + b * g.h * 0.35, H - g.h * 0.6, g.x + Math.sin(b) * g.h, H - Math.cos(b) * g.h);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const r of rings) { r.r += 14 * f; r.p *= Math.pow(0.985, f); ctx.strokeStyle = `rgba(${col},${Math.max(0, 0.5 - r.r / 1400) * Math.min(1, r.p)})`; ctx.lineWidth = 3 + r.p * 4; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); }
      rings = rings.filter((r) => r.r < Math.hypot(W, H));
      ctx.strokeStyle = `rgba(${col},.4)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const d of bits) {
        const dx = d.x - c.x, dy = d.y - c.y, l = Math.hypot(dx, dy) + 1, k = pull * (1 + charge) * f, around = 2.2 / (1 + l / (160 * S)), into = 0.9 / (1 + l / (130 * S));
        d.vx = (d.vx + ((-dy / l) * around - (dx / l) * into) * k + between(-0.05, 0.05)) * Math.pow(0.94, f);
        d.vy = (d.vy + ((dx / l) * around - (dy / l) * into) * k + between(-0.06, 0.04)) * Math.pow(0.94, f);
        d.x += d.vx * f;
        d.y += d.vy * f;
        if (l < R * 0.8 || d.x < -20 || d.x > W + 20 || d.y < -20 || d.y > H + 20) {
          // Swallowed or blown away: a new one comes in from an edge
          const side = Math.floor(Math.random() * 4);
          d.x = side < 2 ? between(0, W) : side === 2 ? -10 : W + 10;
          d.y = side < 2 ? (side ? -10 : H + 10) : between(0, H);
          d.vx = d.vy = 0;
          continue;
        }
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.vx * 2.5 + 0.1, d.y - d.vy * 2.5);
      }
      ctx.stroke();
      const glow = (x, y, r, stops) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); for (const [at, s] of stops) g.addColorStop(at, s); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
      trail.forEach((h, i) => glow(h.x, h.y, R * (1 - i / 22), [[0, `rgba(${col},${(set.trail / 100) * 0.22 * (1 - i / 14)})`], [1, `rgba(${col},0)`]]));
      glow(c.x, c.y, R * 2.2, [[0, `rgba(${col},.35)`], [0.45, `rgba(${col},.12)`], [1, `rgba(${col},0)`]]);
      const ct = Math.cos(t * 0.4 * spin), st = Math.sin(t * 0.4 * spin);
      for (const o of orbits) {
        const ph = o.ph + t * o.sp * spin * 6;
        let px = 0, py = 0;
        for (let s = 0; s <= 12; s++) {
          const a = ph - o.len * (1 - s / 12), ca = Math.cos(a) * o.r * R, sa = Math.sin(a) * o.r * R;
          const [x, y, z] = [0, 1, 2].map((i) => o.u[i] * ca + o.w[i] * sa);
          const X = c.x + x * ct + z * st, Y = c.y + y;
          if (s) { const near = ((z * ct - x * st) / R + 1) / 2; ctx.strokeStyle = `rgba(${col},${(s / 12) * (0.15 + 0.6 * near)})`; ctx.lineWidth = o.line * (0.5 + 0.7 * near); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(X, Y); ctx.stroke(); }
          px = X;
          py = Y;
        }
      }
      glow(c.x, c.y, R, [[0, 'rgba(255,255,255,.95)'], [0.3, `rgba(${col},.75)`], [0.75, `rgba(${col},.18)`], [1, `rgba(${col},0)`]]);
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
const EFFECTS = { liquid, plankton, fire, dust, wind };

/** Every setting an effect has, at its starting value. */
function effectSettings(effect) {
  return { ...(START[effect] || START.liquid) };
}

/**
 * Fills an element with a living effect that follows the pointer. The element needs a height.
 * Press and hold to build it up, tap to splash. It stops while it's off screen, and for visitors who ask
 * their device for less motion it draws one still picture instead.
 */
function livingCursor(box, options = {}) {
  const { effect = 'liquid', ...rest } = options;
  if (!EFFECTS[effect]) throw new Error(`There is no "${effect}" effect. Use: ${Object.keys(EFFECTS).join(', ')}.`);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  const before = { position: box.style.position, background: box.style.background };
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  box.prepend(canvas);
  const v = {
    canvas, W: 1, H: 1, dpr: 1, set: { ...START[effect], ...rest }, draw,
    clear(ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); },
  };
  const paint = () => { if (effect !== 'liquid') { const p = rgbOf(v.set.page); box.style.background = `radial-gradient(120% 90% at 50% 0%, rgb(${blend(p, WHITE, 0.09)}), rgb(${p}) 65%)`; } };
  const measure = () => {
    const was = { W: canvas.width > 1 && v.W > 1 ? v.W : 0, H: v.H };
    v.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    v.W = Math.max(1, box.clientWidth);
    v.H = Math.max(1, box.clientHeight);
    canvas.width = Math.round(v.W * v.dpr);
    canvas.height = Math.round(v.H * v.dpr);
    return was;
  };
  measure();
  const run = EFFECTS[effect](v);
  if (!run) { canvas.remove(); throw new Error('This browser can’t draw this effect.'); }
  paint();
  run.resize({ W: 0, H: 0 });

  const at = { x: v.W / 2, y: v.H / 2, down: false, downAt: 0, last: -1e9, here: false };
  const place = (e) => { const r = canvas.getBoundingClientRect(); at.x = e.clientX - r.left; at.y = e.clientY - r.top; at.last = performance.now(); at.here = true; };
  const held = (now) => (at.down ? Math.min(1, (now - at.downAt) / 900) : 0);
  const events = {
    pointermove: place,
    pointerdown(e) { place(e); at.down = true; at.downAt = at.last; },
    pointerup(e) { if (!at.down) return; place(e); const h = held(at.last); at.down = false; run.up(at.x, at.y, at.last, h); draw(); },
    pointercancel() { at.down = false; },
    pointerleave() { at.down = false; at.here = false; },
  };
  for (const [k, fn] of Object.entries(events)) box.addEventListener(k, fn, { passive: true });

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let on = true, id = 0, prev = 0;
  function step(now) {
    const f = clamp((now - prev) / 16.67, 0.2, 3);
    prev = now;
    // Nobody steering? It wanders on its own
    const t = now / 1000, alone = !at.down && now - at.last > 2500;
    const to = alone ? { x: v.W * (0.5 + Math.sin(t * 0.5) * 0.24), y: v.H * (0.52 + Math.sin(t * 0.8 + 1) * 0.16) } : at;
    run.frame(now, f, to, held(now), at.here && !alone);
  }
  function draw() { if (still.matches) for (let i = 0; i < 40; i++) step(prev + 16.67); }
  const loop = (now) => { step(now); id = requestAnimationFrame(loop); };
  const go = () => { cancelAnimationFrame(id); id = 0; prev = performance.now(); if (still.matches) draw(); else if (on) id = requestAnimationFrame(loop); };
  const see = new IntersectionObserver(([e]) => { if (on !== e.isIntersecting) { on = e.isIntersecting; go(); } });
  see.observe(box);
  const grow = new ResizeObserver(() => { if (box.clientWidth === v.W && box.clientHeight === v.H) return; if (!box.clientWidth || !box.clientHeight) return; run.resize(measure()); draw(); });
  grow.observe(box);
  still.addEventListener('change', go);
  go();
  return {
    /** Changes settings while it runs. */
    set(next) { Object.assign(v.set, next); paint(); run.change(); draw(); },
    /** Takes it off the page and puts the element back the way it was. */
    stop() {
      cancelAnimationFrame(id);
      see.disconnect();
      grow.disconnect();
      still.removeEventListener('change', go);
      for (const [k, fn] of Object.entries(events)) box.removeEventListener(k, fn);
      if (run.end) run.end();
      canvas.remove();
      box.style.position = before.position;
      box.style.background = before.background;
    },
  };
}

return { effectSettings, livingCursor };
});

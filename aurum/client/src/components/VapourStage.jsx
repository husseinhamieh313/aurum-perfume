import React, { useEffect, useRef, useState } from 'react';
import { heroDrawn } from '../lib/film';
import { prefersStill } from '../lib/motion';

/* A photograph that dissolves into coloured smoke and condenses into the next one.
   Plain WebGL. The smoke's shape is the costly part and it is soft, so it is worked out at a third of the size
   and the picture is composed from that at full size. Without WebGL the photograph simply shows. */

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const SMOKE = `
precision highp float;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s/.94;}
vec3 smokeAt(vec2 uv,float asp,float t){
  vec2 q=uv*vec2(asp,1.)*1.7;
  vec2 w=vec2(fbm(q+vec2(0.,-t*2.)),fbm(q+vec2(5.2,1.3-t*1.6)));
  return vec3(w,fbm(q*1.1+2.4*w+vec2(t,-t*3.)));}`;
const FIELD = `${SMOKE}
uniform vec2 uRes;uniform float uTime;
void main(){gl_FragColor=vec4(smokeAt(gl_FragCoord.xy/uRes,uRes.x/uRes.y,uTime*.045),1.);}`;
/* With `split` the smoke comes from the small picture; without it (no half-float targets) it is worked out here. */
const frag = split => `${SMOKE}
uniform vec2 uRes,uSA,uSB,uPtr;
uniform float uTime,uP,uPtrI,uWide,uOnA,uOnB;
uniform vec3 uDA,uGA,uDB,uGB;
uniform sampler2D uA,uB,uF;
vec3 photo(sampler2D t,vec2 size,vec2 l,float ratio){
  float img=size.x/size.y;
  if(ratio>img)l.y=(l.y-.5)*img/ratio+.53;else l.x=(l.x-.5)*ratio/img+.5;
  return texture2D(t,clamp(l,0.,1.)).rgb;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
  vec3 f=${split ? 'texture2D(uF,uv).xyz' : 'smokeAt(uv,asp,uTime*.045)'};
  vec2 w=f.xy;float s=f.z;
  float vein=pow(1.-abs(2.*s-1.),7.);
  vec2 d=(uv-uPtr)*vec2(asp,1.);
  float near=exp(-dot(d,d)*14.)*uPtrI;
  float swell=sin(3.14159*uP);
  vec2 push=(w-.5)*(.010+.05*near+.28*swell);
  vec4 r=uWide>.5?vec4(.46,0.,.54,1.):vec4(0.,.34,1.,.66);
  vec2 local=(uv-r.xy)/r.zw;
  vec2 l=(local+push-.5)*(.97+.02*sin(uTime*.22))+.5;
  float ratio=(r.z*uRes.x)/(r.w*uRes.y);
  float edge=uWide>.5?smoothstep(.02,.46,local.x+(s-.5)*.6):smoothstep(.0,.42,local.y+(s-.5)*.45);
  float smoke=vein*.42+s*s*.22+near*vein*.5;
  vec3 a=mix(uDA+uGA*smoke*.62,photo(uA,uSA,l,ratio),edge*uOnA);
  vec3 b=mix(uDB+uGB*smoke*.62,photo(uB,uSB,l,ratio),edge*uOnB);
  float n=clamp(s*.75+w.x*.25,.2,.8);
  float e=mix(.1,.9,uP);
  float k=1.-smoothstep(e-.08,e+.08,n);
  vec3 c=mix(a,b,k);
  float front=exp(-pow((n-e)/.03,2.))*swell;
  c+=vec3(.95,.74,.38)*front*.8;
  c+=(hash(gl_FragCoord.xy+fract(uTime))-.5)*.022;
  gl_FragColor=vec4(c,1.);
}`;

/* Where the photograph stands on the right instead of on top; store.css switches the hero's layout at the same sizes. */
const WIDE = window.matchMedia('(min-width: 860px), (max-height: 500px) and (orientation: landscape)');

/* A small half-float picture to draw the smoke into, or null where the device has none. */
function smokeTarget(gl) {
  const half = gl.getExtension('OES_texture_half_float');
  if (!half || !gl.getExtension('OES_texture_half_float_linear') || !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const t = { tex: gl.createTexture(), fb: gl.createFramebuffer(), w: 0, h: 0 };
  t.size = (w, h) => {
    t.w = w; t.h = h;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, half.HALF_FLOAT_OES, null);
  };
  t.size(4, 4);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return ok ? t : null;
}

const loadImage = src => new Promise((res, rej) => {
  const i = new Image();
  i.crossOrigin = 'anonymous';
  i.onload = () => res(i); i.onerror = rej; i.src = src;
});

export default function VapourStage({ slide, className = '' }) {
  const canvasRef = useRef(null);
  const stage = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;
    const program = src => {
      const p = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, code); gl.compileShader(sh); gl.attachShader(p, sh);
      }
      gl.bindAttribLocation(p, 0, 'p');
      gl.linkProgram(p);
      const at = {};
      return { p, u: new Proxy(at, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }) };
    };
    const field = smokeTarget(gl);
    const main = program(frag(Boolean(field))), smoke = field && program(FIELD);
    if (!gl.getProgramParameter(main.p, gl.LINK_STATUS)) return;
    const u = main.u;
    gl.useProgram(main.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); gl.uniform1i(u.uF, 2);

    const texture = img => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return tex;
    };
    const blank = document.createElement('canvas'); blank.width = blank.height = 2;
    const none = { tex: texture(blank), size: [2, 2], on: 0 };
    const textures = new Map();
    const st = {
      from: none, to: none, start: 0, busy: false, next: null, raf: 0, seen: true, asked: null,
      ptr: [0.5, 0.5], want: [0.5, 0.5], force: 0, forceWant: 0, clock: 0, last: 0, scale: 1, slow: 0,
    };
    const covered = () => document.documentElement.dataset.film === 'on';

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * st.scale;
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; field?.size(Math.ceil(w / 3), Math.ceil(h / 3)); }
    };
    const draw = now => {
      const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now; st.clock += dt;
      // Smoke is soft, so a device that cannot keep up gets fewer pixels rather than fewer frames.
      st.slow = Math.max(0, st.slow + (dt > 0.036 ? 1 : -2));
      if (st.slow > 12 && st.scale > 0.6) { st.scale *= 0.75; st.slow = 0; }
      let p = st.busy ? Math.min(1, (now - st.start) / 2100) : 1;
      if (prefersStill()) p = 1;
      if (st.busy && p >= 1) { st.busy = false; if (st.next) { const n = st.next; st.next = null; begin(n); p = 0; } }
      const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      for (const k of [0, 1]) st.ptr[k] += (st.want[k] - st.ptr[k]) * 0.07;
      st.force += (st.forceWant - st.force) * 0.05;
      size();
      if (field) {
        gl.useProgram(smoke.p); gl.bindFramebuffer(gl.FRAMEBUFFER, field.fb); gl.viewport(0, 0, field.w, field.h);
        gl.uniform2f(smoke.u.uRes, field.w, field.h); gl.uniform1f(smoke.u.uTime, 20 + st.clock);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(main.p);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, field.tex);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uWide, WIDE.matches ? 1 : 0);
      gl.uniform1f(u.uTime, 20 + st.clock); gl.uniform1f(u.uP, eased);
      gl.uniform2f(u.uPtr, ...st.ptr); gl.uniform1f(u.uPtrI, st.force);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st.from.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, st.to.tex);
      gl.uniform2f(u.uSA, ...st.from.size); gl.uniform2f(u.uSB, ...st.to.size);
      gl.uniform1f(u.uOnA, st.from.on); gl.uniform1f(u.uOnB, st.to.on);
      gl.uniform3f(u.uDA, ...(st.from.room || st.to.room).deepRgb); gl.uniform3f(u.uGA, ...(st.from.room || st.to.room).glowRgb);
      gl.uniform3f(u.uDB, ...st.to.room.deepRgb); gl.uniform3f(u.uGB, ...st.to.room.glowRgb);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!st.drawn) {
        // Reading one pixel back waits for the graphics card, which prepares the shaders at the first draw.
        st.drawn = true; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); heroDrawn();
      }
    };
    const loop = now => { st.raf = 0; if (!st.to.room) return; draw(now); if (st.seen && !document.hidden && !covered() && !prefersStill()) st.raf = requestAnimationFrame(loop); };
    const wake = () => { if (!st.raf) { st.last = performance.now(); st.raf = requestAnimationFrame(loop); } };
    const begin = to => { st.from = st.to; st.to = to; st.start = performance.now(); st.busy = true; wake(); };

    stage.current = async ({ src, room }) => {
      st.asked = src;
      try {
        if (!textures.has(src)) {
          const img = await loadImage(src);
          textures.set(src, { tex: texture(img), size: [img.naturalWidth, img.naturalHeight], on: 1 });
        }
      } catch { setLive(false); return; }
      if (st.asked !== src || st.to.src === src) return;
      const to = { ...textures.get(src), room, src };
      if (st.busy && !prefersStill()) st.next = to; else begin(to);
      setLive(true);
    };

    const io = new IntersectionObserver(([e]) => { st.seen = e.isIntersecting; if (st.seen) wake(); });
    io.observe(canvas);
    const ro = new ResizeObserver(wake); ro.observe(canvas);
    const film = new MutationObserver(() => { if (!covered()) { if (st.busy) st.start = performance.now(); wake(); } });
    film.observe(document.documentElement, { attributeFilter: ['data-film'] });
    const move = e => {
      const b = canvas.getBoundingClientRect();
      st.want = [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; st.forceWant = e.pointerType === 'mouse' ? 1 : 0;
    };
    const lost = e => { e.preventDefault(); st.seen = false; setLive(false); };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      cancelAnimationFrame(st.raf); st.seen = false; st.raf = -1; stage.current = null;
      io.disconnect(); ro.disconnect(); film.disconnect();
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('webglcontextlost', lost);
    };
  }, []);

  useEffect(() => { if (slide) stage.current?.(slide); }, [slide?.src, slide?.room]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`vapour ${live ? 'is-live' : ''} ${className}`} aria-hidden="true">
      {slide && <img src={slide.src} alt="" />}
      <canvas ref={canvasRef} />
    </div>
  );
}

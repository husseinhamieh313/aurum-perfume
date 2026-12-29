/* Renders the film's frames with headless Chromium.
   node render.cjs <name.bin> <out dir> <width> <height> <from> <to> [step] [fps]   (needs `playwright`) */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [, , nameFile, out, W, H, from, to, step = 1, fps = 60] = process.argv;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  page.on('console', m => console.log(m.text()));
  await page.evaluate(({ frag, name, W, H }) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const gl = c.getContext('webgl2', { preserveDrawingBuffer: true });
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(p); gl.useProgram(p);
    gl.getExtension('OES_texture_float_linear');
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    const bytes = Uint8Array.from(atob(name), x => x.charCodeAt(0));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 1536, 614, 0, gl.RED, gl.FLOAT, new Float32Array(bytes.buffer));
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.viewport(0, 0, W, H);
    gl.uniform2f(gl.getUniformLocation(p, 'uSize'), W, H);
    gl.uniform1f(gl.getUniformLocation(p, 'uSpan'), W > H ? 2.55 : (1.7 * W) / H);
    const uT = gl.getUniformLocation(p, 'uT');
    window.frame = t => { gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); return c.toDataURL('image/jpeg', 0.95); };
  }, { frag: fs.readFileSync(path.join(__dirname, 'film.glsl'), 'utf8'), name: fs.readFileSync(nameFile).toString('base64'), W: +W, H: +H });
  for (let n = +from; n < +to; n += +step) {
    const url = await page.evaluate(t => window.frame(t), n / fps);
    fs.writeFileSync(path.join(out, `${String(n).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await browser.close();
})();

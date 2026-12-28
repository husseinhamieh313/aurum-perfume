#version 300 es
// The AURUM opening film. One shot: gold pours through smoke, pools, and settles into the name.
precision highp float;
uniform vec2 uSize; uniform float uT; uniform sampler2D uName; // uName: signed distance to the letters, in name-widths
uniform float uSpan;                                            // width of the name on screen, in half-heights
out vec4 outColor;

float sat(float x) { return clamp(x, 0., 1.); }
// The one ease of the film: soft in, softer landing.
float ease(float a, float b, float t) { float x = sat((t - a) / (b - a)); return x < .4 ? x * x * 1.5625 : 1. - pow(1. - x, 2.6) * (.75 / pow(.6, 2.6)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(.8, .6, -.6, .8) * p * 2.03 + 7.1; a *= .5; } return v; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

float name(vec2 p) {
  vec2 c = clamp(p, -uSpan * vec2(.62, .245), uSpan * vec2(.62, .245)); // past the field's edge, carry the distance on
  return texture(uName, vec2(c.x / uSpan / 1.25 + .5, -c.y / uSpan / .5 + .5)).r * uSpan + length(p - c);
}

// Distance to the edge of the gold (negative inside).
float gold(vec2 p) {
  float t = uT, live = 1. - ease(3.6, 5.9, t);                 // how liquid it still is
  vec2 q = p + live * .05 * (vec2(noise(p * 2.6 + vec2(0, t * 1.1)), noise(p * 2.6 + vec2(9, -t * .9))) - .5);
  // The stream: a falling thread whose tail lets go of the top of the frame.
  float tip = mix(1.4, 0., pow(sat((t - .5) / .75), 1.7)), tail = mix(1.5, -.02, pow(sat((t - 2.5) / .8), 1.6));
  float wob = .022 * sin(p.y * 5. + t * 5.) + .012 * sin(p.y * 13. - t * 9.);
  float w = .046 + .016 * sin(p.y * 5. + t * 7.) + .010 * sin(p.y * 11. + t * 10.) + .026 * exp(-abs(p.y - tip) * 8.);
  w *= uSpan / 2.5 * .5 + .5;
  w *= sat((tail + .1 - p.y) * 4.);
  vec2 s = vec2(p.x - wob * sat(p.y * 3.), max(max(tip - p.y, p.y - tail), 0.));
  float stream = length(s) - w;
  if (t < .5 || t > 3.4) stream = 9.;
  // The pool: spreads from where the thread lands, with waves running outward.
  float grow = ease(1.15, 3.5, t), half_ = uSpan * .50 * grow;
  float thick = uSpan * (.012 + .066 * sin(3.1416 * sat(grow * .82 + .06)));
  float wave = thick * (.42 * sin(p.x * 9. / uSpan * 1.7 - t * 5.2) + .5 * (noise(vec2(p.x * 6. / uSpan, t * 1.6)) - .5)) * live;
  vec2 e = vec2(max(abs(q.x) - half_, 0.), q.y - wave);
  float pool = length(e) - thick * (1. - .35 * pow(sat(abs(q.x) / (half_ + .001)), 4.));
  if (t < 1.15) pool = 9.;
  // The letters take the gold, from the middle outward.
  // They climb out of the pool, up and down from its centre line, as the pool drains into them.
  float late = 1.1 * abs(p.x) / uSpan, k = ease(2.7 + late, 4.7 + late, t), drain = ease(3.3 + late, 4.9 + late, t);
  float letters = name(q) - uSpan * (.0022 + .010 * (1. - k) * (.6 + .8 * noise(p * 12. / uSpan + t)));
  float front = abs(p.y) - uSpan * (.19 * k - .02) - .035 * uSpan * (noise(vec2(p.x * 22. / uSpan, t * 2.)) - .5) * (1. - k);
  float rise = k >= 1. ? letters : max(letters, front) + .5 * uSpan * (1. - smoothstep(0., .12, k));
  pool += thick * 1.25 * drain;
  float d = drain >= 1. ? rise : smin(rise, pool, .022 * uSpan * (1. - drain) + .0001);
  d = smin(d, stream, .10);
  // Beads thrown up by the landing. They fall back into the pool.
  for (int i = 0; i < 9; i++) {
    float f = float(i), t0 = 1.18 + .15 * f, a = t - t0; if (a < 0. || a > 1.3) continue;
    float vx = (hash(vec2(f, 1.)) - .5) * 1.5, vy = .75 + .55 * hash(vec2(f, 2.));
    vec2 c = vec2(vx * a, vy * a - 1.25 * a * a);
    d = smin(d, length((p - c) * vec2(1., .92)) - (.018 + .022 * hash(vec2(f, 3.))) * sat(a * 6.), .055);
  }
  return d;
}

// The studio the gold reflects: a dark room, one long warm softbox, a thin cool strip.
vec3 room(vec3 r) {
  float t = uT; vec3 c = mix(vec3(.030, .014, .006), vec3(.16, .075, .025), sat(r.y * .5 + .5));
  float sweep = mix(-1.9, 1.9, ease(5.2, 7.0, t));
  c += vec3(2.7, 2.0, 1.25) * smoothstep(.17, .0, abs(r.y - .62 - .16 * r.x)) * smoothstep(1.15, .3, abs(r.x + .25));
  c += vec3(1.5, .9, .42) * smoothstep(.13, .0, abs(r.x + .72 + .2 * r.y)) * smoothstep(.95, .2, abs(r.y));
  c += vec3(.36, .48, .72) * smoothstep(.10, .0, abs(r.x - .80)) * smoothstep(.9, .1, abs(r.y + .1));
  c += vec3(.95, .42, .12) * smoothstep(.55, .0, abs(r.y + .55)) * .45;
  c += vec3(3.2, 2.5, 1.6) * smoothstep(.34, .0, abs(r.x + r.y * .35 - sweep));
  return c;
}

void main() {
  vec2 p = (gl_FragCoord.xy * 2. - uSize) / uSize.y; float t = uT, px = 2. / uSize.y;
  p *= mix(1.10, .985, ease(0., 7.6, t));                       // the camera leans in, always
  p.y += .015 * sin(t * .5);

  // Smoke, lit from the upper left and from the gold itself.
  vec2 s = p * 1.15 + vec2(t * .05, -t * .13); vec2 w1 = vec2(fbm(s + vec2(1.7, 9.2) + t * .07), fbm(s + vec2(8.3, 2.8) - t * .05));
  vec2 w2 = vec2(fbm(s * 1.4 + 3.2 * w1 + vec2(0., -t * .10)), fbm(s * 1.4 + 3.2 * w1 + vec2(5.2, 1.3)));
  float f = fbm(s * 1.2 + 2.6 * w2), wisp = pow(sat(f * 2.5 - .98), 1.8);
  float open = ease(0., 2.4, t), part = mix(1., .34, ease(3.4, 6.0, t));
  float key = exp(-1.15 * length((p - vec2(-.75, .72)) * vec2(.75, 1.)));
  float glow = exp(-2.4 * abs(p.y) / (.5 + uSpan * .16)) * exp(-pow(abs(p.x) / (uSpan * .62), 2.)) * ease(1.1, 2.6, t);
  vec3 col = vec3(.011, .007, .005) + vec3(.020, .010, .006) * open * (1. - .5 * length(p) / 1.8);
  col += wisp * open * part * (vec3(1., .66, .38) * key * 1.5 + vec3(1., .50, .14) * glow * .42 + vec3(.036, .030, .036));

  // The gold.
  float e = px * 1.6, d = gold(p); 
  col += vec3(1., .55, .16) * .11 * exp(-max(d, 0.) * 13.) * ease(.5, 1.4, t);
  if (d < px * 1.5) {
    float dx = gold(p + vec2(e, 0)) - gold(p - vec2(e, 0)), dy = gold(p + vec2(0, e)) - gold(p - vec2(0, e));
    vec2 g = vec2(dx, dy) / (2. * e); float still = ease(4.4, 6.0, t);
    float R = mix(.12, .021 * uSpan, still), x = sat(-d / R), slope = (1. - x) / sqrt(max(1. - (1. - x) * (1. - x), .02));
    vec3 n = normalize(vec3(g * min(slope, 5.), 1.));
    vec2 rip = vec2(noise(p * 7. + vec2(t * 1.7, 0)) - noise(p * 7. + vec2(.45, -t * 1.5)), noise(p * 7. + vec2(4., t * 1.6)) - noise(p * 7. + vec2(4.3, .4 + t * 1.6)));
    n = normalize(n + vec3(rip * mix(.80, .07, still), 0.));
    vec3 v = normalize(vec3(p * .33, -1.6)), r = reflect(v, n);
    float fr = pow(1. - sat(-dot(v, n)), 5.); vec3 f0 = vec3(1., .72, .31);
    vec3 m = room(r) * mix(f0, vec3(1., .96, .88), fr);
    m += f0 * .055 + f0 * .10 * sat(n.y * .6 + .4);
    col = mix(col, m, smoothstep(px, -px, d));
  }

  // A thin veil drifts in front, so the gold sits inside the smoke.
  float veil = pow(sat(fbm(p * 1.9 + 2.2 * w1 + vec2(-t * .22, -t * .08)) * 2.2 - 1.02), 1.6) * open * mix(1., .25, ease(4.4, 6., t));
  col = mix(col, vec3(.34, .22, .13) * (.35 + key * 1.6 + glow * .5), sat(veil * .8));

  // Lens: bloom is added when the frames are graded; here vignette, filmic curve and crawling grain.
  vec2 u = gl_FragCoord.xy / uSize - .5;
  col *= 1. - .62 * dot(u, u) * 1.5; col *= ease(0., .9, t);
  col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14);
  col = pow(sat(1.) * clamp(col, 0., 1.), vec3(1. / 2.2));
  col += (hash(gl_FragCoord.xy + fract(t) * 91.7) - .5) * .022;
  outColor = vec4(col, 1.);
}

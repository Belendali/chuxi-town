// "Inside the painting" pass: hand-drawn wobble, riso-style misregistration,
// a palette grade toward the poster's pinks/indigos, soft ink lines, paper fibre and blotches.
import * as THREE from 'three';

export const PaintShader = {
  uniforms: {
    tDiffuse: { value: null },
    res: { value: new THREE.Vector2(1, 1) },
    night: { value: 0 },
    amount: { value: 1 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec2 res; uniform float night; uniform float amount;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= .5; } return v; }
    vec3 ramp(float t, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e){
      t = clamp(t, 0., 1.) * 4.;
      if (t < 1.) return mix(a, b, t); if (t < 2.) return mix(b, c, t - 1.); if (t < 3.) return mix(c, d, t - 2.); return mix(d, e, t - 3.);
    }
    float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
    void main(){
      vec2 px = 1. / res;
      vec2 sp = vUv * res;                       // screen pixels, so paper texture is fixed to the screen
      vec2 w = vec2(fbm(sp / 160.), fbm(sp / 160. + 7.3)) - .5;
      vec2 uv = vUv + w * px * 3.2 * amount;     // hand-drawn wobble

      vec3 col;
      col.r = texture2D(tDiffuse, uv + px * vec2(.9, .35) * amount).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - px * vec2(.7, .55) * amount).b;

      // soft ink lines from colour edges
      vec3 tl = texture2D(tDiffuse, uv + px * vec2(-1., 1.)).rgb, tc = texture2D(tDiffuse, uv + px * vec2(0., 1.)).rgb, tr = texture2D(tDiffuse, uv + px * vec2(1., 1.)).rgb;
      vec3 ml = texture2D(tDiffuse, uv + px * vec2(-1., 0.)).rgb, mr = texture2D(tDiffuse, uv + px * vec2(1., 0.)).rgb;
      vec3 bl = texture2D(tDiffuse, uv + px * vec2(-1., -1.)).rgb, bc = texture2D(tDiffuse, uv + px * vec2(0., -1.)).rgb, br = texture2D(tDiffuse, uv + px * vec2(1., -1.)).rgb;
      vec3 gx = -tl - 2. * ml - bl + tr + 2. * mr + br;
      vec3 gy = -tl - 2. * tc - tr + bl + 2. * bc + br;
      float edge = length(vec2(length(gx), length(gy)));
      edge = smoothstep(.18, .65, edge) * (.55 + .45 * noise(sp / 3.));

      float l = lum(col);
      vec3 day = ramp(l, vec3(.23, .2, .43), vec3(.52, .35, .58), vec3(.89, .55, .66), vec3(.97, .79, .64), vec3(.99, .96, .9));
      vec3 nit = ramp(l, vec3(.05, .06, .2), vec3(.17, .17, .42), vec3(.42, .33, .66), vec3(.95, .55, .45), vec3(1., .9, .72));
      vec3 graded = mix(day, nit, night);
      vec3 sat = mix(vec3(l), col, 1.38);
      vec3 outc = mix(sat, graded, .18 * amount);
      // lift shadows toward violet like a print
      outc += vec3(.035, .0, .07) * (1. - smoothstep(.0, .45, l)) * amount;

      vec3 ink = mix(vec3(.36, .15, .2), vec3(.98, .55, .62), night * .6);
      outc = mix(outc, ink, edge * .62 * amount);

      // paper: fibre, blotches, granulation in the darks
      float fibre = fbm(sp / 1.8) ;
      float blot = fbm(sp / 380. + 3.1);
      outc *= mix(1., (.93 + .07 * fibre) * (.955 + .07 * blot), amount);
      outc -= (fbm(sp / 1.1) - .5) * .07 * (1. - l) * amount;
      // vignette toward warm paper
      float v = length((vUv - .5) * vec2(1.1, 1.));
      outc = mix(outc, outc * vec3(.86, .8, .82), smoothstep(.45, .85, v) * amount);
      gl_FragColor = vec4(outc, 1.);
    }`,
};

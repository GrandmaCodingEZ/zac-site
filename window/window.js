/* Stained glass swarm: full-screen rose window.
   A swarm builds the window pane by pane. Clicking a section shatters it and opens
   that section of the site; closing it sends the swarm back to reglaze the hole.
   Glass, lead and light are drawn by a WebGL shader; moving pieces on a 2D overlay. */
(() => {
'use strict';
const TAU = Math.PI * 2;
const $ = s => document.querySelector(s);
const BASE = ((document.currentScript && document.currentScript.src) || '').replace(/[^/]*$/, '');
const VQ = (((document.currentScript && document.currentScript.src) || '').match(/\?.*$/) || [''])[0];   // the pictures carry the script's own version, so a new ground never meets an old script   // the plate images sit beside this script, wherever the page is
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHONE = Math.min(screen.width, screen.height) < 600;

/* ---------- content ---------- */
const SITE = 'https://zacharyspencer.dev';
const LIVE = !!document.getElementById('plain');   // on the real site the page also carries the plain version and the legal links
const SECTIONS = [
  { label: 'About', html: `<h2>About</h2>
    <p>I'm Zac. I study accountancy at the University of South Florida and run Zenith Co., an agency for Florida tree companies, from Tampa.</p>
    <p>I started by building websites for tree crews. The website was rarely what lost the job. A homeowner called while the crew was up a tree, nobody called back for hours, and the work went to whoever answered first. I've worked on that problem since.</p>
    <p>I also build my own tools. I made a power dialer because I didn't want to pay for a worse version of it.</p>
    <p><a href="${SITE}/about/">The longer version</a></p>` },
  { label: 'Zenith Co.', html: `<h2>Zenith Co.</h2>
    <p>Paid ads for established Florida tree companies. That is the only trade we work with.</p>
    <p>A homeowner taps an ad and fills out a short form. They get a text right away, and the lead goes to the owner, who calls and sets a time.</p>
    <p>We bill a flat fee for each estimate where the homeowner was there to walk the job. There is a one-time setup fee and no monthly retainer. While a company's ads are running, we won't run ads for another one whose service area overlaps.</p>
    <p><a href="https://zenithcomarketing.com">zenithcomarketing.com</a></p>` },
  { label: 'Work', html: `<h2>Work</h2>
    <p>Software I built for myself, and websites I built for clients.</p>
    <ul><li><a href="${SITE}/work/power-dialer/"><strong>Power dialer</strong><span>Works through a lead list one call at a time, hangs up on voicemails, and connects me when a person says hello. How it works, and what went wrong on the way.</span></a></li>
    <li><strong>Command Center</strong><span>The app I run Zenith Co.'s sales from: leads, replies, booked calls and the pipeline, on my phone.</span></li>
    <li><strong>This window</strong><span>309 panes of glass, drawn in WebGL over a desert rendered in Blender. Break it and it rebuilds itself.</span></li>
    <li><a href="${SITE}/work/claude-code-card/"><strong>My Discord caveman</strong><span>Shows when I'm working in Claude Code, and acts out what it's doing.</span></a></li>
    <li><a href="https://atreesurgeons.net" rel="noopener"><strong>A Tree Surgeons Enterprise</strong><span>Tampa. My first client: a website, and a text back for every missed call.</span></a></li>
    <li><a href="https://kingstreecare.com" rel="noopener"><strong>King's Tree Service</strong><span>Palm Bay. A website built around a photo estimate form.</span></a></li>
    <li><a href="https://andyspgm.com" rel="noopener"><strong>Andy's PGM</strong><span>Sarasota. The first website for a company that opened in 1988.</span></a></li></ul>` },
  { label: 'Writing', html: `<h2>Writing</h2>
    <ul><li><a href="${SITE}/writing/why-i-bill-per-shown-estimate/"><strong>Why I bill tree companies per shown estimate</strong><span>What a retainer, a lead site and a per-estimate fee each get paid for, and where my model has limits.</span></a></li>
    <li><a href="${SITE}/writing/first-website-for-a-1988-tree-company/"><strong>What a tree company open since 1988 needed from its first website</strong><span>A page per service, the phone number first, and not one stock photo.</span></a></li>
    <li><a href="${SITE}/writing/photo-estimate-forms/"><strong>Why I put a photo estimate form on tree service websites</strong><span>How one picture of the tree can save an owner-operator a drive.</span></a></li></ul>
    <p><a href="${SITE}/writing/">All writing</a></p>` },
  { label: 'Contact', html: `<h2>Contact</h2>
    <p>A message on LinkedIn is the quickest way to reach me. ${LIVE ? 'Email works too, and both come' : 'It comes'} straight to me.</p>
    <p><a href="https://www.linkedin.com/in/zachary-spencer-usf/">linkedin.com/in/zachary-spencer-usf</a>${LIVE ? `<br><a href="mailto:zacharyspenceremail@gmail.com">zacharyspenceremail@gmail.com</a>` : ''}<br>Tampa, FL</p>
    <p>Own a tree company? <a href="https://zenithcomarketing.com">Book a call through Zenith&nbsp;Co.</a></p>${LIVE ? `
    <p class="fine"><a href="/privacy.html">Privacy Policy</a> · <a href="/terms.html">Terms of Service</a></p>` : ''}` },
];

/* ---------- colour ---------- */
const HUES = {
  ruby: [350, 72, 44], sapphire: [220, 72, 46], emerald: [156, 58, 36], amber: [36, 88, 52],
  amethyst: [274, 48, 50], teal: [186, 62, 38], rose: [332, 62, 56], cobalt: [236, 66, 48],
  moss: [96, 42, 40], flame: [16, 84, 52], ice: [200, 50, 66], gold: [46, 80, 56],
  plum: [300, 40, 40], sea: [168, 50, 44],
};
const PALETTES = [
  { name: 'Cathedral', petals: ['ruby', 'sapphire', 'emerald', 'amber', 'amethyst'], outer: 'cobalt', band: 'gold' },
  { name: 'Dusk', petals: ['flame', 'rose', 'plum', 'amber', 'amethyst'], outer: 'plum', band: 'gold' },
  { name: 'Tidewater', petals: ['teal', 'sea', 'sapphire', 'ice', 'cobalt'], outer: 'teal', band: 'ice' },
  { name: 'Grove', petals: ['emerald', 'moss', 'gold', 'sea', 'amber'], outer: 'emerald', band: 'gold' },
  { name: 'Ember', petals: ['ruby', 'flame', 'amber', 'rose', 'gold'], outer: 'ruby', band: 'amber' },
  { name: 'Frost', petals: ['ice', 'cobalt', 'amethyst', 'sea', 'sapphire'], outer: 'cobalt', band: 'ice' },
];
const hsl = (h, s, l) => `hsl(${h.toFixed(1)} ${clamp(s, 0, 100).toFixed(1)}% ${clamp(l, 8, 92).toFixed(1)}%)`;
function shardColor(rng, hue, accent, dl) {
  let [h, s, l] = HUES[hue];
  const u = rng();
  if (u < 0.10) { [h, s, l] = HUES[accent]; l += 8; }
  else if (u < 0.16) { s *= 0.35; l = 78; }
  return hsl(h + (rng() - 0.5) * 16, s + (rng() - 0.5) * 10, l + (rng() - 0.5) * 18 + (dl || 0));
}
function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---------- sound (synthesized, no files) ---------- */
const Snd = (() => {
  let ac = null, master, dry, wet, noiseBuf, on = true, unlocked = false, lastTick = 0;
  const SCALE = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760, 1975.53];
  const BELL = [[1, 1], [2, 0.5], [3.01, 0.22], [4.2, 0.12], [5.43, 0.06]];
  function impulse(sec, decay) {
    const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      master = ac.createGain(); master.gain.value = on ? 0.85 : 0;
      dry = ac.createGain(); wet = ac.createGain(); wet.gain.value = 0.34;
      const conv = ac.createConvolver(); conv.buffer = impulse(3.2, 2.6);
      dry.connect(comp); wet.connect(conv); conv.connect(comp); comp.connect(master); master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; return false; }
    return true;
  }
  function unlock() {            // call only from a click handler
    if (!init()) return;
    unlocked = true;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  const ok = () => ac && on && unlocked;
  function bus(pan) {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (p.pan) p.pan.value = clamp(pan || 0, -1, 1);
    p.connect(dry); p.connect(wet); return p;
  }
  function tone(f, t0, dur, gain, pan, partials, glideTo) {
    const out = bus(pan);
    for (const [m, a] of partials || [[1, 1]]) {
      const o = ac.createOscillator(), g = ac.createGain(), d = dur * (m > 1 ? 0.6 : 1);
      o.frequency.setValueAtTime(f * m, t0);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo * m, t0 + d);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * a), t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + 0.05);
    }
  }
  function noise(t0, dur, gain, pan, type, freq, q, attack) {
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + (attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(bus(pan)); src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
  }
  return {
    unlock,
    get on() { return on; },
    setOn(v) { on = v; if (ac) master.gain.setTargetAtTime(v ? 0.85 : 0, ac.currentTime, 0.03); },
    tick(pan, pitch) {
      if (!ok()) return; const t = ac.currentTime; if (t - lastTick < 0.034) return; lastTick = t;
      const f = SCALE[clamp(pitch | 0, 0, SCALE.length - 1)];
      tone(f, t, 0.38, 0.05, pan, [[1, 1], [2.76, 0.35], [5.4, 0.12]]);
      noise(t, 0.03, 0.03, pan, 'highpass', 5200);
    },
    hover() { if (ok()) tone(1320, ac.currentTime, 0.14, 0.012, 0); },
    ui() { if (ok()) tone(880, ac.currentTime, 0.1, 0.03, 0, [[1, 1], [2.76, 0.3]]); },
    hiss(pan) { if (ok()) noise(ac.currentTime, 0.75, 0.035, pan, 'bandpass', 6200, 0.9, 0.2); },
    bell(f, gain, pan) { if (ok()) tone(f, ac.currentTime, 3.4, gain || 0.14, pan || 0, BELL); },
    open(f) {
      if (!ok()) return; const t = ac.currentTime;
      tone(f * 2, t, 1.6, 0.09, 0.25, BELL); tone(f * 3, t + 0.09, 1.4, 0.05, 0.35, BELL);
      noise(t, 0.5, 0.03, 0.3, 'lowpass', 900, 0.5, 0.18);
    },
    finale() {
      if (!ok()) return; const t = ac.currentTime;
      [73.42, 110, 146.83, 369.99, 440, 659.25, 880].forEach((f, i) =>
        tone(f, t + i * 0.07, 5.5, i < 3 ? 0.16 : 0.09, (i - 3) / 5, BELL));
      noise(t, 2.4, 0.02, 0, 'highpass', 7000, 0.5, 0.9);
    },
    shatter(pan, big) {
      if (!ok()) return; const t = ac.currentTime;
      noise(t, big ? 0.8 : 0.45, big ? 0.4 : 0.3, pan, 'highpass', 2200);
      tone(110, t, 0.2, 0.3, pan, null, 45);
      const n = big ? 34 : 14;
      for (let i = 0; i < n; i++)
        tone(1900 + Math.random() * 4200, t + Math.random() * (big ? 0.9 : 0.45), 0.14 + Math.random() * 0.3,
          0.025 + Math.random() * 0.04, pan + (Math.random() - 0.5) * 0.9, [[1, 1], [2.76, 0.4]]);
    },
  };
})();
const PETAL_NOTES = [220, 293.66, 369.99, 440, 659.25];
const OUTER_NOTES = [493.88, 587.33, 739.99, 880, 987.77];

/* ---------- geometry (unit circle, radius 1) ---------- */
const RM = 0.27, R0 = 0.315, R1 = 0.68, R2 = 0.78, R3 = 1.0;
const A0 = -Math.PI / 2 - Math.PI / 5;       // first petal is centred at the top
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
function arcPts(r, a, b) {                   // interior points of an arc, exclusive of the ends
  const n = Math.ceil(Math.abs(b - a) / 0.1), out = [];
  for (let i = 1; i < n; i++) out.push(polar(r, a + (b - a) * i / n));
  return out;
}
function sectorCell(ra, rb, a0, a1) {
  return [polar(ra, a0), ...arcPts(ra, a0, a1), polar(ra, a1), polar(rb, a1), ...arcPts(rb, a1, a0), polar(rb, a0)];
}
function genBrick(rng, r0, r1, a0, a1, rows, cols, offset) {
  const radii = [r0], cells = [];
  for (let i = 1; i < rows; i++) radii.push(r0 + (r1 - r0) * (Math.pow(i / rows, 0.9) + (rng() - 0.5) * 0.2 / rows));
  radii.push(r1);
  for (let i = 0; i < rows; i++) {
    const n = Math.max(2, Math.round(cols * (rows > 1 ? 0.75 + 0.5 * i / (rows - 1) : 1)));
    const cuts = [a0], off = offset && i % 2 ? 0.5 : 0;
    for (let j = 1; j <= n; j++) {
      const u = (j - off + (rng() - 0.5) * 0.4) / n;
      if (u > 0.06 && u < 0.94) cuts.push(a0 + (a1 - a0) * u);
    }
    cuts.push(a1);
    for (let k = 0; k < cuts.length - 1; k++) cells.push(sectorCell(radii[i], radii[i + 1], cuts[k], cuts[k + 1]));
  }
  return cells;
}
function genMosaic(rng, r0, r1, a0, a1, nr, na, split, jit) {
  const V = [];
  for (let i = 0; i <= nr; i++) { V.push([]);
    for (let j = 0; j <= na; j++) {
      let r = r0 + (r1 - r0) * Math.pow(i / nr, 0.9), a = a0 + (a1 - a0) * j / na;
      if (i > 0 && i < nr) r += (rng() - 0.5) * jit * (r1 - r0) / nr;
      if (j > 0 && j < na) a += (rng() - 0.5) * jit * (a1 - a0) / na;
      V[i].push([r, a]);
    } }
  const P = v => polar(v[0], v[1]), cells = [];
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) {
    const a = V[i][j], b = V[i][j + 1], c = V[i + 1][j + 1], d = V[i + 1][j];
    const A = P(a), B = P(b), C = P(c), D = P(d);
    const ab = i === 0 ? arcPts(r0, a[1], b[1]) : [], cd = i + 1 === nr ? arcPts(r1, c[1], d[1]) : [];
    if (rng() < split) {
      if (rng() < 0.5) { cells.push([A, ...ab, B, C]); cells.push([A, C, ...cd, D]); }
      else { cells.push([A, ...ab, B, D]); cells.push([B, C, ...cd, D]); }
    } else cells.push([A, ...ab, B, C, ...cd, D]);
  }
  return cells;
}
const STYLES = {
  mosaic: (rng, g) => genMosaic(rng, g.r0, g.r1, g.a0, g.a1, 4, 5, 0.3, 0.55),
  fan: (rng, g) => genMosaic(rng, g.r0, g.r1, g.a0, g.a1, 2, 8, 0, 0.3),
  brick: (rng, g) => genBrick(rng, g.r0, g.r1, g.a0, g.a1, 4, 4, true),
  facet: (rng, g) => genMosaic(rng, g.r0, g.r1, g.a0, g.a1, 3, 4, 0.9, 0.7),
};

/* The angel in the centre medallion: leaded panes and painted detail, in units of the medallion radius. Written by angel/angel.py. */
const ANGEL = { panes: [
  ['skin', 0.0, -0.4, [0.147,-0.429,0.125,-0.483,0.083,-0.525,0.029,-0.547,-0.029,-0.547,-0.083,-0.525,-0.125,-0.483,-0.147,-0.429,-0.147,-0.371,-0.125,-0.317,-0.083,-0.275,-0.029,-0.253,0.029,-0.253,0.083,-0.275,0.125,-0.317,0.147,-0.371]],
  ['skin', 0.0, -0.04, [0,0.11,0.09,-0.04,0,-0.19,-0.09,-0.04]],
  ['bodice', 0.166, 0.04, [0.104,-0.292,0.057,-0.261,0,-0.25,0,-0.19,0.09,-0.04,0,0.11,0,0.16,0.26,0.16,0.29,-0.04,0.23,-0.22]],
  ['bodice', -0.166, 0.04, [0,0.16,0,0.11,-0.09,-0.04,0,-0.19,0,-0.25,-0.057,-0.261,-0.104,-0.292,-0.23,-0.22,-0.29,-0.04,-0.26,0.16]],
  ['skirtc', 0.007, 0.866, [0.09,0.16,-0.09,0.16,-0.148,0.993,0,1.004,0.148,0.993]],
  ['skirt', 0.281, 0.804, [0.09,0.16,0.148,0.993,0.323,0.951,0.459,0.893,0.26,0.16]],
  ['skirt', -0.281, 0.804, [-0.26,0.16,-0.459,0.893,-0.323,0.951,-0.148,0.993,-0.09,0.16]],
  ['halo', -0.011, -0.633, [0.119,-0.696,0.03,-0.719,-0.03,-0.719,-0.119,-0.696,-0.178,-0.664,-0.081,-0.526,-0.044,-0.544,0,-0.55,0.044,-0.544,0.081,-0.526,0.178,-0.664]],
  ['halo', 0.198, -0.518, [0.297,-0.5,0.258,-0.582,0.219,-0.629,0.178,-0.664,0.081,-0.526,0.125,-0.483,0.139,-0.457,0.149,-0.415,0.149,-0.385,0.139,-0.343,0.104,-0.292,0.23,-0.22,0.234,-0.207,0.273,-0.264,0.304,-0.35,0.309,-0.44]],
  ['halo', -0.198, -0.518, [-0.309,-0.38,-0.286,-0.291,-0.234,-0.207,-0.23,-0.22,-0.104,-0.292,-0.139,-0.343,-0.149,-0.385,-0.149,-0.415,-0.139,-0.457,-0.125,-0.483,-0.081,-0.526,-0.178,-0.664,-0.24,-0.607,-0.286,-0.529,-0.309,-0.44]],
  ['covert', 0.591, -0.491, [0.555,-0.381,0.634,-0.386,0.675,-0.381,0.756,-0.355,0.837,-0.31,0.81,-0.4,0.715,-0.516,0.668,-0.559,0.579,-0.616,0.536,-0.631,0.494,-0.635,0.453,-0.63,0.515,-0.37]],
  ['covert', -0.591, -0.491, [-0.536,-0.631,-0.579,-0.616,-0.623,-0.593,-0.715,-0.516,-0.81,-0.4,-0.837,-0.31,-0.756,-0.355,-0.675,-0.381,-0.594,-0.386,-0.515,-0.37,-0.453,-0.63,-0.494,-0.635]],
  ['covert', 0.403, -0.427, [0.279,-0.204,0.396,-0.31,0.436,-0.335,0.515,-0.37,0.453,-0.63,0.412,-0.615,0.373,-0.591,0.335,-0.556,0.294,-0.507,0.309,-0.44,0.309,-0.38,0.286,-0.291,0.234,-0.207,0.248,-0.167]],
  ['covert', -0.403, -0.427, [-0.294,-0.507,-0.373,-0.591,-0.412,-0.615,-0.453,-0.63,-0.515,-0.37,-0.436,-0.335,-0.396,-0.31,-0.318,-0.244,-0.248,-0.167,-0.234,-0.207,-0.286,-0.291,-0.309,-0.38,-0.309,-0.44]],
  ['wing', 0.344, 0.092, [0.275,0.121,0.367,0.227,0.382,0.237,0.403,0.227,0.417,0.19,0.424,0.127,0.326,-0.251,0.248,-0.167,0.29,-0.04,0.269,0.102]],
  ['wing', -0.344, 0.092, [-0.248,-0.168,-0.326,-0.251,-0.424,0.127,-0.411,0.212,-0.393,0.236,-0.382,0.237,-0.35,0.211,-0.275,0.121,-0.269,0.102,-0.29,-0.04]],
  ['wingb', 0.419, -0.177, [0.446,0.163,0.517,0.258,0.53,0.265,0.54,0.258,0.553,0.217,0.56,0.103,0.452,-0.343,0.393,-0.307,0.326,-0.251,0.424,0.126,0.421,0.154]],
  ['wingb', -0.419, -0.177, [-0.326,-0.251,-0.452,-0.343,-0.56,0.103,-0.553,0.217,-0.54,0.258,-0.53,0.265,-0.501,0.243,-0.446,0.163,-0.421,0.154,-0.424,0.126]],
  ['wing', 0.567, -0.148, [0.56,0.103,0.634,0.22,0.66,0.235,0.668,0.222,0.678,0.171,0.682,0.048,0.579,-0.384,0.515,-0.37,0.452,-0.343]],
  ['wing', -0.567, -0.148, [-0.515,-0.37,-0.579,-0.384,-0.682,0.048,-0.678,0.171,-0.668,0.222,-0.66,0.235,-0.648,0.232,-0.618,0.2,-0.56,0.103,-0.452,-0.343]],
  ['wingb', 0.685, -0.205, [0.682,0.048,0.748,0.143,0.76,0.149,0.77,0.145,0.785,0.075,0.79,-0.038,0.707,-0.373,0.638,-0.385,0.579,-0.384]],
  ['wingb', -0.685, -0.205, [-0.638,-0.385,-0.707,-0.373,-0.79,-0.038,-0.782,0.105,-0.77,0.145,-0.76,0.149,-0.734,0.129,-0.682,0.048,-0.579,-0.384]],
  ['wing', 0.813, -0.187, [0.79,-0.038,0.82,-0.001,0.844,0.01,0.862,-0.003,0.884,-0.154,0.837,-0.31,0.762,-0.352,0.707,-0.373]],
  ['wing', -0.813, -0.187, [-0.762,-0.352,-0.837,-0.31,-0.884,-0.154,-0.867,-0.022,-0.862,-0.003,-0.844,0.01,-0.82,-0.001,-0.79,-0.038,-0.707,-0.373]],
  ['sky', 0.396, -0.761, [0.769,-0.645,0.662,-0.755,0.558,-0.835,0.444,-0.9,0.31,-0.955,0.208,-0.64,0.258,-0.582,0.294,-0.507,0.335,-0.556,0.373,-0.591,0.412,-0.615,0.453,-0.63,0.494,-0.635,0.536,-0.631,0.579,-0.616,0.667,-0.56]],
  ['sky', 0.759, -0.561, [0.988,-0.174,0.951,-0.323,0.9,-0.444,0.835,-0.558,0.769,-0.645,0.667,-0.56,0.715,-0.516,0.81,-0.4,0.883,-0.156]],
  ['sky', 0.875, 0.182, [0.943,0.343,0.985,0.196,1.002,0.066,1.002,-0.066,0.988,-0.174,0.883,-0.156,0.872,-0.046,0.862,-0.003,0.854,0.007,0.844,0.01,0.82,-0.001,0.79,-0.038,0.785,0.075,0.77,0.145,0.76,0.149,0.734,0.129,0.682,0.048,0.678,0.171,0.668,0.222,0.66,0.235,0.648,0.232,0.618,0.2,0.56,0.103,0.555,0.202]],
  ['sky', 0.65, 0.451, [0.645,0.769,0.755,0.662,0.835,0.558,0.9,0.444,0.943,0.343,0.555,0.202,0.548,0.241,0.53,0.265,0.501,0.243,0.445,0.162,0.422,0.154,0.411,0.212,0.393,0.236,0.382,0.237,0.314,0.169,0.275,0.121,0.269,0.102,0.26,0.16,0.322,0.384]],
  ['sky', 0.514, 0.752, [0.502,0.869,0.645,0.769,0.322,0.384,0.459,0.893]],
  ['sky', -0.515, 0.754, [-0.645,0.769,-0.558,0.835,-0.459,0.893,-0.322,0.384]],
  ['sky', -0.65, 0.451, [-0.445,0.162,-0.501,0.243,-0.53,0.265,-0.548,0.241,-0.555,0.202,-0.943,0.343,-0.9,0.444,-0.835,0.558,-0.755,0.662,-0.645,0.769,-0.322,0.384,-0.26,0.16,-0.269,0.102,-0.275,0.121,-0.314,0.169,-0.382,0.237,-0.393,0.236,-0.411,0.212,-0.422,0.154]],
  ['sky', -0.875, 0.182, [-0.988,-0.174,-1.002,-0.066,-1.002,0.066,-0.985,0.196,-0.943,0.343,-0.555,0.202,-0.56,0.103,-0.618,0.2,-0.648,0.232,-0.66,0.235,-0.668,0.222,-0.678,0.171,-0.682,0.048,-0.734,0.129,-0.76,0.149,-0.77,0.145,-0.785,0.075,-0.79,-0.038,-0.82,-0.001,-0.844,0.01,-0.854,0.007,-0.862,-0.003,-0.872,-0.046,-0.883,-0.156]],
  ['sky', -0.759, -0.561, [-0.769,-0.645,-0.835,-0.558,-0.9,-0.444,-0.951,-0.323,-0.988,-0.174,-0.883,-0.156,-0.81,-0.4,-0.715,-0.516,-0.667,-0.56]],
  ['sky', -0.396, -0.761, [-0.31,-0.955,-0.444,-0.9,-0.558,-0.835,-0.662,-0.755,-0.769,-0.645,-0.667,-0.56,-0.579,-0.616,-0.536,-0.631,-0.494,-0.635,-0.453,-0.63,-0.412,-0.615,-0.373,-0.591,-0.335,-0.556,-0.294,-0.507,-0.258,-0.582,-0.208,-0.64]],
  ['sky', -0.107, -0.851, [0.31,-0.955,0.131,-0.995,0,-1.004,-0.131,-0.995,-0.31,-0.955,-0.208,-0.64,-0.172,-0.668,-0.119,-0.696,-0.06,-0.714,0,-0.72,0.06,-0.714,0.119,-0.696,0.172,-0.668,0.208,-0.64]],
], paint: [
  [0.016, 235, 0, [0.31,-0.022,0.365,0.176]],
  [0.016, 235, 0, [0.395,-0.28,0.51,0.184]],
  [0.016, 235, 0, [0.521,-0.345,0.639,0.148]],
  [0.016, 235, 0, [0.648,-0.361,0.752,0.07]],
  [0.016, 235, 0, [0.78,-0.317,0.847,-0.058]],
  [0.012, 200, 0, [0.329,-0.397,0.353,-0.422,0.379,-0.444,0.404,-0.463,0.431,-0.479,0.457,-0.491,0.484,-0.5,0.511,-0.506,0.538,-0.509,0.565,-0.508,0.593,-0.504,0.621,-0.497,0.649,-0.487,0.677,-0.473,0.706,-0.456,0.735,-0.436,0.764,-0.412,0.794,-0.385]],
  [0.011, 170, 0, [0.311,-0.308,0.321,-0.269]],
  [0.011, 170, 0, [0.334,-0.523,0.383,-0.325]],
  [0.011, 170, 0, [0.394,-0.58,0.447,-0.362]],
  [0.011, 170, 0, [0.457,-0.61,0.51,-0.39]],
  [0.011, 170, 0, [0.524,-0.612,0.574,-0.402]],
  [0.011, 170, 0, [0.595,-0.582,0.638,-0.405]],
  [0.011, 170, 0, [0.668,-0.532,0.702,-0.393]],
  [0.011, 170, 0, [0.746,-0.446,0.765,-0.373]],
  [0.016, 235, 0, [-0.31,-0.022,-0.365,0.176]],
  [0.016, 235, 0, [-0.396,-0.275,-0.51,0.184]],
  [0.016, 235, 0, [-0.521,-0.345,-0.639,0.148]],
  [0.016, 235, 0, [-0.648,-0.361,-0.752,0.07]],
  [0.016, 235, 0, [-0.78,-0.317,-0.849,-0.053]],
  [0.012, 200, 0, [-0.329,-0.397,-0.353,-0.422,-0.379,-0.444,-0.404,-0.463,-0.431,-0.479,-0.457,-0.491,-0.484,-0.5,-0.511,-0.506,-0.538,-0.509,-0.565,-0.508,-0.593,-0.504,-0.621,-0.497,-0.649,-0.487,-0.677,-0.473,-0.706,-0.456,-0.735,-0.436,-0.764,-0.412,-0.794,-0.385]],
  [0.011, 170, 0, [-0.311,-0.308,-0.321,-0.272]],
  [0.011, 170, 0, [-0.335,-0.52,-0.383,-0.325]],
  [0.011, 170, 0, [-0.394,-0.58,-0.447,-0.362]],
  [0.011, 170, 0, [-0.457,-0.61,-0.51,-0.39]],
  [0.011, 170, 0, [-0.524,-0.612,-0.574,-0.402]],
  [0.011, 170, 0, [-0.594,-0.585,-0.638,-0.403]],
  [0.011, 170, 0, [-0.669,-0.528,-0.702,-0.393]],
  [0.011, 170, 0, [-0.746,-0.446,-0.765,-0.373]],
  [0.013, 200, 0, [0.15,0.2,0.212,0.55,0.247,0.946]],
  [0.013, 200, 0, [0.21,0.2,0.302,0.55,0.359,0.911]],
  [0.013, 200, 0, [0.035,0.2,0.065,0.55,0.07,0.977]],
  [0.013, 200, 0, [-0.035,0.2,-0.065,0.55,-0.07,0.977]],
  [0.013, 200, 0, [-0.15,0.2,-0.212,0.55,-0.247,0.946]],
  [0.013, 200, 0, [-0.21,0.2,-0.302,0.55,-0.359,0.911]],
  [0.013, 200, 0, [0.21,-0.17,0.17,-0.08,0.094,-0.004]],
  [0.013, 200, 0, [0.255,-0.02,0.19,0.05,0.08,0.09]],
  [0.012, 200, 0, [0.048,-0.237,0.02,-0.2]],
  [0.013, 200, 0, [-0.21,-0.17,-0.17,-0.08,-0.094,-0.004]],
  [0.013, 200, 0, [-0.255,-0.02,-0.19,0.05,-0.08,0.09]],
  [0.012, 200, 0, [-0.048,-0.237,-0.02,-0.2]],
  [0.012, 170, 0, [-0.216,-0.251,-0.22,-0.256,-0.232,-0.276,-0.243,-0.297,-0.252,-0.318,-0.259,-0.341,-0.264,-0.363,-0.267,-0.387,-0.268,-0.41,-0.267,-0.433,-0.264,-0.457,-0.259,-0.479,-0.252,-0.502,-0.243,-0.523,-0.232,-0.544,-0.22,-0.564,-0.205,-0.582,-0.19,-0.6,-0.172,-0.615,-0.154,-0.63,-0.134,-0.642,-0.113,-0.653,-0.092,-0.662,-0.069,-0.669,-0.047,-0.674,-0.023,-0.677,0,-0.678,0.023,-0.677,0.047,-0.674,0.069,-0.669,0.092,-0.662,0.113,-0.653,0.134,-0.642,0.154,-0.63,0.172,-0.615,0.19,-0.6,0.205,-0.582,0.22,-0.564,0.232,-0.544,0.243,-0.523,0.252,-0.502,0.259,-0.479,0.264,-0.457,0.267,-0.433,0.268,-0.41,0.267,-0.387,0.264,-0.363,0.259,-0.341,0.252,-0.318,0.243,-0.297,0.232,-0.276,0.22,-0.256,0.216,-0.251]],
  [0, 150, 1, [0.143,-0.428,0.121,-0.481,0.081,-0.521,0.028,-0.543,-0.028,-0.543,-0.081,-0.521,-0.121,-0.481,-0.143,-0.428,-0.143,-0.372,-0.135,-0.344,-0.119,-0.315,-0.085,-0.315,-0.093,-0.338,-0.097,-0.372,-0.093,-0.406,-0.081,-0.438,-0.062,-0.463,-0.037,-0.481,-0.01,-0.489,0.019,-0.488,0.046,-0.476,0.062,-0.463,0.09,-0.417,0.097,-0.36,0.085,-0.315,0.119,-0.315,0.135,-0.344,0.143,-0.372]],
  [0.012, 235, 0, [0.071,-0.389,0.067,-0.382,0.061,-0.376,0.054,-0.372,0.046,-0.371,0.038,-0.372,0.031,-0.376,0.025,-0.382,0.021,-0.389]],
  [0.012, 235, 0, [-0.021,-0.389,-0.025,-0.382,-0.031,-0.376,-0.038,-0.372,-0.046,-0.371,-0.054,-0.372,-0.061,-0.376,-0.067,-0.382,-0.071,-0.389]],
  [0.01, 170, 0, [0,-0.385,0,-0.345]],
  [0.011, 235, 0, [0.025,-0.318,0.018,-0.311,0.009,-0.307,0,-0.305,-0.009,-0.307,-0.018,-0.311,-0.025,-0.318]],
  [0.011, 190, 0, [0,-0.13,0,0.06]],
] };
// Made by blender/pack.py: for each piece that changes, where each of its states goes in the ground plate [x, y, w, h] and where it was packed [ax, ay].
const STATES = {"w":2600,"h":2006,"aw":4096,"ah":2342,"items":{"door":{"1":[1748,714,438,378,2396,0]},"mosaic":{"1":[1892,1160,370,438,0,0]},"rock":{"1":[682,592,240,250,2974,1432],"2":[748,592,172,162,1482,1926],"3":[684,560,116,122,2208,2098],"4":[678,560,142,124,2064,2098],"5":[672,598,98,126,1756,2098],"6":[672,608,98,116,2326,2098],"7":[672,598,102,126,1856,2098],"8":[672,598,102,126,1960,2098],"9":[672,660,204,182,2876,1728],"10":[672,660,204,182,3082,1728],"11":[672,662,204,180,3288,1728],"12":[672,662,204,180,3494,1728],"13":[672,642,204,200,3216,1432],"14":[672,642,204,200,3422,1432],"15":[672,644,204,198,3628,1432],"16":[672,644,204,198,3834,1432],"17":[746,658,156,162,1656,1926],"18":[746,652,156,168,760,1926],"19":[746,658,156,162,1814,1926],"20":[746,658,156,162,1972,1926],"21":[746,658,156,162,2130,1926],"22":[746,652,156,168,918,1926],"23":[748,660,154,160,0,2098],"24":[748,658,154,162,2288,1926],"25":[726,658,176,170,0,1926],"26":[726,652,176,176,3700,1728],"27":[728,660,174,168,1076,1926],"28":[730,658,172,170,178,1926],"29":[700,658,202,170,352,1926],"30":[700,652,202,176,3878,1728],"31":[674,660,228,168,1252,1926],"32":[700,658,202,170,556,1926],"33":[756,636,168,156,156,2098],"34":[752,604,174,188,1484,1728],"35":[756,636,168,156,326,2098],"36":[756,604,170,188,1660,1728],"37":[756,636,168,156,496,2098],"38":[752,604,174,188,1832,1728],"39":[756,636,168,156,666,2098],"40":[756,604,170,188,2008,1728],"41":[756,636,168,156,836,2098],"42":[752,604,174,188,2180,1728],"43":[756,636,168,156,1006,2098],"44":[756,604,170,188,2356,1728],"45":[756,636,168,154,1176,2098],"46":[752,604,174,188,2528,1728],"47":[756,636,168,154,1346,2098],"48":[756,604,170,188,2704,1728],"49":[746,636,178,162,2444,1926],"50":[746,604,180,196,0,1728],"51":[748,636,176,162,2624,1926],"52":[746,604,180,194,938,1728],"53":[748,636,176,162,2802,1926],"54":[748,604,178,196,182,1728],"55":[748,636,176,162,2980,1926],"56":[748,604,178,194,1120,1728],"57":[746,636,178,162,3158,1926],"58":[742,604,184,196,362,1728],"59":[746,636,178,162,3338,1926],"60":[744,604,182,194,1300,1728],"61":[750,636,174,162,3518,1926],"62":[750,604,176,196,548,1728],"63":[752,636,172,162,3694,1926],"64":[716,604,210,196,726,1728]},"shard0":{"2":[1786,1128,134,112,2558,2098]},"shard1":{"2":[1846,1268,130,114,2426,2098]},"shard2":{"2":[1978,1076,126,132,1628,2098]},"shard3":{"1":[2184,1140,42,54,1248,2260],"2":[2148,1124,110,146,1516,2098]},"shard4":{"2":[1884,1504,142,106,3016,2098]},"slot0":{"1":[2060,1290,84,110,2694,2098]},"slot1":{"1":[1984,1366,112,86,3761,2098]},"slot2":{"1":[2040,1418,92,108,2780,2098]},"slot3":{"1":[2110,1404,100,98,3281,2098]},"slot4":{"1":[2110,1264,110,162,3868,1926]},"urn0":{"1":[352,1332,428,352,3542,0],"2":[362,1346,418,340,1938,440],"3":[364,1332,418,322,2318,792],"4":[364,1332,420,322,2738,792],"5":[340,1236,292,278,1418,1432],"6":[340,1236,414,412,372,0],"7":[340,1236,412,388,1982,0],"8":[340,1236,416,412,788,0],"9":[352,1400,392,286,362,1432],"10":[352,1400,392,286,756,1432],"11":[352,1336,392,350,0,440],"12":[352,1338,392,348,394,440],"13":[352,1352,392,334,2358,440],"14":[352,1352,392,334,2752,440],"15":[352,1340,392,346,788,440],"16":[352,1342,392,344,1182,440]},"urn1":{"1":[504,1236,358,310,3160,792],"2":[436,1124,266,282,1150,1432],"3":[436,1222,400,326,1916,792],"4":[436,1220,400,328,1514,792],"5":[512,1272,352,274,2228,1432],"6":[520,1214,344,332,0,792],"7":[474,1272,390,274,2582,1432],"8":[436,1214,428,332,346,792],"9":[512,1212,352,304,3520,792],"10":[516,1212,348,304,0,1126],"11":[472,1212,392,304,350,1126],"12":[474,1212,390,304,744,1126],"13":[514,1212,350,304,1136,1126],"14":[518,1212,346,304,1488,1126],"15":[470,1212,394,304,1836,1126],"16":[468,1212,396,304,2232,1126]},"urn2":{"1":[586,1098,360,342,1576,440],"2":[594,1142,354,294,3330,1126],"3":[594,1016,352,378,2836,0],"4":[596,1016,350,378,3190,0],"5":[536,1016,256,276,1712,1432],"6":[536,1016,386,390,1206,0],"7":[536,1016,256,276,1970,1432],"8":[536,1016,386,390,1594,0],"9":[578,1146,352,296,2630,1126],"10":[586,1146,344,296,2984,1126],"11":[564,1108,366,334,3146,440],"12":[564,1108,366,334,3514,440],"13":[582,1148,348,294,3686,1126],"14":[570,1148,360,294,0,1432],"15":[562,1112,368,330,776,792],"16":[564,1112,366,330,1146,792]}},"pieces":{"rock":[[760,600,62,70,350,2260],[716,608,52,64,588,2260],[688,638,72,62,716,2260],[710,672,66,72,282,2260],[756,668,70,62,790,2260],[766,644,78,60,1084,2260]],"urn0":[[394,1402,150,88,3497,2098],[404,1340,140,108,2874,2098],[360,1338,119,104,3160,2098],[358,1408,80,80,76,2260]],"urn1":[[510,1244,74,82,0,2260],[510,1306,76,62,862,2260],[546,1280,110,88,3649,2098],[542,1242,110,84,3943,2098]],"urn2":[[636,1150,112,92,3383,2098],[624,1106,122,76,158,2260],[592,1110,66,86,3875,2098],[594,1176,94,68,414,2260]],"shard0":[[1828,1156,76,68,510,2260]],"shard1":[[1874,1302,80,62,940,2260]],"shard2":[[2006,1118,82,56,1164,2260]],"shard3":[[2182,1145,60,61,1022,2260]],"shard4":[[1898,1532,72,64,642,2260]]}};

/* ---------- more geometry: field glass, clipping, fracture ---------- */
const RING_C = 1.1, RING_W = 0.16, RING_OUT = 1.17, RF = 1.045;   // the stone ring the rose lies in
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function clipHP(poly, nx, ny, d) {             // keep the part of a polygon where p·n >= d
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length];
    const da = A[0] * nx + A[1] * ny - d, db = B[0] * nx + B[1] * ny - d;
    if (da >= 0) out.push(A);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
  }
  return out;
}
function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length]; a += A[0] * B[1] - B[0] * A[1]; } return Math.abs(a) / 2; }
function centroidOf(p) { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; }
function fracture(pts, rad) {                  // break one pane into a few irregular pieces
  let pieces = [pts];
  const cuts = rad > 0.1 ? 4 : rad > 0.07 ? 3 : rad > 0.045 ? 2 : 1;
  for (let c = 0; c < cuts; c++) {
    let bi = 0, ba = 0; pieces.forEach((p, i) => { const a = polyArea(p); if (a > ba) { ba = a; bi = i; } });
    const big = pieces[bi], [cx, cy] = centroidOf(big), a = Math.random() * TAU, nx = Math.cos(a), ny = Math.sin(a);
    const d = (cx + (Math.random() - 0.5) * rad * 0.5) * nx + (cy + (Math.random() - 0.5) * rad * 0.5) * ny;
    const A = clipHP(big, nx, ny, d), B = clipHP(big, -nx, -ny, -d);
    if (A.length >= 3 && B.length >= 3) pieces.splice(bi, 1, A, B);
  }
  return pieces;
}

/* ---------- state ---------- */
const stage = $('#stage'), glc = $('#gl'), fxc = $('#fx'), fx = fxc.getContext('2d');
const paneC = document.createElement('canvas'), pctx = paneC.getContext('2d', { willReadFrequently: true });
const heatCv = document.createElement('canvas'), hctx = heatCv.getContext('2d'); let heatTex = null, heatLive = true;
const leadC = document.createElement('canvas'), lctx = leadC.getContext('2d', { willReadFrequently: true });      // kept in plain memory, so losing the graphics can't blank it
const L = { W: 0, H: 0, dpr: 1, gs: 1, cx: 0, cy: 0, R: 1, x0: 0, x1: 0, y0: 0, y1: 0, cw: 4 };
const S = { started: false, done: false, sel: -1, hover: null, flare: 0, shake: 0, day: 0, dayTarget: 0, setTotal: 0, total: 0,
  mx: 0, my: 0, tmx: 0, tmy: 0, camx: 0, camy: 0, gx: 0, gy: 0, mouseIn: false, activeAt: 0, openAcc: 0, fx: 0, fy: 0, lake: 0, openF: 1 };
const PAL = PALETTES[0];
/* The desert is wider and taller than an upright screen, and half of what can be touched in it lies past the edges. There the scene is
   dragged about with a finger. x and y are how far it has been moved, in pixels; the pictures of the glass stay where they are and the
   shader slides them. */
const look = { x: 0, y: 0, vx: 0, vy: 0, x0: 0, x1: 0, y0: 0, y1: 0, id: null, on: false, home: false, seen: false, nudge: 0, up: -1e9 };
const PL = { XW: 3.5, YH: 2.7, D: 4.4, Z0: -0.5, Z1: 0.9 };      // the rendered ground plate: how much ground it covers, how high its camera was, the heights its height map spans
const plate = { on: false, w: 0, tex: null, htex: null, hm: null, hw: 0, hh: 0 };
const HM = 1.3, CAMD = 3.4, ZMIN = -0.1, ZMAX = 0.64;      // the height map: its margin round the screen, how high the eye is, the lowest and highest ground
let groups = [], queue = [], bodies = [], sparks = [], setting = [], openPanes = [], dust = [];
let T = 0, last = 0, seed = 20261222, lastLog = 0, mipDirty = false, panelTimer = 0;

function makeGroups() {
  groups = [{ id: 0, kind: 'center', name: 'Angel', k: 0, a0: 0, a1: TAU, r0: 0, r1: R0 }];
  for (let k = 0; k < 5; k++) groups.push({ id: 1 + k, kind: 'petal', name: SECTIONS[k].label, k, a0: A0 + k * TAU / 5, a1: A0 + (k + 1) * TAU / 5, r0: R0, r1: R1 });
  for (let k = 0; k < 5; k++) groups.push({ id: 6 + k, kind: 'outer', name: 'Border ' + ['I', 'II', 'III', 'IV', 'V'][k], k, a0: A0 + k * TAU / 5, a1: A0 + (k + 1) * TAU / 5, r0: R1, r1: R3 });
  for (const g of groups) Object.assign(g, { panes: [], lit: 0, litTarget: 0, setCount: 0, state: 'empty', solderT: 0, reglazeAt: 0, hold: false });
}
function makePane(g, pts, hue, col, dl) {
  const [cx, cy] = centroidOf(pts); let rad = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) { rad = Math.max(rad, Math.hypot(p[0] - cx, p[1] - cy)); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const p = { g, pts, cx, cy, rad, bb: [x0, y0, x1, y1], hue, col, dl: dl || 0, fixed: false, state: 'empty', queued: false, t: 0, dead: false, pieces: null, placed: 0 };
  g.panes.push(p); return p;
}
const ANGEL_GLASS = { sky: ['cobalt', 228, 62, 42, 10, 8], wing: ['pearl', 44, 34, 88, 6, 4], wingb: ['ice', 204, 40, 85, 8, 4], covert: ['amber', 40, 72, 66, 6, 6], halo: ['gold', 48, 88, 62, 4, 5],
  skin: ['flesh', 26, 55, 80, 2, 2], bodice: ['ruby', 348, 62, 50, 6, 6], skirt: ['pearl', 46, 34, 89, 5, 3], skirtc: ['gold', 44, 60, 78, 4, 4] };   // name, hue, saturation, lightness, and how far each may wander
function fillRose(rng) {
  const c = groups[0];
  for (const [kind, ax, ay, f] of ANGEL.panes) {       // the angel in the middle: its own leaded panes, finer came than the rest
    const pts = []; for (let i = 0; i < f.length; i += 2) pts.push([f[i] * RM, f[i + 1] * RM]);
    const [nm, h, sa, l, dh, dl] = ANGEL_GLASS[kind], p = makePane(c, pts, nm, hsl(h + (rng() - 0.5) * dh, sa + (rng() - 0.5) * 6, l + (rng() - 0.5) * dl));
    p.fixed = p.thin = true; p.cx = ax * RM; p.cy = ay * RM; p.rad = 0; for (const q of pts) p.rad = Math.max(p.rad, Math.hypot(q[0] - p.cx, q[1] - p.cy));
  }
  for (const cell of genBrick(rng, RM, R0, -Math.PI / 2, 1.5 * Math.PI, 1, 18, false)) makePane(c, cell, PAL.band, shardColor(rng, PAL.band, PAL.band, 2), 2);
  for (let k = 0; k < 5; k++) {
    const g = groups[1 + k], hue = PAL.petals[k];
    for (const cell of genMosaic(rng, R0, R1, g.a0, g.a1, 4, 6, 0.3, 0.55)) makePane(g, cell, hue, shardColor(rng, hue, PAL.band));
    const o = groups[6 + k], da = o.a1 - o.a0;
    makePane(o, sectorCell(R1, R2, o.a0, o.a0 + da * 0.17), PAL.band, shardColor(rng, PAL.band, PAL.band, 4), 4);
    makePane(o, sectorCell(R1, R2, o.a0 + da * 0.17, o.a0 + da * 0.83), PAL.band, hsl(45 + rng() * 5, 62, 80)).fixed = true;   // carries the painted name
    makePane(o, sectorCell(R1, R2, o.a0 + da * 0.83, o.a1), PAL.band, shardColor(rng, PAL.band, PAL.band, 4), 4);
    for (const cell of genMosaic(rng, R2, R3, o.a0, o.a1, 2, 7, 0.35, 0.5)) makePane(o, cell, PAL.outer, shardColor(rng, PAL.outer, PAL.band, -10), -10);
  }
}
function makeField(state) {                    // unused while the window sits in a board: there are no field groups
  if (groups.length < 12) return;
  const big = Math.max(L.x1, L.y1) > 2.05 ? 1.5 : 1, a = 0.105 * big, b = 0.15 * big, inset = 0.012;   // larger quarries on tall or very wide screens
  for (const g of groups.slice(11)) { for (const p of g.panes) p.dead = true; g.panes = []; g.setCount = 0; }
  const V = (i, j) => [i * a + (hash2(i, j) - 0.5) * 0.012, j * b + (hash2(j + 31, i - 17) - 0.5) * 0.012];
  const i0 = Math.floor(L.x0 / a) - 1, i1 = Math.ceil(L.x1 / a) + 1, j0 = Math.floor(L.y0 / b) - 1, j1 = Math.ceil(L.y1 / b) + 1;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    if ((i + j) & 1) continue;
    let poly = [V(i, j - 1), V(i + 1, j), V(i, j + 1), V(i - 1, j)];
    poly = clipHP(poly, 1, 0, L.x0 + inset); poly = clipHP(poly, -1, 0, -(L.x1 - inset));
    poly = clipHP(poly, 0, 1, L.y0 + inset); poly = clipHP(poly, 0, -1, -(L.y1 - inset));
    if (poly.length < 3) continue;
    if (poly.some(p => Math.hypot(p[0], p[1]) < RF)) { const c = centroidOf(poly), r = Math.hypot(c[0], c[1]) || 1e-6; poly = clipHP(poly, c[0] / r, c[1] / r, RF); }
    if (poly.length < 3 || polyArea(poly) < 0.0007) continue;
    const c = centroidOf(poly), g = groups[11 + (c[0] > 0 ? 1 : 0) + (c[1] > 0 ? 2 : 0)];
    const accent = (i & 3) === 0 && (j & 3) === 0, r1 = hash2(i * 3 + 1, j * 5 + 2), r2 = hash2(i * 7 + 3, j * 2 + 9);
    const r3 = hash2(i + 5, j + 11), blue = !accent && r3 > 0.86, tintH = [205, 188, 218, 48, 160][Math.floor(r1 * 4.999)];
    const col = accent ? hsl(42 + r1 * 8, 82, 54 + r2 * 8) : blue ? hsl(214 + r1 * 14, 62 + r2 * 12, 50 + r2 * 10) : hsl(tintH + r2 * 8, 22 + r2 * 20, 84 + r3 * 8);
    const p = makePane(g, poly, accent ? 'gold' : blue ? 'cobalt' : 'clear', col); p.fixed = true; p.state = state;
    if (state === 'set') g.setCount++;
  }
}
function recount() {
  let n = 0, t = 0;
  for (const g of groups) { t += g.panes.length; for (const p of g.panes) if (p.state === 'set' || p.state === 'setting') n++; }
  S.setTotal = n; S.total = t;
}

/* ---------- WebGL: glass, lead and light ---------- */
let gl = glc.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
let prog = null, paneTex = null, leadTex = null, hProg = null, hTex = null, hFbo = null, hPack = false, hmap = null, hW = 0, hH = 0, hE = 0.005; const U = {}, HU = {};
const VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;                   // phones take the default, low precision, at its word
uniform sampler2D uPane, uLead;
uniform vec2 uRes, uCenter, uMouse;
uniform float uR, uTime, uDay, uGDay, uFlare, uCw;
uniform int uHover; uniform float uWind;
uniform float uLit[15];
uniform float uPortrait;
uniform sampler2D uH;
uniform vec2 uCam, uBake, uJoltD, uPan;        // uPan: how far the visitor has dragged the scene, in pixels
uniform vec4 uJolt;
uniform float uHe, uPack, uPlate, uPlRes;
uniform sampler2D uPl, uPlH;
uniform float uLake, uOpenF;
uniform sampler2D uHeat;                     // per pane: how hot its glass still is (r), molten glass welling into it (g), the lake swelling beneath it (b)
out vec4 o;
const float TAU = 6.28318530718, R0 = ${R0.toFixed(4)}, R1 = ${R1.toFixed(4)}, A0 = ${A0.toFixed(6)};
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.7); a *= .5; } return s; }
int groupOf(vec2 q){
  float r = length(q);
  if (r < R0) return 0;
  if (r < 1.0) { float a = mod(atan(q.y, q.x) - A0, TAU); int k = min(int(floor(a / (TAU / 5.))), 4); return (r < R1 ? 1 : 6) + k; }
  return 11 + (q.x > 0. ? 1 : 0) + (q.y > 0. ? 2 : 0);
}
float fbm3(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.7); a *= .5; } return s; }
vec3 tone(vec3 c){ float l = dot(c, vec3(.2126, .7152, .0722)); c *= (1. + l / 16.) / (1. + l);      // keeps hue while rolling off highlights
  float m = max(c.r, max(c.g, c.b)); if (m > 1.) c = mix(c, vec3(1.), clamp((m - 1.) * .6, 0., 1.)) / max(1., m * .55 + .45); return clamp(c, 0., 1.); }
// ---- the lake of molten glass in the vault under the window ----
vec2 plates(vec2 p){                                    // distance to the nearest plate's middle, and to its edge
  vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(float(x), float(y)), j = i + c; float d = length(c + vec2(h21(j), h21(j + 57.3)) - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(d1, d2 - d1);
}
vec3 heatC(float t){ t = max(t, 0.); return vec3(1.2 * smoothstep(.08, .62, t), 1.25 * pow(t, 2.8), .7 * pow(t, 6.)); }   // black, dull red, orange, yellow, near white
vec3 lakeC(vec2 lp, float a){                           // its surface, seen from above: lp reaches 1 at the wall
  float t = uTime;
  vec2 q = lp * 3.3;
  q += (vec2(fbm3(q * .45 + vec2(t * .021, 4.)), fbm3(q * .45 + vec2(9., -t * .018))) - .5) * 1.5 + vec2(t * .013, -t * .009);   // the crust creeps and buckles
  vec2 v1 = plates(q), v2 = plates(q * 2.7 + 11.);
  float up = fbm3(lp * 1.6 + vec2(t * .028, -t * .02) + 3.), skin = smoothstep(.64, .4, up);        // where fresh melt is coming up the skin is thin
  float cw = mix(.34, .05, skin), gap = 1. - smoothstep(cw * .25, cw, v1.y), fine = (1. - smoothstep(0., .06, v2.y)) * (1. - .6 * skin);
  float temp = mix(.07 + .1 * vn(q * 2.1) + .16 * fine, mix(.8, .56, skin), gap);                   // dark plates, the melt showing between them
  temp = mix(temp, .66 + .26 * vn(q * 4. - t * .25), smoothstep(.66, .8, up));                      // open melt where it wells up
  temp += .22 * smoothstep(.8, 1., length(lp));                                                    // and where the crust tears against the wall
  vec3 rock = mix(vec3(.02, .018, .018), vec3(.1, .095, .09), vn(q * 2.3) * (1. - gap));
  return rock * (vec3(.03, .04, .08) + a * vec3(.5, .42, .3)) + heatC(temp);
}
// The light under the glass: dark before the build, then a slow-turning glow that warms from ember to gold.
// soft = 1 is how it looks through glass, 0 is through an open hole: straight down the stone shaft the window covers.
vec3 scene(vec2 p, float soft){
  if (soft > .5) p -= uMouse * .07;                    // the glow behind the glass drifts a little with the pointer; the shaft and the lake in it stay put
  float a = smoothstep(0., .6, uGDay), b = smoothstep(.45, 1., uGDay), r = length(p);     // the light behind the glass: the sky's, or the vault's when its door stands open
  float w1 = fbm3(p * 1.5 + vec2(uTime * .035, -uTime * .02));
  float sw = fbm3(p * 2.1 + w1 * 1.6 - vec2(uTime * .02, uTime * .03));
  vec3 c = mix(mix(vec3(.006, .009, .028), vec3(1.15, .5, .22), a), vec3(1.2, 1.06, .86), b);
  c *= (.55 + .9 * sw) * (1.2 - .4 * r);
  c += c * pow(1. - abs(sw * 2. - 1.), 5.) * .6;
  c += vec3(1.05, .3, .05) * uLake * (.35 + .5 * sw) * (1. - .75 * a);                           // and the lake's own light coming up through the glass
  if (soft < .5) {
    float r0 = max(r, .03), z = .5 * (1. / r0 - 1.), ang = atan(p.y, p.x);                 // how far down the wall you are looking at this radius
    float v = z * 3.4, ci = floor(v), u = ang / TAU * 18. + .5 * mod(ci, 2.), fu = fract(u);
    float joint = max(smoothstep(.1, 0., fract(v)), smoothstep(.06, 0., min(fu, 1. - fu)));
    vec3 wall = vec3(.34, .27, .2) * (.7 + .5 * h21(vec2(floor(u), ci))) * (1. - .65 * joint) * (.85 + .3 * vn(p * 40.));
    float lit = smoothstep(-.2, .9, dot(p / r0, vec2(.676, .737)));                        // the side of the shaft that faces the sun
    vec3 sh = wall * (vec3(.05, .06, .11) + a * mix(vec3(1.3, .6, .28), vec3(1.2, 1., .76), b) * lit * 1.3 * exp(-z * 2.6) + a * vec3(.16, .17, .26) * exp(-z * 1.1));
    sh += c * vec3(1., .66, .34) * (.05 + .3 * exp(-r * r * 14.)) * (1. - exp(-z * .8));                           // whatever is glowing at the bottom
    float zl = mix(1.7, .022, uLake * uLake * (3. - 2. * uLake)), rl = 1. / (2. * zl + 1.);          // how far down the lake's surface is, and so how wide it looks from up here
    sh += wall * vec3(1.6, .46, .08) * smoothstep(0., .2, uLake) * exp(-max(zl - z, 0.) * 4.5);      // its light on the wall above it
    c = uLake > .001 ? mix(sh, lakeC(p * (2. * zl + 1.), a), smoothstep(rl + .012, rl - .012, r)) : sh;
  }
  return c;
}
// ---- the desert the ruin lies in ----
const vec3 SUN = vec3(-.548, -.598, .585);            // towards a low sun, upper left
const vec2 SD = vec2(.676, .737);                     // the way shadows fall
vec2 P(vec2 p){ return uPortrait > .5 ? p.yx : p; }   // tall screens get the scenery above and below instead of at the sides
float sdBox(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }
float rockAt(vec2 p, out vec3 nrm, out float seed){
  vec2 g = p / .2, id = floor(g); float best = 0.; nrm = vec3(0., 0., 1.); seed = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = id + vec2(float(i), float(j)); float h = h21(c + 17.3), cr = length((c + .5) * .2);
    float thr = .03 + .2 * smoothstep(1.9, 1.2, cr) + .1 * smoothstep(.55, .75, vn(c * .35 + 9.));
    if (h > thr || cr < 1.3) continue;
    float rad = mix(.07, .36, h21(c + 4.4) * h21(c + 6.1));
    vec2 st = vec2(1. + .7 * h21(c + 8.8), 1. + .7 * h21(c + 12.1));
    vec2 e = (g - (c + .2 + .6 * vec2(h21(c + 1.7), h21(c + 9.2)))) * st;
    float k = 1. - dot(e, e) / (rad * rad);
    if (k > best) { best = k; seed = h21(c + 2.2); nrm = normalize(vec3(e * st / rad * .9, sqrt(k) + .25)); }
  }
  return best;
}
vec3 vor(vec2 p){
  vec2 ip = floor(p), fp = fract(p); float d1 = 9., d2 = 9., idh = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); float d = length(g + vec2(h21(ip + g + 3.1), h21(ip + g + 7.9)) - fp);
    if (d < d1) { d2 = d1; d1 = d; idh = h21(ip + g + 5.5); } else if (d < d2) d2 = d;
  }
  return vec3(d1, d2 - d1, idh);
}
float agave(vec2 v, float n, float ph, out float lt, out float mid){
  float r = length(v), k = (atan(v.y, v.x) + ph) / TAU * n;
  float s = abs(fract(k) - .5) * 2., ln = .68 + .32 * h21(vec2(mod(floor(k), n), n));
  lt = r / ln; mid = s;
  return smoothstep(0., .1, (1. - lt) * .95 - s) * step(r, ln);
}
float ringH(float t){ return smoothstep(0., .14, t) * (1. - smoothstep(.72, 1., t)) * (.62 + .38 * smoothstep(.5, .36, t)); }
// ---- the shape of the ground. Heights are in window radii, with the glass at 0. It is drawn once into a texture, then looked up. ----
const float HM = ${HM.toFixed(2)}, CAMD = ${CAMD.toFixed(2)}, ZMIN = ${ZMIN.toFixed(2)}, ZMAX = ${ZMAX.toFixed(2)};
const vec2 WIND = vec2(.92, .38);
void blockAt(int i, out vec4 bb, out float ba){
  bb = i == 0 ? vec4(1.62, -.64, .3, .075) : i == 1 ? vec4(1.5, .22, .1, .08) : i == 2 ? vec4(1.78, .36, .12, .08) : i == 3 ? vec4(-1.5, -.52, .13, .09) : i == 4 ? vec4(-1.74, -.2, .09, .07) : i == 5 ? vec4(-1.36, .74, .11, .08) : vec4(1.62, .98, .1, .07);
  ba = i == 0 ? .5 : i == 1 ? -.3 : i == 2 ? .9 : i == 3 ? .3 : i == 4 ? -.6 : i == 5 ? 1.1 : .2;
  bb.xy = P(bb.xy); if (uPortrait > .5) ba = 1.5708 - ba;
}
float sandZ(vec2 p){                                   // dunes marching downwind: a long windward slope, a sharp crest, a steep slip face
  vec2 pp = P(p); float r = length(p);
  float t = dot(pp, WIND) / 1.02 + 1.35 * fbm3(pp * .5 + 3.) + .33, f = fract(t);
  float sl = (1. - f) / .26, prof = f < .74 ? pow(f / .74, 1.35) : mix(sl, sl * sl, .3);
  float amp = .32 + .68 * smoothstep(.2, .7, vn(pp * .45 + 21.));
  float z = -.03 + .09 * smoothstep(1.15, 1.9, r) + .05 * (fbm3(p * 1.3 + 50.) - .5);                 // scoured low round the ruin
  z += smoothstep(1.24, 2.05, r) * amp * .44 * prof;
  float drift = fbm3(p * 1.15 + 50.) * .8 + .42 * dot(p / max(r, .001), vec2(-.62, .78));
  z += .17 * smoothstep(.42, .85, drift) * smoothstep(1.03, 1.17, r) * smoothstep(1.75, 1.22, r);     // and banked up against it where the wind drops its load
  return z;
}
float kerbTop(float t){ return smoothstep(0., .05, t) * mix(.135, .09, smoothstep(.4, .46, t)) * (1. - smoothstep(.95, 1., t)); }
float stoneZ(vec2 p, out float mat){                   // the top of whatever masonry stands here, and which piece it is: 1 kerb, 2 step, 3 and up the fallen blocks
  float r = length(p), z = -1.; mat = 0.;
  float ang = atan(p.y, p.x), kb = (ang + 3.14159) / TAU * 22., bid = mod(floor(kb), 22.), bh = h21(vec2(bid, 3.7));
  float ro = 1.2 - .04 * step(.8, bh);
  if (r < ro && bh >= .06) {
    float joint = (.5 - abs(fract(kb) - .5)) / 22. * TAU * r;
    z = kerbTop((r - 1.) / (ro - 1.)) * (.86 + .28 * h21(vec2(bid, 5.1))) * (bh < .16 ? .45 : 1.) * (1. - .3 * smoothstep(.012, .003, joint)); mat = 1.;
  }
  float so = 1.37 + (vn(vec2(ang * 9., 2.)) - .5) * .05, sb = h21(vec2(mod(floor((ang + 3.3) / TAU * 13.), 13.), 8.3));
  float sz = r < so && sb >= .22 ? .034 * smoothstep(so, so - .012, r) : 0.;
  if (sz > 0.) { if (mat < .5) { z = sz; mat = 2.; } else if (r > 1.06) z = max(z, sz); }
  for (int i = 0; i < 7; i++) {
    vec4 bb; float ba; blockAt(i, bb, ba);
    vec2 bp = rot(p - bb.xy, ba); float d = sdBox(bp, bb.zw - .012) - .012;
    if (d < 0.) {
      float top = sandZ(bb.xy) + (i < 3 ? 1.75 * bb.w * sqrt(max(0., 1. - bp.y * bp.y / (bb.w * bb.w))) - .04 - bp.x * .12
                                        : (.09 + .1 * h21(vec2(float(i), 4.2)) + bp.x * .22 + bp.y * .1) * smoothstep(0., -.012, d) - .02);
      if (top > z) { z = top; mat = 3. + float(i); }
    }
  }
  return z;
}
float H(vec2 p){ if (dot(p, p) < 1.) return 0.; float m; return max(sandZ(p), stoneZ(p, m)); }
vec2 hUV(vec2 p){ vec2 u = ((p * uR + uCenter) / uRes - .5) / HM + .5; return vec2(u.x, 1. - u.y); }
float Ht(vec2 p){ vec4 t = textureLod(uH, hUV(p), 0.); return uPack > .5 ? (t.r + t.g / 255.) * (ZMAX - ZMIN) + ZMIN : t.r; }
const vec2 PLX = vec2(${PL.XW.toFixed(2)}, ${PL.YH.toFixed(2)}); const float PLD = ${PL.D.toFixed(2)};
vec2 plUV(vec2 w){ return w / (2. * PLX) + .5; }
const float GS1 = .5, GS0 = .32;                     // how bright the render's stand-in for the glass is in sun, and in shadow
float plZ(vec2 w){ return textureLod(uPlH, plUV(w), 0.).r * ${(PL.Z1 - PL.Z0).toFixed(2)} + ${PL.Z0.toFixed(2)}; }
float sunShade(vec2 p, float z){                       // how much of the sun is hidden by the ground between here and it
  float s = 0., t = .012 * (1. + .22 * h21(gl_FragCoord.xy));
  for (int i = 0; i < 22; i++) { s = max(s, smoothstep(-.003, .008 + .035 * t, Ht(p - SD * t) - z - .7213 * t)); t *= 1.21; }
  return s;
}
void main(){
#ifdef BAKE
  vec2 bp = vec2(gl_FragCoord.x, uBake.y - gl_FragCoord.y) / uBake;
  float bh = H((((bp - .5) * HM + .5) * uRes - uCenter) / uR), bv = clamp((bh - ZMIN) / (ZMAX - ZMIN), 0., 1.);
  o = uPack > .5 ? vec4(floor(bv * 255.) / 255., fract(bv * 255.), 0., 1.) : vec4(bh, 0., 0., 1.);
  return;
#endif
  vec2 pix = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 qv = (pix - uCenter) / uR; pix -= uPan;                                  // qv stays with the screen, everything else with the ground
  vec2 uv = pix / uRes, q = (pix - uCenter) / uR;
  vec2 past = max(abs(uv - .5) - .5, 0.) * uRes / uR; float near = exp(-dot(past, past) * 5.);      // the pictures of the glass end where the undragged screen ends; past that its light fades out
  vec4 pane = texture(uPane, uv) * near;
  float present = smoothstep(.3, .7, pane.a);
  vec3 ht = texture(uHeat, uv).rgb * near, hb = textureLod(uHeat, uv, 3.5).rgb * near;
  vec3 alb = pow(pane.rgb, vec3(2.2));
  float pid = h21(pane.rg * 37.7 + pane.b * 91.3), pid2 = h21(pane.br * 53.1 + pane.g * 17.9);   // one random pair per pane
  int g = groupOf(q);
  float lit = uLit[g];
  vec2 dm = q - uMouse;
  if (uHover >= 0) { if (g == uHover && g < 11) lit *= 1.18; else if (g >= 11 && uHover >= 11) lit *= 1. + .3 * exp(-dot(dm, dm) * 7.); }

  // the glass itself: streaks of denser colour, a rippled surface, each pane set at its own slight tilt
  float ang = pid * TAU, ca = cos(ang), sa = sin(ang);
  vec2 gp = vec2(ca * q.x - sa * q.y, sa * q.x + ca * q.y);
  float streak = fbm(gp * vec2(2.6, 24.) + pid * 40.);
  float cloud = fbm3(q * 6. + pid2 * 30.);
  vec2 rp = q * 30. + pid * 20.;
  float n0 = vn(rp), nx = vn(rp + vec2(.4, 0.)), ny = vn(rp + vec2(0., .4));
  vec2 rip = vec2(nx - n0, ny - n0) * 2.5;
  vec2 tilt = vec2(pid, pid2) - .5;

  // lead came, sampled sharp and blurred
  float lodP = max(0., log2(uCw * .3)), lodG = log2(uCw * 2.2);
  vec3 ld = texture(uLead, uv).rgb;
  float lead = ld.r, paint = ld.g;
  float grime = textureLod(uLead, uv, lodG).r;
  vec2 e2 = uCw * 1.6 / uRes;
  vec2 edgeN = vec2(textureLod(uLead, uv + vec2(e2.x, 0.), lodG).r - textureLod(uLead, uv - vec2(e2.x, 0.), lodG).r,
                    textureLod(uLead, uv + vec2(0., e2.y), lodG).r - textureLod(uLead, uv - vec2(0., e2.y), lodG).r);

  // transparency: the scene behind, bent by the ripples, by the pane's tilt and by the thick edge of the glass
  vec2 refr = rip * .045 + tilt * .11 + edgeN * .22;
  vec3 bg = scene(q + refr, 1.);
  float dens = .62 + .8 * streak + .35 * (cloud - .5);
  vec3 tint = pow(max(alb, vec3(.012)), vec3(dens));
  tint = mix(tint, vec3(1.), .015);
  vec3 glass = bg * tint * 1.55;
  glass *= 1. + .4 * pow(vn(rp * 1.9 + 3.), 3.);                                 // light gathered by the ripples
  vec2 sp = q * 52. + pid * 9.; vec2 si = floor(sp), sf = fract(sp) - .5;         // seeds: small bubbles in the glass
  vec2 so = (vec2(h21(si + 3.1), h21(si + 7.7)) - .5) * .6; float sdv = length(sf - so);
  glass *= 1. + step(.94, h21(si)) * (smoothstep(.09, .03, sdv) * .7 - smoothstep(.06, .1, sdv) * smoothstep(.15, .1, sdv) * .3);
  float sh = textureLod(uLead, uv + vec2(.55, .83) * uCw * .9 / uRes, lodP + 1.).r;
  glass *= mix(1., .6, smoothstep(.18, .66, grime));                              // a little grime along the came
  glass *= 1. - .35 * sh;
  glass *= 1. - .94 * paint;
  glass *= .3 + .7 * lit;
  // glass that has only just set is still glowing: the same streaks, ripples and seeds, lit from inside, its own colour coming through as it cools
  float hk = ht.r * (.55 + .55 * streak + .25 * (cloud - .5));
  glass = glass * (1. - smoothstep(.2, .8, ht.r)) + heatC(hk) * (1. + .5 * pow(vn(rp * 1.9 + 3.), 3.)) * (1. - .35 * sh) * (1. - .94 * paint);

  // light from the room side: a soft sheen that slides across the panes with the pointer
  vec2 hl = dm * .3 + tilt * .55 + rip * .12;
  float sheen = exp(-dot(hl, hl) * 14.);
  vec3 front = alb * .025 + vec3(.5, .56, .68) * (sheen * .1 + .012);
  front *= 1. - .6 * paint;
  vec3 col = glass + front;

  // openings show the same scene, sharp and untinted
  if (present < .995) {
    vec3 hole = scene(q, 0.);
    hole = hole * (1. + 1.6 * ht.b) + heatC(.5) * ht.b * .35;                      // the lake swelling up under an opening that is about to fill
    float m = smoothstep(.3, .7, ht.g), rim = m * (1. - smoothstep(.7, .98, ht.g));
    hole = mix(hole, heatC(.62 + .26 * fbm3(q * 11. + vec2(uTime * .3, 0.)) - .3 * rim) * (1. + .5 * pow(vn(rp * 1.3 + 3.), 3.)), m);   // then welling into it, skinning over at its edge
    col = mix(hole, col, present);
  }

  // the came itself: dull rounded metal
  float d = uCw * .5;
  float hx = textureLod(uLead, uv + vec2(d, 0.) / uRes, lodP + .6).r - textureLod(uLead, uv - vec2(d, 0.) / uRes, lodP + .6).r;
  float hy = textureLod(uLead, uv + vec2(0., d) / uRes, lodP + .6).r - textureLod(uLead, uv - vec2(0., d) / uRes, lodP + .6).r;
  vec3 n = normalize(vec3(-hx * 1.8, -hy * 1.8, 1.));
  vec3 Lr = normalize(vec3(-.45 + uMouse.x * .25, -.65 + uMouse.y * .25, .6));
  float diff = max(dot(n, Lr), 0.);
  float spec = pow(max(dot(reflect(-Lr, n), vec3(0., 0., 1.)), 0.), 14.);
  float pat = .7 + .6 * vn(q * 80.);
  vec3 leadCol = vec3(.014, .015, .018) * pat * (.3 + 1.5 * diff) + vec3(.06, .064, .072) * spec;
  col = mix(col, leadCol, smoothstep(.35, .7, lead));

  // halation: bright glass and open sky bleed into their surroundings
  vec4 b1 = textureLod(uPane, uv, 3.5) * near, b2 = textureLod(uPane, uv, 5.5) * near, b3 = textureLod(uPane, uv, 7.5) * near;
  vec3 glow = pow(b1.rgb * .45 + b2.rgb * .35 + b3.rgb * .2, vec3(2.2));
  float bgL = dot(bg, vec3(.3, .5, .2));
  col += glow * bgL * (.3 + .7 * lit) * (.2 + uFlare * 1.1);
  col += bg * (1. - (b1.a * .5 + b2.a * .5)) * .04;

  // ---- the desert the ruin lies in: sculpted sand and stone with real height, seen from above the middle of the window ----
  col += vec3(1.1, .36, .06) * (hb.r * .5 + hb.g * .7) * .5;                       // and the glow of hot glass on the leads and panes round it
  float rr0 = length(q);
  float da = smoothstep(0., .6, uDay), db = smoothstep(.45, 1., uDay);          // night, dawn, morning
  if (uPlate > .5) { if (rr0 < 1.01) { vec3 gp = textureLod(uPl, plUV(P(q)), 1.5).rgb; float gsh = smoothstep(GS1, GS0, dot(gp, vec3(.3, .55, .15))); col *= mix(vec3(1.), vec3(.46, .52, .7), gsh * (.2 + .8 * da)); } }
  else if (rr0 > .78 && rr0 < 1.01) col *= 1. - .5 * sunShade(q, 0.) * (.3 + .7 * da);                                // the kerb's shadow lies across the edge of the glass
  if (rr0 > .985) {
    vec2 qs = q, gq = q; vec3 env, galb = vec3(.6, .45, .3); float zh = 0.;
    vec3 sunC = da * mix(vec3(1.45, .62, .26), vec3(1.3, .9, .52), db), ambC = mix(vec3(.05, .07, .15), mix(vec3(.2, .17, .28), vec3(.26, .26, .42), db), da);
    if (uPlate > .5) {
      // the ground as rendered in 3D: a lit picture of the scene and, beside it, how high everything in it stands, so the high ground can shift against the low
      vec2 pq = P(qs), pc = P(uCam);
      pq -= uJoltD * uJolt.w * smoothstep(uJolt.z, uJolt.z * .3, length(pq - uJolt.xy));        // something there has just been struck
      vec2 w = pq;
      for (int i = 0; i < 4; i++) { zh = plZ(w); w = pq + pc * zh / (PLD - zh); }
      vec3 pl = pow(textureLod(uPl, plUV(w), max(0., log2(uPlRes / (2. * PLX.x) / uR))).rgb, vec3(2.2));
      float lo = max(dot(pl, vec3(.2126, .7152, .0722)), 1e-4), li = 8. * (lo - 1. + sqrt((1. - lo) * (1. - lo) + lo * .25));   // undo in advance the roll-off applied at the end
      pl *= li / lo;
      vec4 s1 = textureLod(uPane, uv, 5.) * near, s2 = textureLod(uPane, uv, 7.) * near;
      vec3 spill = pow(s1.rgb * .6 + s2.rgb * .8, vec3(2.)) * (.2 + uDay * .5) * 2.;
      float cshade = mix(.86, 1., smoothstep(.35, .62, fbm3(qs * .35 + vec2(uTime * .012, uTime * .006))));       // cloud shadows drifting over
      pl = mix(vec3(dot(pl, vec3(.2126, .7152, .0722))), pl, 1.18); pl = pow(max(pl, 0.), vec3(1.06)) * 1.3;      // a little more colour and bite than the render came with
      env = pl * mix(vec3(.05, .075, .17), mix(vec3(.92, .6, .42), vec3(1.04, 1., .93), db), da) * mix(1., cshade, da) + pl * spill * (1.6 - da);   // moonlight, dawn, day
      gq = P(w); galb = mix(vec3(.55, .42, .3), pl, .5);
    } else {
    vec2 hp = q; float dz = (ZMAX - ZMIN) / 20., za = ZMAX;                                                       // no plate: the drawn desert. Which piece of ground is this pixel looking at?
    for (int i = 0; i < 20; i++) { hp = qs + (uCam - qs) * za / CAMD; if (Ht(hp) >= za) break; za -= dz; }
    float zb = za + dz;
    for (int i = 0; i < 5; i++) { float zm = .5 * (za + zb); hp = qs + (uCam - qs) * zm / CAMD; if (Ht(hp) >= zm) za = zm; else zb = zm; }
    zh = .5 * (za + zb); hp = qs + (uCam - qs) * zh / CAMD; gq = hp;
    {
    vec2 q = hp; float rr = max(length(q), 1e-4);
    vec2 hg = vec2(Ht(q + vec2(uHe, 0.)) - Ht(q - vec2(uHe, 0.)), Ht(q + vec2(0., uHe)) - Ht(q - vec2(0., uHe))) / (2. * uHe);   // the slope of the ground here
    float steep = length(hg), zs = sandZ(q), crest = smoothstep(.08, .32, zs);
    // sand: paler on the crests, wind ripples on the firm slopes, smooth on the loose slip faces, grain everywhere
    vec2 wq = q + .12 * vec2(fbm3(q * 1.3 + 3.), fbm3(q * 1.3 + 11.));
    vec3 gal = mix(vec3(.7, .5, .3), vec3(.9, .72, .47), fbm(q * .7 + 5.) * .5 + crest * .5);
    gal = mix(gal, vec3(.62, .4, .22), smoothstep(.55, .85, fbm3(q * .45 + 20.)) * .2);
    float rmask = smoothstep(.3, .62, fbm3(q * 1.6 + 7.)) * (1. - smoothstep(.4, .9, steep));
    float ru = dot(wq, WIND) * 150. + fbm3(wq * 2.6) * 11.;
    vec2 dn = WIND * cos(ru) * .2 * rmask + (vec2(vn(q * 21.), vn(q * 21. + 40.)) - .5) * .22;
    gal *= .975 + .025 * sin(ru) * rmask;
    gal *= .93 + .14 * h21(floor(pix * .7));
    gal *= mix(vec3(.84, .8, .82), vec3(1.05, 1.04, 1.02), smoothstep(-.05, .28, zs));               // hollows hold the coarse dark grains, crests the fine pale ones
    float shd = 0.;
    // somebody walked up to the ruin
    vec2 f0 = P(vec2(-2.5, 1.32)), f1 = P(vec2(-1.02, .62)), fd = normalize(f1 - f0);
    float ft = dot(q - f0, fd), fnn = dot(q - f0, vec2(-fd.y, fd.x)) + sin(ft * 3.) * .04;
    if (ft > 0. && ft < length(f1 - f0)) {
      vec2 fl = vec2((fract(ft / .1) - .5) * .1, fnn - (mod(floor(ft / .1), 2.) * 2. - 1.) * .032) / vec2(.034, .017);
      float fpd = length(fl);
      gal *= 1. - .3 * smoothstep(1., .55, fpd) + .1 * smoothstep(.7, 1.05, fpd) * smoothstep(1.5, 1.05, fpd);
    }
    // where the wind has scoured down to it, a little of the old paving shows
    vec3 vr = vor(q / .17 + 13.);
    float pmask = smoothstep(.62, .7, fbm3(q * 1.5 + 31.) * .7 + .4 * smoothstep(1.6, 1.15, rr)) * step(.3, vr.z) * smoothstep(0., -.025, zs);
    float pin = pmask * smoothstep(.04, .1, vr.y);
    if (pin > 0.) {
      vec3 pcol = vec3(.62, .5, .36) * (.8 + .35 * vr.z) * (.85 + .3 * fbm3(q * 9.));
      pcol = mix(pcol, gal, smoothstep(.4, .75, fbm3(q * 4. + 60.)) * .75);
      gal = mix(gal, pcol, pin); dn = mix(dn, (vec2(vn(q * 14.), vn(q * 14. + 9.)) - .5) * .25, pin);
    }
    gal *= 1. - .3 * pmask * smoothstep(.1, .04, vr.y) * smoothstep(0., .04, vr.y);
    // a few stones
    vec3 rn, rn2; float rseed, rs2, rk = rockAt(q, rn, rseed);
    if (rk > 0.) { gal = mix(vec3(.42, .34, .27), vec3(.66, .52, .37), rseed) * (.8 + .3 * fbm3(q * 30.)); dn = -rn.xy / max(rn.z, .3); }
    else shd = max(shd, .78 * smoothstep(0., .3, rockAt(q - SD * .085, rn2, rs2)));
    // agaves
    for (int i = 0; i < 5; i++) {
      vec3 pp = i == 0 ? vec3(-1.72, .34, .2) : i == 1 ? vec3(1.76, -.16, .17) : i == 2 ? vec3(-1.22, -1., .15) : i == 3 ? vec3(1.24, -1.05, .13) : vec3(1.72, 1.22, .19);
      vec2 pc = P(pp.xy), pv = (q - pc) / pp.z; float pl = length(pv);
      if (pl < 1.7) {
        float lt, mid, lt2, mid2;
        shd = max(shd, .7 * agave((q - SD * .13 - pc) / pp.z, 9., float(i), lt, mid));
        float o1 = agave(pv, 9., float(i), lt, mid), o2 = agave(pv / .62, 7., float(i) * 2.3 + .4, lt2, mid2);
        if (o1 > 0.) { gal = mix(gal, mix(vec3(.1, .2, .13), vec3(.36, .5, .33), lt) * (.8 + .5 * smoothstep(.3, 0., mid)), o1); shd *= 1. - o1; dn = -pv * .5; }
        if (o2 > 0.) { gal = mix(gal, mix(vec3(.16, .28, .17), vec3(.48, .62, .4), lt2) * (.85 + .5 * smoothstep(.3, 0., mid2)), o2); dn = -pv * .9; }
        gal *= 1. - .5 * smoothstep(.35, 0., pl) * max(o1, o2);
      }
    }
    // stone, wherever it stands clear of the sand: the kerb of weathered blocks round the window, a low step outside it, fallen columns and blocks
    vec2 qm = q + hg / max(steep, 1e-4) * min(steep * .003, .006);                                    // on a wall, ask about the thing the wall belongs to
    float mat, sz = stoneZ(qm, mat), sm = mat > .5 ? smoothstep(-.008, .002, sz - zs) : 0.;
    if (sm > 0.) {
      vec3 scol; float rm = length(qm), rang = atan(qm.y, qm.x);
      if (mat < 1.5) {
        float kb = (rang + 3.14159) / TAU * 22., bid = mod(floor(kb), 22.), bh = h21(vec2(bid, 3.7)), ro = 1.2 - .04 * step(.8, bh), tR = (rm - 1.) / (ro - 1.);
        scol = vec3(.76, .62, .43) * (.82 + .3 * bh) * (.8 + .4 * fbm3(qm * 10. + bid));
        scol *= 1. - .45 * smoothstep(.013, .003, (.5 - abs(fract(kb) - .5)) / 22. * TAU * rm);
        scol *= 1. - .35 * smoothstep(.04, 0., abs(fbm(qm * 7. + bid * 3.) - .5)) * step(.45, h21(vec2(bid, 9.1)));
        float hoop = smoothstep(.02, .05, tR) * smoothstep(.2, .17, tR);                                           // a rusted iron hoop holds the glass in
        float rv = smoothstep(.022, .012, length(vec2((fract(kb * 2.) - .5) / 44. * TAU * rm, rm - 1. - .11 * (ro - 1.))));
        scol = mix(scol, mix(vec3(.2, .11, .07), vec3(.42, .2, .1), fbm3(qm * 22.)) * (1. + .5 * rv), hoop);
        scol *= 1. - .3 * smoothstep(.2, .3, tR) * smoothstep(.42, .3, tR) * (.5 + .5 * fbm3(vec2(rang * 40., 3.)));   // rust run off onto the stone
      } else if (mat < 2.5) {
        float k2 = (rang + 3.3) / TAU * 13., sb = h21(vec2(mod(floor(k2), 13.), 8.3));
        scol = vec3(.66, .53, .37) * (.8 + .3 * sb) * (.82 + .36 * fbm3(qm * 8. + sb * 20.));
        scol *= 1. - .45 * smoothstep(.014, .004, (.5 - abs(fract(k2) - .5)) / 13. * TAU * rm);
      } else {
        int bi = int(mat - 2.5); vec4 bb; float ba; blockAt(bi, bb, ba);
        vec2 bp = rot(qm - bb.xy, ba); float bs = h21(vec2(float(bi), 4.2));
        scol = vec3(.72, .58, .4) * (.8 + .3 * bs) * (.82 + .35 * fbm3(qm * 12. + bs * 30.));
        if (bi < 3) scol *= 1. - .4 * smoothstep(.012, .004, abs(fract(bp.x / .14 + .5) - .5) * .14);              // a column, cut into drums
      }
      scol = mix(scol, gal, smoothstep(.5, .9, fbm3(qm * 4.5 + 80.)) * .5 * (1. - smoothstep(.5, 2., steep)));      // sand lying in every crack and hollow
      gal = mix(gal, scol, sm); dn *= 1. - .75 * sm; shd *= 1. - sm;
    }
    // light: the slope's own facing, the shadows the ground throws on itself, and darkness gathering at the foot of anything tall
    shd = max(shd, sunShade(q, zh + .004));
    float ao = 1.;
    if (uPack < .5) { vec2 hu = hUV(q); ao = clamp(1. + 6. * (zh - textureLod(uH, hu, 3.5).r), .5, 1.1) * clamp(1. + 1.1 * (zh - textureLod(uH, hu, 6.).r), .72, 1.08); }
    float cshade = mix(.84, 1., smoothstep(.35, .62, fbm3(qs * .35 + vec2(uTime * .012, uTime * .006))));         // cloud shadows drifting over
    vec4 s1 = textureLod(uPane, uv, 5.) * near, s2 = textureLod(uPane, uv, 7.) * near;
    vec3 spill = pow(s1.rgb * .6 + s2.rgb * .8, vec3(2.)) * (.2 + uDay * .5) * 2.;
    vec3 gn = normalize(vec3(dn - hg, 1.));
    float ndl = max(dot(gn, SUN), 0.);
    env = gal * ((ambC * (.36 + .5 * gn.z) + sunC * vec3(.9, .62, .42) * .12 * (1. - gn.z)) * ao + sunC * ndl * (1. - shd) * cshade * 1.55) + gal * spill * (1.6 - da);
    env = mix(env, env * vec3(.62, .58, .86), shd * .35 * da);                                                  // shadows go cool
    }
    }
    env += galb * vec3(1., .3, .05) * uLake * uOpenF * (.9 * exp(-(rr0 - 1.) / .16) + .25 * exp(-(rr0 - 1.) / .6)) * (1. - .85 * da);   // the lake's light spilling up over the kerb while the window stands open
    // the air: a thin haze that settles in the hollows
    // The wind is shown by what it carries: thin streamers of loose sand snaking over the ground, coming across in gusts. They lie on the sand, not in the air, and stop at anything that stands up out of it.
    float su = dot(gq, WIND), sv = dot(gq, vec2(-.38, .92));
    float gust = smoothstep(.4, .72, vn(vec2(su * .42 - uTime * .2, sv * .55 + uTime * .03)));
    float wob = (vn(vec2(su * .75 - uTime * .32, sv * 1.3)) - .5) * .8 + (vn(vec2(su * 2.2 - uTime * .7, sv * 3.1)) - .5) * .16;      // each one wanders as it goes
    float snake = smoothstep(.57, .8, fbm(vec2(su * 1.5 - uTime * .9, (sv + wob) * 7.5)));
    snake *= (.55 + .6 * vn(gq * 34. - WIND * uTime * 2.6));                                                        // it is grains, not a sheet of light
    snake *= gust * (1. - smoothstep(.04, .11, zh)) * smoothstep(-.12, -.04, zh) * smoothstep(1.0, 1.25, rr0);
    env += (ambC + sunC) * vec3(.92, .76, .54) * snake * uWind;
    env *= 1. + .2 * da * dot(qs, -SD) / 2.2;                                                                   // brighter towards the sun
    float hz = fbm(qs * .8 + vec2(-uTime * .05, uTime * .018));
    vec3 hazeC = (ambC * .9 + sunC * .55) * vec3(.95, .74, .5);
    env = mix(env, hazeC, (smoothstep(.45, .85, hz) * .1 + .1 * smoothstep(.14, -.06, zh)) * (.4 + .6 * da) * (uPlate > .5 ? .35 : 1.));
    float shaft = fbm3(vec2(dot(qs, vec2(.737, -.676)) * 1.7 + uTime * .02, dot(qs, SD) * .22));
    env += sunC * vec3(1., .8, .55) * smoothstep(.5, .78, shaft) * .05;
    float vg = smoothstep(1.3, 2.9, length(qv * vec2(.8, 1.)));                                                 // the edges fall away into warm dark
    env *= mix(vec3(1.), vec3(.5, .4, .42), vg);
    col = mix(col, env, smoothstep(.992, 1.002, rr0));
  }
  col *= 1. + uFlare * .5;
  col *= 1. + uFlare * .5;
  col *= mix(.7, 1., smoothstep(2.9, .5, length(qv * vec2(.85, 1.))));
  col = pow(tone(col), vec3(1. / 2.2));
  col += (h21(pix + fract(uTime) * 91.) - .5) * .014;
  o = vec4(col, 1.);
}`;
function initGL() {
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  try {
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    hProg = gl.createProgram(); gl.attachShader(hProg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(hProg, sh(gl.FRAGMENT_SHADER, FS.replace('#version 300 es', '#version 300 es\n#define BAKE'))); gl.linkProgram(hProg);
    if (!gl.getProgramParameter(hProg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(hProg));
  } catch (e) { console.error('shader failed, using flat fallback:', e.message); gl = null; return; }
  for (const n of ['uPane', 'uLead', 'uRes', 'uCenter', 'uMouse', 'uR', 'uTime', 'uDay', 'uGDay', 'uFlare', 'uCw', 'uHover', 'uWind', 'uLit', 'uPortrait', 'uH', 'uCam', 'uPan', 'uHe', 'uPack', 'uPlate', 'uPlRes', 'uPl', 'uPlH', 'uLake', 'uOpenF', 'uHeat', 'uJolt', 'uJoltD']) U[n] = gl.getUniformLocation(prog, n);
  for (const n of ['uRes', 'uCenter', 'uR', 'uPortrait', 'uBake', 'uPack']) HU[n] = gl.getUniformLocation(hProg, n);
  hPack = !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) || /[?&]pack/.test(location.search);   // no float targets: pack the height into two bytes
  hTex = gl.createTexture(); hFbo = gl.createFramebuffer();
  for (const [k, unit] of [['tex', gl.TEXTURE3], ['htex', gl.TEXTURE4]]) {        // one grey pixel each until the pictures arrive
    plate[k] = gl.createTexture(); gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, plate[k]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 40, 40, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  gl.activeTexture(gl.TEXTURE0);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  paneTex = tex(); leadTex = tex();
}
initGL();
// The ground's height, drawn once per screen shape: a texture for the shader to march through, and a small copy for the script.
function bakeHeights() {
  if (!gl) return;
  const alloc = (t, w, h, smooth) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (hPack) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  };
  const draw = (w, h) => {
    gl.viewport(0, 0, w, h); gl.useProgram(hProg);
    gl.uniform2f(HU.uRes, glc.width, glc.height); gl.uniform2f(HU.uCenter, L.cx * L.gs, L.cy * L.gs); gl.uniform1f(HU.uR, L.R * L.gs);
    gl.uniform1f(HU.uPortrait, L.portrait ? 1 : 0); gl.uniform2f(HU.uBake, w, h); gl.uniform1f(HU.uPack, hPack ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const k = Math.min(1, 1600 / glc.width), w = Math.round(glc.width * k), h = Math.round(glc.height * k);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, hFbo);
  alloc(hTex, w, h, !hPack); draw(w, h);
  hE = HM * 1.5 / (w / glc.width * L.R * L.gs);                                   // a texel and a half, in window radii
  const sw = 256, sh = Math.max(2, Math.round(256 * h / w)), st = gl.createTexture(); alloc(st, sw, sh, false); draw(sw, sh);
  while (gl.getError()) { /* start clean */ }
  hmap = new Float32Array(sw * sh); hW = sw; hH = sh;
  if (hPack) { const b = new Uint8Array(sw * sh * 4); gl.readPixels(0, 0, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, b); for (let i = 0; i < sw * sh; i++) hmap[i] = (b[i * 4] + b[i * 4 + 1] / 255) / 255 * (ZMAX - ZMIN) + ZMIN; }
  else { const b = new Float32Array(sw * sh * 4); gl.readPixels(0, 0, sw, sh, gl.RGBA, gl.FLOAT, b); for (let i = 0; i < sw * sh; i++) hmap[i] = b[i * 4]; }
  if (gl.getError()) hmap = null;                                                  // could not read it back: the swarm treats the ground as flat
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(st);
  if (!hPack) { gl.bindTexture(gl.TEXTURE_2D, hTex); gl.generateMipmap(gl.TEXTURE_2D); }
  gl.activeTexture(gl.TEXTURE0);
}
// The ground itself is a picture rendered in 3D (blender/ruin.py), with a second picture giving the height of everything in it.
// Until both have loaded, or if they never do, the page falls back to the desert drawn by the shader.
// The canvas stays hidden until the plate is in (a still of the ground stands behind it, see #stage in window.css), so the page never shows an empty screen.
const showStage = () => stage.classList.add('on');
setTimeout(showStage, 9000);                    // whatever happens to the pictures, the canvas is shown in the end
function uploadPlate(im, hi) {
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, plate.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, plate.htex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hi);
  gl.activeTexture(gl.TEXTURE0);
}
function loadPlate() {
  if (!gl || /[?&]noplate/.test(location.search)) { showStage(); return; }
  const im = new Image(), hi = new Image(); let n = 0;
  const done = () => {
    if (++n < 2) return;
    try {
      const c = document.createElement('canvas'); c.width = 350; c.height = Math.round(350 * hi.naturalHeight / hi.naturalWidth);
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(hi, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height).data; plate.hm = new Float32Array(c.width * c.height); plate.hw = c.width; plate.hh = c.height;
      for (let i = 0; i < plate.hm.length; i++) plate.hm[i] = d[i * 4] / 255 * (PL.Z1 - PL.Z0) + PL.Z0;
      uploadPlate(im, hi);
      plate.w = im.naturalWidth; plate.im = im; plate.hi = hi; plate.hx = x; plate.on = true; if (!PHONE || S.started) loadStates();      // a phone fetches the breakable pieces once the visitor is in (startBuild)
    } catch (e) { console.warn('ground plate not used:', e.message); gl.activeTexture(gl.TEXTURE0); }
    requestAnimationFrame(() => requestAnimationFrame(showStage));      // once a frame with the plate in it has been drawn
  };
  im.onload = hi.onload = done; im.onerror = hi.onerror = showStage;
  im.src = BASE + (PHONE ? 'plate-m.webp' : 'plate.jpg') + VQ; hi.src = BASE + 'height.png' + VQ;      // a phone gets the same picture at the same size, a third of the weight
}
loadPlate();
// Pieces of the ground that change (a jar broken, a lid slid aside) were each rendered in every state they can be in. Setting a state
// pastes that render into the plate, and its heights into the height map, so the change is part of the ground and lit like the rest of it.
const SPR_LIFT = 0.22;                           // a flying piece is drawn a little brighter than its picture, as the ground shader does to the plate
const ST = { ready: false, cur: {}, box: {}, im: null, hi: null, c: null, hc: null, t: null, sp: null, rubble: [], alpha: {} };
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let statesAsked = false;
function loadStates() {
  if (statesAsked || !plate.on) return; statesAsked = true;
  if (typeof STATES === 'undefined' || STATES.w !== plate.w) return;
  const ims = ['states.webp', 'states_h.png'].map(f => { const i = new Image(); i.src = BASE + f + VQ; return i; }); let n = 0;
  const done = () => {
    if (++n < 2) return;
    // both pictures are kept decoded, so the first blow lands as fast as the rest
    if (window.createImageBitmap) Promise.all([ims[0], plate.im, ims[1], plate.hi].map(i => createImageBitmap(i))).then(b => go(...b), () => go(ims[0], plate.im, ims[1], plate.hi)); else go(ims[0], plate.im, ims[1], plate.hi);
  };
  const go = (a, pl, ah, ph) => {
    try {
      ST.im = a; ST.pl = pl; ST.hi = ah; ST.ph = ph; ST.c = mkc(2, 2); ST.hc = mkc(2, 2); ST.t = mkc(2, 2); ST.sp = mkc(2, 2);
      for (const name in STATES.items) {
        let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
        for (const k in STATES.items[name]) { const [x, y, w, h] = STATES.items[name][k]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); }
        ST.box[name] = [x0, y0, x1 - x0, y1 - y0];
      }
      ST.ready = true;
      { const name = Object.keys(ST.box).find(n => !ST.cur[n] && STATES.items[n][1]);                 // one change made and unmade now, while the visitor is still at the door, so the first real one is instant
        if (name) { ST.cur[name] = 1; repaint(...ST.box[name]); ST.cur[name] = 0; repaint(...ST.box[name]); } }
      for (const name in ST.cur) if (ST.cur[name]) repaint(...ST.box[name]);
    } catch (e) { console.warn('ground states not used:', e.message); }
  };
  for (const i of ims) i.onload = done;
}
// A piece that breaks bit by bit is stored as a chain: whole, cracked (1), then one small change per bit knocked off, lowest bit first.
function chain(name, k) {
  if (!k) return []; if (!(STATES.pieces && STATES.pieces[name])) return [k];
  const out = [1]; let acc = 0; for (let b = 0, m = k - 1; m >> b; b++) if (m >> b & 1) { acc |= 1 << b; out.push(1 + acc); }
  return out;
}
function repaint(x, y, w, h, flat) {             // rebuild one box of the ground from the plate, whatever state each piece in it is in, and the rubble lying there
  if (!ST.ready || !gl) return;
  const PW = plate.im.naturalWidth, PH = plate.im.naturalHeight, x1 = Math.min(PW, (Math.ceil(x + w) + 1) & ~1), y1 = Math.min(PH, (Math.ceil(y + h) + 1) & ~1);
  x = Math.max(0, Math.floor(x) & ~1); y = Math.max(0, Math.floor(y) & ~1); w = x1 - x; h = y1 - y; if (w <= 0 || h <= 0) return;
  const c = ST.c, hc = ST.hc, t = ST.t; c.width = w; c.height = h; const q = c.getContext('2d'); q.drawImage(ST.pl, x, y, w, h, 0, 0, w, h);
  let hq = null; if (!flat) { hc.width = w / 2; hc.height = h / 2; hq = hc.getContext('2d'); hq.drawImage(ST.ph, x / 2, y / 2, w / 2, h / 2, 0, 0, w / 2, h / 2); }
  for (const name in ST.box) {
    const k = ST.cur[name], b = ST.box[name]; if (!k || b[0] >= x1 || b[0] + b[2] <= x || b[1] >= y1 || b[1] + b[3] <= y) continue;
    for (const kk of chain(name, k)) {
      const it = STATES.items[name][kk]; if (!it) continue; const [ix, iy, iw, ih, ax, ay] = it;
      q.drawImage(ST.im, ax, ay, iw, ih, ix - x, iy - y, iw, ih);
      if (hq) { t.width = iw / 2; t.height = ih / 2; const tq = t.getContext('2d'); tq.drawImage(ST.hi, ax / 2, ay / 2, iw / 2, ih / 2, 0, 0, iw / 2, ih / 2); tq.globalCompositeOperation = 'destination-in'; tq.drawImage(ST.im, ax, ay, iw, ih, 0, 0, iw / 2, ih / 2); hq.drawImage(t, (ix - x) / 2, (iy - y) / 2); }
    }
  }
  for (const r of ST.rubble) {                   // bits that were knocked off and came to rest: part of the ground now, with a shadow on the sand
    if (r.x + r.m < x || r.x - r.m > x1 || r.y + r.m < y || r.y - r.m > y1) continue; const [, , rw, rh, ax, ay] = r.p;
    q.save(); q.translate(r.x - x, r.y - y); q.rotate(r.rot); q.shadowColor = 'rgba(22,11,3,.62)'; q.shadowBlur = 4; q.shadowOffsetX = 3; q.shadowOffsetY = 3.4; q.drawImage(ST.im, ax, ay, rw, rh, -rw / 2, -rh / 2, rw, rh); q.restore();
  }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, plate.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  if (!flat) {
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, plate.htex); gl.texSubImage2D(gl.TEXTURE_2D, 0, x / 2, y / 2, gl.RGBA, gl.UNSIGNED_BYTE, hc);
    const sc = plate.hw / plate.hi.naturalWidth, gx = Math.floor(x / 2 * sc), gy = Math.floor(y / 2 * sc), gw = Math.min(plate.hw - gx, Math.ceil(w / 2 * sc) + 1), gh = Math.min(plate.hh - gy, Math.ceil(h / 2 * sc) + 1);
    plate.hx.drawImage(hc, x / 2 * sc, y / 2 * sc, w / 2 * sc, h / 2 * sc);                    // and the coarse copy the page itself reads heights from
    const d = plate.hx.getImageData(gx, gy, gw, gh).data;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) plate.hm[(gy + j) * plate.hw + gx + i] = d[(j * gw + i) * 4] / 255 * (PL.Z1 - PL.Z0) + PL.Z0;
  }
  gl.activeTexture(gl.TEXTURE0);
}
function setState(name, k) { ST.cur[name] = k; if (ST.ready && ST.box[name]) repaint(...ST.box[name]); }
const pxu = () => plate.im.naturalWidth / (2 * PL.XW);                       // plate pixels to one unit of ground
function pieceAlpha(name, i) {                   // the cut-out of one bit, kept for telling whether the pointer is on it
  const key = name + i; if (ST.alpha[key]) return ST.alpha[key];
  const p = STATES.pieces[name][i], c = mkc(p[2], p[3]), q = c.getContext('2d'); q.drawImage(ST.im, p[4], p[5], p[2], p[3], 0, 0, p[2], p[3]);
  const d = q.getImageData(0, 0, p[2], p[3]).data, a = new Uint8Array(p[2] * p[3]); for (let j = 0; j < a.length; j++) a[j] = d[j * 4 + 3];
  return ST.alpha[key] = a;
}
function pieceAt(name, ux, uy, mask) {           // the bit still in place under the pointer; failing that, the nearest one left
  const ps = STATES.pieces[name], k = pxu(), px = ((L.portrait ? uy : ux) + PL.XW) * k, py = ((L.portrait ? ux : uy) + PL.YH) * k; let best = -1, bd = 1e9;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i]; if (!p || mask >> i & 1) continue; const lx = Math.floor(px - p[0]), ly = Math.floor(py - p[1]);
    if (lx >= 0 && ly >= 0 && lx < p[2] && ly < p[3] && pieceAlpha(name, i)[ly * p[2] + lx] > 60) return i;
    const d = Math.hypot(px - p[0] - p[2] / 2, py - p[1] - p[3] / 2); if (d < bd) { bd = d; best = i; }
  }
  return best;
}
function clearAt(x, y) {                         // a patch of open, level ground at this point on screen: nothing standing on it, no rubble already there
  if (x * x + y * y < 1.75) return false; const ix = L.portrait ? y : x, iy = L.portrait ? x : y, k = pxu(), px = (ix + PL.XW) * k, py = (iy + PL.YH) * k; let lo = 9, hi = -9;
  for (let i = 0; i < 9; i++) { const a = i * 0.785, r = i ? 0.12 : 0, z = plateZ(ix + Math.cos(a) * r, iy + Math.sin(a) * r); lo = Math.min(lo, z); hi = Math.max(hi, z); }
  if (hi - lo > 0.075) return false;
  for (const r of ST.rubble) if (Math.hypot(r.x - px, r.y - py) < 0.13 * k) return false;
  return true;
}
function knock(name, i, ux, uy) {                // bit i comes away from the blow: the very picture of it lifts off, tumbles and lands on open ground
  const p = STATES.pieces[name][i], k = pxu(), wx = (p[0] + p[2] / 2) / k - PL.XW, wy = (p[1] + p[3] / 2) / k - PL.YH, cx = L.portrait ? wy : wx, cy = L.portrait ? wx : wy;
  const d = Math.hypot(cx - ux, cy - uy), a0 = d < 0.015 ? Math.random() * TAU : Math.atan2(cy - uy, cx - ux); let a = a0, far = 0.34;
  pick: for (const j of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5]) for (const q of [0.3, 0.4, 0.5, 0.62]) {
    const aa = a0 + j * 0.5 + (Math.random() - 0.5) * 0.3, dd = q + Math.random() * 0.05;
    if (clearAt(cx + Math.cos(aa) * dd, cy + Math.sin(aa) * dd)) { a = aa; far = dd; break pick; }
  }
  const vz = 1.75 + Math.random() * 0.5, v = far / (0.2522 * vz + 0.028);       // thrown so that, after its one bounce and a short skid, it stops there
  const b = { spr: p, pts: [], x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 0.03, vz, rot: 0, vr: (Math.random() - 0.5) * 9, tilt: 0, vt: 0, col: '', solid: true, delay: 0, life: 0, max: 40 };
  if (reduced) { b.x += Math.cos(a) * far; b.y += Math.sin(a) * far; b.rot = a; settle(b); } else bodies.push(b);
  return [cx, cy];
}
function settle(b) {                             // where it stops, it is painted into the ground and lit like everything else there
  if (b.x * b.x + b.y * b.y < 1.0 || ST.rubble.length >= 70) return;
  const k = pxu(), m = Math.hypot(b.spr[2], b.spr[3]) / 2 + 10, r = { p: b.spr, x: Math.round(((L.portrait ? b.y : b.x) + PL.XW) * k), y: Math.round(((L.portrait ? b.x : b.y) + PL.YH) * k), rot: b.rot, m };
  ST.rubble.push(r); repaint(r.x - m, r.y - m, 2 * m, 2 * m, true);
}
function plateZ(wx, wy) { return plate.hm[(clamp((wy / (2 * PL.YH) + 0.5) * plate.hh, 0, plate.hh - 1) | 0) * plate.hw + (clamp((wx / (2 * PL.XW) + 0.5) * plate.hw, 0, plate.hw - 1) | 0)]; }
function plateAt(x, y) {                        // for a spot on the ground: where it sits in the plate, and how high it is
  const px = L.portrait ? y : x, py = L.portrait ? x : y; let wx = px, wy = py, z = 0;
  for (let i = 0; i < 3; i++) { z = plateZ(wx, wy); const k = 1 - z / PL.D; wx = px / k; wy = py / k; }
  return [wx, wy, z];
}
function tallAt(x, y) {                         // is something standing here that a flow has to go round: a block, a column
  if (!plate.on || x * x + y * y < 1.5) return null;
  const e = 0.035, z0 = plateAt(x, y)[2], gx = (plateAt(x + e, y)[2] - plateAt(x - e, y)[2]) / (2 * e), gy = (plateAt(x, y + e)[2] - plateAt(x, y - e)[2]) / (2 * e), g = Math.hypot(gx, gy);
  let lo = z0; for (let i = 0; i < 4; i++) lo = Math.min(lo, plateAt(x + Math.cos(i * 1.57) * 0.13, y + Math.sin(i * 1.57) * 0.13)[2]);
  return g > 1.7 || z0 - lo > 0.07 ? [gx / (g || 1), gy / (g || 1)] : null;
}
function groundZ(x, y) {
  if (!hmap || x * x + y * y < 1) return 0;
  const u = ((x * L.R + L.cx) / L.W - 0.5) / HM + 0.5, v = ((y * L.R + L.cy) / L.H - 0.5) / HM + 0.5;
  return hmap[clamp(Math.floor((1 - v) * hH), 0, hH - 1) * hW + clamp(Math.floor(u * hW), 0, hW - 1)];
}
function lift(x, y, z) {                        // where a spot on the ground shows on screen: high ground leans away from the eye
  if (plate.on) {
    let [wx, wy, zz] = plateAt(x, y); const s = zz / (PL.D - zz); wx -= (L.portrait ? S.camy : S.camx) * s; wy -= (L.portrait ? S.camx : S.camy) * s;
    return L.portrait ? [wy, wx] : [wx, wy];
  }
  const k = (z === undefined ? groundZ(x, y) : z) / CAMD; return [(x - S.camx * k) / (1 - k), (y - S.camy * k) / (1 - k)];
}
function liftAt(x, y, zz) {                      // the same, for something carried at a height of its own over that spot
  const px = L.portrait ? y : x, py = L.portrait ? x : y, k = 1 - zz / PL.D, s = zz / (PL.D - zz), wx = px / k - (L.portrait ? S.camy : S.camx) * s, wy = py / k - (L.portrait ? S.camx : S.camy) * s;
  return L.portrait ? [wy, wx] : [wx, wy];
}
function unlift(x, y) {                         // and back: the spot of ground under a point on the screen
  if (plate.on) {
    const qx = L.portrait ? y : x, qy = L.portrait ? x : y, cx = L.portrait ? S.camy : S.camx, cy = L.portrait ? S.camx : S.camy; let wx = qx, wy = qy, z = 0;
    for (let i = 0; i < 3; i++) { z = plateZ(wx, wy); const s = z / (PL.D - z); wx = qx + cx * s; wy = qy + cy * s; }
    const k = 1 - z / PL.D; return L.portrait ? [wy * k, wx * k] : [wx * k, wy * k];
  }
  let px = x, py = y; for (let i = 0; i < 3; i++) { const k = groundZ(px, py) / CAMD; px = x + (S.camx - x) * k; py = y + (S.camy - y) * k; }
  return [px, py];
}
if (!gl) { paneC.className = leadC.className = 'flat'; stage.insertBefore(leadC, fxc); stage.insertBefore(paneC, leadC); glc.style.display = 'none'; }

/* ---------- canvases the shader reads ---------- */
function panePath(c, p, k, ox, oy, scale) {
  c.beginPath();
  for (let i = 0; i < p.pts.length; i++) {
    let x = p.pts[i][0], y = p.pts[i][1];
    if (scale) { x = p.cx + (x - p.cx) * scale; y = p.cy + (y - p.cy) * scale; }
    if (i) c.lineTo(ox + x * k, oy + y * k); else c.moveTo(ox + x * k, oy + y * k);
  }
  c.closePath();
}
function paintPane(p) { panePath(pctx, p, L.R, L.cx, L.cy); pctx.fillStyle = pctx.strokeStyle = p.col; pctx.fill(); pctx.lineWidth = 1.5; pctx.lineJoin = 'round'; pctx.stroke(); }
function erasePane(p) { pctx.globalCompositeOperation = 'destination-out'; panePath(pctx, p, L.R, L.cx, L.cy); pctx.fill(); pctx.lineWidth = 2.5; pctx.stroke(); pctx.globalCompositeOperation = 'source-over'; }
function uploadPane(p) {
  if (!gl) return;
  const x = clamp(Math.floor(L.cx + p.bb[0] * L.R) - 3, 0, L.W), y = clamp(Math.floor(L.cy + p.bb[1] * L.R) - 3, 0, L.H);
  const w = clamp(Math.ceil(L.cx + p.bb[2] * L.R) + 3, 0, L.W) - x, h = clamp(Math.ceil(L.cy + p.bb[3] * L.R) + 3, 0, L.H) - y;
  if (w <= 0 || h <= 0) return;
  const d = pctx.getImageData(x, y, w, h);
  gl.bindTexture(gl.TEXTURE_2D, paneTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.data.buffer));
  mipDirty = true;
}
function rebuildPanes() {
  pctx.clearRect(0, 0, L.W, L.H);
  for (const g of groups) for (const p of g.panes) if (p.state === 'set') paintPane(p);
  if (!gl) return;
  gl.bindTexture(gl.TEXTURE_2D, paneTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paneC); mipDirty = true;
}
function arcText(c, str, mid, r, size, ox, oy) {   // lettering painted along the band, readable all the way round
  c.font = `600 ${size.toFixed(1)}px "Cormorant Garamond", Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const chars = [...str], widths = chars.map(ch => c.measureText(ch).width + size * 0.2), total = widths.reduce((a, b) => a + b, 0);
  const flip = Math.sin(mid) > 0.2; let a = flip ? mid + total / 2 / r : mid - total / 2 / r;
  chars.forEach((ch, i) => {
    const w = widths[i], ca = flip ? a - w / 2 / r : a + w / 2 / r;
    c.save(); c.translate(ox + Math.cos(ca) * r, oy + Math.sin(ca) * r); c.rotate(flip ? ca - Math.PI / 2 : ca + Math.PI / 2); c.fillText(ch, 0, 0); c.restore();
    a += flip ? -w / r : w / r;
  });
}
function rebuildLead() {                        // red = came, green = paint
  const s = L.gs, k = L.R * s, ox = L.cx * s, oy = L.cy * s, cw = L.cw * s, w = leadC.width, h = leadC.height;
  lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.globalCompositeOperation = 'source-over';
  if (gl) { lctx.fillStyle = '#000'; lctx.fillRect(0, 0, w, h); lctx.globalCompositeOperation = 'lighter'; } else lctx.clearRect(0, 0, w, h);
  lctx.strokeStyle = gl ? '#f00' : '#08090c'; lctx.lineJoin = lctx.lineCap = 'round'; lctx.lineWidth = cw;
  for (const g of groups) for (const p of g.panes) { panePath(lctx, p, k, ox, oy); lctx.lineWidth = p.thin ? cw * 0.62 : cw; lctx.stroke(); }
  const ring = (r, lw) => { lctx.beginPath(); lctx.arc(ox, oy, r * k, 0, TAU); lctx.lineWidth = lw; lctx.stroke(); };
  ring(RM, cw * 1.25); ring(R0, cw * 1.7); ring(R1, cw * 1.6); ring(R2, cw * 1.35); ring(RING_C, RING_W * k);
  lctx.lineWidth = cw * 2; lctx.beginPath();
  for (let i = 0; i < 5; i++) { const a = A0 + i * TAU / 5; lctx.moveTo(ox + Math.cos(a) * R0 * k, oy + Math.sin(a) * R0 * k); lctx.lineTo(ox + Math.cos(a) * R3 * k, oy + Math.sin(a) * R3 * k); }
  lctx.stroke();
  lctx.lineWidth = cw * 2.6; lctx.strokeRect(0, 0, w, h);
  lctx.fillStyle = gl ? '#0f0' : '#1a130b';
  SECTIONS.forEach((sec, i) => arcText(lctx, sec.label.toUpperCase(), A0 + (i + 0.5) * TAU / 5, (R1 + R2) / 2 * k, 0.06 * k, ox, oy));
  const ink = a => gl ? `rgb(0,${a},0)` : `rgba(26,19,11,${(a / 255).toFixed(2)})`, am = RM * k;      // the angel's painted detail: face, hair, quills, folds
  for (const [w, a, fill, f] of ANGEL.paint) {
    lctx.beginPath(); for (let i = 0; i < f.length; i += 2) { if (i) lctx.lineTo(ox + f[i] * am, oy + f[i + 1] * am); else lctx.moveTo(ox + f[i] * am, oy + f[i + 1] * am); }
    if (fill) { lctx.closePath(); lctx.fillStyle = ink(a); lctx.fill(); } else { lctx.strokeStyle = ink(a); lctx.lineWidth = Math.max(1.1 * s, w * am); lctx.stroke(); }
  }
  if (!gl) return;
  gl.bindTexture(gl.TEXTURE_2D, leadTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, leadC); gl.generateMipmap(gl.TEXTURE_2D);
}
/* A phone that can't draw the glass smoothly gets it in fewer pixels, a step at a time. If a step doesn't help and the pace is about
   30 frames a second, that is low power mode holding the browser back, not the glass: the step is taken back and the matter is closed. */
const pace = { q: 1, n: 0, sum: 0, was: 0, stop: !PHONE, at: 0 };
const glassScale = () => clamp(Math.min(L.dpr, Math.sqrt(3.2e6 / (L.W * L.H))), 0.75, 2) * pace.q;
function regrade(q) {
  pace.q = q; L.gs = glassScale();
  glc.width = leadC.width = Math.round(L.W * L.gs); glc.height = leadC.height = Math.round(L.H * L.gs); rebuildLead();
}
function keepPace(dt) {
  if (pace.stop || !gl || gl.isContextLost() || !S.started || !plate.on || dt > 1) return;      // a gap that long is a phone that was put away
  if (++pace.n <= 10) return;                       // the first frames after a change are not typical
  pace.sum += Math.min(dt, 0.25); if (pace.n < 55 && pace.sum < 1.5) return;
  const avg = pace.sum / (pace.n - 10); pace.n = pace.sum = 0;
  if (pace.was && avg > pace.was * 0.9 && avg < 0.04) { pace.stop = true; regrade(pace.q / 0.8); return; }
  pace.was = 0; if (avg < 0.025) return;
  if (pace.q < 0.6) { pace.stop = true; return; }
  pace.was = avg; regrade(pace.q * 0.8);
}
function layout() {
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  Object.assign(L, { W, H, dpr }); L.gs = glassScale();
  const upright = W < H; if (upright !== L.portrait) { look.x = look.y = look.vx = look.vy = 0; look.id = null; look.on = false; }
  L.portrait = upright;                              // the screen's shape decides, not its width; window.css (#stage) says the same
  L.R = L.portrait ? Math.min(W * 0.42, H * 0.27) : Math.max(Math.min(W * 0.213, H * 0.345), Math.min(W * 0.144, H * 0.375));      // the last pair keeps the ground reaching both sides of a long low screen
  L.cx = W / 2; L.cy = H * (L.portrait ? 0.4 : 0.435);
  L.x0 = -L.cx / L.R; L.x1 = (W - L.cx) / L.R; L.y0 = -L.cy / L.R; L.y1 = (H - L.cy) / L.R;
  L.cw = Math.max(3.6, L.R * 0.0105);
  glc.width = leadC.width = Math.round(W * L.gs); glc.height = leadC.height = Math.round(H * L.gs);
  fxc.width = Math.round(W * dpr); fxc.height = Math.round(H * dpr); paneC.width = W; paneC.height = H; L.hs = W < 700 ? 1 : 0.5; heatCv.width = Math.ceil(W * L.hs); heatCv.height = Math.ceil(H * L.hs); heatLive = true;
  bakeHeights();
  if (!groups.length) return;
  makeField(S.done ? 'set' : 'empty');             // the field depends on the screen's shape
  queue = queue.filter(p => !p.dead); openPanes = openPanes.filter(p => !p.dead);
  for (const g of groups.slice(11)) {
    if (S.done) { g.state = 'lit'; g.lit = g.litTarget = 1; }
    else if (S.started) { g.state = 'building'; g.lit = g.litTarget = 0; for (const p of g.panes) p.queued = true; queue.push(...g.panes); }
  }
  recount(); rebuildPanes(); rebuildLead(); lookLimits();
}

/* ---------- hud ---------- */
const countEl = $('#count'), barEl = $('#progress i'), hintEl = $('#hint'), panel = $('#panel');
function log(msg, force) {                    // the build no longer prints a running log; this only keeps the time of the last event
  if (!force && T - lastLog < 0.26) return; lastLog = T; S.activeAt = T;
}
const lookEl = $('#look'), finger = matchMedia('(pointer:coarse)').matches; let lookTimer = 0;
function lookLimits() {                          // far enough each way to bring everything that answers to a touch clear of the edges, the top bar and the cards, and never past the ground
  look.x0 = look.x1 = look.y0 = look.y1 = 0; if (!plate.on) return;
  let a = 9, b = -9, c = 9, d = -9; const { W, H, R, cx, cy } = L, hand = $('#hand').getBoundingClientRect(), free = L.portrait ? 0.3 * R : 0;
  for (const s of SPOTS) { const k = 1 - s.z / PL.D, x = (L.portrait ? s.y : s.x) / k, y = (L.portrait ? s.x : s.y) / k, r = Math.max(s.r, 0.2); a = Math.min(a, x - r); b = Math.max(b, x + r); c = Math.min(c, y - r); d = Math.max(d, y + r); }
  const gx = ((L.portrait ? PL.YH : PL.XW) - 0.08) * R, gy = ((L.portrait ? PL.XW : PL.YH) - 0.08) * R, far = (need, room) => clamp(Math.max(need, free), 0, Math.max(0, room));
  look.x1 = far(14 - cx - a * R, gx - cx); look.x0 = -far(cx + b * R - W + 14, gx - W + cx);
  look.y1 = far(66 - cy - c * R, gy - cy); look.y0 = -far(cy + d * R - (hand.height ? hand.top : H) + 12, gy - H + cy);
}
const lookRoom = () => look.x1 - look.x0 + look.y1 - look.y0;
function lookHome() { look.vx = look.vy = look.nudge = 0; look.id = null; look.on = false; look.home = true; clearTimeout(lookTimer); lookEl.classList.remove('on'); }
function lookHint(ms) {                          // says it once, with a small nudge of the scene to show it gives; the first drag puts it away for good
  clearTimeout(lookTimer); if (look.seen) return;
  lookTimer = setTimeout(() => { if (!S.done || S.sel >= 0 || look.seen || !(L.portrait || finger)) return; lookLimits(); if (lookRoom() < 60) return; lookEl.classList.add('on'); if (!reduced && look.y1 > 40) look.nudge = 1e-3; }, ms);
}
function lookStep(dt) {
  if (look.on) { S.activeAt = T; return; }
  if (look.home) {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6); look.x -= look.x * k; look.y -= look.y * k;
    if (Math.abs(look.x) + Math.abs(look.y) < 0.4) { look.x = look.y = 0; look.home = false; } else S.activeAt = T;
    return;
  }
  if (look.nudge) { look.nudge += dt / 1.3; if (look.nudge >= 1 || look.id !== null) look.nudge = 0; look.y = look.nudge ? 30 * Math.sin(Math.PI * look.nudge) ** 2 : look.id === null ? 0 : look.y; S.activeAt = T; return; }
  const tx = clamp(look.x, look.x0, look.x1), ty = clamp(look.y, look.y0, look.y1), out = 1 - Math.exp(-dt * 12), slow = Math.exp(-dt * 4);
  if (look.id !== null || (!look.vx && !look.vy && tx === look.x && ty === look.y)) return;
  S.activeAt = T;                                 // let go: it glides on a little, and comes back if it was pulled past the end
  look.x += look.vx * dt + (tx - look.x) * out; look.y += look.vy * dt + (ty - look.y) * out;
  look.vx *= tx === look.x ? slow : slow * slow * slow; look.vy *= ty === look.y ? slow : slow * slow * slow;
  if (Math.hypot(look.vx, look.vy) < 4) { look.vx = look.vy = 0; if (Math.abs(tx - look.x) < 0.3) look.x = tx; if (Math.abs(ty - look.y) < 0.3) look.y = ty; }
}
const id2 = n => String(n).padStart(2, '0');
const pan = ux => clamp((L.cx + look.x + ux * L.R) / L.W * 2 - 1, -1, 1) * 0.8;
function hud() {
  countEl.textContent = `${S.setTotal} / ${S.total} panes · ${flows.length} filling`;
  barEl.style.width = (S.total ? S.setTotal / S.total * 100 : 0) + '%';
  barEl.style.opacity = S.setTotal >= S.total ? 0 : 1;
  const idle = S.done && S.setTotal >= S.total && T - S.activeAt > 5;
  countEl.classList.toggle('idle', idle);
}
const TEASE = ['Student, founder, and builder of my own tools.', 'Ads for Florida tree companies, billed per shown estimate.', 'Software I built for myself, and websites for clients.', 'Notes from building for tree companies.', 'LinkedIn or email. Both come straight to me.'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V'], handEl = $('#hand');
let drag = null, cardUp = -1e9;                 // cardUp: when a finger or the mouse last let go of a card
function playCard(k) {
  if (S.sel === k) { closeSection(); return; }
  const g = groups[1 + k]; if (!S.started || !(S.done || g.state === 'lit')) return;
  openSection(k, ...polar((R0 + R1) / 2, (g.a0 + g.a1) / 2));
}
const navBtns = SECTIONS.map((s, k) => {              // one card for each section, face down until its glass is lit
  const [h, sat, l] = HUES[PAL.petals[k]], b = document.createElement('button');
  b.type = 'button'; b.className = 'card locked'; b.setAttribute('aria-label', s.label);
  b.style.setProperty('--i', k - 2); b.style.setProperty('--tint', hsl(h, sat + 12, l + 4)); b.style.setProperty('--tint2', hsl(h + 16, sat + 12, l + 26)); b.style.setProperty('--tint3', hsl(h - 12, sat, l - 18));
  b.innerHTML = `<span class="in"><span class="face"><span class="cin"><span class="art"></span><span class="name">${s.label}</span><span class="txt">${TEASE[k]}</span><span class="num">${ROMAN[k]}</span></span></span><span class="back"><span class="cin"><b>ZS</b></span></span></span>`;
  handEl.appendChild(b);
  const live = () => !b.classList.contains('locked') && S.sel !== k;
  const letGo = () => { b.classList.remove('held'); for (const v of ['--dx', '--dyy', '--tilt']) b.style.removeProperty(v); };
  b.addEventListener('pointerenter', () => { if (live() && !drag) { Snd.hover(); S.hover = groups[1 + k]; } });
  b.addEventListener('pointerleave', () => { if (S.hover === groups[1 + k]) S.hover = null; });
  b.addEventListener('pointerdown', e => { if (!live()) return; Snd.unlock(); drag = { k, x: e.clientX, y: e.clientY, moved: 0 }; b.setPointerCapture(e.pointerId); b.classList.add('held'); });
  b.addEventListener('pointermove', e => {
    if (!drag || drag.k !== k) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    b.style.setProperty('--dx', dx + 'px'); b.style.setProperty('--dyy', dy + 'px'); b.style.setProperty('--tilt', clamp((e.movementX || 0) * 1.4, -16, 16) + 'deg');
  });
  b.addEventListener('pointerup', e => {              // a tap plays the card; so does carrying it up onto the board
    if (!drag || drag.k !== k) return; const d = drag; drag = null; cardUp = e.timeStamp; letGo();
    if (d.moved < 8 || e.clientY - d.y < -70) playCard(k);
  });
  b.addEventListener('pointercancel', () => { drag = null; letGo(); });
  b.addEventListener('click', e => { if (e.detail === 0) { Snd.unlock(); playCard(k); } });   // keyboard
  return b;
});
function syncNav() {
  navBtns.forEach((b, k) => {
    const g = groups[1 + k], locked = !(S.started && (S.done || g.state === 'lit')), was = b.classList.contains('locked');
    b.classList.toggle('locked', locked); b.classList.toggle('sel', S.sel === k); b.classList.toggle('hot', S.hover === g && S.sel < 0);
    if (was && !locked) { b.classList.remove('dealt'); void b.offsetWidth; b.classList.add('dealt'); }
  });
}
function openSection(k, ox, oy) {
  const g = groups[1 + k];
  if (!S.started || !(S.done || g.state === 'lit') || S.sel === k) return;
  if (S.sel >= 0) closeSection(true);
  S.sel = k; g.hold = true;
  shatter(g.panes, ox, oy);
  const [h, s, l] = HUES[PAL.petals[k]], m = (g.a0 + g.a1) / 2;
  panel.style.setProperty('--tint', hsl(h, s, l));
  panel.dataset.side = Math.cos(m) > 0.2 ? 'left' : 'right';
  $('#panelBody').innerHTML = `<p class="eyebrow">Card ${ROMAN[k]} of V</p>` + SECTIONS[k].html;
  hintEl.classList.remove('on'); lookHome();
  clearTimeout(panelTimer);
  panelTimer = setTimeout(() => { panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); $('#panel .pin').scrollTop = 0; Snd.open(PETAL_NOTES[k]); }, 430);
  syncNav();
}
function closeSection(quiet) {
  if (S.sel < 0) return;
  const g = groups[1 + S.sel]; g.hold = false; g.reglazeAt = T + 0.25; S.sel = -1;
  clearTimeout(panelTimer); panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true');
  if (!quiet) { Snd.ui(); lookHint(1500); }
  syncNav();
}

/* ---------- how the glass comes in ----------
   The vault under the window fills with molten glass. Seen down through the empty leadwork it is a lake of
   dark crust and glowing cracks. It swells up under one opening after another, wells into it, and cools
   there into that pane's colour. */
let flows = [], cooling = [];
function launch(pc, delay) { flows.push({ pc, t: -delay, st: 'rise', fill: 0 }); }
function landPiece(pc) {                         // the pool fills its pane and sets
  const p = pc.pane, g = p.g; pc.placed = true; pc.t = 0; p.placed++; M.pieces++;
  if (p.placed < p.pieces.length) return;
  p.pieces = null; openPanes = openPanes.filter(o => o !== p);
  if (gl) { p.state = 'set'; paintPane(p); uploadPane(p); } else { p.state = 'setting'; p.t = 0; setting.push(p); }
  g.setCount++; S.setTotal++;
  if (!reduced) cooling.push({ p, t: 0 });
  if (S.done || S.setTotal % 2 === 0) Snd.tick(pan(p.cx), Math.min(Math.hypot(p.cx, p.cy), 1.4) * 5 + Math.random() * 3);   // every other pane while the whole window is filling, so the ticks stay a patter and not a buzz
  log(`<b>lava</b> cooled to ${p.hue} → ${g.name} ${g.setCount}/${g.panes.length}`);
  if (g.setCount >= g.panes.length && g.state === 'building') { g.state = 'solder'; g.solderT = 0; Snd.hiss(g.kind === 'center' ? 0 : pan(p.cx * 0.6)); log(`<b>glass</b> sealing ${g.name}`, true); }
}
const stale = pc => pc.pane.dead || !pc.pane.pieces || pc.pane.pieces.indexOf(pc) < 0;      // its pane was broken while the lava was on the way
function updateFlows(dt) {
  for (const c of cooling) c.t += dt; if (cooling.length) cooling = cooling.filter(c => c.t < COOL && c.p.state !== 'empty');
  for (const f of flows) {
    f.t += dt; if (stale(f.pc)) { f.dead = true; continue; } if (f.t < 0) continue;
    if (f.st === 'rise') { if (f.t >= 0.5) { f.st = 'pool'; f.t = 0; if (!reduced && Math.random() < 0.3) spit(f.pc.cx, f.pc.cy, 2); } }      // the lake swells under the opening, then breaks into it
    else { f.fill = Math.min(1, f.t / 0.42); if (f.fill >= 1) { landPiece(f.pc); f.dead = true; } }
  }
  flows = flows.filter(f => !f.dead);
}
function spit(x, y, n) {                         // sparks thrown up off the flow
  const [lx, ly] = lift(x, y);
  for (let i = 0; i < n && sparks.length < 140; i++) sparks.push({ x: lx, y: ly, vx: (Math.random() - 0.5) * 0.6, vy: -0.2 - Math.random() * 0.5, life: 0, max: 0.3 + Math.random() * 0.45 });
}
const heatCss = (t, a) => { t = Math.max(0, t); const c = v => Math.round(255 * Math.min(1, v)), k = clamp((t - 0.08) / 0.54, 0, 1); return `rgba(${c(1.2 * k * k * (3 - 2 * k))},${c(1.25 * Math.pow(t, 2.8))},${c(0.7 * Math.pow(t, 6))},${a})`; };   // the same heat colours the ground shader uses
const COOL = 2.4;                                // seconds for a pane to lose its glow
function drawHeat() {                            // a small picture for the glass shader of which panes are hot, filling, or about to fill
  if (!heatTex) { heatTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, heatTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); }
  const live = cooling.length > 0 || flows.length > 0; if (!live && !heatLive) return; heatLive = live;
  const c = hctx, { R } = L, X = L.cx, Y = L.cy, b8 = v => Math.round(255 * clamp(v, 0, 1));
  c.setTransform(L.hs, 0, 0, L.hs, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, L.W, L.H);
  for (const co of cooling) {                          // set glass: hottest in the middle, the leads drawing the heat out of its edges first
    const p = co.p, u = co.t / COOL, hc = 0.97 * Math.pow(1 - u, 1.35), px = X + p.cx * R, py = Y + p.cy * R, g = c.createRadialGradient(px, py, 0, px, py, Math.max(1, p.rad * R * 1.1));
    g.addColorStop(0, `rgb(${b8(hc)},0,0)`); g.addColorStop(1, `rgb(${b8(hc * (0.82 - 0.3 * u))},0,0)`); panePath(c, p, R, X, Y); c.fillStyle = g; c.fill();
  }
  for (const f of flows) {
    if (f.t < 0) continue; const pc = f.pc, px = X + pc.cx * R, py = Y + pc.cy * R, rad = pc.pane.rad * R;
    c.save(); panePath(c, pc.pane, R, X, Y); c.clip();
    if (f.st === 'rise') { const k = f.t / 0.5; c.fillStyle = `rgb(0,0,${b8(k * k)})`; c.fillRect(px - rad * 1.2, py - rad * 1.2, rad * 2.4, rad * 2.4); }
    else {
      const pr = rad * 1.14 * Math.sqrt(f.fill);
      c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, rr = pr * (0.9 + 0.1 * Math.sin(a * 3 + pc.cx * 40) + 0.06 * Math.sin(a * 5 + pc.cy * 31)); if (i) c.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); else c.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
      c.closePath(); const g = c.createRadialGradient(px, py, 0, px, py, Math.max(1, pr)); g.addColorStop(0, 'rgb(0,255,255)'); g.addColorStop(0.7, 'rgb(0,255,255)'); g.addColorStop(1, 'rgb(0,150,255)'); c.fillStyle = g; c.fill();
    }
    c.restore();
  }
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, heatTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, heatCv); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
}
function drawFlows() {
  if (gl) return;                                // the shader shows hot glass itself; this is only for a browser without one
  const { R } = L, X = L.cx, Y = L.cy;
  const hotFill = (px, py, rad, tc, te, al) => { const g = fx.createRadialGradient(px, py, 0, px, py, Math.max(rad, 1)); g.addColorStop(0, heatCss(tc, al)); g.addColorStop(0.55, heatCss(tc * 0.6 + te * 0.4, al)); g.addColorStop(1, heatCss(te, al)); fx.fillStyle = g; fx.fill(); };
  fx.save(); fx.lineJoin = 'round'; fx.globalCompositeOperation = 'source-over'; fx.setLineDash([]);
  for (const c of cooling) {                           // glass just set: it loses its heat from the leads inward, yellow to orange to dull red, and its own colour comes through
    const p = c.p, u = c.t / 1.9, tc = 0.86 - 0.72 * u, te = tc - 0.18 - 0.12 * u;
    panePath(fx, p, R, X, Y); fx.globalAlpha = 1; hotFill(X + p.cx * R, Y + p.cy * R, p.rad * R * 1.15, tc, te, clamp(tc * 2.2 - 0.25, 0, 0.95));
  }
  for (const f of flows) {
    if (f.t < 0) continue; const pc = f.pc, px = X + pc.cx * R, py = Y + pc.cy * R, rad = pc.pane.rad * R;
    fx.save(); panePath(fx, pc.pane, R, X, Y); fx.clip();
    if (f.st === 'rise') { const k = f.t / 0.5; fx.globalCompositeOperation = 'lighter'; blob(px, py, rad * (0.7 + 0.9 * k), '255,104,26', 0.55 * k * k); }   // the lake brightening as it swells up under this opening
    else {                                             // then it wells in: a puddle spreading from the middle, hottest where it is deepest, a skin forming at its edge
      const pr = rad * 1.12 * Math.sqrt(f.fill);
      fx.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, rr = pr * (0.9 + 0.1 * Math.sin(a * 3 + pc.cx * 40) + 0.06 * Math.sin(a * 5 + pc.cy * 31)); if (i) fx.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); else fx.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
      fx.closePath(); fx.globalAlpha = 1; hotFill(px, py, pr, 0.9, 0.58, 0.97); fx.lineWidth = Math.max(1, R * 0.005); fx.strokeStyle = 'rgba(70,12,4,.8)'; fx.stroke();
    }
    fx.restore();
  }
  fx.restore();
}
function openPane(p) {                          // open an empty pane and let the lake rise into it
  if (S.lake < 0.8 || flows.length >= (L.portrait ? 64 : 110)) return false;
  const [cx, cy] = centroidOf(p.pts);
  p.pieces = [{ pane: p, poly: p.pts, cx, cy, placed: false, t: 0 }];
  p.placed = 0; p.state = 'open'; p.queued = false; openPanes.push(p);
  launch(p.pieces[0], Math.random() * 0.12);
  return true;
}
const motes = Array.from({ length: 7 }, (_, i) => ({ x: Math.random() * 6 - 3, y: Math.random() * 5 - 2, r: 0.3 + Math.random() * 0.5, v: 0.22 + Math.random() * 0.3, a: 0.04 + Math.random() * 0.06, ph: i * 1.7 }));
function puff(x, y, n, sp) {                     // a little cloud of kicked-up sand
  if (reduced) return;
  for (let i = 0; i < n && dust.length < 400; i++) { const a = Math.random() * TAU, v = Math.random() * sp; dust.push({ x, y, vx: Math.cos(a) * v + 0.12, vy: Math.sin(a) * v * 0.7, life: 0, max: 0.5 + Math.random() * 0.8, size: 0.03 + Math.random() * 0.05 }); }
}

/* ---------- monuments ----------
   Things standing in the ruin that answer when touched. Each is a place in the rendered ground:
   x, y on the sand, z how high its top stands, r how near the pointer has to be. */
const KEY_A = [-90, -18, 54, 126, -162].map(d => d * Math.PI / 180);
const STAIR = { x: 1.48, y: -0.12, dx: 0.866, dy: -0.5, L: 0.7 };     // the stair down to the vault: where it starts, which way it runs, how long
const MOS = { x: 2.15, y: 1.08, yaw: 0.22 }, SHARDS = [[1.53, 0.5, 2.5], [1.6, 0.87, 0.5], [1.94, 0.39, -0.35], [2.43, 0.47, 1.3], [1.7, 1.49, 3.7]];   // the floor mosaic, and where each point of its star lies: x, y, and which way it points (as modelled)
const KITE = [[0.075, 0], [0.13, -36], [0.3, 0], [0.13, 36]].map(([r, d]) => [r * Math.cos(d * Math.PI / 180), r * Math.sin(d * Math.PI / 180)]), KITE_C = KITE.reduce((a, p) => a + p[0], 0) / 4;
const GEMRGB = ['255,96,110', '120,160,255', '255,190,90', '110,235,150', '200,140,255'];
const SPOTS = [                                   // four corners, each a few things on one theme; the sand between them is left alone
  { kind: 'sundial', x: -1.92, y: -0.5, z: 0.2, r: 0.3 },
  { kind: 'rock', x: -1.38, y: -0.86, z: 0.15, r: 0.2 },
  { kind: 'brazier', i: 0, x: 1.4, y: -0.66, z: 0.33, r: 0.16 },
  { kind: 'brazier', i: 1, x: 1.78, y: -0.76, z: 0.33, r: 0.16 },
  { kind: 'brazier', i: 2, x: 1.95, y: 0.13, z: 0.33, r: 0.16 },
  { kind: 'door', x: STAIR.x + STAIR.dx * 0.42, y: STAIR.y + STAIR.dy * 0.42, z: -0.15, r: 0.27 },
  { kind: 'urn', i: 0, x: -2.11, y: 1.031, z: 0.27, z0: 0.27, r: 0.24 },
  { kind: 'urn', i: 1, x: -1.808, y: 0.765, z: 0.23, z0: 0.23, r: 0.24 },
  { kind: 'urn', i: 2, x: -1.58, y: 0.432, z: 0.26, z0: 0.26, r: 0.24 },
  { kind: 'mosaic', x: MOS.x, y: MOS.y, z: 0.05, r: 0.37 },
  ...SHARDS.map((p, i) => ({ kind: 'shard', i, x: p[0], y: p[1], z: 0.03, r: 0.14 })),
  ...KEY_A.map((a, i) => ({ kind: 'key', i, x: Math.cos(a) * 1.09, y: Math.sin(a) * 1.09, z: 0.29, r: 0.13 })),
];
const GOLD = [[255, 196, 60], [255, 214, 110], [226, 160, 40]];
const STONE = [[176, 146, 108], [150, 122, 90], [196, 168, 130]], CLAY = [[150, 72, 36], [128, 58, 30], [172, 92, 50]], GEMS = ['hsla(352,90%,56%,.9)', 'hsla(222,90%,58%,.9)', 'hsla(38,95%,55%,.9)', 'hsla(140,70%,45%,.9)', 'hsla(275,80%,62%,.9)'];
const M = { pieces: 0, fire: [0, 0, 0], fl: [0, 0, 0], door: 0, dg: 0, hour: 0, hov: null, later: [], embers: [], glints: [], mos: 0, fly: 0, mosBusy: false, jolt: null, chime: 0, flareAt: -99, t0: 0, built: 0 };
function resetSpots() {
  Object.assign(M, { fire: [0, 0, 0], fl: [0, 0, 0], door: 0, dg: 0, hour: 0, hov: null, later: [], embers: [], glints: [], mos: 0, fly: 0, mosBusy: false, jolt: null, chime: 0, flareAt: -99, built: 0 });
  const rub = ST.rubble; ST.rubble = [];
  for (const name in ST.cur) if (ST.cur[name]) setState(name, 0);
  for (const r of rub) repaint(r.x - r.m, r.y - r.m, 2 * r.m, 2 * r.m, true);
  for (const s of SPOTS) if (s.z0) s.z = s.z0;
}
function spotPos(s, z) {                         // where it shows on screen: tall things lean away from the eye, as the ground does
  const zz = z === undefined ? s.z : z, k = 1 - zz / PL.D, sh = zz / (PL.D - zz);
  const wx = s.x / k - (L.portrait ? S.camy : S.camx) * sh, wy = s.y / k - (L.portrait ? S.camx : S.camy) * sh;
  return L.portrait ? [wy, wx] : [wx, wy];
}
const spotGround = s => L.portrait ? [s.y, s.x] : [s.x, s.y];
function keyPetal(s) {                           // which petal a keystone stands at the head of
  const [px, py] = spotGround(s), a = Math.atan2(py, px); let best = 0, bd = 9;
  for (let k = 0; k < 5; k++) { const g = groups[1 + k], m = (g.a0 + g.a1) / 2, d = Math.abs(Math.atan2(Math.sin(a - m), Math.cos(a - m))); if (d < bd) { bd = d; best = k; } }
  return best;
}
function spotAt(ux, uy) {
  if (!plate.on || !S.started || ux * ux + uy * uy < 1.02) return null;
  let best = null, bd = 1;
  for (const s of SPOTS) { if (s.kind === 'shard' && (M.mos | M.fly) >> s.i & 1) continue; const [px, py] = spotPos(s), d = Math.hypot(ux - px, uy - py) / s.r; if (d < bd) { bd = d; best = s; } }
  return best;
}
const later = (sec, fn) => M.later.push({ at: T + sec, fn });
function chips(sx, sy, n, cols, size, sp, solid) {   // bits knocked off something: thrown up and out, to lie where they land until swept aside
  if (reduced) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = sp * (0.35 + 0.65 * Math.random()), m = 3 + (Math.random() * 3 | 0), sz = size * (0.45 + 0.75 * Math.random()), a0 = Math.random() * TAU, pts = [];
    for (let j = 0; j < m; j++) { const q = a0 + j / m * TAU + (Math.random() - 0.5) * 0.7, rr = sz * (0.6 + 0.5 * Math.random()); pts.push([Math.cos(q) * rr, Math.sin(q) * rr]); }
    const c = cols[(Math.random() * cols.length) | 0], sh = 0.84 + 0.28 * Math.random();
    bodies.push({ pts, x: sx + Math.cos(a) * 0.03, y: sy + Math.sin(a) * 0.03, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, z: 0.02, vz: 1.4 + 2.2 * Math.random(), rot: a0, vr: (Math.random() - 0.5) * 14, tilt: 0, vt: (Math.random() - 0.5) * 16,
      col: solid ? `rgb(${c.map(q => Math.min(255, Math.round(q * sh))).join(',')})` : c, solid, delay: 0, life: 0, max: 14 + Math.random() * 10 });
  }
}
function jolt(s, ux, uy, amp) {                  // the thing struck flinches under the blow: the ground picture itself is nudged there for a moment
  if (reduced) return; const k = 1 - s.z / PL.D, x = s.x / k, y = s.y / k, cx = L.portrait ? uy : ux, cy = L.portrait ? ux : uy; let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy) || 1;
  M.jolt = { x, y, r: s.r * 1.5, a: 0.011 * amp, t: 0, dx: d < 0.02 ? 0.7 : dx / d, dy: d < 0.02 ? 0.7 : dy / d };
}
function spill(s, x, y, big, pn) {               // what an urn held comes out through the break
  const [gx, gy] = unlift(x, y);
  if (s.i === 0) { chips(x, y, 6 * big, GEMS, 0.02, 0.85, false); Snd.bell([659.25, 783.99, 880][(Math.random() * 3) | 0], 0.05, pn); }
  else if (s.i === 1) { chips(x, y, 7 * big, GOLD, 0.0125, 0.8, true); Snd.bell(880, 0.05, pn); later(0.06, () => Snd.bell(1174.66, 0.035, pn)); M.glints.push({ s, t: 0.3, rgb: '255,214,120' }); }
  else { puff(gx, gy, 12 * big, 0.5); later(0.1, () => puff(gx, gy, 8 * big, 0.35)); Snd.hiss(pn); }
}
function touchSpot(s, ux, uy) {
  const [gx, gy] = spotGround(s), pn = pan(gx), [sx, sy] = spotPos(s);
  if (s.kind === 'key') { const k = keyPetal(s), g = groups[1 + k]; if (S.done || g.state === 'lit') playCard(k); else Snd.tick(pn, 3); return; }
  if (s.kind === 'brazier') {                    // light all three and the vault door opens
    const on = M.fire[s.i] = M.fire[s.i] ? 0 : 1, n = M.fire[0] + M.fire[1] + M.fire[2];
    Snd.hiss(pn); Snd.tick(pn, on ? 6 : 1);
    if (n === 3 && !M.door) { M.door = 1; later(0.5, () => { if (!M.door) return; const d = SPOTS.find(q => q.kind === 'door'), [dx, dy] = spotGround(d); setState('door', 1); S.shake = 0.7; puff(dx, dy, 14, 0.5); Snd.bell(98, 0.16, pan(dx)); Snd.bell(147, 0.08, pan(dx)); }); }
    else if (n < 3 && M.door) { M.door = 0; later(0.3, () => { if (M.door) return; setState('door', 0); S.shake = 0.4; Snd.tick(0.5, 0); }); }
    return;
  }
  if (s.kind === 'door') {
    if (M.door) { if (T - M.flareAt > 6) { M.flareAt = T; S.flare = 1; Snd.finale(); } else Snd.tick(pn, 4); }
    else { S.shake = 0.3; puff(gx, gy, 6, 0.3); Snd.tick(pn, 0); later(0.16, () => Snd.tick(pn, 0)); }
    return;
  }
  if (s.kind === 'sundial') {                    // the sundial turns the hour: morning, dusk, night
    if (S.done) { M.hour = (M.hour + 1) % 3; S.dayTarget = [1, 0.4, 0.08][M.hour]; }
    Snd.bell([146.83, 110, 98][M.hour], 0.13, pn);
    return;
  }
  if (s.kind === 'rock' || s.kind === 'urn') {   // the first blow cracks it right through; each one after knocks out the piece under the pointer
    const rock = s.kind === 'rock', name = rock ? 'rock' : 'urn' + s.i, ps = (ST.ready && STATES.pieces && STATES.pieces[name]) || [], n = ps.length, full = (1 << n) - 1, cur = ST.cur[name] || 0, cols = rock ? STONE : CLAY;
    if (!n) { Snd.tick(pn, 3); return; }
    if (!cur) {
      setState(name, 1); jolt(s, ux, uy, 1); chips(ux, uy, rock ? 6 : 4, cols, 0.015, 0.7, true); puff(gx, gy, 3, 0.3); S.shake = Math.max(S.shake, 0.22);
      if (rock) { Snd.tick(pn, 1); later(0.03, () => Snd.tick(pn, 5)); } else { Snd.tick(pn, 11); later(0.04, () => Snd.tick(pn, 7)); }
      return;
    }
    let mask = cur - 1; for (let i = 0; i < n; i++) if (!ps[i]) mask |= 1 << i;
    if (mask === full) {                         // nothing left to break, but it still answers
      jolt(s, ux, uy, 0.5);
      if (rock) { Snd.bell([523.25, 587.33, 659.25, 783.99, 880][M.chime++ % 5], 0.09, pn); M.glints.push({ s, t: 0, rgb: '255,236,200' }); }
      else { spill(s, sx, sy, 0.5, pn); Snd.tick(pn, 8); }
      return;
    }
    const i = pieceAt(name, ux, uy, mask); mask |= 1 << i; const [cx, cy] = knock(name, i, ux, uy), last = mask === full;
    setState(name, 1 + mask); jolt(s, ux, uy, 1.4); S.shake = Math.max(S.shake, last ? 0.55 : 0.35);
    chips(cx, cy, rock ? 9 : 6, cols, rock ? 0.016 : 0.018, rock ? 1.0 : 0.9, true); puff(gx, gy, rock ? 6 : 4, 0.3);
    if (rock) {
      Snd.tick(pn, 0); later(0.03, () => Snd.tick(pn, 4 + Math.random() * 3)); later(0.12, () => Snd.bell([523.25, 587.33, 659.25, 783.99, 880, 1046.5][i % 6], last ? 0.02 : 0.045, pn));   // the glass inside rings as it is uncovered
      if (last) later(0.15, () => { Snd.bell(523.25, 0.1, pn); Snd.bell(783.99, 0.07, pn); Snd.bell(1046.5, 0.05, pn); S.flare = Math.max(S.flare, 0.35); M.glints.push({ s, t: 0, rgb: '255,236,200' }); });
    } else {
      Snd.shatter(pn, false); spill(s, cx, cy, last ? 2 : 1, pn);
      if (last) {
        s.z = 0.08;
        if ([0, 1, 2].every(j => (ST.cur['urn' + j] || 0) - 1 === full)) later(0.4, () => {            // all three emptied: the five notes of the window, low to high
          PETAL_NOTES.forEach((f, j) => later(0.11 * j, () => Snd.bell(f, 0.11, pn * (1 - j / 4))));
          later(0.6, () => { Snd.bell(293.66, 0.09, 0); Snd.bell(440, 0.07, 0); Snd.bell(587.33, 0.06, 0); S.flare = Math.max(S.flare, 0.5); });
          for (const u of SPOTS) if (u.kind === 'urn') M.glints.push({ s: u, t: 0, rgb: '255,226,170' });
        });
      }
    }
    return;
  }
  if (s.kind === 'shard') { if (!((M.mos | M.fly) >> s.i & 1)) fetchShard(s.i); return; }
  if (s.kind === 'mosaic') {
    if (M.mos === 31) { if (!M.mosBusy) wakeMosaic(); return; }
    const left = SPOTS.filter(u => u.kind === 'shard' && !((M.mos | M.fly) >> u.i & 1)).map(u => { const [px, py] = spotPos(u); return [Math.hypot(px - ux, py - uy), u]; }).sort((a, b) => a[0] - b[0]);
    Snd.tick(pn, 2); jolt(s, ux, uy, 0.5);       // not whole yet: a blow on the floor itself calls home whichever missing point lies nearest it, so the star can be finished even where a point is out of reach
    if (left.length) fetchShard(left[0][1].i);
  }
}
function fetchShard(i) {                         // a point of the star lifts out of the sand, turns to its place in the floor, and drops in alight
  const bit = 1 << i, th = MOS.yaw + Math.PI / 2 + i * TAU / 5, ph = SHARDS[i][2], home = { x: MOS.x + KITE_C * Math.cos(th), y: MOS.y - KITE_C * Math.sin(th), z: 0.05, r: 0.2 };
  const land = () => {
    if (!(M.fly & bit)) return; M.fly &= ~bit; M.mos |= bit; setState('slot' + i, 1);
    let n = 0; for (let b = 0; b < 5; b++) n += M.mos >> b & 1;
    const [gx] = spotGround(home), pn = pan(gx), [sx, sy] = spotPos(home);
    Snd.tick(pn, 6); Snd.bell(PETAL_NOTES[n - 1], 0.12, pn); M.glints.push({ s: home, t: 0, rgb: GEMRGB[i] }); jolt(home, sx + 0.1, sy - 0.1, 0.7); chips(sx, sy, 4, [GEMRGB[i].split(',').map(Number)], 0.007, 0.5, true);
    if (M.mos === 31) later(0.45, wakeMosaic);
  };
  const src = SPOTS.find(u => u.kind === 'shard' && u.i === i), [g0x, g0y] = spotGround(src); M.fly |= bit; Snd.tick(pan(g0x), 4); puff(g0x, g0y, 4, 0.25);
  const p = STATES.pieces && STATES.pieces['shard' + i] && STATES.pieces['shard' + i][0];
  if (!p || !ST.ready || reduced) { setState('shard' + i, 2); later(0.12, land); return; }
  setState('shard' + i, 2);
  // the picture is hung by the middle of its own box, which is not quite the middle of the glass: allow for that so it lands true
  const pts = KITE.map(([x, y]) => [(x - KITE_C) * Math.cos(ph) - y * Math.sin(ph), -((x - KITE_C) * Math.sin(ph) + y * Math.cos(ph))]), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
  const ox = (Math.min(...xs) + Math.max(...xs)) / 2, oy = (Math.min(...ys) + Math.max(...ys)) / 2; let dr = ph - th; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
  const k = pxu(), wx = (p[0] + p[2] / 2) / k - PL.XW, wy = (p[1] + p[3] / 2) / k - PL.YH, tx = home.x + ox * Math.cos(dr) - oy * Math.sin(dr), ty = home.y + ox * Math.sin(dr) + oy * Math.cos(dr), far = Math.hypot(tx - wx, ty - wy);
  const P = (x, y) => L.portrait ? [y, x] : [x, y], [x0, y0] = P(wx, wy), [x1, y1] = P(tx, ty);
  bodies.push({ spr: p, pts: [], x: x0, y: y0, vx: 0, vy: 0, z: 0.02, vz: 0, rot: 0, vr: 0, tilt: 0, vt: 0, col: '', solid: true, delay: 0, life: 0, max: 40,
    go: { x0, y0, x1, y1, r1: dr, h: 0.5 + far * 0.35, t: 0, dur: 0.72 + far * 0.34, fn: land } });
}
function wakeMosaic() {                          // the floor whole again: it lights, and the window answers with the same run of notes the three marked stones used to raise
  M.mosBusy = true; if (ST.cur.mosaic !== 1) setState('mosaic', 1);
  const ms = SPOTS.find(u => u.kind === 'mosaic'); M.glints.push({ s: ms, t: 0, rgb: '255,226,170', k: 1.6 });
  S.flare = 1; groups[0].lit = 2.4; Snd.bell(146.83, 0.16, 0);
  for (let k = 0; k < 5; k++) later(0.16 * (k + 1), () => { const g = groups[1 + k]; g.lit = Math.max(g.lit, 2); Snd.bell(PETAL_NOTES[k], 0.12, pan(Math.cos((g.a0 + g.a1) / 2) * 0.6)); });
  later(1.1, () => Snd.finale());
  later(2.6, () => { M.mosBusy = false; });
}
function updateSpots(dt) {
  for (let i = 0; i < 3; i++) M.fl[i] += (M.fire[i] - M.fl[i]) * Math.min(1, dt * 3.5);
  M.dg += (M.door - M.dg) * Math.min(1, dt * 1.6);
  if (M.later.length) { const due = M.later.filter(e => e.at <= T); if (due.length) { M.later = M.later.filter(e => e.at > T); for (const e of due) e.fn(); } }
  if (!reduced) for (const s of SPOTS) if (s.kind === 'brazier' && M.fl[s.i] > 0.5 && Math.random() < dt * 9 && M.embers.length < 90) M.embers.push({ s, ox: (Math.random() - 0.5) * 0.06, oy: (Math.random() - 0.5) * 0.06, vx: 0.1 + Math.random() * 0.16, vy: (Math.random() - 0.5) * 0.12, life: 0, max: 0.7 + Math.random() * 1.1 });
  for (const e of M.embers) { e.life += dt; e.ox += e.vx * dt; e.oy += e.vy * dt; }
  if (M.embers.length) M.embers = M.embers.filter(e => e.life < e.max);
  if (M.jolt && (M.jolt.t += dt) > 0.4) M.jolt = null;
  for (const r of M.glints) r.t += dt; if (M.glints.length) M.glints = M.glints.filter(r => r.t < 0.9);
  if (S.done && !reduced && M.mos !== 31 && Math.random() < dt * 0.3) {      // now and then one of the loose points of the star catches the sun
    const left = SPOTS.filter(u => u.kind === 'shard' && !((M.mos | M.fly) >> u.i & 1));
    if (left.length) { const u = left[Math.floor(Math.random() * left.length)]; M.glints.push({ s: u, t: 0, rgb: GEMRGB[u.i], k: 0.45, a: 0.4 }); }
  }
}
function blob(x, y, r, rgb, a) {                 // a soft round light, added to what is under it
  if (r <= 0 || a <= 0) return; const g = fx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`);
  fx.fillStyle = g; fx.fillRect(x - r, y - r, r * 2, r * 2);
}
function drawSpots() {
  if (!plate.on || !S.started) return;
  const { R } = L, X = L.cx + look.x, Y = L.cy + look.y, dk = 1 - clamp(S.day, 0, 1), at = (s, z) => { const [px, py] = spotPos(s, z); return [X + px * R, Y + py * R]; };
  fx.save();
  if (ST.ready && dk > 0.05 && M.mos) {                                         // after dark the lit glass of the floor mosaic keeps its own light: its picture is added back over the dimmed ground
    const k = pxu(), z = 0.05, sc = R / k / (1 - z / PL.D);
    for (const name of ST.cur.mosaic === 1 ? ['mosaic'] : [0, 1, 2, 3, 4].filter(i => M.mos >> i & 1).map(i => 'slot' + i)) {
      const it = STATES.items[name] && STATES.items[name][1]; if (!it) continue;
      const [x, y] = at({ x: (it[0] + it[2] / 2) / k - PL.XW, y: (it[1] + it[3] / 2) / k - PL.YH, z });
      fx.save(); fx.globalCompositeOperation = 'lighter'; fx.globalAlpha = Math.min(1, dk * 0.95); fx.translate(x, y); if (L.portrait) fx.transform(0, 1, 1, 0, 0, 0);
      fx.drawImage(ST.im, it[4], it[5], it[2], it[3], -it[2] / 2 * sc, -it[3] / 2 * sc, it[2] * sc, it[3] * sc); fx.restore();
    }
  }
  for (const s of SPOTS) if (s.kind === 'key') {                                // the numeral cut into each keystone wakes when its petal is whole
    const k = keyPetal(s), g = groups[1 + k], [h, sa, l] = HUES[PAL.petals[k]], [x, y] = at(s), lit = clamp(g.lit, 0, 1) * (S.sel === k ? 0.35 : 1), hot = M.hov === s || S.hover === g ? 1 : 0;
    fx.save(); fx.translate(x, y); fx.rotate(Math.atan2(y - Y, x - X) + (y > Y ? -1 : 1) * Math.PI / 2);
    fx.font = `600 ${Math.round(R * 0.088)}px "Cormorant Garamond", Georgia, serif`; fx.textAlign = 'center'; fx.textBaseline = 'middle';
    fx.globalAlpha = 0.5 * (1 - lit); fx.fillStyle = 'rgb(26,15,7)'; fx.fillText(ROMAN[k], 0, 0);
    if (lit > 0.02) { fx.globalCompositeOperation = 'lighter'; fx.shadowColor = hsl(h, sa + 10, l + 8); fx.shadowBlur = R * (0.03 + 0.03 * hot); fx.globalAlpha = lit * (0.7 + 0.3 * hot) * (0.8 + 0.2 * Math.sin(T * 1.7 + k)); fx.fillStyle = hsl(h, sa + 6, l + 24 + 10 * hot); fx.fillText(ROMAN[k], 0, 0); }
    fx.restore();
  }
  fx.globalCompositeOperation = 'lighter';
  for (const s of SPOTS) if (s.kind === 'brazier' && M.fl[s.i] > 0.01) {       // fire: a pool of light on the sand, and the flame seen from above, leaning after the pointer
    const f = M.fl[s.i], fl = 0.84 + 0.16 * Math.sin(T * 13.1 + s.i * 2) * Math.sin(T * 7.3 + s.i), [gx, gy] = at(s, 0.03), [x, y] = at(s);
    let lx = X + S.mx * R - x, ly = Y + S.my * R - y; const ll = Math.hypot(lx, ly) || 1, pull = S.mouseIn && !reduced ? R * 0.05 * clamp(1.25 - ll / (R * 1.3), 0, 1) : 0; lx = lx / ll * pull; ly = ly / ll * pull;
    blob(gx, gy, R * (0.5 + 0.55 * dk) * fl, '255,150,60', f * (0.1 + 0.42 * dk));
    blob(x + lx * 0.3, y + ly * 0.3, R * 0.17 * fl, '255,120,40', f * 0.75);
    for (let j = 0; j < 3; j++) { const a = T * (2.3 + j * 0.9) + j * 2.1 + s.i * 1.3, d = R * 0.016, q = 0.45 + j * 0.4; blob(x + Math.cos(a) * d + lx * q, y + Math.sin(a) * d + ly * q, R * (0.07 - j * 0.012) * fl, j ? '255,214,120' : '255,246,214', f * (0.95 - j * 0.15)); }
  }
  for (const e of M.embers) { const k = e.life / e.max, [x, y] = at(e.s, e.s.z + k * 0.5); fx.globalAlpha = (1 - k) * 0.9; fx.fillStyle = k < 0.4 ? 'rgb(255,220,150)' : 'rgb(255,130,50)'; fx.fillRect(x + e.ox * R - 0.8, y + e.oy * R - 0.8, 1.6, 1.6); }
  fx.globalAlpha = 1;
  if (M.dg > 0.01) {                                                            // the open door: the light in it is the lake's, and it moves
    const pulse = 0.8 + 0.2 * Math.sin(T * 2.1) * Math.sin(T * 5.3), [x, y] = at({ x: STAIR.x + STAIR.dx * STAIR.L * 0.9, y: STAIR.y + STAIR.dy * STAIR.L * 0.9 }, -0.28);
    blob(x, y, R * 0.2, '255,140,50', M.dg * pulse * 0.35);
  }
  for (const g of M.glints) { const u = g.t / 0.9, [x, y] = at(g.s, g.z); blob(x, y, R * (0.1 + 0.16 * u) * (g.k || 1), g.rgb, (1 - u) * (1 - u) * (g.a || 0.8)); }
  fx.restore();
}
function blobH(x, y, r, h, s, l, a) {
  if (r <= 0 || a <= 0) return; const g = fx.createRadialGradient(x, y, 0, x, y, r), c = al => `hsl(${h} ${Math.min(100, s + 15)}% ${Math.min(80, l + 14)}% / ${al.toFixed(3)})`;
  g.addColorStop(0, c(a)); g.addColorStop(0.45, c(a * 0.4)); g.addColorStop(1, c(0)); fx.fillStyle = g; fx.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ---------- build, shatter, reglaze ---------- */
function perim(g, u) {
  if (g.kind === 'field') { const p = g.panes[(Math.random() * g.panes.length) | 0]; return p ? [p.cx, p.cy] : [0, 0]; }
  if (g.kind === 'center') return polar(R0, u * TAU);
  const da = g.a1 - g.a0, la1 = da * g.r1, lr = g.r1 - g.r0, la0 = da * g.r0;
  let d = u * (la1 + la0 + 2 * lr);
  if (d < la1) return polar(g.r1, g.a0 + d / g.r1); d -= la1;
  if (d < lr) return polar(g.r1 - d, g.a1); d -= lr;
  if (d < la0) return polar(g.r0, g.a1 - d / g.r0); d -= la0;
  return polar(g.r0 + d, g.a0);
}
function completeAll() {
  for (const g of groups) { for (const p of g.panes) { p.state = 'set'; p.queued = false; p.pieces = null; } g.setCount = g.panes.length; g.state = 'lit'; g.lit = g.litTarget = 1; }
  queue = []; setting = []; openPanes = []; recount(); rebuildPanes(); hud();
}
function startBuild() {
  S.started = true; S.done = false; $('#gate').classList.add('gone'); hintEl.classList.remove('on'); M.t0 = T; showStage(); loadStates();
  if (reduced) { completeAll(); finish(true); S.day = 1; return; }
  const rng = mulberry32(seed * 7), byR = g => g.panes.map(p => [Math.hypot(p.cx, p.cy) + rng() * 0.06, p]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  for (const g of [...groups.slice(6, 11), ...groups.slice(1, 6), groups[0]]) { g.state = 'building'; queue.push(...byR(g)); }   // rim first, then the petals, the boss last: a rat always has glass under it on the way in
  const field = []; for (const g of groups.slice(11)) { g.state = 'building'; field.push(...g.panes); }
  queue.push(...field.map(p => [Math.hypot(p.cx, p.cy) + rng() * 0.25, p]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
  for (const p of queue) p.queued = true;
  S.openAcc = -8; S.fx = S.fy = 0;                 // a short beat before the first panes open
  M.pieces = 0; log('<b>vault</b> molten glass rising under the window', true); Snd.hiss(0);
}
function finish(quiet) {
  S.done = true; S.dayTarget = 1; S.flare = 1; if (!quiet) Snd.finale(); M.built = T - M.t0; M.hour = 0;
  log('<b>glass</b> window complete', true);
  hintEl.textContent = 'Play a card, or strike the glass.';
  setTimeout(() => { if (S.done && S.sel < 0) hintEl.classList.add('on'); }, 1600); lookHint(1800);
  syncNav();
}
function splinter(poly, amax, out) {             // break a piece on down until every bit is small
  const a = polyArea(poly);
  if (a > amax && out.length < 460) {
    const [cx, cy] = centroidOf(poly), an = Math.random() * TAU, nx = Math.cos(an), ny = Math.sin(an), d = cx * nx + cy * ny + (Math.random() - 0.5) * Math.sqrt(a) * 0.3;
    const A = clipHP(poly, nx, ny, d), B = clipHP(poly, -nx, -ny, -d);
    if (A.length >= 3 && B.length >= 3) { splinter(A, amax, out); splinter(B, amax, out); return out; }
  }
  out.push(poly); return out;
}
let lastPtr = null, lastClink = 0;
function scatter(ux, uy, ts) {                  // the pointer sweeps loose glass aside
  const lp = lastPtr; lastPtr = [ux, uy, ts]; if (!lp || !bodies.length) return;
  const dt = Math.max(0.008, (ts - lp[2]) / 1000); let vx = (ux - lp[0]) / dt, vy = (uy - lp[1]) / dt; const sp = Math.hypot(vx, vy);
  if (sp < 0.05) return; vx /= sp; vy /= sp; const pw = Math.min(1, sp / 2.5); let hit = 0;
  for (const b of bodies) {
    if (b.delay > 0 || b.spr) continue; const dx = b.x - ux, dy = b.y - uy, d2 = dx * dx + dy * dy; if (d2 > 0.0121) continue;
    const d = Math.sqrt(d2) || 1e-4, f = (1 - d / 0.11) * (0.35 + 0.65 * pw) * (0.7 + Math.random() * 0.6);
    b.vx += (dx / d * 1.5 + vx * 1.1) * f; b.vy += (dy / d * 1.5 + vy * 1.1) * f; if (!b.fl) { b.vz = Math.max(b.vz, 0) + f * (1.1 + Math.random() * 0.9); if (b.z <= 0) b.z = 1e-4; }
    b.vr += (Math.random() - 0.5) * 22 * f; b.vt += (Math.random() - 0.5) * 26 * f; if (!b.fl) b.max = Math.max(b.max, b.life + 9); hit++;
  }
  if (hit && T - lastClink > 0.085) { lastClink = T; Snd.tick(pan(ux * 0.6), 6 + Math.random() * 7); }
}
function shatter(list, ox, oy) {
  const touched = new Set(); let n = 0;
  const few = list.length <= 90, amax = few ? 0.0017 : 0.012;
  const keep = few ? 0.4 : 0.5; let made = 0; const most = few ? 90 : 170;
  const drop = (poly, col, d0) => {             // the glass does not fall: it bursts into light flecks that drift up and off on the air, turning, and are gone in a couple of seconds
    if (Math.random() > keep || made >= most) return; made++;
    const [cx, cy] = centroidOf(poly); let dx = cx - ox, dy = cy - oy; const d = Math.hypot(dx, dy) || 1e-6;
    const an = Math.atan2(dy / d, dx / d) + (Math.random() - 0.5) * 1.5, sp = 0.18 + Math.pow(Math.random(), 1.6) * 0.75;
    bodies.push({ fl: true, pts: poly.map(q => [q[0] - cx, q[1] - cy]), x: cx, y: cy, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 0.08, z: 0.02, vz: 0.25 + Math.random() * 0.5,
      rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 3.2, tilt: Math.random() * TAU, vt: (Math.random() - 0.5) * 7, ph: Math.random() * TAU, col, delay: d0 * 0.16, life: 0, max: 1.3 + Math.random() * 1.5 });
  };
  for (const p of list) {
    const d0 = Math.hypot(p.cx - ox, p.cy - oy);
    if (p.state === 'open') {                     // half-assembled: drop what is in place, call the carriers off
      for (const pc of p.pieces) if (pc.placed) for (const bit of splinter(pc.poly, amax, [])) drop(bit, p.col, d0);
      p.pieces = null; p.state = 'empty'; openPanes = openPanes.filter(o => o !== p); touched.add(p.g); continue;
    }
    if (p.state !== 'set' && p.state !== 'setting') continue;
    n++; touched.add(p.g);
    for (const piece of fracture(p.pts, p.rad)) for (const bit of splinter(piece, amax, [])) drop(bit, p.col, d0);
    if (p.state === 'setting') setting = setting.filter(s => s !== p);
    p.state = 'empty'; p.g.setCount--; erasePane(p); uploadPane(p);
  }
  if (!touched.size) return;
  for (const g of touched) { g.state = 'broken'; g.reglazeAt = T + 1.0; if (!S.done) { g.litTarget = 0; g.lit = Math.min(g.lit, 0.1); } }
  recount(); hintEl.classList.remove('on');
  if (!n) return;
  Snd.shatter(pan(ox), n > 45); if (!reduced) S.shake = n > 45 ? 1.5 : 1;
  log(`<b>glass</b> ${touched.size > 1 ? 'field glass' : [...touched][0].name} down, ${n} panes`, true);
}
function reglaze(g) {
  const list = [];
  for (const p of g.panes) if (p.state === 'empty' && !p.queued) {
    if (!p.fixed) p.col = shardColor(Math.random, p.hue, PAL.band, p.dl);
    p.queued = true; list.push(p);
  }
  list.sort((a, b) => Math.hypot(b.cx, b.cy) - Math.hypot(a.cx, a.cy));
  queue.unshift(...list); g.state = 'building';
  if (list.length) log(`<b>vault</b> rising again for ${g.name}`, true);
}

/* ---------- frame ---------- */
function update(dt) {
  S.flare = Math.max(0, S.flare - dt * 0.5); S.shake = Math.max(0, S.shake - dt * 5);
  if (S.started && !S.done) S.dayTarget = 0.82 * S.setTotal / Math.max(1, S.total);   // dawn comes up as the window fills
  S.day += (S.dayTarget - S.day) * Math.min(1, dt * 0.9);
  if (S.started) S.lake = Math.min(1, S.lake + dt / 1.7); S.openF += (1 - S.setTotal / Math.max(1, S.total) - S.openF) * Math.min(1, dt * 2);   // the vault fills once, and stays full
  S.mx += (S.tmx - S.mx) * Math.min(1, dt * 1.5); S.my += (S.tmy - S.my) * Math.min(1, dt * 1.5);
  lookStep(dt);
  S.camx = reduced ? 0 : clamp(S.mx, -1.8, 1.8) * 0.12 - clamp(look.x / L.R, -1.6, 1.6) * 0.1; S.camy = reduced ? 0 : clamp(S.my, -1.8, 1.8) * 0.12 - clamp(look.y / L.R, -1.6, 1.6) * 0.1;      // the eye leans a little towards the pointer, so the high ground shifts against the low
  [S.gx, S.gy] = unlift(S.tmx, S.tmy);
  let allLit = true;
  for (const g of groups) {
    g.lit += (g.litTarget - g.lit) * Math.min(1, dt * 2.6);
    if (g.state === 'solder') {
      g.solderT += dt;
      for (let i = 0; i < 2; i++) {
        const p = perim(g, (g.solderT / 0.7 * 0.5 + i * 0.5) % 1);
        sparks.push({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.7) * 0.5, life: 0, max: 0.25 + Math.random() * 0.35 });
      }
      if (g.solderT >= 0.7) {
        g.state = 'lit'; g.litTarget = 1; if (!S.done) S.flare = Math.max(S.flare, 0.25);
        const px = g.kind === 'center' ? 0 : g.kind === 'field' ? (g.k & 1 ? 0.6 : -0.6) : pan(Math.cos((g.a0 + g.a1) / 2) * 0.6);
        if (g.kind === 'center') Snd.bell(146.83, 0.16, 0); else if (g.kind === 'petal') Snd.bell(PETAL_NOTES[g.k], 0.14, px);
        else if (g.kind === 'outer') Snd.bell(OUTER_NOTES[g.k], 0.07, px); else Snd.bell([329.63, 392, 440, 493.88][g.k], 0.06, px);
        log(`<b>glass</b> ${g.name} lit`, true); syncNav();
      }
    } else if (g.state === 'broken' && !g.hold && T >= g.reglazeAt) reglaze(g);
    if (g.state !== 'lit') allLit = false;
  }
  for (const p of setting) { p.t += dt; if (p.t >= 0.26) { p.state = 'set'; paintPane(p); uploadPane(p); } }
  if (setting.length) setting = setting.filter(p => p.state === 'setting');
  if (S.started && !S.done && allLit) finish();
  S.openAcc += dt * (S.done ? 75 : Math.max(60, S.total / 4)) * 0.7;   // panes opened for work per second: the whole window in about 6 s
  while (S.openAcc >= 1 && queue.length) { const p = queue[0]; if (p.dead) { queue.shift(); continue; } if (!openPane(p)) break; queue.shift(); S.openAcc -= 1; }
  if (!queue.length) S.openAcc = Math.min(S.openAcc, 1);
  for (const p of openPanes) for (const pc of p.pieces) if (pc.placed) pc.t += dt;
  updateFlows(dt);
  for (const d of dust) { d.life += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 1 - 1.6 * dt; d.vy *= 1 - 1.6 * dt; }
  if (dust.length) dust = dust.filter(d => d.life < d.max);
  const floor = L.y1 + 0.3;
  let landed = 0;
  for (const b of bodies) {
    if (b.delay > 0) { b.delay -= dt; continue; }
    b.life += dt;
    if (b.go) {                                   // carried along a set arc to a set place, turning to fit it
      const g = b.go; g.t += dt; const u = Math.min(1, g.t / g.dur), e = u * u * (3 - 2 * u);
      b.x = g.x0 + (g.x1 - g.x0) * e; b.y = g.y0 + (g.y1 - g.y0) * e; b.z = 0.02 + g.h * 4 * u * (1 - u); b.rot = g.r1 * e;
      if (u >= 1) { b.max = b.life; g.fn(); }
      continue;
    }
    if (b.fl) {                                   // a fleck of glass afloat: it slows, lifts a little, wanders with the air and turns
      const k = Math.max(0, 1 - 2.3 * dt); b.vx = b.vx * k + (0.07 + 0.1 * Math.sin(T * 1.7 + b.ph)) * dt; b.vy = b.vy * k + (0.1 * Math.cos(T * 1.3 + b.ph * 1.7) - 0.03) * dt;
      b.vz += (0.07 - b.vz) * Math.min(1, 2 * dt); b.z += b.vz * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.tilt += b.vt * dt;
      continue;
    }
    if (b.z > 0 || b.vz > 0) {                    // in the air: thrown, turning over
      b.vz -= 9 * dt; b.z += b.vz * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.tilt += b.vt * dt;
      if (b.z <= 0) { b.z = 0; landed++; if (b.vz < -1.3) { b.vz *= -0.3; b.z = 1e-4; b.vx *= 0.45; b.vy *= 0.45; b.vr *= 0.5; b.vt *= 0.5; } else { b.vz = 0; b.vx *= 0.5; b.vy *= 0.5; } }
    } else {                                      // on the ground: a short skid, then it lies flat where it stopped
      if (b.spr && b.vx * b.vx + b.vy * b.vy < 0.0016) { settle(b); b.max = b.life; continue; }
      const k = Math.max(0, 1 - 8 * dt); b.vx *= k; b.vy *= k; b.vr *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.tilt -= Math.sin(2 * b.tilt) * Math.min(1, 9 * dt) * 0.5;
      if (b.x * b.x + b.y * b.y < 0.955) b.max = Math.min(b.max, b.life + 0.5);      // anything left on the window drops through into the vault
    }
  }
  if (bodies.length > 560) for (let i = 0; i < bodies.length - 560; i++) bodies[i].max = Math.min(bodies[i].max, bodies[i].life + 0.5);
  bodies = bodies.filter(b => b.life < b.max);
  if (landed && T - lastClink > 0.05) { lastClink = T; Snd.tick((Math.random() - 0.5) * 1.2, 5 + Math.random() * 6); }   // glass reaching the ground
  for (const p of sparks) { p.life += dt; p.vy += 2.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  sparks = sparks.filter(p => p.life < p.max);
  updateSpots(dt);
  hud();
}
/* A phone short of memory, or one that put the page away for a while, can take the graphics away and hand them back empty. The still of the
   ground covers for the glass meanwhile; then everything is sent over again, with whatever was broken still broken. */
let glLost = false;
const leadThere = () => lctx.getImageData(Math.round((L.cx + R1 * L.R) * L.gs), Math.round(L.cy * L.gs), 1, 1).data[0] > 100;      // a point on the ring round the petals
const checkLead = n => { if (gl && !glLost && n && !leadThere()) setTimeout(() => { rebuildLead(); checkLead(n - 1); }, 300); };
glc.addEventListener('webglcontextlost', e => { e.preventDefault(); glLost = true; look.x = look.y = look.vx = look.vy = 0; glc.style.visibility = 'hidden'; stage.classList.remove('on'); });
glc.addEventListener('webglcontextrestored', () => {
  glLost = false; heatTex = null; heatLive = true; initGL(); if (!gl) return;
  bakeHeights(); rebuildPanes(); rebuildLead(); checkLead(20);
  if (plate.on) {
    uploadPlate(plate.im, plate.hi);
    for (const n in ST.cur) if (ST.cur[n] && ST.box[n]) repaint(...ST.box[n]);
    for (const r of ST.rubble) repaint(r.x - r.m, r.y - r.m, r.m * 2, r.m * 2);
  }
  glc.style.visibility = ''; requestAnimationFrame(() => requestAnimationFrame(showStage));
});
const litArr = new Float32Array(15);
function render() {
  if (!gl || glLost) return;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paneTex);
  if (mipDirty) { gl.generateMipmap(gl.TEXTURE_2D); mipDirty = false; }
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, leadTex); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hTex);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, plate.tex); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, plate.htex); gl.activeTexture(gl.TEXTURE0);
  gl.viewport(0, 0, glc.width, glc.height); gl.useProgram(prog);
  gl.uniform1i(U.uPane, 0); gl.uniform1i(U.uLead, 1); gl.uniform1i(U.uH, 2);
  { const j = M.jolt; gl.uniform4f(U.uJolt, j ? j.x : 0, j ? j.y : 0, j ? j.r : 1, j ? j.a * Math.exp(-j.t * 13) * Math.cos(j.t * 44) : 0); gl.uniform2f(U.uJoltD, j ? j.dx : 0, j ? j.dy : 0); }
  gl.uniform2f(U.uCam, S.camx, S.camy); gl.uniform2f(U.uPan, look.x * L.gs, look.y * L.gs); gl.uniform1f(U.uHe, hE); gl.uniform1f(U.uPack, hPack ? 1 : 0);
  gl.uniform1i(U.uPl, 3); gl.uniform1i(U.uPlH, 4); gl.uniform1f(U.uPlate, plate.on ? 1 : 0); gl.uniform1f(U.uPlRes, plate.w || 1);
  gl.uniform2f(U.uRes, glc.width, glc.height); gl.uniform2f(U.uCenter, L.cx * L.gs, L.cy * L.gs); gl.uniform2f(U.uMouse, S.mx, S.my);
  gl.uniform1f(U.uR, L.R * L.gs); gl.uniform1f(U.uTime, T); gl.uniform1f(U.uDay, S.day); gl.uniform1f(U.uGDay, Math.max(S.day, 0.9 * M.dg)); gl.uniform1f(U.uFlare, S.flare); gl.uniform1f(U.uCw, L.cw * L.gs);
  const hov = S.hover && S.started && (S.done || S.hover.state === 'lit') ? S.hover.id : -1;
  gl.uniform1i(U.uHover, hov); gl.uniform1f(U.uWind, reduced ? 0 : (window.__wind === undefined ? 0.11 : window.__wind));
  for (let i = 0; i < 15; i++) litArr[i] = groups[i] ? groups[i].lit : 0;
  gl.uniform1fv(U.uLit, litArr); gl.uniform1f(U.uPortrait, L.portrait ? 1 : 0);
  gl.uniform1f(U.uLake, S.lake); gl.uniform1f(U.uOpenF, S.openF);
  drawHeat(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, heatTex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.uHeat, 5);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const sprite = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
const glow = sprite([[0, 'rgba(255,252,240,1)'], [0.16, 'rgba(255,236,190,.85)'], [0.5, 'rgba(255,205,125,.18)'], [1, 'rgba(255,190,100,0)']]);
const sandPuff = sprite([[0, 'rgba(236,205,160,.55)'], [0.5, 'rgba(226,190,140,.22)'], [1, 'rgba(220,180,130,0)']]);
const shadow = sprite([[0, 'rgba(20,8,0,.6)'], [0.5, 'rgba(20,8,0,.28)'], [1, 'rgba(20,8,0,0)']]);
function polyPath(c, poly, k, ox, oy, cx, cy, scale) {
  c.beginPath();
  for (let i = 0; i < poly.length; i++) { const x = ox + (cx + (poly[i][0] - cx) * scale) * k, y = oy + (cy + (poly[i][1] - cy) * scale) * k; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.closePath();
}
function drawFx() {
  const { W, H, R, dpr } = L, X = L.cx + look.x, Y = L.cy + look.y, day = S.day;
  fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
  fx.lineWidth = 0.7; fx.strokeStyle = 'rgba(255,255,255,.55)';
  for (const p of openPanes) for (const pc of p.pieces) if (pc.placed) {   // pieces already in place, waiting for the rest
    const u = Math.min(1, pc.t / 0.16);
    polyPath(fx, pc.poly, R, X, Y, pc.cx, pc.cy, 1.3 - 0.3 * u); fx.globalAlpha = 0.5 + 0.38 * u; fx.fillStyle = p.col; fx.fill(); fx.globalAlpha = 0.5; fx.stroke();
    if (u < 1) { fx.globalAlpha = (1 - u) * 0.7; fx.fillStyle = '#ffb45a'; fx.fill(); }
  }
  for (const p of setting) {                          // the fuse: one flash across the whole pane
    const u = p.t / 0.26;
    fx.globalAlpha = 1; panePath(fx, p, R, X, Y); fx.fillStyle = p.col; fx.fill();
    fx.globalAlpha = (1 - u) * 0.85; fx.fillStyle = '#ffbe6a'; fx.fill();
  }
  fx.globalAlpha = 1;
  if (bodies.length) {                                // broken glass: thin, see-through, catching the light on one side, with a shadow under it
    const sheen = fx.createLinearGradient(-R * 0.045, -R * 0.045, R * 0.045, R * 0.045);
    sheen.addColorStop(0, 'rgba(255,255,255,.62)'); sheen.addColorStop(0.42, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(10,6,2,.3)');
    const path = b => { fx.beginPath(); b.pts.forEach((q, i) => i ? fx.lineTo(q[0] * R, q[1] * R) : fx.moveTo(q[0] * R, q[1] * R)); fx.closePath(); };
    for (const b of bodies) {
      if (b.spr) {                                // a piece of stone or pot: its own rendered picture, turning as it flies
        const p = b.spr, c = ST.sp, k = R / pxu() * (1 + 0.5 * b.z), dark = clamp(1 - (S.day - 0.08) / 0.6, 0, 1) * 0.85; c.width = p[2]; c.height = p[3]; const q = c.getContext('2d');
        q.drawImage(ST.im, p[4], p[5], p[2], p[3], 0, 0, p[2], p[3]); q.globalCompositeOperation = 'lighter'; q.globalAlpha = SPR_LIFT; q.drawImage(c, 0, 0); q.globalAlpha = 1;
        if (dark > 0.02) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(8,11,24,${dark})`; q.fillRect(0, 0, p[2], p[3]); }
        fx.save(); fx.translate(X + b.x * R, Y + b.y * R - b.z * R * 0.1); if (L.portrait) fx.transform(0, 1, 1, 0, 0, 0); fx.rotate(b.rot); fx.globalAlpha = Math.min(1, (b.max - b.life) / 0.3);
        fx.shadowColor = `rgba(20,11,5,${0.55 / (1 + 3 * b.z)})`; fx.shadowBlur = (3 + 26 * b.z) * dpr; fx.shadowOffsetX = (2 + b.z * R * 0.3) * dpr; fx.shadowOffsetY = (2.2 + b.z * R * 0.33) * dpr;
        fx.drawImage(c, -p[2] / 2 * k, -p[3] / 2 * k, p[2] * k, p[3] * k); fx.restore(); continue;
      }
      const fade = Math.min(1, (b.max - b.life) / (b.fl ? 0.8 : 0.5)), face = Math.cos(b.tilt), sc = (1 + 0.9 * b.z) * (b.fl ? 0.3 + 0.7 * fade : 1), ky = 0.2 + 0.8 * Math.abs(face), px = X + b.x * R, py = Y + b.y * R, held = b.delay > 0;
      if (!held) { fx.save(); fx.translate(px + b.z * R * 0.26 + 1, py + b.z * R * 0.34 + 1.6); fx.rotate(b.rot); fx.scale(sc, sc * ky); path(b); fx.globalAlpha = fade * (b.fl ? 0.2 : 0.42) / (1 + 5 * b.z); fx.fillStyle = '#140b05'; fx.fill(); fx.restore(); }
      fx.save(); fx.translate(px, py - b.z * R * 0.1); fx.rotate(b.rot); fx.scale(sc, sc * ky); path(b);
      if (b.solid) { fx.globalAlpha = fade; fx.fillStyle = b.col; fx.fill(); fx.globalAlpha = fade * 0.3; fx.fillStyle = sheen; fx.fill(); fx.globalAlpha = fade * 0.6 * (1 - clamp(S.day, 0, 1)); fx.fillStyle = '#0c0703'; fx.fill(); fx.restore(); continue; }
      fx.globalAlpha = fade * (held ? 0.9 : 0.6); fx.fillStyle = b.col; fx.fill();
      fx.globalAlpha = fade * 0.8; fx.fillStyle = sheen; fx.fill();
      if (b.z > 0) { fx.globalAlpha = fade * Math.pow(Math.max(0, face), 10) * 0.75; fx.fillStyle = '#fff'; fx.fill(); }
      fx.globalAlpha = fade * 0.3; fx.lineWidth = 0.7 / sc; fx.strokeStyle = '#fff'; fx.stroke();
      fx.restore();
    }
  }
  fx.globalAlpha = 1;
  for (const p of sparks) {
    const a = 1 - p.life / p.max, s = R * 0.011 * (0.5 + a);
    fx.globalAlpha = a; fx.drawImage(glow, X + p.x * R - s * 2, Y + p.y * R - s * 2, s * 4, s * 4);
  }
  drawFlows();
  drawSpots();
  for (const d of dust) {
    const k = d.life / d.max, sz = d.size * R * (0.6 + 1.6 * k);
    const [px, py] = lift(d.x, d.y);
    fx.globalAlpha = (1 - k) * (0.25 + 0.6 * day); fx.drawImage(sandPuff, X + px * R - sz, Y + py * R - sz, sz * 2, sz * 2);
  }
  if (!reduced) for (const m of motes) {                // big soft veils of dust blowing across, nearer than everything else
    const span = L.x1 - L.x0 + 2, mx = L.x0 - 1 + (((m.x + T * m.v + look.x / R) % span) + span) % span, my = m.y + Math.sin(T * 0.3 + m.ph) * 0.15, mr = m.r * R;
    fx.globalAlpha = m.a * (0.35 + 0.65 * day); fx.drawImage(sandPuff, L.cx + mx * R - mr * 1.8, L.cy + my * R - mr, mr * 3.6, mr * 2);
  }
  fx.globalAlpha = 1;
  stage.style.transform = S.shake > 0.01 ? `translate(${((Math.random() - 0.5) * 9 * S.shake).toFixed(1)}px,${((Math.random() - 0.5) * 9 * S.shake).toFixed(1)}px)` : '';
}
// Nothing on the move but the wind: a phone then draws half as often, to spare its battery. A 120 Hz phone is held to 60 throughout.
const calm = () => S.done && T - S.activeAt > 5 && !bodies.length && !flows.length && !sparks.length && !drag && look.id === null;
function frame(ts) {
  if (PHONE && ts - pace.at < (calm() ? 30 : 12)) { requestAnimationFrame(frame); return; }
  if (PHONE && !calm()) keepPace((ts - pace.at) / 1000); pace.at = ts;
  const now = ts / 1000, dt = Math.min(0.1, now - last || 0.016); last = now; T += dt;
  if (Math.min(2, devicePixelRatio || 1) !== L.dpr) layout();
  update(dt); render(); drawFx(); requestAnimationFrame(frame);
}

/* ---------- input ---------- */
function groupAt(ux, uy) {
  const r = Math.hypot(ux, uy);
  if (r < R0) return groups[0];
  if (r < R3) return groups[(r < R1 ? 1 : 6) + Math.floor((((Math.atan2(uy, ux) - A0) % TAU + TAU) % TAU) / (TAU / 5)) % 5];
  return null;
}
const toUnit = e => [(e.clientX - L.cx - look.x) / L.R, (e.clientY - L.cy - look.y) / L.R];
fxc.addEventListener('pointerdown', e => {
  if (look.id !== null) { look.id = null; look.on = false; return; }             // a second finger: a pinch, not a drag
  if (!e.isPrimary || e.button || !S.done || S.sel >= 0 || !(L.portrait || e.pointerType !== 'mouse')) return;
  lookLimits(); if (!lookRoom()) return;
  Object.assign(look, { id: e.pointerId, on: false, home: false, vx: 0, vy: 0, px: e.clientX, py: e.clientY, ox: look.x, oy: look.y, t: e.timeStamp });
});
function lookMove(e) {
  if (!look.on) {
    if (Math.hypot(e.clientX - look.px, e.clientY - look.py) < 8) return false;
    Object.assign(look, { on: true, seen: true, px: e.clientX, py: e.clientY, ox: look.x, oy: look.y, t: e.timeStamp }); lookEl.classList.remove('on'); clearTimeout(lookTimer);
    if (fxc.setPointerCapture) try { fxc.setPointerCapture(e.pointerId); } catch (_) { /* the pointer has already gone */ }
    S.hover = null; M.hov = null; lastPtr = null; fxc.style.cursor = 'grabbing'; syncNav(); return true;
  }
  const give = (v, lo, hi) => v < lo ? lo - (lo - v) * 0.3 : v > hi ? hi + (v - hi) * 0.3 : v, x = give(look.ox + e.clientX - look.px, look.x0, look.x1), y = give(look.oy + e.clientY - look.py, look.y0, look.y1);
  const dt = Math.max(0.004, (e.timeStamp - look.t) / 1000); look.vx += (clamp((x - look.x) / dt, -2400, 2400) - look.vx) * 0.4; look.vy += (clamp((y - look.y) / dt, -2400, 2400) - look.vy) * 0.4;
  look.x = x; look.y = y; look.t = e.timeStamp; return true;
}
function lookEnd(e) {
  if (look.id !== e.pointerId) return; if (look.on) { look.up = e.timeStamp; fxc.style.cursor = 'default'; if (reduced || e.timeStamp - look.t > 90) look.vx = look.vy = 0; }
  look.id = null; look.on = false;
}
fxc.addEventListener('pointerup', lookEnd); fxc.addEventListener('pointercancel', lookEnd);
fxc.addEventListener('touchmove', e => { if (look.on && e.cancelable) e.preventDefault(); }, { passive: false });      // some browsers would pull the page down to reload it
fxc.addEventListener('pointermove', e => {
  if (look.id === e.pointerId && lookMove(e)) return;
  const [ux, uy] = toUnit(e); let g = groupAt(ux, uy); S.tmx = ux; S.tmy = uy; S.mouseIn = true;
  const sp = g ? null : spotAt(ux, uy);
  if (sp !== M.hov) { M.hov = sp; if (sp) Snd.hover(); }
  if (sp && sp.kind === 'key') g = groups[1 + keyPetal(sp)];                 // a keystone stands for its petal
  const live = !!g && S.started && (S.done || g.state === 'lit');
  fxc.style.cursor = live || sp ? 'pointer' : 'default';
  scatter(ux, uy, e.timeStamp);
  if (g !== S.hover) { S.hover = g; if (live && !sp) Snd.hover(); syncNav(); }
});
fxc.addEventListener('pointerleave', () => { S.hover = null; M.hov = null; S.mouseIn = false; lastPtr = null; syncNav(); });
fxc.addEventListener('click', e => {
  Snd.unlock();
  if (e.timeStamp - look.up < 400) return;             // the end of a drag, not a tap
  if (e.timeStamp - cardUp < 400) return;              // the click a touch screen sends after a tap on a card: the card has left by then, so it lands on the sand and would close what the tap opened
  if (!S.started) return;
  const [ux, uy] = toUnit(e), g = groupAt(ux, uy);
  if (g && g.kind === 'petal') { if (S.sel !== g.k) openSection(g.k, ux, uy); return; }
  const sp = g ? null : spotAt(ux, uy);
  if (sp) { touchSpot(sp, ux, uy); return; }
  if (S.sel >= 0) { closeSection(); return; }
  if (!g) {                                            // a tap on the sand
    const [gx0, gy0] = unlift(ux, uy);
    if (plate.on && (Math.hypot(gx0, gy0) < 1.2 || tallAt(gx0, gy0))) { chips(ux, uy, 3, STONE, 0.011, 0.55, true); Snd.tick(pan(ux), 1 + Math.random() * 2); return; }
    puff(gx0, gy0, 5, 0.3); Snd.tick(pan(ux), 2 + Math.random() * 4);
    return;
  }
  if (!(S.done || g.state === 'lit')) return;
  shatter(g.panes, ux, uy);
});
const soundBtn = $('#sound');
function syncSound() { soundBtn.textContent = Snd.on ? 'Sound on' : 'Sound off'; soundBtn.setAttribute('aria-pressed', String(Snd.on)); }
$('#begin').addEventListener('click', () => { Snd.unlock(); Snd.setOn(true); syncSound(); Snd.ui(); startBuild(); });
$('#beginQuiet').addEventListener('click', () => { Snd.unlock(); Snd.setOn(false); syncSound(); startBuild(); });
$('#close').addEventListener('click', () => closeSection());
let smashTimer = 0;
$('#replay').addEventListener('click', () => {        // break the whole window; the colony starts again
  Snd.unlock(); Snd.ui(); clearTimeout(smashTimer);
  if (!S.started) { reset(true); return; }
  if (S.sel >= 0) closeSection(true);
  setTimeout(() => { const all = []; for (const g of groups) all.push(...g.panes); shatter(all, 0, 0); }, 230);
  smashTimer = setTimeout(() => reset(true), 1900);
});
soundBtn.addEventListener('click', () => { Snd.unlock(); Snd.setOn(!Snd.on); syncSound(); Snd.ui(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSection(); });
addEventListener('resize', () => { if (innerWidth !== L.W || innerHeight !== L.H) layout(); });

function reset(autostart) {
  clearTimeout(panelTimer); panel.classList.remove('open'); hintEl.classList.remove('on'); lookHome();
  Object.assign(S, { started: false, done: false, sel: -1, hover: null, flare: 0, day: 0, dayTarget: 0 });
  queue = []; bodies = []; sparks = []; setting = []; openPanes = []; dust = []; resetSpots();
  flows = []; cooling = [];
  makeGroups(); fillRose(mulberry32(seed)); layout();
  $('#gate').classList.toggle('gone', !!autostart); if (autostart) startBuild();
  syncNav(); hud();
}
reset(false);
// A link to a section (the other pages' Contact goes to /#contact) skips the entry screen: the window stands built and that card is open.
function openFromHash() {
  const h = location.hash.slice(1).toLowerCase(), k = h ? SECTIONS.findIndex(s => s.label.toLowerCase().replace(/[^a-z]/g, '') === h) : -1;
  if (k < 0) return;
  if (!S.started) { S.started = true; $('#gate').classList.add('gone'); M.t0 = T; showStage(); loadStates(); completeAll(); finish(true); S.day = 1; syncNav(); }
  if (S.done && S.sel !== k) playCard(k);
}
addEventListener('hashchange', openFromHash); openFromHash();
if (document.fonts && document.fonts.load) document.fonts.load('600 20px "Cormorant Garamond"').then(rebuildLead).catch(() => {});
requestAnimationFrame(frame);
// test hook: advance the simulation by fixed steps, independent of frame rate
window.__mock = {
  run(seconds, dt = 1 / 60) { for (let t = 0; t < seconds; t += dt) { T += dt; update(dt); } render(); drawFx(); return this.info(); },
  set: (n, k) => setState(n, k), chips: (...a) => chips(...a), draw: () => drawFx(),
  info: () => ({ t: +T.toFixed(2), set: S.setTotal, total: S.total, done: S.done, day: +S.day.toFixed(2), queue: queue.length, bodies: bodies.length,
    lit: groups.filter(g => g.state === 'lit').length, gl: !!gl, sel: S.sel, gs: +L.gs.toFixed(2), lead: !gl || leadThere(), pace: pace.stop ? 'settled' : 'watching', open: openPanes.length, busy: flows.length, flows: flows.length, lake: +S.lake.toFixed(2), plate: plate.on, fire: M.fire.join(''), door: M.door, hour: M.hour, st: ST.ready ? JSON.stringify(ST.cur) : 'loading', rubble: ST.rubble.length }),
  spots: () => SPOTS.map(s => { const [x, y] = spotPos(s); return { kind: s.kind, i: s.i, x: Math.round(L.cx + look.x + x * L.R), y: Math.round(L.cy + look.y + y * L.R), r: Math.round(s.r * L.R) }; }),
  look: () => ({ x: Math.round(look.x), y: Math.round(look.y), on: look.on, lim: [look.x0, look.x1, look.y0, look.y1].map(Math.round) }),
};
})();

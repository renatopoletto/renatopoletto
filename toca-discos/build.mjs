// Toca-discos direct-drive (Anatomy skill, tamanho Figure, mobile first). Node: node build.mjs [--light]
// Unidade do mundo: 1 = 2 mm. x = direita, y = frente (voltada para a câmera), z = para cima.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const SKILL = "/root/.claude/skills/anatomy";
const k = await import(`${SKILL}/kit/iso-kit.mjs`);
const G = await import(`${SKILL}/kit/lathe.mjs`);
const { kitScript } = await import(`${SKILL}/scripts/inline-kit.mjs`);

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const TAU = Math.PI * 2;

const WIDTH = 390, HEIGHT = 270;
const DESK = { x: -138, y: -112, w: 276, d: 224, r: 12 };
const PLINTH = { x: -118, y: -96, w: 240, d: 192, r: 7 };      // topo prateado, z 22..46
const BASE = { x: -112, y: -90, w: 228, d: 180, r: 6 };        // base preta, z 9..22
const TOP_Z = 46;
const C = [-32, -6];                                            // eixo do prato
const PLATTER_R = 83, PLATTER_Z0 = 47, PLATTER_H = 14, PLATTER_TOP = PLATTER_Z0 + PLATTER_H; // prato de 332 mm
const MAT_R = 80, MAT_H = 1.4, REC_R = 76, REC_H = 1, LABEL_R = 25;
const REC_TOP = PLATTER_TOP + MAT_H + REC_H;                    // 63.4
const LABEL_TOP = REC_TOP + 0.6;
const RIBS = 36, PHASES = 20;                                   // estrias e pontos: período de 10°, 20 quadros

// braço: pivô, comprimento efetivo e geometria (pivô–eixo = 108,4 u ≈ 217 mm; braço 230 mm = 115 u)
const PV = [54, -72];
const LE = 115, LT = 109, ZA = 69.8, LIFT = 9;
const R_IN = 73, R_OUT = 30, R_REST = 100;                      // sulco externo 146 mm, interno 60 mm
const ARM_FRAMES = 30;

// fader de pitch: curso ±26 u, deslizante em y
const FADER_X = 94, FADER_RANGE = 26;

const P = k.fitProjection(
  [...k.boxCorners(DESK, -10, 0), [PV[0], PV[1], 80], [C[0], C[1], 66], [118, 96, 52]],
  WIDTH, HEIGHT, { pad: 6, azimuth: 36 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

/* ---------- mesa de madeira ---------- */
function desk() {
  const out = [`<path class="iso-halo" d="${k.haloOf(DESK, -10, 10, P)}"/>`];
  out.push(S(k.slabOf(DESK, -10, 10, P, 8, 1.2), { tone: "mid" }));
  const inset = k.insetPlan(DESK, 10);
  out.push(L(k.planOutline(inset, 0, P, 6), { tone: "lo" }));
  const grain = [];
  for (let y = -88; y <= 88; y += 22) grain.push(k.lineOnTop([inset.x, y], [inset.x + inset.w, y], 0, P));
  out.push(L(grain.join(""), { tone: "faint" }));
  out.push(D(k.corners(DESK, 16).map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  return out.join("");
}

/* ---------- corpo: pés, base preta, topo prateado ---------- */
function body() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, 0, 22, P)}" style="filter:blur(5px)"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 22))) {
    out.push(S(k.cylinder(x, y, 9, 0, 3, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 7.2, 3, 6, P, 28, 0.4), { tone: "mid" }));
    out.push(L(k.ring(x, y, 4.6, 9, P, 20), { tone: "lo" }));
  }
  out.push(S(k.slabOf(BASE, 9, 13, P, 6, 0.8), { tone: "lo" }));
  out.push(S(k.slabOf(PLINTH, 22, TOP_Z - 22, P, 7, 1.2), { tone: "mid", crease: "lo" }));
  const inset = k.insetPlan(PLINTH, 6);
  out.push(L(k.planOutline(inset, TOP_Z, P, 6), { tone: "lo" }));
  const screws = k.corners(PLINTH, 9);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, TOP_Z, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, TOP_Z])), { size: 0.5 }));
  out.push(L(k.ring(C[0], C[1], PLATTER_R + 3.2, TOP_Z, P, 72), { tone: "lo" })); // poço do prato
  return out.join("");
}

/* ---------- prato, tapete, disco ---------- */
const PF = G.frameAlong([C[0], C[1], PLATTER_Z0], [0, 0, 1]);
const PFT = G.frameAlong([C[0], C[1], PLATTER_TOP], [0, 0, 1]);
const RIB_PERIOD = TAU / RIBS;
const phaseOf = (i) => (i / PHASES) * RIB_PERIOD;
const PHASE_FRAMES = Array.from({ length: PHASES }, (_, i) => ({
  ribs: G.ribsOf(PF, 0, PLATTER_H, PLATTER_R, RIBS, P, { phase: phaseOf(i), seams: true }),
  dots: D(G.dotsOf(PFT, 0, 81.6, RIBS, P, { phase: phaseOf(i), all: true }), { size: 0.5 }),
}));
function platter() {
  const out = [];
  out.push(S(G.disc(0, PLATTER_H, PLATTER_R, PF, P), { tone: "hi", crease: "lo" }));
  out.push(`<path data-part="ribs" class="iso-line" data-tone="faint" d="${PHASE_FRAMES[0].ribs}"/>`);
  out.push(L(k.ring(C[0], C[1], 79, PLATTER_TOP, P, 72), { tone: "lo" }));
  out.push(`<g data-part="dots">${PHASE_FRAMES[0].dots}</g>`);
  out.push(S(k.cylinder(C[0], C[1], MAT_R, PLATTER_TOP, MAT_H, P, 72, 0.3), { tone: "lo", crease: "faint" }));
  out.push(S(k.cylinder(C[0], C[1], REC_R, PLATTER_TOP + MAT_H, REC_H, P, 72, 0.3), { tone: "lo", crease: "faint" }));
  // sulcos: faixas separadas por anéis, do sulco externo (146 mm) ao interno (60 mm)
  const grooves = [];
  for (const r of [72, 67, 66, 58, 57, 49, 48, 40, 39, 32]) grooves.push(k.ring(C[0], C[1], r, REC_TOP, P, 72));
  out.push(L(grooves.join(""), { tone: "faint" }));
  out.push(S(k.cylinder(C[0], C[1], LABEL_R, REC_TOP, 0.6, P, 48), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(C[0], C[1], 22, LABEL_TOP, P, 36) + k.ring(C[0], C[1], 5, LABEL_TOP, P, 16), { tone: "lo" }));
  out.push(`<path data-part="mark" class="iso-line" data-tone="mid" d=""/>`);
  out.push(S(k.cylinder(C[0], C[1], 1.8, LABEL_TOP, 8, P, 16), { tone: "hi", lit: true }));
  return out.join("");
}

/* ---------- comandos do painel ---------- */
function powerKnob() {
  const [x, y] = [-102, -80];
  return [
    S(k.cylinder(x, y, 9, TOP_Z, 1.2, P, 32), { tone: "lo" }),
    S(k.cylinder(x, y, 7, TOP_Z + 1.2, 6, P, 32, 0.4), { tone: "hi", crease: "lo" }),
    L(k.knurl(x, y, 7, TOP_Z + 1.6, TOP_Z + 6.8, 28, P), { tone: "faint" }),
    L(k.lineOnTop([x, y], [x + 5, y - 3], TOP_Z + 7.2, P), { tone: "hi" }),
    D([at([x, y, TOP_Z + 7.2])], { size: 0.5, tone: "hi" }),
  ].join("");
}
const BTN = { start: { x: -110, y: 78, w: 26, d: 14, r: 3 }, s33: { x: -78, y: 78, w: 13, d: 14, r: 2.4 }, s45: { x: -61, y: 78, w: 13, d: 14, r: 2.4 } };
const button = (name, label, size) => {
  const b = BTN[name];
  return [
    S(k.slabOf(b, TOP_Z, 3.2, P, 3, 0.5), { tone: "hi", crease: "lo" }),
    k.faceTextSvg(k.topMatrix([b.x + b.w / 2, b.y + b.d / 2 + size * 0.35], TOP_Z + 3.2, P, "x"), label, { size, tone: "mid", anchor: "middle" }),
  ].join("");
};
const buttons = () => [
  `<g data-part="btn-start">${button("start", "START/STOP", 3.2)}</g>`,
  `<g data-part="btn-33">${button("s33", "33", 4.4)}</g>`,
  `<g data-part="btn-45">${button("s45", "45", 4.4)}</g>`,
  S(k.cylinder(-100, 70, 1.6, TOP_Z, 0.8, P, 16), { tone: "mid" }),
  `<g data-part="led">${D([at([-100, 70, TOP_Z + 0.8])], { size: 0.9, tone: "lit" })}</g>`,
].join("");
function labelPlate() {
  const b = { x: 54, y: 72, w: 58, d: 16, r: 2 };
  const out = [S(k.slabOf(b, TOP_Z, 0.8, P, 3, 0.3), { tone: "lo", crease: "none" })];
  out.push(k.faceTextSvg(k.topMatrix([b.x + 6, b.y + 7], TOP_Z + 0.8, P, "x"), "DIRECT DRIVE", { size: 4.4, tone: "mid" }));
  out.push(L(k.lineOnTop([b.x + 6, b.y + 11.5], [b.x + b.w - 6, b.y + 11.5], TOP_Z + 0.8, P), { tone: "faint", free: true }));
  out.push(D([[b.x + 3, b.y + 3], [b.x + b.w - 3, b.y + 3], [b.x + 3, b.y + b.d - 3], [b.x + b.w - 3, b.y + b.d - 3]].map(([x, y]) => at([x, y, TOP_Z + 0.8])), { size: 0.4 }));
  return out.join("");
}
function faderSlot() {
  const slot = { x: FADER_X - 2.4, y: -FADER_RANGE - 8, w: 4.8, d: FADER_RANGE * 2 + 16, r: 2 };
  const out = [S(k.slabOf(k.insetPlan({ x: FADER_X - 12, y: -FADER_RANGE - 14, w: 24, d: FADER_RANGE * 2 + 28, r: 3 }, 0), TOP_Z, 0.6, P, 3), { tone: "lo", crease: "none" })];
  out.push(L(k.planOutline(slot, TOP_Z + 0.6, P, 3), { tone: "mid" }));
  const left = k.topTicks(-FADER_RANGE, FADER_RANGE, FADER_RANGE / 8, 4, FADER_X - 10.2, TOP_Z + 0.6, [1.8, 3.4], P, "y");
  const right = k.topTicks(-FADER_RANGE, FADER_RANGE, FADER_RANGE / 8, 4, FADER_X + 6.8, TOP_Z + 0.6, [1.8, 3.4], P, "y");
  const edges = [FADER_X - 10.2, FADER_X + 6.8].map((x) => k.lineOnTop([x, -FADER_RANGE], [x, FADER_RANGE], TOP_Z + 0.6, P));
  out.push(L(edges.join(""), { tone: "lo" }));
  out.push(D([FADER_X - 10.2, FADER_X + 6.8].flatMap((x) => [[x, -FADER_RANGE], [x, FADER_RANGE]]).map(([x, y]) => at([x, y, TOP_Z + 0.6])), { size: 0.4 }));
  out.push(L(left.minor + right.minor, { tone: "lo" }), L(left.major + right.major, { tone: "hi" }));
  out.push(D([[FADER_X - 10.4, -FADER_RANGE - 10], [FADER_X + 10.4, -FADER_RANGE - 10], [FADER_X - 10.4, FADER_RANGE + 10], [FADER_X + 10.4, FADER_RANGE + 10]].map(([x, y]) => at([x, y, TOP_Z + 0.6])), { size: 0.42 }));
  return out.join("");
}
function faderKnob() {
  const knob = { x: FADER_X - 6.5, y: -4.5, w: 13, d: 9, r: 1.8 };
  return [
    S(k.slabOf(knob, TOP_Z + 0.6, 4.6, P, 3, 0.5), { tone: "hi", crease: "lo" }),
    L(k.lineOnTop([knob.x + 2, 0], [knob.x + knob.w - 2, 0], TOP_Z + 5.2, P), { tone: "mid" }),
    D([at([knob.x + 2, 0, TOP_Z + 5.2]), at([knob.x + knob.w - 2, 0, TOP_Z + 5.2])], { size: 0.42 }),
  ].join("");
}

/* ---------- braço: geometria resolvida e quadros por ângulo ---------- */
function intersect(c0, r0, c1, r1) {
  const dx = c1[0] - c0[0], dy = c1[1] - c0[1], d = Math.hypot(dx, dy);
  const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r0 * r0 - a * a));
  const mx = c0[0] + (a * dx) / d, my = c0[1] + (a * dy) / d;
  return [[mx + (h * dy) / d, my - (h * dx) / d], [mx - (h * dy) / d, my + (h * dx) / d]];
}
const pickFront = (list) => list.sort((p, q) => q[1] - p[1])[0];
const S_IN = pickFront(intersect(PV, LE, C, R_IN));
const S_OUT = pickFront(intersect(PV, LE, C, R_OUT));
const S_REST = pickFront(intersect(PV, LE, C, R_REST));
const phiOf = (s) => Math.atan2(s[1] - PV[1], s[0] - PV[0]);
const PHI_IN = phiOf(S_IN), PHI_REST = PHI_IN - (20 * Math.PI) / 180; // repouso: braço girado 20° para fora do prato
const smooth = (t) => t * t * (3 - 2 * t);
function armFrame(t) {
  const swing = smooth(Math.min(1, t / 0.7));
  const lift = LIFT * (1 - smooth(Math.max(0, Math.min(1, (t - 0.7) / 0.3))));
  const phi = PHI_REST + (PHI_IN - PHI_REST) * swing;
  const h = [Math.cos(phi) * LE, Math.sin(phi) * LE, lift];
  const norm = Math.hypot(...h);
  const dir = h.map((v) => v / norm);
  const origin = [PV[0], PV[1], ZA];
  const F = G.frameAlong(origin, dir);
  const out = [];
  out.push(S(G.disc(-26, -8, 5.6, F, P), { tone: "hi", crease: "lo" }));                    // contrapeso
  out.push(L(G.ribsOf(F, -25, -9, 5.6, 22, P, { seams: true }), { tone: "faint" }));
  out.push(S(G.disc(-8, 0, 1.6, F, P), { tone: "mid", crease: "none" }));
  out.push(S(G.disc(0, LT, 2.4, F, P), { tone: "hi", crease: "lo" }));                      // tubo
  out.push(L(G.circleOf(F, LT * 0.2, 2.4, P, 16) + G.circleOf(F, LT * 0.78, 2.4, P, 16), { tone: "lo" }));
  const head = origin.map((v, i) => v + dir[i] * LE);
  const ang = phi + 0.35, u = [Math.cos(ang), Math.sin(ang)], v = [-Math.sin(ang), Math.cos(ang)];
  const rect = (hl, hw, off = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [head[0] + u[0] * (a * hl + off) + v[0] * b * hw, head[1] + u[1] * (a * hl + off) + v[1] * b * hw]);
  out.push(S(k.extrude(rect(7, 3.4), head[2] - 1.9, 1.3, P), { tone: "hi", crease: "lo", lit: true }));  // porta-cápsula
  out.push(S(k.extrude(rect(3.4, 2.2, -0.6), head[2] - 5.4, 3.5, P), { tone: "mid", crease: "lo" }));   // cápsula
  out.push(L(k.segment([head[0], head[1], head[2] - 5.4], [head[0], head[1], head[2] - 6.6], P), { tone: "hi" }));
  return out.join("");
}
const ARM_BAKED = Array.from({ length: ARM_FRAMES + 1 }, (_, i) => armFrame(i / ARM_FRAMES));
const restPost = (() => {
  const q = [PV[0] + Math.cos(PHI_REST) * 66, PV[1] + Math.sin(PHI_REST) * 66];
  return [
    S(k.cylinder(q[0], q[1], 5.4, TOP_Z, 1.4, P, 20), { tone: "lo" }),
    S(k.cylinder(q[0], q[1], 2.2, TOP_Z + 1.4, 24.4, P, 16), { tone: "mid", crease: "none" }),
    S(k.cylinder(q[0], q[1], 3.6, TOP_Z + 25.8, 1.6, P, 20, 0.3), { tone: "hi", crease: "lo" }),
  ].join("");
})();
function tower() {
  const out = [
    S(k.cylinder(PV[0], PV[1], 17, TOP_Z, 4, P, 40, 0.5), { tone: "lo" }),
    S(k.cylinder(PV[0], PV[1], 12.5, TOP_Z + 4, 3, P, 36, 0.4), { tone: "mid" }),
    S(k.cylinder(PV[0], PV[1], 9, TOP_Z + 7, 9, P, 32), { tone: "mid", crease: "none" }),
    L(G.circleOf(G.frameAlong([PV[0], PV[1], TOP_Z + 7], [0, 0, 1]), 0, 12.5, P, 36), { tone: "faint" }),
    S(k.slabOf({ x: PV[0] - 7, y: PV[1] - 7, w: 14, d: 14, r: 2.4 }, TOP_Z + 16, 14, P, 3, 0.5), { tone: "hi", crease: "lo" }),
    L(k.planOutline(k.insetPlan({ x: PV[0] - 7, y: PV[1] - 7, w: 14, d: 14, r: 2.4 }, 2.2), TOP_Z + 30, P, 3), { tone: "faint" }),
    D(byDepth([[PV[0] - 12, PV[1]], [PV[0] + 12, PV[1]], [PV[0], PV[1] + 12], [PV[0], PV[1] - 12]]).map(([x, y]) => at([x, y, TOP_Z + 7])), { size: 0.45 }),
  ];
  return out.join("");
}

/* ---------- montagem ---------- */
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Toca-discos direct-drive sobre uma mesa de madeira. O prato de 332 mm, com estrias na lateral e um anel de pontos no topo, gira sob um tapete e um disco de 12 polegadas. O braço, com contrapeso e porta-cápsula, desce do suporte ao sulco externo; o fader de pitch ao lado ajusta a velocidade e os botões escolhem 33 ou 45 rotações por minuto.",
  body: [
    desk(),
    body(),
    powerKnob(),
    platter(),
    restPost,
    tower(),
    `<g data-part="arm">${ARM_BAKED[0]}</g>`,
    faderSlot(),
    `<g data-part="fader">${faderKnob()}</g>`,
    labelPlate(),
    buttons(),
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const ARM_BAKED = ${JSON.stringify(ARM_BAKED)};
const PHASE_FRAMES = ${JSON.stringify(PHASE_FRAMES)};
const C = ${JSON.stringify(C)}, REC_TOP = ${LABEL_TOP}, TAU = ${TAU}, RIBS = ${RIBS}, PHASES = ${PHASES}, ARM_FRAMES = ${ARM_FRAMES};
const FADER_RANGE = ${FADER_RANGE}, PITCH_MAX = 0.08;
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const q = (name) => svg.querySelector('[data-part="' + name + '"]');
const arm = q("arm"), ribs = q("ribs"), dots = q("dots"), mark = q("mark"), fader = q("fader"), led = q("led");
const btn = { start: q("btn-start"), 33: q("btn-33"), 45: q("btn-45") };
const readout = document.querySelector("[data-readout]");
const ui = { run: document.querySelector("[data-act=run]"), 33: document.querySelector("[data-rpm='33']"), 45: document.querySelector("[data-rpm='45']") };
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const fmt = (v, d = 1) => v.toFixed(d).replace(".", ",");
const BASES = { 33: 100 / 3, 45: 45 };
const TOUR = [
  { run: true, base: 33, pitch: 0, t: 3.4 }, { run: true, base: 33, pitch: 0.06, t: 2.6 },
  { run: true, base: 45, pitch: 0, t: 3.2 }, { run: true, base: 45, pitch: -0.06, t: 2.6 },
  { run: false, base: 45, pitch: 0, t: 2.6 },
];
const state = { run: false, base: 33, pitch: 0 };
let omega = 0, angle = 0, armPos = 0, pitchNow = 0, shown = { arm: -1, phase: -1, text: "", btn: "" };
let frame = 0, last = 0, clock = 0, touring = true, visible = false, idleTimer = 0;
function tourAt(t) { const total = TOUR.reduce((a, s) => a + s.t, 0); let u = t % total; for (const s of TOUR) { if (u < s.t) return s; u -= s.t; } return TOUR[0]; }
function draw() {
  const armIndex = Math.round(armPos * ARM_FRAMES);
  if (armIndex !== shown.arm) { shown.arm = armIndex; arm.innerHTML = ARM_BAKED[armIndex]; }
  const period = TAU / RIBS;
  const phase = Math.floor((((angle % period) + period) % period) / period * PHASES) % PHASES;
  if (phase !== shown.phase) { shown.phase = phase; ribs.setAttribute("d", PHASE_FRAMES[phase].ribs); dots.innerHTML = PHASE_FRAMES[phase].dots; }
  const a = angle, z = REC_TOP;
  const r1 = (r0, r1_, ang) => segment([C[0] + Math.cos(ang) * r0, C[1] + Math.sin(ang) * r0, z], [C[0] + Math.cos(ang) * r1_, C[1] + Math.sin(ang) * r1_, z], P);
  mark.setAttribute("d", r1(5, 22, a));
  fader.setAttribute("transform", translateAlong(P, [0, -pitchNow / PITCH_MAX * FADER_RANGE, 0]));
  const pressed = (state.run ? "S" : "") + state.base;
  if (pressed !== shown.btn) {
    shown.btn = pressed;
    btn.start.setAttribute("transform", state.run ? translateAlong(P, [0, 0, -0.8]) : "");
    btn[33].setAttribute("transform", state.base === 33 ? translateAlong(P, [0, 0, -0.8]) : "");
    btn[45].setAttribute("transform", state.base === 45 ? translateAlong(P, [0, 0, -0.8]) : "");
    led.style.opacity = state.run ? "1" : "0.15";
    ui.run.textContent = state.run ? "Parar" : "Iniciar";
    ui.run.setAttribute("aria-pressed", String(state.run));
    for (const key of [33, 45]) ui[key].setAttribute("aria-pressed", String(state.base === key));
  }
  const rpm = omega / TAU * 60;
  const text = (rpm < 0.05 ? "parado" : fmt(rpm) + " rpm") + " · pitch " + (pitchNow >= 0 ? "+" : "−") + fmt(Math.abs(pitchNow) * 100) + "%";
  if (text !== shown.text) { shown.text = text; readout.textContent = text; }
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring) { clock += dt; const s = tourAt(clock); state.run = s.run; state.base = s.base; state.pitch = s.pitch; }
  pitchNow = calm ? state.pitch : pitchNow + (state.pitch - pitchNow) * (1 - Math.exp(-dt / 0.2));
  if (Math.abs(state.pitch - pitchNow) < 0.0004) pitchNow = state.pitch;
  const want = state.run ? BASES[state.base] * (1 + pitchNow) / 60 * TAU : 0;
  const tau = want > omega ? 0.45 : 1.4;
  omega = calm ? want : omega + (want - omega) * (1 - Math.exp(-dt / tau));
  if (Math.abs(want - omega) < 0.004) omega = want;
  angle += omega * dt;
  const armWant = state.run ? 1 : 0;
  armPos = calm ? armWant : clamp(armPos + Math.sign(armWant - armPos) * dt / 1.5, 0, 1);
  if (Math.abs(armWant - armPos) < 0.002) armPos = armWant;
  draw();
  const settled = !touring && omega === want && armPos === armWant && pitchNow === state.pitch;
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const hold = () => { touring = false; clearTimeout(idleTimer); idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 6000); run(); };
const setPitch = (p) => { hold(); state.pitch = clamp(p, -PITCH_MAX, PITCH_MAX); stage.setAttribute("aria-valuenow", String(Math.round(state.pitch * 1000) / 10)); stage.setAttribute("aria-valuetext", "pitch " + (state.pitch >= 0 ? "+" : "−") + fmt(Math.abs(state.pitch) * 100) + "%"); };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
let pressed = false;
const fromEvent = (event) => { const box = svg.getBoundingClientRect(); setPitch(((event.clientX - box.left) / box.width - 0.5) * 2 * PITCH_MAX); };
stage.addEventListener("pointerdown", (event) => { pressed = true; stage.setPointerCapture?.(event.pointerId); fromEvent(event); });
stage.addEventListener("pointermove", (event) => { if (pressed) fromEvent(event); });
const release = (event) => { pressed = false; stage.releasePointerCapture?.(event.pointerId); };
stage.addEventListener("pointerup", release);
stage.addEventListener("pointercancel", release);
stage.addEventListener("keydown", (event) => {
  const step = event.shiftKey ? 0.02 : 0.005;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") { event.preventDefault(); setPitch(state.pitch + step); }
  else if (event.key === "ArrowLeft" || event.key === "ArrowDown") { event.preventDefault(); setPitch(state.pitch - step); }
  else if (event.key === "Home") { event.preventDefault(); setPitch(0); }
  else if (event.key === " " || event.key === "Enter") { event.preventDefault(); hold(); state.run = !state.run; }
  else if (event.key === "3") { hold(); state.base = 33; }
  else if (event.key === "4") { hold(); state.base = 45; }
});
ui.run.addEventListener("click", () => { hold(); state.run = !state.run; });
ui[33].addEventListener("click", () => { hold(); state.base = 33; });
ui[45].addEventListener("click", () => { hold(); state.base = 45; });
draw();
`;

const controls = `
<style>
.tt-ctl{display:flex;gap:8px;margin:14px 0 0}
.tt-ctl button{flex:1;min-height:44px;border:1px solid var(--anatomy-lo);border-radius:8px;background:transparent;color:var(--anatomy-strong);font:600 14px var(--anatomy-mono);letter-spacing:.04em;cursor:pointer;-webkit-tap-highlight-color:transparent}
.tt-ctl button[aria-pressed="true"]{background:var(--anatomy-strong);color:var(--anatomy-paper);border-color:var(--anatomy-strong)}
.tt-ctl button:focus-visible{outline:1px solid var(--anatomy-muted);outline-offset:3px}
</style>
<div class="tt-ctl" role="group" aria-label="Controles do toca-discos">
  <button type="button" data-act="run" aria-pressed="false">Iniciar</button>
  <button type="button" data-rpm="33" aria-pressed="true" aria-label="33 e um terço rotações por minuto">33⅓</button>
  <button type="button" data-rpm="45" aria-pressed="false" aria-label="45 rotações por minuto">45</button>
</div>`;

const plateBody = k.plateHtml({
  fig: "Fig 1",
  title: "Toca-discos direct-drive",
  hint: "Arraste: pitch",
  readout: "parado · pitch +0,0%",
  keys: [
    { mark: "lit", label: "Porta-cápsula: a agulha pousa no sulco externo" },
    { mark: "raised", label: "Prato com estrias e anel de pontos, fader de pitch à direita" },
  ],
  caption:
    "Toca-discos direct-drive em corte isométrico, a partir da imagem de referência. O prato gira a 33⅓ ou 45 rpm, o que dá uma volta a cada 1,8 s ou 1,33 s; o fader desloca a velocidade em até ±8% (faixa ilustrativa). Um LP de 12 polegadas tem o sulco externo a 146 mm e o interno a 60 mm do centro. As proporções do prato (332 mm) e do braço (230 mm) são aproximadas. Os botões abaixo iniciam, param e trocam a rotação.",
  body: `<div class="iso-stage" tabindex="0" role="slider" style="touch-action:pan-y" aria-label="Pitch do toca-discos: arraste, ou use as setas, para ajustar a velocidade" aria-valuemin="-8" aria-valuemax="8" aria-valuenow="0" aria-valuetext="pitch +0,0%">${svg}</div>${controls}`,
});

const file = theme === "light" ? "toca-discos-light.html" : "toca-discos.html";
writeFileSync(join(HERE, file), k.pageHtml({ title: "Toca-discos direct-drive", theme, body: plateBody, script: kitScript() + live, width: 440 }));
console.log("wrote", file, "| arm frames", ARM_BAKED.length, (ARM_BAKED.join("").length / 1024).toFixed(0) + " KB | phases", (PHASE_FRAMES.map((f) => f.ribs + f.dots).join("").length / 1024).toFixed(0) + " KB");
console.log("S_IN", S_IN.map((v) => v.toFixed(1)), "S_OUT", S_OUT.map((v) => v.toFixed(1)), "S_REST", S_REST.map((v) => v.toFixed(1)), "phi in/rest", (PHI_IN * 57.3).toFixed(1), (PHI_REST * 57.3).toFixed(1));

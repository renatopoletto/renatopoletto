// BYD Dolphin Mini em corte, mobile first (Anatomy skill, tamanho Hero). Node: node build.mjs [--light]
// Unidade do mundo: 1 = 10 mm. x = frente do carro, y = esquerda (lado do motorista, voltado para a câmera), z = para cima.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const SKILL = "/root/.claude/skills/anatomy";
const k = await import(`${SKILL}/kit/iso-kit.mjs`);
const G = await import(`${SKILL}/kit/lathe.mjs`);
const { kitScript } = await import(`${SKILL}/scripts/inline-kit.mjs`);

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

const WIDTH = 390, HEIGHT = 300; // mobile first: pensado para 390 px de largura
const PLATE = { x: -214, y: -118, w: 428, d: 236, r: 10 };
const PLATE_H = 10, FOOT_H = 4;

// verdadeiros (ficha BYD Brasil + fontes concordantes): comprimento 3780 mm, entre-eixos 2500 mm
const WB = 125;                 // metade do entre-eixos: rodas em x = ±125
const TIRE_R = 30, TIRE_W = 18, TRACK = 74;
const WHEELS = [[WB, TRACK], [WB, -TRACK], [-WB, TRACK], [-WB, -TRACK]];
const PACK = { x: -100, y: -56, w: 200, d: 112, r: 6 };
const PACK_Z0 = 14, PACK_TOP = 26;
const MAX_KW = 55;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [0, 0, 142], [190, 0, 60], [-190, 0, 60], [0, 85, 142], [0, -85, 142]],
  WIDTH, HEIGHT, { pad: 8, azimuth: 42 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const FY = G.frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const yPrism = (poly, y0, y1, style) => S(G.prismOf(FY, poly, y0, y1, P), style);
const yFrame = (x, z) => G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const yDisc = (x, z, y0, y1, r, style, opts) => S(G.disc(y0, y1, r, yFrame(x, z), P, opts), style);

/* ---------- bancada ---------- */
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 24))) {
    out.push(S(k.cylinder(x, y, 8, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 6), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 12);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  const strip = { x: -150, y: PLATE.y + PLATE.d - 16, w: 300, d: 8, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 5, 5, strip.y + 0.8, 0.6, [2, 3.8], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 4, 0.6]), at([strip.x + strip.w - 2, strip.y + 4, 0.6])], { size: 0.5 }));
  const label = { x: -200, y: 84, w: 56, d: 22, r: 2 };
  out.push(S(k.slabOf(label, 0, 1.2, P, 3, 0.3), { tone: "lo", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 6, label.y + 9], 1.2, P, "x"), "DOLPHIN MINI", { size: 4.2, tone: "mid" }));
  [label.y + 14.5, label.y + 17.5].forEach((y, i) => out.push(L(k.lineOnTop([label.x + 6, y], [label.x + label.w - 6 - i * 12, y], 1.2, P), { tone: "faint", free: true })));
  out.push(D([[label.x + 3, label.y + 3], [label.x + label.w - 3, label.y + 3], [label.x + 3, label.y + label.d - 3], [label.x + label.w - 3, label.y + label.d - 3]].map(([x, y]) => at([x, y, 1.2])), { size: 0.42 }));
  return out.join("");
}

/* ---------- carroceria: perfis laterais convexos, extrudados em y ---------- */
const LOWER = [[-182, 16], [186, 16], [192, 28], [192, 46], [181, 64], [95, 76], [-190, 80], [-190, 50], [-186, 28]];
const GREEN = [[-178, 80], [95, 78], [44, 136], [-118, 138], [-166, 100]];
const FRONT = [[182, 16], [186, 16], [192, 28], [192, 46], [184, 62], [182, 62]];
const REAR = [[-182, 16], [-170, 16], [-170, 80], [-190, 80], [-190, 50], [-186, 28]];

function farWall() {
  const out = [];
  out.push(yPrism(LOWER, -87, -84, { tone: "mid", crease: "faint" }));
  out.push(yPrism(GREEN, -79, -78, { tone: "faint", crease: "faint" }));
  return out.join("");
}
const pillarsFar = () => [
  yPrism([[88, 76], [100, 76], [52, 136], [40, 136]], -80, -75, { tone: "mid" }),
  yPrism([[-14, 76], [-4, 76], [-4, 138], [-14, 138]], -80, -75, { tone: "mid" }),
  yPrism([[-182, 80], [-168, 80], [-122, 138], [-134, 138]], -80, -75, { tone: "mid" }),
  S(k.slabOf({ x: -134, y: -79, w: 176, d: 5, r: 1 }, 136, 5, P, 2, 0.4), { tone: "mid" }),
].join("");
const pillarsNear = () => [
  yPrism([[88, 76], [100, 76], [52, 136], [40, 136]], 75, 80, { tone: "mid" }),
  yPrism([[-14, 76], [-4, 76], [-4, 138], [-14, 138]], 75, 80, { tone: "mid" }),
  yPrism([[-182, 80], [-168, 80], [-122, 138], [-134, 138]], 75, 80, { tone: "mid" }),
  S(k.slabOf({ x: -134, y: 74, w: 176, d: 5, r: 1 }, 136, 5, P, 2, 0.4), { tone: "mid" }),
].join("");
const headerRear = () => S(k.slabOf({ x: -138, y: -79, w: 12, d: 158, r: 1.5 }, 136, 5, P, 2, 0.4), { tone: "mid" });
const headerFront = () => S(k.slabOf({ x: 40, y: -79, w: 12, d: 158, r: 1.5 }, 136, 5, P, 2, 0.4), { tone: "mid" });
const rocker = () => [
  S(k.slabOf({ x: -100, y: 84, w: 200, d: 3, r: 1 }, 16, 14, P, 2, 0.4), { tone: "mid" }),
  D([-80, -40, 0, 40, 80].map((x) => at([x, 87, 23])), { size: 0.45 }),
].join("");

function frontEnd() {
  const out = [yPrism(FRONT, -85, 85, { tone: "mid", crease: "faint" })];
  // grelha e faróis na face frontal (plano x = 192)
  const face = (y, z) => [192, y, z];
  out.push(L(k.segment(face(-50, 34), face(50, 34), P) + k.segment(face(-50, 40), face(50, 40), P), { tone: "faint" }));
  out.push(D([face(-50, 34), face(50, 34), face(-50, 40), face(50, 40)].map(at), { size: 0.45 }));
  for (const y of [-64, 40]) out.push(S(k.slabOf({ x: 189, y, w: 4, d: 24, r: 1.6 }, 46, 9, P, 3, 0.3), { tone: "hi", crease: "lo" }));
  return out.join("");
}
function rearEnd() {
  const out = [yPrism(REAR, -85, 85, { tone: "mid", crease: "faint" })];
  for (const y of [-72, 52]) out.push(S(k.slabOf({ x: -192, y, w: 4, d: 20, r: 1.4 }, 52, 8, P, 3, 0.3), { tone: "hi", crease: "lo" }));
  return out.join("");
}

/* ---------- rodas: pneus e aros fixos, raios reconstruídos a cada quadro ---------- */
const RIM_R = 21, SPOKE_FROM = 6, SPOKE_TO = 19.5;
function wheelBody(x, yc) {
  const F = yFrame(x, TIRE_R);
  const out = [];
  out.push(S(G.disc(yc - TIRE_W / 2, yc + TIRE_W / 2, TIRE_R, F, P), { tone: "lo", crease: "faint" }));
  out.push(L(G.ribsOf(F, yc - TIRE_W / 2, yc + TIRE_W / 2, TIRE_R, 44, P), { tone: "faint" }));
  out.push(S(G.disc(yc + TIRE_W / 2 - 1.4, yc + TIRE_W / 2, RIM_R, F, P), { tone: "hi", crease: "lo" }));
  out.push(L(G.circleOf(F, yc + TIRE_W / 2, 19.5, P, 48) + G.circleOf(F, yc + TIRE_W / 2, 9, P, 24), { tone: "lo" }));
  out.push(S(G.disc(yc + TIRE_W / 2, yc + TIRE_W / 2 + 1.6, 5.2, F, P), { tone: "mid", crease: "lo" }));
  return out.join("");
}
const spokesAt = (x, yc) => `<path data-spokes="${x},${yc}" class="iso-line" data-tone="mid" d=""/>`;

/* ---------- bateria Blade sob o piso, chassi, eixos ---------- */
function underbody() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(k.insetPlan({ x: -170, y: -66, w: 340, d: 132, r: 8 }, 0), 0, 14, P)}" style="filter:blur(5px)"/>`);
  return out.join("");
}
const rail = (y) => [
  S(k.slabOf({ x: -170, y, w: 340, d: 8, r: 1 }, 14, 12, P, 2, 0.4), { tone: "lo" }),
  D([-150, -60, 60, 150].map((x) => at([x, y + 4, 26])), { size: 0.4 }),
].join("");
function battery() {
  const out = [];
  out.push(S(k.slabOf(PACK, PACK_Z0, PACK_TOP - PACK_Z0, P, 6, 0.8), { tone: "hi", crease: "lo" }));
  const lid = k.insetPlan(PACK, 4);
  out.push(L(k.planOutline(lid, PACK_TOP, P, 6), { tone: "lo" }));
  // células Blade: longas e finas, paralelas ao eixo y, terminando na moldura da tampa
  const cells = [];
  for (let x = lid.x + 9; x <= lid.x + lid.w - 8; x += 9) cells.push(k.segment([x, lid.y, PACK_TOP], [x, lid.y + lid.d, PACK_TOP], P));
  out.push(L(cells.join(""), { tone: "lo" }));
  const bolts = [];
  for (const x of [PACK.x + 8, PACK.x + PACK.w / 2, PACK.x + PACK.w - 8]) for (const y of [PACK.y + 4, PACK.y + PACK.d - 4]) bolts.push(at([x, y, PACK_TOP]));
  out.push(D(bolts, { size: 0.5 }));
  return out.join("");
}
const rearAxle = () => [
  yDisc(-WB, 30, -TRACK + TIRE_W / 2 - 1, TRACK - TIRE_W / 2 + 1, 3, { tone: "mid", crease: "none" }),
  yDisc(-WB, 30, -22, 22, 5, { tone: "mid" }),
].join("");
const frontShafts = () => ({
  far: yDisc(WB, 30, -(TRACK - TIRE_W / 2 + 1), -22, 2.6, { tone: "mid", crease: "none" }),
  near: yDisc(WB, 30, 22, TRACK - TIRE_W / 2 + 1, 2.6, { tone: "mid", crease: "none" }),
});
function motor() {
  const out = [];
  out.push(yDisc(WB, 30, -22, 22, 15, { tone: "hi", crease: "lo" }));
  out.push(L(G.ribsOf(yFrame(WB, 30), -22, 22, 15, 26, P), { tone: "faint" }));
  out.push(L([-12, 0, 12].map((y) => G.circleOf(yFrame(WB, 30), y, 15, P, 40)).join(""), { tone: "faint" }));
  out.push(yDisc(WB, 30, 22, 26, 11, { tone: "mid", crease: "lo" }));
  out.push(L(G.circleOf(yFrame(WB, 30), 26, 6, P, 24), { tone: "lo" }));
  return out.join("");
}
function inverter() {
  const box = { x: 105, y: -20, w: 40, d: 40, r: 3 };
  const out = [S(k.slabOf(box, 46, 18, P, 3, 0.6), { tone: "mid" })];
  out.push(L(k.planOutline(k.insetPlan(box, 3), 64, P, 3), { tone: "lo" }));
  const fins = [];
  for (let x = box.x + 8; x <= box.x + box.w - 7; x += 6) fins.push(k.segment([x, box.y + 3, 64], [x, box.y + box.d - 3, 64], P));
  out.push(L(fins.join(""), { tone: "faint" }));
  out.push(D([[box.x + 3, box.y + 3], [box.x + box.w - 3, box.y + 3], [box.x + 3, box.y + box.d - 3], [box.x + box.w - 3, box.y + box.d - 3]].map(([x, y]) => at([x, y, 64])), { size: 0.45 }));
  return out.join("");
}
const charger = () => {
  const box = { x: -165, y: -20, w: 30, d: 40, r: 3 };
  return [
    S(k.slabOf(box, 18, 16, P, 3, 0.5), { tone: "mid" }),
    L(k.planOutline(k.insetPlan(box, 3), 34, P, 3), { tone: "lo" }),
    D([[box.x + 3, box.y + 3], [box.x + box.w - 3, box.y + box.d - 3]].map(([x, y]) => at([x, y, 34])), { size: 0.45 }),
  ].join("");
};
const hvLive = k.wireSvg(at([95, 44, PACK_TOP]), at([120, 20, 54]), { via: [at([95, 44, 54]), at([120, 44, 54])], tone: "lit", flow: true, size: 1.6 }).replace("<g ", '<g data-part="hv" ').replace('class="iso-line"', 'class="iso-line" style="stroke-width:2.2"');
const chargeWire = k.wireSvg(at([-96, 0, PACK_TOP]), at([-140, 0, 34]), { via: [at([-96, 0, 40]), at([-140, 0, 40])], tone: "mid", dotted: true, size: 1.2 });

/* ---------- interior ---------- */
function seat(cy) {
  const out = [];
  out.push(S(k.slabOf({ x: 8, y: cy - 14, w: 34, d: 28, r: 4 }, PACK_TOP, 11, P, 4, 0.6), { tone: "lo", crease: "lo" }));
  out.push(yPrism([[4, 37], [16, 37], [2, 88], [-8, 88]], cy - 13, cy + 13, { tone: "lo", crease: "lo" }));
  out.push(S(k.slabOf({ x: -8, y: cy - 7, w: 8, d: 14, r: 2 }, 88, 10, P, 3, 0.4), { tone: "lo", crease: "lo" }));
  out.push(L(k.planOutline(k.insetPlan({ x: 8, y: cy - 14, w: 34, d: 28, r: 4 }, 3.5), 37, P, 4), { tone: "faint" }));
  return out.join("");
}
function bench() {
  const out = [];
  out.push(S(k.slabOf({ x: -84, y: -44, w: 36, d: 88, r: 4 }, PACK_TOP, 11, P, 4, 0.6), { tone: "lo", crease: "lo" }));
  out.push(yPrism([[-88, 37], [-76, 37], [-90, 86], [-102, 86]], -44, 44, { tone: "lo", crease: "lo" }));
  return out.join("");
}
function dash() {
  const box = { x: 62, y: -74, w: 26, d: 148, r: 3 };
  const out = [S(k.slabOf(box, 54, 16, P, 3, 0.6), { tone: "mid" })];
  const face = (y, z) => [88, y, z]; // face voltada à frente
  out.push(S(k.slabOf({ x: 72, y: -13, w: 3, d: 26, r: 1.2 }, 70, 14, P, 3, 0.3), { tone: "lo", crease: "none" }));
  out.push(D([-58, -44, 44, 58].map((y) => at([75, y, 70])), { size: 0.5 }));
  return out.join("");
}
const wheelSteer = () => {
  const F = G.frameAlong([50, 38, 74], [-0.8, 0, 0.6]);
  return [
    S(G.disc(-22, -2, 2.2, F, P), { tone: "mid", crease: "none" }),
    S(G.ringBand(0, 2.6, 6.4, 9.4, F, P), { tone: "hi", crease: "lo" }),
    S(G.disc(0, 2.6, 3.2, F, P), { tone: "mid", crease: "lo" }),
    L(G.spokesOf(F, 2.6, 3.2, 6.4, 3, P), { tone: "lo" }),
  ].join("");
};

/* ---------- pedal do acelerador, quadros reconstruídos por ângulo ---------- */
const PEDAL_STEPS = 14, PEDAL_MAX = 15;
function pedalFrame(deg) {
  const a = (deg * Math.PI) / 180;
  const rot = ([x, z]) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  const o = G.frameOf([66, 0, PACK_TOP], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  return [
    S(G.prismOf(o, [[-3, 0], [3, 0], [3, 30], [-3, 30]].map(rot), 26, 42, P), { tone: "hi", crease: "lo", lit: true }),
  ].join("");
}
const PEDAL_FRAMES = Array.from({ length: PEDAL_STEPS + 1 }, (_, i) => pedalFrame((i / PEDAL_STEPS) * PEDAL_MAX));
const brake = () => yPrism([[63, 0], [69, 0], [69, 28], [63, 28]].map(([x, z]) => [x, z + PACK_TOP]), 45, 59, { tone: "mid", crease: "lo" });
const hinge = () => S(k.slabOf({ x: 62, y: 24, w: 8, d: 36, r: 1 }, PACK_TOP, 1.4, P, 2), { tone: "lo", crease: "none" });

/* ---------- montagem, de trás para a frente ---------- */
const wheelsFar = WHEELS.filter(([, y]) => y < 0), wheelsNear = WHEELS.filter(([, y]) => y > 0);
const farGroup = (list) => list.map(([x, y]) => `<g data-wheel="${x},${y}">${wheelBody(x, y)}${spokesAt(x, y)}</g>`).join("");
const shafts = frontShafts();
const body = [
  plate(),
  underbody(),
  farWall(),
  farGroup(wheelsFar.filter(([x]) => x < 0)),                 // roda traseira distante
  headerRear(), pillarsFar(),
  rearEnd(),
  rail(-64),
  rearAxle(),
  battery(),
  rail(56),
  charger(), chargeWire,
  bench(),
  seat(-36),
  farGroup(wheelsFar.filter(([x]) => x > 0)),                 // roda dianteira distante
  shafts.far,
  dash(),
  motor(),
  inverter(), hvLive,
  shafts.near,
  `<g data-part="pedal-brake">${brake()}${hinge()}</g>`,
  `<g data-part="pedal">${PEDAL_FRAMES[0]}</g>`,
  seat(36),
  wheelSteer(),
  rocker(),
  pillarsNear(), headerFront(),
  farGroup(wheelsNear.filter(([x]) => x < 0)),                // roda traseira próxima
  frontEnd(),
  farGroup(wheelsNear.filter(([x]) => x > 0)),                // roda dianteira próxima
];

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Corte de um BYD Dolphin Mini, com a lateral do motorista removida e o teto aberto. A bateria Blade de 38 kWh forma o piso entre os eixos; na frente, o motor elétrico de 55 kW (75 cv) e o inversor ficam sobre o eixo dianteiro. Pressionar o pedal do acelerador faz a corrente correr da bateria ao inversor e as rodas girarem.",
  body,
});

const live = `
const P = ${JSON.stringify(P)};
const PEDAL_FRAMES = ${JSON.stringify(PEDAL_FRAMES)};
const PEDAL_STEPS = ${PEDAL_STEPS}, MAX_KW = ${MAX_KW}, TIRE_R = ${TIRE_R}, TIRE_W = ${TIRE_W};
const SPOKE_FROM = ${SPOKE_FROM}, SPOKE_TO = ${SPOKE_TO};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const pedal = svg.querySelector('[data-part="pedal"]');
const hv = svg.querySelector('[data-part="hv"] .iso-line');
const spokes = [...svg.querySelectorAll("[data-spokes]")].map((el) => { const [x, y] = el.dataset.spokes.split(",").map(Number); return { el, x, y }; });
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const TOUR = [0.25, 0.7, 1, 0.4, 0, 0.85, 0.15];
let target = 0.25, pedalNow = 0.25, spin = 0, angle = 0, shown = -1, kw = -1;
let frame = 0, last = 0, clock = 0, touring = true, visible = false, idleTimer = 0;
function spokePath(x, y, theta) {
  const face = y + TIRE_W / 2 + 1.6;
  let d = "";
  for (let i = 0; i < 5; i++) {
    const a = theta + i * Math.PI * 2 / 5, c = Math.cos(a), s = Math.sin(a);
    d += segment([x + SPOKE_FROM * c, face, TIRE_R + SPOKE_FROM * s], [x + SPOKE_TO * c, face, TIRE_R + SPOKE_TO * s], P);
  }
  return d;
}
function draw() {
  const index = Math.round(pedalNow * PEDAL_STEPS);
  if (index !== shown) { shown = index; pedal.innerHTML = PEDAL_FRAMES[index]; }
  for (const w of spokes) w.el.setAttribute("d", spokePath(w.x, w.y, angle));
  hv.style.animationDuration = (2.2 - 1.8 * pedalNow).toFixed(2) + "s";
  hv.style.opacity = String(0.25 + 0.75 * pedalNow);
  const now = Math.round(pedalNow * MAX_KW);
  if (now !== kw) {
    kw = now;
    const text = "pedal " + Math.round(pedalNow * 100) + "% · " + now + " de " + MAX_KW + " kW";
    readout.textContent = text;
    stage.setAttribute("aria-valuenow", String(Math.round(pedalNow * 100)));
    stage.setAttribute("aria-valuetext", text);
  }
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring) { clock += dt; target = TOUR[Math.floor(clock / 2.4) % TOUR.length]; }
  pedalNow = calm ? target : pedalNow + (target - pedalNow) * (1 - Math.exp(-dt / 0.22));
  if (Math.abs(target - pedalNow) < 0.002) pedalNow = target;
  // a roda ganha e perde rotação com atraso, como um carro que acelera e desacelera
  const want = pedalNow * 9;
  spin = calm ? want : spin + (want - spin) * (1 - Math.exp(-dt / 0.9));
  if (Math.abs(want - spin) < 0.002) spin = want;
  angle -= spin * dt;
  draw();
  const settled = !touring && pedalNow === target && spin === want;
  frame = visible && !settled && !calm ? requestAnimationFrame(tick) : 0;
  if (calm) draw();
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => { touring = false; target = clamp(next, 0, 1); clearTimeout(idleTimer); idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 3600); run(); };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
let pressed = false;
const fromEvent = (event) => { const box = svg.getBoundingClientRect(); steer((event.clientX - box.left) / box.width); };
stage.addEventListener("pointerdown", (event) => { pressed = true; stage.setPointerCapture?.(event.pointerId); fromEvent(event); });
stage.addEventListener("pointermove", (event) => { if (pressed || event.pointerType === "mouse") fromEvent(event); });
const release = (event) => { pressed = false; stage.releasePointerCapture?.(event.pointerId); };
stage.addEventListener("pointerup", release);
stage.addEventListener("pointercancel", release);
stage.addEventListener("keydown", (event) => {
  const big = event.shiftKey ? 0.25 : 0.1;
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = target + big;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = target - big;
  if (event.key === "Home") to = 0;
  if (event.key === "End") to = 1;
  if (to === null) return;
  event.preventDefault();
  steer(to);
});
draw();
`;

const plateBody = k.plateHtml({
  fig: "Fig 1",
  title: "BYD Dolphin Mini",
  hint: "Toque e arraste",
  readout: "pedal 25% · 14 de 55 kW",
  keys: [
    { mark: "lit", label: "Pedal e corrente: a bateria alimenta o inversor" },
    { mark: "raised", label: "Bateria Blade de 38 kWh no piso, motor de 55 kW na frente" },
  ],
  caption:
    "Corte ilustrativo do BYD Dolphin Mini com a lateral do motorista e o teto removidos. Segundo a BYD Brasil, a bateria Blade (LFP) tem 38 kWh e o motor, 75 cv (55 kW) e 135 Nm; o carro tem 3.780 mm de comprimento e 2.500 mm entre-eixos. A escala do pedal (0 a 55 kW) e a rotação das rodas são demonstrativas. Largura e altura são aproximadas.",
  body: `<div class="iso-stage" tabindex="0" role="slider" style="touch-action:pan-y" aria-label="Pedal do acelerador do Dolphin Mini: arraste, ou use as setas, para pedir mais ou menos potência" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25">${svg}</div>`,
});

const file = theme === "light" ? "dolphin-mini-light.html" : "dolphin-mini.html";
writeFileSync(join(HERE, file), k.pageHtml({ title: "BYD Dolphin Mini", theme, body: plateBody, script: kitScript() + live, width: 440 }));
console.log("wrote", file, (PEDAL_FRAMES.join("").length / 1024).toFixed(0), "KB de quadros");

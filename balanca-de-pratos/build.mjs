// Balança de pratos (Anatomy skill, tamanho Figure). Node: node build.mjs [--light]
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const SKILL = "/root/.claude/skills/anatomy";
const k = await import(`${SKILL}/kit/iso-kit.mjs`);
const G = await import(`${SKILL}/kit/lathe.mjs`);
const { kitScript } = await import(`${SKILL}/scripts/inline-kit.mjs`);

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

const WIDTH = 680, HEIGHT = 440;
const PLATE = { x: -132, y: -58, w: 264, d: 116, r: 8 };
const PLATE_H = 12, FOOT_H = 5;

const PZ = 140;                 // pivot height
const ARM = 90;                 // pivot to pan hook
const HALF = 96;                // half length of the beam
const BEAM_T = 3;               // half thickness (y)
const PAN_R = 26, PAN_T = 2.4, PAN_TOP = 62;
const UNIT_R = 7, UNIT_H = 3;
const SAMPLE = 7;               // fixed load on the far pan
const MAX_UNITS = 12;
const MAX_TILT = 9.6;           // degrees
const STEP = 0.4;               // degrees per baked frame
const HALF_FRAMES = Math.round(MAX_TILT / STEP) + 1;
const SLOTS = [[-9, -9], [9, -9], [-9, 9], [9, 9]];
const POINTER_LEN = 58;
const HEAD = { x: -24, y: -3, w: 48, d: 6, r: 1.2 };
const HEAD_Z = 70, HEAD_H = 16;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [ARM + 6, 0, PZ + 22], [-ARM - 6, 0, PZ + 22],
    [ARM + PAN_R, PAN_R, PAN_TOP - 20], [-ARM - PAN_R, -PAN_R, PAN_TOP - 20],
    [0, 0, PZ + 14],
  ],
  WIDTH, HEIGHT, { pad: 26, azimuth: 42 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const yFrame = (x, z) => G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);

/* ---------- base ---------- */
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // ruler strip along the front edge
  const strip = { x: -108, y: PLATE.y + PLATE.d - 15, w: 216, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  // level vial: a window with a bubble
  const vial = { x: 62, y: -48, w: 44, d: 12, r: 3.5 };
  out.push(S(k.slabOf(vial, 0, 2.4, P, 4, 0.4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(vial, 2.2), 2.4, P, 4), { tone: "mid" }));
  out.push(L(k.ring(vial.x + vial.w / 2 + 3, vial.y + vial.d / 2, 2.1, 2.4, P, 16), { tone: "lo" }));
  out.push(D([at([vial.x + 3.6, vial.y + vial.d / 2, 2.4]), at([vial.x + vial.w - 3.6, vial.y + vial.d / 2, 2.4])], { size: 0.45 }));
  // label plate with three rule lines
  const label = { x: -118, y: -46, w: 36, d: 20, r: 1.6 };
  out.push(S(k.slabOf(label, 0, 1.2, P, 3, 0.3), { tone: "lo", crease: "none" }));
  [-38, -33, -28].forEach((y, i) => out.push(L(k.lineOnTop([label.x + 5, y], [label.x + label.w - 5 - i * 6, y], 1.2, P), { tone: "faint", free: true })));
  out.push(D([at([label.x + 2.6, label.y + 2.6, 1.2]), at([label.x + label.w - 2.6, label.y + 2.6, 1.2]), at([label.x + 2.6, label.y + label.d - 2.6, 1.2]), at([label.x + label.w - 2.6, label.y + label.d - 2.6, 1.2])], { size: 0.4 }));
  return out.join("");
}

/* ---------- column, bearing and scale head ---------- */
function column() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(k.insetPlan({ x: -16, y: -16, w: 32, d: 32, r: 16 }, 0), 0, 5, P)}" style="filter:blur(4px)"/>`);
  out.push(S(k.cylinder(0, 0, 16, 0, 5, P, 40, 0.6), { tone: "mid" }));
  out.push(L(k.knurl(0, 0, 16, 0.8, 4.2, 44, P), { tone: "faint" }));
  out.push(L(k.ring(0, 0, 12, 5, P, 40), { tone: "lo" }));
  out.push(D(byDepth([[0, 13.5], [0, -13.5], [13.5, 0], [-13.5, 0]]).map(([x, y]) => at([x, y, 5])), { size: 0.45 }));
  out.push(S(k.slabOf({ x: -5, y: -3, w: 10, d: 6, r: 1 }, 5, PZ - 9 - 5 - 5.2 + 0.2, P, 3, 0.4), { tone: "mid" }));
  out.push(L([34, 104].map((z) => k.sideSeam({ x: -5, y: -3, w: 10, d: 6, r: 1 }, z, P, 3)).join(""), { tone: "faint" }));
  // scale head: ticks hang from its top edge, the pointer tip sweeps across them
  out.push(S(k.slabOf(HEAD, HEAD_Z, HEAD_H, P, 4, 0.5), { tone: "mid" }));
  const top = HEAD_Z + HEAD_H;
  const t = k.sideTicks(-17, 17, 2, 5, HEAD.y + HEAD.d, top, [3, 5.4], P, "x");
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "hi" }));
  out.push(D([at([HEAD.x + 3, HEAD.y + HEAD.d, top - 3]), at([HEAD.x + HEAD.w - 3, HEAD.y + HEAD.d, top - 3])], { size: 0.45 }));
  // bearing cap under the beam
  out.push(S(k.slabOf({ x: -6, y: -3, w: 12, d: 6, r: 1 }, PZ - 9 - 5.2, 5.2, P, 3, 0.4), { tone: "mid" }));
  return out.join("");
}

/* ---------- baked beam frames: the beam and the pointer rebuilt per angle ---------- */
const BEAM = [[-HALF, 1.5], [0, 8.5], [HALF, 1.5], [HALF, -1.5], [0, -8.5], [-HALF, -1.5]];
const POINTER = [[-1.9, -3], [1.9, -3], [0.5, -POINTER_LEN], [-0.5, -POINTER_LEN]];
const PIVOT = yFrame(0, PZ);
function beamFrame(deg) {
  const phi = (deg * Math.PI) / 180;
  const c = Math.cos(phi), s = Math.sin(phi);
  const rot = ([x, z]) => [x * c + z * s, -x * s + z * c];
  const world = (y) => ([x, z]) => { const [rx, rz] = rot([x, z]); return [rx, y, PZ + rz]; };
  const out = [];
  out.push(S(G.prismOf(PIVOT, BEAM.map(rot), -BEAM_T, BEAM_T, P), { tone: "hi", crease: "lo" }));
  // rule line on the front face, ending on two screws; ring and dot at the pivot
  const front = world(BEAM_T);
  out.push(L(k.segment(front([-80, 0]), front([80, 0]), P), { tone: "faint" }));
  out.push(D([front([-80, 0]), front([80, 0])].map(at), { size: 0.5 }));
  out.push(L(G.circleOf(PIVOT, BEAM_T, 5, P, 32), { tone: "lo" }));
  out.push(D([at([0, BEAM_T, PZ])], { size: 0.55, tone: "hi" }));
  // pointer, flush on the front face of the beam and of the column
  out.push(S(G.prismOf(PIVOT, POINTER.map(rot), BEAM_T, BEAM_T + 1.2, P), { tone: "hi", crease: "none", lit: true }));
  return out.join("");
}
const FRAMES = [];
for (let i = -HALF_FRAMES; i <= HALF_FRAMES; i++) FRAMES.push(beamFrame(i * STEP));

/* ---------- pans: built once at rest, moved by translation only ---------- */
const unit = (cx, cy, level) => {
  const z = PAN_TOP + level * UNIT_H;
  return [
    S(k.cylinder(cx, cy, UNIT_R, z, UNIT_H, P, 28, 0.4), { tone: "hi", crease: "lo" }),
    L(k.ring(cx, cy, UNIT_R - 2.6, z + UNIT_H, P, 20), { tone: "lo" }),
    L(k.knurl(cx, cy, UNIT_R, z + 0.5, z + UNIT_H - 0.5, 16, P), { tone: "faint" }),
  ].join("");
};
const slotOf = (n) => ({ slot: Math.floor((n - 1) / 3), level: (n - 1) % 3 }); // unit n → slot and level

function pan(cx, units, withIds, pinX) {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan({ x: cx - PAN_R, y: -PAN_R, w: PAN_R * 2, d: PAN_R * 2, r: PAN_R }, 0), PAN_TOP - PAN_T, 2, P)}" style="filter:blur(3px);opacity:.5"/>`];
  out.push(S(k.cylinder(cx, 0, PAN_R, PAN_TOP - PAN_T, PAN_T, P, 56, 0.6), { tone: "mid" }));
  out.push(L(k.ring(cx, 0, PAN_R - 2.6, PAN_TOP, P, 56), { tone: "lo" }));
  out.push(L(k.ring(cx, 0, 18, PAN_TOP, P, 40), { tone: "faint" }));
  // units, back to front
  const order = SLOTS.map((xy, index) => ({ xy, index })).sort((a, b) => k.depthOf([cx + a.xy[0], a.xy[1], 0], P) - k.depthOf([cx + b.xy[0], b.xy[1], 0], P));
  for (const { xy, index } of order)
    for (let level = 0; level < 3; level++) {
      const n = index * 3 + level + 1;
      if (!withIds && n > units) continue;
      const svg = unit(cx + xy[0], xy[1], level);
      out.push(withIds ? `<g data-unit="${n}"${n > units ? ' style="display:none"' : ""}>${svg}</g>` : svg);
    }
  // three strings from the hook pin to the pan rim, each ending on a dot
  const strings = [0, 120, 240].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return k.wireSvg(at([pinX, 0, PZ]), at([cx + 24 * Math.cos(a), 24 * Math.sin(a), PAN_TOP]), { tone: "lo", size: 0.9 });
  });
  return { body: out.join(""), strings: strings.join("") };
}
const farPan = pan(-ARM, SAMPLE, false, -ARM);
const nearPan = pan(ARM, 0, true, ARM);

const pinOf = (x) => {
  const F = yFrame(x, PZ);
  return [
    S(G.disc(-5, 5, 2.4, F, P), { tone: "hi", crease: "lo" }),
    S(G.disc(5, 6, 3.6, F, P), { tone: "mid", crease: "lo" }),
    L(G.circleOf(F, 6, 1.4, P, 16), { tone: "lo" }),
  ].join("");
};

const restBeam = FRAMES[HALF_FRAMES];
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A two-pan balance on a bench plate. A tapered beam pivots on a column. The far pan carries a fixed load of seven unit weights and the near pan takes between zero and twelve. The pointer in front of the scale head leans toward the heavier side while the beam rocks and settles, and the pans stay level as they rise and fall.",
  body: [
    plate(),
    `<g data-part="far-pan">${farPan.body}${farPan.strings}</g>`,
    column(),
    `<g data-part="near-pan">${nearPan.body}${nearPan.strings}</g>`,
    `<g data-part="beam">${restBeam}</g>`,
    `<g data-part="far-pin">${pinOf(-ARM)}</g>`,
    `<g data-part="near-pin">${pinOf(ARM)}</g>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const FRAMES = ${JSON.stringify(FRAMES)};
const HALF_FRAMES = ${HALF_FRAMES}, STEP = ${STEP}, ARM = ${ARM}, SAMPLE = ${SAMPLE}, MAX_UNITS = ${MAX_UNITS}, MAX_TILT = ${MAX_TILT};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const beam = svg.querySelector('[data-part="beam"]');
const farPan = svg.querySelector('[data-part="far-pan"]');
const nearPan = svg.querySelector('[data-part="near-pan"]');
const farPin = svg.querySelector('[data-part="far-pin"]');
const nearPin = svg.querySelector('[data-part="near-pin"]');
const units = [...svg.querySelectorAll("[data-unit]")];
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const TOUR = [3, 7, 11, 7, 5, 9, 7, 2, 7];
let load = TOUR[0], phi = 0, rate = 0, shown = -1, frameIndex = null;
let frame = 0, last = 0, clock = 0, touring = true, visible = false, idleTimer = 0;
const goal = () => MAX_TILT * Math.tanh((load - SAMPLE) / 4);
function draw() {
  const index = clamp(Math.round(phi / STEP), -HALF_FRAMES, HALF_FRAMES);
  const snapped = index * STEP * Math.PI / 180;
  if (index !== frameIndex) {
    frameIndex = index;
    beam.innerHTML = FRAMES[index + HALF_FRAMES];
    const dx = ARM * (Math.cos(snapped) - 1), dz = -ARM * Math.sin(snapped);
    nearPan.setAttribute("transform", translateAlong(P, [dx, 0, dz]));
    nearPin.setAttribute("transform", translateAlong(P, [dx, 0, dz]));
    farPan.setAttribute("transform", translateAlong(P, [-dx, 0, -dz]));
    farPin.setAttribute("transform", translateAlong(P, [-dx, 0, -dz]));
  }
  if (shown !== load) { shown = load; units.forEach((g) => { g.style.display = Number(g.dataset.unit) <= load ? "" : "none"; }); }
  const text = "amostra " + SAMPLE + " · pesos " + load + " · " + (phi >= 0 ? "+" : "−") + Math.abs(phi).toFixed(1) + "°";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(load));
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring) { clock += dt; load = TOUR[Math.floor(clock / 2.6) % TOUR.length]; }
  if (calm) { phi = goal(); rate = 0; }
  else {
    const w = 6.5, zeta = 0.24;
    for (let i = 0; i < 4; i++) { rate += (w * w * (goal() - phi) - 2 * zeta * w * rate) * dt / 4; phi += rate * dt / 4; }
    phi = clamp(phi, -MAX_TILT - 0.4, MAX_TILT + 0.4);
  }
  if (Math.abs(goal() - phi) < 0.01 && Math.abs(rate) < 0.02) { phi = goal(); rate = 0; }
  draw();
  const settled = !touring && rate === 0 && phi === goal();
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => { touring = false; load = clamp(Math.round(next), 0, MAX_UNITS); clearTimeout(idleTimer); idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 3600); run(); };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
stage.addEventListener("pointermove", (event) => {
  const box = svg.getBoundingClientRect();
  steer(clamp(((event.clientX - box.left) / box.width - 0.15) / 0.7, 0, 1) * MAX_UNITS);
});
stage.addEventListener("pointerleave", () => steer(load));
stage.addEventListener("keydown", (event) => {
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = load + 1;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = load - 1;
  if (event.key === "Home") to = 0;
  if (event.key === "End") to = MAX_UNITS;
  if (to === null) return;
  event.preventDefault();
  steer(to);
});
draw();
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Balança de pratos",
  hint: "Mouse: pôr pesos",
  readout: `amostra ${SAMPLE} · pesos 3 · +0.0°`,
  keys: [
    { mark: "lit", label: "Ponteiro: segue a inclinação da viga" },
    { mark: "raised", label: "Pesos-unidade: sete na amostra, de zero a doze do outro lado" },
  ],
  caption:
    "Uma balança de dois pratos. Quanto mais pesos no prato próximo, mais a viga inclina para esse lado; ela oscila e assenta, os pratos sobem e descem sem sair do nível e o ponteiro marca o desvio. Em sete pesos contra sete, o ponteiro fica no zero.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Balança de pratos: setas aumentam e diminuem os pesos do prato próximo" aria-valuemin="0" aria-valuemax="${MAX_UNITS}" aria-valuenow="3">${svg}</div>`,
});

const file = theme === "light" ? "balanca-de-pratos-light.html" : "balanca-de-pratos.html";
writeFileSync(join(HERE, file), k.pageHtml({ title: "Balança de pratos", theme, body, script: kitScript() + live }));
console.log("wrote", file, FRAMES.length, "frames,", (FRAMES.join("").length / 1024).toFixed(0), "KB of baked frames");

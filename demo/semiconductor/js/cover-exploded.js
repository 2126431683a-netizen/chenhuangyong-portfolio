/* ═══ Cover B · 芯片封装物理爆炸图（the package, exploded） ═══
   物理原子 = 一颗 AI 加速器封装。六层实体拆解 = 六条论点柱：
   冷板 = AI 点火源 / 存储堆叠 = 合约价最硬约束（语义红）/ 逻辑 die = 先进制程 /
   CoWoS 中介层 = 先进封装 / 基板 = TXN 锚定的成熟制程轨 / 焊球底座 = 政策 regime。
   材料用真实色（色彩纪律在封面 B 豁免）。几何同时暴露给 Cover C 线框。
   Exposes window.COVER_X = { el, setActive }, window.COVER_XGEO = { layers }. */
(() => {
  const canvas = document.getElementById("cover-canvas-x");
  if (!canvas || !window.U) return;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const INK = "#051c2c", INK_MD = "#42566a", INK_LO = "#8595a6";
  const BLUE = "#2251ff", NEG = "#c22f4e", PAPER = "#ffffff";
  const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
  const MONO = "Menlo, Consolas, monospace";

  // ── layer definitions: physical boxes + thesis annotations ──
  // box: [x0,x1,y0,y1,z0,h] in model units; sep = explosion lift
  const LAYERS = [
    { id: "cold", head: "COLD PLATE · AI IGNITION", sub: "单极需求的热源：2023-05 NVIDIA 指引点火 · K14",
      color: "#c7d0d9", dark: "#9aa7b3", sep: 9.5, kind: "cold",
      boxes: [[-8.5, 8.5, -8.5, 8.5, 4.80, 1.70]] },
    { id: "hbm", head: "MEMORY STACK · BINDS HARDEST", sub: "存储合约价 Q1'26 +90~95% 创纪录 — 最硬约束 · K11",
      color: "#39424e", dark: "#232a33", sep: 7.0, kind: "hbm", neg: true,
      boxes: [[-7.5, -5.0, -5.0, 5.0, 2.50, 2.30], [5.0, 7.5, -5.0, 5.0, 2.50, 2.30]] },
    { id: "logic", head: "LOGIC DIE · ADVANCED NODES", sub: "AI 加速器抽走先进制程产能 · K9",
      color: "#4d5a68", dark: "#323c46", sep: 4.6, kind: "logic",
      boxes: [[-4.0, 4.0, -4.0, 4.0, 2.50, 0.90]] },
    { id: "inter", head: "CoWoS INTERPOSER · 'VERY TIGHT'", sub: "先进封装产能持续紧张 · K9",
      color: "#93b09d", dark: "#6f8c7a", sep: 2.8, kind: "inter",
      boxes: [[-8.0, 8.0, -8.0, 8.0, 1.95, 0.55]] },
    { id: "subst", head: "SUBSTRATE · THE ANALOG TRACK", sub: "TXN 锚定的成熟制程轨：early_recovery（tentative）· K5",
      color: "#1f5c45", dark: "#143d2e", sep: 1.2, kind: "subst",
      boxes: [[-9.5, 9.5, -9.5, 9.5, 0.80, 1.15]] },
    { id: "solder", head: "SOLDER BASE · POLICY REGIME", sub: "H200 逐案审查 + 25% 关税 · K12",
      color: "#8b93a0", dark: "#666e7a", sep: 0, kind: "solder",
      boxes: [[-9.5, 9.5, -9.5, 9.5, 0.00, 0.80]] },
  ];
  window.COVER_XGEO = { layers: LAYERS };

  // ── pre-rendered material textures (seeded → reproducible) ──
  function brushedMetal() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const x = c.getContext("2d"); const rng = U.makeRng(77);
    for (let i = 0; i < 340; i++) {
      const y = rng() * 256;
      x.strokeStyle = `rgba(${rng() < 0.5 ? "255,255,255" : "90,104,118"},${0.03 + rng() * 0.08})`;
      x.lineWidth = 0.8 + rng() * 1.4;
      x.beginPath(); x.moveTo(0, y); x.lineTo(256, y + (rng() - 0.5) * 3); x.stroke();
    }
    return c;
  }
  function speckle(base, dot, n, seed) {
    const c = document.createElement("canvas"); c.width = 128; c.height = 128;
    const x = c.getContext("2d"); const rng = U.makeRng(seed);
    x.fillStyle = base; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < n; i++) {
      x.fillStyle = `rgba(${dot},${0.05 + rng() * 0.10})`;
      x.fillRect(rng() * 128, rng() * 128, 1.4, 1.4);
    }
    return c;
  }
  function circuitTile() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 128;
    const x = c.getContext("2d"); const rng = U.makeRng(2026);
    x.lineCap = "round";
    for (let i = 0; i < 15; i++) {
      const gold = rng() < 0.3;
      x.strokeStyle = gold ? "rgba(201,162,39,.55)" : "rgba(220,228,236,.35)";
      x.lineWidth = 1 + rng();
      let px = rng() * 128, py = rng() * 128;
      x.beginPath(); x.moveTo(px, py);
      for (let s = 0; s < 3; s++) { if (rng() < 0.5) px = U.clamp(px + (rng() - 0.5) * 70, 4, 124); else py = U.clamp(py + (rng() - 0.5) * 70, 4, 124); x.lineTo(px, py); }
      x.stroke();
      x.fillStyle = "rgba(201,162,39,.7)"; x.beginPath(); x.arc(px, py, 1.6, 0, U.TAU); x.fill();
    }
    x.strokeStyle = "rgba(220,228,236,.25)";
    for (let g = 10; g < 128; g += 10) { x.beginPath(); x.moveTo(g, 0); x.lineTo(g, 128); x.stroke(); }
    return c;
  }
  let TEX = null;

  // ── projection / camera ──
  let W = 0, H = 0, dpr = 1, u = 8, cx = 0, cy = 0, yaw = Math.PI / 4, labelCol = true, rightEdge = 0;
  let mouseX = 0;
  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    W = r.width; H = r.height;
    const leftBound = 0.585 * W;                    // clears the left text column + chips row
    let right = W - 332;                            // label column
    u = Math.min((right - leftBound) / 44, H * 0.0132);
    labelCol = u >= 5.6;
    if (!labelCol) { right = W - 40; u = Math.min((right - leftBound) / 44, H * 0.0132); }
    cx = (leftBound + right) / 2; cy = 0.56 * H;
    rightEdge = right;
  }
  function pt(x, y, z) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rx = x * c - y * s, ry = x * s + y * c;
    return { x: cx + rx * u, y: cy + ry * u * 0.5 - z * u };
  }

  // ── animation state ──
  let k = 0, kTarget = 1, kFrom = 0, kT0 = 0, animating = false;
  const backOut = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  const lay = i => U.clamp(k * 1.55 - i * 0.17, 0, 1);

  // ── face helpers ──
  function quad(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function sideGrad(ctx, pts, gloss, shade) {
    const yTop = Math.min(...pts.map(p => p.y)), yBot = Math.max(...pts.map(p => p.y));
    const g = ctx.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, `rgba(255,255,255,${gloss})`);
    g.addColorStop(0.45, "rgba(255,255,255,0)");
    g.addColorStop(1, `rgba(5,28,44,${shade})`);
    quad(ctx, pts, g);
  }

  // draw one box with material; returns top-face quad for sheen clipping
  function drawBox(ctx, b, lift, L, t) {
    const [x0, x1, y0, y1, z0, h] = b;
    const zb = z0 + lift, zt = zb + h;
    const p000 = pt(x0, y0, zb), p100 = pt(x1, y0, zb), p110 = pt(x1, y1, zb), p010 = pt(x0, y1, zb);
    const p001 = pt(x0, y0, zt), p101 = pt(x1, y0, zt), p111 = pt(x1, y1, zt), p011 = pt(x0, y1, zt);
    // inter-layer soft shadow on whatever is below
    if (lift > 0.4) {
      const c = pt((x0 + x1) / 2, (y0 + y1) / 2, zb - Math.min(lift * 0.55, 3));
      ctx.save();
      ctx.globalAlpha = U.clamp(0.20 - lift * 0.012, 0, 0.20);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, (x1 - x0) * u * 0.62, (x1 - x0) * u * 0.30, 0, 0, U.TAU); ctx.fill();
      ctx.restore();
    }
    // east face (x=x1) & south face (y=y1) then top — painter order for yaw≈π/4
    quad(ctx, [p100, p110, p111, p101], L.dark);
    sideGrad(ctx, [p100, p110, p111, p101], 0.22, 0.16);
    quad(ctx, [p010, p110, p111, p011], L.color);
    sideGrad(ctx, [p010, p110, p111, p011], 0.26, 0.12);
    const top = [p001, p101, p111, p011];
    quad(ctx, top, L.color);
    // top-face material detail
    ctx.save();
    quad(ctx, top, null); ctx.clip();
    if (L.kind === "cold") {
      const pat = ctx.createPattern(TEX.brushed, "repeat"); ctx.globalAlpha = 0.9;
      quad(ctx, top, pat); ctx.globalAlpha = 1;
      // cooling fins — identity detail
      ctx.strokeStyle = "rgba(90,104,118,.55)"; ctx.lineWidth = 1;
      for (let i = 1; i < 12; i++) {
        const fx = x0 + (x1 - x0) * i / 12;
        const a = pt(fx, y0, zt), b2 = pt(fx, y1, zt);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      }
    } else if (L.kind === "hbm") {
      quad(ctx, top, ctx.createPattern(TEX.hbmTex, "repeat"));
      ctx.fillStyle = "rgba(201,162,39,.85)";
      for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 6; gy++) {
        const p = pt(x0 + (x1 - x0) * (gx + 0.5) / 4, y0 + (y1 - y0) * (gy + 0.5) / 6, zt);
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.2, u * 0.14), 0, U.TAU); ctx.fill();
      }
    } else if (L.kind === "logic") {
      quad(ctx, top, ctx.createPattern(TEX.circuit, "repeat"));
    } else if (L.kind === "inter") {
      quad(ctx, top, ctx.createPattern(TEX.interTex, "repeat"));
      ctx.fillStyle = "rgba(255,255,255,.35)";
      for (let gx = 0; gx < 9; gx++) for (let gy = 0; gy < 9; gy++) {
        const p = pt(x0 + (x1 - x0) * (gx + 0.5) / 9, y0 + (y1 - y0) * (gy + 0.5) / 9, zt);
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.8, u * 0.09), 0, U.TAU); ctx.fill();
      }
    } else if (L.kind === "subst") {
      // PCB traces + gold edge fingers — identity detail
      ctx.strokeStyle = "rgba(201,162,39,.40)"; ctx.lineWidth = Math.max(0.7, u * 0.06);
      const rng = U.makeRng(5);
      for (let i = 0; i < 10; i++) {
        const yy = y0 + (y1 - y0) * rng();
        const xm = x0 + (x1 - x0) * (0.3 + rng() * 0.4);
        const a = pt(x0 + 0.4, yy, zt), m = pt(xm, yy, zt), b2 = pt(xm, U.clamp(yy + (rng() - 0.5) * 3, y0 + 0.3, y1 - 0.3), zt);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(m.x, m.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      }
      for (let i = 1; i < 10; i++) {
        const fx = x0 + (x1 - x0) * i / 10;
        const a = pt(fx, y1 - 0.55, zt), b2 = pt(fx, y1 - 0.06, zt);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      }
    } else if (L.kind === "solder") {
      // ball grid array: radial-gradient metal spheres
      const r = Math.max(1.6, u * 0.34);
      for (let gx = 0; gx < 7; gx++) for (let gy = 0; gy < 7; gy++) {
        const p = pt(x0 + (x1 - x0) * (gx + 0.5) / 7, y0 + (y1 - y0) * (gy + 0.5) / 7, zt);
        const g = ctx.createRadialGradient(p.x - r * 0.4, p.y - r * 0.5, r * 0.1, p.x, p.y, r);
        g.addColorStop(0, "#f4f6f9"); g.addColorStop(0.55, "#aab3bf"); g.addColorStop(1, "#5c6570");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, U.TAU); ctx.fill();
      }
    }
    // sheen highlight sweep (metal/glass feel), clipped inside top face
    if (!REDUCE && (L.kind === "cold" || L.kind === "logic" || L.kind === "hbm")) {
      const sweep = ((t * 0.13 + LAYERS.indexOf(L) * 0.23) % 1.6) - 0.3;
      const minX = Math.min(...top.map(p => p.x)), maxX = Math.max(...top.map(p => p.x));
      const sx = minX + (maxX - minX) * sweep;
      const g = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.20)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(minX, Math.min(...top.map(p => p.y)) - 4, maxX - minX, Math.max(...top.map(p => p.y)) + 8);
    }
    // angled gloss + bright top-edge bevel
    sideGrad(ctx, top, 0.30, 0.06);
    ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(p001.x, p001.y); ctx.lineTo(p101.x, p101.y); ctx.stroke();
    ctx.restore();
    // hbm stack slab divisions on the two side faces (outside the top-face clip)
    if (L.kind === "hbm") {
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1;
      for (let s = 1; s < 4; s++) {
        const zs = zb + h * s / 4;
        const a1 = pt(x0, y1, zs), b1 = pt(x1, y1, zs);   // south face
        const a2 = pt(x1, y0, zs), b2 = pt(x1, y1, zs);   // east face
        ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      }
    }
    // top outline
    ctx.strokeStyle = "rgba(5,28,44,.45)"; ctx.lineWidth = 1;
    quad(ctx, top, null); ctx.stroke();
    return top;
  }

  // ── labels: leader lines to the 312px right column ──
  function drawLabels(ctx) {
    if (!labelCol) return;
    const colX = W - 306, colW = 280;
    const rows = [];
    LAYERS.forEach((L, i) => {
      const li = lay(i);
      const lift = L.sep * li;
      // anchor = rightmost projected point of the layer's boxes
      let best = null;
      for (const b of L.boxes) {
        const p = pt(b[1], b[3], b[4] + lift + b[5] * 0.5);
        if (!best || p.x > best.x) best = p;
      }
      rows.push({ L, ax: best.x, ay: best.y, y: best.y });
    });
    rows.sort((a, b) => a.ay - b.ay);
    for (let i = 1; i < rows.length; i++) if (rows[i].y - rows[i - 1].y < 40) rows[i].y = rows[i - 1].y + 40;
    for (const r of rows) {
      const { L } = r;
      const headCol = L.neg ? NEG : INK;
      ctx.strokeStyle = "rgba(133,149,166,.8)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(r.ax + 4, r.ay); ctx.lineTo(colX - 10, r.y + 4); ctx.lineTo(colX, r.y + 4); ctx.stroke();
      ctx.fillStyle = INK_LO; ctx.beginPath(); ctx.arc(r.ax + 3, r.ay, 2, 0, U.TAU); ctx.fill();
      ctx.font = `700 10px ${MONO}`; ctx.fillStyle = headCol;
      ctx.fillText(L.head, colX + 4, r.y + 4);
      ctx.font = `12px ${SERIF}`; ctx.fillStyle = INK_MD;
      // measure-truncate sub to column width
      let sub = L.sub;
      while (sub.length > 4 && ctx.measureText(sub).width > colW - 12) sub = sub.slice(0, -2);
      if (sub !== L.sub) sub = sub.replace(/[，、。·\s]+$/, "") + " …";
      ctx.fillText(sub, colX + 4, r.y + 20);
    }
  }

  function draw(t) {
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    yaw = Math.PI / 4 + (REDUCE ? 0 : 0.3 * Math.sin(t * 0.11)) + mouseX * 0.11;

    // ground shadow
    ctx.save();
    const gc = pt(0, 0, -0.4);
    const gg = ctx.createRadialGradient(gc.x, gc.y, 10, gc.x, gc.y, 22 * u * 0.9);
    gg.addColorStop(0, "rgba(5,28,44,.16)"); gg.addColorStop(1, "rgba(5,28,44,0)");
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(gc.x, gc.y, 22 * u * 0.9, 9 * u * 0.9, 0, 0, U.TAU); ctx.fill();
    ctx.restore();

    // layers bottom → top
    for (let i = LAYERS.length - 1; i >= 0; i--) {
      const L = LAYERS[i], li = lay(i);
      const breath = REDUCE ? 0 : Math.sin(t * 1.05 + i * 1.9) * 0.10 * li;
      const lift = L.sep * li + breath;
      for (const b of L.boxes) drawBox(ctx, b, lift, L, t);
    }

    if (k > 0.55) {
      ctx.save(); ctx.globalAlpha = U.clamp((k - 0.55) * 2.4, 0, 1); drawLabels(ctx); ctx.restore();
    }

    // left wash keeps the title readable
    const wash = ctx.createLinearGradient(0, 0, W * 0.62, 0);
    wash.addColorStop(0, "rgba(255,255,255,.96)");
    wash.addColorStop(0.55, "rgba(255,255,255,.82)");
    wash.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wash; ctx.fillRect(0, 0, W * 0.62, H);

    // caption switches with state
    ctx.font = `10.5px ${MONO}`; ctx.textAlign = "right"; ctx.fillStyle = INK_LO;
    ctx.fillText(k > 0.5 ? "ONE PACKAGE, SIX THESIS LAYERS · EXPLODED — 点击空白处组装" : "ONE PACKAGE, SIX THESIS LAYERS · ASSEMBLED — 点击空白处拆解", W - 28, H - 26);
    ctx.textAlign = "left";
  }

  let raf = 0, t0 = null, active = false;
  function frame(ts) {
    if (!active) return;
    if (t0 == null) t0 = ts;
    const t = (ts - t0) / 1000;
    if (animating) {
      const p = U.clamp((ts - kT0) / 900, 0, 1);
      k = U.lerp(kFrom, kTarget, backOut(p));
      if (p >= 1) { k = kTarget; animating = false; }
    }
    draw(t);
    raf = requestAnimationFrame(frame);
  }
  function start() {
    fit();
    if (!TEX) TEX = {
      brushed: brushedMetal(), circuit: circuitTile(),
      hbmTex: speckle("#39424e", "255,255,255", 260, 31),
      interTex: speckle("#93b09d", "5,28,44", 200, 47),
    };
    if (REDUCE) { k = kTarget = 1; yaw = Math.PI / 4; requestAnimationFrame(() => { fit(); draw(0); }); return; }
    // entrance: begin assembled, auto-explode into the thesis map
    k = 0; kFrom = 0; kTarget = 1; kT0 = performance.now() + 350; animating = true;
    cancelAnimationFrame(raf); t0 = null; raf = requestAnimationFrame(frame);
  }
  canvas.addEventListener("click", () => {
    if (REDUCE) return;
    kFrom = k; kTarget = kTarget > 0.5 ? 0 : 1; kT0 = performance.now(); animating = true;
    if (!active) { active = true; raf = requestAnimationFrame(frame); }
  });
  addEventListener("mousemove", e => { mouseX = (e.clientX / innerWidth - 0.5) * 2; });

  window.COVER_X = {
    el: canvas,
    setActive(on) {
      active = on;
      if (on) { canvas.style.display = ""; requestAnimationFrame(start); }
      else cancelAnimationFrame(raf);
    },
  };
  addEventListener("resize", () => { if (active) { fit(); if (REDUCE) draw(0); } });
})();

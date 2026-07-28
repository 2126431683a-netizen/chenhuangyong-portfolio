/* ═══ Cover A · 晶圆/芯片无限递归（the self-similar wafer） ═══
   物理原子 = 一颗可辨认的芯片 die（本体 + 边缘焊盘 + 电路走线纹理）。
   递归的是物体本身：die → 晶圆 die-map 的一格 → fab 晶圆阵列的一格 → ……
   结构完全自相似（每阶都是"晶圆套晶圆"，小到看不清的格渲染成电路 die），
   相机匀速拉远，12s/层无缝循环。寓意：规模，一路向上。
   Engine: continuous zoom-out, die⇄wafer crossfade, BFS birth flash, viewfinder.
   Exposes window.COVER_A = { el, setActive }. */
(() => {
  const canvas = document.getElementById("cover-canvas");
  if (!canvas || !window.U) return;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const G = 5;                    // grid cells per wafer side
  const PITCH = 1.15;             // die-cell pitch factor
  const EDGE = 1.13;              // wafer radius margin beyond half grid span
  const R = G * PITCH * EDGE;     // ≈ 6.50 — self-similar zoom ratio per layer
  const T = 12;                   // seconds per recursion layer
  const DIE_MIN = 200, DIE_MAX = 260;  // die⇄wafer crossfade zone (px, screen-space rho)

  const INK = "#051c2c", INK_MD = "#42566a", INK_LO = "#8595a6";
  const BLUE = "#2251ff", PAPER = "#ffffff";

  // ── pre-rendered interior-texture tiles: circuit traces (seeded, reproducible)
  const TILES = [];
  {
    const rng = U.makeRng(20260721);
    for (let n = 0; n < 10; n++) {
      const c = document.createElement("canvas"); c.width = c.height = 128;
      const x = c.getContext("2d");
      x.lineCap = "round";
      if (rng() < 0.55) {                       // SRAM-ish array block — die identity
        const bx = 12 + rng() * 40, by = 12 + rng() * 40, bw = 26 + rng() * 26, bh = 20 + rng() * 22;
        x.strokeStyle = "rgba(5,28,44,.30)"; x.lineWidth = 1;
        x.strokeRect(bx, by, bw, bh);
        x.strokeStyle = "rgba(133,149,166,.55)";
        for (let gx = bx + 4; gx < bx + bw - 2; gx += 4) { x.beginPath(); x.moveTo(gx, by + 2); x.lineTo(gx, by + bh - 2); x.stroke(); }
      }
      const traces = 12 + Math.floor(rng() * 6);
      for (let i = 0; i < traces; i++) {        // Manhattan routing + vias
        const blue = rng() < 0.22;
        x.strokeStyle = blue ? "rgba(34,81,255,.62)" : "rgba(133,149,166,.60)";
        x.lineWidth = blue ? 1.4 : 1.1;
        let px = 6 + rng() * 116, py = 6 + rng() * 116;
        x.beginPath(); x.moveTo(px, py);
        const segs = 2 + Math.floor(rng() * 3);
        for (let s = 0; s < segs; s++) {
          const horiz = (s + (rng() < 0.5 ? 1 : 0)) % 2 === 0;
          const len = 12 + rng() * 40;
          if (horiz) px = U.clamp(px + (rng() < 0.5 ? -len : len), 4, 124);
          else py = U.clamp(py + (rng() < 0.5 ? -len : len), 4, 124);
          x.lineTo(px, py);
        }
        x.stroke();
        x.fillStyle = blue ? "rgba(34,81,255,.75)" : "rgba(66,86,106,.65)";
        x.beginPath(); x.arc(px, py, 1.8, 0, U.TAU); x.fill();
      }
      TILES.push(c);
    }
  }

  // ── one recognizable die: body + edge bond pads + circuit texture
  function drawDie(ctx, cx, cy, rho, seed, alpha, hl) {
    const side = rho * 1.45;
    if (side < 3 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    const h = side / 2;
    ctx.fillStyle = "#f3f7fd";
    ctx.strokeStyle = hl ? "rgba(34,81,255,.85)" : "rgba(66,86,106,.55)";
    ctx.lineWidth = Math.max(0.7, side * 0.012);
    ctx.beginPath(); ctx.rect(cx - h, cy - h, side, side); ctx.fill(); ctx.stroke();
    if (side >= 14) {
      ctx.save();
      ctx.beginPath(); ctx.rect(cx - h + 1, cy - h + 1, side - 2, side - 2); ctx.clip();
      ctx.globalAlpha = Math.min(1, alpha) * 0.9;
      ctx.drawImage(TILES[seed % TILES.length], cx - h, cy - h, side, side);
      ctx.restore();
      if (side >= 26) {                          // edge bond pads
        ctx.fillStyle = hl ? BLUE : INK_MD;
        const pw = Math.max(1.2, side * 0.045), off = side * 0.22;
        for (const [dx, dy] of [[-off, -h], [off, -h], [-off, h], [off, h], [-h, -off], [-h, off], [h, -off], [h, off]]) {
          ctx.fillRect(cx + dx - pw / 2, cy + dy - pw / 2, pw, pw);
        }
      }
    }
    ctx.restore();
  }

  let W = 0, H = 0, dpr = 1;
  // ── self-similar cell: wafer of radius rho; small cells render as circuit dies.
  // Zoom-OUT means every die keeps resolving into a wafer-with-dies as it crosses
  // the DIE_MIN..DIE_MAX zone — that crossfade IS the "birth"; a blue flash rings
  // the cell mid-transition, staggered outward in BFS ring order.
  function drawCell(ctx, cx, cy, rho, seed, depthPath, ring) {
    if (rho < 2.5) return;
    const waferA = U.clamp((rho - DIE_MIN) / (DIE_MAX - DIE_MIN), 0, 1);
    const dieA = rho < DIE_MIN ? 1 : 1 - waferA;
    if (dieA > 0.01) drawDie(ctx, cx, cy, rho, seed, dieA, depthPath);
    if (waferA <= 0) return;

    // viewport culling (must still recurse into cells that intersect)
    const margin = rho + 40;
    if (cx < -margin || cx > W + margin || cy < -margin || cy > H + margin) return;

    ctx.save();
    ctx.globalAlpha = waferA;
    // wafer body
    ctx.beginPath(); ctx.arc(cx, cy, rho, 0, U.TAU);
    ctx.fillStyle = "rgba(247,249,252,.55)"; ctx.fill();
    ctx.strokeStyle = "rgba(133,149,166,.75)";
    ctx.lineWidth = Math.max(0.7, rho * 0.008); ctx.stroke();
    if (rho > 26) {                              // orientation flat — wafer identity
      const ny = cy + Math.sqrt(Math.max(0, rho * rho - (rho * 0.36) ** 2));
      ctx.beginPath(); ctx.moveTo(cx - rho * 0.36, ny); ctx.lineTo(cx + rho * 0.36, ny);
      ctx.strokeStyle = "rgba(133,149,166,.85)"; ctx.stroke();
    }
    // die grid clipped to the circle (partial edge dies — real wafers have them)
    ctx.beginPath(); ctx.arc(cx, cy, rho * 0.985, 0, U.TAU); ctx.clip();
    const pitch = 2 * rho / (G * EDGE);
    const childRho = rho / R;
    const half = (G - 1) / 2;
    for (let gy = 0; gy < G; gy++) {
      for (let gx = 0; gx < G; gx++) {
        const ix = gx - half, iy = gy - half;
        if (ix * ix + iy * iy > half * half * 2.6) continue;
        const px = cx + ix * pitch, py = cy + iy * pitch;
        // per-cell viewport culling
        if (px < -childRho * 2 || px > W + childRho * 2 || py < -childRho * 2 || py > H + childRho * 2) continue;
        const isCenter = gx === half && gy === half;
        const childRing = Math.max(Math.abs(ix), Math.abs(iy));
        drawCell(ctx, px, py, childRho, seed * 7 + gy * G + gx + 1, depthPath && isCenter, childRing);
      }
    }
    ctx.restore();

    // birth flash: blue ring peaks mid-crossfade, staggered outward by BFS ring
    if (!REDUCE && waferA > 0 && waferA < 1) {
      const pulse = 1 - Math.abs(2 * waferA - 1);
      const stag = U.clamp(1 - ring * 0.18, 0, 1);
      const a = pulse * stag * (depthPath ? 0.65 : 0.4);
      if (a > 0.02) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = BLUE; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy, rho + 2, 0, U.TAU); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    W = r.width; H = r.height;
  }

  function draw(time) {
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const t = REDUCE ? T * 0.30 : time;           // reduced → static frame mid-layer
    const phase = (t / T) % 1;
    const z = Math.pow(R, -phase);                // zoom OUT: sizes divide by R^phase
    const cx = W * 0.640, cy = H * 0.520;
    // center cell at phase 0: rho = 0.175·H (< DIE_MIN → renders as a circuit die, side ≈ 0.25·H)
    const rhoTop = 0.175 * H * R * R * R * z;
    drawCell(ctx, cx, cy, rhoTop, 11, true, 0);

    // blue viewfinder frames the current atom (center die chain), fading with phase only
    const atomRho = 0.175 * H * z;
    if (atomRho * 1.45 > 34) {
      const a = (REDUCE ? 0.55 : (1 - phase)) * 0.85;
      const m = atomRho * 1.45 * 0.72, L = Math.max(12, atomRho * 1.45 * 0.20);
      ctx.save();
      ctx.strokeStyle = BLUE; ctx.globalAlpha = a; ctx.lineWidth = 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(cx + sx * m - sx * L, cy + sy * m); ctx.lineTo(cx + sx * m, cy + sy * m); ctx.lineTo(cx + sx * m, cy + sy * m - sy * L);
        ctx.stroke();
      }
      ctx.restore();
    }

    // left white wash keeps the title readable over the field
    const wash = ctx.createLinearGradient(0, 0, W * 0.62, 0);
    wash.addColorStop(0, "rgba(255,255,255,.96)");
    wash.addColorStop(0.55, "rgba(255,255,255,.82)");
    wash.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wash; ctx.fillRect(0, 0, W * 0.62, H);

    // caption (mono, bottom-right)
    ctx.font = "10.5px Menlo, Consolas, monospace";
    ctx.textAlign = "right";
    ctx.fillStyle = INK_LO;
    ctx.fillText("EVERY DIE IS ONE CELL ON A WAFER — EVERY WAFER ONE CELL IN THE FAB'S LOT MAP", W - 28, H - 40);
    ctx.fillText("每颗 die 是晶圆上的一格 · 每张晶圆是 fab 阵列里的一格 —— 规模，一路向上", W - 28, H - 22);
    ctx.textAlign = "left";
  }

  let raf = 0, t0 = null, active = false;
  function loop(ts) {
    if (!active) return;
    if (t0 == null) t0 = ts;
    draw((ts - t0) / 1000);
    raf = requestAnimationFrame(loop);
  }
  function start() {
    fit();
    if (REDUCE) { requestAnimationFrame(() => { fit(); draw(0); }); return; }
    cancelAnimationFrame(raf); t0 = null; raf = requestAnimationFrame(loop);
  }
  window.COVER_A = {
    el: canvas,
    setActive(on) {
      active = on;
      if (on) { canvas.style.display = ""; requestAnimationFrame(start); }   // re-fit after display:''
      else { cancelAnimationFrame(raf); }
    },
  };
  addEventListener("resize", () => { if (active) { fit(); if (REDUCE) draw(0); } });
})();

/* ═══ Cover C · 工程线框蓝图（the blueprint）+ 三态封面切换器 ═══
   与 Cover B 同一几何（window.COVER_XGEO），制图渲染：X 射线线框（无隐藏线消除，
   远角 .22 / 近边 .7 / 顶面轮廓 .85，顶面白纱 .6 分层）、每层线色 = 该层论着色、
   十字网格基座、四角套准标记（电蓝）、右下签名条随状态切换。
   本文件同时拥有 A/B/C 三态切换逻辑（最后加载）。
   Exposes window.COVER_W = { el, setActive }. */
(() => {
  const canvas = document.getElementById("cover-canvas-w");
  if (!canvas || !window.U) return;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const INK = "#051c2c", INK_LO = "#8595a6", BLUE = "#2251ff", NEG = "#c22f4e";
  const MONO = "Menlo, Consolas, monospace";
  const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
  // per-layer thesis line colors (same mapping as B's label colors)
  const LC = { cold: "#42566a", hbm: NEG, logic: BLUE, inter: "#6f8c7a", subst: INK, solder: INK_LO };

  let W = 0, H = 0, dpr = 1, u = 8, cx = 0, cy = 0, yaw = Math.PI / 4, labelCol = true;
  let mouseX = 0;
  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    W = r.width; H = r.height;
    const leftBound = 0.585 * W;
    let right = W - 332;
    u = Math.min((right - leftBound) / 44, H * 0.0132);
    labelCol = u >= 5.6;
    if (!labelCol) { right = W - 40; u = Math.min((right - leftBound) / 44, H * 0.0132); }
    cx = (leftBound + right) / 2; cy = 0.56 * H;
  }
  function pt(x, y, z) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rx = x * c - y * s, ry = x * s + y * c;
    return { x: cx + rx * u, y: cy + ry * u * 0.5 - z * u };
  }

  let k = 0, kTarget = 1, kFrom = 0, kT0 = 0, animating = false;
  const backOut = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  const lay = i => U.clamp(k * 1.55 - i * 0.17, 0, 1);

  function wireBox(ctx, b, lift, col) {
    const [x0, x1, y0, y1, z0, h] = b;
    const zb = z0 + lift, zt = zb + h;
    const c = [
      pt(x0, y0, zb), pt(x1, y0, zb), pt(x1, y1, zb), pt(x0, y1, zb),
      pt(x0, y0, zt), pt(x1, y0, zt), pt(x1, y1, zt), pt(x0, y1, zt),
    ];
    // X-ray: all 12 edges, no hidden-line removal; depth-graded alpha
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    ctx.strokeStyle = col; ctx.lineWidth = 0.9;
    for (const [a, b2] of edges) {
      const near = (c[a].y + c[b2].y) / 2;              // screen-y proxy for near/far
      ctx.globalAlpha = near > cy ? 0.70 : 0.22;
      ctx.beginPath(); ctx.moveTo(c[a].x, c[a].y); ctx.lineTo(c[b2].x, c[b2].y); ctx.stroke();
    }
    // top face: white veil for front/back layering + heaviest outline
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(c[4].x, c[4].y); ctx.lineTo(c[5].x, c[5].y); ctx.lineTo(c[6].x, c[6].y); ctx.lineTo(c[7].x, c[7].y);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,.62)"; ctx.fill();
    ctx.strokeStyle = col; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.globalAlpha = 1;
    // drafting hairline: hollow pad rings on the top face
    ctx.strokeStyle = col; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.5;
    for (let gx = 1; gx < 4; gx++) for (let gy = 1; gy < 4; gy++) {
      const p = pt(x0 + (x1 - x0) * gx / 4, y0 + (y1 - y0) * gy / 4, zt);
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, u * 0.09), 0, U.TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawLabelsWire(ctx, layers) {
    if (!labelCol) return;
    const colX = W - 306, colW = 280;
    const rows = [];
    layers.forEach((L, i) => {
      const lift = L.sep * lay(i);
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
      const col = LC[r.L.id] || INK;
      ctx.strokeStyle = "rgba(133,149,166,.8)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(r.ax + 5, r.ay); ctx.lineTo(colX - 10, r.y + 4); ctx.lineTo(colX, r.y + 4); ctx.stroke();
      // hollow circle at leader endpoint (drafting convention)
      ctx.beginPath(); ctx.arc(r.ax + 3, r.ay, 2.6, 0, U.TAU); ctx.stroke();
      ctx.font = `700 10px ${MONO}`; ctx.fillStyle = col;
      ctx.fillText(r.L.head, colX + 4, r.y + 4);
      ctx.font = `12px ${SERIF}`; ctx.fillStyle = "#42566a";
      let sub = r.L.sub;
      while (sub.length > 4 && ctx.measureText(sub).width > colW - 12) sub = sub.slice(0, -2);
      if (sub !== r.L.sub) sub = sub.replace(/[，、。·\s]+$/, "") + " …";
      ctx.fillText(sub, colX + 4, r.y + 20);
    }
  }

  function draw(t) {
    const layers = (window.COVER_XGEO || { layers: [] }).layers;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    yaw = Math.PI / 4 + (REDUCE ? 0 : 0.3 * Math.sin(t * 0.11)) + mouseX * 0.11;

    // drafting cross-grid base (52px)
    ctx.save();
    ctx.strokeStyle = "rgba(133,149,166,.16)"; ctx.lineWidth = 0.7;
    for (let x = 0; x < W; x += 52) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 52) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // four-corner registration marks (electric blue)
    ctx.strokeStyle = BLUE; ctx.lineWidth = 1.4;
    for (const [rx, ry] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) {
      ctx.beginPath(); ctx.moveTo(rx - 9, ry); ctx.lineTo(rx + 9, ry); ctx.moveTo(rx, ry - 9); ctx.lineTo(rx, ry + 9); ctx.stroke();
      ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, U.TAU); ctx.stroke();
    }
    ctx.restore();

    for (let i = layers.length - 1; i >= 0; i--) {
      const L = layers[i], li = lay(i);
      const breath = REDUCE ? 0 : Math.sin(t * 1.05 + i * 1.9) * 0.10 * li;
      const lift = L.sep * li + breath;
      for (const b of L.boxes) wireBox(ctx, b, lift, LC[L.id] || INK);
    }
    if (k > 0.55) { ctx.save(); ctx.globalAlpha = U.clamp((k - 0.55) * 2.4, 0, 1); drawLabelsWire(ctx, layers); ctx.restore(); }

    // left wash
    const wash = ctx.createLinearGradient(0, 0, W * 0.62, 0);
    wash.addColorStop(0, "rgba(255,255,255,.96)"); wash.addColorStop(0.55, "rgba(255,255,255,.82)"); wash.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wash; ctx.fillRect(0, 0, W * 0.62, H);

    // signature strip switches with state
    ctx.font = `10.5px ${MONO}`; ctx.textAlign = "right"; ctx.fillStyle = INK_LO;
    ctx.fillText(`FIG. 1 · AI ACCELERATOR PACKAGE · ${k > 0.5 ? "EXPLODED" : "ASSEMBLED"} · SCALE NTS · ${k > 0.5 ? "CLICK TO ASSEMBLE" : "CLICK TO EXPLODE"}`, W - 28, H - 26);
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
    if (REDUCE) { k = kTarget = 1; yaw = Math.PI / 4; requestAnimationFrame(() => { fit(); draw(0); }); return; }
    k = 0; kFrom = 0; kTarget = 1; kT0 = performance.now() + 350; animating = true;
    cancelAnimationFrame(raf); t0 = null; raf = requestAnimationFrame(frame);
  }
  canvas.addEventListener("click", () => {
    if (REDUCE) return;
    kFrom = k; kTarget = kTarget > 0.5 ? 0 : 1; kT0 = performance.now(); animating = true;
    if (!active) { active = true; raf = requestAnimationFrame(frame); }
  });
  addEventListener("mousemove", e => { mouseX = (e.clientX / innerWidth - 0.5) * 2; });

  window.COVER_W = {
    el: canvas,
    setActive(on) {
      active = on;
      if (on) { canvas.style.display = ""; requestAnimationFrame(start); }
      else cancelAnimationFrame(raf);
    },
  };
  addEventListener("resize", () => { if (active) { fit(); if (REDUCE) draw(0); } });

  // ═══ three-state cover switcher (owned here — this file loads last) ═══
  const MODES = { rec: () => window.COVER_A, x: () => window.COVER_X, w: () => window.COVER_W };
  const ALIAS = { a: "rec", rec: "rec", b: "x", x: "x", c: "w", w: "w" };
  const bar = document.getElementById("cover-mode");
  function setMode(m) {
    const mode = ALIAS[m] || "rec";
    for (const key of Object.keys(MODES)) {
      const obj = MODES[key]();
      if (!obj) continue;
      if (key === mode) obj.setActive(true);
      else { obj.setActive(false); obj.el.style.display = "none"; }
    }
    if (bar) for (const btn of bar.querySelectorAll("button")) btn.classList.toggle("on", btn.dataset.mode === mode);
    try { localStorage.setItem("semicycle-cover", mode); } catch (e) { /* private mode */ }
  }
  if (bar) bar.addEventListener("click", e => {
    const btn = e.target.closest("button[data-mode]");
    if (btn) setMode(btn.dataset.mode);
  });
  const qs = new URLSearchParams(location.search).get("cover");
  let initial = qs || "rec";
  if (!qs) { try { initial = localStorage.getItem("semicycle-cover") || "rec"; } catch (e) { initial = "rec"; } }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", () => setMode(initial));
  else setMode(initial);
})();

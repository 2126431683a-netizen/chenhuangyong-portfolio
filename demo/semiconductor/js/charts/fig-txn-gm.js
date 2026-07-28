/* fig-txn-gm · TXN 毛利率 18 年带读数长序列（P23 band readout 变体 + 周期阶段带）
   SPEC: SECTION_PLAN.md ② · 数据: DATA_KEYS.md（RPT.txn_quarterly / stage_bands / signals；chart_meta 未使用——集成核对 2026-07-21）
   独立 IIFE；缺口（2006Q1–2008Q1、2026Q2）按缺口画，不插值。 */
(() => {
  const host = document.getElementById("fig-txn-gm");
  if (!host || !window.U || !window.RPT || !window.d3) return;
  try { build(host); } catch (err) {
    console.error("[fig-txn-gm]", err);
    const note = document.createElement("div");
    note.className = "fig-pending";
    note.textContent = "FIG-TXN-GM · 渲染失败：" + (err && err.message ? err.message : err);
    host.appendChild(note);
  }

  function build(host) {
    const PAL = U.PAL;
    const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
    const MONO = 'Menlo, Consolas, monospace';
    const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const NARROW = matchMedia("(max-width: 760px)").matches;
    const SRC7 = "SEC EDGAR XBRL companyconcept（K7，CIK 0000097476，拉取 2026-07-21）";

    // ── 三件套（沿用定稿文案）──
    const body = U.frame(host, {
      title: 'TXN 毛利率 18 年：每轮底部都在 GM 留痕，58% 仍远低于 2022Q1 峰值 70.2%',
      sub:   'GAAP 季度 GM（%）+ 周期阶段带 · 2006Q1–2008Q1 与 2026Q2 为 null 缺口，不插值 · 点击读数下钻',
      src:   SRC7,
    });

    // ── 数据 ──
    const Q = RPT.txn_quarterly || [];
    const BANDS = RPT.stage_bands || [];
    const SIG = ((RPT.signals || []).find(s => s.signal_family === "margin")) || null;
    const pts = Q.map((d, i) => ({ i, q: d.q, gm: d.gm, rev: d.revenue })).filter(d => d.gm != null);
    if (!pts.length) throw new Error("txn_quarterly.gm 全部为空");
    const cur = pts[pts.length - 1];                       // 2026Q1
    const prv = pts[pts.length - 2];                       // 2025Q4
    const trough = pts.reduce((a, b) => (b.gm < a.gm ? b : a));   // 2009Q1 38.64
    const peak = pts.reduce((a, b) => (b.gm > a.gm ? b : a));     // 2022Q1 70.17
    const dPeak = cur.gm - peak.gm;                        // −12.2pp
    const qoqBp = Math.round((cur.gm - prv.gm) * 100);     // +210bp
    const qidx = ym => { const [Y, M] = ym.split("-").map(Number); return (Y - 2006) * 4 + Math.floor((M - 1) / 3); };
    const bandOf = i => BANDS.find(b => qidx(b.start) <= i && i <= qidx(b.end));

    // ── 几何（固定 viewBox；<760px 左面板改置顶横排）──
    const G = NARROW
      ? { W: 880, H: 648, plot: { x0: 46, x1: 856, y0: 150, y1: 566 }, axisY: 590 }
      : { W: 1120, H: 600, plot: { x0: 284, x1: 1104, y0: 56, y1: 532 }, axisY: 556 };
    const P = G.plot, n = Q.length - 1;                    // 81
    const x = d3.scaleLinear().domain([0, n]).range([P.x0, P.x1]);
    const y = d3.scaleLinear().domain([34, 74]).range([P.y1, P.y0]);
    const step = (P.x1 - P.x0) / n;

    const svg = d3.select(body).append("svg")
      .attr("viewBox", `0 0 ${G.W} ${G.H}`)
      .style("width", "100%").style("height", "auto").style("display", "block")
      .attr("role", "img").attr("aria-label", "TXN 季度毛利率 2006–2026 长序列，含周期阶段带与 57%/55% 阈值线");

    // ── defs：缺口斜纹 + 脉冲动画 ──
    const defs = svg.append("defs");
    const hp = defs.append("pattern").attr("id", "gm-gap-hatch")
      .attr("width", 7).attr("height", 7).attr("patternUnits", "userSpaceOnUse")
      .attr("patternTransform", "rotate(45)");
    hp.append("rect").attr("width", 7).attr("height", 7).attr("fill", "rgba(194,47,78,.05)");
    hp.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 7)
      .attr("stroke", PAL.neg).attr("stroke-width", 1.1).attr("opacity", 0.55);
    if (!REDUCE) defs.append("style").text(
      ".gm-pulse{transform-box:fill-box;transform-origin:center;animation:gmPulse 2.6s ease-out infinite}" +
      "@keyframes gmPulse{0%{transform:scale(.5);opacity:.85}70%{opacity:0}100%{transform:scale(3);opacity:0}}");

    // ── 文字助手（inline style 压过 .chart-frame svg text 全局 mono 规则；纸色描边防压线）──
    function txt(sel, xx, yy, str, o = {}) {
      const t = sel.append("text").attr("x", xx).attr("y", yy).text(str)
        .style("font-family", o.serif ? SERIF : MONO)
        .attr("font-size", o.size || 10).attr("font-weight", o.weight || 400)
        .attr("fill", o.fill || PAL.inkMd).attr("text-anchor", o.anchor || "start");
      if (o.ls) t.attr("letter-spacing", o.ls);
      if (o.halo !== false) t.attr("paint-order", "stroke").attr("stroke", "#fff")
        .attr("stroke-width", o.haloW || 4).attr("stroke-linejoin", "round");
      return t;
    }
    const mctx = document.createElement("canvas").getContext("2d");
    function fit(str, maxW, size, serif) {
      mctx.font = `${serif ? "700" : "400"} ${size}px ${serif ? "Palatino, serif" : "Menlo, monospace"}`;
      if (mctx.measureText(str).width <= maxW) return str;
      let s = str;
      while (s && mctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
      s = s.replace(/[\s,，、·+（(—–-]+$/u, "");
      return s ? s + "…" : "";
    }

    // ── ① 阶段带衬底 ──
    const bandG = svg.append("g");
    BANDS.forEach((b, bi) => {
      const i0 = qidx(b.start), i1 = qidx(b.end) + 1;
      const bx0 = x(Math.max(0, i0)), bx1 = x(Math.min(n, i1 - 1)) + step;
      const cur_ = !!b.current;
      const fill = b.stage === "clearing" ? "rgba(5,28,44,.05)"
        : cur_ ? "rgba(34,81,255,.10)" : "rgba(34,81,255,.05)";
      const rect = bandG.append("rect").attr("class", "band")
        .attr("x", bx0).attr("y", P.y0).attr("width", Math.max(2, bx1 - bx0))
        .attr("height", P.y1 - P.y0).attr("fill", fill)
        .attr("data-drill-keep", "").style("cursor", "pointer");
      if (cur_) bandG.append("line").attr("x1", bx0).attr("x2", bx1)
        .attr("y1", P.y0 + 1).attr("y2", P.y0 + 1).attr("stroke", PAL.red).attr("stroke-width", 2).attr("opacity", .8);
      const label = fit(b.label, Math.max(0, bx1 - bx0 - 8), 9, false);
      if (label) txt(bandG, (bx0 + bx1) / 2, P.y0 + 12 + (bi % 2) * 14, label,
        { size: 9, fill: cur_ ? PAL.red : PAL.inkLo, anchor: "middle", ls: ".04em" });
      const full = b.label;
      rect.on("mousemove", ev => U.showTip(`<b>${full}</b> · ${b.stage}`, ev.clientX, ev.clientY))
        .on("mouseleave", () => U.hideTip())
        .on("click", ev => U.showDrill({
          title: "周期阶段带 · " + full, value: b.stage,
          sub: `${b.start}–${b.end} · archetype = ${b.archetype}${cur_ ? " · 当前段（电蓝 tint）" : ""}。阶段带由选定类比窗口 + 当前阶段条派生，衬在 GM 序列下供阶段判读。`,
          source: "stage_bands 派生（2026-07-21）· 类比窗口来源见 §5 Kn",
          x: ev.clientX, y: ev.clientY,
        }));
    });

    // ── ② 网格 / 轴 / 阈值线 ──
    const axG = svg.append("g");
    [40, 50, 60, 70].forEach(v => {
      axG.append("line").attr("x1", P.x0).attr("x2", P.x1).attr("y1", y(v)).attr("y2", y(v))
        .attr("stroke", PAL.lineLo).attr("stroke-width", 1);
      txt(axG, P.x0 - 8, y(v) + 3.5, v + "%", { size: 9.5, fill: PAL.inkLo, anchor: "end", halo: false });
    });
    axG.append("line").attr("x1", P.x0).attr("x2", P.x1).attr("y1", P.y1).attr("y2", P.y1)
      .attr("stroke", PAL.line).attr("stroke-width", 1);
    for (let Y = 2006; Y <= 2026; Y += 2) {
      const xi = x((Y - 2006) * 4);
      axG.append("line").attr("x1", xi).attr("x2", xi).attr("y1", P.y1).attr("y2", P.y1 + 4)
        .attr("stroke", PAL.line).attr("stroke-width", 1);
      txt(axG, xi, G.axisY, String(Y), { size: 9.5, fill: PAL.inkLo, anchor: "middle", halo: false });
    }
    // 阈值 57%（确认，电蓝虚线）/ 55%（证伪线，语义红虚线）
    const th57 = axG.append("line").attr("class", "th")
      .attr("x1", P.x0).attr("x2", P.x1).attr("y1", y(57)).attr("y2", y(57))
      .attr("stroke", PAL.red).attr("stroke-width", 1.2).attr("stroke-dasharray", "5,4")
      .attr("data-drill-keep", "").style("cursor", "pointer");
    const th55 = axG.append("line").attr("class", "th")
      .attr("x1", P.x0).attr("x2", P.x1).attr("y1", y(55)).attr("y2", y(55))
      .attr("stroke", PAL.neg).attr("stroke-width", 1.2).attr("stroke-dasharray", "4,3")
      .attr("data-drill-keep", "").style("cursor", "pointer");
    const lab57 = txt(axG, P.x1 - 4, y(57) + 16, "确认阈值 >57%", { size: 9.5, fill: PAL.red, anchor: "end", ls: ".05em" })
      .attr("data-drill-keep", "").style("cursor", "pointer");
    const lab55 = txt(axG, P.x1 - 4, y(55) + 30, "证伪线 <55%", { size: 9.5, fill: PAL.neg, anchor: "end", ls: ".05em" })
      .attr("data-drill-keep", "").style("cursor", "pointer");
    const drillTh = (is57, ev) => U.showDrill({
      title: is57 ? "确认阈值 · TXN 季度 GM" : "证伪线 · TXN 季度 GM",
      value: is57 ? ">57%" : "<55%",
      sub: is57
        ? (SIG ? SIG.threshold + "。当前状态 = " + SIG.status + "（" + SIG.current_value + "）。" : "站稳 >57% 确认模拟复苏。")
        : (SIG ? "证伪条件：" + SIG.falsifier + " → 模拟/工业轨 early_recovery 证伪，回退 bottom_observation（接 fig-causal-horizon 的 TXN GM 信号）。" : "GM 跌回 55% 以下且营收 YoY 转负 = 证伪。"),
      source: (SIG ? SIG.source + "（K5，" + SIG.asof + "）" : "TI Q1'26（K5，2026-04-22）") + " · 监测信号网格",
      x: ev.clientX, y: ev.clientY,
    });
    th57.on("click", ev => drillTh(true, ev)).on("mousemove", ev => U.showTip("确认阈值 <b>&gt;57%</b>", ev.clientX, ev.clientY)).on("mouseleave", () => U.hideTip());
    th55.on("click", ev => drillTh(false, ev)).on("mousemove", ev => U.showTip("证伪线 <b>&lt;55%</b>", ev.clientX, ev.clientY)).on("mouseleave", () => U.hideTip());
    lab57.on("click", ev => drillTh(true, ev)); lab55.on("click", ev => drillTh(false, ev));

    // ── ③ 缺口（null 不插值：断线 + 语义红斜纹 + ? + [TBD]）──
    const gapG = svg.append("g");
    function gapRect(i0, i1, big, cap1, cap2, drillSub) {
      // 缺口矩形对齐季度槽位（槽心 ±step/2），钳到 plot 边界；终端缺口即 x(n)−step/2 → x1 的缝隙
      const gx0 = Math.max(P.x0, x(i0) - step / 2), gx1 = Math.min(P.x1, x(i1) + step / 2);
      const r = gapG.append("rect")
        .attr("x", gx0).attr("y", P.y0).attr("width", Math.max(3, gx1 - gx0))
        .attr("height", P.y1 - P.y0).attr("fill", "url(#gm-gap-hatch)")
        .attr("stroke", PAL.neg).attr("stroke-width", .6).attr("stroke-dasharray", "3,3").attr("opacity", .9)
        .attr("data-drill-keep", "").style("cursor", "pointer");
      r.on("mousemove", ev => U.showTip("数据缺口 <b>[TBD]</b>", ev.clientX, ev.clientY))
        .on("mouseleave", () => U.hideTip())
        .on("click", ev => U.showDrill({
          title: "数据缺口 · " + cap1, value: "null [TBD]", sub: drillSub,
          source: SRC7, x: ev.clientX, y: ev.clientY,
        }));
      if (big) {
        const cx = (gx0 + gx1) / 2, my = (P.y0 + P.y1) / 2;
        txt(gapG, cx, my - 14, "?", { serif: true, size: 30, weight: 700, fill: PAL.neg, anchor: "middle" });
        txt(gapG, cx, my + 6, cap1, { size: 9.5, fill: PAL.inkMd, anchor: "middle" });
        txt(gapG, cx, my + 22, cap2, { size: 9, fill: PAL.neg, anchor: "middle" });
      }
      return r;
    }
    gapRect(0, 8, true, "XBRL 前空白", "[TBD]",
      "2006Q1–2008Q1 为 XBRL 强制申报前（2009 年中起）空白，以 null 呈现：画缺口本身，禁止插值、禁止隐藏。");
    gapRect(n, n, false, "2026Q2 未发布", "[TBD]",
      "2026Q2 财报截至 2026-07-21 未发布，以 null 呈现；补录计划见附录 review_checklist（Q2 实际值补录）。");
    // 2026Q2 缺口标注（缝隙太窄，标注左置 + 引线）
    const g2x = x(n);
    gapG.append("line").attr("x1", g2x - 1).attr("x2", g2x - 1)
      .attr("y1", P.y0 + 2).attr("y2", P.y0 + 62).attr("stroke", PAL.neg).attr("stroke-width", .8).attr("opacity", .7);
    txt(gapG, g2x - 5, P.y0 + 72, "2026Q2 未发布 [TBD]", { size: 9, fill: PAL.neg, anchor: "end" })
      .attr("data-drill-keep", "").style("cursor", "pointer")
      .on("click", ev => U.showDrill({
        title: "数据缺口 · 2026Q2 未发布", value: "null [TBD]",
        sub: "2026Q2 财报截至 2026-07-21 未发布，以 null 呈现；补录计划见附录 review_checklist。",
        source: SRC7, x: ev.clientX, y: ev.clientY,
      }));

    // ── ④ GM 线 + 面积（电蓝；缺口段自然断线）──
    const lineG = svg.append("g");
    const area = d3.area().x(d => x(d.i)).y0(P.y1).y1(d => y(d.gm));
    const line = d3.line().x(d => x(d.i)).y(d => y(d.gm));
    const areaPath = lineG.append("path").attr("d", area(pts))
      .attr("fill", "rgba(34,81,255,.07)");
    const linePath = lineG.append("path").attr("d", line(pts))
      .attr("fill", "none").attr("stroke", PAL.red).attr("stroke-width", 2).attr("stroke-linejoin", "round");

    // ── ⑤ 峰值 / 谷底 / 当前注 ──
    const noteG = svg.append("g");
    function ringNote(d, isPeak) {
      const cx = x(d.i), cy = y(d.gm);
      noteG.append("circle").attr("cx", cx).attr("cy", cy).attr("r", 5)
        .attr("fill", "#fff").attr("stroke", isPeak ? PAL.red : PAL.ink).attr("stroke-width", 2)
        .attr("data-drill-keep", "").style("cursor", "pointer")
        .on("click", ev => drillPt(d, ev));
      return { cx, cy };
    }
    const pk = ringNote(peak, true);
    // wide：注记置于点上方居中；narrow：上方与阶段带第 2 排同高，改置点左侧右对齐
    txt(noteG, NARROW ? pk.cx - 10 : pk.cx, NARROW ? pk.cy - 6 : pk.cy - 14,
      `峰值 ${peak.gm.toFixed(1)}% · ${peak.q}`,
      { size: 10, weight: 700, fill: PAL.red, anchor: NARROW ? "end" : "middle" })
      .attr("data-drill-keep", "").style("cursor", "pointer").on("click", ev => drillPt(peak, ev));
    const tr = ringNote(trough, false);
    txt(noteG, tr.cx, tr.cy + 22, `20 年最低 ${trough.gm.toFixed(1)}% · ${trough.q}`,
      { size: 10, weight: 700, fill: PAL.ink, anchor: "middle" })
      .attr("data-drill-keep", "").style("cursor", "pointer").on("click", ev => drillPt(trough, ev));
    // 当前端点：实心 + 脉冲环
    const ccx = x(cur.i), ccy = y(cur.gm);
    if (!REDUCE) noteG.append("circle").attr("class", "gm-pulse")
      .attr("cx", ccx).attr("cy", ccy).attr("r", 5).attr("fill", "none")
      .attr("stroke", PAL.red).attr("stroke-width", 1.6);
    noteG.append("circle").attr("cx", ccx).attr("cy", ccy).attr("r", 4.5).attr("fill", PAL.red)
      .attr("data-drill-keep", "").style("cursor", "pointer").on("click", ev => drillPt(cur, ev));
    txt(noteG, ccx - 10, ccy - 12, `${cur.gm.toFixed(1)}% · ${cur.q}`,
      { size: 11, weight: 700, fill: PAL.red, anchor: "end" })
      .attr("data-drill-keep", "").style("cursor", "pointer").on("click", ev => drillPt(cur, ev));

    function drillPt(d, ev) {
      const b = bandOf(d.i);
      U.showDrill({
        title: "TXN 季度 GM · " + d.q, value: d.gm.toFixed(1) + "%",
        sub: `GAAP 季度毛利率 = GrossProfit / Revenue × 100（取最新 filed 值，含重述；收入概念 2018 ASC 606 切换已核对连续）。` +
          (d.rev != null ? `当季营收 $${d.rev.toLocaleString("en-US")}M。` : "") +
          (b ? `所处阶段带：${b.label}（${b.stage}）。` : "") +
          (d === cur ? `较 ${peak.q} 峰值 ${dPeak.toFixed(1)}pp；环比 ${qoqBp >= 0 ? "+" : ""}${qoqBp}bp。` : ""),
        source: SRC7 + (d.q === "2026Q1" ? " · TI Q1'26 财报（K5，2026-04-22）" : ""),
        x: ev.clientX, y: ev.clientY,
      });
    }

    // ── ⑥ 读数面板（wide 左 1/4 / narrow 置顶横排；大数字基线对齐 y(当前值) 网格）──
    const pan = svg.append("g");
    const basisRows = [
      { k: "20 年最低", v: `${trough.gm.toFixed(1)}% · ${trough.q}`, d: trough, fill: PAL.ink },
      { k: "区间峰值", v: `${peak.gm.toFixed(1)}% · ${peak.q}`, d: peak, fill: PAL.ink },
      { k: "确认阈值", v: ">57%（证伪 <55%）", th: true, fill: PAL.red },
    ];
    let bigEl;
    if (!NARROW) {
      pan.append("line").attr("x1", 264).attr("x2", 264).attr("y1", P.y0).attr("y2", P.y1)
        .attr("stroke", PAL.line).attr("stroke-width", 1);
      const bigBase = y(cur.gm) + 19;   // cap 中心 ≈ 当前值网格线
      bigEl = txt(pan, 12, bigBase, cur.gm.toFixed(1) + "%",
        { serif: true, size: 54, weight: 700, fill: PAL.ink, halo: false })
        .attr("data-drill-keep", "").style("cursor", "pointer").on("click", ev => drillPt(cur, ev));
      txt(pan, 12, bigBase + 22, `当前 GAAP 季度 GM · ${cur.q}`, { size: 9.5, fill: PAL.inkLo, halo: false });
      txt(pan, 12, bigBase + 42, `较 ${peak.q} 峰值 ${dPeak.toFixed(1)}pp`,
        { serif: true, size: 13, weight: 700, fill: PAL.red, halo: false })
        .attr("data-drill-keep", "").style("cursor", "pointer").on("click", ev => drillPt(cur, ev));
      txt(pan, 12, bigBase + 60, `环比 ${qoqBp >= 0 ? "+" : ""}${qoqBp}bp（vs ${prv.q}）`,
        { size: 9.5, fill: PAL.red, halo: false });
      basisRows.forEach((r, i) => {
        const ry = bigBase + 88 + i * 46;
        pan.append("line").attr("x1", 12).attr("x2", 252).attr("y1", ry).attr("y2", ry)
          .attr("stroke", PAL.line).attr("stroke-width", 1);
        const g = pan.append("g").attr("data-drill-keep", "").style("cursor", "pointer");
        txt(g, 12, ry + 15, r.k, { size: 9, fill: PAL.inkLo, halo: false, ls: ".08em" });
        txt(g, 12, ry + 34, r.v, { serif: true, size: 15, weight: 700, fill: r.fill, halo: false });
        g.on("click", ev => r.th ? drillTh(true, ev) : drillPt(r.d, ev));
      });
    } else {
      bigEl = txt(pan, 12, 74, cur.gm.toFixed(1) + "%",
        { serif: true, size: 44, weight: 700, fill: PAL.ink, halo: false })
        .attr("data-drill-keep", "").style("cursor", "pointer").on("click", ev => drillPt(cur, ev));
      txt(pan, 150, 40, `当前 GAAP 季度 GM · ${cur.q}`, { size: 9.5, fill: PAL.inkLo, halo: false });
      txt(pan, 150, 58, `较 ${peak.q} 峰值 ${dPeak.toFixed(1)}pp`,
        { serif: true, size: 12.5, weight: 700, fill: PAL.red, halo: false });
      txt(pan, 150, 76, `环比 ${qoqBp >= 0 ? "+" : ""}${qoqBp}bp（vs ${prv.q}）`, { size: 9.5, fill: PAL.red, halo: false });
      basisRows.forEach((r, i) => {
        const rx = 420 + i * 142;
        pan.append("line").attr("x1", rx - 12).attr("x2", rx - 12).attr("y1", 28).attr("y2", 80)
          .attr("stroke", PAL.line).attr("stroke-width", 1);
        const g = pan.append("g").attr("data-drill-keep", "").style("cursor", "pointer");
        txt(g, rx, 42, r.k, { size: 9, fill: PAL.inkLo, halo: false, ls: ".08em" });
        txt(g, rx, 64, r.v, { serif: true, size: 13.5, weight: 700, fill: r.fill, halo: false });
        g.on("click", ev => r.th ? drillTh(true, ev) : drillPt(r.d, ev));
      });
      pan.append("line").attr("x1", 12).attr("x2", G.W - 12).attr("y1", 100).attr("y2", 100)
        .attr("stroke", PAL.line).attr("stroke-width", 1);
    }

    // ── ⑦ 季度命中层（每季 tooltip + 下钻；最后追加保证指针优先）──
    const hitG = svg.append("g");
    pts.forEach(d => {
      hitG.append("rect")
        .attr("x", x(d.i) - step / 2).attr("y", P.y0).attr("width", step).attr("height", P.y1 - P.y0)
        .attr("fill", "rgba(0,0,0,0)").attr("data-drill-keep", "").style("cursor", "pointer")
        .on("mousemove", ev => U.showTip(`<b>${d.q}</b> · GM ${d.gm.toFixed(1)}%`, ev.clientX, ev.clientY))
        .on("mouseleave", () => U.hideTip())
        .on("click", ev => drillPt(d, ev));
    });

    // ── ⑧ 入场动画（IO 一次性；reduced-motion 直接完成帧）──
    if (!REDUCE) {
      bandG.selectAll("rect.band").attr("opacity", 0);
      bandG.selectAll("text").attr("opacity", 0);
      axG.attr("opacity", 0); gapG.attr("opacity", 0); noteG.attr("opacity", 0);
      pan.attr("opacity", 0); areaPath.attr("opacity", 0);
      const lp = linePath.node(), L = lp.getTotalLength();
      linePath.attr("stroke-dasharray", `${L} ${L}`).attr("stroke-dashoffset", L);
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        io.disconnect();
        bandG.selectAll("rect.band").transition().delay((d, i) => i * 60).duration(400).attr("opacity", 1);
        bandG.selectAll("text").transition().delay((d, i) => 200 + i * 50).duration(400).attr("opacity", 1);
        axG.transition().delay(150).duration(500).attr("opacity", 1);
        areaPath.transition().delay(500).duration(700).attr("opacity", 1);
        linePath.transition().delay(400).duration(1300).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0);
        gapG.transition().delay(700).duration(500).attr("opacity", 1);
        noteG.transition().delay(1300).duration(500).attr("opacity", 1);
        pan.transition().delay(900).duration(500).attr("opacity", 1);
        U.countUp(bigEl.node(), { from: trough.gm, to: cur.gm, dur: 1200, fmt: v => v.toFixed(1) + "%" });
      }), { threshold: 0.15 });
      io.observe(svg.node());
    }
  }
})();

/* fig-causal-horizon · §7 签名图（CHARTS.md P15 · 因果地平线）
   规格：SECTION_PLAN.md §⑧；数据：window.RPT.signals / txn_quarterly / wsts_annual；来源：window.SRC。
   集成说明（2026-07-21 Integrator 核对）：price 族三点轨迹未读 RPT.price_contract，而是将其区间中点
   （+90~95→92.5 / +58~63→60.5 / +13~18→15.5）核对后内嵌，数值已与数据层逐一核对一致；节点/环上的
   58.0%、211.5 天、+93.9% 等数值亦与 RPT 对应键一致（见 BUILD_LOG 集成节）。
   构图：x = 相对结局的领先时间（左 = 领先 6–8 季，右 = 同步）；y = 七层因果带（price/margin/inventory/revenue/capacity/channel/policy）。
   每信号 = 节点（当前值）+ 迷你轨迹（真实序列尾部；price 族取 price_contract 区间中点；margin/inventory 取 txn_quarterly 尾部 9 季；
   revenue 取 wsts_annual 年度 YoY，2026* yoy=null 画缺口，末点切换为月度 3mma 口径并注明）。
   capacity/channel/policy 无公开连续序列 → 只画节点 + 阈值环，轨迹位留空白 + 红缺口标记（不编造）。
   环闭合度 = 距证伪阈值相对位置：有数值序列者按 (current−threshold)/(峰值−threshold) 推算，无序列者为定性判断（图注声明）。
   拖尾 = 近期方向（上 = 改善蓝，下 = 恶化/下降红，横 = 中性）。status:partial（库存、政策）= 红缺口标记。
   冲突对：存储价涨（price）vs 消费需求破坏（channel）跨层括号连接。 */
(() => {
  const host = document.getElementById("fig-causal-horizon");
  if (!host || !window.U || !window.RPT) return;

  try {
    const body = U.frame(host, {
      title: '因果地平线：七条监测信号的阈值距离、方向与预期滞后',
      sub:   'x = 相对结局的领先时间 · 节点带 12–24 个月迷你轨迹 · partial = 红缺口标记 · 冲突信号跨层括号连接',
      src:   "TrendForce（K10/K11）· TI Q1'26（K5）· SIA（K3）· SK hynix（K8）· BIS（K12）",
    });

    const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const NARROW = matchMedia("(max-width: 980px)").matches;

    // ── 数据装配（一律从 RPT 读；null 保持 null） ─────────────────────
    const SIG = RPT.signals || [];
    const byFam = {};
    SIG.forEach(s => { byFam[s.signal_family] = s; });

    const txq = RPT.txn_quarterly || [];
    const gmTail = txq.filter(d => d.gm != null).slice(-9);            // 2024Q1–2026Q1
    const invTail = txq.filter(d => d.inv_days != null).slice(-9);
    const wstsYoY = (RPT.wsts_annual || []).filter(d => d.yoy != null).slice(-5); // 2021–2025 年度 YoY
    // price 三点真实轨迹：区间中点（+90~95 → 92.5，+58~63 → 60.5，+13~18 → 15.5）
    const priceTrail = [
      { p: "2026Q1", v: 92.5, txt: "+90~95%（实际）", k: "K11", date: "2026-04-01" },
      { p: "2026Q2", v: 60.5, txt: "+58~63%（当季预测）", k: "K11", date: "2026-03-31" },
      { p: "2026Q3E", v: 15.5, txt: "+13~18%（预测收窄）", k: "K10", date: "2026-07-03" },
    ];

    // 行配置：family / 中英文层名 / 领先季数（x 编码）/ 节点值标签 / 阈值短签 / 环闭合度 / 拖尾方向 / Kn
    // ring：price/margin/inventory/revenue 由数值推算；capacity/channel/policy 为定性（代码内标注 *qual）
    const ROWS = [
      { fam: "price",     en: "PRICE",     zh: "价格", leadQ: 1.0, val: "+13~18%", thr: "证伪 QoQ<0", ring: 1 - 15.5 / 92.5, dir: "down",
        k: "K10/K11", trail: priceTrail, dom: [0, 100], unit: "%" },
      { fam: "margin",    en: "MARGIN",    zh: "毛利", leadQ: 0,   val: "58.0%",   thr: "证伪 <55%",  ring: 1 - (58.01 - 55) / (70.2 - 55), dir: "up",
        k: "K5 · K7", trail: gmTail.map(d => ({ p: d.q, v: d.gm, txt: d.gm.toFixed(1) + "%", k: "K7", date: "2026-07-21" })),
        dom: [53, 61], unit: "%", thrLine: 55 },
      { fam: "inventory", en: "INVENTORY", zh: "库存", leadQ: 0,   val: "211.5 天*", thr: "阈值 <200 天", ring: 1 - (211.5 - 200) / (244 - 200), dir: "up",
        k: "K7 · K5", trail: invTail.map(d => ({ p: d.q, v: d.inv_days, txt: d.inv_days.toFixed(1) + " 天", k: "K7", date: "2026-07-21" })),
        dom: [200, 250], unit: "天", thrLine: 200, partial: true },
      { fam: "revenue",   en: "REVENUE",   zh: "营收", leadQ: 0,   val: "+93.9%",  thr: "预警 <20%",  ring: 1 - (93.9 - 20) / (93.9 - (-8.2)), dir: "up",
        k: "K3 · K2", trail: wstsYoY.map(d => ({ p: d.year, v: d.yoy, txt: (d.yoy > 0 ? "+" : "") + d.yoy.toFixed(1) + "%（年度）", k: "K2", date: "2026-05-31" })),
        dom: [-12, 40], unit: "%" },
      { fam: "capacity",  en: "CAPACITY",  zh: "产能", leadQ: 7.0, val: ">₩30.2T", thr: "'27 产能>需求", ring: 0.45 /* *qual */, dir: "flat",
        k: "K8/K9", trail: null },
      { fam: "channel",   en: "CHANNEL",   zh: "渠道", leadQ: 1.5, val: "-13.6%/-17%", thr: "蔓延至企业级", ring: 0.55 /* *qual */, dir: "down",
        k: "K10", trail: null },
      { fam: "policy",    en: "POLICY",    zh: "政策", leadQ: 1.5, val: "H200 逐案", thr: "重回推定拒绝", ring: 0.50 /* *qual */, dir: "flat",
        k: "K12", trail: null, partial: true },
    ];

    const srcOf = k => { const s = (window.SRC || []).find(x => x.k === k); return s ? `${k}，${s.date}` : k; };

    // 节点下钻：完整历史 + 阈值依据 + 滞后估计 + 来源（asof + Kn）
    function drillSignal(r, s, x, y) {
      U.showDrill({
        title: s.label,
        value: r.val,
        sub: `当前：${s.current_value}。阈值依据：${s.threshold}。预期滞后：${s.expected_lag}。证伪条件：${s.falsifier}。` +
          (r.trail ? `轨迹 = ${r.en} 族真实序列尾部 ${r.trail.length} 点（区间口径取中点）。` : "无公开连续序列——轨迹位留空白，不编造。") +
          (s.status === "partial" ? " status = partial（证据部分到位）。" : ""),
        source: `${s.source}（${r.k}，asof ${s.asof}）`,
        x, y,
      });
    }

    // ── <980px 降级：纵向列表卡（每信号一行卡 + sparkline） ───────────
    if (NARROW) {
      const wrap = document.createElement("div");
      wrap.style.cssText = "display:flex;flex-direction:column;gap:10px;";
      ROWS.forEach(r => {
        const s = byFam[r.fam]; if (!s) return;
        const card = document.createElement("div");
        card.setAttribute("data-drill-keep", "");
        card.style.cssText = "border:1px solid #dbe2ea;border-left:3px solid " + (r.dir === "down" ? U.PAL.neg : U.PAL.red) +
          ";padding:10px 12px;cursor:pointer;background:#fff;";
        const spark = r.trail
          ? `<svg width="110" height="22" viewBox="0 0 110 22" style="display:block;margin-top:6px"><path d="` +
            r.trail.map((d, i) => {
              const x = 4 + i * (102 / Math.max(1, r.trail.length - 1));
              const y = 19 - ((d.v - r.dom[0]) / (r.dom[1] - r.dom[0])) * 16;
              return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
            }).join(" ") + `" fill="none" stroke="${U.PAL.red}" stroke-width="1.5"/></svg>`
          : `<div style="font-family:Menlo,Consolas,monospace;font-size:9px;color:${U.PAL.neg};margin-top:6px">无连续公开序列 [缺口]</div>`;
        card.innerHTML =
          `<div style="font-family:Menlo,Consolas,monospace;font-size:9px;letter-spacing:.14em;color:#8595a6">${r.en} · ${s.expected_lag}</div>` +
          `<div style="font-family:'et-book',Palatino,'Songti SC','Noto Serif CJK SC',serif;font-weight:700;font-size:14px;color:#051c2c;margin-top:2px">${s.label}</div>` +
          `<div style="font-family:Menlo,Consolas,monospace;font-size:15px;font-weight:700;color:${U.PAL.red};margin-top:3px">${r.val}</div>` +
          `<div style="font-size:11px;color:#42566a;margin-top:3px">阈值：${s.threshold}${s.status === "partial" ? ` · <span style="color:${U.PAL.neg}">partial 缺口</span>` : ""}</div>` + spark;
        card.addEventListener("click", ev => drillSignal(r, s, ev.clientX, ev.clientY));
        wrap.appendChild(card);
      });
      body.appendChild(wrap);
      return;
    }

    // ── 主图：固定 viewBox 880×560 ────────────────────────────────────
    const W = 880, H = 560;
    const xL = 170, xR = 790;                       // 领先 8 季 → xL；同步 → xR
    const rowY0 = 78, rowH = 62;
    const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
    const MONO = 'Menlo, Consolas, monospace';
    const xLead = q => xL + (1 - U.clamp(q, 0, 8) / 8) * (xR - xL);
    const rowCy = i => rowY0 + i * rowH + rowH / 2;

    const svg = d3.select(body).append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .style("width", "100%").style("height", "auto").style("display", "block");

    const defs = svg.append("defs");
    const hatch = defs.append("pattern").attr("id", "ch-gap-hatch")
      .attr("width", 6).attr("height", 6).attr("patternUnits", "userSpaceOnUse")
      .attr("patternTransform", "rotate(45)");
    hatch.append("rect").attr("width", 6).attr("height", 6).attr("fill", "rgba(194,47,78,.10)");
    hatch.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 6)
      .attr("stroke", U.PAL.neg).attr("stroke-width", 1.4);

    const P = U.PAL;
    const txt = (g, x, y, s, o = {}) => g.append("text")
      .attr("x", x).attr("y", y).text(s)
      .attr("font-family", o.mono ? MONO : SERIF)
      .attr("font-size", o.size || 10).attr("font-weight", o.bold ? 700 : 400)
      .attr("fill", o.fill || P.ink).attr("text-anchor", o.anchor || "start")
      .attr("letter-spacing", o.ls || null)
      .style("paint-order", "stroke").style("stroke", "#fff").style("stroke-width", (o.halo || 4) + "px");

    // 图例行（右上）
    const lg = svg.append("g");
    txt(lg, W - 12, 20, "环 = 距证伪阈值 · 拖尾 = 近期方向（上改善 / 下恶化）· 红 = 缺口或下降", { mono: true, size: 8.5, fill: P.inkLo, anchor: "end", ls: ".06em" });

    // x 轴：相对结局的领先时间
    const ax = svg.append("g");
    ax.append("line").attr("x1", xL).attr("y1", 56).attr("x2", xR + 26).attr("y2", 56)
      .attr("stroke", P.ink).attr("stroke-width", 1);
    ax.append("path").attr("d", `M${xR + 26},56 l-7,-3.5 v7 z`).attr("fill", P.ink);
    [[7, "领先 6–8 季"], [1.5, "领先 1–2 季"], [0, "同步"]].forEach(([q, lab]) => {
      const x = xLead(q);
      ax.append("line").attr("x1", x).attr("y1", 52).attr("x2", x).attr("y2", 60).attr("stroke", P.ink).attr("stroke-width", 1);
      txt(ax, x, 46, lab, { mono: true, size: 9, fill: P.inkMd, anchor: "middle", ls: ".08em" });
    });
    txt(ax, (xL + xR) / 2, 70, "相对结局的领先时间（季） · 越靠左预警越早", { mono: true, size: 8.5, fill: P.inkLo, anchor: "middle", ls: ".1em" });

    // 行带 + 层名
    const bands = svg.append("g");
    ROWS.forEach((r, i) => {
      if (i % 2 === 0) bands.append("rect").attr("x", 8).attr("y", rowY0 + i * rowH)
        .attr("width", W - 16).attr("height", rowH).attr("fill", "#f7f9fc");
      bands.append("line").attr("x1", 8).attr("y1", rowY0 + i * rowH).attr("x2", W - 8).attr("y2", rowY0 + i * rowH)
        .attr("stroke", P.lineLo).attr("stroke-width", 1);
      txt(bands, 16, rowCy(i) - 8, r.en, { mono: true, size: 8.5, fill: P.inkLo, ls: ".18em" });
      txt(bands, 16, rowCy(i) + 8, r.zh, { size: 13.5, bold: true, fill: P.ink });
      const lag = (byFam[r.fam] || {}).expected_lag || "";
      const lagLines = lag.length > 14 ? [lag.slice(0, 14), lag.slice(14)] : [lag];
      lagLines.forEach((ln, j) => txt(bands, 16, rowCy(i) + 22 + j * 10, ln, { mono: true, size: 8, fill: P.inkLo }));
    });
    bands.append("line").attr("x1", 8).attr("y1", rowY0 + 7 * rowH).attr("x2", W - 8).attr("y2", rowY0 + 7 * rowH)
      .attr("stroke", P.line).attr("stroke-width", 1);

    // 同步线（当前裁决锚）
    svg.append("line").attr("x1", xR).attr("y1", rowY0 - 4).attr("x2", xR).attr("y2", rowY0 + 7 * rowH)
      .attr("stroke", P.inkLo).attr("stroke-width", 1).attr("stroke-dasharray", "2,4");

    // ── 行内容（轨迹 → 缺口 → 节点 → 标签最后） ───────────────────────
    const rowG = svg.append("g");
    const nodeInfo = {}; // fam → {x, y} 供冲突括号用
    ROWS.forEach((r, i) => {
      const s = byFam[r.fam]; if (!s) return;
      const cy = rowCy(i), nx = xLead(r.leadQ);
      const g = rowG.append("g").attr("class", "ch-row").style("opacity", REDUCE ? 1 : 0);
      nodeInfo[r.fam] = { x: nx, y: cy };

      // 迷你轨迹（真实序列；点可点击下钻）
      if (r.trail) {
        // revenue 族右侧要留缺口+口径切换虚线的空间，轨迹更短
        const sw = Math.min(r.fam === "revenue" ? 64 : 118, 14 * (r.trail.length - 1) + 20);
        const sx1 = r.fam === "revenue" ? nx - 44 : nx - 18, sx0 = sx1 - sw;
        const px = j => sx0 + j * (sw / Math.max(1, r.trail.length - 1));
        const py = v => cy + 17 - ((v - r.dom[0]) / (r.dom[1] - r.dom[0])) * 34;
        if (r.thrLine != null) {
          g.append("line").attr("x1", sx0).attr("y1", py(r.thrLine)).attr("x2", sx1).attr("y2", py(r.thrLine))
            .attr("stroke", P.neg).attr("stroke-width", .8).attr("stroke-dasharray", "3,3").attr("opacity", .7);
        }
        g.append("path").attr("d", r.trail.map((d, j) => `${j ? "L" : "M"}${px(j).toFixed(1)},${py(d.v).toFixed(1)}`).join(" "))
          .attr("fill", "none").attr("stroke", P.red).attr("stroke-width", 1.6).attr("stroke-linejoin", "round");
        r.trail.forEach((d, j) => {
          const c = g.append("circle").attr("cx", px(j)).attr("cy", py(d.v)).attr("r", 2.4)
            .attr("fill", "#fff").attr("stroke", P.red).attr("stroke-width", 1.2)
            .attr("data-drill-keep", "").style("cursor", "pointer");
          c.on("mousemove", ev => U.showTip(`${s.label} · ${d.p}<br><b>${d.txt}</b>`, ev.clientX, ev.clientY))
            .on("mouseleave", () => U.hideTip())
            .on("click", ev => U.showDrill({
              title: `${s.label} · ${d.p}`, value: d.txt,
              sub: `迷你轨迹点（${r.en} 族尾部序列）。当前口径：${s.current_value}；阈值依据：${s.threshold}；预期滞后：${s.expected_lag}。`,
              source: srcOf(d.k), x: ev.clientX, y: ev.clientY,
            }));
        });
        // revenue 族：2026* 年度 YoY = null → 画缺口，再虚线切换至月度口径末点
        if (r.fam === "revenue") {
          const gx = sx1 + 6;
          g.append("rect").attr("x", gx).attr("y", cy - 9).attr("width", 12).attr("height", 18)
            .attr("fill", "url(#ch-gap-hatch)").attr("stroke", P.neg).attr("stroke-width", .8)
            .attr("data-drill-keep", "").style("cursor", "pointer")
            .on("click", ev => U.showDrill({
              title: "WSTS 2026* 年度 YoY", value: "[TBD]",
              sub: "2026* 为 1–5 月部分年度（544.2 vs 282.1，+92.9%），年度 YoY 口径不存在，绝不与全年同比混列——画缺口本身，不插值。",
              source: srcOf("K2"), x: ev.clientX, y: ev.clientY,
            }));
          g.append("line").attr("x1", gx + 12).attr("y1", cy).attr("x2", nx - 9).attr("y2", cy)
            .attr("stroke", P.inkLo).attr("stroke-width", 1).attr("stroke-dasharray", "2,3");
          txt(g, (gx + 12 + nx - 9) / 2, cy - 14, "月度 3mma", { mono: true, size: 7.5, fill: P.inkLo, anchor: "middle", halo: 3 });
        }
      } else {
        // 无连续序列：轨迹位留空白 + 红缺口标记（capacity/channel/policy）
        const gx = nx - 78;
        g.append("rect").attr("x", gx).attr("y", cy - 9).attr("width", 58).attr("height", 18)
          .attr("fill", "url(#ch-gap-hatch)").attr("stroke", P.neg).attr("stroke-width", .8).attr("stroke-dasharray", "3,2");
        txt(g, gx + 29, cy + 3.5, "无序列 ?", { mono: true, size: 8, fill: P.neg, anchor: "middle", halo: 3 });
      }

      // 拖尾（近期方向：上 = 改善，下 = 恶化/下降，横 = 中性）
      const dirC = r.dir === "down" ? P.neg : r.dir === "up" ? P.red : P.inkMd;
      if (r.dir === "flat") {
        g.append("line").attr("x1", nx - 8).attr("y1", cy - 15).attr("x2", nx + 8).attr("y2", cy - 15)
          .attr("stroke", dirC).attr("stroke-width", 1.6).attr("stroke-dasharray", "3,2");
      } else {
        const up = r.dir === "up";
        g.append("path").attr("d", up ? `M${nx - 7},${cy - 11} L${nx + 7},${cy - 21}` : `M${nx - 7},${cy - 21} L${nx + 7},${cy - 11}`)
          .attr("stroke", dirC).attr("stroke-width", 1.8).attr("fill", "none");
        g.append("path").attr("d", up ? `M${nx + 7},${cy - 21} l-6,.5 l3.5,-4.5 z` : `M${nx + 7},${cy - 11} l-6,-.5 l3.5,4.5 z`)
          .attr("fill", dirC);
      }

      // 阈值环（闭合度 = 距证伪阈值相对位置；dasharray 圆环，-90° 起笔）
      g.append("circle").attr("cx", nx).attr("cy", cy).attr("r", 12)
        .attr("fill", "none").attr("stroke", P.line).attr("stroke-width", 2.4);
      g.append("circle").attr("cx", nx).attr("cy", cy).attr("r", 12)
        .attr("fill", "none").attr("stroke", P.red).attr("stroke-width", 2.4).attr("stroke-linecap", "round")
        .attr("pathLength", 100).attr("stroke-dasharray", `${(U.clamp(r.ring, 0, 1) * 100).toFixed(1)} 100`)
        .attr("transform", `rotate(-90 ${nx} ${cy})`);

      // 节点（当前值）+ partial 红缺口角标
      const node = g.append("circle").attr("cx", nx).attr("cy", cy).attr("r", 6.5)
        .attr("fill", P.red).attr("stroke", "#fff").attr("stroke-width", 2)
        .attr("data-drill-keep", "").style("cursor", "pointer");
      node.on("mousemove", ev => U.showTip(`${s.label}<br><b>${r.val}</b> · ${s.expected_lag}`, ev.clientX, ev.clientY))
        .on("mouseleave", () => U.hideTip())
        .on("click", ev => drillSignal(r, s, ev.clientX, ev.clientY));
      if (r.partial) {
        const pm = g.append("g").attr("data-drill-keep", "").style("cursor", "pointer");
        pm.append("rect").attr("x", nx + 8).attr("y", cy - 18).attr("width", 13).attr("height", 13)
          .attr("fill", "url(#ch-gap-hatch)").attr("stroke", P.neg).attr("stroke-width", 1);
        pm.append("text").attr("x", nx + 14.5).attr("y", cy - 8.5).text("?")
          .attr("font-family", MONO).attr("font-size", 8.5).attr("font-weight", 700)
          .attr("fill", P.neg).attr("text-anchor", "middle");
        pm.on("click", ev => U.showDrill({
          title: `${s.label} · status = partial`, value: "缺口 [TBD]",
          sub: `证据只部分到位：${s.current_value}。证伪条件：${s.falsifier}。缺口按缺口画，不补全。`,
          source: `${s.source}（${r.k}，asof ${s.asof}）`, x: ev.clientX, y: ev.clientY,
        }));
      }

      // 标签层（最后画：当前值 + 阈值短签；全部纸色描边）
      const lx = U.clamp(nx, 70, W - 78);
      const valT = txt(g, lx, cy - 26, r.val, { mono: true, size: 11.5, bold: true, fill: r.dir === "down" ? P.ink : P.red, anchor: "middle" });
      valT.attr("data-drill-keep", "").style("cursor", "pointer")
        .on("click", ev => drillSignal(r, s, ev.clientX, ev.clientY));
      txt(g, lx, cy + 30, "阈值 " + r.thr, { mono: true, size: 8, fill: P.inkLo, anchor: "middle" });
    });

    // 冲突括号：存储价涨（price）vs 消费需求破坏（channel）
    // 顶钩走 price 轨迹下方（轨迹最低点 cy+11.7，钩在 cy+18），避免穿越 sparkline
    const pN = nodeInfo.price, cN = nodeInfo.channel;
    if (pN && cN) {
      const bx = Math.min(pN.x, cN.x) - 96;
      const bg = svg.append("g").attr("data-drill-keep", "").style("cursor", "pointer");
      bg.append("path").attr("d",
        `M${pN.x - 2},${pN.y + 18} H${bx} V${cN.y} H${cN.x - 86}`)
        .attr("fill", "none").attr("stroke", P.ink).attr("stroke-width", 1.2).attr("stroke-dasharray", "5,3");
      txt(bg, bx - 8, (pN.y + cN.y) / 2 - 4, "冲突", { size: 12, bold: true, fill: P.ink, anchor: "end" });
      txt(bg, bx - 8, (pN.y + cN.y) / 2 + 10, "价格上行 vs 需求破坏", { mono: true, size: 8, fill: P.inkMd, anchor: "end" });
      bg.on("click", ev => U.showDrill({
        title: "冲突信号对：存储价涨 vs 消费需求破坏",
        value: "同向证据分裂",
        sub: `价格族：${byFam.price.current_value}；渠道族：${byFam.channel.current_value}。合约价仍为正但持续减速，消费需求破坏若向企业级/服务器蔓延即顶部信号——两信号跨层互相牵制，是 confidence = conflicted 的直接来源。`,
        source: `TrendForce（K10，2026-07-03）· TrendForce/Goldman 预览转述（asof 2026-07-06）`,
        x: ev.clientX, y: ev.clientY,
      }));
    }

    // 图注（缺口与环的口径声明）
    txt(svg, 12, H - 24, "注：环闭合度 = 距证伪阈值相对位置——有序列者按数值推算（如 GM (58.0−55)/(70.2−55)），无序列者（产能/渠道/政策）为定性判断；", { mono: true, size: 8, fill: P.inkLo });
    txt(svg, 12, H - 11, "null 一律画缺口不插值（2026* 年度 YoY、Q1'26 公司口径库存）；价格族轨迹为 TrendForce 区间中点（+90~95 / +58~63 / +13~18）。", { mono: true, size: 8, fill: P.inkLo });

    // 入场动画：行错峰淡入上移
    if (!REDUCE) {
      const rows = rowG.selectAll("g.ch-row").nodes();
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        io.disconnect();
        rows.forEach((el, i) => {
          el.style.transition = "opacity .5s ease, transform .5s ease";
          el.style.transform = "translateY(8px)";
          setTimeout(() => { el.style.opacity = 1; el.style.transform = "translateY(0)"; }, i * 70);
        });
      }), { threshold: 0.15 });
      io.observe(host);
    }
  } catch (err) {
    // 模块级兜底：host 内渲染错误提示，不抛全局错、不影响其他模块
    const box = document.createElement("div");
    box.className = "fig-pending";
    box.textContent = "FIG-CAUSAL-HORIZON · 渲染失败：" + (err && err.message ? err.message : err);
    host.appendChild(box);
  }
})();

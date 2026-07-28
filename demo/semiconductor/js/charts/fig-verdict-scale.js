/* fig-verdict-scale · §7 裁决尺（CHARTS.md P18 verdict scale）
   三重结构编码：证据 sidedness（左右盘拓扑）+ 横梁倾斜（权重，定性）+ 盘外虚线砝码（缺席的上调触发器）。
   数据：window.RPT.decision_frame（same/different case、falsifiers、confidence）· window.SRC（Kn 日期）。
   SPEC: SECTION_PLAN.md ⑦ · 缺口纪律：本图无数值缺口；falsifier 文本截断仅进下钻，不编造。 */
(() => {
  const host = document.getElementById("fig-verdict-scale");
  if (!host) return;
  try {
    if (!window.U || !window.RPT || !window.d3) throw new Error("U/RPT/d3 未就绪");
    const DF = RPT.decision_frame;
    if (!DF || !Array.isArray(DF.falsifiers) || DF.falsifiers.length < 3)
      throw new Error("decision_frame 数据缺失");

    const PAL = U.PAL;
    const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
    const MONO = 'Menlo, Consolas, monospace';

    // ── 三件套（沿用定稿文案）──
    const body = U.frame(host, {
      title: '裁决尺：same case（re_expansion）vs different case（early_recovery，tentative）',
      sub:   '证据砝码定性倾斜，非评分 · 盘外虚线砝码 = 未满足的上调触发器 · 底部红纹封条 = 三条共同证伪线',
      src:   'decision_frame（confidence = conflicted，2026-07-21）· 证伪条件见封条下钻',
    });

    // ── 来源解析（Kn → 带日期引用）──
    const srcByK = {};
    (window.SRC || []).forEach(s => { srcByK[s.k] = s; });
    const kRef = k => {
      const s = srcByK[k];
      if (!s) return k;
      let t = s.title || "";
      if (t.length > 34) t = t.slice(0, 33) + "…";
      return `${k} · ${t}${s.date ? "（" + s.date + "）" : ""}`;
    };
    const kRefs = ks => ks.map(kRef).join(" · ");

    // ── 证据砝码（单行短语为 spec 定稿；下钻 sub 给口径与语境，source 带 Kn+日期）──
    const LEFT = [ // bottom → top，same_case（re_expansion，存储轨）
      { t: "合约价 forcing", d: "同为第一推动变量", val: "+90~95%",
        sub: "Q1'26 DRAM 合约价环比 +90~95%（实际值）；与 2016–18 相同，存储合约价同为本轮 forcing variable（2017Q1 淡季 +30~40% 已是当时纪录）。",
        k: ["K11", "K25"] },
      { t: "三寡头纪律链条一致", d: "减产 → LTA → capex", val: "3 家",
        sub: "Samsung / SK hynix / Micron 的「减产 → LTA 锁货 → capex 重启」纪律链条与 2016–18 一致（原厂明确限制产能扩张），同样放大上行斜率。",
        k: ["K25", "K8", "K9"] },
      { t: "WSTS 上修轨迹同向", d: "$760.7B → $1,510B", val: "×2.0",
        sub: "WSTS 对 2026 的预测自 2025-06 春测 $760.7B 连续修正至 2026-06 春测 $1,510B，方向与 2016–18 的持续上修一致。",
        k: ["K1", "K4"] },
      { t: "存储轨四族共振", d: "价·利·存·收 全确认", val: "4/4 族",
        sub: "存储/HBM 轨 price / margin / inventory / revenue 四族信号共振，阶段判定 re_expansion（SK hynix Q1'26 营业利润率 72% 纪录）。",
        k: ["K8", "K3"] },
    ];
    const RIGHT = [ // bottom → top，different_case（early_recovery tentative，模拟轨）
      { t: "双轨分化", d: "存储 +约250% vs 模拟 +10%", val: "+250%/+10%",
        sub: "WSTS 2026 春测：存储 +约 250% vs 模拟 +10%。2016–18 是全行业同步触底、同步复苏（2017 非存储亦双位数增长）；本轮为 AI/HBM 紧缺与模拟/车用/消费疲软并存的双轨结构。",
        k: ["K1"] },
      { t: "单季 +90~95% 无先例", d: "合约价涨幅量级", val: "+90~95%",
        sub: "单季合约价 +90~95% 量级无历史先例；2017Q1 淡季 +30~40% 已是当时纪录（Q1 转述有两版本，采用 Tom's 口径并存疑）。",
        k: ["K11", "K25"] },
      { t: "政策方向相反", d: "限制卖家 vs 打掉买家", val: "2 次 BIS",
        sub: "2018–19 政策针对卖家（晋华）；2022-10 与 2026-01 BIS 规则直接打掉买家需求——出口管制 regime 的传导方向与上轮相反。",
        k: ["K16", "K12"] },
      { t: "TXN 轨仅两族", d: "tentative · 仅两族", val: "2/4 族",
        sub: "TXN 锚定轨仅营收 + GM 两族共振：营收 4 连升（+10→+16→+14→+19% YoY）、GM 58.0% 企稳，但库存 211.5 天仍高、政策 partial——different_case 为 tentative。",
        k: ["K5", "K7"] },
    ];
    const DASHED = [ // 盘外虚线砝码：未满足的上调触发器
      { side: "L", t: "Q3'26 合约价落地 ≥ +13~18% 下限", effect: "落盘 → same_case 再确认",
        sub: "TrendForce Q3'26 调查预测 DRAM 合约价 +13~18%（涨幅收窄）；实际落地若守住下限，same_case（存储轨 re_expansion）再获确认。",
        k: ["K10"] },
      { side: "R", t: "TXN 库存天数回落至 ~200 天以下", effect: "落盘 → different_case 升级确认",
        sub: "TXN 库存 2024Q4 244 天（20 年最高）→ 2026Q1 211.5 天回落中；降至 ~200 天以下，different_case 的 early_recovery 由 tentative 升级确认。",
        k: ["K7"] },
      { side: "R", t: "工业营收收复 2022 峰值", effect: "落盘 → different_case 升级确认",
        sub: "TXN 营收 4 连升（+10→+16→+14→+19% YoY）但仍未收复 2022 峰值；收复则模拟/工业轨共振补齐，双轨裂口收敛。",
        k: ["K5", "K7"] },
    ];

    // ── 几何（固定 viewBox，绝不用 clientWidth）──
    const W = 880, H = 706;
    const FX = 440, FY = 258;                 // 支点
    const HANG = 292;                          // 悬挂点到支点距离
    const THETA = 2.4 * Math.PI / 180;         // 微倾右（conflicted → 近水平）
    const CHAIN = 190, PAN_HALF = 84, PAN_D = 20;
    const WG_H = 36, WG_W = [148, 138, 128, 118]; // bottom → top（最宽半宽 74 < 链条在砝码层 x≈75.3，链条不穿砝码）

    const svg = d3.select(body).append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .style("width", "100%").style("height", "auto").style("display", "block")
      .attr("role", "img")
      .attr("aria-label", "裁决尺：same case 与 different case 证据天平，confidence = conflicted");

    // SVG 文字压线：paint-order + 白纸光晕 ≥4px
    const txt = (parent, x, y, str, o = {}) => {
      const t = parent.append("text")
        .attr("x", x).attr("y", y)
        .attr("font-family", o.mono ? MONO : SERIF)
        .attr("font-size", o.fs || 10.5)
        .attr("font-weight", o.bold ? 700 : 400)
        .attr("fill", o.fill || PAL.ink)
        .attr("text-anchor", o.anchor || "middle");
      if (o.ls) t.attr("letter-spacing", o.ls);
      if (o.halo !== false) t.attr("paint-order", "stroke").attr("stroke", "#fff")
        .attr("stroke-width", 4).attr("stroke-linejoin", "round");
      t.text(str);
      return t;
    };
    // mono 宽度估算（CJK ≈ fs，ASCII ≈ fs*0.62）
    const estW = (s, fs) => { let w = 0; for (const c of s) w += (c.charCodeAt(0) > 255 ? fs : fs * 0.62); return w; };
    const trunc = (s, fs, maxW) => {
      if (estW(s, fs) <= maxW) return s;
      let out = s;
      while (out.length > 4 && estW(out + " …", fs) > maxW) out = out.slice(0, -1);
      return out.replace(/[，、（(：:\s]+$/, "") + " …";
    };

    // 红斜纹（证伪封条）
    const defs = svg.append("defs");
    const hatch = defs.append("pattern").attr("id", "vs-hatch")
      .attr("width", 9).attr("height", 9).attr("patternUnits", "userSpaceOnUse")
      .attr("patternTransform", "rotate(45)");
    hatch.append("rect").attr("width", 9).attr("height", 9).attr("fill", "#fff");
    hatch.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 9)
      .attr("stroke", PAL.neg).attr("stroke-width", 2).attr("opacity", 0.5);

    // ── 交互（三件套：click → drill / hover → tooltip / Kn 引用）──
    const clickable = (sel, drillFn, tipHtml) => {
      sel.style("cursor", "pointer").attr("data-drill-keep", "");
      sel.on("click", (e) => { e.stopPropagation(); drillFn(e); });
      if (tipHtml) {
        sel.on("mousemove", (e) => U.showTip(tipHtml, e.clientX, e.clientY));
        sel.on("mouseleave", () => U.hideTip());
      }
    };
    const drillWeight = (side, w) => (e) => {
      const claim = side === "L" ? DF.same_case_claim : DF.different_case_claim;
      U.showDrill({
        title: `${side === "L" ? "SAME-CASE" : "DIFFERENT-CASE"} · 证据砝码`,
        value: w.val,
        sub: `<b>${w.t}</b>（${w.d}）<br>${w.sub}<br><br><b>该案全文</b>：${claim}`,
        source: kRefs(w.k),
        x: e.clientX, y: e.clientY,
      });
    };
    const drillDashed = (w) => (e) => {
      U.showDrill({
        title: "盘外虚线砝码 · 未满足的上调触发器",
        value: w.t,
        sub: `${w.sub}<br><br><b>${w.effect}</b>——全部落盘，读数才升级；当前未满足，故悬于盘外（缺席条件）。`,
        source: kRefs(w.k),
        x: e.clientX, y: e.clientY,
      });
    };

    // ══ 静态结构层 ══
    const gBase = svg.append("g");
    const gDyn  = svg.append("g");   // 横梁 + 悬挂组件（动画驱动）
    const gTop  = svg.append("g");   // 文字/注记最后追加（不被线戳穿）

    // 立柱 + 底座
    gBase.append("rect").attr("x", FX - 7).attr("y", FY).attr("width", 14).attr("height", 338)
      .attr("fill", PAL.ink);
    gBase.append("rect").attr("x", FX - 72).attr("y", 596).attr("width", 144).attr("height", 16)
      .attr("fill", PAL.ink);
    gBase.append("line").attr("x1", FX - 100).attr("y1", 614).attr("x2", FX + 100).attr("y2", 614)
      .attr("stroke", PAL.line).attr("stroke-width", 3);

    // 支点小表盘：三区刻度（同 / 并存 / 不同）+ 指针停在当前裁决区
    const DIAL_R = 52;
    const dialPt = (r, deg) => [FX + r * Math.cos(deg * Math.PI / 180), FY - r * Math.sin(deg * Math.PI / 180)];
    // 数学角 a（0=右，90=上，180=左）→ d3 弧角（0=12 点，顺时针）：d3 = 90 - a
    const dialArc = (m0, m1) => d3.arc().innerRadius(DIAL_R - 7).outerRadius(DIAL_R)
      .startAngle((90 - m0) * Math.PI / 180).endAngle((90 - m1) * Math.PI / 180);
    const gDial = gBase.append("g");
    gDial.append("path")
      .attr("d", dialArc(180, 0))
      .attr("transform", `translate(${FX},${FY})`)
      .attr("fill", PAL.lineLo).attr("stroke", PAL.inkLo).attr("stroke-width", 1);
    // 三区 tint：左=同(蓝) / 中=并存(墨) / 右=不同(墨浅)
    const zone = (a0, a1, fill) => gDial.append("path")
      .attr("d", dialArc(a0, a1))
      .attr("transform", `translate(${FX},${FY})`).attr("fill", fill);
    zone(180, 120, "rgba(34,81,255,.14)");
    zone(120, 60, "rgba(5,28,44,.12)");   // 当前裁决区（conflicted）
    zone(60, 0, "rgba(5,28,44,.045)");
    [150, 120, 90, 60, 30].forEach(a => {
      const [x1, y1] = dialPt(DIAL_R - 9, a), [x2, y2] = dialPt(DIAL_R + 1, a);
      gDial.append("line").attr("x1", x1).attr("y1", y1).attr("x2", x2).attr("y2", y2)
        .attr("stroke", PAL.inkMd).attr("stroke-width", a === 90 ? 1.8 : 1);
    });
    // 指针（初始指向左区，动画偏转进并存区；reduced-motion 直接停 90°）
    const needle = gDial.append("g").attr("transform", `translate(${FX},${FY})`);
    needle.append("path").attr("d", "M0 5 L-3.2 0 L0 -45 L3.2 0 Z").attr("fill", PAL.red);
    const setNeedle = deg => needle.attr("transform", `translate(${FX},${FY}) rotate(${90 - deg})`);
    txt(gTop, ...dialPt(DIAL_R + 16, 150), "同 SAME", { mono: true, fs: 8.5, fill: PAL.inkMd, ls: ".06em" });
    txt(gTop, ...dialPt(DIAL_R + 16, 90), "并存", { mono: true, fs: 8.5, fill: PAL.red, bold: true, ls: ".06em" });
    txt(gTop, ...dialPt(DIAL_R + 16, 30), "不同 DIFF", { mono: true, fs: 8.5, fill: PAL.inkMd, ls: ".06em" });
    clickable(gDial, (e) => U.showDrill({
      title: "支点小表盘 · 当前裁决区",
      value: "conflicted",
      sub: "三区刻度 = same / 并存 / different。指针放大读数但停在「并存」区：same case（存储轨 re_expansion）与 different case（全行业 early_recovery tentative）同时成立，谁也不证伪谁。",
      source: "decision_frame（confidence = conflicted，2026-07-21）",
      x: e.clientX, y: e.clientY,
    }), "指针停在「并存」区：same 与 different 同时成立");

    // 横梁组（绕支点旋转）+ 悬挂组件（整体平移，不随梁转）
    const gBeam = gDyn.append("g").attr("transform", `translate(${FX},${FY})`);
    gBeam.append("rect").attr("x", -330).attr("y", -4).attr("width", 660).attr("height", 8)
      .attr("rx", 2).attr("fill", PAL.ink);
    gBeam.append("circle").attr("cx", -330).attr("cy", 0).attr("r", 6).attr("fill", PAL.ink);
    gBeam.append("circle").attr("cx", 330).attr("cy", 0).attr("r", 6).attr("fill", PAL.ink);
    gBeam.append("circle").attr("cx", 0).attr("cy", 0).attr("r", 7.5)
      .attr("fill", "#fff").attr("stroke", PAL.ink).attr("stroke-width", 2.5);
    [-HANG, HANG].forEach(hx => gBeam.append("circle").attr("cx", hx).attr("cy", 0)
      .attr("r", 4).attr("fill", "#fff").attr("stroke", PAL.ink).attr("stroke-width", 2));

    // ── 单盘悬挂组件：链条 + 盘 + 砝码栈 + 案标签（origin = 挂钩点）──
    const weightNodes = [];   // 动画登记
    function buildPan(side) {
      const isL = side === "L";
      const weights = isL ? LEFT : RIGHT;
      const g = gDyn.append("g");
      // 链条
      g.append("line").attr("x1", 0).attr("y1", 0).attr("x2", -PAN_HALF).attr("y2", CHAIN)
        .attr("stroke", PAL.inkMd).attr("stroke-width", 1.6);
      g.append("line").attr("x1", 0).attr("y1", 0).attr("x2", PAN_HALF).attr("y2", CHAIN)
        .attr("stroke", PAL.inkMd).attr("stroke-width", 1.6);
      // 盘（浅碟）
      g.append("path")
        .attr("d", `M${-PAN_HALF} ${CHAIN} L${PAN_HALF} ${CHAIN} L${PAN_HALF - 14} ${CHAIN + PAN_D} Q0 ${CHAIN + PAN_D + 8} ${-PAN_HALF + 14} ${CHAIN + PAN_D} Z`)
        .attr("fill", "rgba(5,28,44,.07)").attr("stroke", PAL.ink).attr("stroke-width", 2.4);
      // 砝码栈（bottom → top，梯形 + 顶钮，实体填充）
      weights.forEach((w, i) => {
        const wTop = CHAIN - WG_H * (i + 1), wBot = CHAIN - WG_H * i;
        const bw = WG_W[i], tw = bw - 10;
        const gi = g.append("g");
        const fill = isL
          ? ["#dfe6ff", "#ccd6ff", "#b9c7ff", "#a6b8ff"][i]
          : ["#eef1f6", "#e4e9f1", "#d9e0ea", "#cdd6e2"][i];
        const stroke = isL ? PAL.red : PAL.inkMd;
        const fg = isL ? PAL.redHi : PAL.ink;
        gi.append("path")
          .attr("d", `M${-bw / 2} ${wBot} L${bw / 2} ${wBot} L${tw / 2} ${wTop} L${-tw / 2} ${wTop} Z`)
          .attr("fill", fill).attr("stroke", stroke).attr("stroke-width", 1.6);
        gi.append("rect")  // 顶钮
          .attr("x", -13).attr("y", wTop - 6).attr("width", 26).attr("height", 6).attr("rx", 2)
          .attr("fill", fill).attr("stroke", stroke).attr("stroke-width", 1.4);
        txt(gi, 0, wTop + 15, w.t, { mono: true, fs: 9.5, bold: true, fill: fg, halo: false });
        txt(gi, 0, wTop + 28, trunc(w.d, 8.5, bw - 18), { mono: true, fs: 8.5, fill, halo: false })
          .attr("fill", isL ? "#3f5ce0" : PAL.inkMd);
        const hit = gi.append("rect")
          .attr("x", -bw / 2 - 4).attr("y", wTop - 8).attr("width", bw + 8).attr("height", WG_H + 10)
          .attr("fill", "transparent");
        clickable(hit, drillWeight(side, w), `<b>${w.t}</b> · ${w.d}<br>${w.val}（点击看口径与来源）`);
        weightNodes.push({ node: gi, side, idx: i });
      });
      // 案标签（盘下，mono caps + serif 注）
      const labY = CHAIN + PAN_D + 22;
      const caseTxt = isL ? "SAME-CASE · RE_EXPANSION" : "DIFFERENT-CASE · EARLY_RECOVERY";
      const subTxt = isL ? "存储/HBM 轨 · 四族共振确认" : "模拟/工业轨 · tentative";
      const gl = g.append("g");
      txt(gl, 0, labY, caseTxt, { mono: true, fs: 10, bold: true, fill: isL ? PAL.red : PAL.ink, ls: ".12em" });
      txt(gl, 0, labY + 16, subTxt, { fs: 11, fill: PAL.inkMd });
      const bbW = Math.max(estW(caseTxt, 10), estW(subTxt, 11)) + 30;
      const hitL = gl.append("rect").attr("x", -bbW / 2).attr("y", labY - 14)
        .attr("width", bbW).attr("height", 36).attr("fill", "transparent");
      clickable(hitL, (e) => U.showDrill({
        title: isL ? "SAME-CASE · 当前阶段" : "DIFFERENT-CASE · 当前阶段",
        value: isL ? "re_expansion" : "early_recovery（tentative）",
        sub: isL ? DF.same_case_claim : DF.different_case_claim,
        source: "decision_frame.current_stage_by_case（2026-07-21）· " + kRefs(isL ? ["K8", "K3"] : ["K5", "K7"]),
        x: e.clientX, y: e.clientY,
      }), isL ? "same case：机制重演（存储轨）" : "different case：形态不同（模拟轨）");
      return g;
    }
    const asmL = buildPan("L");
    const asmR = buildPan("R");

    // 倾斜驱动：横梁旋转 + 悬挂组件平移到挂钩点（不随梁转）
    function applyTilt(rad) {
      gBeam.attr("transform", `translate(${FX},${FY}) rotate(${rad * 180 / Math.PI})`);
      const c = Math.cos(rad), s = Math.sin(rad);
      asmL.attr("transform", `translate(${FX - HANG * c},${FY - HANG * s})`);
      asmR.attr("transform", `translate(${FX + HANG * c},${FY + HANG * s})`);
    }
    applyTilt(0);

    // ── 读数牌（挂立柱，实底）──
    const gPlaque = gTop.append("g");
    gPlaque.append("rect").attr("x", FX - 120).attr("y", 430).attr("width", 240).attr("height", 88)
      .attr("fill", "#fff").attr("stroke", PAL.ink).attr("stroke-width", 1.6);
    txt(gPlaque, FX, 448, "当前读数 · CURRENT READING", { mono: true, fs: 8.5, fill: PAL.inkLo, ls: ".14em", halo: false });
    txt(gPlaque, FX, 472, "same 与 different 同时成立", { fs: 14.5, bold: true, fill: PAL.ink, halo: false });
    txt(gPlaque, FX, 491, "confidence = conflicted", { mono: true, fs: 9.5, fill: PAL.red, halo: false });
    txt(gPlaque, FX, 508, "横梁倾斜为定性示意 · 非评分", { mono: true, fs: 8.5, fill: PAL.inkLo, halo: false });
    clickable(gPlaque, (e) => U.showDrill({
      title: "立柱读数牌 · 当前裁决",
      value: "conflicted",
      sub: `${DF.core_question}<br><br><b>映射含义</b>：${DF.mapping_implication}`,
      source: "decision_frame（confidence = conflicted，2026-07-21）",
      x: e.clientX, y: e.clientY,
    }), "same 与 different 同时成立 · confidence = conflicted");

    // ── 盘外虚线砝码（未满足的上调触发器）──
    const gDash = svg.append("g").attr("opacity", 1);
    txt(gDash, 60, 40, "虚线砝码 = 未满足的上调触发器 —— 全部落盘，读数才升级", { mono: true, fs: 9.5, fill: PAL.inkLo, anchor: "start", ls: ".04em" });
    const dashPos = [{ x: 170, y: 100, w: 216 }, { x: 618, y: 90, w: 224 }, { x: 636, y: 152, w: 208 }];
    DASHED.forEach((w, i) => {
      const p = dashPos[i];
      const g = gDash.append("g");
      const bw = p.w, tw = bw - 12, yT = p.y - 15, yB = p.y + 15;
      g.append("path")
        .attr("d", `M${p.x - bw / 2} ${yB} L${p.x + bw / 2} ${yB} L${p.x + tw / 2} ${yT} L${p.x - tw / 2} ${yT} Z`)
        .attr("fill", "#fff").attr("stroke", PAL.red).attr("stroke-width", 1.6).attr("stroke-dasharray", "5 4");
      g.append("rect").attr("x", p.x - 12).attr("y", yT - 6).attr("width", 24).attr("height", 6).attr("rx", 2)
        .attr("fill", "#fff").attr("stroke", PAL.red).attr("stroke-width", 1.3).attr("stroke-dasharray", "3 2.5");
      txt(g, p.x, p.y + 4, trunc(w.t, 9, bw - 20), { mono: true, fs: 9, fill: PAL.ink, halo: false });
      // 虚线箭头指向目标盘盘沿（绕行砝码栈外侧，避免穿过实体砝码）
      const routes = {
        L:  { tx: 88,  ty: 446, cx: 30,  cy: 280 },
        R1: { tx: 790, ty: 462, cx: 860, cy: 240 },
        R2: { tx: 812, ty: 466, cx: 875, cy: 335 },
      };
      const r = w.side === "L" ? routes.L : (i === 1 ? routes.R1 : routes.R2);
      const sx = p.x, sy = yB + 2;
      g.append("path")
        .attr("d", `M${sx} ${sy} Q${r.cx} ${r.cy} ${r.tx} ${r.ty}`)
        .attr("fill", "none").attr("stroke", PAL.red).attr("stroke-width", 1.3)
        .attr("stroke-dasharray", "4 4").attr("opacity", 0.75)
        .attr("marker-end", "url(#vs-arrow)");
      clickable(g, drillDashed(w), `<b>${w.t}</b><br>${w.effect}（点击看口径与来源）`);
    });
    const marker = defs.append("marker").attr("id", "vs-arrow")
      .attr("viewBox", "0 0 8 8").attr("refX", 7).attr("refY", 4)
      .attr("markerWidth", 7).attr("markerHeight", 7).attr("orient", "auto");
    marker.append("path").attr("d", "M0 0 L8 4 L0 8 Z").attr("fill", PAL.red);

    // ── 证伪封条（底部红斜纹 + 三条白色 falsifier 条）──
    const gSeal = svg.append("g");
    txt(gSeal, 60, 641, "共同证伪封条 · FALSIFIERS —— 任何一条出现，整杆秤重称", { mono: true, fs: 9.5, bold: true, fill: PAL.neg, anchor: "start", ls: ".04em" });
    gSeal.append("rect").attr("x", 60).attr("y", 650).attr("width", 760).attr("height", 48)
      .attr("fill", "url(#vs-hatch)").attr("stroke", PAL.neg).attr("stroke-width", 1.4);
    const stripW = (760 - 24 - 20) / 3;
    const FAL_K = [["K10"], ["K5", "K7"], ["K8", "K25"]]; // 三条证伪线各自的监测口径来源
    DF.falsifiers.forEach((f, i) => {
      const x = 72 + i * (stripW + 10);
      const g = gSeal.append("g");
      g.append("rect").attr("x", x).attr("y", 657).attr("width", stripW).attr("height", 34)
        .attr("fill", "#fff").attr("stroke", PAL.neg).attr("stroke-width", 1);
      txt(g, x + 8, 672, "✕", { mono: true, fs: 10, bold: true, fill: PAL.neg, anchor: "start", halo: false });
      txt(g, x + 22, 672, trunc(f, 8.5, stripW - 32), { mono: true, fs: 8.5, fill: PAL.ink, anchor: "start", halo: false });
      txt(g, x + 22, 684, "证伪线 " + (i + 1) + " / 3 · 点击看全文", { mono: true, fs: 7.5, fill: PAL.inkLo, anchor: "start", halo: false });
      clickable(g, (e) => U.showDrill({
        title: `共同证伪封条 · 证伪线 ${i + 1} / 3`,
        value: "✕ falsifier",
        sub: f + "<br><br>任何一条出现，当前裁决（same 与 different 并存，conflicted）即整体重称。",
        source: "decision_frame.falsifiers（2026-07-21）· " + kRefs(FAL_K[i] || ["K1"]),
        x: e.clientX, y: e.clientY,
      }), trunc(f, 10, 200));
    });

    // ══ 入场动画：砝码左右交替落盘（弹跳）→ 梁倾 → 指针偏转 ══
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function finalFrame() {
      weightNodes.forEach(w => w.node.attr("opacity", 1).attr("transform", null));
      applyTilt(THETA);
      setNeedle(90);
      gDash.attr("opacity", 1);
      gSeal.attr("opacity", 1);
    }
    function playIntro() {
      // 初始态
      weightNodes.forEach(w => w.node.attr("opacity", 0).attr("transform", "translate(0,-170)"));
      gDash.attr("opacity", 0);
      gSeal.attr("opacity", 0);
      setNeedle(140); // 指针从左区（same）偏入并存区
      // ① 砝码左右交替落盘（错峰 130ms，弹跳）
      const order = [];
      for (let i = 0; i < 4; i++) { order.push({ side: "L", idx: i }, { side: "R", idx: i }); }
      order.forEach((o, k) => {
        const w = weightNodes.find(n => n.side === o.side && n.idx === o.idx);
        w.node.transition().delay(250 + k * 130).duration(560).ease(d3.easeBounceOut)
          .attr("opacity", 1).attr("transform", "translate(0,0)");
      });
      // ② 梁倾（定性微倾右）——命名 transition，避免与 ③ 同根无名互相打断
      const t0 = 250 + 8 * 130 + 160;
      d3.transition("vs-tilt").duration(750).delay(t0).ease(d3.easeCubicInOut)
        .tween("tilt", () => t => applyTilt(THETA * t));
      // ③ 指针偏转进并存区（停在当前裁决区内）
      d3.transition("vs-needle").duration(620).delay(t0 + 620).ease(d3.easeCubicOut)
        .tween("needle", () => t => setNeedle(140 - 50 * t));
      // ④ 虚线砝码与证伪封条入场
      gDash.transition().delay(t0 + 900).duration(500).attr("opacity", 1);
      gSeal.transition().delay(t0 + 1050).duration(500).attr("opacity", 1);
    }
    if (reduced || !("IntersectionObserver" in window)) { finalFrame(); }
    else {
      // 先摆完成帧前的初始态，IO 触发后播放
      weightNodes.forEach(w => w.node.attr("opacity", 0));
      gDash.attr("opacity", 0); gSeal.attr("opacity", 0);
      const io = new IntersectionObserver((ents) => {
        if (ents.some(en => en.isIntersecting)) { io.disconnect(); playIntro(); }
      }, { threshold: 0.2 });
      io.observe(host);
    }
  } catch (err) {
    // 失败不影响其他模块：host 内渲染错误提示
    try {
      host.innerHTML = "";
      const body = (window.U && U.frame(host, {
        title: "裁决尺：same case vs different case",
        sub: "模块渲染失败",
        src: "decision_frame",
      })) || host;
      const d = document.createElement("div");
      d.className = "fig-pending";
      d.textContent = "FIG-VERDICT-SCALE · 渲染失败：" + (err && err.message ? err.message : err);
      body.appendChild(d);
    } catch (_) { /* 兜底失败则静默 */ }
  }
})();

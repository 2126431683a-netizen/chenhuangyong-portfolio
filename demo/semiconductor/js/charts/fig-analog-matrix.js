/* fig-analog-matrix · §5 类比窗口签名图（CHARTS.md P5 · 矩阵热表，DOM 表格）
   数据：RPT.analog_compare（5 历史窗口 + 本轮 × 8 列）· RPT.analogs.selected/rejected · window.SRC（Kn 日期）
   着色纪律（确定性规则，全部由 RPT 文本推导，无硬编码数字）：
     M_now = 本轮机制集 —— 从 analog_compare 本轮行 archetype 文本解析 price_cycle/inventory_cycle，
             并从本轮行全文检出 policy_regime（出口管制）/ capacity_capex（LTA·产能）/ margin+revenue（四族）。
     机制列（forcing variable / 出清方式 / 复苏确认信号）按关键词分类后与 M_now 比对：
       全部命中 → 蓝 tint .13（同机制）；混合或 tentative/仅/分化 → 蓝斜纹（部分同构）；无命中 → 灰 .045（无对应）。
     「与本轮可比点」列 = 同构定义本身 → 蓝 tint；「不可比点」列 = 无对应定义本身 → 灰 tint（列语义着色）。
     本轮行 = 白底 + 上下 1.5px 墨线 + 蓝字（参照行，不着色）。—— 单元格 = 台账原文无对应 → 灰 + 弱化。
   对齐度列：|mechanism ∩ M_now| + forcing 机制（price_cycle）加权，五点蓝点，图例声明为定性判断。
   ★ = 主类比：行内文本含「母本」自动标出（2016–18，same case 母本）。 */
(() => {
  const host = document.getElementById("fig-analog-matrix");
  if (!host) return;
  try {
    if (!window.U || !window.RPT || !RPT.analog_compare) throw new Error("RPT.analog_compare 缺失");
    const cmp = RPT.analog_compare;
    const cols = cmp.columns, rows = cmp.rows;
    const selected = (RPT.analogs && RPT.analogs.selected) || [];
    const rejected = (RPT.analogs && RPT.analogs.rejected) || [];
    const SRC = window.SRC || [];
    const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ── 三件套（沿用 Stage-1 定稿文案）──
    const body = U.frame(host, {
      title: '五窗口 × 机制维度矩阵：可比点与不可比点并列，冲突不抹平',
      sub:   '同构 = 蓝底 · 部分同构 = 蓝斜纹 · 无对应 = 灰底 · 本轮行 = 白底墨线 · 点击格查看“映射到现在”',
      src:   'WSTS 单一口径（K2）· 各窗口当时来源（见表格 Kn 与类比卡）',
    });

    // ── 模块作用域样式（自包含，不改 style.css）──
    const st = document.createElement("style");
    st.id = "am-style";
    st.textContent = `
#fig-analog-matrix .am-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;border-top:1px solid var(--line-lo);}
#fig-analog-matrix table.am{border-collapse:collapse;table-layout:fixed;width:100%;min-width:860px;
  font-family:var(--serif);font-size:12.5px;line-height:1.55;color:var(--ink);}
#fig-analog-matrix table.am col.c-win{width:9%;}#fig-analog-matrix table.am col.c-arch{width:11%;}
#fig-analog-matrix table.am col.c-force{width:11%;}#fig-analog-matrix table.am col.c-yoy{width:12%;}
#fig-analog-matrix table.am col.c-clear{width:12%;}#fig-analog-matrix table.am col.c-conf{width:13%;}
#fig-analog-matrix table.am col.c-like{width:12%;}#fig-analog-matrix table.am col.c-unlike{width:13%;}
#fig-analog-matrix table.am col.c-align{width:7%;}
#fig-analog-matrix table.am th{font-family:var(--mono);font-size:9px;letter-spacing:.08em;text-transform:uppercase;
  color:var(--ink-md);text-align:left;vertical-align:bottom;padding:6px 8px 7px;border-bottom:1.5px solid var(--ink);
  white-space:normal;line-height:1.4;}
#fig-analog-matrix table.am td{padding:8px 8px 9px;border-bottom:1px solid var(--line-lo);vertical-align:top;
  cursor:pointer;overflow-wrap:break-word;transition:box-shadow .12s ease;}
#fig-analog-matrix table.am td:hover{box-shadow:inset 0 0 0 999px rgba(34,81,255,.10);}
#fig-analog-matrix td.am-win{font-family:var(--mono);font-size:10.5px;font-weight:700;color:var(--ink);line-height:1.45;}
#fig-analog-matrix td.am-arch{font-family:var(--mono);font-size:9.5px;color:var(--ink-md);overflow-wrap:anywhere;line-height:1.5;}
#fig-analog-matrix td.am-yoy{font-family:var(--mono);font-size:11px;font-variant-numeric:tabular-nums;color:var(--ink);}
#fig-analog-matrix .am-star{color:var(--red);font-weight:700;}
#fig-analog-matrix .am-neg{color:var(--neg);font-weight:700;}
#fig-analog-matrix .am-dash{color:var(--ink-lo);}
#fig-analog-matrix td.t-same{background:rgba(34,81,255,.13);}
#fig-analog-matrix td.t-part{background:repeating-linear-gradient(45deg,rgba(34,81,255,.16) 0 2px,rgba(34,81,255,.045) 2px 7px);}
#fig-analog-matrix td.t-none{background:rgba(5,28,44,.045);}
#fig-analog-matrix tr.am-now td{background:var(--paper);border-top:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);
  color:var(--red-hi);}
#fig-analog-matrix tr.am-now td.am-win{color:var(--red);}
#fig-analog-matrix td.am-align{font-family:var(--mono);white-space:nowrap;}
#fig-analog-matrix .am-dots{font-size:9px;letter-spacing:1px;}
#fig-analog-matrix .am-dots .on{color:var(--red);}#fig-analog-matrix .am-dots .off{color:#d7dee7;}
#fig-analog-matrix .am-frac{display:block;font-size:9px;color:var(--ink-md);margin-top:2px;font-variant-numeric:tabular-nums;}
#fig-analog-matrix .am-legend{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;
  font-family:var(--mono);font-size:10px;color:var(--ink-md);letter-spacing:.03em;margin:2px 0 12px;}
#fig-analog-matrix .am-legend .sw{display:inline-block;width:13px;height:13px;vertical-align:-2px;margin-right:5px;
  border:1px solid var(--line);}
#fig-analog-matrix .am-legend .sw.same{background:rgba(34,81,255,.13);}
#fig-analog-matrix .am-legend .sw.part{background:repeating-linear-gradient(45deg,rgba(34,81,255,.16) 0 2px,rgba(34,81,255,.045) 2px 7px);}
#fig-analog-matrix .am-legend .sw.none{background:rgba(5,28,44,.045);}
#fig-analog-matrix .am-legend .sw.now{background:#fff;border-top:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);}
#fig-analog-matrix .am-legend .qual{color:var(--ink-lo);}
#fig-analog-matrix .am-rejected{font-family:var(--mono);font-size:10.5px;color:var(--ink-lo);letter-spacing:.02em;
  line-height:1.8;margin:10px 0 2px;cursor:pointer;}
#fig-analog-matrix .am-rejected:hover{color:var(--ink-md);}
#fig-analog-matrix .am-rejected b{color:var(--ink-md);font-weight:700;letter-spacing:.08em;}
#fig-analog-matrix .am-io{opacity:0;transform:translateY(10px);transition:opacity .5s ease,transform .5s ease;}
#fig-analog-matrix .am-io.in{opacity:1;transform:none;}
#fig-analog-matrix .am-err{border:1px dashed var(--neg);border-radius:4px;padding:14px 16px;
  font-family:var(--mono);font-size:11px;color:var(--neg);background:rgba(194,47,78,.04);}
@media (prefers-reduced-motion: reduce){
  #fig-analog-matrix .am-io{opacity:1 !important;transform:none !important;transition:none;}
}`;
    document.head.appendChild(st);

    // ── 工具 ──
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    // 语义红仅表下降：包裹负百分比（含 -31~-35% 区间写法）
    const negWrap = s => esc(s).replace(/-\d+(?:\.\d+)?(?:\s*[~–]\s*-\d+(?:\.\d+)?)?\s*%/g,
      m => `<span class="am-neg">${m}</span>`);
    const isDash = s => /^\s*——/.test(s);
    const srcOf = k => SRC.find(s => s.k === k);

    // ── 本轮机制集 M_now（从 RPT 文本推导）──
    const MECHS = ["price_cycle","inventory_cycle","policy_regime","capacity_capex",
                   "consolidation_or_exit","macro_clearing","technology_substitution"];
    const nowRow = rows[rows.length - 1];
    const nowText = nowRow.join(" ");
    const M_now = new Set();
    MECHS.forEach(tok => { if (nowRow[1].includes(tok)) M_now.add(tok); });
    if (/出口管制|政策|regime/.test(nowText)) M_now.add("policy_regime");
    if (/LTA|产能|capex|减产/i.test(nowText)) M_now.add("capacity_capex");
    if (/四族/.test(nowText)) { M_now.add("margin"); M_now.add("revenue"); }

    // ── 单元格机制/信号族关键词分类 ──
    const KW = [
      ["price_cycle", /合约价|现货|ASP|价格/],
      ["inventory_cycle", /库存|去化|DIO/],
      ["policy_regime", /政策|出口管制|实体清单|贸易战|管制|关税/],
      ["capacity_capex", /capex|产能|减产|扩产|稼动率|LTA|长约|WFE|wafer/i],
      ["consolidation_or_exit", /并购|收购|破产|整合|重组/],
      ["macro_clearing", /宏观|金融危机|需求冻结|欧债/],
      ["technology_substitution", /AI|技术替代/],
      ["margin", /GM|毛利|利润率/],
      ["revenue", /营收|SIA|QoQ|销售/],
    ];
    const tokensOf = txt => { const t = new Set(); KW.forEach(([tok, re]) => { if (re.test(txt)) t.add(tok); }); return t; };
    // 着色：same / part / none
    function tintOf(txt) {
      if (isDash(txt)) return "none";
      const tk = tokensOf(txt);
      if (!tk.size) return "none";
      // tentative / 仅 / 分化 = 部分确认，即使命中机制不在本轮集合内也按部分同构处理
      if (/tentative|仅|分化/.test(txt)) return "part";
      const shared = [...tk].filter(t => M_now.has(t));
      if (!shared.length) return "none";
      return shared.length === tk.size ? "same" : "part";
    }

    // ── 行 → Kn 映射（窗口当时来源；日期运行时查 window.SRC）──
    const ROW_K = [
      ["K17","K18","K19","K20"],   // 2008–09
      ["K24","K26"],               // 2015–16
      ["K25","K26","K27"],         // 2016–18
      ["K28","K29"],               // 2018–19
      ["K13","K14","K16"],         // 2022–23
      ["K1","K5","K11"],           // 2023–26 本轮
    ];
    const K_SHORT = {
      K1:"WSTS 2026 春测", K5:"TI Q1'26 财报", K11:"TrendForce Q1/Q2 合约价",
      K13:"Micron FQ1'23", K14:"NVIDIA Q1 FY24", K16:"BIS 出口管制规则",
      K17:"SIA 2008 年度", K18:"TXN 2009 10-K Ex-13", K19:"SIA 2009 年度", K20:"Intel 2009Q2 新闻稿",
      K23:"WSTS Autumn 2012", K24:"SIA 2015 年度", K25:"DRAMeXchange 2017Q1",
      K26:"Micron FQ1'17", K27:"SIA 2017 年度", K28:"WSTS 2019 春测", K29:"Micron FQ1'20",
    };
    const srcLine = ri => ROW_K[ri].map(k => {
      const s = srcOf(k);
      return `${K_SHORT[k] || k}（${k}${s && s.date ? "，" + s.date : ""}）`;
    }).join(" · ");

    // ── 对齐度（定性）：mechanism 重叠 + forcing 机制加权 ──
    function alignScore(ri) {
      const mech = (selected[ri] && selected[ri].mechanism) || [];
      const shared = mech.filter(m => M_now.has(m));
      const n = shared.length + (shared.includes("price_cycle") ? 1 : 0);
      return { n: Math.min(5, n), shared, mech };
    }

    // ── 图例 ──
    const legend = document.createElement("div");
    legend.className = "am-legend am-io";
    legend.innerHTML =
      `<span><i class="sw same"></i>同机制</span>` +
      `<span><i class="sw part"></i>部分同构 / 待确认</span>` +
      `<span><i class="sw none"></i>无对应</span>` +
      `<span><i class="sw now"></i>本轮（参照行）</span>` +
      `<span><span class="am-star">★</span> 主类比（same case 母本）</span>` +
      `<span class="qual">着色与对齐度为机制关键词定性编码，非量化评分 · —— = 台账原文无对应内容</span>`;
    body.appendChild(legend);

    // ── 表格 ──
    const wrap = document.createElement("div");
    wrap.className = "am-scroll";
    const table = document.createElement("table");
    table.className = "am";
    table.innerHTML =
      `<colgroup><col class="c-win"><col class="c-arch"><col class="c-force"><col class="c-yoy">` +
      `<col class="c-clear"><col class="c-conf"><col class="c-like"><col class="c-unlike"><col class="c-align"></colgroup>` +
      `<thead><tr>${cols.map((c, i) => `<th class="${i === 0 ? "" : ""}">${esc(c)}</th>`).join("")}<th>对齐度</th></tr></thead>`;
    const tbody = document.createElement("tbody");
    table.appendChild(tbody);
    wrap.appendChild(table);
    body.appendChild(wrap);

    const NOW_I = rows.length - 1;
    const TINT_COLS = { 2: "rule", 4: "rule", 5: "rule", 6: "same", 7: "none" }; // 列 → 着色方式

    function cellDrill(ri, ci, ev) {
      const win = rows[ri][0], col = cols[ci], txt = rows[ri][ci];
      const head = txt.split(/[（(；;]/)[0].trim();
      const ctx = ci <= 5
        ? `行语境 · 可比：${rows[ri][6]} ｜ 不可比：${rows[ri][7]}`
        : `行语境 · forcing：${rows[ri][2]} ｜ 出清：${rows[ri][4]} ｜ 确认：${rows[ri][5]}`;
      const role = selected[ri] && selected[ri].company_role ? `<br>TXN 当时角色：${esc(selected[ri].company_role)}` : "";
      const nowNote = ri === NOW_I ? `<br>本轮为参照行：阶段判定 same_case=re_expansion（存储轨）/ different_case=early_recovery（模拟轨，tentative）。` : "";
      U.showDrill({
        title: `${esc(win)} · ${esc(col)}`,
        value: esc(head.length > 26 ? head.slice(0, 26) + "…" : head),
        sub: `格内原文：「${esc(txt)}」<br>${esc(ctx)}${role}${nowNote}`,
        source: srcLine(ri),
        x: ev.clientX, y: ev.clientY,
      });
    }

    rows.forEach((row, ri) => {
      const tr = document.createElement("tr");
      tr.className = "am-io" + (ri === NOW_I ? " am-now" : "");
      tr.style.transitionDelay = (REDUCED ? 0 : 80 + ri * 70) + "ms";
      const isMain = row.join(" ").includes("母本"); // ★ 主类比（2016–18）
      row.forEach((cell, ci) => {
        const td = document.createElement("td");
        td.setAttribute("data-drill-keep", "");
        if (ci === 0) {
          td.className = "am-win";
          td.innerHTML = esc(cell) + (isMain ? ` <span class="am-star" title="主类比：same case 母本">★</span>` : "");
        } else if (ci === 1) {
          td.className = "am-arch"; td.textContent = cell;
        } else if (ci === 3) {
          td.className = "am-yoy"; td.innerHTML = negWrap(cell);
        } else {
          if (ri !== NOW_I) {
            const mode = TINT_COLS[ci];
            const t = mode === "rule" ? tintOf(cell) : mode;
            if (t) td.classList.add("t-" + t);
          }
          td.innerHTML = isDash(cell)
            ? `<span class="am-dash">${esc(cell)}</span>` : negWrap(cell);
        }
        td.addEventListener("click", ev => cellDrill(ri, ci, ev));
        td.addEventListener("mouseenter", ev => U.showTip(`${esc(row[0])} · ${esc(cols[ci])} — 点击看「映射到现在」`, ev.clientX, ev.clientY));
        td.addEventListener("mousemove", ev => U.showTip(`${esc(row[0])} · ${esc(cols[ci])} — 点击看「映射到现在」`, ev.clientX, ev.clientY));
        td.addEventListener("mouseleave", () => U.hideTip());
        tr.appendChild(td);
      });
      // 对齐度列
      const tdA = document.createElement("td");
      tdA.className = "am-align";
      tdA.setAttribute("data-drill-keep", "");
      if (ri === NOW_I) {
        tdA.innerHTML = `<span style="color:var(--red);font-size:9.5px;letter-spacing:.06em;">参照</span>`;
      } else {
        const { n, shared, mech } = alignScore(ri);
        tdA.innerHTML =
          `<span class="am-dots"><span class="on">${"●".repeat(n)}</span><span class="off">${"○".repeat(5 - n)}</span></span>` +
          `<span class="am-frac">${n}/5</span>`;
        tdA.addEventListener("click", ev => {
          U.showDrill({
            title: `${esc(row[0])} · 对齐度（定性）`,
            value: `${n}/5`,
            sub: `该窗口机制集 [${mech.join(", ")}] 与本轮机制集 [${[...M_now].join(", ")}] 的重叠 = [${shared.join(", ")}]，forcing 机制（price_cycle）加权 +1。定性判断，非量化评分，不构成买卖依据。`,
            source: srcLine(ri),
            x: ev.clientX, y: ev.clientY,
          });
        });
        tdA.addEventListener("mouseenter", ev => U.showTip("对齐度 = 机制重叠定性编码 — 点击查看口径", ev.clientX, ev.clientY));
        tdA.addEventListener("mousemove", ev => U.showTip("对齐度 = 机制重叠定性编码 — 点击查看口径", ev.clientX, ev.clientY));
        tdA.addEventListener("mouseleave", () => U.hideTip());
      }
      tr.appendChild(tdA);
      tbody.appendChild(tr);
    });

    // ── 否决窗口（不进矩阵，表下 mono 注记，可点击看完整否决理由）──
    if (rejected.length) {
      const note = document.createElement("p");
      note.className = "am-rejected am-io";
      note.style.transitionDelay = (REDUCED ? 0 : 80 + rows.length * 70) + "ms";
      note.setAttribute("data-drill-keep", "");
      const short = r => r.rejection_reason.split(/[，；：]/)[0];
      note.innerHTML = `<b>否决窗口（不进矩阵）</b> · ` + rejected.map(r =>
        `${esc(r.name)} — ${esc(short(r))}`).join(" ｜ ");
      note.addEventListener("click", ev => {
        U.showDrill({
          title: "否决窗口 · 证据纪律",
          value: `${rejected.length} 个被排除`,
          sub: rejected.map(r => `${esc(r.name)}（${esc(r.period)}）：${esc(r.rejection_reason)}`).join("<br><br>"),
          source: "WSTS Autumn 2012（K23，2012-11-27）· 证据纪律见 §8 附录 limitations",
          x: ev.clientX, y: ev.clientY,
        });
      });
      note.addEventListener("mouseenter", ev => U.showTip("点击查看完整否决理由", ev.clientX, ev.clientY));
      note.addEventListener("mousemove", ev => U.showTip("点击查看完整否决理由", ev.clientX, ev.clientY));
      note.addEventListener("mouseleave", () => U.hideTip());
      body.appendChild(note);
    }

    // ── 入场动画：IntersectionObserver 一次性，错峰；reduced-motion 直接完成帧 ──
    const items = body.querySelectorAll(".am-io");
    const finish = () => items.forEach(el => el.classList.add("in"));
    if (REDUCED || !("IntersectionObserver" in window)) {
      finish();
    } else {
      const io = new IntersectionObserver(es => {
        es.forEach(e => { if (e.isIntersecting) { finish(); io.disconnect(); } });
      }, { threshold: 0.15 });
      io.observe(wrap);
    }
  } catch (err) {
    // 兜底：host 内渲染错误提示，不抛全局错、不影响其他模块
    try {
      host.querySelectorAll(".fig-pending").forEach(n => n.remove());
      const box = document.createElement("div");
      box.className = "am-err";
      box.textContent = "FIG-ANALOG-MATRIX 渲染失败：" + (err && err.message ? err.message : err);
      host.appendChild(box);
    } catch (_) { /* silent */ }
  }
})();

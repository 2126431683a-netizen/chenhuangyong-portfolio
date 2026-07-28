/* ═══ main.js · 滚动引擎 / 数据渲染（指标条·信号表·阶段条·表格·来源登记） ═══ */
(() => {
  if (!window.RPT || !window.SRC || !window.U) return;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SRC_BY_K = Object.fromEntries(window.SRC.map(s => [s.k, s]));
  const CAT_LABEL = { company: "公司披露", industry: "行业官方·监管·数据库", media: "媒体转述" };

  // ── ◆ source buttons → drill card with the K anchor ──
  document.addEventListener("click", e => {
    const btn = e.target.closest("button.src[data-k]");
    if (!btn) return;
    const s = SRC_BY_K[btn.dataset.k];
    if (!s) return;
    const r = btn.getBoundingClientRect();
    U.showDrill({
      title: `${s.k} · ${CAT_LABEL[s.cat] || s.cat} · ${s.tier} · ${s.vintage}`,
      value: s.date,
      sub: s.title,
      source: s.url.replace(/^https?:\/\//, "").slice(0, 80),
      x: r.left, y: r.top,
    });
  });

  // ── cover chips smooth-scroll ──
  document.addEventListener("click", e => {
    const chip = e.target.closest(".chip[data-goto]");
    if (chip) document.querySelector(chip.dataset.goto)?.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" });
  });

  // ── metric strips ──
  function metricStrip(hostId, items) {
    const host = document.getElementById(hostId);
    if (!host || !items) return;
    for (const it of items) {
      const div = document.createElement("div");
      div.className = "m";
      div.innerHTML = `<div class="v">${it.value}</div><div class="k">${it.label} · ${it.note}</div>`;
      div.setAttribute("data-drill-keep", "");
      div.addEventListener("click", ev => {
        const s = it.k && SRC_BY_K[it.k];
        U.showDrill({
          title: it.label, value: it.value, sub: it.note,
          source: s ? `${s.k} · ${s.title.slice(0, 60)} · ${s.date}` : "cycle_report.json",
          x: ev.clientX, y: ev.clientY,
        });
      });
      host.appendChild(div);
    }
  }
  metricStrip("metric-strip", RPT.metric_strip);
  metricStrip("gap-strip", RPT.gap_metrics);

  // ── signal table (7 monitoring signals) ──
  {
    const host = document.getElementById("signal-table");
    if (host) {
      const t = document.createElement("table");
      t.className = "dt";
      t.innerHTML = `<thead><tr><th>信号</th><th>族</th><th>现值（asof）</th><th>阈值</th><th>预期滞后</th><th>状态</th></tr></thead>`;
      const tb = document.createElement("tbody");
      for (const s of RPT.signals) {
        const tr = document.createElement("tr");
        if (s.status === "partial") tr.style.background = "rgba(194,47,78,.04)";
        tr.innerHTML = `<td>${s.label}</td><td class="num">${s.signal_family}</td>
          <td>${s.current_value} <span class="muted" style="font-size:11px">（${s.asof}）</span></td>
          <td>${s.threshold}</td><td>${s.expected_lag}</td>
          <td class="num" style="color:${s.status === "met" ? "var(--red)" : "var(--neg)"};font-weight:700">${s.status}</td>`;
        tr.style.cursor = "pointer";
        tr.setAttribute("data-drill-keep", "");
        tr.addEventListener("click", ev => U.showDrill({
          title: `${s.label} · ${s.signal_family} 族 · ${s.status}`,
          value: s.current_value.split("（")[0],
          sub: `阈值：${s.threshold}；滞后：${s.expected_lag}。<b>证伪条件：${s.falsifier}</b>（触发 → 阶段回退一档）`,
          source: `${s.source} · asof ${s.asof}`,
          x: ev.clientX, y: ev.clientY,
        }));
        tb.appendChild(tr);
      }
      t.appendChild(tb);
      host.appendChild(t);
    }
  }

  // ── stage strips (two tracks) ──
  {
    const host = document.getElementById("stage-strips");
    if (host) {
      const tracks = [
        ["strip_memory", "存储 / HBM 轨 · MEMORY TRACK", RPT.stage_strips.memory],
        ["strip_txn", "模拟 / 工业轨（TXN 锚定）· ANALOG TRACK", RPT.stage_strips.txn],
      ];
      for (const [id, name, stages] of tracks) {
        const div = document.createElement("div");
        div.className = "stage-track";
        div.innerHTML = `<p class="st-name">${name}</p>`;
        const cells = document.createElement("div");
        cells.className = "st-cells";
        for (const st of stages) {
          const c = document.createElement("div");
          c.className = "st-cell" + (st.current ? " cur" : "");
          c.innerHTML = `<p class="sc-stage">${st.stage_id}</p><p class="sc-label">${st.label}</p><p class="sc-period">${st.period}</p>`;
          cells.appendChild(c);
        }
        div.appendChild(cells);
        host.appendChild(div);
      }
    }
  }

  // ── data tables rendered from RPT ──
  {
    const tb = document.querySelector("#wsts-annual-table tbody");
    if (tb) for (const r of RPT.wsts_annual) {
      const tr = document.createElement("tr");
      if (r.year.includes("*")) tr.className = "hl";
      tr.innerHTML = `<td>${r.year}</td><td class="num">${r.months}</td><td class="num">${r.sales.toFixed(1)}</td>
        <td class="num" ${r.yoy != null && r.yoy < 0 ? 'style="color:var(--neg)"' : ""}>${r.yoy == null ? "—" : (r.yoy > 0 ? "+" : "") + r.yoy.toFixed(1)}</td>
        <td style="font-size:11.5px;color:var(--ink-lo)">${r.note}</td>`;
      tb.appendChild(tr);
    }
  }
  {
    const tb = document.querySelector("#cohort-table tbody");
    if (tb) for (const row of RPT.cohort_ledger.rows) {
      const tr = document.createElement("tr");
      const dead = /破产|Chapter 11|瘫痪/.test(row[3]);
      if (dead) tr.style.background = "rgba(194,47,78,.04)";
      tr.innerHTML = row.map((c, i) => i === 0 ? `<td><b>${c}</b></td>` : `<td>${c}</td>`).join("");
      tb.appendChild(tr);
    }
  }
  {
    const tb = document.querySelector("#assumptions-table tbody");
    if (tb) for (const a of RPT.assumptions) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${a.assumption}</td><td>${a.why_conservative}</td><td>${a.impact}</td><td>${a.how_to_override}</td>`;
      tb.appendChild(tr);
    }
  }

  // ── K1–K31 anchor register ──
  {
    const host = document.getElementById("source-list");
    if (host) {
      const CAT_CLS = { company: "company", industry: "industry", media: "broker" };
      for (const s of window.SRC) {
        const div = document.createElement("div");
        div.className = "src-row";
        div.setAttribute("data-drill-keep", "");
        div.innerHTML = `<span class="s-fact"><span class="src-cat ${CAT_CLS[s.cat] || "industry"}">${CAT_LABEL[s.cat] || s.cat}</span>
          <b>${s.k}</b> · ${s.title}</span>
          <span class="s-cite">${s.tier} · ${s.date} · ${s.vintage} · ${s.url.replace(/^https?:\/\//, "")}</span>`;
        div.style.cursor = "pointer";
        div.addEventListener("click", ev => U.showDrill({
          title: `${s.k} · ${CAT_LABEL[s.cat]} · ${s.tier}`, value: s.date,
          sub: s.title, source: s.url.replace(/^https?:\/\//, "").slice(0, 90),
          x: ev.clientX, y: ev.clientY,
        }));
        host.appendChild(div);
      }
    }
  }

  // ── era rail: section segments, active follows scroll ──
  {
    const rail = document.getElementById("era-rail");
    const track = document.getElementById("rail-track");
    const year = document.getElementById("rail-year");
    const secs = [...document.querySelectorAll("section.band[data-win], footer#sec-sources")];
    if (rail && track && secs.length) {
      const labels = ["§0", "§1", "§2", "§3", "§4", "§5", "§6", "§7", "§8", "SRC"];
      const segs = secs.map((sec, i) => {
        const el = document.createElement("div");
        el.className = "seg";
        el.style.left = (i / secs.length * 100) + "%";
        el.style.width = (100 / secs.length) + "%";
        el.innerHTML = `<span class="seg-label">${labels[i] || ""}</span>`;
        el.addEventListener("click", () => sec.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" }));
        track.appendChild(el);
        return el;
      });
      const io = new IntersectionObserver(es => {
        es.forEach(e => {
          if (!e.isIntersecting) return;
          const i = secs.indexOf(e.target);
          segs.forEach((s, j) => s.classList.toggle("active", j === i));
          if (year) year.textContent = labels[i] || "§";
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      secs.forEach(s => io.observe(s));
      const cover = document.getElementById("cover");
      new IntersectionObserver(es => rail.classList.toggle("on", !es[0].isIntersecting), { threshold: 0.15 }).observe(cover);
    }
  }

  // ── entrance animations (IO, once; reduced-motion → instantly in) ──
  {
    const targets = document.querySelectorAll(".band .prose > *, .band .wide, .band .wide.xl, footer .prose > *, footer .wide.xl");
    if (REDUCE) return;
    targets.forEach(el => el.classList.add("io"));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    targets.forEach(el => io.observe(el));
  }
})();

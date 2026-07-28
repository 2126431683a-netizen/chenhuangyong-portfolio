/* fig-wsts-path · WSTS 对 2026 年预测的修正路径（阶梯节点列 + 修正幅度标签）
   图案：CHARTS.md P11「成对柱 + 比率标签」精神变体 —— 4 期发布 = 4 个阶梯节点，
   修正量（+$39.3B / +$175B / +$535B）为主角标在段上；2024/2025 实际值横虚线作参照锚。
   数据：RPT.wsts_forecast_path（estimated）· RPT.wsts_annual（K2 实际值参照）。
   spec：SECTION_PLAN.md ④ · 键表：DATA_KEYS.md。独立 IIFE，失败仅在本 host 内提示。 */
(() => {
  const host = document.getElementById('fig-wsts-path');
  if (!host || !window.U || !window.RPT) return;

  let body = null;
  try {
    body = U.frame(host, {
      title: 'WSTS 对 2026 年的预测：$760.7B → $1,510B，一年内四连上修',
      sub:   '各期发布预测值（USD bn，estimated）· 上修曲线本身是 forcing 强度的当时证据 · 点击节点查看发布日',
      src:   'WSTS 预测发布（K4 2025-12 秋测 · K1 2026-06 春测）',
    });

    // ── 数据（全部来自 RPT，禁止编造）────────────────────────
    const path = (RPT.wsts_forecast_path || []).map(d => {
      const [ym, ...rest] = String(d.issue).split(' ');
      return {
        issue: d.issue,
        name: rest.join(' ') || ym,
        date: new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 15), // 月内居中定位
        value: d.value,
      };
    });
    if (path.length < 2) throw new Error('wsts_forecast_path 数据不足');
    const ann = RPT.wsts_annual || [];
    const a2024 = ann.find(d => d.year === '2024');
    const a2025 = ann.find(d => d.year === '2025');
    const segs = [];
    for (let i = 1; i < path.length; i++) {
      const dv = +(path[i].value - path[i - 1].value).toFixed(1);
      segs.push({ a: path[i - 1], b: path[i], dv, pct: +(dv / path[i - 1].value * 100).toFixed(1) });
    }
    const cumDv = +(path[path.length - 1].value - path[0].value).toFixed(1);
    const cumPct = +(cumDv / path[0].value * 100).toFixed(1);

    // ── 常量：调色 / 字体（与 CSS 严格一致）─────────────────
    const PAL = U.PAL;
    const BLUE = PAL.red, BLUE_HI = PAL.redHi, BLUE_SOFT = '#7d9bff';
    const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
    const MONO = 'Menlo, Consolas, monospace';
    const HALO = 'paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round;';

    // ── 坐标系：固定 viewBox（绝不读 host.clientWidth）──────
    const W = 880, H = 560;
    const M = { l: 70, r: 40, t: 56, b: 74 };
    const PW = W - M.l - M.r, PH = H - M.t - M.b, Y0 = M.t + PH;
    const xT = d3.scaleTime()
      .domain([new Date(2025, 3, 15), new Date(2026, 7, 1)])
      .range([M.l, M.l + PW]);
    const yL = d3.scaleLinear().domain([0, 1700]).range([Y0, M.t]);

    // ── 样式（scoped 注入，不碰 style.css）──────────────────
    const st = document.createElement('style');
    st.textContent = `
#fig-wsts-path .wp-hit{cursor:pointer;}
#fig-wsts-path .wp-bar{transform:scaleY(0);transform-box:fill-box;transform-origin:50% 100%;}
#fig-wsts-path.on .wp-bar{transform:scaleY(1);transition:transform .8s cubic-bezier(.22,.8,.3,1);}
#fig-wsts-path .wp-node{transform:scale(0);transform-box:fill-box;transform-origin:50% 50%;}
#fig-wsts-path.on .wp-node{transform:scale(1);transition:transform .55s cubic-bezier(.34,1.56,.5,1);}
#fig-wsts-path .wp-fade{opacity:0;transform:translateY(6px);}
#fig-wsts-path.on .wp-fade{opacity:1;transform:none;transition:opacity .5s ease,transform .5s ease;}
#fig-wsts-path.on .wp-pulse{animation:wp-pulse-kf 2.2s ease-out infinite;}
#fig-wsts-path .wp-pulse{transform-box:fill-box;transform-origin:50% 50%;opacity:0;}
@keyframes wp-pulse-kf{0%{transform:scale(.6);opacity:.55}80%{transform:scale(2.7);opacity:0}100%{transform:scale(2.7);opacity:0}}
@media (prefers-reduced-motion: reduce){
  #fig-wsts-path .wp-pulse{animation:none!important;opacity:0!important;}
  #fig-wsts-path .wp-bar,#fig-wsts-path .wp-node,#fig-wsts-path .wp-fade{transition:none!important;}
}`;
    document.head.appendChild(st);

    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('style', 'width:100%;height:auto;display:block;');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label',
      'WSTS 对 2026 年半导体市场的预测修正路径：2025-06 春测 $760.7B、2025-08 Q2 更新 $800B、' +
      '2025-12 秋测 $975B、2026-06 春测 $1,510B；2024/2025 实际值横虚线参照。');
    body.appendChild(svg);

    const el = (tag, attrs, parent) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      (parent || svg).appendChild(n);
      return n;
    };
    const txt = (parent, s, x, y, attrs) => {
      const t = el('text', Object.assign({ x, y }, attrs || {}), parent);
      t.textContent = s;
      return t;
    };
    const fmtB = v => '$' + (v % 1 ? v.toFixed(1) : v.toLocaleString('en-US')) + 'B';

    // ── 交互：drill + tooltip ────────────────────────────────
    const nodeSrc = i =>
      i === 2 ? 'WSTS Autumn 2025 Forecast（K4，2025-12-02）' :
      i === 3 ? 'WSTS Spring 2026 Forecast（K1，2026-06-03）' :
                'WSTS 预测发布序列（同口径；链见 K4/K1，数据截至 2026-07-21）';
    const bind = (node, drill, tipHtml) => {
      node.setAttribute('data-drill-keep', '');
      node.classList.add('wp-hit');
      node.addEventListener('click', e => {
        e.stopPropagation();
        U.showDrill(Object.assign({ x: e.clientX, y: e.clientY }, drill));
      });
      if (tipHtml) {
        node.addEventListener('mouseenter', e => U.showTip(tipHtml, e.clientX, e.clientY));
        node.addEventListener('mousemove', e => U.showTip(tipHtml, e.clientX, e.clientY));
        node.addEventListener('mouseleave', () => U.hideTip());
      }
    };

    // ── 网格 + 坐标轴 ───────────────────────────────────────
    const gGrid = el('g', {});
    [0, 500, 1000, 1500].forEach(v => {
      el('line', { x1: M.l, x2: M.l + PW, y1: yL(v), y2: yL(v), stroke: PAL.lineLo, 'stroke-width': 1 }, gGrid);
      txt(gGrid, v === 0 ? '$0B' : '$' + v.toLocaleString('en-US') + 'B', M.l - 8, yL(v) + 3.5, {
        'font-family': MONO, 'font-size': 10, fill: PAL.inkLo, 'text-anchor': 'end',
      });
    });
    el('line', { x1: M.l, x2: M.l + PW, y1: Y0, y2: Y0, stroke: PAL.line, 'stroke-width': 1 }, gGrid);
    txt(gGrid, '发布时间 →', M.l + PW, Y0 + 47, {
      'font-family': MONO, 'font-size': 9, fill: PAL.inkLo, 'text-anchor': 'end', 'letter-spacing': '.06em',
    });

    // ── 图例（左上空白区）───────────────────────────────────
    const gLeg = el('g', { class: 'wp-fade', style: 'transition-delay:950ms' });
    el('rect', { x: M.l + 8, y: 63, width: 14, height: 10, rx: 2, fill: 'rgba(34,81,255,.07)', stroke: BLUE, 'stroke-width': 1.2, 'stroke-dasharray': '3 2.5' }, gLeg);
    txt(gLeg, '虚框柱 = 各期发布的 2026 年预测值（ESTIMATED，非实际值）', M.l + 28, 72, {
      'font-family': MONO, 'font-size': 9.5, fill: PAL.inkMd, style: HALO,
    });
    el('line', { x1: M.l + 8, x2: M.l + 22, y1: 88, y2: 88, stroke: PAL.inkMd, 'stroke-width': 1.2, 'stroke-dasharray': '2 4' }, gLeg);
    txt(gLeg, '横虚线 = WSTS 年度实际值（K2）· 节点 / 标签 / 参照线均可点击下钻', M.l + 28, 91, {
      'font-family': MONO, 'font-size': 9.5, fill: PAL.inkMd, style: HALO,
    });

    // ── 实际值参照横虚线（2024 / 2025，K2）───────────────────
    const refLine = (a, label, delay) => {
      if (!a) return;
      const y = yL(a.sales);
      const g = el('g', { class: 'wp-fade', style: `transition-delay:${delay}ms` });
      el('line', { x1: M.l, x2: M.l + PW, y1: y, y2: y, stroke: PAL.inkMd, 'stroke-width': 1.2, 'stroke-dasharray': '2 5' }, g);
      // 加宽热区便于点击
      el('line', { x1: M.l, x2: M.l + PW, y1: y, y2: y, stroke: 'rgba(0,0,0,0)', 'stroke-width': 12 }, g);
      const lab = txt(g, label, 600, y - 7, {
        'font-family': MONO, 'font-size': 10, fill: PAL.inkMd, 'text-anchor': 'middle', style: HALO,
      });
      const drill = {
        title: `WSTS 年度实际值 · ${a.year}`,
        value: fmtB(a.sales),
        delta: a.yoy,
        sub: `${a.year} 年全球半导体市场实际值（全年 ${a.months} 个月，YoY ${a.yoy > 0 ? '+' : ''}${a.yoy}%，WSTS 单一口径）。横虚线是预测路径的参照锚，本身不是预测。`,
        source: 'WSTS Blue Book（K2，至 2026-05）',
      };
      bind(g, drill, `${a.year} 实际 ${fmtB(a.sales)} · YoY +${a.yoy}% · WSTS（K2）`);
      return lab;
    };
    refLine(a2024, a2024 ? `${a2024.year} 实际 ${fmtB(a2024.sales)}（K2）` : '', 320);
    refLine(a2025, a2025 ? `${a2025.year} 实际 ${fmtB(a2025.sales)}（K2）` : '', 400);

    // ── 段间连接线（虚线，先画在节点之下）───────────────────
    const gSeg = el('g', {});
    segs.forEach((s, i) => {
      el('line', {
        x1: xT(s.a.date), y1: yL(s.a.value), x2: xT(s.b.date), y2: yL(s.b.value),
        stroke: BLUE_HI, 'stroke-width': 2, 'stroke-dasharray': '6 5', class: 'wp-fade',
        style: `transition-delay:${520 + i * 90}ms`,
      }, gSeg);
    });

    // ── 阶梯柱（虚框空心 = estimated）+ 发布节点 ─────────────
    const BW = 46;
    path.forEach((d, i) => {
      const x = xT(d.date), y = yL(d.value);
      const seg = i > 0 ? segs[i - 1] : null;
      const drill = {
        title: `WSTS 2026 预测 · ${d.issue}`,
        value: fmtB(d.value),
        delta: seg ? seg.pct : null,
        sub: `WSTS 于 ${d.issue} 发布的 2026 年全球半导体市场预测值（estimated，非实际销售）。` +
          (seg ? `较上一期（${seg.a.issue} 的 ${fmtB(seg.a.value)}）上修 ${fmtB(seg.dv)}（+${seg.pct}%）。` : '本序列起点。') +
          '预测上修轨迹本身是 forcing 强度的当时证据。',
        source: nodeSrc(i),
      };
      const tip = `${d.issue} · 2026 预测 ${fmtB(d.value)}（ESTIMATED）`;

      const bar = el('rect', {
        x: x - BW / 2, y, width: BW, height: Y0 - y, rx: 2,
        fill: 'rgba(34,81,255,.07)', stroke: BLUE, 'stroke-width': 1.5, 'stroke-dasharray': '6 4',
        class: 'wp-bar', style: `transition-delay:${i * 90}ms`,
      });
      bind(bar, drill, tip);

      // 最新节点：加大 + 脉冲环
      if (i === path.length - 1) {
        el('circle', { cx: x, cy: y, r: 9, fill: 'none', stroke: BLUE, 'stroke-width': 2, class: 'wp-pulse' });
      }
      const nd = el('circle', {
        cx: x, cy: y, r: i === path.length - 1 ? 9 : 7, fill: BLUE,
        stroke: '#fff', 'stroke-width': 2.5, class: 'wp-node',
        style: `transition-delay:${240 + i * 90}ms`,
      });
      bind(nd, drill, tip);

      // 节点值标签（mono 700，纸色描边）
      const vl = txt(svg, fmtB(d.value), x, y - 16, {
        'font-family': MONO, 'font-weight': 700, 'font-size': 13, fill: PAL.ink,
        'text-anchor': 'middle', class: 'wp-fade', style: HALO + `transition-delay:${420 + i * 90}ms`,
      });
      bind(vl, drill, tip);

      // x 轴刻度：发布期次（两行）
      const gT = el('g', { class: 'wp-fade', style: `transition-delay:${300 + i * 90}ms` });
      el('line', { x1: x, x2: x, y1: Y0, y2: Y0 + 5, stroke: PAL.inkLo, 'stroke-width': 1 }, gT);
      txt(gT, d.issue.split(' ')[0], x, Y0 + 19, {
        'font-family': MONO, 'font-size': 10, fill: PAL.ink, 'text-anchor': 'middle',
      });
      txt(gT, d.name, x, Y0 + 32, {
        'font-family': MONO, 'font-size': 9, fill: PAL.inkLo, 'text-anchor': 'middle',
      });
    });

    // ── 修正幅度标签（主角，置于段中点上方）──────────────────
    segs.forEach((s, i) => {
      const mx = (xT(s.a.date) + xT(s.b.date)) / 2;
      const yTop = yL(s.b.value); // 段的高端
      const g = el('g', { class: 'wp-fade', style: `transition-delay:${600 + i * 110}ms` });
      const big = txt(g, '+' + fmtB(s.dv).slice(1).replace('B', ''), mx, yTop - 52, {
        'font-family': SERIF, 'font-weight': 700, 'font-size': 19, fill: BLUE_HI,
        'text-anchor': 'middle', style: HALO,
      });
      txt(g, `USD BN · +${s.pct}%`, mx, yTop - 34, {
        'font-family': MONO, 'font-size': 9.5, fill: BLUE_HI, 'text-anchor': 'middle',
        'letter-spacing': '.08em', style: HALO,
      });
      bind(g, {
        title: `预测修正 · ${s.a.issue} → ${s.b.issue}`,
        value: '+' + fmtB(s.dv),
        delta: s.pct,
        sub: `两次发布之间的预测修正量：${fmtB(s.a.value)} → ${fmtB(s.b.value)}。修正幅度是本图主角——` +
          `一年内四期累计上修 ${fmtB(cumDv)}（+${cumPct}%）。口径：WSTS 对 2026 年市场的预测（estimated），非实际值。`,
        source: 'WSTS 预测发布（K4，2025-12-02 · K1，2026-06-03）',
      }, `${s.a.issue} → ${s.b.issue} · 上修 +${fmtB(s.dv)}（+${s.pct}%）`);
      big.setAttribute('data-drill-keep', '');
    });

    // ── 注记：2026 春测结构（K1）────────────────────────────
    {
      const g = el('g', { class: 'wp-fade', style: 'transition-delay:1050ms' });
      txt(g, '2026 春测：2026 年同比 +90%（预测）', 478, 138, {
        'font-family': SERIF, 'font-weight': 700, 'font-size': 13, fill: PAL.ink, style: HALO,
      });
      txt(g, '其中 存储 +约 250% vs 模拟 +10%（K1）', 478, 156, {
        'font-family': SERIF, 'font-size': 11.5, fill: PAL.inkMd, style: HALO,
      });
      el('line', {
        x1: 660, y1: 146, x2: xT(path[path.length - 1].date) - 12, y2: yL(path[path.length - 1].value) + 8,
        stroke: PAL.inkLo, 'stroke-width': 1, 'stroke-dasharray': '2 3',
      }, g);
      bind(g, {
        title: '2026 春测结构 · WSTS（K1）',
        value: '+90%',
        sub: 'WSTS 2026 春测预计 2026 年全球市场同比 +90%；结构上存储 +约 250% vs 模拟 +10%——' +
          '双轨分化，全行业类比只能映射到存储子行业。口径：预测（estimated）。',
        source: 'WSTS Spring 2026 Forecast（K1，2026-06-03）',
      }, '2026 春测结构 · 存储 +约 250% vs 模拟 +10%（K1）');
    }

    // ── 图内脚注：预测语义声明 ──────────────────────────────
    txt(svg, '预测上修曲线本身是 forcing 强度的当时证据 —— 全部柱值为预测（ESTIMATED），非实际值',
      M.l, H - 14, {
        'font-family': MONO, 'font-size': 9.5, fill: PAL.inkLo, 'letter-spacing': '.04em', class: 'wp-fade',
        style: 'transition-delay:1150ms',
      });

    // ── 入场动画：IntersectionObserver 一次性；reduced-motion 直接完成帧 ──
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (RM) {
      host.classList.add('on');
    } else if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) { host.classList.add('on'); io.disconnect(); }
        });
      }, { threshold: 0.2 });
      io.observe(host);
    } else {
      host.classList.add('on');
    }
  } catch (err) {
    try { U.hideTip && U.hideTip(); } catch (_) {}
    const ph = document.createElement('div');
    ph.className = 'fig-pending';
    ph.textContent = 'FIG-WSTS-PATH · 渲染失败：' + (err && err.message ? err.message : 'unknown error');
    (body || host).appendChild(ph);
  }
})();

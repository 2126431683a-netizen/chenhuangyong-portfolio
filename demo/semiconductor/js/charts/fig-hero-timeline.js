/* fig-hero-timeline · §0 签名墙图时间线（CHARTS.md P3 · wall-chart timeline）
   数据：RPT.wsts_annual（22 年柱）+ RPT.stage_bands（8 段周期阶段带）+ RPT.timeline_events（21 事件牌）
   规格：SECTION_PLAN.md ① · 构图：阶段带衬底 → 牌茎 stemLayer → 年度柱 → 事件牌 plaqueLayer → 全部标签最后。
   独立 IIFE；渲染失败仅在 host 内提示，不影响其他模块。 */
(() => {
  const host = document.getElementById("fig-hero-timeline");
  if (!host || !window.U) return;
  const body = U.frame(host, {
    title: '二十年总量与五个类比窗口：每一轮周期都在同一条带上留痕',
    sub:   'WSTS 年度销售额（USD bn）+ 周期阶段带 + 事件墙 · 长序列 2005–2026 · 点击事件牌查看当时来源',
    src:   'WSTS Blue Book（K2，至 2026-05）· 事件牌来源各注 Kn（manifest 外台账事件已标注）',
  });
  try { render(body); }
  catch (e) {
    body.innerHTML = '<div class="fig-pending">fig-hero-timeline 渲染失败：' +
      String((e && e.message) || e).replace(/[<>&]/g, '') + '</div>';
  }

  function render(body) {
    const R = window.RPT, PAL = U.PAL;
    const annual = R && R.wsts_annual, bands = R && R.stage_bands, events = R && R.timeline_events;
    if (!annual || !annual.length || !bands || !bands.length || !events || !events.length)
      throw new Error('RPT 数据缺失（wsts_annual / stage_bands / timeline_events）');
    const srcByK = {};
    (window.SRC || []).forEach(s => { srcByK[s.k] = s; });

    const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
    const MONO  = 'Menlo, Consolas, monospace';
    const NS = 'http://www.w3.org/2000/svg';

    // ── 几何常量（固定 viewBox，绝不用 clientWidth）──
    const W = 1000, L = 40, Rm = 24;
    const plotW = W - L - Rm, n = annual.length, step = plotW / n;
    const barMaxH = 150, barW = Math.min(20, step * 0.48);
    const yBase = parseInt(annual[0].year, 10); // 2005
    const maxSale = Math.max.apply(null, annual.map(d => d.sales || 0));
    const plaqueH = 34, layerH = 42, chartTop = 16;
    const AXIS_H = 78; // 轴 + 年标 + 两排阶段带名 + 底 pad

    const xYearMid = i => L + (i + 0.5) * step;
    const xYM = (y, m, end) => L + (y - yBase + (m - (end ? 0 : 0.5)) / 12) * step;

    // ── 宽度估算 / 截断（碰撞规则：量宽截断，截断尾先剥逗号/介词再补 " …"）──
    const isCJK = ch => /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch);
    function estW(str, cjk, lat) {
      let w = 0;
      for (const ch of String(str)) w += isCJK(ch) ? cjk : (ch === ' ' ? lat * 0.55 : lat);
      return w;
    }
    function truncTo(str, maxW, cjk, lat) {
      str = String(str);
      if (estW(str, cjk, lat) <= maxW) return str;
      let s = str;
      while (s.length > 1 && estW(s + ' …', cjk, lat) > maxW) s = s.slice(0, -1);
      s = s.replace(/[，、：；·,.\s（(的了与和]+$/u, '');
      return s + ' …';
    }

    // ── 事件分类（崩盘/出清 = 语义红框；当前窗口 = 电蓝虚框）──
    const CRASH = new Set(['2009-01', '2009-03', '2012-02', '2018-10', '2022-10', '2019-06']);
    const CURRENT = new Set(['2026-01', '2026-04', '2026-06', '2026-07']);

    // ── 事件牌：估宽 + 贪心分层（放不下就上一层，层数上限 9）──
    const ev = events.map((e, i) => {
      const y = +e.d.slice(0, 4), m = +e.d.slice(5, 7);
      const title = truncTo(e.label, 150, 11.2, 6.4); // serif 700 11px：CJK≈11.2、latin≈6.4
      const w = U.clamp(Math.max(estW(title, 11.2, 6.4) + 18, 64), 64, 172);
      return { e, i, y, m, cx: xYM(y, m), title, w, layer: 0, left: 0 };
    });
    const layerRight = [];
    ev.forEach(p => {
      p.left = U.clamp(p.cx - p.w / 2, L, W - Rm - p.w);
      let l = 0;
      while (l < 9 && layerRight[l] != null && layerRight[l] > p.left - 7) l++;
      p.layer = l;
      layerRight[l] = p.left + p.w;
    });
    const layers = Math.max.apply(null, ev.map(p => p.layer)) + 1;

    // ── 图高 = f（实际层数）──
    const plaqueTopY = l => chartTop + (layers - 1 - l) * layerH;
    const baseY = plaqueTopY(0) + plaqueH + 14 + barMaxH;
    const H = baseY + AXIS_H;

    // ── SVG 骨架 ──
    body.style.overflowX = 'auto'; // <980px：固定 880 宽横向滚动
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'WSTS 年度销售额柱 + 周期阶段带 + 21 个行业事件牌，2005–2026');
    svg.style.cssText = 'width:100%;height:auto;min-width:880px;display:block;';
    body.appendChild(svg);

    function h(tag, attrs, parent) {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(el);
      return el;
    }
    const HALO = 'paint-order:stroke;stroke:#ffffff;stroke-width:4px;stroke-linejoin:round;';
    function txt(parent, x, y, str, o) {
      const t = h('text', {
        x, y, 'text-anchor': o.anchor || 'start',
        'font-family': o.mono ? MONO : SERIF,
        'font-size': o.size || 10,
        'font-weight': o.weight || 400,
        fill: o.fill || PAL.ink,
      }, parent);
      t.setAttribute('style', HALO + (o.ls ? 'letter-spacing:' + o.ls + ';' : ''));
      t.textContent = str;
      return t;
    }

    // 斜纹（2026* 部分年度柱 + 图例）
    const defs = h('defs', {}, svg);
    const pat = h('pattern', { id: 'ht-hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    h('rect', { width: 6, height: 6, fill: '#ffffff' }, pat);
    h('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: PAL.red, 'stroke-width': 1.4, opacity: 0.55 }, pat);

    // 图层顺序：阶段带 → 牌茎 stemLayer → 年度柱 → 事件牌 plaqueLayer → 图例/标签（最后）
    const bandLayer = h('g', {}, svg);
    const stemLayer = h('g', {}, svg);
    const barLayer = h('g', {}, svg);
    const axisLayer = h('g', {}, svg);
    const plaqueLayer = h('g', {}, svg);

    // ── ① 周期阶段带（当前段电蓝 tint；clearing 浅墨 tint；不带语义红）──
    const bandEls = [];
    bands.forEach((b, bi) => {
      const sy = +b.start.slice(0, 4), sm = +b.start.slice(5, 7);
      const ey = +b.end.slice(0, 4), em = +b.end.slice(5, 7);
      const x1 = xYM(sy, sm), x2 = xYM(ey, em, true);
      const fill = b.current ? 'rgba(34,81,255,.09)'
        : b.stage === 'clearing' ? 'rgba(66,86,106,.10)'
        : 'rgba(133,149,166,.07)';
      const r = h('rect', { x: x1, y: 10, width: Math.max(1, x2 - x1), height: baseY - 10, fill, opacity: 0 }, bandLayer);
      bandEls.push({ r, delay: bi * 45 });
      // 带名：mono 小字，上下两排交错 + 短引导线；量宽截断到带宽
      const cx = (x1 + x2) / 2, row = bi % 2, ly = row ? baseY + 58 : baseY + 40;
      h('line', { x1: cx, y1: baseY + 11, x2: cx, y2: ly - 9, stroke: PAL.inkLo, 'stroke-width': 0.7, opacity: 0.5 }, axisLayer);
      txt(axisLayer, cx, ly, truncTo(b.label, Math.max(30, x2 - x1 - 6), 8.5, 5.1),
        { mono: true, size: 8.5, fill: b.current ? PAL.redHi : PAL.inkLo, anchor: 'middle', ls: '.05em' });
    });

    // ── ② 牌茎 + 轴上小圆点（stemLayer，先于柱与牌）──
    const stemEls = ev.map(p => {
      const py = plaqueTopY(p.layer) + plaqueH;
      const col = CRASH.has(p.e.d) ? PAL.neg : CURRENT.has(p.e.d) ? PAL.red : '#93a3b2';
      const stem = h('line', { x1: p.left + p.w / 2, y1: py, x2: p.cx, y2: baseY + 3, stroke: col, 'stroke-width': 1, opacity: 0 }, stemLayer);
      const dot = h('circle', { cx: p.cx, cy: baseY + 3, r: 3, fill: col, stroke: '#ffffff', 'stroke-width': 1.5, opacity: 0 }, stemLayer);
      return { stem, dot, delay: p.i * 55 };
    });

    // ── ③ 年度柱（墨色；2026* 斜纹空心 + *；柱顶数值：负同比语义红）──
    const barEls = annual.map((d, i) => {
      const cx = xYearMid(i);
      const bh = (d.sales || 0) / maxSale * barMaxH;
      const partial = /\*/.test(d.year);
      const g = h('g', { 'data-drill-keep': '', style: 'cursor:pointer;' }, barLayer);
      const rect = h('rect', {
        x: cx - barW / 2, y: baseY, width: barW, height: 0.001,
        fill: partial ? 'url(#ht-hatch)' : PAL.inkMd,
        stroke: partial ? PAL.red : 'none', 'stroke-width': partial ? 1.2 : 0,
      }, g);
      const valFill = partial ? PAL.red : (d.yoy != null && d.yoy < 0 ? PAL.neg : PAL.inkMd);
      const val = txt(g, cx, baseY - bh - 5, (d.sales != null ? d.sales : '—') + (partial ? '*' : ''),
        { mono: true, size: 8.5, fill: valFill, anchor: 'middle' });
      val.setAttribute('opacity', 0);
      let anno = null;
      if (partial) {
        anno = txt(g, cx, baseY - bh - 17, '1–5月 · 部分年度', { mono: true, size: 7.5, fill: PAL.red, anchor: 'middle' });
        anno.setAttribute('opacity', 0);
      }
      const yoyStr = d.yoy == null ? '同比不适用（部分年度，绝不与全年同比混列）'
        : '同比 ' + (d.yoy > 0 ? '+' : '') + d.yoy + '%';
      const tipHtml = '<b>' + d.year + '</b> · $' + d.sales + 'B · ' + yoyStr;
      g.addEventListener('mousemove', e2 => U.showTip(tipHtml, e2.clientX, e2.clientY));
      g.addEventListener('mouseleave', () => { U.hideTip(); rect.setAttribute('fill', partial ? 'url(#ht-hatch)' : PAL.inkMd); });
      g.addEventListener('mouseenter', () => { if (!partial) rect.setAttribute('fill', PAL.ink); });
      g.addEventListener('click', e2 => {
        U.hideTip();
        U.showDrill({
          title: 'WSTS 年销售额 · ' + d.year + '（' + d.months + ' 个月口径）',
          value: '$' + d.sales + 'B',
          delta: d.yoy != null ? d.yoy : undefined,
          sub: '全球半导体销售额（USD bn，WSTS 单一口径 Blue Book）· ' + yoyStr + (d.note ? ' · ' + d.note : ''),
          source: 'WSTS Blue Book（K2，2026-05-31，数据至 2026-05）',
          x: e2.clientX, y: e2.clientY,
        });
      });
      return { rect, val, anno, h: bh, delay: i * 28 };
    });

    // ── 双线时间轴 + 年刻度 ──
    h('line', { x1: L - 6, y1: baseY + 3, x2: W - Rm + 6, y2: baseY + 3, stroke: PAL.ink, 'stroke-width': 1.1 }, axisLayer);
    h('line', { x1: L - 6, y1: baseY + 9, x2: W - Rm + 6, y2: baseY + 9, stroke: PAL.ink, 'stroke-width': 1.1 }, axisLayer);
    annual.forEach((d, i) => {
      if (parseInt(d.year, 10) % 2 !== 0) return;
      const cx = xYearMid(i);
      h('line', { x1: cx, y1: baseY + 9, x2: cx, y2: baseY + 13, stroke: PAL.inkLo, 'stroke-width': 0.8 }, axisLayer);
      txt(axisLayer, cx, baseY + 24, d.year, { mono: true, size: 8.5, fill: PAL.inkLo, anchor: 'middle', ls: '.06em' });
    });

    // ── ④ 事件牌 plaqueLayer（白底墨框小牌：mono 年 + 序号 + serif 粗体一行题）──
    const plaqueEls = ev.map(p => {
      const py = plaqueTopY(p.layer);
      const crash = CRASH.has(p.e.d), cur = CURRENT.has(p.e.d);
      const frameCol = crash ? PAL.neg : cur ? PAL.red : PAL.ink;
      const g = h('g', { 'data-drill-keep': '', style: 'cursor:pointer;', opacity: 0 }, plaqueLayer);
      const rectAttrs = {
        x: p.left, y: py, width: p.w, height: plaqueH, rx: 1.5,
        fill: '#ffffff', stroke: frameCol, 'stroke-width': crash || cur ? 1.4 : 1.1,
      };
      if (cur) rectAttrs['stroke-dasharray'] = '4 3';
      const rect = h('rect', rectAttrs, g);
      txt(g, p.left + 8, py + 12, String(p.y), { mono: true, size: 8, fill: crash ? PAL.neg : cur ? PAL.redHi : PAL.inkLo, ls: '.06em' });
      txt(g, p.left + p.w - 8, py + 12, String(p.i + 1).padStart(2, '0'),
        { mono: true, size: 8, fill: PAL.inkLo, anchor: 'end', ls: '.06em' });
      txt(g, p.left + 8, py + 27, p.title, { size: 11, weight: 700, fill: PAL.ink });
      const kind = crash ? '崩盘 / 政策出清类事件' : cur ? '当前窗口事件（2026）' : '周期里程碑事件';
      g.addEventListener('mousemove', e2 => U.showTip('<b>' + p.e.d + '</b> · ' + p.e.label, e2.clientX, e2.clientY));
      g.addEventListener('mouseleave', () => { U.hideTip(); rect.setAttribute('fill', '#ffffff'); });
      g.addEventListener('mouseenter', () => rect.setAttribute('fill', crash ? '#fdf2f4' : '#f2f6ff'));
      g.addEventListener('click', e2 => {
        U.hideTip();
        const s = p.e.k && srcByK[p.e.k];
        U.showDrill({
          title: '事件 ' + String(p.i + 1).padStart(2, '0') + ' · ' + kind,
          value: p.e.d,
          sub: p.e.label + (p.title !== p.e.label ? '（图内为题记截断，此处为全文）' : ''),
          source: s ? p.e.k + '（' + s.date + '）· ' + s.title : (p.e.src || '队列台账'),
          x: e2.clientX, y: e2.clientY,
        });
      });
      return { g, delay: p.i * 55 };
    });

    // ── ⑤ 图例（最后追加，压在所有图形之上；位于左上空闲区）──
    const lg = h('g', {}, svg);
    const lx = L, ly1 = chartTop + 8, ly2 = chartTop + 26;
    h('rect', { x: lx, y: ly1 - 8, width: 12, height: 10, fill: PAL.inkMd }, lg);
    txt(lg, lx + 17, ly1 + 1, 'WSTS 年销售额（USD bn）', { mono: true, size: 8.5, fill: PAL.inkMd, ls: '.04em' });
    h('rect', { x: lx + 176, y: ly1 - 8, width: 12, height: 10, fill: 'url(#ht-hatch)', stroke: PAL.red, 'stroke-width': 1 }, lg);
    txt(lg, lx + 193, ly1 + 1, '2026* = 1–5 月部分年度', { mono: true, size: 8.5, fill: PAL.inkMd, ls: '.04em' });
    h('rect', { x: lx, y: ly2 - 8, width: 12, height: 10, fill: '#fff', stroke: PAL.neg, 'stroke-width': 1.3 }, lg);
    txt(lg, lx + 17, ly2 + 1, '崩盘 / 政策出清事件', { mono: true, size: 8.5, fill: PAL.inkMd, ls: '.04em' });
    h('rect', { x: lx + 176, y: ly2 - 8, width: 12, height: 10, fill: '#fff', stroke: PAL.red, 'stroke-width': 1.3, 'stroke-dasharray': '3 2' }, lg);
    txt(lg, lx + 193, ly2 + 1, '当前窗口事件（2026）', { mono: true, size: 8.5, fill: PAL.inkMd, ls: '.04em' });

    // ── 入场动画：IntersectionObserver 一次性；reduced-motion 直接完成帧 ──
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function apply(t) {
      bandEls.forEach(b => b.r.setAttribute('opacity', U.smooth(U.clamp((t - b.delay) / 480, 0, 1))));
      barEls.forEach(b => {
        const p = U.smooth(U.clamp((t - b.delay) / 520, 0, 1));
        b.rect.setAttribute('y', baseY - b.h * p);
        b.rect.setAttribute('height', Math.max(0.001, b.h * p));
        b.val.setAttribute('opacity', p);
        if (b.anno) b.anno.setAttribute('opacity', p);
      });
      plaqueEls.forEach(p => {
        const q = U.smooth(U.clamp((t - p.delay) / 420, 0, 1));
        p.g.setAttribute('opacity', q);
        p.g.setAttribute('transform', 'translate(0,' + ((1 - q) * 10).toFixed(2) + ')');
      });
      stemEls.forEach(s => {
        const q = U.smooth(U.clamp((t - s.delay) / 420, 0, 1));
        s.stem.setAttribute('opacity', q * 0.9);
        s.dot.setAttribute('opacity', q);
      });
    }
    function start() {
      if (rm) { apply(1e9); return; }
      const t0 = performance.now(), T = 2200;
      (function tick(now) {
        apply(now - t0);
        if (now - t0 < T) requestAnimationFrame(tick); else apply(1e9);
      })(t0);
    }
    if ('IntersectionObserver' in window && !rm) {
      const io = new IntersectionObserver(es => {
        es.forEach(en => { if (en.isIntersecting) { io.disconnect(); start(); } });
      }, { threshold: 0.2 });
      io.observe(host);
    } else start();
  }
})();

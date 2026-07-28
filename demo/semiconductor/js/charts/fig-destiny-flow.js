/* fig-destiny-flow · §6 队列台账 · P2 时间线命运流（timeline destiny flow）
   数据：RPT.cohort_ledger（16 行：公司/当时角色/窗口/结局/当时证据来源）。
   构图：左列公司名（serif，按窗口分组 + mono kicker）→ 中列生命线（墨色圆头线，
   起点 = 窗口起点）→ 结局年 Bézier 细缎带弯入右列结局牌匾；破产/政策出清 = ✕
   语义红端点；存活线延伸至数据截止右缘（TXN 电蓝加粗 = 锚定主角）。
   危机竖带（2008–09 / 2018–19 / 2022–23，语义红 5% tint）作背景。
   无交易额口径 → 缎带统一细线，宽度不编码规模（图内声明）。 */
(() => {
  const host = document.getElementById('fig-destiny-flow');
  if (!host || !window.U || !window.RPT) return;

  const TITLE = '队列命运流：每轮周期都有公司流向破产、被收购与重整';
  const SUB   = '16 家当时队列按窗口分组 → 结局牌匾 · 死亡 = ✕ 端点 · 危机竖带为背景 · 悬停查看台账行';
  const SRC   = '队列台账（2009–2026 当时发布，来源逐行标注 tier）';

  try { main(); } catch (err) {
    host.innerHTML = '';
    const body = U.frame(host, { title: TITLE, sub: SUB, src: SRC });
    const ph = document.createElement('div');
    ph.className = 'fig-pending';
    ph.textContent = 'FIG-DESTINY-FLOW · 渲染失败：' + (err && err.message ? err.message : err);
    body.appendChild(ph);
  }

  function main() {
    const PAL = U.PAL;
    const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
    const MONO  = 'Menlo, Consolas, monospace';
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const NS = 'http://www.w3.org/2000/svg';
    const ledger = RPT.cohort_ledger;

    // ── 结局归并（确定性关键词归并，桶名即 spec 六牌匾）──
    const BUCKETS = {
      survive_int: { label: '存活（整合方）', color: PAL.red,   cross: false },
      survive_re:  { label: '存活但重组',     color: PAL.inkMd, cross: false },
      bankrupt:    { label: '破产',           color: PAL.neg,   cross: true  },
      reorg:       { label: '破产重整',       color: PAL.ink,   cross: false },
      acquired:    { label: '被收购',         color: PAL.inkLo, cross: false },
      policy:      { label: '政策出清',       color: PAL.neg,   cross: true  },
    };
    function classify(outcome) {
      if (/实质瘫痪|政策出清/.test(outcome)) return 'policy';
      if (/破产重整|Chapter 11/.test(outcome)) return 'reorg';
      if (/^破产/.test(outcome)) return 'bankrupt';
      if (/收购|并入|出售/.test(outcome)) return 'acquired';
      if (/重组|分拆|减记|注资|纾困/.test(outcome)) return 'survive_re';
      return 'survive_int';
    }
    // 从结局/窗口文本提取日期（YYYY 或 YYYY-MM → 小数年）
    function datesOf(text) {
      const out = []; const re = /(\d{4})(?:-(\d{2}))?/g; let m;
      while ((m = re.exec(text))) {
        const y = +m[1];
        if (y < 1990 || y > 2030) continue;
        out.push(y + (m[2] ? (+m[2] - 1) / 12 : 0));
      }
      return out;
    }

    const asOf = (() => { // RPT.meta.as_of '2026-07-21' → 小数年
      const d = datesOf(RPT.meta.as_of)[0];
      const day = +(RPT.meta.as_of.split('-')[2] || 1);
      return d + (day - 1) / 365;
    })();

    const rows = ledger.rows.map(r => {
      const [name, role, win, outcome, src] = r;
      const bucket = classify(outcome);
      const winKey = win.replace(/\s*起各窗口\s*$/, '');
      const winDates = datesOf(win);
      const start = win === '全部窗口' ? 2006 : (winDates[0] ?? 2006);
      const ds = datesOf(outcome);
      let end, events = [];
      if (bucket === 'bankrupt' || bucket === 'policy' || bucket === 'acquired') {
        end = ds.length ? ds[0] : start + 1;
      } else if (bucket === 'reorg') {
        end = ds.length ? ds[ds.length - 1] : start + 1;
      } else { // 存活：生命线延伸至数据截止右缘；结局文本内日期 = 重组/整合事件节点
        end = asOf; events = ds.filter(d => d >= start - 0.01 && d <= asOf);
      }
      return { name, role, win, winKey, outcome, src, bucket, start, end, events };
    });

    // ── 分组（按窗口，kicker = 窗口原文 + N 家）──
    const groupOrder = [];
    const groups = {};
    rows.forEach(r => {
      if (!groups[r.winKey]) { groups[r.winKey] = { key: r.winKey, minStart: r.start, rows: [] }; groupOrder.push(r.winKey); }
      groups[r.winKey].rows.push(r);
      groups[r.winKey].minStart = Math.min(groups[r.winKey].minStart, r.start);
    });
    groupOrder.sort((a, b) => groups[a].minStart - groups[b].minStart || a.localeCompare(b));

    // ── 几何 ──
    const W = 920;
    const x0 = 204, x1 = 648;             // 时间轴区
    const PLAQUE_X = 676, PLAQUE_W = 232; // 右列牌匾
    const ROW_H = 26, KICK_H = 19, TOP = 50;
    const domA = 2006, domB = Math.ceil(asOf * 4) / 4 + 0.2; // 略余量
    const tx = y => x0 + (y - domA) / (domB - domA) * (x1 - x0);

    let cursor = TOP;
    const layout = []; // {type:'kicker'|'row', ...}
    groupOrder.forEach(k => {
      const g = groups[k];
      layout.push({ type: 'kicker', text: k === '全部窗口' ? '全部窗口 · ANCHOR' : `${k} 窗口 · ${g.rows.length} 家`, y: cursor });
      cursor += KICK_H;
      g.rows.forEach(r => { r.y = cursor + ROW_H / 2; layout.push({ type: 'row', row: r, y: cursor }); cursor += ROW_H; });
    });
    const rowsBottom = cursor;
    const axisY = rowsBottom + 16;
    const H = axisY + 48;

    // ── 危机竖带（spec 固定三带）──
    const BANDS = [
      { a: 2008, b: 2010, label: '下行窗口 2008–09' },
      { a: 2018, b: 2020, label: '下行窗口 2018–19' },
      { a: 2022, b: 2024, label: '下行窗口 2022–23' },
    ];

    // ── 牌匾：按流入行均值 y 排序，减少交叉 ──
    const bucketRows = {};
    rows.forEach(r => { (bucketRows[r.bucket] = bucketRows[r.bucket] || []).push(r); });
    const plaques = Object.keys(bucketRows).map(k => {
      const rs = bucketRows[k];
      return { key: k, cfg: BUCKETS[k], rows: rs.sort((a, b) => a.y - b.y), meanY: rs.reduce((s, r) => s + r.y, 0) / rs.length };
    }).sort((a, b) => a.meanY - b.meanY);
    const PH = 56, PGAP = 12;
    let pc = Math.max(TOP + 4, plaques[0].meanY - PH / 2);
    plaques.forEach(p => { p.y = Math.max(pc, p.meanY - PH / 2); pc = p.y + PH + PGAP; });
    const overflow = pc - PGAP - (rowsBottom - 4);
    if (overflow > 0) plaques.forEach(p => { p.y -= overflow; });
    plaques.forEach(p => { // 缎带附着点沿牌匾左缘均布
      p.rows.forEach((r, i) => { r.attachY = p.y + 15 + (p.rows.length > 1 ? i * (PH - 30) / (p.rows.length - 1) : (PH - 30) / 2); });
    });

    // ── SVG 骨架 ──
    const body = U.frame(host, { title: TITLE, sub: SUB, src: SRC });
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('style', 'width:100%;height:auto;display:block');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '16 家半导体公司队列命运流：生命线按窗口分组，流向六类结局牌匾');
    body.appendChild(svg);
    const layer = n => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', n); svg.appendChild(g); return g; };
    const bandLayer = layer('bands'), axisLayer = layer('axis'), lineLayer = layer('lifelines'),
          ribbonLayer = layer('ribbons'), plaqueLayer = layer('plaques'), hitLayer = layer('hits'),
          labelLayer = layer('labels'); // 全部文字最后追加

    const anim = []; // {el, delay, kind}
    function reg(el, delay, kind) { anim.push({ el, delay, kind }); return el; }
    function mk(tag, attrs, parent) {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      parent.appendChild(el); return el;
    }
    function txt(parent, { x, y, s, size = 10, fill = PAL.ink, anchor = 'start', serif = false, weight = 400, spacing, opacity }) {
      const t = mk('text', { x, y, 'text-anchor': anchor, 'font-size': size, fill }, parent);
      t.textContent = s;
      let st = `font-family:${serif ? SERIF : MONO};font-weight:${weight};paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round;`;
      if (spacing != null) st += `letter-spacing:${spacing}px;`;
      if (opacity != null) st += `opacity:${opacity};`;
      t.setAttribute('style', st);
      return t;
    }
    const mctx = document.createElement('canvas').getContext('2d');
    function truncate(s, maxW, font) { // 量宽截断：先剥分隔符再补 " …"
      mctx.font = font;
      if (mctx.measureText(s).width <= maxW) return s;
      let t = s;
      while (t.length && mctx.measureText(t + ' …').width > maxW) t = t.slice(0, -1);
      t = t.replace(/[\s·、，,（(]+$/u, '');
      return t + ' …';
    }

    // ── 危机竖带 ──
    BANDS.forEach((b, i) => {
      const bx = tx(b.a), bw = tx(b.b) - bx;
      const rect = mk('rect', { x: bx, y: TOP - 34, width: bw, height: rowsBottom - TOP + 40, fill: 'rgba(194,47,78,.05)' }, bandLayer);
      const hit = mk('rect', { x: bx, y: TOP - 34, width: bw, height: rowsBottom - TOP + 40, fill: 'rgba(0,0,0,0)', cursor: 'pointer', 'data-drill-keep': '' }, hitLayer);
      const names = rows.filter(r => r.start < b.b && r.end > b.a).map(r => r.name);
      hit.addEventListener('mouseenter', e => U.showTip(`<b>${b.label}</b><br>背景竖带 · 覆盖 ${names.length} 家队列行`, e.clientX, e.clientY));
      hit.addEventListener('mousemove', e => U.showTip(`<b>${b.label}</b><br>背景竖带 · 覆盖 ${names.length} 家队列行`, e.clientX, e.clientY));
      hit.addEventListener('mouseleave', U.hideTip);
      hit.addEventListener('click', e => U.showDrill({
        title: `危机竖带 · ${b.label}`, value: '下行窗口背景',
        sub: `生命线与该窗口相交的队列行：${names.join('、') || '（无）'}。竖带仅为历史背景，不参与归并。`,
        source: SRC, x: e.clientX, y: e.clientY,
      }));
      reg(rect, 0, 'fade');
      b._ly = TOP - 22 + (i % 2) * 12; // 奇偶层交错防碰撞
      b._x = bx;
    });

    // ── 生命线 + 事件节点 + ✕ 端点 ──
    rows.forEach((r, i) => {
      const bcfg = BUCKETS[r.bucket];
      const sx = tx(r.start), ex = tx(r.end);
      const isTXN = /Texas Instruments/.test(r.name);
      const line = mk('line', {
        x1: sx, y1: r.y, x2: ex, y2: r.y,
        stroke: isTXN ? PAL.red : PAL.inkMd, 'stroke-width': isTXN ? 4.5 : 3, 'stroke-linecap': 'round',
      }, lineLayer);
      reg(line, 120 + i * 60, 'grow');
      r.events.forEach(d => {
        const c = mk('circle', { cx: tx(d), cy: r.y, r: 2.6, fill: '#fff', stroke: isTXN ? PAL.red : PAL.inkMd, 'stroke-width': 1.6 }, lineLayer);
        reg(c, 420 + i * 60, 'fade');
      });
      if (bcfg.cross) { // ✕ 语义红端点
        const g = mk('g', { stroke: PAL.neg, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, lineLayer);
        mk('line', { x1: ex - 4.5, y1: r.y - 4.5, x2: ex + 4.5, y2: r.y + 4.5 }, g);
        mk('line', { x1: ex - 4.5, y1: r.y + 4.5, x2: ex + 4.5, y2: r.y - 4.5 }, g);
        reg(g, 500 + i * 60, 'fade');
      }
    });

    // ── 缎带（统一细线：无交易额口径，宽度不编码规模）──
    rows.forEach((r, i) => {
      const bcfg = BUCKETS[r.bucket];
      const sx = tx(r.end) + (bcfg.cross ? 7 : 3), sy = r.y, ex2 = PLAQUE_X, ey2 = r.attachY;
      const dx = Math.max(28, ex2 - sx);
      const p = mk('path', {
        d: `M ${sx} ${sy} C ${sx + dx * 0.45} ${sy}, ${ex2 - dx * 0.45} ${ey2}, ${ex2} ${ey2}`,
        fill: 'none', stroke: bcfg.color, 'stroke-width': 2, opacity: 0.55,
      }, ribbonLayer);
      reg(p, 620 + i * 45, 'draw');
    });

    // ── 牌匾（mono caps 名 + 左色条 + ×流入数；raise 到缎带之上）──
    plaques.forEach((p, i) => {
      const g = mk('g', {}, plaqueLayer);
      reg(g, 1000 + i * 90, 'fade');
      mk('rect', { x: PLAQUE_X, y: p.y, width: PLAQUE_W, height: PH, fill: '#fff', stroke: PAL.line, 'stroke-width': 1.2, rx: 3 }, g);
      mk('rect', { x: PLAQUE_X, y: p.y, width: 4.5, height: PH, fill: p.cfg.color }, g);
      p._g = g;
    });

    // ── 时间轴 ──
    mk('line', { x1: x0, y1: axisY, x2: x1, y2: axisY, stroke: PAL.ink, 'stroke-width': 1.1 }, axisLayer);
    for (let y = 2006; y <= 2026; y += 2) {
      mk('line', { x1: tx(y), y1: axisY, x2: tx(y), y2: axisY + 4.5, stroke: PAL.inkMd, 'stroke-width': 1 }, axisLayer);
    }
    const asX = tx(asOf); // 数据截止虚线
    const asLine = mk('line', { x1: asX, y1: TOP - 30, x2: asX, y2: axisY, stroke: PAL.red, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.55 }, axisLayer);
    reg(asLine, 900, 'fade');

    // ── 命中区（公司名 + 生命线整行）──
    rows.forEach(r => {
      const hit = mk('rect', {
        x: 4, y: r.y - ROW_H / 2 + 1, width: PLAQUE_X - 10, height: ROW_H - 2,
        fill: 'rgba(0,0,0,0)', cursor: 'pointer', 'data-drill-keep': '',
      }, hitLayer);
      const bcfg = BUCKETS[r.bucket];
      const tipHtml = `<b>${r.name}</b><br>${r.role}<br>窗口 ${r.win} → ${bcfg.label}${bcfg.cross ? ' ✕' : ''}`;
      hit.addEventListener('mouseenter', e => U.showTip(tipHtml, e.clientX, e.clientY));
      hit.addEventListener('mousemove', e => U.showTip(tipHtml, e.clientX, e.clientY));
      hit.addEventListener('mouseleave', U.hideTip);
      hit.addEventListener('click', e => U.showDrill({
        title: `${r.name} · ${r.win}`,
        value: bcfg.label + (bcfg.cross ? ' ✕' : ''),
        sub: `${r.outcome} ｜ 当时角色：${r.role} ｜ 生命线：${Math.round(r.start)} → ${r.end >= asOf - 0.01 ? '2026-07（数据截止）' : r.end.toFixed(1)}`,
        source: `${r.src} · 队列台账`,
        x: e.clientX, y: e.clientY,
      }));
    });
    plaques.forEach(p => {
      const hit = mk('rect', { x: PLAQUE_X, y: p.y, width: PLAQUE_W, height: PH, fill: 'rgba(0,0,0,0)', cursor: 'pointer', 'data-drill-keep': '' }, hitLayer);
      hit.addEventListener('mouseenter', e => U.showTip(`<b>${p.cfg.label}${p.cfg.cross ? ' ✕' : ''}</b> · ${p.rows.length} 家流入`, e.clientX, e.clientY));
      hit.addEventListener('mousemove', e => U.showTip(`<b>${p.cfg.label}${p.cfg.cross ? ' ✕' : ''}</b> · ${p.rows.length} 家流入`, e.clientX, e.clientY));
      hit.addEventListener('mouseleave', U.hideTip);
      hit.addEventListener('click', e => U.showDrill({
        title: `结局牌匾 · ${p.cfg.label}`,
        value: `× ${p.rows.length} 家`,
        sub: `流入：${p.rows.map(r => r.name).join('、')}。逐行台账（窗口/当时角色/结局/来源）点击左侧生命线查看。`,
        source: SRC, x: e.clientX, y: e.clientY,
      }));
    });

    // ── 文字层（最后追加：后画的线不戳穿先画的字）──
    layout.forEach(item => {
      if (item.type === 'kicker') {
        const t = txt(labelLayer, { x: 8, y: item.y + 13, s: item.text.toUpperCase(), size: 9, fill: PAL.inkLo, spacing: 1.2 });
        reg(t, 200, 'fade');
      } else {
        const r = item.row;
        const isTXN = /Texas Instruments/.test(r.name);
        const nm = txt(labelLayer, {
          x: 8, y: r.y + 4.5, s: r.name, size: 13, serif: true, weight: isTXN ? 700 : 400,
          fill: isTXN ? PAL.red : PAL.ink,
        });
        reg(nm, 160, 'fade');
        const by = txt(labelLayer, { x: tx(r.start) + 2, y: r.y - 8, s: String(Math.round(r.start)), size: 8.5, fill: PAL.inkLo, spacing: 0.8 });
        reg(by, 300, 'fade');
      }
    });
    // TXN 锚定注记（存活注记放线下方）
    const txnRow = rows.find(r => /Texas Instruments/.test(r.name));
    if (txnRow) reg(txt(labelLayer, { x: tx(asOf) - 2, y: txnRow.y + 14, s: '锚定 · 整合方', size: 8.5, fill: PAL.red, anchor: 'end', spacing: 0.8 }), 1200, 'fade');
    // 危机带标签（奇偶层交错）
    BANDS.forEach(b => reg(txt(labelLayer, { x: b._x + 3, y: b._ly, s: b.label, size: 8.5, fill: PAL.neg, spacing: 0.6, opacity: 0.85 }), 400, 'fade'));
    // 牌匾文字
    plaques.forEach(p => {
      const g = p._g;
      const name = p.cfg.label + (p.cfg.cross ? ' ✕' : '');
      const t1 = txt(g, { x: PLAQUE_X + 13, y: p.y + 20, s: name.toUpperCase(), size: 10.5, fill: PAL.ink, weight: 700, spacing: 1.4 });
      const t2 = txt(g, { x: PLAQUE_X + PLAQUE_W - 10, y: p.y + 21, s: `×${p.rows.length}`, size: 13, fill: p.cfg.color, anchor: 'end', weight: 700 });
      const list = truncate(p.rows.map(r => r.name).join(' · '), PLAQUE_W - 24, `10px ${SERIF}`);
      txt(g, { x: PLAQUE_X + 13, y: p.y + 38, s: list, size: 10, serif: true, fill: PAL.inkLo });
      txt(g, { x: PLAQUE_X + 13, y: p.y + 50, s: '点击查看名单与台账', size: 8, fill: PAL.inkLo, spacing: 0.8, opacity: 0.8 });
      [t1, t2].forEach(t => reg(t, 1100, 'fade'));
    });
    // 轴刻度 + 数据截止注
    for (let y = 2006; y <= 2026; y += 2) txt(labelLayer, { x: tx(y), y: axisY + 16, s: String(y), size: 9, fill: PAL.inkLo, anchor: 'middle', spacing: 0.8 });
    reg(txt(labelLayer, { x: asX, y: TOP - 36, s: `数据截止 ${RPT.meta.as_of}`, size: 8.5, fill: PAL.red, anchor: 'end', spacing: 0.6 }), 1100, 'fade');
    // 图例行：机制说明（缎带细线口径 + ✕ 语义）
    txt(labelLayer, {
      x: x0, y: axisY + 34,
      s: '电蓝粗线 = 锚定 TXN · ✕ = 破产 / 政策出清（语义红）· 缎带统一细线：台账无交易额口径，宽度不编码规模',
      size: 9, fill: PAL.inkLo, spacing: 0.4,
    });

    // ── 入场动画：生命线生长 → 缎带描画 → 牌匾/标签淡入；reduced-motion 直接完成帧 ──
    if (!RM) {
      anim.forEach(a => {
        const el = a.el;
        if (a.kind === 'grow') {
          const len = Math.hypot(+el.getAttribute('x2') - +el.getAttribute('x1'), 0) || 1;
          el.style.strokeDasharray = len; el.style.strokeDashoffset = len;
          el.style.transition = `stroke-dashoffset .8s cubic-bezier(.4,0,.2,1) ${a.delay}ms`;
        } else if (a.kind === 'draw') {
          let len = 300; try { len = el.getTotalLength(); } catch (_) {}
          el.style.strokeDasharray = len; el.style.strokeDashoffset = len;
          el.style.transition = `stroke-dashoffset .7s ease ${a.delay}ms`;
        } else {
          // 捕获目标透明度（内联 style 或 opacity 属性），再归零
          const sm = (el.getAttribute('style') || '').match(/opacity:([\d.]+)/);
          a.target = sm ? +sm[1] : (el.getAttribute('opacity') != null ? +el.getAttribute('opacity') : 1);
          el.style.opacity = 0;
          el.style.transition = `opacity .55s ease ${a.delay}ms`;
        }
      });
      const play = () => requestAnimationFrame(() => requestAnimationFrame(() => {
        anim.forEach(a => {
          if (a.kind === 'fade') a.el.style.opacity = a.target;
          else a.el.style.strokeDashoffset = 0;
        });
      }));
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => {
          es.forEach(e => { if (e.isIntersecting) { play(); io.disconnect(); } });
        }, { threshold: 0.18 });
        io.observe(svg);
      } else play();
    }
  }
})();

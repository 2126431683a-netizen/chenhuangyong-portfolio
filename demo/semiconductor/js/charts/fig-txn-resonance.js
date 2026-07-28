/* fig-txn-resonance · §3 签名图 · CHARTS.md P20 波形链（双族共振版）
   双族真实序列：TXN 营收（USD mn，电蓝，领先/同步族）× 库存天数（天，墨色，滞后族）
   + 拐点对滞后箭头 + 阶段底部环节点 + 当前共振环节点（脉冲）+ 末端预期虚线段（非预测）。
   数据一律读 window.RPT.txn_quarterly / stage_bands；null 按缺口画（语义红斜纹 + [TBD]），禁止插值。
   规格：SECTION_PLAN.md ③；图案：CHARTS.md P20；键表：DATA_KEYS.md。 */
(() => {
  const host = document.getElementById('fig-txn-resonance');
  if (!host) return;

  const fail = (msg) => {
    try {
      host.innerHTML = '';
      const b = U.frame(host, { title: '营收 + 库存天数双族共振', sub: '模块渲染异常', src: '' });
      const d = document.createElement('div');
      d.className = 'fig-pending';
      d.textContent = 'FIG-TXN-RESONANCE · 渲染异常：' + msg;
      b.appendChild(d);
    } catch (e) { /* 兜底不抛全局错 */ }
  };

  try {
    if (!window.U || !window.RPT || !window.d3 || !RPT.txn_quarterly) throw new Error('依赖缺失（U/RPT/d3）');

    const body = U.frame(host, {
      title: '营收 + 库存天数双族共振：复苏已确认、深度仍不足',
      sub:   '营收（USD mn，电蓝）× 库存天数（天，墨色）· 库存见顶滞后 GM/营收 1–3 季 · 缺口以红纹呈现',
      src:   'SEC EDGAR XBRL（K7）· 库存天数为衍生值（期末库存/季度 COGS × 91.25）',
    });

    // ── 常量：固定 viewBox 逻辑分辨率（铁律 #3），字体串与 CSS 一致（铁律 #5）──
    const W = 940, H = 580;
    const M = { t: 52, r: 66, b: 40, l: 64 };
    const X0 = M.l, X1 = W - M.r, Y0 = M.t, Y1 = H - M.b;
    const SERIF = '"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif';
    const MONO  = 'Menlo, Consolas, monospace';
    const P = U.PAL;
    const BLUE = P.red, BLUE_D = P.redHi, NEG = P.neg; // PAL.red = 电蓝 #2251ff（历史槽名）；语义红 = PAL.neg
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const K7 = 'SEC EDGAR XBRL companyconcept（K7，CIK 0000097476，拉取 2026-07-21）';
    const K5 = 'TI Q1\'26 财报（K5，2026-04-22）';

    // ── 数据 ──
    const qs = RPT.txn_quarterly;
    const qDate = q => new Date(+q.slice(0, 4), (+q.slice(5) - 1) * 3 + 1, 15); // 季度中点
    const data = qs.map(d => ({ ...d, t: qDate(d.q) }));
    const byQ = new Map(data.map(d => [d.q, d]));
    const yoyOf = (d) => {
      const prev = byQ.get((+d.q.slice(0, 4) - 1) + d.q.slice(4));
      return (prev && prev.revenue != null && d.revenue != null) ? (d.revenue / prev.revenue - 1) * 100 : null;
    };
    const revValid = data.filter(d => d.revenue != null);
    const invValid = data.filter(d => d.inv_days != null);
    const meanRev = d3.mean(revValid, d => d.revenue);
    const meanInv = d3.mean(invValid, d => d.inv_days);
    // 孤立有效点（前后皆 null，defined() 画不出）：如实画点，不连线
    const isolated = (key) => data.filter((d, i) => d[key] != null &&
      !(i > 0 && data[i - 1][key] != null) && !(i < data.length - 1 && data[i + 1][key] != null));

    // ── 比例尺（固定坐标系）──
    const x  = d3.scaleTime().domain([new Date(2006, 0, 1), new Date(2027, 5, 1)]).range([X0, X1]);
    const yR = d3.scaleLinear().domain([1800, 5500]).range([Y1, Y0]);
    const yI = d3.scaleLinear().domain([40, 270]).range([Y1, Y0]);

    const svg = d3.select(body).append('svg')
      .attr('viewBox', `0 0 ${W} ${H}`)
      .attr('role', 'img')
      .attr('aria-label', 'TXN 营收与库存天数双族波形链，2006 至 2026，库存见顶滞后营收见底一至三季')
      .style('width', '100%').style('height', 'auto').style('display', 'block');

    // ── defs：缺口斜纹（语义红）+ 箭头 ──
    const defs = svg.append('defs');
    const hatch = defs.append('pattern')
      .attr('id', 'txnres-gap-hatch').attr('patternUnits', 'userSpaceOnUse')
      .attr('width', 7).attr('height', 7).attr('patternTransform', 'rotate(45)');
    hatch.append('rect').attr('width', 7).attr('height', 7).attr('fill', 'rgba(194,47,78,.07)');
    hatch.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 7)
      .attr('stroke', NEG).attr('stroke-width', 1.1).attr('opacity', .55);
    defs.append('marker').attr('id', 'txnres-arr')
      .attr('viewBox', '0 0 10 10').attr('refX', 8).attr('refY', 5)
      .attr('markerWidth', 6.5).attr('markerHeight', 6.5).attr('orient', 'auto-start-reverse')
      .append('path').attr('d', 'M0 0 L10 5 L0 10 z').attr('fill', P.inkMd);

    // 文字助手：paint-order 纸色描边 ≥4px（铁律 #6），文字层最后追加
    const txt = (g, x_, y_, str, opt = {}) => {
      const t = g.append('text')
        .attr('x', x_).attr('y', y_)
        .attr('text-anchor', opt.anchor || 'start')
        .attr('font-family', opt.mono ? MONO : SERIF)
        .attr('font-size', opt.size || 11)
        .attr('font-weight', opt.bold ? 700 : 400)
        .attr('fill', opt.fill || P.ink)
        .text(str);
      if (!opt.bare) t.style('paint-order', 'stroke').style('stroke', '#fff')
        .style('stroke-width', (opt.stroke || 4) + 'px').style('stroke-linejoin', 'round');
      else t.style('paint-order', 'stroke').style('stroke', '#fff') // 铁律 #6：小字同样描边（3px）
        .style('stroke-width', '3px').style('stroke-linejoin', 'round');
      if (opt.ls) t.attr('letter-spacing', opt.ls);
      return t;
    };
    // 可点击下钻包装（交互三件套：click → drill，hover → tip，data-drill-keep）
    const clickable = (sel, drill, tipHtml) => {
      sel.attr('data-drill-keep', '').style('cursor', 'pointer')
        .on('click', (e) => {
          e.stopPropagation();
          U.showDrill({ ...drill, x: e.clientX, y: e.clientY });
        });
      if (tipHtml) sel.on('mousemove', (e) => U.showTip(tipHtml, e.clientX, e.clientY))
        .on('mouseleave', () => U.hideTip());
      return sel;
    };

    // ══ 图层顺序：阶段带 → 网格/轴 → 缺口 → 均值线 → 双波 → 滞后箭头 → 悬停点 → 环节点 → 文字 ══
    const gBands  = svg.append('g');
    const gGrid   = svg.append('g');
    const gGaps   = svg.append('g');
    const gMean   = svg.append('g');
    const gLines  = svg.append('g');
    const gArrows = svg.append('g');
    const gHit    = svg.append('g');
    const gRings  = svg.append('g');
    const gText   = svg.append('g');

    // ── 周期阶段带（衬底；current 段电蓝 tint + 虚线框）──
    const STAGE_ZH = { clearing: '出清', re_expansion: '再扩张', early_recovery: '早复苏 · 当前' };
    const bandEls = [];
    (RPT.stage_bands || []).forEach((b, i) => {
      const bx0 = Math.max(x(new Date(+b.start.slice(0, 4), +b.start.slice(5) - 1, 1)), X0);
      const bx1 = Math.min(x(new Date(+b.end.slice(0, 4), +b.end.slice(5), 1)), X1);
      if (bx1 <= bx0) return;
      const fill = b.current ? 'rgba(34,81,255,.09)'
        : b.stage === 'clearing' ? 'rgba(5,28,44,.055)' : 'rgba(34,81,255,.05)';
      const r = gBands.append('rect')
        .attr('x', bx0).attr('y', Y0).attr('width', bx1 - bx0).attr('height', Y1 - Y0)
        .attr('fill', fill);
      if (b.current) r.attr('stroke', 'rgba(34,81,255,.4)').attr('stroke-dasharray', '4 3');
      bandEls.push(r);
      if (bx1 - bx0 > 34) {
        const lab = txt(gBands, (bx0 + bx1) / 2, Y0 + (i % 2 ? 22 : 8) + 6,
          STAGE_ZH[b.stage] || b.label, {
            anchor: 'middle', size: 9.5, fill: b.current ? BLUE_D : P.inkLo,
            bold: !!b.current, mono: false,
          });
        bandEls.push(lab);
      }
    });

    // ── 网格 + 双轴（mono 小字：左轴营收 USD mn，右轴库存天数 天）──
    [2000, 3000, 4000, 5000].forEach(v => {
      gGrid.append('line').attr('x1', X0).attr('x2', X1).attr('y1', yR(v)).attr('y2', yR(v))
        .attr('stroke', P.lineLo).attr('stroke-width', 1);
      txt(gGrid, X0 - 8, yR(v) + 3, String(v), { anchor: 'end', mono: true, size: 9, fill: P.inkLo, bare: true });
    });
    [60, 110, 160, 210, 260].forEach(v => {
      txt(gGrid, X1 + 8, yI(v) + 3, String(v), { anchor: 'start', mono: true, size: 9, fill: P.inkLo, bare: true });
    });
    txt(gGrid, X0 - 8, Y0 - 2, 'USD MN', { anchor: 'end', mono: true, size: 8, fill: P.inkLo, bare: true, ls: '1px' });
    txt(gGrid, X1 + 8, Y0 - 2, '天', { anchor: 'start', mono: true, size: 8, fill: P.inkLo, bare: true });
    // x 轴年份
    gGrid.append('line').attr('x1', X0).attr('x2', X1).attr('y1', Y1).attr('y2', Y1)
      .attr('stroke', P.line).attr('stroke-width', 1);
    [2006, 2009, 2012, 2015, 2018, 2021, 2024, 2026].forEach(yr => {
      const xx = x(new Date(yr, 0, 1));
      gGrid.append('line').attr('x1', xx).attr('x2', xx).attr('y1', Y1).attr('y2', Y1 + 4)
        .attr('stroke', P.line).attr('stroke-width', 1);
      txt(gGrid, xx, Y1 + 16, String(yr), { anchor: 'middle', mono: true, size: 9, fill: P.inkLo, bare: true });
    });

    // ── 缺口（null 不插值：语义红斜纹 + [TBD]；缺口段断线由 defined() 保证）──
    // ① XBRL 前空白：营收 2006Q1–2008Q1，库存天数 2006Q1–2008Q3
    const gap1x1 = x(new Date(2008, 9, 1)); // 2008-10，库存天数自 2008Q4 起有数
    const gap1 = gGaps.append('rect')
      .attr('x', X0).attr('y', Y0).attr('width', gap1x1 - X0).attr('height', Y1 - Y0)
      .attr('fill', 'url(#txnres-gap-hatch)');
    const gap1Lab = txt(gText, X0 + 8, Y0 + 48, 'XBRL 前空白 [TBD]', { size: 10.5, fill: NEG, bold: true });
    clickable(gap1Lab, {
      title: '数据缺口 · XBRL 前空白', value: '[TBD]',
      sub: '营收 2006Q1–2008Q1、库存天数 2006Q1–2008Q3 全缺：SEC XBRL companyconcept 覆盖起点之前的序列空白。缺口按红纹呈现，未做插值。',
      source: K7,
    }, 'XBRL 覆盖前空白 · 点击下钻');
    clickable(gap1, {
      title: '数据缺口 · XBRL 前空白', value: '[TBD]',
      sub: '营收缺至 2008Q1、库存天数缺至 2008Q3（XBRL 前）。',
      source: K7,
    }, 'XBRL 前空白 [TBD]');
    // ② 单点缺口：2009Q1 库存天数（底部细条 + ?）
    const q2009 = byQ.get('2009Q1');
    const gap2 = gGaps.append('rect')
      .attr('x', x(q2009.t) - 5).attr('y', Y1 - 12).attr('width', 10).attr('height', 12)
      .attr('fill', 'url(#txnres-gap-hatch)').attr('stroke', NEG).attr('stroke-width', .5);
    clickable(gap2, {
      title: '数据缺口 · 2009Q1 库存天数', value: '? [TBD]',
      sub: '2009Q1 期末库存单点缺失，库存天数序列在此断开（2008Q4 = 90 天为孤立点，未连线插值）。',
      source: K7,
    }, '2009Q1 库存天数 ? [TBD]');
    // ③ 2026Q2 未发布（底部细条 + 标注）
    const q262 = byQ.get('2026Q2');
    const gap3 = gGaps.append('rect')
      .attr('x', x(new Date(2026, 3, 1))).attr('y', Y1 - 12)
      .attr('width', x(new Date(2026, 6, 1)) - x(new Date(2026, 3, 1))).attr('height', 12)
      .attr('fill', 'url(#txnres-gap-hatch)').attr('stroke', NEG).attr('stroke-width', .5);
    const gap3Lab = txt(gText, X1 - 4, Y1 - 32, '2026Q2 未发布 [TBD]', { anchor: 'end', size: 10, fill: NEG });
    clickable(gap3Lab, {
      title: '数据缺口 · 2026Q2', value: '[TBD]',
      sub: 'TXN 2026Q2 财报尚未发布（截至 2026-07-21），营收与库存天数整行缺失；末端走势以「预期段」虚线另行声明，非实际值。',
      source: K7,
    }, '2026Q2 未发布 [TBD]');
    clickable(gap3, {
      title: '数据缺口 · 2026Q2', value: '[TBD]',
      sub: '2026Q2 未发布（截至 2026-07-21）。', source: K7,
    }, '2026Q2 未发布 [TBD]');

    // ── 各自均值虚线（零线注：各自均值，相位示意）──
    [[meanRev, yR], [meanInv, yI]].forEach(([m, ys]) => {
      gMean.append('line').attr('x1', X0).attr('x2', X1).attr('y1', ys(m)).attr('y2', ys(m))
        .attr('stroke', P.inkLo).attr('stroke-width', .8).attr('stroke-dasharray', '2 4').attr('opacity', .55);
    });
    txt(gText, X0 + 8, yR(meanRev) - 8, '水平虚线 = 各自均值 · 仅示意相位', { mono: true, size: 8, fill: P.inkLo, ls: '.5px' });

    // ── 双波（营收 = 电蓝实线；库存天数 = 墨色实线；null 断线不插值）──
    const lineRev = d3.line().defined(d => d.revenue != null).x(d => x(d.t)).y(d => yR(d.revenue)).curve(d3.curveMonotoneX);
    const lineInv = d3.line().defined(d => d.inv_days != null).x(d => x(d.t)).y(d => yI(d.inv_days)).curve(d3.curveMonotoneX);
    const pathRev = gLines.append('path').datum(data).attr('d', lineRev)
      .attr('fill', 'none').attr('stroke', BLUE).attr('stroke-width', 2.4)
      .attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
    const pathInv = gLines.append('path').datum(data).attr('d', lineInv)
      .attr('fill', 'none').attr('stroke', P.ink).attr('stroke-width', 1.8)
      .attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round').attr('opacity', .88);
    // 孤立有效点（2008Q4 库存 90 天）：画点不连线
    isolated('inv_days').forEach(d => {
      gLines.append('circle').attr('cx', x(d.t)).attr('cy', yI(d.inv_days)).attr('r', 2.6)
        .attr('fill', P.ink);
    });
    isolated('revenue').forEach(d => {
      gLines.append('circle').attr('cx', x(d.t)).attr('cy', yR(d.revenue)).attr('r', 2.6)
        .attr('fill', BLUE);
    });

    // ── 末端预期段：库存回落至 ~200 天以下（空心 + 虚线 + 图例声明「预期段不是预测」）──
    const q261 = byQ.get('2026Q1');
    const expEnd = { t: new Date(2026, 9, 15), v: 198 }; // 阈值锚 ~200 天以下（升级触发器），非预测值
    const expLine = gLines.append('line')
      .attr('x1', x(q261.t)).attr('y1', yI(q261.inv_days))
      .attr('x2', x(expEnd.t)).attr('y2', yI(200))
      .attr('stroke', P.inkMd).attr('stroke-width', 1.4).attr('stroke-dasharray', '4 4').attr('opacity', .7);
    const expDot = gLines.append('circle')
      .attr('cx', x(expEnd.t)).attr('cy', yI(200)).attr('r', 4.5)
      .attr('fill', '#fff').attr('stroke', P.inkMd).attr('stroke-width', 1.4).attr('stroke-dasharray', '2 2');

    // ── 拐点对滞后箭头（斜虚线：库存见顶 ⇒ 营收见底/复苏，滞后 ≈ 1–3 季）──
    const arrows = [
      { from: [x(byQ.get('2008Q4').t), yI(90)], to: [x(byQ.get('2009Q1').t), yR(2086)], id: '2008Q4→2009Q1' },
      { from: [x(byQ.get('2016Q1').t), yI(139.7)], to: [x(byQ.get('2016Q3').t), yR(3675)], id: '2016Q1→2016Q3' },
      { from: [x(byQ.get('2024Q1').t), yR(3661)], to: [x(byQ.get('2024Q4').t), yI(244)], id: '2024Q1→2024Q4' },
    ];
    const arrowEls = arrows.map(a => {
      const ln = gArrows.append('line')
        .attr('x1', a.from[0]).attr('y1', a.from[1]).attr('x2', a.to[0]).attr('y2', a.to[1])
        .attr('stroke', P.inkMd).attr('stroke-width', 1.3).attr('stroke-dasharray', '5 4')
        .attr('marker-end', 'url(#txnres-arr)').attr('opacity', .85);
      clickable(ln, {
        title: '滞后结构 · 拐点对 ' + a.id, value: '≈ 1–3 季',
        sub: '库存天数（滞后族）拐点滞后于营收（领先/同步族）：2008Q4 库存见顶→2009Q1 营收见底（≈1 季）；2016Q1 库存 139.7 天见顶→营收复苏（≈2 季）；2024Q1 营收见底→2024Q4 库存 244 天才见顶（≈3 季）。',
        source: K7,
      }, '拐点对 · 点击下钻');
      ln.attr('data-tip', a.id);
      return ln;
    });

    // ── 悬停/下钻：每一季度有效点（透明热区，全部数字可下钻）──
    const fmtM = v => '$' + Math.round(v).toLocaleString('en-US') + 'M';
    const drillFor = (d, key) => {
      const yoy = yoyOf(d);
      const isInv = key === 'inv_days';
      return {
        title: `TXN ${d.q} · ${isInv ? '库存天数' : '营收'}`,
        value: isInv ? d.inv_days.toFixed(1) + ' 天' : fmtM(d.revenue),
        delta: !isInv && yoy != null ? yoy : undefined,
        sub: `${d.q}：营收 ${d.revenue != null ? fmtM(d.revenue) : '—'} · 库存天数 ${d.inv_days != null ? d.inv_days.toFixed(1) + ' 天' : '? [TBD]'}${yoy != null ? ` · 营收 YoY ${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}%` : ''}。库存天数 = 期末库存 / 季度 COGS × 91.25（衍生值）。`,
        source: d.q === '2026Q1' ? K7 + ' · ' + K5 : K7,
      };
    };
    revValid.forEach(d => {
      const c = gHit.append('circle').attr('cx', x(d.t)).attr('cy', yR(d.revenue)).attr('r', 8)
        .attr('fill', '#fff').attr('opacity', 0);
      clickable(c, drillFor(d, 'revenue'),
        `${d.q} · 营收 ${fmtM(d.revenue)}${d.inv_days != null ? ` · 库存 ${d.inv_days.toFixed(1)} 天` : ''}`);
    });
    invValid.forEach(d => {
      const c = gHit.append('circle').attr('cx', x(d.t)).attr('cy', yI(d.inv_days)).attr('r', 7)
        .attr('fill', '#fff').attr('opacity', 0);
      clickable(c, drillFor(d, 'inv_days'),
        `${d.q} · 库存 ${d.inv_days.toFixed(1)} 天 · 营收 ${d.revenue != null ? fmtM(d.revenue) : '—'}`);
    });

    // ── 阶段底部环节点（实心 = 已发生；当前 2026Q1 电蓝 + 脉冲）──
    const bottoms = [
      { q: '2009Q1', lab: null },                                   // 2009 底由 A1 读数标注承担
      { q: '2016Q1', lab: '2016 底', anchor: 'middle', dx: 0, dy: 23 },
      { q: '2019Q4', lab: '2019 底', anchor: 'middle', dx: 0, dy: 23 },
      { q: '2023Q4', lab: '2023 底', anchor: 'end', dx: -6, dy: 24 },
    ];
    const ringEls = [];
    bottoms.forEach(({ q, lab, anchor, dx, dy }) => {
      const d = byQ.get(q);
      const cx = x(d.t), cy = yR(d.revenue);
      const drill = {
        title: `阶段底部环 · ${q}`, value: fmtM(d.revenue),
        delta: yoyOf(d) ?? undefined,
        sub: `${q} 营收周期底部 ${fmtM(d.revenue)}${d.inv_days != null ? `；库存天数 ${d.inv_days.toFixed(1)} 天` : '；库存天数 [TBD]'}。四个底部环（2009 / 2016 / 2019 / 2023）标记 TXN 轨已发生的周期拐点，均为事后确认，非当时预测。`,
        source: K7,
      };
      const tip = `${q} 底部环 · 点击下钻`;
      const g = gRings.append('g');
      g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 6.5)
        .attr('fill', '#fff').attr('stroke', P.ink).attr('stroke-width', 2.2);
      g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 2.2).attr('fill', P.ink);
      ringEls.push(g);
      clickable(g, drill, tip);
      if (lab) { // 环节点标签纸色描边防压线（spec ③）
        const lt = txt(gText, cx + dx, cy + dy, lab, { anchor, size: 10, fill: P.inkMd });
        clickable(lt, drill, tip);
      }
    });
    // 当前共振环节点：2026Q1 电蓝 + 脉冲环
    const cur = gRings.append('g');
    cur.append('circle').attr('cx', x(q261.t)).attr('cy', yR(q261.revenue)).attr('r', 7.5)
      .attr('fill', '#fff').attr('stroke', BLUE).attr('stroke-width', 2.6);
    cur.append('circle').attr('cx', x(q261.t)).attr('cy', yR(q261.revenue)).attr('r', 2.8).attr('fill', BLUE);
    if (!RM) {
      const pulse = cur.append('circle')
        .attr('cx', x(q261.t)).attr('cy', yR(q261.revenue)).attr('r', 7.5)
        .attr('fill', 'none').attr('stroke', BLUE).attr('stroke-width', 1.4);
      pulse.append('animate').attr('attributeName', 'r').attr('from', 7.5).attr('to', 19)
        .attr('dur', '1.8s').attr('repeatCount', 'indefinite');
      pulse.append('animate').attr('attributeName', 'opacity').attr('from', .65).attr('to', 0)
        .attr('dur', '1.8s').attr('repeatCount', 'indefinite');
    }
    clickable(cur, {
      title: '当前共振环 · 2026Q1', value: fmtM(q261.revenue), delta: yoyOf(q261),
      sub: 'early_recovery 双族共振证据：营收同比连续为正（近五季 +11.1 / +16.4 / +14.2 / +10.4 / +18.6%）且 GM 企稳 58.0%；库存天数自 244 天峰值回落至 211.5 天但仍高于 ~200 天升级触发线 → 复苏已确认、深度仍不足。',
      source: K7 + ' · ' + K5,
    }, '2026Q1 当前共振环 · 点击下钻');

    // ── 文字层（最后追加：后画的线不戳字；碰撞经几何估算布置 + 纸色描边兜底）──
    // A1 2009Q1 营收见底
    const a1 = txt(gText, x(byQ.get('2009Q1').t), yR(2086) + 19, '2,086 · 20 年最低', { anchor: 'middle', size: 11.5, bold: true, fill: BLUE_D });
    clickable(a1, {
      title: '2009Q1 · 营收见底', value: fmtM(2086),
      sub: '20 年序列最低点（宏观清算底）；GM 同季见底 38.6%（见 fig-txn-gm）；库存天数前一季度 2008Q4 已先见顶 90 天 → 滞后 ≈1 季。',
      source: K7,
    }, '2009Q1 营收 2,086 · 点击下钻');
    // A2 2016Q1 库存见顶
    const a2 = txt(gText, x(byQ.get('2016Q1').t) - 8, yI(139.7) - 12, '139.7 天 · 库存见顶', { anchor: 'end', size: 11, bold: true });
    clickable(a2, {
      title: '2016Q1 · 库存天数见顶', value: '139.7 天',
      sub: '库存天数见顶领先营收复苏约 2 季——滞后族拐点确认 2015–16 库存下行结束，随后 2016Q3 营收回升至 3,675。',
      source: K7,
    }, '2016Q1 库存 139.7 天 · 点击下钻');
    // A3 2024Q4 库存 20 年最高
    const a3 = txt(gText, x(byQ.get('2024Q4').t) - 8, yI(244) - 14, '244 天 · 20 年最高', { anchor: 'end', size: 11.5, bold: true, fill: NEG });
    clickable(a3, {
      title: '2024Q4 · 库存天数 20 年最高', value: '244 天',
      sub: '去库存最深点：营收 2024Q1 已先见底（3,661），库存却滞后约 3 季才见顶——本轮滞后结构中最极端的一对。',
      source: K7,
    }, '2024Q4 库存 244 天 · 点击下钻');
    // A4 2026Q1 营收当前值
    const a4 = txt(gText, X1 - 4, yR(q261.revenue) - 13, '4,825 · +19% YoY · 当前', { anchor: 'end', size: 11.5, bold: true, fill: BLUE_D });
    clickable(a4, {
      title: '2026Q1 · 营收（当前）', value: fmtM(q261.revenue), delta: yoyOf(q261),
      sub: '营收同比连续为正（近五季 +11.1 / +16.4 / +14.2 / +10.4 / +18.6%），同步族确认复苏；+19% YoY 口径见 TI Q1\'26 财报转述。',
      source: K7 + ' · ' + K5,
    }, '2026Q1 营收 4,825 · 点击下钻');
    // A5 2026Q1 库存回落中
    const a5 = txt(gText, X1 - 4, yI(211.5) - 14, '211.5 天', { anchor: 'end', size: 11.5, bold: true });
    clickable(a5, {
      title: '2026Q1 · 库存天数（当前）', value: '211.5 天',
      sub: '自 2024Q4 峰值 244 天回落 32.5 天，方向正确但仍高于 ~200 天升级触发线——复苏深度不足的量化体现。',
      source: K7 + ' · ' + K5,
    }, '2026Q1 库存 211.5 天 · 点击下钻');
    // 滞后结构共享标注
    const lag = txt(gText, x(new Date(2021, 6, 1)), yI(196), '库存见顶滞后营收见底 ≈ 1–3 季', { anchor: 'middle', size: 11, fill: P.inkMd });
    clickable(lag, {
      title: '滞后结构 · 三对拐点', value: '≈ 1–3 季',
      sub: '库存天数（滞后族）拐点滞后于营收（领先/同步族）：2009 年 ≈1 季、2016 年 ≈2 季、2024 年 ≈3 季。斜虚线箭头连接各拐点对。该滞后是「库存周期跟随营收周期」机制的量化指纹。',
      source: K7,
    }, '滞后 ≈1–3 季 · 点击下钻');
    // 预期段标注（非预测）
    const e1 = txt(gText, X1 - 4, yI(200) + 22, '~200 天以下', { anchor: 'end', size: 10.5, fill: P.inkMd });
    const e2 = txt(gText, X1 - 4, yI(200) + 36, '预期 · 非预测', { anchor: 'end', size: 9.5, fill: P.inkLo });
    [e1, e2].forEach(el => clickable(el, {
      title: '预期段（非预测）', value: '~200 天以下',
      sub: 'different_case 升级触发器：TXN 库存天数回落至 ~200 天以下，则 early_recovery 升级确认。空心虚线段为触发阈值示意，不是业绩预测。',
      source: 'decision_frame 升级触发器（2026-07-21）· 库存数据 ' + K7,
    }, '预期段 · 非预测 · 点击下钻'));

    // ── 图例行（mono caps；空心虚线 = 预期段非预测 声明在此）──
    const lg = svg.append('g').attr('opacity', 1);
    let lx = X0;
    const ly = 18;
    const lgItem = (draw, label, w) => {
      draw(lg, lx, ly);
      txt(lg, lx + 22, ly + 3, label, { mono: true, size: 8.5, fill: P.inkMd, bare: true, ls: '.8px' });
      lx += 22 + w + 16;
    };
    lgItem((g, xx, yy) => g.append('line').attr('x1', xx).attr('x2', xx + 16).attr('y1', yy).attr('y2', yy)
      .attr('stroke', BLUE).attr('stroke-width', 2.4), '营收 USD MN · 左轴', 118);
    lgItem((g, xx, yy) => g.append('line').attr('x1', xx).attr('x2', xx + 16).attr('y1', yy).attr('y2', yy)
      .attr('stroke', P.ink).attr('stroke-width', 1.8), '库存天数 天 · 右轴', 122);
    lgItem((g, xx, yy) => g.append('rect').attr('x', xx).attr('y', yy - 5).attr('width', 14).attr('height', 9)
      .attr('fill', 'url(#txnres-gap-hatch)').attr('stroke', NEG).attr('stroke-width', .5), '缺口 [TBD]', 74);
    lgItem((g, xx, yy) => {
      g.append('line').attr('x1', xx).attr('x2', xx + 16).attr('y1', yy).attr('y2', yy)
        .attr('stroke', P.inkMd).attr('stroke-width', 1.3).attr('stroke-dasharray', '4 3');
      g.append('circle').attr('cx', xx + 8).attr('cy', yy).attr('r', 3.2)
        .attr('fill', '#fff').attr('stroke', P.inkMd).attr('stroke-width', 1.2);
    }, '预期段 · 非预测', 96);
    lgItem((g, xx, yy) => {
      g.append('circle').attr('cx', xx + 7).attr('cy', yy).attr('r', 5)
        .attr('fill', '#fff').attr('stroke', P.ink).attr('stroke-width', 1.8);
      g.append('circle').attr('cx', xx + 7).attr('cy', yy).attr('r', 1.8).attr('fill', P.ink);
    }, '阶段底部环 · 点击下钻', 118);

    // ══ 入场动画：IntersectionObserver 一次性；prefers-reduced-motion 直接完成帧 ══
    const lenRev = pathRev.node().getTotalLength();
    const lenInv = pathInv.node().getTotalLength();
    const labelSel = gText.selectAll('text');
    const play = () => {
      bandEls.forEach((el, i) => el.transition().duration(500).delay(i * 65).style('opacity', 1));
      pathRev.transition().duration(1400).delay(200).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0);
      pathInv.transition().duration(1400).delay(650).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0);
      expLine.transition().duration(600).delay(1700).style('opacity', .7);
      expDot.transition().duration(400).delay(1900).style('opacity', 1);
      arrowEls.forEach((el, i) => el.transition().duration(450).delay(1500 + i * 120).style('opacity', .85));
      ringEls.concat([cur]).forEach((el, i) => el.transition().duration(400).delay(1600 + i * 90).style('opacity', 1));
      labelSel.transition().duration(450).delay(1750).style('opacity', 1);
      lg.transition().duration(500).delay(300).style('opacity', 1);
      gHit.selectAll('circle').transition().duration(1).delay(2000).style('opacity', 0);
    };
    if (RM) {
      // 静态完成帧：不做任何过渡
    } else {
      bandEls.forEach(el => el.style('opacity', 0));
      pathRev.attr('stroke-dasharray', `${lenRev} ${lenRev}`).attr('stroke-dashoffset', lenRev);
      pathInv.attr('stroke-dasharray', `${lenInv} ${lenInv}`).attr('stroke-dashoffset', lenInv);
      expLine.style('opacity', 0); expDot.style('opacity', 0);
      arrowEls.forEach(el => el.style('opacity', 0));
      ringEls.concat([cur]).forEach(el => el.style('opacity', 0));
      labelSel.style('opacity', 0);
      lg.style('opacity', 0);
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((es) => {
          es.forEach(e => { if (e.isIntersecting) { play(); io.disconnect(); } });
        }, { threshold: 0.18 });
        io.observe(host);
      } else {
        play();
      }
    }
  } catch (err) {
    fail(err && err.message ? err.message : String(err));
  }
})();

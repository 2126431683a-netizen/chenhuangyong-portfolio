# SECTION_PLAN.md · 图表模块施工规格（图表 worker 唯一必读，自洽完整）

站点：半导体行业近 20 年周期研究交互站（简体中文，机构研究语域；ticker/公司名保留英文）。
本文件 + `DATA_KEYS.md` + `index.html` 是全部上下文。**不要改 host id、不要改 index.html 的 <script> 顺序、不要改 DATA_KEYS.md 已冻结的键名。**

## 0 · 通用规则（每个模块都适用）

1. **模块形态**：独立 IIFE，开头 `const host = document.getElementById('fig-<name>'); if (!host) return;`。加载顺序：`vendor/d3.min.js`（v7，本地）→ `js/data.js` → `js/sources.js` → `js/utils.js` → 各模块。当前 `js/charts/fig-*.js` 是占位桩（已渲染三件套），**整体替换文件**即可。
2. **三件套**：一律 `const body = U.frame(host, {title, sub, src})`（title = 发现而非图型；sub = 怎么读 + 单位 + 交互提示；src 用 **Kn 引用**，见各节）。占位桩里的文案就是定稿文案，沿用即可。
3. **尺寸铁律**：SVG 用**固定 viewBox 坐标系**（如 `W=880, H=620`，`viewBox` + `style.width=100%;height:auto`），**绝不**用 `host.clientWidth` 做布局（sticky/flex 容器首帧量到 0 → 全部挤成一团）。canvas 用 `U.bindCanvas`（DPR≤2）。
4. **调色纪律**：`U.PAL` 中 **`PAL.red` = 电蓝 #2251ff**（历史槽名），真正的语义红是 **`PAL.neg` #c22f4e**——仅用于下降/崩盘/缺口/证伪。一图一色系：墨色阶（#051c2c/#42566a/#8595a6）+ 电蓝族（#2251ff/#1233b8/#7d9bff）+ 语义红点缀，禁止彩虹。
5. **字体串**（canvas/SVG 与 CSS 严格一致）：serif = `'"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif'`；mono = `'Menlo, Consolas, monospace'`。ET Book 只有 400/700——字重只能写 400 或 700。mono 标签全大写 + letter-spacing。
6. **文字压线**：canvas 一律 `strokeText` 白纸光晕（3.5–5px）；SVG 一律 `paint-order:stroke` + `stroke:#fff` ≥4px；文字层最后追加（后画的线不能戳穿先画的字）。
7. **碰撞优先级**：改锚点（多候选取最右/最空）→ 分层交错 → 换行 → 量宽截断（`ctx.measureText`；斜体 serif ≥5.8px/字符、mono ≥6px@10px；截断尾先剥逗号/介词再补 " …"）→ 全文进下钻卡。
8. **交互三件套**：图内每个数字/实体可点击 → `U.showDrill({title, value, delta?, sub, source, x, y})`（sub 写依据与语境，source 必须带 Kn + 日期）；触发元素加 `data-drill-keep`；IntersectionObserver（threshold 0.12–0.25，一次性）进入动画（条/线/块错峰 40–130ms）；`prefers-reduced-motion` 直接画完成帧。
9. **缺口纪律**：null 就是 null——画缺口本身（语义红斜纹 + `?` + `[TBD]`），**禁止插值、禁止隐藏**。关键缺口：TXN 2006Q1–2008Q1（XBRL 前）、TXN 2026Q2（未发布）、WSTS 2026* 部分年度、TXN 2008Q4 capex 单点。
10. **去字识别测试**：隐藏全部文字后，行业实体或核心机制必须仍可辨认；只改文案就能移植到别的行业 = 过度模板化，打回。签名图至少编码文本之外的两个结构变量（数量/时间/流向/概率/拓扑/物理单位中的两个）。
11. **语言**：标题/注记中文；mono 副标题可中英混排（英文缩写全大写）。无买卖/目标价语言。历史类比句式：「最接近的历史类比是 X，但本轮没有真正的先例」。
12. 完成后自检：`node --check js/charts/fig-<name>.js` 通过；1680 与 1280 宽下无横向溢出、无标签重叠/出界。

## 站点 section 顺序（已完成，供定位）

封面（A 晶圆递归 / B 封装爆炸图 / C 工程蓝图）→ §0 核心结论（+指标条+fig-hero-timeline+概念卡）→ §1 当前快照（+七信号表+引文×2）→ §2 阶段判定（+双轨阶段条）→ §3 锚定长序列（fig-txn-gm、fig-txn-resonance、近 9 季表）→ §4 行业口径（fig-wsts-path+引文+WSTS 年表）→ §5 类比窗口（fig-analog-matrix+对照引文）→ §6 队列台账（fig-destiny-flow）→ §7 裁决（fig-verdict-scale、fig-causal-horizon）→ §8 附录（局限+队列台账表+假设表）→ 来源（K1–K31）。

---

## ① fig-hero-timeline（§0 hero，wide.xl）

- **图案**：CHARTS.md **P3 · 墙图时间线（wall-chart timeline）**，衬在 WSTS 年度柱上。
- **数据**：`RPT.wsts_annual`（22 年柱，2026* 部分年度须 `*` 标注 + 分色/斜纹区分）；`RPT.stage_bands`（8 段周期阶段带，`stage` ∈ clearing/re_expansion/early_recovery，`current:true` 段电蓝 tint，clearing 段用浅墨 tint——**不带语义红**，红留给崩盘事件）；`RPT.timeline_events`（21 个事件牌，`k` 为 null 者 Source 注 `src` 台账文本）。
- **数据形状**：多十年 × 10–20 里程碑 → 墙图。长序列 ≥8 年硬要求 ✓（2005–2026）。
- **构图**：底部双线时间轴 + 阶段带（当前段蓝 tint，带名 mono 小字上下两排交错）；年度柱（墨色，2026* 柱斜纹空心 + `*`）；事件 = 白底墨框小牌（mono 年 + 序号 + serif 粗体一行题），贪心分层（放不下就上一层），**图高 = f(实际层数)**；牌茎落到轴上小圆点。崩盘类事件（Qimonda/Spansion/Elpida 破产、2018-10 晋华、2022-10 BIS、2019 -12.1%）红框；当前窗口事件（2026-01/04/06/07）蓝框 + 虚线。
- **主题化**：去字后「阶段带 + 柱 + 事件牌墙」读出的是行业编年史；柱即 WSTS 行业总量（固定口径）。
- **碰撞/降级**：牌宽按字符×6.35px 估算（serif 700 11px）；层数上限 ≥9；牌茎入 stemLayer、牌入 plaqueLayer（后画），全部标签纸色描边；<980px 转固定 880 宽横向滚动（`overflow-x:auto`）；事件下钻：`{title: 事件年+标签, value: d, sub: label 全文, source: Kn+日期 或台账 src}`。
- **Source 行**：`WSTS Blue Book（K2，至 2026-05）· 事件牌来源各注 Kn（manifest 外台账事件已标注）`。

## ② fig-txn-gm（§3，wide.xl）

- **图案**：CHARTS.md **P23 · 带读数（band readout）**变体 + 周期阶段带。长序列线图的合法用途：精确读趋势本身就是任务。
- **数据**：`RPT.txn_quarterly`（82 季，取 `gm`；2006Q1–2008Q1 与 2026Q2 = null）；`RPT.stage_bands`；`RPT.chart_meta.chart_txn_gm_long`（口径/caption）。标注点：2009Q1 38.6%（20 年最低）、2022Q1 70.2%（峰值）、2026Q1 58.0%（+210bp）；阈值虚线 57%（确认）与 55%（证伪线，语义红虚线，接 fig-causal-horizon 的 TXN GM 信号）。
- **构图**：左 1/4 读数面板（超大 serif 当前值 58.0% + 日期 + 一句相对位置「较 2022Q1 峰值 −12.2pp」电蓝 + 三条细分隔线：20 年最低 38.6% / 峰值 70.2% / 阈值 >57%）；右 3/4 序列：阶段带衬底 + GM 线（电蓝）+ null 段画缺口（红斜纹 + `XBRL 前空白 [TBD]` / `未发布 [TBD]`）+ 峰值/谷底白圈注。
- **碰撞/降级**：左面板文字基线与右图网格对齐（差 2px 就像两张图）；缺口段不连线（断线 + 斜纹矩形）；<760px 左面板改置顶横排。
- **Source 行**：`SEC EDGAR XBRL companyconcept（K7，CIK 0000097476，拉取 2026-07-21）`。

## ③ fig-txn-resonance（§3，wide.xl）

- **图案**：CHARTS.md **P20 · 波形链（双族共振版）**——两条真实序列（营收 = 领先/同步族，库存天数 = 滞后族）+ 滞后箭头 + 阶段环节点。**禁止装饰性正弦**；阶段序列单独不成图，此图有真实滞后结构才成立。
- **数据**：`RPT.txn_quarterly` 的 `revenue`（USD mn）与 `inv_days`（天）双族；阶段带同 ②；关键拐点对：2009Q1 GM/营收见底 vs 库存 2009 后见顶、2016Q1 库存 139.7 天见顶领先复苏、2024Q4 库存 244 天（20 年最高）→ 2026Q1 211.5 天回落；当前共振证据：营收 4 连升（+10→+16→+14→+19% YoY）+ GM 企稳 = early_recovery 两族。
- **构图**：双轴双波（营收电蓝、库存天数墨色；各自基期，零线注「各自均值，相位示意」）；拐点对之间斜虚线箭头标「库存见顶滞后 ≈ 1–3 季」；四个底部（2009/2016/2019/2023）环节点（实心 = 已发生）；当前 2026Q1 环节点电蓝 + 脉冲；末端虚线延长 = 预期「库存回落至 ~200 天以下」空心 + 虚线 + 图例声明「预期段不是预测」。
- **碰撞/降级**：环节点标签纸色描边防压线；双轴刻度各自 mono 小字（左轴营收右轴天数）；若视觉过挤，库存线可降为浅面积 + 线。
- **Source 行**：`SEC EDGAR XBRL（K7）· 库存天数为衍生值（期末库存/季度 COGS × 91.25）`。

## ④ fig-wsts-path（§4，wide.xl）

- **图案**：CHARTS.md **P11 · 成对柱 + 比率标签**精神变体：预测修正路径（阶梯节点 + 修正幅度标签）。4 个节点不构成线图——用**阶梯/斜升节点列**：每期一个柱或坡段，修正量（+5%/+22%/+55%）作为主角标在段上。
- **数据**：`RPT.wsts_forecast_path`（4 期：760.7 / 800 / 975 / 1510，estimated）；背景衬 `RPT.wsts_annual` 2024（630.5）与 2025（795.6）实际值横虚线作参照；注记「2026 春测 +90% 中存储 +约 250% vs 模拟 +10%（K1）」。
- **构图**：x = 发布时间（2025-06 → 2026-06），y = 预测值；节点 = 电蓝实心（最新 2026-06 加大 + 脉冲）；段间修正幅度标签（+39.3 / +175 / +535，USD bn）；2025 实际值 795.6 横虚线注「2025 实际 $795.6B（K2）」；整图注记「预测上修曲线本身是 forcing 强度的当时证据——非实际值」。预测语义：全部空心/虚线描边处理（estimated）。
- **碰撞/降级**：节点少，标签空间充足；修正幅度标签置于段中点上方，过近时奇偶层交错。
- **Source 行**：`WSTS 预测发布（K4 2025-12 秋测 · K1 2026-06 春测）`。

## ⑤ fig-destiny-flow（§6，wide.xl）

- **图案**：CHARTS.md **P2 · 时间线命运流（timeline destiny flow）**。
- **数据**：`RPT.cohort_ledger`（16 行：公司/当时角色/窗口/结局/来源）。结局归并为右列牌匾：**存活（整合方）/ 存活但重组 / 被收购 / 破产（✕）/ 政策出清（✕）/ 破产重整**。时间轴 2006–2026；危机竖带（2008–09、2018–19、2022–23，语义红 5% tint）作背景。
- **构图**：左列公司名（serif，按窗口分组 + mono 分组 kicker）；中列生命线（墨色圆头线，起点 ≈ 窗口起点或公司进入窗口的年份）；结局年 Bézier 缎带弯入右列结局牌匾（牌匾 = mono caps 名称 + 左侧色条 + ×流入数；破产/瘫痪 = ✕ 端点语义红）；存活公司线延伸至 2026 右缘（TXN 电蓝加粗 = 锚定主角）。
- **碰撞/降级**：牌匾按「流入行均值 y」排序减少交叉；牌匾 `raise()` 到缎带之上；**全部标签最后追加**；存活注记放线下方；缎带宽度无交易额数据 → 统一细线（不虚构 √deal size）。
- **Source 行**：`队列台账（2009–2026 当时发布，来源逐行标注 tier）`。

## ⑥ fig-analog-matrix（§5，wide.xl）

- **图案**：CHARTS.md **P5 · 矩阵热表（comparison matrix）**——**DOM 表格**，不是 canvas/SVG。
- **数据**：`RPT.analog_compare`（6 行 × 8 列，第 6 行 = 本轮）；可选加「对齐度」列（五点蓝点 scale，依据：`RPT.analogs.selected` 的 mechanism 重叠度，定性，须在图例声明为定性判断）；2016–18 行加 ★（主类比，图例解释 ★）。
- **构图**：同机制 = 蓝 tint（rgba(34,81,255,.13)）；部分同构 = 蓝斜纹；无对应 = 灰 tint（.045）；本轮行 = 白底 + 上下 1.5px 墨线 + 蓝字参照；否决窗口（`RPT.analogs.rejected`）不进矩阵，在表下一行 mono 注记（1999–2000 证据不可重建 / 2011–12 幅度太浅）。
- **降级**：<980px 表格转横向滚动；每格点击 → 下钻「映射到现在」全文（格内原文 + analog_compare 行语境 + Kn）。
- **Source 行**：`WSTS 单一口径（K2）· 各窗口当时来源（见表格 Kn 与类比卡）`。

## ⑦ fig-verdict-scale（§7，wide.xl）

- **图案**：CHARTS.md **P18 · 裁决尺（verdict scale）**——文本决策树的合格替代，三重结构编码：证据 sidedness（拓扑）+ 横梁倾斜（权重）+ 虚线砝码（缺席条件）。
- **数据**：`RPT.decision_frame`：左盘 = same_case（re_expansion，存储轨），右盘 = different_case（early_recovery tentative，模拟轨）。证据砝码（单行短语，全文进下钻）：
  - 左盘（same）：合约价 forcing 同为第一推动 / 三寡头纪律链条一致（减产→LTA→capex）/ WSTS 上修轨迹同向 / 存储轨四族共振 re_expansion
  - 右盘（different）：全行业同步 vs 双轨分化（+250% vs +10%）/ 单季 +90~95% 无先例 / 政策方向相反（限制卖家 vs 打掉买家）/ TXN 轨仅两族且 tentative
  - **虚线砝码（盘外，未满足的上调触发器）**：右→「TXN 库存天数回落至 ~200 天以下」「工业营收收复 2022 峰值」（满足则 different_case 升级确认）；左→「Q3'26 合约价落地 ≥ +13~18% 下限」
  - **证伪封条**（底部红斜纹条上三条白色 falsifier 条）：`RPT.decision_frame.falsifiers` 三条原文。
- **构图**：天平。横梁向砝码多/重一侧定性倾斜（conflicted → 近水平、微倾右，footer 声明「倾斜为定性，非评分」）；支点小表盘：三区刻度 + 指针放大读数但**停在当前裁决区内**；立柱挂读数牌 = 「same 与 different 同时成立，confidence = conflicted」；砝码梯形 + 顶钮实体填充（半透明会被悬链戳穿）；悬吊组件整体平移不随梁旋转；读数牌实底。
- **动画**：砝码左右交替落盘（弹跳）→ 梁倾 → 指针偏转；reduced-motion 直接完成帧。
- **Source 行**：`decision_frame（confidence = conflicted，2026-07-21）· 证伪条件见封条下钻`。

## ⑧ fig-causal-horizon（§7，wide.xl）

- **图案**：CHARTS.md **P15 · 因果地平线（causal horizon）**——状态滑块清单的合格替代。门禁：一屏同时回答「哪条信号、离阈值多远、领先多久、哪些信号冲突」；**若画不出阈值距离与迷你轨迹，退化为紧凑表格，不算签名图**。
- **数据**：`RPT.signals`（7 条：label/signal_family/current_value/threshold/expected_lag/status/falsifier/source/asof）。迷你轨迹数据：price 族 = `RPT.price_contract`（+90~95→+58~63→+13~18 三点真实轨迹）；margin/inventory 族 = `RPT.txn_quarterly` 尾部 8–12 季；revenue 族 = `RPT.wsts_annual` 尾部 YoY；capacity/channel/policy 无序列 → **只画当前节点 + 阈值环，缺轨迹处留空白 + 红缺口标记**（不编造）。
- **构图**：x 轴统一为「相对结局的领先时间」（左 = 领先 1–2 季/6–8 季，右 = 同步），y 按因果层分带（price / margin / inventory / revenue / capacity / channel / policy 七层各一行带）；每信号 = 节点（当前值）+ 12–24 个月迷你轨迹；节点外环 = 距阈值距离（近阈值 = 环逼近闭合）；近期方向 = 尾部拖尾（上 = 改善，下 = 恶化；价格族减速但为正 → 拖尾向下但节点蓝）；`status:partial`（库存天数、政策）= 红缺口标记；冲突信号对（存储价涨 vs 消费破坏）跨层括号连接 + 注「冲突」。点击节点展开：完整历史 + 阈值依据 + 滞后估计 + 来源（asof + Kn）。
- **降级**：<980px 改纵向列表（每信号一行卡：轨迹 sparkline + 阈值条）；因果连线只画事实包确认的关系。
- **Source 行**：`TrendForce（K10/K11）· TI Q1'26（K5）· SIA（K3）· SK hynix（K8）· BIS（K12）`。

---

## 附：封面状态（已完成，worker 勿动）

- **A · 晶圆递归**（`js/cover.js`）：物理原子 die（本体+焊盘+电路纹理）→ 晶圆 die-map 中心格 → fab 晶圆阵列中心格；每阶自相似，12s/层无缝；BFS 诞生电蓝闪烁 + 取景框。
- **B · 封装爆炸图**（`js/cover-exploded.js`）：六层 = 六条论点柱（冷板=AI 点火 / 存储堆叠=最硬约束·语义红 / 逻辑 die / CoWoS / 基板=TXN 轨 / 焊球=政策 regime）；真实材料色（封面豁免）；点击空白组装/拆解；几何暴露 `window.COVER_XGEO`。
- **C · 工程蓝图**（`js/cover-wire.js`）：B 同几何 X 射线线框 + 制图细节（十字网格/套准标记/签名条）；同时拥有三态切换（localStorage `semicycle-cover` + `?cover=a|b|c`）。
- D（开箱版）未做，视工期可选：复用 B 引擎 + 开箱时间线（COVER.md §6）。

## 附：后续阶段清单（不在本批）

- 持久右栏仪表盘（P14，`js/dashboard.js` 现为隐藏桩；启用时移除 style.css 尾部 `--railw:0` 覆盖）
- `bundle.py` 单文件版（pipeline ⑦）
- playwright 双宽全站回归（环境无 playwright 时人工截图替代）

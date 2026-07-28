# BUILD_LOG.md · 半导体周期交互站（Stage 1 地基）

## V0.1 · 2026-07-21 · Stage 1 地基（FoundationBuilder）

**目标**：数据层 + 骨架 + 封面（A/B/C 三态）+ 散文框架 + 图表占位 + 交接 spec。

**关键决策**
- 语言定为简体中文：theme.css 复制后为 serif 栈追加 CJK 回退（Songti SC / Noto Serif CJK SC），mono 保持 Menlo；canvas/SVG 字体串约定写入 DATA_KEYS.md / SECTION_PLAN.md。QA 的"0 残留中文"门禁不适用。
- 主题原子 = 晶圆/芯片。封面 A：纯自相似递归（每阶都是"晶圆套晶圆"，小于解析阈值的格渲染成电路 die；die⇄wafer crossfade 即"诞生"，蓝闪按 BFS 环错峰）——避免"die 层 vs wafer 层"两类内容导致的循环跳缝。封面 B：六层封装爆炸 = 六条论点柱（存储堆叠 = 最硬约束，唯一语义红）。封面 C：同几何 X 射线线框 + 制图细节。D（开箱版）未做。
- 右栏仪表盘（P14）降为隐藏桩（`--railw:0` + display:none），留待 pipeline ⑥。
- 数据层由 `tools/build_data.py` 编译（cycle_report.json + 原始 CSV），31 条来源按 manifest 原序冻结为 K1–K31；`stage_bands` / `timeline_events` 为派生键，manifest 外事件只带台账来源文本、不挂 Kn。
- 图表模块先交占位桩（渲染三件套 + 虚线占位框），worker 整体替换文件；固定 viewBox 等铁律写进 SECTION_PLAN.md §0。

**触及文件**：index.html；css/style.css（theme 复制 + CJK/组件追加）、css/fonts.css（复制）；js/data.js、js/sources.js（编译产物）、js/utils.js（复制）、js/cover.js、js/cover-exploded.js、js/cover-wire.js、js/main.js、js/dashboard.js（桩）、js/charts/fig-*.js ×8（桩）；vendor/d3.min.js（v7.9.0 本地化）；server.mjs、package.json；DATA_KEYS.md、SECTION_PLAN.md、tools/build_data.py。

**验证**
- `node --check`：全部 15 个 js + server.mjs 通过。
- 数据层 node 断言：82 季 TXN（XBRL 前与 2026Q2 缺口为 null）、22 年 WSTS（2026* 部分年度 yoy=null）、7 信号（2 partial）、K1–K31 字段齐全、事件 Kn 引用合法——全过。
- 封面几何 node 冒烟：R=6.4975，子晶圆直径/pitch=0.87（不重叠），循环 seam 恒等成立，1680/1280 布局降级正确。
- 静态服务器 `node server.mjs --port 7100`：13 项资源全部 200。
- HTML 标签配对检查：无未闭合、无错配。

**残留风险 / 遗留**
- 环境无 playwright（chromium 三次下载超时），封面与骨架未做浏览器截图自查——第一个有浏览器环境的 worker 应先跑 QA.md §1 截图循环，重点看封面 A 的首帧辨识度与 B 的标注列碰撞。
- 封面 A 的 die⇄wafer crossfade 区间（200–260px）与 BFS 闪频未经视觉调校，可能需要按截图微调。
- 1280 宽下封面 B/C 按 COVER.md 规则丢弃标注列（u<5.6 降级），属设计行为。
- 封面 D 态、bundle.py 单文件版、右栏仪表盘、playwright 双宽回归均未做（后续阶段）。

## V0.2 · 2026-07-21 · Stage 2 集成 + QA 门禁 + 单文件打包（Integrator_半导体周期站点）

**目标**：8 个并行图表模块的接缝检查、静态 QA 门禁、修复、bundle 单文件版。

**集成一致性检查（全部通过）**
- 全局命名：8 模块 + 封面三件套全部 IIFE 包裹，零顶层 const/let/var/function 泄漏（grep 验证）；跨文件 window 全局仅设计内的 COVER_A/COVER_X/COVER_XGEO/COVER_W，依赖顺序（cover-exploded → cover-wire 读 COVER_XGEO，带 fallback）与 script 顺序一致。
- SVG id 查重：ht-hatch / gm-gap-hatch / ch-gap-hatch / vs-arrow / vs-hatch / txnres-arr / txnres-gap-hatch 跨文件唯一，url(#) 引用均有同文件定义（ht-hatch 经 `h('pattern',{id})` 定义，初次扫描误报后人工核实）。
- CSS class：仅 fig-analog-matrix（.am- 前缀）与 fig-wsts-path（.wp- 前缀）注入内联 `<style>`，前缀互斥且与 style.css 零冲突。
- drill-down 卡：全站共用 utils.js 的 U.showDrill / #drill-card（z-index 200）与 .tip（z-index 150），无任何模块自实现，无定位互斥问题。
- RPT/SRC 键对账：全部 RPT.* 引用命中 DATA_KEYS.md 键表；全部 Kn 引用落在 K1–K31 内；script 顺序 d3→data→sources→utils→covers→dashboard→charts×8→main 正确；8 个 host id 与模块一一对应。
- catch 兜底：8 模块均有 host 内兜底；destiny-flow / verdict-scale / txn-resonance 兜底前清空 host 防重复 frame，其余为追加式错误条（frame 头保留，可接受）。
- 数字溯源抽查（6 项）：price 轨迹三点（92.5/60.5/15.5 中点）↔ price_contract 行；营收同比五连 +11.1/+16.4/+14.2/+10.4/+18.6% ↔ txn_quarterly 计算值逐项相等；GM 58.0% ↔ metric_strip(K5)；库存 211.5 天 ↔ txn_quarterly 2026Q1(K7)；+93.9% ↔ metric_strip(K3)；预测路径 760.7→800→975→1510 ↔ wsts_forecast_path。全过。

**修复清单（2 项，均为注释失真，无运行时代码改动）**
1. fig-causal-horizon.js 头注声称读 RPT.price_contract，实为将区间中点核对后内嵌（数值已与数据层逐一核对一致）→ 头注改为如实声明 + 核对记录。
2. fig-txn-gm.js 头注声称用 chart_meta，实际未使用 → 头注删除该键并标注集成核对。
- 未改动 data.js / sources.js（数据层冻结，回归断言与 V0.1 基线一致）。

**QA 门禁逐项状态**
- node --check 全部 17 个 js（含 server.mjs）：**pass**。
- 静态服务器全资源 200（index.html 引用的 19 项 + /，node server.mjs --port 7104）：**pass**；测后服务已停、端口全清。
- 买卖/目标价语言 grep：**pass**（唯一命中为 index.html:39 的"无评级、无目标价、不构成投资建议"声明，属豁免）。
- 运行时外链 grep（src/href/url() 中的 http）：**pass**（零命中；sources.js 内 URL 为来源标注文本，非资源加载）。
- DOM-shim 冒烟（document 桩下 8 模块缺 host 静默退出）：**pass**（jsdom 不可用，以最小桩替代）。
- 静态几何抽查：SVG 模块均有固定 viewBox（analog-matrix 为 DOM 表格无需）；8 模块 + 3 封面全部处理 prefers-reduced-motion；serif 字体串与 DATA_KEYS 约定一致（analog-matrix 走 CSS 继承）；负值/缺口语义色用 PAL.neg / --neg（wsts-path 无负值语义、analog-matrix 用 .am-neg{var(--neg)}）。
- playwright 双宽截图扫描、document.fonts.check、封面视觉门禁、文字移除识别测试：**accepted limitation** —— 无浏览器环境（多 agent 确认 chromium 下载超时、playwright 不可用），按既定环境限制记录，不再尝试下载；以 DOM-shim + 静态抽查替代，浏览器视觉自查留给第一个有浏览器环境的 worker。
- bundle 单文件完整性：**pass**（见下）。

**打包**
- tools/bundle.py 新建（按 skill templates/bundle.py 适配：本站无 vendor/land-110m.json、dashboard.js 无运行时 fetch，删除 topojson 内联步骤；增加 `</script` 安全检查）。产物 `semiconductor-cycle-report.html`：793,556 bytes（748,802 字符）。
- 产物校验：window.RPT / window.SRC 各 1 份；17 个内联 `<script>`（顺序与 index.html 一致）逐一抽取 node --check 全过；2 个内联 `<style>`（fonts.css + style.css）；零残留相对引用；零运行时外链；file:// 下无外部依赖。

**触及文件**：js/charts/fig-causal-horizon.js、js/charts/fig-txn-gm.js（头注修正）；tools/bundle.py（新建）；semiconductor-cycle-report.html（产物）；BUILD_LOG.md。

**残留风险 / 遗留**
- 浏览器视觉门禁未跑（accepted limitation）：标签零重叠/出界、封面动画、双宽溢出等只能在有浏览器环境时验证；fig-causal-horizon 内嵌数值若未来数据层更新需同步（已在头注声明）。
- 库存双口径（衍生 211.5 天 Q1'26 vs 公司口径 222 天 Q4'25）在 causal-horizon 图注已声明（"Q1'26 公司口径库存"缺口），节点 211.5 天* 与下钻内 signals 原文并存——属如实呈现，非错误。
- price_contract Q2 行文本日期（futunn 转述 2026-03-31）与 K11 锚日期（2026-04-01）相差一天：数据层编译时冻结，模块按表格文本呈现，记为观察项不改动。
- 封面 D 态、右栏仪表盘仍未做（后续阶段）。

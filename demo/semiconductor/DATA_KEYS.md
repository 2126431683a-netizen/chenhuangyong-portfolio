# DATA_KEYS.md · 数据层键名总表（图表 worker 必读）

数据层由 `tools/build_data.py` 从 `cycle_report.json` + 原始 CSV 编译生成，**不要手改** `js/data.js` / `js/sources.js`。
加载顺序：`js/data.js` → `js/sources.js` → `js/utils.js` → 各图表模块。图表模块一律从 `window.RPT` / `window.SRC` 取数，**宁可缺画不可编造**；缺口（null）按缺口画（语义红 #c22f4e hatch + `?` + `[TBD]`），禁止插值。

语言约定：本站为简体中文站。图表 serif 标题/注记用中文，mono 副标题沿用全大写英文缩写 + 中文短句均可；canvas/SVG 字体串必须与 CSS 一致：
`'"et-book", Palatino, "Songti SC", "Noto Serif CJK SC", serif'`（serif）/ `'Menlo, Consolas, monospace'`（mono）。

## window.RPT 键表

| 键 | 形状 | 说明 / 单位 / 口径 |
|---|---|---|
| `meta` | object | `title / subtitle / as_of('2026-07-21') / anchor_company('Texas Instruments (TXN)') / market / mode / depth / compiled / disclaimer` |
| `decision_frame` | object | 核心裁决：`core_question / same_case_claim / different_case_claim / mapping_implication / current_stage_by_case{same_case:'re_expansion', different_case:'early_recovery'} / stage_taxonomy[5] / evidence_refs / falsifiers[3] / confidence:'conflicted'` |
| `stage_taxonomy` | string[5] | `['profit_pressure','clearing','bottom_observation','early_recovery','re_expansion']`（阶段分类法，顺序即等级） |
| `stage_strips` | object | `memory` / `txn` 两条当前周期阶段条，各 5 段 `{stage_id,label,period,current?}` |
| `stage_note` | string | 两条阶段条的并列注记（双轨分裂是核心差异） |
| `txn_quarterly` | object[82] | TXN 季度长序列 2006Q1–2026Q2：`{q:'2006Q1', revenue, gm, inventory, inv_days, capex, cfo}`。单位：USD mn / % / 天。**缺口：2006Q1–2008Q1 全 null（XBRL 前）；2008Q4 capex 单点 null；2026Q2 整行 null（未发布）。**inv_days 为衍生值（期末库存/季度 COGS×91.25） |
| `txn_recent` | {columns[5], rows[9]} | 2024Q1–2026Q1 近 9 季紧凑表：季度/营收/GM/库存天数/capex |
| `wsts_annual` | object[22] | WSTS 年度 2005–2026*：`{year:'2026*', months, sales(USD bn), yoy(%), note}`。**`2026*` 为 1–5 月部分年度（544.2 vs 上年同期 282.1，+92.9%），yoy=null，绝不与全年同比混列** |
| `wsts_forecast_path` | object[4] | WSTS 对 2026 年预测修正路径：`{issue:'2025-06 春测'…, value:760.7→800→975→1510}`（预测值，estimated） |
| `price_contract` | {columns[5], rows[3]} | TrendForce 合约价：2026Q1 DRAM +90~95%（实际）/ Q2 +58~63%（当季预测）/ Q3E +13~18%（预测收窄）。合约价单一口径，现货刻意未用；Q1 有两转述版本（采用 Tom's 并存疑） |
| `cohort_ledger` | {columns[5], rows[16]} | 队列台账：公司/当时角色/窗口/结局/当时证据来源（结局含破产、被收购、重整、存活） |
| `analog_compare` | {columns[8], rows[6]} | 五选定窗口 + 本轮的机制对比台账（窗口/archetype/forcing variable/最深同比/出清方式/确认信号/可比点/不可比点） |
| `analogs` | object | `selected[5]`（window_id/name/period/period_start/period_end/mechanism[]/archetype/company_role/transmission/temporal_evidence_summary/vintage）、`rejected[2]`（name/period/rejection_reason）、`raw_candidates[9]` |
| `analog_cards` | object[4] | 类比卡 `{kicker,title,text,source}`（3 选定 + 1 否决） |
| `signals` | object[7] | 监测信号网格：`{label, signal_family(price/margin/inventory/revenue/capacity/channel/policy), current_value, threshold, expected_lag, status(met/partial), falsifier, source, asof}` |
| `industry_101` | object | `{title, value_chain, not_evidence:true}` 三链拼图科普（明确标注"非证据"） |
| `quotes` | object[4] | FROM THE RECORD 引文：`{quote, who, date, k}`（SK hynix K8 / TI CEO K5 / SIA K3 / Micron CEO K13 对照） |
| `metric_strip` | object[4] | §0 指标条 `{label,value,note,k}`（WSTS +93.9% K3 / DRAM Q3E +13~18% K10 / TXN GM 58.0% K5 / 库存 211.5 天 K7） |
| `gap_metrics` | object[4] | 附录指标条 `{label,value,note}`（无 k） |
| `limitations` | string[9] | 局限与缺口清单（XBRL 前空白、Q2'26 未发布、部分年度口径、转述层级、估值带缺口等） |
| `assumptions` | object[4] | `{assumption, why_conservative, impact, how_to_override}` |
| `review_checklist` | string | 7-23 后复核清单（Q2 实际值补录等 4 条） |
| `stage_bands` | object[8] | **派生**（由选定类比窗口 + 当前阶段条整理）：`{start:'YYYY-MM', end, stage, label, archetype, current?}`，供 hero 时间线与 TXN 长序列做周期阶段带 |
| `timeline_events` | object[21] | **派生**：墙图事件 `{d:'YYYY-MM', label, k(可空), src(k 为空时的台账来源文本)}`；k 为空 = manifest 外台账来源，Source 行须如实标注 |
| `chart_meta` | object | 6 张原始图的元信息 `{title,purpose,metric,unit,asof,data_status,caption,basis_tags}`，键：`chart_txn_gm_long / chart_txn_revenue / chart_txn_inv_days / chart_wsts_annual / chart_wsts_yoy / chart_wsts_2026_forecast_path` |

## window.SRC / window.SRC_BY_ID（js/sources.js，K1–K31 冻结）

`SRC` = `[{k, source_id, title, url, type, tier, cat, date, vintage}]` ×31，顺序 = search_manifest 原序。
`SRC_BY_ID` = `{src_wsts_spring2026:'K1', …}`。

- `tier`：primary/regulator/company → T1；database → T2；news → T3（转述）。
- `cat`（Source-category badge 用）：`company`（公司披露）/ `industry`（行业官方·监管·数据库）/ `media`（媒体转述，渲染时用 `.src-cat.broker` 样式槽但文案写"媒体转述"）。
- 所有图表 Source 行用 **Kn 引用**（如 `WSTS Blue Book（K2，至 2026-05）· TrendForce（K11，2026-04-01）`），不得在图内粘贴 URL。
- 关键锚：K1 WSTS 2026 春测 $1.51T；K2 WSTS Blue Book；K3 SIA 2026-06-05；K5 TI Q1'26；K7 TXN XBRL 长序列；K8 SK hynix Q1'26；K10/K11 TrendForce Q3/Q1-Q2；K12 BIS 2026-01；K14 NVIDIA 2023-05；K16 BIS 2022-10；K25 DRAMeXchange 2017Q1。

## 图表 host 约定

host div：`<div class="wide xl"><div id="fig-<name>" class="chart-frame"></div></div>`；模块文件 `js/charts/fig-<name>.js`，独立 IIFE，开头 `const host = document.getElementById('fig-<name>'); if (!host) return;`。三件套一律用 `U.frame(host, {title, sub, src})` 生成（title 写发现不写图型；sub 写"怎么读+单位+交互提示"；src 用 Kn）。当前 stub 只渲染占位框，worker 整体替换文件即可，**不要改 index.html 的 host id**。图清单见 SECTION_PLAN.md。

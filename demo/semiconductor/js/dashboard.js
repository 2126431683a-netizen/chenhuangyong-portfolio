/* dashboard.js · 持久右栏仪表盘（CHARTS.md P14）占位桩。
   右栏属于 pipeline ⑥ 后续阶段：当前 --railw=0、#dash-rail display:none（见 css/style.css 尾部）。
   实现时：移除 style.css 中的降级覆盖，在此按 section data-win 切换 15–20 个状态
   （阶段条 / 行业地理 / 主指标曲线 / 队列状态格），数据一律从 window.RPT 取。 */
(() => {
  const rail = document.getElementById("dash-rail");
  if (rail) rail.style.display = "none";
})();
